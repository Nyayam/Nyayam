"""Golden-journey format (W02-11, H4): schema, cross-checks against the knowledge set (rule GJ)."""

from __future__ import annotations

import json
import re
from pathlib import Path

import jsonschema
import pytest

from app.knowledge.cli import validate
from app.knowledge.yaml_io import load_file, parse_yaml

REPO = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures" / "knowledge"
VALID = FIXTURES / "valid"
GRAPH = [VALID / "objects.yaml", VALID / "passages.yaml"]
EXPECT = re.compile(r"^# expect: (?P<rule>\S+) \| (?P<fragment>.*)$")
TEMPLATE = REPO / "docs" / "qa" / "templates" / "golden-journey.template.yaml"


def test_valid_golden_journeys_pass_with_their_graph() -> None:
    assert validate([VALID]) == []
    assert [g.scenario for f in sorted((VALID / "golden").glob("*.yaml")) for g in load_file(f).golden] == [
        "S1",
        "S2",
    ]


@pytest.mark.parametrize(
    "fixture", sorted((FIXTURES / "golden-invalid").glob("*.yaml")), ids=lambda p: p.stem
)
def test_golden_journey_cross_checks(fixture: Path) -> None:
    expected = [m for line in fixture.read_text(encoding="utf-8").splitlines() if (m := EXPECT.match(line))]
    assert expected, f"{fixture.name} needs '# expect:' lines"
    problems = validate([*GRAPH, fixture])
    for e in expected:
        assert any(p.rule == e["rule"] and e["fragment"] in p.message for p in problems), (
            e["fragment"],
            [p.render() for p in problems],
        )
    assert {p.rule for p in problems} == {"GJ"}  # the graph itself is still valid


def test_golden_journey_referring_to_a_missing_life_event(tmp_path: Path) -> None:
    orphan = tmp_path / "orphan.yaml"
    orphan.write_text(
        "scenario: S1\ntitle: Orphan\nlife_event: LE-TEST-0042\nexpected:\n  steps:\n"
        "    - {id: PR-TEST-0001, applicability: applies}\nsign_off: {status: draft}\n",
        encoding="utf-8",
    )
    assert [p.message for p in validate([*GRAPH, orphan])] == ["life event LE-TEST-0042 is not in the set"]


def test_editor_schema_accepts_the_valid_golden_journeys() -> None:
    schema = json.loads(
        (REPO / "content" / "schema" / "golden-journey.schema.json").read_text(encoding="utf-8")
    )
    validator = jsonschema.Draft202012Validator(schema)
    for path in sorted((VALID / "golden").glob("*.yaml")):
        data = json.loads(json.dumps(parse_yaml(path.read_text(encoding="utf-8")), default=str))
        assert [e.message for e in validator.iter_errors(data)] == [], path.name


def test_the_template_is_a_valid_golden_journey_shape() -> None:
    # The template uses placeholder ids for a real life event, so only its shape is checked here.
    loaded = load_file(TEMPLATE)
    assert loaded.problems == []
    assert len(loaded.golden) == 1
