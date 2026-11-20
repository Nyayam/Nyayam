# Nyayam Pre-Implementation Baseline

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Date | 2026-09-24 |
| Revised | 5 Oct 2026: rendering layers and the Advanced Visualization Layer (DEC-056, [ADR-0013](ADR/ADR-0013-advanced-visualization-layer.md)); scroll-driven motion (DEC-057). |
| Inputs | Approved report (`KanoonSetu_Capstone_Report.md/.pdf`, 18 Sep 2026); [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md); Interactive Legal Learning Scope Audit (delivered in the sprint conversation, 24 Sep 2026 — not stored as a file); [TECHNICAL_SPECIFICATION.md](TECHNICAL_SPECIFICATION.md); [ADR/](ADR/README.md); [KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md); [API_SPECIFICATION.md](API_SPECIFICATION.md); [BACKLOG.md](BACKLOG.md); [TESTING_STRATEGY.md](TESTING_STRATEGY.md); [TEAM_WORKSTREAMS.md](TEAM_WORKSTREAMS.md) |
| New inputs in this pass | (1) Team decision: **no TypeScript**; frontend is React + JavaScript/JSX + Vite + Tailwind + Framer Motion, GSAP and React Flow where justified. (2) Team direction: make the existing visual journey genuinely interactive, without rewriting project history. |

**What this document is.** One reconciled baseline for review before any production code is written. It does **not** modify the approved report, does **not** accept any ADR (all remain *Proposed*), and does **not** add animation or a learning mode to the MVP. Where it differs from an earlier sprint document, this document is the proposal and the earlier file is listed for a later update in §14.

**Classification used throughout**

| Tag | Meaning | Who can approve |
|---|---|---|
| **R** | Approved requirement — stated in the approved report | Already approved |
| **E** | UX enrichment — a richer way of meeting an approved requirement; adds no legal content type and no new product capability | Team (mentor informed, §11) |
| **P** | Proposed addition — new behaviour, content or capability not in the report | Team **and mentor** before it is scheduled |
| **F** | Future scope — named in report §11.3 / §29, or outside the MVP | Not scheduled unless the mentor asks |

---

## 1. Final agreed product interpretation

Nyayam is a **situation-first legal navigation product** for Indian citizens. It is not a chatbot and not an e-learning platform.

1. **A citizen describes a real-life legal problem** in their own words ("the seller is refusing my refund").
2. **The system understands the situation.** A locally run classifier proposes a supported life event with a confidence level. The citizen always confirms it or picks another option, and unsupported situations are told so honestly (FR1–FR4).
3. **The system connects it to structured, reviewed legal knowledge.** A few closed clarifying questions select the applicable branch (FR5). The deterministic journey engine then assembles rights, duties, steps, documents, authorities and time rules from a published, two-person-reviewed release of the knowledge graph (FR6–FR8).
4. **The system presents the resulting legal journey visually and interactively** (FR9, FR10):
   - an overview of the whole route, with a clear "you are here" marker;
   - step cards that open on demand;
   - decision points the citizen can select to see each option;
   - time rules shown with the step they belong to;
   - a checklist that progresses as the citizen ticks items.
5. **For every step the citizen can find out, in short plain language:**
   - what the step means;
   - why it matters;
   - what they need to have ready;
   - who is involved;
   - what time limit applies;
   - what comes next.

   Every legal statement has a clickable citation to the verbatim source and a "last reviewed" date (FR12).
6. **AI stays downstream and constrained.** "Explain this step" (FR11) shows the reviewed plain-language summary with verbatim source excerpts. A small local generative model is an optional, validated paraphrase that is **off by default** (ADR-0008, pending mentor decision D5). AI never decides the life event without the citizen's confirmation. It never decides rights, duties, authorities, timelines, documents or branches, and never produces the route.

**The interactivity is there to help the citizen understand their own journey.** It is not a separate curriculum. The citizen should leave with:
- the six things the report promises (§13): rights, duties, documents, authority, sequence, next action;
- **understanding why each step exists and what follows it.**

**What Nyayam is not, in this baseline:**
- a free-form Q&A chatbot;
- a course, lesson or quiz platform;
- a gamified app;
- a generator of stories or legal content;
- a legal-advice or outcome-prediction service (report §18.1).

---

## 2. Requirement classification

"Existing requirement" cites the approved report. The MVP column uses the backlog priorities: **P0** = MVP, **P1** = after the first slice's Definition of Done if time allows, **P2** = extended, **P3** = future.

| Feature | Existing requirement | UX enrichment | New scope | Future scope | MVP? |
|---|---|---|---|---|---|
| Visual journey | **R** — FR9 "display the journey visually as steps and a flow or timeline view"; §11.1; M5 | — | — | — | **Yes (P0)** |
| Interactive step cards (open/close, sections inside) | FR9, FR6, FR7, FR11 (the content they display) | **E** — step cards with disclosure sections, per §6 "minimal text, maximum clarity" | — | — | **Yes (P0)** |
| Decision points | **R** — FR8 "including decision points"; §9 "showing options at decision points"; FR5 branch selection | **E** — decision points are selectable: choosing an option focuses its branch; every applicable option stays visible | — | — | **Yes (P0)** |
| Interactive timeline / flow | **R** — FR9 flow or timeline view | **E** — current-step highlight, select-to-open, graph view with pan/zoom (ADR-0002) | — | — | **Yes (P0)**: list/timeline primary, graph view secondary |
| "You are here" / current step | Not stated (the report has "progress marked" only for Extended FR18) | **E** — computed on the client from steps the citizen marks done; not stored on the server | — | Persistence across visits is **FR18 (Extended)** | **Yes (P0)**, client-side only |
| Progressive disclosure | Implied only: §9 "Explain: On request"; §6 minimal text | **E** — summary first; detail, sources and explanation on demand | — | — | **Yes (P0)** |
| Clickable citations | **R** — FR12; §16.4 step 9 "clickable citations" | — | — | — | **Yes (P0)** |
| Checklist | **R** — FR10; §11.1 "can be ticked off" | **E** — ticks update step progress and the "you are here" marker | — | Saved progress is FR18 (Extended) | **Yes (P0)**, client-side tick state |
| Rights/duties/documents/authority/timeline relationships shown visually | **R** — FR6, FR7; §11.1 rights and duties "shown together" | **E** — grouped per step, with a visible link from document and authority to their step | — | — | **Yes (P0)** |
| "Why this matters" | Not stated. Closest existing data: `Document.purpose` (required), `Procedure.expected_outcome`, `Duty.consequence_if_missed`, Timeline objects | **E** if built only from existing reviewed fields | **P (small)** if the proposed reviewed field `why_it_matters` is added (§8 D-1) | — | **Yes (P0) from existing fields**; the new field is P0 only if the team approves it (decision T3) |
| Animated transitions — functional (expand/collapse, card enter/exit, focus the selected branch) | None | **E** — only as implementation polish: carries no information, ≤ 250 ms, removed under reduced motion (§6 class M0) | Anything beyond class M0 | — | **Not a requirement.** Allowed in P0 only if the team approves decision T4 |
| Animated explanation (motion that conveys a relationship or state change) | None (audit: absent from every source) | — | **P** — §6 class M1 | — | **No.** P1 at the earliest, after mentor approval (M4) |
| Scenario walkthrough (a worked example of one fictional citizen) | None. The report's §13 example illustrates system behaviour; it is not a user-facing feature | — | **P** — needs a new reviewed content type (§8 D-2) | A broad scenario-learning system is F | **No.** P1 at the earliest, after mentor approval |
| What-if interaction ("what if I had answered differently?") | Nearest: FR5 (answers select the branch); §11.2 act/delay view is **Extended** | **E**-adjacent: re-answering questions already works in P0 (idempotent `PUT /answers`) | **P** — side-by-side comparison without losing the citizen's answers needs `POST /journeys/preview` (§9 A4) | Act/delay consequence forecasting stays §11.2 Extended (backlog E4-7, P2) | **No** as a dedicated feature (P1, team approval; inform mentor). Re-answering is P0 |
| Glossary / explaining legal terms in place | Not stated. Terms that are knowledge objects (authorities, documents, rights) are already explained by their own `plain_summary` | **E** for terms that are knowledge objects (tap to open) | **P** for other terms — needs a `Term` type (§8 D-3) | — | Object-backed terms **yes (P0)**; separate glossary **no (P1/P2, needs approval)** |
| Lessons | — | — | — | **F** — report §11.3, §29 "citizen learning mode with short lessons" | **No** |
| Quizzes | — | — | Not in any approved source | **F** — only as part of a learning mode | **No** |
| Gamification | — | — | Not in any approved source (NyayaSetu's "gamified" mode was not carried into the report) | **F** | **No** |
| Learning Mode | — | — | — | **F** — report §11.3, §29 | **No** |
| Generated educational stories | — | — | Conflicts with ADR-0008 and invariant R0 (no generated legal content reaches citizens without review) | Not planned | **No** |

**Two consequences of this table**

1. The P0 interactive experience is built entirely from rows tagged **R** and **E**. It needs no new legal content type. The one proposed field (`why_it_matters`) is optional.
2. Everything tagged **P** waits for approval **and** for the first slice's Definition of Done ([TESTING_STRATEGY.md](TESTING_STRATEGY.md) §15). None of it is on the critical path.

---

## 3. Frontend technology baseline

### 3.1 Stack

| Item | Role | Tier | Notes |
|---|---|---|---|
| **React** (current stable at Week 1, pinned in the lockfile) | UI library | Core | Unchanged from ADR-0002. Removing TypeScript is not a reason to change framework. |
| **JavaScript (ES2022+) with JSX** | Language | Core | `.jsx` for components, `.js` for logic. **No TypeScript files and no TypeScript compiler in the build or CI.** |
| **Vite** | Dev server and build | Core | Static SPA served behind the API's reverse proxy (ADR-0002, ADR-0012). |
| **React Router** | Routing | Core | Already in the tech spec; `/` citizen, `/admin` console. |
| **Tailwind CSS** | Styling | Core | Replaces the "CSS modules/Tailwind" choice left open in ADR-0002. Emits a static stylesheet, which is compatible with the strict CSP (§3.4). Design tokens (colours, spacing, step-kind colours checked for contrast) live in the Tailwind theme. |
| **Headless accessible primitives** (Radix UI *or* React Aria Components; one, chosen in Week 1) | Disclosure, dialog, tabs, focus management | Core | Already proposed in ADR-0002. Kept because accessible disclosure, dialogs and focus handling are what the step cards, citation viewer and decision screens need. Both libraries work from plain JavaScript. *W1 result (DEC-049, `DECIDED (W1)`, confirmation O-5 open): both violate the strict CSP; native HTML primitives are used instead.* |
| **Framer Motion** | Class M0 transitions (and class M1 motion if approved) | Core, used sparingly | Now published as **`motion`** (`motion/react`); pin whichever package name is current at install. Used through one wrapper module (§6.5) so that reduced-motion rules are applied in one place. |
| **React Flow** (`@xyflow/react`) | Secondary journey graph view | Core, lazy-loaded | Only for the graph view (backlog E6-5). The list/timeline view is plain React + Tailwind and stays the primary, accessible view. Loaded on demand, outside the citizen's critical path. |
| **GSAP** | Choreographed multi-step sequences | **Conditional — not installed in the MVP skeleton** | Added only when an **approved** complex sequence (DEC-042) needs choreography that Framer Motion cannot express simply: a class-M1 sequence (for example, a scenario walkthrough stepping through a branch), or a pinned or scrubbed scroll overview under DEC-057. Lazy-loaded, confined to `src/motion/sequences/` by a lint rule. GSAP is free to use but under its own licence, not an OSI licence; confirm the licence terms at adoption. |
| **Advanced Visualization Layer** (any suitable rendering technology: e.g. Canvas 2D, WebGL, WebGPU, three.js, React Three Fiber, OGL) | Specific legal-understanding experiences that the core layer cannot express as well | **Conditional — nothing installed** | DEC-056, [ADR-0013](ADR/ADR-0013-advanced-visualization-layer.md): feature-scoped, loaded on demand, never in the initial citizen bundle; semantic DOM equivalent and fallback; CSP and local-only unchanged; production use only as an approved Tier-B feature; review-only experiments under ADR-0013 requirement 9. |
| **Zod** | Runtime validation at the API boundary | Core (small) | The one new dependency, added to compensate for removing TypeScript (§3.3). |
| **ESLint** (flat config) with `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `eslint-plugin-react-refresh` | Static checks | Core | `jsx-a11y` catches accessibility mistakes at authoring time. |
| **Vitest + React Testing Library, Playwright, axe-core** | Tests | Core | Unchanged from ADR-0002 / TESTING_STRATEGY. |

**Not introduced:** Next.js, a state-management library (React state plus a small context is enough for one journey), a CSS-in-JS runtime, a second animation library beyond Framer Motion and conditional GSAP in the core layer (the Advanced Visualization Layer is governed by DEC-056), a UI kit with its own visual theme.

### 3.2 Why TypeScript is no longer part of the stack

- **It is a team decision within the report's freedom.** Report §21 leaves the stack to "feasibility, performance, integration requirements, project scope and team expertise". Removing TypeScript changes no requirement and needs no mentor approval.
- **What we lose:** compile-time checking that the frontend uses the API's field names and shapes correctly, and the generated TypeScript client (T-API-02, ADR-0002 "TypeScript types generated from the backend OpenAPI document").
- **Why the loss is acceptable:** the backend keeps **FastAPI + Pydantic** as the single typed contract. The citizen API surface is small (about eight endpoints). Most of the risk is contract drift, which can be caught with the runtime and contract checks below instead of a type system.

### 3.3 Compensating controls (kept deliberately small)

| Control | What it does | Replaces |
|---|---|---|
| **Pydantic + OpenAPI + T-API-01** (unchanged) | Backend is the source of truth for every response shape | — |
| **One API client module** (`src/api/`) | The only place that calls `fetch`. Parses every response with a Zod schema for that endpoint. On a mismatch: logs it, shows the standard error state, never renders partially valid legal content. | Generated TS client |
| **Contract fixture test** (new T-API-05) | Backend integration tests save real JSON responses as fixtures. A frontend test parses every fixture with the matching Zod schema. CI fails if the backend changes a shape the frontend depends on. | T-API-02 "generated TypeScript client compiles" |
| **JSDoc on shared functions and hooks** | `@param` / `@returns` for editor hints and documentation. **Not** type-checked in CI (that would reintroduce the TypeScript compiler through `checkJs`). | Type annotations |
| **ESLint** as the CI "static check" step | Replaces the "type-check" step in backlog E0-4 | `tsc --noEmit` |
| **No PropTypes** | React 19 removed runtime `propTypes` checking, so PropTypes are not a real safeguard. Component inputs are covered by component tests instead. | — |

### 3.4 Compatibility checks to run on the Week-1 skeleton (not yet verified)

- **CSP.** [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) sets `style-src 'self'` and `script-src 'self'`. Tailwind's static CSS and React's style updates through the DOM are compatible. Some animation features inject `<style>` elements at runtime and would be blocked. Verify Framer Motion (e.g. `AnimatePresence` pop-layout mode), React Flow and, if adopted, GSAP under the production CSP. Either avoid the features that inject styles or pass a nonce. **Do not loosen the CSP.**
- **Bundle size.** Measure the citizen route's initial JavaScript with React, Router, Tailwind, the headless library and Framer Motion. React Flow and GSAP must not be in the initial bundle (§6.6).

---

## 4. UX principles

Each principle is binding for P0 and has a verification method (tests in §10).

| # | Principle | Rule | Verified by |
|---|---|---|---|
| U1 | **Situation first, law second** | Screens use the citizen's words and life-event names. Section numbers appear only in citations. | Content review; usability |
| U2 | **Minimal text** (report §6) | Each step card shows title and `plain_summary` first. Nothing else is expanded by default except on the current step. | UI review; comprehension test |
| U3 | **Progressive disclosure, never concealment** | Detail opens on demand, but **essential information is never hidden**. The step list, the current step, mandatory documents, time limits and the disclaimer are always visible without interaction. | T-UX-03 |
| U4 | **Visual-first, text-complete** | Every visual (timeline, graph, highlight, motion) has an equivalent in the list view. The list view alone must be enough to use Nyayam. | T-A11Y-03 parity test |
| U5 | **One decision at a time; the whole route always in view** | One clarifying question per screen on mobile (backlog E6-3). One step card expanded at a time on mobile. The journey overview is never hidden — "one concept at a time" never means hiding the shape of the route. | E2E; usability |
| U6 | **Clear "you are here"** | Exactly one current step, shown visually *and* in text ("Step 3 of 8 — you are here") *and* with `aria-current="step"`. | T-UX-05; T-A11Y-04 |
| U7 | **Action-oriented** | Every step card begins with what to do (`action`). The journey ends with the checklist and the next action, not with a paragraph. | Content review |
| U8 | **Show relationships** | Documents, authorities and time limits appear *inside* the step they belong to, and the checklist links back to the step. The citizen never has to cross-reference lists. | UI review |
| U9 | **Options, not instructions** (report §6) | At a citizen-choice decision point every applicable option stays visible. Selecting one only focuses it and never removes the others. No option is presented as recommended unless the reviewed content says so. | T-UX-02 |
| U10 | **Explain on demand** (report §9) | "Explain this step" is a button on each step, never automatic. The reviewed summary is always shown before any computer-generated text (ADR-0008). | E2E |
| U11 | **Every legal statement comes from reviewed data** | UI copy (labels, helper text, empty states) never states law. Any sentence about rights, duties, time limits, authorities or outcomes must come from a published knowledge object with a citation. | Microcopy review checklist (T-UX-08) |
| U12 | **No false certainty** | `may_apply` steps look visibly different and say which answer they depend on. Time limits are shown as the rule and its starting point, **never** as a computed calendar date (we do not collect dates, and deadline calculation is not in scope). | T-UX-06 |
| U13 | **Motion supports comprehension, never decoration** | Only the uses allowed in §6. Motion never carries information that is not also present as text. | §6 rules; T-MO-* |
| U14 | **A full non-animated equivalent always exists** | With reduced motion (OS setting or in-app toggle) every feature works and shows the same content. | T-MO-01, T-MO-02 |
| U15 | **Keyboard and screen-reader path is first-class** | Every interaction is operable by keyboard with visible focus. The screen-reader path is the list view (the graph is `aria-hidden` with a link to the list, per ADR-0002). | T-A11Y-* |
| U16 | **Honest boundaries always present** | Disclaimer at first use and beside explanations (FR14). Legal-aid pointer on out-of-scope, fallback and completion screens. | E2E |

---

## 5. Interactive journey model

### 5.1 Flow

```
Situation (free text)                         FR1
  → Understanding (propose life event; citizen confirms or picks)   FR2–FR4
  → Clarification (≤ 5 closed questions, one per screen on mobile)  FR5
  → Journey overview  ── list/timeline (default) | graph (optional view)   FR8, FR9
       │  "you are here" = first applicable step not yet marked done
       ▼
  Step card (current step open by default)
       ├─ What to do ............ Procedure.action
       ├─ What this means ....... Procedure.plain_summary
       ├─ Why it matters ........ (see 5.3 — existing fields, or proposed why_it_matters)
       ├─ What you need ......... REQUIRES → Document(name, purpose, mandatory)
       ├─ Who is involved ....... HANDLED_BY → Authority(name, role, contact_channels)
       ├─ Time limit ............ HAS_TIMELINE → Timeline(statement, duration, anchor)
       ├─ Sources ............... CITES → passage (clickable citation viewer)   FR12
       ├─ Explain this step ..... POST /explanations (on demand)               FR11, FR13
       └─ What comes next ....... NEXT_STEP labels; Procedure.expected_outcome
  → Decision point (step_kind = decide)
       ├─ condition branch: already decided by an answer → "Because you said: Online" [change answer]
       └─ citizen-choice branch: all applicable options shown; select to focus one   (U9)
  → Checklist (derived, tickable; ticks advance "you are here")          FR10
  → Completion: outcome and appeal steps, checklist summary, legal-aid pointer, disclaimer   FR14
```

### 5.2 Step states (what the UI must be able to show)

| State | Source | Exists today? |
|---|---|---|
| `applies` | Journey engine | Yes (`applicability`) |
| `may_apply` (depends on an "unknown" answer) | Journey engine | Yes (`applicability`, `unknown_conditions`) |
| `already_done` (e.g. the citizen answered "yes, I have written to the seller") | Journey engine, from answers | **No — open decision T2.** The first-slice draft is inconsistent: its question table says step 2 becomes "done", while its step table omits step 2 when `contacted_seller = yes` ([FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md) §4, §5 S2). Recommendation: show it as done (it helps the citizen see where they are). This needs a Condition-driven `applicability: already_done` value, i.e. an API enum addition. |
| `current` | Client: first `applies`/`may_apply` step not marked done by the citizen | Client-side only |
| `marked_done_by_citizen` | Client tick state | Client-side only (FR18 persistence is Extended) |
| `focused_branch` | Client: the citizen's selection at a citizen-choice decision point | Client-side only; changes no legal content |

**Where client state lives (decision T5).** Recommendation: React state mirrored to `sessionStorage`, so a page reload does not lose ticks. It is cleared when the tab closes or the citizen presses "Clear this journey". No `localStorage` by default, because the journey reveals a sensitive situation on a possibly shared phone. This is consistent with report §18.2 data minimisation. Server-side persistence remains FR18 (Extended, needs accounts).

### 5.3 Mapping to the existing knowledge model

| UI element | Data | Status |
|---|---|---|
| What to do | `Procedure.action` (required) | **Exists** in the model. **Not in the current journey response example**, so needs adding (§9 A1). |
| What this means | `plain_summary` (required, reviewed) | Exists, and is in the response |
| Why it matters | `Document.purpose` (required), `Procedure.expected_outcome`, `Duty.consequence_if_missed`, linked Timeline | Exists in the model; `purpose`, `expected_outcome` and Timeline details are not in the response example (§9 A1). A dedicated field is **proposal D-1** (§8). |
| What you need | `REQUIRES` → Document (`name`, `purpose`, `mandatory`) | Exists; the response lacks `purpose` (§9 A1) |
| Who is involved | `HANDLED_BY` (`role`) → Authority (`name`, `authority_kind`, `contact_channels`) | Exists; the response lists authorities without `role`/channels (§9 A1) |
| Time limit | `HAS_TIMELINE` → Timeline (`statement`, `duration`, `anchor`, `extendable`) | Exists; the response lists timelines without fields (§9 A1) |
| What comes next | `NEXT_STEP` (`order`, `label`), `expected_outcome` | Exists (`next[]` in the response) |
| Why this step appears ("Because you said …") | `APPLIES_IF` Condition evaluated against answers | The engine evaluates it, but does not return it. Proposal **A2**: additive `applies_because` field (§9). |
| Condition vs citizen-choice decision | A `decide` step with more than one applicable outgoing edge = choice; one applicable edge = decided by answers | **Derivable** from the existing response; no new data |
| Rights and duties with the journey | `HAS_RIGHT`, `HAS_DUTY` | Exists, and is in the response |
| Checklist | Derived from the journey | Exists (`GET /journeys/{id}/checklist`) |
| Citation viewer | `GET /sources/{id}/passages/{pid}` | Exists |
| Explanation | `POST /explanations` | Exists |
| Scenario walkthrough | — | **New type needed** (D-2, proposed, not MVP) |
| Glossary for non-object terms | — | **New type needed** (D-3, proposed, not MVP) |
| Motion | — | **Presentation only.** Nothing about animation is stored in the knowledge model, which stays presentation-neutral. |

**Conclusion:** the P0 interactive journey can be powered by the existing knowledge model. The API needs a few **additive** fields (A1–A3); no new knowledge type is required.

---

## 6. Animation strategy

### 6.1 Two classes of motion

| Class | Definition | Status |
|---|---|---|
| **M0 — functional transition** | Motion that only smooths a change the citizen caused (a card opening, an item leaving, the view scrolling to the selected branch). Removing it loses no information. | **E.** Allowed in P0 **only if the team approves decision T4**. Not a requirement. |
| **M1 — explanatory motion** | Motion intended to *convey* something: a relationship, a consequence, a branch or a sequence (e.g. a scenario walkthrough stepping through the route). | **P.** Needs mentor approval (M4). Not before the first slice's Definition of Done. |

### 6.2 Where motion is useful

| Use | Class | Purpose | Limit | Reduced-motion behaviour |
|---|---|---|---|---|
| Step card expand/collapse | M0 | Keeps the eye on the opened content | ≤ 200 ms, height/opacity | Instant open/close |
| Cards entering/leaving after an answer changes | M0 | Shows which steps appeared or disappeared | ≤ 250 ms; a text notice ("2 steps added because …") is always shown and announced through an `aria-live="polite"` region | Instant, with the same text notice |
| Highlighting the current step | M0 | "You are here" | One transition ≤ 250 ms; **no looping pulse** | Static highlight |
| Checklist tick → progress update | M0 | Links the action to progress | ≤ 200 ms | Instant |
| Focusing a selected branch at a decision point | M0 | Shows where the chosen option leads | ≤ 300 ms scroll/emphasis; the other options stay visible | Instant scroll and emphasis |
| Revealing a relationship (a document's purpose linking to its step; a time limit attaching to its step) | M1 | Explains a relationship | Citizen-triggered only | Static diagram plus text |
| Branch explanation (condition → which branch applies) | M1 | Explains why the route differs | Citizen-triggered; ≤ 5 s total, or step-through controls | Step-through with Next/Previous buttons, no motion |
| Scenario walkthrough | M1 (needs D-2) | Worked example | Always step-through (Next/Previous), never autoplay | Same steps, no motion |

### 6.3 Where motion must NOT be used

- Decoration: parallax, ambient backgrounds, animated illustrations, attention-seeking loops.
- Legal content that only appears *after* an animation. All text is in the DOM and visible when the view is rendered (U3).
- Anything that delays reaching the journey, the checklist or the disclaimer: no animated intros, splash screens or staged reveals of the route.
- Forecasting outcomes (e.g. an animation implying "you will get a refund"). Report §18.1: the platform does not guarantee outcomes.
- The clarification questions and the confirmation of the life event. These must be instantly readable.
- Autoplay of any kind, including scenario walkthroughs.
- Scroll-jacking (taking over, re-mapping, snapping against or trapping the reader's scrolling), and any scroll-linked motion that hides, fades below contrast, delays or controls access to essential information. *Revised 5 Oct 2026 (DEC-057):* the earlier wording "motion tied to scroll position" contradicted the approved MEP §11.2 "Scroll overview" class. Scroll-driven progress or overview cues are allowed only as that class (P1, if kept): all text present and at full contrast at every scroll position, the reader's scrolling never altered, CSS scroll-driven first, and a static list under reduced motion or where unsupported.

### 6.4 Accessibility and safety rules for motion

| Rule | Basis |
|---|---|
| Respect `prefers-reduced-motion` **and** provide an in-app "Reduce motion" toggle (saved per viewer in `localStorage` — a convenience only, never legal data) | WCAG 2.1 SC 2.3.3 (AAA) adopted as our rule |
| No content flashes more than three times per second; no flashing at all by design | SC 2.3.1 (Level A) |
| No automatically moving content longer than 5 s; if a class-M1 sequence ever moves on its own, it has Pause/Stop | SC 2.2.2 (Level A) |
| Every class-M1 animation has a text equivalent: the same statements, from the same reviewed objects, shown as text in the step card or the list view | U4 |
| Focus never moves because of an animation; focus changes only when the citizen acts, and is never lost when an element leaves | SC 2.4.3 |
| Expand/collapse controls expose `aria-expanded` and `aria-controls` | SC 4.1.2 |
| State changes caused by animations are also announced in text (live region) | SC 4.1.3 |

### 6.5 Implementation rules

- **One motion module** (`src/motion/`) holds duration and easing tokens, a `useMotionAllowed()` hook (OS setting OR in-app toggle), and wrapper components. `MotionConfig reducedMotion="user"` wraps the app. Components do not call animation libraries directly; an ESLint `no-restricted-imports` rule enforces this.
- **Order of preference:** a CSS/Tailwind transition, then Framer Motion (for enter/exit and layout changes), then GSAP (only for an approved M1 sequence that needs a choreographed timeline).
- Animate only `transform` and `opacity` where possible. Avoid animating layout properties on long lists.

### 6.6 Performance on low-end phones

The targets below are **proposed**: they have not been measured and are to be confirmed on the Week-1 skeleton. *Superseded for the bundle by DEC-048 (initial citizen JS ≤ 90 KB brotli; interaction latency ≤ 150 ms; no frame interval > 50 ms during M0 on the 6× profile).*

| Measure | Proposed target | How measured |
|---|---|---|
| Citizen route initial JS (gzipped) | Budget set in Week 2 from the measured skeleton; CI fails if exceeded by more than 10% | Vite build report in CI |
| React Flow, GSAP, admin console, any Advanced Visualization Layer module (DEC-056) | Not in the citizen initial bundle | Build report |
| Long tasks during any M0 transition | None > 50 ms (the standard long-task threshold) on a 4× CPU-throttled mobile profile | Playwright + Chrome DevTools trace |
| Journey render with the slice's ~10 steps | Interactive without jank on the throttled profile, and on at least one real low-end Android phone owned by a team member | Manual check per iteration |

No automatic motion switching based on detected frame drops is proposed. The M0 limits keep motion cheap, and the citizen can turn it off with the toggle.

---

## 7. Architecture impact

**Summary:** no architectural change. The changes are confined to:
- the frontend stack (revision of ADR-0002);
- additive API response fields;
- one optional knowledge field;
- optional, not-yet-approved content types for P features.

| Area | Change? | Detail |
|---|---|---|
| Knowledge model | **None for P0.** Optional field D-1. New types D-2/D-3 only if P features are approved (each needs an ADR, per KNOWLEDGE_MODEL rule 6). | §8 |
| Journey engine | **No logic change.** It stays a deterministic, pure function of (release, life event, answers) with no ML import (rule A1). It may additionally return `applies_because` (A2) and `already_done` (A3), both deterministic outputs of the Conditions it already evaluates. | Golden and exhaustive tests extend to the new fields (§10). |
| API | Additive fields A1–A3 in `GET /journeys/{id}`. Optional stateless `POST /journeys/preview` (A4, P). No redesign. | §9 |
| Frontend | ADR-0002 revised: JavaScript/JSX, Tailwind, Framer Motion, conditional GSAP, Zod at the boundary. The list/timeline view stays primary; the React Flow graph stays secondary and `aria-hidden`. | §3 |
| Retrieval | **None.** Step-scoped, dense-primary retrieval serves "Explain this step" exactly as specified in RAG_SPECIFICATION. | — |
| Explanation layer | **None.** Reviewed summary plus verbatim excerpts (P0); LLM optional, off by default, behind the two-rater gate (ADR-0008). Invariant R0 is reaffirmed: the explainer cannot add, remove or reorder steps, and its text appears only inside the step's explanation panel. **"Why it matters", scenario captions and glossary text are never generated at runtime.** | — |
| Security/privacy | Client progress state in `sessionStorage` only (T5). CSP unchanged (§3.4). No new external calls; all assets self-hosted. | SECURITY_SPECIFICATION to note client-side state |
| Testing | New UX, motion, accessibility-parity and comprehension tests; the contract test changes from "TS client compiles" to Zod fixture parsing. | §10 |
| Accessibility | Stronger: principles U3–U6, U13–U15 and motion rules §6.4 added to the existing WCAG 2.1 guidance (no conformance claim). | §6.4, §10.3 |
| Deployment / infrastructure | **None.** Same static build behind the reverse proxy; same Docker Compose. | — |

**Invariants restated (unchanged):**
- The journey engine is deterministic and ML-free.
- AI never determines rights, duties, authorities, documents, timelines, branches or the route.
- Only published, two-person-reviewed content reaches citizens.
- Every legal statement is cited.
- The LLM is optional and off by default unless the approval gate is met.

---

## 8. Data-model impact

**Can the interactive UX be powered entirely from the current model?** **Yes for P0.** Every P0 element in §5.3 maps to an existing object, field or relationship, is derivable from them, or is client-only state. The gaps are in the **API response** (fields that exist in the model but are not yet returned), not in the model.

Proposed additions:

### D-1 `why_it_matters` — optional field on the Procedure payload (not a new type)

| | |
|---|---|
| Why | "Why does this step matter?" is the one comprehension question the model does not answer directly for every step. `expected_outcome` says what a step achieves, not why it is needed. Existing fields cover documents (`purpose`) and duties (`consequence_if_missed`), not steps. |
| Content | ≤ 200 characters, citizen-readable, e.g. "Writing to the seller first gives you a record that you tried to resolve it." |
| Legal review | Same rules as `plain_summary` ([KNOWLEDGE_MODEL.md](KNOWLEDGE_MODEL.md) §7.3): it must be supported by a passage the step cites, must add no promise, outcome or advice, and no number absent from the passage. If no source supports a reason, **leave it empty**; the UI then falls back to `expected_outcome` and linked Timeline/Duty text, or hides the section. Never generated at runtime; drafts may come from the authoring assistant (E5-16) only if that is approved, and are then reviewed as normal. |
| API impact | One additive optional field in the step object of `GET /journeys/{id}` |
| Testing impact | Validator rule: numbers and section references in `why_it_matters` must appear in the cited passage (same check as `plain_summary`). Review-checklist item. UI test: the section is hidden when the field is empty. |
| Classification | **E** (it enriches the explanation of existing steps). **MVP-eligible if the team approves T3.** It adds authoring and review work on the critical path, so the legal owner must confirm capacity. |

### D-2 `WorkedExample` — new type (scenario walkthrough)

| | |
|---|---|
| Why | A scenario walkthrough needs a fictional situation, a fixed set of answers and optional per-step captions. None of these exists today. |
| Shape (sketch) | `life_event`, `situation_text` (≤ 300 chars, fictional, no real names or brands), `answers` (must equal one golden-journey scenario), optional `captions` {step_id → ≤ 150 chars}, `CITES` as for every object |
| Legal review | Two-person review of the whole example. Captions must not state outcomes ("she got her refund") or anything beyond the cited passages. Labelled "Illustrative example — your situation may differ". |
| API impact | `GET /life-events/{id}/examples`, and the journey for the example's answers via `POST /journeys/preview` (A4) |
| Testing impact | The example's answers must reproduce its golden journey exactly (T-JG-01). Caption validator (numbers/sections). Usability check that citizens do not confuse the example with their own journey. |
| Classification | **P** — needs an ADR, team approval and mentor approval (M4). Not MVP. P1 at the earliest. |

### D-3 `Term` — new type (glossary for terms that are not knowledge objects)

| | |
|---|---|
| Why | Terms like "cause of action" or "sufficient cause" appear in reviewed text but are not objects. Authorities, documents and rights already have their own `plain_summary` and need no glossary. |
| Shape (sketch) | `term`, `plain_definition` (≤ 200 chars), `CITES` |
| Legal review | As for `plain_summary` |
| API impact | Terms returned with the step, or `GET /terms?life_event=`. Terms are marked in reviewed text by the author (explicit markup), **not** auto-detected at runtime. |
| Testing impact | Every marked term resolves to a published `Term`; validator on definitions |
| Classification | **P** — ADR plus team approval. Mentor informed. Not MVP (P1/P2). |

**Not proposed:** any animation, layout or presentation metadata in the knowledge model; lesson, quiz or score types (F); generated content types.

---

## 9. API impact

| Need | Supported today? | Change |
|---|---|---|
| Interactive journey rendering | Mostly — `GET /journeys/{id}` returns steps, `next[]` with labels, `decision_points`, `applicability`, `unknown_conditions`, rights, duties, citations | **A1 (additive):** include fields that already exist in the model in each step: `action`, `optional`, `channel`, `expected_outcome`, `tips`, `why_it_matters` (if D-1). For documents: `purpose`, `mandatory`. For authorities: `role`, `authority_kind`, `contact_channels`. For timelines: `statement`, `duration`, `anchor`, `extendable`. This avoids one request per step. |
| Step details | `GET /knowledge/objects/{id}` exists | None — used for the citation viewer and object-backed term lookup |
| Decisions / branches | Yes (`next[]` labels, `decision_points`) | **A2 (additive):** `applies_because: [{question_key, answer_value, label}]` on steps and branches selected by a Condition, computed by the engine. Powers "Because you said: Online". |
| Already-done steps | No | **A3 (enum addition, pending T2):** `applicability: already_done` |
| Current step state | Not needed on the server | None — client-side (§5.2) |
| Checklist state | Client-side in P0 (API §4) | None. Persistence is FR18 (Extended). |
| Citations | Yes (`GET /sources/{id}/passages/{pid}`) | None |
| Optional what-if exploration | Partly: re-answering via idempotent `PUT /answers` changes the citizen's own journey | **A4 (P, optional):** `POST /journeys/preview` `{life_event_id, answers}` → journey. Stateless, same engine, same active release, nothing stored, rate-limited like `/situations`. Needed only for side-by-side comparison or D-2 examples. |
| Contract test | T-API-02 "generated TypeScript client compiles" | Replaced by **T-API-05** (Zod parsing of backend response fixtures) |

`meta.release_id` continues to accompany every citizen response, so any rendered journey — interactive or not — can be reproduced exactly.

---

## 10. Testing impact

New IDs extend [TESTING_STRATEGY.md](TESTING_STRATEGY.md). Existing tests are unchanged unless stated.

### 10.1 Functional tests

| ID | Test |
|---|---|
| T-JG-01/02 (extended) | Golden and exhaustive journeys also assert `applies_because` and `already_done` (A2/A3) |
| T-UX-01 | For each golden scenario, the steps rendered in the UI (ids, order, states) equal the engine output. The UI never adds, drops or reorders steps. |
| T-UX-02 | Selecting a citizen-choice option changes focus only: every applicable option remains in the DOM and visible, and no legal text changes |
| T-UX-04 | Checklist ticks: derived items match the journey; the tick → current-step update is correct; "Clear this journey" empties `sessionStorage` |
| T-UX-05 | Exactly one step is `current` at any time; it is the first applicable step not marked done |
| T-UX-06 | `may_apply` steps show their dependency text; no computed calendar date appears anywhere |
| T-API-05 | Every backend response fixture parses with the frontend Zod schema; a mismatch fails CI |
| T-API-06 (only if A4 is approved) | For any answers, `POST /journeys/preview` returns a byte-identical `journey` to `GET /journeys/{id}` with the same answers and release |

### 10.2 Visual / UI tests

| ID | Test |
|---|---|
| T-UX-03 | **Nothing essential is behind interaction or animation:** on first render, with no clicks, the step list, current step, its mandatory documents, its time limit and the disclaimer are visible |
| T-MO-01 | With reduced motion enabled, the full E2E flow passes and the visible text of every state equals the text with motion enabled (DOM text comparison) |
| T-MO-02 | Motion disabled entirely (test flag): every E2E scenario still passes, so no behaviour depends on animation callbacks |
| T-MO-03 | No element animates for longer than its class limit; no infinite animations; no flashing (automated check of computed animation durations and iteration counts on citizen pages) |
| T-UX-07 | Playwright screenshots of each journey state at 360 px and 1280 px, for review (visual regression) |
| T-PERF-UI-01 | Citizen bundle within budget; React Flow, GSAP and any Advanced Visualization Layer module (DEC-056) absent from the initial bundle; no long task > 50 ms during M0 transitions on the throttled profile |
| T-AVL-01 | For each Advanced Visualization Layer feature (ADR-0013): with the module blocked from loading, with the rendering technology unavailable, and with reduced motion, the page works, the semantic DOM equivalent is shown, and its text and accessibility tree equal those with the feature active. Added with the first approved feature |

### 10.3 Accessibility tests

| ID | Test |
|---|---|
| T-A11Y-01 (existing §13) | axe-core on every citizen state: no serious or critical violations |
| T-A11Y-02 | Keyboard-only walkthrough: input → confirm → questions → journey → open every section of a step → decision choice → checklist → explain → citation → back, with focus visible and never lost after transitions |
| T-A11Y-03 | **Screen-reader equivalence:** every statement available in the graph view, highlights or M1 motion is reachable as text in the list view (automated comparison of step ids and statements, plus an NVDA walkthrough) |
| T-A11Y-04 | `aria-current="step"`, `aria-expanded`/`aria-controls` on disclosures, live-region announcements for added or removed steps |
| T-A11Y-05 | 200% zoom and 320 px reflow; step-kind colour contrast; state is not conveyed by colour alone (icon or text too) |
| T-A11Y-06 (if any M1 is approved) | Step-through controls are keyboard-operable; Pause/Stop present on anything that moves on its own |

### 10.4 Comprehension and usability tests

Extends TESTING_STRATEGY §12. Pilot with the first slice (≥ 5 participants), final round with all life events.

- **Tasks (existing):** reach the journey; state the next step; find the documents; find the source of a statement; use "Explain this step".
- **Comprehension questions (new, per participant, on two named steps):** What does this step mean? Why does it matter? What do you need? Who handles it? What happens next? Is there a time limit? Scored against the reviewed content by two scorers using a rubric written *before* the sessions.
- **Also measured:** task completion without help (NFR Usability), time to journey, System Usability Scale, and number of times the participant was lost.
- **Honesty rule:** with 5–8 participants, results are reported as observations with counts, not as statistically significant improvements. No claim that interactivity "improves learning" is made without a comparison we have not planned.
- **If any P feature is approved,** the next usability round includes one task that uses it, plus a check that participants do not confuse a worked example with their own case.

### 10.5 Additions to the first slice's Definition of Done ([TESTING_STRATEGY.md](TESTING_STRATEGY.md) §15)

- **Item 7 (extended):** T-UX-01…06 pass on desktop and a 360 px viewport.
- **Item 8 (extended):** T-A11Y-02…05 pass; reduced-motion tests T-MO-01/02 pass.
- **New:** T-UX-03 (nothing essential hidden) passes; microcopy review (T-UX-08) finds no legal statement outside reviewed data.
- **Item 15 (extended):** the pilot usability session includes the comprehension questions of §10.4.

---

## 11. Mentor approval impact

| # | Decision | Who | Status / recommendation |
|---|---|---|---|
| D5 | **Explanation approach**: reviewed text primary; LLM optional and off by default behind a two-rater gate; LLM as authoring assistant considered | **Mentor** | Unchanged. Still required. It changes the emphasis of the report's "Explain" stage. |
| D6 | **Meaning of "own ML on local data"**: pre-trained open models run locally plus a team-trained classifier | **Mentor** | Unchanged. Still required. If the mentor means "trained from scratch only", the measured fallbacks apply (FEASIBILITY_REPORT §3). |
| D9 | **Deployment target** (university server or cloud VM; RAM available) | **Mentor** | Unchanged. Still required. Sets the model size and whether the LLM container fits. |
| M4 | **Interactive UX treatment** | See the three tiers below | **Not decided silently here — the team chooses one handling** |
| — | Frontend language (JavaScript instead of TypeScript) and the library list | Team | No mentor approval needed; report §21 leaves the stack to the team. Record it in the revised ADR-0002. |

**M4 in detail.** The scope audit concluded that Tier A (the core interactive journey) is a richer interpretation of FR5–FR12 and FR9/O4. The same audit recommended asking the mentor because "interactive understanding" will now be presented as a core product principle. Options:

| Tier | Content | Recommended handling |
|---|---|---|
| **A — core interactive journey** (rows tagged R/E in §2, class M0 only if T4 is approved) | Step cards, selectable decision points, "you are here", checklist progression, progressive disclosure, clickable citations | **Team approval is sufficient, but tell the mentor explicitly** in the same message as D5/D6/D9, with an invitation to object. Framed as "how we will implement FR9–FR12", not as new scope. Not silent. |
| **B — proposed enhancements** (class M1 motion, D-2 worked examples, A4 what-if comparison, D-3 glossary) | Needs new content types or new behaviour | **Mentor approval required** before scheduling. Even if approved, scheduled only after the first slice's Definition of Done. |
| **C — future** (Learning Mode, lessons, quizzes, gamification, broad scenario learning, generated stories) | Report §11.3 / §29, or never planned | Not scheduled. Raise only if the team wants to pull something forward, as a scope change. |

**Draft combined mentor message (for the team to edit):**

> Sir, before we start implementation we need your guidance on four points.
> 1. **Explanation.** Our tests of small local models found occasional errors that automatic checks could not catch. We propose that citizens see a human-reviewed plain-language summary with the exact source text, and that the local AI paraphrase stays optional and switched off until a two-person accuracy check passes. We could also use the local AI to *draft* summaries for our reviewers. Is this acceptable?
> 2. **"Own ML on local data".** We plan to use openly available pre-trained models run entirely on our machines, plus a classifier we train on our own dataset, with no external AI API. Is that what you intended, or should everything be trained from scratch?
> 3. **Deployment.** Will we have a university server or a cloud VM, and roughly how much RAM?
> 4. **Interactive journey.** We plan to implement the visual journey (FR9–FR12) as an interactive experience: expandable step cards, selectable decision points, a "you are here" marker, a progressing checklist and clickable sources. Animation, worked examples and a learning mode are **not** in the MVP. Please tell us if you see any problem with this. If you would like short worked examples or explanatory animations after the first working slice, we will propose them separately.

---

## 12. Updated implementation order

The order differs from the draft sequence in one respect. The first vertical slice is **end to end**: backend, the Tier-A interactive frontend, step-scoped retrieval and template explanation together. The slice's Definition of Done requires all of them, so retrieval and the template explainer come *inside* the slice, not after the frontend.

| # | Stage | Depends on | Owner(s) | Can overlap with | Exit gate |
|---|---|---|---|---|---|
| 0 | **Approval**: team decisions T1–T7 and D1–D4, D7, D8, D10; mentor answers D5, D6, D9 and acknowledges M4 | This document | WS6 + all | Stage 3a (legal research does not depend on approval) | Decisions recorded; ADR statuses updated by the team |
| 1 | **Repository and CI**: `git init`, monorepo layout, PR template, CI with ESLint, Ruff, tests, gitleaks, pip-audit, npm audit | 0 | WS6 + WS5 | 3a | CI green on an empty skeleton |
| 2 | **Docker, PostgreSQL + pgvector**: Docker verified on all six laptops; migration v1; **`offline` Compose profile with internal-only networks (§12A, L2)** | 1 | WS5 | 3a, 3b | `docker compose up` works for everyone, or a fallback is documented; offline profile starts with egress blocked |
| 3a | **Legal source research for the slice**: source register, resolve the [VERIFY] list, operative Commission limits | Nothing (starts in Week 1 because it is the critical path) | WS4 + reviewers | 0–2 | Sources registered with versions |
| 3b | **Knowledge schema and validator**: Pydantic models, YAML import, graph rules G1–G9, D-1 if approved | 1 (and 0 for D-1) | WS2 | 2, 3a | Example YAML validates; negative fixtures fail |
| 4 | **Verified legal content for the slice**: drafts → two-person review → release 1 | 3a, 3b | WS4 + all reviewers | 5, 6a | Release 1 activated (target Week 6) |
| 5 | **Backend foundation**: FastAPI skeleton, sessions, journey engine with integrity rules, A1–A3 fields, checklist | 2, 3b | WS2 | 4, 6a | Golden journeys pass on draft content |
| 6a | **Frontend foundation and wireframes**: Vite + React + JSX + Tailwind skeleton; motion module; Zod API client; CSP/bundle checks (§3.4); wireframes of the Tier-A journey built against **journey JSON fixtures** | 1, API contract for the slice | WS1 | 4, 5 | Wireframes reviewed; skeleton passes CI and the CSP check |
| 6b | **Classifier module** packaged behind `/situations`, dataset v2 writing by ≥ 4 members | 1 | WS3 + all | 4, 5, 6a | Module passes T-CL tests on the frozen set |
| 7 | **First vertical slice, end to end**: situation → confirm → questions → Tier-A interactive journey → checklist → step-scoped retrieval → **template/reviewed explanation** → citations → fallbacks | 4, 5, 6a, 6b | All | — | **Slice Definition of Done** (TESTING_STRATEGY §15 plus §10.5 here), including the pilot usability session with comprehension questions |
| 8 | **Remaining four life events**: content pipelined behind the slice (research → drafts → review → golden journeys); engineering reused | 7 (template), 3a pipeline | WS4 + all; WS2 | 9, 10 | M3: all five non-AI journeys end to end (end of Month 3) |
| 9 | **Optional validated LLM**: container, prompt v2, two-rater grounding evaluation | 7, D5, D9 | WS3 + WS5 | 8 | Enabled only if the gate in ADR-0008 passes; otherwise stays off |
| 10 | **Tier-B enhancements, only if approved (M4)**: e.g. D-2 worked example for the consumer slice, M1 motion, A4 preview | 7 and mentor approval | WS1 + WS4 + WS2 | 8 | Same tests plus a usability check; never allowed to delay stage 8 |
| 11 | **System testing and hardening**: security, accessibility, performance on the deployment VM, final usability round | 8 | WS6 + all | — | Month-5 test reports |

**What deliberately is *not* parallelised:**
- Frontend implementation of the journey waits for the slice API contract. Before that, WS1 works on wireframes and the skeleton against fixtures.
- Tier-B work and the LLM wait for the slice's Definition of Done.
- Content for life events 2–5 starts only after the slice's YAML template has passed review once, so that template mistakes are not copied four times.

**Critical path (unchanged in nature):** legal source research → drafts → two-person review → release, for five life events. The interactive frontend adds work to WS1 but **no** work to the critical path, unless D-1 is approved. D-1 adds review load, which is why T3 asks for the legal owner's confirmation.

---

## 12A. Local-only runtime (non-negotiable)

Added 24 Sep 2026 on the team lead's instruction. It is **not an open question**: every design and implementation choice must satisfy it. It restates and tightens what the approved report and mentor already require:
- report §16.3 "does not send citizen data to third-party AI APIs";
- report §30 "official portals linked for reference only, not called at run time";
- mentor, 12 Sep: "no AI API model; use own machine learning based on local data".

### 12A.1 The requirement

1. **No runtime dependency on any third-party or hosted AI or API service.**
   - Examples: OpenAI, Gemini, Claude, Groq, OpenRouter, the Hugging Face Inference API, Cohere, Together AI, Replicate, and any hosted LLM, external embedding, inference, vector-search or AI-agent service.
2. **Everything runs locally from locally stored artifacts:**
   - situation classification: local model, stored weights, team-trained classifier;
   - embeddings;
   - semantic retrieval: PostgreSQL + pgvector;
   - explanation: llama.cpp with a stored quantised model;
   - validation: local rules, tests and models;
   - legal knowledge: stored, reviewed, versioned. The runtime must **not** depend on government websites being reachable.
3. **Internet only at development time:** downloading approved dependencies and models, and obtaining official source documents for ingestion. Explicitly approved administrative workflows are the only runtime exceptions (§12A.5).
4. **A deployed instance runs all core MVP functions with outbound network blocked:**
   - situation classification,
   - clarification,
   - journey generation,
   - knowledge lookup,
   - semantic retrieval,
   - reviewed explanations,
   - optional local LLM explanation,
   - validation,
   - normal frontend interaction.
5. **No citizen data leaves the controlled environment for inference:** no prompt, situation, retrieved context, document or conversation.
6. **Terminology:** "no external API" does **not** forbid the project's own APIs (React → FastAPI → local ML, retrieval and database). It forbids third-party or hosted runtime services.
7. **Defect rule:** if a core feature turns out to need an external endpoint, that is an **architecture defect to fix**, never an endpoint to add. Every intentional exception is documented in §12A.5.

### 12A.2 Compliance of the current design

| Function | Local artifact / mechanism | Design status | Evidence |
|---|---|---|---|
| Situation classification | e5-small encoder (stored weights) + team-trained LR head (joblib, built in-repo); TF-IDF fallback needs no encoder at all | Compliant **if loaded by local path** (§12A.3) | Offline test, task 1 |
| Clarification | Closed questions from the published release in PostgreSQL | Compliant (no ML) | By design |
| Journey generation | Deterministic engine over the in-memory active release | Compliant | By design |
| Knowledge lookup and citations | PostgreSQL release snapshot; source files in a local volume with SHA-256 (DATABASE_SCHEMA) | Compliant; official URLs are **links shown to the citizen, never fetched by the server** | By design |
| Semantic retrieval | Local embeddings + pgvector, exact search | Compliant if the encoder is loaded by local path | Offline test, task 2 |
| Reviewed explanation (P0) | Reviewed `plain_summary` + verbatim passages + local encoder for excerpt ranking | Compliant if loaded by local path | Offline test, task 3 |
| Optional LLM explanation (P1) | llama.cpp, GGUF file stored locally, internal-only container | Compliant **only with `Llama(model_path=…)`**; the sprint's `Llama.from_pretrained` fails offline | Offline test, task 6 |
| Validation | Rule-based validator; optional NLI model stored locally | Compliant | Offline test, tasks 4–5 |
| Frontend | Static build served by the reverse proxy; CSP `default-src 'self'` stops the browser loading any external script, style, font, image or connection; no third-party assets (SECURITY_SPECIFICATION §11) | Compliant; the CSP itself enforces it (verified in [INTERACTIVE_UX_FEASIBILITY_REPORT.md](INTERACTIVE_UX_FEASIBILITY_REPORT.md) §7) | UX feasibility smoke test |
| Admin console, auth, sessions | Local Argon2id + server-side sessions in PostgreSQL (ADR-0010); no external identity provider | Compliant | By design |

### 12A.3 Measured: the ML pipeline with outbound network blocked (24 Sep 2026)

**How the network was blocked:**
- a Python audit hook raising on every non-loopback `socket.getaddrinfo`/`socket.connect`;
- `HTTP(S)_PROXY` pointed at a dead local port.

**What ran:** the sprint's own modules (`ml/inference`, `ml/explanation`), on real Consumer Protection Act passages, in three modes. Evidence: [evidence/local-only-runtime/](evidence/local-only-runtime/).

| Task | A. Models by Hub name, no offline env (how the sprint prototypes load) | B. By name + `HF_HUB_OFFLINE=1` | C. **Explicit local paths + offline env** |
|---|---|---|---|
| 1 Classifier (e5-small + LR) | Worked, but load **423 s** | 8.3 s ✓ | 7.6 s ✓ |
| 2 Embedding retrieval (182 passages) | Worked, **358 s** | 5.1 s ✓ | 5.0 s ✓ |
| 3 Template explanation | Worked, **354 s** | 1.8 s ✓ | 1.8 s ✓ |
| 4 Validator (rules) | ✓ (planted fake URL and "30 days" rejected) | ✓ | ✓ |
| 5 NLI advisory model | Worked, **263 s** | 1.0 s ✓ | 1.0 s ✓ |
| 6 llama.cpp explanation (Qwen3-1.7B Q4, prompt v2) | **Failed** (connection error) | **Failed** (`OfflineModeIsEnabled`: `from_pretrained` must query the Hub API) | **4.5 s ✓**, cited answer |
| Outbound attempts | **180 `HEAD` requests to `huggingface.co`** (150 retries) | 0 | **0** |

**Findings:**
- **F1 — architecture defect in the prototypes (not yet in product code).** Loading models by Hub name contacts `huggingface.co` on every load. Offline, each load stalls for minutes of retries. Online, it is a runtime dependency on a third party. It did not send citizen data, only model file names.
- **F2.** `Llama.from_pretrained` cannot run offline at all. The product must use `Llama(model_path=…)` (or `llama-server -m <file>`).
- **F3.** With explicit local paths and offline flags, **all six ML functions ran with zero outbound attempts**, at normal speed.
- **Side observation (not a locality issue).** An ad-hoc whole-Act query ("how long do I have to file a consumer complaint") did not rank s. 69 in e5-small's top 3. This is consistent with its measured Hit@5 of 0.79 ([RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md)). The product retrieves within the graph-linked passages of the step, which is the design's mitigation.
- **Limits of this test.** Python-level networking only: native code that opens sockets directly would bypass the hook. Docker was not running, so the OS/container-level block (§12A.4 L2) is **not yet verified**.

### 12A.4 Required design rules (gaps to close)

| # | Rule | Closes |
|---|---|---|
| L1 | **Load every model from an explicit local path** resolved from `ml/MODEL_REGISTRY.md` (revision + SHA-256). The API and explainer containers set `HF_HUB_OFFLINE=1`, `TRANSFORMERS_OFFLINE=1` and `HF_HUB_DISABLE_TELEMETRY=1`. Use llama.cpp with `-m <file>` / `model_path`. At start-up, verify every artifact's checksum and **fail fast** if one is missing; never fall back to downloading. A CI lint forbids Hub model names and `from_pretrained(` with remote IDs in `backend/`. | F1, F2 |
| L2 | **Container egress blocked in production and in the offline test profile.** All runtime containers sit on `internal: true` Docker networks; only the reverse proxy is published. The existing SECURITY_SPECIFICATION §12 rule is extended from "explainer only / API except DB" to **every runtime container**. | Hidden outbound calls from any library |
| L3 | **Models, legal sources and the knowledge release are baked into images or read-only volumes at build or deploy time.** Nothing is fetched at start-up. | Runtime download dependency |
| L4 | **The server never fetches legal sources.** Editors obtain official documents on their own machines and upload them through the admin console (FR15); the source store keeps them locally with a hash. Official portal URLs are rendered as citizen-clickable links only. | Government-site reachability |
| L5 | **Frontend:** CSP `default-src 'self'` unchanged; fonts and icons self-hosted; no analytics, CDN or third-party scripts. E2E tests fail on any request to a non-origin host. | Browser-side leaks |
| L6 | **No external observability:** no hosted error tracking or analytics SDKs; logs stay on the VM. | Telemetry leaks |
| L7 | **Extended features stay local:** Hindi/voice (FR20) may only use locally run speech models; no cloud speech-to-text or text-to-speech. | Future creep |
| L8 | **Development-time internet is allowed but pinned:** pip/npm/model downloads and image pulls happen in CI or dev and are recorded (lockfiles, image digests, model SHA-256). The runtime image contains everything. | Reproducible offline builds |

### 12A.5 Intentional exceptions register

These are administrative, not intelligence, and none carries citizen data to an AI service. Each needs team approval and can be switched off in the offline test profile.

| # | Exception | Why it is outbound | Data sent | Offline alternative | Status |
|---|---|---|---|---|---|
| X1 | TLS certificate issuance and renewal (Caddy automatic HTTPS via ACME) | Certificate authority validation | Domain name only | Use the university's certificate, or Caddy's internal CA for an offline or on-campus demo; renew manually | **Decision T8** |
| X2 | Off-VM encrypted database backups (SECURITY_SPECIFICATION §13) | Backups must survive VM loss | Encrypted dump (may include feedback and audit rows; no situation text by default) | Backup to a team-controlled disk or university storage on the same network | **Decision T9** |
| X3 | Development and build-time downloads (packages, images, model weights, official PDFs fetched by editors on their own machines) | Allowed by the requirement | None of the citizens' data | — | Allowed by rule; recorded in lockfiles and the model registry |

**No exception exists or is proposed for any AI, embedding, retrieval, explanation, validation or legal-knowledge function.**

### 12A.6 Tests that enforce it

| ID | Test | When |
|---|---|---|
| T-OFF-01 | **Offline profile E2E.** `docker compose --profile offline` puts every network `internal: true` (the test runner joins the internal network). The full E2E suite for every life event in scope must pass: situation → classification → clarification → journey → checklist → retrieval → reviewed explanation → citation; plus LLM explanation when the explainer profile is on. | Every merge to main, and before each staging deploy |
| T-OFF-02 | **ML smoke with network blocked** (the §12A.3 harness, pointed at the product modules): zero outbound attempts allowed | Every merge |
| T-OFF-03 | Start-up with a missing or corrupted model file fails fast with a clear error; no download attempt | Every merge |
| T-OFF-04 | Browser E2E fails on any request to a host other than the app origin (Playwright request listener) | Every merge |
| T-OFF-05 | Static check: no Hub model IDs, `from_pretrained(` with remote IDs, hosted-AI SDKs (`openai`, `google-generativeai`, `anthropic`, `groq`, `cohere`, `together`, `replicate`) or external URLs in runtime code; dependency allow-list reviewed in PRs | Every push |
| T-OFF-06 | Manual check on the deployment VM: unplug or firewall the uplink, then run the demo script end to end | Before the Month-5 demo |

**Definition of Done addition (first slice):** T-OFF-01…05 pass.

---

## 13. Open decisions register

> **Update — 24 September 2026.** All items below are now decided and recorded in [DECISIONS.md](DECISIONS.md): T1 → DEC-040; T2 → DEC-019; T3 → DEC-022; T4 → DEC-046; T5 → DEC-047; T6 → DEC-049 (W1 evidence: neither headless library passes the strict CSP); T7 → DEC-018; T8 → DEC-052; T9 → DEC-053; D5/D6/D9 → DEC-035/036, DEC-030, DEC-050; M4 → DEC-045. The table is kept as the historical record.

| # | Decision | Owner | Recommendation |
|---|---|---|---|
| T1 | Adopt the revised frontend stack (§3) and revise ADR-0002 accordingly | Team | Yes |
| T2 | Represent "already done" steps (A3) instead of omitting them; fixes the first-slice draft inconsistency | Team (WS2 + WS4) | Show as `already_done` |
| T3 | Add optional `why_it_matters` (D-1) to the Procedure payload, and confirm review capacity | Team + legal owner | Yes, if the legal owner confirms capacity; otherwise derive from existing fields only |
| T4 | Allow class-M0 functional transitions in P0 | Team | Yes, under §6 limits and reduced-motion tests; otherwise ship without motion |
| T5 | Client progress state in `sessionStorage` (not `localStorage`) | Team (WS1 + WS5) | Yes |
| T6 | Headless component library: Radix UI or React Aria Components | WS1 | Frontend owner's choice in Week 1 |
| T7 | Include API additions A1–A3 in contract v1 | Team (WS2 + WS1) | Yes |
| — | Local-only runtime (§12A) | **Decided** (team lead, 24 Sep 2026). Not open. | Apply rules L1–L8 and tests T-OFF-* |
| T8 | TLS certificates: ACME auto-renewal (exception X1) or a university/internal certificate | Team (WS5) + server owner | University certificate if a university server is used; Caddy internal CA for offline or on-campus demos |
| T9 | Backup destination (exception X2) | Team (WS5) | Team-controlled storage reachable without the public internet, if available |
| D1–D4, D7, D8, D10 | As in [FEASIBILITY_REPORT.md](FEASIBILITY_REPORT.md) §9 (D1 amended by T1) | Team | As recommended there |
| D5, D6, D9 | Explanation approach, "own ML", deployment target | **Mentor** | §11 |
| M4 | Interactive UX handling: Tier A informed, Tier B approval | Team, then mentor | §11 |

---

## 14. Document change plan (after approval only)

**To update once the decisions above are made:**

| File | Change |
|---|---|
| `docs/ADR/ADR-0002-frontend-react-vite.md` | Revise while still *Proposed*: JavaScript/JSX, Tailwind, Framer Motion, conditional GSAP, Zod boundary validation; remove "TypeScript types generated from OpenAPI" |
| `docs/ADR/README.md` | ADR-0002 title; add a new ADR for motion and interaction principles (§4, §6) if the team wants it recorded as a decision |
| `docs/ADR/ADR-0001-modular-monolith-python-backend.md` | Remove "frontend stays TypeScript" (consequences line) |
| `docs/TECHNICAL_SPECIFICATION.md` | §4 stack row (Frontend); §11 "generated OpenAPI and TypeScript client"; §1.2 reference to this baseline |
| `docs/API_SPECIFICATION.md` | A1–A3 fields in `GET /journeys/{id}`; T-API-02 → T-API-05; A4 only if approved |
| `docs/TESTING_STRATEGY.md` | §2 contract row; §8 frontend tests; §12 comprehension questions; §13 accessibility; §14 UI performance; §15 DoD additions (§10 here) |
| `docs/BACKLOG.md` | E0-3 (JS skeleton, no TS), E0-4 (ESLint replaces type-check); new E6 items for step cards, "you are here", decision focus, motion module, reduced-motion toggle; P1 items for D-2, D-3, A4, M1 marked "needs mentor approval" |
| `docs/TEAM_WORKSTREAMS.md` | WS1 interface: "Consumes OpenAPI types" → "Zod schemas validated against backend fixtures"; Week-1 task list |
| `docs/KNOWLEDGE_MODEL.md` | D-1 field (if T3); `already_done` semantics (if T2); D-2/D-3 only after approval |
| `docs/FIRST_VERTICAL_SLICE.md` | Resolve the step-2 inconsistency (T2); stage 8 description (interactive list/timeline + graph) |
| `docs/SECURITY_SPECIFICATION.md` | Client-side progress state (T5); CSP verification note for animation libraries |
| `docs/FEASIBILITY_REPORT.md` | **Do not rewrite** (it is the dated evidence record). At most, add a short dated addendum under §9 noting that D1 was amended (TypeScript removed) and pointing to this document. |

**Additional updates required by §12A (local-only runtime):**

| File | Change |
|---|---|
| `docs/SECURITY_SPECIFICATION.md` | §12: egress blocked for **every** runtime container (L2); offline start-up rule (L1, L3); exceptions register X1–X3 |
| `docs/TECHNICAL_SPECIFICATION.md` | §10: local-path loading, offline environment variables, checksum verification at start-up; §14: offline Compose profile |
| `docs/ADR/ADR-0009-model-serving-and-isolation.md` | llama.cpp is started with a local model file; no Hub resolution at runtime (status stays *Proposed*) |
| `docs/ADR/ADR-0012-deployment-docker-compose.md` | `offline` profile with internal networks; certificate choice (T8); backup destination (T9) |
| `docs/TESTING_STRATEGY.md` | T-OFF-01…06; DoD addition |
| `docs/BACKLOG.md` | P0 items: model path resolver and checksum check, offline Compose profile, offline CI job, static check, browser external-request test |
| `ml/MODEL_REGISTRY.md` | Add the SHA-256 for every product model file, not only the GGUFs, and the expected local path |
| `ml/` prototypes | Not product code; if reused, switch to local-path loading (F1/F2) |

**Not to be changed yet:**
- `KanoonSetu_Capstone_Report.md` / `.pdf` / `.docx` — approved report; any change waits for the mentor's answers (D5, M4) and a deliberate team decision.
- `KanoonSetu_Project_Timeline.md` and `KanoonSetu_Source_Audit.md` — part of the approved submission record.
- `docs/RETRIEVAL_EVALUATION.md`, `ml/results/*`, `ml/README.md`, `ml/MODEL_REGISTRY.md` — measured evidence; nothing in this pass changes them.
- `docs/RAG_SPECIFICATION.md`, ADR-0003…0012, `docs/DATABASE_SCHEMA.md`, `docs/DATABASE_DECISION.md` — unaffected by this pass. The payload is JSONB validated by Pydantic, so D-1 needs no DDL change.
- ADR statuses — all remain *Proposed* until the team records its decisions.

---

## 15. Readiness assessment

**Ready for implementation? — Not yet.**

**What is settled:**
- The product interpretation (§1).
- The R/E/P/F classification (§2).
- The frontend stack direction (§3).
- The architecture: unchanged (§7).
- The P0 data needs: met by the existing model plus additive API fields (§5, §8, §9).

**What blocks starting production code:**
1. **Mentor answers D5, D6 and D9 are still outstanding.** D5 decides what the "Explain" stage is in the demo. D9 decides whether the optional LLM can ever run on the target.
2. **Team decisions T1–T7 are not yet recorded,** and no ADR has been accepted. In particular, T2 is a real ambiguity in the first slice's journey semantics, and T3 affects critical-path review load.
3. **M4 has not been communicated.** Tier A should not be presented as settled scope before the mentor has seen it. Tier B is explicitly unapproved.
4. **Unverified technical assumptions for the new frontend stack:** CSP compatibility of the animation libraries and the bundle budget (§3.4, §6.6). These are Week-1 skeleton checks, not blockers for approval, but they must pass before the journey UI is built.
5. **The first slice's legal content is still entirely [VERIFY]**, including the operative Commission value limits. This does not block approval, but it blocks stage 7.
6. **Local-only runtime (§12A):**
   - The requirement is settled.
   - The container-level egress block (L2, T-OFF-01) is **unverified**, because Docker was not running during the sprint.
   - Decisions T8 (certificates) and T9 (backups) are open.
   - None of this blocks approval. The offline Compose profile and CI job become part of stage 2 (Docker/PostgreSQL) and must pass before stage 7.

**What can start immediately without waiting** (no production code, no scope commitment):
- legal source research for the slice (stage 3a);
- sending the mentor message (§11);
- the team approval meeting.

This pass stops here, pending team approval.
