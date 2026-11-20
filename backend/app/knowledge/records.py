"""Typed records and row conversion shared by the staff repositories and the citizen read path (W03-01).

``app.knowledge.repository`` (staff tools) and ``app.knowledge.active_release`` (citizens) both import this
module. The citizen side must never import the repository itself: that is the import-linter contract "A2:
citizen side" in ``backend/pyproject.toml`` (TECHNICAL_SPECIFICATION §3.1 A2).

Rows are rebuilt through the same Pydantic models that validate writes (A6). A stored row that no longer
validates fails closed with ``CorruptRowError``, which names the row.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable
from datetime import date, datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import Field, StringConstraints, ValidationError
from sqlalchemy import RowMapping

from app.knowledge import tables as t
from app.knowledge.model import (
    OBJECT_CLASSES,
    Jurisdiction,
    KnowledgeObjectBase,
    ObjectType,
    PubStatus,
    Sha256,
    SourceId,
    Str120,
    Str200,
    Str600,
    Strict,
)

MAX_SOURCE_FILE_BYTES = 20 * 1024 * 1024  # DATABASE_SCHEMA §3, knowledge.source_file


class RepositoryError(Exception):
    """Base class for errors the repository layer raises on purpose."""


class CorruptRowError(RepositoryError):
    """A stored row does not validate against the knowledge model (for example a published object with an
    incomplete review checklist, which the database alone cannot detect)."""


def ref(item_id: str, version: int, language: str = "en") -> str:
    """``id@version`` as cited in responses (KNOWLEDGE_MODEL §4); the language is shown when not English."""
    return f"{item_id}@{version}" if language == "en" else f"{item_id}@{version}/{language}"


# ------------------------------------------------------------------------ source rows

SourceKind = Literal["act", "rules", "notification", "official_portal", "official_guidance"]
MediaType = Literal["application/pdf", "text/html", "text/plain"]
Url = Annotated[str, StringConstraints(pattern=r"^https?://[^\s]+$", max_length=500)]


class SourceRecord(Strict):
    """A row of ``knowledge.source``: the document itself, independent of its versions."""

    id: SourceId
    title: Str120
    source_kind: SourceKind
    issuing_body: Str200
    authority_rank: Annotated[int, Field(ge=1, le=3)]
    jurisdiction: Jurisdiction = "IN"
    created_at: datetime | None = None


class SourceVersionRecord(Strict):
    """A row of ``knowledge.source_version``. ``status``, ``authored_by``, ``reviewed_by`` and
    ``created_at`` are set by the system."""

    source_id: SourceId
    version: Annotated[int, Field(ge=1)]
    url: Url
    retrieved_on: date
    next_review_due: date
    effective_date: date | None = None
    version_label: Str120 | None = None
    last_reviewed_on: date | None = None
    amended_by: list[SourceId] = Field(default_factory=list)
    change_note: Str600 | None = None
    status: PubStatus = PubStatus.DRAFT
    authored_by: UUID | None = None
    reviewed_by: UUID | None = None
    created_at: datetime | None = None


class SourceFileRecord(Strict):
    """A row of ``knowledge.source_file``: where the uploaded file of a source version is, and its hash."""

    source_id: SourceId
    version: Annotated[int, Field(ge=1)]
    storage_path: Annotated[str, StringConstraints(min_length=1, max_length=500)]
    media_type: MediaType
    size_bytes: Annotated[int, Field(ge=0, le=MAX_SOURCE_FILE_BYTES)]
    sha256: Sha256


# ------------------------------------------------------------------------ row conversion


def objects_from_rows(
    rows: Iterable[RowMapping], relation_rows: Iterable[RowMapping]
) -> list[KnowledgeObjectBase]:
    """Rebuild typed objects from ``knowledge_object`` rows and the ``relation`` rows they own.

    ``relation_rows`` must be ordered by ``relation.id`` (insertion order is the authored order).
    """
    edges: dict[tuple[str, int, str], list[dict[str, Any]]] = defaultdict(list)
    for edge in relation_rows:
        key = (edge["owner_id"], edge["owner_version"], edge["owner_language"])
        edges[key].append({"type": edge["rel_type"], "to": edge["to_id"], **edge["properties"]})
    objects: list[KnowledgeObjectBase] = []
    for row in rows:
        data = {c.name: row[c.name] for c in t.knowledge_object.columns}
        data["authored_by"] = str(row["authored_by"])
        data["reviewed_by"] = None if row["reviewed_by"] is None else str(row["reviewed_by"])
        data["relations"] = edges[(row["id"], row["version"], row["language"])]
        try:
            objects.append(OBJECT_CLASSES[ObjectType(row["type"])].model_validate(data))
        except ValidationError as error:
            what = ref(row["id"], row["version"], row["language"])
            raise CorruptRowError(f"stored {what} does not validate: {error}") from error
    return objects


def source_version_from_row(row: RowMapping) -> SourceVersionRecord:
    try:
        return SourceVersionRecord.model_validate({c.name: row[c.name] for c in t.source_version.columns})
    except ValidationError as error:
        what = ref(row["source_id"], row["version"])
        raise CorruptRowError(f"stored {what} does not validate: {error}") from error
