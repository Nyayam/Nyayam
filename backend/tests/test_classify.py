"""Situation classifier package (W03-08; DEC-033; ADR-0006, ADR-0009; ml/MODEL_REGISTRY.md MR-3, MR-4).

Acceptance (MEP §26): the sprint metrics are reproduced. The packaged classifier is evaluated on the frozen
test set v1 and compared with the numbers the feasibility sprint recorded in
``ml/results/classifier_eval.json``. Nothing is re-measured by hand or copied into this file.
- The TF-IDF fallback artifact is in the repository, so its reproduction runs everywhere, CI included.
- The primary (e5-small + LR) needs the ``encoder`` extra and the e5-small weights in ``models/e5-small/``
  (gitignored). Without them those tests are skipped and say why.
"""

from __future__ import annotations

import csv
import hashlib
import importlib.util
import json
import logging
import os
import pickle
import shutil
import socket
from collections.abc import Sequence
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pytest
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from test_model_registry import entry, write_files, write_manifest

from app.classify import classifier
from app.classify.artifacts import load_artifact, normalise
from app.classify.classifier import (
    ENCODER_ID,
    HEAD_ID,
    LABELS,
    MAX_INPUT_CHARS,
    TFIDF_ID,
    Prediction,
    SituationClassifier,
    check_labels,
    load_classifier,
    load_fallback,
)
from app.model_registry import REPO_ROOT, ModelFileError, ModelRegistry

REAL_MANIFEST = REPO_ROOT / "ml" / "model_manifest.json"
DATASET = REPO_ROOT / "ml" / "dataset"
SPRINT_RESULTS = REPO_ROOT / "ml" / "results" / "classifier_eval.json"


def real_registry() -> ModelRegistry:
    return ModelRegistry(REAL_MANIFEST, layout="dev", root=REPO_ROOT)


def encoder_missing() -> str | None:
    if importlib.util.find_spec("sentence_transformers") is None:
        return "the 'encoder' extra is not installed (uv sync --extra encoder)"
    if not real_registry().location(ENCODER_ID).is_dir():
        return "e5-small weights not provisioned in models/e5-small/ (gitignored, MODEL_REGISTRY rule 1)"
    return None


needs_encoder = pytest.mark.skipif(encoder_missing() is not None, reason=str(encoder_missing()))


def frozen_test_set() -> tuple[list[str], list[str]]:
    """ml/dataset/test.csv, after checking it against ml/dataset/v1.sha256 (the frozen v1 split)."""
    expected = dict(reversed(line.split()) for line in (DATASET / "v1.sha256").read_text().splitlines())
    data = (DATASET / "test.csv").read_bytes()
    assert hashlib.sha256(data).hexdigest() == expected["test.csv"], "test set v1 changed"
    rows = list(csv.DictReader(data.decode("utf-8").splitlines()))
    return [r["text"] for r in rows], [r["label"] for r in rows]


def sprint(name: str) -> dict[str, Any]:
    result: dict[str, Any] = json.loads(SPRINT_RESULTS.read_text(encoding="utf-8"))[name]
    return result


def assert_reproduces(model: SituationClassifier, sprint_name: str) -> None:
    texts, gold = frozen_test_set()
    predictions = model.predict_many(texts)
    pred = [p.top for p in predictions]
    p, r, f, _ = precision_recall_fscore_support(gold, pred, labels=list(LABELS), zero_division=0)
    recorded = sprint(sprint_name)
    assert confusion_matrix(gold, pred, labels=list(LABELS)).tolist() == recorded["confusion_matrix"]
    assert accuracy_score(gold, pred) == pytest.approx(recorded["test_accuracy"], abs=1e-12)
    assert float(np.mean(f)) == pytest.approx(recorded["macro_f1"], abs=1e-12)
    assert float(np.mean(p)) == pytest.approx(recorded["macro_precision"], abs=1e-12)
    assert float(np.mean(r)) == pytest.approx(recorded["macro_recall"], abs=1e-12)


@pytest.fixture(scope="module")
def fallback_only() -> SituationClassifier:
    return SituationClassifier(primary=None, fallback=load_fallback(real_registry()))


@pytest.fixture
def stand_in_encoder(tmp_path: Path) -> ModelRegistry:
    """The real head and TF-IDF artifacts (copied), plus a stand-in encoder entry with tiny files."""
    real = json.loads(REAL_MANIFEST.read_text(encoding="utf-8"))["models"]
    entries = [m for m in real if m["id"] in (HEAD_ID, TFIDF_ID)]
    for m in entries:
        target = tmp_path / m["local_path"]["dev"]
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(REPO_ROOT / m["local_path"]["dev"], target)
    files = {"modules.json": b"[]", "model.safetensors": b"stand-in weights"}
    write_files(tmp_path / "models" / "e5-small", files)
    entries.append(entry(ENCODER_ID, files, "models/e5-small/", "/models/e5-small/"))
    return ModelRegistry(write_manifest(tmp_path, *entries), layout="dev", root=tmp_path)


@pytest.fixture
def network_attempts(monkeypatch: pytest.MonkeyPatch) -> list[object]:
    attempts: list[object] = []

    def refuse(*args: object, **kwargs: object) -> None:
        attempts.append(args)
        raise OSError("network blocked by the test")

    monkeypatch.setattr(socket, "getaddrinfo", refuse)
    monkeypatch.setattr(socket.socket, "connect", refuse)
    monkeypatch.setattr(socket.socket, "connect_ex", refuse)
    return attempts


class Fixed:
    """A model that returns the same probabilities for every text."""

    model_id = "ks-test-fixed"
    version = "ks-test-fixed@000000000000"

    def __init__(self, row: Sequence[float]) -> None:
        self.row = np.asarray(row, dtype=float)

    def probabilities(self, texts: Sequence[str]) -> np.ndarray:
        return np.tile(self.row, (len(texts), 1))


class Failing(Fixed):
    def probabilities(self, texts: Sequence[str]) -> np.ndarray:
        raise RuntimeError("encoder exploded")


# ------------------------------------------------------------------------ acceptance: sprint metrics


def test_tfidf_fallback_reproduces_the_sprint_metrics(fallback_only: SituationClassifier) -> None:
    assert_reproduces(fallback_only, "tfidf_wordchar_lr")


@needs_encoder
def test_primary_reproduces_the_sprint_metrics() -> None:
    model = load_classifier(real_registry())
    assert model.primary_available
    assert_reproduces(model, "emb_e5small_lr")


# ------------------------------------------------------------------------ integrity (T-OFF-03, pickles)


def test_t_off_03_the_classifier_does_not_load_without_the_encoder_weights(tmp_path: Path) -> None:
    for name in ("emb_e5small_lr.joblib", "tfidf_wordchar_lr.joblib"):
        target = tmp_path / "ml" / "inference" / "artifacts" / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(REPO_ROOT / "ml" / "inference" / "artifacts" / name, target)
    with pytest.raises(ModelFileError, match=ENCODER_ID):
        load_classifier(ModelRegistry(REAL_MANIFEST, layout="dev", root=tmp_path))


def test_a_tampered_artifact_is_refused_before_it_is_unpickled(
    stand_in_encoder: ModelRegistry, monkeypatch: pytest.MonkeyPatch
) -> None:
    path = stand_in_encoder.location(TFIDF_ID)
    data = bytearray(path.read_bytes())
    data[-1] ^= 0xFF
    path.write_bytes(bytes(data))
    unpickled: list[Path] = []
    monkeypatch.setattr(classifier, "load_artifact", lambda p: unpickled.append(p))
    with pytest.raises(ModelFileError, match="SHA-256 does not match"):
        load_fallback(stand_in_encoder)
    assert unpickled == []


class _CallsPrint:
    def __reduce__(self) -> tuple[Any, tuple[str]]:
        return (print, ("unpickling ran code",))


def test_the_unpickler_refuses_anything_outside_the_allow_list(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    path = tmp_path / "planted.joblib"
    joblib.dump(_CallsPrint(), path)
    with pytest.raises(pickle.UnpicklingError, match="not on the allow-list"):
        load_artifact(path)
    assert "unpickling ran code" not in capsys.readouterr().out


def test_an_object_array_cannot_carry_code_past_the_allow_list(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    # Code review, 20 Nov 2026: joblib stores an object-dtype array as a nested pickle. joblib 1.6.0 (pinned,
    # MR-4) reads it through the outer unpickler's find_class, so the allow-list applies inside it too. This
    # test fails if a joblib upgrade loses that.
    planted = np.empty(1, dtype=object)
    planted[0] = _CallsPrint()
    path = tmp_path / "planted-array.joblib"
    joblib.dump({"classes_": planted}, path)
    with pytest.raises(pickle.UnpicklingError, match="not on the allow-list"):
        load_artifact(path)
    assert "unpickling ran code" not in capsys.readouterr().out


def test_only_the_two_prototype_names_are_mapped(tmp_path: Path) -> None:
    path = tmp_path / "planted.joblib"
    path.write_bytes(b"\x80\x04\x95\x1c\x00\x00\x00\x00\x00\x00\x00\x8c\ncandidates\x8c\x0cKeywordRules\x93.")
    with pytest.raises(pickle.UnpicklingError, match=r"candidates\.KeywordRules"):
        load_artifact(path)


def test_artifact_labels_must_be_the_classifier_labels() -> None:
    check_labels(list(reversed(LABELS)), TFIDF_ID)  # order does not matter
    with pytest.raises(ModelFileError, match="labels"):
        check_labels(["consumer_refund", "out_of_scope"], TFIDF_ID)


# ------------------------------------------------------------------------ fallback and offline loading


def test_an_encoder_that_cannot_load_leaves_the_fallback_serving(
    stand_in_encoder: ModelRegistry, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    def no_encoder(path: Path) -> Any:
        raise ImportError("sentence_transformers is not installed")

    monkeypatch.setattr(classifier, "_load_encoder", no_encoder)
    with caplog.at_level(logging.WARNING, logger="app.classify.classifier"):
        model = load_classifier(stand_in_encoder)
    assert not model.primary_available
    prediction = model.predict("my landlord kept the deposit")
    assert (prediction.model_id, prediction.fallback) == (TFIDF_ID, True)
    assert "TF-IDF fallback" in caplog.text


def test_a_head_that_cannot_load_leaves_the_fallback_serving(
    stand_in_encoder: ModelRegistry, monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture
) -> None:
    # Code review, 20 Nov 2026: the LR head is part of the primary model, so ADR-0006 covers it too.
    head_path = stand_in_encoder.verified_path(HEAD_ID)
    real_load = classifier.load_artifact

    def head_does_not_load(path: Path) -> Any:
        if path == head_path:
            raise pickle.UnpicklingError("stand-in: the head's pickle layout changed")
        return real_load(path)

    monkeypatch.setattr(classifier, "load_artifact", head_does_not_load)
    with caplog.at_level(logging.WARNING, logger="app.classify.classifier"):
        model = load_classifier(stand_in_encoder)
    assert not model.primary_available
    prediction = model.predict("my landlord kept the deposit")
    assert (prediction.model_id, prediction.fallback) == (TFIDF_ID, True)
    assert "UnpicklingError" in caplog.text


def test_offline_env_is_set_before_the_encoder_loads(
    stand_in_encoder: ModelRegistry, monkeypatch: pytest.MonkeyPatch
) -> None:
    for name in ("HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE", "HF_HUB_DISABLE_TELEMETRY"):
        monkeypatch.setenv(name, "0")
    seen: dict[str, str | None] = {}

    def record_env(path: Path) -> Any:
        seen.update(
            {
                k: os.environ.get(k)
                for k in ("HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE", "HF_HUB_DISABLE_TELEMETRY")
            }
        )
        raise ImportError("stop here")

    monkeypatch.setattr(classifier, "_load_encoder", record_env)
    load_classifier(stand_in_encoder)
    assert seen == {"HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "HF_HUB_DISABLE_TELEMETRY": "1"}


def test_a_primary_failure_at_request_time_is_answered_by_the_fallback_without_logging_the_text(
    fallback_only: SituationClassifier, caplog: pytest.LogCaptureFixture
) -> None:
    model = SituationClassifier(primary=Failing([1, 0, 0, 0, 0, 0]), fallback=fallback_only.fallback)
    situation = "my employer Ramesh Kumar has not paid salary for three months"
    with caplog.at_level(logging.DEBUG):
        prediction = model.predict(situation)
    assert (prediction.model_id, prediction.fallback) == (TFIDF_ID, True)
    assert prediction.top == "salary_unpaid"
    assert "RuntimeError" in caplog.text
    assert "Ramesh" not in caplog.text and "salary" not in caplog.text


@needs_encoder
def test_t_off_02_the_primary_loads_and_classifies_with_the_network_blocked(
    network_attempts: list[object],
) -> None:
    model = load_classifier(real_registry())
    predictions = model.predict_many(
        ["the seller refuses to refund my broken mixer", "makaan malik deposit nahi lauta raha"]
    )
    assert [p.top for p in predictions] == ["consumer_refund", "tenant_deposit"]
    assert all(p.model_id == HEAD_ID and not p.fallback for p in predictions)
    assert network_attempts == []


@needs_encoder
def test_mr_3_the_encoder_loads_from_the_verified_path_not_the_pickled_hub_name(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    import sentence_transformers

    calls: list[tuple[Any, dict[str, Any]]] = []
    real = sentence_transformers.SentenceTransformer

    def spy(*args: Any, **kwargs: Any) -> Any:
        calls.append((args, kwargs))
        return real(*args, **kwargs)

    monkeypatch.setattr(sentence_transformers, "SentenceTransformer", spy)
    registry = real_registry()
    load_classifier(registry)
    assert len(calls) == 1
    args, kwargs = calls[0]
    assert args == (str(registry.verified_path(ENCODER_ID)),)
    assert kwargs["local_files_only"] is True
    assert kwargs.get("trust_remote_code", False) is False


# ------------------------------------------------------------------------ behaviour (T-CL-07 subset)


@pytest.mark.parametrize(
    "text",
    [
        "teh sellr refuse refnd for brokn fan",
        "LANDLORD NOT RETURNING DEPOSIT!!!",
        "salary ... not paid ??? ;;; ###",
        "my upi got hacked 😡😡 money gone",
        "मकान मालिक डिपॉजिट नहीं लौटा रहा",
        "x" * 5000,
    ],
)
def test_any_reasonable_input_gives_a_full_ranking(fallback_only: SituationClassifier, text: str) -> None:
    prediction = fallback_only.predict(text)
    assert {label for label, _ in prediction.ranked} == set(LABELS)
    assert sum(p for _, p in prediction.ranked) == pytest.approx(1.0)
    probabilities = [p for _, p in prediction.ranked]
    assert probabilities == sorted(probabilities, reverse=True)


@pytest.mark.parametrize("text", ["", "   ", "\n\t", "ok", " a "])
def test_empty_or_too_short_input_gives_no_ranking(fallback_only: SituationClassifier, text: str) -> None:
    prediction = fallback_only.predict(text)
    assert prediction.ranked == ()
    assert prediction.top is None


def test_long_input_is_cut_to_the_first_1000_characters(fallback_only: SituationClassifier) -> None:
    text = "  my landlord has not returned the deposit " + "and more words " * 400
    assert len(text) > MAX_INPUT_CHARS
    assert fallback_only.predict(text) == fallback_only.predict(text.strip()[:MAX_INPUT_CHARS])


def test_predictions_are_deterministic(fallback_only: SituationClassifier) -> None:
    text = "OTP fraud, bank money debited"
    assert fallback_only.predict(text) == fallback_only.predict(text)
    assert fallback_only.predict_many([text, text]) == [fallback_only.predict(text)] * 2


def test_ties_are_broken_by_label_order() -> None:
    model = SituationClassifier(
        primary=Fixed([0.2, 0.2, 0.2, 0.2, 0.1, 0.1]), fallback=Fixed([1, 0, 0, 0, 0, 0])
    )
    assert [label for label, _ in model.predict("anything at all").ranked] == list(LABELS)


def test_prediction_names_the_exact_artifacts(fallback_only: SituationClassifier) -> None:
    sha = real_registry().entry(TFIDF_ID).files[0].sha256
    prediction = fallback_only.predict("seller refused refund for defective phone")
    assert prediction.classifier_version == f"{TFIDF_ID}@{sha[:12]}"
    assert isinstance(prediction, Prediction)


@needs_encoder
def test_primary_version_names_the_head_and_the_encoder() -> None:
    registry = real_registry()
    head = registry.entry(HEAD_ID).files[0].sha256
    weights = next(f.sha256 for f in registry.entry(ENCODER_ID).files if f.path == "model.safetensors")
    prediction = load_classifier(registry).predict("seller refused refund for defective phone")
    assert prediction.classifier_version == f"{HEAD_ID}@{head[:12]}+{ENCODER_ID}@{weights[:12]}"


def test_the_tfidf_preprocessor_matches_the_prototype() -> None:
    # ml/training/candidates.py: lower-case; anything but word characters, spaces and Devanagari -> space.
    assert normalise("  Refund!!  NOT-given, ₹500 ") == "refund not given 500"
    assert normalise("मकान मालिक, डिपॉजिट?") == "मकान मालिक डिपॉजिट"
