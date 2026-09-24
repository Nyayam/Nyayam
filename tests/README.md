# tests/

Owner: WS6. Cross-module end-to-end tests: Playwright against the full stack, per life event, plus the fallback, CSP and offline-profile scenarios.

Unit and integration tests live next to their code (`backend/tests/`, `frontend/src/**/*.test.jsx`, `frontend/e2e/` for the frontend-only smoke).

| Path | Contents | Starts |
|---|---|---|
| `e2e/` | Full-stack E2E (T-FB, T-UX, T-OFF-01/04, CSP-violation check) | W05-10 harness; W07-04 slice |
