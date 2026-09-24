# KanoonSetu — Database Decision

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Decision | **PostgreSQL 17 + pgvector, single datastore, run in Docker** ([ADR-0003](ADR/ADR-0003-postgresql-single-datastore.md), [ADR-0004](ADR/ADR-0004-knowledge-graph-in-postgres.md)) |
| Schema | [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) |

## 1. What the data layer must do

Derived from the report (§15, §17, FR15–FR17, NFRs) and the [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md):

| # | Requirement | Hard or soft |
|---|---|---|
| D1 | Store ~9 typed knowledge-object kinds with versions and statuses; at most one published version per object | Hard |
| D2 | Store typed relationships and reject disallowed ones | Hard |
| D3 | Resolve a journey: from a life event, follow `NEXT_STEP` with conditions, and collect documents, authorities, timelines, citations | Hard |
| D4 | Publish atomically: supersede old version, activate a release only if graph checks pass | Hard |
| D5 | Keyword search over published passages | Hard |
| D6 | Vector (semantic) search over published passages, filtered by status/release | Hard |
| D7 | Source register with file hashes and review dates; stale-content flagging | Hard |
| D8 | Application data: staff users, sessions, feedback, audit log (append-only) | Hard |
| D9 | Runs on the dev laptop and on one modest VM | Hard |
| D10 | Few moving parts for a six-person student team | Soft, but heavily weighted |

**Measured scale**: the whole Consumer Protection Act, 2019 → 182 passages. Five life events → estimated 200–400 knowledge objects, < 2,000 edges, 1,000–5,000 passages (several Acts, rules and portal pages). Writes: a handful of editors. Reads: tens of concurrent citizens at demo time.

## 2. Options compared

Scores: 1 (poor) – 5 (excellent) for this project, with the reason.

| Criterion (weight) | A. PostgreSQL + pgvector | B. MongoDB only | C. Polyglot: PG/Mongo + Neo4j + OpenSearch + Qdrant + MinIO | D. SQLite + in-process FAISS |
|---|---|---|---|---|
| Development speed (×3) | **4** — one ORM/migration tool, one query language; JSONB covers flexible payloads | 4 — schema-less start is fast, but integrity rules (D1, D4) must be hand-built | 2 — five clients, five configs, sync jobs between them | 5 at first; 2 once concurrency and auth arrive |
| Graph requirements (×2) | **4** — edge table + in-memory traversal at < 500 nodes (ADR-0004); recursive CTEs if needed | 3 — `$graphLookup` works for simple traversals; no FK-style edge validation | 5 — Neo4j is purpose-built | 3 — same as A without server features |
| Retrieval needs (×3) | **4** — FTS (`tsvector`, ranking not BM25) + pgvector exact search, both filterable by `status/release` in one query | 2 — Community vector search needs the separate `mongot` process; Atlas-only features otherwise; text search is basic | 5 — best-in-class keyword and vector engines | 3 — FAISS fine; FTS5 fine; filtering by release is manual |
| Integrity / transactions (×3) | **5** — FKs, CHECKs, partial unique indexes, triggers, serialisable transactions | 3 — multi-document transactions exist; constraints mostly in app code | 1 — no transaction spans stores; "draft passage searchable" bugs likely | 4 — transactional, single-writer |
| Maintainability (×2) | **5** — one backup, one migration history | 4 | 1 — five upgrade paths, five failure modes | 3 — file-level DB, weak multi-process story |
| Deployment complexity (×2) | **4** — one container (`pgvector/pgvector`) | 4 — one container | 1 — five containers; OpenSearch alone wants ≥ 1–2 GB RAM | 5 — nothing to deploy |
| Team familiarity (×1) | 3 — *not verified*; PostgreSQL is standard coursework, but no evidence in the project folder | 4 — earlier proposals used MERN, suggesting some MongoDB exposure (*not verified*) | 2 — Neo4j/OpenSearch/Qdrant unlikely to be familiar | 3 |
| Fit with dev machine (×1) | 3 — native PG 18 installed but **without pgvector**; Docker installed but daemon was **stopped** | 4 — MongoDB 8.2 installed and running natively | 2 | 5 |
| **Weighted total** (max 85) | **70** | 57 | 42 | 61 |

Weighted totals are a structured summary of the reasons in each cell, not a measurement. The ranking is robust: A stays first even if team familiarity is scored 1 for A and 5 for B (A 68, B 58).

### 2.1 Why not the polyglot stack from the earlier concept document?

It was designed for a much larger system (all of Indian law, a hosted LLM API). At the measured scale, every extra store adds deployment, backup and consistency work while solving problems we do not have. The single most important retrieval rule — *only published passages are searchable* — becomes a distributed-consistency problem across three systems.

### 2.2 Why not MongoDB, given it is installed and possibly familiar?

MongoDB would work for storage. It loses on the requirements that carry legal risk: D1/D4 (one published version, atomic supersede, release activation) and D6 (vector search filtered by release in the Community edition). Those guarantees would be re-implemented in application code, which is exactly where subtle bugs would show wrong content to citizens.

### 2.3 Why not SQLite + FAISS?

It is the fastest way to a prototype and is effectively what this sprint's experiments used (JSONL + numpy). It is weaker for concurrent web access, for role-separated DB users and for append-only audit permissions. It remains the fallback if Docker is unusable on team laptops (see §4).

## 3. Decision

**PostgreSQL 17 with pgvector**, one database, schemas `knowledge`, `retrieval`, `app`, `audit`. Source files on a mounted volume with hashes in `knowledge.source_file`. Keyword search via PostgreSQL FTS, with a documented escape hatch to in-process BM25 if `ts_rank` quality is materially worse (backlog ML-R4). Vector search: exact (no ANN index) until the corpus exceeds ~50,000 passages.

## 4. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Docker Desktop is not running / not usable on some team laptops (Windows Home, WSL2 required) | Week-1 task: verify Docker on all six laptops. Fallback: native PostgreSQL + in-process vector index (numpy), keeping embeddings in a `bytea`/`real[]` column. The repository layer hides the difference. |
| `ts_rank` weaker than BM25 | Measure on the retrieval query set in Week 2; switch keyword scoring in-process if needed. |
| Team unfamiliar with PostgreSQL | SQLAlchemy 2.0 + Alembic; a 1-hour walkthrough of the schema; all SQL in the repository layer. |
| JSONB payloads drift from the typed model | Same Pydantic models validate every write path; nightly job re-validates all rows. |
