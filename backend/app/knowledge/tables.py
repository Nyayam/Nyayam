"""SQLAlchemy 2.0 table definitions for the ``knowledge`` schema (W03-01).

These mirror migrations 0001 and 0002 (docs/DATABASE_SCHEMA.md §3) so that the repository layer can build
queries. They are **not** used to create or change tables: the migrations own the schema, and
``tests/test_knowledge_repository.py`` checks that these definitions match the migrated database.

Constraints, triggers and defaults live in the database and are not repeated here, except where a query
needs them (primary keys).
"""

from __future__ import annotations

from sqlalchemy import (
    CHAR,
    BigInteger,
    Boolean,
    Column,
    Date,
    DateTime,
    Integer,
    MetaData,
    SmallInteger,
    Table,
    Text,
)
from sqlalchemy.dialects.postgresql import ARRAY, ENUM, JSONB, UUID

from app.knowledge.model import ObjectType, PubStatus, RelType

SCHEMA = "knowledge"
metadata = MetaData(schema=SCHEMA)

# The types exist already (migration 0001); create_type=False keeps SQLAlchemy from emitting DDL.
ko_type = ENUM(*(t.value for t in ObjectType), name="ko_type", schema=SCHEMA, create_type=False)
pub_status = ENUM(*(s.value for s in PubStatus), name="pub_status", schema=SCHEMA, create_type=False)
rel_type = ENUM(*(r.value for r in RelType), name="rel_type", schema=SCHEMA, create_type=False)

source = Table(
    "source",
    metadata,
    Column("id", Text, primary_key=True),
    Column("title", Text, nullable=False),
    Column("source_kind", Text, nullable=False),
    Column("issuing_body", Text, nullable=False),
    Column("authority_rank", SmallInteger, nullable=False),
    Column("jurisdiction", Text, nullable=False),
    Column("created_at", DateTime(timezone=True), nullable=False),
)

source_version = Table(
    "source_version",
    metadata,
    Column("source_id", Text, primary_key=True),
    Column("version", Integer, primary_key=True),
    Column("status", pub_status, nullable=False),
    Column("url", Text, nullable=False),
    Column("retrieved_on", Date, nullable=False),
    Column("effective_date", Date),
    Column("version_label", Text),
    Column("last_reviewed_on", Date),
    Column("next_review_due", Date, nullable=False),
    Column("amended_by", ARRAY(Text), nullable=False),
    Column("authored_by", UUID(as_uuid=True), nullable=False),
    Column("reviewed_by", UUID(as_uuid=True)),
    Column("change_note", Text),
    Column("created_at", DateTime(timezone=True), nullable=False),
)

source_file = Table(
    "source_file",
    metadata,
    Column("source_id", Text, primary_key=True),
    Column("version", Integer, primary_key=True),
    Column("storage_path", Text, nullable=False),
    Column("media_type", Text, nullable=False),
    Column("size_bytes", BigInteger, nullable=False),
    Column("sha256", CHAR(64), nullable=False),
)

passage = Table(
    "passage",
    metadata,
    Column("id", Text, primary_key=True),
    Column("source_id", Text, nullable=False),
    Column("source_version", Integer, primary_key=True),
    Column("locator", Text, nullable=False),
    Column("heading", Text),
    Column("text", Text, nullable=False),
    Column("text_sha256", CHAR(64), nullable=False),
    Column("ordinal", Integer, nullable=False),
)

knowledge_object = Table(
    "knowledge_object",
    metadata,
    Column("id", Text, primary_key=True),
    Column("version", Integer, primary_key=True),
    Column("type", ko_type, nullable=False),
    Column("status", pub_status, nullable=False),
    Column("title", Text, nullable=False),
    Column("plain_summary", Text),
    Column("life_events", ARRAY(Text), nullable=False),
    Column("jurisdiction", Text, nullable=False),
    Column("language", Text, primary_key=True),
    Column("payload", JSONB, nullable=False),
    Column("valid_from", Date),
    Column("valid_to", Date),
    Column("next_review_due", Date, nullable=False),
    Column("authored_by", UUID(as_uuid=True), nullable=False),
    Column("reviewed_by", UUID(as_uuid=True)),
    Column("review_checklist", JSONB),
    Column("change_note", Text),
    Column("created_at", DateTime(timezone=True), nullable=False),
    Column("updated_at", DateTime(timezone=True), nullable=False),
    Column("verify", ARRAY(Text), nullable=False),  # migration 0002 (DEC-059)
)

relation = Table(
    "relation",
    metadata,
    Column("id", BigInteger, primary_key=True),
    Column("owner_id", Text, nullable=False),
    Column("owner_version", Integer, nullable=False),
    Column("owner_language", Text, nullable=False),
    Column("from_id", Text, nullable=False),
    Column("rel_type", rel_type, nullable=False),
    Column("to_id", Text, nullable=False),
    Column("properties", JSONB, nullable=False),
)

release = Table(
    "release",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("created_by", UUID(as_uuid=True), nullable=False),
    Column("created_at", DateTime(timezone=True), nullable=False),
    Column("note", Text, nullable=False),
    Column("integrity_report", JSONB, nullable=False),
    Column("is_active", Boolean, nullable=False),
    Column("activated_at", DateTime(timezone=True)),
)

release_item = Table(
    "release_item",
    metadata,
    Column("release_id", Integer, primary_key=True),
    Column("item_kind", Text, primary_key=True),
    Column("item_id", Text, primary_key=True),
    Column("item_version", Integer, nullable=False),
    Column("language", Text, primary_key=True),
)
