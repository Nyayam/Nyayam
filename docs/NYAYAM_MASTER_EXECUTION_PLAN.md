# Nyayam — Master Execution Plan

**India's Legal Awareness & Action Platform** · B.Tech Final Year Capstone (two-semester combined, about five months)

| Document control | |
|---|---|
| Version | 1.0 — execution baseline |
| Date | 24 September 2026 |
| Team | Section K4C0204: Hardik Saini, Veronica, Swastik Singh, Vishal Baniwal, Mohit, Harsh Pawar |
| Project mentor | Hitesh Jangid (as on the approved report cover) |
| Canonical file | `docs/NYAYAM_MASTER_EXECUTION_PLAN.md`. The PDF is rendered from this file; if the two ever differ, **the Markdown wins**. |
| Governing schedule | The approved **five-month** plan (report §23, `KanoonSetu_Project_Timeline.md`), milestones M1–M5. The 90-day plan in `KanoonSetu_finaldocumentation.pdf` is **historical only**. |
| Owner of this plan | WS6 Integration / QA. Updated weekly: status column, checklist ticks and dated change notes (§21.6). |

> **How to use this plan**
>
> - §1 is the two-minute summary.
> - §6–§7 are the calendar; §26 is the task board seed.
> - Every task has an ID (`Wnn-mm` = week *nn*, task *mm*), an owner workstream, a dependency and a done condition.
> - Gates (§15) are hard stops: work that depends on a gate does not start until the gate is signed off.
> - **Future artifacts.** Paths under `backend/`, `frontend/`, `content/`, `deploy/` and `tests/`, plus `docs/DECISIONS.md` and `docs/slices/`, do not exist yet. They are created by the tasks that name them. Every other file linked here exists today.

**Status labels used throughout**

| Label | Meaning |
|---|---|
| `DONE` | Finished, with evidence in the repository |
| `IN PROGRESS` | Started, not finished |
| `READY` | All dependencies met; can start now |
| `BLOCKED` | Cannot start: a dependency is missing or failed |
| `DEPENDENT` | Scheduled; will become `READY` when its dependency completes |
| `MILESTONE` | A report milestone (M1–M5) or internal checkpoint |
| `GATE` | A formal pass/fail review (§15) |
| `FUTURE` | Outside the current MVP; not scheduled |
| `ASSUMED` | A decision whose chosen option is not yet written in the repository; the plan uses the recommended option until task W01-01 records the real one |

**Workstreams** (from [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md); names per report §24)

| Code | Workstream | Primary | Supporting |
|---|---|---|---|
| WS1 | Frontend / UX (citizen app, admin console UI, accessibility, motion) | Veronica | Hardik Saini (usability), Vishal Baniwal (console UX) |
| WS2 | Backend / knowledge platform / journey engine | Swastik Singh | Harsh Pawar (ML integration), Mohit (auth) |
| WS3 | ML (classifier, retrieval, explanation, validation, evaluation) | Harsh Pawar | Swastik Singh (serving), Vishal Baniwal (datasets) |
| WS4 | Legal knowledge (sources, objects, review, golden journeys) | Vishal Baniwal | **Every member** reviews at least one life event |
| WS5 | Database / infrastructure / security | Mohit | Swastik Singh (migrations), Hardik Saini (release) |
| WS6 | Integration / QA / coordination | Hardik Saini | Veronica (usability), Mohit (security tests) |

---

## 1. Executive project status

### 1.1 Where we are (24 September 2026)

| Item | Status |
|---|---|
| Approved capstone report, scope, five MVP life events | `DONE` |
| Technical feasibility sprint (machine, classifier, retrieval, explanation, validator) | `DONE` — [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) |
| Interactive UX feasibility (Motion, GSAP, React Flow, CSP, bundle, accessibility, throttled mobile) | `DONE` — [INTERACTIVE_UX_FEASIBILITY_REPORT.md](INTERACTIVE_UX_FEASIBILITY_REPORT.md) |
| Local-only runtime audit (network-blocked ML test) | `DONE` — [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) §12A |
| Pre-implementation baseline (JS/JSX, interactive UX tiers, architecture) | `DONE` |
| Team and mentor approvals (stack, architecture, ML, retrieval, explanation, knowledge schema, first slice, local-only, frontend) | **Stated as complete** by the team lead. **Not yet recorded in the repository:** ADRs and specs still read *Proposed*. Recording them is task **W01-01**. |
| Production code | **None yet.** The project folder is not a git repository. |

### 1.2 Phase we are entering

**Phase 6 — Production foundation (Week 1).** Phases 0–5 are complete (§2). Gate 0 (approval) is passed; recording it is a Week-1 task.

### 1.3 What is approved (short form)

- **Product:** a situation-first legal understanding and action platform: Situation → Understand → Connect → Navigate → Act → Explain. Not a chatbot, not legal advice, not e-learning.
- **Legal architecture:** reviewed, versioned legal knowledge is the source of truth. A **deterministic journey engine** decides the route, rights, duties, documents, authorities, timelines, branches and next steps. AI never does.
- **Local-only runtime (non-negotiable):**
  - no third-party or hosted AI or inference API;
  - every model loads from **verified local files**; no runtime downloads;
  - an offline test mode is mandatory;
  - the project's own FastAPI API is allowed.
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy, Alembic, PostgreSQL + pgvector. Knowledge graph as relational node/edge tables. Docker Compose on one VM; no GPU required.
- **Frontend:** React + **JavaScript/JSX** + Vite + Tailwind CSS + Framer Motion, with GSAP for genuinely complex sequences and React Flow as a **secondary** map view. No TypeScript. Canvas/WebGL/WebGPU/3D are not in the core layer; an isolated Advanced Visualization Layer is allowed per approved feature (DEC-056, ADR-0013).
- **Explanation:** a reviewed plain-language summary with verbatim cited passages is the **mandatory baseline**. The local LLM (llama.cpp) is optional, validated, behind a flag and never the only explanation.
- **ML:** e5-small + logistic-regression classifier (TF-IDF fallback) with mandatory citizen confirmation. Dense-primary, graph-restricted retrieval; keyword search only for exact legal references.
- **First vertical slice:** **Consumer — defective product / refund refused.**

### 1.4 Immediate next milestone

**Gate 1 + Gate 2 at the end of Week 2:**

- the production skeleton boots from a clean checkout, including the offline Compose profile;
- the database migrates;
- the knowledge schema and validator reject bad content and accept the slice's first YAML drafts.

### 1.5 Critical path (one line)

**Legal content through two-person review, pipelined across five life events.**

- Architecture freeze → schema + validator (W2) → verified consumer content (W4–5) → release 1 (W6) → deterministic slice end to end (W8, Gate 4).
- Life events 2–5 flow through the same pipeline and release in W9–W12 (Gate 5 = report milestone M3).
- Then retrieval and LLM validation (Gate 6, W16), hardening (Gate 7, W18) and deployment (Gate 8, W19).

Engineering has slack; **legal review does not** (§16).

---

## 2. Project journey from idea to delivery

Phases 0–5 are complete. Phases 6–12 are the execution weeks (W1–W20).

**How the approved schedule maps onto execution weeks.** The report's Months 1–2 (requirements and design) were largely delivered early by the feasibility and alignment sprints. Execution therefore keeps the report's milestone dates and uses Months 1–2 for foundation and the first slice:

| Report milestone | Due | Execution gate |
|---|---|---|
| M1 requirements, scope, architecture approved | end of Month 1 | Gate 0 (passed) |
| M2 design and knowledge model ready, reviewed knowledge for the first life events | end of Month 2 (W8) | Gate 3 + Gate 4 |
| M3 non-AI workflow end to end for all five | end of Month 3 (W12) | Gate 5 |
| M4 integrated system with grounded AI | end of Month 4 (W16) | Gate 6 |
| M5 final release | end of Month 5 (W20) | Gates 8–9 |

| Phase | Purpose | Inputs → outputs | Owner | Acceptance | Must NOT begin before | Status |
|---|---|---|---|---|---|---|
| **0 Concept and initial documentation** | Choose a problem with a day-to-day use case and no vendor-data dependency | Mentor's NyayaSetu concept (9 Sep), chat decisions → Nyayam v2.0 documentation (12 Sep), members spreadsheet | All | Mentor accepts the topic | — | `DONE` |
| **1 Requirements and approved report** | One approved scope | v2.0 docs, chat, source audit → `KanoonSetu_Capstone_Report` (18 Sep), timeline, source audit | WS6 | Report approved; five life events; FR1–FR20; NFRs | — | `DONE` |
| **2 Technical feasibility sprint** | Prove the local AI and architecture on this hardware | Report → feasibility report, 12 ADRs (*Proposed*), specs, `ml/` prototypes and results | All | Evidence for every recommendation; honest failures | Phase 1 | `DONE` |
| **3 Interactive UX feasibility** | Find the real ceiling for interactive and animated UX | Baseline Tier A/B/C → UX feasibility report + evidence harness | WS1 (+WS5 CSP) | GO WITH CONSTRAINTS; 12 mandatory constraints | Phase 2 | `DONE` |
| **4 Pre-implementation alignment** | Reconcile everything into one baseline; local-only rule | All above → `PRE_IMPLEMENTATION_BASELINE.md` (incl. §12A local-only) | WS6 | Single baseline; R/E/P/F classification | Phases 2–3 | `DONE` |
| **5 Approval and architecture freeze** | Team and mentor approve stack, architecture, ML, retrieval, explanation, schema, slice, frontend, local-only | Baseline + reports → approvals | Team + mentor | Approvals given | Phase 4 | `DONE` (stated); **recording = W01-01** |
| **6 Production foundation** | Repo, CI, Docker, DB, schema + validator, skeletons, offline profile | Approved specs → running skeleton, migration v1, validator CLI, design tokens | WS2, WS5, WS1, WS6 | **Gate 1 + Gate 2** (W2) | Gate 0 recorded | `READY` (W1–W2) |
| **7 Knowledge + first vertical slice** | Consumer journey end to end on reviewed content | Validator, sources → release 1, engine, API, Tier-A journey UI, classifier, retrieval, reviewed explanation, fallbacks | All | **Gate 3** (W6), **Gate 4** (W8) | Gate 2 | `DEPENDENT` (W3–W8) |
| **8 Core product expansion** | Life events 2–5 through the same pipeline; admin console complete; comprehension study | Slice template → four more releases, golden journeys, E2E per life event | WS4 (critical), all | **Gate 5 = M3** (W12) | Gate 4 (slice template reviewed once) | `DEPENDENT` (W9–W12) |
| **9 AI/RAG integration and trust validation** | Retrieval and sufficiency for all five corpora; optional LLM validated; classifier v2 | Releases 1–5, query sets → retrieval eval, grounding study, LLM enable/disable decision | WS3, WS6 | **Gate 6 = M4** (W16) | Gate 5 (for corpora); Gate 4 (for LLM work) | `DEPENDENT` (W13–W16) |
| **10 Hardening** | Security, accessibility, mobile, performance, usability | Integrated system → test reports | WS5, WS1, WS6 | **Gate 7** (W18) | Gate 6 | `DEPENDENT` (W17–W18) |
| **11 Deployment and release validation** | Deploy and validate the release candidate on the target VM, incl. offline run | RC → deployed build, offline evidence, restore drill | WS5, WS6 | **Gate 8** (W19) | Gate 7 | `DEPENDENT` (W19) |
| **12 Documentation, demo, submission** | Final report, demo, reproducibility pack | Everything → submission | WS6 + all | **Gate 9 = M5** (W20) | Gate 8 | `DEPENDENT` (W20) |

---

## 3. What has already been completed

Every item below is `DONE`, with evidence in the repository.

### 3.1 Project and documentation

| Item | Evidence | Result | Implication for implementation |
|---|---|---|---|
| Approved capstone report | `KanoonSetu_Capstone_Report.md/.pdf/.docx` (18 Sep 2026) | Scope, FR1–FR20, NFRs, five life events, five-month plan, M1–M5 | Governs scope. Nothing from report §11.2 (extended) or §11.3/§29 (future) is P0. |
| Supporting documentation | `KanoonSetu_finaldocumentation.pdf` (v2.0, 12 Sep) | Product vision, 14-module concept, 90-day plan | **Historical.** Its 90-day plan is superseded by the five-month plan. |
| Source audit | `KanoonSetu_Source_Audit.md` | Reconciled history; conflicts C1–C12; open ambiguities | "Own ML" interpretation and team roles were flagged there, and later approved |
| Timeline | `KanoonSetu_Project_Timeline.md` | M1–M5 milestone dates | Milestone targets are kept (§2) |
| Team details | `K4C0204_members_finaldetails.xlsx` | Names, section, title, 50-word description and outcome | Title-page data |

### 3.2 Technical feasibility

| Item | Evidence | Result | Implication |
|---|---|---|---|
| Machine audit | FEASIBILITY_REPORT §2; TECHNICAL_SPECIFICATION §2 | i7-13700HX 16C/24T, 31.75 GB RAM, RTX 4060 8 GB, Windows 11, Python 3.12, Node 22; Docker installed but daemon stopped; PostgreSQL 18 native without pgvector | Docker Compose + pgvector must be verified on every laptop in W1 (W01-04) |
| Classifier feasibility | `ml/results/classifier_*`, ADR-0006 | e5-small + LR: test accuracy **0.935** (95% CI 0.89–0.97), macro-F1 0.937, unsafe-accept 2.2%, clarify 12.9%, 17 ms CPU. TF-IDF word+char LR 0.885; keyword rules 0.719. | Classifier v1 is viable. Data was written by one author, so it is optimistic: dataset v2 from ≥ 4 authors plus a new test set is P0. |
| Retrieval feasibility | [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md), `ml/results/retrieval_*` | On the CPA 2019 Gazette (182 passages), Hit@5: BM25 0.54, **e5-small 0.79** (7.7 ms), **bge-m3 0.90–0.92** (48 ms). Equal-weight hybrid fusion **hurt** (0.90 → 0.77). Reranker 16.4 s on CPU. Sufficiency AUROC 0.94–0.95 with overlap. | Dense-primary, graph-restricted retrieval; keyword only for exact references; embedding model chosen on the deployment VM (E5-6) |
| Local LLM experiments | `ml/results/explanation_*`, ADR-0008 | Qwen3-1.7B Q4 (llama.cpp, CPU, prompt v2): 10/10 validator passes, 3/3 refusals, ignored injection, 2.6 s (4 threads), ≈ 2.7 GB RAM. Manual review: 19/23 sentences supported, **1 unsupported** (wrong party). 4B model followed an injection (blocked by the URL rule). Hindi generation failed. | Reviewed text is the baseline. The LLM is optional, off by default, behind a two-rater gate. No generative Hindi. |
| Validation experiments | `ml/explanation/validate.py`, `ml/explanation/test_validate.py` | Validator blocks fabricated numbers, sections, URLs and bad citations; self-test 11/11. NLI is unreliable as a gate. | Validator is P0 (E5-9); NLI advisory only |
| Model registry | [ml/MODEL_REGISTRY.md](../ml/MODEL_REGISTRY.md) | Revisions and GGUF SHA-256 recorded; licences to re-check | Extend with SHA-256 for every product model file and its local path (W01-10) |
| Architecture proposals | 12 ADRs in [ADR/](ADR/README.md), TECHNICAL_SPECIFICATION, KNOWLEDGE_MODEL, DATABASE_SCHEMA, API_SPECIFICATION, RAG_SPECIFICATION, SECURITY_SPECIFICATION, TESTING_STRATEGY, BACKLOG, TEAM_WORKSTREAMS | Complete design set | Approved; statuses to be updated (W01-01), and TypeScript references synced out (W01-02) |
| Technical feasibility report | [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) | Feasible locally with one adjustment (explanation emphasis) | Critical path = legal content |

### 3.3 Interactive UX

| Item | Evidence | Result | Implication |
|---|---|---|---|
| Browser and device benchmark | [INTERACTIVE_UX_FEASIBILITY_REPORT.md](INTERACTIVE_UX_FEASIBILITY_REPORT.md) §2, §5; `evidence/interactive-ux-feasibility/` | 6 variants × 3 profiles × 3 repetitions. On the 6× CPU + slow-4G profile, worst interaction latency **≤ 104 ms**; JS heap ≤ 9.2 MB. | Interactivity is affordable; download size is the main mobile cost |
| Framer Motion vs GSAP | UX report §3 | Motion covers all 8 Nyayam use cases. GSAP overlaps on 7; its first React integration hid the current step (opacity 0) until fixed. | Motion is the default system. GSAP only for genuinely complex sequences, lazy-loaded. |
| React Flow | UX report §3.3, §6 | Map ready in 0.63 s (desktop) and 1.66 s (6×); pan smooth. Nodes 18 px tall at 360 px width. The `aria-hidden` wrapper **fails axe**; native keyboard mode adds ~50 tab stops without focus styles. | Secondary map only; the ADR-0002 approach must be replaced (W06-05) |
| CSP testing | UX report §7 | Only Motion `AnimatePresence mode="popLayout"` (and `AnimateView`) violates `style-src 'self'`; a nonce fixes it. Everything else: 0 violations. | Ban those two features; CSP unchanged; CI fails on any violation |
| Bundle testing | UX report §8 | Journey page 63 KB br; +Motion (async LazyMotion) +14 KB; +GSAP core+ScrollTrigger +39 KB; React Flow 51 KB lazy; three.js 104 KB | Initial citizen JS budget **≤ 90 KB br** |
| Accessibility testing | UX report §6 | Text and accessibility-tree parity across motion on/reduced/off; reduced motion settles instantly; contrast failures on faded scroll text; small touch targets | Constraints C3–C8 (§11.9) |
| Throttled mobile performance | UX report §5 | FCP 1.2 s (plain), 1.5 s (Motion), 3.0 s (worst case) on 6× + slow 4G | No JS entrance animations; lazy advanced modules |
| Design ceiling | UX report §13 | Safe / possible with discipline / high risk / not justified | §11 of this plan |
| Comprehension experiment | UX report §9 | Designed, **not run** | Runs W9–W10 on the slice (§11.8) |

### 3.4 Local-only runtime

| Item | Evidence | Result | Implication |
|---|---|---|---|
| Offline runtime test | `evidence/local-only-runtime/` | Classifier, embedding retrieval, template explanation, validator, NLI and llama.cpp explanation all ran with network blocked **when loaded from local paths**; **0 outbound attempts** | Local-only is technically proven for every ML function |
| Hugging Face model-loading defect | Same | Loading by Hub name made **180 `HEAD` requests to huggingface.co**; loads took 263–423 s instead of 1–8 s; `Llama.from_pretrained` fails offline even with `HF_HUB_OFFLINE=1` | Product code **never** loads by Hub name; lint rule (T-OFF-05) |
| Local-file-path solution | Baseline §12A.4 L1 | Explicit paths + `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`; `Llama(model_path=…)` | Model path resolver with checksum verification at start-up (W03-07) |
| Runtime dependency audit | Baseline §12A.2 | Journey, clarification, knowledge lookup, admin auth and the frontend (CSP `default-src 'self'`) are already local | — |
| Deployment exceptions | Baseline §12A.5 | X1 certificate issuance (ACME), X2 off-VM backups, X3 development-time downloads | Decisions T8/T9 needed before staging (W05) |
| Not yet verified | Baseline §12A.3 | Container-level egress block (Docker was not running); native-code networking | T-OFF-01 in W02, repeated weekly |

### 3.5 Pre-implementation decisions

| Item | Evidence | Result |
|---|---|---|
| Baseline reconciliation | [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) | R/E/P/F classification; interactive journey model; API additions A1–A3; optional D-1 `why_it_matters` |
| JavaScript/JSX decision | Baseline §3 | No TypeScript. Pydantic + OpenAPI remain the contract. Frontend uses Zod at the API boundary, ESLint, JSDoc for hints, and a contract-fixture test (T-API-05). |
| Interactive UX direction | Baseline §2, §4–§6; UX report §13–§15 | Core interactive journey in the MVP; explanatory motion and worked examples only where approved |
| Approved architecture | This plan §4 | Modular monolith + optional isolated LLM; PostgreSQL + pgvector only; Compose on one VM |

---

## 4. Final approved architecture

### 4.1 Runtime architecture and network boundary

```
┌────────────────────────────── DEPLOYMENT VM (single host) ───────────────────────────────┐
│  Network boundary: runtime containers have NO outbound internet (internal networks).     │
│  Only the reverse proxy publishes ports 443/80. Exceptions X1 (certs), X2 (backups).     │
│                                                                                          │
│   Citizen browser / staff browser                                                        │
│            |  HTTPS (CSP default-src 'self'; no third-party assets)                      │
│            v                                                                             │
│   ┌──────────────────────────┐                                                           │
│   │ Reverse proxy (Caddy)    │  serves the static React/JSX build (Vite)                 │
│   │ TLS, security headers    │                                                           │
│   └────────────┬─────────────┘                                                           │
│                |  /api/v1  (the project's own API - allowed)                             │
│                v                                                                         │
│   ┌────────────────────────────────────────────────────────────────────────────────┐     │
│   │ FastAPI modular monolith (Python, Pydantic, SQLAlchemy)                        │     │
│   │  api/ -> application services                                                  │     │
│   │     ├─ clarify/      life-event confirmation, clarifying questions             │     │
│   │     ├─ journey/      DETERMINISTIC ENGINE (pure function; no ML imports)       │     │
│   │     ├─ knowledge/    releases, objects, sources, lifecycle, two-person rule    │     │
│   │     ├─ classify/     local e5-small + LR (TF-IDF fallback) - local files       │     │
│   │     ├─ retrieval/    local embeddings + pgvector, graph-restricted             │     │
│   │     ├─ explain/      reviewed summary + excerpts (P0) | validator | fallback   │     │
│   │     ├─ auth/ audit/  Argon2id, server sessions, CSRF, hash-chained audit       │     │
│   │     └─ privacy/      PII scrubber, log allow-list                              │     │
│   └────────────────────┬──────────────────────────────────────┬────────────────────┘     │
│                        | internal network "data"              | internal network "llm"   │
│                        v                                      v (flag; off by default)   │
│            ┌───────────────────────────┐         ┌───────────────────────────────┐       │
│            │ PostgreSQL + pgvector     │         │ Optional LLM explainer        │       │
│            │ schemas: knowledge,       │         │ llama.cpp llama-server        │       │
│            │ retrieval, app, audit     │         │ -m /models/Qwen3-1.7B-Q4.gguf │       │
│            └───────────────────────────┘         │ no egress; reachable only     │       │
│                                                  │ from the API                  │       │
│                                                  └───────────────────────────────┘       │
│   volumes: source files (SHA-256), backups                                               │
│   read-only: /models (weights, verified SHA-256)                                         │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

### 4.2 Request flow (citizen)

```
Situation text ─> input guard ─> classify (local) ─> confidence policy ─> citizen CONFIRMS
   ─> clarifying answers (closed) ─> JOURNEY ENGINE over active release (deterministic)
   ─> journey JSON + checklist ─> interactive journey UI
   ─> [on request] "Explain this step" ─> retrieval (step-linked passages, active release)
        ─> sufficiency ─> reviewed summary + verbatim excerpts (+ optional LLM paraphrase)
        ─> validator ─> display with citations │ any failure ─> fallback (summary + citations)
```

### 4.3 Content and legal review flow

```
Official source (downloaded by an editor on their own machine - the server never fetches)
  ─> source register + upload (SHA-256, extraction, chunking, injection scan)
  ─> YAML draft (content/<life_event>/) ─> ks validate (schema + G1–G9 in CI)
  ─> import as draft ─> review #1 (checklist §7.3, reviewer != author)
  ─> review #2 / spot-check by a second member (two-person rule) ─> published version
  ─> release preview (G1–G9 on the snapshot) ─> release activated (immutable, release_id)
  ─> retrieval index build for the release ─> citizens see only the active release
```

### 4.4 Allowed dependencies (enforced by import-linter and network rules)

| Component | May depend on | Must NOT depend on |
|---|---|---|
| Frontend (React/JSX) | Own API only (`/api/v1`), self-hosted assets | Any third-party host (CSP), any AI service |
| `api/` | Services below | Direct SQL outside repositories |
| `journey/` | `knowledge/` read models, Condition evaluator | `classify/`, `retrieval/`, `explain/`, any ML library (rule A1, T-JG-07) |
| `clarify/` | `knowledge/` (LifeEvent questions), `classify/` output | `explain/` |
| `classify/` | Local model files, `ml` package | Network, Hugging Face Hub, `journey/` |
| `retrieval/` | pgvector, local encoder, `knowledge/` (CITES links) | Network; draft or unpublished content |
| `explain/` | `retrieval/`, validator, optional LLM over the internal network | Citizen free text (A3), `journey/` mutation, network |
| LLM container | Its own local GGUF file | Any network except the API caller |
| `knowledge/` | PostgreSQL | ML modules |
| Admin console | Admin API with session + CSRF | Direct DB access |

**Security boundaries:**

1. Browser ↔ proxy: TLS, CSP.
2. Proxy ↔ API.
3. API ↔ DB, on an internal network.
4. API ↔ LLM, on an internal network with no egress.
5. Staff roles: editor / reviewer / admin; admin cannot approve content.
6. Citizens are anonymous (no account).

---

## 5. Workstreams

| WS | Responsibilities | Major deliverables | Depends on | Hands off to | Parallel now | Cannot start yet |
|---|---|---|---|---|---|---|
| **WS1 Frontend / UX** | Citizen app, admin console UI, design and motion system, accessibility, performance budget | Design tokens and motion module (W2); Tier-A journey (W5–W8); admin console (W6–W11); life events 2–5 with no per-event visual work (W9–W12); advanced interactions (W13–W16); a11y and mobile pass (W17–W18) | WS2 API contract and fixtures; WS4 content for real screens | WS6 (E2E, usability) | Wireframes, tokens, motion module, components against fixtures | Real-content screens before release 1 (W6); Tier-B motion before Gate 4 and approval |
| **WS2 Backend / knowledge / journey** | FastAPI app, knowledge platform (schema, validator, lifecycle, releases), journey engine, checklist, `/explanations` orchestration, admin endpoints | Validator CLI (W2); import + lifecycle (W3–W4); engine (W3–W5); releases (W5); `/explanations` (W6); admin endpoints (W5–W7) | WS5 DB; WS4 schema feedback | WS1 (contract), WS3 (service interfaces), WS4 (validator) | Everything schema-side from W1 | Engine features that need reviewed content semantics before WS4 drafts exist (use fixtures) |
| **WS3 ML** | Classifier, datasets, retrieval, sufficiency, reviewed-template explainer, validator, optional LLM, evaluations, model registry | Registry + local-path loader (W1–W3); classifier service (W4); index job (W5); retrieval + template explainer (W6); LLM behind flag (W7–W8, P1); classifier v2 (W11); retrieval eval for all corpora (W13–W14); grounding study (W14–W15) | WS2 service interfaces; WS4 releases and query sets; WS5 staging VM for E5-6 | WS2, WS6 | Dataset v2 writing, packaging, validator library | Retrieval eval per life event before that event's release; LLM enablement before the two-rater study |
| **WS4 Legal knowledge** (critical path) | Source register, [VERIFY] resolution, YAML drafts, two-person review, releases, golden journeys, query sets, urgent-cue lists, review dates | Slice release 1 (W6); releases 2–5 (W9–W12); golden journeys per event; query sets | WS2 validator (W2) | WS2 (content), WS3 (query sets), WS6 (golden journeys) | Source research from W1 | YAML drafts before the validator exists (W2); life events 2–5 drafting before the slice template passes review (W5) |
| **WS5 DB / infra / security** | Docker on all laptops, Compose incl. offline profile, migrations, auth and sessions, audit, CSP and headers, rate limits, staging VM, backups, egress control, security testing | Compose + migration v1 + CI (W1–W2); auth + audit (W3–W4); staging + CSP + rate limits (W5–W6); hardening (W12, W17) | D9 server details (by W5); T8/T9 | All | CI, Compose, migrations | Staging deploy before the VM exists |
| **WS6 Integration / QA / coordination** | Plan upkeep, decision records, test plan, DoD checks, contract/E2E/a11y tests, usability and comprehension studies, releases, final documentation and demo | Decision record (W1); test plan (W1); golden/enumeration harness (W4); E2E per life event; pilot (W8); comprehension study (W9–W10); final usability (W17); final report pack (W19–W20) | Everyone | Mentor (iteration demos) | Test plan, harness, calendar | Usability sessions before a working slice |

**Handoff points (interfaces that must be agreed in writing, spec PR first):**

- H1 knowledge schema (WS2 ↔ WS4), W1–W2.
- H2 API contract for the slice (WS2 ↔ WS1), frozen by W4.
- H3 ML service interfaces `classify()`, `search()`, `explain()` (WS3 ↔ WS2), W3.
- H4 golden-journey format (WS4 ↔ WS6), W3.
- H5 deployment and offline profile (WS5 ↔ all), W2.

---

## 6. Five-month master timeline

Weeks are **execution weeks** (W1 = the first week after this plan is adopted). WS6 maps weeks to calendar dates in W01-07. Exam and holiday weeks are not known to this plan: insert them there and shift, never compress, the legal-review weeks.

| Lane | Month 1 (W1–W4) | Month 2 (W5–W8) | Month 3 (W9–W12) | Month 4 (W13–W16) | Month 5 (W17–W20) |
|---|---|---|---|---|---|
| **Legal** | Sources + [VERIFY]; consumer drafts; review #1 | Review #2; **release 1 (W6)**; life events 2–4 sources and drafts | **Releases 2–5 (W9–W12)** | Query sets; re-review | Final legal re-validation (W17) |
| **Backend** | Skeleton; schema + validator; import; engine on fixtures | Releases; engine on real content; `/explanations`; admin endpoints | Fixes; hardening | Explanation cache; performance | Fixes only |
| **ML** | Registry; local-path loader; classifier package; classifier in API | Index; retrieval; template explainer; LLM container (P1) | Classifier v2; real-user set | Retrieval eval ×5; grounding study; LLM gate | Regression |
| **Frontend** | Wireframes; tokens; motion module; components on fixtures | Tier-A journey; secondary map; checklist; explanation panel; admin console | Life events 2–5 through the same components; admin P1 | Advanced interactions (evidence-gated) | Accessibility/mobile pass; motion freeze W18 |
| **Infra / security** | Docker; Compose + offline profile; CI; migrations; auth; audit; rate limits | Staging; CSP; backups; security tests | Egress hardening on every container | Performance test | ZAP/OWASP; final deploy W19 |
| **QA** | Test plan; golden format; enumeration harness; contract tests | Slice E2E; pilot usability W8 | Comprehension study W9–W10; E2E ×5 | Grounding study | Final usability W17; submission W20 |
| **Gates** | G1 + G2 (W2) | G3 (W6), G4 (W8) | G5 = M3 (W12) | G6 = M4 (W16) | G7 (W18), G8 (W19), G9 = M5 (W20) |

| Month | Weeks | Goal | Exit |
|---|---|---|---|
| **Month 1: Foundation** | W1–W4 | Decisions recorded and specs synced; repo, CI, Docker/pgvector, offline profile; knowledge schema, validator and import; legal sources and [VERIFY] research; slice drafts under review; classifier packaged; local-path model loader; design tokens and motion module; components against fixtures; slice API contract frozen | G1 + G2 (W2); contract frozen (W4) |
| **Month 2: First vertical slice** | W5–W8 | Lifecycle and releases; **release 1 (consumer)**; journey engine on real content; retrieval, reviewed-template explainer, validator, fallbacks; Tier-A interactive journey, secondary map, checklist, explanation panel, citation dialog; admin console core; staging with CSP; LLM container behind flag (P1); pilot usability | **G3 (W6), G4 (W8) = report M2** |
| **Month 3: Five non-AI workflows** | W9–W12 | Releases 2–5 (salary, tenant, cyber, police), one per week, through the same components; golden journeys and E2E per event; urgent-cue rules; classifier v2; comprehension study; container egress hardening | **G5 (W12) = report M3** |
| **Month 4: AI/RAG and trust** | W13–W16 | Query sets and retrieval evaluation per corpus; sufficiency calibration; two-rater grounding study; LLM enable/disable decision; evidence-gated advanced interactions; performance test; full-system test deployment | **G6 (W16) = report M4** |
| **Month 5: Hardening, deployment, delivery** | W17–W20 | Security (ZAP, OWASP), final usability, accessibility and real-phone pass, legal re-validation, motion freeze, final deployment incl. offline run, documentation, demo, submission | **G7 (W18), G8 (W19), G9 (W20) = report M5** |

This preserves the report's plan: non-AI core complete by end of Month 3; grounded AI integrated in Month 4; Month 5 for validation and finalisation.

---

## 7. Weeks 1–20

Task IDs refer to the checklist in §26. "Parallel" lists what runs at the same time without depending on this week's critical item.

### Week 1 — Record decisions, bootstrap, start sources
- **Objectives:** record approvals; sync specs; create the repository; verify Docker everywhere; start legal sources; wireframes.
- **Tasks:** W01-01 … W01-11.
- **Owners:** WS6 (decisions, repo, plan), WS5 (Docker), WS2/WS1 (skeletons), WS4 (sources), WS3 (dataset v1, registry).
- **Dependencies:** Gate 0.
- **Artifacts:**
  - `docs/DECISIONS.md` *(future artifact)*;
  - ADR statuses updated by the team;
  - spec change PRs;
  - repository with layout and PR template;
  - Docker verification table;
  - consumer source register entries;
  - dataset card v1;
  - wireframes.
- **Acceptance:** every decision in §25 has a recorded outcome; `git clone` + README works; Docker status known for 6/6 laptops.
- **Risks:** Docker/WSL2 failure on a laptop (→ §20.3); spec sync slipping (→ it must not block coding; WS6 tracks it).
- **Parallel:** WS4 source research is independent of all code.

### Week 2 — Skeleton healthy; schema and validator
- **Objectives:** Compose with pgvector and the offline profile; CI; migration v1; Pydantic knowledge models; YAML validator + G1–G9; design tokens and motion module; [VERIFY] research; dataset v2 writing begins.
- **Tasks:** W02-01 … W02-12.
- **Dependencies:** W01-03/04/05/06.
- **Artifacts:**
  - `deploy/compose.yaml` (profiles `default`, `explainer`, `offline`);
  - CI green;
  - `backend/migrations/0001`;
  - `ks validate`;
  - JSON Schema for editors;
  - `frontend/src/motion/`;
  - golden-journey template.
- **Acceptance:** **Gate 1** (skeleton boots from a clean checkout; `/healthz` and `/readyz` green; T-OFF-01 skeleton-level pass) and **Gate 2** (validator accepts the example YAML and rejects every negative fixture; T-KG-01/03 pass).
- **Milestone:** `GATE` 1 + 2.
- **Risks:** migration v1 is L-sized; if late, Gate 2 can pass on models + validator while the migration finishes in W3.
- **Parallel:** WS4 drafts nothing into YAML until the validator is merged; research continues.

### Week 3 — Repositories, import, auth; slice drafts
- **Objectives:** SQLAlchemy repositories; YAML → DB import; Condition evaluator; staff auth and audit; slice YAML drafts; model path resolver; classifier packaged; ML interfaces agreed; first frontend components against fixtures; slice API contract draft; PII scrubber.
- **Tasks:** W03-01 … W03-12.
- **Dependencies:** Gate 2.
- **Artifacts:** `content/consumer_refund/*.yaml`; model loader with checksum verification; `classifier` package v1; component stories for input, decision and disclaimer.
- **Acceptance:** drafts pass `ks validate` in CI; T-JG-05 property tests pass; T-OFF-03 (missing or corrupt model → fail fast); auth tests T-SEC-03/04/05 pass.
- **Risks:** [VERIFY] items unresolved (→ drafts carry explicit `[VERIFY]` flags and cannot be approved).
- **Parallel:** WS1 builds against JSON fixtures, not the live API.

### Week 4 — Lifecycle, engine on fixtures, review round 1, contract freeze
- **Objectives:** status lifecycle and two-person rule; source upload, chunker, scanner; journey builder on fixture graphs; review round 1 of slice drafts; golden journeys; enumeration harness; classifier in the API; question flow; contract tests; rate limiting; **slice API contract frozen (H2)**.
- **Tasks:** W04-01 … W04-13.
- **Dependencies:** W03-01/03/06/08/11.
- **Artifacts:** review checklists stored per version; ≥ 6 golden journeys; T-JG-02 harness; `/situations`, `/confirm`; frozen `API_SPECIFICATION` for the slice.
- **Acceptance:**
  - T-KG-04/05/06 pass;
  - every slice draft has one completed review, with findings logged;
  - golden journeys signed by WS4;
  - T-CL-07 robustness passes through the API;
  - T-API-01/05 in CI.
- **Milestone:** internal checkpoint — "slice content reviewed once" (unblocks life events 2–5 research).
- **Risks:** review finds structural schema gaps (→ schema change PR with a KNOWLEDGE_MODEL update first; §21.5).
- **Parallel:** WS5 rate limits; WS3 dataset v2.

### Week 5 — Releases, engine on real content, Tier-A journey
- **Objectives:** release preview/activate/rollback; in-memory loader per release; aggregation incl. A1–A3 fields; checklist; review round 2; index build job; staging VM; headers and CSP; Tier-A journey UI on fixtures; admin endpoints; start life event 2 sources.
- **Tasks:** W05-01 … W05-11.
- **Dependencies:** W04-01; D9 and T8 for staging.
- **Artifacts:** release tooling; `retrieval.passage_embedding` job; staging URL; journey screen (rail, marker, step cards, decision point, M0).
- **Acceptance:** T-KG-07 passes; T-JG-03 determinism passes on draft content; CSP served on staging; Tier-A journey passes T-UX-03 and T-MO-01 against fixtures.
- **Risks:** deployment server not available (→ §20.2; staging on a team laptop via the same Compose file, flagged).
- **Parallel:** WS4 finishes the slice; WS1 and WS2 independent.

### Week 6 — Release 1 and retrieval
- **Objectives:** **publish release 1 (consumer)**; retrieval service; sufficiency on the slice; reviewed-template explainer + validator; secondary React Flow map with an accessible approach; checklist UI and citation dialog; admin console core; staging deploy with the offline profile; journey tests on release 1; life event 2 drafts, life event 3 sources.
- **Tasks:** W06-01 … W06-10.
- **Dependencies:** W05-01/04/05.
- **Artifacts:** release `REL-0001`; retrieval metrics on slice passages; explainer + validator library; map view.
- **Acceptance:**
  - **Gate 3:** release 1 active; G1–G9 green; every object reviewed by a non-author with the checklist stored; golden journeys pass (T-JG-01);
  - T-RT-03/04 pass;
  - map passes axe with no `aria-hidden-focus`.
- **Milestone:** `GATE` 3.
- **Risks:** release slips (**slip trigger:** release 1 not active by end of W6 → raise with the mentor, §20.7).
- **Parallel:** WS4 moves to life event 2.

### Week 7 — Explanations end to end; security tests; LLM container (P1)
- **Objectives:** `/explanations` orchestration + fallbacks + gap logging; explanation panel; admin review, release and review-due screens; slice E2E + axe + fallback tests on staging; security tests; optional LLM container behind a flag; embedding model decision on staging; log hygiene; life event drafting continues.
- **Tasks:** W07-01 … W07-09.
- **Dependencies:** W06-04/07/08.
- **Acceptance:** T-FB-01…07; T-SEC-01…09; T-API-03/04; E2E input → citation passes on staging; explainer stopped → journey intact.
- **Risks:** the VM is too small for the LLM (→ §20.2; LLM stays off; P0 unaffected).
- **Parallel:** WS4 life events 2–4.

### Week 8 — Slice Definition of Done (Gate 4 = report M2)
- **Objectives:** accessibility, reduced-motion and UX tests on the slice; pilot usability + comprehension pilot; backups + restore drill; LLM benchmark on staging; offline E2E; DoD evidence pack.
- **Tasks:** W08-01 … W08-07.
- **Acceptance:** all 16 items of TESTING_STRATEGY §15, plus baseline §10.5 additions, plus T-OFF-01…05. Pilot findings logged as issues.
- **Milestone:** `GATE` 4; `MILESTONE` M2.
- **Risks:** accessibility debt found late (→ fixes take priority over any new interaction work).
- **Parallel:** WS4 life events 2–5 in flight.

### Week 9 — Release 2 (salary); comprehension study; classifier v2
- **Objectives:** release 2 + golden journeys + E2E; comprehension study conditions A–D; classifier retrain on dataset v2 with a non-author test set; query sets for life events 1–2; life event 3 review, 4 drafts, 5 drafts start.
- **Tasks:** W09-01 … W09-06.
- **Acceptance:**
  - release 2 passes Gate-3-equivalent checks (G1–G9, reviewed, golden journeys);
  - salary journey renders through the **unchanged** components (T-UX-01);
  - T-CL-01…09 reported on the new test set.
- **Risks:** classifier drops on non-author data (→ §20.5).
- **Parallel:** WS1 admin polish; WS5 hardening prep.

### Week 10 — Release 3 (tenant); study decision
- **Objectives:** release 3 (tenant, with the jurisdiction stated per report §27.3); comprehension study analysis and decision on explanatory motion; reviewed urgent-cue rules for cyber and police; life event 4 review, 5 drafts; classifier v2 deployed if gates pass.
- **Tasks:** W10-01 … W10-05.
- **Acceptance:** release 3 checks pass; study report written against the pre-registered decision rules (UX report §9.5).
- **Risks:** tenancy state variation expands scope (→ one stated jurisdiction only; §19).

### Week 11 — Release 4 (cyber); container hardening
- **Objectives:** release 4 with urgent cues; life event 5 review; egress block verified on every container; real-user evaluation set; admin P1 screens.
- **Tasks:** W11-01 … W11-05.
- **Acceptance:** urgent-cue rules show a reviewed notice deterministically (tests); T-OFF-01 with all networks internal on staging.

### Week 12 — Release 5 (police); Gate 5 = report M3
- **Objectives:** release 5; all five workflows end to end on staging, including offline; mentor or expert content sample (P1); regression suite consolidated.
- **Tasks:** W12-01 … W12-04.
- **Acceptance:** **Gate 5** (§15).
- **Milestone:** `GATE` 5; `MILESTONE` M3.
- **Slip trigger:** fewer than two additional life events in review by W10 → re-plan with the mentor (§20.7).

### Week 13 — Retrieval evaluation for all corpora; advanced interaction family A
- **Objectives:** query sets for life events 3–5; T-RT-01…07 per corpus; sufficiency calibrated per corpus; explanation cache; grounding-study preparation; first evidence-gated advanced interaction (data-driven "Show how this connects"), only if the W10 study supports it.
- **Tasks:** W13-01 … W13-05.
- **Acceptance:** retrieval per corpus reported with regression thresholds fixed in CI; the unanswerable false-sufficient rate is ≤ 10% per corpus.

### Week 14 — Grounding study; advanced interaction family B; performance
- **Objectives:** two-rater grounding study (reviewed-template explanations across all life events, plus the LLM if built); shared-element step transition and CSS scroll-driven overview (if kept); optional LLM authoring assistant (P1, if approved); staging performance test.
- **Tasks:** W14-01 … W14-04.
- **Acceptance:** ≥ 50 explanations rated by two raters, κ reported; performance targets of TESTING_STRATEGY §14 measured on staging.

### Week 15 — Close the study; P1 extras only if green
- **Objectives:** finish the grounding analysis; LLM enablement recommendation; P1 extras (feedback widget, print checklist, TOTP) **only if** all P0 tests are green; ML regression thresholds in CI.
- **Tasks:** W15-01 … W15-04.

### Week 16 — Gate 6 = report M4; feature freeze
- **Objectives:** Gate 6 review; feature freeze (after W16 only fixes, plus motion polish until W18); full-system test deployment.
- **Tasks:** W16-01 … W16-03.
- **Milestone:** `GATE` 6; `MILESTONE` M4.

### Week 17 — Security, usability, accessibility, legal re-validation
- **Objectives:** ZAP baseline + OWASP Top 10 review; final usability session (all life events); full accessibility pass incl. NVDA and a real low-end Android phone; legal re-validation (review-due items, source currency).
- **Tasks:** W17-01 … W17-04.

### Week 18 — Fix window; motion freeze; Gate 7
- **Objectives:** fix every P0 finding; motion freeze; bundle budget verified; security retest; all T-OFF tests.
- **Tasks:** W18-01 … W18-03.
- **Milestone:** `GATE` 7.

### Week 19 — Final deployment; Gate 8
- **Objectives:** deploy the release candidate on the target VM from a clean checkout using the deployment guide; manual offline run (T-OFF-06); restore drill; content release frozen; documentation.
- **Tasks:** W19-01 … W19-05.
- **Milestone:** `GATE` 8.

### Week 20 — Final report, demo, submission; Gate 9 = report M5
- **Objectives:** final report (explains the approved deviations from the report's wording, §25); demo rehearsals with an offline fallback; submission pack.
- **Tasks:** W20-01 … W20-04.
- **Milestone:** `GATE` 9; `MILESTONE` M5.

---

## 8. First vertical slice — Consumer: defective product / refund refused

**Why first:** clean legal basis (Consumer Protection Act, 2019, Gazette text already ingested: 182 passages), a real decision point, low time-criticality, and an agreed example flow (report §13). Detail: [FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md).

**All legal content in that document is a draft marked [VERIFY]; nothing in this plan states law.**

**Window:** W1–W8.

**Definition of Done:** TESTING_STRATEGY §15 (16 items) + baseline §10.5 + T-OFF-01…05. Signed off at Gate 4.

| # | Stage | Backend (WS2/WS5) | Frontend (WS1) | Legal (WS4) | ML (WS3) | Tests | Stage done when |
|---|---|---|---|---|---|---|---|
| 1 | **Situation input** | `POST /situations`: Pydantic guard (3–1,000 chars, NFC); text held in memory, not stored by default; log allow-list | Input screen: counter, PII warning, consent tick, disclaimer at first use (E6-1, E6-8); no motion on first render | — | PII scrubber (E3-7) for the opt-in stored copy | T-SEC-06 (no text in logs); PII synthetic set; T-CL-07 | Text never appears in logs; opt-in copy redacted |
| 2 | **Classifier** | Service call `classify(text)` via interface H3 | — | Reviews out-of-scope wording | e5-small + LR from a **verified local file**; TF-IDF fallback if the encoder is unavailable (E3-3) | T-CL-01…09 on the frozen test set; T-OFF-02/03 | Accuracy not below baseline − 3 points; p95 < 100 ms on the deployment CPU |
| 3 | **Confidence / clarification decision** | Policy thresholds (accept 0.30 / margin 0.20 / oos 0.40) from `app.config`; out-of-scope always returns options (E3-4/E3-5) | Decision screens: confirm / choose option / not covered + legal aid (E6-2) | Legal-aid pointer text reviewed | Threshold re-tune on CV after dataset v2 | T-FB-01/02; T-CL-03/05 | No hard reject; `accept` still needs explicit confirmation |
| 4 | **Confirmation + clarifying questions** | `POST /confirm`; `PUT /answers` (idempotent; closed values only) | One question per screen on mobile; "unknown" always allowed; instant, no decorative motion (E6-3) | ≤ 5 questions authored in the LifeEvent object; every question used by a Condition (G9) | — | API validation tests; T-KG-03 (G9) | All answer combinations valid |
| 5 | **Legal knowledge** | Import, lifecycle, releases (E1-6…E1-8) | — | Sources (E2-1), [VERIFY] resolved (E2-2), drafts (E2-3), two-person review (E2-4) — §9 | Chunked passages for CITES targets (E1-11) | T-KG-01…08 | Release 1 active (Gate 3) |
| 6 | **Journey engine** | Condition evaluator (E4-1), in-memory loader per release (E4-2), builder (E4-3), aggregation + A1–A3 fields (E4-4) | — | Golden journeys ≥ 6 scenarios S1–S6 (E2-5) | **None** (import-linter A1) | T-JG-01…07 | Byte-identical output for the same inputs; golden journeys match |
| 7 | **Visual journey** | `GET /journeys/{id}` with `meta.release_id` | Rail + "you are here" + progress path; step cards (what to do / means / why it matters / need / who / time limit / next / sources) (E6-4); M0 transitions via the motion module | Reviews every citizen-visible label source | — | T-UX-01…06; T-MO-01…03 | List view alone is sufficient to use the journey |
| 8 | **Decision points** | `decision_points`, labelled `next[]`, `applies_because` (A2), `already_done` (A3, T2) | Radio group; choosing focuses a branch; the other stays visible (U9); "Because you said…" | Branch labels reviewed; both options neutral ("you may") | — | T-UX-02; T-JG-02 (G7 at runtime) | No dead ends; no option presented as recommended |
| 9 | **Documents / evidence** | `REQUIRES` with `purpose`, `mandatory` in the step payload | Documents inside their step; mandatory ones always visible; checklist links back | `Document.purpose` reviewed; "mandatory" only if the source says so | — | T-UX-03; T-JG-06 | Every required document shown in its step and in the checklist |
| 10 | **Authority** | `HANDLED_BY` with role and `contact_channels` | "Who is involved" section | Contact channels verified on the official site with `verified_on` (checklist item 7) | — | T-JG-04 | Every authority cited and verified |
| 11 | **Timeline** | `HAS_TIMELINE` with statement, duration, anchor | Time limit shown as rule + starting point; **no computed calendar dates** (U12) | Timeline only if stated in the source | — | T-UX-06; T-JG-06 | Rule and anchor visible without interaction |
| 12 | **Action checklist** | Derived deterministically (E4-5); `GET /checklist` | Tick state in `sessionStorage` (T5); ticks advance progress (E6-6) | — | — | T-JG-06; T-UX-04 | Each document and timeline appears exactly once |
| 13 | **Retrieval** | Index build at release activation (E5-1) | — | Query set ≥ 40 answerable + ≥ 10 unanswerable (E5-5) | Dense search, graph cross-check, release filter, exact-reference keyword (E5-2/E5-3); sufficiency (E5-4) | T-RT-01…07 | Only published, step-linked passages returned |
| 14 | **Reviewed explanation (P0)** | `/explanations` orchestration (E5-10) | Explanation panel: reviewed summary first, verbatim excerpts, citation chips, last reviewed, disclaimer (E6-7) | `plain_summary` per object is the reviewed text | Template explainer (E5-8) | T-GR-01; T-API-04 | Works for every slice step |
| 15 | **Optional local LLM (P1)** | Internal-network client, timeout 30 s, bounded queue (E8-3) | "Computer-generated" label under the reviewed summary | — | llama.cpp `-m <local GGUF>`, prompt v2, flag **off** (E5-11); benchmark on the VM | T-OFF-02 incl. LLM; T-GR-05 | Off by default; enabled only after the Gate 6 grounding study |
| 16 | **Validation** | Validator on every explanation (E5-9) | — | — | Rules V1–V7 | T-GR-05 (known-bad outputs) | Every fabricated number, section or URL blocked |
| 17 | **Fallback** | Reasons: `retrieval_insufficient`, `validation_failed`, `explainer_*`; `coverage_gap` rows without citizen text | Fallback state keeps the journey intact | Legal-aid pointer text | — | T-FB-03…07 | Explainer stopped → journey fully usable |
| 18 | **Accessibility** | — | Keyboard, NVDA path via the list, `aria-current`, `aria-expanded`, live regions, 44 px targets, contrast | — | — | axe (T-A11Y-01); T-A11Y-02…05 | No serious/critical axe issues; manual walkthroughs recorded |
| 19 | **Mobile** | — | 360 px layout; one card open at a time; initial JS ≤ 90 KB br; React Flow lazy | — | — | T-PERF-UI-01; 6× throttled profile | Budgets met |
| 20 | **E2E** | Staging deploy | — | — | — | Playwright: input → confirm → answer → journey → checklist → explain → citation, desktop + 360 px, strict CSP (no violations), offline profile | Passes on staging and in the offline profile |

**Golden scenarios S1–S6** (answers only; expected journeys written by WS4 from reviewed content): online/not contacted/low value/recent/invoice; offline shop/already wrote; online/older than two years; no invoice; unknown channel; high value — see FIRST_VERTICAL_SLICE §5.

---

## 9. Legal knowledge pipeline (critical path)

### 9.1 Stages

| # | Stage | Who | Tool / artifact | Output | Rules |
|---|---|---|---|---|---|
| 1 | **Source discovery** | WS4 author | Official portals only (India Code, Legislative Dept, eGazette, NCH, cybercrime.gov.in, NALSA, state portals) | Candidate list | Secondary sources (news, blogs) may inform, never be cited (report §17.1) |
| 2 | **Source verification** | WS4 author | Download on the editor's own machine; record issuing body, URL, version or effective date, date collected | Source register entry (`POST /admin/sources`, or YAML before the console exists) | Prefer the operative text; record amendments and rules separately (`SUPERSEDES` / `amended_by`) |
| 3 | **Extraction** | WS2 tooling, WS4 checks | Upload → SHA-256 → text extraction → section-aware chunker → injection/foreign-URL scan (E1-10/11/12) | Draft passages with locators | Editors fix headings and locators before submit |
| 4 | **Structuring** | WS4 author (pairs assigned per life event) | [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md): 9 types, relations, Conditions | Object list per life event | Every object cites ≥ 1 passage; `plain_summary` states no more than the passage |
| 5 | **YAML draft** | WS4 author | `content/<life_event>/*.yaml` (ADR-0011), editor autocompletion from JSON Schema | Draft files in a PR | Unresolved facts carry an explicit `verify:` flag; flagged objects cannot be approved |
| 6 | **Schema + graph validation** | CI | `ks validate` (schema §7.1 + G1–G9) | CI green | Merge blocked on failure |
| 7 | **Import as draft** | Editor | `ks import` / `POST /admin/imports` | `draft` versions in DB | Import never overwrites a newer console edit |
| 8 | **Legal review #1** | Reviewer ≠ author (any member with the reviewer role) | Admin review screen (E7-4); checklist §7.3 (7 items) stored with the version | `approve` or `return` with comments | Reviewer opens the cited passage; checks every number, jurisdiction, neutral language and authority channels |
| 9 | **Legal review #2 (second check)** | A second member (not the author; not reviewer #1) | Spot-check of every *approved* object in the release candidate against the source; findings as issues | Sign-off note on the release PR | Implements "two-person rule" plus independent check for the MVP; mentor/expert sample where available (E2-10, P1) |
| 10 | **Publish** | Reviewer | Approve → `published` version (DB CHECK `reviewed_by <> authored_by`) | Published versions | Admin cannot approve (separation of duties) |
| 11 | **Release** | Reviewer | Release preview (G1–G9 on the snapshot) → activate (E1-8) | `release_id` active; index built | Activation fails as a whole if any rule fails; previous release stays active |
| 12 | **Citation / version tracking** | System | `release_id` in every response; `CITES` with `passage_id`, `quote_sha256` | Reproducible "what did the citizen see?" | Superseded versions kept; never edited |
| 13 | **Amendment / re-review** | WS4 | Review-due list (FR17, E7-6); source re-ingestion diff (E1-13, P1) | New draft versions → steps 8–11 | Old versions become `superseded`; citations to withdrawn sources block releases (G8) |

### 9.2 Roles

| Action | Editor | Reviewer | Admin |
|---|---|---|---|
| Register sources, create and edit drafts | ✔ | ✔ | – |
| Approve content authored by someone else | – | ✔ | – |
| Activate or roll back a release | – | ✔ | – |
| Withdraw published content (with reason) | – | ✔ | ✔ |
| Manage users | – | – | ✔ |

**What remains unpublished:** anything in `draft` / `in_review`, anything carrying a `verify:` flag, anything failing G1–G9, and whole life events not yet released. The engine and retrieval read **only** the active release (T-RT-03).

### 9.3 [VERIFY] items

- Each item becomes an issue labelled `verify`, assigned to a WS4 author, with the question and the candidate official source.
- Resolved = the answering passage is registered and cited, and the object's `verify:` flag is removed in a reviewed PR.
- Known slice items (FIRST_VERTICAL_SLICE §4):
  - the operative pecuniary limits of the Commissions, since the Gazette text of s. 34(1) was reportedly changed later by rules;
  - E-Commerce Rules requirements;
  - NCH portal as a source;
  - the source for the evidence guidance.

### 9.4 Schedule (pipelined; one release per week in Month 3)

| Life event | Sources + [VERIFY] | YAML drafts | Review #1/#2 | Release | Golden journeys + E2E |
|---|---|---|---|---|---|
| 1 Consumer (slice) | W1–W2 | W3–W4 | W4–W5 | **W6** | W6–W8 |
| 2 Salary not paid | W5–W6 | W6–W7 | W8 | **W9** | W9 |
| 3 Tenant deposit (one stated jurisdiction) | W6–W7 | W7–W8 | W9 | **W10** | W10 |
| 4 Online fraud / cyber (+ urgent cues) | W7–W8 | W8–W9 | W10 | **W11** | W11 |
| 5 Police complaint (+ urgent cues) | W8–W9 | W9–W10 | W11 | **W12** | W12 |

**Capacity rule:**

- Each life event has an **author pair** assigned by WS4 in W4.
- Every member reviews at least one life event (report §24).
- Content review sessions run twice weekly (TEAM_WORKSTREAMS §4).
- **No member reviews their own objects.**

---

## 10. ML delivery plan

**Rule: NO runtime model downloads.**

- Every model is a file listed in `ml/MODEL_REGISTRY.md` with revision, SHA-256, licence and expected path.
- It is baked into the image or a read-only volume and verified at start-up.
- Runtime environment: `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`.
- Never load by Hub name; never `Llama.from_pretrained` (baseline §12A, T-OFF-05).

| Component | Step | When | Owner | Done when |
|---|---|---|---|---|
| **Classifier** | Freeze dataset v1 + card | W1 | WS3 | Card lists authorship and biases |
| | Dataset v2: ≥ 150/class from ≥ 4 authors incl. Hinglish; new test set from non-authors | W2–W8 | WS3 + all | Counts met; authorship recorded |
| | Package e5-small + LR and TF-IDF fallback with versioning, local-path loader | W3 | WS3 | T-OFF-03 passes |
| | Confidence policy + out-of-scope options in the API | W4 | WS3 + WS2 | T-FB-01/02; T-CL-07 |
| | Retrain v2, evaluate on the non-author test set, publish confusion matrix | W9 | WS3 | T-CL-01…09 recorded; unsafe-accept ≤ 3% |
| | Deploy v2 if not worse than v1 on the new test set | W10 | WS3 | `classifier_version` in responses |
| | Real-user evaluation set from pilot and study sessions (consented, scrubbed) | W11 | WS3 + WS6 | T-CL-10 reported (the number quoted in the final report) |
| **Embeddings** | Package e5-small (default) and bge-m3 (candidate) as local files with SHA-256 | W1–W3 | WS3 + WS5 | Registry complete |
| | Index build job at release activation (pgvector, exact search) | W5 | WS3 | `index_version` recorded |
| | Model choice on the deployment VM (latency, RAM) | W7 | WS3 | E5-6 decision in DECISIONS |
| **Retrieval** | Dense-primary, graph-restricted (step scope → life-event widening), release filter | W6 | WS3 | T-RT-03/04 |
| | Exact-reference keyword (FTS) with weighted fusion, only when a legal reference is detected; value test per corpus | W6; per corpus W13 | WS3 | E5-3 result recorded per corpus |
| | Sufficiency threshold per corpus (≤ 10% false-sufficient on unanswerable) | W6 slice; W13 all | WS3 | T-RT-05 |
| | Query sets ≥ 40 answerable + ≥ 10 unanswerable per life event | With each release | WS4 + WS3 | Files frozen in `ml/` |
| **Explanation (P0)** | Reviewed-template explainer + validator | W6 | WS3 + WS2 | T-GR-01/05 |
| **Local LLM (P1)** | llama.cpp server container, local GGUF path, prompt v2, internal network, flag off | W7 | WS3 + WS5 | Starts offline; T-OFF-02 |
| | Benchmark on the deployment VM (p50/p95, RAM) | W8 | WS3 | Numbers in DECISIONS |
| | Two-rater grounding study (≥ 50 explanations, sentence level, κ) | W13–W15 | WS3 + WS6 | Study report |
| | Enablement decision (ADR-0008 gate: ≥ 95% supported sentences, **zero** wrong-party or reversed-meaning errors) | W16 (Gate 6) | Team | Recorded; if failed → stays off (§20.1) |
| | Authoring assistant for `plain_summary` drafts (P1, if approved) | W14 | WS3 + WS4 | Drafts always go through two-person review |
| **Never** | Fine-tuning a generative model; generative Hindi; NLI as a gate; runtime downloads | — | — | Listed in §19 |

---

## 11. Interactive UX delivery plan

**Goal:** make a legal process *understandable at a glance*, not merely presented.

- The journey screen is the product: a spatial, stateful map of *what to do, why, with what, with whom, by when, and what comes next*.
- Every visual is generated from the journey data, so the five life events share one set of components and one motion language.
- The frontend never invents legal meaning; it filters and emphasises what the engine returns.

### 11.1 Design system (W1–W2, WS1)

- **Tailwind theme tokens:**
  - colour, with step-kind colours checked for contrast;
  - type scale with a clear hierarchy (life-event title → step title → section heading → body);
  - spacing, radii and elevation;
  - focus ring.
- **Component anatomy:**
  - step card;
  - decision point;
  - document chip;
  - authority chip;
  - time-limit badge;
  - citation chip;
  - checklist item;
  - notice (disclaimer, fallback, urgent cue);
  - empty, loading and error states.
- **Headless accessible primitives:** one library chosen in W1 (Radix UI or React Aria, decision T6) for disclosure, dialog and radio group. *W1 result (DEC-049, `DECIDED (W1)`, confirmation O-5 open):* both libraries violate the strict CSP, so native HTML primitives are used instead.
- **Icons and illustrations:** self-hosted SVG only; one static illustration set for authority, document and outcome types (Advanced, W13+).

### 11.2 Motion system (W2, WS1) — one language, one module

| Class | Used for | Duration | Tool | Reduced motion |
|---|---|---|---|---|
| Feedback | Press, tick, copy | 100–150 ms | CSS | State change only |
| Reveal | Step card sections, citation panel | 180–240 ms | Framer Motion (`height: auto`, exit) | Instant |
| Enter / exit / reorder | Steps added or removed after an answer changes | ≤ 400 ms total | Framer Motion (`layout="position"`, `AnimatePresence` sync/wait) | Instant + live-region sentence |
| Focus | "You are here" marker, progress path | 250–350 ms, critically damped | Framer Motion / CSS | Instant; "Step 3 of 8" text always present |
| Branch | Choosing an option at a decision point | 240–300 ms | Framer Motion | Instant emphasis |
| Explain *(approved sequences only)* | "Show how this connects" (step → documents → authority → time limit) | 350–450 ms per beat, ≤ 5 beats, citizen-triggered | Framer Motion `animate()` sequence; **GSAP timeline** when a sequence needs scrubbing, reversal or SVG path choreography | Manual Next/Previous step-through |
| Scroll overview | "How the process moves" section (P1, if kept): progress and overview cues only, all text present and at full contrast at every scroll position, the reader's scrolling never altered (DEC-057) | Scroll-linked | CSS scroll-driven animations; Framer Motion `useScroll` fallback; **GSAP ScrollTrigger** only for pinned or scrubbed sequences approved under DEC-042 | Static list |
| Completion | Last checklist item | ≤ 400 ms, once | Framer Motion | Static message |

**Module rules (lint-enforced):**

- Components import motion only from `src/motion/`.
- GSAP imports are allowed only in `src/motion/sequences/` and are lazy-loaded.
- `MotionConfig reducedMotion="user"`, plus the in-app toggle.
- Banned: `AnimatePresence mode="popLayout"` and Motion `AnimateView` (CSP; UX report §7).
- No bounce on legal content; no looping; no entrance animation on essential content.
- No scroll-jacking, and no scroll-linked motion that hides, fades below contrast, delays or controls access to essential information (DEC-057).

### 11.3 Core interactive experience (P0 — the MVP)

| Element | Behaviour | Data source |
|---|---|---|
| **Journey overview rail** | Whole route always visible; step kinds colour-coded; progress path fills as steps are done | Journey JSON (`steps`, `step_kind`) |
| **"You are here"** | One current step, animated marker, `aria-current="step"`, text "Step n of N" | Client: first applicable step not marked done |
| **Step cards with progressive disclosure** | Title + summary first. On open: What to do · What this means · Why it matters · What you need · Who is involved · Time limit · What comes next · Sources · Explain this step | A1 fields, plus `why_it_matters` if D-1 is approved |
| **Decision points** | Radio group. Condition branches show "Because you said: …" with a change-answer link. Citizen-choice branches: select to focus, other stays visible. | `decision_points`, `next[]` labels, `applies_because` (A2) |
| **Interactive branches after answer change** | Changing an answer re-requests the journey. Steps entering or leaving animate (M0), and a sentence announces what changed. | `PUT /answers` + `GET /journeys` |
| **Documents / evidence** | Chips inside their step; mandatory ones always visible; tap for purpose; linked from the checklist | `REQUIRES` + `purpose` |
| **Authority** | Chip with role (receives / decides / helps) and verified contact channels | `HANDLED_BY` |
| **Time limits** | Badge with rule + starting point; never a computed date | `HAS_TIMELINE` |
| **Checklist progression** | Tick → progress path and "you are here" advance; print (P1) | `GET /checklist`; `sessionStorage` |
| **Contextual explanation** | "Explain this step" on demand: reviewed summary, verbatim excerpts, citation chips → citation dialog with passage, source and last reviewed | `/explanations`, `/sources/.../passages/...` |
| **Visually represented relationships** | Documents, authority and time limit shown *attached* to their step (grouping + short SVG connectors); rights and duties shown together | Journey JSON |
| **Responsive behaviour** | Phone first: one card open at a time, 44 px targets. Desktop: two-column step detail. | — |

### 11.4 Advanced (P1 — evidence-gated, reusable)

| Element | Condition to build | Tool |
|---|---|---|
| **Secondary journey map** (tablet/desktop "see the whole route") | Always planned: P0 in backlog E6-5 (W06-05), and the first item cut if it is still inaccessible (DEC-043; §20 cut order). A *secondary, lazy* view with accessible node labels, visible focus, a skip link, no `aria-hidden` wrapper; not the default on phones | React Flow |
| **"Show how this connects" sequence** (data-driven per step) | Comprehension study (W9–W10) shows condition D ≥ C | Framer Motion; GSAP only for scrub, reverse or path |
| **Shared-element transition** (overview card → focused step view) | Focus management verified | Framer Motion `layoutId` |
| **Scroll-driven process overview** | No low-contrast fades; `@supports` fallback | CSS scroll-driven; GSAP ScrollTrigger only if pinning |
| **SVG relationship drawing** (connectors drawn as a step opens) | Cheap, CSP-safe | SVG + Framer Motion `pathLength` / GSAP for complex paths |
| **Static illustration set** | Designed once, reused | SVG |

### 11.5 Stretch (risk-based, needs approval and slack)

| Element | Why stretch (risk, not looks) |
|---|---|
| Worked-example walkthrough (fictional scenario over a golden journey) | Needs a new reviewed content type (baseline D-2), mentor approval, and a usability check that citizens don't confuse it with their own case |
| GSAP-scrubbed narrative for one concept (e.g. how a complaint moves between Commissions) | Bespoke choreography; React integration hazard measured in the UX audit |
| What-if side-by-side comparison | Needs `POST /journeys/preview` (A4) and careful non-recommendation wording |

### 11.6 Not in the core layer

**Never** (no comprehension case): shaders as transitions, particle or ambient backgrounds, scroll-jacking (DEC-057), autoplay intros, gamification, Learning Mode, lessons and quizzes, generated stories.

**Advanced Visualization Layer only, one approved feature at a time** (DEC-056, ADR-0013): Canvas, WebGL, WebGPU, three.js / React Three Fiber / OGL, 2.5D/3D scenes, or any other rendering technology a specific legal-understanding experience genuinely needs. Never in core screens and never in the initial citizen bundle. Review-only experiments follow ADR-0013 requirement 9.

**Reason:** measured cost with no comprehension case in the core journey (UX report §4.4, §13.4); a separate feature with a real comprehension case may pass the ADR-0013 gate.

### 11.7 Where each tool may be used

| Tool | Allowed for | Not for |
|---|---|---|
| **Framer Motion** | All UI state motion: reveal, enter/exit, layout, marker, branch, micro-interactions, simple sequences | `popLayout`, `AnimateView`; entrance motion on essential content |
| **GSAP** (approved, lazy) | Genuinely complex sequences: coordinated multi-element timelines needing scrub or reversal; complex SVG path choreography; pinned scroll sequences | Anything Framer Motion or CSS already does; global use |
| **React Flow** | Secondary journey map; admin read-only graph (E7-7, P1) | Primary journey; phone default |
| **SVG** | Progress path, connectors, icons, illustrations | Meaning that is not also in text |
| **CSS** | Feedback, focus, simple transitions, scroll-driven overview | — |
| **Advanced Visualization Layer** (Canvas, WebGL, WebGPU or any other suitable rendering technology; DEC-056) | One approved feature at a time under ADR-0013: feature-scoped, lazy, with a semantic DOM equivalent that is the phone and reduced-motion default; review-only experiments under ADR-0013 requirement 9 | Core screens, decoration, the initial citizen bundle |

### 11.8 Comprehension study (evidence for motion)

- **Design:** four conditions — plain text / static visual / interactive without motion / interactive with motion. About 8 participants per condition. Fictional scenarios; one mid-range Android phone. Pre-registered decision rules (UX report §9).
- **Timing:** pilot W8; main run W9; decision W10.
- **Effect:**
  - M1 explanatory motion is kept only where the study supports it;
  - the Core experience does not depend on the outcome.
- **Ethics:** check the university's ethics-approval requirement in W1 (W01-07).

### 11.9 Mandatory constraints (from the UX audit — all apply)

These are cited as **"UX constraint Cn"**. They are a different list from the project constraints C1–C8 in [DECISIONS.md](DECISIONS.md) §1 (for example, project C3 is the local-only runtime; UX constraint C3 is text parity).

| # | Constraint |
|---|---|
| C1 | Framer Motion is the default motion system behind one module. GSAP is used only by approved complex sequences, lazy-loaded. |
| C2 | List/timeline is the primary journey on every device; React Flow is secondary. |
| C3 | Motion never carries information absent from text. Text and accessibility tree are identical with motion on, reduced and off (CI). |
| C4 | No entrance animation on essential content; the "essential content visible" check blocks merges (T-UX-03). |
| C5 | Reduced motion is honoured automatically, plus an in-app toggle; sequences become step-throughs. |
| C6 | CSP unchanged; E2E fails on any CSP violation. |
| C7 | Budgets: initial citizen JS ≤ 90 KB br; interaction latency ≤ 150 ms and no frame interval > 50 ms during M0 on the 6× profile. |
| C8 | Primary touch targets 44 px (minimum 24 px); no text faded below contrast; axe clean at serious and above. |
| C9 | No per-life-event visual scenes; everything is data-driven. |
| C10 | No Canvas/WebGL/WebGPU/3D/shaders in the core layer. The Advanced Visualization Layer only through DEC-056/ADR-0013, never in the initial citizen bundle. |
| C11 | Explanatory motion kept only if the study shows D ≥ C, and only after Gate 4. |
| C12 | Real low-end Android check before the end of Month 3 (W12), repeated in W17. |

---

## 12. Frontend quality bar ("done" visually)

| Area | Done means |
|---|---|
| Typography | One type scale; body ≥ 16 px on mobile; line length 45–75 characters; legal text never below 14 px; headings reflect the journey hierarchy |
| Spacing / layout | 4/8 px spacing scale from tokens; consistent card anatomy; no horizontal scroll at 320–360 px; 200% zoom reflows |
| Responsive | Designed phone first (360×780), then tablet and desktop; the map appears only where it is usable |
| Component consistency | Every screen built from the design-system components; no one-off styling in feature code (lint and review) |
| Hover / focus / active | Visible `:focus-visible` ring on every interactive element; hover never the only affordance; active and pressed states on touch |
| Loading states | Skeletons that match final layout; no layout shift when content arrives; the explanation shows the reviewed summary immediately while the optional LLM loads |
| Error states | Plain-language error with a next action; the journey never disappears because a secondary service failed |
| Empty states | "Not covered yet" with options and legal aid; never a blank screen |
| Motion | Only the §11.2 classes; one moving focal point at a time; no decoration |
| Reduced motion | Full function, same content, instant state changes, sequences as step-throughs |
| Accessibility | WCAG 2.1 AA as guidance (no conformance claim); keyboard and NVDA walkthrough recorded per iteration |
| Perceived performance | First useful content ≤ 1.5 s on the 6× + slow-4G profile for the citizen entry route (measured, not assumed); no JS entrance animation |

**Explicitly rejected:**

- generic admin-dashboard look for citizen screens;
- animation for decoration only;
- graphs as the only way to reach information;
- information that exists only inside motion;
- unnecessarily large bundles (budget enforced in CI).

---

## 13. API, database and security implementation order

### 13.1 API (WS2)

| Order | Item | Week | Done when |
|---|---|---|---|
| 1 | Conventions: `/api/v1`, RFC 9457 errors, `meta` block (`release_id`, versions, disclaimer) | W2 | Error and meta tests |
| 2 | Pydantic models = contract; OpenAPI generated | W2–W3 | T-API-01 |
| 3 | `/situations`, `/confirm`, `/answers` | W4 | Contract frozen (H2) |
| 4 | `/journeys`, `/checklist` with A1–A3 | W5 | T-JG-03/04 |
| 5 | Read-only knowledge: `/life-events`, `/knowledge/objects`, `/sources`, passages | W5 | T-RT-03 (published only) |
| 6 | Admin: session, sources, objects, review, imports, releases, review-due | W5–W7 | T-SEC-01 route enumeration |
| 7 | `/explanations` with fallback reasons | W7 | T-API-04, T-FB-* |
| 8 | Rate limiting per group; bounded explainer queue | W4 | 429 + `Retry-After` tests |
| 9 | Audit hooks on every admin write | W3–W7 | T-SEC-07 |
| 10 | `/feedback` (P0 endpoint so usability sessions can use it) | W7 (with W07-01) | PII-scrub test |
| 11 | Optional `POST /journeys/preview` (A4), **only if approved** | W14+ | T-API-06 |

**Versioning:** path version `v1`. Breaking changes need a spec PR first (§21.5). The frontend validates responses with Zod (T-API-05).

### 13.2 Database (WS5 + WS2)

| Order | Migration / item | Week |
|---|---|---|
| 1 | PostgreSQL + **pgvector** image pinned by digest; extension enabled | W2 |
| 2 | `knowledge`: source, source_version, source_file, passage | W2 |
| 3 | `knowledge`: knowledge_object (header + JSONB payload), relation, `relation_rule` seed, status triggers, two-person CHECK, immutability trigger, partial unique index (one published per id) | W2–W3 |
| 4 | `knowledge`: release, release_item | W3 |
| 5 | `app`: staff_user, staff_session, config | W3 |
| 6 | `audit`: audit_log (append-only, hash chain) | W3 |
| 7 | `retrieval`: passage_embedding (per `index_version`), `tsvector` | W5 |
| 8 | `app`: journey_session, feedback, coverage_gap | W6–W8 |
| 9 | Indexes per DATABASE_SCHEMA §4 queries, verified with `EXPLAIN` on seed data | W6 |

One Alembic migration per PR; nightly `pg_dump` + source-file volume from staging onward (W8).

### 13.3 Security (WS5)

| Order | Control | Week | Test |
|---|---|---|---|
| 1 | Secrets out of code (`.env`, CI secrets), gitleaks | W1–W2 | CI |
| 2 | Local-only runtime: offline Compose profile (internal networks), model path resolver + checksum, offline env vars, lint for Hub IDs / AI SDKs | W2–W3 | **T-OFF-01…05** |
| 3 | Argon2id, server-side sessions, CSRF, lockout, first-admin CLI | W3 | T-SEC-03/04/05 |
| 4 | Permission decorators; two-person rule in service + DB | W3–W4 | T-SEC-01/02, T-KG-04 |
| 5 | Audit hash chain + verification job | W3 | T-SEC-07 |
| 6 | Rate limits | W4 | API tests |
| 7 | Log hygiene (allow-listed fields) | W5–W7 | T-SEC-06 |
| 8 | HTTPS (per T8), headers, **CSP `default-src 'self'`** unchanged | W5 | T-SEC-08; CSP-violation E2E |
| 9 | Upload validation, injection/foreign-URL scanner | W4 | T-SEC-09 |
| 10 | Backups off the VM (per T9) + restore drill | W8, W19 | Drill record |
| 11 | Container hardening; **egress blocked on every runtime container** | W11 | T-OFF-01 on staging |
| 12 | ZAP baseline, OWASP Top 10 review, dependency and image scans | W17 | T-SEC-10/11 |
| 13 | Manual offline run on the target VM | W19 | T-OFF-06 |

---

## 14. Testing strategy (continuous)

| Category | Begins | What | Gate / criterion | Owner |
|---|---|---|---|---|
| Unit (backend) | W2 | Services, validator, Condition evaluator | Green on every push | Module owner |
| Unit (frontend) | W3 | Components (Vitest + RTL) | Green on every push | WS1 |
| Integration | W3 | API + real PostgreSQL in CI | Green before merge | WS2/WS5 |
| API / contract | W4 | T-API-01, 03, 04, **05** (Zod fixtures) | Merge-blocking | WS6 + WS2 |
| Database | W2 | Triggers, two-person CHECK, immutability, unique published, releases (T-KG-02/04/05/06/07) | Merge-blocking | WS5 |
| Knowledge integrity | W2 | Schema + G1–G9 on YAML and release candidates (T-KG-01/03/08) | Content PRs and release activation blocked on failure | WS2 + WS4 |
| Journey | W4 | Golden journeys, exhaustive enumeration, determinism, citations, checklist, no ML imports (T-JG-01…07) | Merge-blocking | WS6 + WS2 |
| ML evaluation | W3 | T-CL-01…10 | No drop beyond tolerance; unsafe-accept ≤ 3% | WS3 |
| Retrieval evaluation | W6 (slice); W13 (all) | T-RT-01…07 per corpus | Baseline − 3 points; false-sufficient ≤ 10% | WS3 |
| LLM validation | W7 | T-GR-05 (known-bad outputs), validator rules V1–V7 | 100% of known-bad blocked | WS3 |
| Grounding review | W8 (slice, template); W13–W15 (study) | T-GR-02: two raters, sentence level, κ | ADR-0008 gate for the LLM | WS3 + WS6 |
| E2E | W7 | Per life event + fallback scenarios, desktop + 360 px, strict CSP | Merge to `main` | WS6 |
| Accessibility | W3 | axe on every state (T-A11Y-01); keyboard/NVDA/zoom/targets (T-A11Y-02…06) | No serious/critical | WS6 + WS1 |
| Reduced motion | W5 | T-MO-01…03; T-UX-03 | Merge-blocking | WS1 |
| Mobile / performance | W5 (budget); W14 (staging load); W17 (real phone) | Bundle, latency, frames (T-PERF-UI-01); TESTING_STRATEGY §14 API targets | C7 budgets | WS1 + WS5 |
| Security | W3 | T-SEC-01…11 | P0 findings fixed before Gate 7 | WS5 |
| **Offline / local-only** | **W2** | T-OFF-01…05 every merge; T-OFF-06 manual (W19) | Any outbound attempt = defect | WS5 + WS6 |
| Deployment | W6 | Clean-checkout deploy to staging each iteration; restore drill | Gate 8 | WS5 |
| Regression | W12 | Consolidated suite; ML regression thresholds | Nightly green | WS6 |
| Usability / comprehension | W8 (pilot), W9–W10 (study), W17 (final) | Task completion, correct next step, comprehension questions, SUS | Findings triaged; no significance claims | WS6 |

---

## 15. Quality gates

A gate is a recorded review: WS6 chairs it, evidence is linked in `docs/DECISIONS.md`, and the result is `PASS` or `FAIL` with actions. Nothing listed under "blocks" starts before the gate passes.

| Gate | When | Required inputs | Pass criteria | Sign-off | Blocks |
|---|---|---|---|---|---|
| **G0 Approval complete** | Before W1 | Baseline, reports, ADRs | Approvals given | Team + mentor | Everything. Status: `PASSED` (stated); record in W01-01. |
| **G1 Production skeleton healthy** | End W2 | Repo, CI, Compose, migration v1 | Clean checkout → `docker compose up` works on ≥ 5/6 laptops (fallback documented for any other); CI green; `/healthz`, `/readyz`; **offline profile boots** (T-OFF-01 skeleton) | WS5 + WS6 | Integration work, staging |
| **G2 Knowledge schema + validator stable** | End W2 | Pydantic models, `ks validate`, G1–G9 | All KNOWLEDGE_MODEL examples validate; every negative fixture rejected (T-KG-01/03); JSON Schema published for editors | WS2 + WS4 | YAML drafting (W3) |
| **G3 Consumer legal release ready** | End W6 | Reviewed drafts, golden journeys | Release 1 active; G1–G9 green; every object reviewed by a non-author with checklist; no `verify:` flags; review #2 sign-off; golden journeys pass | WS4 lead + reviewer #2 | Real-content E2E; slice DoD |
| **G4 First vertical slice complete** (= report M2) | End W8 | Slice software + release 1 | TESTING_STRATEGY §15 items 1–16 + baseline §10.5 + T-OFF-01…05; pilot usability done | WS6 + all leads | Life events 2–5 releases (not their research); Tier-B motion |
| **G5 All five non-AI workflows complete** (= report M3) | End W12 | Releases 1–5 | Each life event: reviewed release, golden journeys, E2E incl. reviewed summaries + citations, urgent cues (cyber, police), offline E2E | WS6 + WS4 | Retrieval evaluation for all corpora; Month-4 advanced UX |
| **G6 RAG + optional local LLM validated** (= report M4) | End W16 | Query sets ×5, grounding study | T-RT per corpus ≥ thresholds; false-sufficient ≤ 10%; template explanations grounded (two raters); **LLM enabled only if** ADR-0008 gate met, otherwise recorded as off | WS3 + WS6 (+ mentor informed) | Feature freeze; hardening |
| **G7 Hardening complete** | End W18 | Test reports | No open P0 security finding; axe clean; NVDA/keyboard recorded; real-phone budgets met; final usability triaged; motion frozen | WS5 + WS1 + WS6 | Final deployment |
| **G8 Deployment validated** | End W19 | RC build, deployment guide | Clean deploy on the target VM from the guide; T-OFF-06 manual offline run passes; restore drill passes; content release frozen | WS5 + WS6 | Demo and submission |
| **G9 Final demo / submission ready** (= report M5) | W20 | All artifacts | §24 checklist complete; two full demo rehearsals incl. offline | Whole team; mentor review | — |

---

## 16. Critical path

```
G0 ─> W01 decisions/specs sync ─> W02 schema+validator (G2) ─> W03–W04 consumer drafts ─> W04–W05 review #1/#2
                                                                                               │
                                                        W05 releases tooling (E1-8) ───────────┤
                                                                                               v
                                                                                  W06 RELEASE 1 (G3)
                                                                                               │
          W03–W05 engine on fixtures ─────────────> W05–W07 engine on release 1 ──────────────┤
          W03–W05 UI on fixtures ─────────────────> W06–W08 slice UI on release 1 ────────────┤
          W04–W06 classifier/retrieval/template ──────────────────────────────────────────────┤
                                                                                               v
                                                                                  W08 SLICE DONE (G4, M2)
                                                                                               │
   LE2 src W5 > drafts W6–7 > review W8 > REL2 W9 ─┐                                            │
   LE3 src W6 > drafts W7–8 > review W9 > REL3 W10 ├─> W12 FIVE NON-AI WORKFLOWS (G5, M3) ◄────┘
   LE4 src W7 > drafts W8–9 > review W10> REL4 W11 │
   LE5 src W8 > drafts W9–10> review W11> REL5 W12 ┘
                                                    │
                          W13 query sets+retrieval eval x5 ─> W14–15 grounding study ─> W16 G6 (M4)
                                                    │
                                   W17 security/usability/a11y ─> W18 G7 ─> W19 deploy G8 ─> W20 G9 (M5)
```

**The true critical path is the legal chain:** sources → drafts → two reviews → release, for every life event. Any week lost there moves G3, G4 and G5 one-for-one.

**Engineering slack:**

- the engine, API and UI are built on fixtures from W3 and only need real content from W6;
- the admin console has slack until W7, because YAML import covers content entry;
- the LLM is **off** the critical path (P1, optional);
- advanced UX is off the critical path.

**Slip triggers (raise with the mentor immediately):**

- slice drafts not validating by end of W4;
- release 1 not active by end of W6;
- fewer than two additional life events in review by W10.

**No circular dependencies:** every task in §26 depends only on tasks with a lower week number or on the same week's earlier tasks. WS6 checks this when seeding the board.

---

## 17. Parallel work

| Lane | Can run in parallel from | Depends on | Must not wait for |
|---|---|---|---|
| **Legal** source research | W1 | — | Any code |
| **Legal** YAML drafting | W3 | G2 (validator) | Console (YAML import instead) |
| **Legal** review | W4 | Drafts + reviewer role (import tool + auth W3–W4; review may start on PRs before the console) | Admin UI (E7-4 arrives W7) |
| **Engineering** schema, validator, migrations | W1–W2 | G0 | Content |
| **Engineering** API + engine | W3 | G2 | Release 1 (use fixtures until W6) |
| **Engineering** CI, Compose, offline profile | W1 | Repo | — |
| **ML** dataset v2 writing | W2 | Data-writing guide (W01-09) | Anything else |
| **ML** classifier packaging, model loader | W3 | Registry (W01-10) | API |
| **ML** retrieval | W5–W6 | Release tooling + chunker | LLM |
| **UX** wireframes, tokens, motion module | W1–W2 | — | API |
| **UX** components | W3 | Fixtures (contract draft) | Real content |
| **UX** comprehension study | W8–W10 | Slice UI | — |
| **QA** test plan, harness, golden format | W1–W3 | — | Features |
| **QA** E2E | W7 | Staging | — |

---

## 18. Risk register

| # | Risk | Trigger | Impact | Mitigation | Fallback | Owner |
|---|---|---|---|---|---|---|
| R1 | Legal content delays | Slip triggers in §16 | G3/G4/G5 move; M3 at risk | Author pairs; twice-weekly review sessions; slice template reviewed before events 2–5 | Reduce life events 4–5 to the minimum journey (fewer optional steps), never unreviewed content; raise with the mentor | WS4 |
| R2 | Legal correctness error published | Review #2 or user finds an error | Citizen misled | Two-person rule + review #2; citations; last reviewed shown; fast re-release | Withdraw object → re-release previous; coverage-gap fallback | WS4 |
| R3 | Model hallucination or error in explanations | Grounding study finds unsupported or wrong-party sentences | Misleading explanation | Reviewed summary always first; validator; LLM off by default | LLM stays off; template explainer only | WS3 |
| R4 | Classifier weaker on real phrasing | T-CL on the non-author test set or T-CL-10 drops | Wrong life event proposed | Mandatory confirmation; options on out-of-scope; dataset v2 from ≥ 4 authors | Manual life-event picker (`GET /life-events`) always available | WS3 |
| R5 | Deployment unknowns (server, RAM) | D9 details not known by W5 | Staging and LLM blocked | Ask in W1; laptop staging via the same Compose file | 8 GB VM without LLM; demo from laptop with the same build | WS5 |
| R6 | Docker/WSL2 fails on Windows laptops | W01-04 finds a failing laptop | Member cannot run the stack | Verify in W1; document fixes | Native PostgreSQL + pgvector build, or remote dev on a teammate's Compose host | WS5 |
| R7 | React Flow accessibility | axe or keyboard test fails on the map | Inaccessible view | List primary; map secondary with labels, focus styles, skip link | Drop the map (list/timeline covers everything) | WS1 |
| R8 | Mobile performance | Budget or latency test fails on the 6× profile or the real phone | Slow citizen experience | Budgets in CI; lazy modules; no JS entrance motion | Disable M1 sequences; keep M0; reduce motion to instant | WS1 |
| R9 | CSP breaks a library | CSP-violation E2E fails | Feature blocked | Ban `popLayout`/`AnimateView`; test every dependency update | Remove the feature; nonce only by explicit decision; never `'unsafe-inline'` | WS5 |
| R10 | Hidden runtime network dependency | T-OFF test records an outbound attempt | Local-only violated | Local paths, offline env, egress-blocked networks, lint | Treat as a defect; fix before merge; never add an endpoint | WS5 + WS3 |
| R11 | Team skill gaps (FastAPI, React, motion, legal reading) | Tasks overrun; reviews shallow | Delays or defects | Pairing (report §24 supporting owners); module READMEs; examples in fixtures | Re-balance tasks with the mentor (report §24 allows it) | WS6 |
| R12 | Scope creep (extra visuals, features, life events) | Work not in §26 appears | Core slips | Backlog priority rules; §19 list; motion only via approved classes | Cut per §20.9 order | WS6 |
| R13 | Source currency (amendments, rules change limits) | Newer rule found; review due | Outdated content | `SUPERSEDES`/`amended_by`; review dates; stale flags | Withdraw affected objects; show "under review" fallback | WS4 |
| R14 | Five-month schedule pressure (exams, holidays) | Calendar mapping in W01-07 shows lost weeks | Gates slip | Map the calendar in W1; protect legal-review weeks | Apply §20.9 cut order; never cut the P0 list | WS6 |
| R15 | Approval outcomes not recorded (ASSUMED items) | W01-01 not closed | Rework if assumptions were wrong | Record decisions in W1 | Re-plan the affected tasks in W2 | WS6 |

---

## 19. Do not build yet

| Item | Why excluded | Earliest reconsideration |
|---|---|---|
| Open-ended legal chat or Q&A | Not the product (report §9.1); hallucination risk | Never in this capstone |
| Generated legal routes; AI-generated rights, duties, documents, authorities or timelines | Violates the deterministic legal architecture | Never |
| Generated Hindi explanations | Failed in the sprint; unreviewed | Hindi only from human-translated reviewed summaries (P2) |
| Gamification, full Learning Mode, lessons, quizzes | Future scope (report §11.3, §29) | After the capstone |
| Canvas / WebGL / WebGPU / 3D in core screens; shaders as decoration; particles | No comprehension case; measured cost | Core screens: never. Advanced Visualization Layer: one approved feature via ADR-0013 (Tier B, after G4); review-only experiments under ADR-0013 requirement 9 |
| Constitution explorer | Future scope (report §11.3, §29) | Review-only concepts only; scheduling it is a scope change for the team and the mentor |
| Worked examples, what-if comparison, GSAP narratives | Stretch; need approval and slack | After G4 with approval (§11.5) |
| Extra infrastructure (microservices, Kubernetes, Neo4j, Qdrant, Redis, OpenSearch/Elasticsearch, MinIO) | Not required; ADRs 0001/0003/0004/0012 | Only if an approved requirement changes |
| State-by-state tenancy coverage | Out of scope (report §27.3) | One stated jurisdiction only |
| Government runtime integrations or portal calls | Out of scope; local-only runtime | Never at runtime (links only) |
| Third-party AI APIs of any kind | Non-negotiable local-only rule | Never |
| Runtime model downloads; Hub-name loading | Local-only rule; measured defect | Never |
| Citizen accounts, saved journeys (FR18), voice (FR20), Hindi UI | Extended (P2) | Only after G5, if P0 green |
| Fine-tuning a generative model | No dataset or evaluation capacity | Not planned |

---

## 20. Contingency plans

| # | Situation | Fallback | Remains in MVP | Deferred | Never compromised |
|---|---|---|---|---|---|
| 1 | LLM validation fails (G6) | LLM stays **off**; ADR-0008 records the result | Reviewed summary + verbatim excerpts + citations + fallbacks | LLM paraphrase (optional P1) | Reviewed text as baseline; no unvalidated generated text |
| 2 | Deployment machine weaker than expected | Profile without the LLM (≥ 4 vCPU / 8 GB); e5-small instead of bge-m3; demo from a laptop running the same Compose build | All P0 | LLM; bge-m3 | Local-only runtime; same build as submitted |
| 3 | Docker unavailable on one laptop | Native PostgreSQL + pgvector setup guide, or develop against a teammate's Compose host on the LAN; CI remains the reference | Everything | — | CI and staging use Docker Compose |
| 4 | React Flow remains inaccessible | Remove the map; list/timeline + SVG overview rail | Full journey via the list | Map view (E6-5) | Accessibility C2/C8 |
| 5 | Classifier degrades on the expanded test set | Keep v1 or the TF-IDF fallback, whichever is better on the new set; lower `accept` threshold → more `clarify`; manual picker prominent | Situation-first flow with confirmation | Classifier upgrades (E3-9) | Explicit citizen confirmation |
| 6 | Retrieval poor on another life event | Step-scope retrieval over reviewed `CITES` links only (no widening); sufficiency stricter → more fallbacks | Reviewed summary + cited passages | Retrieval tuning (E5-7 reranker P2) | Only published, step-linked passages |
| 7 | Legal content review falls behind | Minimum viable journeys for life events 4–5 (core steps only), still fully reviewed; mentor informed at the slip trigger | Five reviewed life events, possibly thinner | Optional steps, extra scenarios | Never publish unreviewed content |
| 8 | Animation hurts mobile performance | Turn off M1 sequences; M0 instant on low-end (reduced-motion path); lazy modules | Core interactive journey (disclosure, marker, decision points) | Advanced sequences | Content parity; budgets |
| 9 | A major feature slips | Cut order: per-event scenes (none planned) → scroll overview → GSAP sequence → explanatory sequence → shared-element transition → map → M0 motion → P1 extras | P0 list (§1.3, backlog P0) | Cut items | Legal correctness, local-only, accessibility, security |

---

## 21. Team operating model

### 21.1 Repository and branches
- **Git hosting:** the team chooses (e.g. a private GitHub repository). Setup is task W01-03; nothing exists yet.
- **Trunk-based:** `main` is protected. Short-lived branches (≤ 3 days) named `ws<n>/<issue>-<slug>`; incomplete work merges behind feature flags.

### 21.2 Pull requests and review
- At least **one approval from outside the author's workstream**.
- **Two approvals** for `journey/`, `knowledge/`, `auth/`, `audit/`, `explain/validate` and `content/`; one of them from the module owner or supporting owner.
- PR template checklist:
  - tests added;
  - contract unchanged or spec updated first;
  - no secrets;
  - no citizen text logged;
  - no Hub model IDs or AI SDKs;
  - docs updated;
  - screenshots for UI, incl. reduced motion.
- Review turnaround: within one working day.

### 21.3 Issues
- The board is seeded from §26.
- Labels: `ws1`–`ws6`, `P0`–`P3`, `verify`, `gate`, `blocked`, `content`, `a11y`, `local-only`.
- An issue is **Ready** only when it meets the Definition of Ready (§21.7).

### 21.4 Documentation
- Each module keeps a `README.md`.
- Docs change in the same PR as behaviour.
- WS6 updates this plan's status columns weekly and adds a dated change note (§21.6).

### 21.5 ADRs and spec changes
- Interface changes need a **spec PR first**: API, knowledge schema, ML service interfaces, motion classes.
- New decisions are recorded as ADRs; the team accepts them at iteration review.
- Changing an accepted ADR requires a new ADR that supersedes it.

### 21.6 Plan change log
- A dated line at the end of this file for every change in scope, schedule or gate.
- Regenerate the PDF with every change log entry.

### 21.7 Definition of Ready (task)
- Acceptance criteria written.
- Dependencies done or mocked with a fixture.
- Owner assigned.
- For content: sources registered.
- For UI: wireframe agreed.

### 21.8 Definition of Done (task)
- Code, tests and docs merged; CI green (incl. T-OFF, axe and the CSP check where relevant).
- Deployed to staging at the iteration end.
- For content: the §9 pipeline is complete up to release.
- For a life event: the Gate-3/4 criteria for that event.

### 21.9 Legal review workflow
- Content review sessions twice weekly.
- A reviewer never reviews their own objects.
- Review #2 sign-off is recorded on the release PR.

### 21.10 Cadence
- **Stand-up:** Mon/Wed/Fri (async acceptable).
- **Integration day:** weekly — clean checkout, `docker compose up`, full E2E incl. offline profile.
- **Status review:** weekly, WS6 updates the board and the plan.
- **Iteration review + mentor demo:** every two weeks, from staging.
- **Retrospective:** every two weeks.

---

## 22. Weekly demo / milestone model

| End of | Demonstrate (from staging once it exists) |
|---|---|
| W2 | Clean checkout boots; DB migrates; `ks validate` rejects a bad YAML and accepts the example; offline profile boots; motion tokens storybook |
| W4 | Consumer drafts validated and imported as drafts; review checklist in use; engine produces a journey from fixture graphs; situation → classification → confirm through the API; question flow UI |
| W6 | **Release 1 active**; journey from real reviewed content; interactive Tier-A journey on staging; retrieval on slice passages |
| W8 | **First vertical slice end to end:** situation → explanation with citations, fallbacks, accessibility evidence, offline run; pilot usability findings |
| W10 | Releases 2–3 working through the same components; comprehension study result and motion decision |
| W12 | **All five non-AI workflows** end to end, incl. urgent cues, offline |
| W14 | Retrieval metrics per corpus; grounding study in progress; advanced interaction (if supported by evidence) |
| W16 | **RAG validated**; LLM decision; full-system test deployment |
| W18 | Hardened system: security, accessibility and real-phone reports |
| W20 | **Release candidate + final demo** (§23) |

---

## 23. Final demonstration story (about 12 minutes)

1. **The problem (1 min).** "I bought a phone online, it stopped working, the seller refuses a refund." Contrast: a generic chatbot gives a paragraph with no sources and no process.
2. **Situation understanding (1 min).**
   - Type it in plain words, optionally in Hinglish.
   - Nyayam proposes "Defective product / refund refused" and asks the citizen to confirm.
   - Show that an out-of-scope query (e.g. divorce) gets an honest "not covered yet" with options and legal aid.
3. **Clarification (1 min).** Four or five closed questions, one per screen on a phone.
4. **The legal journey (3 min).**
   - The interactive route: "you are here", step cards and a decision point ("Because you said: online" adds the platform-grievance step).
   - Choose settlement support vs filing and see both options stay open.
   - Change an answer and watch the route update, with a sentence saying why.
5. **Rights, duties, documents, authority, time limit (2 min).** Open a step and show:
   - what to do and why it matters;
   - the documents attached, with the checklist linking back;
   - the authority and its role;
   - the time-limit rule and its starting point.
6. **Citations (1 min).** Tap a citation to see the verbatim Gazette passage, source version and "last reviewed" date.
7. **Explanation (1 min).**
   - "Explain this step" shows the reviewed plain-language summary with verbatim excerpts.
   - If the LLM passed G6: the optional local paraphrase, labelled "computer-generated".
   - Stop the explainer container: the journey still works (fallback).
8. **Trust evidence (2 min):**
   - **Offline:** disconnect the network; the whole flow still runs (local-only).
   - **Reduced motion:** same content, no motion.
   - **Keyboard/screen-reader path.**
   - **Admin:** a reviewer approving someone else's draft, a release with an integrity report, and an audit trail.
9. **Close.** Five life events, reviewed and versioned; AI used only to understand and explain, never to decide the route.

A recorded backup video of the full demo is prepared in W20.

---

## 24. Final submission checklist

| # | Item | Evidence / location | Owner |
|---|---|---|---|
| 1 | Working application (release candidate tag) | Repository tag; staging URL; deployment guide | WS5 |
| 2 | Source code | Repository (backend, frontend, ml, content, deploy, docs) | WS6 |
| 3 | Legal knowledge base | `content/` + DB export of the final release (`release_id`) | WS4 |
| 4 | Source register | Admin export with versions, hashes, review dates | WS4 |
| 5 | ML models | Local model files (or reproducible download script used at build time) + `ml/MODEL_REGISTRY.md` with SHA-256 | WS3 |
| 6 | Evaluation results | T-CL, T-RT, grounding study (κ), comprehension study | WS3 + WS6 |
| 7 | Tests | CI green; test reports for every §14 category | WS6 |
| 8 | Security evidence | T-SEC reports, ZAP baseline, OWASP review, T-OFF results | WS5 |
| 9 | Deployment evidence | G8 record, restore drill, offline run | WS5 |
| 10 | Accessibility evidence | axe reports, NVDA/keyboard recordings, real-phone results | WS1 + WS6 |
| 11 | Documentation | Module READMEs, specs (synced), ADRs (final statuses), DECISIONS, this plan | WS6 |
| 12 | Final report | Explains approved deviations from the proposal wording (dense-primary retrieval; reviewed-text explanation baseline; optional LLM) with evidence | WS6 + all |
| 13 | Presentation and demo | Slides, demo script, backup video | WS6 |
| 14 | Reproducibility | Clean-checkout instructions; pinned lockfiles, image digests, model hashes | WS5 |
| 15 | Known limitations | Coverage, jurisdiction, data authorship, prototype maturity (report §28) | WS6 |

---

## 25. Single source of truth

| Area | Source of truth | Status | Owner | Last approved | Notes |
|---|---|---|---|---|---|
| Scope | `KanoonSetu_Capstone_Report.md` §11, §27; [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) §2 | Approved | WS6 | 18 Sep 2026 (report); baseline approved per team lead | Report not edited; the final report explains deviations |
| Architecture | [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md), ADR-0001/0003/0004/0009/0012, this plan §4 | Approved; ADR statuses to record (W01-01) | WS2 + WS5 | Stated by team lead | — |
| Frontend | Baseline §3; ADR-0002 (**to be revised:** JS/JSX, Tailwind, Framer Motion, GSAP lazy, React Flow secondary + accessible) | Approved; spec sync W01-02 | WS1 | Stated by team lead | TypeScript references remain in older docs until W01-02 |
| Backend | TECHNICAL_SPECIFICATION §4–§6, [API_SPECIFICATION.md](API_SPECIFICATION.md) | Approved | WS2 | Stated | A1–A3 additions per baseline §9 (T7, `ASSUMED`) |
| Database | [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [DATABASE_DECISION.md](DATABASE_DECISION.md), ADR-0003 | Approved | WS5 | Stated | PostgreSQL + pgvector only |
| Knowledge model | [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md), ADR-0004/0005/0011 | Approved | WS4 + WS2 | Stated | D-1 `why_it_matters` (T3, `ASSUMED`); review #2 added by this plan (§9) |
| ML | ADR-0006, [ml/README.md](../ml/README.md), [ml/MODEL_REGISTRY.md](../ml/MODEL_REGISTRY.md) | Approved | WS3 | Stated | Registry to include SHA-256 and path of every product file |
| Retrieval | [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §3–§7, ADR-0007, [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md) | Approved | WS3 | Stated | Dense-primary replaces the report's "hybrid" wording |
| Explanation | ADR-0008, RAG_SPECIFICATION §8–§11 | Approved | WS3 | Stated (D5) | Reviewed baseline; LLM optional, gated |
| Local-only | Baseline §12A; `evidence/local-only-runtime/` | Approved, non-negotiable | WS5 + WS3 | 24 Sep 2026 | Exceptions X1/X2 need T8/T9 |
| UX | [INTERACTIVE_UX_FEASIBILITY_REPORT.md](INTERACTIVE_UX_FEASIBILITY_REPORT.md) §13–§15; baseline §4–§6; this plan §11–§12 | Approved (GO WITH CONSTRAINTS) | WS1 | Stated | Tier-B elements still need specific approval (M4) |
| Security | [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) | Approved | WS5 | Stated | Egress rule extended to every container (baseline §12A L2) |
| Testing | [TESTING_STRATEGY.md](TESTING_STRATEGY.md) + baseline §10, §12A.6 | Approved | WS6 | Stated | T-API-02 replaced by T-API-05 |
| Deployment | ADR-0012, TECHNICAL_SPECIFICATION §14 | Approved; server details open (D9) | WS5 | Stated | T8 certificates, T9 backups open |
| Schedule | This plan §6–§7, §26 (maps onto report §23 M1–M5) | Current | WS6 | 24 Sep 2026 (this plan) | 90-day plan is historical |
| Workstreams | [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md) | Approved (D10) | WS6 | Stated | — |

### 25.1 Reconciliation notes (contradictions and open items found while writing this plan)

None of these make implementation impossible. Each is assigned to a Week-1 task.

| # | Finding | Resolution in this plan | Task |
|---|---|---|---|
| N1 | Approvals are stated, but ADRs and specs still read *Proposed — awaiting approval* | Treat as approved; record them in `docs/DECISIONS.md` and let the team update ADR statuses | W01-01 |
| N2 | TypeScript references remain in ADR-0001 (consequences), ADR-0002, TECHNICAL_SPECIFICATION §4/§11, API_SPECIFICATION T-API-02, TESTING_STRATEGY §2, BACKLOG E0-3/E0-4, TEAM_WORKSTREAMS WS1 | This plan is TypeScript-free; the specs are synced per baseline §14 | W01-02 |
| N3 | ADR-0002's `aria-hidden` React Flow approach fails axe (UX report §6.3) | Accessible secondary map (§11.4) | W01-02, W06-05 |
| N4 | The UX report recommended GSAP "not by default"; the approved direction includes GSAP for complex sequences | Reconciled: GSAP is in the stack, lazy-loaded, restricted to `src/motion/sequences/`, used only by approved complex sequences | §11.7 |
| N5 | Outcomes of T2–T7 (baseline) not written down | Plan uses the recommended options, marked `ASSUMED` | W01-01 |
| N6 | D9 server details, T8 (certificates) and T9 (backup destination) not recorded | Needed before staging (W5); laptop staging fallback | W01-01, W05-06 |
| N7 | Report timeline Months 1–2 are "requirements/design"; that work is done | Keep milestone dates M1–M5; use the weeks for foundation and the slice (§2) | — |
| N8 | Report wording: hybrid retrieval (M7, §16.4) and an LLM "rewriting" explanations (§16.1) differ from approved D4/D5 | Report not edited; the final report explains the evidence-based changes | W20-01 |
| N9 | The requested pipeline has "legal review #1 and #2"; KNOWLEDGE_MODEL enforces one reviewer ≠ author | Review #2 added as a release-level independent check (not a DB rule); record in DECISIONS | W01-01 |
| N10 | FIRST_VERTICAL_SLICE shows step 2 as both "done" and "omitted" when the seller was already contacted | `already_done` state (T2, `ASSUMED`) | W01-01, W05-03 |
| N11 | BACKLOG marks the React Flow view P0, while the UX constraint makes it secondary | Keep it P0-secondary; first item cut if inaccessible (§20.4) | — |
| N12 | Calendar dates, exams and holidays unknown | WS6 maps weeks to dates; legal-review weeks are protected | W01-07 |

---

## 26. Live execution checklist (board seed)

**Format.**

- ID `Wnn-mm` = week *nn*, task *mm*. **Dependencies point only to earlier IDs** (or to an external decision in *italics*).
- Estimates follow the backlog (S ≤ 1 day, M 2–3 days, L 4–5 days, one person).
- "Ref" = backlog ID or spec section.
- Tick `[x]` when the done condition is met and the evidence is linked in the issue.

### Month 1 — Foundation

| ☐ | ID | Task | WS | Depends | Done when | Est | Ref |
|---|---|---|---|---|---|---|---|
| [ ] | W01-01 | Record approval outcomes (D1–D10, T1–T9, M4, review #2) in `docs/DECISIONS.md`; team updates ADR statuses | WS6 | *G0* | Every §25 row has a recorded outcome; ADR statuses match | S | §25.1 N1/N5/N6/N9 |
| [ ] | W01-02 | Spec sync per baseline §14: remove TypeScript; React Flow accessible approach; local-only rules into SECURITY/TECH/TESTING/BACKLOG/ADR-0009/0012 | WS6 + owners | W01-01 | PRs merged; no TypeScript left in implementation docs | M | N2/N3 |
| [ ] | W01-03 | Create repository: `git init`, monorepo layout, hosting, protected `main`, PR template, CODEOWNERS, labels | WS6 | *G0* | Clone + README boots the docs; `main` protected | S | E0-1 |
| [ ] | W01-04 | Verify Docker Desktop + WSL2 on all six laptops; document fixes and fallback | WS5 | — | 6/6 status table | S | E0-5 |
| [ ] | W01-05 | Backend skeleton: FastAPI, uv, ruff, mypy, pytest, import-linter (journey ⟂ ML) | WS2 | W01-03 | Tests green; contract A1 enforced | M | E0-2 |
| [ ] | W01-06 | Frontend skeleton: Vite, React, **JSX**, Tailwind, React Router, ESLint (react-hooks, jsx-a11y), Vitest, Playwright; headless library chosen (T6) | WS1 | W01-03 | Build, lint and test green | M | E0-3 (revised) |
| [ ] | W01-07 | Test plan, DoD checklist, board seeded from §26, calendar mapping, ethics-approval check for studies | WS6 | W01-03 | Board live; weeks mapped to dates | S | E9-1 |
| [ ] | W01-08 | Consumer source register: CPA 2019 Gazette, operative pecuniary-jurisdiction rules, E-Commerce Rules 2020, NCH pages (version, date, review date, hash) | WS4 | — | Entries recorded, files hashed | M | E2-1 |
| [ ] | W01-09 | Freeze classifier dataset v1 + card; write the v2 data-writing guide | WS3 | — | Card and guide merged | S | E3-1 |
| [ ] | W01-10 | Model registry: every product file with revision, SHA-256, re-checked licence, expected local path | WS3 + WS5 | — | e5-small, bge-m3, TF-IDF artifact, Qwen3-1.7B GGUF complete | S | E0-8 |
| [ ] | W01-11 | Phone-first wireframes: input, decision, questions, journey rail + step card, decision point, checklist, explanation, citation | WS1 | — | Reviewed by WS4 and WS6 | M | §11.3 |
| [ ] | W02-01 | Compose: PostgreSQL + pgvector (digest-pinned), API, frontend; profiles `default`, `explainer`, `offline` | WS5 | W01-04, W01-05 | `docker compose up` from a clean checkout | M | E0-6 |
| [ ] | W02-02 | CI: ESLint, ruff, mypy, unit, integration (Postgres service), gitleaks, pip-audit, npm audit, bundle report | WS5 | W01-05, W01-06 | CI green on `main` | M | E0-4 (revised) |
| [ ] | W02-03 | Pydantic models: 9 object types, relations, Condition expressions | WS2 | W01-05 | All KNOWLEDGE_MODEL examples validate | M | E1-1 |
| [ ] | W02-04 | Alembic migration v1 (knowledge/app/audit schemas, triggers, `relation_rule` seed) | WS5 | W02-03 | Up/down on CI; T-KG-02/04/05 | L | E1-2 |
| [ ] | W02-05 | YAML format + `ks validate` + JSON Schema for editor autocompletion | WS2 | W02-03 | Negative fixtures rejected with field + rule | M | E1-4 |
| [ ] | W02-06 | Graph integrity rules G1–G9 as pure functions + fixtures | WS2 | W02-03 | T-KG-03 | M | E1-5 |
| [ ] | W02-07 | Offline profile smoke: every network internal; in-network runner hits `/healthz` | WS5 | W02-01 | T-OFF-01 (skeleton) | S | §12A |
| [ ] | W02-08 | Design tokens + motion module (`src/motion/`, tokens, reduced-motion hook + toggle, lint: motion/GSAP import restriction, `popLayout` ban) | WS1 | W01-06 | Merged with tests | M | §11.2 |
| [ ] | W02-09 | Research every slice [VERIFY] item (one issue each) | WS4 | W01-08 | Each item has an official source or is escalated | L | E2-2 |
| [ ] | W02-10 | Start dataset v2 (≥ 4 authors; separate test authors) | WS3 + all | W01-09 | First 300 rows | L | E3-2 |
| [ ] | W02-11 | Golden-journey format + scenario template (H4) | WS6 + WS4 | W02-05 | Template merged | S | T-JG-01 |
| [ ] | W02-12 | **Gate 1 + Gate 2 review** | WS6 | W02-01…W02-07 | PASS recorded in DECISIONS | S | §15 |
| [ ] | W03-01 | Repository layer (SQLAlchemy 2.0) for objects, relations, sources, passages, releases | WS2 | W02-04 | Integration tests green | L | E1-3 |
| [ ] | W03-02 | YAML → DB draft import (`ks import`, `based_on_version` guard) | WS2 | W03-01, W02-05 | Drafts appear in DB; guard tested | M | E1-6 |
| [ ] | W03-03 | Condition evaluator (3-valued) + property tests | WS2 | W02-03 | T-JG-05 | M | E4-1 |
| [ ] | W03-04 | Staff auth: Argon2id, server sessions, CSRF, lockout, first-admin CLI | WS5 | W02-04 | T-SEC-03/04/05 | M | E8-1 |
| [ ] | W03-05 | Audit log with hash chain + verification job | WS5 | W02-04 | T-SEC-07 | M | E8-4 |
| [ ] | W03-06 | Consumer YAML drafts (life event, questions, steps, rights, duties, documents, authorities, timelines, conditions) | WS4 | W02-05, W02-09 | Validate in CI; open facts carry `verify:` | L | E2-3 |
| [ ] | W03-07 | Model path resolver: SHA-256 check, offline env vars, fail fast; no Hub names | WS3 | W01-10 | T-OFF-03; T-OFF-05 lint | M | §12A L1 |
| [ ] | W03-08 | Classifier package: e5-small + LR, TF-IDF fallback, versioning | WS3 | W03-07 | Sprint metrics reproduced | M | E3-3 |
| [ ] | W03-09 | ML service interfaces `classify` / `search` / `explain` (H3) | WS3 + WS2 | W02-03 | Interface doc merged | S | §5 |
| [ ] | W03-10 | UI on fixtures: situation input, decision screens, first-use disclaimer | WS1 | W02-08, W01-11 | Component tests + axe | M | E6-1/2/8 |
| [ ] | W03-11 | Slice API contract draft incl. A1–A3 + journey JSON fixtures | WS2 + WS1 | W02-03 | Fixtures committed | S | Baseline §9 |
| [ ] | W03-12 | PII scrubber + synthetic PII test set | WS3 + WS5 | W01-05 | Recall on the synthetic set recorded | M | E3-7 |
| [ ] | W04-01 | Lifecycle: transitions, two-person rule, immutability | WS2 | W03-01 | T-KG-04/05/06 | M | E1-7 |
| [ ] | W04-02 | Source upload, SHA-256, text extraction | WS2 | W03-01 | Hashed files; draft passages | M | E1-10 |
| [ ] | W04-03 | Section-aware chunker | WS3 | W04-02 | CPA 2019 → 182 passages reproduced | M | E1-11 |
| [ ] | W04-04 | Injection / foreign-URL scanner at ingestion | WS5 | W04-02 | T-SEC-09 fixtures | S | E1-12 |
| [ ] | W04-05 | Journey builder on fixture graphs (ordering, decision points, `may_apply`, A2/A3) | WS2 | W03-03 | Fixture goldens pass | L | E4-3 |
| [ ] | W04-06 | Review #1 round of consumer drafts (checklist §7.3) | WS4 + all | W03-06, W03-02 | Every draft reviewed; findings are issues | M | E2-4 |
| [ ] | W04-07 | Golden journeys S1–S6 | WS4 + WS6 | W03-06, W02-11 | Signed by WS4 | M | E2-5 |
| [ ] | W04-08 | Exhaustive enumeration harness | WS6 | W04-05 | T-JG-02 on fixtures | M | E4-6 |
| [ ] | W04-09 | `/situations` + `/confirm` with classifier and policy; out-of-scope returns options | WS3 + WS2 | W03-08, W03-09 | T-FB-01/02; T-CL-07 | M | E3-4/5 |
| [ ] | W04-10 | Question flow UI + journey list skeleton (fixtures) | WS1 | W03-10, W03-11 | Component tests | M | E6-3 |
| [ ] | W04-11 | Contract tests T-API-01 + T-API-05 (Zod fixtures) | WS6 + WS2 | W03-11 | In CI | M | E9-2 |
| [ ] | W04-12 | Rate limiting + bounded explainer queue | WS5 | W01-05 | 429 tests | M | E8-3 |
| [ ] | W04-13 | **Freeze slice API contract (H2)** | WS2 + WS1 | W04-09, W04-11 | Spec PR merged | S | §5 |

### Month 2 — First vertical slice

| ☐ | ID | Task | WS | Depends | Done when | Est | Ref |
|---|---|---|---|---|---|---|---|
| [ ] | W05-01 | Releases: preview (G1–G9), activate, roll back | WS2 | W04-01, W02-06 | T-KG-07 | M | E1-8 |
| [ ] | W05-02 | In-memory graph loader per active release | WS2 | W05-01 | Cached by `release_id` | M | E4-2 |
| [ ] | W05-03 | Aggregation (rights, duties, documents, authorities, timelines, citations) + A1–A3 + checklist | WS2 | W05-02, W04-05 | T-JG-04/06 | M | E4-4/5 |
| [ ] | W05-04 | Review #2 + fixes → consumer content approved | WS4 + reviewers | W04-06 | No `verify:` flags; approvals stored | M | E2-4 |
| [ ] | W05-05 | Index build job at release activation | WS3 | W05-01, W04-03 | `index_version` recorded | M | E5-1 |
| [ ] | W05-06 | Staging VM + reverse proxy + TLS (per T8) | WS5 | W02-01, *D9*, *T8* | Staging URL live (**BLOCKED** until D9/T8 known; laptop staging fallback) | M | E0-7 |
| [ ] | W05-07 | Security headers + CSP `default-src 'self'` | WS5 | W02-01 | T-SEC-08; CSP-violation E2E | S | E8-5 |
| [ ] | W05-08 | Tier-A journey UI on fixtures: rail, "you are here", step cards, decision point, M0 | WS1 | W04-10, W02-08 | T-UX-03, T-MO-01 on fixtures | L | E6-4 |
| [ ] | W05-09 | Life event 2 (salary) source research | WS4 | W04-06 | Sources registered | M | E2-6 |
| [ ] | W05-10 | E2E harness skeleton; T-KG suite complete | WS6 | W02-02 | Runs in CI | M | §14 |
| [ ] | W05-11 | Admin endpoints: sources, objects, review, imports, releases, review-due | WS2 | W04-01, W03-04 | T-SEC-01 route enumeration | M | API §8 |
| [ ] | W06-01 | **Publish release 1 (consumer) → Gate 3** | WS4 | W05-04, W05-01 | G3 criteria met | S | §15 |
| [ ] | W06-02 | Retrieval service: dense + graph cross-check + release filter + exact-reference keyword | WS3 | W05-05 | T-RT-03/04 | M | E5-2/3 |
| [ ] | W06-03 | Sufficiency threshold + unanswerable set for the slice | WS3 + WS4 | W06-02 | T-RT-05 (slice) | M | E5-4/5 |
| [ ] | W06-04 | Reviewed-template explainer + validator library | WS3 + WS2 | W06-02 | T-GR-01/05 | M | E5-8/9 |
| [ ] | W06-05 | Secondary React Flow map: lazy, node labels, focus styles, skip link, no `aria-hidden` wrapper | WS1 | W05-08 | axe clean (no `aria-hidden-focus`) | L | E6-5; N3 |
| [ ] | W06-06 | Checklist UI + citation dialog | WS1 | W05-08 | T-UX-04 | M | E6-6 |
| [ ] | W06-07 | Admin console: login, source register, object editor | WS1 | W05-11, W03-04 | Admin E2E flows | L | E7-1/2/3 |
| [ ] | W06-08 | Staging deploy incl. offline profile | WS5 | W05-06, W02-07 | T-OFF-01 on staging | M | §12A |
| [ ] | W06-09 | Journey tests on release 1 (T-JG-01…07) | WS6 + WS2 | W06-01, W05-03 | All pass | M | §14 |
| [ ] | W06-10 | Life event 2 drafts; life event 3 (tenant) sources + jurisdiction decision | WS4 | W05-09 | Drafts validate; jurisdiction recorded | L | E2-6/7 |
| [ ] | W07-01 | `/explanations` orchestration, fallback reasons, gap logging; `/feedback` endpoint | WS2 | W06-04 | T-API-04; T-FB-03…07 | M | E5-10 |
| [ ] | W07-02 | Explanation panel UI (reviewed summary first, excerpts, citation chips) | WS1 | W07-01 | Component + E2E | M | E6-7 |
| [ ] | W07-03 | Admin review screen, release preview/activate, review-due; stale detection | WS1 + WS2 | W06-07 | T-KG-08; admin E2E | M | E7-4/5/6, E1-9 |
| [ ] | W07-04 | Slice E2E + axe + fallback tests on staging under strict CSP | WS6 | W06-08, W07-02 | Green | M | E9-3/4 |
| [ ] | W07-05 | Security tests T-SEC-01…09 | WS5 | W06-08 | Pass | M | §13.3 |
| [ ] | W07-06 | (P1) LLM explainer container: `llama-server -m <local GGUF>`, prompt v2, internal network, flag off | WS3 + WS5 | W06-04, W06-08 | Starts offline; T-OFF-02 | L | E5-11 |
| [ ] | W07-07 | Embedding model decision on staging (e5-small vs bge-m3) | WS3 | W06-08 | Recorded in DECISIONS | S | E5-6 |
| [ ] | W07-08 | Life event 2 → review; life event 3 drafts; life event 4 (cyber) sources + urgent-cue draft | WS4 | W06-10 | Per §9.4 | L | E2-6/7/8 |
| [ ] | W07-09 | Log hygiene (allow-listed fields) | WS5 | W03-04 | T-SEC-06 | S | E8-6 |
| [ ] | W08-01 | Slice UX/a11y/motion pass (T-UX-01…06, T-MO-01…03, T-A11Y-01…05) + fixes | WS1 + WS6 | W07-04 | All pass | M | §14 |
| [ ] | W08-02 | Pilot usability (≥ 5) + comprehension-study pilot | WS6 | W07-04 | Findings logged | M | E9-5 |
| [ ] | W08-03 | Backups (per T9) + restore drill | WS5 | W06-08 | Drill recorded | S | E8-8 |
| [ ] | W08-04 | LLM benchmark on staging (p50, p95, RAM) | WS3 | W07-06 | Numbers in DECISIONS | S | E5-12 |
| [ ] | W08-05 | Offline E2E T-OFF-01…05 on the slice | WS5 + WS6 | W07-04 | Pass | S | §12A.6 |
| [ ] | W08-06 | Life event 2 review; life event 3 drafts done; life event 4 drafts; life event 5 (police) sources | WS4 | W07-08 | Per §9.4 | L | E2-6…9 |
| [ ] | W08-07 | **DoD evidence pack → Gate 4 (report M2)** | WS6 | W08-01…W08-05 | G4 PASS | S | §15 |

### Month 3 — Five non-AI workflows

| ☐ | ID | Task | WS | Depends | Done when | Est | Ref |
|---|---|---|---|---|---|---|---|
| [ ] | W09-01 | Release 2 (salary) + golden journeys + E2E | WS4 + WS6 | W08-06, W08-07 | Release checks pass | M | E2-6 |
| [ ] | W09-02 | Comprehension study main run (conditions A–D) | WS6 + WS1 | W08-02 | Sessions complete | M | §11.8 |
| [ ] | W09-03 | Classifier v2: retrain; evaluate on the non-author test set | WS3 | W02-10, W08-07 | T-CL-01…09 recorded | M | E3-2 |
| [ ] | W09-04 | Query sets for life events 1–2 | WS4 + WS3 | W09-01 | Files frozen | M | E5-5 |
| [ ] | W09-05 | Life event 3 review; life event 4 drafts done; life event 5 drafts | WS4 | W08-06 | Per §9.4 | L | E2-7…9 |
| [ ] | W09-06 | Verify life event 2 renders through unchanged components | WS1 | W09-01 | T-UX-01; no per-event code | S | C9 |
| [ ] | W10-01 | Release 3 (tenant, one stated jurisdiction) + golden journeys + E2E | WS4 + WS6 | W09-05 | Release checks pass | M | E2-7 |
| [ ] | W10-02 | Comprehension analysis → motion decision (keep or drop M1) | WS6 + WS1 | W09-02 | Report + DECISIONS entry | S | §11.8 |
| [ ] | W10-03 | Reviewed urgent-cue rules for cyber and police | WS4 + WS3 | W08-06 | Deterministic tests | M | E3-6 |
| [ ] | W10-04 | Life event 4 review; life event 5 drafts done | WS4 | W09-05 | Per §9.4 | L | E2-8/9 |
| [ ] | W10-05 | Deploy classifier v2 if not worse than v1 on the new test set | WS3 | W09-03 | `classifier_version` bumped | S | §10 |
| [ ] | W11-01 | Release 4 (cyber) + urgent cues + golden journeys + E2E | WS4 + WS6 | W10-04, W10-03 | Release checks pass | M | E2-8 |
| [ ] | W11-02 | Life event 5 review | WS4 | W10-04 | Done | M | E2-9 |
| [ ] | W11-03 | Container hardening; egress blocked on every runtime container | WS5 | W06-08 | T-OFF-01 on staging, all networks internal | M | E8-7 |
| [ ] | W11-04 | Real-user evaluation set (consented, scrubbed) | WS3 + WS6 | W09-02 | T-CL-10 reported | M | E3-8 |
| [ ] | W11-05 | Admin P1 screens: feedback queue, coverage gaps | WS1 | W07-03 | Admin E2E | M | E7-6 |
| [ ] | W12-01 | Release 5 (police) + golden journeys + E2E | WS4 + WS6 | W11-02 | Release checks pass | M | E2-9 |
| [ ] | W12-02 | **Five workflows E2E on staging + offline → Gate 5 (report M3)** | WS6 | W12-01, W11-01, W10-01, W09-01 | G5 PASS | M | §15 |
| [ ] | W12-03 | (P1) Mentor/expert content sample per life event | WS4 | W12-01 | Feedback logged | M | E2-10 |
| [ ] | W12-04 | Consolidated nightly regression suite | WS6 | W12-02 | Nightly green | S | §14 |

### Month 4 — AI/RAG and trust

| ☐ | ID | Task | WS | Depends | Done when | Est | Ref |
|---|---|---|---|---|---|---|---|
| [ ] | W13-01 | Query sets for life events 3–5; retrieval evaluation ×5 (T-RT-01…07, keyword value test) | WS3 + WS4 | W12-02 | Metrics recorded per corpus | L | E5-3/5 |
| [ ] | W13-02 | Sufficiency calibration per corpus | WS3 | W13-01 | ≤ 10% false-sufficient per corpus | M | E5-4 |
| [ ] | W13-03 | Advanced A: data-driven "Show how this connects" (only if W10-02 supports it) | WS1 | W10-02, W12-02 | T-MO pass; T-A11Y-06 | M | §11.4 |
| [ ] | W13-04 | Explanation cache | WS2 | W07-01 | Cache tests | S | E5-14 |
| [ ] | W13-05 | Grounding study preparation: ≥ 50 samples, two raters, rubric | WS6 + WS3 | W12-02 | Protocol merged | S | E9-7 |
| [ ] | W14-01 | Two-rater grounding study (template explanations ×5 life events; LLM if built) | WS3 + WS6 | W13-05, W13-02 | Ratings complete | M | E5-12, E9-7 |
| [ ] | W14-02 | Advanced B: shared-element step transition; CSS scroll-driven overview (if kept) | WS1 | W13-03 | T-MO pass; budgets met | M | §11.4 |
| [ ] | W14-03 | (P1, if approved) LLM authoring assistant for `plain_summary` drafts | WS3 + WS4 | W07-06 | Drafts go through review | M | E5-16 |
| [ ] | W14-04 | Staging performance test (TESTING_STRATEGY §14) | WS5 + WS6 | W12-02 | Targets measured | M | E9-8 |
| [ ] | W15-01 | Grounding analysis, κ, LLM enablement recommendation | WS3 + WS6 | W14-01 | Report merged | S | ADR-0008 |
| [ ] | W15-02 | (P1, only if P0 green) Feedback widget, print checklist | WS1 | W12-02 | E2E | S | E6-9/10 |
| [ ] | W15-03 | (P1) TOTP for reviewer/admin | WS5 | W03-04 | Tests | M | E8-9 |
| [ ] | W15-04 | ML regression thresholds fixed in CI | WS3 | W13-01, W10-05 | CI job live | S | §14 |
| [ ] | W16-01 | **Gate 6 review (report M4)** | WS6 + WS3 | W15-01, W13-02 | G6 recorded (LLM on or off) | S | §15 |
| [ ] | W16-02 | Feature freeze announced | WS6 | W16-01 | Announced | S | §6 |
| [ ] | W16-03 | Full-system test deployment (RC0) | WS5 | W16-01 | Staging RC0 | S | Report M4 |

### Month 5 — Hardening, deployment, delivery

| ☐ | ID | Task | WS | Depends | Done when | Est | Ref |
|---|---|---|---|---|---|---|---|
| [ ] | W17-01 | ZAP baseline, OWASP Top 10 review, dependency and image scans | WS5 + WS6 | W16-03 | Report; P0 findings fixed or tracked | M | E8-10 |
| [ ] | W17-02 | Final usability session (all life events) | WS6 | W16-03 | Findings triaged | M | E9-6 |
| [ ] | W17-03 | Full accessibility pass + real low-end Android performance | WS1 + WS6 | W16-03 | Report | M | E9-4; C12 |
| [ ] | W17-04 | Legal re-validation: review-due items, source currency | WS4 | W12-01 | No overdue items | M | §9.1 |
| [ ] | W18-01 | Fix window; motion freeze; bundle budget verified | WS1 + all | W17-01…W17-04 | All P0 findings closed | L | §15 G7 |
| [ ] | W18-02 | Security retest + all T-OFF tests | WS5 | W18-01 | Pass | S | §13.3 |
| [ ] | W18-03 | **Gate 7** | WS6 | W18-02 | G7 PASS | S | §15 |
| [ ] | W19-01 | Final deployment on the target VM from a clean checkout, via the guide | WS5 | W18-03 | Deployed | M | §15 G8 |
| [ ] | W19-02 | Manual offline run (T-OFF-06) + restore drill | WS5 + WS6 | W19-01 | Recorded | S | §12A.6 |
| [ ] | W19-03 | Tag release candidate; freeze content release | WS6 + WS4 | W19-01 | Tag created | S | §24 |
| [ ] | W19-04 | Deployment guide, module READMEs, final report inputs | WS6 | W18-03 | Merged | M | E9-9 |
| [ ] | W19-05 | **Gate 8** | WS6 | W19-02, W19-03 | G8 PASS | S | §15 |
| [ ] | W20-01 | Final report (incl. approved deviations, N8) | WS6 + all | W19-04 | Reviewed by the team | L | §24 |
| [ ] | W20-02 | Two demo rehearsals incl. offline + backup video | WS6 + all | W19-05 | Two clean runs | M | §23 |
| [ ] | W20-03 | Submission pack per §24 | WS6 | W20-01 | Checklist complete | M | §24 |
| [ ] | W20-04 | **Gate 9 / report M5 — final release** | Team + mentor | W20-02, W20-03 | Submitted | S | §15 |

---

## Change log

| Date | Change | By |
|---|---|---|
| 24 Sep 2026 | v1.0: master execution plan created from approved documents; reconciliation notes N1–N12 | Engineering agent, for WS6 |
| 5 Oct 2026 | DEC-056 (rendering layers; supersedes DEC-044) and DEC-057 (scroll-driven motion) recorded, with ADR-0013. Updated §1.3, §11.1, §11.2, §11.4, §11.6, §11.7, §11.9 and §19. No change to scope, schedule, gates or budgets. Team confirmation at the next iteration review pending. **The PDF was not regenerated** (no Markdown renderer installed on the recording machine); regenerate it before it is shared. | Implementation agent, at the direction of Swastik Singh (WS2 lead) |
