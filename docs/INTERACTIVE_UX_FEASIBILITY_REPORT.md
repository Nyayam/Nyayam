# KanoonSetu — Interactive UX Feasibility Report

| | |
|---|---|
| Status | **Feasibility evidence — not an approval, not an implementation start.** No ADR, specification, backlog or the approved report was changed. |
| Date | 2026-09-24 |
| Question | Can KanoonSetu push its frontend design and interaction quality very high — with React/JSX, Framer Motion, GSAP, React Flow and possibly advanced visual techniques — and still be delivered by six students in five months on the available hardware, without compromising legal correctness, accessibility, security, performance or the deterministic architecture? |
| Evidence | [evidence/interactive-ux-feasibility/](evidence/interactive-ux-feasibility/README.md): raw results plus a disposable benchmark harness |
| Related | [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md) (Tier A/B/C, motion classes M0/M1); [SECURITY_SPECIFICATION.md](SECURITY_SPECIFICATION.md) (CSP); ADR-0002 (frontend, *Proposed*) |

**How the evidence was produced.**
- I built a disposable prototype of the consumer journey: 10 steps, with a decision point and two branches, taken from the draft in FIRST_VERTICAL_SLICE §4 (not reviewed legal content). A 15-step version was used for the worst case.
- The prototype has six variants on identical content:

| Page | What it is |
|---|---|
| `normal` | No animation library; CSS transitions only |
| `fm` | Framer Motion (package `motion`) |
| `gsap` | GSAP with ScrollTrigger, Flip and `useGSAP` |
| `flow` | The `normal` page plus a lazy-loaded React Flow map |
| `worst` | 15 steps all expanded, Motion layout animations, GSAP-animated SVG connectors, a 400-particle canvas, CSS 3D tilt and React Flow all at once |
| `three` | A three.js/WebGL 2.5D journey scene above the list |

- Each variant was served under the **exact production CSP** from SECURITY_SPECIFICATION.
- Each was driven by Playwright in the installed Chrome 153, with Chrome DevTools Protocol CPU and network throttling, touch input and phone viewports.
- The performance benchmark ran 3 repetitions × 3 profiles × 6 pages = 54 runs; all figures are medians.

---

## 1. Executive conclusion

**GO WITH CONSTRAINTS.**

A very high-quality interactive journey is feasible. Measured on a 6× CPU-throttled phone profile, even the worst-case page stayed responsive:
- slowest interaction 104 ms (the usual "good" threshold for interaction delay is 200 ms);
- JS heap ≤ 9.2 MB;
- no CSP change required for the default configuration.

The ceiling is set by three things, not by hardware:
1. **Accessibility defects that ambitious visuals introduce by default**, all found here:
   - the ADR-0002 plan to `aria-hidden` the React Flow map fails an automated check;
   - scroll-fade effects fail contrast;
   - React Flow nodes shrink to 18 px on a phone;
   - an entrance animation hid the **current step** entirely in one implementation.
2. **Team capacity:** about 1.5 people on frontend, next to a critical path of legal content.
3. **No comprehension evidence yet** that animation beats a well-designed static journey.

The evidence supports:
- **Framer Motion** as the single animation system;
- **React Flow** as a *secondary*, lazy-loaded map;
- **SVG and CSS scroll-driven animation** for the rest.

It does **not** support shipping GSAP by default, nor Canvas/WebGL/3D for this capstone.

Short answers:

| Question | Answer | Key evidence |
|---|---|---|
| Hardware adequate for development? | **Yes** | i7-13700HX / 31.75 GB / 240 Hz display. Worst page used 1.3 CPU cores and 48% of the integrated GPU on desktop (§2). |
| Framer Motion? | **Yes, as the one motion system** | Covers use cases A–H. Exit and layout animations are declarative. Reduced motion verified. About +36 KB br, or +13 KB initial with async `LazyMotion` (§3, §8). |
| GSAP? | **Not by default.** Reserve it for at most one approved, scrubbable storytelling sequence, lazy-loaded | Overlaps Motion on 7 of 8 use cases. Its React integration produced the worst defect of the sprint. +39 KB br for core + ScrollTrigger (§3, §4.3). |
| React Flow? | **Yes, secondary only** | 51 KB br lazy chunk; map ready in 1.66 s on 6× + slow 4G; pan smooth. On a 360 px phone nodes are 18 px tall, and hiding it from screen readers as specified fails axe (§3.3, §6). |
| Canvas / WebGL / 3D? | **No** (CSS 3D only for tiny affordances, if at all) | three.js adds 104 KB br and the slowest interactions (104 ms on 6×). Zero accessibility or comprehension value (§4.4). |
| CSP blocker? | **Only one:** Motion `AnimatePresence mode="popLayout"` | 3 `style-src-elem` violations under the strict policy; 0 with a per-response nonce; 0 for everything else (§7). |
| Mobile performance? | **Feasible**, with an initial JS budget and no JS entrance animations | `normal` FCP 1.2 s, `fm` 1.5 s, `worst` 3.0 s on 6× + slow 4G (§5) |
| Does motion help understanding? | **Unknown** — no humans were tested | Experiment designed (§9); it must run before explanatory motion (M1) is kept |

---

## 2. Hardware evidence

Measured 24 Sep 2026 with PowerShell/CIM, `nvidia-smi`, the tool CLIs and the in-page WebGL renderer string.

| Item | Measured |
|---|---|
| CPU | Intel Core i7-13700HX: 16 cores / 24 threads (CIM reports base clock 2.1 GHz) |
| RAM | 31.75 GB total, ~15 GB free at the time |
| GPUs | NVIDIA RTX 4060 Laptop, 8,188 MiB VRAM (idle, driver 616.64); **Intel UHD Graphics drives the display** at 2560×1600 @ **240 Hz** (hybrid graphics) |
| Browser GPU path | Chrome's WebGL renderer: `ANGLE (Intel, Intel(R) UHD Graphics … Direct3D11)`. Hardware-accelerated, **on the integrated GPU, not the RTX 4060**. |
| Disk | 205.5 GB free on C: (233 GB before the earlier sprint's model downloads) |
| OS | Windows 11 Home Single Language 10.0.26200 |
| Power | Balanced plan, on AC |
| Browsers | Chrome 153.0.8010.53, Edge 153.0.4234.48, Firefox 156.0.1 |
| Node / npm / pnpm | Node 22.13.1, npm 11.4.2, **pnpm not installed**, yarn not installed |
| Versions tested | react 19.3.0, motion 13.4.3, gsap 3.15.0, @gsap/react 2.1.2, @xyflow/react 12.12.0, three 0.186.0, vite 8.3.1, tailwindcss 4.3.3, playwright 1.63.0, axe-core 4.13.0 |

**Desktop resource use while each page animated continuously.**
- Measured over 10 s with Windows performance counters.
- "Memory" is the increase over the user's own Chrome, which was already open using ≈ 1.75 GB.
- The GPU figure is system-wide 3D-engine utilisation of the integrated GPU.

| Page | Chrome CPU (cores) | Integrated GPU 3D % | Memory increase (MB) |
|---|---|---|---|
| (idle baseline) | 0.0 | 5.5 | — |
| normal | 0.3 | 6.4 | +152 |
| gsap | 0.5 | 10.9 | +191 |
| flow (map open, zooming) | 0.4 | 8.3 | +181 |
| fm | 1.0 | 25.6 | +220 |
| three | 0.8 | 18.4 | +328 |
| worst | 1.3 | 47.8 | +273 |

**Conclusion.** Development of any of these variants is comfortable on this laptop. The laptop is **not** a proxy for users: its 240 Hz display, desktop CPU and dedicated GPU all flatter the results. That is why §5 uses throttled phone profiles, and why a real low-end phone remains an untested gap (§17).

---

## 3. Library evaluation

### 3.1 Framer Motion vs GSAP on the eight KanoonSetu use cases

Both libraries implemented the same behaviours behind one interface (`adapter-fm.jsx`, `adapter-gsap.jsx`); a CSS-only adapter served as the baseline.

| Use case | Framer Motion (`motion`) | GSAP | CSS only | Owner |
|---|---|---|---|---|
| **A. Card reveal** (open/close a step section) | `AnimatePresence` + `height: 'auto'` animates **both open and close** | Open is easy. **Close needs extra code:** React removes the node before GSAP can animate it. | Open only | **Motion** |
| **B. Current-step transition** (marker moves to the new step) | Spring, `initial={false}` | `gsap.to(y)` via `useGSAP` | `transform` transition, cheapest | **CSS or Motion** |
| **C. Timeline progression** (SVG progress path) | `pathLength` | Tween `strokeDashoffset` | `stroke-dashoffset` transition | **CSS** |
| **D. Branch transition** (swap the decision detail) | `AnimatePresence mode="wait"` (**not** `popLayout`, see §7) | Re-run `from` tween on key change | none | **Motion** |
| **E. SVG path animation** | `pathLength` | Plain tweens (DrawSVG plugin not needed) | Dash transitions | **CSS/Motion** |
| **F. Coordinated multi-element storytelling** (step → documents → authority → time limit) | `animate([...sequence])`, 5 beats: worked | `timeline()` with stagger: worked, and supports **scrubbing, reversal and labels** natively | `setTimeout` class steps | **Motion**; GSAP only if a sequence must be scrubbed or reversed |
| **G. Scroll-driven sequence** | `useScroll` + `useTransform` | ScrollTrigger scrub (pinning available) | `animation-timeline: view()`, **zero JS** where supported | **CSS scroll-driven**, Motion fallback |
| **H. Layout/state transitions** (steps enter/leave after an answer changes) | `layout="position"` + `AnimatePresence`: declarative | Flip needs the "before" state, which forced a **class component with `getSnapshotBeforeUpdate`**; this integration caused the defect in §4.3 | none | **Motion** |

### 3.2 Should both be used?

**Not by default.**
- **Overlap:** GSAP's only clear advantage here is F-with-scrubbing and pinned scroll scenes. Neither is in the MVP, and neither has been shown to improve understanding.
- **Integration hazard (measured):** the first straightforward GSAP adapter left the current step at opacity 0 (§4.3), and captured layout on every render (2,277 ms of script time on the 6× profile, against 376 ms after the fix). Motion's declarative model had neither problem.
- **Bundle:** adding GSAP core + ScrollTrigger on top of Motion costs about +39 KB br on every page that imports it (§8).
- **Maintenance:** two animation models, two reduced-motion code paths (Motion uses `MotionConfig`/`useReducedMotion`; GSAP needed its own `matchMedia` checks in every tween) and two sets of React integration rules for a ~1.5-person frontend team.
- **Performance is not a differentiator.** After the fix, GSAP was comparable to Motion and slightly cheaper in style recalculation on 6×: 104 ms vs 312 ms per scenario, with 80 ms vs 88 ms worst latency.

**When GSAP becomes justified:** one approved M1 sequence (baseline §6.1) that must scrub with scroll, be reversible, or pin. Then load it lazily, only on that screen, behind the motion module, and record the decision in the frontend ADR. This keeps GSAP available without paying for it everywhere.

### 3.3 React Flow

| Measure | desktop | mobile 4× | mobile 6× |
|---|---|---|---|
| Map ready after tap (lazy chunk + first render, slow 4G on mobile) | 634 ms | 887 ms | 1,657 ms |
| Tap-to-paint latency, "Show as map" | 16 ms | 32 ms | 104 ms |
| Pan: longest frame interval | 5 ms | 4 ms | 13 ms |
| Zoom (wheel / touch pinch): latency, longest interval | —, 8 ms | 16 ms, 8 ms | 56 ms, 37 ms |
| JS heap at end of scenario | 6.1 MB | 6.9 MB | 6.1 MB |
| Lazy chunk | 190.7 KB raw / 58.9 KB gz / **51.3 KB br** | | |

**Findings:**
- **Performance is fine.**
- **Readability on a phone is not.** On a 360 px viewport, `fitView` makes step nodes 116×18 px: unreadable, and below any touch-target guidance (§6).
- **Accessibility:**
  - The ADR-0002 plan (`aria-hidden` wrapper) **fails axe** (`aria-hidden-focus`): React Flow keeps 4–6 focusable elements (pane and attribution link) inside the hidden region.
  - React Flow's own keyboard mode passes that rule but adds **~50 tab stops**, 45 of which had **no visible focus indicator** without custom CSS.
  - The default attribution link failed colour contrast. Its maintainers ask non-subscribers to keep it, so restyle it rather than remove it.
- **Failure path works:** blocking the map chunk showed the fallback message and the list stayed fully usable.
- **Conclusion:** React Flow is appropriate for a *secondary* "see the whole route" map on tablet and desktop, and for an optional phone view. The **list/timeline stays primary**, especially on mobile. The a11y design in ADR-0002 must change (§6.3).

---

## 4. Animation feasibility

### 4.1 What was animated

- **All variants:** reveal, "you are here" marker, SVG progress path, enter/exit of steps on answer change, branch swap, a 5-beat "Show how this connects" sequence, a scroll-linked process story, and the citation dialog.
- **Worst case adds:** 15 cards animating layout simultaneously, 15 continuously animated SVG connectors (GSAP), a 400-particle canvas, and CSS 3D tilt on all cards.

### 4.2 Result

Every variant ran all interactions without errors under the production CSP (`popLayout` aside; §7). On desktop no interaction exceeded 48 ms tap-to-paint. Phone results are in §5.

### 4.3 A defect class that matters more than speed

With the first GSAP adapter, **step 1 — the citizen's current step — stayed at opacity 0 permanently** (motion enabled; reduced motion was fine). All 9 runs reproduced it.
- **Cause:** the staggered entrance tween was interrupted when React re-rendered immediately (auto-opening the current step) and Flip captured the half-finished state.
- **How it was found:** only by the automated "essential content becomes fully visible" check. Not by looking at the page, not by axe, not by the text-parity test (the text was in the DOM, just invisible).
- **Fix:** finish the entrance tween before capturing layout, and run Flip only when the set of steps changes.

Two lessons:
1. **Entrance animations on essential legal content are banned.** With Motion's staggered entrance, essential content became fully visible 122 ms (desktop) to 143 ms (6×) *after* first paint.
2. **The "essential content visible" check (baseline T-UX-03) must be a merge-blocking CI test.**

### 4.4 Advanced visual techniques

| Technique | 1. Improves legal understanding? | 2. Feasible? | 3. Mobile? | 4. Complexity | 5. Performance cost (measured where tested) | 6. Accessibility cost | 7. Maintenance | 8. Fits 5 months? | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| **SVG animation** (progress path, connectors, relationship lines) | **Yes, when it draws a real relationship** (step ↔ document ↔ authority) | Yes | Yes | Low | Progress path and connectors cheap; 15 continuously animated connectors were part of `worst` | Low if `aria-hidden` with text equivalent | Low (data-driven) | Yes | **Push** |
| **CSS scroll-driven animation** | Modest: pacing a process overview | Yes (Chromium; `@supports` fallback elsewhere) | Yes | Low | Zero JS; smooth in all profiles | **Contrast failure when text is faded** (axe: 9 nodes) → never fade text below contrast; move or reveal instead | Low | Yes | **Push, with the contrast rule** |
| **CSS 3D transforms** | No evidence; tilt is decoration | Yes | Yes | Low | Cheap (tilt of 15 cards: 40 ms latency on 6×) | Motion sensitivity; must be off under reduced motion | Low | Yes | **Only for tiny affordances, or not at all** |
| **Canvas 2D** (particles, ambient) | **No** | Yes | Costly | Low–moderate | Part of `worst`: continuous main-thread work, 48% integrated-GPU use on desktop | None provided; decoration | Low | Yes, but pointless | **Not justified** |
| **WebGL / three.js 2.5D journey** | **No evidence**; spatially attractive but duplicates the list | Yes | Works, but it is the slowest page | High | **+104 KB br**; FCP 2.2 s on 6× + slow 4G; slowest interactions (104 ms; 146 ms longest frame on answer change); +328 MB desktop memory; frame intervals up to 163 ms during the story on desktop | High: canvas carries no semantics; everything must be duplicated as text | High (3D layout per life event, text-in-texture, device quirks) | Only by displacing core work | **Not justified** |
| **Shader / procedural transitions** | No | Yes | Risky on low-end GPUs | High | Not measured (no use case survived question 1) | High | High | No | **Not justified** |
| **Shared-element "cinematic" transition** (list card expands into a focused step view) | **Plausibly yes**: keeps the citizen oriented ("where did I come from") | Yes with Motion `layoutId` (not separately benchmarked) | Yes | Moderate | Expected ≈ Motion layout costs measured in `fm` | Focus management needed | Moderate | Yes | **Possible with discipline** |

---

## 5. Mobile performance evidence

**Profiles** (Chrome DevTools Protocol emulation; **no real phone was available**):

| Profile | Viewport | CPU | Network |
|---|---|---|---|
| desktop | 1280×800 | 1× | none |
| mobile 4× (mid-range proxy) | 360×780, DPR 2, touch | 4× slowdown | slow 4G: 150 ms RTT, 1.6 Mbps down |
| mobile 6× (low-end proxy) | same | 6× slowdown | same |

The server compressed responses (brotli), as a production proxy would. Medians of 3 runs.

**Load and memory:**

| Page | FCP 4× / 6× (ms) | Essential content fully visible 6× (ms) | JS transferred (KB) | Total blocking time 6× (ms) | JS heap end 6× (MB) |
|---|---|---|---|---|---|
| normal | 1,040 / 1,200 | 1,156 | 64 | 248 | 4.5 |
| gsap (fixed) | 1,352 / 1,556 | 1,516 | 113 | 381 | 6.2 |
| fm | 1,296 / 1,492 | **1,635** (entrance stagger hides content ~143 ms after FCP) | 110 | 324 | 7.5 |
| flow (map lazy) | 1,056 / 1,476 | 1,422 | 64 (+51 on demand) | 300 | 6.1 |
| three | 1,984 / 2,216 | 2,106 | 169 | 467 | 5.7 |
| worst | 1,888 / **2,996** | 3,044 | 185 | **685** | 8.3 |

**Interaction latency** (tap to next paint, from the Event Timing API; median of 3; 6× profile):

| Page | Reveal | Current step | Answer change | Branch | Story | Citation | Map open / zoom |
|---|---|---|---|---|---|---|---|
| normal | 48 | 56 | 32 | 40 | 16 | 40 | — |
| fm | 88 | 72 | 48 | 40 | 32 | 48 | — |
| gsap (fixed) | 40 | 48 | 80 | 32 | 16 | 40 | — |
| flow | 64 | 64 | 40 | 40 | 16 | 32 | 104 / 56 |
| three | 48 | 56 | **104** | 40 | 16 | 48 | — |
| worst | 48 | 48 | 72 | 88 | 40 | 64 | — |

**Frame stability** (all interaction windows summed on 6×; a "janky" interval is > 25 ms, i.e. a missed 60 Hz frame; "severe" is > 50 ms):

| Page | Janky | Severe | Main-thread script / layout / style during scenario (ms) |
|---|---|---|---|
| normal | 3 | 0 | 255 / 21 / 94 |
| gsap (fixed) | 4 | 1 | 376 / 63 / 104 |
| fm | 6 | 2 | 551 / 65 / 312 |
| three | 9 | 4 | 1,709 / 25 / 90 |
| worst | 9 | 6 | 2,638 / 69 / 843 |
| flow (incl. map open, pan, zoom) | 12 | 5 | 1,229 / 107 / 289 |
| *gsap, first (defective) adapter* | *8* | *5* | *2,277 / 148 / 174* |

**What this means:**
- **The interactive journey itself is cheap.** Every interaction on every page stayed ≤ 104 ms on the 6× profile, well inside the usual 200 ms "good" threshold. Motion roughly doubles the main-thread cost of the CSS baseline but stays responsive.
- **Load is the real mobile cost.** JS size drives first paint on slow 4G: 64 KB → 1.2 s, 110 KB → 1.5 s, 185 KB → 3.0 s. A JS budget matters more than the choice of animation library.
- **Memory is not a constraint** at this scale: JS heap ≤ 9.2 MB in every run. Low-memory devices were not emulated (§17).

**Caveats.**
- CPU throttling slows the main thread only; GPU rasterisation and compositing on a real low-end phone are not emulated.
- Headless Chrome ticked at the laptop's 240 Hz, so frame counts are relative to a 60 Hz budget.
- Treat the absolute numbers as a proxy, and confirm them on a real phone (§18).

---

## 6. Accessibility evidence

### 6.1 Automated and scripted results

| Test | Result |
|---|---|
| axe-core (WCAG 2.1 A/AA rule tags), 7 page configurations × desktop and mobile | **Two real defect types found.** (1) `color-contrast`: scroll-story stages faded to 35% opacity (9 nodes on every page with the story), and React Flow's attribution link. (2) `aria-hidden-focus` (serious) on the React Flow map wrapped in `aria-hidden`, as ADR-0002 proposes. No other violations. |
| Reduced motion (OS setting emulated) | For **every** variant, reveal, current-step, answer-change and branch **settled within 60 ms** (screenshots at +60 ms and +1.5 s were identical). With motion enabled they visibly animated. The "story" still changes over ~2 s under reduced motion because it becomes a colour step-through; see §6.3. |
| Text parity: motion on vs reduced vs **motion off** | `main` text **identical** in all three modes for `fm`, `gsap` and `worst` (3,538 and 5,404 characters) |
| Accessibility-tree parity (ARIA snapshot) | **Identical** in all three modes for all three pages |
| Keyboard-only walk (Tab ×160) | All step toggles reached (9/9; 15/15 in `worst`). **0 focus stops without a visible indicator** in the journey. Focus kept after "Mark as done" and after an answer change (never lost to `body`). |
| React Flow, hidden mode | 6 focus stops **inside `aria-hidden`**: keyboard users land on invisible-to-screen-reader elements |
| React Flow, native keyboard mode | Passes `aria-hidden-focus`; +50 tab stops, **45 without visible focus** (needs custom focus CSS and a "skip map" link) |
| Graph unavailable (map chunk blocked) | Fallback message shown; list fully functional |
| Screen-reader path (ARIA snapshot of the list) | All step titles, section headings, lists and `[expanded]` states exposed; exactly one `aria-current="step"` |
| Touch targets on a 360 px phone | Default checkboxes 13×13 px; citation links 20 px tall; map nodes 116×18 px. 21 of 30 targets are under 44 px (32 of 41 with the map open). |

### 6.2 Answer to "does the accessible version feel like a broken fallback?"

In this prototype, no. Reduced motion and motion off render the **same page, same text, same tree**, just without movement. That holds only because the prototype followed one rule throughout: motion wraps state changes that the list view already expresses in text. If a scene carries meaning only visually (the three.js path, particle fields, a pinned GSAP story), the accessible version *does* become a lesser fallback. That is a design constraint, not a library limitation.

### 6.3 Required changes (feed into the baseline once approved)

1. **Replace ADR-0002's `aria-hidden` map.** Options:
   - use React Flow's accessible mode with node `ariaLabel`s, visible focus styles and a "Skip map" link; or
   - show the map as a non-focusable picture with a text summary, reachable only from the list.
2. **Never animate text opacity below a contrast-safe level.** Scroll storytelling uses position or reveal, not low-contrast fades.
3. **Touch targets ≥ 44×44 px for primary actions and ≥ 24×24 px minimum.** The 24 px floor is WCAG 2.2 SC 2.5.8; the project cites 2.1, but 2.2 is the better target. Styled checkboxes are required.
4. **Under reduced motion, "Show how this connects" becomes a manual step-through** (Next/Previous), not an automatic 2 s colour sequence.
5. **Keep the "essential content visible" check** (§4.3) as a merge blocker.

---

## 7. CSP / security findings

The policy tested is exactly the production one:
`default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`.

| Candidate | Injects `<style>`? | Uses eval? | Result under the strict CSP |
|---|---|---|---|
| React 19 inline `style={}` (used by all libraries for transforms) | No — sets properties through the DOM style API, which CSP does not govern | No | **0 violations** |
| Framer Motion, default modes (`sync`, `wait`, layout, `useScroll`, `animate`) | No | No | **0 violations** |
| **Framer Motion `AnimatePresence mode="popLayout"`** | **Yes** — `PopChild` appends a `<style>` element per exiting child (source: `framer-motion/dist/es/components/AnimatePresence/PopChild.mjs`) | No | **3 `style-src-elem` violations**; the injected rule is blocked, so the exiting element's size pinning silently fails |
| Same, with a per-response nonce in `style-src` passed via `MotionConfig nonce` | Yes, with nonce | — | **0 violations** |
| Motion `AnimateView` (view-transition helper) | **Yes, without nonce support** (source inspection only; not exercised) | — | Would be blocked; do not use |
| GSAP core, ScrollTrigger, Flip, `useGSAP` | No | No | **0 violations** |
| React Flow 12 (+ its stylesheet imported through Vite) | No | No | **0 violations**; nodes styled correctly |
| Tailwind v4 (static stylesheet) | No | — | 0 violations |
| SVG (inline, React-rendered) | No | — | 0 violations |
| Canvas 2D / WebGL (three.js) | No | No | 0 violations. CSP does not govern drawing; `worker-src` falls back to `script-src 'self'`, which blocks blob workers (none used here). |
| Vite production build | No inline scripts | — | 0 violations |

**Blocker:** only `AnimatePresence mode="popLayout"` (and Motion's `AnimateView`).

**Strongest secure approach:**
1. **Do not use those two features.** `mode="wait"`/`"sync"` covered every KanoonSetu case in this prototype.
2. Keep the CSP **unchanged**.
3. Add a CI test that runs the E2E suite under the production CSP and **fails on any `securitypolicyviolation` event** (exactly what `smoke.mjs` does).
4. Only if a future feature truly needs injected styles: a **per-response nonce** set by the reverse proxy and passed to `MotionConfig`. That worked here (0 violations), but it adds proxy templating and makes the HTML uncacheable.
5. **Never** `'unsafe-inline'`.

**Development note (not measured):** Vite's dev server injects `<style>` tags for hot reload, so the strict CSP must be applied to production builds, not the dev server. The CI check must run against the built output.

**Residual risk.**
- A future library update could start injecting styles. The CI violation check catches this.
- A nonce, if ever adopted, is only as strong as its per-response randomness.

---

## 8. Bundle / dependency findings

Measured from the actual build: Vite 8 (Rolldown), minified, gzip-9 and brotli computed on the emitted files. The baseline is React 19 + ReactDOM.

| Item | brotli KB | gzip KB | Notes |
|---|---|---|---|
| React + ReactDOM (hello world) | 57.4 | 66.7 | Baseline |
| KanoonSetu journey page, CSS only (`normal`) | **63.1** | 73.3 | App code ≈ 6 KB gz |
| Tailwind stylesheet (journey) | — | 4.1 | Static, tree-shaken classes |
| + Motion, `useAnimate` from `motion/react-mini` | +4.0 | +4.5 | WAAPI-only; no layout or exit |
| + Motion, hybrid `animate()` | +20.4 | +22.4 | |
| + Motion, `LazyMotion` with **async** `domAnimation` | **+14.1 initial** (+13.7 lazy) | +15.4 (+15.0) | Features load after first render |
| + Motion, full `motion` components + `AnimatePresence` + layout | +36.6 | +40.8 | Synchronous `LazyMotion` saved **nothing** (+40.6 gz) |
| + GSAP core | +23.9 | +26.4 | |
| + GSAP core + ScrollTrigger | +39.3 | +43.3 | |
| + GSAP core + ScrollTrigger + Flip + `useGSAP` | +47.4 | +52.3 | |
| React Flow (lazy chunk incl. CSS) | 51.3 | 58.9 | Loaded only when the map opens |
| three.js (minimal scene, tree-shaken) | 103.9 | 126.7 | |
| `fm` page total | 107.8 | 122.9 | |
| `gsap` page total | 111.4 | 126.6 | |
| `worst` page total (Motion + GSAP + React Flow eager) | 181.7 | 206.6 | |

**Recommendations:**
- **Initial JS budget for the citizen route: ≤ 90 KB br.** That is React + app + Motion via async `LazyMotion`, leaving ~13 KB headroom for real app code (63 + 14 = 77 KB measured).
- **Lazy-load at component level:** the React Flow map, any GSAP sequence, the admin console (route level) and the citation viewer if it grows.
- **Enforce the budget in CI** (build report; fail if more than 10% over).

---

## 9. Comprehension experiment

**Status: designed, not run.** No evidence yet shows that interaction or animation improves legal understanding. Running the experiment needs human participants; the benchmark pages are ready-made stimuli.

### 9.1 Question

With the same reviewed journey, does an interactive treatment help citizens identify what to do, what they need, who handles it and how a decision works, better or faster than a static one? And does *meaningful* animation add anything on top of interaction?

### 9.2 Conditions (identical reviewed text)

| Code | Condition | Built from |
|---|---|---|
| A | Plain text: the journey as one ordered page of headings and paragraphs | `normal` with every card expanded, rail and marker hidden |
| B | Static visual journey: rail, step cards, grouped sections, all expanded, scrolling only | `normal?allopen`, controls hidden |
| C | Interactive, no motion: disclosure, "you are here", selectable decision point, checklist, citations | `normal?motion=off` |
| D | Interactive + meaningful motion (M0 + "Show how this connects" + branch transition) | `fm` |

### 9.3 Design

- **Between-subjects on condition, within-subjects on scenario.** Each participant sees one condition (so nobody learns the journey twice) and answers questions about two consumer scenarios, e.g. S1 (online, seller not contacted) and S3 (older than two years).
- **Participants:** target 8 per condition (32). At least a quarter should be less comfortable reading English. No team members.
- **Assignment:** rotate conditions in arrival order (A, B, C, D, A, …).
- **Device:** one mid-range Android phone for every session.

### 9.4 Measures

Questions are asked after up to 4 minutes with the journey:

| # | Question | Scored |
|---|---|---|
| Q1 | What should you do next? | Correct / partly / wrong against the golden journey |
| Q2 | Which documents do you need for the filing step? | Correct items; **invented items** |
| Q3 | Who decides your complaint? | Correct authority |
| Q4 | At the decision point, what are your options, and must you pick one? | Both options named; understands the choice is theirs |
| Q5 | Is there a time limit, and from when does it run? | Rule and starting point correct |
| Q6 (delayed) | After a 10-minute unrelated task: Q1, Q3 and Q5 again, without the phone | Retention |

**Also recorded:**
- time on task;
- wrong taps and backtracks (screen recording);
- confidence (1–5) per answer;
- "What was confusing?";
- System Usability Scale for C and D.

**Scoring:** two members score independently against a rubric written **before** the sessions. The legal-knowledge owner resolves disagreements, and Cohen's κ is reported.

### 9.5 Decision rules (fixed in advance)

About 8 people per group gives directional evidence only. Report counts, medians and raw data; make no significance claims.

| If … | Then … |
|---|---|
| C ≥ B on Q1–Q5 and not slower | The interactive journey (Tier A) is justified |
| D > C on accuracy **or** retention, with ≤ 20% extra time | Keep the M1 sequences that were used; extend carefully |
| D ≈ C on accuracy, D slower | Keep M0 only; drop explanatory sequences |
| D < C on any accuracy measure | That motion is harming understanding: remove it |
| Any condition yields invented documents or authorities | Content/layout defect: fix before any motion work |

### 9.6 Ethics and timing

- Consent form, fictional scenarios only, recordings deleted after scoring.
- **Check whether the university requires ethics approval** before recruiting.
- Pilot with 2–3 people at the end of Month 2, using the benchmark pages. Main run in Month 3 on the first slice.

---

## 10. Development effort analysis

### 10.1 Real frontend capacity

- Report §24 and TEAM_WORKSTREAMS give frontend (WS1) **one primary owner**, plus usability and console-UX support.
- Every other member owns critical-path work: legal content and review, journey engine and API, ML, database and security, QA.
- All members also carry two-person legal review. **Realistic frontend capacity is ~1.5 people × ~20 weeks ≈ 30 person-weeks**, which must also cover:
  - the admin console,
  - the clarification flow,
  - integration,
  - the Month-5 test cycle.

### 10.2 Effort by item

These are estimates for this team, not measurements. The prototype's size is only a hint: all three motion adapters were 15–43 dense lines each.

| Item | Class | Reusable across 5 life events? | Person-weeks |
|---|---|---|---|
| Design tokens + motion module (durations, easing, reduced-motion hook, lint rule) | Easy | Yes | 1 |
| Step card (what/why/need/who/when/next/sources) with disclosure | Easy–moderate | Yes | 1.5 |
| Journey rail, "you are here" marker, progress path, live region | Moderate | Yes | 1.5 |
| Decision point (radio group, branch focus, "because you said") | Moderate | Yes | 1 |
| M0 transitions via Motion | Easy once the module exists | Yes | 1 |
| Checklist progression + completion moment | Easy | Yes | 0.5 |
| Citation dialog (native `<dialog>`) | Easy | Yes | 0.5 |
| Clarification flow + decision screens (backlog E6-2/E6-3) | Moderate | Yes | 2 |
| React Flow map (secondary, lazy, accessibility fixes from §6.3) | Moderate | Yes (data-driven) | 1.5–2 |
| Data-driven "Show how this connects" sequence | Moderate | **Yes, if it highlights each step's own sections** | 1 |
| Scroll-driven process overview (CSS first) | Moderate | Yes | 1 |
| Shared-element transition list → focused step | Moderate | Yes | 1 |
| Worked-example walkthrough (needs the proposed worked-example content type, D-2) | **Hard** (content + review) | Partly | 2–3 + legal review |
| Hand-authored cinematic scene per life event | **Dangerous** | **No** (5 one-off scenes) | 2–4 **each** |
| three.js / WebGL journey | **Dangerous** | Weak | 3–5 + ongoing |
| Admin console UI (basic, FR15–FR17) | Moderate | — | 4 |
| Accessibility, reduced-motion, CSP and visual E2E tests for all of the above | Moderate | Yes | 2 + continuous |

**Total.** Core + M0 + map + one sequence family + shared-element transition ≈ **18–20 person-weeks**, plus the admin console (4) and tests (2+) ≈ **24–26 of ~30 available.** That leaves room for **one** "advanced" family, not several, and none of the "dangerous" rows.

### 10.3 Scope-creep alarms (stop and re-plan)

- An animation must be re-authored when legal content changes.
- A scene cannot be reused for the next life event.
- The frontend asks for presentation fields in the knowledge model.
- M3 (five non-AI journeys by end of Month 3) is at risk while motion work continues.
- A second member is pulled from legal review or backend to help with visuals.

---

## 11. Architecture compatibility

**The ambitious frontend requires none of the following:** microservices, a new database, a new backend language, a realtime channel (WebSockets or server-sent events), extra infrastructure, or any change to the deterministic journey engine.

Every animated state in the prototype was driven by:
- the journey JSON (steps, `next[]` labels, decision points, applicability);
- the proposed additive fields `applies_because` / `already_done` (baseline A2/A3);
- client-only state (open cards, focused branch, ticked items).

The frontend never computed a legal route. It filtered and emphasised what the engine returned.

| Needed for the richer UI | Status |
|---|---|
| Step fields already in the knowledge model (action, why/purpose, documents, authorities, time rules) returned in the journey response | Baseline A1 (additive) |
| "Because you said…" and "already done" | Baseline A2/A3 (additive) |
| What-if side-by-side | Baseline A4 (optional, needs approval); not required for Tier A |
| Worked examples | Baseline D-2 (optional, needs mentor approval) |
| Any animation data in the knowledge model | **Not needed and not wanted:** motion is derived from state changes |

**Conclusion:** frontend richness is achievable without adding backend complexity.

---

## 12. Five-month timeline feasibility

| Month | Frontend/UX work that fits alongside the critical path |
|---|---|
| **1** | Agree the motion language (§13.5) and budgets; phone-first wireframes; reuse the benchmark pages as clickable prototypes; comprehension-test pilot (A–D, 2–3 people); CSP, reduced-motion, essential-visibility and bundle-budget checks in CI on the skeleton |
| **2** | Components against journey JSON fixtures: step card, rail + marker, decision point, checklist, citation dialog, clarification flow; M0 via the motion module; **list view complete and accessible before any map or sequence work** |
| **3** | First vertical slice on real reviewed content: Tier-A journey + M0; React Flow map as a secondary view with the §6.3 fixes; comprehension study main run |
| **4** | Only what Month-3 evidence supports: one data-driven explanatory sequence family and the shared-element step transition; scroll-driven overview if kept; admin polish; life events 2–5 use the same components with **no per-event visual work** |
| **5** | Real-phone performance and accessibility pass (keyboard, NVDA, reduced motion, 200% zoom, touch targets); fix only; **motion freeze by week 18** |

**If the team falls behind, cut in this order:**
1. any per-life-event scene;
2. the scroll-driven overview;
3. a GSAP sequence (if adopted) → Motion step-through;
4. the explanatory sequence → static highlight + Next/Previous;
5. the shared-element transition;
6. the React Flow map;
7. M0 transitions.

**Never cut:** list/timeline journey, full step cards, "you are here", decision point, checklist, citations, disclaimer, reduced-motion and keyboard paths.

| Tier | Contents | Why here |
|---|---|---|
| **Core visual experience** (P0) | Phone-first journey with rail, animated "you are here" marker, SVG progress path, disclosure step cards, decision point with branch focus, checklist progression and completion moment, citation dialog, M0 motion, reduced-motion toggle, accessible touch targets | All reusable and data-driven; measured cheap on 6× |
| **Advanced but realistic** (P1, evidence-gated) | Secondary React Flow map (lazy, accessible); data-driven "Show how this connects" sequence; shared-element transition; CSS scroll-driven process overview; static SVG illustration set for authority/document types | Moderate cost, reusable; value must show in the study |
| **Stretch** (only with Month-4 slack and approval) | Worked-example walkthrough (content + review); one GSAP-scrubbed sequence (e.g. how a complaint moves between Commissions); what-if side-by-side (needs A4) | Each threatens the schedule through content review, bespoke choreography or approvals, **not** because it is visually sophisticated |

---

## 13. Extreme-but-realistic design ceiling

### 13.1 Safe to push hard

- **Information design of the journey itself.** A strong typographic hierarchy; a vertical route rail with a moving "you are here" marker and a drawn SVG progress path; step-kind colour and iconography; the six questions (what / why / what do I need / who / when / what next) as a consistent card anatomy.
  - *Why:* this is where understanding comes from, and it measured cheapest (CSS/Motion M0, ≤ 56 ms on 6×).
- **Relationship drawing.** When a step opens, its documents, authority and time limit appear *attached* to it, with short SVG connectors or brackets, and the checklist item links back to the step.
  - *Why:* this shows a legal relationship directly; SVG is cheap and CSP-safe.
- **State-change choreography.** Answers changing the route (steps entering and leaving with a live-region sentence), branch focus at a decision point, and checklist ticks advancing progress.
  - *Why:* declarative in Motion; measured ≤ 88 ms on 6×; identical text and accessibility tree under reduced motion.
- **Micro-interactions:** press, tick, copy-citation confirmation, completion moment.
  - *Why:* CSS-level cost, reusable everywhere.
- **Responsive craft:** phone-first layouts, 44 px targets, one expanded card at a time on phones, a two-column step detail on desktop.
  - *Why:* no library cost; directly serves the target users.

### 13.2 Possible with discipline

- **Data-driven explanatory sequence** ("Show how this connects": step → documents → authority → time limit, 3–5 beats, citizen-triggered, manual step-through under reduced motion).
  - *Condition:* generated from each step's own data (never hand-authored per step), and kept only if the §9 study shows D ≥ C.
- **Shared-element transition** from the journey overview into a focused step view (Motion `layoutId`).
  - *Condition:* focus is moved explicitly; not yet benchmarked.
- **Secondary React Flow map** for tablet and desktop ("see the whole route"), with current-step highlight and branch labels.
  - *Condition:* the §6.3 accessibility fixes, lazy-loaded, never the primary view on phones.
- **CSS scroll-driven process overview.**
  - *Condition:* no low-contrast fades; `@supports` fallback is a static list.
- **A small static SVG illustration set** for authority types, document types and outcomes.
  - *Condition:* decorative (`aria-hidden`), or with text alternatives; drawn once and reused.

### 13.3 High risk

- **GSAP-choreographed, scroll-scrubbed or pinned narrative sequences.**
  - *Why:* the React integration hazard (§4.3); +39–47 KB br; a second motion model; value unproven. Allowed only as one approved, lazy-loaded exception.
- **Worked-example walkthroughs.**
  - *Why:* need a new reviewed content type and mentor approval (baseline D-2/M4), and risk being mistaken for the citizen's own case.
- **What-if side-by-side comparison.**
  - *Why:* needs the preview endpoint (A4) and careful wording so it never looks like a recommendation.
- **Per-life-event bespoke scenes of any kind.**
  - *Why:* five one-offs that break whenever content changes.

### 13.4 Not justified for this capstone

- **WebGL / three.js 2.5D or 3D journeys.** +104 KB br; the slowest interactions measured (104 ms on 6×); +328 MB desktop memory; no semantics, so every detail must be duplicated; no comprehension case.
- **Shaders and procedural transitions.** No legal-understanding use case survived question 1 of §4.4.
- **Canvas particle or ambient backgrounds.** Continuous main-thread and GPU cost (48% integrated-GPU use in `worst`) for pure decoration.
- **Scroll-jacking, autoplay cinematic intros, looping motion, entrance animations on essential content.** They delay or hide legal information; §4.3 shows how easily essential content disappears.
- **Gamification, lessons and quizzes.** Future scope per the approved report (§11.3, §29) and the scope audit.

### 13.5 One coherent motion language

Owned by the frontend lead in one module. Components never import animation libraries directly (lint rule).

| Class | Used for | Duration | Easing | Tool | Reduced motion |
|---|---|---|---|---|---|
| Feedback | Press, tick, copy | 100–150 ms | ease-out | CSS | State change only |
| Reveal | Card sections, citation panel | 180–240 ms | decelerate in, accelerate out | Motion (`height: auto`, exit) | Instant |
| Enter / exit / reorder | Route changes after an answer | 240 ms, stagger ≤ 30 ms, total ≤ 400 ms | standard | Motion (`layout="position"`, `AnimatePresence` sync/wait) | Instant + live-region sentence |
| Focus | "You are here" marker, progress path | 250–350 ms | critically damped spring (no bounce) | Motion / CSS | Instant jump; "Step 3 of 8" text always present |
| Branch | Selecting an option at a decision point | 240–300 ms | ease-in-out | Motion | Instant emphasis; other option stays visible |
| Explain (M1, approval) | "Show how this connects" | 350–450 ms per beat, ≤ 5 beats, citizen-triggered | ease-in-out | Motion `animate()` sequence (GSAP only by exception) | Manual Next/Previous |
| Scroll overview | Process overview section | scroll-linked | linear | CSS scroll-driven; Motion `useScroll` fallback | Static list |
| Completion | Final checklist item | ≤ 400 ms, once | ease-out | Motion | Static message |

**Rules:**
- No bounce on legal content.
- No looping.
- No entrance motion on essential content.
- Reveal distances ≤ 16 px.
- One moving focal point at a time.
- The same verb always gets the same motion.

---

## 14. Recommended frontend strategy

| # | Question | Recommendation |
|---|---|---|
| 1 | GSAP? | **Not in the baseline.** Reserve it for at most one approved M1 sequence that needs scrubbing, reversal or pinning; lazy-loaded, behind the motion module, recorded in the frontend ADR. |
| 2 | Framer Motion? | **Yes — the single animation system**, loaded via async `LazyMotion` (+14 KB br initial). No `popLayout`, no `AnimateView`. |
| 3 | Both? | **Not by default** (§3.2). Revisit only for the exception in row 1. |
| 4 | React Flow? | **Yes, as a secondary, lazy-loaded map**, with the §6.3 accessibility fixes. **Not** the primary view, and not the default on phones. |
| 5 | Canvas / WebGL? | **No.** SVG + CSS + Motion reach the useful ceiling. |
| 6 | Where to concentrate animation | Journey state changes: "you are here", reveal, route changes after answers, branch focus, checklist → progress, and one explanatory sequence family if the study supports it. |
| 7 | Highest visual investment | (1) the journey screen and step card; (2) the decision point; (3) the "situation → life event" confirmation moment (where trust is won); (4) the completion/checklist summary. |
| 8 | Keep simple | Situation input, clarifying questions (one per screen, instant), disclaimer, citation viewer, fallback and out-of-scope screens, admin console. |
| 9 | Mobile priorities | First paint on slow networks (JS ≤ 90 KB br initial); one card open at a time; 44 px targets; list primary; no JS entrance animations; motion off automatically under reduced motion. |
| 10 | Avoid | WebGL/3D, particles, scroll-jacking, autoplay, per-life-event scenes, `popLayout`, `aria-hidden` wrappers around focusable content, low-contrast fades, any animation that carries meaning absent from the text, any change to the CSP. |

---

## 15. GO / GO WITH CONSTRAINTS / NO-GO

### **GO WITH CONSTRAINTS**

This is a feasibility conclusion only. It is not permission to implement: the pre-implementation approvals, and mentor decision M4 for any M1 motion, still apply.

**Mandatory constraints:**
1. **One motion system (Framer Motion)** behind one motion module with a lint rule. GSAP only as a documented, lazy-loaded exception.
2. **List/timeline is the primary journey on every device.** React Flow is secondary and lazy, with accessible node labels, visible focus, a skip link and no `aria-hidden` wrapper.
3. **Motion never carries information absent from text.** Text and accessibility tree must be identical with motion on, reduced and off (CI test).
4. **No entrance animation on essential content.** The "essential content fully visible" check blocks merges.
5. **Reduced motion is honoured automatically, plus an in-app toggle.** Explanatory sequences become manual step-throughs.
6. **The production CSP is unchanged.** No `popLayout`/`AnimateView`. The E2E suite fails on any CSP violation. A nonce only by explicit decision; never `'unsafe-inline'`.
7. **Performance budgets in CI:** initial citizen JS ≤ 90 KB br; interaction latency ≤ 150 ms on the 6× profile; no frame interval > 50 ms during M0 transitions on 6×.
8. **Accessibility:** 44 px primary targets (24 px minimum); no text faded below contrast; axe clean at "serious" and above; manual NVDA and keyboard pass per iteration.
9. **No per-life-event visual scenes.** Every visual is generated from journey data.
10. **No Canvas/WebGL/3D/shader work** in this capstone.
11. **Explanatory motion (M1) is kept only if the §9 study shows D ≥ C**, and is scheduled only after the first-slice DoD and mentor approval (M4).
12. **Real-device check.** Before Month 3 ends, measure the slice on at least one real low-end Android phone. If it is materially worse than the 6× proxy, tighten the budgets rather than the content.

---

## 16. Exact tests performed

| # | Test | Tool / script | Output |
|---|---|---|---|
| 1 | Hardware and toolchain audit | PowerShell CIM, `nvidia-smi`, `node -v`, `npm -v`, browser version info | §2 |
| 2 | Disposable prototype: 6 variants, one data set, three interchangeable motion adapters | Vite 8 + React 19 + Tailwind 4; `harness/src/*` | `harness/` |
| 3 | Production build and bundle analysis (12 + 6 isolation entries) | `vite build`, `bundle.mjs`, `bundle-extra.mjs` (manifest walk, gzip-9, brotli) | `bundle-*.json` |
| 4 | CSP probe: every page, strict policy; `popLayout` strict vs nonce; React Flow hidden/native | `server.mjs` (production CSP, brotli) + `smoke.mjs` (`securitypolicyviolation` listener) | `smoke.json` |
| 5 | Library source inspection for `<style>` injection and nonce support | grep of `framer-motion`, `@xyflow`, `gsap` dist | §7 |
| 6 | Performance: 6 pages × {desktop, 4×, 6× + slow 4G + touch} × 3 repetitions; FCP, LCP, essential-visibility time, JS transferred, TBT, heap, Chrome DevTools Protocol script/layout/style, Event Timing latency, rAF frame intervals, long tasks; touch scroll and pinch via DevTools input synthesis | `bench.mjs`, `agg.mjs` | `bench-results.json`, `bench-summary.json` |
| 7 | GSAP defect reproduction, fix and re-measurement | `probe-gsap.mjs`, `bench.mjs` (GSAP only) | `bench-*-run1.json` vs `bench-results.json` |
| 8 | axe (WCAG 2.1 A/AA tags), 7 configurations × 2 viewports | `@axe-core/playwright` in `a11y.mjs` | `a11y-results.json` |
| 9 | Reduced motion settles instantly (screenshot +60 ms vs +1.5 s), 5 pages × 2 settings | `a11y.mjs` | same |
| 10 | Text and accessibility-tree parity: motion on / reduced / off | `innerText`, `ariaSnapshot` | same |
| 11 | Keyboard walk (160 Tabs): reachability, visible focus, focus in `aria-hidden`, focus after state changes | `a11y.mjs` | same |
| 12 | Graph-unavailable path (map chunk blocked) | Playwright `route.abort` | same |
| 13 | Touch-target sizes at 360 px | bounding boxes | same |
| 14 | Desktop CPU/GPU/memory while animating | `resources.mjs` + Windows performance counters | `resources-results.json` |

---

## 17. Limitations / untested areas

- **No real phone.** All mobile numbers come from CPU and network emulation on a desktop CPU with a hardware GPU. GPU rasterisation and compositing, thermal throttling and low-RAM behaviour of real low-end phones are **not** represented.
- **Headless Chrome ran at 240 Hz** (the laptop display). Frame metrics are counted against a 60 Hz budget, but absolute frame counts are not phone-like.
- **Chromium only.** Safari/iOS and Firefox were not tested. CSS scroll-driven animations need an `@supports` fallback there, which the prototype had but did not verify.
- **No screen reader was run.** NVDA/TalkBack behaviour is inferred from axe and ARIA snapshots, not heard.
- **No comprehension data** (§9). Whether motion helps understanding is unknown.
- **Memory limits were not emulated.** Only heap and process memory were observed.
- **Implementation-dependence.** Motion and GSAP numbers reflect one reasonable implementation of each. The GSAP defect and its cost show how much results depend on integration quality.
- **Not benchmarked:** the View Transitions API, Motion `layoutId` shared-element transitions, bespoke illustrations or images, web fonts (the prototype used system fonts), and the admin console.
- **Licences read at a summary level only.** GSAP is free to use under its own licence, not an OSI open-source licence; React Flow is MIT but asks non-subscribers to keep its attribution. Both should be read in full before adoption.
- **Content is illustrative.** The prototype's legal text is the unreviewed slice draft.
- **Evidence retained.** `docs/evidence/interactive-ux-feasibility/` (≈ 0.56 MB: results plus harness source, no `node_modules`). The scratch build folder, with `node_modules` and `dist`, was deleted after copying.

## 18. Recommended next step

1. **Team review of this report together with [PRE_IMPLEMENTATION_BASELINE.md](PRE_IMPLEMENTATION_BASELINE.md).** Decide:
   - adopt the §15 constraints;
   - replace ADR-0002's `aria-hidden` map approach (§6.3);
   - record "Motion only, GSAP by exception" in the revised ADR-0002 (still *Proposed*).
2. **Borrow a low-end Android phone** (any team member's older device). Run the benchmark pages on it over mobile data via the laptop's local network, before any budget is finalised.
3. **Schedule the comprehension pilot** (§9, 2–3 people, end of Month 2). **Check the university's ethics-approval requirement now.**
4. Include M4 (explanatory motion and worked examples) in the pending mentor message. Nothing in Tier B is scheduled without it.

**Stopping here, pending team approval.**
