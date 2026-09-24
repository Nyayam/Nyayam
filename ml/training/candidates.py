"""Candidate situation classifiers compared in the feasibility sprint.

Every candidate exposes the scikit-learn estimator interface (fit / predict_proba / classes_)
so the training, threshold-tuning and evaluation code treats them identically.
"""
from __future__ import annotations

import re

import numpy as np
from sklearn.base import BaseEstimator, ClassifierMixin, clone
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.svm import LinearSVC

from common import LABELS


def _normalise(text: str) -> str:
    text = text.lower()
    text = re.sub(r"[^\w\sऀ-ॿ]", " ", text)
    return re.sub(r"\s+", " ", text).strip()


# ---------------------------------------------------------------- keyword rules baseline
# Written the way a rules-only system would be written: obvious terms per life event.
KEYWORDS = {
    "consumer_refund": ["refund", "defective", "faulty", "warranty", "replace", "replacement", "seller",
                         "return", "broken", "damaged", "product", "kharab", "dukan", "saman",
                         "खराब", "रिफंड", "वारंटी", "सामान"],
    "salary_unpaid": ["salary", "wages", "wage", "pay", "paid", "employer", "settlement", "stipend",
                      "tankhwah", "tankha", "majdoori", "mazdoori", "dihadi", "वेतन", "तनख्वाह", "मजदूरी"],
    "tenant_deposit": ["landlord", "deposit", "tenant", "rent", "flat", "pg", "owner", "vacated",
                       "caution", "makaan", "makan", "kiraya", "मकान", "डिपॉजिट", "किराए", "किराये"],
    "cyber_fraud": ["otp", "upi", "fraud", "scam", "hacked", "hack", "phishing", "link", "online",
                    "cyber", "otp", "thagi", "ठगी", "हैक", "यूपीआई", "ओटीपी"],
    "police_complaint": ["police", "fir", "stolen", "theft", "chori", "thana", "thane", "threat",
                         "assault", "missing", "पुलिस", "चोरी", "एफआईआर", "थाने"],
}


class KeywordRules(BaseEstimator, ClassifierMixin):
    """Counts keyword hits per life event. No hits -> out_of_scope."""

    def fit(self, X, y):
        self.classes_ = np.array(LABELS)
        return self

    def predict_proba(self, X):
        out = np.zeros((len(X), len(self.classes_)))
        for i, text in enumerate(X):
            tokens = set(_normalise(text).split())
            scores = np.array([
                sum(1 for k in KEYWORDS.get(c, []) if k in tokens) for c in self.classes_
            ], dtype=float)
            if scores.sum() == 0:
                scores[list(self.classes_).index("out_of_scope")] = 1.0
            out[i] = scores / scores.sum()
        return out

    def predict(self, X):
        return self.classes_[self.predict_proba(X).argmax(1)]


# ---------------------------------------------------------------- TF-IDF baselines
def _word_tfidf():
    return TfidfVectorizer(preprocessor=_normalise, ngram_range=(1, 2), min_df=1, sublinear_tf=True)


def _char_tfidf():
    # char_wb n-grams make the model robust to typos and Hinglish spelling variation
    return TfidfVectorizer(preprocessor=_normalise, analyzer="char_wb", ngram_range=(2, 5),
                           min_df=1, sublinear_tf=True)


def tfidf_word_lr():
    return Pipeline([("tfidf", _word_tfidf()),
                     ("clf", LogisticRegression(C=10, max_iter=2000, class_weight="balanced"))])


def tfidf_wordchar_lr():
    feats = FeatureUnion([("word", _word_tfidf()), ("char", _char_tfidf())])
    return Pipeline([("tfidf", feats),
                     ("clf", LogisticRegression(C=10, max_iter=2000, class_weight="balanced"))])


def tfidf_wordchar_svm():
    feats = FeatureUnion([("word", _word_tfidf()), ("char", _char_tfidf())])
    svm = CalibratedClassifierCV(LinearSVC(C=0.5, class_weight="balanced"), cv=3, method="sigmoid")
    return Pipeline([("tfidf", feats), ("clf", svm)])


# ---------------------------------------------------------------- local sentence-embedding + LR
_ENCODERS: dict = {}
_EMB_CACHE: dict = {}


def get_encoder(name: str, device: str | None = None):
    if name not in _ENCODERS:
        from sentence_transformers import SentenceTransformer
        _ENCODERS[name] = SentenceTransformer(name, device=device)
    return _ENCODERS[name]


class EmbeddingLR(BaseEstimator, ClassifierMixin):
    """Frozen local sentence-embedding model + logistic-regression head."""

    def __init__(self, model_name: str = "intfloat/multilingual-e5-small", prefix: str = "query: ",
                 C: float = 10.0, device: str | None = None):
        self.model_name = model_name
        self.prefix = prefix
        self.C = C
        self.device = device

    def _embed(self, X):
        enc = get_encoder(self.model_name, self.device)
        missing = [t for t in X if (self.model_name, t) not in _EMB_CACHE]
        if missing:
            vecs = enc.encode([self.prefix + t for t in missing], normalize_embeddings=True,
                              batch_size=64, show_progress_bar=False)
            for t, v in zip(missing, vecs):
                _EMB_CACHE[(self.model_name, t)] = v
        return np.stack([_EMB_CACHE[(self.model_name, t)] for t in X])

    def embed_uncached(self, X):
        enc = get_encoder(self.model_name, self.device)
        return enc.encode([self.prefix + t for t in X], normalize_embeddings=True, show_progress_bar=False)

    def fit(self, X, y):
        self.head_ = LogisticRegression(C=self.C, max_iter=3000, class_weight="balanced")
        self.head_.fit(self._embed(list(X)), y)
        self.classes_ = self.head_.classes_
        return self

    def predict_proba(self, X, cache: bool = True):
        emb = self._embed(list(X)) if cache else self.embed_uncached(list(X))
        return self.head_.predict_proba(emb)

    def predict(self, X):
        return self.classes_[self.predict_proba(X).argmax(1)]

    def __getstate__(self):  # don't pickle the encoder; it is reloaded by name
        return {k: v for k, v in self.__dict__.items()}


CANDIDATES = {
    "keyword_rules": KeywordRules,
    "tfidf_word_lr": tfidf_word_lr,
    "tfidf_wordchar_lr": tfidf_wordchar_lr,
    "tfidf_wordchar_svm": tfidf_wordchar_svm,
    "emb_e5small_lr": lambda: EmbeddingLR("intfloat/multilingual-e5-small", "query: "),
    "emb_mpnet_multi_lr": lambda: EmbeddingLR(
        "sentence-transformers/paraphrase-multilingual-mpnet-base-v2", ""),
}


def fresh(name: str):
    est = CANDIDATES[name]()
    return clone(est) if not isinstance(est, KeywordRules) else est
