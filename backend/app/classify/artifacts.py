"""Loading the team-trained classifier artifacts (W03-08; ml/MODEL_REGISTRY.md rule 5, MR-3, MR-4).

The artifacts are joblib pickles made by the team in the feasibility sprint. Loading a pickle can run
code, so two checks come first:
1. The caller passes only a path that ``ModelRegistry.verified_path`` returned, so the bytes are exactly
   the registered ones (SHA-256).
2. ``load_artifact`` unpickles with an **allow-list**: only the classes the two product artifacts were
   found to contain, and nothing else.

The sprint pickled two objects from its prototype module ``candidates`` (``ml/training/candidates.py``):
``EmbeddingLR`` and the TF-IDF preprocessor ``_normalise``. They are mapped to the equivalents below. The
backend therefore never imports the prototype code.

The scikit-learn, joblib and numpy versions are pinned in ``pyproject.toml`` (MR-4): a pickle is only
valid for the versions it was made with. The private joblib names used here are therefore pinned too.
"""

from __future__ import annotations

import pickle
import re
from pathlib import Path
from typing import Any

from joblib import numpy_pickle

_NON_WORD = re.compile("[^\\w\\sऀ-ॿ]")  # Devanagari kept: its vowel signs are not \w
_SPACES = re.compile(r"\s+")


def normalise(text: str) -> str:
    """The TF-IDF preprocessor, identical to the prototype's ``_normalise``."""
    return _SPACES.sub(" ", _NON_WORD.sub(" ", text.lower())).strip()


class EmbeddingLR:
    """What the pickled prototype ``EmbeddingLR`` holds: ``head_`` (the LR head), ``prefix``, ``classes_``.

    Only the data is used. The pickle also holds the encoder's Hub name (``model_name``), and that is
    ignored: the encoder is loaded from its verified local path (MR-3).
    """

    head_: Any
    prefix: str
    classes_: Any


# (module, name) pairs that the two product artifacts were found to need when unpickled.
ALLOWED: dict[tuple[str, str], Any] = {
    ("candidates", "EmbeddingLR"): EmbeddingLR,
    ("candidates", "_normalise"): normalise,
}
ALLOWED_IMPORTS = {
    ("joblib.numpy_pickle", "NumpyArrayWrapper"),
    ("numpy", "dtype"),
    ("numpy", "float64"),
    ("numpy", "ndarray"),
    ("sklearn.feature_extraction.text", "TfidfTransformer"),
    ("sklearn.feature_extraction.text", "TfidfVectorizer"),
    ("sklearn.linear_model._logistic", "LogisticRegression"),
    ("sklearn.pipeline", "FeatureUnion"),
    ("sklearn.pipeline", "Pipeline"),
}


class _AllowListUnpickler(numpy_pickle.NumpyUnpickler):  # type: ignore[misc]
    def find_class(self, module: str, name: str) -> Any:
        if (module, name) in ALLOWED:
            return ALLOWED[(module, name)]
        if (module, name) in ALLOWED_IMPORTS:
            return super().find_class(module, name)
        raise pickle.UnpicklingError(
            f"{module}.{name} is not on the allow-list of classifier artifact classes"
        )


def load_artifact(path: Path) -> Any:
    """Unpickle a verified classifier artifact. Refuses any class that is not on the allow-list."""
    filename = str(path)
    with open(path, "rb") as f, numpy_pickle._validate_fileobject_and_memmap(f, filename, None) as (fobj, _):
        return _AllowListUnpickler(filename, fobj, True, mmap_mode=None).load()
