# ADR-0003: PostgreSQL (with pgvector) as the single datastore

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24
- **Full comparison:** [DATABASE_DECISION.md](../DATABASE_DECISION.md)

## Context

The report lists four logical stores (§15): application database, knowledge graph, search + vector index, source document store, and names candidate products for each (PostgreSQL/MongoDB, Neo4j, OpenSearch + Qdrant/FAISS/pgvector, MinIO). The earlier concept document combined MongoDB + Neo4j + OpenSearch + Qdrant + MinIO — five services.

Measured scale for the MVP: the entire Consumer Protection Act, 2019 produces **182 passages**; five life events are expected to produce a few hundred knowledge objects and at most a few thousand passages. The dev machine already runs PostgreSQL 18 and MongoDB 8.2 natively; Docker 29 is installed.

## Options considered

1. **PostgreSQL only** — relational tables for knowledge objects and edges, full-text search, pgvector for embeddings, files on a volume with SHA-256 in the DB.
2. **MongoDB only** — documents for objects, `$graphLookup` for traversal, Atlas/Community vector search.
3. **Polyglot** — PostgreSQL/MongoDB + Neo4j + OpenSearch + Qdrant + MinIO.
4. **PostgreSQL + in-process vector index** (numpy/FAISS in the API) instead of pgvector.

## Decision

**Option 1: PostgreSQL 17 with the pgvector extension, run in Docker** (`pgvector/pgvector` image) for both development and deployment. Source files are stored on a mounted volume; their SHA-256 hashes and metadata are in PostgreSQL.

## Reason

- The hardest correctness requirements are **transactional**: "exactly one published version per object", "publishing version n+1 supersedes n atomically", "a release is activated only if graph checks pass", "drafts are invisible to retrieval". PostgreSQL enforces these with constraints, partial unique indexes and transactions. With several stores, "only published passages are searchable" becomes a cross-system synchronisation problem.
- Retrieval must filter by `status = published AND release = current` — a `WHERE` clause next to the vector search, not a sync job.
- At a few thousand vectors, exact (brute-force) vector search is fast enough: measured 50,000 × 384-dim vectors in single-digit milliseconds with numpy (see [RETRIEVAL_EVALUATION.md](../RETRIEVAL_EVALUATION.md)); pgvector exact search is comparable, so no ANN index is needed.
- One backup, one migration tool, one set of credentials.

## Trade-offs

- PostgreSQL full-text search ranks with `ts_rank`, not BM25. The retrieval experiment used BM25; parity must be checked (backlog item ML-R4). If `ts_rank` is clearly worse, keyword scoring moves in-process (BM25 over the published passages, rebuilt on release activation) — still no new datastore.
- Graph traversal uses recursive CTEs or is done in application code over a small in-memory graph. Acceptable at this size (ADR-0004).
- Native Windows PostgreSQL 18 on the dev machine has **no pgvector**; building it on Windows needs MSVC. Hence Docker for the database in development too. Docker Desktop was installed but **not running** at audit time — starting it is a Week-1 task.

## Consequences

- MongoDB, Neo4j, OpenSearch, Qdrant and MinIO are **not** used. The report lists them only as possibilities (§21), so this does not contradict the approved scope.
- Schema migrations with Alembic; integration tests run against a real PostgreSQL container (Testcontainers or a Compose service), never SQLite.
