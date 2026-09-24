# T-OFF-01 (skeleton level) — W02-07 evidence

| | |
|---|---|
| Date | 24 Sep 2026 (UTC timestamp in the output) |
| Machine | Swastik Singh's laptop: Windows 11, Docker Desktop 29.6.2 (WSL2 backend) |
| Commit under test | `0c9a245` (W02-01 Compose) plus the W02-07 runner and script |
| Command | `bash deploy/scripts/offline-smoke.sh` from the repository root |
| Scope | **Skeleton only:** API liveness and readiness (database), proxy + frontend + CSP, and network isolation. The full T-OFF-01 (citizen journey end to end with the network blocked) grows with the slice (W06-08, Gate 4). |

## What the script does

1. Starts `db`, `api` and `proxy` as a separate Compose project (`kanoonsetu-offline`) with `KS_EDGE_INTERNAL=true`, so **every** network is `internal: true`.
2. Reads each network's `Internal` flag back from Docker.
3. Tries to reach the internet from inside `api`, `db` and `proxy`.
4. Runs `offline-runner`, a digest-pinned Python container on the same internal networks, which executes `deploy/offline/offline_smoke.py`: API `/healthz` and `/readyz`, proxy `/` with the exact production CSP, proxy `/healthz`, and four egress probes (DNS and TCP).
5. Removes the project and its volume.

## Output (exact; Compose progress lines removed)

```text
== T-OFF-01 skeleton, 2026-09-24T18:01:30Z, docker 29.6.2
== git 0c9a245
== networks (every one must be internal)
PASS  network kanoonsetu-offline_app internal=true
PASS  network kanoonsetu-offline_data internal=true
PASS  network kanoonsetu-offline_edge internal=true
PASS  network kanoonsetu-offline_explainer internal=true
== egress from each runtime container (every attempt must fail)
PASS  api: TCP 1.1.1.1:443 blocked
PASS  db: DNS blocked
PASS  proxy: HTTP 1.1.1.1 blocked
== in-network runner
PASS  api /healthz  [{"status":"ok"}]
PASS  api /readyz  [{"status":"ready","checks":{"database":true}}]
PASS  proxy / serves the frontend  [status=200]
PASS  proxy / sends the production CSP  [default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none]
PASS  proxy /healthz reaches the API  [{"status":"ok"}]
PASS  egress blocked: DNS example.org  [gaierror]
PASS  egress blocked: DNS huggingface.co  [gaierror]
PASS  egress blocked: TCP 1.1.1.1:443  [OSError]
PASS  egress blocked: TCP 8.8.8.8:53  [OSError]
T-OFF-01 (skeleton): PASS (9/9)
PASS  offline-runner
== RESULT: PASS
```

## Negative control (the test can fail)

The same runner was started against the **default** profile, where `edge` is *not* internal (it exists to publish the port on 127.0.0.1). The runner joins `edge`, so it must detect egress:

```text
PASS  api /healthz  [{"status":"ok"}]
PASS  api /readyz  [{"status":"ready","checks":{"database":true}}]
PASS  proxy / serves the frontend  [status=200]
PASS  proxy / sends the production CSP  [...]
PASS  proxy /healthz reaches the API  [{"status":"ok"}]
FAIL  egress blocked: DNS example.org  [REACHABLE - architecture defect (baseline §12A.1 rule 7)]
FAIL  egress blocked: DNS huggingface.co  [REACHABLE - architecture defect (baseline §12A.1 rule 7)]
FAIL  egress blocked: TCP 1.1.1.1:443  [REACHABLE - architecture defect (baseline §12A.1 rule 7)]
FAIL  egress blocked: TCP 8.8.8.8:53  [REACHABLE - architecture defect (baseline §12A.1 rule 7)]
T-OFF-01 (skeleton): FAIL (5/9)
runner exit: 1
```

In the default profile, `api`, `db` and `explainer` are still on internal-only networks and cannot reach the internet. This was checked separately while testing W02-01: from `api`, DNS for example.org failed with `gaierror` and TCP to 1.1.1.1:443 failed with `OSError`; `db` could not resolve DNS; from `explainer`, `curl https://huggingface.co` failed. Only the proxy has an internet-facing network in the default profile.

## Limits

- This covers the container network level (L2), which §12A.3 had left unverified. It does not yet exercise ML models: the API has none until W03-07/W03-08, and T-OFF-02/03 arrive with the model loader.
- It was run on one laptop. CI runs the same script on every push to `main` (W02-02).
