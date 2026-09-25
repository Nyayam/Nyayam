# Dataset card — situation classifier, **v1 (FROZEN)**

| | |
|---|---|
| Status | **Frozen on 24 Sep 2026** (W01-09; backlog E3-1). The files must not be edited. Integrity: `sha256sum -c ml/dataset/v1.sha256`. Any change is a new version (v2), in new files. |
| Purpose | Train and evaluate the situation classifier that maps a citizen's free-text description to one of the five MVP life events or `out_of_scope` (FR2; DEC-033). The classifier only *proposes*; the citizen always confirms. It never decides legal content (C1, C4). |
| Owner | WS3 (Harsh Pawar) |

## Files (verified counts)

| File | Rows | Columns | SHA-256 |
|---|---|---|---|
| `train.csv` | **321** | `text`, `label`, `lang` | `9573b23e0d4bcb73dab34772824c46199a56f28e5f2daf25056a9f95b34f67bc` |
| `test.csv` | **139** | `text`, `label`, `lang` | `62ff0add20747389f374923c6c49e91d069a088b64c8ea3e8830ced7a58f3922` |
| `ambiguous.csv` | **30** | `text`, `acceptable_labels` (pipe-separated), `vague` (0/1), `lang` | `d07b8ab96a4a83a09416dfa906e1077a738b11adc9e338f79686225d4d61ff63` |

> **Correction (24 Sep 2026).** Earlier documents state 305 training rows. The file has **321**, and the stored cross-validation results confirm the evaluation used all 321: 248 supported-class rows + 73 out-of-scope, and the CV unsafe rate of 0.02492… = 8/321 in `ml/results/classifier_cv.json`. Only the documented count was wrong; no reported metric changes. Corrected in `ml/README.md` and TECHNICAL_SPECIFICATION §9; erratum noted in FEASIBILITY_REPORT §3.1.

## Labels and distribution

| Label | Life event | train | test |
|---|---|---|---|
| `consumer_refund` | Consumer — defective product / refund refused | 57 | 21 |
| `salary_unpaid` | Employment — salary not paid | 51 | 20 |
| `tenant_deposit` | Housing — tenant security deposit not returned | 47 | 19 |
| `cyber_fraud` | Cyber — online fraud / cyber complaint | 48 | 19 |
| `police_complaint` | Police process — filing a police complaint | 45 | 20 |
| `out_of_scope` | Anything else (must never be hard-rejected; options are always shown) | 73 | 40 |

| Language (`lang`) | train | test | ambiguous |
|---|---|---|---|
| `en` English | 218 | 93 | 25 |
| `hinglish` (romanised Hindi–English) | 72 | 31 | 4 |
| `hi` Hindi (Devanagari) | 31 | 15 | 1 |

`ambiguous.csv`: 20 rows where more than one life event is acceptable; 10 rows marked `vague` (should lead to `clarify` or `out_of_scope`).

**Leakage check (24 Sep 2026):** 0 exact (case- and space-normalised) text overlaps between train and test.

## Provenance and authorship

- **All rows were written by one author** (the engineering agent, feasibility sprint, 24 Sep 2026). There is **no real citizen text**.
- The test set was written after the training set, deliberately with different vocabulary, typos, shorter or indirect phrasing and near-miss out-of-scope cases. It was never used for tuning; thresholds were tuned on training cross-validation only.

## Feasibility result on v1 (from stored results; not re-run)

| Model | Test accuracy (95% CI) | Test macro-F1 (95% CI) | Source |
|---|---|---|---|
| e5-small + LR (primary) | **0.935** (0.892–0.971) | **0.937** (0.891–0.975) | `ml/results/classifier_eval.md`, `classifier_ci.json` |
| TF-IDF word+char LR (fallback) | 0.885 (0.827–0.935) | (0.821–0.932) | same |
| Keyword rules | 0.719 (0.640–0.791) | (0.633–0.790) | same |

Per class (e5-small + LR): recall 0.90–1.00; `out_of_scope` precision and recall 0.925. CPU latency: median 16.9 ms, p95 33.5 ms (4 threads). The unsafe-accept rate of 2.2% and the clarify rate of 12.9% are in [FEASIBILITY_REPORT.md](../../docs/FEASIBILITY_REPORT.md) §3.1.

## Known limitations (why these numbers are optimistic)

1. **Single author:** train and test share one person's phrasing habits. This is the largest threat to validity.
2. **No real citizen language:** real descriptions will be longer, messier and more emotional, will mix issues, and will contain personal details.
3. **Thin Hindi coverage:** 15 Devanagari test rows; no regional languages.
4. **Under-represented near-miss out-of-scope cases** (e.g. services refunds such as airlines, hotels and courses appear only in the ambiguous set).
5. **Known error pattern:** wrong `out_of_scope` on some supported Hinglish or police items; a rental scam misclassified (`ml/results/classifier_errors.md`).

## Intended v2 improvement (backlog E3-2; plan W02-10 → retrain W09-03)

- At least 150 rows per class, written by **at least four team members**. The test set is written by members who wrote **no** training rows.
- More Hinglish and Hindi, more near-miss out-of-scope rows, robustness variants.
- A separate real-user evaluation set from consented, PII-scrubbed usability-session text (E3-8, T-CL-10). This is the number quoted in the final report.
- Guide: [V2_WRITING_GUIDE.md](V2_WRITING_GUIDE.md).

## v2 — status (W02-10, 25 Sep 2026)

- Working files `v2/train_v2.csv`, `v2/test_v2.csv`, `v2/ambiguous_v2.csv` and `v2/authors.csv` exist with headers only: **0 rows**. No row has been written yet, and none will be generated. Rows must be written by team members (guide §1).
- `tools/check_v2.py` implements guide §1, §2 and §5. It checks authorship per split, personal data, duplicates and near-duplicates, train/test leakage, and leakage into v1 `train.csv`. It runs in CI on every push (11 unit tests). `--freeze` enforces the targets (including the ±15% class balance, added 25 Sep 2026) before `v2.sha256` is written.
- **Waiting on:** WS3 assigning author codes and roles (≥ 4 train, 2 test), and members writing the first 300 rows.
