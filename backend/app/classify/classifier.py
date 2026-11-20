"""The situation classifier package (W03-08; FR2; DEC-033; ADR-0006, ADR-0009).

Two team-trained models, as approved:
- **Primary:** the multilingual-e5-small encoder (frozen, local, CPU) with the team's logistic-regression
  head.
- **Fallback:** TF-IDF word and character n-grams with logistic regression. It needs no encoder and no
  PyTorch.

``load_classifier`` resolves every file through the model registry and verifies its SHA-256 first
(W03-07). A missing or damaged file stops the load with ``ModelFileError``: there is no download, and no
silent fallback over a broken file. The fallback (ADR-0006) is for a verified encoder that cannot be
loaded or run, for example when the ``encoder`` extra is not installed, or when the encoder fails on a
request. Then the TF-IDF model answers and the prediction says so.

A ``Prediction`` is a ranking, not a decision. The confidence policy, thresholds and out-of-scope options
come with W04-09 (E3-4/E3-5), and the citizen always confirms (DEC-033). Situation text is never logged.
"""

from __future__ import annotations

import logging
from collections.abc import Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Protocol

import numpy as np

from app.classify.artifacts import load_artifact
from app.model_registry import ModelFileError, ModelRegistry, enforce_offline_env

log = logging.getLogger(__name__)

ENCODER_ID = "ks-embed-e5-small"
HEAD_ID = "ks-classifier-head-e5-lr"
TFIDF_ID = "ks-classifier-tfidf-wordchar-lr"
# The classifier's labels (DEC-002: five life events and out_of_scope), in the order the sprint used.
LABELS = (
    "consumer_refund",
    "salary_unpaid",
    "tenant_deposit",
    "cyber_fraud",
    "police_complaint",
    "out_of_scope",
)
MAX_INPUT_CHARS = 1000  # as in the sprint prototype (ml/inference/classifier.py)
MIN_INPUT_CHARS = 3  # shorter text gets no ranking; the policy (W04-09) asks the citizen to say more
ENCODER_BATCH = 64  # as in the sprint, which the reproduction test compares against


class Model(Protocol):
    model_id: str
    version: str

    def probabilities(self, texts: Sequence[str]) -> np.ndarray:
        """One row per text, one column per label in ``LABELS`` order."""
        ...


@dataclass(frozen=True)
class Prediction:
    """Probabilities for one situation text, highest first; ties in ``LABELS`` order."""

    ranked: tuple[tuple[str, float], ...]
    model_id: str
    classifier_version: str
    fallback: bool  # the TF-IDF fallback answered because the primary was unavailable

    @property
    def top(self) -> str | None:
        return self.ranked[0][0] if self.ranked else None


def check_labels(classes: Sequence[str], model_id: str) -> list[int]:
    """Column of each label in ``LABELS`` order. An artifact with other labels must not be used."""
    found = [str(c) for c in classes]
    if sorted(found) != sorted(LABELS):
        raise ModelFileError(f"model {model_id}: labels {found} are not the classifier labels {list(LABELS)}")
    return [found.index(label) for label in LABELS]


def _version(registry: ModelRegistry, model_id: str, main_file: str | None = None) -> str:
    files = registry.entry(model_id).files
    sha = next(f.sha256 for f in files if main_file is None or f.path == main_file)
    return f"{model_id}@{sha[:12]}"


class TfidfModel:
    def __init__(self, pipeline: Any, version: str) -> None:
        self.model_id = TFIDF_ID
        self.version = version
        self._pipeline = pipeline
        self._columns = check_labels(pipeline.classes_, TFIDF_ID)

    def probabilities(self, texts: Sequence[str]) -> np.ndarray:
        return np.asarray(self._pipeline.predict_proba(list(texts)))[:, self._columns]


class EncoderModel:
    def __init__(self, head: Any, encoder: Any, version: str) -> None:
        self.model_id = HEAD_ID
        self.version = version
        self._head = head.head_
        self._prefix = str(head.prefix)
        self._encoder = encoder
        self._columns = check_labels(head.classes_, HEAD_ID)

    def probabilities(self, texts: Sequence[str]) -> np.ndarray:
        embeddings = self._encoder.encode(
            [self._prefix + t for t in texts],
            batch_size=ENCODER_BATCH,
            normalize_embeddings=True,
            show_progress_bar=False,
            convert_to_numpy=True,
        )
        return np.asarray(self._head.predict_proba(embeddings))[:, self._columns]


def _prepare(text: str) -> str | None:
    text = (text or "").strip()[:MAX_INPUT_CHARS]
    return text if len(text) >= MIN_INPUT_CHARS else None


def _ranked(row: np.ndarray) -> tuple[tuple[str, float], ...]:
    order = sorted(range(len(LABELS)), key=lambda i: (-float(row[i]), i))
    return tuple((LABELS[i], float(row[i])) for i in order)


class SituationClassifier:
    def __init__(self, primary: Model | None, fallback: Model) -> None:
        self.primary = primary
        self.fallback = fallback

    @property
    def primary_available(self) -> bool:
        return self.primary is not None

    def predict(self, text: str) -> Prediction:
        return self.predict_many([text])[0]

    def predict_many(self, texts: Sequence[str]) -> list[Prediction]:
        prepared = [_prepare(t) for t in texts]
        usable = [t for t in prepared if t is not None]
        model: Model = self.primary or self.fallback
        rows = np.zeros((0, len(LABELS)))
        if usable:
            try:
                rows = model.probabilities(usable)
            except Exception as exc:  # ADR-0006: the fallback answers if the encoder fails
                if model is self.fallback:
                    raise
                # The exception's message may quote the input, so only its type is logged.
                log.warning(
                    "primary classifier failed (%s); the TF-IDF fallback answered", type(exc).__name__
                )
                model = self.fallback
                rows = model.probabilities(usable)
        used_fallback = model is self.fallback and self.primary is not self.fallback
        results: list[Prediction] = []
        it = iter(rows)
        for text in prepared:
            ranked = _ranked(next(it)) if text is not None else ()
            results.append(Prediction(ranked, model.model_id, model.version, used_fallback))
        return results


def _load_encoder(path: Path) -> Any:
    """The e5-small encoder from its verified directory, CPU only, local files only (MR-3)."""
    from sentence_transformers import SentenceTransformer  # the ``encoder`` extra; offline env is set first

    return SentenceTransformer(str(path), device="cpu", local_files_only=True, trust_remote_code=False)


def load_fallback(registry: ModelRegistry) -> TfidfModel:
    """The TF-IDF model, after its file is verified."""
    path = registry.verified_path(TFIDF_ID)
    return TfidfModel(load_artifact(path), _version(registry, TFIDF_ID))


def load_classifier(registry: ModelRegistry) -> SituationClassifier:
    """Verify the three classifier models, then load the primary (or only the fallback, if the encoder
    cannot load)."""
    enforce_offline_env()
    encoder_path = registry.verified_path(ENCODER_ID)
    head_path = registry.verified_path(HEAD_ID)
    fallback = load_fallback(registry)
    try:
        # The head and the encoder together are the primary model; ADR-0006 covers either failing to load.
        # Their files were verified above, so a failure here is a load error, not tampering.
        head = load_artifact(head_path)
        encoder = _load_encoder(encoder_path)
    except Exception as exc:  # ADR-0006: "used if the embedding model fails to load"
        log.warning(
            "the e5-small primary could not be loaded (%s); the TF-IDF fallback serves", type(exc).__name__
        )
        return SituationClassifier(None, fallback)
    version = f"{_version(registry, HEAD_ID)}+{_version(registry, ENCODER_ID, 'model.safetensors')}"
    return SituationClassifier(EncoderModel(head, encoder, version), fallback)
