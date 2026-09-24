from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def client(**overrides: object) -> TestClient:
    values: dict[str, object] = {"environment": "test", **overrides}
    return TestClient(create_app(Settings(**values)))  # type: ignore[arg-type]


def test_healthz_ok() -> None:
    r = client().get("/healthz")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_readyz_ready_when_all_checks_pass() -> None:
    c = client()
    c.app.state.readiness_checks["db"] = lambda: True  # type: ignore[attr-defined]
    r = c.get("/readyz")
    assert r.status_code == 200
    assert r.json() == {"status": "ready", "checks": {"db": True}}


def test_readyz_503_when_a_check_fails_or_raises() -> None:
    c = client()

    def broken() -> bool:
        raise RuntimeError("connection refused with internal detail")

    c.app.state.readiness_checks["db"] = broken  # type: ignore[attr-defined]
    c.app.state.readiness_checks["release"] = lambda: False  # type: ignore[attr-defined]
    r = c.get("/readyz")
    assert r.status_code == 503
    assert r.json() == {"status": "not_ready", "checks": {"db": False, "release": False}}
    assert "internal detail" not in r.text  # no internal details leak


def test_docs_disabled_in_production() -> None:
    r = client(environment="production").get("/docs")
    assert r.status_code == 404
    assert client(environment="production").get("/openapi.json").status_code == 404


def test_settings_read_env_prefix(monkeypatch: object) -> None:
    import pytest

    mp: pytest.MonkeyPatch = monkeypatch  # type: ignore[assignment]
    mp.setenv("KS_ENVIRONMENT", "staging")
    assert Settings().environment == "staging"
