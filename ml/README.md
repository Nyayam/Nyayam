# KanoonSetu — ML feasibility prototypes

Prototype code from the technical feasibility sprint (24 Sep 2026). **Not production code.** It exists to produce evidence for [../docs/FEASIBILITY_REPORT.md](../docs/FEASIBILITY_REPORT.md).

```
ml/
├── common.py                    labels, paths, data loading
├── dataset/                     team-authored classifier data; v1 FROZEN (DATASET_CARD.md, v1.sha256, V2_WRITING_GUIDE.md)
│   ├── train.csv                321 rows (corrected 24 Sep 2026; see dataset/DATASET_CARD.md)
│   ├── test.csv                 139 rows, written in a different style; never used for tuning
│   └── ambiguous.csv            30 rows with sets of acceptable labels
├── training/
│   ├── candidates.py            6 classifier candidates (rules, TF-IDF LR/SVM, embedding + LR)
│   └── train_classifier.py      5-fold CV, threshold tuning on CV only, fit + save
├── evaluation/
│   ├── evaluate_classifier.py   test + ambiguous metrics, confusion matrices, policy outcomes
│   └── error_analysis.py        bootstrap CIs, error listing, CPU latency
├── inference/
│   ├── policy.py                accept / clarify / out_of_scope decision policy
│   ├── classifier.py            SituationClassifier entry point
│   └── artifacts/               trained models (generated)
├── corpus/                      Consumer Protection Act, 2019 (Gazette PDF) + extracted passages
├── retrieval/
│   ├── build_corpus.py          section-aware chunker → cpa2019_passages.jsonl
│   ├── queries.csv              48 answerable + 10 unanswerable queries with relevance labels
│   ├── evaluate_retrieval.py    BM25, 6 embedding models, hybrid RRF, reranker, resources
│   └── fusion_and_sufficiency.py weighted-RRF sweep and sufficiency thresholds
├── explanation/
│   ├── tasks.json               14 explanation tasks (10 answerable, 3 insufficient, 1 injection)
│   ├── explainers.py            template/extractive, HF transformers, llama.cpp
│   ├── validate.py              citation / number / section / URL / refusal / NLI checks
│   ├── run_experiment.py        runs explainers, validates, writes results
│   ├── revalidate.py            re-scores every stored output with the current validator (canonical table)
│   └── test_validate.py         validator self-test on known-bad outputs (T-GR-05)
└── results/                     all generated metrics and outputs
```

## Reproduce

From the project root (Windows, Git Bash or PowerShell):

```bash
uv venv .venv --python 3.12
uv pip install --python .venv/Scripts/python.exe torch --index-url https://download.pytorch.org/whl/cu128
uv pip install --python .venv/Scripts/python.exe scikit-learn numpy pandas sentence-transformers transformers \
    accelerate rank-bm25 psutil pypdf matplotlib faiss-cpu
uv pip install --python .venv/Scripts/python.exe llama-cpp-python --only-binary=:all: \
    --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu

export PYTHONIOENCODING=utf-8
.venv/Scripts/python ml/training/train_classifier.py
.venv/Scripts/python ml/evaluation/evaluate_classifier.py
.venv/Scripts/python ml/evaluation/error_analysis.py
.venv/Scripts/python ml/retrieval/build_corpus.py
.venv/Scripts/python ml/retrieval/evaluate_retrieval.py
.venv/Scripts/python ml/retrieval/fusion_and_sufficiency.py
.venv/Scripts/python ml/explanation/run_experiment.py            # all explainers (slow; downloads ~10 GB)
.venv/Scripts/python ml/explanation/revalidate.py
.venv/Scripts/python ml/explanation/test_validate.py
```

**Canonical explanation results:** `results/explanation_summary.md` and `results/explanation_revalidated.json` (all explainers scored by the same, final validator). `results/explanation_eval.json` / `explanation_outputs.md` hold the raw runs; their embedded validation reflects whichever validator version was current when each run happened. Manual grounding review: `results/grounding_manual_review.md`.

Model weights are downloaded once from Hugging Face into the local cache and then run **locally**. No request is sent to any hosted inference API.

## Dataset card (classifier)

| | |
|---|---|
| Author | All rows written by one author (the engineering agent) during the sprint. **This is the largest threat to validity**: train and test share one person's phrasing habits. |
| Classes | consumer_refund, salary_unpaid, tenant_deposit, cyber_fraud, police_complaint, out_of_scope |
| Languages | English, Hinglish (romanised), Hindi (Devanagari) |
| Test-set construction | Written after the training set, deliberately using different vocabulary, typos, shorter/indirect phrasing and near-miss out-of-scope cases. Not used for any tuning. |
| Known gaps | Very few Hindi rows (15 in test); no regional languages; no real citizen text; out-of-scope near-misses under-represented; services cases (airline, hotel, course refunds) sit only in the ambiguous set |
| Next version | ≥ 150 rows/class from ≥ 4 team members; test set by members who wrote no training rows; real-user set from usability sessions (consented, PII-scrubbed) |

## Corpus

`corpus/consumer_protection_act_2019_gazette.pdf` — The Consumer Protection Act, 2019 (No. 35 of 2019), Gazette of India Extraordinary, Part II Section 1, No. 54, 9 August 2019, downloaded from egazette.gov.in during the sprint (India Code timed out; consumeraffairs.nic.in refused the connection). 40 pages, text-extractable. It is the **as-enacted** text: later amendments and rules are not reflected.

Relevance labels in `retrieval/queries.csv` were written by the engineering agent and spot-checked against the passage text; they must be re-checked by the legal-knowledge owner before being used as a CI baseline.
