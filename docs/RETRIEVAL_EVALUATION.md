# KanoonSetu — Local Semantic Retrieval Evaluation

| | |
|---|---|
| Date | 24 September 2026 |
| Status | Feasibility evidence (prototype) |
| Code | `ml/retrieval/build_corpus.py`, `evaluate_retrieval.py`, `fusion_and_sufficiency.py` |
| Raw results | `ml/results/retrieval_eval.json`, `ml/results/retrieval_fusion_sufficiency.json` |
| Hardware | Dev laptop (i7-13700HX, 32 GB RAM, RTX 4060 Laptop 8 GB). **CPU timings use 4 threads** to approximate a modest server. Some CPU timings overlapped with a GPU job on the same machine and are indicative, not precise. |

## 1. Question

Can locally run embedding models retrieve the right legal passage for a citizen-phrased question well enough, fast enough, and cheaply enough to support grounded explanation — and can the system tell when no good passage exists?

## 2. Setup

**Corpus.** The Consumer Protection Act, 2019, official Gazette text (egazette.gov.in), chunked with the section-aware rules proposed for production ([KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) §5): one passage per section, definitions per clause, long sections split at sub-sections (≤ 1,400 chars). **182 passages** from 107 sections; median 511 characters, max 6,705 (clause 2(47) "unfair trade practice", which exceeds 512-token encoders and is truncated — a chunking fix is backlogged, E1-11).

**Queries.** 58 queries written for this sprint (`ml/retrieval/queries.csv`):

| Style | n | Example |
|---|---|---|
| Citizen phrasing | 31 | "can I file the case where I live or only where the seller's office is" |
| Legal phrasing | 10 | "appeal to the Supreme Court against the National Commission" |
| Hinglish | 5 | "complaint kitne time ke andar file karni hoti hai" |
| Hindi (Devanagari) | 2 | "उपभोक्ता शिकायत कहाँ दर्ज करें" |
| **Unanswerable** (topic not in this Act) | 10 | "my landlord is not returning my security deposit" |

Relevance labels are at **section level** (a hit on any part of a relevant section counts; each relevant section is credited once) and were checked against the passage text for the less obvious sections. They were written by the engineering agent and **must be re-checked by the legal-knowledge owner** before becoming a CI baseline.

**Metrics.** Hit@k (at least one relevant section in top k), MRR@10, nDCG@10 (binary relevance), per-style Hit@5; AUROC of the top-1 score for answerable vs unanswerable queries (how well a score threshold can detect "no good passage"); resources.

**Retrievers.** BM25 (rank-bm25, stop-words removed); six local embedding models with exact cosine search; equal-weight and weighted Reciprocal Rank Fusion (RRF, k = 60) of BM25 + dense; "header" variants that prepend Act/chapter/section to each passage; cross-encoder reranking of the top 20.

## 3. Quality results (48 answerable queries)

| Retriever | Hit@1 | Hit@3 | Hit@5 | Hit@10 | MRR@10 | nDCG@10 | Hit@5 citizen / legal / Hinglish / Hindi | AUROC (sufficiency) |
|---|---|---|---|---|---|---|---|---|
| BM25 | 0.25 | 0.42 | 0.54 | 0.71 | 0.37 | 0.44 | 0.52 / 0.90 / 0.20 / 0.00 | 0.78 |
| all-MiniLM-L6-v2 (en) | 0.40 | 0.65 | 0.71 | 0.79 | 0.53 | 0.58 | 0.81 / 0.70 / 0.40 / 0.00 | 0.92 |
| bge-small-en-v1.5 | 0.50 | 0.67 | 0.75 | 0.77 | 0.60 | 0.58 | 0.81 / 0.90 / 0.40 / 0.00 | 0.88 |
| bge-base-en-v1.5 | 0.48 | 0.62 | 0.73 | 0.85 | 0.58 | 0.62 | 0.74 / 0.90 / 0.60 / 0.00 | 0.88 |
| **multilingual-e5-small** | 0.48 | 0.69 | **0.79** | 0.83 | 0.60 | 0.61 | 0.81 / 1.00 / 0.40 / 0.50 | 0.94 |
| multilingual-e5-base | 0.46 | 0.65 | 0.81 | 0.90 | 0.59 | 0.62 | 0.81 / 0.90 / 0.60 / 1.00 | 0.91 |
| **bge-m3** | 0.62 | 0.79 | **0.90** | 0.98 | 0.74 | 0.75 | 0.94 / 0.90 / 0.60 / 1.00 | 0.95 |
| **bge-m3 + header** | **0.71** | **0.88** | **0.92** | **1.00** | **0.80** | **0.80** | 0.94 / 1.00 / 0.60 / 1.00 | 0.95 |
| e5-small + header | 0.48 | 0.71 | 0.77 | 0.83 | 0.60 | 0.61 | 0.77 / 1.00 / 0.40 / 0.50 | 0.91 |
| RRF(BM25, e5-small) equal weight | 0.48 | 0.62 | 0.73 | 0.85 | 0.58 | 0.61 | 0.74 / 0.90 / 0.60 / 0.00 | – |
| RRF(BM25, bge-m3) equal weight | 0.50 | 0.73 | 0.77 | 0.94 | 0.63 | 0.66 | 0.77 / 0.90 / 0.80 / 0.00 | – |
| Rerank bge-reranker-v2-m3 (top 20 of RRF e5-small+header) | 0.67 | 0.81 | 0.88 | 0.92 | 0.75 | 0.74 | 0.90 / 1.00 / 0.60 / 0.50 | 0.90 |

With 48 queries, one query = 2.1 points; differences under ~5 points should be treated as noise. Hindi has only 2 queries and Hinglish 5 — those columns are anecdotal.

### Weighted fusion sweep (`w` = weight of the BM25 list relative to dense)

| w | e5-small Hit@1 / Hit@5 / MRR | bge-m3+header Hit@1 / Hit@5 / MRR |
|---|---|---|
| 0 (dense only) | 0.48 / 0.79 / 0.60 | 0.71 / 0.92 / 0.80 |
| 0.1 | 0.52 / 0.79 / 0.64 | 0.63 / 0.92 / 0.76 |
| 0.25 | 0.50 / 0.79 / 0.62 | 0.52 / 0.94 / 0.68 |
| 0.5 | 0.50 / 0.75 / 0.61 | 0.52 / 0.88 / 0.66 |
| 1.0 (equal) | 0.48 / 0.73 / 0.59 | 0.42 / 0.73 / 0.57 |

## 4. Findings on quality

1. **Keyword-only retrieval is not adequate for citizens.** BM25 finds legal-phrased queries (0.90 Hit@5) but only 0.52 for citizen phrasing and 0.00 for Hindi. This is the vocabulary gap the report describes (§4), measured.
2. **Local dense retrieval closes most of the gap.** Every embedding model beats BM25 on citizen phrasing; multilingual models also retrieve for Hindi queries against English statute text.
3. **bge-m3 is clearly the strongest** (Hit@5 0.90–0.92, MRR 0.74–0.80). multilingual-e5-small is the best *small* model (Hit@5 0.79, MRR 0.60).
4. **Hybrid fusion did not help on this corpus.** Equal-weight RRF *reduced* Hit@5 for both strong dense models (bge-m3: 0.90 → 0.77) because BM25's poor ranking of citizen queries pulls relevant passages down. Low keyword weights were neutral. The report's "hybrid keyword + semantic" design (§16.4) is therefore **not supported by evidence yet**; see the adjusted design in [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §4. Keyword search may still help for exact references ("section 69", Act names) and should be re-tested per life-event corpus.
5. **Contextual headers** (Act/chapter/section prepended) helped bge-m3 (MRR 0.74 → 0.80) and did nothing for e5-small.
6. **Cross-encoder reranking works but is too slow on CPU** (see §5).
7. **Hinglish remains the weakest slice** for every model (≤ 0.60 with dense-only). Romanised Hindi legal vocabulary ("shikayat", "faisle") is poorly represented in these encoders.

## 5. Resource and speed results

| Model | Params | Max tokens | CPU load time* | RSS peak increase | Index 182 passages CPU / GPU | Query latency CPU (4 threads, median) | VRAM peak |
|---|---|---|---|---|---|---|---|
| BM25 | – | – | – | negligible | < 0.1 s | 0.1 ms | – |
| all-MiniLM-L6-v2 | 23M | 256 | 25 s | 0.3 GB | 1.5 s / 0.3 s | 4.0 ms | 0.2 GB |
| bge-small-en-v1.5 | 33M | 512 | 20 s | 0.3 GB | 4.2 s / 0.6 s | 8.2 ms | 0.3 GB |
| bge-base-en-v1.5 | 110M | 512 | 38 s | 0.7 GB | 12.1 s / 1.2 s | 17.8 ms | 0.7 GB |
| **multilingual-e5-small** | 118M | 512 | 9 s | 0.8 GB | 3.9 s / 0.4 s | **7.7 ms** | 0.6 GB |
| multilingual-e5-base | 278M | 512 | 116 s | 1.4 GB | 13.0 s / 1.2 s | 17.9 ms | 1.3 GB |
| **bge-m3** | 568M | 8,192 | 271 s | **2.8 GB** | **84 s** / 6.7 s | **47.9 ms** | 3.3 GB |
| bge-reranker-v2-m3 (20 pairs) | 568M | 512 | – | 2.2 GB | – | **16,395 ms** CPU / 1,257 ms GPU | – |

\*Load times include first-time reading from disk on a busy machine and, for some models, a download; they are not representative of warm restarts, which were not measured separately.

**Indexing strategy measurement.** Exact (brute-force) search over 50,000 random 384-dim vectors took **2.5 ms per query** with numpy (73 MB matrix). The whole MVP corpus is expected to be a few thousand passages, so **no approximate index (HNSW/IVF) is needed**; pgvector exact search or an in-memory matrix is sufficient.

## 6. Recommendation

| Decision | Recommendation | Reason |
|---|---|---|
| Default embedding model | **multilingual-e5-small** | Fast (≈ 8 ms/query CPU), small (≈ 0.8 GB), multilingual, and the same encoder already powers the classifier — one model in memory |
| Quality upgrade | **bge-m3 (+ headers)** if the deployment VM has ≥ 4 GB RAM headroom for it | +11–13 points Hit@5 and +14–20 points MRR over e5-small; 48 ms/query is acceptable; indexing is a one-off build-time cost (84 s per 182 passages on CPU ⇒ minutes for the MVP corpus) |
| Decision point | Week 2, on the staging VM (backlog E5-6) | Depends on hardware we have not seen yet |
| Keyword retrieval | Not in the citizen ranking path by default; kept for admin search and exact-reference queries; re-test per life event | §4 finding 4 |
| Reranker | **Not in P0.** Revisit only if a GPU is available at deployment (P2) | 16 s per query on CPU |
| Index | Exact search (pgvector or in-memory), no ANN | §5 |
| Chunking | Keep section-aware chunking; store margin notes as headings; split passages > 512 tokens | Long clause 2(47) truncation; header gain for bge-m3 |

## 7. Sufficiency (can we detect "no good passage"?)

The top-1 dense score separates answerable from unanswerable queries reasonably (AUROC 0.94 e5-small, 0.95 bge-m3), but the score ranges **overlap**:

| Model | Threshold τ | Answerable queries passing | Unanswerable queries passing |
|---|---|---|---|
| e5-small | 0.852 (max unanswerable) | 67% | 0% |
| e5-small | 0.832 (90th pct of unanswerable) | 90% | 10% |
| bge-m3 + header | 0.547 (max unanswerable) | 88% | 0% |
| bge-m3 + header | 0.533 (90th pct) | 90% | 10% |

Caveats: the 10 unanswerable queries are **off-topic** (tenancy, wages, police) — the easy case. In-domain unanswerable questions ("what is the National Consumer Helpline number?" asked against the Act) are harder and were probed only in the explanation experiment. e5-small scores are compressed into a narrow band (0.80–0.92), so its threshold is fragile and must be re-calibrated whenever the corpus changes.

**Consequence for the design:** a global similarity threshold cannot be the main safety mechanism. In the product, explanation retrieval is restricted to passages that reviewers have linked to the step (`CITES` edges); that link — a reviewed, deterministic fact — is the primary sufficiency signal, and the similarity threshold is a secondary guard ([RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §6).

## 8. Threats to validity

- One Act, 182 passages; other life events will have different sources (rules, portal pages) and may behave differently.
- Queries and labels written by one author who had read the Act — likely easier than real citizen questions.
- Small Hindi/Hinglish samples.
- Section-level relevance is lenient for long multi-part sections.
- Timings measured on a laptop, partly while other jobs ran.

## 9. Next experiments (backlog)

E5-3 PostgreSQL `ts_rank` vs BM25 parity (only if keyword search is kept); E5-4/E5-5 per-life-event query sets including **in-domain** unanswerable queries; E5-6 e5-small vs bge-m3 on the staging VM; E1-11 chunking fix for over-long clauses; Hinglish query augmentation (e.g., transliteration to Devanagari before embedding) as a P2 experiment.
