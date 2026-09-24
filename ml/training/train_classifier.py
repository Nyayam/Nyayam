"""Train and cross-validate every candidate classifier on the TRAIN split only.

Outputs (ml/results/):
  classifier_cv.json          5-fold CV metrics per candidate (train data only)
  classifier_thresholds.json  confidence thresholds tuned on CV predictions (never on test)
Outputs (ml/inference/artifacts/):
  <candidate>.joblib          model fitted on the full train split

Run from the repo root:  .venv/Scripts/python ml/training/train_classifier.py
"""
from __future__ import annotations

import json
import sys
import time
from pathlib import Path

import joblib
import numpy as np
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedKFold

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "inference"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from candidates import CANDIDATES, fresh  # noqa: E402
from common import LABELS, MODELS_DIR, RESULTS_DIR, load_split  # noqa: E402
from policy import Thresholds, policy_outcomes  # noqa: E402

SEED = 42
MAX_UNSAFE_RATE = 0.03  # tolerated share of wrong-accepts on CV when picking thresholds


def cv_probas(name: str, X: list[str], y: list[str]) -> np.ndarray:
    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)
    out = np.zeros((len(X), len(LABELS)))
    for tr, va in skf.split(X, y):
        est = fresh(name).fit([X[i] for i in tr], [y[i] for i in tr])
        p = est.predict_proba([X[i] for i in va])
        cols = [list(est.classes_).index(c) for c in LABELS]
        out[va] = p[:, cols]
    return out


def tune_thresholds(probas: np.ndarray, y: list[str]) -> tuple[Thresholds, dict]:
    """Lowest-clarification thresholds whose CV unsafe rate stays under MAX_UNSAFE_RATE."""
    best, best_out = None, None
    for accept in np.arange(0.30, 0.91, 0.05):
        for margin in (0.0, 0.05, 0.10, 0.15, 0.20, 0.30):
            for oos in (0.4, 0.5, 0.6):
                th = Thresholds(round(float(accept), 2), margin, oos)
                o = policy_outcomes(probas, LABELS, y, th)
                if o["unsafe_rate"] > MAX_UNSAFE_RATE:
                    continue
                if best_out is None or o["clarify_rate"] < best_out["clarify_rate"]:
                    best, best_out = th, o
    if best is None:  # nothing met the bound: fall back to the strictest setting
        best = Thresholds(0.9, 0.3, 0.6)
        best_out = policy_outcomes(probas, LABELS, y, best)
    return best, best_out


def main():
    X, y, _ = load_split("train.csv")
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    cv_report, thresholds = {}, {}
    for name in CANDIDATES:
        t0 = time.perf_counter()
        probas = cv_probas(name, X, y)
        pred = [LABELS[i] for i in probas.argmax(1)]
        th, outcome = tune_thresholds(probas, y)
        model = fresh(name).fit(X, y)
        joblib.dump(model, MODELS_DIR / f"{name}.joblib")
        cv_report[name] = {
            "cv_accuracy": accuracy_score(y, pred),
            "cv_macro_f1": f1_score(y, pred, average="macro"),
            "cv_policy_at_tuned_thresholds": outcome,
            "train_seconds_incl_cv": round(time.perf_counter() - t0, 2),
        }
        thresholds[name] = th.__dict__
        print(f"{name:22s} cv_acc={cv_report[name]['cv_accuracy']:.3f} "
              f"cv_macroF1={cv_report[name]['cv_macro_f1']:.3f} thresholds={th.__dict__}")
    (RESULTS_DIR / "classifier_cv.json").write_text(json.dumps(cv_report, indent=2))
    (RESULTS_DIR / "classifier_thresholds.json").write_text(json.dumps(thresholds, indent=2))


if __name__ == "__main__":
    main()
