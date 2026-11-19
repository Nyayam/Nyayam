"""T-KG-03: graph integrity rules G1-G9, one positive and at least one negative fixture each (W02-06).

The positive fixture is the complete fictional graph in tests/fixtures/knowledge/valid/. Each negative
fixture is that graph with one deliberate defect, and the test checks that exactly the expected rule fires.
"""

from __future__ import annotations

from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest

from app.knowledge.conditions import Truth, evaluate
from app.knowledge.integrity import (
    Snapshot,
    Violation,
    check,
    g1_single_entry,
    g2_acyclic,
    g3_no_orphan_steps,
    g4_cites_a_source,
    g5_passage_in_current_version,
    g6_known_facts,
    g7_no_dead_end,
    g8_no_outdated_citation,
    g9_questions_used,
    ref_targets_exist,
)
from app.knowledge.model import (
    ClarifyingQuestion,
    Condition,
    ConditionPayload,
    KnowledgeObjectBase,
    LifeEvent,
    PassageSet,
    Procedure,
    PubStatus,
    Relation,
    RelType,
)
from app.knowledge.yaml_io import load_file

VALID = Path(__file__).parent / "fixtures" / "knowledge" / "valid"


def load_valid() -> tuple[dict[str, KnowledgeObjectBase], list[PassageSet]]:
    objects: dict[str, KnowledgeObjectBase] = {}
    passages: list[PassageSet] = []
    for path in sorted(VALID.glob("*.yaml")):
        loaded = load_file(path)
        assert loaded.problems == []
        objects.update({o.id: o for o in loaded.objects})
        passages.extend(loaded.passage_sets)
    return objects, passages


def snapshot(objects: dict[str, KnowledgeObjectBase], passages: list[PassageSet]) -> Snapshot:
    snap, duplicates = Snapshot.build(objects.values(), passages)
    assert duplicates == []
    return snap


def change(obj: KnowledgeObjectBase, **update: Any) -> KnowledgeObjectBase:
    return obj.model_copy(update=update)


def add_relation(obj: KnowledgeObjectBase, **relation: Any) -> KnowledgeObjectBase:
    return change(obj, relations=[*obj.relations, Relation(**relation)])


def without(obj: KnowledgeObjectBase, rel_type: RelType) -> KnowledgeObjectBase:
    return change(obj, relations=[r for r in obj.relations if r.type is not rel_type])


def condition(object_id: str, expression: dict[str, Any]) -> Condition:
    return Condition.model_validate(
        {
            "id": object_id,
            "type": "Condition",
            "version": 1,
            "status": "draft",
            "title": "Fixture condition",
            "life_events": ["LE-TEST-0001"],
            "jurisdiction": "IN",
            "language": "en",
            "next_review_due": "2027-03-31",
            "payload": {"expression": expression, "description": "Fixture."},
            "relations": [{"type": "CITES", "to": "SRC-TEST-ACT", "passage_id": "TESTACT-S2"}],
        }
    )


# ------------------------------------------------------------------------------ positive

RULES: dict[str, Callable[[Snapshot], list[Violation]]] = {
    "REF": ref_targets_exist,
    "G1": g1_single_entry,
    "G2": g2_acyclic,
    "G3": g3_no_orphan_steps,
    "G4": g4_cites_a_source,
    "G5": g5_passage_in_current_version,
    "G6": g6_known_facts,
    "G7": g7_no_dead_end,
    "G8": g8_no_outdated_citation,
    "G9": g9_questions_used,
}


@pytest.mark.parametrize("rule", sorted(RULES))
def test_positive_fixture_passes_each_rule(rule: str) -> None:
    assert RULES[rule](snapshot(*load_valid())) == []


def test_positive_fixture_passes_all_rules_in_draft_mode() -> None:
    assert check(snapshot(*load_valid())) == []


def test_release_mode_needs_published_objects_and_sources() -> None:
    fired = {v.rule for v in check(snapshot(*load_valid()), release=True)}
    assert fired == {"REL", "G4"}


def test_release_mode_passes_when_everything_is_published() -> None:
    objects, passages = load_valid()
    reviewed = {
        "status": PubStatus.PUBLISHED,
        "authored_by": "author-1",
        "reviewed_by": "reviewer-1",
    }
    published = {k: change(o, **reviewed) for k, o in objects.items()}
    assert check(snapshot(published, passages), release=True) == []


# ------------------------------------------------------------------------------ negative: one defect each


def defect_g1_two_entries(o: dict[str, KnowledgeObjectBase]) -> None:
    o["LE-TEST-0001"] = add_relation(o["LE-TEST-0001"], type=RelType.HAS_PROCEDURE, to="PR-TEST-0002")


def defect_g1_entry_mismatch(o: dict[str, KnowledgeObjectBase]) -> None:
    le = o["LE-TEST-0001"]
    assert isinstance(le, LifeEvent)
    o["LE-TEST-0001"] = change(le, payload=le.payload.model_copy(update={"entry_step": "PR-TEST-0002"}))


def defect_g2_cycle(o: dict[str, KnowledgeObjectBase]) -> None:
    o["PR-TEST-0005"] = add_relation(o["PR-TEST-0005"], type=RelType.NEXT_STEP, to="PR-TEST-0002")


def defect_g3_orphan(o: dict[str, KnowledgeObjectBase]) -> None:
    o["PR-TEST-0099"] = change(o["PR-TEST-0006"], id="PR-TEST-0099")


def defect_g4_no_citation(o: dict[str, KnowledgeObjectBase]) -> None:
    o["DU-TEST-0001"] = without(o["DU-TEST-0001"], RelType.CITES)


def defect_g5_unknown_passage(o: dict[str, KnowledgeObjectBase]) -> None:
    doc = without(o["DOC-TEST-0001"], RelType.CITES)
    o["DOC-TEST-0001"] = add_relation(doc, type=RelType.CITES, to="SRC-TEST-ACT", passage_id="TESTACT-S9")


def defect_g5_passage_of_an_older_version(o: dict[str, KnowledgeObjectBase]) -> None:
    o["SRC-TEST-ACT"] = change(o["SRC-TEST-ACT"], version=2, change_note="Fixture: new version")


def defect_g6_unknown_fact(o: dict[str, KnowledgeObjectBase]) -> None:
    o["CD-TEST-0099"] = condition("CD-TEST-0099", {"fact": "colour", "op": "eq", "value": "red"})


def defect_g6_impossible_value(o: dict[str, KnowledgeObjectBase]) -> None:
    o["CD-TEST-0099"] = condition("CD-TEST-0099", {"fact": "purchase_channel", "op": "eq", "value": "onlien"})


def defect_g6_order_on_text_answers(o: dict[str, KnowledgeObjectBase]) -> None:
    o["CD-TEST-0099"] = condition("CD-TEST-0099", {"fact": "purchase_channel", "op": "lt", "value": 3})


def defect_g7_dead_end(o: dict[str, KnowledgeObjectBase]) -> None:
    # Both branches after PR-TEST-0004 now need "seller replied = yes": the answer "no" leads nowhere.
    cd = o["CD-TEST-0003"]
    assert isinstance(cd, Condition)
    expression = {"fact": "seller_replied", "op": "eq", "value": "yes"}
    o["CD-TEST-0003"] = change(cd, payload=ConditionPayload(expression=expression, description="Fixture."))  # type: ignore[arg-type]


def defect_g8_superseded_source(o: dict[str, KnowledgeObjectBase]) -> None:
    old = change(o["SRC-TEST-ACT"], id="SRC-TEST-OLD", status=PubStatus.SUPERSEDED, reviewed_by="reviewer-1")
    o["SRC-TEST-OLD"] = old
    o["RT-TEST-0001"] = add_relation(o["RT-TEST-0001"], type=RelType.CITES, to="SRC-TEST-OLD", locator="s. 1")


def defect_g9_unused_question(o: dict[str, KnowledgeObjectBase]) -> None:
    le = o["LE-TEST-0001"]
    assert isinstance(le, LifeEvent)
    extra = ClarifyingQuestion(
        key="unused_question", text="Fixture?", kind="yes_no", required=False, why_we_ask="Fixture."
    )
    payload = le.payload.model_copy(
        update={"clarifying_questions": [*le.payload.clarifying_questions, extra]}
    )
    o["LE-TEST-0001"] = change(le, payload=payload)


def defect_ref_missing_target(o: dict[str, KnowledgeObjectBase]) -> None:
    o["PR-TEST-0001"] = add_relation(o["PR-TEST-0001"], type=RelType.REQUIRES, to="DOC-TEST-0099")


DEFECTS: list[tuple[Callable[[dict[str, KnowledgeObjectBase]], None], str, str, str]] = [
    (defect_g1_two_entries, "G1", "LE-TEST-0001", "exactly one HAS_PROCEDURE edge, has 2"),
    (defect_g1_entry_mismatch, "G1", "LE-TEST-0001", "differs from entry_step PR-TEST-0002"),
    (defect_g2_cycle, "G2", "LE-TEST-0001", "-> PR-TEST-0005 -> PR-TEST-0002"),
    (defect_g3_orphan, "G3", "PR-TEST-0099", "not reachable"),
    (defect_g4_no_citation, "G4", "DU-TEST-0001", "needs at least one CITES"),
    (defect_g5_unknown_passage, "G5", "DOC-TEST-0001", "passage TESTACT-S9 is not in SRC-TEST-ACT version 1"),
    (
        defect_g5_passage_of_an_older_version,
        "G5",
        "AU-TEST-0001",
        "no passages loaded for SRC-TEST-ACT version 2",
    ),
    (defect_g6_unknown_fact, "G6", "CD-TEST-0099", "fact 'colour' is not a question of LE-TEST-0001"),
    (defect_g6_impossible_value, "G6", "CD-TEST-0099", "purchase_channel eq 'onlien': not a possible answer"),
    (defect_g6_order_on_text_answers, "G6", "CD-TEST-0099", "answers are not numbers"),
    (defect_g7_dead_end, "G7", "PR-TEST-0004", "seller_replied='no'"),
    (defect_g8_superseded_source, "G8", "RT-TEST-0001", "cites SRC-TEST-OLD, which is superseded"),
    (defect_g9_unused_question, "G9", "LE-TEST-0001", "question 'unused_question' is not used"),
    (defect_ref_missing_target, "REF", "PR-TEST-0001", "REQUIRES target DOC-TEST-0099 is not in the set"),
]


@pytest.mark.parametrize(
    ("defect", "rule", "object_id", "fragment"), DEFECTS, ids=lambda d: getattr(d, "__name__", "")
)
def test_negative_fixture_fires_exactly_its_rule(
    defect: Callable[[dict[str, KnowledgeObjectBase]], None], rule: str, object_id: str, fragment: str
) -> None:
    objects, passages = load_valid()
    defect(objects)
    violations = check(snapshot(objects, passages))
    assert {v.rule for v in violations} == {rule}, violations
    assert any(v.object_id == object_id and fragment in v.message for v in violations), violations


def test_every_rule_has_a_negative_fixture() -> None:
    assert {rule for _, rule, _, _ in DEFECTS} == set(RULES)


def test_duplicate_ids_are_reported() -> None:
    objects, _ = load_valid()
    _, duplicates = Snapshot.build([*objects.values(), objects["PR-TEST-0001"]])
    assert duplicates == [Violation("DUP", "PR-TEST-0001", "the same id appears more than once in the set")]


# ------------------------------------------------------------------------------ G7 enumeration details


def test_g7_accepts_unknown_branches_when_an_answer_is_missing() -> None:
    # Remove the explicit is_unknown alternative: an unanswered seller_replied now leaves both branches
    # UNKNOWN ("may apply"), which is not a dead end; an answered "no" still reaches PR-TEST-0006.
    objects, passages = load_valid()
    cd = objects["CD-TEST-0003"]
    assert isinstance(cd, Condition)
    expression = {"fact": "seller_replied", "op": "eq", "value": "no"}
    objects["CD-TEST-0003"] = change(
        cd, payload=ConditionPayload(expression=expression, description="Fixture.")
    )  # type: ignore[arg-type]
    assert g7_no_dead_end(snapshot(objects, passages)) == []


def test_g7_combines_the_edge_condition_with_the_target_step_condition() -> None:
    # PR-TEST-0002's unconditional branch goes to PR-TEST-0004. Guarding PR-TEST-0004 itself with
    # "purchase_channel = online" leaves "offline" with no branch.
    objects, passages = load_valid()
    objects["PR-TEST-0004"] = add_relation(
        objects["PR-TEST-0004"], type=RelType.APPLIES_IF, to="CD-TEST-0001"
    )
    violations = g7_no_dead_end(snapshot(objects, passages))
    assert [v.object_id for v in violations] == ["PR-TEST-0002"]
    assert "purchase_channel='offline'" in violations[0].message


def test_decision_point_step_is_a_procedure() -> None:
    objects, _ = load_valid()
    step = objects["PR-TEST-0004"]
    assert isinstance(step, Procedure)
    assert len(step.relations_of(RelType.NEXT_STEP)) == 2


# ---------------------------------------------------------------- condition evaluator (used by G7)

T, F, U = Truth.TRUE, Truth.FALSE, Truth.UNKNOWN


def expr(data: dict[str, Any]) -> Any:
    return ConditionPayload.model_validate({"expression": data, "description": "x"}).expression


@pytest.mark.parametrize(
    ("expression", "answers", "expected"),
    [
        ({"fact": "a", "op": "eq", "value": "x"}, {"a": "x"}, T),
        ({"fact": "a", "op": "eq", "value": "x"}, {"a": "y"}, F),
        ({"fact": "a", "op": "eq", "value": "x"}, {}, U),
        ({"fact": "a", "op": "neq", "value": "x"}, {}, U),
        ({"fact": "a", "op": "is_unknown"}, {}, T),
        ({"fact": "a", "op": "is_unknown"}, {"a": "x"}, F),
        ({"fact": "a", "op": "in", "value": ["x", "y"]}, {"a": "y"}, T),
        ({"fact": "n", "op": "lte", "value": 730}, {"n": 730}, T),
        ({"fact": "n", "op": "gt", "value": 730}, {"n": 730}, F),
        ({"fact": "n", "op": "lt", "value": 10}, {"n": "ten"}, U),  # type mismatch is never a silent FALSE
        (
            {"all": [{"fact": "a", "op": "eq", "value": "x"}, {"fact": "b", "op": "eq", "value": "y"}]},
            {"a": "z"},
            F,
        ),
        (
            {"all": [{"fact": "a", "op": "eq", "value": "x"}, {"fact": "b", "op": "eq", "value": "y"}]},
            {"a": "x"},
            U,
        ),
        (
            {"any": [{"fact": "a", "op": "eq", "value": "x"}, {"fact": "b", "op": "eq", "value": "y"}]},
            {"a": "x"},
            T,
        ),
        (
            {"any": [{"fact": "a", "op": "eq", "value": "x"}, {"fact": "b", "op": "eq", "value": "y"}]},
            {"a": "z"},
            U,
        ),
        ({"not": {"fact": "a", "op": "eq", "value": "x"}}, {}, U),
        ({"not": {"fact": "a", "op": "eq", "value": "x"}}, {"a": "y"}, T),
    ],
)
def test_three_valued_evaluation(
    expression: dict[str, Any], answers: dict[str, Any], expected: Truth
) -> None:
    assert evaluate(expr(expression), answers) is expected


def test_knowledge_model_example_expression() -> None:  # KNOWLEDGE_MODEL §2.4
    e = expr(
        {
            "all": [
                {"fact": "purchase_channel", "op": "eq", "value": "online"},
                {
                    "any": [
                        {"fact": "contacted_seller", "op": "eq", "value": "yes"},
                        {"fact": "days_since_purchase", "op": "lte", "value": 730},
                    ]
                },
            ]
        }
    )
    assert evaluate(e, {"purchase_channel": "online", "days_since_purchase": 100}) is T
    assert evaluate(e, {"purchase_channel": "offline"}) is F
    assert evaluate(e, {"purchase_channel": "online"}) is U


@pytest.mark.parametrize(
    "predicate",
    [
        {"fact": "item_count", "op": "eq", "value": True},
        {"fact": "item_count", "op": "neq", "value": False},
        {"fact": "item_count", "op": "in", "value": [True]},
    ],
)
def test_g6_a_bool_is_not_a_possible_answer_to_a_number_question(predicate: dict[str, Any]) -> None:
    # Python's True == 1 must not let G6 accept a value that the evaluator (W03-03) never matches.
    objects, passages = load_valid()
    le = objects["LE-TEST-0001"]
    assert isinstance(le, LifeEvent)
    counted = ClarifyingQuestion.model_validate(
        {
            "key": "item_count",
            "text": "Fixture: how many items?",
            "kind": "single_choice",
            "options": [{"value": 0, "label": "None"}, {"value": 1, "label": "One"}],
            "required": False,
            "why_we_ask": "Fixture.",
        }
    )
    payload = le.payload.model_copy(
        update={"clarifying_questions": [*le.payload.clarifying_questions, counted]}
    )
    objects["LE-TEST-0001"] = change(le, payload=payload)
    objects["CD-TEST-0099"] = condition("CD-TEST-0099", predicate)
    violations = g6_known_facts(snapshot(objects, passages))
    assert [(v.object_id, "not" in v.message and "possible answer" in v.message) for v in violations] == [
        ("CD-TEST-0099", True)
    ]
