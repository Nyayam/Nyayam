# ADR-0013: Advanced Visualization Layer beside a lightweight core rendering baseline

- **Status:** Proposed — Approved by Swastik Singh (WS2 lead); pending team confirmation at the next iteration review. Approved on 5 October 2026 after reviewing proposal [P-5](../proposals/W03_DECISIONS_REQUIRED.md#p-5--advanced-visualization-layer-o-10--decision-required). The ADR becomes **Accepted** only when the team confirms it at the next iteration review and the confirmation is recorded in DECISIONS.md (§4.2; MEP §21.5). The mentor has **not yet** been informed (see *Actions*).
- **Date:** 2026-10-05 (proposed; approved by the WS2 lead)
- **Decision recorded as:** DEC-056 in [DECISIONS.md](../DECISIONS.md) (`PENDING TEAM CONFIRMATION`), which supersedes DEC-044 once confirmed.
- **Related:** DEC-042 (motion, GSAP), DEC-043 (React Flow), DEC-045 (interactive UX tiers), DEC-046 (M0), DEC-048 (UX budgets), DEC-049 (native primitives), DEC-057 (scroll-driven motion); constraints C2, C3, C5, C6, C7 (DECISIONS.md §1); UX constraints C1–C12 (MEP §11.9); [ADR-0002](ADR-0002-frontend-react-vite.md).

## Context

Nyayam's purpose is to make Indian law easier to understand. The approved baseline (ADR-0002, DEC-040…DEC-049) delivers that through an accessible, data-driven journey built with semantic HTML, Tailwind, SVG and Framer Motion, and DEC-044 excluded Canvas, WebGL and 3D everywhere.

That exclusion rests on measured evidence ([INTERACTIVE_UX_FEASIBILITY_REPORT.md](../INTERACTIVE_UX_FEASIBILITY_REPORT.md) §4.4, §13.4). A three.js 2.5D journey that duplicated the list cost:
- +104 KB br;
- FCP 2.2 s on the 6× + slow-4G profile;
- the slowest interactions measured (104 ms; 146 ms longest frame on an answer change);
- +328 MB desktop memory;
- a canvas with no semantics, so every detail had to be duplicated;
- and no comprehension case.

The team now wants room for experiences where a spatial or GPU-rendered view might make a legal idea materially clearer than DOM or SVG can: relationships between legal concepts, branching rules and exceptions, procedures and timelines, jurisdiction, cause and effect, and — in future scope — a Constitution explorer. The architecture should not decide in advance which technology that is, and it must not weaken any safeguard the baseline protects.

## Options considered

| Option | For | Against |
|---|---|---|
| 0. Keep DEC-044 as it is | Lowest risk; matches the measured evidence | Rules out a genuinely better legal-understanding experience before it can be tested |
| **1. Two layers: DEC-044's rule kept for a core layer; an optional, gated Advanced Visualization Layer** *(adopted)* | Keeps every safeguard for the core; lets a justified feature be built and measured; follows the register's change policy | Each feature carries real cost (duplicate DOM view, device testing, approval) |
| 2. Keep DEC-044 and read "the baseline" as "the core layer" in a separate decision | No supersession | Two live decisions on one topic; DEC-044's unqualified wording would still be quoted against the layer |

## Decision

Nyayam has two rendering layers.

**Core layer (the baseline).**
- Semantic HTML, CSS/Tailwind, SVG and Framer Motion.
- GSAP only for approved sequences (DEC-042); React Flow only as the secondary map (DEC-043).
- **No Canvas, WebGL, WebGPU, 3D scenes, shaders or particles.**
- Every citizen screen, the admin console and the initial citizen bundle belong to this layer, and the application is complete without anything else.

**Advanced Visualization Layer.** An optional, isolated capability for specific legal-understanding experiences.
- It may use any browser-native or open-source rendering technology the experience genuinely needs — for example SVG, Canvas 2D, WebGL, WebGPU, three.js, React Three Fiber, OGL, or GSAP through DEC-042.
- There is **no technology list**. The technology is selected for the experience and its comprehension problem, not predetermined by the architecture: use the simplest technology that achieves the experience, and do not avoid a more advanced one when it is genuinely necessary.
- No technology in this layer is mandatory, and none becomes an application-wide dependency.

```text
Nyayam
+-- Core UI layer (baseline)            React / semantic HTML, CSS / Tailwind, SVG, Framer Motion
|                                        (+ GSAP approved sequences, + React Flow secondary map)
+-- Advanced Visualization Layer         any suitable rendering technology, per feature
    feature-scoped, independently loaded, accessible equivalent, graceful fallback,
    performance- and security-gated; the core works when it is absent
```

## Requirements for every advanced-visualization feature

1. **Comprehension.** A written statement of the legal-understanding problem: which legal concept, relationship or consequence becomes substantially easier for a citizen to understand, and why the core layer cannot achieve it as well. Evaluated with the method of the comprehension study (MEP §11.8) or an equivalent pre-registered check, before production approval.
2. **Accessibility.**
   - All important information exists in a semantic DOM equivalent (text, list or timeline) built from the same data.
   - Advanced rendering never holds the only copy of essential legal information.
   - Text and the accessibility tree are identical whether the advanced view is shown, hidden, failed or reduced (extends UX constraint C3).
   - The rendering surface holds no focusable content of its own unless it provides full keyboard operation with visible focus; otherwise it is hidden from assistive technology and the DOM equivalent is adjacent or one control away.
3. **Reduced motion.** The device setting and the in-app toggle give the same information and function, as a static view or a Next/Previous step-through (baseline §6.4; UX constraint C5). No autoplay, no looping motion, no entrance animation on essential content (UX constraint C4), and no scroll-linked motion that hides or controls essential information (DEC-057).
4. **Fallback.** An intentional fallback to the DOM equivalent when:
   - the technology is unsupported;
   - the module fails or times out;
   - reduced motion is active;
   - the device is unsuitable (capability or performance checks defined per feature);
   - the mobile strategy calls for it.

   On phones the DOM equivalent is the default unless real-device evidence supports the advanced view (UX constraints C2, C12). The surrounding page never waits for the module.
5. **Performance.**
   - Code lives in its own feature module, loaded on demand by dynamic `import()` behind an error boundary, and **never** in the initial citizen bundle (DEC-048 unchanged).
   - The host page's essential content is visible before the module loads (T-UX-03).
   - Rendering is demand-driven, with no perpetual render loop unless the experience requires it while visible.
   - Each feature's download size, interaction latency and frame budget are proposed with the feature, **measured** on the 6× + slow-4G profile and on a real low-end Android phone, and recorded with its approval. DEC-048's interaction-latency target applies to the host page.
6. **Security.**
   - The strict CSP is unchanged (constraint C6; SECURITY_SPECIFICATION §8). Never `'unsafe-inline'` or `'unsafe-eval'`; no injected `<style>` elements.
   - Textures, models, fonts and shaders are bundled or served from the application's own origin: no remote runtime assets, no CDNs, no runtime downloads (constraint C3).
   - A technology that needs any other CSP change (for example `'wasm-unsafe-eval'` or `blob:` workers) is not adopted unless that specific change is approved through its own ADR, as C6 already requires for a nonce.
   - Every dependency's licence is recorded at adoption.
7. **Data.** In production, driven by reviewed, versioned legal knowledge from the active release or by approved product data (constraint C2). No one-off hard-coded scene, and no per-life-event visual work (UX constraint C9). Legal text is never baked into images or textures as its only form. (Review-lab prototypes use fixture or review data only; requirement 9.)
8. **Approval (production integration).** A production feature, meaning one proposed for integration into the production application, is a Tier-B element (DEC-045): specific approval after evidence, including the mentor's (baseline §11, M4), scheduled no earlier than the first slice's Definition of Done (Gate 4), and never allowed to delay core P0 work (MEP §20 contingency cut order applies). The gate:
   1. the comprehension problem is written;
   2. a small isolated prototype exists;
   3. the DOM equivalent exists;
   4. performance is measured;
   5. reduced motion is checked;
   6. mobile behaviour and fallback are checked;
   7. CSP and local-only are checked (no CSP violation; no non-origin request, T-OFF-04);
   8. the comprehension benefit is reviewed;
   9. approval is recorded in DECISIONS.md.

   The review lab (requirement 9) is not subject to this approval; a lab prototype is an input to step 2, never a substitute for the gate.
9. **Review lab (review-only prototypes).** With this ADR accepted, the team may build isolated review-only prototypes and showroom experiments with any suitable advanced technology (for example Canvas, WebGL, WebGPU, three.js, React Three Fiber or OGL) **without separate mentor or Tier-B approval**. Every such experiment:
   - is labelled "Concept — not approved" wherever it is shown;
   - stays outside production builds (reachable only from the review showroom of a fixture/review build);
   - stays on an unmerged review or proposal branch, together with any dependency it needs;
   - uses fixture or review data only;
   - obeys the CSP, local-only, accessibility and reduced-motion requirements (requirements 2, 3 and 6);
   - is not evidence of production approval, and does not become part of the production application merely by existing.

   Moving an experiment toward production starts the gate in requirement 8 (Tier-B and mentor approval), and requirements 1, 4, 5 and 7 then apply in full.
10. **No technology worship.** Never introduced because a technology is trendy, impressive or technically interesting, or to make a screen look premium. The question for every feature is: *"What becomes substantially easier for a citizen to understand because of this technology?"*

## Consequences

- **Positive:** the design team can propose the strongest experience for a legal idea without a pre-set technology list; the core stays fast, accessible and secure; DEC-044's evidence is honoured for the core.
- **Negative:** each feature carries real cost — a duplicate DOM representation, device testing, a bundle split, a comprehension check and an approval round. Most ideas will remain in the core layer.
- **Enforcement, added with the first approved feature (not before):**
  - an ESLint import rule confining advanced-rendering imports to the feature module, as `eslint.motion.js` does for GSAP;
  - the bundle report fails if such code reaches the initial citizen bundle (T-PERF-UI-01, extended);
  - T-AVL-01: parity and fallback with the module blocked, the technology unavailable and motion reduced;
  - the existing CSP-violation E2E and T-OFF-04.
- **Nothing is installed by this ADR.** No dependency is added until a feature (or a review-lab experiment on its own branch) needs one.

## Not decided by this ADR

- Any specific feature, technology or library.
- **Product scope.** The Constitution explorer is future scope in the approved report (§11.3, §29) and in BACKLOG.md ("Future (P3 — not scheduled)"). This ADR does not schedule it. A review-only concept of it is allowed under requirement 9; moving it into the capstone is a scope change for the team and the mentor.
- The product framing in the V3 visual brief ("Understand → Explore → Connect → Apply → Act") differs from the approved situation-first product (MEP §1.3; constraint C5). That is a scope question, not decided here.

## Actions

| # | Action | Owner |
|---|---|---|
| 1 | Confirm this ADR at the next iteration review and record the confirmation in DECISIONS.md §6 | Team (WS6 records) |
| 2 | Inform the mentor (baseline §11, M4), e.g.: *"We propose to allow, case by case, advanced visualizations (for example WebGL) for specific legal-understanding features, each with an accessible text equivalent, measured on a low-end phone, and each brought to you for approval as a Tier-B item. Nothing is scheduled."* | Team lead / WS1 |
| 3 | Add the enforcement listed above with the first approved feature | WS1 |
