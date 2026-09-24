# ADR-0007: Dense-primary local retrieval, restricted by the knowledge graph; keyword only for exact references

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24
- **Evidence:** [RETRIEVAL_EVALUATION.md](../RETRIEVAL_EVALUATION.md); `ml/results/retrieval_eval.json`, `retrieval_fusion_sufficiency.json`

## Context

The explanation feature needs the source passages that support a journey step. The report plans "hybrid keyword + semantic search restricted to published passages" (§16.4) with a locally run embedding model. Citizens phrase questions in everyday English, Hinglish or Hindi; the sources are formal English statute text.

## Options considered (measured on 182 passages of the Consumer Protection Act, 2019; 48 answerable + 10 unanswerable queries)

| Option | Hit@5 | MRR@10 | CPU query latency | Memory |
|---|---|---|---|---|
| Keyword only (BM25) | 0.54 | 0.37 | 0.1 ms | negligible |
| Dense, English small models (MiniLM, bge-small/base) | 0.71–0.75 | 0.53–0.60 | 4–18 ms | 0.3–0.7 GB |
| **Dense, multilingual-e5-small** | **0.79** | **0.60** | **7.7 ms** | **0.8 GB** |
| Dense, multilingual-e5-base | 0.81 | 0.59 | 17.9 ms | 1.4 GB |
| **Dense, bge-m3 (+ section headers)** | **0.90 (0.92)** | **0.74 (0.80)** | **47.9 ms** | **2.8 GB** |
| Equal-weight RRF(BM25, dense) | 0.73–0.77 | 0.58–0.63 | + BM25 | — |
| Weighted RRF (keyword weight 0.1–0.25) | ±0–2 points vs dense | ±4 points | + BM25 | — |
| Dense + cross-encoder rerank (bge-reranker-v2-m3) | 0.88 | 0.75 | **16.4 s** (1.3 s GPU) | 2.2 GB |

## Decision

1. **Dense retrieval is the primary retriever.** Default model **multilingual-e5-small** (shared with the classifier); switch to **bge-m3 with section headers** if the staging VM has the RAM headroom — decided in Week 2 by measurement on that VM.
2. **Graph restriction first.** Explanations search only passages cited by the step's objects (and, as a marked fallback, by the life event). Only the active release is searchable.
3. **Keyword search is not fused by default.** It is used for queries containing exact legal references (section numbers, Act names) with a low fusion weight, and for admin search. It is re-evaluated per life-event corpus; promoted only on evidence.
4. **No reranker in P0.** Reconsider only with a GPU at deployment.
5. **Exact vector search** (pgvector or in-memory), no ANN index.

## Reason

Dense multilingual retrieval is the only option that works for citizen phrasing and Hindi at acceptable cost. Equal-weight hybrid fusion measurably lowered quality on this corpus — the opposite of the common assumption — so it is not adopted without evidence. Restricting by reviewed `CITES` links turns open-ended retrieval into ranking a handful of pre-approved passages, which is both safer and easier.

## Trade-offs

- e5-small leaves ~11 points of Hit@5 on the table relative to bge-m3; bge-m3 costs ~2 GB more RAM and 6× query latency.
- Hinglish is weak for all models (≤ 0.60 Hit@5 on 5 queries).
- Evidence comes from one Act and one author's queries.

## Consequences

- One embedding model version pinned per index version; re-embedding on model change (KNOWLEDGE_MODEL §8).
- The report's "hybrid" wording is honoured as "keyword for exact references"; the final report should describe the measured reason.
- Backlog: E5-3 (keyword value per corpus), E5-5 (query sets per life event, including in-domain unanswerable queries), E5-6 (model choice on the VM).
