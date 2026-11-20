# Decisions required in Week 3 (P-5, P-6)

| | |
|---|---|
| Date | 5 October 2026 |
| Status | **DECISION REQUIRED**. Nothing in this document is approved or implemented. DEC-044 and every other approved decision stay in force, unchanged, until a decision is recorded in [DECISIONS.md](../DECISIONS.md). |
| Prepared by | Implementation agent, at the request of Swastik Singh (WS2 lead), for WS6 to take to the named decision-makers |
| Revision | 5 Oct 2026: after the Stage 1 review, the review-lab rule (ADR-0013 requirement 9, DEC-056 (4)) was clarified at the request of Swastik Singh (WS2 lead): once the architecture is accepted, review-only experiments need no separate mentor or Tier-B approval; production integration still does. Nothing was approved. |
| Change policy | DECISIONS.md §4: an approved decision changes only through a **new** entry that marks the old one `SUPERSEDED`; new architecture needs an ADR accepted by the team at an iteration review; motion-class changes need a spec PR before code (§4.3). |
| Inputs | [design/NYAYAM_ADVANCED_VISUALIZATION_DECISION_PROPOSAL.md](../design/NYAYAM_ADVANCED_VISUALIZATION_DECISION_PROPOSAL.md) (team proposal); [design/NYAYAM_VISUAL_DIRECTION_V3_MASTER_BRIEF.md](../design/NYAYAM_VISUAL_DIRECTION_V3_MASTER_BRIEF.md) (visual brief, "proposed … for review"); the MEP, the baseline, ADR-0002, the UX feasibility report and the approved report |

Both items are category **B** (they need a new decision; P-5 also needs an ADR). Neither is category A.

## Summary

| # | Open item | A / B / C | Decides | Needed by |
|---|---|---|---|---|
| P-5 | Advanced Visualization Layer beside the unchanged core rendering baseline (O-10) | **B** (new decision superseding DEC-044, and ADR-0013) | Team at an iteration review; mentor informed now, and mentor approval **per production feature** (Tier B, DEC-045); review-lab experiments excluded | Before any advanced-rendering dependency is added, including on a prototype branch |
| P-6 | Scroll-driven motion: one wording for what is banned and what is allowed (O-11) | **B** (motion-class wording; spec PR) | WS1 + team | Before the Phase-B design showroom, and in any case before W14-02 |

---

## P-5 — Advanced Visualization Layer (O-10) — DECISION REQUIRED

### Finding

The team's visual ambition (the two design documents above) asks for interactive, spatial and explanatory experiences that may need rendering technology the approved plan currently excludes **everywhere**:

| # | Where | Current approved text | Why it blocks the proposal |
|---|---|---|---|
| 1 | [DECISIONS.md](../DECISIONS.md) §2.5, DEC-044 | "No Canvas/WebGL/3D/shaders/particles in the baseline" | The only decision on rendering. It names no route for a justified exception. |
| 2 | [MEP](../NYAYAM_MASTER_EXECUTION_PLAN.md) §11.9, UX constraint C10 | "No Canvas/WebGL/3D/shaders in the baseline." | Same rule as a mandatory UX constraint. |
| 3 | MEP §11.6 "Not in the baseline" | Canvas and WebGL/three.js/2.5D/3D scenes listed with shaders, particles, scroll-jacking, autoplay intros, gamification … | Mixes technologies that a justified feature might need with patterns that stay banned for good. |
| 4 | MEP §11.7 "Where each tool may be used" | Canvas / WebGL: "—" (not in the baseline; a future approved interaction must show a comprehension benefit first) | Anticipates a route but defines no gate. |
| 5 | MEP §19 "Do not build yet" | 3D / WebGL / shaders / particles: "Only a future approved interaction with demonstrated benefit" | Same: route anticipated, gate undefined. |
| 6 | MEP §1.3 | "3D/WebGL is not in the baseline." | Short-form statement of the same rule. |
| 7 | [ADR-0002](../ADR/ADR-0002-frontend-react-vite.md), Revision §2 | "No Canvas/WebGL/3D in the baseline (DEC-042, DEC-044 …)" | The frontend ADR has no place for a separate layer. |
| 8 | [PRE_IMPLEMENTATION_BASELINE.md](../PRE_IMPLEMENTATION_BASELINE.md) §3.1 | Stack table and "Not introduced" list | No row for advanced rendering. |
| 9 | Baseline §10.2, T-PERF-UI-01 | "React Flow and GSAP absent from the initial bundle" | No check that advanced-rendering code stays out of the initial bundle, and no fallback/parity test for it. |
| 10 | [TECHNICAL_SPECIFICATION.md](../TECHNICAL_SPECIFICATION.md) §4 technology stack (frontend row) | Frontend stack, no rendering layer | Silent. |

The measured evidence behind DEC-044 still stands and is not disputed here. The UX feasibility report (§4.4, §13.4) measured a **three.js 2.5D journey that duplicated the list**: +104 KB br, FCP 2.2 s on the 6× + slow-4G profile, the slowest interactions measured (104 ms; 146 ms longest frame), +328 MB desktop memory, and a canvas with no semantics. Its verdict, "not justified for this capstone", was for **that** use, which had no comprehension case. P-5 does not reverse that verdict. It creates a gate a **different** feature, with a real comprehension case, could pass.

### What stays untouched (all options)

| Decision / rule | Why it is unaffected |
|---|---|
| Constraints C1–C8 (DECISIONS §1), in particular C2 reviewed knowledge, C3 local-only, C5 not a chatbot / not e-learning, C6 strict CSP, C7 accessibility | P-5 adds requirements on top of them; it relaxes none |
| DEC-042 (Framer Motion default; GSAP only for approved complex sequences, lazy, imports confined to `src/motion/sequences/`; `popLayout` and `AnimateView` banned) | An advanced feature that needs GSAP loads an approved sequence through the existing route. No change. |
| DEC-043 (React Flow secondary, lazy, accessible; list/timeline primary and the phone default) | React Flow is DOM-based, already governed. No change. |
| DEC-045 (Tier A in the MVP; Tier B needs specific approval after evidence; Tier C future) | P-5 **uses** it: every production advanced-visualization feature is a Tier-B element. |
| DEC-046 (M0 transitions) and MEP §11.2 motion classes | Unchanged; advanced features use the same classes and the same reduced-motion rules. |
| DEC-048 (initial citizen JS ≤ 90 KB br; interaction latency ≤ 150 ms; no frame interval > 50 ms during M0 on the 6× profile; 44 px targets) | Unchanged and absolute: advanced-rendering code is **never** in the initial citizen bundle. |
| DEC-049 (native accessible primitives) | Unchanged. |
| MEP §11.9 UX constraints C1–C9, C11, C12 (one motion module; list/timeline primary; motion never carries information absent from text; no entrance animation on essential content; reduced motion honoured; CSP unchanged; budgets; 44 px; data-driven, no per-life-event scenes; M1 only after the study; real low-end Android checks in W12 and W17) | All apply to the new layer in full. Only C10 is reworded (on approval). |
| Baseline §6.3–§6.4 (where motion must not be used; motion accessibility rules) | Apply to the new layer in full. |
| The UX feasibility report and its evidence; the approved report (`KanoonSetu_Capstone_Report.*`) | Historical evidence and approved scope: never edited. |

### Options

0. **Keep DEC-044 as it is.** No advanced rendering in Nyayam during the capstone. Lowest risk; the visual ambition is limited to DOM, SVG, CSS and Framer Motion (plus GSAP for approved sequences).
1. **Adopt DEC-056 and ADR-0013 below, superseding DEC-044 by restating its prohibition for the core layer.** **Recommended.** This matches the change policy (a new entry marks the old one `SUPERSEDED`; entries are never edited).
2. Keep DEC-044 `APPROVED` and add DEC-056 as a separate decision that reads "the baseline" in DEC-044 as "the core layer". Not recommended: two live decisions on one topic, and DEC-044's unqualified wording would still be quoted against the layer.

### Proposed decision (option 1) — PROPOSED, NOT APPROVED

To be added to DECISIONS.md §2.5 **only after** ADR-0013 is accepted at an iteration review. Until then it has no status in the register.

> | DEC-056 | **Rendering layers: a lightweight core baseline and an optional Advanced Visualization Layer** (supersedes DEC-044).
> **(1) Core layer — the baseline.** Every citizen screen, the admin console and the initial citizen bundle use semantic HTML, CSS/Tailwind, SVG and Framer Motion, with GSAP only for approved sequences (DEC-042) and React Flow only as the secondary map (DEC-043). **No Canvas, WebGL, WebGPU, 3D scenes, shaders or particles in the core layer** — DEC-044's rule, unchanged in substance. The core application is complete and usable on its own.
> **(2) Advanced Visualization Layer — an optional, isolated capability.** A specific legal-understanding experience may use whatever browser-native or open-source rendering technology it genuinely needs — for example SVG, Canvas 2D, WebGL, WebGPU, three.js, React Three Fiber, OGL or GSAP (through DEC-042). There is no fixed list, none is mandatory, and none becomes an application-wide dependency. The technology is chosen for the experience and its comprehension problem, using the simplest one that achieves it, without avoiding a more advanced one when it is genuinely necessary.
> **(3) Conditions (all mandatory, detailed in ADR-0013):** a written legal-comprehension problem; a complete semantic DOM/text/list/timeline equivalent, so advanced rendering never holds the only copy of essential information; the same information and function under reduced motion (static or step-through); an intentional fallback when the technology is unsupported, the module fails, motion is reduced, the device is unsuitable or the mobile strategy calls for it; feature-scoped, independently loaded code that **never** enters the initial citizen bundle (DEC-048 unchanged) and performance measured on the 6× profile and a real low-end Android phone; the strict CSP and local-only rules unchanged (no `'unsafe-inline'`, no `'unsafe-eval'`, no injected `<style>`, no remote runtime assets); content from reviewed, versioned knowledge or approved product data, with no one-off hard-coded scenes.
> **(4) Approval.** Each production feature is a Tier-B element (DEC-045): it passes the ADR-0013 gate and needs specific approval, including the mentor's (baseline §11, M4), and is scheduled no earlier than the first slice's Definition of Done. Once this architecture is accepted, review-only prototypes and showroom experiments in the review lab need **no separate mentor or Tier-B approval**: they follow the conditions in ADR-0013 (requirement 9), stay outside production builds on an unmerged branch, and are never an approval. Tier-B and mentor approval apply when a specific advanced visualization is proposed for production integration.
> **(5) Not decorative.** Never for spectacle, ambience, decoration or "premium" effect: the question for every feature is "What becomes substantially easier for a citizen to understand because of this technology?"
> | APPROVED (team, iteration review, *date*) | ADR-0013; UX §4.4, §13.4; P-5 | `frontend/`, ADR-0002, MEP §11, baseline §3.1/§10 | No advanced-rendering dependency until the first approved feature; an import-confinement lint rule and a bundle check are added with that feature |

### Relationship between DEC-044 and the proposed DEC-056

| | DEC-044 (today) | After approval of option 1 |
|---|---|---|
| Register entry | `APPROVED`, text as written | Text **unchanged**; status becomes `SUPERSEDED` by DEC-056 (status column only, per §4.1) |
| Core screens and initial bundle | No Canvas/WebGL/3D/shaders/particles | **Same rule**, restated in DEC-056 (1) and extended to name WebGPU explicitly |
| A specific, justified legal-understanding feature | Not possible | Possible, only through ADR-0013 and Tier-B approval (DEC-045) |
| Decorative particles, ambient backgrounds, shader transitions | Banned | Still banned (DEC-056 (5); MEP §11.6 "never" list) |
| Evidence | UX §4.4, §13.4 | Same evidence, cited by DEC-056 and ADR-0013; not reinterpreted |

DEC-044 is **not** superseded by this document. It is superseded only if and when the team accepts ADR-0013 and the register records DEC-056.

### Proposed ADR (option 1) — DRAFT, NOT ACCEPTED

On acceptance, this text becomes `docs/ADR/ADR-0013-advanced-visualization-layer.md` with status *Accepted* and the date. Until then it exists only here.

> # ADR-0013: Advanced Visualization Layer beside a lightweight core rendering baseline
>
> - **Status:** Proposed — 5 October 2026 (P-5). Not accepted.
> - **Supersedes:** nothing. **Related decisions:** DEC-044 (superseded by DEC-056 on acceptance), DEC-042, DEC-043, DEC-045, DEC-046, DEC-048, DEC-049; constraints C2, C3, C6, C7 (DECISIONS §1) and UX constraints C1–C12 (MEP §11.9).
>
> ## Context
>
> Nyayam's purpose is to make Indian law easier to understand. The approved baseline (ADR-0002, DEC-042…DEC-049) delivers that through an accessible, data-driven journey built with semantic HTML, Tailwind, SVG and Framer Motion, and it excludes Canvas, WebGL and 3D everywhere (DEC-044). The exclusion rests on measured evidence (UX report §4.4, §13.4): a three.js 2.5D journey that duplicated the list cost +104 KB br, FCP 2.2 s on the 6× + slow-4G profile, the slowest interactions measured, +328 MB desktop memory, and offered no semantics and no comprehension case.
>
> The team now wants room for experiences — relationships between legal concepts, branching rules and exceptions, procedures and timelines, jurisdiction, cause and effect, and in future scope a Constitution explorer — where a spatial or GPU-rendered view might make a legal idea materially clearer than DOM or SVG can. The architecture should not decide in advance which technology that is, and it must not weaken any safeguard the baseline protects.
>
> ## Decision
>
> Nyayam has two rendering layers.
>
> **Core layer (the baseline).** Semantic HTML, CSS/Tailwind, SVG and Framer Motion; GSAP only for approved sequences (DEC-042); React Flow only as the secondary map (DEC-043). No Canvas, WebGL, WebGPU, 3D scenes, shaders or particles. Every citizen screen, the admin console and the initial citizen bundle belong to this layer, and the application is complete without anything else.
>
> **Advanced Visualization Layer.** An optional, isolated capability for specific legal-understanding experiences. It may use any browser-native or open-source rendering technology the experience genuinely needs (for example SVG, Canvas 2D, WebGL, WebGPU, three.js, React Three Fiber, OGL, or GSAP through DEC-042). The technology is selected for the experience and its comprehension problem, not predetermined by the architecture: use the simplest technology that achieves the experience, and do not avoid a more advanced one when it is genuinely necessary. No technology in this layer is mandatory, and none becomes an application-wide dependency.
>
> ```text
> Nyayam
> +-- Core UI layer (baseline)            React / semantic HTML, CSS / Tailwind, SVG, Framer Motion
> |                                        (+ GSAP approved sequences, + React Flow secondary map)
> +-- Advanced Visualization Layer         any suitable rendering technology, per feature
>     feature-scoped, independently loaded, accessible equivalent, graceful fallback,
>     performance- and security-gated; the core works when it is absent
> ```
>
> ## Requirements for every advanced-visualization feature
>
> 1. **Comprehension.** A written statement of the legal-understanding problem: which legal concept, relationship or consequence becomes substantially easier for a citizen to understand, and why the core layer cannot achieve it as well. Evaluated with the method of the comprehension study (MEP §11.8) or an equivalent pre-registered check, before production approval.
> 2. **Accessibility.** All important information exists in a semantic DOM equivalent (text, list or timeline) built from the same data. Advanced rendering never holds the only copy of essential legal information. Text and the accessibility tree are identical whether the advanced view is shown, hidden, failed or reduced (extends MEP §11.9 C3). The rendering surface holds no focusable content of its own unless it provides full keyboard operation with visible focus; otherwise it is hidden from assistive technology and the DOM equivalent is adjacent or one control away.
> 3. **Reduced motion.** The device setting and the in-app toggle give the same information and function, as a static view or a Next/Previous step-through (baseline §6.4; MEP §11.9 C5). No autoplay, no looping motion, no entrance animation on essential content (C4), nothing tied to scroll that hides or controls essential information (P-6).
> 4. **Fallback.** An intentional fallback to the DOM equivalent when the technology is unsupported, the module fails or times out, reduced motion is active, the device is unsuitable (capability or performance checks defined per feature), or the mobile strategy calls for it. On phones the DOM equivalent is the default unless real-device evidence supports the advanced view (MEP §11.9 C2, C12). The surrounding page never waits for the module.
> 5. **Performance.** Code lives in its own feature module, loaded on demand by dynamic `import()` behind an error boundary, and **never** in the initial citizen bundle (DEC-048 unchanged). The host page's essential content is visible before the module loads (T-UX-03). Rendering is demand-driven, with no perpetual render loop unless the experience requires it while visible. Each feature's download size, interaction latency and frame budget are proposed with the feature, **measured** on the 6× + slow-4G profile and on a real low-end Android phone, and recorded with its approval. DEC-048's interaction-latency target applies to the host page.
> 6. **Security.** The strict CSP is unchanged (DECISIONS C6, SECURITY_SPECIFICATION §8). Never `'unsafe-inline'` or `'unsafe-eval'`; no injected `<style>` elements; textures, models, fonts and shaders are bundled or served from the application's own origin (no remote runtime assets, no CDNs, no runtime downloads: C3). A technology that needs any other CSP change (for example `'wasm-unsafe-eval'` or `blob:` workers) is not adopted unless that specific change is approved through its own ADR, as C6 already requires for a nonce. Every dependency's licence is recorded at adoption.
> 7. **Data.** In production, driven by reviewed, versioned legal knowledge from the active release or by approved product data (C2). No one-off hard-coded scene, and no per-life-event visual work (MEP §11.9 C9). Legal text is never baked into images or textures as its only form. (Review-lab prototypes use fixture or review data only; requirement 9.)
> 8. **Approval (production integration).** A production feature, meaning one proposed for integration into the production application, is a Tier-B element (DEC-045): specific approval after evidence, including the mentor's (baseline §11, M4), scheduled no earlier than the first slice's Definition of Done (Gate 4), and never allowed to delay core P0 work (MEP §20.9 cut order applies). The gate: (1) the comprehension problem is written; (2) a small isolated prototype exists; (3) the DOM equivalent exists; (4) performance is measured; (5) reduced motion is checked; (6) mobile behaviour and fallback are checked; (7) CSP and local-only are checked (no CSP violation; no non-origin request, T-OFF-04); (8) the comprehension benefit is reviewed; (9) approval is recorded in DECISIONS.md. The review lab (requirement 9) is not subject to this approval; a lab prototype is an input to step (2), never a substitute for the gate.
> 9. **Review lab (review-only prototypes).** Once this ADR is accepted, the team may build isolated review-only prototypes and showroom experiments with any suitable advanced technology (for example Canvas, WebGL, WebGPU, three.js, React Three Fiber or OGL) **without separate mentor or Tier-B approval**. Every such experiment:
>    - is labelled "Concept — not approved" wherever it is shown;
>    - stays outside production builds (reachable only from the review showroom of a fixture/review build);
>    - stays on an unmerged review or proposal branch, together with any dependency it needs;
>    - uses fixture or review data only;
>    - obeys the CSP, local-only, accessibility and reduced-motion requirements (requirements 2, 3 and 6);
>    - is not evidence of production approval, and does not become part of the production application merely by existing.
>
>    Moving an experiment toward production starts the gate in requirement 8 (Tier-B and mentor approval), and requirements 1, 4, 5 and 7 then apply in full.
> 10. **No technology worship.** Never introduced because a technology is trendy, impressive or technically interesting, or to make a screen look premium.
>
> ## Consequences
>
> - Positive: the design team can propose the strongest experience for a legal idea without a pre-set technology list; the core stays fast, accessible and secure; DEC-044's evidence is honoured for the core.
> - Negative: each feature carries real cost — a duplicate DOM representation, device testing, a bundle split, a comprehension check and an approval round. Most ideas will remain in the core layer.
> - Enforcement added with the first approved feature (not before): an ESLint import rule confining advanced-rendering imports to the feature module (as `eslint.motion.js` does for GSAP); the bundle report fails if such code reaches the initial citizen bundle (extends T-PERF-UI-01); a parity-and-fallback test (proposed T-AVL-01) with the module blocked, the technology unavailable and motion reduced; the existing CSP-violation E2E and T-OFF-04.
>
> ## Not decided by this ADR
>
> - Any specific feature, technology or library.
> - Product scope. The **Constitution explorer is future scope** in the approved report (§29, and the scope list in §11.3) and in BACKLOG.md ("Future (P3 — not scheduled)"). This ADR does not schedule it; a review-only concept of it is allowed under requirement 9, and moving it into the capstone is a scope change for the team and the mentor.

### Approval route

1. **Team:** accept or reject ADR-0013 at the next iteration review (DECISIONS §4.2). DEC-044 is not one of C1–C4, so the mentor is not required for the architecture itself.
2. **Mentor — informed now:** the visual direction presents "interactive understanding" ever more strongly as a product principle; baseline §11 (M4) asks the team to tell the mentor explicitly rather than silently. Suggested line: *"We propose to allow, case by case, advanced visualizations (for example WebGL) for specific legal-understanding features, each with an accessible text equivalent, measured on a low-end phone, and each brought to you for approval as a Tier-B item. Nothing is scheduled."*
3. **Mentor — per production feature:** every advanced visualization proposed for production integration, as a Tier-B element. Experiments in the review lab (ADR-0013 requirement 9) need no separate mentor approval once the team has accepted ADR-0013.

### Documents that change on approval (option 1) — not before

| File | Change |
|---|---|
| `docs/DECISIONS.md` | Add DEC-056 to §2.5; set DEC-044 status to `SUPERSEDED` by DEC-056 (text unchanged); §5 cross-reference: ADR-0013 → DEC-056; close O-10; change-log row |
| `docs/ADR/ADR-0013-advanced-visualization-layer.md` | New, from the draft above, status *Accepted* with the date |
| `docs/ADR/ADR-0002-frontend-react-vite.md` | Revision §2: after "No Canvas/WebGL/3D in the baseline", add "(core layer; the Advanced Visualization Layer is governed by DEC-056 and ADR-0013)". Status line notes the revision date |
| `docs/ADR/README.md` | Add the ADR-0013 row |
| `docs/NYAYAM_MASTER_EXECUTION_PLAN.md` | §1.3: "Canvas/WebGL/3D are not in the core layer; an isolated Advanced Visualization Layer is allowed per approved feature (DEC-056, ADR-0013)." §11.6: retitle "Not in the core layer" and split into "Never" (shaders as transitions, particle or ambient backgrounds, scroll-jacking, autoplay intros, gamification, Learning Mode, lessons and quizzes, generated stories) and "Advanced Visualization Layer only, per approved feature (DEC-056)" (Canvas, WebGL, WebGPU and similar). §11.7: replace the Canvas/WebGL row with "Advanced Visualization Layer (any suitable rendering technology) — one approved feature at a time under ADR-0013; lazy, isolated, DOM equivalent as the phone and reduced-motion default — not for core screens, decoration or the initial bundle". §11.9 C10: "No Canvas/WebGL/WebGPU/3D/shaders in the core layer; the Advanced Visualization Layer only through DEC-056/ADR-0013, never in the initial citizen bundle." §19: reword the 3D/WebGL row to "Core screens: never. Advanced layer: one approved feature via ADR-0013, after G4", and add "Constitution explorer — future scope (report §29) — review-only concepts; scheduling is a scope change for the team and mentor". |
| `docs/PRE_IMPLEMENTATION_BASELINE.md` | §3.1: add a row "Advanced Visualization Layer — feature-scoped comprehension visuals — **Conditional, not installed** — DEC-056, ADR-0013". §10.2: T-PERF-UI-01 adds "and any advanced-rendering module"; add T-AVL-01 (parity and fallback) |
| `docs/TESTING_STRATEGY.md` | Interactive-UX test table: add T-AVL-01, merge-blocking for any feature in the layer |
| `docs/TECHNICAL_SPECIFICATION.md` | Frontend row: append "; Advanced Visualization Layer only per DEC-056 (ADR-0013)" |
| `docs/BACKLOG.md` | Under "Future (P3 — not scheduled)", add "Advanced visualization research (Tier B; ADR-0013 gate)"; no W03–W05 task |
| `frontend/README.md` | Bundle note: advanced-visualization modules are lazy and never in the initial bundle |

The living docs above get pointer-level edits; the UX feasibility report, its evidence, the approved report and dated status records are not changed.

---

## P-6 — Scroll-driven motion: one wording (O-11) — DECISION REQUIRED

### Finding

The approved documents disagree on scroll-linked motion. This is independent of P-5, but P-5's prototypes would meet it first.

| Source | Text |
|---|---|
| Baseline §6.3 "Where motion must NOT be used" | "Scroll-jacking, and motion tied to scroll position." |
| MEP §11.2, motion class table | "Scroll overview — 'How the process moves' section — scroll-linked — CSS scroll-driven animations; Framer Motion `useScroll` fallback; GSAP ScrollTrigger only for pinned or scrubbed sequences — reduced motion: static list" |
| MEP §11.4 (P1) and W14-02 | "Scroll-driven process overview — no low-contrast fades; `@supports` fallback" (if kept) |
| MEP §11.6 and UX §13.4 | Scroll-jacking banned |
| UX report §4.4, §6 | CSS scroll-driven animation "Push, with the contrast rule"; faded scroll-story text failed axe contrast (9 nodes) |

So the baseline bans all scroll-tied motion, while the MEP and the UX evidence allow a purposeful scroll-driven overview (P1, if kept).

### Proposed wording (spec PR to baseline §6.3; MEP §11.2 note) — PROPOSED, NOT APPROVED

> **Banned:** scroll-jacking (taking over or re-mapping the citizen's scrolling), pinned or scrubbed sequences that hold the page, and any scroll-linked motion that hides, fades below contrast, delays or controls access to essential information.
> **Allowed only as the MEP §11.2 "Scroll overview" class (P1, if kept, W14-02):** scroll-driven progress or overview cues — for example a progress path that fills, or a stage marker that moves as the citizen reads — where all text is present, readable and at full contrast at every scroll position, the citizen's scrolling is never altered, a static list is shown under reduced motion and where scroll-driven animation is unsupported, and CSS scroll-driven animation is used first (Framer Motion `useScroll` as fallback). GSAP ScrollTrigger pinning or scrubbing remains limited to an approved sequence under DEC-042.

**Documents that change on approval:** `docs/PRE_IMPLEMENTATION_BASELINE.md` §6.3; one sentence in `docs/NYAYAM_MASTER_EXECUTION_PLAN.md` §11.2 pointing to it; a change-log row in `docs/DECISIONS.md`. No decision is superseded (DEC-042, DEC-045, DEC-046 unchanged).

---

## Other contradictions found (recorded; not decided here)

| # | Between | Contradiction | Suggested owner |
|---|---|---|---|
| X-1 | DEC-046 and baseline §6.2 vs MEP §11.2 and `frontend/src/motion/tokens.js` | DEC-046 allows M0 transitions "≤ 250 ms"; baseline §6.2 limits "highlighting the current step" to ≤ 250 ms; the MEP class table and the motion tokens use Focus 250–350 ms (token 300), Branch 240–300 ms (260), Completion ≤ 400 ms (360) and Enter/exit ≤ 400 ms total | WS1: a spec PR either aligning the classes to DEC-046 or recording a decision for the MEP values |
| X-2 | Baseline §3.1 / §6.1 vs MEP §11.2 / §11.7 | Baseline: GSAP added only for an approved **M1** sequence. MEP: GSAP ScrollTrigger also for pinned or scrubbed **Scroll overview** sequences, which baseline §6.3 bans. `src/motion/sequences/README.md` follows the baseline (Explain class only) | WS1, together with P-6 |
| X-3 | MEP §11.4 vs BACKLOG E6-5 vs DEC-043 | The secondary React Flow map sits under "Advanced (P1)" in MEP §11.4 ("Always planned"), is **P0** in BACKLOG E6-5, and DEC-043 says it is the "first item cut if still inaccessible" | WS1 + WS6 |
| X-4 | DECISIONS §1 constraints vs MEP §11.9 UX constraints | Both are numbered C1–C8+ with different meanings (DECISIONS C3 = local-only; MEP §11.9 C3 = motion carries no information absent from text). Citations such as "C6" are ambiguous outside their document | WS6: prefix one set (e.g. "UX-C3") |
| X-5 | Baseline §3.1 and MEP §11.1 vs DEC-049 | Both still list a headless library (Radix or React Aria) as core; DEC-049 replaced it with native primitives (still `DECIDED (W1)`, O-5 open) | WS1 at the O-5 confirmation |
| X-6 | Baseline §6.6 vs DEC-048 | §6.6 still shows the unmeasured "budget set in Week 2 … gzipped" placeholder; DEC-048 fixed ≤ 90 KB **brotli** | WS1 (pointer edit) |
| X-7 | Team proposal §5.4 vs DEC-048 | The proposal says advanced experiences are excluded from the initial citizen bundle "whenever possible"; DEC-048 is absolute. DEC-056 above uses "never" | Resolved by DEC-056 wording |
| X-8 | MEP §1.3 / baseline §1 vs V3 brief §1–§3, §13 | The approved product is "situation-first … Situation → Understand → Connect → Navigate → Act → Explain", not e-learning (DECISIONS C5). The brief reorders it to "Understand law → Explore → Connect → Apply → Act" with Explore/Understand doors on the home page. A change of product framing is a scope matter for the team and mentor, not a visual decision | Team + mentor, if pursued |

## V3 brief wording that reads as approval (for the brief's author to qualify)

The brief's header says it "does not grant production approval". These passages nonetheless read as permission or approved scope today:

| Brief section | Wording | Approved position |
|---|---|---|
| §8 "Tier B — Advanced 2D Interaction" | "Use when appropriate: GSAP, ScrollTrigger, advanced SVG, Canvas" for "scroll-based storytelling" | GSAP only for approved sequences (DEC-042); Canvas excluded (DEC-044) until P-5 is decided; scroll storytelling limited by baseline §6.3 (P-6) |
| §8 "Tier C" and §37 "For production … Advanced experiences may use lazy-loaded Canvas, WebGL, OGL, Three.js, React Three Fiber, WebGPU/WGSL" | Reads as production permission | Not permitted until DEC-056/ADR-0013 are accepted, and then only per approved Tier-B feature |
| §25 "Current production-safe classes remain the baseline for W03-10" | Lists Explain and Scroll overview among them | Explain is "approved sequences only", M1 after Gate 4 and the study (MEP §11.2, C11, DEC-045). Scroll overview is P1 "if kept" (§11.4, W14-02). W03-10 uses M0 classes only |
| §25 "GSAP is permitted when justified" | — | Only for an approved sequence, lazy, in `src/motion/sequences/` (DEC-042); not yet installed |
| §5, §13, §33, §41 (Constitution explorer, "Explore" doors, "explore the whole Constitution") | Treats the Constitution explorer as a design target on the home page | Future scope (approved report §29; BACKLOG "Future (P3 — not scheduled)"). Review-only concepts only; scheduling is a scope change |
| §7.4, §26 (explanatory motion as a design language) | — | M1 needs mentor approval and study evidence (baseline §6.1; DEC-045; C11). Review prototypes only |
| §33 "north-star showcase … source-backed content only" | Consistent, if it stays review-only and labelled | Must not reach citizens: C2 (reviewed knowledge only) |

---

## Status — 5 Oct 2026

| # | Outcome | Still needed |
|---|---|---|
| P-5 | **Option 1 recorded** as DEC-056 (supersedes DEC-044) with [ADR-0013](../ADR/ADR-0013-advanced-visualization-layer.md), approved by Swastik Singh (WS2 lead) after reviewing this proposal, including the review-lab clarification. Living documents updated (see the DECISIONS.md change log, 5 Oct 2026). O-10 closed. | Team confirmation at the next iteration review (DECISIONS.md §4.2); inform the mentor (ADR-0013 *Actions*) |
| P-6 | **Recorded** as DEC-057; baseline §6.3 reworded; MEP §11.2 and §11.6 point to it. O-11 closed. | Team confirmation at the next iteration review |
| X-1 | Not a documentation-only fix (it changes DEC-046 or the motion classes): opened as **O-12** | WS1 + team decision |
| X-2, X-3, X-4, X-5, X-6 | Documentation consistency fixed: baseline §3.1 GSAP row aligned with DEC-042/DEC-057 (X-2); MEP §11.4 states the E6-5 priority and the DEC-043 cut rule together (X-3); MEP §11.9 explains "UX constraint Cn" versus DECISIONS C1–C8, no renumbering (X-4); baseline §3.1 and MEP §11.1 note the DEC-049 W1 result (X-5); baseline §6.6 points to DEC-048 (X-6) | — |
| X-7 | Resolved by DEC-056 ("never" in the initial citizen bundle) | — |
| X-8 | A product-scope question, deliberately not changed | Team + mentor, only if pursued |

The draft texts above are kept as the proposal record. The governing texts are now DEC-056, DEC-057 and ADR-0013.
