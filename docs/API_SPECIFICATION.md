# KanoonSetu — API Specification (v0.1, proposed)

| | |
|---|---|
| Status | **Proposed — awaiting team approval**. Contract-first: frontend and backend both build against this document; the FastAPI-generated OpenAPI file must match it (contract test T-API-02). |
| Base URL | `/api/v1` |
| Format | JSON, UTF-8. Timestamps ISO-8601 UTC. IDs are strings. |
| Related | [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) (auth, limits), [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) (object shapes), [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) (explanation pipeline) |

---

## 1. Conventions

**Versioning.** Path-versioned (`/api/v1`). Additive changes (new optional fields) do not change the version; removals/renames do.

**Every citizen-facing response includes a `meta` block** so any output can be reproduced and audited:

```json
"meta": {
  "request_id": "01J9ZQ5M1R0W4V6T8K2N3P7XYZ",
  "release_id": 12,
  "classifier_version": "sc-0.3.0+e5small",
  "index_version": 4,
  "explainer_version": "tmpl-1.0",
  "disclaimer": "KanoonSetu provides general legal information and process guidance. It is not legal advice. For complex, urgent or disputed matters, consult a qualified advocate or a legal-aid service."
}
```

**Errors** use RFC 9457 problem details:

```json
{ "type": "https://kanoonsetu.example/problems/validation",
  "title": "Invalid request", "status": 422,
  "detail": "answers.purchase_channel must be one of: online, offline",
  "request_id": "01J9..." }
```

| Status | Used for |
|---|---|
| 400 | Malformed JSON |
| 401 | Admin endpoint without a valid session |
| 403 | Authenticated but lacking the permission (incl. two-person-rule violation) |
| 404 | Unknown id, or id not in the active release (for citizen endpoints) |
| 409 | Version conflict (optimistic locking via `If-Match: "<version>"`), invalid state transition |
| 422 | Validation failure |
| 429 | Rate limit (`Retry-After` header) |
| 503 | Dependency down (DB). **Not** used when only the explainer is down — that returns 200 with a fallback. |

**Citizen session.** The first `POST /situations` sets an anonymous `ks_session` cookie (`HttpOnly; Secure; SameSite=Lax`, 24 h). No login.

**Admin auth.** `POST /admin/session` sets `ks_admin` (`HttpOnly; Secure; SameSite=Strict`). State-changing admin requests need header `X-CSRF-Token` matching the token returned at login.

---

## 2. Situation submission and classification

### `POST /situations`

Classifies a free-text description. **The text is not stored** unless `consent_to_improve` is true (then a PII-scrubbed copy is kept 90 days).

Request:
```json
{ "text": "I bought a mixer online, it stopped working in 2 days and the seller refuses a refund",
  "language_hint": "auto",
  "consent_to_improve": false }
```
| Field | Rules |
|---|---|
| `text` | 3–1,000 chars after trimming |
| `language_hint` | `auto` \| `en` \| `hi` \| `hinglish` (informational; the classifier is multilingual) |
| `consent_to_improve` | boolean, default false |

Response `200`:
```json
{ "situation_id": "sit_7Q2M...",
  "decision": "accept",
  "proposed_life_event": { "id": "LE-CONS-0001", "slug": "consumer_refund",
                           "display_name": "Defective product / refund refused" },
  "confidence": 0.85,
  "confidence_band": "high",
  "options": [
    { "life_event_id": "LE-CONS-0001", "display_name": "Defective product / refund refused", "score": 0.85 },
    { "life_event_id": "LE-TEN-0001",  "display_name": "Tenant security deposit not returned", "score": 0.05 },
    { "life_event_id": "LE-POL-0001",  "display_name": "Filing a police complaint", "score": 0.03 } ],
  "urgent_notice": null,
  "meta": { "...": "..." } }
```

`decision` values and what the UI must do:

| `decision` | Meaning | UI behaviour |
|---|---|---|
| `accept` | Confident match | Ask the citizen to **confirm** the proposed life event ("Is this about …?"); never proceed silently |
| `clarify` | Low confidence or small margin | Show `options` (top 3) + "none of these" + "describe it differently" |
| `out_of_scope` | Likely not covered | Say it is outside current coverage; still show `options`; show legal-aid pointer |

`urgent_notice` (non-null only when a deterministic rule detects urgency cues such as threats to life or an in-progress fraud): `{ "kind": "emergency", "text": "...", "contacts": [ {"label": "...", "value": "...", "source_id": "SRC-..."} ] }`. Contacts come only from published Authority objects. The rule list is reviewed content, not ML.

### `POST /situations/{situation_id}/confirm`

Records the citizen's choice (the confirmed life event, which may differ from the proposal) and returns the clarifying questions.

Request: `{ "life_event_id": "LE-CONS-0001" }` — or `{ "life_event_id": null, "reason": "none_of_these" }` which returns `out_of_scope` guidance.

Response `200`:
```json
{ "life_event": { "id": "LE-CONS-0001", "display_name": "Defective product / refund refused" },
  "questions": [
    { "key": "purchase_channel", "text": "Where did you buy the product?", "kind": "single_choice",
      "required": true, "why_we_ask": "Online purchases have an extra step...",
      "options": [ {"value": "online", "label": "Online (website or app)"},
                   {"value": "offline", "label": "In a shop"} ] },
    { "key": "contacted_seller", "text": "Have you already complained to the seller in writing?",
      "kind": "yes_no", "required": true, "options": [ {"value": "yes", "label": "Yes"},
      {"value": "no", "label": "No"}, {"value": "unknown", "label": "Not sure"} ] } ],
  "meta": { "...": "..." } }
```

---

## 3. Clarification

### `PUT /situations/{situation_id}/answers`

Idempotent; replaces all answers. Every value must be one of the question's options (`"unknown"` always allowed).

Request: `{ "answers": { "purchase_channel": "online", "contacted_seller": "no", "value_band": "upto_5l", "within_two_years": "yes", "has_invoice": "yes" } }`

Response `200`: `{ "complete": true, "missing": [], "journey_url": "/api/v1/journeys/sit_7Q2M..." }`
If required answers are missing: `complete: false` and `missing: ["value_band"]`.

---

## 4. Journey retrieval

### `GET /journeys/{situation_id}`

Deterministic output of the journey engine for the confirmed life event and answers against the **active release**. No generative model is involved. Same inputs + same `release_id` ⇒ byte-identical `journey` object (tested).

Response `200`:
```json
{ "journey": {
    "life_event": { "id": "LE-CONS-0001", "display_name": "Defective product / refund refused" },
    "rights":  [ { "id": "RT-CONS-0001", "version": 2, "title": "...", "plain_summary": "...",
                   "citations": [ {"source_id": "SRC-CPA-2019-GAZ", "passage_id": "CPA2019-S2-9",
                                   "locator": "s. 2(9)", "source_title": "Consumer Protection Act, 2019",
                                   "last_reviewed_on": "2026-10-20"} ] } ],
    "duties":  [ { "id": "DU-CONS-0001", "version": 1, "title": "...", "plain_summary": "...", "citations": [] } ],
    "steps": [
      { "id": "PR-CONS-0001", "version": 1, "order": 1, "step_kind": "prepare",
        "title": "Keep your evidence together", "plain_summary": "...",
        "applicability": "applies",
        "documents":   [ { "id": "DOC-CONS-0001", "name": "Invoice or bill", "mandatory": false } ],
        "authorities": [],
        "timelines":   [],
        "citations":   [ { "...": "..." } ],
        "next": [ { "step_id": "PR-CONS-0002", "label": null } ] },
      { "id": "PR-CONS-0004", "order": 4, "step_kind": "decide",
        "title": "If the seller does not resolve it",
        "applicability": "applies",
        "next": [ { "step_id": "PR-CONS-0005", "label": "Try settlement support first" },
                  { "step_id": "PR-CONS-0006", "label": "File a complaint with the Commission" } ] } ],
    "decision_points": [ "PR-CONS-0004" ],
    "unknown_conditions": [ { "step_id": "PR-CONS-0003", "fact": "purchase_channel",
                              "message": "This step applies only to online purchases." } ],
    "last_reviewed_on": "2026-10-20" },
  "meta": { "...": "..." } }
```

`applicability` is `applies` or `may_apply` (condition depends on an `unknown` answer). Steps that do not apply are omitted.

### `GET /journeys/{situation_id}/checklist`

Derived deterministically from the journey (FR10): documents to gather, first actions, authorities to contact, time limits.

```json
{ "items": [
    { "id": "chk-DOC-CONS-0001", "kind": "document", "text": "Invoice or bill", "step_id": "PR-CONS-0001",
      "citations": [] },
    { "id": "chk-PR-CONS-0002", "kind": "action", "text": "Send a written complaint to the seller and keep a copy",
      "step_id": "PR-CONS-0002" },
    { "id": "chk-TL-CONS-0001", "kind": "deadline", "text": "File within two years of the problem arising",
      "step_id": "PR-CONS-0006", "citations": [ {"passage_id": "CPA2019-S69", "locator": "s. 69(1)"} ] } ],
  "meta": { "...": "..." } }
```

Ticking items is client-side state in P0 (no account); P1 saved journeys persist it.

---

## 5. Knowledge retrieval (read-only, published content)

| Endpoint | Purpose |
|---|---|
| `GET /life-events` | Supported life events (id, slug, display name, short description) for the "choose manually" path |
| `GET /knowledge/objects/{id}` | One published object with its citations |
| `GET /sources/{source_id}` | Source metadata (title, issuing body, URL, version, last reviewed) |
| `GET /sources/{source_id}/passages/{passage_id}` | Verbatim passage text for the citation viewer |
| `POST /retrieval/search` | Search over published passages (dense; keyword for exact references) (used by the explanation pipeline; exposed for the admin console and evaluation, **not** the citizen UI in P0) |

`POST /retrieval/search` request/response:
```json
{ "query": "time limit to file a consumer complaint", "life_event_id": "LE-CONS-0001",
  "step_id": "PR-CONS-0006", "scope": "step", "k": 5 }
```
```json
{ "results": [ { "passage_id": "CPA2019-S69", "source_id": "SRC-CPA-2019-GAZ", "locator": "s. 69",
                 "score": 0.031, "dense_score": 0.86, "keyword_rank": 1, "dense_rank": 1,
                 "linked_to_step": true, "text": "..." } ],
  "sufficiency": { "sufficient": true, "reason": "top_score_above_threshold", "top_dense": 0.86 },
  "meta": { "...": "..." } }
```

---

## 6. Explanation

### `POST /explanations`

Explains **one journey step** using only retrieved, published passages. May use the generative explainer if enabled; otherwise the reviewed-template explainer. Always returns 200 with either an explanation or a fallback — the journey never breaks because of the explainer.

Request:
```json
{ "situation_id": "sit_7Q2M...", "step_id": "PR-CONS-0006",
  "language": "en", "reading_level": "simple" }
```
The server builds the query from the step, life event and stored closed-choice answers. **The citizen's free text is never sent to the explainer.**

Response `200` (success):
```json
{ "status": "explained",
  "explanation": {
    "sentences": [
      { "text": "You can file your complaint with the District Consumer Commission.",
        "citations": ["CPA2019-S35-P1"] },
      { "text": "The complaint can also be filed electronically.", "citations": ["CPA2019-S35-P1"] } ],
    "method": "llm" },
  "reviewed_summary": "…the step's reviewed plain_summary, always included…",
  "citations": [ { "passage_id": "CPA2019-S35-P1", "locator": "s. 35(1)",
                   "source_title": "Consumer Protection Act, 2019", "url": "https://egazette.gov.in/...",
                   "last_reviewed_on": "2026-10-20" } ],
  "validation": { "passed": true, "checks": ["citations_valid", "numbers_supported", "urls_allowed"] },
  "meta": { "...": "..." } }
```

Response `200` (fallback):
```json
{ "status": "fallback",
  "fallback_reason": "retrieval_insufficient",
  "message": "A reliable explanation is not available for this step. Here is the reviewed summary and its sources.",
  "reviewed_summary": "…",
  "citations": [ "…" ],
  "help": [ { "label": "Free legal aid (NALSA)", "authority_id": "AU-GEN-0001" } ],
  "meta": { "...": "..." } }
```

`fallback_reason`: `retrieval_insufficient` | `validation_failed` | `explainer_unavailable` | `explainer_timeout` | `explainer_disabled` | `language_unsupported`.

`method`: `llm` | `template`. Latency budget: template < 300 ms; LLM p95 target set after the P1 experiment (see [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md)).

---

## 7. Feedback

### `POST /feedback`
```json
{ "target_kind": "explanation", "target_id": "PR-CONS-0006",
  "situation_id": "sit_7Q2M...", "understood": true, "rating": 4,
  "comment": "The deadline part was clear." }
```
`comment` ≤ 500 chars, PII-scrubbed before storage. Response `201 { "id": 881 }`. (FR19 is extended scope; the endpoint is cheap and is included in P0 so usability sessions can use it.)

---

## 8. Administration (staff only)

All under `/api/v1/admin`, session + CSRF required. Permission per endpoint as in [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) §5.

| Method & path | Permission | Purpose |
|---|---|---|
| `POST /admin/session` | — | Log in `{username, password}` → sets cookie, returns `{csrf_token, roles}` |
| `DELETE /admin/session` | any staff | Log out |
| `GET /admin/sources` | editor+ | List source register (filter `status`, `review_due_before`) |
| `POST /admin/sources` | editor | Register source (metadata) |
| `POST /admin/sources/{id}/versions` | editor | New source version: multipart upload of the file + metadata; server computes SHA-256, extracts and chunks passages (status draft) |
| `GET /admin/sources/{id}/versions/{v}/passages` | editor+ | Review extracted passages, edit headings/locators before submit |
| `GET /admin/objects?type=&status=&life_event=&q=` | editor+ | List knowledge objects |
| `POST /admin/objects` | editor | Create draft (version 1) with payload + relations |
| `GET /admin/objects/{id}/versions/{v}` | editor+ | Read a version (+ diff vs previous with `?diff=true`) |
| `PUT /admin/objects/{id}/versions/{v}` | editor | Update a **draft** (`If-Match` required) |
| `POST /admin/objects/{id}/versions` | editor | Start a new draft version from the published one |
| `POST /admin/objects/{id}/versions/{v}/submit` | editor | draft → in_review |
| `POST /admin/objects/{id}/versions/{v}/review` | reviewer (≠ author) | `{decision: approve|return, checklist:{...}, comment}` |
| `POST /admin/imports` | editor | Upload YAML drafts (ADR-0011); returns validation report; creates drafts only |
| `POST /admin/releases/preview` | reviewer | Build a candidate release from approved versions, run G1–G9, return integrity report |
| `POST /admin/releases` | reviewer | Create + activate a release (fails with 409 if integrity checks fail) |
| `POST /admin/releases/{id}/activate` | reviewer | Roll back/forward to an existing release |
| `POST /admin/objects/{id}/withdraw` | reviewer, admin | Withdraw with mandatory reason (takes effect in the next release) |
| `GET /admin/review-due` | editor+ | Content past `next_review_due` (FR17) |
| `GET /admin/feedback`, `PATCH /admin/feedback/{id}` | editor+ | Feedback queue triage |
| `GET /admin/coverage-gaps` | editor+ | Aggregated fallbacks / out-of-scope counts (no citizen text) |
| `GET /admin/audit?actor=&action=&from=&to=` | reviewer, admin | Audit log + chain verification status |
| `GET/POST/PATCH /admin/users` | admin | Manage staff accounts and roles |
| `GET/PUT /admin/config/{key}` | admin | Thresholds, explainer on/off |
| `GET /admin/health` | admin | DB, index version, explainer status, model versions |

Public health endpoints: `GET /healthz` (liveness), `GET /readyz` (DB reachable, active release loaded, index loaded) — no internal details.

---

## 9. Contract tests

- T-API-01: every endpoint in this document exists in the generated OpenAPI with matching method, path and required fields.
- T-API-02: generated TypeScript client compiles against the frontend.
- T-API-03: every citizen response carries `meta.release_id` and `meta.disclaimer`.
- T-API-04: `/explanations` returns 200 with `status: fallback` when the explainer container is stopped.
