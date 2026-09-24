"""Shared paths, labels and data loading for the KanoonSetu ML feasibility prototype."""
from __future__ import annotations

import csv
from pathlib import Path

ML_DIR = Path(__file__).resolve().parent
DATASET_DIR = ML_DIR / "dataset"
RESULTS_DIR = ML_DIR / "results"
MODELS_DIR = ML_DIR / "inference" / "artifacts"
CORPUS_DIR = ML_DIR / "corpus"

LABELS = [
    "consumer_refund",
    "salary_unpaid",
    "tenant_deposit",
    "cyber_fraud",
    "police_complaint",
    "out_of_scope",
]
SUPPORTED = [l for l in LABELS if l != "out_of_scope"]

LABEL_NAMES = {
    "consumer_refund": "Defective product / refund refused",
    "salary_unpaid": "Salary not paid",
    "tenant_deposit": "Tenant security deposit not returned",
    "cyber_fraud": "Online fraud / cyber complaint",
    "police_complaint": "Filing a police complaint",
    "out_of_scope": "Outside current coverage",
}


def read_csv(name: str) -> list[dict]:
    with open(DATASET_DIR / name, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def load_split(name: str) -> tuple[list[str], list[str], list[str]]:
    rows = read_csv(name)
    return [r["text"] for r in rows], [r["label"] for r in rows], [r["lang"] for r in rows]
