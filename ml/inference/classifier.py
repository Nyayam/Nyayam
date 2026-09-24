"""Situation classifier inference entry point (prototype).

    from classifier import SituationClassifier
    clf = SituationClassifier()               # primary: local e5-small embedding + LR
    clf = SituationClassifier("tfidf_wordchar_lr")   # fallback: no PyTorch needed
    clf.classify("landlord not returning my deposit")

Returns a policy Decision (accept / clarify / out_of_scope) with ranked options. Out-of-scope
decisions still carry the closest supported options so the UI never hard-rejects a citizen.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib

HERE = Path(__file__).resolve().parent
for p in (HERE, HERE.parent, HERE.parent / "training"):
    sys.path.insert(0, str(p))

from candidates import EmbeddingLR, KeywordRules  # noqa: E402,F401  (needed to unpickle)
from common import LABELS, MODELS_DIR, RESULTS_DIR  # noqa: E402
from policy import Decision, Thresholds, decide  # noqa: E402

MAX_INPUT_CHARS = 1000


class SituationClassifier:
    def __init__(self, model_name: str = "emb_e5small_lr", device: str | None = "cpu"):
        self.model_name = model_name
        self.model = joblib.load(MODELS_DIR / f"{model_name}.joblib")
        if isinstance(self.model, EmbeddingLR):
            self.model.device = device
        th = json.loads((RESULTS_DIR / "classifier_thresholds.json").read_text())[model_name]
        self.thresholds = Thresholds(**th)
        self._cols = [list(self.model.classes_).index(c) for c in LABELS]

    def classify(self, text: str) -> Decision:
        text = (text or "").strip()[:MAX_INPUT_CHARS]
        if len(text) < 3:
            return Decision("clarify", None, 0.0, [])
        if isinstance(self.model, EmbeddingLR):
            proba = self.model.predict_proba([text], cache=False)[0]
        else:
            proba = self.model.predict_proba([text])[0]
        return decide(proba[self._cols], LABELS, self.thresholds)


if __name__ == "__main__":
    clf = SituationClassifier(sys.argv[1] if len(sys.argv) > 1 else "emb_e5small_lr")
    for q in ["The seller refuses to refund my broken mixer",
              "makaan malik deposit nahi lauta raha",
              "my money is stuck",
              "how do I get a divorce"]:
        print(q, "->", clf.classify(q))
