# Gate 1 + Gate 2 review (W02-12)

| | |
|---|---|
| Date | 25 Sep 2026 |
| Chair (MEP §15) | WS6 (Hardik Saini). This record was prepared by the implementation agent for WS6; the sign-off rows below are for the named workstreams. |
| Commit reviewed | `258254d` on branch `w02-foundation` (not yet merged to `main`; see "Git" below) |
| Criteria | MEP §15, rows G1 and G2 |

## Gate 1 — Production skeleton healthy: **BLOCKED** (2 of 4 criteria met)

| Criterion (MEP §15) | Result | Evidence |
|---|---|---|
| Clean checkout → `docker compose up` works on **≥ 5/6 laptops** (fallback documented for any other) | **NOT MET: 1/6** | This laptop: a fresh `git clone` of `258254d` with no `.env` and a new volume came up in 41 s; migration `0001` applied; all services healthy. The other five members have not run `deploy/scripts/verify-dev-env.ps1` ([ENVIRONMENT_VERIFICATION.md](../ENVIRONMENT_VERIFICATION.md), W01-04 carry-over). |
| CI green | **NOT MET: not yet run on GitHub** | `.github/workflows/ci.yml` (jobs backend, frontend, security, compose) passes actionlint and shellcheck, and every command it runs passes locally (below). It has never run on GitHub: the branch has not been pushed, and pushing needs the team's go-ahead (REPOSITORY_CONVENTIONS §1: changes go through PRs once hosting exists). |
| `/healthz` and `/readyz` green | **MET** | Clean clone: `/healthz` → `{"status":"ok"}` via the proxy; `/readyz` → `{"status":"ready","checks":{"database":true}}`. An unreachable database gives 503 with no internal detail (test). |
| **Offline profile boots** (T-OFF-01 skeleton) | **MET** | Clean clone, `deploy/scripts/offline-smoke.sh`: 4/4 networks internal; egress blocked from api, db and proxy; in-network runner 9/9; RESULT PASS. The negative control fails as it should ([W02-07 evidence](../evidence/local-only-runtime/W02-07-T-OFF-01-skeleton.md)). |

**To pass:**
1. Five more laptops run the verification script. Anyone who cannot uses the MEP §20.3 fallback, and that fallback is recorded.
2. The team approves pushing `w02-foundation` and opening the PR. CI then has to go green on GitHub.

Nothing else is outstanding for Gate 1. What it blocks (integration work, staging) does not start until it passes.

## Gate 2 — Knowledge schema and validator stable: **PASS** on all criteria (sign-off pending)

| Criterion (MEP §15) | Result | Evidence |
|---|---|---|
| All KNOWLEDGE_MODEL examples validate | **MET** | The §2.3 question, the §2.4 Condition and the §9 object are read **from the document itself** by `test_knowledge_model.py` and validate (T-KG-01) |
| Every negative fixture rejected | **MET** | 39 negative YAML fixtures (37 object/passage/YAML + 2 golden-schema), each rejected with the rule and field its header names. 14 graph defects each fire exactly their rule (REF, G1 ×2, G2, G3, G4, G5 ×2, G6 ×3, G7, G8, G9). 3 golden-journey cross-check fixtures (GJ) |
| T-KG-01 / T-KG-03 pass | **MET** | Backend suite 183 passed. Every rule G1–G9 has a positive and a negative case. Database side (W02-04): T-KG-02 over all 792 type×relationship×type combinations, T-KG-04, T-KG-05, lifecycle transitions and the migration round trip, against PostgreSQL 17 + pgvector |
| JSON Schema published for editors | **MET** | `content/schema/knowledge-objects.schema.json`, `passages.schema.json`, `golden-journey.schema.json`; `ks schema --check` fails CI when they drift; the valid fixture passes the editor schema |

**Effect:** YAML drafting (W03-06) may start once WS2 and WS4 sign below. Unresolved legal facts still go in only as `verify:` items (W02-09 record).

## Checks run for this review (25 Sep 2026, commit `258254d`)

| Check | Result |
|---|---|
| Backend: ruff, ruff format, mypy strict (22 files), import-linter (3 contracts kept) | Pass |
| Backend: pytest with `KS_REQUIRE_INTEGRATION=1` against PostgreSQL | 183 passed (19 on PostgreSQL) |
| `ks validate ../content`, `ks schema --check` | Pass (no drafts yet: 0 files) |
| Dataset v2 checker: unit tests; progress check | 11 passed; 0 errors (0 rows) |
| Frontend: eslint; vitest (unit, policy, motion lint, tokens) | Clean; 63 passed |
| Frontend: build + bundle report | Initial JS **78.7 KB br / 90** (was 69.3; Motion core +9.4) |
| Frontend: Playwright under the production CSP (desktop + 360 px) | 17 passed, 1 skipped by design; 0 CSP violations; no foreign requests |
| Security: gitleaks over all commits; pip-audit (392 locked requirements); npm audit | No leaks; 0 known vulnerabilities; 0 vulnerabilities |
| Clean-checkout Compose; offline smoke | Pass; PASS (9/9) |

## Sign-off

| Gate | Workstreams (MEP §15) | Name | Decision | Date |
|---|---|---|---|---|
| G1 | WS5 + WS6 | | BLOCKED (see above) | |
| G2 | WS2 + WS4 | | PASS | |

## Findings raised for the team (not silently changed)

| # | Finding | Proposed action | Owner |
|---|---|---|---|
| F-1 | The official-domain allow-list (SECURITY_SPECIFICATION §11) lacks **consumeraffairs.gov.in** (issuer of 7 of the 9 registered consumer sources) and **edaakhil.nic.in** (complaint filing portal). `ks validate` enforces the list as written, so a `plain_summary` naming them is rejected. | Spec PR to add both (and any state domains through an ADR). The code constant `OFFICIAL_DOMAINS` changes in the same PR. | WS5 + WS4 |
| F-2 | DATABASE_SCHEMA has **no column for `verify:` flags** (MEP §9.1). Also, **Source-owned edges** (`SUPERSEDES`) cannot be stored, because `relation.owner` references `knowledge_object` and Sources live in `knowledge.source`. | Spec PR before W03-02 (`ks import`). Proposal: `knowledge_object.verify text[]` with CHECK (not published with open items), and `SUPERSEDES` held in `source_version.amended_by` or a small `source_relation` table. Migration `0002`. | WS5 + WS2 |
| F-3 | E-Commerce (Amendment) Rules 2026 take effect **1 Jan 2027**, mid-project, changing rules 4(5) and 4(7) (W02-09 V-02). | Decide how content handles the change (`valid_from`/`valid_to` versions, or a release switch on 1 Jan 2027). | WS4 + mentor |
| F-4 | Bundle headroom is 11.3 KB for all Week 3–5 citizen code. | Route-split from W03-10; keep React Flow/GSAP lazy; watch the CI bundle report. | WS1 |
| F-5 | `llama-server` warns that no API key is set. It is reachable only from the API on an internal network. | Set an API key from `.env` when the explainer adapter is built (W07-06). | WS3 + WS5 |

## Addendum — 25 Sep 2026: re-verification at `1592f07`

Re-run from a fresh clone after the rename to Nyayam and the remediation pass. The criteria and results above stand; the evidence was refreshed.

**Gate 1: BLOCKED.** Locally controllable criteria all pass again:
- clean-checkout boot in 36 s;
- `/healthz` and `/readyz`;
- offline profile PASS 9/9;
- architecture contracts (3 kept);
- CSP: 0 violations across 17 browser tests;
- no runtime outbound network.

Remaining blockers (not in the implementation's control):
1. Five laptops unverified (1/6).
2. CI has not run on GitHub: the branch awaits the team's go-ahead to push and open a PR.

**Gate 2: PASS — SIGN-OFF PENDING.** All four criteria re-verified:
- KNOWLEDGE_MODEL examples validate;
- 39 negative fixtures and 14 graph defects rejected with their rule;
- 137 knowledge tests and 19 database tests pass;
- editor schemas are current.

WS2 and WS4 have not signed yet. No sign-off is recorded on their behalf.

## Addendum — 5 Oct 2026: first GitHub CI run and repository settings

The branch was pushed and [PR #1](https://github.com/Nyayam/Nyayam/pull/1) was opened on 4 Oct 2026. Both gates keep their status. Nothing below is a sign-off.

**CI on GitHub: green.** Run [37224107444](https://github.com/Nyayam/Nyayam/actions/runs/37224107444) (`pull_request`, head `6ed1220`) passed all 4 jobs in 2 min 53 s:

| Job | Duration | Evidence |
|---|---|---|
| backend | 52 s | ruff, mypy, import contracts, `183 passed` with PostgreSQL, `ks validate`, schemas current, dataset v2 checks |
| frontend | 41 s | Vitest 64/64; Playwright under the production CSP; initial JS 78.8 KB br of 90 |
| security | 27 s | gitleaks history, pip-audit, npm audit |
| compose | 1 min 17 s | default profile boots; offline profile T-OFF-01 skeleton |

The Gate 1 criterion "CI green" is met for the PR. W02-02's acceptance "CI green on `main`" is met only after PR #1 is merged with the reviews REPOSITORY_CONVENTIONS §4 requires.

**Gate 1: still BLOCKED.**
- Laptop verification is still 1/6 (needs ≥ 5/6, MEP §15).
- WS5 and WS6 have not signed.

**Gate 2: still PASS — SIGN-OFF PENDING.** WS2 and WS4 have not signed.

**Repository settings found on 5 Oct 2026** (W01-03 sub-item, O-2):

| Item | Finding | Owner |
|---|---|---|
| Hosting | The organisation is `Nyayam`, and the repository moved to `Nyayam/Nyayam`. The old URL redirects. | — |
| Branch protection | Not configured. The repository settings state that rulesets "won't be enforced on this private repository until you upgrade this organization account to GitHub Team". The protection in REPOSITORY_CONVENTIONS §3 cannot be enforced on the current plan. | WS6 decides: GitHub Team (paid, or an education offer if the team qualifies), a public repository, or a recorded interim rule (§3 followed by convention, with CI as the only automatic check) |
| CODEOWNERS | It names `@kanoonsetu/ws*` teams. The organisation has 0 teams, and members are outside collaborators, who cannot be in organisation teams. **CODEOWNERS requests no reviewers today.** | WS6: either make members organisation members and create the six teams, or list individual handles |
| Access | Two members' repository invitations expired before they were accepted (the WS3 and WS4 leads). Without access they cannot review, sign or approve anything recorded here. | Repository admin re-sends; the member accepts |
