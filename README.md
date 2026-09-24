# KanoonSetu — India's Legal Awareness & Action Platform

B.Tech Final Year Capstone (two-semester combined, about five months). Team: section K4C0204.

A citizen describes a real-life legal problem. KanoonSetu identifies the situation and connects it to **reviewed, versioned legal knowledge**. It then presents an interactive, source-cited journey: rights, duties, documents, authorities, time limits and next steps.

**Situation → Understand → Connect → Navigate → Act → Explain.**

KanoonSetu is **not** a chatbot, not legal advice and not an e-learning platform.

## Non-negotiables (see [docs/DECISIONS.md](docs/DECISIONS.md) §1)

- **Deterministic legal routing.** The journey engine alone decides the route. `backend/app/journey` never imports `classify`, `retrieval`, `explain` or ML libraries; this is enforced by import-linter.
- **Reviewed legal knowledge is the source of truth.** Only published content in the active release reaches citizens.
- **Local-only runtime.** No hosted AI, inference or embedding API. Models load from verified local files (SHA-256), with no runtime downloads, and the runtime works offline.
- **No TypeScript.** The frontend is React + JavaScript/JSX + Vite + Tailwind.
- **Strict CSP, unchanged.** No third-party assets, fonts, CDNs or analytics.

## Repository layout

| Path | Contents | Owner |
|---|---|---|
| `backend/` | FastAPI modular monolith (`app/` package: `api`, `clarify`, `journey`, `knowledge`, `classify`, `retrieval`, `explain`, `auth`, `audit`, `privacy`) | WS2 (+WS3, WS5) |
| `frontend/` | React + JSX + Vite + Tailwind citizen app and admin console | WS1 |
| `content/` | Legal source register and (from Week 2) validated YAML knowledge drafts | WS4 |
| `ml/` | Classifier datasets, evaluation scripts, feasibility prototypes, model registry | WS3 |
| `deploy/` | Docker Compose (from Week 2), environment verification scripts | WS5 |
| `tests/` | Cross-module end-to-end tests (from Week 7) | WS6 |
| `docs/` | Execution plan, decisions, specifications, ADRs, evidence, QA process | WS6 + all |

## Start here

1. [docs/KANOONSETU_MASTER_EXECUTION_PLAN.md](docs/KANOONSETU_MASTER_EXECUTION_PLAN.md): the roadmap. §26 is the task board.
2. [docs/DECISIONS.md](docs/DECISIONS.md): approved decisions and constraints.
3. [docs/REPOSITORY_CONVENTIONS.md](docs/REPOSITORY_CONVENTIONS.md): branches, PRs, labels, review rules.
4. [docs/qa/](docs/qa/README.md): test plan execution, Definition of Ready and Definition of Done.

The approved capstone report (`KanoonSetu_Capstone_Report.md/.pdf/.docx`) is kept at the repository root and is **not edited**.

## Development quick start

Requirements: Windows 11 with WSL2 and Docker Desktop (verify with `deploy/scripts/verify-dev-env.ps1`), Python 3.12 with [uv](https://docs.astral.sh/uv/), and Node 22.

```bash
# Backend
cd backend
uv sync
uv run pytest
uv run ruff check . && uv run mypy app && uv run lint-imports
uv run uvicorn app.main:app --reload     # http://127.0.0.1:8000/healthz

# Frontend
cd frontend
npm ci
npm run lint && npm test && npm run build
npx playwright test                       # uses the installed Chrome
npm run dev                               # http://127.0.0.1:5173
```

## Status

Week 1 (production foundation) is under way. See [docs/status/W01_STATUS.md](docs/status/W01_STATUS.md).
