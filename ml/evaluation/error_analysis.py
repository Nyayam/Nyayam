"""Bootstrap confidence intervals, error listing and CPU latency for the classifier candidates.

Run from the repo root:  .venv/Scripts/python ml/evaluation/error_analysis.py
Output: ml/results/classifier_errors.md, ml/results/classifier_ci.json
"""
from __future__ import annotations

import json
import statistics
import sys
import time
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics import f1_score

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "inference", ROOT / "training"):
    sys.path.insert(0, str(p))

from candidates import CANDIDATES, EmbeddingLR, get_encoder  # noqa: E402,F401
from common import LABELS, MODELS_DIR, RESULTS_DIR, load_split  # noqa: E402
from policy import Thresholds, decide  # noqa: E402

rng = np.random.default_rng(0)


def boot_ci(y, pred, fn, n=2000):
    y, pred = np.array(y), np.array(pred)
    vals = []
    for _ in range(n):
        idx = rng.integers(0, len(y), len(y))
        vals.append(fn(y[idx], pred[idx]))
    return float(np.percentile(vals, 2.5)), float(np.percentile(vals, 97.5))


def main():
    X, y, lang = load_split("test.csv")
    thresholds = json.loads((RESULTS_DIR / "classifier_thresholds.json").read_text())
    ci, md = {}, ["# Classifier error analysis (held-out test set)\n"]
    for name in CANDIDATES:
        model = joblib.load(MODELS_DIR / f"{name}.joblib")
        pr = model.predict_proba(X)
        cols = [list(model.classes_).index(c) for c in LABELS]
        pr = pr[:, cols]
        pred = [LABELS[i] for i in pr.argmax(1)]
        acc_ci = boot_ci(y, pred, lambda a, b: float((a == b).mean()))
        f1_ci = boot_ci(y, pred, lambda a, b: f1_score(a, b, average="macro", labels=LABELS, zero_division=0))
        ci[name] = {"accuracy_95ci": acc_ci, "macro_f1_95ci": f1_ci}
        if name in ("tfidf_wordchar_lr", "emb_e5small_lr", "keyword_rules"):
            th = Thresholds(**thresholds[name])
            md.append(f"\n## {name}\n\n| text | gold | top-1 (p) | policy action |\n|---|---|---|---|")
            for t, g, p in zip(X, y, pr):
                top = LABELS[p.argmax()]
                if top != g:
                    d = decide(p, LABELS, th)
                    act = d.action + (f" → {d.label}" if d.label else "")
                    md.append(f"| {t} | {g} | {top} ({p.max():.2f}) | {act} |")

    # CPU latency for the embedding candidate (deployment server may have no GPU)
    import torch
    torch.set_num_threads(4)
    cpu = EmbeddingLR("intfloat/multilingual-e5-small", "query: ", device="cpu")
    enc = get_encoder("intfloat/multilingual-e5-small", "cpu")
    times = []
    for t in X[:60]:
        t0 = time.perf_counter()
        enc.encode(["query: " + t], normalize_embeddings=True, show_progress_bar=False)
        times.append((time.perf_counter() - t0) * 1000)
    ci["emb_e5small_cpu_4threads_latency_ms"] = {"median": statistics.median(times[5:]),
                                                 "p95": float(np.percentile(times[5:], 95))}
    (RESULTS_DIR / "classifier_ci.json").write_text(json.dumps(ci, indent=2))
    (RESULTS_DIR / "classifier_errors.md").write_text("\n".join(md), encoding="utf-8")
    print(json.dumps(ci, indent=1))


if __name__ == "__main__":
    main()
