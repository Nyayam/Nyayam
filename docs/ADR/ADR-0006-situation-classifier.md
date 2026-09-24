# ADR-0006: Situation classifier — local multilingual embedding + logistic regression, TF-IDF fallback, explicit confirmation

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24
- **Evidence:** `ml/results/classifier_eval.json`, `classifier_ci.json`, `classifier_errors.md`, `confusion_*.png`

## Context

FR2–FR4: map a free-text description to one of five life events or "out of scope", with a confidence score, asking for clarification when unsure. The report names TF-IDF + LR/SVM as the baseline and a locally run multilingual sentence-embedding classifier as the comparison (§16.3). Inputs arrive in English, Hinglish (romanised Hindi) and Hindi.

## Options considered (all measured)

Dataset: 305 training *(erratum 24 Sep 2026: 321 — see ml/dataset/DATASET_CARD.md; metrics unchanged)*, 139 held-out test (written in a deliberately different style), 30 ambiguous items; 6 classes; ≈ 20% Hinglish, ≈ 10% Hindi. Thresholds tuned on 5-fold CV of the training set only.

| Candidate | Test accuracy (95% CI) | Macro-F1 | Hinglish / Hindi acc. | Unsafe accepts* | Clarify rate | CPU latency |
|---|---|---|---|---|---|---|
| Keyword rules | 0.719 | 0.722 | 0.74 / 0.80 | 4.3% | 4.3% | < 0.1 ms |
| TF-IDF word + LR | 0.813 | 0.815 | 0.81 / 0.67 | 2.9% | 46.8% | 0.6 ms |
| **TF-IDF word+char + LR** | **0.885 (0.83–0.94)** | **0.882** | 0.90 / 0.87 | 2.2% | 30.9% | 1.6 ms |
| TF-IDF word+char + linear SVM (calibrated) | 0.878 (0.82–0.93) | 0.878 | 0.90 / 0.80 | 3.6% | 22.3% | 4.3 ms |
| **multilingual-e5-small + LR** | **0.935 (0.89–0.97)** | **0.937** | 0.87 / 1.00 | 2.2% | 12.9% | ≈ 17 ms (4 CPU threads) |
| paraphrase-multilingual-mpnet + LR | 0.885 (0.83–0.94) | 0.889 | 0.84 / 0.93 | 4.3% | 18.7% | ≈ 17 ms (GPU) |

\*Unsafe accept = the policy would *propose* a wrong life event, or propose a supported event for an out-of-scope input. Hindi slice has only 15 items; Hinglish 31.

## Decision

1. **Primary:** multilingual-e5-small (frozen) + logistic regression head, thresholds from CV (`accept ≥ 0.30`, `margin ≥ 0.20`, `oos ≥ 0.40` at the time of writing — re-tuned whenever data changes).
2. **Fallback:** TF-IDF word+char n-grams + LR, used if the embedding model fails to load, and as the from-scratch option if the mentor rules out pre-trained models.
3. **Keyword rules are not a classifier.** Rules are used only for a small, reviewed list of *urgent cues* (e.g. threats to life, fraud in progress) that add an urgent notice.
4. **The citizen always confirms.** Even `accept` shows "Is this about …?" — the classifier proposes, the citizen decides (report §6 "options, not instructions").
5. **Out-of-scope is never a dead end.** It always includes the closest supported options (fix for the observed errors below).

## Reason

- The embedding classifier had the best held-out accuracy and the **lowest clarification rate at the same unsafe-accept rate** — it asks fewer unnecessary questions without being less safe.
- However, its confidence interval **overlaps** the TF-IDF word+char model's. The data does not prove it is better; it suggests it. The fallback is therefore a genuinely viable model, not a token one.
- Rules alone reached 0.72 and failed on vocabulary the rule author did not anticipate ("F&F", "earnings", "thana incharge", "qr code") — direct evidence that ML is needed for FR2.

## Trade-offs and known weaknesses (from the error analysis)

- **Wrong out-of-scope on supported inputs** (e5-small): "tankha nahi aayi is mahine bhi", "thana incharge wont write down my report", "mere sath mar peet hui hai" were declared out of scope. Harmful if it ended the conversation — hence rule 5.
- **Rental scam vs deposit**: "Paid a deposit for a rental flat seen online and the 'owner' vanished" → tenant deposit (should be cyber fraud); every model failed. Needs training data and possibly a clarifying question.
- **Near-miss out-of-scope**: "Employer refuses to give experience letter" → salary (accepted). The OOS class needs many more near-miss examples.
- **Single-author data**: all examples were written by one author (the engineering agent). The measured numbers are optimistic. Real-user phrasing is unknown until usability sessions.
- **Small test set**: ±5 points of uncertainty; differences below that are noise.

## Consequences

- The API image needs PyTorch (CPU) and the e5-small weights (~470 MB); the same encoder is reused for retrieval if ADR-0007 selects e5-small.
- Dataset expansion (backlog E3-2) and a real-user evaluation set (E3-8) are P0/P1 tasks; the model is re-selected after E3-2 using the same scripts (`ml/training`, `ml/evaluation`).
