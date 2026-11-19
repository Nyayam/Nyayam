# W03-08 status — Classifier package

| | |
|---|---|
| Task | W03-08, MEP §26: "Classifier package: e5-small + LR, TF-IDF fallback, versioning". Acceptance: sprint metrics reproduced. Owner WS3. |
| Date | 19 Nov 2026 |
| Branch | `ws3/W03-08-classifier-package`, from `ws3/W03-07-model-path-resolver` (`418376b`). Local only; not pushed, not merged. |
| Status | **DONE on branch (not merged).** Merging waits for PR #1, W03-07, and Gate 2 (MEP §7; DEC-064). |
| Depends on | W03-07 (DONE on its branch); DEC-061 (P-4 option 0: the approved ML design stays). |

## What it does

`backend/app/classify/`, as approved (DEC-033, ADR-0006, ADR-0009). No new ML architecture.
- **`load_classifier(registry)`:**
  1. Forces offline mode.
  2. Verifies the SHA-256 of the e5-small encoder, the LR head and the TF-IDF fallback. A missing or damaged file stops the load with `ModelFileError` (T-OFF-03).
  3. Loads the encoder from its verified local path only (`local_files_only=True`, CPU). The Hub name stored inside the pickled head is ignored (MR-3).
- **Fallback (ADR-0006).** TF-IDF serves if a *verified* encoder cannot load (for example, the `encoder` extra is not installed) or fails during a request. The prediction then says `fallback=True`. There is never a fallback over a damaged file.
- **`artifacts.py`.** The team's joblib pickles are unpickled only after verification, and only through an allow-list of the 11 classes they were found to contain. The prototype's `candidates.EmbeddingLR` and `candidates._normalise` map to backend equivalents; the prototype code is not imported.
- **`Prediction`.** The ranked labels, the model, `fallback`, and `classifier_version`, which names the exact artifacts:
  - fallback: `ks-classifier-tfidf-wordchar-lr@35f67338e7b7`;
  - primary: `ks-classifier-head-e5-lr@7b40bad04557+ks-embed-e5-small@1a55775f5344`.

  A prediction is a ranking, not a decision. The confidence policy and the API come with W04-09.
- **Input.** Stripped and cut to 1,000 characters. Fewer than 3 characters gives no ranking. Situation text is never logged; only the exception type is.
- **Dependencies.**
  - `scikit-learn==1.9.1`, `joblib==1.6.0` and `numpy==2.5.3` are pinned, because the pickles are version-bound (MR-4).
  - The optional extra `encoder` adds `sentence-transformers==6.1.0`, `transformers==5.17.0` and `torch==2.11.0`, with CPU-only wheels from PyTorch's index. The TF-IDF fallback needs no PyTorch.

## Evidence

- **Acceptance: sprint metrics reproduced exactly** on the frozen test set v1 (`ml/dataset/test.csv`, checked against `v1.sha256`). The confusion matrix, accuracy, macro precision, recall and F1 equal `ml/results/classifier_eval.json`:
  - e5-small + LR: accuracy 0.935 (130/139), macro-F1 0.937;
  - TF-IDF word+char LR: accuracy 0.885 (123/139), macro-F1 0.882.
- **These are the v1 numbers, recorded by the sprint, not new measurements.** Dataset v1 was written by one author, so the numbers are optimistic (MEP §3.2). Dataset v2 still has **0 rows**: DEC-063 (single author) applies when it is written, and the retraining is W09-03.
- **`tests/test_classify.py`, 29 tests**, including:
  - T-OFF-02: the primary loads and classifies with DNS and connect refused, and no network attempt is made;
  - MR-3: a spy confirms the encoder is built from the verified path;
  - the allow-list: a planted pickle that calls `print` is refused, and the code does not run;
  - a tampered artifact is refused before it is unpickled;
  - T-CL-07 inputs: typos, capitals, punctuation, emoji, Devanagari, 5,000 characters, empty text.
- **`tests/test_dependency_policy.py`** now also checks optional extras, with a planted case.
- **Mutation check:** 15 mutations, 14 caught. The one that survived is equivalent: switching `normalize_embeddings` off changes nothing, because e5-small's own pipeline ends in a `Normalize` module.
- **Full backend suite:**
  - with `--extra encoder`: 241 passed, 19 skipped;
  - without the extra, as CI runs it: 237 passed, 23 skipped. The 4 extra skips are the primary-model tests: "the 'encoder' extra is not installed".
  - The 19 skips in both runs are `test_migration_0001.py`, which needs PostgreSQL; CI runs them.
- **Other checks:** ruff, format, mypy strict, import-linter (3 contracts), `uv lock --check`, `ks validate` and `ks schema --check` pass.

## Open points

1. **pip-audit does not cover the extra.** CI runs `uv export --all-groups`, which leaves out optional extras, so torch, transformers and sentence-transformers are not audited. Changing it to `--all-extras` was not tested locally (pip-audit with `+cpu` local versions). Decide before merging.
2. **Image (W05, WS5; MR-5).** The Dockerfile installs neither the `encoder` extra nor `/models`, so a container would run the TF-IDF fallback. The base image also grows with scikit-learn, numpy and scipy.
3. **Merge conflict to expect.** W03-03 also changes `pyproject.toml` and `uv.lock` (it adds Hypothesis). Re-lock when the branches are combined.
4. **T-CL-08 (p95 latency on the deployment CPU)** was not measured. The deployment VM is not known yet (O-1).
