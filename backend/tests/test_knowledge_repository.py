"""Repository layer against a real PostgreSQL (W03-01; BACKLOG E1-3).

Objects, relations, sources, passages and releases are written and read through ``app.knowledge.repository``;
citizens read only the active release through ``app.knowledge.active_release`` (TECHNICAL_SPECIFICATION
§3.1 A2). Lifecycle transitions (W04-01) and release activation (W05-01) are not part of the repository
layer, so these tests make those changes with plain SQL.

Needs ``KS_TEST_DATABASE_URL`` (see test_migration_0001). Each test runs in a transaction that is rolled back.
"""

from __future__ import annotations

import inspect
import json
import uuid
from datetime import date
from pathlib import Path
from typing import Any

import pytest
from sqlalchemy import Connection, text
from sqlalchemy import inspect as sa_inspect
from test_migration_0001 import URL, db, engine, people  # shared fixtures and helpers

from app.knowledge.active_release import ActiveReleaseReader, ReleaseSnapshot
from app.knowledge.model import (
    OBJECT_CLASSES,
    Condition,
    KnowledgeObjectBase,
    ObjectType,
    PassageSet,
    Procedure,
    PubStatus,
    Relation,
    RelType,
    ReviewChecklist,
)
from app.knowledge.records import CorruptRowError
from app.knowledge.repository import (
    ConstraintError,
    DuplicateError,
    NotDraftError,
    NotFoundError,
    NotPublishedError,
    NotStorableError,
    ObjectRepository,
    ReleaseItem,
    ReleaseRepository,
    SourceFileRecord,
    SourceRecord,
    SourceRepository,
    SourceVersionRecord,
)
from app.knowledge.tables import metadata
from app.knowledge.yaml_io import load_file

__all__ = ["db", "engine", "people"]  # fixtures used by name

pytestmark = [
    pytest.mark.integration,
    pytest.mark.skipif(not URL, reason="KS_TEST_DATABASE_URL not set (CI runs these against PostgreSQL)"),
]
FIXTURES = Path(__file__).resolve().parent / "fixtures" / "knowledge" / "valid"
SYSTEM_FIELDS = {"authored_by", "reviewed_by", "review_checklist", "created_at", "updated_at"}
FULL_CHECKLIST = ReviewChecklist(
    passage_opened=True,
    numbers_in_passage=True,
    no_overstatement=True,
    jurisdiction_correct=True,
    neutral_language=True,
    next_review_due_set=True,
    contacts_verified=True,
    why_it_matters_supported=True,
)


def fixture_objects() -> list[KnowledgeObjectBase]:
    loaded = load_file(FIXTURES / "objects.yaml")
    assert not loaded.problems
    return [o for o in loaded.objects if o.object_type is not ObjectType.SOURCE]


def fixture_object(object_id: str) -> KnowledgeObjectBase:
    return next(o for o in fixture_objects() if o.id == object_id)


def fixture_passages() -> PassageSet:
    loaded = load_file(FIXTURES / "passages.yaml")
    assert not loaded.problems
    return loaded.passage_sets[0]


def content(obj: KnowledgeObjectBase) -> dict[str, Any]:
    return obj.model_dump(exclude=SYSTEM_FIELDS)


def publish_object(db: Connection, object_id: str, version: int, reviewer: uuid.UUID) -> None:
    key = {"id": object_id, "v": version}
    db.execute(
        text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id=:id AND version=:v"), key
    )
    db.execute(
        text(
            "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:r, "
            "review_checklist=CAST(:c AS jsonb) WHERE id=:id AND version=:v"
        ),
        {**key, "r": reviewer, "c": json.dumps(FULL_CHECKLIST.model_dump())},
    )


def publish_source_version(db: Connection, source_id: str, version: int, reviewer: uuid.UUID) -> None:
    key = {"id": source_id, "v": version}
    db.execute(
        text("UPDATE knowledge.source_version SET status='in_review' WHERE source_id=:id AND version=:v"), key
    )
    db.execute(
        text(
            "UPDATE knowledge.source_version SET status='published', reviewed_by=:r "
            "WHERE source_id=:id AND version=:v"
        ),
        {**key, "r": reviewer},
    )


def activate(db: Connection, release_id: int) -> None:
    db.execute(text("UPDATE knowledge.release SET is_active=false WHERE is_active"))
    db.execute(
        text("UPDATE knowledge.release SET is_active=true, activated_at=now() WHERE id=:id"),
        {"id": release_id},
    )


def source_record() -> SourceRecord:
    return SourceRecord(
        id="SRC-TEST-ACT",
        title="Fixture Act (does not exist)",
        source_kind="act",
        issuing_body="Fixture issuing body",
        authority_rank=1,
    )


def source_version(version: int = 1, **extra: Any) -> SourceVersionRecord:
    return SourceVersionRecord(
        source_id="SRC-TEST-ACT",
        version=version,
        url="https://egazette.gov.in/fixture-does-not-exist",
        retrieved_on=date(2026, 9, 24),
        next_review_due=date(2027, 3, 31),
        change_note=None if version == 1 else "Fixture change.",
        **extra,
    )


def add_fixture_source(db: Connection, author: uuid.UUID) -> SourceRepository:
    sources = SourceRepository(db)
    sources.add_source(source_record())
    sources.add_version(source_version(), authored_by=author)
    return sources


def row_count(db: Connection, sql: str, **params: Any) -> int:
    return int(db.execute(text(sql), params).scalar_one())


# ------------------------------------------------------------------------------ table definitions


def test_tables_match_the_migrated_schema(db: Connection) -> None:
    """Every mapped column exists with the same nullability; every required DB column is mapped."""
    inspector = sa_inspect(db)
    for table in metadata.sorted_tables:
        live = {c["name"]: c for c in inspector.get_columns(table.name, schema=table.schema)}
        assert live, f"{table.fullname} does not exist"
        for column in table.columns:
            assert column.name in live, f"{table.fullname}.{column.name} is not in the database"
            assert live[column.name]["nullable"] == column.nullable, f"{table.fullname}.{column.name}"
        unmapped_required = [
            name
            for name, c in live.items()
            if name not in table.columns and not c["nullable"] and c["default"] is None
        ]
        assert not unmapped_required, f"{table.fullname}: required columns not mapped: {unmapped_required}"
        if table.name == "knowledge_object":
            # Objects are rebuilt from the mapped columns, so an unmapped column would be lost on read.
            unmapped = sorted(set(live) - {c.name for c in table.columns})
            assert not unmapped, f"{table.fullname}: columns not mapped: {unmapped}"
        live_key = inspector.get_pk_constraint(table.name, schema=table.schema)["constrained_columns"]
        assert sorted(live_key) == sorted(c.name for c in table.primary_key), f"{table.fullname} primary key"


# ------------------------------------------------------------------------------ objects and relations


def test_every_fixture_object_round_trips(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    objects = ObjectRepository(db)
    originals = fixture_objects()
    for obj in originals:
        objects.add_draft(obj, authored_by=author)
    for original in originals:
        stored = objects.get(original.id, original.version)
        assert type(stored) is type(original)
        assert content(stored) == content(original)
        assert stored.authored_by == str(author)
        assert stored.reviewed_by is None
        assert stored.created_at is not None
        assert stored.updated_at is not None


def test_relations_keep_their_order_and_properties(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    objects = ObjectRepository(db)
    original = fixture_object("LE-TEST-0001")
    objects.add_draft(original, authored_by=author)
    assert objects.get("LE-TEST-0001", 1).relations == original.relations
    stored = db.execute(
        text(
            "SELECT rel_type::text, to_id, properties FROM knowledge.relation "
            "WHERE owner_id='LE-TEST-0001' ORDER BY id"
        )
    ).all()
    assert [(r[0], r[1]) for r in stored] == [(str(r.type), r.to) for r in original.relations]
    assert stored[-1][2] == {"passage_id": "TESTACT-S1", "locator": "s. 1"}


def test_condition_with_not_round_trips(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    original = Condition.model_validate(
        {
            "id": "CD-TEST-0009",
            "type": "Condition",
            "version": 1,
            "status": "draft",
            "title": "Fixture negated condition",
            "life_events": ["LE-TEST-0001"],
            "jurisdiction": "IN",
            "language": "en",
            "next_review_due": "2027-03-31",
            "payload": {
                "expression": {"not": {"fact": "seller_replied", "op": "eq", "value": "yes"}},
                "description": "Fixture: the seller did not reply.",
            },
        }
    )
    objects = ObjectRepository(db)
    objects.add_draft(original, authored_by=author)
    assert content(objects.get("CD-TEST-0009", 1)) == content(original)


def test_open_verify_items_are_stored_and_read_back(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    """``verify:`` items are kept in ``knowledge_object.verify`` (DEC-059, migration 0002), never dropped."""
    author, _ = people
    items = ["Fixture: confirm the period.", "Fixture: confirm the fee."]
    flagged = fixture_object("RT-TEST-0001").model_copy(update={"verify": items})
    objects = ObjectRepository(db)
    objects.add_draft(flagged, authored_by=author)
    stored = objects.get(flagged.id, flagged.version)
    assert stored.verify == items
    assert content(stored) == content(flagged)
    column = "SELECT verify FROM knowledge.knowledge_object WHERE id = :id"
    assert db.execute(text(column), {"id": flagged.id}).scalar_one() == items
    cleared = objects.replace_draft(stored.model_copy(update={"verify": []}))
    assert cleared.verify == []
    assert db.execute(text(column), {"id": flagged.id}).scalar_one() == []


@pytest.mark.parametrize(
    ("update", "message"),
    [
        ({"status": PubStatus.PUBLISHED}, "draft"),
        ({"authored_by": "someone"}, "authored_by"),
        ({"reviewed_by": "someone"}, "reviewed_by"),
        ({"review_checklist": FULL_CHECKLIST}, "review_checklist"),
    ],
)
def test_only_drafts_without_system_fields_are_added(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID], update: dict[str, Any], message: str
) -> None:
    author, _ = people
    obj = fixture_object("RT-TEST-0001").model_copy(update=update)
    with pytest.raises(NotStorableError, match=message):
        ObjectRepository(db).add_draft(obj, authored_by=author)


def test_sources_are_not_stored_as_knowledge_objects(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    loaded = load_file(FIXTURES / "objects.yaml")
    source = next(o for o in loaded.objects if o.object_type is ObjectType.SOURCE)
    with pytest.raises(NotStorableError, match="SourceRepository"):
        ObjectRepository(db).add_draft(source, authored_by=author)


def test_an_existing_version_is_reported(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    objects = ObjectRepository(db)
    objects.add_draft(fixture_object("RT-TEST-0001"), authored_by=author)
    with pytest.raises(DuplicateError, match="RT-TEST-0001"):
        objects.add_draft(fixture_object("RT-TEST-0001"), authored_by=author)
    assert objects.get("RT-TEST-0001", 1).title == fixture_object("RT-TEST-0001").title


def test_a_rejected_write_leaves_nothing_behind(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    """The database is the last line of defence: a relation it rejects undoes the whole write."""
    author, _ = people
    objects = ObjectRepository(db)
    bad_edge = Relation.model_construct(
        type=RelType.HAS_RIGHT, to="RT-TEST-0001"
    )  # Procedure may not HAS_RIGHT
    obj = fixture_object("PR-TEST-0005").model_copy(update={"relations": [bad_edge]})
    with pytest.raises(ConstraintError, match="relation not allowed"):
        objects.add_draft(obj, authored_by=author)
    assert row_count(db, "SELECT count(*) FROM knowledge.knowledge_object") == 0
    objects.add_draft(fixture_object("PR-TEST-0005"), authored_by=author)  # the connection is still usable
    assert objects.get("PR-TEST-0005", 1).id == "PR-TEST-0005"


def test_unknown_author_is_a_constraint_error(db: Connection) -> None:
    with pytest.raises(ConstraintError):
        ObjectRepository(db).add_draft(fixture_object("RT-TEST-0001"), authored_by=uuid.uuid4())


def test_replace_draft_replaces_content_and_edges(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    objects = ObjectRepository(db)
    original = fixture_object("PR-TEST-0001")
    assert isinstance(original, Procedure)
    objects.add_draft(original, authored_by=author)
    edited = original.model_copy(
        update={
            "title": "Fixture step: keep every record",
            "payload": original.payload.model_copy(update={"tips": ["Fixture tip."]}),
            "relations": original.relations[1:],
        }
    )
    objects.replace_draft(edited)
    stored = objects.get("PR-TEST-0001", 1)
    assert content(stored) == content(edited)
    assert stored.authored_by == str(author)
    assert row_count(db, "SELECT count(*) FROM knowledge.relation WHERE owner_id='PR-TEST-0001'") == 2


def test_missing_objects_are_reported(db: Connection) -> None:
    objects = ObjectRepository(db)
    with pytest.raises(NotFoundError, match="RT-TEST-0001@1"):
        objects.get("RT-TEST-0001", 1)
    with pytest.raises(NotFoundError):
        objects.replace_draft(fixture_object("RT-TEST-0001"))
    with pytest.raises(NotFoundError):
        objects.delete_draft("RT-TEST-0001", 1)


def test_delete_draft_removes_the_object_and_its_edges(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    objects = ObjectRepository(db)
    objects.add_draft(fixture_object("LE-TEST-0001"), authored_by=author)
    objects.delete_draft("LE-TEST-0001", 1)
    assert row_count(db, "SELECT count(*) FROM knowledge.knowledge_object") == 0
    assert row_count(db, "SELECT count(*) FROM knowledge.relation") == 0


@pytest.mark.parametrize("status", ["in_review", "published"])
def test_only_drafts_are_edited_or_deleted(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID], status: str
) -> None:
    author, reviewer = people
    objects = ObjectRepository(db)
    objects.add_draft(fixture_object("RT-TEST-0001"), authored_by=author)
    if status == "published":
        publish_object(db, "RT-TEST-0001", 1, reviewer)
    else:
        db.execute(text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001'"))
    edited = fixture_object("RT-TEST-0001").model_copy(update={"title": "Fixture right, edited"})
    with pytest.raises(NotDraftError, match=status):
        objects.replace_draft(edited)
    with pytest.raises(NotDraftError, match=status):
        objects.delete_draft("RT-TEST-0001", 1)
    assert objects.get("RT-TEST-0001", 1).title == fixture_object("RT-TEST-0001").title


def test_a_published_object_reads_back_with_its_review(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, reviewer = people
    objects = ObjectRepository(db)
    objects.add_draft(fixture_object("AU-TEST-0001"), authored_by=author)
    publish_object(db, "AU-TEST-0001", 1, reviewer)
    stored = objects.get("AU-TEST-0001", 1)
    assert stored.status is PubStatus.PUBLISHED
    assert stored.reviewed_by == str(reviewer)
    assert stored.review_checklist == FULL_CHECKLIST


def test_versions_and_listing(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    objects = ObjectRepository(db)
    assert objects.latest_version("RT-TEST-0001") is None
    for obj in fixture_objects():
        objects.add_draft(obj, authored_by=author)
    publish_object(db, "RT-TEST-0001", 1, reviewer)
    second = fixture_object("RT-TEST-0001").model_copy(
        update={"version": 2, "change_note": "Fixture change."}
    )
    objects.add_draft(second, authored_by=author)

    assert objects.latest_version("RT-TEST-0001") == 2
    assert [(o.id, o.version) for o in objects.find(status=PubStatus.PUBLISHED)] == [("RT-TEST-0001", 1)]
    rights = objects.find(object_type=ObjectType.RIGHT)
    assert [(o.id, o.version, o.status) for o in rights] == [
        ("RT-TEST-0001", 1, PubStatus.PUBLISHED),
        ("RT-TEST-0001", 2, PubStatus.DRAFT),
    ]
    in_event = objects.find(life_event="LE-TEST-0001")
    assert {o.id for o in in_event} == {o.id for o in fixture_objects() if "LE-TEST-0001" in o.life_events}
    assert all(isinstance(o, OBJECT_CLASSES[o.object_type]) for o in in_event)


# ------------------------------------------------------------------------------ sources and passages


def test_sources_and_versions_round_trip(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    sources = add_fixture_source(db, author)
    assert sources.get_source("SRC-TEST-ACT") == source_record().model_copy(
        update={"created_at": sources.get_source("SRC-TEST-ACT").created_at}
    )
    stored = sources.get_version("SRC-TEST-ACT", 1)
    assert stored.status is PubStatus.DRAFT
    assert stored.authored_by == author
    assert stored.model_dump(exclude={"authored_by", "created_at"}) == source_version().model_dump(
        exclude={"authored_by", "created_at"}
    )
    sources.add_version(source_version(2, amended_by=["SRC-TEST-RULES"]), authored_by=author)
    assert [v.version for v in sources.versions("SRC-TEST-ACT")] == [1, 2]
    assert sources.get_version("SRC-TEST-ACT", 2).amended_by == ["SRC-TEST-RULES"]


def test_source_writes_are_checked(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    sources = SourceRepository(db)
    with pytest.raises(NotFoundError):
        sources.get_source("SRC-TEST-ACT")
    with pytest.raises(ConstraintError):  # the source itself is not registered
        sources.add_version(source_version(), authored_by=author)
    sources.add_source(source_record())
    with pytest.raises(DuplicateError):
        sources.add_source(source_record())
    with pytest.raises(NotStorableError, match="draft"):
        sources.add_version(source_version(status=PubStatus.PUBLISHED), authored_by=author)
    with pytest.raises(NotStorableError, match="authored_by"):
        sources.add_version(source_version(authored_by=author), authored_by=author)


def test_source_file_round_trips(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    sources = add_fixture_source(db, author)
    record = SourceFileRecord(
        source_id="SRC-TEST-ACT",
        version=1,
        storage_path="sources/SRC-TEST-ACT/1.pdf",
        media_type="application/pdf",
        size_bytes=1024,
        sha256="0" * 64,
    )
    sources.add_file(record)
    assert sources.get_file("SRC-TEST-ACT", 1) == record
    publish_source_version(db, "SRC-TEST-ACT", 1, reviewer)
    with pytest.raises(NotDraftError):
        sources.add_file(record.model_copy(update={"version": 1}))


def test_passages_round_trip_in_order(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    sources = add_fixture_source(db, author)
    passage_set = fixture_passages()
    reversed_set = passage_set.model_copy(update={"passages": list(reversed(passage_set.passages))})
    sources.add_passages(reversed_set)
    assert sources.passages("SRC-TEST-ACT", 1) == passage_set.passages


def test_passages_only_join_a_draft_source_version(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    """Passages follow their source version (KNOWLEDGE_MODEL §5); a reviewed version is not changed."""
    author, reviewer = people
    sources = SourceRepository(db)
    with pytest.raises(NotFoundError, match="SRC-TEST-ACT@1"):
        sources.add_passages(fixture_passages())
    sources = add_fixture_source(db, author)
    publish_source_version(db, "SRC-TEST-ACT", 1, reviewer)
    with pytest.raises(NotDraftError, match="published"):
        sources.add_passages(fixture_passages())
    assert sources.passages("SRC-TEST-ACT", 1) == []


# ------------------------------------------------------------------------------ releases


def publish_graph(db: Connection, author: uuid.UUID, reviewer: uuid.UUID) -> list[ReleaseItem]:
    """Every fixture object and the fixture source, published; returns the release items."""
    objects = ObjectRepository(db)
    for obj in fixture_objects():
        objects.add_draft(obj, authored_by=author)
        publish_object(db, obj.id, obj.version, reviewer)
    add_fixture_source(db, author)
    publish_source_version(db, "SRC-TEST-ACT", 1, reviewer)
    return [ReleaseItem(kind="object", id=o.id, version=o.version) for o in fixture_objects()] + [
        ReleaseItem(kind="source", id="SRC-TEST-ACT", version=1)
    ]


def test_create_and_read_a_release(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    items = publish_graph(db, author, reviewer)
    releases = ReleaseRepository(db)
    report = {"G1": "pass"}
    release = releases.create(
        note="Fixture release", created_by=reviewer, integrity_report=report, items=items
    )
    stored = releases.get(release.id)
    assert stored == release
    assert stored.is_active is False
    assert stored.activated_at is None
    assert stored.integrity_report == report
    assert sorted(stored.items) == sorted(items)


def test_a_release_holds_only_published_versions(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    releases = ReleaseRepository(db)
    ObjectRepository(db).add_draft(fixture_object("RT-TEST-0001"), authored_by=author)
    with pytest.raises(NotPublishedError, match="RT-TEST-0001@1"):
        releases.create(
            note="Fixture",
            created_by=reviewer,
            integrity_report={},
            items=[ReleaseItem(kind="object", id="RT-TEST-0001", version=1)],
        )
    with pytest.raises(NotFoundError, match="SRC-TEST-ACT@1"):
        releases.create(
            note="Fixture",
            created_by=reviewer,
            integrity_report={},
            items=[ReleaseItem(kind="source", id="SRC-TEST-ACT", version=1)],
        )
    with pytest.raises(NotStorableError, match="at least one"):
        releases.create(note="Fixture", created_by=reviewer, integrity_report={}, items=[])
    assert row_count(db, "SELECT count(*) FROM knowledge.release") == 0
    with pytest.raises(NotFoundError):
        releases.get(1)


# ------------------------------------------------------------------------------ the citizen read path (A2)


def test_no_active_release_means_no_snapshot(db: Connection) -> None:
    reader = ActiveReleaseReader(db)
    assert reader.active_release_id() is None
    assert reader.snapshot() is None


def test_snapshot_holds_exactly_the_active_release(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, reviewer = people
    items = publish_graph(db, author, reviewer)
    releases = ReleaseRepository(db)
    first = releases.create(note="Fixture 1", created_by=reviewer, integrity_report={}, items=items)
    activate(db, first.id)
    # Content that is not in the active release: a new draft version and an unreleased object.
    objects = ObjectRepository(db)
    objects.add_draft(
        fixture_object("RT-TEST-0001").model_copy(
            update={"version": 2, "change_note": "Fixture change.", "title": "Fixture right, draft v2"}
        ),
        authored_by=author,
    )
    unreleased = fixture_object("DU-TEST-0001").model_copy(update={"id": "DU-TEST-0002"})
    objects.add_draft(unreleased, authored_by=author)

    snapshot = ActiveReleaseReader(db).snapshot()
    assert isinstance(snapshot, ReleaseSnapshot)
    assert snapshot.release_id == first.id
    assert sorted((o.id, o.version) for o in snapshot.objects) == sorted(
        (o.id, o.version) for o in fixture_objects()
    )
    assert all(o.status is PubStatus.PUBLISHED for o in snapshot.objects)
    by_id = {o.id: o for o in snapshot.objects}
    assert by_id["LE-TEST-0001"].relations == fixture_object("LE-TEST-0001").relations
    assert by_id["RT-TEST-0001"].title == fixture_object("RT-TEST-0001").title
    assert [(s.source_id, s.version) for s in snapshot.sources] == [("SRC-TEST-ACT", 1)]


def test_snapshot_follows_the_active_flag(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    items = publish_graph(db, author, reviewer)
    releases = ReleaseRepository(db)
    first = releases.create(note="Fixture 1", created_by=reviewer, integrity_report={}, items=items[:1])
    second = releases.create(note="Fixture 2", created_by=reviewer, integrity_report={}, items=items)
    activate(db, first.id)
    reader = ActiveReleaseReader(db)
    assert reader.active_release_id() == first.id
    snapshot = reader.snapshot()
    assert snapshot is not None
    assert len(snapshot.objects) == 1
    assert snapshot.sources == ()
    activate(db, second.id)
    assert reader.active_release_id() == second.id


def test_the_citizen_reader_has_no_draft_read_path() -> None:
    """A2: citizen routers get the active release and nothing else (no status, version or id parameters)."""
    public = {name for name, _ in inspect.getmembers(ActiveReleaseReader, inspect.isfunction)}
    assert {n for n in public if not n.startswith("_")} == {"active_release_id", "snapshot"}
    for name in ("active_release_id", "snapshot"):
        assert list(inspect.signature(getattr(ActiveReleaseReader, name)).parameters) == ["self"]


# ------------------------------------------------------------------------------ least privilege


def test_repositories_work_as_the_application_role(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    """The API logs in as nyayam_app (DATABASE_SCHEMA §5); its grants are enough for the whole layer."""
    author, reviewer = people
    db.execute(text("SET LOCAL ROLE nyayam_app"))
    items = publish_graph(db, author, reviewer)
    releases = ReleaseRepository(db)
    release = releases.create(note="Fixture", created_by=reviewer, integrity_report={}, items=items)
    activate(db, release.id)
    snapshot = ActiveReleaseReader(db).snapshot()
    assert snapshot is not None
    assert snapshot.release_id == release.id
    assert db.execute(text("SELECT current_user")).scalar_one() == "nyayam_app"


# ------------------------------------------------------------------------------ review follow-ups


def test_a_stored_row_that_no_longer_validates_is_named(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    """An incomplete checklist passes the database but not the model: fail closed and name the row."""
    author, reviewer = people
    ObjectRepository(db).add_draft(fixture_object("RT-TEST-0001"), authored_by=author)
    db.execute(text("UPDATE knowledge.knowledge_object SET status='in_review' WHERE id='RT-TEST-0001'"))
    db.execute(
        text(
            "UPDATE knowledge.knowledge_object SET status='published', reviewed_by=:r, "
            "review_checklist=CAST(:c AS jsonb) WHERE id='RT-TEST-0001'"
        ),
        {"r": reviewer, "c": json.dumps({"passage_opened": True})},
    )
    with pytest.raises(CorruptRowError, match="RT-TEST-0001@1"):
        ObjectRepository(db).get("RT-TEST-0001", 1)
    release = ReleaseRepository(db).create(
        note="Fixture",
        created_by=reviewer,
        integrity_report={},
        items=[ReleaseItem(kind="object", id="RT-TEST-0001", version=1)],
    )
    activate(db, release.id)
    with pytest.raises(CorruptRowError, match="RT-TEST-0001@1"):
        ActiveReleaseReader(db).snapshot()


@pytest.mark.parametrize(
    ("item", "message"),
    [
        (ReleaseItem(kind="source", id="SRC-TEST-ACT", version=1, language="hi"), "language"),
        (ReleaseItem(kind="obj", id="RT-TEST-0001", version=1), "kind"),  # type: ignore[arg-type]
    ],
)
def test_release_items_are_checked(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID], item: ReleaseItem, message: str
) -> None:
    author, reviewer = people
    publish_graph(db, author, reviewer)
    with pytest.raises(NotStorableError, match=message):
        ReleaseRepository(db).create(note="Fixture", created_by=reviewer, integrity_report={}, items=[item])


def test_a_release_item_listed_twice_is_refused(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, reviewer = people
    item = publish_graph(db, author, reviewer)[0]
    with pytest.raises(NotStorableError, match="twice"):
        ReleaseRepository(db).create(
            note="Fixture", created_by=reviewer, integrity_report={}, items=[item, item]
        )


def test_values_the_database_cannot_hold_are_a_constraint_error(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    author, _ = people
    obj = fixture_object("RT-TEST-0001").model_copy(update={"title": "Fixture\x00 title"})
    with pytest.raises(ConstraintError, match="RT-TEST-0001@1"):
        ObjectRepository(db).add_draft(obj, authored_by=author)
    assert row_count(db, "SELECT count(*) FROM knowledge.knowledge_object") == 0


def test_languages_are_separate_versions(db: Connection, people: tuple[uuid.UUID, uuid.UUID]) -> None:
    author, _ = people
    objects = ObjectRepository(db)
    english = fixture_object("RT-TEST-0001")
    hindi = english.model_copy(update={"language": "hi", "title": "Fixture right (hi)"})
    objects.add_draft(english, authored_by=author)
    objects.add_draft(hindi, authored_by=author)
    assert objects.get("RT-TEST-0001", 1, "hi").title == "Fixture right (hi)"
    assert objects.get("RT-TEST-0001", 1).title == english.title
    assert [o.language for o in objects.find(language="hi")] == ["hi"]
    objects.delete_draft("RT-TEST-0001", 1, "hi")
    with pytest.raises(NotFoundError, match="RT-TEST-0001@1/hi"):
        objects.get("RT-TEST-0001", 1, "hi")
    assert objects.get("RT-TEST-0001", 1).language == "en"


def test_a_file_needs_its_source_version(db: Connection) -> None:
    record = SourceFileRecord(
        source_id="SRC-TEST-ACT",
        version=1,
        storage_path="sources/SRC-TEST-ACT/1.pdf",
        media_type="application/pdf",
        size_bytes=1,
        sha256="0" * 64,
    )
    with pytest.raises(NotFoundError, match="SRC-TEST-ACT@1"):
        SourceRepository(db).add_file(record)


def test_passage_ids_are_unique_per_source_version_number(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    """Migration 0001 keys passages on (id, source_version), without source_id (W03_STATUS finding 1)."""
    author, _ = people
    sources = add_fixture_source(db, author)
    sources.add_passages(fixture_passages())
    sources.add_source(source_record().model_copy(update={"id": "SRC-TEST-OTHER"}))
    sources.add_version(
        source_version().model_copy(update={"source_id": "SRC-TEST-OTHER"}), authored_by=author
    )
    other = fixture_passages().model_copy(update={"source_id": "SRC-TEST-OTHER"})
    with pytest.raises(DuplicateError, match="SRC-TEST-OTHER@1"):
        sources.add_passages(other)


def test_rolling_back_serves_the_versions_the_old_release_pinned(
    db: Connection, people: tuple[uuid.UUID, uuid.UUID]
) -> None:
    """Re-activating an older release (rollback) serves its pinned versions, even once superseded."""
    author, reviewer = people
    objects = ObjectRepository(db)
    releases = ReleaseRepository(db)
    objects.add_draft(fixture_object("RT-TEST-0001"), authored_by=author)
    publish_object(db, "RT-TEST-0001", 1, reviewer)
    old = releases.create(
        note="Fixture 1",
        created_by=reviewer,
        integrity_report={},
        items=[ReleaseItem("object", "RT-TEST-0001", 1)],
    )
    second = fixture_object("RT-TEST-0001").model_copy(
        update={"version": 2, "change_note": "Fixture change.", "title": "Fixture right v2"}
    )
    objects.add_draft(second, authored_by=author)
    db.execute(
        text(
            "UPDATE knowledge.knowledge_object SET status='superseded' WHERE id='RT-TEST-0001' AND version=1"
        )
    )
    publish_object(db, "RT-TEST-0001", 2, reviewer)
    new = releases.create(
        note="Fixture 2",
        created_by=reviewer,
        integrity_report={},
        items=[ReleaseItem("object", "RT-TEST-0001", 2)],
    )
    activate(db, new.id)
    snapshot = ActiveReleaseReader(db).snapshot()
    assert snapshot is not None
    assert [(o.version, o.title) for o in snapshot.objects] == [(2, "Fixture right v2")]
    activate(db, old.id)
    snapshot = ActiveReleaseReader(db).snapshot()
    assert snapshot is not None
    assert [(o.version, o.status) for o in snapshot.objects] == [(1, PubStatus.SUPERSEDED)]
