# Architecture Decision Records

Each ADR records one significant decision: its context, the options considered, the decision, the reason, the trade-offs and the consequences. ADRs are **immutable once accepted**; a later change is a new ADR that supersedes the old one.

Status values: `Proposed` → `Accepted` / `Rejected` → (later) `Superseded by ADR-XXXX`.

ADR-0001 to ADR-0012 were **Accepted on 24 September 2026** (team and mentor approval, recorded in [DECISIONS.md](../DECISIONS.md)). ADR-0002, ADR-0009 and ADR-0012 carry a dated *Revision* section that records the approved implementation baseline; their original reasoning is kept.

| ADR | Decision | Evidence |
|---|---|---|
| [0001](ADR-0001-modular-monolith-python-backend.md) | Modular monolith, Python 3.12 + FastAPI backend | Machine audit; ML stack is Python |
| [0002](ADR-0002-frontend-react-vite.md) | React + JavaScript/JSX SPA (Vite) with Tailwind; Framer Motion (GSAP only for approved complex sequences); React Flow as an accessible secondary map *(revised 24 Sep 2026)* | Requirements; no SEO need; [INTERACTIVE_UX_FEASIBILITY_REPORT.md](../INTERACTIVE_UX_FEASIBILITY_REPORT.md) |
| [0003](ADR-0003-postgresql-single-datastore.md) | PostgreSQL + pgvector as the only datastore | [DATABASE_DECISION.md](../DATABASE_DECISION.md) |
| [0004](ADR-0004-knowledge-graph-in-postgres.md) | Knowledge graph as typed node/edge tables, not a graph database | Graph size estimate; traversal needs |
| [0005](ADR-0005-knowledge-versioning-and-releases.md) | Versioned objects + immutable knowledge releases | Report §17.2 |
| [0006](ADR-0006-situation-classifier.md) | Local multilingual embedding + logistic regression, TF-IDF fallback, confidence policy | Classifier experiment |
| [0007](ADR-0007-local-retrieval.md) | Dense-primary local retrieval (multilingual-e5-small, bge-m3 upgrade), graph-restricted; keyword only for exact references | Retrieval experiment |
| [0008](ADR-0008-explanation-strategy.md) | Reviewed plain-language text is the baseline; small local LLM is an optional, validated enhancement | Explanation experiment |
| [0009](ADR-0009-model-serving-and-isolation.md) | In-process classifier/retrieval; generative model in a separate, network-isolated container | Resource measurements |
| [0010](ADR-0010-admin-auth-sessions.md) | Server-side sessions + Argon2id for staff; no citizen accounts in P0 | Security spec |
| [0011](ADR-0011-content-authoring-bootstrap.md) | YAML draft import to unblock content work before the console exists | Critical path |
| [0012](ADR-0012-deployment-docker-compose.md) | Docker Compose on one VM; no Kubernetes | Team size, load |
| [0013](ADR-0013-advanced-visualization-layer.md) | Advanced Visualization Layer beside a lightweight core rendering baseline *(Proposed: approved by Swastik Singh (WS2 lead) on 5 Oct 2026; pending team confirmation at the next iteration review)* | [INTERACTIVE_UX_FEASIBILITY_REPORT.md](../INTERACTIVE_UX_FEASIBILITY_REPORT.md) §4.4, §13.4; [P-5](../proposals/W03_DECISIONS_REQUIRED.md) |
