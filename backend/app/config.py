"""Application configuration.

Settings come from environment variables prefixed ``KS_`` (for example ``KS_ENVIRONMENT=test``), and
optionally from a local ``.env`` file, which is never committed. There are no secrets in code and no
defaults that reach external services.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import SecretStr, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

from app import __version__


class Settings(BaseSettings):
    """Runtime settings. Later tasks add fields (database URL, model paths) together with their specs."""

    model_config = SettingsConfigDict(env_prefix="KS_", env_file=".env", extra="ignore", frozen=True)

    app_name: str = "Nyayam API"
    environment: Literal["development", "test", "staging", "production"] = "development"
    version: str = __version__
    # SQLAlchemy URL, e.g. ``postgresql+psycopg://nyayam_app:<password>@db:5432/nyayam``. Kept secret so
    # it never appears in logs or reprs. Required outside development and test (DATABASE_SCHEMA §5).
    database_url: SecretStr | None = None
    # Local model files (W03-07, DEC-031). Unset means: in development and test, the repository layout
    # (``ml/model_manifest.json``, paths relative to the repository root); in staging and production, the
    # container layout (absolute ``/models/...`` paths). Every file is SHA-256 verified before use.
    models_manifest: Path | None = None
    models_root: Path | None = None
    models_layout: Literal["dev", "container"] | None = None

    @model_validator(mode="after")
    def _database_required_when_deployed(self) -> Settings:
        if self.environment in ("staging", "production") and self.database_url is None:
            raise ValueError("KS_DATABASE_URL is required in staging and production")
        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings (cached; tests clear the cache when they need different values)."""
    return Settings()
