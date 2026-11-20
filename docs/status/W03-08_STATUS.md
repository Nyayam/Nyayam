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
- **Fallback (ADR-0006).** TF-IDF serves if the *verified* primary cannot load (the encoder, for example because the `encoder` extra is not installed, or the LR head; the head was added after the code review of 20 Nov 2026) or fails during a request. The prediction then says `fallback=True`. There is never a fallback over a damaged file.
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

## Review of the complete diff (20 Nov 2026)

The diff from `e5307ff` to `691c1ce` was read in full after the commits. No defects were found. Three points remain:
1. **Low: time-of-check/time-of-use gap.** `verified_path` hashes the file, then `load_artifact` reopens it to unpickle, so a file swapped in between would skip the hash check.
   - Contained by: the allow-list, which limits a swapped pickle to the 11 allowed classes; the read-only `/models` volume in deployment (MODEL_REGISTRY rule 1); and the small size of the two pickles (11 KB and 850 KB).
   - Closing it fully means hashing and unpickling the same in-memory bytes. Do this before W04-09 loads the classifier in the API.
2. **Nit.** The head artifact's type is not checked. A non-`EmbeddingLR` object would raise `AttributeError`, not `ModelFileError`. This can happen only if the manifest changes, because the SHA-256 pins the content.
3. **By design.** `load_classifier` sets the offline variables for the whole process.

## pip-audit, run locally (20 Nov 2026)

| Export | Result |
|---|---|
| `--all-groups`, as CI runs today | **Fails, not caused by this branch.** `certifi 2026.7.22` has PYSEC-2026-4320 (fixed in 2026.10.18). It is already locked at `e5307ff`, through `httpx`/`httpcore`, so CI's security job would now fail on PR #1 too. Fix on `w02-foundation`: `uv lock --upgrade-package certifi`. |
| `--all-groups --all-extras` | As above, plus `setuptools 81.0.0` (PYSEC-2026-3447, fixed in 83.0.0; GHSA-xmj3-9gf7-h52w, fixed in 84.1.0). It comes in through torch, and **torch 2.11.0 requires `setuptools<82`**, so no lock change can fix it at this torch version. `torch 2.11.0+cpu` is skipped: pip-audit cannot find a `+cpu` build on PyPI. |

## Open points

1. **Auditing the extra is a decision for the lead (with WS5).**
   - CI's `--all-groups` leaves out the `encoder` extra.
   - Adding `--all-extras` would make the security job fail on setuptools until either the risk is accepted with a recorded reason (setuptools is a build-time helper that the API never calls at runtime), or torch is moved to a release without the cap and the reproduction tests are re-run.
   - torch itself would still need a separate check, because its CPU build is not on PyPI.
   - CI is unchanged on this branch.
2. **Image (W05, WS5; MR-5).** The Dockerfile installs neither the `encoder` extra nor `/models`, so a container would run the TF-IDF fallback. The base image also grows with scikit-learn, numpy and scipy.
3. **Merge conflict to expect.** W03-03 also changes `pyproject.toml` and `uv.lock` (it adds Hypothesis). Re-lock when the branches are combined.
4. **T-CL-08 (p95 latency on the deployment CPU)** was not measured. The deployment VM is not known yet (O-1).

## Addendum — 20 Nov 2026: review findings and merge

The text above is kept as it was written.

- **Code review of PR #7, two findings:**
  - *The LR head was loaded outside the fallback's `try`* (finding 9). A head that failed to unpickle took the classifier down instead of leaving TF-IDF serving. Fixed in `ed0e06a`: head and encoder load together as the primary; a failure of either leaves the fallback serving. Test: `test_a_head_that_cannot_load_leaves_the_fallback_serving`.
  - *Can an object array carry code past the allow-list?* (finding 2). Answered: no, with the pinned joblib 1.6.0. Its `NumpyArrayWrapper.read_array` unpickles a nested object array through the same restricted unpickler, so the allow-list holds. Test: `test_an_object_array_cannot_carry_code_past_the_allow_list`. A fault-injection run checked the test: with a `read_array` that uses a plain unpickler, the planted code runs and the test fails.
- **Open point 3 is done.** With W03-03 in `main`, `uv.lock` was rebuilt from this branch's lock with `uv lock` (certifi 2026.10.23 as in `main`, Hypothesis 6.170.15 as in W03-03). The result is byte-identical to the lock CI tested on `integration/all`. `uv lock --check` passes.
- **Merge:** on the lead's go under DEC-064, once CI is green on the merged branch. Gate 2 (MEP §7) is not signed, and no independent human review is recorded. Open points 1, 2 and 4 are unchanged.
