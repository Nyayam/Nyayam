"""Initial schema: knowledge, app and audit (W02-04).

Implements docs/DATABASE_SCHEMA.md §3 for the ``knowledge``, ``app`` and ``audit`` schemas, plus the parts
the DDL only names in comments:

* ``knowledge.relation_rule`` seeded with the 23 allowed triples of KNOWLEDGE_MODEL §3 (T-KG-02);
* status triggers: new rows start as ``draft``; only the lifecycle transitions of KNOWLEDGE_MODEL §6 are
  allowed; rows past ``draft`` cannot be deleted;
* immutability: once a knowledge object leaves ``draft`` its content columns and its edges are locked
  (KNOWLEDGE_MODEL §6 "in_review: locked", T-KG-05);
* the relation trigger: ``(type(from_id), rel_type, type(to_id))`` must be in ``relation_rule``, and CITES
  must carry ``passage_id`` or ``locator``;
* ``audit.audit_log`` append-only (no UPDATE, DELETE or TRUNCATE, even for the owner);
* least-privilege grants for the ``nyayam_app`` role.

Two additions follow the knowledge model's text rather than the DDL: ``CHECK (from_id = owner_id)`` (edges
are versioned with their source object, §3) and ``CHECK (type = knowledge.type_of_id(id))`` (id prefix
matches type, §7.1).

Not here, by plan (MEP §13.2): the ``retrieval`` schema (passage embeddings, W05). The ``vector`` extension
is enabled now.

The SQL is frozen: it does not import application code, so later model changes cannot alter it.

Revision ID: 0001
Revises:
Create Date: 2026-09-24
"""

from __future__ import annotations

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

# KNOWLEDGE_MODEL §3 / §3.1. Kept literally here (a migration is frozen); a test checks it equals
# app.knowledge.model.ALLOWED_TRIPLES.
NON_SOURCE = ("LifeEvent", "Right", "Duty", "Procedure", "Document", "Authority", "Timeline", "Condition")
RELATION_RULES = (
    ("LifeEvent", "HAS_RIGHT", "Right"),
    ("LifeEvent", "HAS_DUTY", "Duty"),
    ("LifeEvent", "HAS_PROCEDURE", "Procedure"),
    ("Procedure", "NEXT_STEP", "Procedure"),
    ("Procedure", "APPLIES_IF", "Condition"),
    ("Right", "APPLIES_IF", "Condition"),
    ("Duty", "APPLIES_IF", "Condition"),
    ("Document", "APPLIES_IF", "Condition"),
    ("Procedure", "REQUIRES", "Document"),
    ("Procedure", "HANDLED_BY", "Authority"),
    ("Procedure", "HAS_TIMELINE", "Timeline"),
    ("Right", "HAS_TIMELINE", "Timeline"),
    ("Right", "EXCEPTION", "Condition"),
    ("Procedure", "EXCEPTION", "Condition"),
    *((t, "CITES", "Source") for t in NON_SOURCE),
    ("Source", "SUPERSEDES", "Source"),
)

SCHEMA_SQL = r"""
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS citext;
CREATE SCHEMA knowledge;
CREATE SCHEMA app;
CREATE SCHEMA audit;

-- ---------------------------------------------------------------- enums
CREATE TYPE knowledge.ko_type AS ENUM
  ('LifeEvent','Right','Duty','Procedure','Document','Authority','Timeline','Condition','Source');
CREATE TYPE knowledge.pub_status AS ENUM
  ('draft','in_review','published','superseded','withdrawn');
CREATE TYPE knowledge.rel_type AS ENUM
  ('HAS_RIGHT','HAS_DUTY','HAS_PROCEDURE','NEXT_STEP','APPLIES_IF','REQUIRES','HANDLED_BY',
   'HAS_TIMELINE','EXCEPTION','CITES','SUPERSEDES');
CREATE TYPE app.staff_role AS ENUM ('editor','reviewer','admin');

-- Object type from an id prefix (KNOWLEDGE_MODEL §4); NULL for a malformed id.
CREATE FUNCTION knowledge.type_of_id(object_id text) RETURNS knowledge.ko_type
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT (CASE
    WHEN object_id ~ '^SRC-[A-Z0-9-]{3,40}$'   THEN 'Source'
    WHEN object_id ~ '^LE-[A-Z]{2,4}-[0-9]{4}$'  THEN 'LifeEvent'
    WHEN object_id ~ '^RT-[A-Z]{2,4}-[0-9]{4}$'  THEN 'Right'
    WHEN object_id ~ '^DU-[A-Z]{2,4}-[0-9]{4}$'  THEN 'Duty'
    WHEN object_id ~ '^PR-[A-Z]{2,4}-[0-9]{4}$'  THEN 'Procedure'
    WHEN object_id ~ '^DOC-[A-Z]{2,4}-[0-9]{4}$' THEN 'Document'
    WHEN object_id ~ '^AU-[A-Z]{2,4}-[0-9]{4}$'  THEN 'Authority'
    WHEN object_id ~ '^TL-[A-Z]{2,4}-[0-9]{4}$'  THEN 'Timeline'
    WHEN object_id ~ '^CD-[A-Z]{2,4}-[0-9]{4}$'  THEN 'Condition'
  END)::knowledge.ko_type
$$;

-- Lifecycle transitions (KNOWLEDGE_MODEL §6).
CREATE FUNCTION knowledge.transition_allowed(old_status knowledge.pub_status, new_status knowledge.pub_status)
RETURNS boolean LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE AS $$
  SELECT (old_status, new_status) IN (
    ('draft'::knowledge.pub_status, 'in_review'::knowledge.pub_status),
    ('in_review', 'draft'),
    ('in_review', 'published'),
    ('published', 'superseded'),
    ('published', 'withdrawn'))
$$;

-- ---------------------------------------------------------------- staff (needed by FKs below)
CREATE TABLE app.staff_user (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  username        citext UNIQUE NOT NULL,
  password_hash   text NOT NULL,                     -- Argon2id encoded string
  roles           app.staff_role[] NOT NULL CHECK (cardinality(roles) >= 1),
  is_active       boolean NOT NULL DEFAULT true,
  failed_logins   int NOT NULL DEFAULT 0,
  locked_until    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- sources
CREATE TABLE knowledge.source (
  id              text PRIMARY KEY CHECK (id ~ '^SRC-[A-Z0-9-]{3,40}$'),
  title           text NOT NULL,
  source_kind     text NOT NULL CHECK (source_kind IN
                    ('act','rules','notification','official_portal','official_guidance')),
  issuing_body    text NOT NULL,
  authority_rank  smallint NOT NULL CHECK (authority_rank BETWEEN 1 AND 3),
  jurisdiction    text NOT NULL DEFAULT 'IN' CHECK (jurisdiction ~ '^IN(-[A-Z]{2})?$'),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE knowledge.source_version (
  source_id         text NOT NULL REFERENCES knowledge.source(id),
  version           int  NOT NULL CHECK (version >= 1),
  status            knowledge.pub_status NOT NULL DEFAULT 'draft',
  url               text NOT NULL,
  retrieved_on      date NOT NULL,
  effective_date    date,
  version_label     text,
  last_reviewed_on  date,
  next_review_due   date NOT NULL,
  amended_by        text[] NOT NULL DEFAULT '{}',
  authored_by       uuid NOT NULL REFERENCES app.staff_user(id),
  reviewed_by       uuid REFERENCES app.staff_user(id),
  change_note       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (source_id, version),
  CHECK (reviewed_by IS NULL OR reviewed_by <> authored_by),
  CHECK (status NOT IN ('published','superseded') OR reviewed_by IS NOT NULL)
);
CREATE UNIQUE INDEX one_published_source_version
  ON knowledge.source_version(source_id) WHERE status = 'published';

CREATE TABLE knowledge.source_file (
  source_id     text NOT NULL,
  version       int  NOT NULL,
  storage_path  text NOT NULL,                       -- path on the mounted volume
  media_type    text NOT NULL CHECK (media_type IN ('application/pdf','text/html','text/plain')),
  size_bytes    bigint NOT NULL CHECK (size_bytes <= 20 * 1024 * 1024),
  sha256        char(64) NOT NULL,
  PRIMARY KEY (source_id, version),
  FOREIGN KEY (source_id, version) REFERENCES knowledge.source_version(source_id, version)
);

CREATE TABLE knowledge.passage (
  id              text NOT NULL,                     -- e.g. CPA2019-S69
  source_id       text NOT NULL,
  source_version  int  NOT NULL,
  locator         text NOT NULL,                     -- 's. 69(1)'
  heading         text,                              -- margin note, kept out of text
  text            text NOT NULL CHECK (length(text) BETWEEN 20 AND 8000),
  text_sha256     char(64) NOT NULL,
  ordinal         int NOT NULL,                      -- order within the source
  PRIMARY KEY (id, source_version),
  FOREIGN KEY (source_id, source_version) REFERENCES knowledge.source_version(source_id, version)
);

-- ---------------------------------------------------------------- knowledge objects
CREATE TABLE knowledge.knowledge_object (
  id                text NOT NULL,
  version           int  NOT NULL CHECK (version >= 1),
  type              knowledge.ko_type NOT NULL,
  status            knowledge.pub_status NOT NULL DEFAULT 'draft',
  title             text NOT NULL CHECK (length(title) BETWEEN 3 AND 120),
  plain_summary     text CHECK (plain_summary IS NULL OR length(plain_summary) <= 600),
  life_events       text[] NOT NULL DEFAULT '{}',
  jurisdiction      text NOT NULL DEFAULT 'IN' CHECK (jurisdiction ~ '^IN(-[A-Z]{2})?$'),
  language          text NOT NULL DEFAULT 'en',
  payload           jsonb NOT NULL,                  -- validated by typed models per `type`
  valid_from        date,
  valid_to          date,
  next_review_due   date NOT NULL,
  authored_by       uuid NOT NULL REFERENCES app.staff_user(id),
  reviewed_by       uuid REFERENCES app.staff_user(id),
  review_checklist  jsonb,
  change_note       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (id, version, language),
  CHECK (id ~ '^(LE|RT|DU|PR|DOC|AU|TL|CD)-[A-Z]{2,4}-\d{4}$'),
  CHECK (type = knowledge.type_of_id(id)),                                   -- id prefix matches type
  CHECK (reviewed_by IS NULL OR reviewed_by <> authored_by),                 -- two-person rule
  CHECK (status NOT IN ('published','superseded')
         OR (reviewed_by IS NOT NULL AND review_checklist IS NOT NULL)),
  CHECK (version = 1 OR change_note IS NOT NULL),
  CHECK (type IN ('Condition') OR plain_summary IS NOT NULL)
);
CREATE UNIQUE INDEX one_published_ko_version
  ON knowledge.knowledge_object(id, language) WHERE status = 'published';
CREATE INDEX ko_life_events ON knowledge.knowledge_object USING gin (life_events);
CREATE INDEX ko_review_due  ON knowledge.knowledge_object(next_review_due) WHERE status = 'published';

-- ---------------------------------------------------------------- relations
CREATE TABLE knowledge.relation_rule (
  from_type  knowledge.ko_type NOT NULL,
  rel_type   knowledge.rel_type NOT NULL,
  to_type    knowledge.ko_type NOT NULL,
  PRIMARY KEY (from_type, rel_type, to_type)
);

CREATE TABLE knowledge.relation (
  id             bigserial PRIMARY KEY,
  owner_id       text NOT NULL,          -- edge belongs to this object's version
  owner_version  int  NOT NULL,
  owner_language text NOT NULL DEFAULT 'en',
  from_id        text NOT NULL,
  rel_type       knowledge.rel_type NOT NULL,
  to_id          text NOT NULL,          -- knowledge object id or source id
  properties     jsonb NOT NULL DEFAULT '{}',   -- order, label, mandatory, passage_id, locator...
  FOREIGN KEY (owner_id, owner_version, owner_language)
    REFERENCES knowledge.knowledge_object(id, version, language) ON DELETE RESTRICT,
  CHECK (from_id = owner_id)             -- edges are versioned with their source object (§3)
);
CREATE INDEX relation_from ON knowledge.relation(from_id, rel_type);
CREATE INDEX relation_to   ON knowledge.relation(to_id, rel_type);

-- ---------------------------------------------------------------- releases
CREATE TABLE knowledge.release (
  id              serial PRIMARY KEY,
  created_by      uuid NOT NULL REFERENCES app.staff_user(id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  note            text NOT NULL,
  integrity_report jsonb NOT NULL,         -- results of G1-G9
  is_active       boolean NOT NULL DEFAULT false,
  activated_at    timestamptz
);
CREATE UNIQUE INDEX one_active_release ON knowledge.release((true)) WHERE is_active;

CREATE TABLE knowledge.release_item (
  release_id   int  NOT NULL REFERENCES knowledge.release(id),
  item_kind    text NOT NULL CHECK (item_kind IN ('object','source')),
  item_id      text NOT NULL,
  item_version int  NOT NULL,
  language     text NOT NULL DEFAULT 'en',
  PRIMARY KEY (release_id, item_kind, item_id, language)
);

-- ---------------------------------------------------------------- app
CREATE TABLE app.staff_session (
  id           char(64) PRIMARY KEY,       -- SHA-256 of the random session token
  user_id      uuid NOT NULL REFERENCES app.staff_user(id),
  created_at   timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at   timestamptz NOT NULL,
  revoked      boolean NOT NULL DEFAULT false
);

CREATE TABLE app.journey_session (          -- anonymous, expires after 24 h
  id              char(64) PRIMARY KEY,     -- SHA-256 of cookie value
  life_event_id   text,
  answers         jsonb NOT NULL DEFAULT '{}',   -- closed-choice answers only
  release_id      int REFERENCES knowledge.release(id),
  classifier_version text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  expires_at      timestamptz NOT NULL
);

CREATE TABLE app.feedback (
  id            bigserial PRIMARY KEY,
  target_kind   text NOT NULL CHECK (target_kind IN ('step','explanation','journey','classification')),
  target_id     text NOT NULL,
  release_id    int REFERENCES knowledge.release(id),
  rating        smallint CHECK (rating BETWEEN 1 AND 5),
  understood    boolean,
  comment       text CHECK (length(comment) <= 500),   -- PII-scrubbed before insert
  status        text NOT NULL DEFAULT 'new' CHECK (status IN ('new','triaged','actioned','dismissed')),
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.coverage_gap (             -- fallbacks and out-of-scope, no citizen text
  id            bigserial PRIMARY KEY,
  kind          text NOT NULL CHECK (kind IN ('out_of_scope','low_confidence','retrieval_insufficient',
                                              'explanation_rejected','explainer_unavailable')),
  life_event_id text,
  step_id       text,
  detail        jsonb NOT NULL DEFAULT '{}',   -- e.g. fail_reasons, top labels + scores
  release_id    int,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.config (
  key         text PRIMARY KEY,               -- 'classifier.accept_threshold', 'explainer.enabled'
  value       jsonb NOT NULL,
  updated_by  uuid REFERENCES app.staff_user(id),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- audit (append-only)
CREATE TABLE audit.audit_log (
  id          bigserial PRIMARY KEY,
  at          timestamptz NOT NULL DEFAULT now(),
  actor_id    uuid,
  actor_roles text[],
  action      text NOT NULL,
  object_ref  text,                           -- 'PR-CONS-0005@3'
  before_sha  char(64),
  after_sha   char(64),
  request_id  text,
  ip_trunc    inet,
  prev_hash   char(64) NOT NULL,
  row_hash    char(64) NOT NULL
);
REVOKE UPDATE, DELETE, TRUNCATE ON audit.audit_log FROM PUBLIC;
"""

TRIGGERS_SQL = r"""
-- New knowledge rows start as drafts; publishing happens through the review workflow.
CREATE FUNCTION knowledge.guard_insert_draft() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status <> 'draft' THEN
    RAISE EXCEPTION 'new % rows must start as draft (got %)', TG_TABLE_NAME, NEW.status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

-- Rows past draft are history and are never deleted (KNOWLEDGE_MODEL §1.4).
CREATE FUNCTION knowledge.guard_delete_draft_only() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status <> 'draft' THEN
    RAISE EXCEPTION 'cannot delete a % row in status %', TG_TABLE_NAME, OLD.status
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN OLD;
END $$;

-- Knowledge object updates: lifecycle transitions only; content locked once it leaves draft; review
-- fields set only while draft or on in_review -> published.
CREATE FUNCTION knowledge.forbid_published_edit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT knowledge.transition_allowed(OLD.status, NEW.status) THEN
    RAISE EXCEPTION 'status transition % -> % is not allowed for %@%', OLD.status, NEW.status, OLD.id, OLD.version
      USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.status <> 'draft' AND
     ROW(NEW.id, NEW.version, NEW.language, NEW.type, NEW.title, NEW.plain_summary, NEW.life_events,
         NEW.jurisdiction, NEW.payload, NEW.valid_from, NEW.valid_to, NEW.next_review_due,
         NEW.authored_by, NEW.change_note, NEW.created_at)
     IS DISTINCT FROM
     ROW(OLD.id, OLD.version, OLD.language, OLD.type, OLD.title, OLD.plain_summary, OLD.life_events,
         OLD.jurisdiction, OLD.payload, OLD.valid_from, OLD.valid_to, OLD.next_review_due,
         OLD.authored_by, OLD.change_note, OLD.created_at) THEN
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

-- Source versions: lifecycle transitions only.
CREATE FUNCTION knowledge.guard_source_status() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT knowledge.transition_allowed(OLD.status, NEW.status) THEN
    RAISE EXCEPTION 'status transition % -> % is not allowed for %@%', OLD.status, NEW.status,
      OLD.source_id, OLD.version USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

-- Relations: allowed triple, CITES provenance, and edges locked with their owner version.
CREATE FUNCTION knowledge.guard_relation() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  owner_status knowledge.pub_status;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT status INTO owner_status FROM knowledge.knowledge_object
     WHERE id = OLD.owner_id AND version = OLD.owner_version AND language = OLD.owner_language;
    IF owner_status IS DISTINCT FROM 'draft' THEN
      RAISE EXCEPTION 'edges of %@% are locked (owner is %)', OLD.owner_id, OLD.owner_version, owner_status
        USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  SELECT status INTO owner_status FROM knowledge.knowledge_object
   WHERE id = NEW.owner_id AND version = NEW.owner_version AND language = NEW.owner_language;
  IF owner_status IS DISTINCT FROM 'draft' THEN
    RAISE EXCEPTION 'edges of %@% are locked (owner is %)', NEW.owner_id, NEW.owner_version, owner_status
      USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (
      SELECT 1 FROM knowledge.relation_rule r
       WHERE r.from_type = knowledge.type_of_id(NEW.from_id)
         AND r.rel_type  = NEW.rel_type
         AND r.to_type   = knowledge.type_of_id(NEW.to_id)) THEN
    RAISE EXCEPTION 'relation not allowed: % -%-> % (% -> %)',
      knowledge.type_of_id(NEW.from_id), NEW.rel_type, knowledge.type_of_id(NEW.to_id), NEW.from_id, NEW.to_id
      USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.rel_type = 'CITES' AND NOT (NEW.properties ? 'passage_id' OR NEW.properties ? 'locator') THEN
    RAISE EXCEPTION 'CITES from % needs passage_id or locator', NEW.from_id USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE FUNCTION audit.forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit.audit_log is append-only (% refused)', TG_OP USING ERRCODE = 'insufficient_privilege';
END $$;

CREATE TRIGGER knowledge_object_insert BEFORE INSERT ON knowledge.knowledge_object
  FOR EACH ROW EXECUTE FUNCTION knowledge.guard_insert_draft();
CREATE TRIGGER knowledge_object_update BEFORE UPDATE ON knowledge.knowledge_object
  FOR EACH ROW EXECUTE FUNCTION knowledge.forbid_published_edit();
CREATE TRIGGER knowledge_object_delete BEFORE DELETE ON knowledge.knowledge_object
  FOR EACH ROW EXECUTE FUNCTION knowledge.guard_delete_draft_only();

CREATE TRIGGER source_version_insert BEFORE INSERT ON knowledge.source_version
  FOR EACH ROW EXECUTE FUNCTION knowledge.guard_insert_draft();
CREATE TRIGGER source_version_update BEFORE UPDATE ON knowledge.source_version
  FOR EACH ROW EXECUTE FUNCTION knowledge.guard_source_status();
CREATE TRIGGER source_version_delete BEFORE DELETE ON knowledge.source_version
  FOR EACH ROW EXECUTE FUNCTION knowledge.guard_delete_draft_only();

CREATE TRIGGER relation_guard BEFORE INSERT OR UPDATE OR DELETE ON knowledge.relation
  FOR EACH ROW EXECUTE FUNCTION knowledge.guard_relation();

CREATE TRIGGER audit_log_append_only BEFORE UPDATE OR DELETE ON audit.audit_log
  FOR EACH ROW EXECUTE FUNCTION audit.forbid_change();
CREATE TRIGGER audit_log_no_truncate BEFORE TRUNCATE ON audit.audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION audit.forbid_change();
"""

GRANTS_SQL = r"""
-- nyayam_app is the API's login (created with a password by deploy/db/init on first start). Create it
-- without login here if it does not exist yet (CI, fresh databases), so the grants always apply.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'nyayam_app') THEN
    CREATE ROLE nyayam_app NOLOGIN;
  END IF;
END $$;

GRANT USAGE ON SCHEMA knowledge, app, audit TO nyayam_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA knowledge, app TO nyayam_app;
REVOKE INSERT, UPDATE, DELETE ON knowledge.relation_rule FROM nyayam_app;   -- reference data
GRANT SELECT, INSERT ON audit.audit_log TO nyayam_app;                      -- DATABASE_SCHEMA §3
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA knowledge, app, audit TO nyayam_app;
"""


def upgrade() -> None:
    op.execute(SCHEMA_SQL)
    values = ",\n".join(f"('{a}','{r}','{b}')" for a, r, b in RELATION_RULES)
    op.execute(f"INSERT INTO knowledge.relation_rule (from_type, rel_type, to_type) VALUES\n{values};")
    op.execute(TRIGGERS_SQL)
    op.execute(GRANTS_SQL)


def downgrade() -> None:
    # The nyayam_app role is cluster-wide and may hold a login created by deploy/db/init: it is kept.
    op.execute("DROP SCHEMA IF EXISTS audit CASCADE;")
    op.execute("DROP SCHEMA IF EXISTS knowledge CASCADE;")
    op.execute("DROP SCHEMA IF EXISTS app CASCADE;")
    op.execute("DROP EXTENSION IF EXISTS citext;")
    op.execute("DROP EXTENSION IF EXISTS vector;")
