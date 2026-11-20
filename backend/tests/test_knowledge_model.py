"""T-KG-01: schema validation (W02-03 models, W02-05 YAML format).

* Every example in docs/KNOWLEDGE_MODEL.md validates. The examples are read from the document itself, so the
  document and the code cannot drift apart.
* Every negative fixture in tests/fixtures/knowledge/invalid/ is rejected with the rule, field and message
  its ``# expect:`` header names.
* Status rules that YAML cannot express (published objects) are tested on the models directly.
"""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

import pytest
from pydantic import TypeAdapter, ValidationError

from app.knowledge.model import (
    ALLOWED_TRIPLES,
    ClarifyingQuestion,
    ConditionExpression,
    KnowledgeObject,
    KnowledgeObjectBase,
    ObjectType,
    RelType,
    foreign_urls,
    type_of_id,
)
from app.knowledge.yaml_io import load_file, parse_yaml

REPO = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures" / "knowledge"
KNOWLEDGE_MODEL = (REPO / "docs" / "KNOWLEDGE_MODEL.md").read_text(encoding="utf-8")
OBJECT = TypeAdapter[KnowledgeObjectBase](KnowledgeObject)


def code_blocks(language: str) -> list[str]:
    return re.findall(rf"```{language}\n(.*?)```", KNOWLEDGE_MODEL, flags=re.DOTALL)


# ------------------------------------------------------------------------------ KNOWLEDGE_MODEL examples


def test_the_document_still_has_the_examples_this_test_reads() -> None:
    assert len(code_blocks("yaml")) == 2
    assert len(code_blocks("json")) == 1


def test_example_clarifying_question_validates() -> None:  # §2.3
    data = parse_yaml(code_blocks("yaml")[0])
    questions = [ClarifyingQuestion.model_validate(q) for q in data["clarifying_questions"]]
    assert [q.key for q in questions] == ["purchase_channel"]
    assert questions[0].answer_values() == ("online", "offline")


def test_example_condition_expression_validates() -> None:  # §2.4
    TypeAdapter(ConditionExpression).validate_python(json.loads(code_blocks("json")[0]))


def test_example_knowledge_object_validates(tmp_path: Path) -> None:  # §9, through the YAML loader
    example = tmp_path / "example.yaml"
    example.write_text(code_blocks("yaml")[1], encoding="utf-8")
    loaded = load_file(example)
    assert loaded.problems == []
    assert [(o.id, o.object_type) for o in loaded.objects] == [("TL-CONS-0001", ObjectType.TIMELINE)]


# ------------------------------------------------------------------------------ negative fixtures

EXPECT = re.compile(r"^# expect: (?P<rule>\S+) \| (?P<field>[^|]*)\| ?(?P<fragment>.*)$")
NEGATIVE = sorted((FIXTURES / "invalid").glob("*.yaml"))


def test_there_are_negative_fixtures() -> None:
    assert len(NEGATIVE) >= 30


@pytest.mark.parametrize("fixture", NEGATIVE, ids=lambda p: p.stem)
def test_negative_fixture_is_rejected_with_rule_and_field(fixture: Path) -> None:
    header = EXPECT.match(fixture.read_text(encoding="utf-8").splitlines()[0])
    assert header, f"{fixture.name}: first line must be '# expect: RULE | field | message fragment'"
    rule, field, fragment = header["rule"], header["field"].strip(), header["fragment"].strip()
    problems = load_file(fixture).problems
    assert problems, f"{fixture.name} was accepted"
    matching = [p for p in problems if p.rule == rule and p.field == field and fragment in p.message]
    assert matching, (
        f"expected [{rule}] {field!r} containing {fragment!r}; got {[p.render() for p in problems]}"
    )
    assert all(p.line >= 1 for p in problems), "every error names a line"


def test_the_valid_fixture_has_no_schema_problems() -> None:
    for path in sorted((FIXTURES / "valid").glob("*.yaml")):
        assert load_file(path).problems == [], path.name


# ------------------------------------------------------------------------------ rules on the models


def base_right(**changes: Any) -> dict[str, Any]:
    data: dict[str, Any] = {
        "id": "RT-TEST-0001",
        "type": "Right",
        "version": 1,
        "status": "draft",
        "title": "Fixture right",
        "plain_summary": "Fixture summary.",
        "life_events": ["LE-TEST-0001"],
        "jurisdiction": "IN",
        "language": "en",
        "next_review_due": "2027-03-31",
        "payload": {"statement": "Fixture statement."},
        "relations": [{"type": "CITES", "to": "SRC-TEST-ACT", "passage_id": "TESTACT-S1"}],
    }
    data.update(changes)
    return data


CHECKLIST = {
    "passage_opened": True,
    "numbers_in_passage": True,
    "no_overstatement": True,
    "jurisdiction_correct": True,
    "neutral_language": True,
    "next_review_due_set": True,
}
REVIEWED = {
    "status": "published",
    "authored_by": "author-1",
    "reviewed_by": "reviewer-1",
    "review_checklist": CHECKLIST,
}


def rejected(data: dict[str, Any]) -> str:
    with pytest.raises(ValidationError) as error:
        OBJECT.validate_python(data)
    return str(error.value)


def test_published_object_with_reviewer_and_checklist_is_valid() -> None:
    OBJECT.validate_python(base_right(**REVIEWED))


def test_published_needs_reviewer_and_checklist() -> None:
    assert "needs reviewed_by and review_checklist" in rejected(base_right(status="published"))


def test_two_person_rule() -> None:
    assert "two-person rule" in rejected(base_right(**{**REVIEWED, "reviewed_by": "author-1"}))


def test_unconfirmed_checklist_item_blocks_publishing() -> None:
    checklist = {**CHECKLIST, "numbers_in_passage": False}
    assert "unconfirmed item" in rejected(base_right(**{**REVIEWED, "review_checklist": checklist}))


def test_open_verify_item_blocks_publishing_but_not_a_draft() -> None:
    OBJECT.validate_python(base_right(verify=["Which rule sets the limit?"]))
    assert "cannot be published" in rejected(base_right(**REVIEWED, verify=["Which rule sets the limit?"]))


def test_authority_checklist_needs_contacts_verified() -> None:
    authority = base_right(
        id="AU-TEST-0001",
        type="Authority",
        life_events=[],
        payload={"name": "Fixture", "authority_kind": "helpline", "contact_channels": []},
        **REVIEWED,
    )
    assert "unconfirmed item" in rejected(authority)
    OBJECT.validate_python({**authority, "review_checklist": {**CHECKLIST, "contacts_verified": True}})


def test_superseded_also_needs_review() -> None:
    assert "needs reviewed_by" in rejected(base_right(status="superseded"))


# ------------------------------------------------------------------------------ vocabulary


def test_allowed_triples_are_exactly_the_knowledge_model_table() -> None:
    # KNOWLEDGE_MODEL §3, written out by hand so that a change to either side is noticed.
    non_source = ["LifeEvent", "Right", "Duty", "Procedure", "Document", "Authority", "Timeline", "Condition"]
    expected = {
        ("LifeEvent", "HAS_RIGHT", "Right"),
        ("LifeEvent", "HAS_DUTY", "Duty"),
        ("LifeEvent", "HAS_PROCEDURE", "Procedure"),
        ("Procedure", "NEXT_STEP", "Procedure"),
        ("Procedure", "APPLIES_IF", "Condition"),
        ("Right", "APPLIES_IF", "Condition"),
        ("Duty", "APPLIES_IF", "Condition"),
        ("Document", "APPLIES_IF", "Condition"),
        ("Procedure", "REQUIRES", "Document"),
        ("Procedure", "HANDLED_BY", "Authority"),
        ("Procedure", "HAS_TIMELINE", "Timeline"),
        ("Right", "HAS_TIMELINE", "Timeline"),
        ("Right", "EXCEPTION", "Condition"),
        ("Procedure", "EXCEPTION", "Condition"),
        *((t, "CITES", "Source") for t in non_source),
        ("Source", "SUPERSEDES", "Source"),
    }
    assert {(str(a), str(r), str(b)) for a, r, b in ALLOWED_TRIPLES} == expected
    assert len(ALLOWED_TRIPLES) == 23


def test_nine_types_and_eleven_relationships() -> None:
    assert len(ObjectType) == 9
    assert len(RelType) == 11


@pytest.mark.parametrize(
    ("object_id", "expected"),
    [
        ("LE-CONS-0001", ObjectType.LIFE_EVENT),
        ("PR-CONS-0005", ObjectType.PROCEDURE),
        ("DOC-CONS-0002", ObjectType.DOCUMENT),
        ("AU-GEN-0004", ObjectType.AUTHORITY),
        ("SRC-CPA-2019-GAZ", ObjectType.SOURCE),
        ("XX-CONS-0001", None),
        ("PR-CONS-5", None),
        ("pr-cons-0001", None),
    ],
)
def test_identifier_formats(object_id: str, expected: ObjectType | None) -> None:
    assert type_of_id(object_id) is expected


@pytest.mark.parametrize(
    ("text", "foreign"),
    [
        ("See https://consumerhelpline.gov.in/public/ for help.", []),
        ("Search indiacode.nic.in for the Act.", []),
        ("Write to help@example.org.", []),  # an e-mail address is not a URL
        ("s. 35(1) and e.g. rule 4 apply.", []),
        ("Visit www.shop-refunds.com now", ["www.shop-refunds.com"]),
        ("Ask at http://egazette.gov.in.evil.example/x", ["http://egazette.gov.in.evil.example/x"]),
        ("File at https://edaakhil.nic.in", []),  # added by P-1
        ("Rules at consumeraffairs.gov.in/acts-and-rules", []),  # added by P-1
        (
            "Ask at https://consumeraffairs.gov.in.evil.example",
            ["https://consumeraffairs.gov.in.evil.example"],
        ),
    ],
)
def test_plain_summary_url_allow_list(text: str, foreign: list[str]) -> None:
    assert foreign_urls(text) == foreign


def test_yaml_one_point_two_booleans() -> None:
    data = parse_yaml("a: yes\nb: no\nc: on\nd: true\ne: False\n")
    assert data == {"a": "yes", "b": "no", "c": "on", "d": True, "e": False}
