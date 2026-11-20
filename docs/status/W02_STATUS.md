# Week 2 status — Skeleton healthy; schema and validator

| | |
|---|---|
| Week | W2 (executed 24–25 Sep 2026) |
| Roadmap | [NYAYAM_MASTER_EXECUTION_PLAN.md](../NYAYAM_MASTER_EXECUTION_PLAN.md) §7 Week 2, §26 W02-01…W02-12 |
| Branch | `w02-foundation` (10 commits on top of `main` = `d6e1ccd`; not pushed, see Git) |
| Gate review | [W02_GATE_REVIEW.md](W02_GATE_REVIEW.md): **Gate 1 BLOCKED**, **Gate 2 PASS** (sign-off pending) |

## Task status

| ID | Task | Status | Evidence | Blockers / carried |
|---|---|---|---|---|
| W02-01 | Compose: pgvector (digest), API, proxy + frontend; profiles `default`, `explainer`, `offline` | **DONE** | `deploy/compose.yaml`, `backend/Dockerfile`, `deploy/proxy/`. Clean-clone boot in 41 s. Every image pinned by digest (tested). Runtime containers on internal networks only. Non-root, `cap_drop: ALL`, read-only filesystems. Explainer profile tested with the registry-verified GGUF (`b139949c…`); it loads and has no egress. | Other laptops: W01-04 |
| W02-02 | CI | **DONE (configured) / not yet run on GitHub** | `.github/workflows/ci.yml`: backend (incl. PostgreSQL service, integration tests forced), frontend (incl. bundle budget, Playwright), security (gitleaks history, pip-audit, npm audit), compose (clean boot + offline smoke). Actions pinned to SHAs. actionlint and shellcheck clean. Every step passes locally. | **"CI green on main" needs a push/PR (team go-ahead)** |
| W02-03 | Pydantic knowledge models | **DONE** | `backend/app/knowledge/model.py`: 9 types, 11 relationships, 23 allowed triples, edge properties, Condition expressions, review checklist, `verify:`, passages. KNOWLEDGE_MODEL examples validate (read from the doc). No new type. | — |
| W02-04 | Alembic migration v1 | **DONE** | `backend/migrations/versions/0001_initial_schema.py`: knowledge, app and audit schemas; `relation_rule` seed; status, immutability and relation triggers; append-only audit; grants. 19 PostgreSQL tests (T-KG-02/04/05, up/down), mutation-checked. One-shot `migrate` service in Compose. | Spec gaps F-2 (O-7) for migration 0002 |
| W02-05 | YAML format + `ks validate` + JSON Schema | **DONE** | `yaml_io.py`, `cli.py`, `json_schema.py`; [content/FORMAT.md](../../content/FORMAT.md); `content/schema/*.schema.json` (drift-checked). 37 negative fixtures, each rejected with field + rule. | — |
| W02-06 | G1–G9 as pure functions + fixtures | **DONE** | `integrity.py` (+ `conditions.py` 3-valued evaluator needed by G7). T-KG-03: a positive and a negative case for every rule; each defect fires exactly its rule. Draft and release modes. | Evaluator hardening and property tests remain W03-03 |
| W02-07 | Offline profile smoke (T-OFF-01 skeleton) | **DONE** | `deploy/offline/offline_smoke.py`, `deploy/scripts/offline-smoke.sh`; [evidence](../evidence/local-only-runtime/W02-07-T-OFF-01-skeleton.md) (PASS 9/9 + negative control); re-run from a clean clone at `258254d`: PASS | Full T-OFF-01 grows with the slice |
| W02-08 | Design tokens + motion module | **DONE** | `src/index.css` tokens (contrast computed in tests), `src/motion/` (tokens, async LazyMotion, reduced-motion hook + footer toggle, Presence without popLayout, Reveal), ESLint rules each tested with a planted violation, E2E under the CSP. Bundle 78.7 KB br / 90. | Headroom 11.3 KB (F-4); DEC-049 confirmation (O-5) |
| W02-09 | [VERIFY] research | **DONE (research); resolution IN PROGRESS** | [W02-09_VERIFY_RESEARCH.md](../../content/research/W02-09_VERIFY_RESEARCH.md): V-01…V-10 from registered official sources. 5 with evidence found, 5 escalated. Register updated (dated). No production YAML. | WS4 confirmation and review; V-03/V-09 currency checks; V-04/05/06 sources; O-8 |
| W02-10 | Start dataset v2 | **IN PROGRESS: tooling done, 0 of 300 rows** | `ml/dataset/v2/` files (headers), `tools/check_v2.py` (authorship, PII, leakage, targets) + 11 tests + CI step. **No rows written or generated** (rows must come from ≥ 4 human authors). | **WS3 to assign author codes; members to write** |
| W02-11 | Golden-journey format + template | **DONE** | `app/knowledge/golden.py`, rule GJ in `ks validate`, `content/schema/golden-journey.schema.json`, [GOLDEN_JOURNEYS.md](../qa/GOLDEN_JOURNEYS.md), [template](../qa/templates/golden-journey.template.yaml), fixtures | Real S1–S6: W04-07 |
| W02-12 | Gate 1 + Gate 2 review | **DONE (recorded)** | [W02_GATE_REVIEW.md](W02_GATE_REVIEW.md); DECISIONS change log + O-6…O-8 | Gate 1 BLOCKED on laptops and GitHub CI |

## Carried into Week 3

1. **Gate 1:** five laptops (W01-04); push `w02-foundation` and open the PR so CI runs on GitHub; branch protection (O-2).
2. **Gate 2 sign-off** by WS2 + WS4; then W03-06 drafting may start.
3. **Spec PRs:** F-1 allow-list (O-6), F-2 `verify:` storage and Source edges (O-7), both before W03-02/W03-06.
4. **Legal:** V-02 decision (O-8), V-03 and V-09 currency checks, V-04/05/06 sources, V-07 cross-check.
5. **Dataset v2:** author assignment and the first 300 rows.
6. Bundle headroom (F-4); explainer API key (F-5, W07-06); DEC-049 (O-5); calendar (O-3); ethics (O-4).

## Addendum — 25 Sep 2026 (remediation pass; verified at `1592f07`)

The table above is kept as recorded. This is the current state after the rename to Nyayam and the remediation pass. Evidence comes from a fresh clone of `w02-foundation`.

| ID | Current status | What changed / evidence |
|---|---|---|
| W02-01 | **DONE** | Fresh clone, no `.env`: the stack boots in 36 s; `/healthz` ok; `/readyz` ready (database). API and proxy run non-root, read-only, `cap_drop: ALL`, `no-new-privileges`. The database container is not hardened yet: that is W11 container hardening, by plan. |
| W02-02 | **BLOCKED — TEAM ACTION** | The acceptance "CI green on `main`" is not met: the workflow has never run on GitHub (branch not pushed). Verified locally: actionlint clean. The backend job's commands pass on Linux (Python 3.12 container + PostgreSQL service: 183 passed). The frontend job's commands pass on Linux (fresh `npm ci`, 64 passed, build, bundle). The gitleaks image works on a checkout owned by another uid (as on GitHub runners). pip-audit and npm audit are clean. |
| W02-03 | **DONE** | 137 knowledge tests pass (T-KG-01/03, G1–G9, golden journeys, `ks`) |
| W02-04 | **DONE** | 19 PostgreSQL tests pass (migration upgrade/downgrade, T-KG-02/04/05); spec gap tracked as O-7 / P-2 |
| W02-05 | **DONE** | `ks validate`, editor schemas current |
| W02-06 | **DONE** | Every rule G1–G9 has a positive and a negative case |
| W02-07 | **DONE** | Offline smoke PASS 9/9 at `1592f07` |
| W02-08 | **DONE** | Cold-start test defect **fixed**: the motion lint rules moved to plugin-free `eslint.motion.js`; file-only tests run in the node environment. **5/5 cold runs after a fresh `npm ci` pass** (39–50 s, was 54–63 s with one failure). Warm: 64 passed. Browser: 17 passed, 1 skipped by design. Initial JS: 78.8 KB br of 90. |
| W02-09 | **Research DONE; resolution BLOCKED — LEGAL REVIEW** | See the dated [addendum](../../content/research/W02-09_VERIFY_RESEARCH.md#addendum--25-sep-2026-remediation-pass). India Code is still unreachable from this network (V-03, V-09). |
| W02-10 | **IN PROGRESS: BLOCKED — TEAM ACTION** | 0/300 rows (human-written only). The checker now also enforces the guide's ±15% class balance at freeze (12 tests). |
| W02-11 | **DONE** | Format, template and GJ checks |
| W02-12 | **DONE** (review recorded) | Gate 1 **BLOCKED**; Gate 2 **PASS — SIGN-OFF PENDING** ([gate review addendum](W02_GATE_REVIEW.md#addendum--25-sep-2026-re-verification-at-1592f07)) |

Decisions needed from the team, mentor and legal owner are collected in [W02_DECISIONS_REQUIRED.md](../proposals/W02_DECISIONS_REQUIRED.md) (P-1…P-4, for O-6…O-9).

## Addendum — 5 Oct 2026

| Task | Status | Change since 25 Sep |
|---|---|---|
| W02-02 | **CI green on PR #1; "green on `main`" waits for the merge** | First GitHub run [37224107444](https://github.com/Nyayam/Nyayam/actions/runs/37224107444) passed all 4 jobs at `6ed1220` |
| W02-09 | **Research DONE; resolution BLOCKED — LEGAL REVIEW** | India Code retried: the home page loads, but the Act page and the search still time out. The eGazette is reachable, so WS4 can use it for V-03 and V-09. |
| W02-10 | **IN PROGRESS: BLOCKED — TEAM ACTION** | Unchanged: 0 rows, no author codes assigned |
| W02-12 | Gate 1 **BLOCKED**; Gate 2 **PASS — SIGN-OFF PENDING** | Repository findings (protection not enforceable on the current GitHub plan; CODEOWNERS teams missing; two invitations expired) in the [gate review addendum](W02_GATE_REVIEW.md#addendum--5-oct-2026-first-github-ci-run-and-repository-settings) |

P-1 and P-2 are now implemented on proposal branches, ready to merge once approved, and P-4 records a clarification. See [W02_DECISIONS_REQUIRED.md](../proposals/W02_DECISIONS_REQUIRED.md). What each person needs to do: [W02_ACTIONS_BY_PERSON.md](W02_ACTIONS_BY_PERSON.md).
