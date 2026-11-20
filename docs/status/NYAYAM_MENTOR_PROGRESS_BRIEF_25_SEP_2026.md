# NYAYAM
### India's Legal Awareness & Action Platform

**CAPSTONE PROGRESS BRIEF** · Date: 25 September 2026 · Team: K4C0204 · Mentor: Hitesh Jangid

---

## 1. The project in one paragraph

Nyayam turns an everyday citizen situation (for example, "the shop will not refund my defective product") into structured, source-grounded legal understanding and practical next steps. It follows **Situation → Understand → Connect → Navigate → Act → Explain**. The legal route is decided by a **deterministic journey engine** over **reviewed, versioned legal knowledge**, the source of truth. AI only classifies the situation and explains reviewed content; it never decides the route. It is **not a chatbot** and **not a replacement** for lawyers, courts or authorities. All AI/ML runs **locally**, with no hosted AI service, and the system must work with outbound internet blocked.

## 2. Where we are

**Phase:** feasibility, architecture and approvals are complete; production implementation began in Week 1. **Week 1: DONE.** **Week 2: 10 of 12 tasks done**. CI is configured but has not yet run on GitHub, and dataset v2 is in progress. **Gate 2 (knowledge schema and validator): PASS**, sign-off pending. **Gate 1 (production skeleton): BLOCKED** on two team actions (§7).

| Area | What exists now | Why it matters | Status |
|---|---|---|---|
| Foundation | Decision register (8 constraints, 55 decisions), 12 accepted ADRs, synced specifications, repository conventions | One agreed architecture; no silent changes | DONE |
| Backend / API | FastAPI modular monolith; `/healthz`, `/readyz` (database check); architecture rules enforced in tests (journey engine may not import ML) | Deterministic core stays independent of AI | DONE |
| Knowledge model | 9 approved object types, 11 relationship types (23 allowed type combinations), Condition logic, graph integrity rules G1–G9, `ks validate` tool, editor schemas | Legal content is checked by software before any human review | DONE |
| Database | PostgreSQL 17 + pgvector; first migration: two-person review rule, immutability after publishing, append-only audit log | Rules that protect legal correctness are enforced by the database itself | DONE |
| Local-only infrastructure | Docker Compose (default, explainer, offline profiles); all runtime containers without internet access | Proves the local-only requirement at container level | DONE |
| Frontend foundation | React + JavaScript app shell; accessible design tokens; motion module with reduced-motion support; strict security policy (CSP) | Accessibility and security are built in from the start | DONE |
| Legal sources | 9 official sources registered with checksums; 10 open legal facts researched from them | The first product slice rests on verified sources | Research DONE; WS4 resolution IN PROGRESS |
| Quality controls | CI pipeline (tests, secret scan, dependency audits, bundle budget); golden-journey test format | Every change is checked the same way | Configured; first GitHub run pending |
| ML preparation | Model registry with SHA-256 per file; dataset v1 frozen; dataset v2 checker (authorship, privacy, leakage) | Reproducible, offline models; honest evaluation data | v2 rows: 0/300 (human-written) |

## 3. What is actually working today (verified at the Week-2 gate review)

- A fresh clone starts the stack (database, migration, API, web proxy) in about 41 s on the verified laptop. Health and readiness checks pass.
- **Offline test:** every network is internal, and no container can reach the internet. The in-network check passes 9/9.
- `ks validate` rejects all 37 deliberately malformed legal-content files, each with file, line, field and rule. Each G1–G9 rule is proven with a passing and a failing example.
- **Tests:** 183 backend tests (19 against a real PostgreSQL database); 63 frontend unit tests and 17 browser tests under the production security policy, with zero violations.
- **Security scans:** no secrets in history; no known vulnerable dependencies.
- **First-load JavaScript:** 78.7 KB of the 90 KB budget.
- **Local explainer:** the optional local language model (Qwen3-1.7B, verified file) loads in its own isolated container. It is **not yet connected** and stays switched off by design.

## 4. Where the frontend is right now

The frontend is at the **foundation stage**: an app shell with the legal disclaimer, a skip link, design tokens, the motion module and a "Reduce motion" setting, all tested at 360 px phone width. **The citizen journey screens are not built yet.** The planned visible progression, built first against sample data:
**Week 3:** situation input, decision screens, first-use disclaimer. **Week 4:** question flow + journey list skeleton. **Week 5:** Tier-A journey (overview rail, "you are here" marker, step cards, decision point).

<div class="page-break"></div>

## 5. What we are building now

**Finishing Week 2:** clear Gate 1 (laptop checks, first CI run through a pull request); WS2/WS4 sign Gate 2; WS4 confirms the legal research; team members write dataset v2; resolve three recorded findings (§7).

**Week 3 (per the Master Execution Plan):**

- database repository layer;
- YAML → database import;
- Condition evaluator;
- staff authentication and audit log;
- consumer legal-content drafts;
- local model loader with checksum checks;
- classifier package;
- ML service interfaces;
- first frontend screens on sample data;
- slice API contract draft;
- privacy (PII) scrubber.

## 6. First product slice — Consumer: defective product / refund refused

Citizen describes the problem → system classifies the situation (local model) → clarifying questions (≤ 5) → relevant legal route and ordered journey → documents and evidence per step → authority and time limit → next action and checklist → explanation from reviewed text with citations to the official source.
**Target:** Release 1 of reviewed content at **Week 6 (Gate 3)**; the complete slice at **Week 8 (Gate 4 = report milestone M2)**.

## 7. Open items and team actions

| Item | Current status | Action required |
|---|---|---|
| Laptop environment check | 1 of 6 verified | Five members run the verification script (Gate 1) |
| First CI run on GitHub | Pipeline ready; Week-2 work on a branch, not yet pushed | Push and open a pull request; CI must pass (Gate 1) |
| Gate 2 sign-off | All criteria met | WS2 and WS4 sign |
| Legal research (10 facts) | 5 with official evidence, 5 escalated | WS4 confirms; second member reviews |
| E-Commerce Amendment Rules 2026 (in force 1 Jan 2027) | Changes rules that step 3 relies on mid-project | **Decision requested:** WS4 + mentor, how content handles the date |
| Specification findings O-6, O-7 | Official-domain list incomplete; no storage yet for "verify" flags | Specification change before Week 3 import and drafting |
| Dataset v2 | Tooling ready; 0 of 300 rows | WS3 assigns authors; members write (not generated) |
| Mentor input (O-1, O-4) | Open | Deployment server availability (needed Week 5); whether user studies need ethics approval (needed Week 6) |

## 8. Roadmap from here

| Weeks | Focus | Gate / milestone |
|---|---|---|
| 3–4 | Repositories, import, auth/audit, slice drafts, classifier package, first screens; lifecycle, review round 1, journey engine on fixtures, classifier in the API, question flow, API contract freeze | Contract frozen (W4) |
| 5–8 | First slice becomes end to end: Release 1, retrieval, reviewed explanations, Tier-A journey, checklist, staging | G3 (W6), **G4 = M2 (W8)** |
| 9–12 | Salary, tenancy, cyber-fraud and police-complaint journeys through the same components (non-AI workflows) | **G5 = M3 (W12)** |
| 13–16 | Retrieval evaluation, grounding study, decision on the optional local LLM | **G6 = M4 (W16)** |
| 17–20 | Security, accessibility, usability, legal re-validation, final deployment, submission | G7–G8, **G9 = M5 (W20)** |

## 9. Team

WS1 Frontend: **Veronica** · WS2 Backend & knowledge: **Swastik Singh** · WS3 ML: **Harsh Pawar** · WS4 Legal knowledge: **Vishal Baniwal** · WS5 Database, infrastructure & security: **Mohit** · WS6 Integration & QA: **Hardik Saini**. Every member reviews at least one life event (two-person rule).

## 10. Mentor takeaway

- The project has moved from feasibility and architecture into **production implementation**. The runnable foundation exists and is tested.
- The legal-knowledge rules (structure, integrity, review, immutability) are now **executable and enforced by software and the database**.
- The **first citizen-facing workflow** (consumer refund) is the next visible milestone, with screens from Week 3 and the full slice at Week 8.
- Work is **gated**: legal correctness, security and the offline/local-only requirement are verified before scope expands. Two Gate 1 actions are open, and three items need mentor input (§7).
