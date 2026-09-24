"""Evaluate trained classifiers on the held-out TEST split and the AMBIGUOUS set.

Thresholds come from ml/results/classifier_thresholds.json (tuned on train CV only).
Outputs: ml/results/classifier_eval.json, classifier_eval.md, confusion_<model>.png

Run from the repo root:  .venv/Scripts/python ml/evaluation/evaluate_classifier.py
"""
from __future__ import annotations

import json
import os
import statistics
import sys
import time
from collections import defaultdict
from pathlib import Path

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from sklearn.metrics import (accuracy_score, classification_report, confusion_matrix,  # noqa: E402
                             precision_recall_fscore_support)

ROOT = Path(__file__).resolve().parents[1]
for p in (ROOT, ROOT / "inference", ROOT / "training"):
    sys.path.insert(0, str(p))

from candidates import CANDIDATES, EmbeddingLR  # noqa: E402,F401  (needed to unpickle)
from common import LABELS, MODELS_DIR, RESULTS_DIR, load_split, read_csv  # noqa: E402
from policy import Thresholds, decide, policy_outcomes  # noqa: E402


def aligned_proba(model, X):
    p = model.predict_proba(X)
    cols = [list(model.classes_).index(c) for c in LABELS]
    return p[:, cols]


def single_query_latency_ms(model, X, n=40):
    times = []
    for t in X[:n]:
        t0 = time.perf_counter()
        if isinstance(model, EmbeddingLR):
            model.predict_proba([t], cache=False)
        else:
            model.predict_proba([t])
        times.append((time.perf_counter() - t0) * 1000)
    return statistics.median(times), max(times)


def plot_cm(cm, name):
    fig, ax = plt.subplots(figsize=(7, 6))
    ax.imshow(cm, cmap="Blues")
    short = ["consumer", "salary", "deposit", "cyber", "police", "out_of_scope"]
    ax.set_xticks(range(len(LABELS)), short, rotation=35, ha="right")
    ax.set_yticks(range(len(LABELS)), short)
    for i in range(len(LABELS)):
        for j in range(len(LABELS)):
            ax.text(j, i, cm[i, j], ha="center", va="center",
                    color="white" if cm[i, j] > cm.max() / 2 else "black")
    ax.set_xlabel("predicted")
    ax.set_ylabel("true")
    ax.set_title(f"Test confusion matrix: {name}")
    fig.tight_layout()
    fig.savefig(RESULTS_DIR / f"confusion_{name}.png", dpi=110)
    plt.close(fig)


def main():
    X, y, lang = load_split("test.csv")
    amb = read_csv("ambiguous.csv")
    thresholds = json.loads((RESULTS_DIR / "classifier_thresholds.json").read_text())
    report, md = {}, []
    for name in CANDIDATES:
        model = joblib.load(MODELS_DIR / f"{name}.joblib")
        probas = aligned_proba(model, X)
        pred = [LABELS[i] for i in probas.argmax(1)]
        p, r, f, s = precision_recall_fscore_support(y, pred, labels=LABELS, zero_division=0)
        cm = confusion_matrix(y, pred, labels=LABELS)
        plot_cm(cm, name)
        by_lang = defaultdict(list)
        for g, pr, lg in zip(y, pred, lang):
            by_lang[lg].append(g == pr)
        th = Thresholds(**thresholds[name])
        policy = policy_outcomes(probas, LABELS, y, th)

        # ambiguous set: acceptable-label hit rate and whether the policy asks to clarify
        ap = aligned_proba(model, [a["text"] for a in amb])
        amb_rows = []
        for a, pa in zip(amb, ap):
            ok = set(a["acceptable_labels"].split("|"))
            d = decide(pa, LABELS, th)
            top2 = [LABELS[i] for i in np.argsort(-pa)[:2]]
            amb_rows.append({
                "top1_acceptable": LABELS[pa.argmax()] in ok,
                "top2_hits_acceptable": bool(set(top2) & ok),
                "action": d.action,
                "unsafe": d.action == "accept" and d.label not in ok,
                "vague": a["vague"] == "1",
            })
        vague = [r_ for r_ in amb_rows if r_["vague"]]
        specific = [r_ for r_ in amb_rows if not r_["vague"]]
        med, worst = single_query_latency_ms(model, X)
        size_kb = os.path.getsize(MODELS_DIR / f"{name}.joblib") / 1024

        report[name] = {
            "test_accuracy": accuracy_score(y, pred),
            "macro_precision": float(np.mean(p)), "macro_recall": float(np.mean(r)),
            "macro_f1": float(np.mean(f)),
            "per_class": {lbl: {"precision": float(p[i]), "recall": float(r[i]), "f1": float(f[i]),
                                "support": int(s[i])} for i, lbl in enumerate(LABELS)},
            "confusion_matrix": cm.tolist(),
            "accuracy_by_language": {k: {"acc": sum(v) / len(v), "n": len(v)} for k, v in by_lang.items()},
            "thresholds": thresholds[name],
            "policy_on_test": policy,
            "ambiguous": {
                "n": len(amb_rows),
                "top1_acceptable_rate_specific": sum(r_["top1_acceptable"] for r_ in specific) / len(specific),
                "top2_acceptable_rate_specific": sum(r_["top2_hits_acceptable"] for r_ in specific) / len(specific),
                "clarify_or_oos_rate_on_vague": sum(r_["action"] != "accept" for r_ in vague) / len(vague),
                "unsafe_accepts": sum(r_["unsafe"] for r_ in amb_rows),
            },
            "latency_ms_single_query_median": round(med, 2),
            "latency_ms_single_query_max": round(worst, 2),
            "artifact_size_kb": round(size_kb, 1),
        }
        md.append(f"## {name}\n\n```\n{classification_report(y, pred, labels=LABELS, zero_division=0, digits=3)}```\n")
        rr = report[name]
        print(f"{name:22s} acc={rr['test_accuracy']:.3f} macroF1={rr['macro_f1']:.3f} "
              f"lang={ {k: round(v['acc'], 2) for k, v in rr['accuracy_by_language'].items()} } "
              f"unsafe={policy['unsafe_rate']:.3f} clarify={policy['clarify_rate']:.3f} "
              f"amb_top1={rr['ambiguous']['top1_acceptable_rate_specific']:.2f} "
              f"vague_clarify={rr['ambiguous']['clarify_or_oos_rate_on_vague']:.2f} "
              f"lat={med:.1f}ms")

    (RESULTS_DIR / "classifier_eval.json").write_text(json.dumps(report, indent=2))
    (RESULTS_DIR / "classifier_eval.md").write_text("# Classifier test-set reports\n\n" + "\n".join(md))


if __name__ == "__main__":
    main()
