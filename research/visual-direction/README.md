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
npm run e2e          # desktop and 360 px phone: the prototype, the lab and the data checks
node scripts/measure.mjs          # frame and load measurements → measurements.json
node scripts/measure-atlas.mjs    # Atlas II: technology lab + the Relief itself → measurements-atlas.json
node scripts/measure-layers.mjs   # Layers: load, drag the date, key dates, inspect, topic → measurements-layers.json
node scripts/measure-clock.mjs    # Complaint Clock: load, drag today, step, jump, search, view, facts → measurements-clock.json
                                  #   BASE=… OUT=… to measure another build; WIDTHS=1440,360 CPUS=1,6 RUNS=5
node scripts/p3-study.mjs && python scripts/p3-sheets.py   # P-3 study: both treatments in the same states → screenshots/p3
node scripts/measure-nyayam.mjs   # the prototype: load, ways of reading, grid, history, questions, next → measurements-nyayam.json
node scripts/build-nyayam-index.mjs   # the prototype's small index of the Constitution (from src/data/constitution.json)
node scripts/probe-hover.mjs [url] [width]   # the showroom's research-map hover, frame by frame
python scripts/extract_strata.py ../../content/sources/files src/data/strata-texts.json   # Layers' verbatim texts
                                  #   ONLY=relief (just the Relief), ONLY=bundles (just bundle sizes)
node scripts/screenshots.mjs review   # screenshots/desktop-1440 and screenshots/mobile-375
```

The concept matrix written before any code is in [CONCEPT_MATRIX.md](CONCEPT_MATRIX.md); its last part covers Atlas II, including the outcome after building.

## The Nyayam prototype — one product (`#/`)

**Concept — not approved.** The research concepts working as one legal-understanding product, organised around legal objects rather than features. Built on 7 October 2026 from the approved proposal ([EXPERIENCE_PROPOSAL.md](EXPERIENCE_PROPOSAL.md); decisions recorded at its end). The seven concepts are unchanged and live under `#/lab`.

**Where things are.**

| Address | What it is |
|---|---|
| `#/` | Home: *The Hand and the Word*, a visual journey from the struggle and the Assembly, through B. R. Ambedkar's Drafting Committee and the many who changed and signed the Constitution, to its words today and Nyayam (below) |
| `#/ask?q=…` | Places that match a question, when there is no single best one; an honest “nothing” when there is none |
| `#/constitution` | The Constitution as its own table of contents: 26 Parts and every Article, explained ones marked |
| `#/constitution/19` | **The Article Explorer** (any Article: `#/constitution/21`, `/14`, `/32`, `/358`, …) |
| `#/constitution/19/atlas` | *Where it lives*: the Constitution in Relief, opened on that Article |
| `#/situations/defective-product` | A situation as one object: the Situation Map, Route and Complaint Clock as its ways of seeing it |
| `#/rules/e-commerce` | The E-Commerce Rules over time (Layers) |
| `#/lab` | The research lab: the showroom and the seven concepts, as before |

### The homepage — *The Hand and the Word* (`#/`)

**One landing page (21 Nov 2026).** `#/` shows Nyayam's landing page itself: the product's, in `frontend/src/landing/` (DEC-065, DEC-066), loaded from the product's own files by `src/nyayam/Landing.jsx`. It adds two moments to the story below: the hand-lettered Preamble lit in the opening, and the Lion Capital beside the six lines. The lab's own copy of the page was removed, so the two can no longer differ; it stays in git history. Changes to the landing page are made in `frontend/src/landing/`. In the lab, its "Start with your situation" opens the prototype's consumer situation; in the product app it opens the citizen flow.

The directions explored and rejected, and why this one was chosen: [HOMEPAGE_DIRECTIONS.md](HOMEPAGE_DIRECTIONS.md). Where every image comes from, and what about it is uncertain: `frontend/src/landing/IMAGE_PROVENANCE.md` (the lab's earlier record: [HOMEPAGE_IMAGE_PROVENANCE.md](HOMEPAGE_IMAGE_PROVENANCE.md)).

**The story.** Each screen holds one image, one date and one line; the record behind it is one tap away (*Sources*).
1. *WE, THE PEOPLE OF INDIA,*
2. Dandi, 1930: a demand in 1931 and the right it became in 1950.
3. *Then, an Assembly* (1946–47): the first meeting; the 208-entry register signing in; the Objectives Resolution; Hansa Mehta and Jaipal Singh; the midnight pledge; seven members named to scrutinise the draft.
4. **B. R. Ambedkar**, full screen: *Chairman of the Drafting Committee, 1947–1949*.
5. The Draft, from the Gazette of 26 February 1948, signed by him for the Committee.
6. 4 November 1948: he introduces it in the Assembly.
7. 7,635 amendments tabled, 2,473 moved.
8. Dakshayani Velayudhan on the clause against untouchability.
9. The Draft's blank date, and the day it got.
10. 25 November 1949: "The credit that is given to me does not really belong to me." The committee photograph draws back from its Chairman to the people he named.
11. Prasad on the committees Nehru and Patel chaired; adoption; signing; the calligrapher and illuminators.
12. The hand-lettered Preamble lifts into today's print, with the 1976 changes marked.
13. The Constitution as a map of its 506 entries; everyday questions landing on Articles.
14. *They fought. They debated. They drafted. They adopted it. We live under it. We should understand it.*
15. Ambedkar on the working of a Constitution. Only then Nyayam: *Start with your situation*.

**What is verified, and how.**
- Every quotation (78) is checked word for word against the passage it came from, kept in `src/data/landing-excerpts.json` by `scripts/home_sources.py`. The sources are:
  - the Lok Sabha Secretariat's official scans of the Constituent Assembly Debates (ten sitting days);
  - the Gazette of India of 26 February 1948 (egazette.gov.in);
  - the calligraphed Constitution's colophon;
  - the Karachi Resolution and the Indian Independence Act (CLPR transcriptions);
  - the 2024 edition.
- Each line in Nyayam's own voice keeps the source passage it restates beside it, checked the same way.
- The register is parsed from the official 9 December 1946 scan. Every name the page lights is an entry, exactly as printed.
- Every image is real, local, listed with its provenance, captioned with its source's own claim, and kept as found (resized, cropped, greyscale for photographs).
- Ambedkar's role is worded from the record:
  - Chairman of the Drafting Committee;
  - signed the Draft for the Committee;
  - introduced it in the Assembly.

  A test fails the page if it ever says he, or anyone, "wrote" the Constitution.

**Technology.**
- React; two sticky stages driven by IntersectionObserver; CSS scroll-driven animation for the photographs.
- A 2D canvas for the 7,635 amendments; a CSS zoom within one photograph for "one to many".
- One lazy-loaded OGL WebGL shader (about 2.5 KB compressed) for hand → print.
- No scroll hijacking, no remote assets, and the strict CSP holds.
- Images are 2.0 MB of WebP in all, loaded only near the scene that shows them.

**Performance** (production build; a steady 1,200 px/s scroll through the whole page; frame intervals median / 95th percentile / worst):

| | First paint | Largest paint | Scroll frames | Long frames (> 50 ms) |
|---|---|---|---|---|
| 1440 px, 1× | 0.13 s | 0.54 s | 16.7 / 17.1 / 50 ms | 1 |
| 1440 px, 6× | 0.40 s | 1.70 s | 16.7 / 17.1 / 117 ms | 2 |
| 360 px, 1× | 0.20 s | 0.58 s | 16.7 / 17.1 / 84 ms | 1 |
| 360 px, 6× | 0.46 s | 1.71 s | 16.7 / 17.1 / 233 ms | 4 |

- The worst frame in this table came from starting the WebGL renderer, about a screen before the manuscript section. On a 3× phone that meant uploading the 1,336 px manuscript as a texture.
- Fixed later on 7 Oct:
  - phones take the 720 px page (the canvas draws at most 2 px per pixel);
  - the page is decoded in the background (an ImageBitmap made from the file);
  - it is uploaded without the main-thread flip (the shader flips it instead), in its own task after the shader compiles.

  The renderer start, measured alone (median worst frame over 7–9 fresh pages, same machine and session; the display had changed to a faster refresh rate, so these numbers are not comparable with the table):

  | | Before | After |
  |---|---|---|
  | 360 px, 3× phone, 6× CPU | 262 ms | 38 ms |
  | 360 px, 3× phone, 1× CPU | 71 ms | 38 ms |
  | 1440 px, 6× CPU | 121 ms | 33 ms |

  A whole-page scroll at 6× CPU now has no frame over 88 ms at 360 px (3 runs), or over 83 ms at 1440 px.

**Accessibility.**
- The stages are decoration (`aria-hidden`). Every scene's line, voices, captions and sources are real text in order, and focusing a scene makes it current.
- On phones the register on the stage is drawn as lines, one per entry, because 7.5 px names are unreadable at 360 px. Only the people a scene is about are written out, at 18 px.
- Reduced motion (the system setting, or the lab's switch) shows every end state at once: no zoom, no fills, no WebGL.
- axe is clean through the story, including the register, voices, amendments, credit and portrait screens.
- At 360 px, every control is at least 44 px and nothing scrolls sideways.
- The densest screen is the Preamble itself (112 words at 360 px). The median screen shows 50 words.

**Limits.**
- The Ambedkar portrait comes from an undated, uncredited 2014 magazine illustration, via Commons.
- The committee photograph's date is not established, and its labels follow its source's identifications.
- Hansa Mehta, Jaipal Singh and Dakshayani Velayudhan have no sourced photographs.
- The page is long (17 scenes).
- No real low-end phone was tested.

**The flow it is built around:** Home → Article 19 → Read → Meaning → Structure → Connections → Over time → In practice → the next legal object (Article 21, by relation) → Where it lives. A single end-to-end test walks it (`e2e/nyayam.spec.js`).

**The Article Explorer.** One template for every Article.
- **The law's words stay primary.** The exact text of the 1 May 2024 edition is the centre column on every view. It is set in Newsreader on paper, with the edition's square-bracket amendment marks drawn quietly. A test checks that each record's clauses, joined, are the edition's text character for character.
- **Three voices, never mixed:**
  - the law, in serif on paper;
  - Nyayam's explanation, in sans on its own tinted ground, every block labelled *Draft — not reviewed*;
  - provenance, in small captions.
- **Six ways of reading the same words:**
  - **Read:** defined words point to their definitions (“the State” → Article 12; “existing law” → 366(10)); cross-references inside the Article are resolved.
  - **Meaning:** a plain reading beside each clause.
  - **Structure:** for Article 19, the grid of which grounds may limit which freedom, read from clauses (2)–(6), where each mark lights its exact words. For one-sentence Articles (21, 14), the sentence's parts.
  - **Connections:** the Articles that protect, enforce, limit, carve out, suspend or switch it off, each quoted in its own words and grouped by what it does.
  - **Over time:** the text at each amendment step, from the edition's own footnotes. Words the sources do not give are shown as gaps.
  - **In practice:** illustrative situations placed against the clauses they engage: what the text settles, what it leaves open, who decides. Never an outcome.
- **Questions this page answers:** a reading order, not a quiz. Each question opens the view that answers it, with its words marked. The Explorer stays on the understanding side of C5: no lessons, quizzes, scores or completion. Whether "understand and learn" needs a wording change is raised separately in [NOTE_LEARN_WORDING.md](NOTE_LEARN_WORDING.md).
- **Honest gaps.** *Important cases* says Nyayam holds no reviewed case material, and nothing is invented. An Article without a teaching record (e.g. 358) shows its exact text, its place and its mentions, and says once what it lacks.
- **Then:** where to go next (typed links), where it lives (a strip of the 26 Parts, and the atlas), sources and status.

**What is verified, and how.**
- **Article 19's history** was read by hand from the edition's printed pages 9–11 (page images, 7 October 2026). It has six sourced steps: the Constitution's commencement (Article 394), and then:

  | Amendment Act | Change | In force |
  |---|---|---|
  | First Amendment, 1951 | Clause (2) substituted "with retrospective effect"; words in clause (6) substituted | 18 June 1951 (clause (6)) |
  | Sixteenth Amendment, 1963 | "the sovereignty and integrity of India" inserted in clauses (2) to (4) | 5 October 1963 |
  | Forty-fourth Amendment, 1978 | "and" inserted; sub-clause (f) omitted; "(d), (e) and (f)" became "(d) and (e)" | 20 June 1979 |
  | Ninety-seventh Amendment, 2011 | "or co-operative societies" inserted | 8 February 2012 |

  The words replaced in 1951, and those of (f), are not quoted in the edition and are shown as gaps.
- **A finding:** the automatically parsed footnotes the Relief uses attach the One Hundred and Third Amendment (2019) to Article 19. On the page it belongs to Article 16(6), which ends there.
- **Articles 14, 21 and 32:** the edition prints no amendment marks in them (pages 6, 11 and 19). Footnotes on those pages belong to neighbours: 13(4); 19(6) and 21A; 32A and 33.
- **Quotations and phrases:** every quotation from another Article, every defined term and every phrase a figure marks is checked against the source text by `e2e/nyayam-content.spec.js`.

**Technology.**
- HTML, CSS and SVG. No WebGL in the Explorer: one Article does not need it, and the Relief remains the spatial view of the whole Constitution.
- The reading desk is a CSS grid, one row per clause, so every note sits beside the words it explains with nothing measured. The relation connectors are SVG drawn after layout.
- The home page, the index and explained Articles load a small index of the Constitution (`src/nyayam/data/constitution-index.json`, 12 KB compressed, built by `scripts/build-nyayam-index.mjs`). The full 145 KB edition loads only for an Article without a record, or for a text search.

**Performance** (`measurements-nyayam.json`; see the note on the measuring conditions):

**Measuring conditions.** This laptop was on battery, with its CPU at 2.1 GHz and a 60 Hz display (a frame is 16.7 ms), so the numbers cannot be compared with the earlier ones in this README. On mains power, two hours before, the Clock's first paint at 6× was 0.48 s; on battery it was 4.9 s. To keep a fair comparison, the Complaint Clock was re-measured in the same state, as a baseline (`measurements-clock-paired.json`). All figures are medians of 5 fresh pages; frame figures are median / 95th percentile / worst.

| | First paint | Home ready | Article 19 ready | Next Article | Six ways of reading | Five grounds in the grid | Six amendment steps | Six questions |
|---|---|---|---|---|---|---|---|---|
| 1440 px, 1× | 216 ms | 546 ms | 518 ms | 91 ms | 16.7 / 17 / 50 ms | 16.7 / 17 / 18 ms | 16.7 / 17 / 18 ms | 16.7 / 17 / 18 ms |
| 1440 px, 6× | 1.8 s | 5.9 s | 4.7 s | 0.84 s | 16.7 / 67 / 1,033 ms | 16.9 / 167 / 283 ms | 16.7 / 100 / 333 ms | 16.7 / 133 / 583 ms |
| 360 px, 1× | 184 ms | 538 ms | 493 ms | 97 ms | 16.7 / 17 / 33 ms | 16.7 / 17 / 18 ms | 16.7 / 17 / 18 ms | 16.7 / 17 / 18 ms |
| 360 px, 6× | 2.5 s | 6.2 s | 4.8 s | 0.87 s | 16.7 / 84 / 716 ms | 16.7 / 66 / 200 ms | 16.7 / 83 / 367 ms | 16.7 / 133 / 550 ms |

Against the Clock in the same state (1440 px, 6×: first paint 4.9 s, answer 8.7 s, 3D world 11.7 s; worst frames 384 ms dragging today and 550 ms jumping to a key moment):
- **Loading:** the prototype loads faster.
- **At normal CPU:** every interaction is smooth.
- **At 6×:** changing the way of reading has one long frame, about twice the Clock's worst interaction. A view change re-renders the page and re-lays out the text. Rows off screen now skip layout (`content-visibility`), and the connectors no longer force layouts. Still to try: render each view's notes only where the text is on screen, and keep each view's figure mounted once built. No real low-end phone was tested.

**Fixes found by measuring:**
- **The first paint waited for the whole Constitution.** The home page's search pulled in all 506 texts. It now loads the index, and texts only on demand.
- **The connectors forced layouts.** They measured inside the click, forcing a layout and a second render (profiled at about 0.5 s at 6× CPU). They are now drawn after layout and written straight into the SVG.
- **`text-wrap: pretty`** was removed from the long legal paragraphs. It is meant for short text, and every view change re-lays out the whole desk.

**Accessibility.**
- Ways of reading, amendment steps and situations are native radio groups. Questions, grid marks and sentence parts are buttons.
- The grid is a real table, and a list on phones. The relations figure is links with quotes, and its connector lines are hidden from assistive technology.
- Reduced motion turns every transition off.
- axe is clean on every way of reading Article 19 and on every product page.
- No page scrolls sideways: every page's first view at 320–1440 px, and every way of reading at 360 px and on desktop.
- Every control is at least 24 px.

**Does it still feel like seven demos with a navigation bar?**
- **No list of demos.** The product has its own frame: the mark, one question field and *The Constitution*.
- **Objects lead to objects.** Every page is a legal object, and every link between them names a relation ("switches off Article 358").
- **The research worlds have become ways of seeing an object:**
  - the Relief is *Where it lives* for an Article;
  - Layers is *Over time* for the E-Commerce Rules;
  - the Situation Map, Route and Clock are the three views of one situation.

  Each keeps its own look inside the product's frame and trail.
- **Where the seams still show:**
  - the embedded worlds keep their own chrome (pills, their own headings and panels);
  - only one situation exists;
  - Acts have no section pages yet, so the consumer-law worlds cannot link back to a provision the way the Constitution pages do.

**Limitations.**
- Explanations, relation types and situations are drafts no legal reviewer has checked. The Constitution text is a research fixture, not a registered source.
- No case law.
- Four Articles explained; 467 at the exact-text level.
- Not tested with citizens. No real low-end phone.

## The concepts

The research lab (`#/lab`): seven concepts, each built around one comprehension problem. The prototype above re-homes them as ways of understanding legal objects.

| Concept | Territory | The comprehension problem | Technology | Why that technology |
|---|---|---|---|---|
| **Plain Sight** (`#/plain-sight`) | Interactive legal editorial | “Am I a consumer?” CPA 2019 s. 2(7) is one 140-word sentence hiding a rule, an inclusion, an exclusion, an exception and a clarification. | HTML/CSS typography; FLIP with the Web Animations API | The content is text and must stay real text. *Unfold* moves the provision’s own words into the shape of the rule; Explanation (a) travels up to sit under the exclusion it narrows. GSAP Flip was tried first and measured too slow for ~200 words (below). |
| **Situation Map** (`#/situation-map`) | Spatial legal knowledge | For “defective product, refund refused”: how rights, steps, authorities, documents, time limits and sources relate. | SVG + Motion (springs) | About 40 objects: every node stays a real, named button; animated re-centring shows what connects to what. WebGL would add nothing at this size. |
| **Route** (`#/route`) | Guided discovery | “Where do I file, and am I still in time?” Value paid (Jurisdiction Rules 2021 r. 3–5), place (s. 34(2)), time (s. 69). | SVG + Motion `pathLength`; native form controls | A handful of paths. Your line draws station by station; every road, including the ones not taken, stays visible. |
| **Complaint Clock** (`#/clock`), rebuilt | Deadlines as a world | “Where am I in the procedure, and which deadline matters now?” Overlapping statutory clocks (ss. 35–41) that start from different events. | three.js `WebGLRenderer` (clipping at today, instancing); SVG plan; DOM labels and reading card | Deadlines are relations between events: a period starts when something happens and runs out at a gate. Distance ahead is time left; perspective makes the next deadline the largest thing in view. Described in its own section below. The first version (a GSAP timeline with SVG bars) was deleted. |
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
  - every version verbatim, with its instrument, G.S.R. number, dates and state on the chosen date: the text in force first, then a folded section for any text not yet in force on that date, then the replaced ones (*Waiting strata* keeps the core's order, newest on top);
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

**Performance** (`measurements-layers.json`, and `measurements-layers-baseline.json` for the build of `ba02366`, measured earlier in the same session; medians of 5 fresh pages; Chrome 154 headless on the RTX 4060 laptop; frame figures are median / 95th percentile / worst; the headless display runs at about 240 Hz, so 4.2 ms means no dropped frame):

| | Paint | Answer ready | 3D strata ready | Drag the date 2019→2027 | Key-date jump | Open a provision | Switch topic |
|---|---|---|---|---|---|---|---|
| 1440 px, 1× | 76 ms | 391 ms | 447 ms | 4.2 / 4.3 / 8.1 ms | 4.2 / 4.3 / 4.4 ms | 4.2 / 4.3 / 25 ms | 4.2 / 4.3 / 17 ms |
| 1440 px, 6× | 484 ms | 829 ms | 1,051 ms | **12.5 / 21 / 25 ms** (before: 20.9 / 42 / 58) | 4.2 / 13 / 29 ms (before: 4.2 / 21 / 38) | 4.3 / 13 / 100 ms (before: 4.2 / 21 / 121) | 4.2 / 4.4 / 88 ms (before: 4.2 / 8.5 / 108) |
| 360 px, 1× | 76 ms | 398 ms | 438 ms | 4.2 / 4.3 / 8.3 ms | 4.2 / 4.3 / 4.4 ms | 4.2 / 4.3 / 25 ms | 4.2 / 4.3 / 21 ms |
| 360 px, 6× | 476 ms | 851 ms | 1,068 ms | **16.6 / 25 / 33 ms** (before: 20.8 / 29 / 46) | 4.2 / 4.5 / 29 ms (before: 4.2 / 17 / 29) | 4.3 / 21 / 104 ms (before: 4.3 / 21 / 125) | 4.2 / 4.8 / 92 ms (before: 4.2 / 8.5 / 117) |

The figures are the final build, with *Held apart* as the default (P-3 study). A run between the fixes and that change, with *Waiting strata* still the default, gave the same drag figures and 117–121 ms for opening a provision at 6×; the folded 2027 text is not laid out until it is opened, which fits the small drop, but the difference is close to the noise.

The date drag stays smooth: at 1× the worst frame is about 8 ms; at 6× the worst frame of a seven-year drag is 25 ms on desktop and 33 ms on a phone-sized page. The previous version of this table, measured the same way in an earlier session, had 6× worst frames of 175 ms (drag) and 366 ms (topic switch). Runs on this laptop vary that much between sessions, which is why the before and after above were measured back to back.

The second round of fixes (6 October 2026), found by profiling the topic switch and opening a provision at 6×:
- **A forced layout on every frame of a topic switch:** the label placer read each callout's height after writing positions. Heights are now read once when the labels change.
- **Labels rewritten on every frame:** a label's position, visibility and text are now written only when they changed.
- **Opening a provision rendered the whole page twice** (a measurement effect re-ran on inspection and reframed the camera). It now re-runs only when an overlay that bounds the scene changes.

What remains: opening a provision still has one frame of about 100 ms at 6×. The profile spreads it across the reading card's React render, its layout and paint (long verbatim texts in a serif), the camera's first move and the label writes; no single cause dominates. The drag improved most; switching topic a little (worst frame 108 → 88 ms on desktop, 117 → 92 ms at 360 px).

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
- How Nyayam should present future-dated law is still an open decision (P-3, legal owner: WS4 with the mentor). Layers now carries a switch between two treatments: *Held apart* (the default since the study: the text in force first, a waiting text dashed and folded away) and *Waiting strata* (the original). The study and its evidence are in [P3_STUDY.md](P3_STUDY.md). It does not decide P-3.
- A date after today is labelled as scheduled in the summary, the card and the table: “This date is after today (5 October 2026): it shows what the registered sources schedule for it, not law already in force.”

## Complaint Clock — *deadlines as a world* (`#/clock`), rebuilt

**Concept — not approved.** The question: *where am I in the procedure, and which deadline matters now?*

**Before.** The first Clock was a timeline with lanes: a GSAP-driven day counter, a scrubber and SVG bars, with the consequences in a separate panel below (`screenshots/compare/clock-before-*.jpg`). It answered "what happens on day 80" only after reading three places, and it looked like a project-management chart. It was deleted and rebuilt around one spatial metaphor.

**The metaphor: deadlines as a place you move through.** You stand at today and look along the procedure:
- **X is time, to scale** (0.16 units a day), running towards you, so the distance ahead of you is the time left.
- **Z is who must act**: one lane each for you, the District Commission, the opposite party and, when the goods need a test, the laboratory. Periods of one actor that overlap share a lane side by side.
- **Each period is a strip** on the floor, from the event that starts it to its deadline. Behind today it is grey (spent); ahead it is the actor's colour (still running).
- **Each deadline is a gate shaped by what the Act says happens there**: a solid wall where the Act supplies the outcome or the Commission proceeds; a split wall where a late appeal is possible for sufficient cause; a dashed frame for a target or an extendable period; a low dashed frame where nothing is stated. A gate lies down towards the past once its day is over.
- **Today** is a low glass sheet across every lane, with a dimension line to each running gate ("7 days left").
- **What is not known looks different.** A date you have not entered is the latest day the Act allows, drawn dashed with a ring and labelled *assumed*. Time that exists only if something happens (an extension if granted, a late appeal, an order after the target) is hatched floor; the late appeal, which has no outer limit, fades out instead of ending.

**What it answers, and where.**

| Question | Where the answer is |
|---|---|
| Where am I? | The question line ("Where are you on 6 October 2026?") and the sentence under it ("Day 35. The Commission has 7 more days to send your complaint to the opposite party: until 13 October 2026."); in the space, the glass sheet |
| What deadline matters now? | The running gate nearest today, with its dimension line and "N days left" |
| What happens before and after? | The strips behind and ahead of today, in every lane at once |
| Which event changes the deadline? | The tether from each event (filed, admitted, sent, notice received, order) to the periods it starts; enter a real date and every dependent strip moves |
| What if it is missed? | The gate's form, and the reading card's "At the deadline" line in the Act's words |
| Which legal source sets the timing? | The reading card: the verbatim passage, its citation (e.g. CPA 2019, s. 38(2)(a)) and SRC-CPA-2019-GAZ with its verification status |
| What changes when today moves? | Drag the world or the today handle: strips turn grey, gates lie down, the sentence and the labels change |

**Interaction.**
- **Today is the interaction model.** Drag the floor and today moves exactly with the pointer (the camera keeps today still on screen and the world slides under it). The today handle is an accessible slider: ← → a day, Shift a week, Page Up / Page Down a month, Home / End the ends.
- **Search repositions the world**: "reply" finds the opposite party's version; choosing it moves today into that period, turns the camera to its gate and opens the card. Everyday words work ("reply", "lab", "deemed", "sufficient cause").
- **Inspection** (click a strip or gate, a key moment, or a row of the table): a reading card with the period's state on the date, start, deadline, extension, what happens at the deadline, the next step, the verbatim text and its citation and source ID. Escape closes it and returns focus.
- **What has actually happened?** Enter the real dates (admitted, sent, notice received, lab test). A date the procedure cannot use stays in the field, marked invalid, with the range that would work; the assumption stays until then.
- **Three views of one world:** *Follow today* (the next two months, close), *Whole procedure* (every lane, from above at an angle), *Plan* (the same world from straight above, in SVG; also the automatic view without WebGL).

**Legal honesty.** Every passage is verbatim from the registered CPA 2019 Gazette copy (ss. 35–41, s. 69), verification pending; later amendments are not checked (V-09). "Ordinarily" and "endeavour" are quoted as targets, never turned into promises. Months are calendar months from a real date. No missing date is invented: it is an assumption, and it says so.

**Technology.** three.js `WebGLRenderer`, chosen for the same reasons as Layers (the Atlas II lab's evidence):
- one clipping plane at today shared by the "spent" and "ahead" materials;
- instanced strips and gates, line objects for frames, tethers and dimensions;
- shadows on desktop, updated only when something moves;
- the Plan in SVG; all text in the DOM, placed by projection.

**Performance** (`measurements-clock.json`; medians of 5 fresh pages; frame figures are median / 95th percentile / worst):

| | Paint | Answer ready | 3D world ready | Drag today ten weeks | 30 one-day steps | Key-moment jump | Search “reply” | Whole procedure | Enter a date |
|---|---|---|---|---|---|---|---|---|---|
| 1440 px, 1× | 84 ms | 374 ms | 468 ms | 4.2 / 4.3 / 8.5 ms | 4.2 / 4.3 / 8.2 ms | 4.2 / 4.3 / 21 ms | 4.2 / 4.3 / 8.4 ms | 4.2 / 4.3 / 8.3 ms | 4.2 / 4.3 / 8.3 ms |
| 1440 px, 6× | 484 ms | 807 ms | 1,071 ms | 12.5 / 21 / 33 ms | 4.2 / 4.4 / 21 ms | 4.2 / 8.4 / 87 ms | 4.2 / 4.3 / 21 ms | 4.2 / 4.3 / 25 ms | 4.2 / 8.4 / 46 ms |
| 360 px, 1× | 84 ms | 378 ms | 433 ms | 4.2 / 4.3 / 8.4 ms | 4.2 / 4.3 / 4.5 ms | 4.2 / 4.3 / 17 ms | 4.2 / 4.3 / 8.0 ms | 4.2 / 4.3 / 4.6 ms | 4.2 / 4.3 / 8.3 ms |
| 360 px, 6× | 484 ms | 751 ms | 1,010 ms | 4.2 / 13 / 25 ms | 4.2 / 13 / 21 ms | 4.2 / 4.4 / 83 ms | 4.2 / 4.4 / 38 ms | 4.2 / 4.4 / 21 ms | 4.2 / 8.4 / 45 ms |

Chrome 154 headless on the RTX 4060 laptop. Dragging today through ten weeks stays smooth at 6× (worst frame 33 ms on desktop, 25 ms at 360 px). The one long frame left is the key-moment jump at 6× (83–87 ms): the card's first render and the start of the camera move land in the same frame. JS heap: about 8 MB on arrival, 12–16 MB after use.

Profiling first, then fixing what it found:
- **Entering a date recompiled shaders**: the rebuild disposed materials and created identical ones. Materials are now kept for the page's life and shared (6× worst frame on entering a date: 358 → about 117 ms in profiles).
- **Moving today rebuilt the world**: the update is now split. Today alone moves the plane and recolours; strips are rewritten only when they move, and gates only when one turns.
- **Drag cost**: gate animations and camera easing ran during drags (510 renders for 90 pointer moves). While dragging, gates snap and the camera follows exactly: 90 renders for 90 moves.
- **Smaller costs:** the today handle re-rendered React on every frame (now positioned imperatively); dates were formatted on every render (now cached by day); the answer's length changed the safe area and reframed the camera (now a 4 px threshold); labels were measured every frame (now only when their content changes).

**Limitations.**
- At 360 px the running deadline's "N days left" label often has no room; the sentence above carries the same fact.
- *Whole procedure* still reads close to a Gantt chart. *Follow today* is where the metaphor works.
- One example procedure (goods, District Commission, filed 1 September 2026). Not tested with citizens; no real low-end phone tested.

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

- **Complaint Clock:** the world is a focusable group; the today handle is an accessible slider (value text is the full date and day); every key moment is a button; the reading card takes focus and Escape returns it. Below the space, *The procedure as a table* lists every period with who acts, start, deadline, consequence and its state on the date. Without WebGL 2, or if the 3D module cannot load, the Plan opens with a message (both tested). Reduced motion: no easing; today and the camera jump.

- **Text stays text.** Every concept’s meaning is in the DOM: Plain Sight *is* text; the Situation Map’s side panel reads every relation as a sentence; Route writes the route out with citations; the Clock has the procedure as a table and an answer sentence; Layers has “read as text” and a table of instruments; the Atlas has a full outline and a reading panel.
- **Native controls** for every choice (radio groups, checkboxes, range inputs); visible focus; skip link; one `h1` per page.
- **Reduced motion** (device setting or the lab’s toggle): every transition becomes instant; the Atlas sweep is disabled; nothing autoplays anywhere.
- **Atlas fallback ladder:** WebGPU → WebGL 2 (three.js picks automatically) → Canvas 2D (if the GPU module fails to load or start) → the outline (always available). Tested by blocking the three.js chunk.
- **Constitution in Relief:** the space is a focusable group operable from the keyboard (← → Articles in reading order, ↑ ↓ Parts, Escape steps out, + − zoom), with a polite live region announcing each focus; the canvas and the labels are hidden from assistive technology because the reading panel, the breadcrumb and the Outline carry everything in real text. Without WebGL 2, or if the 3D module cannot load, the Outline opens with a message (both tested). Reduced motion: no timed beats; each beat is a button.
- **Known gaps:** the Atlas canvas itself is pointer-only (keyboard users use search, the Article buttons and the outline); on phones the map captures touch gestures, so the page scrolls from outside it; interactive targets meet 24 px everywhere (tested) but several secondary chips are 40 px, below the project’s 44 px primary-target rule.

## Verification (5 October 2026)

`npm run e2e` against the production build with the production CSP, desktop Chrome and a 360 px phone: **155 passed, 19 skipped**, re-run on 7 October 2026 after the Nyayam prototype was added. The skips are by design: the content checks run once (desktop), the phone-only layout check skips on desktop, and the lab map's hover check skips at 360 px, where phones get a list. The prototype's checks are listed in its own section above; the shared checks below now cover its ten pages as well as the lab's. They check: no CSP violation, no console error and no request to any other origin on every page (now including `#/relief` and `#/atlas-lab`); axe (WCAG 2.1 A/AA, serious and critical) clean on every page; one `h1` and the status stamp on every page; no horizontal overflow at 1440, 1024, 768, 375, 360 and 320 px; Plain Sight’s unfold keeps every word; Route’s written route carries its citations; Layers’ text changes with the date; the Atlas outline lists all 26 Parts and shows an Article’s text; the Atlas falls back to Canvas 2D when the GPU module is blocked; reduced motion disables timed motion; no interactive control is under 24 px. For the Relief: selecting Article 32 raises it and exactly the four Articles connected to it (32A, 35, 139, 226) and the panel quotes its text; the space works from the keyboard (Part I → Article 1 → Article 2 → Escape → Escape); search raises exactly as many Articles as it reports; the History lens shows an Act’s Articles and follows the year; it falls back to the Outline without WebGL and when the 3D module is blocked; under reduced motion the beats are steps, not timers; switching to the Outline and back re-opens the space on the same focus (this test was seen to fail on the earlier code). For Layers:
- the date plane decides what is in force, and a key date moves it (summary and scene state checked);
- a provision opens as a core with every version verbatim and the automatic comparison (r. 4(7) loses “endeavour on a best effort basis to”);
- search for “dark patterns” moves the date to 1 January 2027 and opens r. 4(15), and “Article 21” links to the Relief;
- the Rules displace the Act’s figure, which applies again on 20 July 2020;
- keyboard operation, including the slider’s calendar steps;
- the Elevation fallback without WebGL and when the module is blocked;
- reduced motion;
- the plane lands exactly on a key date (it used to stop up to 0.6 day short);
- a date after today is labelled as scheduled;
- the P-3 study: *Held apart* draws 18 footprints on 5 October 2026 and none before the amendment was made or once it is in force; its card reads the text in force first and keeps the 2027 text folded until opened; the switch changes the scene, the card and the Elevation.

For the Complaint Clock:
- the question is answered for today (day 35), and moving today a month changes the answer, the table's states and the gates (the passed one lies down);
- keyboard: key moments, Enter to open the period that matters, Escape, Shift for a week; the eased jump lands exactly on the day;
- search in everyday words (“reply”, “lab”) moves today and opens the source; a query outside the procedure says so;
- entering real dates moves every dependent deadline; a date the procedure cannot use stays visible, marked invalid, with the range that would work;
- selecting a period in the space opens its card;
- rapid interaction leaves one consistent state and no errors;
- the Plan fallback without WebGL and when the 3D module is blocked;
- reduced motion: today and the camera jump.

The homepage hover check (guarding the fix below) waits for the fonts, then checks that hovering shows one concept at a time and moves nothing.

## Performance (measured, `measurements.json`)

Google Chrome 153 via Playwright, headless, on this Windows laptop (NVIDIA RTX 4060 Laptop GPU); “6×” is Chrome’s CPU throttling (the project’s low-end proxy, UX report §5). Frame intervals were recorded with `requestAnimationFrame` during each concept’s own motion; the headless display refreshes at about 240 Hz, so a 4.2 ms median means no dropped frames. Re-measured on 5 October 2026 with the 1 May 2024 Constitution data. `measure.mjs` takes **one run** per figure, and runs differ noticeably — the *Earlier run* column is the first measurement of the same concept code (earlier on 5 October, before Atlas II was added), so the spread is visible. **No real low-end Android phone has been tested yet** (ADR-0013 requires it before any production use). Atlas II is measured separately, with 5 runs per figure (above).

| Interaction | 1×: median / 95th / worst frame | 6×: median / 95th / worst | Frames over 50 ms at 6× | Earlier run, 6× worst (over 50 ms) |
|---|---|---|---|---|
| Plain Sight unfold (FLIP + Web Animations, ~200 words) | 4.2 / 4.3 / 17 ms | 8.4 / 17 / 187 ms | 1 | 221 ms (1) |
| *Same, with GSAP Flip (first version)* | *4.2 / 8.3 / 216 ms* | *— / — / 2,258 ms* | *the whole unfold* | |
| Situation Map re-centre (Motion springs) | 4.2 / 17 / 38 ms | 8.3 / 42 / 179 ms | 4 | 92 ms (6) |
| Route line drawing (Motion `pathLength`) | 4.2 / 4.3 / 21 ms | 4.2 / 29 / 96 ms | 2 | 379 ms (4) |
| *Complaint Clock playing, first version (GSAP → React → SVG; deleted, see the Clock section)* | *4.2 / 4.3 / 150 ms* | *8.2 / 25 / 142 ms* | *8* | *129 ms (19)* |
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

**Bundles** (brotli): the lab shell 64 KB + React 35 KB + CSS 7.5 KB; each concept 4–9 KB, except Layers (20 KB, with its verbatim texts) and the Clock (15 KB), each with a 6 KB 3D scene module; GSAP 24 KB (only for the Atlas; Draggable is no longer bundled since the Clock rebuild); the three.js WebGPU build 234 KB (Atlas only); three.js core with the WebGL renderer 151 KB (Atlas II’s space, Layers and the Clock; loaded only when their 3D view opens); the Constitution data 96 KB (both Atlases). React Three Fiber (48 KB) and OGL (13 KB) are loaded only inside the technology lab. None of this is the citizen app, whose 90 KB initial budget (DEC-048) is untouched: the research is a separate build.

**What production would need:** pre-load Motion’s animation features before the first line-draw; measure every concept on a real low-end Android phone; keep any three.js chunk out of the citizen routes’ initial bundle; for Atlas II, a lighter phone mode.

## Homepage hover regression (found and fixed, 6 October 2026)

The showroom’s research-map hover felt abrupt. The hover code had not changed. The regression came from a container query added at the end of the Atlas II pass: at 1280 and 1366 px, the two most common laptop widths, it replaced the animated map with a static list whose hover had no transition. Measured against a build of the earlier commit (`4aef784`) with `scripts/probe-hover.mjs`, which records each frame’s dot sizes and group opacities while a real pointer moves:
- **The map:** its labels now scale with its own width (container units), so the map holds its proportions down to a 32rem column; only phones get the list.
- **Hover intent:** clearing waits 140 ms, so moving out and back in no longer flickers (35 flickers → 0).
- **Local state:** hover state lives in the map, so a hover no longer re-renders the whole showroom (112 DOM mutations → 28 per in-and-out sequence).
- **Transitions:** on `scale` and `opacity` with the lab’s standard ease.
- **The cost of a shadow:** the first new version gave the hovered label a large blurred shadow; animating it cost a 50–67 ms frame, so it became a crisp 1 px ring (worst frame 17 ms).

## Screenshots

Real captures of the production build (Chrome, production CSP), regenerated with `node scripts/screenshots.mjs review`:

- `screenshots/desktop-1440/` and `screenshots/mobile-375/`: 46 states each. The Nyayam prototype (`nyayam-*`):
  - the home page;
  - Article 19 read, with its meaning, structure (a ground chosen), connections, history in 1950, situations, and a question answered;
  - Article 21's sentence parts;
  - Article 358, which has no record;
  - the index, the atlas opened on Article 19, and the situation page.

  Then the lab: the showroom and its exhibits (now at `#/lab`); Plain Sight printed and unfolded; the Situation Map at start and re-centred on *File a complaint*; Route (District, in time) and Route (State, not sure); the Clock today (`clock-today`, day 35), a month on (`clock`), in the appeal period (`clock-appeal`), after searching “reply” (`clock-inspect`), with a laboratory test (`clock-lab`), the whole procedure (`clock-whole`) and the Plan (`clock-plan`); Layers today (`layers`), on 1 January 2027 (`layers-2027`), with r. 4(7) inspected (`layers-core`), after searching “dark patterns” (`layers-search`), the value limits (`layers-value`) and the Elevation (`layers-elevation`); the Atlas, Article 32 and the outline; the Relief focused on Article 32 (`relief`), the whole Constitution (`relief-whole`), Article 21 (`relief-article-21`), Part XVIII (`relief-part`), search for “emergency” (`relief-search`), the History lens with the Forty-second Amendment selected (`relief-history`) and the Outline (`relief-outline`); the technology lab after a run (`atlas-lab`) and its measured comparison (`atlas-lab-findings`).
- `public/previews/`: one 1440 × 900 preview per concept, used by the showroom.
- `screenshots/compare/`: the first Clock (`clock-before-*`, `clock-appeal-before-*`), captured from the previous commit, for comparison with the rebuilt one; and the Relief's Article panel beside the Article Explorer (`article-21-relief-panel-vs-explorer.jpg`, `article-relief-32-vs-explorer-19.jpg`).
- `screenshots/p3/`: the P-3 study. Both treatments in six states at 1440 and 375 px, and side-by-side sheets in colour and greyscale (`sheet-*`), regenerated with `node scripts/p3-study.mjs && python scripts/p3-sheets.py`.

## Licences of research-only dependencies

| Dependency | Licence |
|---|---|
| three 0.186.1 | MIT |
| @react-three/fiber 9.8.1 (technology lab only) | MIT |
| ogl 1.0.11 (technology lab only) | The Unlicense |
| gsap 3.15.0 (the first Atlas’s camera sweep; Draggable is no longer used since the Clock rebuild) | GSAP Standard “no charge” licence (not an OSI licence; recorded per ADR-0013 req. 6) |
| motion 14.0.0, react 19.3.0 | MIT |
| Anek Latin (Ek Type) via `@fontsource-variable/anek-latin` | SIL OFL 1.1 — Copyright 2021 The Anek Project Authors |
| Newsreader (Production Type) via `@fontsource-variable/newsreader` | SIL OFL 1.1 — Copyright 2020 The Newsreader Project Authors |

Fonts are bundled and served from the lab’s own origin; there are no remote assets.
