# Week 2: what each person needs to do (5 Oct 2026)

Everything that could be done without these people is done, and the evidence is linked. What is left needs the named person: nobody may sign, review, approve or verify on someone else's behalf (MEP §15; DEC-020/021).

Roles are from MEP §3 (workstream leads).

- **How to record a sign-off:** in a PR, fill your row of the sign-off table in [W02_GATE_REVIEW.md](W02_GATE_REVIEW.md#sign-off) with your name, decision and date.
- **How to record a decision:** add a dated row to [DECISIONS.md](../DECISIONS.md) for the open item (O-6…O-9).

## Hardik Saini — WS6 (gate chair)

| # | Action | Time | Where |
|---|---|---|---|
| 1 | Run the laptop check and paste the RESULT block | 10 min | [ENVIRONMENT_VERIFICATION.md](../ENVIRONMENT_VERIFICATION.md), `deploy/scripts/verify-dev-env.ps1` |
| 2 | Decide how `main` is protected. Rulesets are not enforced on the current free private plan. Options: GitHub Team; a public repository; or an interim rule (follow REPOSITORY_CONVENTIONS §3 by convention, with CI as the only automatic check) | decision | [gate review addendum](W02_GATE_REVIEW.md#addendum--5-oct-2026-first-github-ci-run-and-repository-settings) |
| 3 | Decide how CODEOWNERS works. Either make members organisation members and create the six `ws*` teams, or list individual handles in `.github/CODEOWNERS` | decision | same |
| 4 | Review PR #1 (outside WS2) | 30–60 min | [PR #1](https://github.com/Nyayam/Nyayam/pull/1) |
| 5 | Sign Gate 1 when ≥ 5/6 laptops are verified (with WS5) | 5 min | sign-off table |

## Mohit — WS5 (infrastructure and security)

| # | Action | Time | Where |
|---|---|---|---|
| 1 | Run the laptop check | 10 min | as above |
| 2 | Approve or reject **P-1** (with WS4). The implementation is ready: branch `proposal/P-1-official-domains` | 15 min | [P-1](../proposals/W02_DECISIONS_REQUIRED.md#p-1--official-domain-allow-list-o-6--decision-required) |
| 3 | Approve or reject **P-2** (with WS2), and choose how `SUPERSEDES` is stored. The flags part is ready: branch `proposal/P-2-verify-flags` (migration 0002, 189 tests pass) | 30 min | [P-2](../proposals/W02_DECISIONS_REQUIRED.md#p-2--verify-flags-and-source-owned-edges-o-7--decision-required) |
| 4 | Review PR #1 (infra and security parts) | 30 min | PR #1 |
| 5 | Sign Gate 1 (with WS6) | 5 min | sign-off table |

## Vishal Baniwal — WS4 (legal knowledge)

| # | Action | Time | Where |
|---|---|---|---|
| 0 | **Accept the repository invitation**. The first one expired, so an admin must re-send it. Nothing below is possible without access. | 1 min | GitHub notification |
| 1 | Run the laptop check | 10 min | as above |
| 2 | Sign **Gate 2** (with WS2) after checking the four criteria. The evidence is in the gate review: examples validate; 39 negative fixtures and 14 graph defects rejected; tests pass; schemas current | 20 min | sign-off table |
| 3 | Review **V-01…V-10**: confirm each item, or reword it. For V-03 and V-09, search the eGazette, which is reachable; India Code is not | 2–4 h | [W02-09 research](../../content/research/W02-09_VERIFY_RESEARCH.md) (paste-ready `verify` issues are in it) |
| 4 | Decide **P-3** (the 1 Jan 2027 E-Commerce rule change) and inform the mentor. Option 1 needs no code. | decision | [P-3](../proposals/W02_DECISIONS_REQUIRED.md#p-3--e-commerce-amendment-rules-2026-o-8--decision-required-legal) |
| 5 | Approve or reject **P-1** (with WS5) | 15 min | P-1 |

A **second member** (not the author of the research) cross-checks V-07 against the image of the corrigendum.

## Harsh Pawar — WS3 (ML)

| # | Action | Time | Where |
|---|---|---|---|
| 0 | **Accept the repository invitation** (it expired; an admin must re-send it) | 1 min | GitHub notification |
| 1 | Run the laptop check | 10 min | as above |
| 2 | Assign dataset v2 author codes `A1`…`A6` and roles: ≥ 4 `train`, 2 `test`. The test authors must not read the training file. Write only codes and roles in `ml/dataset/v2/authors.csv`; names go in WS6's private sheet | 15 min | [v2 README](../../ml/dataset/v2/README.md), [writing guide](../../ml/dataset/V2_WRITING_GUIDE.md) |
| 3 | Agree the first 300-row milestone dates with the authors | 10 min | — |

## Veronica — WS1 (frontend)

| # | Action | Time | Where |
|---|---|---|---|
| 1 | Run the laptop check | 10 min | as above |
| 2 | Review PR #1 (frontend: tokens, motion module, CSP tests) | 30 min | PR #1 |

## Swastik Singh — WS2 (backend)

| # | Action | Time | Where |
|---|---|---|---|
| 1 | Sign **Gate 2** for WS2, if satisfied with the evidence. This is your own decision; it is not recorded for you. | 5 min | sign-off table |
| 2 | Give WS2's position on **P-2** | decision | P-2 |
| 3 | Re-send the two expired invitations (repository admin) | 2 min | Settings → Collaborators |
| 4 | Once WS3 assigns you a code: write your share of dataset v2 rows, then run `python ml/dataset/tools/check_v2.py` | ongoing | v2 README |

## Every member

Write your own dataset v2 rows once you have an author code. Nobody writes on someone else's behalf, and nothing comes from the internet, real complaints or AI tools.

## Mentor

| # | Question | Prepared material |
|---|---|---|
| 1 | **P-4:** does option 0 meet "own machine learning based on local data"? Option 0 is a team-trained classifier on a local pre-trained encoder, plus a TF-IDF model trained from scratch, with no hosted AI. The team's clarification of 4 Oct 2026 matches it. | [P-4 and its status](../proposals/W02_DECISIONS_REQUIRED.md#status--5-oct-2026) |
| 2 | **P-3:** informed of WS4's choice for the 2027 rule change | P-3 |
| 3 | *(Only if the team asks)* A recorded exception letting W03-01 start before Gate 1 is signed. See the conditions below. | — |

### If a gate exception is requested

MEP §15 makes gates hard stops. A recorded exception would need to say:
- **Who approves it:** the mentor, with WS6.
- **What it covers:** W03-01 only, the repository layer, which depends only on W02-04.
- **Conditions:** branch from `w02-foundation` (or from `main` after PR #1 merges); CI green on every PR; nothing deployed or integrated (Gate 1 blocks "integration work, staging").
- **When it ends:** when Gate 1 is signed.

It must be recorded in DECISIONS.md before any W03-01 commit.

## Addendum — 19 Nov 2026

From 19 Nov 2026 the WS2 lead works on the project alone ([DECISIONS.md](../DECISIONS.md), change log).
- **Decided by the lead:** P-1…P-4 (DEC-058…DEC-061). The rows above that ask others to approve them no longer apply.
- **Gates:** unchanged. The sign-off rows above still stand, because the gates keep their named sign-offs.
