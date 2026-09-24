"""Local semantic-retrieval feasibility benchmark.

Corpus : ml/corpus/cpa2019_passages.jsonl (official Consumer Protection Act, 2019 text)
Queries: ml/retrieval/queries.csv (48 answerable, 10 unanswerable)

Measures, per retriever: Hit@1/3/5/10, MRR@10, nDCG@10 (section-level binary relevance),
per-style breakdown, top-1 score separation between answerable and unanswerable queries
(AUROC, for the sufficiency threshold), model memory, corpus indexing time and query latency.

Run from the repo root:  .venv/Scripts/python ml/retrieval/evaluate_retrieval.py
Output: ml/results/retrieval_eval.json
"""
from __future__ import annotations

import csv
import gc
import json
import math
import re
import statistics
import sys
import time
from pathlib import Path

import numpy as np
import psutil
import torch
from rank_bm25 import BM25Okapi

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from common import CORPUS_DIR, RESULTS_DIR  # noqa: E402

HERE = Path(__file__).resolve().parent
PROC = psutil.Process()
torch.set_num_threads(4)  # comparable to a modest 4-vCPU server

DENSE = {
    "minilm_l6_en": ("sentence-transformers/all-MiniLM-L6-v2", "", ""),
    "bge_small_en": ("BAAI/bge-small-en-v1.5", "Represent this sentence for searching relevant passages: ", ""),
    "bge_base_en": ("BAAI/bge-base-en-v1.5", "Represent this sentence for searching relevant passages: ", ""),
    "e5_small_multi": ("intfloat/multilingual-e5-small", "query: ", "passage: "),
    "e5_base_multi": ("intfloat/multilingual-e5-base", "query: ", "passage: "),
    "bge_m3": ("BAAI/bge-m3", "", ""),
}
RERANKER = "BAAI/bge-reranker-v2-m3"
STOP = set("a an the of to in for on and or is are be by with as at from this that it any such which "
           "shall may i my me do does can what how who under".split())


# ------------------------------------------------------------------ data
def load():
    passages = [json.loads(l) for l in open(CORPUS_DIR / "cpa2019_passages.jsonl", encoding="utf-8")]
    with open(HERE / "queries.csv", encoding="utf-8") as f:
        queries = list(csv.DictReader(f))
    return passages, queries


def rel_match(pid: str, rel: str) -> bool:
    base = f"CPA2019-{rel}"
    return pid == base or pid.startswith(base + "-P")


def group_of(pid: str, rels: list[str]) -> str | None:
    for r in rels:
        if rel_match(pid, r):
            return r
    return None


def metrics(ranked_ids: list[list[str]], queries: list[dict]) -> dict:
    out = {"hit@1": [], "hit@3": [], "hit@5": [], "hit@10": [], "mrr@10": [], "ndcg@10": [], "style": []}
    for ids, q in zip(ranked_ids, queries):
        rels = [r for r in q["relevant"].split("|") if r]
        if not rels:
            continue
        seen, gains = set(), []
        first = None
        for rank, pid in enumerate(ids[:10], 1):
            g = group_of(pid, rels)
            if g and g not in seen:  # credit each relevant section once
                seen.add(g)
                gains.append((rank, 1.0))
                first = first or rank
        for k in (1, 3, 5, 10):
            out[f"hit@{k}"].append(1.0 if first and first <= k else 0.0)
        out["mrr@10"].append(1.0 / first if first else 0.0)
        dcg = sum(g / math.log2(r + 1) for r, g in gains)
        idcg = sum(1.0 / math.log2(r + 1) for r in range(1, min(len(rels), 10) + 1))
        out["ndcg@10"].append(dcg / idcg)
        out["style"].append(q["style"])
    agg = {k: float(np.mean(v)) for k, v in out.items() if k != "style"}
    styles = sorted(set(out["style"]))
    agg["hit@5_by_style"] = {s: float(np.mean([h for h, st in zip(out["hit@5"], out["style"]) if st == s]))
                             for s in styles}
    agg["mrr@10_by_style"] = {s: float(np.mean([h for h, st in zip(out["mrr@10"], out["style"]) if st == s]))
                              for s in styles}
    return agg


def auroc(pos: list[float], neg: list[float]) -> float:
    wins = sum((p > n) + 0.5 * (p == n) for p in pos for n in neg)
    return wins / (len(pos) * len(neg))


def separation(top1: list[float], queries: list[dict]) -> dict:
    pos = [s for s, q in zip(top1, queries) if q["relevant"]]
    neg = [s for s, q in zip(top1, queries) if not q["relevant"]]
    return {"auroc_answerable_vs_unanswerable": auroc(pos, neg),
            "answerable_top1_min_median": [min(pos), statistics.median(pos)],
            "unanswerable_top1_median_max": [statistics.median(neg), max(neg)]}


# ------------------------------------------------------------------ retrievers
def tok(s: str) -> list[str]:
    return [w for w in re.findall(r"\w+", s.lower()) if w not in STOP]


def bm25_rank(passages, queries, texts):
    bm = BM25Okapi([tok(t) for t in texts])
    ranked, top1, lat = [], [], []
    for q in queries:
        t0 = time.perf_counter()
        sc = bm.get_scores(tok(q["query"]))
        lat.append((time.perf_counter() - t0) * 1000)
        order = np.argsort(-sc)
        ranked.append([passages[i]["id"] for i in order])
        top1.append(float(sc[order[0]]))
    return ranked, top1, statistics.median(lat)


def rrf(rank_lists: list[list[str]], k: int = 60) -> list[str]:
    score: dict[str, float] = {}
    for rl in rank_lists:
        for r, pid in enumerate(rl, 1):
            score[pid] = score.get(pid, 0.0) + 1.0 / (k + r)
    return sorted(score, key=score.get, reverse=True)


def dense_eval(key, passages, queries, texts):
    from sentence_transformers import SentenceTransformer
    name, qp, pp = DENSE[key]
    res = {"model": name}
    rss0 = PROC.memory_info().rss
    t0 = time.perf_counter()
    m = SentenceTransformer(name, device="cpu")
    res["load_seconds_cpu"] = round(time.perf_counter() - t0, 2)
    res["params_millions"] = round(sum(p.numel() for p in m.parameters()) / 1e6, 1)
    res["max_seq_length"] = m.max_seq_length
    res["rss_increase_mb_after_load"] = round((PROC.memory_info().rss - rss0) / 2**20)
    # CPU corpus indexing
    t0 = time.perf_counter()
    P = m.encode([pp + t for t in texts], normalize_embeddings=True, batch_size=16, show_progress_bar=False)
    res["index_seconds_cpu_182_passages"] = round(time.perf_counter() - t0, 2)
    res["rss_peak_increase_mb"] = round((PROC.memory_info().rss - rss0) / 2**20)
    # CPU single-query latency
    lat, ranked, top1 = [], [], []
    for q in queries:
        t0 = time.perf_counter()
        v = m.encode([qp + q["query"]], normalize_embeddings=True, show_progress_bar=False)[0]
        sims = P @ v
        lat.append((time.perf_counter() - t0) * 1000)
        order = np.argsort(-sims)
        ranked.append([passages[i]["id"] for i in order])
        top1.append(float(sims[order[0]]))
    res["query_latency_ms_cpu_median"] = round(statistics.median(lat[3:]), 1)
    # GPU indexing + VRAM
    if torch.cuda.is_available():
        m = m.to("cuda")
        torch.cuda.reset_peak_memory_stats()
        t0 = time.perf_counter()
        m.encode([pp + t for t in texts], normalize_embeddings=True, batch_size=16, show_progress_bar=False)
        torch.cuda.synchronize()
        res["index_seconds_gpu_182_passages"] = round(time.perf_counter() - t0, 2)
        res["vram_peak_mb"] = round(torch.cuda.max_memory_allocated() / 2**20)
    res["retrieval"] = metrics(ranked, queries)
    res["sufficiency"] = separation(top1, queries)
    del m
    gc.collect()
    torch.cuda.empty_cache()
    return res, ranked, top1


def rerank_eval(passages, queries, candidate_lists, k=20):
    from sentence_transformers import CrossEncoder
    by_id = {p["id"]: p["text"] for p in passages}
    rss0 = PROC.memory_info().rss
    out = {"model": RERANKER}
    for device in ("cuda", "cpu"):
        ce = CrossEncoder(RERANKER, device=device, max_length=512)
        ranked, top1, lat = [], [], []
        for q, cands in zip(queries, candidate_lists):
            c = cands[:k]
            t0 = time.perf_counter()
            sc = ce.predict([(q["query"], by_id[pid]) for pid in c], batch_size=k, show_progress_bar=False)
            lat.append((time.perf_counter() - t0) * 1000)
            order = np.argsort(-sc)
            ranked.append([c[i] for i in order] + cands[k:])
            top1.append(float(sc[order[0]]))
        out[f"latency_ms_top{k}_{device}_median"] = round(statistics.median(lat[2:]), 1)
        if device == "cpu":
            out["rss_increase_mb"] = round((PROC.memory_info().rss - rss0) / 2**20)
            out["retrieval"] = metrics(ranked, queries)
            out["sufficiency"] = separation(top1, queries)
        del ce
        gc.collect()
        torch.cuda.empty_cache()
    return out


def brute_force_scale_test(dim=384, n=50_000):
    X = np.random.default_rng(0).standard_normal((n, dim)).astype("float32")
    X /= np.linalg.norm(X, axis=1, keepdims=True)
    q = X[0]
    t0 = time.perf_counter()
    for _ in range(20):
        np.argpartition(-(X @ q), 10)[:10]
    return {"n_vectors": n, "dim": dim, "ms_per_query": round((time.perf_counter() - t0) / 20 * 1000, 2),
            "matrix_mb": round(X.nbytes / 2**20, 1)}


def main():
    passages, queries = load()
    texts = [p["text"] for p in passages]
    texts_hdr = [f"Consumer Protection Act 2019. Chapter: {p['chapter'].title()}. Section {p['section']}. "
                 f"{p['text']}" for p in passages]
    results = {"corpus_passages": len(passages), "answerable_queries": sum(bool(q["relevant"]) for q in queries),
               "unanswerable_queries": sum(not q["relevant"] for q in queries), "retrievers": {}}

    bm_rank, bm_top1, bm_lat = bm25_rank(passages, queries, texts)
    results["retrievers"]["bm25"] = {"retrieval": metrics(bm_rank, queries),
                                     "sufficiency": separation(bm_top1, queries),
                                     "query_latency_ms_cpu_median": round(bm_lat, 2)}
    bmh_rank, bmh_top1, _ = bm25_rank(passages, queries, texts_hdr)
    results["retrievers"]["bm25+header"] = {"retrieval": metrics(bmh_rank, queries),
                                            "sufficiency": separation(bmh_top1, queries)}
    print("bm25", results["retrievers"]["bm25"]["retrieval"]["hit@5"])

    dense_ranks = {}
    for key in DENSE:
        res, ranked, _ = dense_eval(key, passages, queries, texts)
        dense_ranks[key] = ranked
        results["retrievers"][key] = res
        results["retrievers"][f"hybrid_rrf(bm25,{key})"] = {
            "retrieval": metrics([rrf([a, b]) for a, b in zip(bm_rank, ranked)], queries)}
        print(key, res["retrieval"]["hit@5"], res["retrieval"]["mrr@10"],
              res["query_latency_ms_cpu_median"], "ms")

    for key in ("e5_small_multi", "bge_m3"):
        res, ranked, _ = dense_eval(key, passages, queries, texts_hdr)
        results["retrievers"][f"{key}+header"] = {"retrieval": res["retrieval"], "sufficiency": res["sufficiency"]}
        results["retrievers"][f"hybrid_rrf(bm25+header,{key}+header)"] = {
            "retrieval": metrics([rrf([a, b]) for a, b in zip(bmh_rank, ranked)], queries)}
        dense_ranks[f"{key}+header"] = ranked

    # cross-encoder rerank of the best cheap hybrid candidate list
    cands = [rrf([a, b]) for a, b in zip(bmh_rank, dense_ranks["e5_small_multi+header"])]
    results["retrievers"]["rerank(bge-reranker-v2-m3, top20 of hybrid e5_small+header)"] = \
        rerank_eval(passages, queries, cands)
    results["brute_force_scale_test"] = brute_force_scale_test()
    results["hardware_note"] = "CPU runs limited to 4 threads; GPU = RTX 4060 Laptop 8 GB (shared with other apps)"
    (RESULTS_DIR / "retrieval_eval.json").write_text(json.dumps(results, indent=2))
    print(json.dumps({k: {m: v["retrieval"][m] for m in ("hit@1", "hit@5", "mrr@10", "ndcg@10")}
                      for k, v in results["retrievers"].items()}, indent=1))


if __name__ == "__main__":
    main()
