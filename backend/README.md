# backend/ — KanoonSetu API (FastAPI modular monolith)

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

There is still no journey or ML logic.

## Commands

```bash
uv sync                                   # create .venv from uv.lock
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
