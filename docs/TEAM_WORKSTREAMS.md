# KanoonSetu — Team Workstreams

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Basis | Report §24 (primary/supporting responsibilities). The source audit notes that the §24 allocation was *proposed by the report author and must be confirmed by the team*; this document keeps that allocation and makes it operational. Change names freely at the approval meeting — the workstream definitions stay the same. |
| Related | [BACKLOG.md](BACKLOG.md), [FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md) §6 |

## 1. Six workstreams

| Workstream | Primary owner | Supporting owner | Owns (code/content paths) | Key interfaces with others |
|---|---|---|---|---|
| **WS1 Frontend** (citizen app, admin console UI, accessibility) | Veronica | Hardik Saini (usability), Vishal Baniwal (console UX for content work) | `frontend/` | Validates WS2's API responses with Zod schemas checked against backend fixtures (T-API-05); journey JSON shape; accessibility tests with WS6 |
| **WS2 Backend** (API, life-event & clarification engine, journey engine, checklist, admin endpoints) | Swastik Singh | Harsh Pawar (ML integration), Mohit (auth) | `backend/app/{api,journey,knowledge,clarify}` | Knowledge schema with WS4; DB schema with WS5; ML service interfaces with WS3 |
| **WS3 ML** (classifier, retrieval, explanation, validation, evaluation) | Harsh Pawar | Swastik Singh (serving), Vishal Baniwal (datasets) | `ml/`, `backend/app/{classify,retrieval,explain}` | Classifier/retrieval/explainer interfaces to WS2; eval sets with WS4/WS6 |
| **WS4 Legal knowledge** (source register, knowledge objects, review, golden journeys) | Vishal Baniwal | **every member** reviews ≥ 1 life event (two-person rule) | `content/` (YAML drafts), admin console content | Schema with WS2; golden journeys with WS6; retrieval query sets with WS3 |
| **WS5 Database / infrastructure / security** | Mohit | Swastik Singh (migrations), Hardik Saini (release) | `deploy/`, `backend/app/{auth,audit}`, `backend/migrations/` | Schema with WS2; secrets/CI with all; security tests with WS6 |
| **WS6 Integration / QA** (coordination, test plan, E2E, usability, release management, docs) | Hardik Saini | Veronica (usability), Mohit (security tests) | `tests/e2e/`, `docs/`, release notes | Everyone; owns the Definition of Done checks |

### 1.1 Why these pairings

- Every module has two people who understand it (report §24).
- The ML owner supports backend integration, and the backend owner supports ML serving, so the ML↔API boundary — the riskiest integration point — has both owners involved from both sides.
- Legal knowledge is the **critical-path workstream** (see [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §8), so every member contributes review time to it.

## 2. Workstream responsibilities in the first eight weeks

| Workstream | Weeks 1–2 (foundation) | Weeks 3–4 | Weeks 5–6 | Weeks 7–8 |
|---|---|---|---|---|
| WS1 | Wireframes for the slice; component library choice; frontend skeleton (JavaScript/JSX); API client module with Zod schemas (W3) | Input, decision, confirmation, question flow | Journey list + graph views, checklist, explanation panel, citation viewer | Accessibility fixes; admin review screens polish |
| WS2 | Repo layout; FastAPI app; Pydantic knowledge models; YAML validator CLI | Journey engine, condition evaluator, integrity rules G1–G9; `/situations`, `/journeys` | Admin endpoints (objects, review, releases); `/explanations` orchestration | Hardening, performance, error handling |
| WS3 | Freeze datasets v1; package classifier; `ts_rank` vs BM25 parity; model registry | Classifier in API; index-build job; sufficiency threshold on slice passages | Template explainer + validator in API; retrieval service | LLM explainer experiment on staging VM (P1, behind flag); real-user eval set from pilot |
| WS4 | Source register for slice; research [VERIFY] items; draft YAML | Complete slice drafts; peer review; golden journeys | Publish release 1; start life event 2 sources | Fix review findings; life event 2 drafts |
| WS5 | Docker on all laptops; Compose (Postgres+pgvector); migration v1; CI pipeline; secrets handling | Staff auth, sessions, CSRF, audit log with hash chain | Rate limiting, headers; staging VM | Security tests; backups; restore drill |
| WS6 | Test plan; Definition of Done checklist; issue tracker; iteration calendar | Golden journey + enumeration tests; contract tests | E2E, axe, fallback tests | Pilot usability session; DoD evidence pack |

## 3. Shared responsibilities

### 3.1 Code review

- Every change enters `main` through a pull request with **at least one approval from someone outside the author's workstream** (spreads knowledge; catches interface mismatches).
- Changes touching `journey/`, `knowledge/`, `auth/`, `audit/` or `explain/validate` need **two** approvals, one from the module's primary or supporting owner.
- Review checklist in the PR template: tests added; API contract unchanged or updated; no secrets; no situation text logged; docs updated.
- Target review turnaround: within one working day.

### 3.2 Testing

- Module owners write unit and integration tests for their code in the same PR.
- WS6 owns E2E, usability and the Definition of Done evidence, but does not write other people's unit tests.
- ML metrics are regenerated by CI on ML/content changes; a drop beyond the tolerance in [TESTING_STRATEGY.md](TESTING_STRATEGY.md) blocks the merge.
- Content changes are "tested" by the two-person review checklist plus the automated schema/graph rules.

### 3.3 Documentation

- Each module has a short `README.md` (purpose, interfaces, how to run tests) maintained by its owner.
- ADRs for significant decisions (see [ADR/README.md](ADR/README.md)); anyone may propose one; the team accepts or rejects it at the iteration review.
- WS6 compiles the final report and deployment guide from module docs.

### 3.4 Integration

- Trunk-based: short-lived branches (≤ 3 days), merged behind feature flags if incomplete.
- **Weekly integration day** (report §24): the whole stack is run from a clean checkout with `docker compose up`, the slice E2E runs, and failures become top-priority issues.
- Interface changes (API, knowledge schema, ML service interfaces) require a PR to the relevant spec document **first**.

### 3.5 Deployment

- WS5 owns the pipeline and the staging VM; WS6 owns release notes and the go/no-go checklist.
- Every iteration ends with a staging deployment and a demo from staging, not from a laptop.
- Content releases (knowledge) are independent of code releases and can be activated/rolled back by reviewers.

## 4. Cadence

| Ritual | When | Output |
|---|---|---|
| Stand-up (15 min, async message acceptable) | Mon/Wed/Fri | Blockers surfaced |
| Integration day | Weekly | Green E2E on `main` or issues filed |
| Content review session | Twice weekly | Drafts reviewed under the two-person rule |
| Iteration review + mentor demo | Every two weeks (report §22) | Working increment, updated backlog |
| Retrospective | Every two weeks | One process change |

## 5. RACI for the decisions still open

| Decision | Responsible | Accountable | Consulted | Informed |
|---|---|---|---|---|
| Approve stack and architecture | WS2 + WS5 | Whole team | Mentor | — |
| Approve ML / retrieval / explanation approach | WS3 | Whole team | Mentor | — |
| Approve knowledge schema | WS4 + WS2 | Whole team | Mentor | — |
| Publish a content release | Reviewer (not author) | WS4 owner | Author | Team |
| Enable the LLM explainer in staging/demo | WS3 | Whole team | WS4, WS6 | Mentor |
