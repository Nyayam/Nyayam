"""Alembic environment (W02-04).

Migrations are plain SQL (``op.execute``): the DDL in docs/DATABASE_SCHEMA.md is normative, and a
migration must not change when application models change later. Connection URL:
``KS_MIGRATION_DATABASE_URL`` (the owner role, which may create schemas) or ``KS_DATABASE_URL``. It is never
logged.
"""

from __future__ import annotations

import os

from alembic import context
from sqlalchemy import create_engine, pool


def _url() -> str:
    url = os.environ.get("KS_MIGRATION_DATABASE_URL") or os.environ.get("KS_DATABASE_URL")
    if not url:
        raise RuntimeError("set KS_MIGRATION_DATABASE_URL (or KS_DATABASE_URL) to run migrations")
    return url


def run_migrations_offline() -> None:
    context.configure(url=_url(), literal_binds=True, transaction_per_migration=True)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    engine = create_engine(_url(), poolclass=pool.NullPool)
    with engine.connect() as connection:
        context.configure(connection=connection, transaction_per_migration=True)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
