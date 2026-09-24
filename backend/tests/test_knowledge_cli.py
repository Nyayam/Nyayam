"""``ks validate`` and ``ks schema`` end to end (W02-05)."""

from __future__ import annotations

import json
import re
from pathlib import Path

import jsonschema
import pytest

from app.knowledge.cli import main
from app.knowledge.yaml_io import parse_yaml

REPO = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures" / "knowledge"
SCHEMA_DIR = REPO / "content" / "schema"
LINE = re.compile(r"^(?P<path>.+?\.yaml):\d+: \[(SCHEMA|YAML|Y\d|REF|DUP|G\d)\] ")


def test_validate_accepts_the_valid_fixture(capsys: pytest.CaptureFixture[str]) -> None:
    assert main(["validate", str(FIXTURES / "valid")]) == 0
    assert capsys.readouterr().out.strip().endswith("2 file(s), 0 problem(s): OK")


def test_validate_rejects_every_negative_fixture_and_names_file_line_and_rule(
    capsys: pytest.CaptureFixture[str],
) -> None:
    assert main(["validate", "--schema-only", str(FIXTURES / "invalid")]) == 1
    lines = capsys.readouterr().out.strip().splitlines()
    problems, summary = lines[:-1], lines[-1]
    assert "problem(s): FAILED" in summary
    assert problems and all(LINE.match(line) for line in problems), problems
    reported_files = {Path(m["path"]).name for line in problems if (m := LINE.match(line))}
    assert reported_files == {p.name for p in (FIXTURES / "invalid").glob("*.yaml")}


def test_validate_runs_graph_rules_across_files(tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    # Only the objects file, without its passages file: G5 must report the missing passages.
    (tmp_path / "objects.yaml").write_text(
        (FIXTURES / "valid" / "objects.yaml").read_text(encoding="utf-8"), encoding="utf-8"
    )
    assert main(["validate", str(tmp_path)]) == 1
    assert "[G5]" in capsys.readouterr().out


def test_validate_with_no_yaml_files_passes(tmp_path: Path) -> None:
    assert main(["validate", str(tmp_path)]) == 0


def test_validate_missing_path_is_a_usage_error(tmp_path: Path) -> None:
    assert main(["validate", str(tmp_path / "missing")]) == 2


def test_committed_json_schemas_match_the_models() -> None:
    assert main(["schema", "--out", str(SCHEMA_DIR), "--check"]) == 0


def test_schema_check_fails_when_stale(tmp_path: Path) -> None:
    assert main(["schema", "--out", str(tmp_path)]) == 0
    (tmp_path / "passages.schema.json").write_text("{}\n", encoding="utf-8")
    assert main(["schema", "--out", str(tmp_path), "--check"]) == 1


def _as_json(path: Path) -> object:
    data = parse_yaml(path.read_text(encoding="utf-8"))
    return json.loads(json.dumps(data, default=str))  # dates become ISO strings, as an editor sees them


@pytest.mark.parametrize(
    ("schema", "fixture"),
    [
        ("knowledge-objects.schema.json", FIXTURES / "valid" / "objects.yaml"),
        ("passages.schema.json", FIXTURES / "valid" / "passages.yaml"),
    ],
)
def test_editor_schema_accepts_the_valid_fixture(schema: str, fixture: Path) -> None:
    validator = jsonschema.Draft202012Validator(json.loads((SCHEMA_DIR / schema).read_text(encoding="utf-8")))
    assert [e.message for e in validator.iter_errors(_as_json(fixture))] == []


def test_editor_schema_rejects_what_the_yaml_format_forbids() -> None:
    validator = jsonschema.Draft202012Validator(
        json.loads((SCHEMA_DIR / "knowledge-objects.schema.json").read_text(encoding="utf-8"))
    )
    for name in (
        "status-published-in-yaml",
        "system-field-authored-by",
        "bad-step-kind",
        "unknown-field-typo",
    ):
        assert list(validator.iter_errors(_as_json(FIXTURES / "invalid" / f"{name}.yaml"))), name


def test_ks_is_local_only() -> None:
    source = "\n".join(
        p.read_text(encoding="utf-8") for p in (REPO / "backend" / "app" / "knowledge").glob("*.py")
    )
    for forbidden in ("import requests", "import httpx", "urllib.request", "socket"):
        assert forbidden not in source
