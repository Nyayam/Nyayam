# Landing page as the product's front door (DEC-065, DEC-066)

| | |
|---|---|
| Decided | 20 Nov 2026 by the lead, alone (`DECIDED (lead)`). Login/signup deferred; nothing about accounts decided. |
| Branch | `ws1/landing-entry`, from `ws1/W03-10-ui-fixtures` (`d60efa6`), with `e5307ff` merged in for the decision register. Local only; not pushed, not merged. |
| Status | **DONE on branch (not merged).** W03-10 itself stays IN PROGRESS: its pages are on sample data, and only their routing and look changed here. |

## What changed

**The landing page is the first screen.** The approved homepage, "The Hand and the Word", is ported unchanged to `frontend/src/landing/` and served at `/`:
- Source: the research app, `research/visual-direction/src/nyayam/home/` at `d23b4bb`.
- It loads as a lazy chunk.
- Its 25 images come with their provenance record (`src/landing/IMAGE_PROVENANCE.md`; all 18 image keys checked).

**Rewired.** The research app's Constitution pages are not in the product (the lead's choice), so the landing page links only into the citizen flow:

| On the landing page | Was (research app) | Now |
|---|---|---|
| "Or go straight to the Constitution" | `#/constitution` | **"Or start with your situation"** → `/start` |
| "Begin with the Constitution" | `#/understand` | **"Start with your situation →"** → `/start` |
| "Or read one slowly" (five Articles), "Or ask" field, and the line about Nyayam's draft explanations | Article pages, results page | Removed: none of them exist in the product |
| "The shop won't refund a faulty product." | `#/situations/defective-product` | → `/start` (the product's first situation) |
| The four other questions, Article citations, "In force from the day Article 394 names" | `#/constitution/…` | Plain text |
| Source citations (sansad.in, egazette.gov.in, legislative.gov.in, Wikimedia Commons, constitutionofindia.net) | external links | Unchanged: external, `rel="noreferrer"`, never fetched by the app |

**Routes.** `/` is the landing page and `/start` the first-use disclaimer, which was `/` before. The flow's "disclaimer not yet seen" redirect now goes to `/start`.

**One look.** The flow pages take the landing page's look through the design tokens, so no flow component changed its structure:
- **Type:** Anek Latin, with Newsreader for the law's own words. Both are self-hosted (OFL-1.1).
- **Colours and shape:** the landing page's ink, greys and rules; ink-black primary buttons; 6 px corners.
- **Titles:** set in the landing page's condensed display voice.
- **Header:** takes the opening's night on `/`.
- **Contrast:** saffron text and the outcome step colour were darkened, because the contrast test failed on the new grey.

**Accessibility additions.** The landing page sets the document title and takes focus at its heading after an in-app navigation, as flow pages do.

**WebGL (DEC-066).** `ink.js` now probes for WebGL on a scratch canvas first. Without WebGL, the page falls back without OGL logging an error.

**Brand mark (the lead's request, 20 Nov 2026).** The header uses the research app's logo:
- an open bracket and a red dot, then "Nyayam" (`src/components/BrandMark.jsx`; same geometry as the research `Mark`);
- white and red on the landing page's night, ink and red on the light pages;
- the link's name is "Nyayam, home", and the drawing is hidden from screen readers;
- the red is the `brand` token, `#b42318`;
- the favicon is the same mark, white and red on dark, replacing the old navy-and-amber icon.

**The opening's centrepiece (the lead's request, 20 Nov 2026; DEC-066).** The empty space beside "WE, THE PEOPLE OF INDIA," now holds the real illuminated Preamble page of the hand-written Constitution, in the dark, under a moving light (`src/landing/Hero.jsx`, `hero.js`).
- The page's relief comes from the scan itself, so the ink and painted gold catch the light. Its edges dissolve into the opening's night.
- After the opening words arrive, the light finds the manuscript's own "WE, THE PEOPLE OF INDIA", then JUSTICE, LIBERTY, EQUALITY and FRATERNITY where the calligrapher wrote them (positions from Windows OCR word boxes on the scan, checked by eye), then opens over the page.
- Afterwards it follows a fine pointer, or drifts with scrolling on touch screens. It draws only while something moves, then stops.
- Reduced motion: drawn once, lit, still. No WebGL: the same page as a dimmed still image.
- **Nothing is added that is not on the page.** A first version (a floating 3D page with gold 3D lettering) was dropped as not fitting the page.
- **The Lion Capital (Ashok Stambh)** is not used beside the heading. A 3D Lion Capital there could read as the State Emblem of India, which the State Emblem of India (Prohibition of Improper Use) Act, 2005 protects. It now stands in the bridge instead, as the museum object (next section).

**The Lion Capital beside the six lines (the lead's request, 20 Nov 2026; DEC-066).** The bridge's "They fought. … We should understand it." now has the Lion Capital from Sarnath beside it (`src/landing/Stambh.jsx`, `stambh.js`).
- **The object itself, on the page's paper.** It is a real photograph (Commons, CC BY-SA 4.0), cut along the object's outline from its museum wall. Pixels inside the outline are unchanged (`IMAGE_PROVENANCE.md`; `frontend/scripts/lion_capital_cutout.py`).
- **Part of the type.** From 1024 px it is as tall as the six lines: its top is at the first line's capitals and its base on the last line's baseline. It is measured, not eyeballed: Anek Latin 750 puts the capitals 0.20 em below the line top and the baseline 0.16 em above the line bottom. A browser test holds the alignment to 2 px.
- Its label hangs below it, like a museum label: the object, its period and the museum, then the photograph's credit and licence, linked to the Commons page. On a phone, it stands under the lines on a hairline, with the label beneath.
- **The light comes down with the lines.** The capital waits in greyscale, like the photographs beside the first four lines. As each line arrives (the arc's own 280 ms step), a warm light and the stone's colour come down one part:
  - "They fought.": the lions' faces;
  - the manes;
  - the legs;
  - the drum with its wheel;
  - "We live under it.": the lotus;
  - with "We should understand it.", the whole capital stands in its own colour.
- Afterwards a fine pointer moves the light. It draws only while something moves, then stops.
- The scene starts a screen early, so it is ready when the lines arrive. If the reader is already past the lines, it shows the resting light at once. Under reduced motion it is drawn once, at rest. Without WebGL, the photograph stands as it is.
- **Replaced first version.** The uncut photograph in a dark case, in a sticky right-hand column, was replaced after the lead's review: "it just looks like the image which is just put there".
- **State Emblem.** The page shows the archaeological object: whole, with its lotus base; no motto; captioned as the museum object. It stands beside the history, not beside Nyayam's name or its call to action. A mentor or legal check is still advised before any public release.
- **For the lead to confirm:** the provenance rule says images are "kept as found". This is the one image cropped to an outline rather than a rectangle. The reading taken (a shaped crop changes nothing inside the outline) is recorded, not approved.

## Evidence

| Check | Result |
|---|---|
| Unit tests (Vitest) | **120 passed** (1 for the centrepiece: decorative, real page as still image), including 4 brand-mark tests (on `/`, `/start`, `/describe` and the not-found page) and 9 new landing tests: first screen, both buttons to `/start`, no research or Constitution links, external links only as source citations, Articles not linked, disclaimer in footer, axe (serious and critical), document title, focus target |
| ESLint (with the motion rules) | clean |
| Build and bundle | Initial JS **84.5 KB** brotli of 90 KB (was 84.2 KB). Landing chunk 27.9 KB, landing CSS 5.3 KB, OGL 12.4 KB: all lazy. |
| E2E (Playwright, production build, exact production CSP, desktop and 360 px phone) | **53 passed, 3 skipped** (3 new centrepiece tests on both viewports: its code is not requested before the page's load event; it goes live and then stops drawing; under reduced motion it draws once; without WebGL the still page stays); the 3 skips are by design (desktop-only checks). New: the landing page is axe-clean (every rule, contrast included) at the top, after scrolling, and under reduced motion. OGL is not requested on first load. The page works with WebGL and Canvas unavailable. No CSP violation; no request leaves the origin while scrolling the whole page; no sideways scroll; the landing page leads to `/start`. |
| Visual check | Screenshots of `/` (top and bridge), `/start` and `/describe`, reviewed |
| **Lion Capital (20 Nov 2026), same checks** | Unit **127 passed**: 5 for the light sequence (the arc's own step, unlit until the first line, one part per line top to bottom, colour never goes back or jumps, ends at rest) and 2 for the figure (in the lines' row, described; labelled and credited, no referrer). ESLint clean. Initial JS **84.5 KB** of 90 KB, unchanged; scene chunk 2.3 KB lazy; images 110 KB and 47 KB, lazy. E2E **60 passed, 4 skipped** (the 4th skip is the baseline check, desktop only by design). New: base on the baseline within 2 px and top at the capitals within 4 px; the light plays once with the lines, then stops drawing; reduced motion rests at once; without WebGL the photograph and its label stand. Two injected faults (colour behind the light; a wrong descent) each failed their test. Screenshots at 1440, 1100 and a 390 px phone, reviewed. |

**Two corrections to my own tests, not to the code:**
- axe ran mid-fade, and axe counts opacity. The tests now wait for the staggered reveal to settle, and the reduced-motion run checks every end state at once.
- My first link test assumed external links appear only in the Sources list. Citations sit beside their quotations by design, so the test checks that every external link is a citation.

**Flaky test, observed once.** `motion.spec.js`'s lazy-chunk test failed once on the phone profile during a full run, then passed in 3 targeted reruns and in the next full run. It tests `/start`, whose content did not change here.

**Flaky test, observed once (Lion Capital run).** `citizen-flow.spec.js` "clarify: options and 'none of these', by keyboard only" failed once on desktop in a full run: the radio was not checked after ArrowDown. It then passed 4 of 4 targeted runs and the next full run. The flow is untouched by this change. It looks like timing under parallel load; it has not been fixed.

**One correction to my own test, not to the code:** the first "light comes down with the lines" test scrolled past the lines instead of stopping above them. The scene therefore correctly skipped straight to rest. The test now starts below the fold.

## Open points

1. **Login/signup** is deferred. The no-account rule stands until the lead decides (SECURITY_SPECIFICATION §4).
2. **Two external citation targets are not government sites:** Wikimedia Commons (image provenance) and constitutionofindia.net (historical documents). They are kept as approved; the lead should review them under DEC-024.
3. **Fonts** are about 730 KB of WOFF2 across all language subsets. Browsers fetch only the subsets they need, but a measurement on a real slow phone (T-PERF) is still owed.
4. **Page-by-page polish** of the flow pages is deferred by the lead. For example, the progress bar's current step still uses the old saffron.
5. **The quotation check** (`scripts/home_sources.py` and the research e2e content tests) is in the research app. `story.js` is unchanged, so its results still hold, but the product has no copy of that check.
6. **Merging** waits for PR #1 and DEC-064 (CI, a review pass, the lead's go). W03-10's base predates `e5307ff`; it is merged in here, not rebased.
7. **The Lion Capital's shaped crop.** The lead should confirm the reading of "kept as found" recorded in `IMAGE_PROVENANCE.md`.
8. **The Lion Capital and the State Emblem Act.** A mentor or legal check is advised before any public release.

## Addendum — 20 Nov 2026: review fixes and merge

The text above is kept as it was written. An automated code review of the branch reported four minor findings. Each is fixed, and three have a test that failed before its fix:

| # | Finding | Fix | Test |
|---|---|---|---|
| 5 | `useLazyScene` did not cancel a start that was still waiting for idle time, so a page that went away could still start its scene. | The pending `requestIdleCallback` (or its `setTimeout` stand-in) is cancelled on cleanup, and a cancelled start does nothing. | `src/landing/lazyScene.test.js` |
| 6 | The Manuscript scene waited only for the page image's `load`. A broken image left the wait open for good. | It waits for `load` or `error`, and stays on the still page and button if the image has no pixels. What the reader sees does not change: the still page stayed before as well. | None: no visible difference to test. |
| 7 | The landing page is a lazy chunk with no error boundary. If the chunk could not load, the first screen went blank. | An error boundary around the lazy route shows "Nyayam" and a "Start with your situation" link to `/start`. The homepage design is unchanged. | `src/App.landingFallback.test.jsx` |
| 8 | After a description that could not be checked, a choice from the list was sent with the earlier description's `situation_id`. | The describe page clears the earlier result when it sends a new description. A list choice after a described situation that *was* checked still records against it: the API allows a choice that differs from the proposal. | `citizenFlow.test.jsx`, "after a description that could not be checked…" |

Local checks after the fixes: eslint clean; vitest 131 passed; build; initial JS 84.7 KB brotli of the 90 KB budget; Playwright under the production CSP 60 passed, 4 skipped.

Open point 6 is settled as follows: the branch merges on the lead's go under DEC-064, with CI and the review above. Gate 2 is not signed, and no independent human review is recorded. Open points 1–5, 7 and 8 are unchanged.

**CI flake fixed, 20 Nov 2026.** On PR #12, run #29 failed once in `e2e/smoke.spec.js` "keyboard: first Tab reaches the skip link" (desktop). The same frontend code had passed in run #27. Cause: `page.goto` returns at the load event, which can come before React's first render. A Tab pressed in that gap finds an empty page, and focus stays on `<body>`. Under 8x CPU throttling this happened in 20 of 40 runs, and the skip link was always focused when it existed at the time of the Tab. The test now waits for the skip link before pressing Tab: 40 of 40 under the same throttling. The product is unchanged.
