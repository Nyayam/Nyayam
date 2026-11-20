"""FastAPI application factory.

Run locally with ``uv run uvicorn app.main:app --reload``.
"""

from __future__ import annotations

from functools import partial

from fastapi import FastAPI

from app.api.health import ReadinessCheck
from app.api.health import router as health_router
from app.config import Settings, get_settings
from app.db import create_db_engine, database_ready


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the application. Tests pass their own ``Settings``; production uses the environment."""
    settings = settings or get_settings()
    app = FastAPI(
        title=settings.app_name,
        version=settings.version,
        # Interactive docs only outside production (SECURITY_SPECIFICATION: minimal attack surface).
        docs_url=None if settings.environment == "production" else "/docs",
        redoc_url=None,
        openapi_url=None if settings.environment == "production" else "/openapi.json",
    )
    app.state.settings = settings
    readiness_checks: dict[str, ReadinessCheck] = {}
    if settings.database_url is not None:
        readiness_checks["database"] = partial(database_ready, create_db_engine(settings))
    app.state.readiness_checks = readiness_checks
    app.include_router(health_router)
    return app


app = create_app()
