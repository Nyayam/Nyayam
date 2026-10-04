"""Migration 0002 (P-2 option 1, proposal): ``knowledge_object.verify`` against a real PostgreSQL.

Same setup as test_migration_0001: needs ``KS_TEST_DATABASE_URL`` (CI provides it); each test runs in a
transaction that is rolled back. The text check at the end needs no database.
"""

from __future__ import annotations

import importlib.util
import re
from pathlib import Path
from typing import Any

import pytest
from sqlalchemy import Connection, text
from test_migration_0001 import (  # shared fixtures and helpers
    URL,
    add_object,
    alembic,
    db,
    engine,
    people,
    publish,
    rejected,
)

__all__ = ["db", "engine", "people"]  # fixtures used by name

VERSIONS = Path(__file__).resolve().parents[1] / "migrations" / "versions"
db_only = pytest.mark.skipif(
    not URL, reason="KS_TEST_DATABASE_URL not set (CI runs these against PostgreSQL)"
)


def _migration(name: str) -> Any:
    spec = importlib.util.spec_from_file_location(name, VERSIONS / f"{name}.py")
    assert spec and spec.loader
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _squash(sql: str) -> str:
    return re.sub(r"\s+", " ", sql).strip()


def test_downgrade_restores_exactly_the_0001_lock_function() -> None:
    m1, m2 = _migration("0001_initial_schema"), _migration("0002_knowledge_object_verify")
    restored = _squash(m2.LOCK_0001).replace("CREATE OR REPLACE FUNCTION", "CREATE FUNCTION")
    assert restored in _squash(m1.TRIGGERS_SQL)
    assert "NEW.verify" in m2.LOCK_WITH_VERIFY and "NEW.verify" not in m2.LOCK_0001


@db_only
@pytest.mark.integration
def test_verify_defaults_to_no_open_items(db: Connection, people: tuple[Any, Any]) -> None:
    author, _ = people
    add_object(db, "RT-TEST-0001", author)
    assert (
        db.execute(text("SELECT verify FROM knowledge.knowledge_object WHERE id='RT-TEST-0001'")).scalar_one()
        == []
    )


@db_only
@pytest.mark.integration
def test_object_with_open_verify_items_cannot_be_published(db: Connection, people: tuple[Any, Any]) -> None:
    author, reviewer = people
    add_object(db, "RT-TEST-0001", author)
    db.execute(
        text(
            "UPDATE knowledge.knowledge_object SET verify = ARRAY['V-02: rule 4(5) changes on 1 Jan 2027'] "
            "WHERE id='RT-TEST-0001'"
        )
    )
    db.execute(text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001'"))
    message = rejected(
        db,
        "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:r, "
        "review_checklist='{\"passage_opened\": true}' WHERE id='RT-TEST-0001'",
        r=reviewer,
    )
    assert "ko_published_has_no_open_verify" in message


@db_only
@pytest.mark.integration
def test_cleared_object_publishes_and_verify_is_then_locked(db: Connection, people: tuple[Any, Any]) -> None:
    author, reviewer = people
    add_object(db, "RT-TEST-0001", author)
    publish(db, "RT-TEST-0001", reviewer)
    message = rejected(
        db, "UPDATE knowledge.knowledge_object SET verify = ARRAY['late item'] WHERE id='RT-TEST-0001'"
    )
    assert "is locked" in message


@db_only
@pytest.mark.integration
def test_verify_rejects_null_items(db: Connection, people: tuple[Any, Any]) -> None:
    author, _ = people
    add_object(db, "RT-TEST-0001", author)
    message = rejected(
        db, "UPDATE knowledge.knowledge_object SET verify = ARRAY[NULL::text] WHERE id='RT-TEST-0001'"
    )
    assert "ko_verify_no_null_items" in message


@db_only
@pytest.mark.integration
def test_0002_downgrades_to_0001_and_back(engine: Any) -> None:
    def has_verify() -> bool:
        with engine.connect() as c:
            return bool(
                c.execute(
                    text(
                        "SELECT count(*) FROM information_schema.columns WHERE table_schema='knowledge' "
                        "AND table_name='knowledge_object' AND column_name='verify'"
                    )
                ).scalar_one()
            )

    alembic("downgrade", "0001")
    assert not has_verify()
    alembic("upgrade", "head")
    assert has_verify()
