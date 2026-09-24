"""Application configuration.

Settings come from environment variables prefixed ``KS_`` (for example ``KS_ENVIRONMENT=test``), and
optionally from a local ``.env`` file, which is never committed. There are no secrets in code and no
defaults that reach external services.
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict

from app import __version__


class Settings(BaseSettings):
    """Runtime settings. Later tasks add fields (database URL, model paths) together with their specs."""

    model_config = SettingsConfigDict(env_prefix="KS_", env_file=".env", extra="ignore", frozen=True)

    app_name: str = "KanoonSetu API"
    environment: Literal["development", "test", "staging", "production"] = "development"
    version: str = __version__


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the process-wide settings (cached; tests clear the cache when they need different values)."""
    return Settings()
