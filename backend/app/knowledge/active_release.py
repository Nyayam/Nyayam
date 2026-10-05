"""The citizen read path: the active knowledge release, and nothing else (TECHNICAL_SPECIFICATION §3.1 A2).

Citizen routers get an ``ActiveReleaseReader``. It has no way to read drafts, other versions or other
releases: it takes no status, version or id, and every query is pinned to the release that is active when
it starts. Staff tools use ``app.knowledge.repository`` instead.

The object query is DATABASE_SCHEMA §4 "Journey snapshot load". Building the in-memory graph from the
snapshot and caching it per ``release_id`` is W05-02.
"""

from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import Connection, and_, select

from app.knowledge import tables as t
from app.knowledge.model import KnowledgeObjectBase
from app.knowledge.repository import SourceVersionRecord, objects_from_rows, source_version_from_row


@dataclass(frozen=True)
class ReleaseSnapshot:
    """The pinned versions of one release: knowledge objects (with their edges) and source versions."""

    release_id: int
    objects: tuple[KnowledgeObjectBase, ...]
    sources: tuple[SourceVersionRecord, ...]


class ActiveReleaseReader:
    def __init__(self, connection: Connection) -> None:
        self._connection = connection

    def active_release_id(self) -> int | None:
        r = t.release
        release_id: int | None = self._connection.execute(
            select(r.c.id).where(r.c.is_active)
        ).scalar_one_or_none()
        return release_id

    def snapshot(self) -> ReleaseSnapshot | None:
        """The active release, or None when no release is active.

        The release id is read once and every query is pinned to it, so a release activated meanwhile never
        mixes into the result.
        """
        release_id = self.active_release_id()
        if release_id is None:
            return None
        ko, rel, ri, sv = t.knowledge_object, t.relation, t.release_item, t.source_version
        object_items = and_(ri.c.release_id == release_id, ri.c.item_kind == "object")
        objects = (
            self._connection.execute(
                select(ko)
                .join(
                    ri,
                    and_(
                        object_items,
                        ri.c.item_id == ko.c.id,
                        ri.c.item_version == ko.c.version,
                        ri.c.language == ko.c.language,
                    ),
                )
                .order_by(ko.c.id, ko.c.version, ko.c.language)
            )
            .mappings()
            .all()
        )
        edges = self._connection.execute(
            select(rel)
            .join(
                ri,
                and_(
                    object_items,
                    ri.c.item_id == rel.c.owner_id,
                    ri.c.item_version == rel.c.owner_version,
                    ri.c.language == rel.c.owner_language,
                ),
            )
            .order_by(rel.c.id)
        ).mappings()
        sources = self._connection.execute(
            select(sv)
            .join(
                ri,
                and_(
                    ri.c.release_id == release_id,
                    ri.c.item_kind == "source",
                    ri.c.item_id == sv.c.source_id,
                    ri.c.item_version == sv.c.version,
                ),
            )
            .order_by(sv.c.source_id, sv.c.version)
        ).mappings()
        return ReleaseSnapshot(
            release_id=release_id,
            objects=tuple(objects_from_rows(objects, edges)),
            sources=tuple(source_version_from_row(row) for row in sources),
        )
