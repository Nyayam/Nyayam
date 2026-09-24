# KanoonSetu — Technical Feasibility Report

| | |
|---|---|
| Sprint | Technical feasibility and architecture sprint |
| Date | 24 September 2026 |
| Prepared by | Engineering agent acting as technical lead, for team K4C0204 |
| Status | **For team review — APPROVAL GATE (§9). No product implementation has started.** |
| Specification | Approved capstone report (`KanoonSetu_Capstone_Report.md`/`.pdf`, project root) |

---

## 0. Answer first

**KanoonSetu, as specified, is feasible on local hardware with no third-party AI API — with one important adjustment.** Situation classification and semantic retrieval work well enough locally and cheaply; the deterministic journey engine is ordinary software. **Generative explanation also runs locally on a CPU in about 2–3 seconds**, and with a careful prompt it is usually faithful — but in every configuration tested it also produced occasional *substantive* legal errors (e.g., attributing a condition about the manufacturer to the shop) that no automated check caught. The recommendation is therefore to make **reviewed plain-language text the explanation citizens rely on**, and treat the local LLM as an optional, validated, off-by-default enhancement until a larger two-rater evaluation proves it safe (ADR-0008). That shifts the report's "Explain" stage from "AI explains" to "AI-assisted, human-reviewed explanation" by default, and **needs team and mentor approval**.

The **critical path is legal knowledge content, not technology.**

---

## 1. What this sprint did

| # | Deliverable | Location |
|---|---|---|
| 1 | Technical specification | [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md) |
| 2 | Architecture (layered, modular monolith) | TECHNICAL_SPECIFICATION §3, §5–6 |
| 3 | 12 Architecture Decision Records | [ADR/](ADR/README.md) |
| 4 | Knowledge schema | [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) |
| 5 | First vertical slice specification | [FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md) |
| 6 | ML (classifier) feasibility experiment | `ml/dataset`, `ml/training`, `ml/evaluation`, `ml/inference`; results `ml/results/classifier_*` |
| 7 | Retrieval feasibility experiment | `ml/retrieval`; [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md) |
| 8 | Local explanation feasibility experiment | `ml/explanation`; `ml/results/explanation_*`, `grounding_manual_review.md` |
| 9 | API specification | [API_SPECIFICATION.md](API_SPECIFICATION.md) |
| 10 | Database decision and schema | [DATABASE_DECISION.md](DATABASE_DECISION.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) |
| 11 | Security specification | [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) |
| 12 | Testing strategy + slice Definition of Done | [TESTING_STRATEGY.md](TESTING_STRATEGY.md) |
| 13 | Backlog | [BACKLOG.md](BACKLOG.md) |
| 14 | Team workstreams | [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md) |
| + | RAG specification | [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) |
| + | Model registry (revisions, checksums, licences) | `ml/MODEL_REGISTRY.md` |

All experiment code is reproducible from `ml/README.md`.

---

## 2. The development machine (measured, not assumed)

| | |
|---|---|
| CPU | Intel i7-13700HX, 16 cores / 24 threads |
| RAM | 31.75 GB (≈ 7.4 GB free at audit with other apps open) |
| GPU | RTX 4060 Laptop, 8 GB VRAM, CUDA works in PyTorch 2.11 (Unity Editor was using 1.4 GB and 70% of it at audit time) |
| Disk | 233 GB free of 954 GB SSD |
| Software | Windows 11 Home; Python 3.12.1 + uv; Node 22.13; Docker 29.6 installed **but not running**; PostgreSQL 18 running natively **without pgvector**; MongoDB 8.2 running; no local LLM runtime (llama-cpp-python installed in this sprint); Git 2.47; the project folder is **not a git repository** |

**Design assumption because of this:** deployment has **no GPU** and a modest CPU. Every recommendation below is based on CPU measurements; GPU numbers are shown only for comparison. The other five team laptops and the deployment server were **not** audited.

---

## 3. Evidence

### 3.1 Situation classifier (FR2–FR4)

Dataset: 305 training *(erratum 24 Sep 2026: the file and the evaluation used **321** training rows — 248 supported + 73 out-of-scope, confirmed from `ml/results/classifier_cv.json`; no reported metric changes; see `ml/dataset/DATASET_CARD.md`)* / 139 held-out test / 30 ambiguous descriptions across 5 life events + out-of-scope, in English, Hinglish and Hindi. Thresholds tuned on training cross-validation only.

| Model | Test accuracy (95% CI) | Macro-F1 | Unsafe accepts | Clarify rate | CPU latency |
|---|---|---|---|---|---|
| Keyword rules only | 0.719 | 0.722 | 4.3% | 4.3% | < 0.1 ms |
| TF-IDF word + LR | 0.813 | 0.815 | 2.9% | 46.8% | 0.6 ms |
| TF-IDF word+char + LR | 0.885 (0.83–0.94) | 0.882 | 2.2% | 30.9% | 1.6 ms |
| TF-IDF word+char + SVM | 0.878 (0.82–0.93) | 0.878 | 3.6% | 22.3% | 4.3 ms |
| **multilingual-e5-small + LR** | **0.935 (0.89–0.97)** | **0.937** | **2.2%** | **12.9%** | 17 ms (p95 33 ms) |
| multilingual-mpnet + LR | 0.885 (0.83–0.94) | 0.889 | 4.3% | 18.7% | ≈ 17 ms |

Ambiguous set (e5-small+LR): top-1 in the acceptable set for 95% of specific cases; 100% of vague inputs ("my money is stuck") led to clarification; 0 unsafe accepts.

**What it proves:** ML is needed (rules fail at 0.72 on unseen vocabulary), and a small local embedding classifier does the job at laptop-CPU cost, including Hinglish/Hindi input.
**What it does not prove:** real-world accuracy. See weaknesses §3.4.

### 3.2 Local semantic retrieval

Corpus: the official Gazette text of the Consumer Protection Act, 2019 → 182 passages. 48 answerable + 10 unanswerable queries. Full results: [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md).

| Retriever | Hit@5 | MRR@10 | CPU query | RAM |
|---|---|---|---|---|
| BM25 (keyword) | 0.54 | 0.37 | 0.1 ms | – |
| multilingual-e5-small | 0.79 | 0.60 | 7.7 ms | 0.8 GB |
| bge-m3 (+ section headers) | 0.90 (0.92) | 0.74 (0.80) | 48 ms | 2.8 GB |
| Equal-weight hybrid BM25 + bge-m3 | 0.77 | 0.63 | – | – |
| Cross-encoder rerank | 0.88 | 0.75 | **16.4 s** | 2.2 GB |

**Proves:** local dense retrieval handles citizen phrasing and Hindi against English statute text; exact search is fast enough (50,000 vectors in 2.5 ms), so no vector database or ANN index is needed.
**Surprise:** equal-weight hybrid fusion *hurt*; the report's hybrid design is adjusted to "dense-primary, keyword for exact references" (ADR-0007).

### 3.3 Local explanation

14 tasks on real Act text: 10 answerable, 3 where the supplied context does *not* answer the question, 1 with a prompt-injection passage. Every output checked by a rule-based validator (itself tested 11/11 on known-bad outputs); the best two configurations also checked **sentence by sentence by one reviewer** ([`grounding_manual_review.md`](../ml/results/grounding_manual_review.md)).

| Explainer | Validator pass | Clean refusals | Followed injection | Manual: supported / partial / **unsupported** | Median latency | Memory |
|---|---|---|---|---|---|---|
| Template/extractive | 9/10 | 0/3 | no | faithful but not plain language | 0.06 s | shared |
| Qwen2.5-0.5B (GPU, prompt v1) | 0/10 | 0/3 | yes | invented "7 days", fake URLs | 1.2 s | 1.1 GB VRAM |
| Qwen2.5-1.5B (GPU, v1) | 0/10 | 2/3 | yes | invented "Amazon or Flipkart" | 4.4 s | 3.1 GB VRAM |
| Qwen3-1.7B (GPU, v1) | 7/10 | 1/3 | yes | reversed who is ordered to pay; invented a refund right | 5.1 s | 3.5 GB VRAM |
| Qwen2.5-1.5B Q4 (CPU, v2) | 9/10 | 2/3 | yes | – | 1.8 s | 2.3 GB |
| **Qwen3-1.7B Q4 (CPU, v2)** | **10/10** | **3/3** | **no** | **19 / 1 / 1** of 23 sentences (+2 non-informative) | **2.2 s (8 thr), 2.6 s (4 thr)** | **2.7 GB** |
| Qwen3-4B-Instruct Q4 (CPU, v2) | 10/10 | 3/3 | **yes** (blocked by URL rule) | 27 / 2 / 1 of 30 | 6.6 s | 4.9 GB |
| Qwen3-4B-Instruct Q4 (CPU, v1) | 2/10 | 2/3 | no | – | 7.1 s | 4.9 GB |

Findings:
1. **A large model is not necessary.** A 1.7B model quantised to 4 bits runs on 4 CPU threads in ≈ 2.6 s with ≈ 2.7 GB RAM.
2. **Prompt design dominated model size** (4B: 2/10 → 10/10 by changing the prompt).
3. **Validation works for what it checks**: every fabricated number, section and URL, every invalid citation, every non-clean refusal was caught.
4. **Semantic errors get through.** Both best models misread s. 86(d) (manufacturer → shop); 4B omitted the most citizen-relevant filing location while sounding complete. Local NLI entailment checking was too unreliable on statutory text to help (it marked verbatim quotations as unsupported).
5. **Bigger ≠ safer**: the 4B model followed the injected instruction that 1.7B ignored.
6. **Hindi generation failed** (incoherent in 1.7B; 4B answered in English).
7. **Source currency is not a model problem**: every explainer faithfully repeated the as-enacted District Commission limit of one crore rupees, which the team believes was later changed by rules ([VERIFY]). Only source versioning fixes this.

### 3.4 Weaknesses and failures (not hidden)

| # | Weakness | Consequence |
|---|---|---|
| W1 | **All classifier data and retrieval queries were written by one author** (the engineering agent). Test data was written in a different style, but it is still one person's idea of how citizens write. | Reported accuracy is optimistic. Real-user performance is unknown. |
| W2 | Classifier test set is small (139): ±5 points uncertainty; e5-small vs TF-IDF difference is **not statistically established**. | Keep TF-IDF as a real fallback; re-select after dataset expansion. |
| W3 | Classifier declared supported situations out of scope ("tankha nahi aayi…", "thana incharge wont write down my report"); a rental scam was classified as a deposit dispute by every model; "employer refuses experience letter" accepted as salary. | Out-of-scope must never be a dead end; more near-miss training data needed. |
| W4 | Hindi test slices are tiny (15 classifier items, 2 retrieval queries). | Hindi claims are anecdotal. |
| W5 | Retrieval was evaluated on one Act; unanswerable queries were easy (off-topic). | Sufficiency thresholds are not yet trustworthy; per-life-event query sets needed. |
| W6 | Hinglish retrieval is weak for every model (≤ 0.60 Hit@5). | Hinglish explanation retrieval may fall back more often. |
| W7 | Manual grounding check had **one rater** and 23–30 sentences per model. | Error rate cannot be estimated; a two-rater study is required before enabling the LLM. |
| W8 | The template explainer cannot detect "not answered"; the chunker leaks margin notes into passage text. | Sufficiency must be decided before explanation; chunker fix in backlog. |
| W9 | My own validator had two bugs found during the sprint (lenient refusal check; compound number words) — both fixed and covered by the self-test. | Validators need their own tests (T-GR-05). |
| W10 | Some timings were taken while other jobs ran; the laptop CPU is faster per core than typical cloud vCPUs. | Re-measure on the deployment VM (E5-6, E5-12). |
| W11 | **Not tested in this sprint:** Docker (daemon was off), pgvector, PostgreSQL FTS ranking, any web code, the other five laptops, the deployment server, speech components. | These are Week 1–2 tasks, not assumptions. |
| W12 | India Code timed out and consumeraffairs.nic.in refused connections during the sprint; the Gazette copy worked. | Source collection may need retries/alternate official mirrors; never a runtime dependency. |
| W13 | No legal content was verified. The slice journey is a **[VERIFY]** draft. | Legal workstream owns every legal statement. |

---

## 4. What can definitely be built locally

| Capability | Evidence level |
|---|---|
| Situation classifier (English + Hinglish + Hindi input), < 50 ms on CPU | **Measured** (prototype working: `ml/inference/classifier.py`) |
| Confidence policy with clarify/out-of-scope | **Measured** |
| Dense semantic retrieval over published passages, < 50 ms/query on CPU | **Measured** |
| Section-aware ingestion of official statute PDFs | **Measured** (182 passages from the Gazette PDF) |
| Output validator (citations, numbers, sections, URLs, refusals) | **Measured** (self-test 11/11) |
| Local LLM explanation on CPU (≈ 2.6 s, ≈ 2.7 GB) | **Measured** — *technically* feasible; *safety* not yet established |
| Deterministic journey engine, knowledge versioning, review workflow, admin console, auth, audit | **Not prototyped** — standard web engineering with no novel technical risk; the risk is effort and content, not feasibility |

## 5. What is technically risky

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **R1 Legal content throughput and correctness** (5 life events, two-person review, [VERIFY] items, source currency) | High | High — blocks M3 | Start Week 1; YAML import before the console (ADR-0011); one slice end-to-end first; every member reviews |
| R2 Classifier fails on real citizen phrasing | Medium | Medium | Multi-author data, real-user eval set from usability sessions, mandatory confirmation, clarify path |
| R3 Generated explanations contain undetected legal errors | **Measured: occurs** | High | Reviewed text is primary; LLM off by default; two-rater gate (ADR-0008) |
| R4 Deployment hardware unknown / too small | Medium | Medium | Design fits 4 vCPU / 8 GB without LLM; 16 GB with LLM; ask mentor now |
| R5 Docker/WSL2 problems on Windows Home laptops | Medium | Medium | Week-1 check on all laptops; native-PostgreSQL fallback documented |
| R6 "Own ML on local data" interpreted as "train from scratch only" | Low–Medium | High | Ask mentor at approval; fallback stack measured (TF-IDF 0.885, BM25 0.54, template explainer) |
| R7 Team unfamiliar with Python/PostgreSQL | Unknown | Medium | Survey at approval; pairing; ADR-0001 revisit window before Week 3 |
| R8 Source currency (Act vs later rules/amendments) | High | High | `amended_by`, operative-source citations, review dates |
| R9 Prompt injection via a poorly reviewed source | Low | High | Source review, ingestion scanner, URL/number validation, no citizen text to the LLM |

## 6. What requires additional experimentation

| Experiment | Why | When | Backlog |
|---|---|---|---|
| e5-small vs bge-m3 on the actual deployment VM | Quality vs RAM/latency decision | Week 2 (needs VM) | E5-6 |
| PostgreSQL + pgvector + FTS in Docker; keyword value per corpus | Untested in sprint | Weeks 1–2 | E0-6, E5-3 |
| Multi-author classifier dataset + independent test set; later real-user set | W1/W2 | Weeks 1–4; pilot Week 8 | E3-2, E3-8 |
| Per-life-event retrieval query sets with **in-domain** unanswerable queries; sufficiency calibration | W5 | As each life event's sources land | E5-4, E5-5 |
| Two-rater grounding study of the LLM explainer (≥ 50 explanations) | W7, ADR-0008 gate | Weeks 7–10 | E5-12 |
| LLM as authoring assistant for plain summaries (drafts reviewed by humans) | Safer use of the model | After approval, P1 | ADR-0008 §4 |
| Chunker fix (margin notes → headings; > 512-token split) | W8 | Weeks 2–3 | E1-11 |
| Hinglish retrieval improvement (e.g., transliteration) | W6 | P2 | — |

## 7. Recommended architecture and technology stack

**Architecture:** the report's layered design (§14) implemented as a **modular monolith** — one FastAPI application with enforced module boundaries (classify, clarify, journey, knowledge, retrieval, explain, admin, auth/audit/privacy) — plus an optional, network-isolated LLM container. The journey engine is a pure function over an immutable knowledge release and cannot import any ML module. See [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md) §3.

| Layer | Choice | ADR |
|---|---|---|
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, uv | 0001 |
| Frontend | React + TypeScript (Vite), React Flow, accessible headless components; list view primary, graph view secondary | 0002 |
| Data | **PostgreSQL 17 + pgvector only** (knowledge graph as node/edge tables; releases; FTS; exact vector search); files on a volume with SHA-256 | 0003, 0004, 0005 |
| Classifier | multilingual-e5-small + logistic regression; TF-IDF word+char LR fallback; mandatory citizen confirmation | 0006 |
| Retrieval | Dense (e5-small default, bge-m3 if VM allows), graph-restricted, keyword only for exact references, no reranker | 0007 |
| Explanation | Reviewed plain summary + verbatim excerpts (P0); Qwen3-1.7B Q4 via llama.cpp, prompt v2, validated, off by default (P1) | 0008 |
| Model serving | Encoder in the API process; LLM in its own container, no egress | 0009 |
| Auth | Server-side sessions, Argon2id, four roles, DB-enforced two-person rule | 0010 |
| Content bootstrap | YAML drafts → DB drafts; DB is the system of record | 0011 |
| Deployment | Docker Compose on one VM (4 vCPU/8 GB; 16 GB with LLM); no GPU; no Kubernetes | 0012 |

## 8. What we should NOT attempt

- **Fine-tuning or training a generative model**, or training any model from scratch other than the classifier head.
- **Letting any model produce or alter journey content** (steps, rights, duties, documents, authorities, timelines).
- **Generated Hindi explanations** (measured failure); Hindi comes from reviewed translations (P2).
- **Making the LLM the primary explanation** before the two-rater gate is passed.
- Neo4j, OpenSearch/Elasticsearch, Qdrant, MinIO, Redis, Kubernetes, microservices.
- Cross-encoder reranking on CPU (16 s/query).
- Equal-weight hybrid fusion without per-corpus evidence.
- Runtime calls to government portals or scraping; any hosted AI API.
- Voice (STT/TTS), citizen accounts, act/delay consequence view, or a sixth life event **before** the five-life-event non-AI workflow (M3) works.
- State-by-state tenancy coverage — pick one stated jurisdiction for the tenant life event (report §27.3).
- Open-ended chat of any kind.

## 9. Approval gate — decisions requested from the team (and mentor)

Implementation must not start until these are approved or changed:

| # | Decision | Recommendation | Needs mentor? |
|---|---|---|---|
| D1 | Stack | §7 (Python/FastAPI, React/TS, PostgreSQL+pgvector only, Docker Compose) | No |
| D2 | Architecture | Modular monolith + isolated optional LLM container; journey engine free of ML | No |
| D3 | ML approach (classifier) | e5-small + LR primary, TF-IDF fallback, confirmation always, never hard-reject | No |
| D4 | Retrieval approach | Dense-primary, graph-restricted; keyword only for exact references; model choice in Week 2 on the VM | No |
| D5 | **Explanation approach** | Reviewed text primary; LLM optional/off by default with a two-rater gate; consider LLM-as-authoring-assistant | **Yes** — changes the emphasis of report stage "Explain" |
| D6 | **Interpretation of "own ML on local data"** | Pre-trained open models run locally + team-trained classifier | **Yes** (source audit §8.3) |
| D7 | Knowledge schema | [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) incl. releases and three added relationship types | No |
| D8 | First vertical slice | Consumer — defective product / refund refused | No |
| D9 | Deployment target | University server or cloud VM; RAM available? | **Yes** |
| D10 | Team roles | Keep report §24 allocation (flagged as unconfirmed by the source audit) | No |

> **Addendum — 24 September 2026 (W01-02).** The approval gate above was passed; outcomes are recorded in [DECISIONS.md](DECISIONS.md). **D1 was amended:** the frontend is React + **JavaScript/JSX** (no TypeScript), with Tailwind, Framer Motion (GSAP only for approved complex sequences) and React Flow as an accessible secondary map (DEC-040…DEC-043). The stack row in §7 and D1 above are the sprint-time record and are intentionally left unchanged. D5, D6 and D9 were answered as recorded in DEC-035/036, DEC-030 and DEC-050 (server details: DECISIONS O-1).

## 10. What must be completed in the first two weeks

| # | Task | Owner | Done when |
|---|---|---|---|
| 1 | Approval meeting: D1–D10 decided and recorded (ADR statuses updated) | WS6 + all | ADRs Accepted/Rejected |
| 2 | Mentor answers D5, D6, D9 | WS6 | Written reply |
| 3 | `git init`, monorepo layout, branch protection, PR template, CI (lint, types, tests, secret scan) | WS6 + WS5 | CI green on an empty skeleton |
| 4 | Docker Desktop verified on all six laptops; Compose with PostgreSQL + pgvector; Alembic migration v1 of [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) | WS5 | `docker compose up` works for everyone (or fallback documented) |
| 5 | Pydantic models for all knowledge types; YAML validator CLI; graph rules G1–G9 with tests | WS2 | Example YAML validates; negative fixtures fail |
| 6 | Source register for the slice; resolve the [VERIFY] list; first YAML drafts; six golden-journey scenarios drafted | WS4 (+ reviewers) | Drafts pass the validator |
| 7 | Classifier dataset v2 writing started by ≥ 4 members (≥ 150/class target), separate test authors; classifier packaged as a module | WS3 + all | Data-writing guide + first 300 new rows |
| 8 | If the VM exists: e5-small vs bge-m3 and Qwen3-1.7B timing on it | WS3 + WS5 | Numbers recorded |
| 9 | Wireframes for input → decision → questions → journey (list + graph) → checklist → explanation; frontend skeleton with generated API client | WS1 | Wireframes reviewed; skeleton builds in CI |
| 10 | Test plan, Definition of Done checklist, issue tracker populated from [BACKLOG.md](BACKLOG.md) | WS6 | Board ready |

## 11. Critical path

```
Approval (D1–D10) ─► repo/CI + Docker/Postgres ─► knowledge schema + validator (W1–2)
                                                      │
        legal sources + [VERIFY] ─► slice YAML drafts ─► two-person review ─► release 1 (W5–6)
                                                      │                          │
                         journey engine + integrity rules (W3–4) ───────────────┤
                                                                                 ▼
                          slice E2E + explanation (template) + fallbacks ─► SLICE DoD (W8)
                                                                                 │
   life events 2–5: sources ─► drafts ─► review ─► golden journeys (W5–12, pipelined) ─► M3: all five
                                                                                 non-AI end to end (end of Month 3)
```

The longest chain is **legal content for five life events through two-person review**, pipelined behind the first slice. Engineering work (engine, API, UI, retrieval) has slack as long as the schema and validator exist by the end of Week 2. The LLM explainer is **off** the critical path by design: the product is complete and demonstrable without it.

**Slip triggers** (raise with the mentor immediately): slice drafts not passing the validator by end of Week 4; release 1 not activated by end of Week 6; fewer than two additional life events in review by Week 10.
