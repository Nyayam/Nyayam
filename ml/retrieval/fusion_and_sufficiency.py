"""Follow-up retrieval analysis: weighted RRF sweep and concrete sufficiency thresholds.

Equal-weight RRF with BM25 hurt the strong dense models in evaluate_retrieval.py. This script
checks whether a lower keyword weight helps, and what a dense-score sufficiency threshold would
accept/reject on answerable vs unanswerable queries.

Run from the repo root:  .venv/Scripts/python ml/retrieval/fusion_and_sufficiency.py
Output: ml/results/retrieval_fusion_sufficiency.json
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import torch
from sentence_transformers import SentenceTransformer

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import RESULTS_DIR  # noqa: E402
from evaluate_retrieval import DENSE, bm25_rank, load, metrics  # noqa: E402

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"


def weighted_rrf(bm_rank, dense_rank, w_kw, k=60):
    score = {}
    for r, pid in enumerate(dense_rank, 1):
        score[pid] = score.get(pid, 0.0) + 1.0 / (k + r)
    for r, pid in enumerate(bm_rank, 1):
        score[pid] = score.get(pid, 0.0) + w_kw / (k + r)
    return sorted(score, key=score.get, reverse=True)


def main():
    passages, queries = load()
    texts = [p["text"] for p in passages]
    hdr = [f"Consumer Protection Act 2019. Chapter: {p['chapter'].title()}. Section {p['section']}. {p['text']}"
           for p in passages]
    bm_rank, _, _ = bm25_rank(passages, queries, hdr)
    out = {}
    for key, corpus in (("e5_small_multi", texts), ("bge_m3+header", hdr)):
        name, qp, pp = DENSE[key.replace("+header", "")]
        m = SentenceTransformer(name, device=DEVICE)
        P = m.encode([pp + t for t in corpus], normalize_embeddings=True, batch_size=16)
        Q = m.encode([qp + q["query"] for q in queries], normalize_embeddings=True)
        S = Q @ P.T
        dense_rank = [[passages[i]["id"] for i in np.argsort(-s)] for s in S]
        sweep = {}
        for w in (0.0, 0.1, 0.25, 0.5, 1.0):
            mt = metrics([weighted_rrf(b, d, w) for b, d in zip(bm_rank, dense_rank)], queries)
            sweep[str(w)] = {k: round(mt[k], 3) for k in ("hit@1", "hit@5", "mrr@10")} | {
                "hit@5_by_style": {k: round(v, 2) for k, v in mt["hit@5_by_style"].items()}}
        top1 = S.max(1)
        ans = [float(t) for t, q in zip(top1, queries) if q["relevant"]]
        una = [float(t) for t, q in zip(top1, queries) if not q["relevant"]]
        thresholds = {}
        for label, tau in (("max_unanswerable", max(una)), ("p90_unanswerable", float(np.percentile(una, 90)))):
            thresholds[label] = {"tau": round(tau, 4),
                                 "answerable_passing": round(float(np.mean([a > tau for a in ans])), 3),
                                 "unanswerable_passing": round(float(np.mean([u > tau for u in una])), 3)}
        out[key] = {"weighted_rrf_sweep (w = keyword weight)": sweep, "sufficiency_thresholds": thresholds,
                    "answerable_top1_sorted": sorted(round(a, 3) for a in ans),
                    "unanswerable_top1_sorted": sorted(round(u, 3) for u in una)}
        del m
        torch.cuda.empty_cache()
    (RESULTS_DIR / "retrieval_fusion_sufficiency.json").write_text(json.dumps(out, indent=2))
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
