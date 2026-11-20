# Week 3 status — Repositories, import, auth; slice drafts

| | |
|---|---|
| Week | W3 (started 5 Oct 2026) |
| Roadmap | [NYAYAM_MASTER_EXECUTION_PLAN.md](../NYAYAM_MASTER_EXECUTION_PLAN.md) §7 Week 3, §26 W03-01…W03-12 |
| Branch | `ws2/W03-01-repository-layer`, from `w02-foundation` at `9d256c4` (W03-01 needs migration 0001, which is only on that branch until PR #1 merges). Not pushed, not merged. |
| Gates | Gate 1 **BLOCKED** and Gate 2 **PASS, sign-off pending** ([W02_GATE_REVIEW.md](W02_GATE_REVIEW.md)). Neither is changed by this work. |

## Basis for starting W03-01

- **Task dependency (MEP §26):** W02-04 (migration v1). DONE on `w02-foundation`; CI green on PR #1.
- **Gates (MEP §15 "Blocks"):** Gate 2 blocks YAML drafting (W03-06), and Gate 1 blocks integration work and staging. W03-01 is neither.
- **Week dependency (MEP §7):** Week 3 lists Gate 2 as its dependency, and Gate 2 is not signed yet. So W03-01 is kept on an unmerged branch. It is merged only after Gate 2 is signed, or after an exception recorded in DECISIONS.md, and after PR #1 is merged and the branch is rebased onto `main`.
- **Open decisions that touch W03-01:** only P-2 (O-7, storage of `verify:` and Source-owned edges). The repository refuses objects with open `verify:` items instead of choosing a storage or dropping them. P-1, P-3 and P-4 do not touch the repository layer.

## Task status

| ID | Task | Status | Evidence | Blockers / carried |
|---|---|---|---|---|
| W03-01 | Repository layer (SQLAlchemy 2.0) for objects, relations, sources, passages, releases | **DONE on branch (not merged)** | `backend/app/knowledge/tables.py`, `records.py`, `repository.py`, `active_release.py`; import contract "A2: citizen side" in `backend/pyproject.toml`. `backend/tests/test_knowledge_repository.py`: 41 integration tests against PostgreSQL 17 + pgvector, including a run as `nyayam_app`. 4 new architecture tests. 12 deliberate code mutations: 11 caught; 1 survived because it changes how much data is read, not the result. Full backend suite 228 passed; ruff, mypy strict and 4 import contracts pass. An independent code review found no critical issues; its two important findings (A2 enforced by import contract; stored rows that no longer validate raise a typed error that names the row) are fixed. | Merge: Gate 2 sign-off (or recorded exception), review per the PR template, PR #1 merged first. Storing `verify:` items: P-2. |
| W03-02 … W03-12 | — | **Not started** | — | See below |

## Remaining Week 3 tasks: what each one depends on

Task dependencies are from MEP §26 and gate blocks from MEP §15. The open items are listed in [DECISIONS.md](../DECISIONS.md).

| ID | Owner | Status | Depends on (beyond its task dependency) |
|---|---|---|---|
| W03-02 YAML → DB import | WS2 | **BLOCKED** | P-2. Drafts carry `verify:` items, which have no storage yet. Source objects also have fields and `SUPERSEDES` edges with no rows yet. (Week 2 carried item 3: spec PR before W03-02.) |
| W03-03 Condition evaluator + property tests | WS2 | **READY** | None. W02-03 is done. It adds Hypothesis as a development dependency, which is in TESTING_STRATEGY's approved stack. |
| W03-04 Staff auth | WS5 | **READY** (technically) | Owner WS5 |
| W03-05 Audit log with hash chain | WS5 | **READY** (technically) | Owner WS5 |
| W03-06 Consumer YAML drafts | WS4 | **BLOCKED** | Gate 2 sign-off (MEP §15 blocks YAML drafting). Legal authorship by WS4. P-1 decides which official domains summaries may link. |
| W03-07 Model path resolver | WS3 | **READY** (technically) | Owner WS3. W01-10 is done. |
| W03-08 Classifier package | WS3 | **BLOCKED** | P-4 / O-9 (mentor), which is due before W03-08 |
| W03-09 ML service interfaces | WS3 + WS2 | **READY** | Interface change: spec PR first, agreed with WS3 |
| W03-10 UI on fixtures | WS1 | **BLOCKED** | O-5, the DEC-049 confirmation by WS1, which is due before W03-10 |
| W03-11 Slice API contract draft | WS2 + WS1 | **READY** | Interface change: spec PR first, agreed with WS1 |
| W03-12 PII scrubber | WS3 + WS5 | **READY** (technically) | Owners WS3 + WS5 |

## What W03-01 covers, and what it leaves to later tasks

Covered:
- Table definitions that mirror migration 0001. A test checks them against the migrated database.
- Knowledge objects and the edges they own: add a draft, replace a draft, delete a draft, get, latest version, filter.
- Sources, source versions, source-file rows and passages.
- Releases: create an inactive release from published versions, and read a release with its items.
- The citizen read path `ActiveReleaseReader`: the active release only, with no status, version or id parameter (A2). It implements DATABASE_SCHEMA §4 "Journey snapshot load".

Left to later tasks, as in the plan:
- lifecycle transitions and the two-person rule service: W04-01;
- storing uploaded files: W04-02;
- YAML import: W03-02;
- release preview, G1–G9 at activation, activation and rollback: W05-01;
- the in-memory graph and its cache: W05-02;
- the audit log: W03-05.

## Findings for later tasks

1. **Passage key.** `knowledge.passage` has the primary key `(id, source_version)`, without `source_id`. Two sources whose passages share an id and a version number would collide; the repository reports this as `DuplicateError`. Passage ids embed the source short name (KNOWLEDGE_MODEL §4), so this needs a decision only if two sources can produce the same id.
2. **Superseded versions in an old release.** Rollback re-activates an older release (KNOWLEDGE_MODEL §6.1). That release may pin versions that are `superseded` by then. The snapshot follows the pinned versions, as in the approved key query. W05-01 should confirm that this is the intended rollback behaviour.
3. **Passages and source files of a reviewed source version.** The database does not lock them. The repository adds them only while the source version is a draft.

## Addendum — 20 Nov 2026: W03-01 after DEC-059, before merging into `main`

The rows above are kept as they were written. On 20 Nov 2026 the branch took in `main`, which by then had migration 0002 (DEC-059, P-2 option 1: `knowledge_object.verify`). An automated code review of the PR found two problems, both now fixed on the branch:

- **`verify:` items were lost on read.** Migration 0002 adds `knowledge_object.verify`, but `tables.py` did not map it, so objects were rebuilt with no open items. The repository now maps the column, stores the items on `add_draft` and `replace_draft`, and reads them back. It no longer refuses objects with open items. The database still refuses to publish one (migration 0002). Two tests cover this: a store-and-read-back test, and a schema test that fails if a `knowledge_object` column is not mapped.
- **The HTTP layer was outside the A2 contract.** `app.api` (citizen routers; staff routers belong in `app.admin`, TECHNICAL_SPECIFICATION §5) is now a source module of the "A2: citizen side" import contract. `tests/test_architecture.py` checks that it is listed and that a planted `app.api` import of the repository breaks the contract.

The "Storing `verify:` items: P-2" dependency in the W03-01 row is closed by DEC-059. The second half of P-2 (Source-owned `SUPERSEDES` edges) is still open, so W03-02 stays blocked on it.

W03-01 merges on the lead's go under DEC-064. Gate 2 is not signed, and no independent human review is recorded.
