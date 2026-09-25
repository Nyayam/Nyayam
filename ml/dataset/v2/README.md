# Dataset v2 — working files (W02-10 → W08)

Rules: [../V2_WRITING_GUIDE.md](../V2_WRITING_GUIDE.md). Owner: WS3. **Every member writes; nobody writes on someone else's behalf; nothing comes from the internet, real complaints or AI tools.**

| File | Written by | Columns |
|---|---|---|
| `authors.csv` | WS3 (codes only) | `author,role`: `A1`…`A6`, `train` or `test`. Names are mapped only in WS6's private sheet, never in the repository. |
| `train_v2.csv` | **train** authors only (≥ 4 of them) | `text,label,lang,author` |
| `test_v2.csv` | **test** authors only (2 members who write no training rows and do not read the training file) | `text,label,lang,author` |
| `ambiguous_v2.csv` | test authors | `text,acceptable_labels,vague,lang,author` (`acceptable_labels` separated by `\|`) |

Labels: `consumer_refund`, `salary_unpaid`, `tenant_deposit`, `cyber_fraud`, `police_complaint`, `out_of_scope`. Languages: `en`, `hinglish`, `hi`.

## Before every commit of new rows

```sh
python ml/dataset/tools/check_v2.py            # must end with "0 error(s)"; prints progress per class and author
```

It prints the language mix per class next to the guide's target (about 55% English, 30% Hinglish, 15% Hindi). It rejects:
- rows by an author in the wrong split;
- personal-data patterns (phone, e-mail, Aadhaar-like, PAN-like, long digit runs, URLs);
- exact and near-duplicates (trigram similarity > 0.8) within a split, between train and test, and between the new test set and v1 `train.csv`.

CI runs the same check on every push. `--freeze` also enforces the targets (≥ 4 training authors, ≤ 35% per author per class, 150/200 training and 40/60 test rows per class, the five life-event classes within ±15% of each other, ≥ 60 ambiguous) and is run once, before `v2.sha256` is written.

## Status

| Date | Rows | Authors | Note |
|---|---|---|---|
| 25 Sep 2026 | 0 | 0 assigned | Files, checker and CI step in place (W02-10). **Waiting for WS3 to assign codes and roles, and for members to write.** First milestone: 300 rows. |
