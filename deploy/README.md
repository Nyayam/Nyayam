# deploy/

Owner: WS5.

| Path | Contents | Status |
|---|---|---|
| `scripts/verify-dev-env.ps1` | Laptop verification for Windows, WSL2, Docker Desktop, the daemon, a test container and pgvector (W01-04) | Available |
| `compose.yaml` | Docker Compose with profiles `default`, `explainer`, `offline` (all networks internal) | **Week 2 (W02-01)**, not yet created |

Rules: runtime containers get **no outbound internet** (DEC-051); images are pinned by digest; model weights are mounted read-only from verified local files (DEC-031).
