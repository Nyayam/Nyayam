"""Database engine and the database readiness check.

The engine is created lazily from ``Settings.database_url``. The readiness check runs ``SELECT 1`` with a
short connect timeout so that ``/readyz`` answers quickly when PostgreSQL is down.
"""

from __future__ import annotations

from sqlalchemy import Engine, create_engine, text

from app.config import Settings

CONNECT_TIMEOUT_SECONDS = 3


def create_db_engine(settings: Settings) -> Engine:
    if settings.database_url is None:
        raise RuntimeError("KS_DATABASE_URL is not configured")
    return create_engine(
        settings.database_url.get_secret_value(),
        pool_pre_ping=True,
        connect_args={"connect_timeout": CONNECT_TIMEOUT_SECONDS},
    )


def database_ready(engine: Engine) -> bool:
    with engine.connect() as connection:
        result: int = connection.execute(text("SELECT 1")).scalar_one()
        return result == 1
