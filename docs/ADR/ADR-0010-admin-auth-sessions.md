# ADR-0010: Server-side sessions with Argon2id for staff; no citizen accounts in P0

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24

## Context

Only content staff (editor, reviewer, admin) must log in in the MVP. Citizens must be able to use every core feature without an account (report §18.2, NFR Privacy). Saved journeys with accounts are extended scope (FR18).

## Options considered

| Option | For | Against |
|---|---|---|
| **A. Server-side sessions (opaque cookie, session row in PostgreSQL)** | Instant revocation (logout, role change, lockout); no token-handling code in the SPA; simple CSRF story with `SameSite=Strict` + token | One DB lookup per admin request (trivial at this scale) |
| B. JWT access + refresh tokens | Stateless | Revocation needs a deny-list anyway; tokens in JS storage are XSS-exposed; more code to get right |
| C. External identity provider (Keycloak, Auth0, university SSO) | Offloads password handling | Extra service or external dependency; Auth0 is a third-party service; SSO availability unknown |

## Decision

**Option A** for staff, with Argon2id password hashes, session rotation on login, idle and absolute timeouts, lockout, and CSRF tokens. Citizens get only an anonymous journey cookie. Citizen accounts (P2) will reuse the same mechanism with a separate role.

## Reason

Few users, one application, one database: sessions are the simplest correct design, and revocation matters because a compromised reviewer account could publish legal content.

## Trade-offs

No SSO; passwords are the team's responsibility (mitigated by Argon2id, lockout, and TOTP for reviewers as P1).

## Consequences

`app.staff_session` table; the SPA never sees a bearer token; all admin fetches use `credentials: 'include'` and send the CSRF header.
