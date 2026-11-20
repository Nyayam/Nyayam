"""Migration 0001 against a real PostgreSQL (W02-04): T-KG-02, T-KG-04, T-KG-05 and the lifecycle triggers.

Needs ``KS_TEST_DATABASE_URL``: a throwaway database and a role that may create schemas (CI provides a
PostgreSQL service). Without it these tests are skipped locally; CI always sets it, so they always run there.
Each test runs in a transaction that is rolled back.
"""

from __future__ import annotations

import itertools
import json
import os
import uuid
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import Connection, create_engine, text
from sqlalchemy.exc import DBAPIError

from app.knowledge.model import ALLOWED_TRIPLES, ObjectType, RelType

URL = os.environ.get("KS_TEST_DATABASE_URL")
if not URL and os.environ.get("KS_REQUIRE_INTEGRATION") == "1":  # CI: never skip silently
    raise RuntimeError("KS_REQUIRE_INTEGRATION=1 but KS_TEST_DATABASE_URL is not set")
pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="KS_TEST_DATABASE_URL not set (CI runs these against PostgreSQL)"),
]
BACKEND = Path(__file__).resolve().parents[1]
CHECKLIST = json.dumps({"passage_opened": True, "numbers_in_passage": True})
SAMPLE_ID = {
    ObjectType.LIFE_EVENT: "LE-TEST-0001",
    ObjectType.RIGHT: "RT-TEST-0001",
    ObjectType.DUTY: "DU-TEST-0001",
    ObjectType.PROCEDURE: "PR-TEST-0001",
    ObjectType.DOCUMENT: "DOC-TEST-0001",
    ObjectType.AUTHORITY: "AU-TEST-0001",
    ObjectType.TIMELINE: "TL-TEST-0001",
    ObjectType.CONDITION: "CD-TEST-0001",
    ObjectType.SOURCE: "SRC-TEST-ACT",
}


def alembic(action: str, target: str) -> None:
    config = Config(str(BACKEND / "alembic.ini"))
    os.environ["KS_MIGRATION_DATABASE_URL"] = URL or ""
    try:
        getattr(command, action)(config, target)
    finally:
        os.environ.pop("KS_MIGRATION_DATABASE_URL", None)


@pytest.fixture(scope="module")
def engine() -> Iterator[Any]:
    alembic("downgrade", "base")
    alembic("upgrade", "head")
    eng = create_engine(URL or "")
    yield eng
    eng.dispose()


@pytest.fixture
def db(engine: Any) -> Iterator[Connection]:
    with engine.connect() as connection:
        transaction = connection.begin()
        yield connection
        transaction.rollback()


def rejected(db: Connection, sql: str, **params: Any) -> str:
    """Run ``sql`` in a savepoint and return the database error message; fail if it succeeds."""
    savepoint = db.begin_nested()
    try:
        db.execute(text(sql), params)
    except DBAPIError as error:
        savepoint.rollback()
        return str(error.orig)
    savepoint.rollback()
    pytest.fail(f"expected the database to reject: {sql}")


def staff(db: Connection, name: str) -> uuid.UUID:
    row = db.execute(
        text(
            "INSERT INTO app.staff_user (username, password_hash, roles) "
            "VALUES (:n, 'x', '{editor}') RETURNING id"
        ),
        {"n": f"{name}-{uuid.uuid4().hex[:8]}"},
    )
    return uuid.UUID(str(row.scalar_one()))


def add_object(db: Connection, object_id: str, author: uuid.UUID, *, version: int = 1, **extra: Any) -> None:
    kind = next(t for t, i in SAMPLE_ID.items() if object_id.split("-")[0] == i.split("-")[0])
    db.execute(
        text(
            "INSERT INTO knowledge.knowledge_object (id, version, type, title, plain_summary, payload, "
            "next_review_due, authored_by, change_note) VALUES (:id, :v, :t, 'Fixture title', 'Fixture.', "
            "'{}', '2027-03-31', :a, :note)"
        ),
        {"id": object_id, "v": version, "t": str(kind), "a": author, "note": extra.get("change_note")},
    )


def publish(db: Connection, object_id: str, reviewer: uuid.UUID, version: int = 1) -> None:
    key = {"id": object_id, "v": version}
    db.execute(
        text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id=:id AND version=:v"), key
    )
    db.execute(
        text(
            "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:r, "
            "review_checklist=CAST(:c AS jsonb) WHERE id=:id AND version=:v"
        ),
        {**key, "r": reviewer, "c": CHECKLIST},
    )


@pytest.fixture
def people(db: Connection) -> tuple[uuid.UUID, uuid.UUID]:
    return staff(db, "author"), staff(db, "reviewer")


# ------------------------------------------------------------------------------ structure


def test_schemas_extensions_and_relation_rules(db: Connection) -> None:
    schemas = set(db.execute(text("SELECT nspname FROM pg_namespace")).scalars())
    assert {"knowledge", "app", "audit"} <= schemas
    extensions = set(db.execute(text("SELECT extname FROM pg_extension")).scalars())
    assert {"vector", "citext"} <= extensions
    seeded = {
        tuple(r) for r in db.execute(text("SELECT from_type, rel_type, to_type FROM knowledge.relation_rule"))
    }
    assert seeded == {(str(a), str(r), str(b)) for a, r, b in ALLOWED_TRIPLES}


def test_type_of_id_matches_the_python_model(db: Connection) -> None:
    for kind, object_id in SAMPLE_ID.items():
        assert db.execute(
            text("SELECT knowledge.type_of_id(:i)::text"), {"i": object_id}
        ).scalar_one() == str(kind)
    assert db.execute(text("SELECT knowledge.type_of_id('XX-TEST-0001')")).scalar_one() is None


# ------------------------------------------------------------------------------ T-KG-02 allowed triples


def test_t_kg_02_every_disallowed_triple_is_rejected_and_every_allowed_one_accepted(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    owners = [t for t in ObjectType if t is not ObjectType.SOURCE]  # Sources are not knowledge_object rows
    for kind in owners:
        add_object(db, SAMPLE_ID[kind], author)
    accepted: set[tuple[str, str, str]] = set()
    for from_type, rel, to_type in itertools.product(owners, RelType, ObjectType):
        properties = json.dumps({"locator": "s. 1"} if rel is RelType.CITES else {})
        savepoint = db.begin_nested()
        try:
            db.execute(
                text(
                    "INSERT INTO knowledge.relation "
                    "(owner_id, owner_version, from_id, rel_type, to_id, properties) "
                    "VALUES (:o, 1, :o, :r, :t, CAST(:p AS jsonb))"
                ),
                {"o": SAMPLE_ID[from_type], "r": str(rel), "t": SAMPLE_ID[to_type], "p": properties},
            )
            accepted.add((str(from_type), str(rel), str(to_type)))
        except DBAPIError as error:
            assert "relation not allowed" in str(error.orig)
        finally:
            savepoint.rollback()
    expected = {(str(a), str(r), str(b)) for a, r, b in ALLOWED_TRIPLES if a is not ObjectType.SOURCE}
    assert accepted == expected
    assert len(owners) * len(RelType) * len(ObjectType) - len(accepted) == 792 - 22


def test_cites_needs_passage_or_locator(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "RT-TEST-0001", people[0])
    message = rejected(
        db,
        "INSERT INTO knowledge.relation (owner_id, owner_version, from_id, rel_type, to_id) "
        "VALUES ('RT-TEST-0001', 1, 'RT-TEST-0001', 'CITES', 'SRC-TEST-ACT')",
    )
    assert "needs passage_id or locator" in message


def test_edge_belongs_to_its_source_object(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "PR-TEST-0001", people[0])
    message = rejected(
        db,
        "INSERT INTO knowledge.relation (owner_id, owner_version, from_id, rel_type, to_id) "
        "VALUES ('PR-TEST-0001', 1, 'PR-TEST-0002', 'NEXT_STEP', 'PR-TEST-0003')",
    )
    assert "relation_check" in message or "check constraint" in message


# ------------------------------------------------------------------------------ T-KG-04 two-person rule


def test_t_kg_04_reviewer_must_differ_from_author(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    add_object(db, "RT-TEST-0001", author)
    db.execute(text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001'"))
    message = rejected(
        db,
        "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:a, "
        "review_checklist=CAST(:c AS jsonb) WHERE id='RT-TEST-0001'",
        a=author,
        c=CHECKLIST,
    )
    assert "check constraint" in message


def test_published_needs_reviewer_and_checklist(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "RT-TEST-0001", people[0])
    db.execute(text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001'"))
    assert "check constraint" in rejected(
        db, "UPDATE knowledge.knowledge_object SET status='published' WHERE id='RT-TEST-0001'"
    )


# ------------------------------------------------------------------------------ T-KG-05 immutability


def test_t_kg_05_published_content_is_immutable(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    add_object(db, "RT-TEST-0001", author)
    publish(db, "RT-TEST-0001", reviewer)
    for column, value in [
        ("title", "'Changed title'"),
        ("payload", '\'{"statement": "x"}\''),
        ("version", "2"),
    ]:
        message = rejected(
            db,
            f"UPDATE knowledge.knowledge_object SET {column} = {value} WHERE id='RT-TEST-0001'",  # noqa: S608 - fixed test values
        )
        assert "is locked in status published" in message


def test_in_review_content_is_locked_too(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "RT-TEST-0001", people[0])
    db.execute(text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001'"))
    assert "locked in status in_review" in rejected(
        db, "UPDATE knowledge.knowledge_object SET title='Edited while in review' WHERE id='RT-TEST-0001'"
    )


def test_draft_content_is_editable(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "RT-TEST-0001", people[0])
    db.execute(text("UPDATE knowledge.knowledge_object SET title='Edited draft' WHERE id='RT-TEST-0001'"))


def test_lifecycle_transitions(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    add_object(db, "RT-TEST-0001", author)
    assert "draft -> published is not allowed" in rejected(
        db,
        "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:r, "
        "review_checklist=CAST(:c AS jsonb) WHERE id='RT-TEST-0001'",
        r=reviewer,
        c=CHECKLIST,
    )
    publish(db, "RT-TEST-0001", reviewer)
    db.execute(text("UPDATE knowledge.knowledge_object SET status='superseded' WHERE id='RT-TEST-0001'"))
    assert "superseded -> published is not allowed" in rejected(
        db, "UPDATE knowledge.knowledge_object SET status='published' WHERE id='RT-TEST-0001'"
    )


def test_new_rows_start_as_drafts(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    assert "must start as draft" in rejected(
        db,
        "INSERT INTO knowledge.knowledge_object (id, version, type, status, title, plain_summary, payload, "
        "next_review_due, authored_by, reviewed_by, review_checklist) VALUES ('RT-TEST-0001', 1, 'Right', "
        "'published', 'Fixture', 'Fixture.', '{}', '2027-03-31', :a, :r, CAST(:c AS jsonb))",
        a=people[0],
        r=people[1],
        c=CHECKLIST,
    )


def test_history_is_never_deleted(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "RT-TEST-0001", people[0])
    publish(db, "RT-TEST-0001", people[1])
    assert "cannot delete" in rejected(db, "DELETE FROM knowledge.knowledge_object WHERE id='RT-TEST-0001'")


def test_edges_of_a_published_version_are_locked(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    add_object(db, "RT-TEST-0001", people[0])
    db.execute(
        text(
            "INSERT INTO knowledge.relation (owner_id, owner_version, from_id, rel_type, to_id, properties) "
            "VALUES ('RT-TEST-0001', 1, 'RT-TEST-0001', 'CITES', 'SRC-TEST-ACT', '{\"locator\": \"s. 1\"}')"
        )
    )
    publish(db, "RT-TEST-0001", people[1])
    assert "are locked" in rejected(db, "DELETE FROM knowledge.relation WHERE owner_id='RT-TEST-0001'")
    assert "are locked" in rejected(
        db,
        "INSERT INTO knowledge.relation (owner_id, owner_version, from_id, rel_type, to_id, properties) "
        "VALUES ('RT-TEST-0001', 1, 'RT-TEST-0001', 'HAS_TIMELINE', 'TL-TEST-0001', '{}')",
    )


def test_one_published_version_per_id(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    add_object(db, "RT-TEST-0001", author)
    add_object(db, "RT-TEST-0001", author, version=2, change_note="Fixture v2")
    publish(db, "RT-TEST-0001", reviewer, version=1)
    db.execute(
        text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001' AND version=2")
    )
    assert "one_published_ko_version" in rejected(
        db,
        "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:r, "
        "review_checklist=CAST(:c AS jsonb) WHERE id='RT-TEST-0001' AND version=2",
        r=reviewer,
        c=CHECKLIST,
    )


def test_id_prefix_must_match_type(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    assert "check constraint" in rejected(
        db,
        "INSERT INTO knowledge.knowledge_object (id, version, type, title, plain_summary, payload, "
        "next_review_due, authored_by) VALUES ('PR-TEST-0001', 1, 'Right', 'Fixture', 'Fixture.', '{}', "
        "'2027-03-31', :a)",
        a=people[0],
    )


# ------------------------------------------------------------------------------ audit and grants


def test_audit_log_is_append_only_even_for_the_owner(db: Connection) -> None:
    db.execute(
        text("INSERT INTO audit.audit_log (action, prev_hash, row_hash) VALUES ('test', :h, :h)"),
        {"h": "0" * 64},
    )
    assert "append-only" in rejected(db, "UPDATE audit.audit_log SET action='changed'")
    assert "append-only" in rejected(db, "DELETE FROM audit.audit_log")
    assert "append-only" in rejected(db, "TRUNCATE audit.audit_log")


def test_application_role_privileges(db: Connection) -> None:
    db.execute(text("SET LOCAL ROLE nyayam_app"))
    db.execute(
        text("INSERT INTO audit.audit_log (action, prev_hash, row_hash) VALUES ('app', :h, :h)"),
        {"h": "0" * 64},
    )
    assert db.execute(text("SELECT count(*) FROM knowledge.relation_rule")).scalar_one() == 23
    assert "permission denied" in rejected(db, "DELETE FROM knowledge.relation_rule")
    assert "permission denied" in rejected(db, "CREATE TABLE knowledge.not_allowed (x int)")


# ------------------------------------------------------------------------------ up / down


def test_downgrade_removes_everything_and_upgrade_restores_it(engine: Any) -> None:
    alembic("downgrade", "base")
    with engine.connect() as connection:
        schemas = set(connection.execute(text("SELECT nspname FROM pg_namespace")).scalars())
        assert not {"knowledge", "app", "audit"} & schemas
    alembic("upgrade", "head")
    with engine.connect() as connection:
        assert connection.execute(text("SELECT count(*) FROM knowledge.relation_rule")).scalar_one() == 23
