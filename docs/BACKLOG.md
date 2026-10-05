# Nyayam — Implementation Backlog

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Priorities | **P0** mandatory MVP (report §11.1, FR1–FR17) · **P1** important (quality, extended features the report plans "where feasible" that we expect to reach) · **P2** extended (report §11.2 items with higher risk) · **P3** future (report §11.3 / §29) |
| Rule | Nothing from report §11.2 (extended) or §11.3/§29 (future) is P0. |
| Owners | WS1 Frontend · WS2 Backend · WS3 ML · WS4 Legal knowledge · WS5 DB/infra/security · WS6 Integration/QA (see [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md)) |
| Estimates | S ≤ 1 day · M 2–3 days · L 4–5 days (one person) |

---

## Epic E0 — Foundations

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E0-F1 | **Repository and tooling** | | | | |
| E0-1 | Monorepo layout (`backend/`, `frontend/`, `ml/`, `content/`, `deploy/`, `docs/`), git init, branch protection, PR template | P0 | WS6 | S | — |
| E0-2 | Backend skeleton: FastAPI, uv, ruff, mypy, pytest, import-linter contracts | P0 | WS2 | M | E0-1 |
| E0-3 | Frontend skeleton: Vite + React + **JavaScript/JSX** + Tailwind, router, ESLint (react-hooks, jsx-a11y), headless-component decision (DEC-049), Vitest, Playwright | P0 | WS1 | M | E0-1 |
| E0-4 | CI pipeline: ESLint + Ruff + mypy (backend), unit, integration (Postgres service), gitleaks, pip-audit, npm audit, bundle-size report | P0 | WS5 | M | E0-2, E0-3 |
| E0-F2 | **Environments** | | | | |
| E0-5 | Verify Docker Desktop + WSL2 on all six laptops; document fallback for any that fail | P0 | WS5 | S | — |
| E0-6 | Docker Compose: postgres+pgvector, api, frontend dev server, (optional) explainer | P0 | WS5 | M | E0-2 |
| E0-7 | Staging VM provisioned (≥ 4 vCPU, ≥ 8 GB RAM), reverse proxy with TLS | P0 | WS5 | M | E0-6 |
| E0-8 | Model registry file (`ml/MODEL_REGISTRY.md`): name, revision hash, licence, checksum, size | P0 | WS3 | S | — |

## Epic E1 — Knowledge platform

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E1-F1 | **Schema** | | | | |
| E1-1 | Pydantic models for 9 object types + relations + Condition expressions | P0 | WS2 | M | E0-2 |
| E1-2 | Alembic migration v1 from [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) incl. triggers and `relation_rule` seed | P0 | WS5 | L | E1-1 |
| E1-3 | Repository layer (SQLAlchemy 2.0) for objects, relations, sources, passages, releases | P0 | WS2 | L | E1-2 |
| E1-F2 | **Validation** | | | | |
| E1-4 | YAML draft format + validator CLI (`ks validate content/`) | P0 | WS2 | M | E1-1 |
| E1-5 | Graph integrity rules G1–G9 as pure functions + tests | P0 | WS2 | M | E1-1 |
| E1-6 | YAML → DB draft import (ADR-0011) | P0 | WS2 | M | E1-3, E1-4 |
| E1-F3 | **Lifecycle** | | | | |
| E1-7 | Status transitions, two-person rule, immutability of published rows | P0 | WS2 | M | E1-3 |
| E1-8 | Releases: preview (integrity report), activate, roll back | P0 | WS2 | M | E1-5, E1-7 |
| E1-9 | Stale-content detection (FR17) | P0 | WS2 | S | E1-3 |
| E1-F4 | **Sources and passages** | | | | |
| E1-10 | Source upload, SHA-256, text extraction (PDF/HTML) | P0 | WS2 | M | E1-3 |
| E1-11 | Section-aware chunker (from `ml/retrieval/build_corpus.py`), margin notes → `heading`, sub-split > 512 tokens | P0 | WS3 | M | E1-10 |
| E1-12 | Injection-pattern and foreign-URL scanner at ingestion | P0 | WS5 | S | E1-10 |
| E1-13 | Source re-ingestion diff (hash change → new draft version) | P1 | WS2 | M | E1-10 |

## Epic E2 — Legal knowledge content (critical path)

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E2-F1 | **Consumer refund (slice 1)** | | | | |
| E2-1 | Source register entries: CPA 2019 (Gazette), operative jurisdiction rules, e-commerce rules, NCH portal pages — each with review date | P0 | WS4 | M | — |
| E2-2 | Resolve every **[VERIFY]** item in [FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md) | P0 | WS4 | L | E2-1 |
| E2-3 | YAML drafts for all slice objects (life event, questions, steps, rights, duties, documents, authorities, timelines, conditions) | P0 | WS4 | L | E1-4, E2-2 |
| E2-4 | Two-person review of slice drafts using the §7.3 checklist | P0 | all | M | E2-3 |
| E2-5 | Golden journeys for ≥ 6 scenarios | P0 | WS4 + WS6 | M | E2-3 |
| E2-F2 | **Remaining MVP life events** (each: sources → drafts → review → golden journeys) | | | | |
| E2-6 | Salary not paid | P0 | WS4 + reviewer | L×2 | E2-4 |
| E2-7 | Tenant security deposit (choose and state the jurisdiction the knowledge base follows, report §27.3) | P0 | WS4 + reviewer | L×2 | E2-4 |
| E2-8 | Online fraud / cyber complaint (incl. reviewed urgent-cue list) | P0 | WS4 + reviewer | L×2 | E2-4 |
| E2-9 | Filing a police complaint (process navigation; incl. urgent-cue list) | P0 | WS4 + reviewer | L×2 | E2-4 |
| E2-10 | Mentor/expert review of a sample per life event (where available) | P1 | WS4 | M | E2-6…9 |
| E2-11 | Hindi translations of plain summaries for one life event | P2 | WS4 | L | E2-4 |

## Epic E3 — Situation understanding (ML)

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E3-F1 | **Classifier** | | | | |
| E3-1 | Freeze dataset v1 (train/test/ambiguous); dataset card with authorship and known biases | P0 | WS3 | S | — |
| E3-2 | Expand training data: ≥ 150 examples/class written by **at least four different team members**, incl. Hinglish; new test set written by members who did not write training data | P0 | WS3 + all | L | E3-1 |
| E3-3 | Package e5-small+LR and TF-IDF fallback as a service with versioning | P0 | WS3 | M | E0-8 |
| E3-4 | Confidence policy with thresholds from CV; config in `app.config` | P0 | WS3 | S | E3-3 |
| E3-5 | Out-of-scope handling: never hard-reject; always return options (fix for sprint finding) | P0 | WS3 + WS2 | S | E3-4 |
| E3-6 | Reviewed urgent-cue rules (deterministic) for cyber fraud and police | P0 | WS4 + WS3 | M | E2-8, E2-9 |
| E3-7 | PII scrubber (phones, emails, Aadhaar/PAN/account-like numbers) + synthetic PII test set | P0 | WS3 + WS5 | M | — |
| E3-8 | Real-user evaluation set from usability sessions (consented, scrubbed) | P1 | WS3 + WS6 | M | pilot |
| E3-9 | Evaluate e5-base / bge-m3 embeddings as classifier features; keep only if CI-significant gain | P1 | WS3 | M | E3-2 |
| E3-10 | Simple fact extraction (dates, amounts) to pre-fill answers | P2 | WS3 | L | — |

## Epic E4 — Journey engine and action guidance

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E4-1 | Condition evaluator (JSON expressions, 3-valued logic) + property tests | P0 | WS2 | M | E1-1 |
| E4-2 | In-memory graph loader per active release, cached by `release_id` | P0 | WS2 | M | E1-8 |
| E4-3 | Journey builder: applicable subgraph, ordering, decision points, `may_apply` | P0 | WS2 | L | E4-1, E4-2 |
| E4-4 | Rights/duties/documents/authorities/timelines/citations aggregation | P0 | WS2 | M | E4-3 |
| E4-5 | Checklist derivation (FR10) | P0 | WS2 | S | E4-4 |
| E4-6 | Exhaustive enumeration test harness (T-JG-02) | P0 | WS6 | M | E4-3 |
| E4-7 | "What happens if I act / delay" view (report §11.2) where sources support it | P2 | WS2 + WS4 | L | E4-4 |

## Epic E5 — Retrieval and explanation (grounded AI)

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E5-F1 | **Retrieval** | | | | |
| E5-1 | Index build job at release activation (embeddings into pgvector, `tsvector`) | P0 | WS3 | M | E1-11, E1-8 |
| E5-2 | Dense search with graph cross-check and release filter; keyword (FTS, weighted RRF) only for exact legal references | P0 | WS3 | M | E5-1 |
| E5-3 | Keyword value test per life-event corpus (does keyword fusion improve Hit@5?) and `ts_rank` vs BM25 parity | P0 | WS3 | S | E5-1 |
| E5-4 | Sufficiency threshold calibrated per corpus; unanswerable query set per life event | P0 | WS3 | M | E5-2 |
| E5-5 | Query sets (≥ 40 answerable + ≥ 10 unanswerable) for each life event's corpus | P0 | WS4 + WS3 | M | E2-* |
| E5-6 | Decide embedding model: e5-small (fast) vs bge-m3 (quality) on the deployment VM | P0 | WS3 | S | E0-7 |
| E5-7 | Cross-encoder reranking (only if E5-6 leaves a gap and latency allows) | P2 | WS3 | M | E5-2 |
| E5-F2 | **Explanation** | | | | |
| E5-8 | Reviewed-template explainer (plain summary + selected verbatim excerpts + citations) | P0 | WS3 + WS2 | M | E5-2 |
| E5-9 | Output validator (citations, numbers, sections, URLs, length) as a library + tests | P0 | WS3 | M | — |
| E5-10 | `/explanations` orchestration with fallback reasons and gap logging | P0 | WS2 | M | E5-8, E5-9 |
| E5-11 | LLM explainer container (llama.cpp server, Qwen3-1.7B Q4, prompt v2), internal network only, behind flag, off by default | P1 | WS3 + WS5 | L | E5-10 |
| E5-12 | LLM benchmark on the staging VM + two-rater grounding study (≥ 50 explanations, κ); enablement gate of ADR-0008 | P1 | WS3 + WS6 | M | E5-11 |
| E5-13 | NLI-based unsupported-sentence flagging (advisory only) | P2 | WS3 | M | E5-9 |
| E5-14 | Explanation cache keyed by (step, answers, release, explainer version) | P1 | WS2 | S | E5-10 |
| E5-15 | Hindi explanations from reviewed, human-translated summaries (generative Hindi failed in the sprint) | P2 | WS4 + WS1 | L | E2-11 |
| E5-16 | LLM authoring assistant: draft `plain_summary` from the cited passage for editors; drafts always go through two-person review (ADR-0008 §4, if approved) | P1 | WS3 + WS4 | M | E5-11 |

## Epic E6 — Citizen interface

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E6-1 | Situation input (counter, PII warning, consent checkbox) | P0 | WS1 | M | E0-3 |
| E6-2 | Decision screens: confirm / choose option / out-of-scope with options and legal-aid | P0 | WS1 | M | E6-1 |
| E6-3 | Clarifying question flow (accessible, one question per screen on mobile) | P0 | WS1 | M | E6-2 |
| E6-4 | Journey list/timeline view (default) with rights/duties, documents, authorities, timelines | P0 | WS1 | L | E6-3 |
| E6-5 | Secondary journey map (React Flow, lazy-loaded): accessible node labels, visible focus, skip link, no `aria-hidden` wrapper; decision points; same order as the list (DEC-043) | P0 | WS1 | L | E6-4 |
| E6-6 | Checklist with local tick state | P0 | WS1 | S | E6-4 |
| E6-7 | Explanation panel (explained vs fallback), citation viewer with verbatim passage, last-reviewed, disclaimer | P0 | WS1 | M | E5-10 |
| E6-8 | Disclaimer at first use (FR14) | P0 | WS1 | S | — |
| E6-9 | Feedback widget ("Was this clear?") | P1 | WS1 | S | E7-6 |
| E6-10 | Print / download checklist | P1 | WS1 | S | E6-6 |
| E6-11 | Hindi UI strings | P2 | WS1 | M | — |
| E6-12 | Voice input / narration with local speech models | P2 | WS1 + WS3 | L×2 | — |

## Epic E7 — Admin and content console (basic)

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E7-1 | Staff login/logout, role-gated routes | P0 | WS1 + WS5 | M | E8-1 |
| E7-2 | Source register list/detail/upload; passage review | P0 | WS1 | L | E1-10 |
| E7-3 | Object list/detail; draft editor forms per type; relation editor | P0 | WS1 | L | E1-3 |
| E7-4 | Review screen: diff vs previous version, checklist, approve/return | P0 | WS1 | M | E1-7 |
| E7-5 | Release preview (integrity report) and activate/roll back | P0 | WS1 | M | E1-8 |
| E7-6 | Review-due list (FR17), feedback queue, coverage-gap dashboard | P0 (review-due) / P1 (others) | WS1 | M | E1-9 |
| E7-7 | Read-only graph visualisation of a life event | P1 | WS1 | M | E6-5 |
| E7-8 | Audit log viewer with chain verification | P1 | WS1 + WS5 | S | E8-4 |

## Epic E8 — Security and privacy

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E8-1 | Staff auth: Argon2id, server-side sessions, CSRF, lockout | P0 | WS5 | M | E1-2 |
| E8-2 | Permission decorators + route-enumeration test | P0 | WS5 | M | E8-1 |
| E8-3 | Rate limiting per endpoint group; bounded explainer queue | P0 | WS5 | M | E0-2 |
| E8-4 | Audit log with hash chain + verification job | P0 | WS5 | M | E1-2 |
| E8-5 | Security headers, CSP, HTTPS, no third-party assets | P0 | WS5 | S | E0-7 |
| E8-6 | Log hygiene: allow-listed fields; test that no situation text is logged | P0 | WS5 | S | E0-2 |
| E8-7 | Container hardening, internal networks, egress blocked for **every** runtime container; `offline` Compose profile (DEC-051) | P0 | WS5 | M | E0-6 |
| E8-8 | Backups + restore drill | P0 | WS5 | S | E0-7 |
| E8-9 | TOTP for reviewer/admin | P1 | WS5 | M | E8-1 |
| E8-10 | ZAP baseline + OWASP Top 10 review | P0 | WS5 + WS6 | M | E0-7 |
| E8-11 | Citizen accounts, saved journeys, deletion (FR18) | P2 | WS5 + WS2 + WS1 | L×2 | E8-1 |

## Epic E9 — Quality, evaluation and delivery

| ID | Feature / Task | Pri | Owner | Est | Depends |
|---|---|---|---|---|---|
| E9-1 | Test plan and Definition of Done checklist | P0 | WS6 | S | — |
| E9-2 | Contract tests (T-API-01…04) | P0 | WS6 + WS2 | M | E0-2 |
| E9-3 | E2E per life event + fallback scenarios | P0 | WS6 | L | E6-* |
| E9-4 | Accessibility: axe in CI + manual NVDA/keyboard passes | P0 | WS6 + WS1 | M | E6-* |
| E9-5 | Pilot usability session (slice 1) | P0 | WS6 | M | slice 1 |
| E9-6 | Final usability session (all life events) | P0 | WS6 | M | M4 |
| E9-7 | Manual grounding evaluation, two raters, κ | P0 | WS3 + WS6 | M | E5-10 |
| E9-8 | Performance test on staging | P1 | WS5 + WS6 | M | E0-7 |
| E9-9 | Deployment guide, final report inputs, demo script | P0 | WS6 | M | — |

## Future (P3 — not scheduled)

Additional life events; regional languages beyond Hindi; constitution explorer; citizen learning mode; legal-aid handoff; complaint-letter drafting assistance; offline/low-bandwidth mobile; partner content governance; anonymised insights dashboard (report §29). Advanced-visualization research (Tier B; the ADR-0013 gate for production, ADR-0013 requirement 9 for review-only experiments) — no W03–W05 task.

## Deliberately excluded

- Fine-tuning a generative model (no dataset, no evaluation capacity, high risk; see [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §6).
- Any runtime call to government portals or third-party AI APIs.
- Neo4j, OpenSearch, Qdrant, MinIO, Kubernetes.
