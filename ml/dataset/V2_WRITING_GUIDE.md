# Classifier dataset v2 — writing guide (W01-09 → W02-10)

Goal: a dataset whose test numbers mean something for real citizens. v1 was written by one person, so its scores are optimistic ([DATASET_CARD.md](DATASET_CARD.md)). v2 fixes authorship, coverage and leakage. Owner: WS3. Every member writes.

## 1. Authorship rules (mandatory)

| Rule | Why |
|---|---|
| **At least four different authors** contribute training rows, and no single author writes more than 35% of any class | Prevents one person's phrasing from dominating |
| **Test authors write no training rows.** WS3 assigns two members (who wrote no training rows) to write the v2 test set; they never see the training files while writing | Prevents leakage through shared phrasing |
| Every row records its author in the `author` column (a pseudonymous code such as `A1`…`A6`, mapped only in a private sheet held by WS6) | Enables the per-author checks in §5 |
| Nobody copies from the internet, from real complaints or from any AI tool. Write in your own words, as a citizen would. | Honest data; no personal data; no model-generated text |

## 2. Target size and balance

| Label | Minimum train rows | Test rows |
|---|---|---|
| `consumer_refund`, `salary_unpaid`, `tenant_deposit`, `cyber_fraud`, `police_complaint` | 150 each | 40 each |
| `out_of_scope` | 200 (it is the most varied class) | 60 |

- Keep classes within ±15% of each other (except `out_of_scope`).
- Language mix per class (train and test): about 55% English, 30% Hinglish, 15% Hindi (Devanagari).

## 3. What to write (per class)

Write like a worried citizen typing on a phone, not like a lawyer:

| Kind | Share | Example shape (illustrative, not legal content) |
|---|---|---|
| Plain | 30% | "The shop won't take back the fridge that stopped cooling after a week" |
| Short / terse | 15% | "salary 2 months pending" |
| Indirect (no keyword) | 15% | "I did the work for three months and they keep saying next week" |
| Typos, abbreviations, casing, no punctuation | 15% | "landlrd not returning advnce amt" |
| Mixed issues (one main issue) | 10% | "bought a phone online, it's fake, and now the seller blocked me" (label = the main issue) |
| Long / emotional (3–5 sentences) | 10% | Context, feelings, dates, amounts (fictional) |
| Hindi or Hinglish variants of the above | Across all kinds | "makaan malik security deposit wapas nahi de raha" |

**`out_of_scope` must include near-misses**, i.e. situations that sound similar but are not one of the five:
- services refunds (airline, hotel, coaching fees);
- divorce and property;
- traffic challans;
- insurance claims;
- a landlord eviction without a deposit issue;
- a bank loan dispute;
- general questions ("what is my right to information?").

## 4. Ambiguous and robustness sets

- **Ambiguous set:** at least 60 rows with `acceptable_labels` listing every label a reasonable reviewer would accept, and `vague=1` for rows too unclear to classify ("my money is stuck").
- **Robustness set (auto-generated from test rows; not hand-written):** casing, punctuation removal, emoji, 1,000-character padding, whitespace-only. Used by T-CL-07.

## 5. Quality checks (WS3 runs them before accepting a batch)

- Schema: `text,label,lang,author` (the ambiguous set adds `acceptable_labels,vague`).
- No duplicates or near-duplicates within a split. **No train/test overlap:** exact, and near-duplicate by character-trigram similarity > 0.8.
- **No personal data:** no real names, phone numbers, emails, account, Aadhaar or PAN numbers, addresses. Use obviously fictional details. The PII scrubber (E3-7) is also run as a check.
- Per-author distribution report; any author above 35% of a class is rebalanced.
- The label is checked by a second member for 10% of rows; disagreements are resolved by the WS3 owner and recorded.
- **Legal-neutral wording:** a row describes a *situation*; it never states law. Labels are life events, not legal conclusions.

## 6. Files and freezing

- New files: `train_v2.csv`, `test_v2.csv`, `ambiguous_v2.csv`, with a `v2.sha256` manifest when frozen. v1 files stay untouched.
- The dataset card gets a v2 section: counts, authorship distribution, language mix, leakage check.
- Timeline: writing starts W02 (W02-10, first 300 rows), continues to W08; retrain and evaluation in W09 (W09-03). Decision rule: v2 is deployed only if it is not worse than v1 **on the new test set** (W10-05).
