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
npm run e2e          # 17 checks × desktop and 360 px phone
node scripts/measure.mjs          # frame and load measurements → measurements.json
node scripts/screenshots.mjs review   # screenshots/desktop-1440 and screenshots/mobile-375
```

The concept matrix written before any code is in [CONCEPT_MATRIX.md](CONCEPT_MATRIX.md).

## The six concepts

| Concept | Territory | The comprehension problem | Technology | Why that technology |
|---|---|---|---|---|
| **Plain Sight** (`#/plain-sight`) | Interactive legal editorial | “Am I a consumer?” CPA 2019 s. 2(7) is one 140-word sentence hiding a rule, an inclusion, an exclusion, an exception and a clarification. | HTML/CSS typography; FLIP with the Web Animations API | The content is text and must stay real text. *Unfold* moves the provision’s own words into the shape of the rule; Explanation (a) travels up to sit under the exclusion it narrows. GSAP Flip was tried first and measured too slow for ~200 words (below). |
| **Situation Map** (`#/situation-map`) | Spatial legal knowledge | For “defective product, refund refused”: how rights, steps, authorities, documents, time limits and sources relate. | SVG + Motion (springs) | About 40 objects: every node stays a real, named button; animated re-centring shows what connects to what. WebGL would add nothing at this size. |
| **Route** (`#/route`) | Guided discovery | “Where do I file, and am I still in time?” Value paid (Jurisdiction Rules 2021 r. 3–5), place (s. 34(2)), time (s. 69). | SVG + Motion `pathLength`; native form controls | A handful of paths. Your line draws station by station; every road, including the ones not taken, stays visible. |
| **Complaint Clock** (`#/clock`) | Explanatory motion | “What happens after I file, who acts when, what if they don’t?” Overlapping statutory clocks (ss. 35–41). | GSAP (one tween drives the day) + GSAP Draggable + SVG | One scrubbable, reversible timeline across lanes: the case DEC-042 reserves GSAP for. React draws every state from the day, so the list and the picture cannot disagree. |
| **Layers** (`#/layers`) | Advanced visualization | “Which version of the rule applies on this date?” The Act (2019) says one crore; the Rules (2021) say fifty lakh; a 2026 amendment rewrites a platform duty from 1 January 2027. | CSS 3D transforms + GSAP | Legal text must stay text. CSS 3D gives real depth for the exploded stack while every word remains DOM text. A WebGL version would bake text into textures — rejected, and that is a finding. |
| **Constitution Atlas** (`#/atlas`) — *future scope, north-star* | Immersive / advanced visualization | “How is the Constitution organised, and how do its Articles connect?” 26 Parts, 506 Article entries (35 omitted, 471 in force), 300 textual references. | three.js `WebGPURenderer` (WebGPU, automatic WebGL 2 fallback); Canvas 2D fallback; DOM labels and reading panel | Hundreds of points and arcs today, tens of thousands when Acts are added, with smooth zoom on a phone. Measured below: the GPU path stays smooth at 50,000 points where Canvas 2D collapses. Text never goes into the canvas. |

The five W03-10 life events appear only as validation fixtures (the Situation Map uses LE-CONS-0001). The showroom’s *One product, three doors* section shows how the concepts scale past five situations: every concept is generated from knowledge-model data, not from per-situation screens.

## Data and provenance

| Data | Source | State |
|---|---|---|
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

- **Text stays text.** Every concept’s meaning is in the DOM: Plain Sight *is* text; the Situation Map’s side panel reads every relation as a sentence; Route writes the route out with citations; the Clock has the full procedure as an ordered list; Layers has “read as text” and a table of instruments; the Atlas has a full outline and a reading panel.
- **Native controls** for every choice (radio groups, checkboxes, range inputs); visible focus; skip link; one `h1` per page.
- **Reduced motion** (device setting or the lab’s toggle): every transition becomes instant; *Play the procedure* and the Atlas sweep are disabled; nothing autoplays anywhere.
- **Atlas fallback ladder:** WebGPU → WebGL 2 (three.js picks automatically) → Canvas 2D (if the GPU module fails to load or start) → the outline (always available). Tested by blocking the three.js chunk.
- **Known gaps:** the Atlas canvas itself is pointer-only (keyboard users use search, the Article buttons and the outline); on phones the map captures touch gestures, so the page scrolls from outside it; interactive targets meet 24 px everywhere (tested) but several secondary chips are 40 px, below the project’s 44 px primary-target rule.

## Verification (5 October 2026)

`npm run e2e` against the production build with the production CSP, desktop Chrome and a 360 px phone: **34 / 34 passed**. They check: no CSP violation, no console error and no request to any other origin on every page; axe (WCAG 2.1 A/AA, serious and critical) clean on every page; one `h1` and the status stamp on every page; no horizontal overflow at 1440, 1024, 768, 375, 360 and 320 px; Plain Sight’s unfold keeps every word; Route’s written route carries its citations; the Clock’s day is keyboard-settable and its list is complete; Layers’ text changes with the date; the Atlas outline lists all 26 Parts and shows an Article’s text; the Atlas falls back to Canvas 2D when the GPU module is blocked; reduced motion disables timed motion; no interactive control is under 24 px.

## Performance (measured, `measurements.json`)

Google Chrome 153 via Playwright, headless, on this Windows laptop; “6×” is Chrome’s CPU throttling (the project’s low-end proxy, UX report §5). Frame intervals were recorded with `requestAnimationFrame` during each concept’s own motion; the headless display refreshes at about 240 Hz, so a 4.2 ms median means no dropped frames. **No real low-end Android phone has been tested yet** (ADR-0013 requires it before any production use).

| Interaction | 1×: median / 95th / worst frame | 6×: median / 95th / worst | Frames over 50 ms at 6× |
|---|---|---|---|
| Plain Sight unfold (FLIP + Web Animations, ~200 words) | 4.2 / 4.3 / 29 ms | 12 / 25 / 221 ms | 1 |
| *Same, with GSAP Flip (first version)* | *4.2 / 8.3 / 216 ms* | *— / — / 2,258 ms* | *the whole unfold* |
| Situation Map re-centre (Motion springs) | 4.2 / 12.5 / 42 ms | 4.2 / 50 / 92 ms | 6 |
| Route line drawing (Motion `pathLength`) | 4.2 / 4.4 / 42 ms | 8.3 / 138 / 379 ms | 4 |
| Complaint Clock playing (GSAP → React → SVG) | 4.2 / 4.4 / 17 ms | 8.4 / 71 / 129 ms | 19 |
| Layers flatten (GSAP, CSS 3D) | 4.2 / 4.4 / 21 ms | 4.2 / 12 / 104 ms | 1 |

**Atlas, a 3-second camera sweep:**

| Renderer | Points / arcs | 1×: median / 95th / worst | 6×: median / 95th / worst |
|---|---|---|---|
| WebGPU (three.js) | 503 / 294 | 4.2 / 4.3 / 8.5 ms | 8.4 / 58 / 104 ms |
| WebGPU (three.js) | 10,503 / 5,294 | 4.2 / 4.3 / 12.5 ms | 8.3 / 67 / 117 ms |
| WebGPU (three.js) | 50,503 / 25,294 | 4.2 / 4.3 / 21 ms | 8.4 / 83 / 121 ms |
| Canvas 2D | 503 / 294 | 4.2 / 4.3 / 21 ms | 8.4 / 83 / 125 ms |
| Canvas 2D | 10,503 / 5,294 | 4.2 / 8.6 / 121 ms | 8.6 / 71 / 121 ms |
| Canvas 2D | 50,503 / 25,294 | 8.2 / 50 / 1,933 ms | 42 / 346 / 392 ms |

The synthetic points are a load test, not law. An earlier version re-scaled all 50,000 instances on every zoom step (6×: 95th percentile 200 ms); putting the load-test points in their own static mesh fixed it.

**Load** (local server, no network throttling; time to the concept’s first useful content): 0.15 s for the showroom and 0.41–0.43 s per concept at 1×; 0.9–1.1 s at 6×. The Atlas is ready to interact in 0.93 s (1×) and 1.95 s (6×), including three.js and the Constitution data.

**Bundles** (brotli): the lab shell 62 KB + React 35 KB + CSS 7 KB; each concept 4–9 KB; GSAP 24 KB and Draggable 10 KB (only for the concepts that use them); three.js WebGPU build 228 KB and the Constitution data 96 KB (Atlas only). None of this is the citizen app, whose 90 KB initial budget (DEC-048) is untouched: the research is a separate build.

**What production would need:** draw the Clock’s lanes without a React render per frame; pre-load Motion’s animation features before the first line-draw; measure every concept on a real low-end Android phone; keep the Atlas’s three.js chunk out of any citizen route.

## Screenshots

Real captures of the production build (Chrome, production CSP), regenerated with `node scripts/screenshots.mjs review`:

- `screenshots/desktop-1440/` and `screenshots/mobile-375/`: 15 states each — the showroom and its exhibits; Plain Sight printed and unfolded; the Situation Map at start and re-centred on *File a complaint*; Route (District, in time) and Route (State, not sure); the Clock on day 80 with a lab test and on day 150; Layers today and on 1 January 2027; the Atlas, Article 32 and the outline.
- `public/previews/`: one 1440 × 900 preview per concept, used by the showroom.

## Licences of research-only dependencies

| Dependency | Licence |
|---|---|
| three 0.186.1 | MIT |
| gsap 3.15.0 (incl. Draggable) | GSAP Standard “no charge” licence (not an OSI licence; recorded per ADR-0013 req. 6) |
| motion 14.0.0, react 19.3.0 | MIT |
| Anek Latin (Ek Type) via `@fontsource-variable/anek-latin` | SIL OFL 1.1 — Copyright 2021 The Anek Project Authors |
| Newsreader (Production Type) via `@fontsource-variable/newsreader` | SIL OFL 1.1 — Copyright 2020 The Newsreader Project Authors |

Fonts are bundled and served from the lab’s own origin; there are no remote assets.
