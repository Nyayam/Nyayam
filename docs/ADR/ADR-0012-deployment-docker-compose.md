# ADR-0012: Docker Compose on a single VM; no Kubernetes

- **Status:** Proposed
- **Date:** 2026-09-24

## Context

Report §21 suggests containerised services on a cloud or university server. Expected load: a demo and usability sessions (tens of concurrent users). Components: reverse proxy, API, frontend static files, PostgreSQL + pgvector, optional LLM explainer.

## Options considered

| Option | For | Against |
|---|---|---|
| **A. Docker Compose on one VM** | Same file for laptops and staging; one command to deploy; easy to reason about | Single point of failure (acceptable for a capstone) |
| B. Kubernetes (k3s / managed) | Scaling, self-healing | Significant learning and operations cost for no requirement we have |
| C. PaaS (Render, Railway, etc.) | Little ops | The LLM worker needs several GB RAM; costs; DB extension support varies; data leaves team control |
| D. Bare-metal processes (systemd) | No containers | Environment drift between laptops and server |

## Decision

**Option A.** Minimum staging/demo VM: 4 vCPU, 8 GB RAM without the LLM explainer; **16 GB RAM recommended** if the LLM explainer is enabled (4B-class Q4 model ≈ 3 GB plus the API with embedding models ≈ 1–3 GB plus PostgreSQL). No GPU is assumed.

## Reason

It is the smallest thing that meets every requirement and it keeps development and deployment identical.

## Trade-offs

No automatic failover; mitigated by backups, a documented restore, and the fact that the demo can also run on a team laptop from the same Compose file.

## Consequences

- `deploy/compose.yaml` with profiles: default (proxy, api, db) and `explainer`.
- Images pinned by digest; `.env` for secrets; health checks on every service.
- **Open question for the mentor:** is a university server available, and with how much RAM? This decides whether the LLM explainer can be enabled in the final demo.
