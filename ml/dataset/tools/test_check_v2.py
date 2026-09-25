"""Tests for check_v2.py. The strings below are synthetic test inputs, not dataset rows.

    python -m unittest discover -s ml/dataset/tools -p "test_*.py"
"""

from __future__ import annotations

import csv
import tempfile
import unittest
from pathlib import Path

import check_v2

HEADER = ["text", "label", "lang", "author"]


def write(folder: Path, name: str, header: list[str], rows: list[list[str]]) -> None:
    with (folder / name).open("w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle)
        writer.writerow(header)
        writer.writerows(rows)


class CheckV2(unittest.TestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self._tmp.name)
        write(self.dir, "authors.csv", ["author", "role"], [["A1", "train"], ["A2", "train"], ["A5", "test"]])
        self.train = [
            ["test string alpha about a broken kettle", "consumer_refund", "en", "A1"],
            ["test string beta about wages not paid", "salary_unpaid", "en", "A2"],
        ]
        self.test = [["test string gamma deposit kept by owner", "tenant_deposit", "en", "A5"]]
        self.ambiguous = [["test string delta money stuck", "consumer_refund|cyber_fraud", "1", "en", "A5"]]
        write(self.dir, "v1_train.csv", ["text", "label", "lang"], [["unrelated v1 sentence about a bicycle", "out_of_scope", "en"]])

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def run_check(self, freeze: bool = False) -> check_v2.Report:
        write(self.dir, "train_v2.csv", HEADER, self.train)
        write(self.dir, "test_v2.csv", HEADER, self.test)
        write(self.dir, "ambiguous_v2.csv", check_v2.HEADERS["ambiguous_v2.csv"], self.ambiguous)
        return check_v2.check(self.dir, freeze=freeze, v1_train_path=self.dir / "v1_train.csv")

    def assertError(self, report: check_v2.Report, fragment: str) -> None:
        self.assertTrue(any(fragment in e for e in report.errors), (fragment, report.errors))

    def test_clean_set_passes_in_progress_mode(self) -> None:
        self.assertEqual(self.run_check().errors, [])

    def test_test_author_may_not_write_training_rows(self) -> None:
        self.train.append(["test string epsilon about a landlord", "tenant_deposit", "en", "A5"])
        self.assertError(self.run_check(), "cannot write rows in train_v2.csv")

    def test_training_author_may_not_write_test_rows(self) -> None:
        self.test.append(["test string zeta police did not register", "police_complaint", "en", "A1"])
        report = self.run_check()
        self.assertError(report, "cannot write rows in test_v2.csv")
        self.assertError(report, "writing both training and test rows: A1")

    def test_unregistered_author_and_unknown_label(self) -> None:
        self.train.append(["test string eta", "divorce", "en", "A9"])
        report = self.run_check()
        self.assertError(report, "A9 is not in authors.csv")
        self.assertError(report, "unknown label 'divorce'")

    def test_personal_data_is_rejected(self) -> None:
        for text, kind in [
            ("call me on 9876543210 about the refund", "phone number"),
            ("mail test.person@example.com about salary", "e-mail address"),
            ("my aadhaar 1234 5678 9012 was misused", "Aadhaar-like number"),
            ("pan ABCDE1234F given to fraudster", "PAN-like code"),
            ("see www.example.com for the order", "URL"),
        ]:
            with self.subTest(kind=kind):
                self.train = [[text, "cyber_fraud", "en", "A1"]]
                self.assertError(self.run_check(), kind)

    def test_train_test_near_duplicate_is_leakage(self) -> None:
        self.test.append(["test string alpha about a broken kettle!", "consumer_refund", "en", "A5"])
        self.assertError(self.run_check(), "train/test leakage")

    def test_new_test_set_must_not_overlap_v1_training(self) -> None:
        self.test.append(["Unrelated v1 sentence about a bicycle.", "out_of_scope", "en", "A5"])
        self.assertError(self.run_check(), "overlaps v1 train.csv")

    def test_duplicates_within_a_split(self) -> None:
        self.train.append(["TEST string alpha about a broken kettle", "consumer_refund", "en", "A2"])
        self.assertError(self.run_check(), "exact duplicate")

    def test_wrong_header(self) -> None:
        write(self.dir, "authors.csv", ["name", "role"], [["Someone", "train"]])
        self.assertError(self.run_check(), "authors.csv: header must be author,role")

    def test_freeze_enforces_authors_and_share(self) -> None:
        report = self.run_check(freeze=True)
        self.assertError(report, "training authors (minimum 4")
        self.assertError(report, "one author wrote 100% of consumer_refund")
        self.assertError(report, "consumer_refund has 1 training rows (minimum 150)")

    def test_freeze_enforces_class_balance(self) -> None:
        # consumer_refund 1 row vs salary_unpaid 3 rows: 200% apart, far outside ±15%.
        self.train += [
            ["test string theta unpaid overtime", "salary_unpaid", "en", "A1"],
            ["test string iota employer delays pay", "salary_unpaid", "hi", "A2"],
        ]
        self.assertError(self.run_check(freeze=True), "keep them within ±15% of each other")

    def test_near_duplicate_similarity(self) -> None:
        a = check_v2.trigrams("landlord not returning deposit")
        self.assertGreater(check_v2.jaccard(a, check_v2.trigrams("landlord not returning the deposit")), 0.8)
        self.assertLess(check_v2.jaccard(a, check_v2.trigrams("salary pending for two months")), 0.3)


if __name__ == "__main__":
    unittest.main()
