# Nyayam — Security Specification

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Owner | Database / infrastructure / security (primary), Backend (supporting) |
| Scope | MVP (P0) plus the extended features that change the threat model (P1 accounts) |
| Related | [API_SPECIFICATION.md](API_SPECIFICATION.md), [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [ADR-0009](ADR/ADR-0009-model-serving-and-isolation.md), [ADR-0010](ADR/ADR-0010-admin-auth-sessions.md) |

> Nyayam is a student capstone prototype. This specification lists the controls the team will implement and test. **It does not claim compliance with any law or standard, nor any certification.** The OWASP Top 10 and ASVS are used as checklists; the Digital Personal Data Protection Act, 2023 is used as a source of *principles* (purpose limitation, data minimisation, consent, erasure), as the report states (§18.2).

---

## 1. Assets and what could go wrong

| Asset | Why it matters | Worst realistic harm |
|---|---|---|
| Published legal knowledge | Citizens act on it | A wrong step, authority, deadline or amount is shown as if reviewed |
| Publishing rights (reviewer/admin accounts) | Control what citizens see | Unauthorised or single-person publishing of wrong content |
| Citizen situation text | May contain personal and sensitive details (fraud losses, police matters, employment disputes) | Exposure or re-identification of a person's legal problem |
| Explanation model and prompts | Produce citizen-visible text | Prompt injection making the model show attacker text; fabricated legal claims |
| Audit log | Proves who changed what | Tampering hides a bad publish |
| Infrastructure secrets | DB passwords, session keys | Full compromise |

## 2. Threat model (STRIDE summary)

| Threat | Example in Nyayam | Primary controls (sections) |
|---|---|---|
| Spoofing | Someone logs in as a reviewer | §4, §5 |
| Tampering | Editing published content directly in the DB; altering a source file | §5, §10, §11 |
| Repudiation | "I did not publish that" | §10 |
| Information disclosure | Situation text in logs; DB exposed to the internet; admin endpoints reachable anonymously | §6, §8, §9, §13 |
| Denial of service | Flooding `/explanations`, which is the most expensive endpoint | §7 |
| Elevation of privilege | Editor approving own work; citizen hitting admin API | §5 |
| AI-specific | Prompt injection through a source passage; model inventing numbers; model output treated as the legal route | §12 |

---

## 3. Security principles

1. **Least data**: collect only what changes the journey (§6).
2. **Least privilege**: every role gets the minimum actions (§5).
3. **Deny by default**: every admin endpoint requires an explicit permission; unknown routes 404.
4. **Content integrity over availability**: when in doubt, show less (structured step + sources) rather than something unverified (§14).
5. **No citizen data leaves the deployment**: no third-party AI APIs, analytics SDKs or external fonts/CDNs on citizen pages.

---

## 4. Authentication

| Actor | P0 | Mechanism |
|---|---|---|
| Citizen | **No account.** All citizen features work anonymously (report §18.2, NFR Privacy). | Anonymous journey session: random 128-bit id in an `HttpOnly; Secure; SameSite=Lax` cookie, 24 h expiry, not linked to identity. |
| Content staff (editor, reviewer, admin) | Required | Username + password; **Argon2id** hashing (memory ≥ 19 MiB, t ≥ 2, per OWASP guidance); server-side sessions (ADR-0010). |
| Citizen accounts | P1 (extended, FR18) | Same mechanism as staff; separate role; email not required for the capstone demo. |

Staff login controls:
- Minimum password length 12, checked against a local list of common passwords; no composition rules.
- Session cookie: `HttpOnly; Secure; SameSite=Strict`, rotated on login, idle timeout 30 min, absolute timeout 8 h; server-side revocation on logout and on password change.
- Login throttling: 5 failures per account per 15 min → 15 min lock; per-IP limit (§7).
- **TOTP second factor for reviewer and admin roles** — P1 (planned; recommended before any public deployment).
- CSRF protection on all state-changing admin requests (double-submit token or `SameSite=Strict` + Origin check).
- No default credentials; the first admin is created by a one-time CLI command.

## 5. Authorisation and role model

| Permission | Citizen | Editor | Reviewer | Admin |
|---|---|---|---|---|
| Use situation, journey, checklist, explanation | ✔ | ✔ | ✔ | ✔ |
| Submit feedback | ✔ | ✔ | ✔ | ✔ |
| Read drafts / in-review content | – | ✔ | ✔ | ✔ |
| Create/edit drafts, register sources | – | ✔ | ✔ | – |
| Submit draft for review | – | ✔ | ✔ | – |
| Approve a version **authored by someone else** | – | – | ✔ | – |
| Activate / roll back a release | – | – | ✔ | – |
| Withdraw published content (with reason) | – | – | ✔ | ✔ |
| Read feedback queue | – | ✔ | ✔ | ✔ |
| Manage users and roles | – | – | – | ✔ |
| Read audit log | – | – | ✔ | ✔ |
| Change system configuration (thresholds, explainer on/off) | – | – | – | ✔ |

Rules enforced **server-side** (never only in the UI):
- **Two-person rule**: `approve(version)` fails if `version.authored_by == current_user` or if the current user edited that version. Enforced by a database CHECK (`reviewed_by <> authored_by`) as well as the service layer.
- Admin **cannot** approve content: separating system administration from legal review prevents one compromised admin from publishing.
- Every admin endpoint declares its permission; a test enumerates all routes and fails if any admin route lacks a permission (API test T-SEC-01).
- Object-level checks: editors can edit only drafts; nobody can edit `published`/`superseded` rows (DB trigger rejects UPDATE of content columns on those statuses).

## 6. Data minimisation and retention

| Data | Collected? | Stored? | Retention | Linked to identity? |
|---|---|---|---|---|
| Situation free text | Yes (needed for classification) | **Not stored by default.** Held in memory for the request; a redacted copy is stored only if the citizen ticks "help improve Nyayam" | Redacted copy: 90 days | No |
| Clarifying answers | Yes (closed choices only) | In the anonymous journey session | 24 h (session expiry) | No |
| Classifier output (label, confidence) | Yes | Aggregated counters + per-request log without text | 180 days | No |
| Feedback | Yes (rating + optional comment) | Yes | 1 year | No |
| IP address | Transiently for rate limiting | In-memory counters; access logs keep a truncated IP (/24, /48) | 30 days | No |
| Staff accounts | Username, role, password hash | Yes | Until deactivated | Staff only |
| Citizen accounts (P1) | Username, password hash, saved journeys | Yes | Until the user deletes them (FR18) | Yes — hence opt-in |

Controls:
- The UI warns before submission: "Don't enter names, phone numbers, account numbers or addresses."
- **PII scrubbing before any storage or logging**: regex-based redaction of phone numbers, emails, 12-digit Aadhaar-like numbers, PAN-like patterns, card/UPI/account-like digit runs. (Prototype task ML-C7; measured on a synthetic PII test set.)
- Logs never contain request bodies of `/situations` or `/explanations`; structured log fields are allow-listed.
- Deletion: citizen accounts (P1) can delete saved journeys and the account; deletion is hard delete of personal rows plus an audit entry without content.

## 7. Input validation and rate limiting

**Validation** (Pydantic models on every endpoint):
- Situation text: 3–1,000 characters, UTF-8, control characters stripped, Unicode NFC normalised.
- Clarifying answers: must match the question's declared options exactly; unknown keys rejected.
- IDs: strict regex (`^[A-Z]{2,3}-[A-Z]{2,4}-\d{4}$` etc.).
- Admin rich text: Markdown subset rendered with an allow-list sanitizer; no raw HTML.
- Uploaded source files: PDF/HTML/TXT only, ≤ 20 MB, content-type sniffed, SHA-256 recorded, never executed or served inline (served with `Content-Disposition: attachment`).

**Rate limits** (per anonymous session and per IP, sliding window; responses `429` with `Retry-After`):

| Endpoint group | Limit | Reason |
|---|---|---|
| `POST /situations` | 20 / min / IP | Classifier is cheap but prevents scraping |
| `POST /explanations` | 6 / min / session, 30 / min / IP | Most expensive path |
| `POST /feedback` | 10 / hour / session | Spam |
| `POST /admin/login` | 10 / 15 min / IP + per-account lock (§4) | Brute force |
| Everything else | 120 / min / IP | General |

Additionally, the explanation worker has a **bounded queue** (max 8 waiting jobs) and a 30 s timeout; when full, the API immediately returns the structured fallback instead of waiting (§14).

## 8. Transport, headers and browser security

- HTTPS only (TLS by the reverse proxy): the university's certificate if a university server is used; Caddy's internal CA for offline or on-campus demos; ACME automatic certificates only if neither is available (exception X1, DEC-052); HSTS with `max-age` ≥ 6 months once stable.
- Security headers: `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy` denying camera/geolocation (microphone allowed only if voice input, P2, is enabled).
- No third-party scripts, fonts or analytics on any page.
- CORS: same-origin only; the API does not send `Access-Control-Allow-Origin` for other origins.

## 9. Secret management

- Secrets (DB password, session signing key) come from environment variables injected by Docker Compose from a `.env` file that is **git-ignored**; a `.env.example` with dummy values is committed.
- A pre-commit hook and CI step run a secret scanner (gitleaks) on every push.
- Separate credentials per environment; the application DB user has no DDL rights in production (migrations run with a separate migration user).
- Rotation procedure documented in the deployment guide; rotating the session key logs everyone out.

## 10. Audit logging

Append-only `audit_log` table (see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)):

- Recorded events: login success/failure, logout, role change, user create/deactivate, source registered/updated, draft created/edited, submitted for review, approved/returned, release activated/rolled back, content withdrawn, configuration change, explanation feature toggled.
- Each entry: timestamp (UTC), actor id, role, action, object id@version, before/after hash, request id, truncated IP.
- **Tamper evidence**: each row stores `prev_hash` and `row_hash = SHA-256(prev_hash || canonical_row)`; a verification job recomputes the chain daily and on demand from the admin console. The application DB role has `INSERT`/`SELECT` only on `audit_log` (no `UPDATE`/`DELETE`).
- Audit entries never contain citizen situation text.

## 11. Source integrity

- Every source file's SHA-256 is recorded at registration; passages store `text_sha256`.
- Re-ingesting a source whose hash changed creates a **new source version in draft**; it never silently replaces published text.
- Sources are fetched manually by the content team from official domains (allow-list: `indiacode.nic.in`, `egazette.gov.in`, `legislative.gov.in`, `consumerhelpline.gov.in`, `consumeraffairs.gov.in`, `edaakhil.nic.in`, `cybercrime.gov.in`, `nalsa.gov.in`, `doj.gov.in`, `india.gov.in`, state government domains added by ADR). The platform makes **no runtime calls** to these portals (report §30).
- Ingestion scans passage text for instruction-like patterns ("ignore previous", "assistant", "system prompt", URLs outside the allow-list) and flags them for the reviewer (defence against injected content; see §12).

## 12. AI-specific controls and data isolation

| Control | Detail |
|---|---|
| No third-party AI | All models run inside the deployment. No hosted AI, inference, embedding or vector-search service at runtime (DEC-031, constraint C3). Weights are downloaded once at **build time** (development-time exception X3) and pinned by revision and SHA-256 in `ml/MODEL_REGISTRY.md` / `ml/model_manifest.json`. **At runtime every model loads from an explicit, verified local path**: SHA-256 is checked at start-up and the service fails fast on a missing or mismatched file. The offline environment is set (`HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`). Models are **never** loaded by Hugging Face Hub ID, and `Llama.from_pretrained` is never used: loading by name made 180 Hub requests in the offline test and `from_pretrained` cannot run offline ([PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) §12A). No pickle files from the internet. Weights are baked into the image or a read-only volume. |
| Network isolation | The explanation worker container is on an **internal-only** Docker network: no internet egress, reachable only from the API. The API container's egress is also blocked in production except to the DB. **Every** runtime container sits on internal networks with no internet egress; only the reverse proxy publishes ports (DEC-051). |
| Minimal context | The explainer receives the step id, life event, **closed-choice** clarifying answers, retrieved published passages and source metadata — **never** the citizen's free text (report §16.5). |
| AI never decides the route | The journey is computed by the deterministic engine before any model runs; the model's output cannot change steps, rights, documents, authorities or ordering. |
| Output validation | Citations must refer to supplied sources; numbers, dates, section references and URLs must appear in the supplied context or allow-list; otherwise the output is discarded and the fallback is shown ([RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §9). |
| Prompt injection | Sources are reviewed before publication (§11); the prompt tells the model to ignore instructions inside sources; the validator blocks non-allow-listed URLs and unsupported numbers. The prototype showed these controls are **necessary but not sufficient**: a validator cannot catch an injected claim whose numbers and URL already appear in the (poisoned) source. Human review of sources remains the primary control. |
| No training on citizen text by default | Only redacted, opted-in text may be added to the classifier dataset, and only after manual review. |
| Model supply chain | Only models with a permissive licence recorded in `ml/MODEL_REGISTRY.md` (Apache-2.0 / MIT); weights loaded with `safetensors`/GGUF (no pickle from the internet); scikit-learn artefacts (joblib/pickle) are produced by the team and loaded only from the image. |

## 12.1 Local-only runtime and intentional exceptions (approved 24 Sep 2026)

The runtime must perform every core function with outbound network blocked: classification, clarification, journey, knowledge lookup, retrieval, reviewed explanation, optional local LLM, validation and the frontend. A core feature that needs an external endpoint is an **architecture defect**, never a reason to add the endpoint ([PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) §12A). The server never fetches legal sources; editors upload them (DEC-023).

| # | Exception (administrative, never AI) | Data leaving the VM | Offline alternative |
|---|---|---|---|
| X1 | TLS certificate issuance/renewal | Domain name only | University certificate or Caddy internal CA (DEC-052) |
| X2 | Off-VM encrypted backups | Encrypted dump | Team-controlled storage on the same network (DEC-053) |
| X3 | Development and build-time downloads (packages, images, model weights, official PDFs fetched by editors) | None of the citizens' data | Pinned lockfiles, image digests, model SHA-256 |

Tests: T-OFF-01…06 ([TESTING_STRATEGY.md](TESTING_STRATEGY.md) §16).

## 13. Infrastructure hardening

- Only the reverse proxy publishes ports (443, 80→443). PostgreSQL and the explanation worker are on internal networks with no published ports.
- Containers run as non-root with read-only root filesystems where possible; resource limits (memory, CPU) set per container so the LLM worker cannot starve the API.
- Images pinned by digest; dependency scanning (pip-audit, npm audit) and image scanning (Trivy) in CI.
- Daily encrypted database backups kept off the VM (exception X2): to team-controlled storage reachable without the public internet where available (DEC-053); a restore is tested before the final demo.

## 14. Safe failure

| Failure | Behaviour |
|---|---|
| Classifier confidence low | Show closest supported options + "describe it differently"; never auto-select |
| Classified out of scope | Say so plainly, show the closest supported options anyway, and link general legal-aid information (NALSA) |
| Journey engine error / integrity failure | Show an error page with legal-aid pointer; never show a partial journey |
| Retrieval insufficient | Show the structured step and its reviewed summary + citations; state that an explanation is not available |
| Explanation fails validation / times out / worker down | Same as above; the gap is logged (without citizen text) for the content team |
| Database unavailable | Maintenance page; no cached legal content older than the active release |
| Any 5xx | Generic message; no stack traces or internal ids leaked; request id shown for support |

## 15. Security testing (summary — detail in [TESTING_STRATEGY.md](TESTING_STRATEGY.md) §11)

- Automated: route-permission enumeration test, two-person-rule tests, CSRF tests, rate-limit tests, validation fuzzing (Hypothesis), dependency and secret scanning, OWASP ZAP baseline scan against the staging deployment.
- Manual: OWASP Top 10 checklist review in Month 5; prompt-injection test set run against the explainer; review of logs to confirm no situation text is recorded.
