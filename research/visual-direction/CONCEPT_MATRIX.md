# Nyayam visual research — concept matrix

| | |
|---|---|
| Status | **Concept — not approved.** Internal visual design research on the local branch `research/nyayam-visual-direction`. Not part of the production application, not merged, not pushed. |
| Governance | DEC-056 and ADR-0013 are `PENDING TEAM CONFIRMATION`; DEC-044 is still `APPROVED`. This research does not change that. It follows ADR-0013 requirement 9 (the review-lab conditions) voluntarily, on the direction of Swastik Singh (WS2 lead), before the team has confirmed the ADR. Nothing here is evidence of approval. |
| Data | Fixture and research data only: verbatim text from the registered consumer sources (`content/sources/`, verification **PENDING**), the draft slice journey (FIRST_VERTICAL_SLICE §4, everything **[VERIFY]**), the five W03-10 validation fixtures, and an official copy of the Constitution of India (Legislative Department, *As on 1st May, 2024*, amendments up to the 106th Amendment Act, 2023) used as a **research fixture** — not a registered Nyayam source. |
| Written | 5 October 2026, before any code |

## The question

The brief's north star is **make Indian law easy to understand**. Each concept below takes one real comprehension problem — the kind a citizen actually meets — and asks what interface makes it *understood*, not merely displayed. Technology is chosen per problem, starting from the simplest that works.

## Matrix

| | **Plain Sight** | **Situation Map** | **Route** | **Complaint Clock** | **Layers** | **Atlas** |
|---|---|---|---|---|---|---|
| **Territory** | 1 Interactive legal editorial | 2 Spatial legal knowledge (one situation) | 3 Guided discovery | 4 Explanatory motion | 5 Advanced visualization (time × authority) | 5 Immersive / advanced (whole body of law) — **future, north-star** |
| **Comprehension problem** | "Am I a *consumer* in law?" CPA 2019 s. 2(7) is one 140-word sentence that hides a rule, an inclusion, an exclusion, an exception to the exclusion and a clarification. Nobody can see that structure by reading it once. | "My product is defective and the seller refuses a refund — what are my rights, what must I do, who decides, with which documents, by when, and which law says so?" The pieces exist; their *relationships* are invisible. | "Where do I file, and am I still in time?" A branching rule: value paid (Jurisdiction Rules 2021 r. 3–5), place (s. 34(2)), time since the cause of action (s. 69). | "What happens after I file, who acts when, and what if someone doesn't?" Statutory clocks overlap: 21 days to decide admissibility (else *deemed admitted*), 21 days to send the complaint, 30 + 15 days for the reply, 45 days for a lab test, 3 or 5 months to decide, 45 days to appeal. | "Which version of the rule applies on this date?" The Act (2019) says one crore; Rules (2021) say fifty lakh; an amendment (2026) rewrites a platform duty from 1 Jan 2027. Citizens read an outdated number and act on it. | "How is the Constitution organised, and how do its Articles connect?" 26 Parts, ~500 Articles, references that cross the whole document. A list hides the shape. |
| **Interaction model** | Read the provision as printed → *Unfold* it: the same words move into their logical structure → open plain-language margin notes → *Try it*: pick an example purchase and watch which clause decides it. | Radial focus + context: the selected object sits at the centre, related objects arrange around it with labelled relations ("decided by", "requires", "within", "says so"). Select anything to re-centre. Filter by kind. | One question at a time (native controls). Beside it, a transit-style route map draws your line station by station; every station names the rule that decided it. Change an earlier answer and the line re-routes. | A scrubbable timeline with lanes (you, District Commission, opposite party, laboratory). Drag *Day N*; running clocks, whose turn it is and "what if they don't" update. Toggle "needs a lab test" and the timeline restructures. | An exploded stack of transparent sheets — the Act, the Rules, the amendments — with a date dial. Move the date and sheets switch on or off; collapse the stack to read the operative text, each phrase tagged with the instrument it comes from. | A cartographic field: Parts as territories in reading order, Articles as points, textual references as arcs. Semantic zoom (Parts → groups → Articles). Search, select, read the verbatim text, follow "refers to / referred by". |
| **Visual metaphor** | An annotated edition: printed text, a reader's structure brackets, margin notes. | A constellation that re-centres on what you are looking at. | A transit map: lines, stations, interchanges, a terminus. | A stage clock with lanes, like a shared calendar of obligations. | Transparent overlays on a light table — the way lawyers consolidate amended text. | A printed atlas: light paper, tinted territories, fine routes. |
| **Technology candidate** | HTML/CSS typography + SVG brackets + **GSAP Flip** for the unfold | **SVG** + **Motion** (Framer Motion) layout and path animation | **SVG** + **Motion** (`pathLength`, layout) | **GSAP** timeline + **Draggable** (scrub, reverse) + SVG | **CSS 3D transforms** (real DOM text) + **GSAP** for the explode and the date transitions; WebGL considered and rejected | **three.js** `WebGPURenderer` (WebGPU, automatic WebGL 2 fallback) with instanced points and line segments + a DOM label layer; **Canvas 2D** fallback; DOM outline equivalent |
| **Why that technology** | The content is text; it must stay real text (selectable, translatable, screen-readable). Flip is the cleanest way to move the *same* words to new positions so the eye follows them. | ~40 objects: SVG keeps every node a real element with a name; layout animation explains the re-centring. WebGL would add nothing at this size. | The route is a handful of paths; `pathLength` drawing makes "your line" grow with each answer — motion as the explanation of a branch. | This is exactly the case DEC-042 reserves GSAP for: one scrubbable, reversible, multi-element timeline. Motion's springs are the wrong tool for time scrubbing. | The material is legal text. CSS 3D keeps every word as DOM text while giving true depth for the exploded view. A WebGL version would bake text into textures (worse legibility, no semantics). Choosing CSS 3D here is the research finding. | ~500 points + ~300 arcs today, tens of thousands when Acts are added; smooth zoom and hover on a phone. SVG/DOM degrade past a few thousand elements; GPU instancing does not. WebGPU where available, WebGL 2 otherwise, Canvas 2D last. Text stays in the DOM. |
| **Scalability** | Any provision with structured clauses: the clause tree is data (role per clause), so the same reader works for every definition in every Act. | Generated from knowledge objects and relations (KNOWLEDGE_MODEL); works for any situation, any number of objects (with level-of-detail rings). | Decision models are data (questions, conditions, outcomes); the map grammar is generic. 1,000 situations = 1,000 small route models, not 1,000 screens. | Clocks and lanes are data (Timeline objects with anchors); the same component renders any procedure. | Any instrument with `amended_by` / validity windows (KNOWLEDGE_MODEL `SourceVersion`). | Built for scale: the renderer is data-agnostic (Constitution now; Acts, Rules and cases later). A synthetic load test measures headroom. |
| **Accessibility equivalent** | It *is* DOM text. Unfold is a re-layout of the same text; the structure is also given as headings and a list; margin notes are real text. Reduced motion: instant re-layout. | A grouped list of relations ("Decided by: District Commission …") for the selected object, with links; keyboard selection; the SVG is decorative. | The questions are native form controls; the route is also a written list ("Because you said … → … (r. 3)"). | The same content as an ordered list of events with day numbers; Next/Previous step-through; reduced motion jumps. | "Read as text": the operative text and a table of instruments with their dates; the 3D view is supplementary. | An "Outline" view (Parts → Articles, searchable, with refers-to lists) available at all times, and used automatically when no GPU path or reduced motion. |
| **Biggest risk** | Becomes "a nice article". | Graph hairball at scale. | Feels like a form wizard. | Implies cases finish on time. The Act says "ordinarily" and "endeavour". | Gimmicky 3D. | Spectacle; abstract dots with no meaning. |
| **How the risk is handled** | The unfold and *Try it* are the product, not the prose. | Focus + context: only one neighbourhood is in full detail. | The map shows the *whole* network faintly, so you see the roads you did not take. | Every clock says what the Act actually says ("ordinarily", "endeavour shall be made"). | 3D only as an exploded view you can flatten; the composite text is always one tap away. | Meaningful layout (reading order, Parts), labels from semantic zoom, real text on select, outline always available. |

## What is not attempted

- No legal conclusion about anyone's case. Illustrations are labelled.
- No new legal claims: every legal statement is a verbatim passage with its source, or a draft plain-language paraphrase marked as unreviewed.
- No 3D, particles or shaders as decoration. No autoplay, no scroll-jacking, no entrance animation that hides content.
- No change to backend, API, database, production routes, the W03-10 branch or `frontend/`.

---

# Atlas II — *The Constitution in Relief* (second-generation, immersive)

Written 5 October 2026, before implementation. **Concept — not approved.** Future scope (approved report §29); research only. Data: the Constitution of India *As on 1st May, 2024* (research fixture; see README).

## The question

Not “can the Constitution be 3D?” but **“what can spatial depth make clear that the 2D Atlas cannot?”** The 2D Atlas shows *where* things are, but it can only show *what connects* by colouring tiny, scattered dots: relationships and location compete for the same two dimensions. Depth gives the third dimension one job at a time, while the ground keeps location fixed.

## What each spatial property means

| Property | Meaning | Supported by the data |
|---|---|---|
| **Position on the ground** (footprint) | *Where an Article lives*: Parts are territories laid out in reading order like a page (Part I top-left … Part XXII bottom-right); inside a Part, Articles run in reading order, and each group (the Constitution’s own sub-headings and Chapters) starts a new row. Location never changes in any mode. | Part, group and order of every Article |
| **Territory size and tint** | How many Articles a Part holds; which family of the Constitution it belongs to (rights and duties; the Union; States and local government; relations and finance; services and elections; special provisions; amendment and other). | Article counts; Part titles |
| **Block height** (the Article itself) | *How much the Article says*: height grows with the length of its text. Omitted Articles are empty footprints. | Extracted text; omitted markers |
| **Elevation, Connections lens** | *Relevance to what you are looking at*: the focused Article highest; Articles it mentions or that mention it next; its structural neighbours a little; everything else stays on the ground. A plumb line and a shadow tie every raised Article to its home. | 300 textual references; reading order; groups |
| **Elevation, History lens** | *Time*: each amendment footnote becomes a ring above its Article at the height of its year (1950 at the ground, 2024 at the top). A year plane can be moved. | 72 Amendment Acts named in footnotes, with years (mapping footnote → Article is approximate) |
| **Perspective** | Focus + context: what you focus on is near and large; the rest of the Constitution stays visible towards the horizon, so you never lose the whole. | — |
| **Arc height** (overview only) | How far a reference reaches across the document: a mention between neighbours is a low arc; Article 359 reaching back to Articles 20 and 21 is a high one. | Reading-order distance |

Depth is *not* used for decoration: no spinning, no floating objects, no particles, no glow, no parallax.

## Interaction model

1. **Whole Constitution** — angled overview of all 26 territories, labelled. One sentence explains the reading: “Each block is an Article; its height shows how long it is.” Three ways in: a Part, an Article, or search.
2. **Enter a Part** — select a territory (or a Part in the list): it rises a step; the rest of the Constitution recedes but stays in view; Article numbers appear; the panel lists the Part’s groups and Articles.
3. **Focus an Article** — select a block: it rises above its Part; every Article it mentions, or that mentions it, rises wherever it lives (another Part, the far end of the Constitution), each with a plumb line home; its neighbours in reading order lift slightly. The camera frames the whole raised neighbourhood. The transition plays as three short, captioned beats — *Part → Article → connections* — so the hierarchy is shown, not told.
4. **Understand** — the panel continues the exploration in DOM text: *Where it is* → *What it says* (the verbatim text, split into clauses, provisos and explanations) → *In plain language* (honestly empty: only reviewed content may appear there) → *What it connects to* (each a “go” that re-focuses the space) → *History* (its amendment notes; “other Articles changed by the same Act”).
5. **Travel** — move along relationships or to the previous/next Article; the space re-forms around each new focus. Breadcrumb and Escape step back out: Article → Part → Constitution.
6. **Search as a spatial entry** — typing raises every matching Article in place (number, heading or text), with a count on each Part, so you *see* where a word lives across the Constitution before choosing one.
7. **Look from above / at an angle** — one control: from above answers “where?”, angled answers “what rises?”. Drag moves across the ground; wheel or pinch zooms. No free-orbit developer controls.
8. **History lens** — blocks flatten to tiles; amendment rings rise by year; choose an Amendment Act to see every Article it touched, or move the year plane to watch the Constitution’s history accumulate.

**Without the space:** the Outline (Parts → groups → Articles) with the same search and the same Article panel is a complete, first-class mode; it is automatic when WebGL is unavailable. The space itself is keyboard-operable (arrow keys move through Articles in reading order, Enter focuses, Escape steps out) and announces each focus in a live region. Reduced motion: every state is reached instantly, and the three beats become a step-through.

## Technology

- **Initial belief: three.js core with `WebGLRenderer`, driven imperatively from a small scene controller, with GSAP for the beat timeline.** Reasons: the most mature path for instancing, shadows and ray-picking on instanced meshes; WebGL 2 is on effectively every phone, while WebGPU on Android is not yet universal; the visual needs (soft shadows that anchor raised blocks to the ground, fog for depth) are first-class in the WebGL renderer; the scene is a state machine, so React reconciliation adds little.
- **Worth testing, on one identical micro-scene** (≈500 instanced blocks, 300 arcs, one scripted focus transition): three.js `WebGPURenderer` (the first Atlas used it — bigger bundle, node-material compile cost, but a future-proof path); React Three Fiber (declarative integration with React state — at what cost in bundle and frame time?); OGL (tiny, but no shadows or picking out of the box — is the saving worth the extra code?). Measured: chunk size, time to first frame, frame times during the transition at 1× and 6× CPU, JS heap, and lines of code.
- The decision for Atlas II follows the measurements; the comparison lives at `#/atlas-lab`.

## Outcome (after building, 5 October 2026)

Still **Concept — not approved**. Built at `#/relief`; the technology comparison is at `#/atlas-lab`. Measurements are in the README.

**Technology: the initial belief held, with one change.** three.js `WebGLRenderer`, imperative. On the identical micro-scene all four candidates drew at the same median frame rate; WebGL reached the first frame quickly and gives shadows, fog and instanced picking without extra code. Rejected: `WebGPURenderer` (about 80 KB more, the slowest first frame, a 75 ms stall in its first transition, most likely node materials compiling — kept for the 50,000-point scale the first Atlas measured); React Three Fiber (about 47 KB more and a slower first frame, for a scene that is a small state machine); OGL (twelve times smaller and fastest to start, but lighting, fog and instancing had to be hand-written, and shadows and picking do not exist). The change: **GSAP was not needed.** Every value in the space approaches its target with frame-rate-independent easing, and the three beats are three states on short timers, which also makes each beat a reachable step for reduced motion.

**Built as planned:** the whole Constitution as 26 territories in reading order; Articles as blocks whose height is text length; enter a Part; focus an Article in three captioned beats with plumb lines, footprints, shadows and drawn-in connection tubes; the camera framing the whole raised neighbourhood; the reading panel (*Where it is*, *What it says* verbatim and split into clauses, an honestly empty *In plain language*, *What it connects to*, *History*); search raising matches in place with a count per Part; the History lens with rings by year, stems, a year plane and a ruler, an Act selector and “every Article this Act changed”; *At an angle* / *From above*; drag, wheel and pinch; the Outline as a full mode and as the automatic fallback.

**Different from the plan:** the keyboard model is simpler than written — ← and → focus the previous or next Article in reading order, ↑ and ↓ move between Parts, Escape steps out, + and − zoom (there is no separate “Enter focuses” step). Travel along relationships happens from the panel (each connection and each neighbour is a button) and re-forms the space around the new focus.

**Mobile strategy, as built:** the territory map reflows like text — Parts wrap within a narrower world (52 units instead of 118), so the whole Constitution fills a portrait screen; shadows off and pixel ratio capped at 1.5; the reading panel moves below the space; captions shrink to the current beat; zoom buttons move to the side; pinch zooms. Decided once when the page opens (rotating the phone does not re-flow).

**Does spatial depth make the Constitution easier to understand?** Partly — for *where* and *what connects*, not for *what it says*. Judged by building and reviewing it, not by testing with citizens (not done):

- **Where depth helped.** Raising connected Articles in place shows a relationship and its location at once: focus Article 21 and the only Article that mentions it by number rises at the far end of the Constitution — Article 359, in Emergency Provisions. The 2D Atlas could show that only by colouring two dots far apart. Search that raises matches shows how a word is distributed across Parts before you pick one. In the History lens, columns of rings make plain which Parts were amended most.
- **Where it did not.** Understanding the text happens in the DOM panel; the space adds nothing to reading a clause. Heights are hard to compare in perspective, so “height = length” is a weak signal. Textual references are sparse (300 for 471 Articles), so many Articles show “no connections” — the relief is most informative for well-connected Articles such as 32, 356 or 368. Individual amendment rings are hard to read; the Act list is better for specifics. On a phone, the whole-Constitution view is small and the Outline is often faster.
- **So:** depth earns its place as a navigation and overview layer — relationships and distribution, with location kept fixed — and must stay paired with real text. Whether citizens find it clearer than the Outline is an open question for usability testing.

**What production would need:** usability testing with citizens against the Outline alone; a real low-end Android phone (not available here — only Chrome's 6× CPU throttling was used); a phone-specific detail level (OGL or fewer draw calls); reviewed plain-language content before that section can be filled; a registered, verified Constitution source instead of this research fixture.

---

# Layers, rebuilt — *temporal legal strata*

Written 6 October 2026. **Concept — not approved.** The first Layers (tilted CSS-3D sheets beside a reading panel) was deleted: it was a card layout with depth added. This is the plan it was rebuilt from, then what came out.

## The question and why a spatial model

*Which version of this rule applies on this date?* The relations involved are spatial by nature:
- a version **begins and ends**, so it occupies an interval;
- an amendment **acts on specific provisions at a specific moment**, so it is a line through some of them;
- subordinate legislation **stands in front of** the provision it is made under, so it has depth.

A card list states these relations; a section shows them all at once.

## Spatial model

| Property | Meaning | Data |
|---|---|---|
| X | The provision, grouped by rule; one continuous face per rule | 25 provisions of the E-Commerce Rules 2020 (rules 3–7); three Commissions for value limits |
| Y (up) | Time: a version is a block from its first to its last day in force; a hairline every 1 January | Dates in each instrument’s own text |
| Z | Hierarchy: the Act behind, the instrument that applies in front | Preambles (s. 101), provisos (“in pursuance of proviso to sub-section (1) of section 34”) |
| The date plane | What it cuts is in force; below is history; above is not yet | The chosen date |
| Seams | Exactly the provisions an instrument changes, at the date it takes effect | Substituted, inserted, corrected, prescribed |
| Materials | Legal states (in force, replaced, waiting, not yet made, displaced, not recorded) | Status at the date |

Alternatives considered:
- **Z as chronology** (time running into the screen, a corridor). It reads as a road, not as layers, and hides the earlier record behind the later one.
- **Time as a horizontal Gantt.** It loses the geological intuition that the present is the surface and history lies beneath.
- **Non-linear time to spread the eventful periods.** Rejected: the long, unchanged stretch from 2020 to 2026 is itself information.

## Outcome

Built as planned, with these choices made by building and looking:
- **Continuous faces per rule.** Separate pillars read as a 3D bar chart; one face per rule makes the 2020 text a single layer, the 2027 rewrite a band deposited on top, and new provisions voids that only fill in 2027.
- **A calm colour for the Rules as made**, so the instruments that change them (2021 blue, 2026 amber) carry the attention.
- **A long lens and framing by projection into measured safe areas**, so the question, controls and reading card never cover the strata.
- **Callouts with leader lines for the value topic.** Labels at the cut faces collided; the callouts also show the displaced Act figure, struck through.
- **Key dates as chapters** below the stage, as well as ticks on the axis (crowded events there keep their dots and buttons).
- **The seam flash.** Recolouring every affected stratum at once did not show the amendment as an event; one flash along its seam does.

Answer to the core question for this concept: **yes, the spatial model makes something clear that a page would not**, and in one view:
- **Scope of change:** on 1 January 2027 the 2026 amendment rewrites 10 of the 25 provisions, adds 7 new ones and a clause to one more, and leaves 7 untouched; the face changes colour along exactly that seam.
- **Duration:** the 2020 text of r. 4(7) stood for six and a half years before “endeavour on a best effort basis to” was removed.
- **Displacement:** the Rules’ fifty lakh rupees stands in front of the Act’s one crore, which is still printed.
- **A gap in the record:** the Act provisions the Rules stand on have no recorded commencement in the sources, and the hatching makes that visible.

The reading itself stays in DOM text. Not tested with citizens.

Measurements, limitations and the shared design language: README (*Layers*) and [SPATIAL_LANGUAGE.md](SPATIAL_LANGUAGE.md).

# Complaint Clock, rebuilt — *deadlines as a world*

Written 6 October 2026. **Concept — not approved.** The first Clock (a GSAP-driven day counter over SVG lane bars, with consequences in a panel below) was deleted: it was a project-management timeline. This is the plan it was rebuilt from, then what came out. It was also the test of whether the spatial language of the Relief and Layers generalises to a third subject without becoming the same scene in a new colour.

## The question and why a spatial model

*Where am I in the procedure, and which deadline matters now?* A complaint runs on overlapping clocks that start from different events (21 days from filing, 21 from admission, 30 + 15 and three months from receipt of notice, 30 and 45 days from the order). The relations involved are spatial:
- a period **starts at an event and runs out at a deadline**, so it has a length;
- **the time left** is a distance from where you stand;
- what the Act says happens at a deadline is **an edge with a character** (an outcome, an excuse for sufficient cause, a target, nothing);
- **who must act** separates the clocks.

## Spatial model

| Property | Meaning | Data |
|---|---|---|
| X | Time, to scale, running towards you | Days and calendar months from the dates in the procedure |
| Z | Who must act: you, the Commission, the opposite party, the laboratory | The actor named in each passage |
| Y (height of a gate) | What the Act says happens at the deadline | The passage's own words: deemed, proceeds, reasons, condonable, extendable, none |
| Today | A glass sheet standing across every lane; spent time behind it, running time ahead | The chosen date |
| Tethers | Which event starts which period; dashed when the event's date is assumed | The trigger of each period |
| Hatched floor | Time that exists only if something happens | Extensions, a late appeal, an order after the target |

Set aside before building (the brief ruled them out, and none gives depth a legal meaning):
- **a clock face**: it makes every period circular and hides that the clocks start from different events;
- **a timeline or Gantt chart with depth added**: depth would decorate, not mean anything;
- **reusing the Layers section**: the Clock's reader is inside the procedure, not outside a record, so the stance has to differ.

## Outcome

Built as planned, with these choices made by building and looking:
- **Strips and gates, not wedges.** Wedges for the time left read as boxes from a distance; flat strips with a gate at the end read as a road with a barrier.
- **Colour for the actor, form for the consequence.** "You" and today's blue were within 15° of hue in the first palette, and the Commission's ink was invisible on ink; the palette was recomputed with measured contrast.
- **The camera keeps today still.** In Layers the world stays still and the date plane moves; in the Clock the reader stands at today and the world slides under them. The same grammar (a movable present) with the opposite stance, because the question is different.
- **Labels by priority** (days left, then the gate now, then lanes, then other gates, events and months), placed in four candidate positions and never under the question, the controls or the card.
- **Wrong dates stay visible.** A receipt date before the complaint was sent is kept in the field, marked invalid, with the range that would work, instead of being silently ignored.

Answer to the core question for this concept: **yes, in *Follow today***. One view shows which deadline is next and how far away it is, who owes it, what happens if it is missed, and which assumed dates it depends on. *Whole procedure* is weaker: from above at an angle it reads close to a Gantt chart. The Plan view is an honest flat equivalent.

Measurements, limitations and the shared design language: README (*Complaint Clock*) and [SPATIAL_LANGUAGE.md](SPATIAL_LANGUAGE.md).
