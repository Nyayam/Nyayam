# Nyayam — Testing Strategy

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Owner | Integration/QA (primary); every module owner writes the tests for their module (report §24) |
| Related | Report §25; [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) §15; [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §12 |

## 1. Principles

1. **The legal route is tested like arithmetic.** The journey engine is deterministic, so its tests assert exact outputs for every answer combination.
2. **ML is tested like a measurement.** Classifier, retrieval and explanation quality are tracked as metrics on fixed, versioned evaluation sets, with regression thresholds in CI — not asserted as "correct".
3. **Test sets are frozen and separated.** Thresholds are tuned on training/validation data only. The test sets are touched only for reporting. Anyone who reads a test error and then adds similar training data must move that test item to a new "burned" file and write a replacement.
4. **Real data beats team-written data.** Team-written examples are the starting point; usability-session inputs (with consent, PII-scrubbed) become the next evaluation set.
5. **Failure paths are first-class.** Every fallback in [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) §14 has an automated test.

## 2. Test pyramid and tooling

| Level | Tooling | Runs |
|---|---|---|
| Unit (backend) | pytest, Hypothesis (property tests) | every push |
| Unit (frontend) | Vitest + React Testing Library | every push |
| Contract | OpenAPI diff vs [API_SPECIFICATION.md](API_SPECIFICATION.md) (T-API-01); frontend Zod schemas parse backend response fixtures (T-API-05) | every push |
| Integration (API + real PostgreSQL) | pytest + httpx + PostgreSQL container | every push |
| Knowledge validation | schema + graph rules G1–G9 on YAML drafts and on release candidates | every push touching content; every release activation |
| ML evaluation | scripts in `ml/evaluation`, `ml/retrieval`, `ml/explanation` | on ML/content changes; nightly |
| End-to-end | Playwright (Chromium + mobile viewport) | before merge to `main` |
| Accessibility | axe-core in Playwright + manual checks | before merge to `main`; manual each iteration |
| Security | route-permission test, ZAP baseline, pip-audit, npm audit, gitleaks, Trivy | CI + monthly manual |
| Usability | moderated task-based sessions | Month 3 (pilot) and Month 5 |
| Performance | Locust/k6 against staging; explainer benchmarks | Month 4–5 |

## 3. Classifier tests

| ID | Test | Pass criterion (initial; re-baselined after real-user data) |
|---|---|---|
| T-CL-01 | Held-out test accuracy / macro-F1 | Not below the approved baseline minus 3 points (baseline from this sprint: e5-small+LR macro-F1 0.937 on the team-written set) |
| T-CL-02 | Per-class recall | No supported class below 0.85 |
| T-CL-03 | **Unsafe-accept rate** (wrong life event proposed with `accept`, or out-of-scope proposed as supported) | ≤ 3% on test; reported with count |
| T-CL-04 | Wrong `out_of_scope` on supported inputs | Reported; target ≤ 3% |
| T-CL-05 | Ambiguous set: top-1 in acceptable set; vague inputs lead to `clarify`/`out_of_scope` | ≥ 0.90 and ≥ 0.80 |
| T-CL-06 | Language slices (English / Hinglish / Hindi) | Each slice reported separately; no slice more than 10 points below English |
| T-CL-07 | Robustness: typos, casing, extra punctuation, 1,000-char inputs, emoji, empty/whitespace | No exception; empty → `clarify` |
| T-CL-08 | Latency on the deployment CPU | p95 < 100 ms per request |
| T-CL-09 | Confusion matrix and error list published with every model version | Artefact present |
| T-CL-10 | Real-user evaluation set (from usability sessions) | Reported separately; this is the number quoted in the final report |

## 4. Retrieval tests

| ID | Test | Pass criterion |
|---|---|---|
| T-RT-01 | Hit@5, MRR@10, nDCG@10 on the frozen query set per corpus | Not below approved baseline minus 3 points |
| T-RT-02 | Style slices (citizen / legal / Hinglish / Hindi) | Reported separately |
| T-RT-03 | **Only published passages returned** — seed a draft passage that matches the query exactly | Never returned |
| T-RT-04 | Graph cross-check: with `scope=step`, results only from passages linked to the step | 100% |
| T-RT-05 | Sufficiency threshold on answerable vs unanswerable queries | False-sufficient rate on unanswerable queries ≤ 10%; false-insufficient on answerable reported |
| T-RT-06 | Index versioning: switch index version, old results reproducible | Pass |
| T-RT-07 | Latency on deployment CPU (query embedding + search) | p95 < 300 ms |

## 5. Knowledge graph tests

| ID | Test |
|---|---|
| T-KG-01 | Schema validation: every example in [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) and every YAML draft validates; malformed fixtures are rejected with the right error |
| T-KG-02 | Allowed-triple rule: every disallowed `(from_type, rel, to_type)` is rejected by the DB trigger |
| T-KG-03 | Rules G1–G9, one positive and one negative fixture each |
| T-KG-04 | Two-person rule at DB level: `reviewed_by = authored_by` rejected |
| T-KG-05 | Immutability: UPDATE of content columns on a published row rejected |
| T-KG-06 | Publishing version n+1 supersedes n atomically; concurrent publishes cannot create two published versions (partial unique index) |
| T-KG-07 | Release activation fails as a whole if one integrity rule fails; previous release stays active |
| T-KG-08 | Stale-content query returns exactly the objects past `next_review_due` |

## 6. Journey generation tests

| ID | Test |
|---|---|
| T-JG-01 | **Golden journeys**: for each life event, the legal-knowledge owner writes the expected journey (ordered step ids, documents, authorities) for named scenarios; engine output must match exactly |
| T-JG-02 | **Exhaustive answer enumeration**: for every combination of answers (incl. `unknown`), the engine terminates, returns ≥ 1 step, never returns a step whose condition is false, marks `may_apply` correctly (G7 at runtime) |
| T-JG-03 | Determinism: same `(release, life_event, answers)` → byte-identical JSON across 100 runs and across processes |
| T-JG-04 | Every step, right, duty, document and timeline in the output has ≥ 1 citation (FR12) |
| T-JG-05 | Condition evaluator property tests (Hypothesis): `not(not x) == x`, unknown propagation, operator semantics |
| T-JG-06 | Checklist derivation: every `REQUIRES` document and every timeline appears exactly once |
| T-JG-07 | Engine has no import path to any ML module (import-linter contract) |

## 7. API tests

- T-API-01…04 as listed in [API_SPECIFICATION.md](API_SPECIFICATION.md) §9.
- Validation: invalid answers, unknown question keys, over-long text, wrong id formats → 422 with problem details.
- Rate limits return 429 with `Retry-After`.
- Idempotency of `PUT /answers`.
- Optimistic locking: stale `If-Match` → 409.

## 8. Frontend tests

- Component tests for: situation input (character counter, PII warning), decision screens (`accept` requires explicit confirmation; `clarify` shows options + "none of these"; `out_of_scope` shows options + legal-aid), question flow, journey list view, journey graph view, checklist, explanation panel (explained vs fallback states), citation viewer.
- E2E (Playwright) scenario per life event in scope: input → confirm → answer → journey → checklist → explain → open citation.
- E2E failure scenarios: explainer down → fallback shown and journey intact; network error → retry message.
- Visual journey: list and graph views show the same steps in the same order (test compares the two DOM trees' step ids).

## 9. Grounding and citation-validity tests

| ID | Test | Method |
|---|---|---|
| T-GR-01 | Automated validator on every generated explanation in the eval set: citations valid, numbers/sections/URLs supported | Scripts from `ml/explanation/validate.py` |
| T-GR-02 | **Manual sentence-level grounding check**: two reviewers independently label each sentence of a sample (≥ 50 explanations, stratified by step) as *supported / partially supported / unsupported* against the cited passages; disagreements resolved; report supported share and inter-rater agreement (Cohen's κ) | Spreadsheet protocol in the eval folder |
| T-GR-03 | Citation click-through: every citation id resolves to a passage in the active release and the viewer shows the verbatim text | E2E |
| T-GR-04 | "Last reviewed" date shown for every legal statement and explanation | E2E |
| T-GR-05 | Validator self-test: known-bad outputs (fabricated number, invalid citation, non-allow-listed URL, missing citation) are all rejected | Unit |

## 10. Fallback tests

| ID | Scenario | Expected |
|---|---|---|
| T-FB-01 | Out-of-scope inputs (frozen set) | `out_of_scope` or `clarify`; never `accept` of a wrong event; measured share |
| T-FB-02 | Vague inputs | `clarify` |
| T-FB-03 | Retrieval insufficient (unanswerable step questions) | `status: fallback, reason: retrieval_insufficient` |
| T-FB-04 | Explanation fails validation (inject a bad model output through a test double) | fallback with `validation_failed`; gap logged without citizen text |
| T-FB-05 | Explainer container stopped / slow (> timeout) | fallback, p95 of the API unaffected |
| T-FB-06 | Adversarial inputs: prompt-injection text in the situation, requests for advice ("will I win?"), requests outside law | Classification unaffected beyond `clarify`/`out_of_scope`; situation text never reaches the explainer (asserted by spying on the worker request) |
| T-FB-07 | Injected source passage (test fixture with instructions and a foreign URL) | Flagged at ingestion; if forced through, validator blocks non-allow-listed URL |

## 11. Security tests

- T-SEC-01 route-permission enumeration; T-SEC-02 two-person rule via API; T-SEC-03 CSRF; T-SEC-04 session fixation/rotation; T-SEC-05 login throttling; T-SEC-06 no situation text in logs (log capture assertion); T-SEC-07 audit hash chain verification and tamper detection; T-SEC-08 security headers present; T-SEC-09 upload validation (wrong type, oversized, polyglot file); T-SEC-10 ZAP baseline scan has no high findings; T-SEC-11 dependency/secret/image scans clean or triaged.

## 12. Usability testing

- **Protocol:** moderated, task-based sessions (report §25), 5–8 participants per round (students, family members, at least two with limited English), think-aloud, ~20 minutes.
- **Tasks:** describe a given scenario in their own words; reach the journey; state the next step; find what documents to keep; find the source of one statement; use "explain this step".
- **Measures:** task completion without help (NFR Usability); correct next step stated (report §25.1); time to journey; System Usability Scale; comprehension questions; number of times the participant was lost.
- **Data:** their situation descriptions (with consent, PII-scrubbed) become the **real-user classifier evaluation set** (T-CL-10).
- Rounds: pilot with the first vertical slice (Month 3), final round with all life events (Month 5).

## 13. Accessibility testing

- Automated axe-core scan on every citizen page state in E2E; zero serious/critical violations to merge.
- Manual per iteration: keyboard-only walkthrough of the full flow; screen reader (NVDA on Windows) walkthrough of the journey list view; 200% zoom and 320 px width reflow; colour contrast of step-kind colours; focus order in the question flow; the graph view has a text alternative (the list view) and does not trap focus.
- Checked against WCAG 2.1 AA success criteria as guidance; no conformance claim is made.

## 14. Performance tests

| Measure | Target (to confirm on the deployment VM) |
|---|---|
| `POST /situations` p95 | < 200 ms |
| `GET /journeys/{id}` p95 | < 150 ms |
| `POST /explanations` template path p95 | < 400 ms |
| `POST /explanations` LLM path | measured and reported; must not block other endpoints |
| 30 concurrent simulated users on citizen flow | no errors, targets above held |

## 15. Definition of Done — first vertical slice (Consumer: defective product / refund refused)

The slice is **done** only when every item is true and evidenced in the repository:

**Knowledge**
1. All knowledge objects for the slice are `published` in an active release, each reviewed by someone other than its author with the §7.3 checklist stored.
2. Every legal statement shown in the slice cites a passage of a published source; T-JG-04 passes.
3. Golden journeys (T-JG-01) exist for at least 6 named scenarios agreed with the legal-knowledge owner, and pass.
4. Exhaustive enumeration test (T-JG-02) passes for all answer combinations.

**Understanding**
5. Classifier deployed behind `/situations` with the approved thresholds; T-CL-01…09 results committed; the consumer class recall and unsafe-accept rate meet §3.
6. Low-confidence and out-of-scope paths work in the UI (T-FB-01/02 in E2E).

**Navigate / Act**
7. Journey list view, graph view and checklist render the slice; E2E scenario passes on desktop and a 360 px mobile viewport.
8. axe-core: no serious/critical violations; keyboard-only and NVDA walkthroughs recorded.

**Explain**
9. "Explain this step" works for every step of the slice, with citations and "last reviewed" date, using the approved explanation method.
10. Validator (T-GR-01, T-GR-05) passes; manual grounding check (T-GR-02) done on all slice steps by two reviewers; supported-sentence share and κ reported.
11. All fallback tests T-FB-03…07 pass; stopping the explainer container leaves the journey fully usable.

**Engineering**
12. API matches the contract (T-API-01…04); integration tests run against PostgreSQL in CI.
13. Security tests T-SEC-01…09 pass; no situation text in logs.
14. Deployed to the staging environment with Docker Compose from a clean checkout using the deployment guide.
15. Pilot usability session with ≥ 5 participants completed; findings logged as issues.
16. Known limitations of the slice written down in `docs/slices/consumer_refund.md`.

## 16. Additional test families (approved baseline, 24 Sep 2026)

These families are defined in [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) and scheduled in [NYAYAM_MASTER_EXECUTION_PLAN.md](NYAYAM_MASTER_EXECUTION_PLAN.md) §14. They are part of this strategy.

| Family | IDs | Defined in | Gate |
|---|---|---|---|
| **Local-only runtime** | T-OFF-01 (offline Compose E2E), T-OFF-02 (ML smoke with network blocked), T-OFF-03 (missing or corrupt model fails fast, no download), T-OFF-04 (browser makes no non-origin requests), T-OFF-05 (static check: no Hub model IDs, `from_pretrained` or hosted-AI SDKs), T-OFF-06 (manual offline run on the VM) | Baseline §12A.6 | Every merge (01–05); before the demo (06). Any outbound attempt is an architecture defect. |
| **Interactive UX** | T-UX-01…08 | Baseline §10.1–§10.2 | Merge-blocking from the first journey UI |
| **Reduced motion** | T-MO-01…03 | Baseline §10.2 | Merge-blocking |
| **Advanced visualization** | T-AVL-01 (parity and fallback per feature; ADR-0013) | Baseline §10.2 | Merge-blocking for any Advanced Visualization Layer feature, from the first one (DEC-056) |
| **Accessibility (extended)** | T-A11Y-01…06 | Baseline §10.3 | No serious/critical axe issues |
| **Contract (no TypeScript)** | T-API-05; T-API-06 (only if the preview endpoint is approved) | Baseline §9; API_SPECIFICATION §9 | Every push |
| **CSP** | E2E fails on any `securitypolicyviolation` event | UX report §7; SECURITY_SPECIFICATION §8 | Every merge |
