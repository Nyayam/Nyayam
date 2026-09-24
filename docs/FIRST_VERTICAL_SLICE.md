# KanoonSetu — First Vertical Slice

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Selected life event | **Consumer — Defective product / refund refused** (`consumer_refund`, `LE-CONS-0001`) |
| Target | Complete end to end (per the Definition of Done in [TESTING_STRATEGY.md](TESTING_STRATEGY.md) §15) by the end of Week 8 |

> **All legal content in this document is a DRAFT engineering placeholder** that shows the *shape* of the slice. Only the quoted text of the Consumer Protection Act, 2019 was read from the Gazette during this sprint. Every step, authority, document and time limit must be researched, structured and reviewed by the legal-knowledge workstream before publication. Items marked **[VERIFY]** are the engineering team's current understanding and have **not** been checked against an official source.

---

## 1. Why this life event first

| Criterion | Consumer refund | Salary not paid | Tenant deposit | Cyber fraud | Police complaint |
|---|---|---|---|---|---|
| Single central law, little state variation | **Yes** — Consumer Protection Act, 2019 applies across India | Partly — labour law enforcement and rules vary by state [VERIFY] | **No** — tenancy is largely state law; the Model Tenancy Act, 2021 is a model, not binding everywhere | Partly | Partly — procedure is central (BNSS, 2023) but practice varies |
| Official source text available and machine-readable | **Yes** — Gazette PDF downloaded and chunked in this sprint (182 passages) | Yes | Varies by state | Yes | Yes |
| Branching that exercises the engine (decision points, conditions) | **Good** — online/offline, seller contacted, value band, time elapsed | Good | Good | Good | Moderate |
| Harm if the prototype is wrong or slow | **Lower** — not time-critical in hours | Moderate | Lower | **High** — early reporting in fraud can matter within hours | **High** — safety situations |
| Already the report's worked example (§13) | **Yes** | No | No | No | No |
| Classifier quality in this sprint (held-out recall, e5-small+LR, n≈20 per class) | 0.95 (precision 1.00) | 0.90 | 1.00 (precision 0.86) | 0.95 | 0.90 |

The consumer life event has the cleanest legal basis, a real decision tree, low time-criticality, an already-agreed example flow, and it lets us test the whole pipeline on **real statutory text** that we have already ingested. Cyber fraud and police complaint are deliberately *not* first: their failure modes are the most harmful and they need an urgent-situation rule set that should be designed with care, not rushed in the first slice.

What the slice must prove is not consumer law — it is that **the pipeline works**: classifier → confirmation → questions → deterministic journey → visual journey → checklist → retrieval → explanation → validation → fallback, all against reviewed, versioned, cited content. Every later life event reuses the same pipeline and only adds content.

## 2. Slice scope

**In:** English (plus Hinglish/Hindi *input* for classification, since the classifier already supports it); central law only; goods (not services); citizen flow; minimal admin console for review/publish of this slice; deployment to staging.

**Out (for this slice):** Hindi explanations, voice, accounts/saved journeys, services-deficiency cases (airlines, hotels, courses — they classify as ambiguous today), product-liability (injury) claims beyond a pointer, e-commerce rules detail beyond what the reviewed sources support.

## 3. Pipeline

```
 citizen text
     │
     ▼
 [1] input guard ── length/charset checks, PII warning; text never stored by default
     │
     ▼
 [2] classifier ── multilingual-e5-small embedding + logistic regression (≈17 ms CPU)
     │             → probabilities over 5 life events + out_of_scope
     ▼
 [3] confidence policy ── accept / clarify / out_of_scope  (thresholds tuned on train CV only)
     │     └── urgent-cue rules (deterministic, reviewed list) may add an urgent notice
     ▼
 [4] confirmation ── citizen confirms or picks another option (always explicit)
     │
     ▼
 [5] clarifying questions ── ≤ 5 closed questions from the LifeEvent object
     │
     ▼
 [6] graph resolution ── journey engine loads active release (in-memory graph),
     │                    evaluates Conditions on answers, walks NEXT_STEP from entry step
     ▼
 [7] journey generation ── ordered steps, decision points, rights, duties, documents,
     │                      authorities, timelines, citations  (pure function, no ML)
     ├──► [8] visual journey ── interactive list/timeline (primary) + React Flow map (secondary, lazy)
     └──► [9] checklist ── derived from REQUIRES / HAS_TIMELINE / first actions
                     │
      citizen taps "Explain this step"
                     ▼
 [10] source retrieval ── query built from step + life event + closed answers
     │                     dense retrieval (keyword only for exact references), restricted to passages CITED by the
     │                     step's objects (graph cross-check) and to the active release
     ▼
 [11] sufficiency check ── dense top-1 score ≥ threshold AND ≥ 1 passage linked to the step
     │        └── insufficient → FALLBACK (reviewed summary + citations + "not available")
     ▼
 [12] local explanation ── P0: reviewed plain summary + verbatim cited excerpts (always available)
     │                      P1: Qwen3-1.7B Q4 paraphrase via llama.cpp, off by default (ADR-0008)
     ▼
 [13] validation ── citations ⊆ supplied sources; numbers/sections/URLs supported; length
     │        └── fail → FALLBACK (reason logged, no citizen text)
     ▼
 [14] display ── explanation sentences with clickable citations, "last reviewed", disclaimer
```

### 3.1 Stage details

| # | Stage | Input → Output | Implementation | Evidence from this sprint |
|---|---|---|---|---|
| 1 | Input guard | raw text → normalised text | Pydantic validation, NFC, 3–1,000 chars | — |
| 2 | Classifier | text → probability vector | `ml/inference/classifier.py` (`emb_e5small_lr`); fallback `tfidf_wordchar_lr` if PyTorch unavailable | Test macro-F1 0.937 (95% CI 0.89–0.97) on 139 team-written items; 17 ms median CPU |
| 3 | Confidence policy | probabilities → decision | `ml/inference/policy.py`; thresholds `accept 0.30 / margin 0.20 / oos 0.40` for e5-small+LR (from CV) | Unsafe-accept 2.2% (3/139); clarify rate 12.9% on test; see weaknesses in [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) |
| 4 | Confirmation | decision → confirmed life event | UI; `POST /situations/{id}/confirm` | Required because ~2% of confident proposals are wrong |
| 5 | Clarifying questions | life event → answers | From `LifeEvent.clarifying_questions` | — |
| 6 | Graph resolution | (release, answers) → applicable subgraph | Condition evaluator (JSON expressions, 3-valued logic) | — |
| 7 | Journey generation | subgraph → Journey JSON | Topological order over `NEXT_STEP` with `order` tie-breaks | — |
| 8 | Visual journey | Journey → UI | Interactive React list/timeline (primary, phone default); React Flow map as secondary, accessible view (DEC-043) | — |
| 9 | Checklist | Journey → items | Deterministic derivation | — |
| 10 | Source retrieval | step → ranked passages | [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §4 | See [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md) |
| 11 | Sufficiency | ranked passages → go / fallback | Threshold on dense score + graph link | See RETRIEVAL_EVALUATION §7 |
| 12 | Local explanation | passages + step → text | Reviewed summary + excerpts (P0); LLM paraphrase (P1, off by default) | Template 0.06 s; Qwen3-1.7B Q4 CPU 2.6 s median, 10/10 validator passes but 1 unsupported sentence in 23 on manual check — [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §3.3 |
| 13 | Validation | text → pass / fail | `ml/explanation/validate.py` rules | Caught every fabricated number, section and URL and the injected URL; self-test 11/11; does **not** catch semantic errors |
| 14 | Fallback | reason → safe response | Reviewed summary + citations + legal-aid pointer | — |

## 4. Draft journey for the slice (shape only — **[VERIFY] everything**)

Clarifying questions (≤ 5):

| key | Question | Options | Changes |
|---|---|---|---|
| `purchase_channel` | Where did you buy it? | online / offline / unknown | Adds platform-grievance step for online **[VERIFY: e-commerce rules requirements]** |
| `contacted_seller` | Have you complained to the seller in writing? | yes / no / unknown | Step 2 is shown as a current step (`applies`) or as **already done** (`applicability: already_done`, DEC-019) |
| `value_band` | Roughly how much did you pay? | bands aligned to Commission limits **[VERIFY current limits under the rules]** | Which Commission (District/State/National) |
| `within_two_years` | Did the problem start within the last two years? | yes / no / unknown | Adds the "delay — show sufficient cause" note (s. 69(2), read in the Gazette text) |
| `has_invoice` | Do you have the bill/invoice? | yes / no | Adds "other proof of purchase" document guidance |

Steps (Procedure objects):

| Order | Step (draft title) | Kind | Applies if | Cites (draft) |
|---|---|---|---|---|
| 1 | Keep your evidence together (bill, photos, order and chat records, warranty card) | prepare | always | **[VERIFY: source for evidence guidance — NCH portal?]** |
| 2 | Write to the seller/manufacturer asking for repair, replacement or refund; keep a copy | contact | always shown; `already_done` when `contacted_seller = yes` (DEC-019) | **[VERIFY]** |
| 3 | For online purchases: raise a complaint with the platform's grievance officer | contact | `purchase_channel = online` | **[VERIFY: Consumer Protection (E-Commerce) Rules, 2020]** |
| 4 | Decision: if not resolved | decide | always | — |
| 5a | Optional: seek settlement support through the National Consumer Helpline | escalate | branch | **[VERIFY: NCH portal as source]** |
| 5b | File a complaint with the District Consumer Commission (electronic filing possible) | file | branch; `value_band` in district band | s. 35(1) incl. proviso on electronic filing; s. 34(2) place of filing (**Gazette text read**) |
| 6 | Time limit: two years from the cause of action; late filing needs sufficient cause | — (Timeline on 5b) | always | s. 69 (**Gazette text read**) |
| 7 | The Commission may refer the dispute to mediation with the parties' consent | outcome | always | s. 37 (**Gazette text read**) |
| 8 | Possible orders: remove defect, replace, refund price, compensation … | outcome | always | s. 39(1) (**Gazette text read**) |
| 9 | If you disagree with the order: appeal to the State Commission within 45 days | escalate | always | s. 41 (**Gazette text read**) |

Rights (draft): consumer rights as defined in s. 2(9); right to seek relief under s. 39. Duties (draft): keep evidence; approach within the time limit; provide accurate information. Authorities (draft): District/State/National Commission; National Consumer Helpline **[VERIFY channels]**; legal aid (NALSA) for help.

**Known source-currency issue:** s. 34(1) in the Gazette text sets the District Commission limit at one crore rupees; our understanding is that this was later changed by rules **[VERIFY]**. The slice must cite the operative rule, not only the Act — a concrete test of the Source `amended_by` mechanism in [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) §5.

## 5. Scenario set for golden journeys (T-JG-01)

| Scenario | Answers | Expected journey (to be written by legal owner) |
|---|---|---|
| S1 Online, not contacted, small value, recent, invoice | online/no/low/yes/yes | 1 → 2 → 3 → 4 → 5a or 5b → 7 → 8 → 9 |
| S2 Offline shop, already wrote to seller | offline/yes/low/yes/yes | 1 → 4 → … (no platform step, step 2 marked done) |
| S3 Online, older than two years | online/yes/low/no/yes | as S1 + delay note on filing step |
| S4 No invoice | offline/no/low/yes/no | evidence step suggests other proof of purchase |
| S5 Unknown purchase channel | unknown/no/low/yes/yes | step 3 shown as `may_apply` with explanation |
| S6 High value | online/yes/high/yes/yes | filing step points to the appropriate Commission |

## 6. Work breakdown for the slice (summary; detail in [BACKLOG.md](BACKLOG.md))

| Week | Legal knowledge | Backend | ML | Frontend | DB/infra/security | QA |
|---|---|---|---|---|---|---|
| 1–2 | Source register for slice; research all [VERIFY] items; YAML drafts | Repo skeleton, FastAPI app, Pydantic knowledge models, YAML validator CLI | Freeze datasets; classifier packaging; retrieval parity test (`ts_rank` vs BM25) | Wireframes: input, decision, questions, journey list/graph, checklist, explanation | Docker on all laptops; Compose with Postgres+pgvector; schema migration v1; CI | Test plan; golden scenario template |
| 3–4 | Two-person review of slice drafts | Journey engine + condition evaluator + integrity rules; `/situations`, `/journeys` | Classifier service + policy in API; index build job | Input → decision → questions → journey list | Auth for staff; audit log; rate limiting | Golden journeys + enumeration tests |
| 5–6 | Publish release 1 via console | Admin endpoints; `/explanations` with template + validator | Retrieval service; sufficiency threshold on slice | Journey graph, checklist, explanation panel, citation viewer | Staging deploy | E2E, axe, fallback tests |
| 7–8 | Fix review findings | Hardening | (P1) LLM explainer behind flag, benchmark on staging VM | Accessibility fixes | Security tests | Pilot usability session; DoD evidence |
