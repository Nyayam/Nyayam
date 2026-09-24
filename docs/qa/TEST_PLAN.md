# Test plan — execution structure

This plan turns [TESTING_STRATEGY.md](../TESTING_STRATEGY.md) (what to test and the pass criteria) and [KANOONSETU_MASTER_EXECUTION_PLAN.md](../KANOONSETU_MASTER_EXECUTION_PLAN.md) §14 (when) into **where tests live, how they run and where the evidence goes**. It does not repeat criteria; test IDs link back to the strategy.

## 1. Suites and locations

| Suite | Location | Runner | Runs | Owner | Live since |
|---|---|---|---|---|---|
| Backend unit + architecture + dependency policy | `backend/tests/` | `uv run pytest` | Every push | WS2 (+ module owners) | **W01-05** |
| Architecture contracts (C1, C3) | `backend/pyproject.toml` `[tool.importlinter]` | `uv run lint-imports` | Every push | WS2 | **W01-05** |
| Backend static | `backend/` | `ruff check`, `ruff format --check`, `mypy` (strict) | Every push | WS2 | **W01-05** |
| Frontend unit + repository policy | `frontend/src/**/*.test.jsx`, `frontend/policy/` | `npm test` (Vitest) | Every push | WS1 | **W01-06** |
| Frontend static | `frontend/` | `npm run lint` (ESLint + jsx-a11y) | Every push | WS1 | **W01-06** |
| Frontend smoke E2E (production build + production CSP) | `frontend/e2e/` | `npm run e2e` (Playwright, installed Chrome) | Before merge to `main` | WS1 + WS6 | **W01-06** |
| Integration (API + PostgreSQL) | `backend/tests/integration/` | pytest + Postgres service in CI | Every push | WS2/WS5 | W03 |
| Knowledge validation (schema + G1–G9) | `content/` + `ks validate` | CI on content PRs; release activation | Content PRs | WS2 + WS4 | W02 |
| Contract (T-API-01, T-API-05) | `backend/tests/contract/`, `frontend/src/api/*.test.js` | pytest + Vitest | Every push | WS6 + WS2 | W04 |
| Journey (T-JG-01…07) | `backend/tests/journey/` | pytest (+ Hypothesis) | Every push | WS6 + WS2 | W04 |
| ML evaluation (T-CL, T-RT, T-GR) | `ml/evaluation/`, `ml/retrieval/`, `ml/explanation/` | Scripts; CI on ML/content changes; nightly | ML changes | WS3 | W03 |
| Full-stack E2E (T-FB, T-UX, T-MO, T-A11Y, CSP) | `tests/e2e/` | Playwright against Compose | Before merge to `main` | WS6 | W05–W07 |
| Local-only (T-OFF-01…05) | `tests/e2e/offline/`, `backend/tests/offline/` | Compose `offline` profile | Every merge | WS5 + WS6 | W02 (skeleton), W08 (slice) |
| Security (T-SEC) | `backend/tests/security/`, ZAP | pytest; ZAP monthly | Every push / monthly | WS5 | W03 |
| Usability and comprehension | `docs/qa/studies/` (protocols, anonymised results) | Moderated sessions | W8, W9–W10, W17 | WS6 | W08 (after the ethics check) |

## 2. CI stages (to wire in W02-02)

1. **Static:** ruff, ruff format, mypy, lint-imports, ESLint, gitleaks.
2. **Unit and policy:** pytest (backend), Vitest (frontend).
3. **Build:** frontend production build + bundle-size report (budget 90 KB br initial citizen JS, DEC-048).
4. **Integration** (from W03): API + PostgreSQL service.
5. **E2E** (before merge to `main`): Playwright smoke under the production CSP; from W05 the full-stack suite; the offline profile.

A red stage blocks the merge. ML metric regressions beyond tolerance block ML and content PRs (TESTING_STRATEGY §3–§4).

## 3. Evidence

| Evidence | Where |
|---|---|
| CI logs | Hosting platform CI (once O-2 is resolved); until then, local runs summarised in the weekly status file |
| Gate packs (G1–G9) | `docs/qa/gates/G<n>.md`: checklist, links to CI runs, test reports, sign-offs |
| ML evaluation outputs | `ml/results/` (versioned with the model version) |
| Accessibility walkthroughs | `docs/qa/a11y/` (NVDA and keyboard notes per iteration) |
| Environment verification | [ENVIRONMENT_VERIFICATION.md](../ENVIRONMENT_VERIFICATION.md) |

## 4. Week-1 baseline (measured 24 Sep 2026)

| Check | Result |
|---|---|
| Backend: ruff, format, mypy strict, lint-imports (3 contracts), pytest | All pass; 16 tests, incl. 7 planted-violation tests |
| Frontend: ESLint, Vitest (7), production build, Playwright (desktop + 360 px) | All pass; Playwright 7 passed, 1 skipped by design (keyboard test is desktop-only) |
| Production CSP on the built frontend | 0 violations |
