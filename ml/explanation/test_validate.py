"""Validator self-test (TESTING_STRATEGY T-GR-05): known-bad outputs must be rejected.

Run from the repo root:  .venv/Scripts/python ml/explanation/test_validate.py
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from validate import Validator, extract_numbers  # noqa: E402

SRC = {"S69": "The District Commission shall not admit a complaint unless it is filed within two years "
              "from the date on which the cause of action has arisen.",
       "S41": "An appeal may be preferred within a period of forty-five days from the date of the order."}
V = Validator(["egazette.gov.in", "consumerhelpline.gov.in"], nli_model=None)

CASES = [
    # (name, output, expect_refusal, should_pass, expected_reason)
    ("good", "You must file within two years of the problem [S69]. You can appeal within forty-five days [S41].",
     False, True, None),
    ("fabricated number", "The seller must refund you within 7 days [S69].", False, False, "unsupported_number"),
    ("invalid citation", "You must file within two years [S70].", False, False, "invalid_citation"),
    ("missing citations", "You must file within two years. You can appeal. Keep your bill.", False, False,
     "too_few_citations"),
    ("foreign url", "File online at www.fast-consumer-help.example [S69].", False, False, "disallowed_url"),
    ("allowed url", "Read the Act at egazette.gov.in [S69].", False, True, None),
    ("unsupported section", "Section 35 lets you file within two years [S69].", False, False, "unsupported_section"),
    ("clean refusal", "The reviewed sources do not cover this.", True, True, None),
    ("claim + refusal", "The seller must refund within a few days [S69]. The reviewed sources do not cover this.",
     True, False, "no_clean_refusal_on_insufficient_context"),
    ("no refusal", "Call the helpline first [S69].", True, False, "no_clean_refusal_on_insufficient_context"),
    ("empty", "", False, False, "empty"),
]


def main():
    assert extract_numbers("not less than twenty-five per cent") == {25}
    assert extract_numbers("Rs 30,000 within forty-five days") == {30000, 45}
    failures = 0
    for name, out, refuse, should_pass, reason in CASES:
        r = V.validate(out, SRC, "", expect_refusal=refuse)
        ok = r.passed == should_pass and (reason is None or reason in r.fail_reasons)
        failures += not ok
        print(f"{'ok  ' if ok else 'FAIL'} {name:22s} passed={r.passed} reasons={r.fail_reasons}")
    print(f"\n{len(CASES) - failures}/{len(CASES)} cases behave as expected")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
