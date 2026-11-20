"""Architecture contract tests (constraint C1 / DEC-015 / T-JG-07; constraint C3).

The positive test runs import-linter on the real code. The negative tests copy the package into a temporary
directory, plant a forbidden import and prove that the contract really fails. This guards against a contract
that silently passes because of a misconfiguration.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
LINT_IMPORTS = shutil.which("lint-imports", path=str(Path(sys.executable).parent))


def run_lint_imports(cwd: Path) -> subprocess.CompletedProcess[str]:
    assert LINT_IMPORTS, "lint-imports is not installed in the test environment"
    env = {**os.environ, "PYTHONPATH": str(cwd)}
    return subprocess.run(
        [LINT_IMPORTS, "--config", str(cwd / "pyproject.toml"), "--no-cache"],
        cwd=cwd,
        env=env,
        capture_output=True,
        text=True,
        check=False,
    )


def test_contracts_hold_on_real_code() -> None:
    r = run_lint_imports(BACKEND)
    assert r.returncode == 0, r.stdout + r.stderr
    assert "BROKEN" not in r.stdout


def test_c1_contract_is_configured_for_every_ml_module() -> None:
    cfg = tomllib.loads((BACKEND / "pyproject.toml").read_text(encoding="utf-8"))
    contracts = cfg["tool"]["importlinter"]["contracts"]
    journey = next(c for c in contracts if c["source_modules"] == ["app.journey"])
    for forbidden in (
        "app.classify",
        "app.retrieval",
        "app.explain",
        "sklearn",
        "sentence_transformers",
        "transformers",
        "torch",
        "llama_cpp",
    ):
        assert forbidden in journey["forbidden_modules"]


def test_a2_contract_covers_the_citizen_read_path() -> None:
    """A2: citizen-facing code reads the active release only, never through the staff repositories."""
    cfg = tomllib.loads((BACKEND / "pyproject.toml").read_text(encoding="utf-8"))
    contracts = cfg["tool"]["importlinter"]["contracts"]
    a2 = next(c for c in contracts if c["name"].startswith("A2: citizen side"))
    assert a2["forbidden_modules"] == ["app.knowledge.repository"]
    for module in (
        "app.api",
        "app.knowledge.active_release",
        "app.journey",
        "app.clarify",
        "app.retrieval",
        "app.explain",
    ):
        assert module in a2["source_modules"]


@pytest.mark.parametrize(
    ("planted_file", "source", "expected_contract"),
    [
        ("app/journey/_violation.py", "from app import classify  # noqa\n", "C1: journey engine"),
        ("app/journey/_violation.py", "from app.explain import __doc__  # noqa\n", "C1: journey engine"),
        ("app/journey/_violation.py", "import sklearn  # noqa\n", "C1: journey engine"),
        ("app/journey/_violation.py", "import sentence_transformers  # noqa\n", "C1: journey engine"),
        ("app/knowledge/_violation.py", "import app.retrieval  # noqa\n", "C1/C2: knowledge platform"),
        ("app/classify/_violation.py", "import openai  # noqa\n", "C3: no hosted-AI SDKs"),
        ("app/classify/_violation.py", "import huggingface_hub  # noqa\n", "C3: no hosted-AI SDKs"),
        ("app/journey/_violation.py", "from app.knowledge import repository  # noqa\n", "A2: citizen side"),
        ("app/clarify/_violation.py", "import app.knowledge.repository  # noqa\n", "A2: citizen side"),
        ("app/knowledge/active_release.py", "import app.knowledge.repository  # noqa\n", "A2: citizen side"),
        ("app/api/_violation.py", "from app.knowledge import repository  # noqa\n", "A2: citizen side"),
    ],
)
def test_contract_fails_on_planted_violation(
    tmp_path: Path, planted_file: str, source: str, expected_contract: str
) -> None:
    shutil.copytree(BACKEND / "app", tmp_path / "app")
    shutil.copy(BACKEND / "pyproject.toml", tmp_path / "pyproject.toml")
    (tmp_path / planted_file).write_text(source, encoding="utf-8")
    r = run_lint_imports(tmp_path)
    assert r.returncode != 0, f"contract did not catch {source!r}:\n{r.stdout}"
    assert expected_contract in r.stdout
    assert "BROKEN" in r.stdout
