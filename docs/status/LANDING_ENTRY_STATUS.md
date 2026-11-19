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
- **The Lion Capital (Ashok Stambh)** is not used. A 3D Lion Capital beside the heading could read as the State Emblem of India, which the State Emblem of India (Prohibition of Improper Use) Act, 2005 protects. The lead's option of showing it as a credited museum object needs a properly licensed real 3D scan, so it is still open.

## Evidence

| Check | Result |
|---|---|
| Unit tests (Vitest) | **120 passed** (1 for the centrepiece: decorative, real page as still image), including 4 brand-mark tests (on `/`, `/start`, `/describe` and the not-found page) and 9 new landing tests: first screen, both buttons to `/start`, no research or Constitution links, external links only as source citations, Articles not linked, disclaimer in footer, axe (serious and critical), document title, focus target |
| ESLint (with the motion rules) | clean |
| Build and bundle | Initial JS **84.5 KB** brotli of 90 KB (was 84.2 KB). Landing chunk 27.9 KB, landing CSS 5.3 KB, OGL 12.4 KB: all lazy. |
| E2E (Playwright, production build, exact production CSP, desktop and 360 px phone) | **53 passed, 3 skipped** (3 new centrepiece tests on both viewports: its code is not requested before the page's load event; it goes live and then stops drawing; under reduced motion it draws once; without WebGL the still page stays); the 3 skips are by design (desktop-only checks). New: the landing page is axe-clean (every rule, contrast included) at the top, after scrolling, and under reduced motion. OGL is not requested on first load. The page works with WebGL and Canvas unavailable. No CSP violation; no request leaves the origin while scrolling the whole page; no sideways scroll; the landing page leads to `/start`. |
| Visual check | Screenshots of `/` (top and bridge), `/start` and `/describe`, reviewed |

**Two corrections to my own tests, not to the code:**
- axe ran mid-fade, and axe counts opacity. The tests now wait for the staggered reveal to settle, and the reduced-motion run checks every end state at once.
- My first link test assumed external links appear only in the Sources list. Citations sit beside their quotations by design, so the test checks that every external link is a citation.

**Flaky test, observed once.** `motion.spec.js`'s lazy-chunk test failed once on the phone profile during a full run, then passed in 3 targeted reruns and in the next full run. It tests `/start`, whose content did not change here.

## Open points

1. **Login/signup** is deferred. The no-account rule stands until the lead decides (SECURITY_SPECIFICATION §4).
2. **Two external citation targets are not government sites:** Wikimedia Commons (image provenance) and constitutionofindia.net (historical documents). They are kept as approved; the lead should review them under DEC-024.
3. **Fonts** are about 730 KB of WOFF2 across all language subsets. Browsers fetch only the subsets they need, but a measurement on a real slow phone (T-PERF) is still owed.
4. **Page-by-page polish** of the flow pages is deferred by the lead. For example, the progress bar's current step still uses the old saffron.
5. **The quotation check** (`scripts/home_sources.py` and the research e2e content tests) is in the research app. `story.js` is unchanged, so its results still hold, but the product has no copy of that check.
6. **Merging** waits for PR #1 and DEC-064 (CI, a review pass, the lead's go). W03-10's base predates `e5307ff`; it is merged in here, not rebased.
