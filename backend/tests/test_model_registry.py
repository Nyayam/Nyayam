"""Model path resolver (W03-07; DEC-031; PRE_IMPLEMENTATION_BASELINE §12A L1) and T-OFF-03.

T-OFF-03: a missing or corrupted model file fails fast with a clear error, and nothing tries to download
it. The tests build small manifests in a temporary directory; the last tests check the real
``ml/model_manifest.json`` and the team-trained artifacts committed next to it.
"""

from __future__ import annotations

import hashlib
import json
import re
import socket
from pathlib import Path
from typing import Any

import pytest

from app import model_registry
from app.config import Settings
from app.model_registry import OFFLINE_ENV, REPO_ROOT, ModelFileError, ModelRegistry, enforce_offline_env

REAL_MANIFEST = REPO_ROOT / "ml" / "model_manifest.json"
FILES = {"config.json": b'{"hidden": 4}', "weights/model.safetensors": b"\x01" * 64}


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def entry(model_id: str, files: dict[str, bytes], dev: str, container: str, **extra: Any) -> dict[str, Any]:
    return {
        "id": model_id,
        "use": extra.pop("use", "production"),
        "mandatory": extra.pop("mandatory", True),
        "local_path": {"dev": dev, "container": container},
        "files": [{"path": p, "bytes": len(d), "sha256": sha256(d)} for p, d in files.items()],
        **extra,
    }


def write_manifest(tmp_path: Path, *entries: dict[str, Any]) -> Path:
    path = tmp_path / "model_manifest.json"
    path.write_text(
        json.dumps({"schema": "nyayam-model-manifest/1", "models": list(entries)}), encoding="utf-8"
    )
    return path


def write_files(base: Path, files: dict[str, bytes]) -> None:
    for name, data in files.items():
        (base / name).parent.mkdir(parents=True, exist_ok=True)
        (base / name).write_bytes(data)


@pytest.fixture
def encoder(tmp_path: Path) -> ModelRegistry:
    write_files(tmp_path / "models" / "enc", FILES)
    manifest = write_manifest(tmp_path, entry("ks-test-enc", FILES, "models/enc/", "/models/enc/"))
    return ModelRegistry(manifest, layout="dev", root=tmp_path)


@pytest.fixture
def network_attempts(monkeypatch: pytest.MonkeyPatch) -> list[object]:
    """Records, and refuses, every DNS lookup or socket connection made during the test."""
    attempts: list[object] = []

    def refuse(*args: object, **kwargs: object) -> None:
        attempts.append(args)
        raise OSError("network blocked by the test")

    monkeypatch.setattr(socket, "getaddrinfo", refuse)
    monkeypatch.setattr(socket.socket, "connect", refuse)
    monkeypatch.setattr(socket.socket, "connect_ex", refuse)
    return attempts


# ------------------------------------------------------------------------ resolution


def test_verified_path_is_the_local_directory_once_every_file_matches(
    encoder: ModelRegistry, tmp_path: Path
) -> None:
    assert encoder.verified_path("ks-test-enc") == tmp_path / "models" / "enc"


def test_container_layout_uses_the_container_path(tmp_path: Path) -> None:
    write_files(tmp_path / "srv" / "enc", FILES)
    manifest = write_manifest(tmp_path, entry("ks-test-enc", FILES, "models/enc/", "/srv/enc/"))
    registry = ModelRegistry(manifest, layout="container", root=tmp_path)
    assert registry.verified_path("ks-test-enc") == tmp_path / "srv" / "enc"


def test_a_single_file_model_resolves_to_the_file(tmp_path: Path) -> None:
    head = {"head.joblib": b"team-trained head"}
    write_files(tmp_path / "ml" / "artifacts", head)
    manifest = write_manifest(
        tmp_path, entry("ks-test-head", head, "ml/artifacts/head.joblib", "/models/classifier/head.joblib")
    )
    registry = ModelRegistry(manifest, layout="dev", root=tmp_path)
    assert registry.verified_path("ks-test-head") == tmp_path / "ml" / "artifacts" / "head.joblib"


def test_each_file_is_hashed_once_per_registry(
    encoder: ModelRegistry, monkeypatch: pytest.MonkeyPatch
) -> None:
    hashed: list[Path] = []
    real = model_registry.sha256_of_file
    monkeypatch.setattr(model_registry, "sha256_of_file", lambda p: (hashed.append(p), real(p))[1])
    encoder.verified_path("ks-test-enc")
    encoder.verified_path("ks-test-enc")
    assert sorted(p.name for p in hashed) == ["config.json", "model.safetensors"]


def test_verify_mandatory_checks_only_mandatory_models(tmp_path: Path) -> None:
    write_files(tmp_path / "models" / "enc", FILES)
    optional = entry(
        "ks-test-llm", {"x.gguf": b"gguf"}, "models/llm/x.gguf", "/models/llm/x.gguf", mandatory=False
    )
    manifest = write_manifest(tmp_path, entry("ks-test-enc", FILES, "models/enc/", "/models/enc/"), optional)
    registry = ModelRegistry(manifest, layout="dev", root=tmp_path)
    assert registry.verify_mandatory() == {"ks-test-enc": tmp_path / "models" / "enc"}


# ------------------------------------------------------------------------ T-OFF-03: fail fast, no download


def _damage_missing(path: Path) -> None:
    path.unlink()


def _damage_truncated(path: Path) -> None:
    path.write_bytes(path.read_bytes()[:-1])


def _damage_corrupted(path: Path) -> None:  # same size, different bytes
    data = bytearray(path.read_bytes())
    data[0] ^= 0xFF
    path.write_bytes(bytes(data))


@pytest.mark.parametrize(
    ("damage", "reason"),
    [
        (_damage_missing, "is missing"),
        (_damage_truncated, "has 63 bytes, the manifest says 64"),
        (_damage_corrupted, "SHA-256 does not match"),
    ],
)
def test_t_off_03_a_missing_or_corrupted_file_fails_fast_without_a_download(
    encoder: ModelRegistry, tmp_path: Path, network_attempts: list[object], damage: Any, reason: str
) -> None:
    damage(tmp_path / "models" / "enc" / "weights" / "model.safetensors")
    with pytest.raises(ModelFileError) as caught:
        encoder.verified_path("ks-test-enc")
    message = str(caught.value)
    assert "ks-test-enc" in message
    assert "weights/model.safetensors" in message
    assert reason in message
    assert "no download" in message.lower()
    assert network_attempts == []


def test_a_damaged_file_is_never_cached_as_verified(encoder: ModelRegistry, tmp_path: Path) -> None:
    target = tmp_path / "models" / "enc" / "config.json"
    _damage_corrupted(target)
    with pytest.raises(ModelFileError):
        encoder.verified_path("ks-test-enc")
    with pytest.raises(ModelFileError):
        encoder.verified_path("ks-test-enc")


def test_an_unknown_model_id_fails_fast(encoder: ModelRegistry) -> None:
    with pytest.raises(ModelFileError, match="not in the model manifest"):
        encoder.verified_path("intfloat/multilingual-e5-small")


@pytest.mark.parametrize("bad", ["../outside.bin", "/etc/passwd", "weights/../../outside.bin", "C:/x.bin"])
def test_manifest_file_paths_stay_inside_the_model_location(tmp_path: Path, bad: str) -> None:
    manifest = write_manifest(tmp_path, entry("ks-test-enc", {bad: b"x"}, "models/enc/", "/models/enc/"))
    with pytest.raises(ModelFileError, match="must be a relative path inside"):
        ModelRegistry(manifest, layout="dev", root=tmp_path)


def test_a_single_file_model_must_list_exactly_that_file(tmp_path: Path) -> None:
    manifest = write_manifest(
        tmp_path, entry("ks-test-head", {"other.joblib": b"x"}, "ml/head.joblib", "/models/head.joblib")
    )
    with pytest.raises(ModelFileError, match=r"must list exactly the file head\.joblib"):
        ModelRegistry(manifest, layout="dev", root=tmp_path)


def test_a_manifest_with_another_schema_is_refused(tmp_path: Path) -> None:
    path = tmp_path / "model_manifest.json"
    path.write_text(json.dumps({"schema": "something-else/2", "models": []}), encoding="utf-8")
    with pytest.raises(ModelFileError, match="nyayam-model-manifest/1"):
        ModelRegistry(path, layout="dev", root=tmp_path)


def test_a_missing_manifest_fails_fast(tmp_path: Path) -> None:
    with pytest.raises(ModelFileError, match="model manifest"):
        ModelRegistry(tmp_path / "absent.json", layout="dev", root=tmp_path)


# ------------------------------------------------------------------------ offline environment


def test_offline_env_is_forced_even_when_set_otherwise() -> None:
    environ = {"HF_HUB_OFFLINE": "0", "TRANSFORMERS_OFFLINE": "false", "PATH": "x"}
    enforce_offline_env(environ)
    assert environ == {
        "HF_HUB_OFFLINE": "1",
        "TRANSFORMERS_OFFLINE": "1",
        "HF_HUB_DISABLE_TELEMETRY": "1",
        "PATH": "x",
    }
    assert set(OFFLINE_ENV) == {"HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE", "HF_HUB_DISABLE_TELEMETRY"}


# ------------------------------------------------------------------------ settings


def test_development_uses_the_repository_layout() -> None:
    registry = ModelRegistry.from_settings(Settings(environment="development"))
    assert (registry.manifest_path, registry.layout, registry.root) == (REAL_MANIFEST, "dev", REPO_ROOT)


def test_production_uses_the_container_layout() -> None:
    settings = Settings(environment="production", database_url="postgresql+psycopg://u:p@db/x")  # type: ignore[arg-type]
    registry = ModelRegistry.from_settings(settings)
    assert (registry.layout, registry.root) == ("container", Path("/"))


def test_settings_can_point_at_another_manifest_and_root(encoder: ModelRegistry, tmp_path: Path) -> None:
    settings = Settings(models_manifest=encoder.manifest_path, models_root=tmp_path, models_layout="dev")
    assert ModelRegistry.from_settings(settings).verified_path("ks-test-enc") == tmp_path / "models" / "enc"


# ------------------------------------------------------------------------ the real manifest


def test_real_manifest_lists_the_three_mandatory_product_models() -> None:
    registry = ModelRegistry(REAL_MANIFEST, layout="dev", root=REPO_ROOT)
    assert sorted(registry.mandatory_ids()) == [
        "ks-classifier-head-e5-lr",
        "ks-classifier-tfidf-wordchar-lr",
        "ks-embed-e5-small",
    ]
    for model_id in registry.ids():
        assert all(re.fullmatch(r"[0-9a-f]{64}", f.sha256) for f in registry.entry(model_id).files)


@pytest.mark.parametrize("model_id", ["ks-classifier-head-e5-lr", "ks-classifier-tfidf-wordchar-lr"])
def test_committed_classifier_artifacts_match_the_real_manifest(model_id: str) -> None:
    registry = ModelRegistry(REAL_MANIFEST, layout="dev", root=REPO_ROOT)
    assert registry.verified_path(model_id).is_file()


def test_provisioned_encoder_matches_the_real_manifest() -> None:
    registry = ModelRegistry(REAL_MANIFEST, layout="dev", root=REPO_ROOT)
    if not registry.location("ks-embed-e5-small").is_dir():
        pytest.skip(
            "e5-small weights not provisioned in models/e5-small/ (gitignored, MODEL_REGISTRY rule 1)"
        )
    assert registry.verified_path("ks-embed-e5-small").is_dir()
