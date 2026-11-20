"""Model path resolver (W03-07; DEC-031; PRE_IMPLEMENTATION_BASELINE §12A L1; ml/MODEL_REGISTRY.md).

Every model file is found through ``ml/model_manifest.json``. It gives an explicit local path for each
model (repository-relative in development, the container path in deployment) and the size and SHA-256
of each file. ``verified_path`` checks every file before it returns the path. A missing or mismatched
file raises ``ModelFileError`` at once.
- There is no download fallback.
- The Hub repository names in the manifest's ``source`` block are build-time provenance only (exception
  X3); nothing here reads them.

Callers load a model only from the path this module returns, and only after ``enforce_offline_env`` has
run. ``verify_mandatory`` is the start-up check (T-OFF-03).
"""

from __future__ import annotations

import hashlib
import json
import os
import re
from collections.abc import MutableMapping
from dataclasses import dataclass
from pathlib import Path, PurePosixPath, PureWindowsPath
from typing import Any, Literal, cast

from app.config import Settings

REPO_ROOT = Path(__file__).resolve().parents[2]
SCHEMA = "nyayam-model-manifest/1"
OFFLINE_ENV = {"HF_HUB_OFFLINE": "1", "TRANSFORMERS_OFFLINE": "1", "HF_HUB_DISABLE_TELEMETRY": "1"}
NO_DOWNLOAD = (
    "No download is attempted (DEC-031). Provision the file from the pinned revision at build time "
    "(ml/MODEL_REGISTRY.md rules 1-2)."
)
Layout = Literal["dev", "container"]
_SHA256 = re.compile(r"[0-9a-f]{64}")
_CHUNK = 1 << 20


class ModelFileError(RuntimeError):
    """A model file is missing, damaged or unknown. Start-up must stop: there is no fallback download."""


@dataclass(frozen=True)
class ModelFile:
    path: str
    bytes: int
    sha256: str


@dataclass(frozen=True)
class ModelEntry:
    id: str
    use: str
    mandatory: bool
    dev_path: str
    container_path: str
    files: tuple[ModelFile, ...]

    @property
    def is_directory(self) -> bool:
        """A path ending in ``/`` is a directory of files; any other path is a single file."""
        return self.dev_path.endswith("/")


def sha256_of_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        while chunk := f.read(_CHUNK):
            digest.update(chunk)
    return digest.hexdigest()


def enforce_offline_env(environ: MutableMapping[str, str] | None = None) -> None:
    """Force the Hugging Face libraries offline. Run before they are imported: they read it at import."""
    (os.environ if environ is None else environ).update(OFFLINE_ENV)


def _inside(path: str) -> bool:
    """True for a non-empty relative path that cannot leave its base directory."""
    posix, windows = PurePosixPath(path), PureWindowsPath(path)
    return (
        bool(path)
        and not (posix.is_absolute() or windows.is_absolute() or windows.drive or "\\" in path)
        and (".." not in posix.parts)
    )


class ModelRegistry:
    """The models in one manifest, resolved for one layout. Verification results are kept per instance."""

    def __init__(self, manifest_path: Path, *, layout: Layout, root: Path) -> None:
        self.manifest_path = manifest_path
        self.layout: Layout = layout
        self.root = root
        self._entries = {e.id: e for e in self._read(manifest_path)}
        self._verified: dict[str, Path] = {}

    @classmethod
    def from_settings(cls, settings: Settings) -> ModelRegistry:
        deployed = settings.environment in ("staging", "production")
        layout: Layout = settings.models_layout or ("container" if deployed else "dev")
        root = settings.models_root or (Path("/") if layout == "container" else REPO_ROOT)
        manifest = settings.models_manifest or REPO_ROOT / "ml" / "model_manifest.json"
        return cls(manifest, layout=layout, root=root)

    # ---------------------------------------------------------------- lookup

    def ids(self) -> list[str]:
        return list(self._entries)

    def mandatory_ids(self) -> list[str]:
        return [e.id for e in self._entries.values() if e.mandatory]

    def entry(self, model_id: str) -> ModelEntry:
        try:
            return self._entries[model_id]
        except KeyError:
            raise ModelFileError(
                f"model {model_id!r} is not in the model manifest {self.manifest_path}"
            ) from None

    def location(self, model_id: str) -> Path:
        """Where the model should be, for this layout. Not verified: use ``verified_path`` to load it."""
        e = self.entry(model_id)
        raw = e.dev_path if self.layout == "dev" else e.container_path
        return self.root / raw.strip("/")

    # ---------------------------------------------------------------- verification

    def verified_path(self, model_id: str) -> Path:
        """The model's local path, after every file's size and SHA-256 matched the manifest."""
        if model_id in self._verified:
            return self._verified[model_id]
        e = self.entry(model_id)
        location = self.location(model_id)
        base = location if e.is_directory else location.parent
        for f in e.files:
            path = base / f.path
            if not path.is_file():
                raise ModelFileError(
                    f"model {e.id}: file {f.path} is missing (expected at {path}). {NO_DOWNLOAD}"
                )
            size = path.stat().st_size
            if size != f.bytes:
                raise ModelFileError(
                    f"model {e.id}: file {f.path} has {size} bytes, the manifest says {f.bytes}. "
                    f"{NO_DOWNLOAD}"
                )
            actual = sha256_of_file(path)
            if actual != f.sha256:
                raise ModelFileError(
                    f"model {e.id}: file {f.path}: SHA-256 does not match the manifest "
                    f"(found {actual[:12]}..., expected {f.sha256[:12]}...). {NO_DOWNLOAD}"
                )
        self._verified[model_id] = location
        return location

    def verify_mandatory(self) -> dict[str, Path]:
        """Start-up check (T-OFF-03): every mandatory model, verified, or ``ModelFileError``."""
        return {model_id: self.verified_path(model_id) for model_id in self.mandatory_ids()}

    # ---------------------------------------------------------------- manifest parsing

    @staticmethod
    def _read(path: Path) -> list[ModelEntry]:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            raise ModelFileError(f"model manifest {path} is missing. {NO_DOWNLOAD}") from None
        except (OSError, ValueError) as exc:
            raise ModelFileError(f"model manifest {path} cannot be read: {exc}") from exc
        if not isinstance(data, dict) or data.get("schema") != SCHEMA:
            found = data.get("schema") if isinstance(data, dict) else None
            raise ModelFileError(f"model manifest {path}: schema must be {SCHEMA!r}, found {found!r}")
        entries: list[ModelEntry] = []
        for raw in data.get("models", []):
            entry = ModelRegistry._entry(path, cast(dict[str, Any], raw))
            if any(e.id == entry.id for e in entries):
                raise ModelFileError(f"model manifest {path}: model {entry.id} is listed twice")
            entries.append(entry)
        return entries

    @staticmethod
    def _entry(path: Path, raw: dict[str, Any]) -> ModelEntry:
        model_id = str(raw.get("id", ""))
        where = f"model manifest {path}: model {model_id or '?'}"
        try:
            dev, container = str(raw["local_path"]["dev"]), str(raw["local_path"]["container"])
            files = tuple(ModelFile(str(f["path"]), int(f["bytes"]), str(f["sha256"])) for f in raw["files"])
            entry = ModelEntry(model_id, str(raw["use"]), bool(raw["mandatory"]), dev, container, files)
        except (KeyError, TypeError, ValueError) as exc:
            raise ModelFileError(f"{where}: missing or malformed field ({exc})") from exc
        if not model_id or not files:
            raise ModelFileError(f"{where}: needs an id and at least one file")
        if (
            not _inside(dev.rstrip("/"))
            or not container.startswith("/")
            or ".." in PurePosixPath(container).parts
        ):
            raise ModelFileError(f"{where}: dev path must be repository-relative and container path absolute")
        if dev.endswith("/") != container.endswith("/"):
            raise ModelFileError(f"{where}: dev and container paths must both be directories or both files")
        for f in files:
            if not _inside(f.path):
                raise ModelFileError(
                    f"{where}: file {f.path!r} must be a relative path inside the model location"
                )
            if not _SHA256.fullmatch(f.sha256) or f.bytes < 0:
                raise ModelFileError(f"{where}: file {f.path} needs a size and a lowercase SHA-256")
        if not entry.is_directory:
            name = PurePosixPath(dev).name
            if [f.path for f in files] != [name]:
                raise ModelFileError(f"{where}: a single-file model must list exactly the file {name}")
        return entry
