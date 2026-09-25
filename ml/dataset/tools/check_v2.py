"""Dataset v2 checker (W02-10): the quality checks of V2_WRITING_GUIDE.md §1, §2 and §5.

    python ml/dataset/tools/check_v2.py            # progress mode: errors + a progress report
    python ml/dataset/tools/check_v2.py --freeze   # freeze mode: also enforce the §1/§2 targets

Errors (always fail, exit 1):
  schema; unknown label/lang/author; an author writing in a split they are not assigned to; a test author
  with any training row; personal data patterns; exact or near-duplicates (character-trigram Jaccard > 0.8)
  within a split, between v2 train and v2 test, and between v2 test and the v1 training set.
Freeze mode adds: >= 4 training authors, no author > 35% of a class, per-class minimum sizes, the five
life-event classes within ±15% of each other, ambiguous >= 60.

Standard library only; reads local files only. It never writes rows: v2 rows are written by people (§1).
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from pathlib import Path

DATASET = Path(__file__).resolve().parents[1]
V2 = DATASET / "v2"
LABELS = ("consumer_refund", "salary_unpaid", "tenant_deposit", "cyber_fraud", "police_complaint", "out_of_scope")
LANGS = ("en", "hinglish", "hi")
HEADERS = {
    "train_v2.csv": ["text", "label", "lang", "author"],
    "test_v2.csv": ["text", "label", "lang", "author"],
    "ambiguous_v2.csv": ["text", "acceptable_labels", "vague", "lang", "author"],
}
AUTHORS_HEADER = ["author", "role"]
ROLES = ("train", "test")
AUTHOR_RE = re.compile(r"^A[0-9]{1,2}$")
MIN_TRAIN = {label: (200 if label == "out_of_scope" else 150) for label in LABELS}
MIN_TEST = {label: (60 if label == "out_of_scope" else 40) for label in LABELS}
MIN_AMBIGUOUS = 60
MAX_AUTHOR_SHARE = 0.35
MAX_CLASS_SPREAD = 0.15  # guide §2: the five life-event classes within ±15% of each other
LANG_TARGET = {"en": 0.55, "hinglish": 0.30, "hi": 0.15}  # guide §2 ("about"): reported, not enforced
NEAR_DUPLICATE = 0.8
FIRST_MILESTONE = 300  # W02-10 acceptance: first 300 rows

# Personal-data patterns (§5): phone numbers, e-mail, Aadhaar, PAN, card/account-like digit runs, URLs.
PII = {
    "phone number": re.compile(r"(?:\+?91[\s-]?)?(?<!\d)[6-9]\d{9}(?!\d)"),
    "e-mail address": re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+"),
    "Aadhaar-like number": re.compile(r"(?<!\d)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?!\d)"),
    "PAN-like code": re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b"),
    "long digit run (account/card)": re.compile(r"(?<!\d)\d{11,19}(?!\d)"),
    "URL": re.compile(r"(?i)\bhttps?://|\bwww\."),
}


@dataclass
class Report:
    errors: list[str] = field(default_factory=list)
    lines: list[str] = field(default_factory=list)

    def error(self, message: str) -> None:
        self.errors.append(message)


def normalise(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", "", text.lower())).strip()


def trigrams(text: str) -> set[str]:
    t = f"  {normalise(text)}  "
    return {t[i : i + 3] for i in range(len(t) - 2)}


def jaccard(a: set[str], b: set[str]) -> float:
    return len(a & b) / len(a | b) if a and b else 0.0


def read_csv(path: Path, header: list[str], report: Report) -> list[dict[str, str]]:
    if not path.exists():
        report.error(f"{path.name}: missing")
        return []
    with path.open(encoding="utf-8", newline="") as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames != header:
            report.error(f"{path.name}: header must be {','.join(header)} (is {reader.fieldnames})")
            return []
        return list(reader)


def check_rows(name: str, rows: list[dict[str, str]], authors: dict[str, str], report: Report) -> None:
    # Training rows come from train authors; test and ambiguous rows from test authors (§1).
    wanted_role = "train" if name == "train_v2.csv" else "test"
    for n, row in enumerate(rows, start=2):
        where = f"{name}:{n}"
        text = (row.get("text") or "").strip()
        if not 3 <= len(text) <= 1000:
            report.error(f"{where}: text must be 3-1000 characters")
        if row.get("lang") not in LANGS:
            report.error(f"{where}: lang must be one of {', '.join(LANGS)}")
        author = row.get("author", "")
        if not AUTHOR_RE.match(author):
            report.error(f"{where}: author must be a pseudonymous code such as A1 (§1)")
        elif author not in authors:
            report.error(f"{where}: author {author} is not in authors.csv")
        elif authors[author] != wanted_role:
            report.error(f"{where}: author {author} is a {authors[author]} author and cannot write rows in {name} (§1)")
        if "label" in row and row["label"] not in LABELS:
            report.error(f"{where}: unknown label {row['label']!r}")
        if "acceptable_labels" in row:
            labels = row["acceptable_labels"].split("|")
            if not labels or any(label not in LABELS for label in labels):
                report.error(f"{where}: acceptable_labels must be |-separated labels from {', '.join(LABELS)}")
            if row.get("vague") not in ("0", "1"):
                report.error(f"{where}: vague must be 0 or 1")
        for kind, pattern in PII.items():
            if pattern.search(text):
                report.error(f"{where}: looks like personal data ({kind}); use obviously fictional details (§5)")


def check_duplicates(
    groups: dict[str, list[dict[str, str]]], v1_train: list[dict[str, str]], report: Report
) -> None:
    grams = {name: [(i + 2, trigrams(r["text"])) for i, r in enumerate(rows)] for name, rows in groups.items()}
    for name, items in grams.items():
        seen: dict[str, int] = {}
        for (line, g), row in zip(items, groups[name], strict=True):
            key = normalise(row["text"])
            if key in seen:
                report.error(f"{name}:{line}: exact duplicate of line {seen[key]}")
            seen.setdefault(key, line)
        for i, (line_a, a) in enumerate(items):
            for line_b, b in items[i + 1 :]:
                if normalise(groups[name][line_a - 2]["text"]) != normalise(groups[name][line_b - 2]["text"]) and (
                    jaccard(a, b) > NEAR_DUPLICATE
                ):
                    report.error(f"{name}:{line_b}: near-duplicate of line {line_a} (trigram similarity > 0.8)")
    pairs = [("test_v2.csv", "train_v2.csv"), ("ambiguous_v2.csv", "train_v2.csv")]
    for test_name, train_name in pairs:
        for line_t, t in grams.get(test_name, []):
            for line_r, r in grams.get(train_name, []):
                if jaccard(t, r) > NEAR_DUPLICATE:
                    report.error(f"{test_name}:{line_t}: overlaps {train_name}:{line_r} (train/test leakage)")
    v1 = [(i + 2, trigrams(r["text"])) for i, r in enumerate(v1_train)]
    for line_t, t in grams.get("test_v2.csv", []):
        for line_r, r in v1:
            if jaccard(t, r) > NEAR_DUPLICATE:
                report.error(f"test_v2.csv:{line_t}: overlaps v1 train.csv:{line_r} (leakage into the new test set)")


def progress(groups: dict[str, list[dict[str, str]]], authors: dict[str, str], freeze: bool, report: Report) -> None:
    train, test, ambiguous = groups["train_v2.csv"], groups["test_v2.csv"], groups["ambiguous_v2.csv"]
    total = len(train) + len(test) + len(ambiguous)
    report.lines.append(f"rows: train {len(train)}, test {len(test)}, ambiguous {len(ambiguous)}; total {total}")
    report.lines.append(f"first milestone (W02-10): {total}/{FIRST_MILESTONE} rows")
    train_authors = sorted({r["author"] for r in train})
    report.lines.append(
        f"authors: {len(authors)} registered ({sum(v == 'train' for v in authors.values())} train, "
        f"{sum(v == 'test' for v in authors.values())} test); {len(train_authors)} have written training rows"
    )
    by_label = Counter(r["label"] for r in train)
    for label in LABELS:
        shares = Counter(r["author"] for r in train if r["label"] == label)
        top = max(shares.values(), default=0) / by_label[label] if by_label[label] else 0.0
        langs = Counter(r["lang"] for r in train if r["label"] == label)
        report.lines.append(
            f"  {label:17} train {by_label[label]:3}/{MIN_TRAIN[label]}  "
            f"test {sum(r['label'] == label for r in test):3}/{MIN_TEST[label]}  "
            f"top author {top:4.0%}  lang {dict(langs)}"
        )
        if freeze:
            if by_label[label] < MIN_TRAIN[label]:
                report.error(f"freeze: {label} has {by_label[label]} training rows (minimum {MIN_TRAIN[label]})")
            if sum(r["label"] == label for r in test) < MIN_TEST[label]:
                report.error(f"freeze: {label} has too few test rows (minimum {MIN_TEST[label]})")
            if top > MAX_AUTHOR_SHARE:
                report.error(f"freeze: one author wrote {top:.0%} of {label} (maximum 35%, §1)")
    report.lines.append("  language mix target (guide §2, 'about'): " + ", ".join(f"{k} {v:.0%}" for k, v in LANG_TARGET.items()))
    in_scope = {label: by_label[label] for label in LABELS if label != "out_of_scope"}
    smallest, largest = min(in_scope.values()), max(in_scope.values())
    if freeze and largest and (smallest == 0 or (largest - smallest) / smallest > MAX_CLASS_SPREAD):
        spread = "an empty class" if smallest == 0 else f"{(largest - smallest) / smallest:.0%}"
        report.error(
            f"freeze: life-event classes differ by {spread} ({smallest}..{largest} rows); "
            "keep them within ±15% of each other (§2)"
        )
    if freeze:
        if len(train_authors) < 4:
            report.error(f"freeze: {len(train_authors)} training authors (minimum 4, §1)")
        if len(ambiguous) < MIN_AMBIGUOUS:
            report.error(f"freeze: {len(ambiguous)} ambiguous rows (minimum {MIN_AMBIGUOUS}, §4)")


def check(folder: Path = V2, *, freeze: bool = False, v1_train_path: Path = DATASET / "train.csv") -> Report:
    report = Report()
    authors_rows = read_csv(folder / "authors.csv", AUTHORS_HEADER, report)
    authors: dict[str, str] = {}
    for n, row in enumerate(authors_rows, start=2):
        if not AUTHOR_RE.match(row["author"]) or row["role"] not in ROLES:
            report.error(f"authors.csv:{n}: author must look like A1 and role must be train or test")
        elif row["author"] in authors:
            report.error(f"authors.csv:{n}: {row['author']} listed twice (one role per author, §1)")
        else:
            authors[row["author"]] = row["role"]
    groups = {name: read_csv(folder / name, header, report) for name, header in HEADERS.items()}
    for name, rows in groups.items():
        check_rows(name, rows, authors, report)
    by_split = defaultdict(set)
    for name, rows in groups.items():
        by_split[name].update(r.get("author", "") for r in rows)
    if leaked := sorted(by_split["train_v2.csv"] & (by_split["test_v2.csv"] | by_split["ambiguous_v2.csv"])):
        report.error(f"authors writing both training and test rows: {', '.join(leaked)} (§1)")
    v1_train = read_csv(v1_train_path, ["text", "label", "lang"], report)
    check_duplicates(groups, v1_train, report)
    progress(groups, authors, freeze, report)
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--folder", type=Path, default=V2)
    parser.add_argument("--freeze", action="store_true", help="also enforce the size, author and balance targets")
    args = parser.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    report = check(args.folder, freeze=args.freeze)
    print("\n".join(report.lines))
    for error in report.errors:
        print(f"ERROR {error}")
    print(f"dataset v2 check ({'freeze' if args.freeze else 'progress'}): {len(report.errors)} error(s)")
    return 1 if report.errors else 0


if __name__ == "__main__":
    sys.exit(main())
