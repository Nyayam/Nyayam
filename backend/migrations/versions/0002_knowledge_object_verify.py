"""Open legal facts on knowledge objects: ``knowledge_object.verify`` (P-2 option 1; O-7, Gate review F-2).

PROPOSAL - NOT APPROVED. Applies only after WS5 + WS2 approve P-2 (docs/proposals/W02_DECISIONS_REQUIRED.md)
and DATABASE_SCHEMA §3 is updated in the same PR.

MEP §9.1 carries open legal facts as ``verify:`` items that block approval. The Pydantic model enforces
this, but 0001 has no column to keep them, so ``ks import`` (W03-02) would lose them. This migration adds:

* ``verify text[] NOT NULL DEFAULT '{}'``, with no NULL elements;
* ``CHECK (status NOT IN ('published','superseded') OR cardinality(verify) = 0)``: an object with open
  items cannot be published;
* ``verify`` in the content lock of ``knowledge.forbid_published_edit()``, so it is frozen with the rest of
  the content once the object leaves ``draft``.

Not here: Source-owned ``SUPERSEDES`` edges (the second half of P-2). That still needs a decision between
``source_version.amended_by`` and a ``knowledge.source_relation`` table.

The SQL is frozen: it does not import application code.

Revision ID: 0002
Revises: 0001
Create Date: 2026-10-05
"""

from __future__ import annotations

from alembic import op

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

# The 0001 function with NEW.verify / OLD.verify added to the locked content row.
LOCK_WITH_VERIFY = r"""
CREATE OR REPLACE FUNCTION knowledge.forbid_published_edit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT knowledge.transition_allowed(OLD.status, NEW.status) THEN
    RAISE EXCEPTION 'status transition % -> % is not allowed for %@%', OLD.status, NEW.status, OLD.id, OLD.version
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.status <> 'draft' AND
     ROW(NEW.id, NEW.version, NEW.language, NEW.type, NEW.title, NEW.plain_summary, NEW.life_events,
         NEW.jurisdiction, NEW.payload, NEW.valid_from, NEW.valid_to, NEW.next_review_due,
         NEW.authored_by, NEW.change_note, NEW.created_at, NEW.verify)
     IS DISTINCT FROM
     ROW(OLD.id, OLD.version, OLD.language, OLD.type, OLD.title, OLD.plain_summary, OLD.life_events,
         OLD.jurisdiction, OLD.payload, OLD.valid_from, OLD.valid_to, OLD.next_review_due,
         OLD.authored_by, OLD.change_note, OLD.created_at, OLD.verify) THEN
    RAISE EXCEPTION 'content of %@% is locked in status %; create a new version', OLD.id, OLD.version, OLD.status
      USING ERRCODE = 'check_violation';
  END IF;
  IF ROW(NEW.reviewed_by, NEW.review_checklist) IS DISTINCT FROM ROW(OLD.reviewed_by, OLD.review_checklist)
     AND NOT (OLD.status = 'draft' OR (OLD.status = 'in_review' AND NEW.status = 'published')) THEN
    RAISE EXCEPTION 'review fields of %@% can change only when it is approved', OLD.id, OLD.version
      USING ERRCODE = 'check_violation';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
"""

# Exactly the 0001 function, restored on downgrade.
LOCK_0001 = LOCK_WITH_VERIFY.replace(", NEW.verify)", ")").replace(", OLD.verify)", ")")


def upgrade() -> None:
    op.execute(
        """
ALTER TABLE knowledge.knowledge_object
  ADD COLUMN verify text[] NOT NULL DEFAULT '{}',
  ADD CONSTRAINT ko_verify_no_null_items CHECK (array_position(verify, NULL) IS NULL),
  ADD CONSTRAINT ko_published_has_no_open_verify
    CHECK (status NOT IN ('published','superseded') OR cardinality(verify) = 0);
"""
    )
    op.execute(LOCK_WITH_VERIFY)


def downgrade() -> None:
    op.execute(LOCK_0001)
    op.execute(
        """
ALTER TABLE knowledge.knowledge_object
  DROP CONSTRAINT ko_published_has_no_open_verify,
  DROP CONSTRAINT ko_verify_no_null_items,
  DROP COLUMN verify;
"""
    )
