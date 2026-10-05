# Nyayam — Technical Specification

| | |
|---|---|
| Version | 0.1 (feasibility sprint output) |
| Date | 24 September 2026 |
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Product specification | `KanoonSetu_Capstone_Report.md` / `.pdf` (approved report, project root) |
| Evidence | `ml/` prototypes and `ml/results/`; [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md); [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) |

This document turns the approved report into an engineering plan. Where the report left a choice open ("possible technologies", report §21), this document recommends one, compares the alternatives, and links the decision record.

---

## 1. Scope

### 1.1 Product scope (unchanged from the report)

Nyayam takes a citizen's everyday description of a legal problem, identifies the matching supported **life event**, asks a few clarifying questions, and presents a **deterministic, source-backed journey** — rights, duties, procedure steps, documents, authorities, timelines — as a visual journey and an action checklist. On request it explains a selected step in simple language using **only retrieved, published source passages**, with citations.

Flow: **Situation → Understand → Connect → Navigate → Act → Explain.**

Non-negotiable constraints (report §3, §14, §16, source audit C3):
- **No third-party AI API.** All models run inside the project environment.
- **The legal route never depends on generative AI.** It is computed by deterministic logic over reviewed knowledge.
- **AI is core** — for understanding (classification), finding (semantic retrieval) and explaining (grounded explanation).
- **Only reviewed, published content** reaches citizens.

### 1.2 MVP (P0)

The report's §11.1 feature list and FR1–FR17, for five life events:

| # | Life event | Slug |
|---|---|---|
| 1 | Defective product / refund refused | `consumer_refund` |
| 2 | Salary not paid | `salary_unpaid` |
| 3 | Tenant security deposit not returned | `tenant_deposit` |
| 4 | Online fraud / cyber complaint | `cyber_fraud` |
| 5 | Filing a police complaint (process navigation) | `police_complaint` |

English is the primary language. The classifier additionally accepts Hinglish and Hindi input (already supported by the prototype at no extra cost).

### 1.3 Not in the MVP

Extended (report §11.2 — P1/P2): Hindi explanations, voice, accounts/saved journeys, feedback analytics beyond basic capture, act/delay consequence view. Future (report §11.3/§29 — P3): more life events, regional languages, constitution explorer, learning mode, legal-aid handoff, drafting assistance, offline mobile. Out of scope (report §27.3): complete coverage of Indian law, individual legal advice, filing or representation, government system integration.

## 2. Development environment (measured, 24 Sep 2026)

| Item | Measured |
|---|---|
| Machine | Lenovo 82WK laptop |
| OS | Windows 11 Home Single Language 10.0.26200 (64-bit) |
| CPU | Intel Core i7-13700HX — 16 cores / 24 threads |
| RAM | 31.75 GB total (≈ 7.4 GB free at audit time with other applications open) |
| GPU | NVIDIA GeForce RTX 4060 Laptop, **8 GB VRAM** (8,188 MiB), compute capability 8.9, driver 616.64 (CUDA 13.4 UMD); ≈ 1.4 GB VRAM and 70% utilisation already used by Unity Editor during the audit; plus Intel UHD integrated GPU |
| Storage | 954 GB NVMe SSD, 233 GB free |
| Python | 3.12.1 (system), uv 0.12.13; project venv with PyTorch 2.11.0+cu128 (CUDA available), transformers 5.17, sentence-transformers 6.1, scikit-learn 1.9.1, llama-cpp-python 0.3.35 (CPU wheel) |
| Node.js | 22.13.1, npm 11.4.2 (no pnpm/yarn) |
| Docker | Docker 29.6.2, Compose v5.3.1 installed; **daemon not running** at audit time; WSL2 2.7.14 with `docker-desktop` and `Ubuntu` distributions (stopped) |
| Databases | PostgreSQL 18 (native service, running) — **no pgvector**; MongoDB 8.2 (native service, running); no Neo4j/Redis |
| Local model runtimes | None pre-installed (no Ollama, no llama.cpp binaries); llama-cpp-python installed during this sprint |
| CUDA toolkit | `nvcc` not installed (not needed: PyTorch wheels bundle the CUDA runtime) |
| Other | Git 2.47, VS Code 1.138, Java 24, MinGW GCC 6.3 (too old for building native extensions) |

**What this machine can run locally (verified by running it):** all classifier candidates; all six embedding models tested including bge-m3 (568M); a 568M cross-encoder reranker; 0.5B–1.7B generative models in FP16 on the GPU; 1.5B–4B generative models quantised (Q4) on the CPU via llama.cpp. Details and numbers: [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §3.

**Caveat:** this is one laptop with a discrete GPU. The other five team laptops were not audited, and the deployment server is unknown. The design therefore assumes **no GPU in deployment** and treats GPU results as upper bounds.

## 3. System architecture

The layered architecture of report §14 is kept. It is implemented as a **modular monolith** (ADR-0001) plus an optional, isolated explainer container (ADR-0009).

```
                    ┌──────────────────────────── Browser ────────────────────────────┐
                    │  Citizen SPA (React)                 Admin console (React, /admin)│
                    └───────────────┬──────────────────────────────┬──────────────────┘
                                    │ HTTPS (same origin)          │
                          ┌─────────▼──────────────────────────────▼─────────┐
                          │ Reverse proxy (Caddy/Nginx): TLS, headers, static │
                          └─────────┬─────────────────────────────────────────┘
                                    │ internal network "app"
┌───────────────────────────────────▼──────────────────────────────────────────────────────┐
│ API container — FastAPI modular monolith                                                  │
│                                                                                           │
│  api/ (routers, validation, rate limits, auth)                                            │
│   │                                                                                       │
│   ├── classify/   situation classifier + confidence policy + urgent-cue rules   [ML]      │
│   ├── clarify/    life-event confirmation, question selection, answer validation          │
│   ├── journey/    condition evaluator, graph loader, journey builder, checklist [no ML]    │
│   ├── retrieval/  query builder, dense search, graph cross-check, sufficiency [ML]        │
│   ├── explain/    template explainer, LLM adapter, validator, fallback          [ML]      │
│   ├── knowledge/  objects, relations, sources, passages, releases, integrity rules        │
│   ├── admin/      editor/reviewer/admin workflows                                         │
│   ├── auth/, audit/, privacy/ (PII scrubber), config/                                     │
│   └── models loaded once: multilingual-e5 encoder + LR head                               │
└──────────────┬───────────────────────────────────────────────┬──────────────────────────┘
               │ internal network "data"                         │ internal network "llm" (no egress)
     ┌─────────▼──────────┐                           ┌──────────▼─────────────┐
     │ PostgreSQL 17       │                           │ Explainer (optional)    │
     │ + pgvector          │                           │ llama-server, GGUF ≤ 4B │
     │ knowledge/retrieval │                           │ CPU, memory-limited     │
     │ app/audit schemas   │                           └────────────────────────┘
     └─────────┬──────────┘
               │ volume: source files (sha256 in DB), backups
```

### 3.1 Key architectural rules

| # | Rule | Enforced by |
|---|---|---|
| A1 | `journey/` may not import `classify/`, `retrieval/` or `explain/` | import-linter contract in CI (T-JG-07) |
| A2 | Citizen endpoints read only the **active release** | Repository layer API has no "draft" read path for citizen routers |
| A3 | The explainer never receives citizen free text | `explain/` request type has no free-text field; test T-FB-06 |
| A4 | Every citizen response carries `release_id`, model versions and the disclaimer | Response base model; contract test T-API-03 |
| A5 | Explainer failure never fails a journey request | Separate endpoint; timeouts; T-FB-05 |
| A6 | Every knowledge write goes through the same typed validation | Shared Pydantic models for API, import tool and CI |

## 4. Technology stack (recommended)

| Layer | Choice | Main alternative(s) considered | Why this one | ADR |
|---|---|---|---|---|
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, uv | Node/Express + Python ML service; Django | ML is Python regardless; one runtime; OpenAPI from types | 0001 |
| Frontend | React 19 with **JavaScript/JSX** (no TypeScript), Vite, Tailwind CSS, React Router; Framer Motion (GSAP only for approved complex sequences); React Flow as a secondary accessible map; native accessible HTML primitives (DEC-049). Advanced Visualization Layer (any suitable rendering technology) only per approved feature, never in the initial bundle (DEC-056, ADR-0013) | Next.js; htmx | No SEO need; static SPA; team's likely React familiarity | 0002 |
| Database | PostgreSQL 17 + pgvector (Docker) | MongoDB; polyglot (Neo4j/OpenSearch/Qdrant/MinIO); SQLite | Transactions and constraints for publish rules; vector + FTS filtered by release in one query | 0003 |
| Knowledge graph | Node/edge tables + in-memory traversal per release | Neo4j; Apache AGE | < 500 nodes; determinism and testability | 0004 |
| Keyword search | PostgreSQL FTS (`tsvector`), only for exact legal references and admin search | OpenSearch; Elasticsearch; equal-weight hybrid fusion | Equal-weight fusion with BM25 lowered Hit@5 in the experiment; no extra service needed | 0007 |
| Embeddings | `intfloat/multilingual-e5-small` (default) — `BAAI/bge-m3` if the deployment VM allows | e5-base, bge-small/base-en, MiniLM | Best quality/speed trade-off; multilingual; see §8 | 0007 |
| Classifier | e5-small embeddings + logistic regression; TF-IDF (word+char) + LR as fallback | TF-IDF + SVM; keyword rules; fine-tuned transformer | Best held-out result; tiny training cost; fallback has no PyTorch dependency | 0006 |
| Explanation | Reviewed plain summary + verbatim cited excerpts (P0); llama.cpp + Qwen3-1.7B Q4 paraphrase (P1, behind a flag, off by default) | Transformers on GPU; Ollama; larger models | See §9 and ADR-0008 | 0008 |
| Output validation | Rule-based validator (citations, numbers, sections, URLs) | NLI model as a gate | NLI proved unreliable on legal text in the prototype (advisory only) | 0008 |
| Auth | Server-side sessions, Argon2id (argon2-cffi) | JWT; external IdP | Revocation; simplicity | 0010 |
| Deployment | Docker Compose on one VM; Caddy reverse proxy | Kubernetes; PaaS | Smallest thing that works | 0012 |
| CI | GitHub Actions (or the university GitLab if mandated) | — | Standard | — |
| Testing | pytest, Hypothesis, httpx, Vitest, RTL, Playwright, axe-core, ZAP | — | [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | — |

## 5. Module boundaries

| Module | Responsibility | Public interface (Python) | Owns tables | Must not |
|---|---|---|---|---|
| `api` | HTTP, validation, rate limiting, error mapping | FastAPI routers | — | Contain business logic |
| `classify` | Situation → probabilities → decision; urgent cues | `classify(text) -> Decision` | — (reads `app.config`) | Store situation text |
| `clarify` | Confirm life event; questions; answer validation | `questions(le_id)`, `validate_answers(le_id, answers)` | `app.journey_session` | Call ML |
| `journey` | Deterministic journey + checklist | `build_journey(release, le_id, answers) -> Journey`, `checklist(journey)` | — (reads snapshot) | Import ML modules; touch DB directly |
| `knowledge` | CRUD, lifecycle, releases, integrity rules, snapshot loading | `ReleaseSnapshot`, `publish_release()`, repositories | `knowledge.*` | Expose drafts to citizen routers |
| `retrieval` | Index build, dense search, sufficiency | `search(query, scope, step_id) -> Results` | `retrieval.*` | Search non-active releases |
| `explain` | Template explainer, LLM adapter, validator, fallback | `explain(step, answers, lang) -> Explanation` | — (writes `app.coverage_gap`) | See citizen free text |
| `admin` | Editor/reviewer/admin use cases | routers + services | — | Bypass `knowledge` lifecycle |
| `auth` / `audit` / `privacy` | Sessions, permissions; audit chain; PII scrubbing | decorators, `audit.record()`, `scrub()` | `app.staff_*`, `audit.*` | — |

## 6. Data flow

### 6.1 Citizen request sequence

1. `POST /situations` → `privacy.scrub()` (only if consent) → `classify.classify(text)` → decision + options (+ urgent notice). Text is discarded after the request unless consented.
2. `POST /situations/{id}/confirm` → `clarify.questions(le_id)`.
3. `PUT /situations/{id}/answers` → `clarify.validate_answers` → stored in the anonymous journey session.
4. `GET /journeys/{id}` → `knowledge.active_snapshot()` (cached) → `journey.build_journey(...)` → JSON with citations and `release_id`.
5. `GET /journeys/{id}/checklist` → `journey.checklist(...)`.
6. `POST /explanations` → `retrieval.search(scope=step)` → sufficiency → `explain` (template or LLM) → validator → explanation or fallback; gaps recorded without citizen text.

### 6.2 Content flow

Source registered → file uploaded (SHA-256) → passages extracted and chunked (draft) → knowledge objects drafted (YAML import or console) → submit → review by another person (checklist) → approved → release preview (G1–G9) → release activated → index build job embeds the release's passages → citizen endpoints switch to the new `release_id`.

## 7. Database strategy

Single PostgreSQL database with schemas `knowledge`, `retrieval`, `app`, `audit` ([DATABASE_DECISION.md](DATABASE_DECISION.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)). Integrity rules that protect citizens (one published version, two-person rule, immutability of published rows, append-only audit) are enforced **in the database**, not only in code. Migrations with Alembic; integration tests against real PostgreSQL.

## 8. Knowledge graph and retrieval strategy

- **Knowledge graph:** typed objects and relationships as defined in [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md); the journey engine loads the active release into memory and runs a pure function over it (ADR-0004, ADR-0005).
- **Retrieval:** dense retrieval with a local multilingual embedding model (keyword matching added only for exact legal references, because equal-weight hybrid fusion reduced quality in the experiment), restricted to passages of the active release and — for step explanations — to passages cited by that step's objects (graph cross-check). A sufficiency threshold on the dense score decides whether to explain or fall back. Full design: [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md). Evidence: [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md).
- **Chunking:** section-aware, definitions per clause, margin notes stored as headings, long sections split at sub-sections and at the model's 512-token window.

## 9. ML strategy

| Task | Approach | Why | Evidence |
|---|---|---|---|
| Situation understanding | Frozen multilingual sentence encoder (e5-small) + logistic regression head; TF-IDF word+char LR as a dependency-light fallback; thresholds tuned on cross-validation; explicit confirmation by the citizen | Best held-out macro-F1 among six candidates; trains in seconds on a laptop; handles Hinglish/Hindi without separate models | [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §3.1 |
| Retrieval | Local dense embeddings, graph-restricted; keyword only for exact references | Dense retrieval beats keyword by a wide margin on citizen phrasing (Hit@5 0.79–0.92 vs 0.54); equal-weight fusion hurt | [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md) |
| Explanation | Reviewed plain-language summaries + validated extracts (P0); small local LLM paraphrase behind validation (P1) | Only way to guarantee faithfulness in P0; LLM adds readability but has measurable failure modes | [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §3.3 |

**Data strategy.** The prototype dataset (321 train / 139 test / 30 ambiguous — frozen as v1, [ml/dataset/DATASET_CARD.md](../ml/dataset/DATASET_CARD.md); earlier drafts said 305 in error) was written by a single author (the engineering agent) and is therefore optimistic. P0 requires expansion by at least four team members with a test set written by people who did not write training data, followed by a real-user evaluation set from usability sessions (backlog E3-2, E3-8).

**What we will not do:** fine-tune a generative model; train any model from scratch other than the classifier head; use any hosted model.

**"Own machine learning based on local data".** The source audit (§8.3) flags that the mentor's phrase could mean "train only from scratch". This design uses **pre-trained open models run locally** (embedding encoder, optional LLM) plus **a classifier trained by the team on team data**. If the mentor requires from-scratch training only, the fallback is: TF-IDF classifier (measured 0.885 accuracy), BM25-only retrieval (measured much weaker), template-only explanation. This must be confirmed at the approval meeting.

## 10. Local-model strategy

| Model | Role | Size | Licence | Runtime | Where |
|---|---|---|---|---|---|
| `intfloat/multilingual-e5-small` | Classifier features + retrieval embeddings | 118M params, ≈ 470 MB | MIT | sentence-transformers (PyTorch CPU); ONNX later | API process |
| `BAAI/bge-m3` (candidate) | Higher-quality retrieval embeddings | 568M, ≈ 2.2 GB | MIT | sentence-transformers | API process, only if the VM has RAM/CPU headroom |
| TF-IDF + LR (team-trained) | Classifier fallback | < 1 MB | own | scikit-learn | API process |
| `Qwen3-1.7B-Q4_K_M.gguf` (candidate; Qwen3-4B-Instruct Q4 as alternative) | Optional explanation paraphrase (P1, off by default) | 1.1 GB file, ≈ 2.7 GB RSS | Apache-2.0 base model; community GGUF — verify | llama.cpp `llama-server` | Separate container |

Rules: Weights are downloaded once at **build time** (development-time exception X3) and pinned by revision and SHA-256 in `ml/MODEL_REGISTRY.md` / `ml/model_manifest.json`. **At runtime every model loads from an explicit, verified local path**: SHA-256 is checked at start-up and the service fails fast on a missing or mismatched file. The offline environment is set (`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`). Models are **never** loaded by Hugging Face Hub ID, and `Llama.from_pretrained` is never used: loading by name made 180 Hub requests in the offline test and `from_pretrained` cannot run offline ([PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) §12A). No pickle files from the internet.

## 11. API strategy

REST/JSON, contract-first, path-versioned `/api/v1`, RFC 9457 errors, generated OpenAPI document (the frontend validates responses with Zod schemas checked against backend fixtures, T-API-05), every citizen response carrying reproducibility metadata. Full contracts: [API_SPECIFICATION.md](API_SPECIFICATION.md).

## 12. Security strategy

Anonymous citizens, authenticated staff with four roles and a database-enforced two-person rule; data minimisation (situation text not stored by default); rate limits with the explainer as the most protected path; secrets outside the repo; tamper-evident audit log; source integrity hashes; AI isolation (no egress, no citizen free text to the LLM, validated outputs); safe failure everywhere. Full specification: [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md). No compliance or certification is claimed.

## 13. Testing strategy

Deterministic parts tested exactly (golden journeys, exhaustive answer enumeration); ML parts tested as metrics with regression thresholds on frozen sets; failure paths tested explicitly; usability and accessibility tested with people. Full strategy and the first-slice Definition of Done: [TESTING_STRATEGY.md](TESTING_STRATEGY.md).

## 14. Deployment strategy

Docker Compose on one VM (ADR-0012): reverse proxy, API, PostgreSQL+pgvector, optional explainer. Runtime containers have **no outbound internet**: internal networks only; the proxy alone publishes ports. An `offline` Compose profile runs the full stack with every network internal (tests T-OFF-01…06). Intentional exceptions X1 (TLS certificates), X2 (off-VM backups) and X3 (build-time downloads) are listed in SECURITY_SPECIFICATION §12.1. Staging deployed at the end of every two-week iteration. Minimum VM 4 vCPU / 8 GB RAM; 16 GB if the LLM explainer is enabled. No GPU assumed. Backups nightly; restore rehearsed before the final demo.

## 15. Development workflow

- **Repository:** one monorepo (`backend/`, `frontend/`, `ml/`, `content/`, `deploy/`, `docs/`). The project folder is **not yet a git repository** — initialising it is the first task (E0-1).
- **Branching:** trunk-based, short-lived branches, PRs with review rules in [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md) §3.
- **Iterations:** two weeks (report §22), each ending with a staging demo.
- **Contracts first:** API, knowledge schema and ML service interfaces change via a doc PR before code.
- **Content and code release separately:** content releases are activated by reviewers in the console; code releases through CI/CD.
- **Definition of Ready** for a backlog task: owner, acceptance criteria, dependencies done or mocked, test approach named.
- **Definition of Done** for a task: code + tests merged, docs updated, CI green, deployed to staging; for a life event: the slice DoD in [TESTING_STRATEGY.md](TESTING_STRATEGY.md) §15.
