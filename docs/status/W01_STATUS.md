# Week 1 status — Production foundation

| | |
|---|---|
| Week | W1 (execution started Thu 24 Sep 2026) |
| Roadmap | [NYAYAM_MASTER_EXECUTION_PLAN.md](../NYAYAM_MASTER_EXECUTION_PLAN.md) §7 Week 1, §26 W01-01…W01-11 |
| Reported by | Implementation agent, for WS6 (Hardik Saini) |
| Status words | DONE · IN PROGRESS · BLOCKED · READY ([DEFINITION_OF_DONE.md](../qa/DEFINITION_OF_DONE.md)) |

## Task status

| ID | Task | Status | Evidence | Carried item (not hidden) |
|---|---|---|---|---|
| W01-01 | Decision register | **DONE** | [DECISIONS.md](../DECISIONS.md): C1–C8, DEC-001…DEC-055, open facts O-1…O-5, change policy, ADR/spec cross-reference; ADR-0001…0012 marked Accepted | DEC-049 (headless UI) awaits WS1/team confirmation at the W2 review (O-5) |
| W01-02 | Specification sync | **DONE** | Commit `docs(W01-02)`; no TypeScript left in implementation specs except prohibitions and historical/struck lines; local-only rules in SECURITY §12.1, TECH §10/§14, ADR-0009/0012, TESTING §16 | — |
| W01-03 | Repository bootstrap | **DONE** (local repository) | Git on `main`; README, `.gitignore`, `.gitattributes` (LF), `.editorconfig`, PR template, issue templates, CODEOWNERS, [REPOSITORY_CONVENTIONS.md](../REPOSITORY_CONVENTIONS.md); layout `backend/ frontend/ content/ ml/ deploy/ tests/ docs/` | **Branch protection BLOCKED**: no hosting platform chosen (O-2). CODEOWNERS team handles activate with hosting. |
| W01-04 | Docker/WSL2 on six laptops | **BLOCKED** | [ENVIRONMENT_VERIFICATION.md](../ENVIRONMENT_VERIFICATION.md): **1 of 6 VERIFIED** (Swastik Singh: Docker 29.6.2, WSL2, PostgreSQL 17.11 + pgvector 0.8.6). Script `deploy/scripts/verify-dev-env.ps1`. | Five members must run the script and paste their RESULT block. Gate 1 needs ≥ 5/6. |
| W01-05 | Backend skeleton | **DONE** | `backend/`: FastAPI, `/healthz`, `/readyz`, settings; 10 module packages; import-linter C1/C3 contracts. ruff, format, mypy strict, lint-imports (3 kept), pytest 16 passed (incl. 7 planted-violation tests). Live start: both endpoints 200. | Harmless `StarletteDeprecationWarning` (httpx test client); revisit when the test client is upgraded |
| W01-06 | Frontend skeleton | **DONE** | `frontend/`: React 19 + JSX + Vite 8 + Tailwind 4 + React Router 7; ESLint (hooks, jsx-a11y) clean; Vitest 7 passed (incl. policy tests that fail on a planted CDN link); Playwright 7 passed, 1 skipped by design, under the **production CSP with zero violations**; no request leaves the origin | **Headless library (T6):** both Radix and React Aria break the unchanged CSP (measured) → native primitives (DEC-049). **Bundle:** 69.3 KB br initial JS, so ~20 KB of headroom under the 90 KB budget (DEC-048). |
| W01-07 | QA / board / calendar / study check | **DONE** (with pending facts) | [qa/TEST_PLAN.md](../qa/TEST_PLAN.md), [DoR](../qa/DEFINITION_OF_READY.md), [DoD](../qa/DEFINITION_OF_DONE.md), [board seed](../board/execution-board-seed.csv) (137 tasks, dependencies verified), [CALENDAR.md](../CALENDAR.md), [STUDY_ETHICS_CHECK.md](../qa/STUDY_ETHICS_CHECK.md) | **Calendar dates PENDING** (no university calendar in the repo, O-3); **ethics PENDING VERIFICATION → escalated** (O-4); board not live until hosting (O-2) |
| W01-08 | Consumer source register | **DONE** (register started; legal verification is W02-09 onward by design) | [SOURCE_REGISTER.md](../../content/sources/SOURCE_REGISTER.md): 9 official records, byte-exact files, SHA-256 verified; alerts A-1…A-6 | **A-1: E-Commerce (Amendment) Rules, 2026 exist** (Gazette ID dated 10 Sep 2026); **A-2:** the CP Act corrigendum is image-only; operative Jurisdiction Rules to confirm; NCH procedure pages not yet identified; review-due dates for WS4 |
| W01-09 | Classifier dataset v1 | **DONE** | `ml/dataset/v1.sha256` (frozen), [DATASET_CARD.md](../../ml/dataset/DATASET_CARD.md), [V2_WRITING_GUIDE.md](../../ml/dataset/V2_WRITING_GUIDE.md) | **Found and corrected:** docs said 305 training rows; the file and the stored evaluation used **321**. No metric changes; errata added. |
| W01-10 | Model registry | **DONE** | [MODEL_REGISTRY.md](../../ml/MODEL_REGISTRY.md) + `ml/model_manifest.json`: 5 product entries, 22 files, every SHA-256 verified | **MR-1: bge-m3 BLOCKED for production** (official revision ships only a pickle; safetensors only in an unmerged PR revision); MR-2: Qwen licence unverified locally; MR-3: e5+LR pickle stores the Hub name; MR-4: sklearn-version-bound pickles |
| W01-11 | Phone-first wireframes | **DONE** (conceptual review complete; WS1 design review pending) | [design/WIREFRAMES.md](../design/WIREFRAMES.md): 14 screens at 360 px, per-screen data, states, motion class and accessibility; review table against the report, MEP and UX constraints | WS1 review of UI copy, the screen-0 placement, and icons |

**Summary: 9 DONE, 1 DONE with a blocked sub-item (W01-03 protection), 1 BLOCKED (W01-04: 5 laptops unverified).**

## Checks run (24 Sep 2026)

| Check | Result |
|---|---|
| Backend: `ruff check`, `ruff format --check`, `mypy` (strict), `lint-imports`, `pytest` | Pass; 3 contracts kept; 16 tests passed |
| Frontend: `eslint`, `vitest`, `vite build`, `playwright` (desktop + 360 px, production CSP) | Pass; 7 unit/policy tests; 7 E2E passed, 1 skipped by design; 0 CSP violations |
| Negative tests | 7 planted import violations caught by import-linter; planted remote-font link caught by the frontend policy test |
| Integrity | Source register: 9/9 hashes OK. Dataset v1: 3/3 OK. Model manifest: 22/22 OK. |
| Local-only / no TypeScript | No `.ts`/`.tsx`/`tsconfig`; no hosted-AI SDK in declared or locked dependencies; no Hub IDs or `from_pretrained` in `backend/app` or `frontend/src` |
| Approved report and feasibility evidence | Unchanged in content since the baseline commit (verified with `git diff --ignore-cr-at-eol`); FEASIBILITY_REPORT has only a dated addendum and an erratum |
| Environment | This laptop: Docker 29.6.2, WSL2, pgvector 0.8.6 container OK |

## Carried into Week 2

1. **W01-04:** five laptops to verify; apply the MEP §20.3 fallback if any fail. Needed for Gate 1 (≥ 5/6).
2. **O-2 hosting:** choose the Git host; push; enable branch protection and CODEOWNERS teams; import the board seed.
3. **O-3 calendar** and **O-4 ethics** (WS6, via the mentor).
4. **Legal alerts A-1…A-6** become `verify` issues in W02-09, first of all **A-1 (E-Commerce Amendment Rules 2026)** for slice step 3.
5. **MR-1 bge-m3** weights provenance; decision before W07-07. **MR-3/MR-4** handled by the W03-07 loader and the W03-08 classifier package.
6. **Bundle headroom** (69.3 KB br used of 90): W02-08 must load Motion via async `LazyMotion`, and routes should be split where possible. Re-measure in CI (W02-02).
7. **DEC-049** confirmation by WS1/team at the W2 review.

## Git state

- Branch `main`. Commits: baseline import → line-ending normalisation → W01-01 … W01-11 (one commit per task) → this status report.
- No remote configured (O-2).

## Next recommended tasks (Week 2, per MEP §26)

1. **W02-01** Compose with PostgreSQL + pgvector (pin digest `sha256:cf134a76…`), API and frontend; `default`/`explainer`/`offline` profiles. **W02-07** Offline-profile smoke.
2. **W02-03** Pydantic knowledge models → **W02-05** YAML format + `ks validate` → **W02-06** G1–G9 (unblocks YAML drafting, the critical path).
3. **W02-02** CI pipeline (after hosting, O-2); **W02-04** migration v1.
4. **W02-09** Research every [VERIFY] item incl. alerts A-1…A-6 (WS4). **W02-10** Dataset v2 writing starts.
5. **W02-08** Motion module + tokens (async LazyMotion, import restrictions). **W02-11** Golden-journey template. **W02-12** Gate 1 + Gate 2 review.

## Addendum — 25 Sep 2026 (Week-2 remediation pass)

The table above is kept as recorded on 24 Sep 2026. Two carried items have changed state since then:

| Item | State on 25 Sep 2026 | Classification |
|---|---|---|
| W01-03 branch protection | Hosting now exists: GitHub `KanoonSetu/kanoonsetu` (private). Branch protection and CODEOWNERS teams are **not configured**; this needs a repository admin. | BLOCKED — TEAM ACTION |
| W01-04 laptops | Still **1 of 6** verified (Swastik Singh). Gate 1 needs ≥ 5/6. | BLOCKED — TEAM ACTION |
