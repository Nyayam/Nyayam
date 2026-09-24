# Development environment verification (W01-04)

| | |
|---|---|
| Task | W01-04: verify Docker Desktop + WSL2 on all six laptops; document fixes and fallback (MEP §26; backlog E0-5) |
| Method | Each member runs `powershell -ExecutionPolicy Bypass -File deploy\scripts\verify-dev-env.ps1 -Member "<name>"` and pastes the RESULT block below in a PR |
| What it checks | Windows version; CPU and RAM; WSL default version 2; Docker CLI; Docker daemon (WSL2 backend); running a container (`hello-world`); a `pgvector/pgvector:pg17` container with `CREATE EXTENSION vector` and a vector-distance query |
| Rule | A laptop is **VERIFIED** only with a pasted RESULT block showing every check as PASS. No other evidence counts. |

## Status

| # | Member (laptop) | Status | Evidence | Blocker | Fix performed | Fallback if blocked |
|---|---|---|---|---|---|---|
| 1 | Swastik Singh | **VERIFIED** (24 Sep 2026 21:36) | RESULT block below | — (the Docker daemon was stopped at first; started Docker Desktop, then all checks passed) | Started Docker Desktop (per-user install at `%LOCALAPPDATA%\Programs\DockerDesktop`) | — |
| 2 | Hardik Saini | **NOT VERIFIED** — no evidence yet | — | Script not yet run | — | MEP §20.3 |
| 3 | Veronica | **NOT VERIFIED** — no evidence yet | — | Script not yet run | — | MEP §20.3 |
| 4 | Vishal Baniwal | **NOT VERIFIED** — no evidence yet | — | Script not yet run | — | MEP §20.3 |
| 5 | Mohit | **NOT VERIFIED** — no evidence yet | — | Script not yet run | — | MEP §20.3 |
| 6 | Harsh Pawar | **NOT VERIFIED** — no evidence yet | — | Script not yet run | — | MEP §20.3 |

**Result: 1 of 6 verified.** Gate 1 needs Compose working on ≥ 5 of 6 laptops, with a documented fallback for any other (MEP §15).

## Approved fallback (MEP §20.3 — no architecture change)

If Docker Desktop or WSL2 cannot run on a laptop:
1. Try the standard fixes first: enable virtualisation in BIOS/UEFI; `wsl --install` then `wsl --update`; set WSL default version 2; enable Docker Desktop's WSL2 backend; restart.
2. If still blocked, the member either:
   - develops against a teammate's Compose host on the LAN (database and API), keeping the frontend and tests local; or
   - uses a native PostgreSQL 17 + pgvector installation matching the pinned image version.
3. CI (Docker-based) remains the reference environment. Code that passes only on a native setup is not done.

## Evidence

### 1. Swastik Singh — 24 Sep 2026

```
===== KANOONSETU W01-04 RESULT =====
Member:  Swastik Singh
Date:    2026-09-24 21:36
Windows        PASS - Microsoft Windows 11 Home Single Language 10.0.26200
Hardware       PASS - 24 logical CPUs, 31.7 GB RAM
WSL2           PASS - default version 2
Docker CLI     PASS - 29.6.2
Docker daemon  PASS - server 29.6.2; Docker Desktop, kernel 6.18.33.2-microsoft-standard-WSL2
Run container  PASS - hello-world ran
pgvector       PASS - PostgreSQL 17.11 (Debian 17.11-1.pgdg12+2), pgvector 0.8.6, distance query OK
Overall: VERIFIED
====================================
```

Additional notes:
- WSL distributions present: `docker-desktop` (running) and `Ubuntu` (stopped), both version 2.
- Docker Desktop is allotted 24 CPUs and 15.5 GiB of memory.
- Pinned image seen: `pgvector/pgvector@sha256:cf134a767f474095eeba57e0117be8e568e011a63f33fbf252f14c9b760f8e6f`. Compose pins by digest in W02-01.

### 2–6. Other members

*Paste each RESULT block here via a PR.*
