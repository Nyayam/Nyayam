# KanoonSetu — Database Schema (v0.1, proposed)

| | |
|---|---|
| Status | **Proposed — awaiting team approval** |
| Engine | PostgreSQL 17 + pgvector ([DATABASE_DECISION.md](DATABASE_DECISION.md)) |
| Source of truth for semantics | [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) |

The DDL below is the reviewed starting point for the first Alembic migration. Column types and constraints are normative; index choices may be tuned after measurement.

## 1. Schemas

| Schema | Holds | Who writes |
|---|---|---|
| `knowledge` | Sources, source files, passages, knowledge objects, relations, releases | API (editor/reviewer actions), import tool |
| `retrieval` | Passage embeddings and keyword vectors per index version | Release activation job |
| `app` | Staff users, sessions, feedback, anonymous journey sessions, configuration | API |
| `audit` | Append-only audit log | API (INSERT only) |

## 2. Entity overview

```
knowledge.source 1──* knowledge.source_version 1──* knowledge.passage 1──* retrieval.passage_embedding
                                  │ 1──1 knowledge.source_file
knowledge.knowledge_object (id, version) *──* knowledge.relation (from_id → to_id)
knowledge.release 1──* knowledge.release_item ──► knowledge_object(id, version) | source_version
app.staff_user 1──* app.staff_session;  app.feedback;  app.journey_session;  audit.audit_log
```

## 3. DDL

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE SCHEMA knowledge; CREATE SCHEMA retrieval; CREATE SCHEMA app; CREATE SCHEMA audit;

-- ---------------------------------------------------------------- enums
CREATE TYPE knowledge.ko_type AS ENUM
  ('LifeEvent','Right','Duty','Procedure','Document','Authority','Timeline','Condition','Source');
CREATE TYPE knowledge.pub_status AS ENUM
  ('draft','in_review','published','superseded','withdrawn');
CREATE TYPE knowledge.rel_type AS ENUM
  ('HAS_RIGHT','HAS_DUTY','HAS_PROCEDURE','NEXT_STEP','APPLIES_IF','REQUIRES','HANDLED_BY',
   'HAS_TIMELINE','EXCEPTION','CITES','SUPERSEDES');
CREATE TYPE app.staff_role AS ENUM ('editor','reviewer','admin');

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

-- Immutable content once approved: trigger rejects UPDATE of content columns when status is
-- published/superseded/withdrawn (only status transitions are allowed).
-- (function knowledge.forbid_published_edit() — defined in the migration)

-- ---------------------------------------------------------------- relations
CREATE TABLE knowledge.relation_rule (
  from_type  knowledge.ko_type NOT NULL,
  rel_type   knowledge.rel_type NOT NULL,
  to_type    knowledge.ko_type NOT NULL,
  PRIMARY KEY (from_type, rel_type, to_type)
);
-- seeded from KNOWLEDGE_MODEL.md §3, e.g. ('LifeEvent','HAS_RIGHT','Right'),
-- ('Procedure','NEXT_STEP','Procedure'), ('Procedure','REQUIRES','Document'), ...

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
    REFERENCES knowledge.knowledge_object(id, version, language) ON DELETE RESTRICT
);
CREATE INDEX relation_from ON knowledge.relation(from_id, rel_type);
CREATE INDEX relation_to   ON knowledge.relation(to_id, rel_type);
-- trigger: (type(from_id), rel_type, type(to_id)) must exist in relation_rule;
-- CITES must carry properties->>'passage_id' or properties->>'locator'.

-- ---------------------------------------------------------------- releases
CREATE TABLE knowledge.release (
  id              serial PRIMARY KEY,
  created_by      uuid NOT NULL REFERENCES app.staff_user(id),
  created_at      timestamptz NOT NULL DEFAULT now(),
  note            text NOT NULL,
  integrity_report jsonb NOT NULL,         -- results of G1–G9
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

-- ---------------------------------------------------------------- retrieval index
CREATE TABLE retrieval.index_version (
  id               serial PRIMARY KEY,
  embedding_model  text NOT NULL,          -- 'intfloat/multilingual-e5-small'
  model_revision   text NOT NULL,          -- pinned commit hash
  dim              int  NOT NULL,
  chunking_version text NOT NULL,
  created_at       timestamptz NOT NULL DEFAULT now(),
  is_active        boolean NOT NULL DEFAULT false
);

CREATE TABLE retrieval.passage_embedding (
  index_version   int  NOT NULL REFERENCES retrieval.index_version(id),
  passage_id      text NOT NULL,
  source_version  int  NOT NULL,
  embedding       vector(384) NOT NULL,    -- dimension of the chosen model
  tsv             tsvector NOT NULL,       -- keyword vector (english config + heading)
  PRIMARY KEY (index_version, passage_id, source_version),
  FOREIGN KEY (passage_id, source_version) REFERENCES knowledge.passage(id, source_version)
);
CREATE INDEX passage_tsv ON retrieval.passage_embedding USING gin (tsv);
-- No ANN index: exact search is fast at < 50k passages (RETRIEVAL_EVALUATION.md §6).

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
-- application role: GRANT INSERT, SELECT ON audit.audit_log TO kanoon_app;
```

## 4. Key queries

**Journey snapshot load** (once per active release, cached in the API process):

```sql
SELECT ko.* FROM knowledge.knowledge_object ko
JOIN knowledge.release_item ri
  ON ri.item_kind = 'object' AND ri.item_id = ko.id AND ri.item_version = ko.version
 AND ri.language = ko.language
JOIN knowledge.release r ON r.id = ri.release_id AND r.is_active;
-- plus the relations owned by those (id, version) rows
```

**Retrieval candidates** (dense score; keyword score used only for exact-reference queries), restricted to passages linked to the step (graph cross-check) and to the active release:

```sql
WITH allowed AS (
  SELECT p.id, p.source_version
  FROM knowledge.passage p
  JOIN knowledge.release_item ri ON ri.item_kind = 'source' AND ri.item_id = p.source_id
                                 AND ri.item_version = p.source_version
  JOIN knowledge.release r ON r.id = ri.release_id AND r.is_active
  WHERE p.id = ANY(:linked_passage_ids)          -- from CITES of the step's objects
     OR :scope = 'life_event'                     -- widened scope for "related" passages
)
SELECT e.passage_id, 1 - (e.embedding <=> :qvec) AS dense_score,
       ts_rank_cd(e.tsv, websearch_to_tsquery('english', :qtext)) AS kw_score
FROM retrieval.passage_embedding e
JOIN allowed a ON a.id = e.passage_id AND a.source_version = e.source_version
JOIN retrieval.index_version iv ON iv.id = e.index_version AND iv.is_active;
-- fusion (RRF) and sufficiency threshold applied in application code
```

**Stale content (FR17):**

```sql
SELECT id, version, title, next_review_due FROM knowledge.knowledge_object
WHERE status = 'published' AND next_review_due < current_date ORDER BY next_review_due;
```

## 5. Migrations, seeding and backups

- Alembic migrations, one per PR, reviewed like code. `relation_rule` is seeded by migration.
- Development seed: the YAML draft import tool (ADR-0011) loads draft objects; a test fixture creates a reviewer and publishes a test release.
- Backups: nightly `pg_dump` (custom format) + the source-file volume, retained 14 days; restore rehearsed before the final demo.
