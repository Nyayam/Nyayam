# deploy/

Owner: WS5. Decisions: [ADR-0012](../docs/adr/ADR-0012-deployment-docker-compose.md) (and its revision), DEC-050…DEC-053, baseline §12A.

| Path | Contents |
|---|---|
| `compose.yaml` | Docker Compose: profiles `default` (db, api, proxy), `explainer` (+ optional llama.cpp), `offline` (every network internal + in-network test runner) |
| `.env.example` | Variables to copy into `deploy/.env` (gitignored). Passwords are generated locally and never committed. |
| `db/init/10-app-role.sh` | First-start database init: creates the least-privilege `nyayam_app` login |
| `proxy/Dockerfile`, `proxy/Caddyfile` | Builds the citizen frontend and serves it with Caddy, which also reverse-proxies `/api/*` and `/healthz`. It sends the production CSP (kept equal to `frontend/vite.config.js` by a policy test). |
| `offline/offline_smoke.py` | T-OFF-01 skeleton check, run by the `offline-runner` service (W02-07) |
| `scripts/offline-smoke.sh` | Runs the offline profile end to end and records the result (W02-07) |
| `scripts/verify-dev-env.ps1` | Laptop verification (W01-04) |

## Start from a clean checkout

```sh
cd deploy
cp .env.example .env          # then replace both passwords, e.g. python -c "import secrets; print(secrets.token_urlsafe(32))"
docker compose up -d --build --wait
curl http://127.0.0.1:8080/healthz          # {"status":"ok"}
docker compose exec api python -c "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8000/readyz').read().decode())"
```

`/readyz` is reachable only inside the Compose networks (the proxy does not route it).

Optional explainer (off by default; P1): put the verified GGUF at `models/qwen3-1.7b-q4km/Qwen3-1.7B-Q4_K_M.gguf` (SHA-256 in [ml/MODEL_REGISTRY.md](../ml/MODEL_REGISTRY.md)), then run `docker compose --profile explainer up -d --wait`.

## Rules

- **No outbound internet for runtime containers** (DEC-051, L2). `data`, `app` and `explainer` are `internal: true` networks. Only the proxy joins `edge`, which exists to publish the port on `127.0.0.1`; the offline profile makes `edge` internal too.
- **Images pinned by digest**, including Dockerfile base images (tested in `backend/tests/test_deploy_policy.py`).
- **Model weights** are mounted read-only from verified local files. Nothing is downloaded at start-up (DEC-031, L3).
- **Hardening:** containers run as non-root with `cap_drop: [ALL]`, `no-new-privileges` and read-only root filesystems. (The Caddy binary's file capability is removed, because port 8080 does not need it.) Full hardening is W11.
- **TLS** is added with the staging VM (W05-06, DEC-052). Inside Compose, traffic is plain HTTP on internal networks.
