"""Dependency policy (constraint C3, local-only runtime): no hosted-AI SDK may be a backend dependency.

This complements the import-linter contract (which checks imports) by checking the declared and locked
dependencies. The static check of the source code, T-OFF-05 (Hub model IDs, ``from_pretrained``, external
URLs, hosted-AI imports), is ``tests/test_offline_policy.py``.
"""

from __future__ import annotations

import re
import tomllib
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
FORBIDDEN = {
    "openai",
    "anthropic",
    "google-generativeai",
    "google-genai",
    "groq",
    "cohere",
    "together",
    "replicate",
    "mistralai",
    "langchain-openai",
    "litellm",
    "ollama",
    "huggingface-hub-inference",
}


def _norm(name: str) -> str:
    return re.split(r"[<>=!~\[; ]", name.strip(), maxsplit=1)[0].lower().replace("_", "-")


def test_no_hosted_ai_sdk_declared() -> None:
    cfg = tomllib.loads((BACKEND / "pyproject.toml").read_text(encoding="utf-8"))
    declared = {_norm(d) for d in cfg["project"]["dependencies"]}
    for group in cfg.get("dependency-groups", {}).values():
        declared |= {_norm(d) for d in group if isinstance(d, str)}
    assert not declared & FORBIDDEN, declared & FORBIDDEN


def test_no_hosted_ai_sdk_locked() -> None:
    lock = BACKEND / "uv.lock"
    assert lock.exists(), "uv.lock must be committed (reproducible, pinned dependencies)"
    locked = {_norm(m) for m in re.findall(r'^name = "([^"]+)"', lock.read_text(encoding="utf-8"), re.M)}
    assert not locked & FORBIDDEN, locked & FORBIDDEN
