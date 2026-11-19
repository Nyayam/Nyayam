# backend/ — Nyayam API (FastAPI modular monolith)

Owner: WS2 (with WS3 for `classify`, `retrieval` and `explain`; WS5 for `auth`, `audit` and migrations). Decisions: DEC-010…DEC-017.

## Status (Week 2)

- **W01-05 skeleton:** application factory, `KS_*` settings, `GET /healthz`, `GET /readyz`, module packages with documented boundaries, quality gates.
- **W02-01:** `/readyz` checks the database (`SELECT 1`, 3 s timeout). `KS_DATABASE_URL` is required in staging and production. The container image is `backend/Dockerfile`.
- **W02-03/05/06, `app/knowledge/`:**
  - `model.py`: typed models for the 9 object types, relations, Condition expressions and passages;
  - `conditions.py`: 3-valued evaluator;
  - `integrity.py`: G1–G9;
  - `yaml_io.py` and `cli.py`: the `ks` command (see [content/FORMAT.md](../content/FORMAT.md)).
- **W02-04:** Alembic migration `0001` (`migrations/`).

## Status (Week 3)

- **W03-07, `app/model_registry.py`:** model path resolver. Every model file is found through `ml/model_manifest.json` and verified against its size and SHA-256 before use. A missing or damaged file raises `ModelFileError`, with no download (T-OFF-03). `enforce_offline_env()` forces `HF_HUB_OFFLINE`, `TRANSFORMERS_OFFLINE` and `HF_HUB_DISABLE_TELEMETRY` to `1`. Settings: `KS_MODELS_MANIFEST`, `KS_MODELS_ROOT`, `KS_MODELS_LAYOUT` (`dev` or `container`). `tests/test_offline_policy.py` is T-OFF-05.

- **W03-08, `app/classify/`:** the situation classifier package. `load_classifier()` verifies the e5-small encoder, the LR head and the TF-IDF fallback against the manifest. It then loads the primary, falling back to TF-IDF if the encoder cannot load or fails on a request. The team's joblib artifacts are unpickled with an allow-list. Both models reproduce the sprint's recorded test-set metrics exactly. The encoder needs `uv sync --extra encoder` (CPU-only PyTorch) and the e5-small files in `models/e5-small/`. Without them, those tests are skipped and the TF-IDF fallback still works.

The API does not call the classifier yet (W04-09). There is still no journey logic.

## Commands

```bash
uv sync                                   # create .venv from uv.lock
uv sync --extra encoder                   # + the e5-small encoder (CPU-only PyTorch), for the primary classifier
uv run uvicorn app.main:app --reload      # http://127.0.0.1:8000/healthz
uv run pytest                             # tests (health, architecture contracts, dependency policy)
uv run ruff check . && uv run ruff format --check .
uv run mypy                               # strict
uv run lint-imports                       # architecture contracts
uv run ks validate ../content             # knowledge drafts: schema + G1-G9
uv run ks schema --out ../content/schema --check
```

## Architecture contracts (`pyproject.toml` → `[tool.importlinter]`)

| Contract | Rule | Why |
|---|---|---|
| C1 | `app.journey` must not import `app.classify`, `app.retrieval`, `app.explain`, or ML libraries (sklearn, sentence-transformers, transformers, torch, llama_cpp, onnxruntime, numpy, scipy, joblib, huggingface_hub) | Deterministic legal routing (DEC-015, T-JG-07) |
| C1/C2 | `app.knowledge` must not import the ML modules | The knowledge platform stays ML-free |
| C3 | No module in `app` may import hosted-AI SDKs (openai, anthropic, groq, cohere, together, replicate) or `huggingface_hub` | Local-only runtime (DEC-031) |

`tests/test_architecture.py` plants violations in a temporary copy of the package and proves that each contract actually fails. `tests/test_dependency_policy.py` blocks hosted-AI SDKs in the declared and locked dependencies.

## Module map

`api` · `clarify` · `journey` · `knowledge` · `classify` · `retrieval` · `explain` · `auth` · `audit` · `privacy`. Each package's docstring states its responsibility, boundary and the task that adds its first code.
