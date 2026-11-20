import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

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


# Nothing listens on port 1; connect_timeout keeps the probe fast.
UNREACHABLE_DB = "postgresql+psycopg://nobody:nopass@127.0.0.1:1/none"


def test_docs_disabled_in_production() -> None:
    prod = client(environment="production", database_url=UNREACHABLE_DB)
    assert prod.get("/docs").status_code == 404
    assert prod.get("/openapi.json").status_code == 404


def test_settings_read_env_prefix(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("KS_ENVIRONMENT", "staging")
    monkeypatch.setenv("KS_DATABASE_URL", UNREACHABLE_DB)
    assert Settings().environment == "staging"


@pytest.mark.parametrize("environment", ["staging", "production"])
def test_database_url_required_when_deployed(environment: str) -> None:
    with pytest.raises(ValidationError, match="KS_DATABASE_URL is required"):
        Settings(environment=environment)  # type: ignore[arg-type]


def test_database_url_is_never_rendered() -> None:
    settings = Settings(environment="test", database_url=UNREACHABLE_DB)  # type: ignore[arg-type]
    assert "nopass" not in repr(settings)
    assert "nopass" not in str(settings.model_dump())


def test_readyz_reports_unreachable_database_without_details() -> None:
    r = client(database_url=UNREACHABLE_DB).get("/readyz")
    assert r.status_code == 503
    assert r.json() == {"status": "not_ready", "checks": {"database": False}}
    assert "127.0.0.1" not in r.text
    assert "nopass" not in r.text
