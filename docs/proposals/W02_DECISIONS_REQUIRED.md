# Decisions required after Week 2 (P-1…P-4)

| | |
|---|---|
| Date | 25 September 2026 |
| Status | **DECISION REQUIRED**. Nothing in this document is approved or implemented. The approved architecture (DECISIONS.md, ADRs) stays in force until a decision is recorded there. |
| Prepared by | Implementation agent, for WS6 to take to the named decision-makers |
| Change policy | DECISIONS.md §4: an approved decision changes only through a recorded decision. An interface or schema change needs a spec PR first; new architecture needs an ADR. |

Each item was checked against three questions:
- **A.** Can it be fixed without changing an approved decision?
- **B.** Does it need a new ADR or decision?
- **C.** Does it need legal-owner approval?

None of the four is category A.

## Summary

| # | Open item | A / B / C | Decides | Needed by |
|---|---|---|---|---|
| P-1 | Official-domain allow-list (O-6) | **B** | WS5 + WS4 | Before the W03-06 drafts |
| P-2 | Storage for `verify:` flags and Source-owned edges (O-7) | **B** | WS5 + WS2 | Before W03-02 (`ks import`) |
| P-3 | E-Commerce (Amendment) Rules 2026, in force 1 Jan 2027 (O-8) | **C** (and B for option 2) | WS4 + mentor | Before review round 1 (W04-06) |
| P-4 | "Build our own model" (O-9) | **B**, and it changes a mentor decision (DEC-030) | Team + **mentor** | Before W03-08 (classifier package) |

---

## P-1 — Official-domain allow-list (O-6) — DECISION REQUIRED

**Finding.** SECURITY_SPECIFICATION §11 lists the official domains, and `ks validate` enforces that list for `plain_summary` URLs (`backend/app/knowledge/model.py`, `OFFICIAL_DOMAINS`). Two official domains used by the slice are missing:
- `consumeraffairs.gov.in`: the issuer of 7 of the 9 registered consumer sources;
- `edaakhil.nic.in`: the consumer-complaint filing portal.

**Why not A.** The list is part of an approved security specification. Widening it changes what content may link to.

**Options.**
1. Add both domains (a spec PR to SECURITY_SPECIFICATION §11 and the code constant in the same PR). **Recommended.**
2. Keep the list, and never name these sites in citizen text.

**Documents that change (option 1):** SECURITY_SPECIFICATION §11, `backend/app/knowledge/model.py`, and a test case in `backend/tests/test_knowledge_model.py`.

## P-2 — `verify:` flags and Source-owned edges (O-7) — DECISION REQUIRED

**Findings.**
1. MEP §9.1 requires open legal facts to be carried as `verify:` items that block approval. The Pydantic model enforces this, but DATABASE_SCHEMA §3 has **no column** to keep them, so an import (W03-02) would lose them.
2. KNOWLEDGE_MODEL §3 allows `Source -SUPERSEDES-> Source`. However, `knowledge.relation.owner_*` references `knowledge_object`, and Sources live in `knowledge.source`. Such an edge **cannot be stored**.

**Why not A.** DATABASE_SCHEMA is normative and approved. Changing it needs a spec PR and migration `0002` (REPOSITORY_CONVENTIONS §4).

**Options.**
1. **For the flags:** add `knowledge_object.verify text[] NOT NULL DEFAULT '{}'` with `CHECK (status NOT IN ('published','superseded') OR cardinality(verify) = 0)`. **Recommended.**
2. **For SUPERSEDES:** either keep supersession only in `source_version.amended_by` (already a column) and remove the `SUPERSEDES` triple from the model, or add a small `knowledge.source_relation` table.

**Documents that change:**
- DATABASE_SCHEMA §3;
- KNOWLEDGE_MODEL §3 (if SUPERSEDES changes);
- migration `0002`;
- `app/knowledge/model.py` (`ALLOWED_TRIPLES`, if SUPERSEDES changes);
- the migration tests.

## P-3 — E-Commerce (Amendment) Rules 2026 (O-8) — DECISION REQUIRED (legal)

**Finding (W02-09 V-02).** G.S.R. 789(E), 9 Sep 2026, comes into force on **1 Jan 2027** and replaces rule 4(5) and 4(7) of the 2020 Rules, which slice step 3 relies on. Release 1 (W06) falls before that date; the final demo (W20) falls after it.

**Why not A.** How to present a changing legal rule is a legal-content decision (WS4, with the mentor informed). Filtering journeys by date would also change engine behaviour (B).

**Options.**
1. Two reviewed versions of the affected objects: `valid_to: 2026-12-31`, and `valid_from: 2027-01-01` in a later release activated in January 2027. No engine change.
2. Make the engine filter by `valid_from`/`valid_to` at request time. This is an engine/API change and needs a spec PR.
3. Publish only the 2020 text now, and re-review in January 2027.

The implementation side suggests option 1. **The legal owner decides.** Either way, no draft may state the new "copy of the complaint" duty before 1 Jan 2027.

## P-4 — "We want to build our own model" (O-9) — DECISION REQUIRED (mentor)

**Current approved position** (DEC-030, mentor-approved D6; DEC-033; DEC-036; ADR-0006, ADR-0008, ADR-0009):

| Part | What it is | Whose model |
|---|---|---|
| Situation classifier (primary) | `multilingual-e5-small` encoder, frozen, run locally + **logistic-regression head trained by the team on the team's dataset** | Encoder: open pre-trained (MIT); head: team-trained |
| Classifier fallback | **TF-IDF word+char + logistic regression, trained entirely by the team from scratch** | Team-trained |
| Retrieval embeddings | The same local e5-small encoder (bge-m3 only as an evaluation candidate) | Open pre-trained |
| Explanation (P0) | Reviewed `plain_summary` + verbatim cited excerpts; no model generates it | Human-reviewed content |
| Explanation (P1, optional, flag off) | Qwen3-1.7B Q4 GGUF via llama.cpp, local, internal network only | Open pre-trained (licence check MR-2 open) |

The mentor's words on 12 Sep 2026 were: "no AI API model; use own machine learning based on local data" (source audit). DEC-030 records the approved reading: **no third-party AI API**. Pre-trained open models may run **locally**, and the classifier is trained by the team.

**What "no API" means.** In the approved documents, "no API" means **no third-party or hosted AI API** (constraint C3). It does **not** mean removing the project's own FastAPI backend. That is the application itself (ADR-0001), and PRE_IMPLEMENTATION_BASELINE §12A.1 item 6 states this explicitly. If anyone means the internal API, that would be a different architecture and needs its own ADR. **The team should confirm which meaning it intends.**

**Possible meanings of "our own model", with the measured evidence** (FEASIBILITY_REPORT §3; test set of 139 rows written by one author, so optimistic):

| Option | What changes | Measured today | Cost / risk |
|---|---|---|---|
| 0. Keep as approved | Nothing. The team already trains its own classifier head and its own from-scratch fallback. | e5-small + LR: accuracy 0.935 (0.89–0.97) | None |
| 1. Make the from-scratch TF-IDF + LR the **primary** classifier | Swap primary and fallback (ADR-0006 names this path: "the from-scratch option if the mentor rules out pre-trained models") | TF-IDF word+char + LR: 0.885 (0.83–0.94); clarify rate 30.9% vs 12.9% | Lower accuracy, more clarification prompts. Retrieval would also need a non-pretrained method (BM25 measured 0.54). |
| 2. Fine-tune the e5-small encoder on the team's dataset | Training pipeline, new artifact + registry entry | Not measured. Needs dataset v2 (currently 0 rows). | Weeks of ML work; risk of overfitting a small dataset |
| 3. Train a generative model from scratch | Replaces the optional explainer | Not feasible: FEASIBILITY_REPORT §8 lists it under "What we should NOT attempt" | Out of scope for a five-month capstone |

**Documents that would change** (options 1 or 2):
- DECISIONS DEC-030, DEC-033, DEC-034 (and DEC-036 for option 3);
- ADR-0006, ADR-0007, ADR-0008, ADR-0009;
- TECHNICAL_SPECIFICATION §ML ("Own machine learning" paragraph);
- RAG_SPECIFICATION §4;
- `ml/MODEL_REGISTRY.md` and `ml/model_manifest.json`;
- MEP §10 (ML delivery plan) and §26 (W03-07/08, W07-07, W09-03);
- PRE_IMPLEMENTATION_BASELINE D6.

The approved report (§16) keeps its content, as a historical record.

**Recommendation to put to the mentor.** Ask which reading they intend. If it is option 0, record the confirmation and nothing changes. If it is option 1 or 2, record a new decision and an ADR, and re-plan W03-08 and W09-03.

**Until then the working system is not changed.**

---

## Status — 5 Oct 2026

All four items are still **DECISION REQUIRED**. Nothing below is an approval.

| # | Prepared so that approval can be acted on at once | Still needed |
|---|---|---|
| P-1 | **Option 1 is implemented** on branch `proposal/P-1-official-domains` (commit `1a737c6`): SECURITY_SPECIFICATION §11, `OFFICIAL_DOMAINS` and tests. A look-alike host is still rejected. Backend checks pass. | WS5 + WS4 approve, then record the decision in DECISIONS.md and merge |
| P-2 | **Option 1 (the flags) is implemented** on branch `proposal/P-2-verify-flags` (commit `1543990`): migration `0002`, DATABASE_SCHEMA §3 and 6 tests. The downgrade restores 0001 exactly. **189 passed** with PostgreSQL. | WS5 + WS2 approve. The `SUPERSEDES` half still needs a choice: `amended_by` or a `source_relation` table |
| P-3 | **No code is needed for option 1.** `valid_from`/`valid_to` already exist in the model (`app/knowledge/model.py`) and in migration 0001. | WS4 decides, with the mentor informed |
| P-4 | See the clarification below. | Mentor confirmation |

**P-4 clarification, given by Swastik Singh (WS2 lead) on 4 Oct 2026** (recorded as stated; not a mentor decision):
- no external AI APIs;
- Nyayam may use its own internal FastAPI API;
- AI/ML must run locally;
- the team wants a team-trained, project-owned ML component;
- the architecture is not redesigned without explicit approval.

This is what option 0 already delivers:
- a classifier layer trained by the team on top of a local pre-trained model (e5-small);
- a TF-IDF fallback trained entirely by the team;
- no hosted AI.

**What remains:** the mentor confirms that option 0 meets "own machine learning based on local data". Then record it under DEC-030 and close O-9. If the mentor wants more (option 1 or 2), a new decision and ADR follow, as written above.

## Status — 19 Nov 2026

From 19 Nov 2026 the WS2 lead, Swastik Singh, works on the project alone. The lead decided all four items as recommended. They are recorded in [DECISIONS.md](../DECISIONS.md) as `DECIDED (lead)`; the other leads named above did not take part.

| # | Decision | Recorded as | Still to do |
|---|---|---|---|
| P-1 | Option 1: add both domains | DEC-058; O-6 closed | Merge PR #2 after PR #1 |
| P-2 | Option 1: the `verify` flags (migration `0002`) | DEC-059 | Merge PR #3 after PR #1. Choose how `SUPERSEDES` is stored in W03-02 (O-7 stays open for that half) |
| P-3 | Option 1: two dated versions, no engine change | DEC-060; O-8 closed | Inform the mentor |
| P-4 | Option 0: DEC-030 unchanged | DEC-061; O-9 closed | Inform the mentor |
