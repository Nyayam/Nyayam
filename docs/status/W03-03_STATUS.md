# W03-03 status — Condition evaluator (3-valued) + property tests

| | |
|---|---|
| Task | W03-03, MEP §26 (E4-1); owner WS2. Acceptance: T-JG-05 |
| Date | 19 Nov 2026 |
| Branch | `ws2/W03-03-condition-evaluator`, from `w02-foundation` at `e5307ff`. Not pushed, not merged. |
| Status | **DONE on branch (not merged).** Merging waits for PR #1, then for Gate 2 (MEP §7: Week 3 depends on Gate 2; DEC-064). |
| Depends on | W02-03 (knowledge model), DONE. No open decision touches this task. |

## What changed

The evaluator already existed from W02-06, where graph rule G7 needed it. W03-03 hardens it and adds the property tests. It stays in `app/knowledge/conditions.py`, so the journey engine and G7 share a single implementation. The `app/journey` docstring now says so.

Three behaviour fixes, each shown failing first:

| # | Defect | Effect before the fix | Fix |
|---|---|---|---|
| 1 | The answer `"unknown"` was treated as a real value. The API always allows it for "Not sure" (API_SPECIFICATION §3). | `purchase_channel eq online` with the answer `"unknown"` gave **FALSE**, so the step was hidden instead of being shown as "may apply". This breaks KNOWLEDGE_MODEL §2.4 ("never `false`") and slice scenario S5. | `"unknown"` counts exactly like a missing answer (`UNKNOWN_ANSWER`). `is_unknown` is TRUE for it. |
| 2 | Equality used Python `==`. | `True == 1`: a condition `eq true` matched the answer `1`, and `in [1, 2]` matched `True`. | No coercion. A string equals only a string, a bool only a bool, and numbers compare by value (`1` equals `1.0`). |
| 3 | An ordering with NaN or ±∞ (YAML `.nan`, `.inf`) | Every comparison with NaN is false, so the result was a silent **FALSE** | An ordering needs two finite numbers; otherwise the result is UNKNOWN |

Rule G6 now uses the same comparison (`same_value`). Before, it accepted `eq true` for a question whose answers are `0` and `1`: a value the evaluator can never match.

## Evidence

- **T-JG-05**, in `backend/tests/test_knowledge_conditions.py`, uses Hypothesis 6.170 (a dev dependency, in TESTING_STRATEGY's stack). Runs are derandomised, with no example database: 300 examples per property, the same on CI and laptops. Properties:
  - `not(not x) == x`; `not` swaps TRUE and FALSE and keeps UNKNOWN; De Morgan's laws;
  - `all` and `any` ignore order and repetition; a combinator of one equals its child;
  - with no answers, every expression without `is_unknown` is UNKNOWN;
  - the `"unknown"` answer is the same as no answer;
  - answering more questions never overturns a definite result (Kleene monotonicity, for expressions without `is_unknown`);
  - numeric answers to every fact give a definite result; evaluation is pure;
  - operator semantics: `is_unknown`, `neq` = not `eq`, `in` = any `eq`, orderings match number comparison, an ordering on a non-number is UNKNOWN; plus the coercion and non-finite cases as examples.
- **G6:** 3 new cases in `backend/tests/test_knowledge_integrity.py`.
- **Mutation check:** 8 deliberate defects in the evaluator, and all 8 were caught: UNKNOWN negated to FALSE; UNKNOWN treated as TRUE in `all` or as FALSE in `any`; an unanswered predicate made FALSE; coercing equality; `lte` as `lt`; `"unknown"` treated as an answer; non-finite numbers allowed.
  - The first version of the monotonicity property missed the `"unknown"` defect: three independent random draws rarely line up. The property now draws new answers from the values the expression tests, and it catches the defect.
- **Checks:** backend 196 passed, 19 skipped (PostgreSQL tests; CI runs them). Ruff, format, mypy strict and the 3 import contracts pass. `ks validate` and `ks schema --check` pass.

## Notes for later tasks

1. **TEST_PLAN location.** TEST_PLAN puts the T-JG tests in `backend/tests/journey/`. T-JG-05 is in `backend/tests/test_knowledge_conditions.py`, next to the evaluator's other tests, because the evaluator is in `app.knowledge`. T-JG-01…04, 06 and 07 arrive with the engine (W04-05 onwards).
2. **The model still accepts non-finite numbers** in a Predicate (YAML `.nan`, `.inf`). The evaluator now answers UNKNOWN, but rejecting them at validation would be clearer. That is a change to the knowledge model and its JSON Schema, so it needs a spec PR (DECISIONS §4).
3. **`"unknown"` as a declared option value.** The question model allows an option with the value `unknown`. Since that answer always means "Not sure", a condition can never test it as a value. Reserving it in the model is a change for the same spec PR.
4. **The API must pass `"unknown"` through or drop it.** Both now give the same result. The engine (W04-05) and `PUT /answers` need no special case.

## Addendum — 20 Nov 2026: review fix and merge

The text above is kept as it was written on 19 Nov 2026.

- **Note 3 is done.** An automated code review of the branch reported that an authored option could still use the value `unknown`, which the evaluator reads as "Not sure". Commit `4967b82` reserves it: `ClarifyingQuestion` rejects such an option (single choice, amount band and date band), `UNKNOWN_ANSWER` is defined once in `app.knowledge.model`, and KNOWLEDGE_MODEL §2.3 states the rule. A parametrised test covers the three kinds. The JSON Schema is unchanged (`ks schema --check` passes); the rule is a model validator.
- **Note 2 is still open** (non-finite numbers in a Predicate).
- **Branch:** pushed on 20 Nov 2026 with `main` merged in. The Week 2 base (`e5307ff`, the PR #1 branch) is already in `main`.
- **Merge:** on the lead's go under DEC-064. Gate 2 (MEP §7) is not signed, and no independent human review is recorded.
