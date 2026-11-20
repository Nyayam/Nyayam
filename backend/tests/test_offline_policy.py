"""T-OFF-05: static check of runtime code for the local-only rule (PRE_IMPLEMENTATION_BASELINE §12A.6).

Runtime code under ``backend/app`` must not contain:
- ``from_pretrained``, in any form; models load only from a verified local path (DEC-031, W03-07);
- Hugging Face Hub model IDs, such as ``intfloat/multilingual-e5-small`` (MODEL_REGISTRY MR-3);
- external URLs, apart from the reviewed literals in ``ALLOWED_URLS``;
- imports of hosted-AI SDKs, including the ``google`` sub-packages that import-linter cannot forbid.

The check is an AST walk, so comments and docstrings that *name* a forbidden thing do not count. The
planted cases prove that it catches each kind of violation.
"""

from __future__ import annotations

import ast
import json
import re
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
APP = BACKEND / "app"
MANIFEST = BACKEND.parent / "ml" / "model_manifest.json"

# Organisations of every model the project has used or evaluated (ml/MODEL_REGISTRY.md), plus the ones in
# the manifest's provenance blocks (read below), so that a new model's Hub name is caught as well.
EVALUATED_ORGS = {"intfloat", "BAAI", "unsloth", "Qwen", "sentence-transformers", "cross-encoder"}
HOSTED_AI_MODULES = {
    "openai",
    "anthropic",
    "google.generativeai",
    "google.genai",
    "groq",
    "cohere",
    "together",
    "replicate",
    "mistralai",
    "litellm",
    "ollama",
    "huggingface_hub",
}
# (file relative to app/, literal) pairs that contain a URL and were reviewed. Neither is ever fetched.
ALLOWED_URLS = {
    ("knowledge/json_schema.py", "https://json-schema.org/draft/2020-12/schema"),  # JSON Schema dialect id
    ("knowledge/model.py", "https://"),  # f"https://{url}" only lets urlsplit parse a bare host name
}


def hub_orgs() -> set[str]:
    orgs = set(EVALUATED_ORGS)
    for model in json.loads(MANIFEST.read_text(encoding="utf-8"))["models"]:
        source = model.get("source", {})
        for name in (source.get("repo"), str(source.get("base_model", "")).split("@")[0]):
            if name and "/" in name:
                orgs.add(name.split("/")[0])
    return orgs


def _docstrings(tree: ast.AST) -> set[int]:
    nodes = (ast.Module, ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)
    found = set()
    for node in ast.walk(tree):
        if isinstance(node, nodes) and node.body:
            first = node.body[0]
            if isinstance(first, ast.Expr) and isinstance(first.value, ast.Constant):
                found.add(id(first.value))
    return found


def _imported(node: ast.Import | ast.ImportFrom) -> list[str]:
    if isinstance(node, ast.Import):
        return [a.name for a in node.names]
    base = node.module or ""
    return [base, *(f"{base}.{a.name}" for a in node.names)]


def violations(source: str, relative: str) -> list[str]:
    """Every T-OFF-05 violation in one source file, as ``file:line: kind: detail``."""
    tree = ast.parse(source)
    docstrings = _docstrings(tree)
    orgs = "|".join(re.escape(o) for o in sorted(hub_orgs()))
    hub_id = re.compile(rf"(?<![\w/.-])(?:{orgs})/[\w.-]*")
    out: list[str] = []
    for node in ast.walk(tree):
        line = getattr(node, "lineno", 0)
        if (isinstance(node, ast.Attribute) and node.attr == "from_pretrained") or (
            isinstance(node, ast.Name) and node.id == "from_pretrained"
        ):
            out.append(f"{relative}:{line}: from_pretrained (load from a verified local path instead)")
        elif isinstance(node, ast.Import | ast.ImportFrom):
            for name in _imported(node):
                if any(name == m or name.startswith(f"{m}.") for m in HOSTED_AI_MODULES):
                    out.append(f"{relative}:{line}: hosted-AI SDK import: {name}")
        elif isinstance(node, ast.Constant) and isinstance(node.value, str) and id(node) not in docstrings:
            text = node.value
            if match := hub_id.search(text):
                out.append(f"{relative}:{line}: Hub model ID: {match.group(0)}")
            if re.search(r"https?://", text) and (relative, text) not in ALLOWED_URLS:
                out.append(f"{relative}:{line}: external URL: {text[:60]}")
    return out


def app_files() -> list[Path]:
    return sorted(APP.rglob("*.py"))


def test_runtime_code_has_no_offline_policy_violation() -> None:
    found = [
        v
        for f in app_files()
        for v in violations(f.read_text(encoding="utf-8"), f.relative_to(APP).as_posix())
    ]
    assert found == []


def test_the_check_covers_the_runtime_code() -> None:
    names = {f.relative_to(APP).as_posix() for f in app_files()}
    assert {"main.py", "model_registry.py", "knowledge/model.py"} <= names


def test_hub_orgs_include_the_manifest_provenance() -> None:
    assert {"intfloat", "BAAI", "unsloth", "Qwen"} <= hub_orgs()


@pytest.mark.parametrize(
    ("source", "expected"),
    [
        ("from transformers import AutoModel\nm = AutoModel.from_pretrained(path)\n", "from_pretrained"),
        (
            "from llama_cpp import Llama\nm = Llama.from_pretrained(repo_id=r, filename=f)\n",
            "from_pretrained",
        ),
        ("load = getattr(Model, 'x')\nfrom_pretrained = load\n", "from_pretrained"),
        (
            "from sentence_transformers import SentenceTransformer\n"
            "SentenceTransformer('intfloat/multilingual-e5-small')\n",
            "Hub model ID",
        ),
        ("NAME = 'BAAI/bge-m3'\n", "Hub model ID"),
        ("NAME = f'Qwen/Qwen3-{size}'\n", "Hub model ID"),
        ("URL = 'https://huggingface.co/api/models'\n", "external URL"),
        ("URL = 'http://example.org'\n", "external URL"),
        ("import openai\n", "hosted-AI SDK"),
        ("from google import genai\n", "hosted-AI SDK"),
        ("import google.generativeai as g\n", "hosted-AI SDK"),
        ("from huggingface_hub import snapshot_download\n", "hosted-AI SDK"),
    ],
)
def test_the_check_catches_planted_violations(source: str, expected: str) -> None:
    found = violations(source, "classify/_planted.py")
    assert found, f"not caught: {source!r}"
    assert any(expected in v for v in found), found


@pytest.mark.parametrize(
    "source",
    [
        '"""Never call from_pretrained or load intfloat/multilingual-e5-small; see https://example.org."""\n',
        "# from_pretrained('intfloat/multilingual-e5-small')\nx = 1\n",
        "PATH = 'models/e5-small/'\n",
        "PATH = 'ml/inference/artifacts/emb_e5small_lr.joblib'\n",
        "import google.protobuf\n",
    ],
)
def test_the_check_ignores_documentation_and_local_paths(source: str) -> None:
    assert violations(source, "classify/_planted.py") == []


def test_only_the_reviewed_url_literals_are_allowed() -> None:
    assert (
        violations("URL = 'https://json-schema.org/draft/2020-12/schema'\n", "knowledge/json_schema.py") == []
    )
    assert violations("URL = 'https://json-schema.org/draft/2020-12/schema'\n", "classify/x.py") != []


def test_hub_id_pattern_is_anchored_to_known_organisations() -> None:
    # "ml/inference" and "1_Pooling/config.json" are local paths, not Hub IDs.
    assert re.search(r"\bintfloat/", "intfloat/multilingual-e5-small")
    assert violations("P = 'ml/inference'\nQ = '1_Pooling/config.json'\n", "classify/x.py") == []
