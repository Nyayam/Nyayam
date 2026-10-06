# Nyayam Research Lab — visual direction research

| | |
|---|---|
| Status | **Concept — not approved.** Internal visual design research. Not part of the production application. |
| Branch | `research/nyayam-visual-direction` (local; cut from `proposal/P-5-advanced-visualization-layer`). Not merged, not pushed. |
| Governance | DEC-056 and ADR-0013 are `PENDING TEAM CONFIRMATION`; DEC-044 is still `APPROVED`. On the direction of Swastik Singh (WS2 lead), this research follows ADR-0013 requirement 9 (review-lab conditions) before the team has confirmed the ADR. It is not evidence of approval. |
| Isolation | Own `package.json`, lockfile and `node_modules`. Nothing in `frontend/`, `backend/`, the API, the database, production routes or the W03-10 branch is touched. |
| Not legal advice | Consumer passages are verbatim from registered sources whose verification is pending. The Constitution text is a research fixture. Plain-language lines are drafts that no legal reviewer has checked. |

## Run it

```bash
cd research/visual-direction
npm install          # research-only dependencies
npm run build
npm run preview      # http://127.0.0.1:4380  (served with the production CSP)
npm run e2e          # 32 checks × desktop and 360 px phone
node scripts/measure.mjs          # frame and load measurements → measurements.json
node scripts/measure-atlas.mjs    # Atlas II: technology lab + the Relief itself → measurements-atlas.json
node scripts/measure-layers.mjs   # Layers: load, drag the date, key dates, inspect, topic → measurements-layers.json
node scripts/probe-hover.mjs [url] [width]   # the showroom's research-map hover, frame by frame
python scripts/extract_strata.py ../../content/sources/files src/data/strata-texts.json   # Layers' verbatim texts
                                  #   ONLY=relief (just the Relief), ONLY=bundles (just bundle sizes)
node scripts/screenshots.mjs review   # screenshots/desktop-1440 and screenshots/mobile-375
```

The concept matrix written before any code is in [CONCEPT_MATRIX.md](CONCEPT_MATRIX.md); its last part covers Atlas II, including the outcome after building.

## The concepts

| Concept | Territory | The comprehension problem | Technology | Why that technology |
|---|---|---|---|---|
| **Plain Sight** (`#/plain-sight`) | Interactive legal editorial | “Am I a consumer?” CPA 2019 s. 2(7) is one 140-word sentence hiding a rule, an inclusion, an exclusion, an exception and a clarification. | HTML/CSS typography; FLIP with the Web Animations API | The content is text and must stay real text. *Unfold* moves the provision’s own words into the shape of the rule; Explanation (a) travels up to sit under the exclusion it narrows. GSAP Flip was tried first and measured too slow for ~200 words (below). |
| **Situation Map** (`#/situation-map`) | Spatial legal knowledge | For “defective product, refund refused”: how rights, steps, authorities, documents, time limits and sources relate. | SVG + Motion (springs) | About 40 objects: every node stays a real, named button; animated re-centring shows what connects to what. WebGL would add nothing at this size. |
| **Route** (`#/route`) | Guided discovery | “Where do I file, and am I still in time?” Value paid (Jurisdiction Rules 2021 r. 3–5), place (s. 34(2)), time (s. 69). | SVG + Motion `pathLength`; native form controls | A handful of paths. Your line draws station by station; every road, including the ones not taken, stays visible. |
| **Complaint Clock** (`#/clock`) | Explanatory motion | “What happens after I file, who acts when, what if they don’t?” Overlapping statutory clocks (ss. 35–41). | GSAP (one tween drives the day) + GSAP Draggable + SVG | One scrubbable, reversible timeline across lanes: the case DEC-042 reserves GSAP for. React draws every state from the day, so the list and the picture cannot disagree. |
| **Layers** (`#/layers`), rebuilt | Temporal legal strata | “Which version of this rule applies on this date?” The E-Commerce Rules were corrected in 2020, amended in 2021 and rewritten across ten provisions from 1 January 2027; the Jurisdiction Rules displace the Act’s own figures. | three.js `WebGLRenderer` (clipping planes, instancing); SVG elevation; DOM reading card, labels and callouts | Time, replacement and hierarchy are spatial relations here. The date is a plane through the strata; an amendment is a seam; the Rules stand in front of the Act. Described in its own section below. The first version (CSS 3D sheets) was deleted: it was a card layout with depth. |
| **Constitution Atlas** (`#/atlas`) — *future scope, north-star* | Immersive / advanced visualization | “How is the Constitution organised, and how do its Articles connect?” 26 Parts, 506 Article entries (35 omitted, 471 in force), 300 textual references. | three.js `WebGPURenderer` (WebGPU, automatic WebGL 2 fallback); Canvas 2D fallback; DOM labels and reading panel | Hundreds of points and arcs today, tens of thousands when Acts are added, with smooth zoom on a phone. Measured below: the GPU path stays smooth at 50,000 points where Canvas 2D collapses. Text never goes into the canvas. |
| **Constitution in Relief** (`#/relief`) — *Atlas II, future scope, north-star* | Immersive spatial exploration | “Where does an Article live, what surrounds it, and what does it connect to?” The 2D Atlas can show connections only by colouring scattered dots. | three.js `WebGLRenderer` (chosen by measurement at `#/atlas-lab`); DOM labels and reading panel; the Outline as full mode and fallback | Depth gets one job at a time — relevance to your focus, or time — while the ground keeps location fixed. Described in its own section below. |

The five W03-10 life events appear only as validation fixtures (the Situation Map uses LE-CONS-0001). The showroom’s *One product, three doors* section shows how the concepts scale past five situations: every concept is generated from knowledge-model data, not from per-situation screens.

## Atlas II — *The Constitution in Relief* (`#/relief`)

**Concept — not approved.** Future scope (approved report §29). Built on the 1 May 2024 Constitution research data. The question it tests: *does spatial depth make the Constitution easier to understand?* The full reasoning, the plan written before coding, and the outcome are in [CONCEPT_MATRIX.md](CONCEPT_MATRIX.md).

**Spatial meaning — one job per property.** The ground is location and never changes: 26 Parts are territories in reading order, like a page; Articles sit inside in reading order, a new row for each group. Block height is how much text the Article has. Elevation has one meaning at a time: in the *Connections* lens, relevance to your focus (the focused Article highest, every Article it mentions or that mentions it next, its neighbours slightly raised, all tied home by plumb lines, footprints and shadows); in the *History* lens, time (a ring per amendment footnote at the height of its year, 1950 at the ground). Perspective is focus plus context. In the overview, arc height is how far a reference reaches across the document. No decoration: no spin, particles, glow or parallax.

**Interaction.** Whole Constitution → enter a Part → focus an Article in three captioned beats (*Part → Article → connections*) → read it in the panel (*Where it is*, *What it says* verbatim and split into clauses, *In plain language* left honestly empty, *What it connects to*, *History*) → travel to a connection or a neighbour, and the space re-forms. Search raises matches in place with a count per Part. *At an angle* / *From above*. Drag to move, wheel or pinch to zoom, select a block or a territory; the keyboard works too. The History lens adds an Act selector, “every Article this Act changed”, and a year slider that moves the year plane.

**Technology: tested and chosen by measurement.** The same micro-scene (≈500 instanced blocks, 300 arcs, one 1.2 s focus transition) was built four times; `#/atlas-lab` runs each one and shows the results. Medians of 5 fresh page loads (`measurements-atlas.json`):

| Technology | Bundle (brotli, renderer only) | First frame 1× / 6× | Worst frame 1× / 6× | JS heap | Lines | Verdict |
|---|---|---|---|---|---|---|
| three.js `WebGLRenderer` | 152 KB | 83 / 351 ms | 4.7 / 8.5 ms | 9.6 MB | 87 | **Chosen.** Shadows, fog and picking on instanced meshes built in; quick first frame. |
| three.js `WebGPURenderer` | 235 KB | 230 / 711 ms | 75 / 25 ms | 12.8 MB | 89 | Not now: about 80 KB more, the slowest start, and a 75 ms stall in its first transition at 1× (most likely node materials compiling). Kept for very large scenes (the first Atlas’s 50,000-point test). |
| React Three Fiber | 199 KB | 199 / 555 ms | 7.8 / 8.5 ms | 10.7 MB | 118 | Not needed: the same renderer plus about 47 KB; the space is a small state machine, so a declarative scene graph adds cost, not clarity. |
| OGL | 13 KB | 53 / 227 ms | 4.5 / 8.1 ms | 7.2 MB | 119 | Not chosen: twelve times smaller and fastest, but lighting, fog and instancing are hand-written GLSL and there are no shadows or picking. Worth revisiting for a phone mode. |

The median frame was 4.2 ms for all four at both CPU speeds (the headless display runs at about 240 Hz): the choice is about start-up, bundle, stalls and what each gives for free. GSAP, planned for the beat timeline, was not needed.

**Performance of the Relief itself** (`#/relief`, production build, cache off, medians of 5 fresh pages; frame intervals during and after each action):

| | Paint | Reading panel ready | 3D space ready | Focus Article 32 (first) | Focus Article 21 (warm) | Search “emergency” | History lens |
|---|---|---|---|---|---|---|---|
| 1× CPU | 120 ms | 357 ms | 460 ms | 4.2 / 4.3 / 12.6 ms | 4.2 / 4.3 / 8.5 ms | 4.2 / 4.3 / 9.4 ms | 4.2 / 8.3 / 25 ms |
| 6× CPU | 600 ms | 818 ms | 1,500 ms | 12.7 / 104 / 200 ms | 16.7 / 88 / 233 ms | 8.2 / 67 / 304 ms | 20.7 / 113 / 221 ms |
| Slow network (1.6 Mbps, 150 ms RTT), 1× | 868 ms | 2,279 ms | 3,596 ms | | | | |

Frame columns are median / 95th percentile / worst. Transfer for the page with the 3D space: about 539 KB (gzip). The reading panel (the Relief route and the Constitution data, 107 KB brotli) works before three.js arrives; the 3D space (158 KB brotli) is a separate chunk loaded after the page renders, and the lab’s entry bundle contains no three.js (checked from the build manifest). JS heap after use: about 16 MB.

**On the 6× profile the Relief is usable but not smooth.** The first version was worse: median frames of 16.6 ms (first focus), 29.1 ms (warm focus), 25.1 ms (search) and 37.5 ms (History lens). Profiling showed the cost was JavaScript around the GPU, not the GPU. Six changes brought those medians down to 12.7, 16.7, 8.2 and 20.7 ms:
- labels are positioned directly on each frame instead of re-rendering React;
- the 26 territory plates and the connection tubes are each one merged mesh (one draw call each, the tubes drawn in by a shader threshold);
- there are no allocations per frame;
- instance data is re-uploaded only when something other than the camera moved, and the camera stops below a pixel of motion;
- every shader is compiled when the page opens;
- the reading panel renders in the background (`useDeferredValue`) so the space starts moving on the frame of the click.

What remains:
- The 95th percentile is still 67–113 ms.
- A single long frame of 200–300 ms when a selection changes did not improve.
- The 6× figures vary noticeably from run to run.

A low-end phone would need a lighter mode (fewer draw calls, no shadows, perhaps OGL) and real-device testing before any production use.

**Accessibility and fallback.** See *Accessibility and fallbacks* below: keyboard-operable space with live announcements; the reading panel, breadcrumb and Outline carry everything in real text; Outline fallback without WebGL 2 or if the module fails; reduced motion turns the beats into steps.

**Mobile strategy.** The territory map reflows like text on phones (Parts wrap within a narrower world, so the whole Constitution fills a portrait screen); shadows off and pixel ratio at most 1.5; the reading panel moves below the space; captions shrink to the current beat; zoom buttons sit at the side; pinch zooms. The layout is chosen when the page opens.

**Limitations.**
- No real low-end Android phone was available: phone behaviour is Chrome’s 360 px emulation and 6× CPU throttling on a laptop with an NVIDIA RTX 4060, so GPU cost on a phone is untested.
- Not tested with citizens.
- Connections are only textual “article N” mentions (300), so many Articles show none.
- Footnote-to-Article matching for the History lens is automatic and can land on a neighbour.
- The plain-language section is deliberately empty.
- Rotating a phone does not re-flow the map.
- The Constitution data is a research fixture, not a registered or verified source.

## Layers — *temporal legal strata* (`#/layers`), rebuilt

**Concept — not approved.** The question: *which version of this rule applies on this date?*

The first Layers was a stack of tilted cards beside a conventional reading panel: a card layout with depth added. It was deleted and rebuilt from the spatial model up. The new design reasoning is in [SPATIAL_LANGUAGE.md](SPATIAL_LANGUAGE.md); the plan and outcome are in [CONCEPT_MATRIX.md](CONCEPT_MATRIX.md).

**The model: a geological section of the law.**
- **X** is the provision, grouped by rule. The provisions of one rule form one continuous face, so a layer reads across the rule.
- **Y (up)** is time. Each version is a block from the day it took effect to the day it was replaced, so older text lies lower, like sediment.
- **Z** is hierarchy: the parent Act stands behind, the instrument that applies in front.

The chosen date is a horizontal plane through the strata. What it cuts is the law in force; below it is history; above it is what has not happened yet. Six materials carry the legal states (table in SPATIAL_LANGUAGE §3):
- in force;
- replaced;
- made but waiting;
- not yet made;
- displaced;
- not recorded in the sources.

The Rules’ own versions show the same states. For example, on 5 October 2026 the ten provisions G.S.R. 789(E) will replace are still green; from 1 January 2027 they turn slate below the new amber layer.

An amendment is a **seam** through exactly the provisions it changes, and it flashes once when the date plane passes it. A corrigendum is a hairline film. An inserted provision is a column with nothing below its seam. An inserted clause is a slim block beside its column.

**Two cross-sections.**
- *Platform duties*: 25 provisions of the E-Commerce Rules, 2020 (rules 3 to 7), with:
  - the 2020 corrigendum;
  - the 2021 amendment (r. 4(1));
  - the 2026 amendment: 10 provisions substituted, 7 inserted, one clause added, made 9 September 2026, in force 1 January 2027.

  Behind them stands the Act’s rule-making power (s. 94, s. 101(2)(zg)). It is drawn hatched because S.O. 2351(E) expressly left those provisions out of its 20 July 2020 commencement, and their commencement is not in the registered sources.
- *Value limits*: three Commissions. The Jurisdiction Rules, 2021 stand in front of the Act’s ss. 34, 47 and 58. Callouts give the value that applies on the date and, struck through behind it, the Act’s displaced figure.

**Interaction: search → focus → inspect → understand → explore.**
- **The scrubber** is the projected time axis itself. Drag its thumb and the plane follows exactly; the question’s date and a one-sentence answer computed from the data update with it. Every legal event is a tick on the axis and a key-date chapter below the stage, and a jump eases the plane through the strata so you can see what changes.
- **Inspection:** selecting a provision pulls it out of the face like a core sample. Beside it, an editorial reading card gives:
  - every version verbatim, newest on top, with its instrument, G.S.R. number, dates and state on the chosen date;
  - *What changed*, an automatic word comparison labelled as such. For example, r. 4(7) loses “endeavour on a best effort basis to”;
  - the corrigendum and the inserted clause;
  - the parent Act’s texts;
  - the sources with their verification status.
- **Search** treats results as places: choosing one moves the camera and the date to where the phrase is in force. “dark patterns” goes to 1 January 2027 and r. 4(15). A query outside the set says so, and “Article 21” links to the Constitution in Relief (`#/relief?q=Article%2021`).
- **Navigation:** zoom to a rule; a limited orbit by dragging; wheel or pinch to zoom.
- **Keyboard:**
  - ← → choose a provision;
  - Enter reads it and Escape closes it;
  - ↑ ↓ go to the next or previous legal event;
  - the date slider steps by calendar month (arrows) and year (Page Up and Page Down).

**Technology.** three.js `WebGLRenderer`, chosen on the Atlas II lab’s evidence:
- one clipping plane shared by every material (solid below the date, outline above);
- instanced strata, a hairline every 1 January in the solid material’s shader, hatching for unrecorded commencements, and shadows on desktop;
- the Elevation, a 2D SVG section with the same states, which is both a precise view and the automatic fallback;
- all text in the DOM, placed by projection.

The page uses an *immersive* frame: one slim identity line, then the space, then the explanation.

**Data.** Every passage is verbatim from the registered sources. `scripts/extract_strata.py` cuts 55 passages from the PDF text layers into `src/data/strata-texts.json`. The 2026 Amendment Rules’ text layer drops numerals and some punctuation; the 17 characters or numbers restored from the rendered pages are logged as `patches` in that file, each checked on a zoomed render. Short provision labels such as “Grievance officer’s time limits” are navigation labels written for this research, not law.

**Performance** (`measurements-layers.json`; medians of 5 fresh pages; Chrome 153 headless on the RTX 4060 laptop; frame figures are median / 95th percentile / worst):

| | Paint | Question and answer ready | 3D strata ready | Drag the date 2019→2027 | Key-date jump | Open a core | Switch topic |
|---|---|---|---|---|---|---|---|
| 1× CPU | 104 ms | 409 ms | 476 ms | 8.2 / 12.3 / 16.7 ms | 4.2 / 8.3 / 16.7 ms | 4.2 / 8.5 / 67 ms | 4.2 / 4.4 / 59 ms |
| 6× CPU | 536 ms | 1,026 ms | 1,312 ms | 12.6 / 37.5 / 175 ms | 4.2 / 12.6 / 42 ms | 8.4 / 62 / 258 ms | 4.2 / 21 / 366 ms |

Profiling the drag found that most of its frame went on rebuilding a date formatter in every render, and that the whole page re-rendered on every pointer move. Fixes:
- create the date formatters once;
- memoise the panels and give the table and card a deferred date;
- position labels imperatively;
- recolour on date changes and rewrite geometry only when blocks move;
- read the stage’s position once per drag.

Together these took the 6× drag median from 66 ms to 12.6 ms. Opening a core and switching topic still have one long frame at 6× (the card’s React render; the new topic’s geometry). JS heap: about 8 MB on arrival, 12–14 MB after use.

**Limitations.**
- No real low-end phone tested.
- Not tested with citizens.
- Later amendments to the Act and the Jurisdiction Rules are not yet checked (V-03, V-09).
- The commencement of s. 94 and s. 101(2)(zg) is not in the registered sources.
- The 2020 Rules’ preamble cites “sub-clause (zg) of sub-section (1)” while the amendments cite sub-section (2). Both are quoted verbatim; no reading is offered.
- How Nyayam should present future-dated law is still an open decision (P-3); this concept shows it as made-but-waiting strata.

## Data and provenance

| Data | Source | State |
|---|---|---|
| `src/data/strata-texts.json` (Layers) | 55 verbatim passages cut by `scripts/extract_strata.py` from the registered PDFs: E-Commerce Rules 2020 (G.S.R. 462(E)), its corrigendum (G.S.R. 488(E)), the 2021 (G.S.R. 328(E)) and 2026 (G.S.R. 789(E)) Amendment Rules, CPA 2019 ss. 94 and 101, S.O. 2351(E). 17 numerals or punctuation marks the 2026 text layer drops were read from the rendered pages; each is logged in the file. | Registered; **verification pending**. |
| `src/data/sources.js`, `procedure.js`, `situation.js` | Verbatim passages from `content/sources/files/` (CPA 2019 Gazette; S.O. 2351(E); Jurisdiction Rules 2021; E-Commerce Rules 2020; E-Commerce (Amendment) Rules 2026). 55 passages checked word for word against the extracted text; the 2026 rule’s “(5)”, which the PDF text layer drops, was read from the rendered page. | Registered; **verification pending** (V-02, V-03, V-09 open). Quotation marks are typographic; words unchanged. |
| Situation Map objects and relations | The draft slice journey, `docs/FIRST_VERTICAL_SLICE.md` §4, and `content/research/W02-09_VERIFY_RESEARCH.md` | Draft; every open check is shown on its object |
| `src/data/constitution.json` | *The Constitution of India [As on 1st May, 2024]*, sixth pocket size edition (diglot form; English text), Legislative Department, Ministry of Law and Justice. Its preface states it incorporates all amendments up to the Constitution (One Hundred and Sixth Amendment) Act, 2023. Retrieved 5 Oct 2026 from `www.legislative.gov.in/static/uploads/2025/07/ca7ce5c746fa7480804bbdeb6cb704f0.pdf`, SHA-256 `819ba7adc5e5ae4063f26c82472283ba682ddb662e5a7f864cf26984d99b26ed`. The requested copy at `lddashboard.legislative.gov.in/sites/default/files/coi/COI_2024.pdf` could not be reached from this machine (connection refused on ports 80 and 443, also from Chrome), so the two files were not byte-compared. Parsed automatically: Parts, groups, Articles, text, amendment footnotes, and references (textual mentions of “article N”). Replaces the May 2022 edition used in the first version. | **Research fixture only.** Not a registered Nyayam source. Checked structurally (see *Constitution data checks*), not legally verified. |
| Plain-language lines and illustrations | Written for this research | Draft paraphrase; not reviewed; not legal advice |

## Constitution data checks (1 May 2024 edition)

The data is reproducible from the PDF: `python scripts/parse_coi.py <pdf> parsed.json` then `python scripts/clean_coi.py parsed.json <pdf> src/data/constitution.json`. Checks run on 5 October 2026:

| Check | Result |
|---|---|
| Parts | 26 (Part VII omitted) |
| Article entries | 506: 35 omitted or repealed, 471 in force |
| In-force Articles with extracted text | 471 of 471 |
| Every text begins with its own Article number | 506 of 506 |
| Cross-references (“article N” mentions) | 300; every one found in its citing text; none points outside the dataset |
| Amendment coverage | Edition as on 1 May 2024; preface: all amendments up to the 106th Amendment Act, 2023. Footnotes name 72 Amendment Acts, the latest the One Hundred and Sixth (2023). Articles 330A, 332A and 334A (inserted by it) are present, and Article 330A was compared against the rendered page. |
| Against the May 2022 edition | Same Article numbers plus 330A, 332A, 334A; same omitted entries plus 232 (an “Articles 230, 231 and 232 substituted” placeholder). Of 465 shared texts, 382 are identical, 40 differ only in spacing or punctuation, and 43 differ in words — mostly footnote text that the 2022 extraction let into Articles, plus edition changes (e.g. Article 239AA; “Puducherry” for “Pondicherry” in Article 54). |
| Known limits | Footnote-to-Article mapping uses the footnote numbers on each page and may attach a note to a neighbouring Article; references are textual mentions only (no “this Part” or schedule links). |

## Accessibility and fallbacks

- **Layers:** the strata are a focusable group operable from the keyboard (provisions, reading, legal events), with polite announcements of each date’s answer. The date is an accessible slider (value text is the full date; calendar-month and calendar-year steps). Every legal event is a button, with a full accessible name, on the axis and in the key-dates row. The reading card takes focus when it opens. Below the space, *The strata as text* lists every version with its instrument and dates, and its state on the chosen date. Without WebGL 2, or if the 3D module cannot load, the Elevation opens with a message (both tested). Reduced motion: no deposition, no easing, no seam flash; every state is reached at once.

- **Text stays text.** Every concept’s meaning is in the DOM: Plain Sight *is* text; the Situation Map’s side panel reads every relation as a sentence; Route writes the route out with citations; the Clock has the full procedure as an ordered list; Layers has “read as text” and a table of instruments; the Atlas has a full outline and a reading panel.
- **Native controls** for every choice (radio groups, checkboxes, range inputs); visible focus; skip link; one `h1` per page.
- **Reduced motion** (device setting or the lab’s toggle): every transition becomes instant; *Play the procedure* and the Atlas sweep are disabled; nothing autoplays anywhere.
- **Atlas fallback ladder:** WebGPU → WebGL 2 (three.js picks automatically) → Canvas 2D (if the GPU module fails to load or start) → the outline (always available). Tested by blocking the three.js chunk.
- **Constitution in Relief:** the space is a focusable group operable from the keyboard (← → Articles in reading order, ↑ ↓ Parts, Escape steps out, + − zoom), with a polite live region announcing each focus; the canvas and the labels are hidden from assistive technology because the reading panel, the breadcrumb and the Outline carry everything in real text. Without WebGL 2, or if the 3D module cannot load, the Outline opens with a message (both tested). Reduced motion: no timed beats; each beat is a button.
- **Known gaps:** the Atlas canvas itself is pointer-only (keyboard users use search, the Article buttons and the outline); on phones the map captures touch gestures, so the page scrolls from outside it; interactive targets meet 24 px everywhere (tested) but several secondary chips are 40 px, below the project’s 44 px primary-target rule.

## Verification (5 October 2026)

`npm run e2e` against the production build with the production CSP, desktop Chrome and a 360 px phone: **64 / 64 passed** (32 checks × 2), re-run on 6 October 2026 after the Layers rebuild. They check: no CSP violation, no console error and no request to any other origin on every page (now including `#/relief` and `#/atlas-lab`); axe (WCAG 2.1 A/AA, serious and critical) clean on every page; one `h1` and the status stamp on every page; no horizontal overflow at 1440, 1024, 768, 375, 360 and 320 px; Plain Sight’s unfold keeps every word; Route’s written route carries its citations; the Clock’s day is keyboard-settable and its list is complete; Layers’ text changes with the date; the Atlas outline lists all 26 Parts and shows an Article’s text; the Atlas falls back to Canvas 2D when the GPU module is blocked; reduced motion disables timed motion; no interactive control is under 24 px. For the Relief: selecting Article 32 raises it and exactly the four Articles connected to it (32A, 35, 139, 226) and the panel quotes its text; the space works from the keyboard (Part I → Article 1 → Article 2 → Escape → Escape); search raises exactly as many Articles as it reports; the History lens shows an Act’s Articles and follows the year; it falls back to the Outline without WebGL and when the 3D module is blocked; under reduced motion the beats are steps, not timers; switching to the Outline and back re-opens the space on the same focus (this test was seen to fail on the earlier code). For Layers:
- the date plane decides what is in force, and a key date moves it (summary and scene state checked);
- a provision opens as a core with every version verbatim and the automatic comparison (r. 4(7) loses “endeavour on a best effort basis to”);
- search for “dark patterns” moves the date to 1 January 2027 and opens r. 4(15), and “Article 21” links to the Relief;
- the Rules displace the Act’s figure, which applies again on 20 July 2020;
- keyboard operation, including the slider’s calendar steps;
- the Elevation fallback without WebGL and when the module is blocked;
- reduced motion.

## Performance (measured, `measurements.json`)

Google Chrome 153 via Playwright, headless, on this Windows laptop (NVIDIA RTX 4060 Laptop GPU); “6×” is Chrome’s CPU throttling (the project’s low-end proxy, UX report §5). Frame intervals were recorded with `requestAnimationFrame` during each concept’s own motion; the headless display refreshes at about 240 Hz, so a 4.2 ms median means no dropped frames. Re-measured on 5 October 2026 with the 1 May 2024 Constitution data. `measure.mjs` takes **one run** per figure, and runs differ noticeably — the *Earlier run* column is the first measurement of the same concept code (earlier on 5 October, before Atlas II was added), so the spread is visible. **No real low-end Android phone has been tested yet** (ADR-0013 requires it before any production use). Atlas II is measured separately, with 5 runs per figure (above).

| Interaction | 1×: median / 95th / worst frame | 6×: median / 95th / worst | Frames over 50 ms at 6× | Earlier run, 6× worst (over 50 ms) |
|---|---|---|---|---|
| Plain Sight unfold (FLIP + Web Animations, ~200 words) | 4.2 / 4.3 / 17 ms | 8.4 / 17 / 187 ms | 1 | 221 ms (1) |
| *Same, with GSAP Flip (first version)* | *4.2 / 8.3 / 216 ms* | *— / — / 2,258 ms* | *the whole unfold* | |
| Situation Map re-centre (Motion springs) | 4.2 / 17 / 38 ms | 8.3 / 42 / 179 ms | 4 | 92 ms (6) |
| Route line drawing (Motion `pathLength`) | 4.2 / 4.3 / 21 ms | 4.2 / 29 / 96 ms | 2 | 379 ms (4) |
| Complaint Clock playing (GSAP → React → SVG) | 4.2 / 4.3 / 150 ms | 8.2 / 25 / 142 ms | 8 | 129 ms (19) |
| *Layers flatten, first version (GSAP, CSS 3D; deleted, see the Layers section)* | *4.2 / 4.4 / 29 ms* | *4.2 / 8.3 / 171 ms* | *1* | *104 ms (1)* |

**Atlas (the first one), a 3-second camera sweep**, now over the 2024 data (506 points, 300 arcs):

| Renderer | Points / arcs | 1×: median / 95th / worst | 6×: median / 95th / worst |
|---|---|---|---|
| WebGPU (three.js) | 506 / 300 | 4.2 / 4.3 / 8.5 ms | 41.7 / 133 / 187 ms\* |
| WebGPU (three.js) | 10,506 / 5,300 | 4.2 / 4.3 / 9.4 ms | 4.3 / 25 / 129 ms |
| WebGPU (three.js) | 50,506 / 25,300 | 4.2 / 4.3 / 8.5 ms | 4.2 / 17 / 79 ms |
| Canvas 2D | 506 / 300 | 4.2 / 4.4 / 17 ms | 4.2 / 25 / 83 ms |
| Canvas 2D | 10,506 / 5,300 | 4.2 / 8.5 / 117 ms | 8.3 / 25 / 117 ms |
| Canvas 2D | 50,506 / 25,300 | 8.2 / 50 / 1,479 ms | 37.4 / 188 / 1,900 ms |

\* The first sweep on the 6× profile runs straight after the page loads and carries its start-up work. In the earlier run (May 2022 data, 503 points) the same row was 8.4 / 58 / 104 ms. The finding is unchanged: at 50,000 points Canvas 2D freezes (1.5 s at 1×, 1.9 s at 6×), and the GPU path does not. The synthetic points are a load test, not law. An earlier version re-scaled all 50,000 instances on every zoom step (6×: 95th percentile 200 ms); putting the load-test points in their own static mesh fixed it.

**Load** (local server, no network throttling; time to the concept’s first useful content): 0.16 s for the showroom and 0.41–0.45 s per concept at 1×; 0.87–1.09 s at 6×. The Atlas is ready to interact in 0.95 s (1×) and 1.63 s (6×), including three.js and the Constitution data.

**Bundles** (brotli): the lab shell 64 KB + React 35 KB + CSS 7.5 KB; each concept 4–9 KB; GSAP 24 KB and Draggable 11.5 KB (only for the concepts that use them); the three.js WebGPU build 234 KB (Atlas only); three.js core with the WebGL renderer 151 KB (Atlas II’s space only); the Constitution data 96 KB (both Atlases). React Three Fiber (48 KB) and OGL (13 KB) are loaded only inside the technology lab. None of this is the citizen app, whose 90 KB initial budget (DEC-048) is untouched: the research is a separate build.

**What production would need:** draw the Clock’s lanes without a React render per frame; pre-load Motion’s animation features before the first line-draw; measure every concept on a real low-end Android phone; keep any three.js chunk out of the citizen routes’ initial bundle; for Atlas II, a lighter phone mode.

## Homepage hover regression (found and fixed, 6 October 2026)

The showroom’s research-map hover felt abrupt. The hover code had not changed. The regression came from a container query added at the end of the Atlas II pass: at 1280 and 1366 px, the two most common laptop widths, it replaced the animated map with a static list whose hover had no transition. Measured against a build of the earlier commit (`4aef784`) with `scripts/probe-hover.mjs`, which records each frame’s dot sizes and group opacities while a real pointer moves:
- **The map:** its labels now scale with its own width (container units), so the map holds its proportions down to a 32rem column; only phones get the list.
- **Hover intent:** clearing waits 140 ms, so moving out and back in no longer flickers (35 flickers → 0).
- **Local state:** hover state lives in the map, so a hover no longer re-renders the whole showroom (112 DOM mutations → 28 per in-and-out sequence).
- **Transitions:** on `scale` and `opacity` with the lab’s standard ease.
- **The cost of a shadow:** the first new version gave the hovered label a large blurred shadow; animating it cost a 50–67 ms frame, so it became a crisp 1 px ring (worst frame 17 ms).

## Screenshots

Real captures of the production build (Chrome, production CSP), regenerated with `node scripts/screenshots.mjs review`:

- `screenshots/desktop-1440/` and `screenshots/mobile-375/`: 28 states each — the showroom and its exhibits; Plain Sight printed and unfolded; the Situation Map at start and re-centred on *File a complaint*; Route (District, in time) and Route (State, not sure); the Clock on day 80 with a lab test and on day 150; Layers today (`layers`), on 1 January 2027 (`layers-2027`), with r. 4(7) inspected (`layers-core`), after searching “dark patterns” (`layers-search`), the value limits (`layers-value`) and the Elevation (`layers-elevation`); the Atlas, Article 32 and the outline; the Relief focused on Article 32 (`relief`), the whole Constitution (`relief-whole`), Article 21 (`relief-article-21`), Part XVIII (`relief-part`), search for “emergency” (`relief-search`), the History lens with the Forty-second Amendment selected (`relief-history`) and the Outline (`relief-outline`); the technology lab after a run (`atlas-lab`) and its measured comparison (`atlas-lab-findings`).
- `public/previews/`: one 1440 × 900 preview per concept, used by the showroom.

## Licences of research-only dependencies

| Dependency | Licence |
|---|---|
| three 0.186.1 | MIT |
| @react-three/fiber 9.8.1 (technology lab only) | MIT |
| ogl 1.0.11 (technology lab only) | The Unlicense |
| gsap 3.15.0 (incl. Draggable) | GSAP Standard “no charge” licence (not an OSI licence; recorded per ADR-0013 req. 6) |
| motion 14.0.0, react 19.3.0 | MIT |
| Anek Latin (Ek Type) via `@fontsource-variable/anek-latin` | SIL OFL 1.1 — Copyright 2021 The Anek Project Authors |
| Newsreader (Production Type) via `@fontsource-variable/newsreader` | SIL OFL 1.1 — Copyright 2020 The Newsreader Project Authors |

Fonts are bundled and served from the lab’s own origin; there are no remote assets.
