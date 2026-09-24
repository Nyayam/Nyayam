"""Deployment policy for ``deploy/compose.yaml`` and the Dockerfiles (W02-01; ADR-0012; baseline §12A L2/L8).

* Every image and base image is pinned by digest.
* Every network is internal, except ``edge``, whose ``internal`` flag the offline profile switches on.
* Only the proxy publishes a port, and only on 127.0.0.1.
* No literal secrets: passwords come from ``deploy/.env`` through variable substitution.
* Runtime containers carry the Hugging Face offline variables.
"""

from __future__ import annotations

import re
from pathlib import Path
from typing import Any

import yaml

REPO = Path(__file__).resolve().parents[2]
COMPOSE: dict[str, Any] = yaml.safe_load((REPO / "deploy" / "compose.yaml").read_text(encoding="utf-8"))
SERVICES: dict[str, dict[str, Any]] = COMPOSE["services"]
DOCKERFILES = [REPO / "backend" / "Dockerfile", REPO / "deploy" / "proxy" / "Dockerfile"]
DIGEST = re.compile(r"@sha256:[0-9a-f]{64}$")
OFFLINE_ENV = {"HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "HF_HUB_DISABLE_TELEMETRY": "1"}


def test_every_pulled_image_is_pinned_by_digest() -> None:
    pulled = {name: s["image"] for name, s in SERVICES.items() if "build" not in s}
    assert pulled, "expected at least the database image"
    assert {n: i for n, i in pulled.items() if not DIGEST.search(i)} == {}


def test_every_dockerfile_base_image_is_pinned_by_digest() -> None:
    for dockerfile in DOCKERFILES:
        bases = re.findall(r"^FROM\s+(\S+)", dockerfile.read_text(encoding="utf-8"), flags=re.MULTILINE)
        assert bases, dockerfile
        assert [b for b in bases if not DIGEST.search(b)] == [], dockerfile


def test_networks_are_internal_except_the_switchable_edge() -> None:
    networks: dict[str, dict[str, Any]] = COMPOSE["networks"]
    assert networks.pop("edge") == {"internal": "${KS_EDGE_INTERNAL:-false}"}
    assert {name: n.get("internal") for name, n in networks.items() if n.get("internal") is not True} == {}


def test_only_the_proxy_touches_the_edge_and_publishes_on_loopback() -> None:
    on_edge = {name for name, s in SERVICES.items() if "edge" in s.get("networks", [])}
    assert on_edge == {"proxy", "offline-runner"}
    published = {name: s["ports"] for name, s in SERVICES.items() if "ports" in s}
    assert list(published) == ["proxy"]
    assert all(str(p).startswith("127.0.0.1:") for p in published["proxy"])


def test_no_literal_secrets_in_compose() -> None:
    for name, service in SERVICES.items():
        for key, value in (service.get("environment") or {}).items():
            if "PASSWORD" in key or "DATABASE_URL" in key:
                assert "${" in str(value), f"{name}.{key} must come from deploy/.env"


def test_runtime_containers_set_the_offline_variables() -> None:
    for name in ("api", "explainer"):
        env = SERVICES[name]["environment"]
        assert {k: env.get(k) for k in OFFLINE_ENV} == OFFLINE_ENV, name


def test_env_file_is_ignored_and_only_the_example_is_tracked() -> None:
    gitignore = (REPO / ".gitignore").read_text(encoding="utf-8").splitlines()
    assert ".env" in gitignore
    assert "!.env.example" in gitignore
