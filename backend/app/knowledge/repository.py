"""Repository layer for the knowledge platform (W03-01; BACKLOG E1-3; DATABASE_DECISION: all SQL here).

Three repositories write and read the ``knowledge`` schema of migration 0001:

* ``ObjectRepository``: knowledge objects (one row per ``id@version`` and language) and the edges they own;
* ``SourceRepository``: sources, source versions, source files and passages;
* ``ReleaseRepository``: releases and their items.

Citizens never use these. Their only read path is ``app.knowledge.active_release`` (TECHNICAL_SPECIFICATION
§3.1 A2).

Rules:

* Writes take the shared Pydantic models (A6): ``KnowledgeObjectBase`` and ``PassageSet`` from
  ``app.knowledge.model``, and the typed records below for source rows.
* New rows are drafts. Only drafts are changed or deleted here. Lifecycle transitions (submit, approve,
  publish, withdraw) are W04-01; release preview, activation and rollback are W05-01.
* Fields the system sets (``authored_by``, ``reviewed_by``, ``review_checklist``, timestamps) never come
  from the caller's model; the author is a separate argument.
* The caller owns the transaction. Each write runs in a savepoint, so a write the database rejects leaves
  nothing behind and the connection stays usable.
* The database is the last line of defence (triggers, CHECKs, partial unique indexes). Its integrity errors
  are raised as ``DuplicateError`` or ``ConstraintError``.

``verify:`` items cannot be stored yet. The table has no column for them, and where they belong is proposal
P-2 (docs/proposals/W02_DECISIONS_REQUIRED.md), which is not decided. An object that carries them is refused
rather than stored without them.
"""

from __future__ import annotations

from collections.abc import Iterator, Sequence
from contextlib import contextmanager
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from sqlalchemy import ColumnElement, Connection, Table, and_, delete, func, insert, select, update
from sqlalchemy.exc import DataError, IntegrityError

from app.knowledge import tables as t
from app.knowledge.model import KnowledgeObjectBase, ObjectType, Passage, PassageSet, PubStatus
from app.knowledge.records import (
    CorruptRowError,
    RepositoryError,
    SourceFileRecord,
    SourceRecord,
    SourceVersionRecord,
    objects_from_rows,
    ref,
    source_version_from_row,
)

__all__ = [
    "ConstraintError",
    "CorruptRowError",
    "DuplicateError",
    "NotDraftError",
    "NotFoundError",
    "NotPublishedError",
    "NotStorableError",
    "ObjectRepository",
    "Release",
    "ReleaseItem",
    "ReleaseRepository",
    "RepositoryError",
    "SourceFileRecord",
    "SourceRecord",
    "SourceRepository",
    "SourceVersionRecord",
]

SYSTEM_FIELDS = ("authored_by", "reviewed_by", "review_checklist", "created_at", "updated_at")
UNIQUE_VIOLATION = "23505"


# ------------------------------------------------------------------------ errors


class NotFoundError(RepositoryError):
    pass


class DuplicateError(RepositoryError):
    pass


class NotDraftError(RepositoryError):
    """The row exists but is past ``draft``, so it is history and cannot be changed (KNOWLEDGE_MODEL §6)."""


class NotPublishedError(RepositoryError):
    """A release may only hold published versions (KNOWLEDGE_MODEL §6.1)."""


class NotStorableError(RepositoryError):
    """The input cannot be stored as given (system fields set, not a draft, open ``verify:`` items...)."""


class ConstraintError(RepositoryError):
    """The database rejected the write (CHECK, trigger, foreign key, or a value it cannot hold).

    Only integrity and data errors are translated. Operational errors (lock timeouts, deadlocks, lost
    connections) are raised unchanged, so the caller can retry the whole transaction.
    """


@contextmanager
def _atomic(connection: Connection, what: str) -> Iterator[None]:
    try:
        with connection.begin_nested():
            yield
    except IntegrityError as error:
        if getattr(error.orig, "sqlstate", None) == UNIQUE_VIOLATION:
            raise DuplicateError(f"{what} already exists") from error
        diag = getattr(error.orig, "diag", None)
        message = getattr(diag, "message_primary", None) or str(error.orig)
        raise ConstraintError(f"{what}: {message}") from error
    except DataError as error:
        diag = getattr(error.orig, "diag", None)
        message = getattr(diag, "message_primary", None) or str(error.orig)
        raise ConstraintError(f"{what}: {message}") from error


def _locked_status(
    connection: Connection, table: Table, where: ColumnElement[bool], what: str, *, shared: bool = False
) -> PubStatus:
    """Status of one row, locked until the end of the transaction; ``NotFoundError`` if there is none."""
    query = select(table.c.status).where(where).with_for_update(read=shared)
    status = connection.execute(query).scalar_one_or_none()
    if status is None:
        raise NotFoundError(f"{what} does not exist")
    return PubStatus(status)


def _require_draft(status: PubStatus, what: str) -> None:
    if status is not PubStatus.DRAFT:
        raise NotDraftError(f"{what} is {status}; only drafts can be changed (create a new version)")


# ------------------------------------------------------------------------ knowledge objects


def _object_key(object_id: str, version: int, language: str) -> ColumnElement[bool]:
    ko = t.knowledge_object
    return and_(ko.c.id == object_id, ko.c.version == version, ko.c.language == language)


def _content_values(obj: KnowledgeObjectBase) -> dict[str, Any]:
    payload = obj.model_dump(mode="json", by_alias=True, include={"payload"})["payload"]
    return {
        "title": obj.title,
        "plain_summary": obj.plain_summary,
        "life_events": list(obj.life_events),
        "jurisdiction": obj.jurisdiction,
        "payload": payload,
        "valid_from": obj.valid_from,
        "valid_to": obj.valid_to,
        "next_review_due": obj.next_review_due,
        "change_note": obj.change_note,
    }


def _edge_rows(obj: KnowledgeObjectBase) -> list[dict[str, Any]]:
    return [
        {
            "owner_id": obj.id,
            "owner_version": obj.version,
            "owner_language": obj.language,
            "from_id": obj.id,
            "rel_type": str(relation.type),
            "to_id": relation.to,
            "properties": relation.properties(),
        }
        for relation in obj.relations
    ]


class ObjectRepository:
    """Knowledge objects and the edges they own (edges are versioned with their owner, KNOWLEDGE_MODEL §3)."""

    def __init__(self, connection: Connection) -> None:
        self._connection = connection

    def add_draft(self, obj: KnowledgeObjectBase, *, authored_by: UUID) -> KnowledgeObjectBase:
        """Store a new draft version with its edges and return it as stored."""
        self._check_storable(obj, system_fields_allowed=False)
        what = ref(obj.id, obj.version, obj.language)
        with _atomic(self._connection, what):
            self._connection.execute(
                insert(t.knowledge_object).values(
                    id=obj.id,
                    version=obj.version,
                    language=obj.language,
                    type=str(obj.object_type),
                    authored_by=authored_by,
                    **_content_values(obj),
                )
            )
            self._insert_edges(obj)
        return self.get(obj.id, obj.version, obj.language)

    def replace_draft(self, obj: KnowledgeObjectBase) -> KnowledgeObjectBase:
        """Replace the content and edges of an existing draft. System fields on ``obj`` are ignored."""
        self._check_storable(obj, system_fields_allowed=True)
        what = ref(obj.id, obj.version, obj.language)
        key = _object_key(obj.id, obj.version, obj.language)
        with _atomic(self._connection, what):
            _require_draft(_locked_status(self._connection, t.knowledge_object, key, what), what)
            self._connection.execute(update(t.knowledge_object).where(key).values(**_content_values(obj)))
            self._delete_edges(obj.id, obj.version, obj.language)
            self._insert_edges(obj)
        return self.get(obj.id, obj.version, obj.language)

    def delete_draft(self, object_id: str, version: int, language: str = "en") -> None:
        what = ref(object_id, version, language)
        key = _object_key(object_id, version, language)
        with _atomic(self._connection, what):
            _require_draft(_locked_status(self._connection, t.knowledge_object, key, what), what)
            self._delete_edges(object_id, version, language)
            self._connection.execute(delete(t.knowledge_object).where(key))

    def get(self, object_id: str, version: int, language: str = "en") -> KnowledgeObjectBase:
        found = self._select(_object_key(object_id, version, language))
        if not found:
            raise NotFoundError(f"{ref(object_id, version, language)} does not exist")
        return found[0]

    def latest_version(self, object_id: str, language: str = "en") -> int | None:
        ko = t.knowledge_object
        query = select(func.max(ko.c.version)).where(ko.c.id == object_id, ko.c.language == language)
        latest: int | None = self._connection.execute(query).scalar_one()
        return latest

    def find(
        self,
        *,
        status: PubStatus | None = None,
        object_type: ObjectType | None = None,
        life_event: str | None = None,
        language: str = "en",
    ) -> list[KnowledgeObjectBase]:
        """Every stored version that matches, ordered by id and version (for staff screens and tools)."""
        ko = t.knowledge_object
        conditions: list[ColumnElement[bool]] = [ko.c.language == language]
        if status is not None:
            conditions.append(ko.c.status == str(status))
        if object_type is not None:
            conditions.append(ko.c.type == str(object_type))
        if life_event is not None:
            conditions.append(ko.c.life_events.contains([life_event]))
        return self._select(and_(*conditions))

    # -------------------------------------------------------------- internals

    @staticmethod
    def _check_storable(obj: KnowledgeObjectBase, *, system_fields_allowed: bool) -> None:
        if obj.object_type is ObjectType.SOURCE:
            raise NotStorableError(
                f"{obj.id}: a Source is stored as source rows through SourceRepository, "
                "not as a knowledge object"
            )
        if obj.status is not PubStatus.DRAFT:
            raise NotStorableError(f"{obj.id}: only drafts can be stored (status is {obj.status})")
        if not system_fields_allowed:
            for name in SYSTEM_FIELDS:
                if getattr(obj, name) is not None:
                    raise NotStorableError(f"{obj.id}: {name} is set by the system, not by the caller")
        if obj.verify:
            raise NotStorableError(
                f"{obj.id}: has open verify: items, which cannot be stored yet. Their storage is "
                "proposal P-2 (docs/proposals/W02_DECISIONS_REQUIRED.md), not decided; they are not dropped."
            )

    def _insert_edges(self, obj: KnowledgeObjectBase) -> None:
        for row in _edge_rows(obj):  # one by one: relation.id keeps the authored order
            self._connection.execute(insert(t.relation).values(**row))

    def _delete_edges(self, object_id: str, version: int, language: str) -> None:
        rel = t.relation
        self._connection.execute(
            delete(rel).where(
                rel.c.owner_id == object_id, rel.c.owner_version == version, rel.c.owner_language == language
            )
        )

    def _select(self, where: ColumnElement[bool]) -> list[KnowledgeObjectBase]:
        ko, rel = t.knowledge_object, t.relation
        rows = (
            self._connection.execute(select(ko).where(where).order_by(ko.c.id, ko.c.version, ko.c.language))
            .mappings()
            .all()
        )
        if not rows:
            return []
        owner = and_(
            rel.c.owner_id == ko.c.id,
            rel.c.owner_version == ko.c.version,
            rel.c.owner_language == ko.c.language,
        )
        edges = self._connection.execute(
            select(rel).join(ko, owner).where(where).order_by(rel.c.id)
        ).mappings()
        return objects_from_rows(rows, edges)


# ------------------------------------------------------------------------ sources and passages


def _source_version_key(source_id: str, version: int) -> ColumnElement[bool]:
    sv = t.source_version
    return and_(sv.c.source_id == source_id, sv.c.version == version)


class SourceRepository:
    """Sources, their versions, the uploaded file of each version and the passages cut from it."""

    def __init__(self, connection: Connection) -> None:
        self._connection = connection

    def add_source(self, record: SourceRecord) -> SourceRecord:
        if record.created_at is not None:
            raise NotStorableError(f"{record.id}: created_at is set by the system, not by the caller")
        with _atomic(self._connection, record.id):
            self._connection.execute(insert(t.source).values(**record.model_dump(exclude={"created_at"})))
        return self.get_source(record.id)

    def get_source(self, source_id: str) -> SourceRecord:
        row = self._connection.execute(select(t.source).where(t.source.c.id == source_id)).mappings().first()
        if row is None:
            raise NotFoundError(f"{source_id} does not exist")
        return SourceRecord.model_validate(dict(row))

    def add_version(self, record: SourceVersionRecord, *, authored_by: UUID) -> SourceVersionRecord:
        what = ref(record.source_id, record.version)
        if record.status is not PubStatus.DRAFT:
            raise NotStorableError(f"{what}: only drafts can be stored (status is {record.status})")
        for name in ("authored_by", "reviewed_by", "created_at"):
            if getattr(record, name) is not None:
                raise NotStorableError(f"{what}: {name} is set by the system, not by the caller")
        values = record.model_dump(exclude={"status", "authored_by", "reviewed_by", "created_at"})
        with _atomic(self._connection, what):
            self._connection.execute(insert(t.source_version).values(**values, authored_by=authored_by))
        return self.get_version(record.source_id, record.version)

    def get_version(self, source_id: str, version: int) -> SourceVersionRecord:
        query = select(t.source_version).where(_source_version_key(source_id, version))
        row = self._connection.execute(query).mappings().first()
        if row is None:
            raise NotFoundError(f"{ref(source_id, version)} does not exist")
        return source_version_from_row(row)

    def versions(self, source_id: str) -> list[SourceVersionRecord]:
        sv = t.source_version
        query = select(sv).where(sv.c.source_id == source_id).order_by(sv.c.version)
        return [source_version_from_row(row) for row in self._connection.execute(query).mappings()]

    def add_file(self, record: SourceFileRecord) -> None:
        """Record the uploaded file of a draft source version (storing the bytes is W04-02)."""
        what = ref(record.source_id, record.version)
        with _atomic(self._connection, f"the file of {what}"):
            self._require_draft_version(record.source_id, record.version)
            self._connection.execute(insert(t.source_file).values(**record.model_dump()))

    def get_file(self, source_id: str, version: int) -> SourceFileRecord:
        sf = t.source_file
        query = select(sf).where(sf.c.source_id == source_id, sf.c.version == version)
        row = self._connection.execute(query).mappings().first()
        if row is None:
            raise NotFoundError(f"no file for {ref(source_id, version)}")
        return SourceFileRecord.model_validate(dict(row))

    def add_passages(self, passage_set: PassageSet) -> None:
        """Store the passages cut from one draft source version (KNOWLEDGE_MODEL §5).

        Migration 0001 keys passages on ``(id, source_version)``, without ``source_id``: a passage id that
        another source already uses at the same version number is a ``DuplicateError``.
        """
        what = ref(passage_set.source_id, passage_set.source_version)
        with _atomic(self._connection, f"passages of {what}"):
            self._require_draft_version(passage_set.source_id, passage_set.source_version)
            for p in passage_set.passages:
                self._connection.execute(
                    insert(t.passage).values(
                        source_id=passage_set.source_id,
                        source_version=passage_set.source_version,
                        **p.model_dump(),
                    )
                )

    def passages(self, source_id: str, version: int) -> list[Passage]:
        p = t.passage
        query = (
            select(p.c.id, p.c.locator, p.c.heading, p.c.text, p.c.text_sha256, p.c.ordinal)
            .where(p.c.source_id == source_id, p.c.source_version == version)
            .order_by(p.c.ordinal, p.c.id)
        )
        return [Passage.model_validate(dict(row)) for row in self._connection.execute(query).mappings()]

    def _require_draft_version(self, source_id: str, version: int) -> None:
        what = ref(source_id, version)
        status = _locked_status(
            self._connection, t.source_version, _source_version_key(source_id, version), what
        )
        _require_draft(status, what)


# ------------------------------------------------------------------------ releases


@dataclass(frozen=True, order=True)
class ReleaseItem:
    """One pinned version in a release: a knowledge object or a source version."""

    kind: Literal["object", "source"]
    id: str
    version: int
    language: str = "en"


@dataclass(frozen=True)
class Release:
    id: int
    note: str
    created_by: UUID
    created_at: datetime
    integrity_report: dict[str, Any]
    is_active: bool
    activated_at: datetime | None
    items: tuple[ReleaseItem, ...]


class ReleaseRepository:
    """Releases: immutable lists of published versions (ADR-0005). Activation and rollback are W05-01."""

    def __init__(self, connection: Connection) -> None:
        self._connection = connection

    def create(
        self,
        *,
        note: str,
        created_by: UUID,
        integrity_report: dict[str, Any],
        items: Sequence[ReleaseItem],
    ) -> Release:
        """Create an inactive release. Every item must exist and be published; the rows stay locked
        (FOR SHARE) until the transaction ends, so they cannot change status underneath it."""
        if not items:
            raise NotStorableError("a release needs at least one item")
        for item in items:
            if item.kind not in ("object", "source"):
                raise NotStorableError(f"{item.id}: unknown release item kind {item.kind!r}")
            if item.kind == "source" and item.language != "en":
                raise NotStorableError(f"{item.id}: a source version has no language; use language 'en'")
        keys = [(i.kind, i.id, i.language) for i in items]
        if len(set(keys)) != len(keys):
            raise NotStorableError("a release lists the same item twice")
        with _atomic(self._connection, "release"):
            for item in sorted(items):
                self._require_published(item)
            release_id: int = self._connection.execute(
                insert(t.release)
                .values(note=note, created_by=created_by, integrity_report=integrity_report)
                .returning(t.release.c.id)
            ).scalar_one()
            self._connection.execute(
                insert(t.release_item),
                [
                    {
                        "release_id": release_id,
                        "item_kind": i.kind,
                        "item_id": i.id,
                        "item_version": i.version,
                        "language": i.language,
                    }
                    for i in items
                ],
            )
        return self.get(release_id)

    def get(self, release_id: int) -> Release:
        row = (
            self._connection.execute(select(t.release).where(t.release.c.id == release_id)).mappings().first()
        )
        if row is None:
            raise NotFoundError(f"release {release_id} does not exist")
        ri = t.release_item
        items = self._connection.execute(
            select(ri)
            .where(ri.c.release_id == release_id)
            .order_by(ri.c.item_kind, ri.c.item_id, ri.c.language)
        ).mappings()
        return Release(
            id=row["id"],
            note=row["note"],
            created_by=row["created_by"],
            created_at=row["created_at"],
            integrity_report=row["integrity_report"],
            is_active=row["is_active"],
            activated_at=row["activated_at"],
            items=tuple(
                ReleaseItem(
                    kind=i["item_kind"], id=i["item_id"], version=i["item_version"], language=i["language"]
                )
                for i in items
            ),
        )

    def _require_published(self, item: ReleaseItem) -> None:
        what = ref(item.id, item.version, item.language)
        if item.kind == "object":
            status = _locked_status(
                self._connection,
                t.knowledge_object,
                _object_key(item.id, item.version, item.language),
                what,
                shared=True,
            )
        else:
            status = _locked_status(
                self._connection,
                t.source_version,
                _source_version_key(item.id, item.version),
                what,
                shared=True,
            )
        if status is not PubStatus.PUBLISHED:
            raise NotPublishedError(f"{what} is {status}; a release holds published versions only")
