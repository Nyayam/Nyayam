# W03-07 status — Model path resolver

| | |
|---|---|
| Task | W03-07, MEP §26: "Model path resolver: SHA-256 check, offline env vars, fail fast; no Hub names". Acceptance: T-OFF-03; T-OFF-05 lint. Owner WS3. |
| Date | 19 Nov 2026 |
| Branch | `ws3/W03-07-model-path-resolver`, from `w02-foundation` at `e5307ff` (includes DEC-058…DEC-064). Local only; not pushed, not merged. |
| Status | **DONE on branch (not merged).** Merging waits for PR #1, then for Gate 2 (MEP §7: Week 3 depends on Gate 2; DEC-064). |
| Depends on | W01-10 (model registry, per-file SHA-256 in `ml/model_manifest.json`): DONE. |
| Why now | W03-08 (classifier package) depends on this task (MEP §26). |

## What it does

`backend/app/model_registry.py`:
- **Reads `ml/model_manifest.json`** (schema `nyayam-model-manifest/1`). Each model has an explicit local path and a size and SHA-256 per file.
  - The development layout uses repository-relative paths, for example `models/e5-small/`. The container layout uses absolute paths, for example `/models/e5-small/`.
  - A path ending in `/` is a directory of files. Any other path is a single file, and the manifest must list exactly that file.
- **`verified_path(id)`** checks each file's existence, size and SHA-256, in that order, and only then returns the path.
  - A failure raises `ModelFileError`, naming the model, the file and the reason. The error states that no download is attempted.
  - Verification is cached per registry instance, so each file is hashed once. A failed check is never cached.
- **`verify_mandatory()`** is the start-up check. It covers the models marked `mandatory` in the manifest: e5-small, the e5 LR head and the TF-IDF fallback.
- **`enforce_offline_env()`** forces `HF_HUB_OFFLINE`, `TRANSFORMERS_OFFLINE` and `HF_HUB_DISABLE_TELEMETRY` to `1`, even if they were set to something else. The Hugging Face libraries read these when imported, so the loader calls this first.
- **The manifest is validated when it is read:**
  - the schema is checked;
  - duplicate ids are refused;
  - file paths must stay inside the model location (no `..`, absolute or drive paths);
  - SHA-256 values must be 64 lowercase hex digits.
- **The Hub names in the manifest's `source` block are never read.** They are provenance for the build-time download (exception X3).

Settings (`app/config.py`): `KS_MODELS_MANIFEST`, `KS_MODELS_ROOT`, `KS_MODELS_LAYOUT`. When unset, development and test use the repository layout, and staging and production use the container layout.

`backend/tests/test_offline_policy.py` is **T-OFF-05**. It walks the AST of every file in `backend/app` and reports:
- `from_pretrained` in any form;
- Hub model IDs, matched against the organisations in the manifest's provenance and in MODEL_REGISTRY's evaluated models;
- external URLs, except two reviewed literals that are never fetched;
- hosted-AI SDK imports, including `google.generativeai` and `google.genai`, which import-linter cannot forbid.

Comments and docstrings that only *name* these things are not reported. Twelve planted violations are each caught, and the current code has none.

## Evidence

| Check | Result |
|---|---|
| `tests/test_model_registry.py` (T-OFF-03 and the resolver) | 25 passed, with no network allowed in the fail-fast tests: DNS and connect are refused and recorded, and the record stays empty |
| `tests/test_offline_policy.py` (T-OFF-05) | 22 passed |
| The committed classifier artifacts against the real manifest | `emb_e5small_lr.joblib` and `tfidf_wordchar_lr.joblib` verify. This runs in CI. |
| e5-small weights against the real manifest | All 9 files verify. They were copied, without download, from the local Hugging Face cache at the registry's pinned revision `614241f` into the gitignored `models/e5-small/` of this worktree. Where the weights are absent, as in CI, the test is skipped and says why. |
| Mutation check on the resolver | 7 of 7 caught: size check removed; hash check removed; missing file tolerated; cached before verifying; `..` allowed; absolute paths allowed; offline env only defaulted, not forced |
| Full backend suite | **211 passed, 19 skipped.** All 19 skips are `tests/test_migration_0001.py`, which needs PostgreSQL (`KS_TEST_DATABASE_URL`); CI runs them. |
| Ruff, format, mypy strict, import-linter (3 contracts), `ks validate`, `ks schema --check` | All pass |

## Notes for later tasks

1. **Start-up wiring.** The API loads no model yet. W04-09 loads the classifier in the application's start-up, and the loader (W03-08) calls `verified_path` first, so T-OFF-03 then holds for the running API. The fail-fast behaviour is tested here at the resolver.
2. **Container (W05, WS5; MR-5).**
   - The image's build context is `backend/`, so `ml/model_manifest.json` is not in the image.
   - The deployment must mount or copy the manifest and set `KS_MODELS_MANIFEST`, and provide `/models/...` as a read-only volume.
   - The Dockerfile already sets the three offline variables.
3. **Large files are hashed at start-up.** e5-small's `model.safetensors` is 470 MB. bge-m3 (2.3 GB) would add start-up time if it were ever adopted.
