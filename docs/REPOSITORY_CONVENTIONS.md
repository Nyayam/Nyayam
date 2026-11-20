# Repository conventions

Operational rules for the Nyayam repository ([NYAYAM_MASTER_EXECUTION_PLAN.md](NYAYAM_MASTER_EXECUTION_PLAN.md) §21; DEC-054). Created in W01-03.

## 1. Branches (trunk-based)

- `main` is the only long-lived branch. It must always build and pass CI.
- Work happens on short-lived branches (≤ 3 working days) named `ws<n>/<task-id>-<slug>`, e.g. `ws2/W02-05-yaml-validator` or `ws4/W01-08-source-register`.
- Incomplete features merge behind a feature flag, never as long-lived branches.
- **Bootstrap exception (Week 1 only):** the initial commits were made directly on `main` because no hosting platform or reviewers were configured yet. From the moment hosting exists, everything goes through PRs.

## 2. Commits

- Imperative subject ≤ 72 characters, prefixed with a type and task ID where applicable: `feat(W03-07): …`, `fix: …`, `docs(W01-02): …`, `chore: …`, `test: …`, `content(W03-06): …`.
- Line endings are normalised to LF by `.gitattributes`; do not change it.
- Never commit secrets, `.env` files, model weights (`*.gguf`, `*.safetensors`, `*.bin`) or the WhatsApp export (it contains personal phone numbers).

## 3. Branch protection (apply when hosting exists; decision register item O-2)

For `main`:

| Setting | Value |
|---|---|
| Require a pull request before merging | on |
| Required approvals | 1 (2 via CODEOWNERS for `journey/`, `knowledge/`, `auth/`, `audit/`, `explain/`, `content/`) |
| Require review from code owners | on |
| Dismiss stale approvals on new commits | on |
| Require status checks to pass | CI jobs in `.github/workflows/ci.yml` (W02-02): `backend` (ruff, mypy, lint-imports, pytest incl. PostgreSQL, `ks validate`, schema check), `frontend` (eslint, vitest, build, bundle budget, playwright), `security` (gitleaks history, pip-audit, npm audit), `compose` (default profile boots; offline smoke T-OFF-01) |
| Require branches to be up to date before merging | on |
| Require linear history | on (squash or rebase merge) |
| Allow force pushes / deletions | off |

**Status on 24 Sep 2026:** not applied, because no hosting platform has been chosen yet. Tracked as a blocked sub-item of W01-03.

**Status on 5 Oct 2026:** hosting exists (`Nyayam/Nyayam` on GitHub), but this protection still cannot be enforced. The organisation is on the free plan, and GitHub does not enforce rulesets on its private repositories without GitHub Team. CODEOWNERS teams do not exist yet. Until WS6 decides, these rules are followed by convention, and CI is the only automatic check. See the [gate review addendum](status/W02_GATE_REVIEW.md#addendum--5-oct-2026-first-github-ci-run-and-repository-settings).

## 4. Pull requests

- Use `.github/pull_request_template.md`.
- Review turnaround: within one working day.
- Interface changes (API, knowledge schema, ML service interfaces, motion classes) need a **spec PR first**. New architecture needs an ADR plus a `DEC-` entry in [DECISIONS.md](DECISIONS.md).

## 5. Issues and labels

Each board task (MEP §26) becomes one issue, titled `<Task ID> <task>`, e.g. `W02-05 YAML format + ks validate`.

| Label | Meaning |
|---|---|
| `ws1` … `ws6` | Owning workstream |
| `P0` `P1` `P2` `P3` | Backlog priority |
| `gate` | A gate review (G0–G9) |
| `verify` | A legal fact that must be confirmed from an official source |
| `content` | Legal knowledge work (`content/`) |
| `blocked` | Cannot proceed; the issue says on what |
| `a11y` | Accessibility |
| `local-only` | Anything touching runtime network access or model loading |
| `decision` | Needs a `DEC-` entry or an ADR |

The board seed is [board/execution-board-seed.csv](board/execution-board-seed.csv): 137 tasks, importable into a project board.

## 6. Definition of Ready and Definition of Done

See [qa/DEFINITION_OF_READY.md](qa/DEFINITION_OF_READY.md) and [qa/DEFINITION_OF_DONE.md](qa/DEFINITION_OF_DONE.md).
