# Nyayam — Decision Register

| Document control | |
|---|---|
| Purpose | Permanent register of approved project decisions: what was decided, where it is specified, and what it means for implementation. It prevents silent architectural drift. It is **not** a specification; the linked ADRs and specs remain the detailed source. |
| Owner | WS6 Integration / QA (maintains); decisions are made by the team, with the mentor where noted |
| Created | 24 September 2026 (execution task W01-01, [NYAYAM_MASTER_EXECUTION_PLAN.md](NYAYAM_MASTER_EXECUTION_PLAN.md) §26) |
| Approval state recorded | **24 September 2026.** The team lead confirmed that all team and mentor approvals for the implementation baseline are complete. This register records those approvals. It does not reproduce meeting minutes, because none are held in the repository; the provenance column names the project artifact each decision comes from. |
| Change policy | §4 |

**Status values**

| Value | Meaning |
|---|---|
| `APPROVED` | Approved on 24 Sep 2026 per the approval state above |
| `APPROVED (earlier)` | Approved before this register, with the date and artifact stated |
| `DECIDED (W1)` | Taken during Week-1 execution from evidence; recorded here for team confirmation at the next iteration review |
| `PENDING TEAM CONFIRMATION` | Approved by the named lead and recorded so dependent work can be planned; **not yet accepted by the team**. At the next iteration review it becomes `APPROVED`, or is withdrawn (§4.4) |
| `DECIDED (lead)` | Decided from 19 Nov 2026 by the WS2 lead, Swastik Singh, alone. The other leads named for the item did not take part. Where the mentor is named, the entry says whether they have been informed. |
| `SUPERSEDED` | Replaced by a later decision, which is linked |
| `OPEN` | Not yet decided; owner and due date given |

---

## 1. Approved constraints (non-negotiable)

These constraints override any convenience in implementation. Changing any of them requires a new ADR, team approval and — for C1–C4 — mentor approval.

| # | Constraint | Consequence for every PR |
|---|---|---|
| C1 | **Deterministic legal routing.** The journey engine alone decides route, rights, duties, documents, authorities, timelines, branches and next steps from the active, published knowledge release. | `journey/` never imports `classify/`, `retrieval/`, `explain/` or ML libraries (import-linter contract; test T-JG-07) |
| C2 | **Reviewed legal knowledge is the source of truth.** Only published content in the active release reaches citizens. | No draft or unreviewed text in any citizen response (T-RT-03) |
| C3 | **Local-only runtime.** No third-party or hosted AI, inference, embedding or vector-search service at runtime. All models load from verified local files (SHA-256). No runtime downloads. The runtime works offline except for exceptions X1–X3 (DEC-032). | No hosted-AI SDKs, no Hugging Face Hub model IDs in runtime code, no external hosts in the frontend (T-OFF-01…06) |
| C4 | **AI is downstream.** ML understands the situation, finds passages and (optionally) paraphrases; it never decides legal content. The reviewed explanation is always available and shown first. | The LLM is optional, behind a flag and never the only explanation path |
| C5 | **Not a chatbot, not legal advice, not e-learning.** | No open-ended Q&A, no generated legal routes, no gamification in the MVP |
| C6 | **Strict CSP unchanged:** `default-src 'self'; script-src 'self'; style-src 'self'; …` (SECURITY_SPECIFICATION §8). | No `'unsafe-inline'`; any nonce needs its own ADR; E2E fails on CSP violations |
| C7 | **Accessibility is not optional.** Guided by WCAG 2.1 AA (no conformance claim). Reduced-motion and non-animated equivalents are mandatory. | axe clean at serious and above; essential information never depends on motion |
| C8 | **No TypeScript** in the implementation. | `.js`/`.jsx` only in `frontend/`; no `tsc` in CI |

---

## 2. Decision log

Provenance abbreviations:
- **Report** = `KanoonSetu_Capstone_Report.md`
- **FR** = [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md)
- **BL** = [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md)
- **UX** = [INTERACTIVE_UX_FEASIBILITY_REPORT.md](INTERACTIVE_UX_FEASIBILITY_REPORT.md)
- **MEP** = [NYAYAM_MASTER_EXECUTION_PLAN.md](NYAYAM_MASTER_EXECUTION_PLAN.md)

### 2.1 Product and scope

| ID | Decision | Status | Date | Provenance | Affects | Implementation consequence |
|---|---|---|---|---|---|---|
| DEC-001 | Product: situation-first legal understanding and action platform. Flow Situation → Understand → Connect → Navigate → Act → Explain. | APPROVED (earlier) | Report of 18 Sep 2026 | Report §3, §9 | All | Screens and API follow this flow |
| DEC-002 | MVP life events: consumer (defective product / refund refused), salary not paid, tenant security deposit not returned, online fraud / cyber complaint, filing a police complaint | APPROVED (earlier) | 18 Sep 2026 | Report §27.1 | Content, classifier labels | Five labels + `out_of_scope` |
| DEC-003 | First vertical slice: **Consumer — defective product / refund refused**. Build one complete slice before the other four. | APPROVED | 24 Sep 2026 | FR §9 D8; [FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md) | Schedule | Life events 2–5 released only after Gate 4 (MEP §15) |
| DEC-004 | Governing schedule: five-month plan with milestones M1–M5. Execution weeks W1–W20 per MEP. The 90-day plan is historical. | APPROVED | 24 Sep 2026 | Report §23; MEP §2, §6 | Schedule | — |
| DEC-005 | Tenancy: one stated jurisdiction for the MVP; no state-by-state coverage | APPROVED (earlier) | 18 Sep 2026 | Report §27.3 | Content | Chosen and recorded at W06-10 |

### 2.2 Architecture and backend

| ID | Decision | Status | Date | Provenance | Affects | Implementation consequence |
|---|---|---|---|---|---|---|
| DEC-010 | Modular monolith in Python/FastAPI; the optional LLM runs out of process | APPROVED | 24 Sep 2026 | FR D1/D2; ADR-0001 | `backend/` | One API codebase; modules `api, clarify, journey, knowledge, classify, retrieval, explain, auth, audit, privacy` |
| DEC-011 | Backend stack: Python 3.12, FastAPI, Pydantic, SQLAlchemy 2.0, Alembic, uv, Ruff, mypy, pytest, import-linter | APPROVED | 24 Sep 2026 | TECHNICAL_SPECIFICATION §4; BACKLOG E0-2, E1-2/E1-3 | `backend/` | — |
| DEC-012 | Single datastore: PostgreSQL 17 + pgvector. No Neo4j, Qdrant, Redis, OpenSearch/Elasticsearch, MinIO, Kubernetes or microservices. | APPROVED | 24 Sep 2026 | ADR-0003; [DATABASE_DECISION.md](DATABASE_DECISION.md) | `deploy/`, `backend/` | Image `pgvector/pgvector:pg17`, pinned by digest (W02-01) |
| DEC-013 | Knowledge graph as typed node/edge tables in PostgreSQL; in-memory traversal per active release | APPROVED | 24 Sep 2026 | ADR-0004; [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) | `knowledge/`, `journey/` | — |
| DEC-014 | Knowledge versioning with immutable releases; rollback = re-activate the previous release | APPROVED | 24 Sep 2026 | ADR-0005; KNOWLEDGE_MODEL §6 | `knowledge/` | Every citizen response carries `release_id` |
| DEC-015 | Deterministic journey engine, independent of ML (constraint C1) | APPROVED | 24 Sep 2026 | Report §14; ADR-0001; TESTING_STRATEGY T-JG-07 | `journey/` | import-linter contract in `backend/pyproject.toml` from W01-05 |
| DEC-016 | Content authoring starts as validated YAML drafts imported into the DB (the DB is the only system of record) | APPROVED | 24 Sep 2026 | ADR-0011 | `content/` | No citizen-facing YAML before the validator exists (W02-05) |
| DEC-017 | Staff auth: Argon2id, server-side sessions, CSRF; citizens anonymous | APPROVED | 24 Sep 2026 | ADR-0010; SECURITY_SPECIFICATION §4 | `auth/` | — |
| DEC-018 | API additions A1–A3 enter contract v1: step fields already in the model; `applies_because`; `applicability: already_done` | APPROVED (was `ASSUMED`, T7) | 24 Sep 2026 | BL §9; MEP §25.1 N5 | [API_SPECIFICATION.md](API_SPECIFICATION.md) | Spec PR in W03-11 (interface change → spec first); frozen W04-13 |
| DEC-019 | "Already done" steps are **shown as done**, not omitted, when an answer says the citizen already did them (e.g. already wrote to the seller) | APPROVED (was `ASSUMED`, T2) | 24 Sep 2026 | BL §5.2; MEP N10 | API, engine, UI | Engine emits `already_done`; FIRST_VERTICAL_SLICE §4 synced (W01-02) |
| DEC-059 | **Open legal facts are stored** (P-2 option 1, O-7): `knowledge_object.verify text[] NOT NULL DEFAULT '{}'`, with no NULL items and a CHECK that a `published` or `superseded` object has no open items. Migration `0002`; its downgrade restores 0001 exactly. Storage for Source-owned `SUPERSEDES` edges is **not** decided here: it is chosen in W03-02, and O-7 stays open for that half. | DECIDED (lead) | 19 Nov 2026 | [P-2](proposals/W02_DECISIONS_REQUIRED.md#p-2--verify-flags-and-source-owned-edges-o-7--decision-required); PR #3 (`1543990`) | DATABASE_SCHEMA §3, DB | Merges after PR #1. Unblocks W03-02, except `SUPERSEDES` |

### 2.3 Legal knowledge process

| ID | Decision | Status | Date | Provenance | Affects | Implementation consequence |
|---|---|---|---|---|---|---|
| DEC-020 | Two-person rule: the reviewer (≠ author) approves each version with the §7.3 checklist; enforced in the service and by a DB CHECK | APPROVED | 24 Sep 2026 | Report §17.3; KNOWLEDGE_MODEL §6, §7.3; SECURITY_SPECIFICATION §5 | `knowledge/`, DB | T-KG-04 |
| DEC-021 | **Review #2:** an independent release-level check by a second member (neither the author nor reviewer #1), recorded on the release PR before activation | APPROVED (added by MEP, N9) | 24 Sep 2026 | MEP §9.1 step 9 | Content process | Gate 3 requires review #2 sign-off; not a DB rule |
| DEC-022 | Optional Procedure field `why_it_matters` (≤ 200 characters, reviewed like `plain_summary`, cited; empty → UI falls back to existing fields) | APPROVED (was `ASSUMED`, T3) | 24 Sep 2026 | BL §8 D-1 | KNOWLEDGE_MODEL, API, UI | KNOWLEDGE_MODEL synced (W01-02); Pydantic model W02-03 |
| DEC-023 | The server never fetches legal sources. Editors download official documents and upload them. Official URLs are citizen-facing links only. | APPROVED | 24 Sep 2026 | BL §12A.4 L4; Report §30 | `knowledge/`, security | No outbound HTTP client in runtime code |
| DEC-024 | Official sources only for citations; secondary sources may inform but are never cited | APPROVED (earlier) | 18 Sep 2026 | Report §17.1 | Content | Source register W01-08 |
| DEC-058 | **Official-domain allow-list** adds `consumeraffairs.gov.in` and `edaakhil.nic.in` (P-1 option 1, O-6). Look-alike hosts such as `consumeraffairs.gov.in.evil.example` stay rejected. | DECIDED (lead) | 19 Nov 2026 | [P-1](proposals/W02_DECISIONS_REQUIRED.md#p-1--official-domain-allow-list-o-6--decision-required); PR #2 (`1a737c6`) | SECURITY_SPECIFICATION §11, `knowledge/` | Merges after PR #1. Plain summaries may then link these two hosts. |
| DEC-060 | **E-Commerce (Amendment) Rules 2026** (G.S.R. 789(E), in force 1 Jan 2027; P-3 option 1, O-8): each affected object gets two reviewed versions, one with `valid_to: 2026-12-31` and one with `valid_from: 2027-01-01` in a later release activated in January 2027. No engine change. As P-3 requires, no draft may state the new "copy of the complaint" duty before 1 Jan 2027. | DECIDED (lead); mentor to be informed | 19 Nov 2026 | [P-3](proposals/W02_DECISIONS_REQUIRED.md#p-3--e-commerce-amendment-rules-2026-o-8--decision-required-legal) | Content (slice steps 3 and 5a) | No code: `valid_from`/`valid_to` already exist in the model and migration 0001 |
| DEC-062 | **Second-person legal checks done by the lead alone.** From 19 Nov 2026 one person works on the project. The lead writes and reviews the legal objects and also does the release-level check. Each of these reviews is recorded as a self-review, with no independent check. | DECIDED (lead) — **not yet in effect** | 19 Nov 2026 | Lead's decision, 19 Nov 2026 | Content process, Gate 3 | Conflicts with approved rules that this entry does not change: DEC-020 (reviewer ≠ author, enforced by the service and a DB CHECK), DEC-021 (review #2 by a third member), and Gate 3's criterion "reviewed by a non-author" with its sign-off (WS4 lead + reviewer #2). Resolve this before W04-01, which builds the two-person rule service. |

### 2.4 ML, retrieval and explanation

| ID | Decision | Status | Date | Provenance | Affects | Implementation consequence |
|---|---|---|---|---|---|---|
| DEC-030 | "Own ML on local data" means openly available pre-trained models **run locally** plus a classifier the team trains on its own dataset. No third-party AI API. | APPROVED (mentor, D6) | 24 Sep 2026 | FR D6; source audit §8.3 | ML | — |
| DEC-031 | **Verified local model files only:** paths and SHA-256 in [ml/MODEL_REGISTRY.md](../ml/MODEL_REGISTRY.md) and `ml/model_manifest.json`. Offline env (`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`). Fail fast on a missing or mismatched file. Never load by Hub ID; never `Llama.from_pretrained`. | APPROVED | 24 Sep 2026 | BL §12A (measured defect: 180 Hub requests when loading by name) | `classify/`, `retrieval/`, `explain/` | Loader W03-07; lint T-OFF-05 |
| DEC-032 | Deployment exceptions (administrative, never AI): **X1** TLS certificates; **X2** off-VM encrypted backups; **X3** development and build-time downloads | APPROVED | 24 Sep 2026 | BL §12A.5 | `deploy/`, security | See DEC-052 and DEC-053 |
| DEC-033 | Classifier: multilingual-e5-small (frozen) + logistic regression; TF-IDF word+char LR fallback; confidence policy; out-of-scope never hard-rejects; **explicit citizen confirmation always** | APPROVED | 24 Sep 2026 | FR D3; ADR-0006 | `classify/` | Package W03-08; API W04-09 |
| DEC-034 | Retrieval: dense-primary, graph-restricted (step scope → life-event widening), active release only. Keyword FTS only when an exact legal reference is detected. Embedding model (e5-small vs bge-m3) chosen on the deployment VM. | APPROVED | 24 Sep 2026 | FR D4; ADR-0007; [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §4 | `retrieval/` | E5-6 decision W07-07. The report's "hybrid retrieval" wording is superseded by evidence. |
| DEC-035 | Explanation baseline: reviewed `plain_summary` + up to three **verbatim** cited excerpts + citations + last reviewed. Always available, shown first. | APPROVED (mentor, D5) | 24 Sep 2026 | FR D5; ADR-0008 | `explain/`, UI | Template explainer W06-04 |
| DEC-036 | Optional local LLM: Qwen3-1.7B Q4_K_M via llama.cpp from a local GGUF, prompt v2, internal network, **flag off by default**. Enabled only if the two-rater gate passes (≥ 95% supported sentences, zero wrong-party or reversed-meaning errors). No generative Hindi. | APPROVED (mentor, D5) | 24 Sep 2026 | ADR-0008/0009 | `explain/`, `deploy/` | Container W07-06 (P1); decision at Gate 6 |
| DEC-037 | Output validator (citations, numbers, sections, URLs, length) on every explanation; NLI advisory only | APPROVED | 24 Sep 2026 | RAG_SPECIFICATION §9 | `explain/` | W06-04 |
| DEC-061 | **The "own model" request is answered by option 0** (P-4, O-9). DEC-030 stays as approved: open pre-trained models run locally, plus the classifier head and the TF-IDF fallback that the team trains on its own data. "No API" means no third-party or hosted AI API; the project's own FastAPI stays (ADR-0001). | DECIDED (lead); mentor to be informed | 19 Nov 2026 | [P-4](proposals/W02_DECISIONS_REQUIRED.md#p-4--we-want-to-build-our-own-model-o-9--decision-required-mentor); the lead's clarification of 4 Oct 2026 | ML | No change to the working system. Unblocks W03-08. |
| DEC-063 | **Dataset v2 written by the lead alone.** The lead writes all v2 rows, training and test. No separate author writes the test set, so shared phrasing can leak between the sets; every evaluation on v2 says so. Rows are still written by hand and never generated ([V2_WRITING_GUIDE.md](../ml/dataset/V2_WRITING_GUIDE.md)). | DECIDED (lead) | 19 Nov 2026 | Lead's decision, 19 Nov 2026 | `ml/dataset/v2/`, classifier evaluation | Replaces the "≥ 4 authors; separate test authors" target of W02-10 (MEP §10, §26) for authorship only; the class targets are unchanged. `check_v2.py` allows one role per author, so it is changed together with the lead's first test rows. |

### 2.5 Frontend and UX

| ID | Decision | Status | Date | Provenance | Affects | Implementation consequence |
|---|---|---|---|---|---|---|
| DEC-040 | Frontend: React + **JavaScript/JSX** + Vite + Tailwind CSS + React Router. **No TypeScript** (C8). | APPROVED | 24 Sep 2026 | BL §3; MEP §1.3 | `frontend/` | Supersedes the TypeScript wording of ADR-0002's original text (revised W01-02) |
| DEC-041 | TypeScript compensation: Pydantic/OpenAPI as the contract; one API client module validating responses with Zod; contract-fixture test **T-API-05** replaces T-API-02; ESLint (react-hooks, jsx-a11y); JSDoc for hints only (no `checkJs`) | APPROVED | 24 Sep 2026 | BL §3.3 | `frontend/`, tests | Zod added with the API client (W03-11) |
| DEC-042 | Motion: Framer Motion is the default motion system behind one module (`src/motion/`). GSAP is available **only** for approved complex sequences (scrub/reverse, complex SVG paths, pinned scroll), lazy-loaded, imports restricted to `src/motion/sequences/`. Banned: `AnimatePresence mode="popLayout"`, Motion `AnimateView` (CSP). | APPROVED | 24 Sep 2026 | UX §3, §7, §15; MEP §11.2, §11.7, N4 | `frontend/` | Motion module + lint rule W02-08 |
| DEC-043 | React Flow is a **secondary**, lazy-loaded map with accessible node labels, visible focus, a skip link and **no `aria-hidden` wrapper**. The list/timeline is primary on every device and the phone default. | APPROVED | 24 Sep 2026 | UX §3.3, §6.3; MEP N3/N11 | `frontend/`, ADR-0002 | W06-05; first item cut if still inaccessible |
| DEC-044 | No Canvas/WebGL/3D/shaders/particles in the baseline | `APPROVED`; to be `SUPERSEDED` by DEC-056 when the team confirms it at the next iteration review (DEC-056 is `PENDING TEAM CONFIRMATION`). Its rule continues unchanged for the core layer either way | 24 Sep 2026 | UX §4.4, §13.4 | `frontend/` | — |
| DEC-045 | Interactive UX Tier A (core interactive journey) is in the MVP. Tier-B elements (explanatory motion M1, worked examples, what-if comparison, glossary) each need specific approval after evidence. Tier C (Learning Mode, lessons, quizzes, gamification) is future. | APPROVED (M4 handling) | 24 Sep 2026 | BL §2, §11; MEP §11.3–§11.6 | `frontend/`, content | M1 motion decided by the comprehension study (W10-02) |
| DEC-046 | Functional M0 transitions (≤ 250 ms, no information, removed under reduced motion) allowed in P0 | APPROVED (was `ASSUMED`, T4) | 24 Sep 2026 | BL §6.1 | `frontend/` | Motion module W02-08 |
| DEC-047 | Citizen progress state (ticks, current step) in `sessionStorage` only; no `localStorage` for journey data; server persistence only with FR18 (extended) | APPROVED (was `ASSUMED`, T5) | 24 Sep 2026 | BL §5.2 | `frontend/`, security | — |
| DEC-048 | UX budgets: initial citizen JS ≤ 90 KB br; interaction latency ≤ 150 ms and no frame interval > 50 ms during M0 on the 6× profile; touch targets 44 px (24 px minimum) | APPROVED | 24 Sep 2026 | UX §15 constraints 7–8; MEP §11.9 | `frontend/`, CI | Bundle report in CI from W02-02 |
| DEC-049 | **Headless UI library (T6).** Approved plan: choose Radix UI or React Aria in W1. W1 result — both violate the unchanged strict CSP (C6), measured: 1 `style-src-elem` violation each. React Aria reaches 0 with a `<meta name="csp-nonce">` nonce; Radix still violates with a nonce. **Decision:** no headless library in the skeleton; accessible **native HTML primitives** (`<dialog>`, `<button aria-expanded>`, native radio groups), which passed strict CSP in the UX audit. If a later component genuinely needs a library, the candidate is React Aria Components, adopted only together with an ADR for a per-response CSP nonce. | DECIDED (W1) — for WS1 and team confirmation at the W2 review | 24 Sep 2026 | [evidence/headless-ui-csp/](evidence/headless-ui-csp/README.md) | ADR-0002, frontend | No headless dependency in `frontend/package.json` |
| DEC-056 | **Rendering layers: a lightweight core baseline and an optional Advanced Visualization Layer** (supersedes DEC-044). **(1) Core layer — the baseline.** Every citizen screen, the admin console and the initial citizen bundle use semantic HTML, CSS/Tailwind, SVG and Framer Motion, with GSAP only for approved sequences (DEC-042) and React Flow only as the secondary map (DEC-043). **No Canvas, WebGL, WebGPU, 3D scenes, shaders or particles in the core layer** (DEC-044's rule, unchanged in substance). The core application is complete and usable on its own. **(2) Advanced Visualization Layer — an optional, isolated capability.** A specific legal-understanding experience may use whatever browser-native or open-source rendering technology it genuinely needs — for example SVG, Canvas 2D, WebGL, WebGPU, three.js, React Three Fiber, OGL or GSAP (through DEC-042). There is no fixed list, none is mandatory, and none becomes an application-wide dependency. The technology is chosen for the experience and its comprehension problem, using the simplest one that achieves it, without avoiding a more advanced one when it is genuinely necessary. **(3) Conditions (all mandatory, detailed in ADR-0013):** a written legal-comprehension problem; a complete semantic DOM/text/list/timeline equivalent, so advanced rendering never holds the only copy of essential information; the same information and function under reduced motion (static or step-through); an intentional fallback when the technology is unsupported, the module fails, motion is reduced, the device is unsuitable or the mobile strategy calls for it; feature-scoped, independently loaded code that **never** enters the initial citizen bundle (DEC-048 unchanged), with performance measured on the 6× profile and a real low-end Android phone; the strict CSP and local-only rules unchanged (no `'unsafe-inline'`, no `'unsafe-eval'`, no injected `<style>`, no remote runtime assets); content from reviewed, versioned knowledge or approved product data, with no one-off hard-coded scenes. **(4) Approval.** Each production feature is a Tier-B element (DEC-045): it passes the ADR-0013 gate and needs specific approval, including the mentor's (BL §11, M4), and is scheduled no earlier than the first slice's Definition of Done. Review-only prototypes and showroom experiments in the review lab need **no separate mentor or Tier-B approval**: they follow ADR-0013 requirement 9, stay outside production builds on an unmerged branch, and are never an approval. Tier-B and mentor approval apply when a specific advanced visualization is proposed for production integration. **(5) Not decorative.** Never for spectacle, ambience, decoration or "premium" effect: the question for every feature is "What becomes substantially easier for a citizen to understand because of this technology?" | `PENDING TEAM CONFIRMATION`: Approved by Swastik Singh (WS2 lead); pending team confirmation at the next iteration review (§4.2) | 5 Oct 2026 | [ADR-0013](ADR/ADR-0013-advanced-visualization-layer.md); [P-5](proposals/W03_DECISIONS_REQUIRED.md#p-5--advanced-visualization-layer-o-10--decision-required); UX §4.4, §13.4 | `frontend/`, ADR-0002, MEP §11, BL §3.1/§10 | No advanced-rendering dependency until a feature or a review-lab experiment needs one; an import-confinement lint rule and a bundle check are added with the first approved feature |
| DEC-057 | **Scroll-driven motion: what is banned and what is allowed** (reconciles BL §6.3 with MEP §11.2/§11.4). **Banned:** scroll-jacking (taking over, re-mapping, snapping against or trapping the reader's scrolling) and any scroll-linked motion that hides, fades below contrast, delays or controls access to essential information. **Allowed only as the MEP §11.2 "Scroll overview" class** (P1, if kept; W14-02): scroll-driven progress or overview cues — for example a progress path that fills, or a stage marker that moves as the citizen reads — where all text is present, readable and at full contrast at every scroll position, the reader's scrolling is never altered, CSS scroll-driven animation is used first (Framer Motion `useScroll` as fallback), and a static list is shown under reduced motion and where scroll-driven animation is unsupported. A pinned or scrubbed GSAP ScrollTrigger sequence only as an approved complex sequence under DEC-042, under the same rules. | `PENDING TEAM CONFIRMATION`: Approved by Swastik Singh (WS2 lead); pending team confirmation at the next iteration review (§4.2) | 5 Oct 2026 | [P-6](proposals/W03_DECISIONS_REQUIRED.md#p-6--scroll-driven-motion-one-wording-o-11--decision-required); UX §4.4, §6 | `frontend/`, BL §6.3, MEP §11.2 | Supersedes nothing (DEC-042, DEC-045, DEC-046 unchanged); BL §6.3 reworded |

### 2.6 Deployment, security and operations

| ID | Decision | Status | Date | Provenance | Affects | Implementation consequence |
|---|---|---|---|---|---|---|
| DEC-050 | Docker Compose on a single VM; profiles `default`, `explainer`, `offline`; no GPU required. Minimum 4 vCPU / 8 GB RAM without the LLM, 16 GB recommended with it. | APPROVED | 24 Sep 2026 | ADR-0012 | `deploy/` | W02-01 |
| DEC-051 | Egress blocked for **every** runtime container (internal Docker networks); only the reverse proxy publishes ports | APPROVED | 24 Sep 2026 | BL §12A.4 L2 | `deploy/`, security | Offline profile W02-01/W02-07; hardening W11-03 |
| DEC-052 | TLS certificates (exception X1): the university's certificate if a university server is used; Caddy internal CA for offline or on-campus demos; ACME only if neither is available, documented | APPROVED (was `ASSUMED`, T8) | 24 Sep 2026 | BL §12A.5; MEP N6 | `deploy/` | Applied at W05-06 |
| DEC-053 | Backups (exception X2): encrypted `pg_dump` + source-file volume to team-controlled storage reachable without the public internet where available; restore drill before the demo | APPROVED (was `ASSUMED`, T9) | 24 Sep 2026 | BL §12A.5; SECURITY_SPECIFICATION §13 | `deploy/` | W08-03, W19-02 |
| DEC-054 | Trunk-based Git workflow: protected `main`, short-lived `ws<n>/<issue>-<slug>` branches, PR review rules as in MEP §21 | APPROVED | 24 Sep 2026 | TEAM_WORKSTREAMS §3; MEP §21 | Repository | W01-03 |
| DEC-055 | Workstreams and owners as in [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md) (report §24 allocation) | APPROVED (D10) | 24 Sep 2026 | FR D10 | Team | — |
| DEC-064 | **Merging while one person works.** A PR merges into `main` only when all of these hold: CI is green; an automated code-review pass has run and each finding is fixed or answered; the lead gives the go for that PR. No second human reviewer is available, so the approval rules of MEP §21.2 are not met, and each merged PR says so. Nothing is force-pushed. | DECIDED (lead) | 19 Nov 2026 | Lead's decision, 19 Nov 2026 | Repository (DEC-054) | Order: PR #1, then PRs #2 and #3. Week 3 branches merge only after Gate 2 is signed (MEP §7: Week 3 depends on Gate 2); the gates are unchanged. |

---

## 3. Open items (facts not yet available — not decisions)

| # | Item | Owner | Needed by | Blocks |
|---|---|---|---|---|
| O-1 | Deployment server identity and size (university server or cloud VM; vCPU and RAM) | WS5 via the mentor | W05 | W05-06 staging (laptop-staging fallback per MEP §20.2) |
| O-2 | Git hosting platform and team accounts, for branch protection, CODEOWNERS teams and the board. **5 Oct 2026:** hosting exists (GitHub organisation `Nyayam`, repository `Nyayam/Nyayam`). Protection cannot be enforced on the current plan (private repository, free organisation). CODEOWNERS teams do not exist. See the [gate review addendum](status/W02_GATE_REVIEW.md#addendum--5-oct-2026-first-github-ci-run-and-repository-settings) | WS6 | W02 | W01-03 protection sub-item; W01-07 live board |
| O-3 | University calendar (exams, holidays) mapped to W1–W20 | WS6 | W02 | W01-07 calendar |
| O-4 | Whether the comprehension and usability studies need university ethics approval | WS6 → mentor | W06 (before the W8 pilot) | W08-02, W09-02 |
| O-5 | Confirmation of DEC-049 (headless UI) by WS1 and the team | WS1 | W03 (before W03-10) | Choice of dialog and disclosure primitives |
| O-6 | Official-domain allow-list lacks consumeraffairs.gov.in and edaakhil.nic.in (Gate review F-1). **DECISION REQUIRED**, proposal [P-1](proposals/W02_DECISIONS_REQUIRED.md#p-1--official-domain-allow-list-o-6--decision-required) | WS5 + WS4 | W03 (before W03-06 drafts) | Plain summaries naming them. **Closed 19 Nov 2026** by DEC-058 |
| O-7 | Storage for `verify:` flags and for Source-owned `SUPERSEDES` edges in DATABASE_SCHEMA (Gate review F-2). **DECISION REQUIRED**, proposal [P-2](proposals/W02_DECISIONS_REQUIRED.md#p-2--verify-flags-and-source-owned-edges-o-7--decision-required) | WS5 + WS2 | W03 (before W03-02) | `ks import`; migration 0002. **19 Nov 2026:** the flags half is decided by DEC-059. Still open: storage for Source-owned `SUPERSEDES` edges, chosen in W03-02 |
| O-8 | How content handles the E-Commerce (Amendment) Rules 2026, in force 1 Jan 2027 (W02-09 V-02, Gate review F-3). **DECISION REQUIRED (legal)**, proposal [P-3](proposals/W02_DECISIONS_REQUIRED.md#p-3--e-commerce-amendment-rules-2026-o-8--decision-required-legal) | WS4 + mentor | W04 (before review round 1) | Step 3 and step 5a approval. **Closed 19 Nov 2026** by DEC-060 (mentor to be informed) |
| O-9 | Team request to "build our own model" (25 Sep 2026). DEC-030 (mentor-approved) currently defines "own ML" as open pre-trained models run locally plus a team-trained classifier. Also confirm that "no API" means no third-party AI API, not the project's own FastAPI. **DECISION REQUIRED (mentor)**, proposal [P-4](proposals/W02_DECISIONS_REQUIRED.md#p-4--we-want-to-build-our-own-model-o-9--decision-required-mentor) | Team + mentor | W03 (before W03-08) | Classifier packaging (W03-08), retraining plan (W09-03); no change to the working system until decided. **4 Oct 2026:** Swastik Singh (WS2 lead) clarified the intent (no external AI APIs; own FastAPI allowed; local ML; a team-trained component), which matches option 0. Mentor confirmation still required ([status](proposals/W02_DECISIONS_REQUIRED.md#status--5-oct-2026)). **Closed 19 Nov 2026** by DEC-061 (mentor to be informed) |
| O-10 | Whether an optional, isolated **Advanced Visualization Layer** (any suitable rendering technology, per approved feature) may sit beside the unchanged lightweight core baseline. DEC-044 stays in force, unchanged, until decided. **DECISION REQUIRED**, proposal [P-5](proposals/W03_DECISIONS_REQUIRED.md#p-5--advanced-visualization-layer-o-10--decision-required) (proposed DEC-056 superseding DEC-044, and draft ADR-0013) | Team at an iteration review; mentor informed, and mentor approval per production feature (Tier B, DEC-045); review-lab experiments need no separate approval once the architecture is accepted | Before any advanced-rendering dependency is added, including on a prototype branch | Every Canvas/WebGL/WebGPU or similar prototype; nothing in the W03–W05 core work. **Closed 5 Oct 2026: decided as DEC-056 (ADR-0013).** |
| O-11 | Scroll-driven motion: baseline §6.3 bans "motion tied to scroll position", while MEP §11.2/§11.4 allow a CSS scroll-driven "Scroll overview" (P1, if kept). **DECISION REQUIRED**, proposal [P-6](proposals/W03_DECISIONS_REQUIRED.md#p-6--scroll-driven-motion-one-wording-o-11--decision-required) | WS1 + team | Before any scroll-driven prototype; at the latest before W14-02 | Scroll-driven overview (W14-02). **Closed 5 Oct 2026: decided as DEC-057.** |
| O-12 | M0 durations: DEC-046 and BL §6.2 allow M0 transitions "≤ 250 ms", while the approved MEP §11.2 class table and the motion tokens (`frontend/src/motion/tokens.js`) use Focus 250–350 ms (300), Branch 240–300 ms (260), Completion ≤ 400 ms (360) and Enter/exit ≤ 400 ms in total. Two approved texts disagree, and aligning them changes either DEC-046 or the motion classes (a spec PR, §4.3). Found in the P-5 review (X-1) | WS1 + team | Before the slice UX/motion pass (W08-01) | T-MO-03 class limits |

---

## 4. Change policy

1. A decision in §2 changes only through a **new** entry that marks the old one `SUPERSEDED`. Entries are never edited silently; typo fixes are noted in the change log.
2. Architectural changes need an ADR (`docs/ADR/`), accepted by the team at an iteration review. Changes to C1–C4 also need the mentor.
3. Interface changes (API, knowledge schema, ML service interfaces, motion classes) need a spec PR **before** code (MEP §21.5).
4. `DECIDED (W1)` and `PENDING TEAM CONFIRMATION` entries become `APPROVED` or `SUPERSEDED` (or are withdrawn) at the next iteration review.
5. Every PR that implements or depends on a decision references its `DEC-` ID in the description.

---

## 5. Decision / ADR / spec cross-reference

| ADR | Title (short) | Status | Decisions |
|---|---|---|---|
| [ADR-0001](ADR/ADR-0001-modular-monolith-python-backend.md) | Modular monolith, Python backend | Accepted (24 Sep 2026) | DEC-010, DEC-011, DEC-015 |
| [ADR-0002](ADR/ADR-0002-frontend-react-vite.md) | React + JavaScript/JSX SPA (Vite); React Flow secondary | Accepted, revised (24 Sep 2026) | DEC-040…DEC-049 |
| [ADR-0003](ADR/ADR-0003-postgresql-single-datastore.md) | PostgreSQL single datastore | Accepted (24 Sep 2026) | DEC-012 |
| [ADR-0004](ADR/ADR-0004-knowledge-graph-in-postgres.md) | Knowledge graph in PostgreSQL | Accepted (24 Sep 2026) | DEC-013 |
| [ADR-0005](ADR/ADR-0005-knowledge-versioning-and-releases.md) | Versioning and releases | Accepted (24 Sep 2026) | DEC-014 |
| [ADR-0006](ADR/ADR-0006-situation-classifier.md) | Situation classifier | Accepted (24 Sep 2026) | DEC-033 |
| [ADR-0007](ADR/ADR-0007-local-retrieval.md) | Local retrieval | Accepted (24 Sep 2026) | DEC-034 |
| [ADR-0008](ADR/ADR-0008-explanation-strategy.md) | Explanation strategy | Accepted (24 Sep 2026) | DEC-035, DEC-036, DEC-037 |
| [ADR-0009](ADR/ADR-0009-model-serving-and-isolation.md) | Model serving and isolation | Accepted, revised (24 Sep 2026) | DEC-031, DEC-036, DEC-051 |
| [ADR-0010](ADR/ADR-0010-admin-auth-sessions.md) | Admin auth sessions | Accepted (24 Sep 2026) | DEC-017 |
| [ADR-0011](ADR/ADR-0011-content-authoring-bootstrap.md) | Content authoring bootstrap | Accepted (24 Sep 2026) | DEC-016 |
| [ADR-0012](ADR/ADR-0012-deployment-docker-compose.md) | Docker Compose deployment | Accepted, revised (24 Sep 2026) | DEC-050…DEC-053 |
| [ADR-0013](ADR/ADR-0013-advanced-visualization-layer.md) | Advanced Visualization Layer beside a lightweight core baseline | Proposed: Approved by Swastik Singh (WS2 lead); pending team confirmation at the next iteration review | DEC-056 (supersedes DEC-044) |

| Spec | Decisions it implements |
|---|---|
| [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md) | DEC-010…DEC-016, DEC-031, DEC-040, DEC-050 |
| [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) | DEC-013, DEC-014, DEC-020…DEC-022 |
| [API_SPECIFICATION.md](API_SPECIFICATION.md) | DEC-018, DEC-019, DEC-041 |
| [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) | DEC-034…DEC-037 |
| [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) | C3, C6, DEC-017, DEC-023, DEC-031, DEC-032, DEC-051…DEC-053 |
| [TESTING_STRATEGY.md](TESTING_STRATEGY.md) | C1, C3, C7, DEC-041 |
| [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) | DEC-018, DEC-019, DEC-022, DEC-042…DEC-048, DEC-056, DEC-057 |

---

## 6. Change log

| Date | Change |
|---|---|
| 24 Sep 2026 | Register created (W01-01). Approvals recorded per the team lead's confirmation. DEC-049 (headless UI) decided from W1 CSP evidence and awaiting confirmation. |
| 25 Sep 2026 | **Gate reviews (W02-12), [W02_GATE_REVIEW.md](status/W02_GATE_REVIEW.md):** Gate 1 **BLOCKED**: `/healthz`, `/readyz` and the offline profile pass from a clean checkout, but only 1/6 laptops is verified, and CI has not yet run on GitHub (branch not pushed). Gate 2 **PASS** on every criterion, WS2 + WS4 sign-off pending. O-2 update: GitHub hosting exists (KanoonSetu/kanoonsetu); branch protection is still not configured. Open items O-6…O-8 added. No decision or constraint changed. |
| 25 Sep 2026 | **Project renamed from KanoonSetu to Nyayam** (team decision, name only). Changed in living documents, code, configuration and identifiers: packages `nyayam-backend` / `nyayam-frontend`; database `nyayam`; roles `nyayam_owner` / `nyayam_app`; Compose project `nyayam` and images `nyayam/*`; the plan is now [NYAYAM_MASTER_EXECUTION_PLAN.md](NYAYAM_MASTER_EXECUTION_PLAN.md). **Unchanged by decision:** the approved report, its figures, timeline and source audit (`KanoonSetu_*`); historical documentation; feasibility evidence and prototype code; dated status records and change-log entries; the GitHub organisation/repository (`KanoonSetu/kanoonsetu`) and CODEOWNERS handles, which change only if the organisation is renamed. No decision, constraint or scope changed. |
| 25 Sep 2026 | **Week-2 remediation pass.** Frontend cold-start test fixed (root cause measured), dataset v2 checker completed (±15% class balance), two case-sensitive links fixed, CI job commands verified on Linux. Proposals P-1…P-4 written for O-6…O-9 ([W02_DECISIONS_REQUIRED.md](proposals/W02_DECISIONS_REQUIRED.md)). No approved decision changed. |
| 5 Oct 2026 | **PR #1 opened; first GitHub CI run green** (4/4 jobs at `6ed1220`). Gate 1 still BLOCKED (laptops 1/6; WS5 and WS6 not signed); Gate 2 still PASS — SIGN-OFF PENDING. Repository findings: protection not enforceable on the current plan; CODEOWNERS teams missing; two invitations expired. P-1 and P-2 implemented on proposal branches, **not approved**. P-4 clarification recorded, mentor confirmation pending. No decision was taken. |
| 5 Oct 2026 | **Open items O-10 and O-11 added**, with proposals P-5 (Advanced Visualization Layer: proposed DEC-056 to supersede DEC-044 by restating its rule for the core layer, plus draft ADR-0013) and P-6 (scroll-driven motion wording) in [W03_DECISIONS_REQUIRED.md](proposals/W03_DECISIONS_REQUIRED.md). Other contradictions found are recorded there (X-1…X-8). **No decision changed:** DEC-044 remains `APPROVED` and in force. |
| 5 Oct 2026 | **DEC-056 and DEC-057 recorded; DEC-044 `SUPERSEDED`.** Approved by Swastik Singh (WS2 lead), who reviewed proposals P-5 and P-6 and directed this record; **team confirmation at the next iteration review is pending** (§4.2), and the mentor has not yet been informed (ADR-0013 *Actions*). DEC-044's text is unchanged; its rule continues for the core layer inside DEC-056. New [ADR-0013](ADR/ADR-0013-advanced-visualization-layer.md) (Advanced Visualization Layer). O-10 and O-11 closed; O-12 (M0 durations, X-1) opened. Living documents updated to match: MEP §1.3, §11.1, §11.2, §11.4, §11.6, §11.7, §11.9, §19 and its change log; BL §3.1, §6.3, §6.6, §10.2; ADR-0002; the ADR index; TECHNICAL_SPECIFICATION §4; TESTING_STRATEGY; BACKLOG; `frontend/README.md`. Documentation only: no code or dependency changed. |
| 5 Oct 2026 | **Status wording corrected** for consistency with §4.2: DEC-056 and DEC-057 are `PENDING TEAM CONFIRMATION` (approved by Swastik Singh, WS2 lead; pending team confirmation at the next iteration review), not `APPROVED`; ADR-0013 is *Proposed* until that confirmation is recorded; DEC-044 stays `APPROVED` until then. The status value `PENDING TEAM CONFIRMATION` is added to the status table. No rule changed. |
| 19 Nov 2026 | **From 19 Nov 2026 the WS2 lead works on the project alone.** The lead decided DEC-058 (P-1, the allow-list), DEC-059 (P-2, the `verify` flags), DEC-060 (P-3, the 2027 rule change), DEC-061 (P-4, the own-model question), DEC-062 (second-person legal checks; not yet in effect), DEC-063 (dataset v2 authorship) and DEC-064 (merging). Closed: O-6, O-8, O-9. O-7 is now open only for `SUPERSEDES`. The mentor is still to be informed of DEC-060 and DEC-061. **The gates keep their named sign-offs** (the lead's choice): Gate 1 stays BLOCKED, Gate 2 stays PASS — SIGN-OFF PENDING. No sign-off is recorded. DEC-056 and DEC-057 are reserved for the pending P-5 proposal (local branch `proposal/P-5-advanced-visualization-layer`). |
