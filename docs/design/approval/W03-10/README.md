# W03-10 visual approval: direction 2, "the Nyayam thread"

| | |
|---|---|
| Status | **For team approval.** Open [approval.html](approval.html) in a browser for the visual summary. W03-10 is not DONE; this is the visual direction it will ship with once approved. |
| History | Direction 1 (5 Oct 2026, commit `37fdf00`) was **rejected** by the product lead: technically solid but visually a formal portal. Direction 2 rethinks the experience from the product's purpose; the engineering foundation is unchanged. Direction 1's screenshots remain in git history. |
| Branch | `ws1/W03-10-visual-approval`. Local only: not pushed, not merged. |
| Built with | The production frontend: React 19 (JSX), Vite, Tailwind 4, the W02-08 tokens (extended) and motion rules, the unchanged CSP. Fixture data only; nothing shown is legal content. |
| Open decision | DEC-049 (O-5) stays open: these screens use native controls only, with no dialog or disclosure widget. |

## How to open it

```bash
cd frontend
npm run build
npm run preview -- --port 4173 --host 127.0.0.1
```

Open <http://127.0.0.1:4173/review> for the **showroom**: every screen and state, in journey order, with previews.
- From 768 px, the dark bar on every page switches the sample response and can **mark draft copy**.
- On phones, both controls are in the showroom.
- The bar and the showroom exist only on fixtures.

## The idea: law becomes understandable when you can see how it connects

Nyayam's purpose is to make law understandable. Direction 1 was organised like a form: form → form → form → form. Direction 2 is organised like understanding: **tell → see your situation → confirm → discover what happens next**.

Its signature is **the Nyayam thread**: a single saffron line with nodes that connects things.

| Where the thread appears today | What it means |
|---|---|
| The brand mark | Two nodes joined: a situation linked to its meaning |
| The welcome's "How it works" | The four stages, in order |
| The journey thread in the header | Where you are, where you have been, what comes next |
| From "In your words" toward the decision (desktop) | Your story leads to the meaning |
| "What happens next" on the understood screen | The next stages, the first one marked |

The same device scales to the long-term product:
- a journey rail with step cards (W05-08), where the header thread turns vertical;
- decisions that branch, as one thread splitting;
- timelines, as a thread with dated nodes;
- related Articles of the Constitution, as threads between concepts;
- an Article read layer by layer: plain meaning → example → why it matters → conditions → exceptions → source → original text.

This prototype implements only what W03-10 needs, but every primitive is built to carry that later vocabulary.

## Design system

**Two voices.**
- **Display serif** (system stack: Iowan Old Style on Apple, Palatino Linotype on Windows, Noto Serif on Android) is for meaning and story: page titles, situation names, the citizen's own words, the disclaimer as an editorial statement.
- **System sans** is for the interface.
- No web fonts: the CSP and C3/C6 are unchanged, and there is no download.

**Colour by role, one meaning per hue.** Every pair below is measured in `src/design/tokens.test.js`.

| Role | Token | Notes |
|---|---|---|
| Ground | `canvas` #f5f7fb, `surface` #fff, `sunken` #eceff5 | Depth from tone, not borders |
| Interactive, primary | `navy` #14274e (hover `navy-strong`) | One filled action per screen |
| The thread: orientation and connection | `thread` #c86a04 | ≥ 3:1 on every light surface; never used for "click me" |
| Full-width moments | `night` #0b1630 with `on-night`, `on-night-muted`, `thread-on-night`, `focus-on-night` | Text ≥ 10:1, focus 9.8:1 |
| Control boundaries | `control` #7b869a | ≥ 3:1 (WCAG 1.4.11) |
| Errors only | `danger` #b91c1c | Always with icon and text |

**Depth instead of lines.**
- Three elevations: `rest` for tiles, `lift` for hover and selected, `sheet` for the primary surface.
- Radii are concentric: 24 px for sheets, 16 px for tiles, 12 px for controls, pills for buttons.
- Separators are used only where space alone cannot carry the structure.

**Type scale.**
- `hero` 60/40 px;
- `headline` 48/34 px (page titles);
- `lead` 20 px;
- section 17 px;
- body 16 px.

## Interaction and motion

Project rules come first. The baseline (§6.3) requires the clarification questions and the confirmation of the situation to be instantly readable. DEC-045 puts **explanatory motion (M1) under specific approval**. So:

**Implemented now (approved M0 uses, all CSS, all instant under reduced motion):**
- The journey thread fills to the next node when the stage changes (240 ms, `enter-exit` token).
- Choosing a situation card: the card lifts 2 px, outlines in navy and tints, and the check badge scales in from 0.25 (120 ms, `feedback` token). The state also shows without motion: the filled badge, the outline and the tint.
- "No, show other options": the options rise 8 px into place (200 ms, `reveal` token). This uses CSS `@starting-style`, only after the tap, never on page load.
- The writing sheet answers focus with a navy ring (120 ms). Buttons scale to 0.96 on press.

**Designed, not built (needs DEC-045 approval):**
- your words visibly becoming the situation;
- a decision branching into routes;
- a timeline unfolding;
- an Article revealing its meaning layer by layer.

The thread is the vehicle for all four. Each would follow U13: motion explains, never decorates, and never carries information the text does not.

## Screens

These are actual renders of the production build in Chrome, with reduced motion so frames are settled. They are in [desktop-1440/](desktop-1440/) and [mobile-375/](mobile-375/). Every screen was also checked at 1024, 768 and 360 px. To regenerate them, run `frontend/scripts/approval-screenshots.mjs`.

| # | Screen | Desktop 1440 | Mobile 375 | What changed from direction 1 |
|---|---|---|---|---|
| 1 | Welcome (first use) | [view](desktop-1440/01-disclaimer.png) | [view](mobile-375/01-disclaimer.png) | A notice became a welcome: night moment, reassurance, five situations, how it works, then the safeguards and the action |
| 2 | What happened? (empty) | [view](desktop-1440/02-input-empty.png) | [view](mobile-375/02-input-empty.png) | A raised writing sheet with a sample story; privacy and the counter inside the sheet; guidance beside it |
| 3 | With a description | [view](desktop-1440/03-input-filled.png) | [view](mobile-375/03-input-filled.png) | Larger reading text, calmer controls |
| 4 | Too short | [view](desktop-1440/04-input-error.png) | [view](mobile-375/04-input-error.png) | The sheet outlines in red; the fix is stated beside it |
| 5 | Too long | [view](desktop-1440/05-input-too-long.png) | [view](mobile-375/05-input-too-long.png) | The counter turns amber near the limit, red over it |
| 6 | The check failed | [view](desktop-1440/06-input-service-error.png) | [view](mobile-375/06-input-service-error.png) | The text is kept and the list offered; the alert takes focus |
| 7 | Is this your situation? | [view](desktop-1440/07-decision-accept.png) | [view](mobile-375/07-decision-accept.png) | The citizen's words in a story column; the proposal as a raised sheet with its icon |
| 8 | Other options, nothing chosen | [view](desktop-1440/08-decision-accept-options.png) | [view](mobile-375/08-decision-accept-options.png) | Rich situation cards; validation beside the group |
| 9 | Which is closest? (one selected) | [view](desktop-1440/09-decision-clarify-selected.png) | [view](mobile-375/09-decision-clarify-selected.png) | Cards two to a row; the selected card lifts and fills its badge |
| 10 | Might not be covered | [view](desktop-1440/10-decision-out-of-scope.png) | [view](mobile-375/10-decision-out-of-scope.png) | Closest options and an anchored legal-aid block |
| 11 | Choose from the list | [view](desktop-1440/11-choose.png) | [view](mobile-375/11-choose.png) | Each situation with an icon and one line |
| 12 | None of these | [view](desktop-1440/12-not-covered.png) | [view](mobile-375/12-not-covered.png) | Two ways forward as tiles, plus legal help |
| 13 | We understand (transition) | [view](desktop-1440/13-transition-confirmed.png) | [view](mobile-375/13-transition-confirmed.png) | "We understand what you're dealing with": your words, the situation, still in control, what happens next as the thread |
| 14 | Prototype showroom | [view](desktop-1440/14-review-index.png) | [view](mobile-375/14-review-index.png) | A list of links became a showroom with real previews |

**Phones are designed, not collapsed.**
- The thread shows "Step 2 of 4: Your situation" and four nodes.
- The question comes before the person's words.
- Cards and actions run full width, and guidance sits above the sheet.
- The preview chrome shrinks to one line.

## Copy status

| Approved wording (never reworded) | From the product brief (5 Oct 2026) | Draft wording (outlined by "Mark draft copy") |
|---|---|---|
| The disclaimer (report §18.1); the privacy warning (SECURITY_SPECIFICATION §6); the five situation names (DEC-002); decision behaviour (API_SPECIFICATION §2) | "You don't need to know the law. Just tell us what happened." | The hero lead and "How it works" lines; what Nyayam does and does not do; the storage sentence and consent explanation; "It helps to mention"; the sample story in the empty field; decision leads; situation descriptions; the not-covered text and paths; the legal-aid entry; the "What happens next" lines |

## Component inventory (direction 2)

| Primitive | File |
|---|---|
| Shell: header with the brand and the journey thread, night header on the welcome, footer | `components/AppShell.jsx` |
| Journey thread (progress) | `components/ThreadProgress.jsx` |
| Brand mark and situation icons | `components/SituationIcon.jsx` |
| Type, surface and button styles: `HERO`, `TITLE`, `LEAD`, `SECTION_TITLE`, `SHEET`, `TILE`, `BUTTON`, `TEXT_LINK`, `CONTAINER` | `components/styles.js` |
| Situation cards over a native radio group | `components/SituationChoices.jsx` |
| "In your words" (story column, with the thread) | `components/StoryQuote.jsx` |
| "What happens next" (the thread as a timeline; the W05 route uses the same structure) | `components/NextSteps.jsx` |
| Notices (privacy, error alert with focus, success) | `components/Notice.jsx` |
| Disclaimer as an editorial statement and in the footer | `components/DisclaimerStatement.jsx` |
| Legal-aid block, back link, page heading | `components/LegalAidPointer.jsx`, `BackLink.jsx`, `PageHeading.jsx` |
| Review chrome: preview bar, showroom (lazy), prototype end | `components/PreviewBar.jsx`, `pages/ReviewPage.jsx`, `pages/PreviewEndPage.jsx` |

## Results

**Accessibility**
- **axe-core, all rules including colour contrast:** 0 violations on every screen and state, on desktop and on a 360 px phone, plus 9 states in jsdom.
- **Keyboard:**
  - the skip link comes first;
  - focus moves to each new title;
  - arrow keys move between cards;
  - the focus ring is on the whole card;
  - a failed request moves focus to its alert;
  - the focus ring on the night header is its own colour.
- **Targets:** 44 px or more for buttons, cards, the consent row, the back link and the edit link.
- **Colour is never the only cue:** stages are text plus aria-current; selection shows a filled badge, an outline and a tint.
- **Reflow:** no horizontal scroll at 1440, 1024, 768, 375 or 360 px on every screen, or at 320 px along the main path.

**Tests**
- **Unit:** 117 passed. They include contrast tests for every new token pair, plus flow, axe, fixture-contract and repository-policy tests (no TypeScript, no external URLs, the CSP unchanged).
- **Browser:** 41 passed and 5 skipped by design, on the production build under the production CSP, on desktop and a 360 px phone. They also check:
  - no request leaves the origin;
  - the situation text is never sent or stored;
  - the thread's 240 ms movement, and nothing under reduced motion.
- **Repeats:** the focus and keyboard tests passed 36 of 36 over 6 repeats.

**Bundle:** initial JS is 87.2 KB brotli of the 90 KB budget.
- Every screen after the input is its own same-origin chunk, prefetched in idle time.
- The showroom is a separate 1.6 KB chunk.
- Showroom previews are 13 JPEGs (340 KB) in `public/review/thumbs/`, loaded lazily on `/review` only.

## From prototype to production W03-10

On approval:
1. Finalize the outlined draft copy: WS1 for microcopy, WS4 for claims about what Nyayam does and stores.
2. Keep the components and tokens as they are. They are the production components.
3. When the real API client replaces the fixtures (W04-11), the review aids switch off with it. Remove `/review`, `/preview/next` and `public/review/` then.
4. Point "Continue to the questions" at W04-10.
5. Take the legal-aid entry from the API once W03-11 defines it.
6. Settle DEC-049 before W04-10's "Why we ask".
7. Bring the thread's explanatory motion (M1) to the DEC-045 approval route before using it.

**Concerns**
- **Bundle headroom is 2.8 KB.** W04-10 and W05-08 must stay route-split, and the journey must load as its own chunk.
- **Fonts:** the system serif renders differently per platform (Iowan on Apple, Palatino on Windows, Noto Serif on Android). A self-hosted face would unify it; the baseline permits self-hosting (L5), but it is a new asset and licence decision.
- **The sample story** in the empty field is a placeholder example. Testing should confirm nobody mistakes it for entered text.
