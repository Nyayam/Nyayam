# Phone-first wireframes — citizen journey (W01-11)

| | |
|---|---|
| Owner | WS1 (Veronica). Drafted 24 Sep 2026 for review by WS1, WS4 (legal wording sources) and WS6 (usability). |
| Viewport | Designed at **360 × 780 px** first; desktop adaptation notes per screen |
| Flow | **Situation → Understand → Confirm → Clarify → Navigate → Act → Explain** |
| Fidelity | Low-fidelity structure, content hierarchy and interaction states. **No visual design, no final motion.** Motion classes are named only where they apply (M0 functional transitions, DEC-046). |
| Legal text | **Any text in `‹…›` comes from the active, reviewed release** (titles, summaries, documents, authorities, time rules, citations). Wireframes contain **no legal statements**. Bracketed examples are illustrative placeholders, not law. The only fixed text is UI copy and the approved disclaimer (report §18.1). |
| Implements | FR1–FR14; [PRE_IMPLEMENTATION_BASELINE.md](../PRE_IMPLEMENTATION_BASELINE.md) §4–§5; [KANOONSETU_MASTER_EXECUTION_PLAN.md](../KANOONSETU_MASTER_EXECUTION_PLAN.md) §11.3; UX constraints C1–C12 |

Legend: `[ Button ]` · `( ) radio` · `[x] checkbox` · `▸` collapsed disclosure · `▾` expanded · `●` current step · `✓` done · `◌` may apply · `↗` opens a dialog.

---

## 0. First use — disclaimer (FR14)

```
┌────────────────────────────────────┐
│ KanoonSetu                         │
├────────────────────────────────────┤
│  Before you start                  │
│                                    │
│  KanoonSetu provides general legal │
│  information and process guidance. │
│  It is not legal advice. For       │
│  complex, urgent or disputed       │
│  matters, consult a qualified      │
│  advocate or a legal-aid service.  │
│                                    │
│  • Don't enter names, phone        │
│    numbers, account numbers or     │
│    addresses.                      │
│                                    │
│  [ I understand — continue ]       │
│                                    │
│  Legal aid: ‹authority link›  ↗    │
└────────────────────────────────────┘
```
- The text is exactly the approved disclaimer. The disclaimer also stays in the footer of every page (built in W01-06).
- This is a normal page, not a modal, so it works without JS animation and with a screen reader. Focus starts on the heading.

## 1. Situation input (FR1, E6-1)

```
┌────────────────────────────────────┐
│ KanoonSetu            Step 1 of 4  │
├────────────────────────────────────┤
│  What happened?                    │
│  Describe your problem in your own │
│  words. English, Hindi or Hinglish.│
│  ┌──────────────────────────────┐  │
│  │ e.g. "I bought a mixer and it│  │
│  │ stopped working; the shop    │  │
│  │ won't return my money"       │  │
│  │                              │  │
│  └──────────────────────────────┘  │
│                        112 / 1000  │
│  ⚠ Don't include names, phone or   │
│    account numbers.                │
│  [ ] Help improve KanoonSetu       │
│      (store a redacted copy)       │
│                                    │
│  [        Continue        ]        │
│  Or choose your situation ▸        │
└────────────────────────────────────┘
```
- **Data:** `POST /situations`. The text is not stored unless the box is ticked (SECURITY_SPECIFICATION §6).
- **States:**
  - fewer than 3 characters → inline message, no request;
  - request error → "Could not check right now — choose your situation instead".
- **"Or choose your situation"** opens the manual list (`GET /life-events`). It is always available (R4 mitigation).
- **Accessibility:** a real `<label>`; the counter is linked with `aria-describedby`; the PII warning is plain text, not colour only.

## 2. Understand → Confirm (FR2–FR4, E6-2)

Three variants from `decision.outcome`:

```
 accept                              clarify                            out_of_scope
┌──────────────────────────────┐   ┌──────────────────────────────┐   ┌──────────────────────────────┐
│ It sounds like:              │   │ Which is closest?            │   │ This isn't covered yet       │
│ ┌──────────────────────────┐ │   │ ( ) ‹life event A›           │   │ KanoonSetu currently covers  │
│ │ ‹Defective product /     │ │   │ ( ) ‹life event B›           │   │ five situations. Closest:    │
│ │  refund refused›         │ │   │ ( ) ‹life event C›           │   │ ( ) ‹life event A›           │
│ └──────────────────────────┘ │   │ ( ) None of these            │   │ ( ) ‹life event B›           │
│ Is this right?               │   │                              │   │ ( ) None of these            │
│ [ Yes, continue ]            │   │ [ Continue ]                 │   │ [ Continue ]                 │
│ [ No, show other options ]   │   │ [ Describe it differently ]  │   │ Free legal help: ‹legal aid›↗│
└──────────────────────────────┘   └──────────────────────────────┘   └──────────────────────────────┘
```
- The citizen **always confirms** (DEC-033). There is no automatic proceed and no hard reject: out-of-scope always offers options and legal aid.
- The confidence number is **not** shown (it is not meaningful to citizens); the wording differs by outcome.
- **Data:** `POST /situations/{id}/confirm`.

## 3. Clarify — one question per screen (FR5, E6-3)

```
┌────────────────────────────────────┐
│ ‹Defective product…›  Question 2/5 │
│ ▓▓▓▓▓▓▓▓░░░░░░░░░░░░               │
├────────────────────────────────────┤
│  ‹Have you complained to the       │
│   seller in writing?›              │
│                                    │
│  ( ) ‹Yes›                         │
│  ( ) ‹No›                          │
│  ( ) I'm not sure                  │
│                                    │
│  Why we ask ▸                      │
│                                    │
│  [ Back ]            [ Next ]      │
└────────────────────────────────────┘
```
- Questions and options come from `LifeEvent.clarifying_questions`. "I'm not sure" maps to `unknown`, which is always allowed. **Instant transitions**: no decorative motion between questions (MEP §11.2).
- "Why we ask ▸" (optional reviewed text) is a native `<button aria-expanded>` disclosure.
- **Data:** `PUT /situations/{id}/answers` (idempotent). On the last question → journey.

## 4. Navigate — journey overview rail (FR8, FR9, E6-4) — the primary view

```
┌────────────────────────────────────┐
│ ‹Defective product / refund refused│
│ Step 3 of 8 — you are here         │
│ ████████████░░░░░░░░░░░░ progress  │
│ Your rights ▸   Your duties ▸      │
├────────────────────────────────────┤
│ ✓ 1 ‹Keep your evidence together›  │
│ │                                  │
│ ✓ 2 ‹Write to the seller›  Already │
│ │     done (you said so)           │
│ │                                  │
│ ● 3 ‹Complain to the platform›  ▾  │
│ │   Because you said: ‹Online›     │
│ │   [ step card — screen 5 ]       │
│ │                                  │
│ ◌ 4 ‹If not resolved: choose›  ▸   │
│ │   Decision point (screen 6)      │
│ │                                  │
│ ○ 5 ‹…›                         ▸  │
│   …                                │
│ [ Checklist (7) ]  [ Map view ↗ ]  │
└────────────────────────────────────┘
```
- The **list/timeline is the primary view on every device** (DEC-043). Exactly one current step, shown by the marker, the text "you are here" and `aria-current="step"` (U6).
- Step states:
  - `✓` done (ticked by the citizen, or `already_done` from answers, DEC-019);
  - `●` current;
  - `◌` may apply (depends on an "unknown" answer; the dependency is stated in text);
  - `○` later.
- The current step is expanded by default; **one card open at a time on phones**.
- Answer changed → steps added or removed with M0 enter/exit, **plus** a live-region sentence ("2 steps added because you said Online"). With reduced motion: instant, same sentence.
- "Map view" opens the **secondary** React Flow map (lazy): tablet/desktop oriented, accessible labels, skip link.
- **Data:** `GET /journeys/{id}` with fields A1–A3 (DEC-018).

## 5. Current step card — progressive disclosure (FR6, FR7, FR11)

```
┌────────────────────────────────────┐
│ ● 3  ‹Complain to the platform›  ▾ │
│  CONTACT                           │
│  ‹plain_summary: one or two short  │
│   reviewed sentences›              │
│  ┌ Always visible ───────────────┐ │
│  │ Required: ‹document›          │ │
│  │ Time limit: ‹rule› from       │ │
│  │   ‹starting point›            │ │
│  └───────────────────────────────┘ │
│  What to do ▾                      │
│   ‹action›                         │
│  Why it matters ▸   (DEC-022)      │
│  What you need ▸    (screen 7)     │
│  Who is involved ▸  (screen 8)     │
│  What comes next ▸  ‹next step›    │
│  Sources: [‹Act, s. X›↗] [‹Rule›↗] │
│                                    │
│  [ Explain this step ]  (scr. 11)  │
│  [ Mark as done ✓ ]                │
└────────────────────────────────────┘
```
- **Essential facts never hide behind interaction** (U3): mandatory documents and time limits are always visible on the card.
- Sections are native disclosures (`<button aria-expanded aria-controls>`), with M0 reveal ≤ 240 ms; instant under reduced motion.
- "Why it matters" appears only if the reviewed `why_it_matters` exists. Otherwise it falls back to `expected_outcome` and linked timeline/duty text, or the section is hidden.
- "Mark as done" (client state in `sessionStorage`, DEC-047):
  - moves "you are here" to the next applicable step, with the M0 focus transition;
  - moves keyboard focus to that step's header.

## 6. Decision point (FR8; U9 options, not instructions)

```
┌────────────────────────────────────┐
│ ◌ 4  ‹If the seller doesn't        │
│       resolve it›            DECIDE│
│  ‹plain_summary›                   │
│  Your options (you choose):        │
│  ( ) ‹Try settlement support first›│
│  ( ) ‹File a complaint with the    │
│       Commission›                  │
│  Choosing shows where it leads.    │
│  Both options stay available.      │
│                                    │
│   ↳ ‹Settlement support› ◀ focused │
│   ↳ ‹File a complaint›   (dimmed,  │
│                           still    │
│                           visible) │
└────────────────────────────────────┘
```
- A native radio group. Selecting an option **focuses** its branch (M0 branch transition); the other branch stays visible and readable. The selection changes no legal content.
- No option is marked "recommended" unless the reviewed content says so.
- Condition branches (decided by answers) show "Because you said: ‹answer›" with a "change answer" link back to screen 3.

## 7. Documents / evidence (FR7)

```
┌────────────────────────────────────┐
│ What you need ▾                    │
│  ┌──────────────────────────────┐  │
│  │ ‹Invoice or bill›   REQUIRED │  │
│  │ ‹purpose: why it is needed›  │  │
│  │ In your checklist ✓          │  │
│  └──────────────────────────────┘  │
│  ┌──────────────────────────────┐  │
│  │ ‹Photos of the defect›       │  │
│  │ ‹purpose›                    │  │
│  └──────────────────────────────┘  │
│  Sources: [‹citation›↗]            │
└────────────────────────────────────┘
```
- `REQUIRED` only if the source says so (`mandatory` is reviewed). Each document links to its checklist item and back.

## 8. Authority (FR7)

```
┌────────────────────────────────────┐
│ Who is involved ▾                  │
│  ‹District Consumer Commission›    │
│  Role: decides                     │
│  ‹plain_summary›                   │
│  How to reach: ‹channel› ↗         │
│   (verified on ‹date›)             │
└────────────────────────────────────┘
```
- The role comes from `HANDLED_BY.role` (receives, decides or helps). Contact channels show their `verified_on` date (KNOWLEDGE_MODEL §7.3 item 7). Links are for the citizen only; the server never calls them (DEC-023).

## 9. Time limit (timeline)

```
┌────────────────────────────────────┐
│ Time limit                         │
│  ⏱ ‹statement of the rule›         │
│    Starts from: ‹anchor›           │
│    ‹extension rule, if reviewed›   │
│  Sources: [‹s. X›↗]                │
└────────────────────────────────────┘
```
- It shows **the rule and its starting point, never a computed calendar date** (U12). KanoonSetu does not collect dates.
- The timeline view is the step list plus these badges. There is no separate chart in the MVP.

## 10. Act — action checklist (FR10, E6-6)

```
┌────────────────────────────────────┐
│ Your checklist        3 of 7 done  │
│ ████████░░░░░░░░░                  │
├────────────────────────────────────┤
│ Documents                          │
│  [x] ‹Invoice or bill›   → step 1  │
│  [ ] ‹Photos of the defect›→ step 1│
│ Actions                            │
│  [x] ‹Write to the seller› → step 2│
│  [ ] ‹Complain to platform›→ step 3│
│ Time limits                        │
│  ⏱ ‹rule› → step 5                 │
│                                    │
│ [ Print checklist ] (P1)           │
│ Clear this journey                 │
└────────────────────────────────────┘
```
- Items are derived deterministically (`GET /journeys/{id}/checklist`). Ticks are kept in `sessionStorage` and advance the progress bar (M0) and "you are here".
- **Targets are 44 px tall**: styled checkboxes, not the 13 px default found in the UX audit.

## 11. Explain this step (FR11–FR13, E6-7)

```
┌────────────────────────────────────┐
│ Explanation — Step 3            ✕  │
├────────────────────────────────────┤
│ In plain words                     │
│  ‹reviewed plain_summary›          │
│                                    │
│ What the law says                  │
│  “‹verbatim excerpt 1›” [1]↗       │
│  “‹verbatim excerpt 2›” [2]↗       │
│  Last reviewed: ‹date›             │
│                                    │
│ ┄ optional, only if enabled ┄┄┄┄┄  │
│  Computer-generated paraphrase     │
│  ‹validated LLM text› [1]          │
│ ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄  │
│ ‹disclaimer›                       │
└────────────────────────────────────┘
```
- **The reviewed summary is always first** (DEC-035). The LLM block appears only when the flag is on and validation passed (DEC-036); it is labelled "computer-generated".
- **Fallback state:** reviewed summary + citations + "A reliable explanation is not available for this step" + legal-aid link. The journey is never affected.
- **Loading:** the reviewed summary renders immediately; only the optional block shows a skeleton.
- Built as a panel below the card on phones (no modal); a side panel on desktop.

## 12. Citation dialog

```
┌────────────────────────────────────┐
│ ‹Consumer Protection Act, 2019›    │
│ ‹s. X(y)›                          │
├────────────────────────────────────┤
│ “‹verbatim passage text, exactly   │
│   as published›”                   │
│                                    │
│ Source version: ‹version/date›     │
│ Last reviewed: ‹date›              │
│ Official copy: ‹link›  ↗           │
│                                    │
│ [ Close ]                          │
└────────────────────────────────────┘
```
- A native `<dialog>` with `showModal()`: focus is trapped and returned to the chip on close. It passed strict CSP in the UX audit, with no headless library needed (DEC-049).
- **Data:** `GET /sources/{id}/passages/{pid}`.

## 13. Desktop adaptation (≥ 1024 px)

The rail sits on the left and the open step card on the right (two columns). The explanation opens as a side panel. The map view becomes a tab beside "List", but the list stays the default. Same components, no separate design.

---

## Review against the approved sources (conceptual)

| Check | Source | Result |
|---|---|---|
| Flow Situation → Understand → Confirm → Clarify → Navigate → Act → Explain | Report §9; MEP §1.3 | Screens 1 → 2 → 3 → 4–9 → 10 → 11–12 |
| Citizen confirmation always; no hard reject; manual picker | DEC-033; FR3/FR4 | Screens 1–2 |
| Rights and duties shown together; documents, authority and time limit per step | FR6, FR7; report §11.1 | Screens 4, 5, 7, 8, 9 |
| Decision points shown as options, not instructions | Report §6; U9 | Screen 6 |
| Explanation: reviewed first, verbatim excerpts, citations, last reviewed, fallback; LLM optional | FR11–FR13; DEC-035/036 | Screen 11 |
| Clickable citations with the verbatim passage | FR12 | Screens 5, 7, 12 |
| Disclaimer at first use and on every page | FR14 | Screen 0 + footer |
| List primary; map secondary and accessible | DEC-043; UX §3.3/§6.3 | Screen 4 |
| Essential info never behind interaction or animation; M0 only; reduced-motion equivalents | U3, U13, U14; C3–C5 | Screens 4–6, 10 |
| No computed dates; `may_apply` explained; `already_done` shown | U12; DEC-019 | Screens 4, 9 |
| 44 px targets; native accessible primitives; keyboard focus management | C8; DEC-049; U15 | Screens 5, 6, 10, 12 |
| No legal text invented in design artifacts | C2; DEC-024 | All legal strings are `‹…›` placeholders from the reviewed release |
| Not a chatbot or e-learning | C5 | No free-form Q&A, lessons, quizzes or gamification anywhere |

**Open for the WS1 review:**
- whether screen 0 is a separate page or combined with screen 1 (usability pilot W08);
- the exact wording of UI copy strings (not legal text);
- icon set (self-hosted SVG).

These do not block W02; components are built against fixtures from W03.
