# The Constitution, opened (`#/codex`): findings

**Concept, not approved. Research lab only.** This is the first advanced-first experiment (7–8 October 2026). It is
not part of the Nyayam prototype or the Phase 0 Explorer, and it does not touch the approved homepage.

## The question

> How is the Constitution put together, and how does one part of it reach another?

The aim is to understand the Constitution → a Part → an Article → a clause → its relationships through space, using
the real Constitution and its real cross-references.

## The concept

**The Constitution as an index drawer.** Every Article is a card, standing in reading order. Every Part is a section
of the drawer with a divider tab. Each card is as thick as its Article is long. On its face, the Article's lines
(heading, clauses, sub-clauses, provisos, explanations) are set as lines of type, each as long as its words.

The reader stands in front of the drawer at every scale. Each move of the camera is one of two things:

- **a change of scale:** a step closer or further;
- **a change of place:** a step along the drawer, in reading order.

Only a journey along a thread rises above the drawer, so the reader sees what lies between the two Articles.

| Scale | What happens | What it shows |
|---|---|---|
| Constitution | The closed drawer seen from above. The 337 threads arch over it. Hovering a Part lights its threads (blue: its words name; orange: named from). | How much of the Constitution each Part is. Which Parts reach which. |
| Part | The Part's cards spread apart and turn 108° towards the reader, like a fanned hand. Group names (the Constitution's own headings) stand over them. | Every Article in the Part, in order and in its group, with the left half of its face visible: line count, indentation, provisos. |
| Article | Its card turns square to the reader and comes forward out of the row. The row continues on the right, where its threads land. Clause markers stand in the card's margin. | Its build, line by line; where it lives (the gap it left); where its references go. |
| Clause | The camera closes on one line. The other lines step back. The words are in the panel. | That clause in its Article, and the threads that leave from those words. |
| Following a thread | The pulled card goes back. The camera rises and travels along the drawer to the Article named, which comes out. | How far the reference reaches, across which Parts. |

### Its column in the spatial language (`SPATIAL_LANGUAGE.md`, Part 2)

| | The Constitution, opened |
|---|---|
| Question | How is it put together, and how does one part reach another? |
| Metaphor | The document as an index drawer: a card per Article, a tab per Part |
| Where the reader stands | In front of the drawer, at every scale |
| Ground and light | Paper cards on a warm desk ground, lit from the reader's front left |
| Camera | Moves only closer or further, or along. It rises only to follow a thread. |
| Time | None (the drawer is the edition of 1 May 2024) |
| What colour means | Only what a thread says: blue *names*, orange *is named by*. Everything else is paper and ink. |
| What is solid | Articles (as cards). An omitted Article keeps its place as a thin, grey card. |
| Motion signature | A Part fanning open, a card pulled out, a journey along a thread |
| Flat view | The panel: every Part, Article, line and thread as text and buttons |

It differs from Relief, which treats the document as land seen from above and is silent on an Article's build. The
gimmick check: switch to the panel alone and ask what is lost. What is lost is the sizes and distances, seen at once:
- how much of the Constitution Part V is;
- that Article 358's words reach back over 431 entries (412 Articles in force) to Article 19;
- that Article 19 is one card with sixteen lines, and Article 21 a card with one.

## How it is built

The technology is three.js `WebGPURenderer`: WebGPU where the browser has it, otherwise its WebGL 2 backend (`?gl=webgl2`
forces it). Materials are written in TSL, so the same shader code runs on both backends.

- **Everything is placed on the GPU.** One float texture (506 × 2) holds each card's place, closed and opened. A handful
  of uniforms hold the state: which Part is open (two slots, so one Part closes as the next opens), which card is pulled
  and how far, and what the threads show. Cards (506), lines of type (2,609) and threads (337) are three instanced draws
  whose vertex shaders read that texture.
- **Transitions animate uniforms only.** No geometry is rebuilt and nothing is uploaded after the first frame. Threads
  stay attached to their words while cards move, because both are placed by the same rule.
- **`poseOf()` in `model.js`** is the same rule in JavaScript, used for picking, DOM labels and framing.
- **Lines of type** are drawn procedurally in the fragment shader: one bar per row, word gaps from a hash, the last row
  as long as its words. Far away, they blur to a grey of the same weight (`fwidth`) instead of shimmering.
- **Threads** are cubic ribbons computed per vertex. They have a constant width on screen and taper towards the Article
  named, which shows the reference's direction.
- **Rendering is on demand:** a frame is drawn only while something moves. Shaders are compiled before the first frame
  (`compileAsync`).
- **Words are DOM, never canvas.** Labels are projected each frame, written only when they change, and dropped by
  priority rather than overlapped. The panel is the keyboard navigator and the complete text equivalent; without WebGPU
  and WebGL 2 it works alone.

### Data (`scripts/build-codex-index.mjs`; checked by `e2e/codex.spec.js`)

The data comes from the research fixture (the edition of 1 May 2024). It is derived automatically, not legally verified.

- **The fixture's line breaks were wrong for this purpose.** It breaks a line only before "(", so:
  - 99 clauses printed inside amendment brackets run into the previous line;
  - 179 provisos and 41 explanations do the same;
  - so does the heading.

  Article 19's clause (2) was part of sub-clause (g). `src/concepts/codex/lines.js` re-splits the text. A test checks that
  every Article's lines hold exactly its words, with nothing lost or added.
- **Result:** 2,609 lines in 506 Articles (504 headings; 870 clauses, 750 sub-clauses, 178 provisos, 37 explanations;
  the rest running text).
- **References** use the same rule as `scripts/parse_coi.py`, applied per line. There are 337 line references, or 290
  pairs. The fixture's count of 300 includes 10 that sit in the Schedules text attached to Article 395. Every reference
  the fixture records is found on a line, and the test checks it.
- **How far references reach:** 129 of the 337 cross from one Part to another. The median reach is 5 Articles; the
  longest is 498.

## What changed after experiencing it

The first build put the reader at one end of the drawer, looking along it, like flipping through a card index.
Screenshots showed two problems with that:
- At the Part scale, the previous Part's closed cards filled the foreground.
- The reader's stance changed between scales: from the side for the Constitution, from the end for a Part.

It was rebuilt around one stance (in front of the drawer). The cards now turn towards the reader instead of the camera
turning to face them.

Other changes made after looking or measuring:
- **The opened cards turn 108°, not 90°.** Past square-on, each card's left half (where the clause markers and
  indentation are) lies in front of the next card.
- **The pulled card moves forward out of the row.** Rising straight up hid the threads to nearby Articles.
- **Threads have a constant width on screen.** In world units they ballooned near the camera.
- **Colour constants are built from linear RGB.** `vec3(THREE.Color)` silently evaluates to black.
- **The stage is sticky below the lab's own sticky bar,** measured rather than assumed. The bar was covering the
  stage's top.
- **An address now opens the right scale.** `?a=358` opened a line, because `Number(null)` is 0.

## Measurements

The measurements ran on the production build at 127.0.0.1:4380, in Chrome on this machine. Each number is the median
of 3 cold runs. "6×" is CPU throttling standing in for a slow phone. The scripts are in the session scratchpad
(`codexperf.mjs`, `codexprof.mjs`, `codextrace.mjs`) and are not part of the repo.

### Load and steady state

| | Desktop 1× | Desktop 6× | 360 px 1× | 360 px 6× |
|---|---|---|---|---|
| Renderer | WebGPU | WebGPU | WebGPU | WebGPU |
| Ready after the module loads (WebGPU / forced WebGL 2) | 340 / 168 ms | 788 / 481 ms | 340 ms | 671 / 708 ms |
| Of which, compiling every shader (WebGPU / WebGL 2) | 167 / 67 ms | 521 / 320 ms | 166 ms | 419 / 515 ms |
| Longest task while loading | 0 | 112 ms | 0 | 100 ms |
| JS heap | 11 MB | 13 MB | 13 MB | 13 MB |
| Frames drawn while nothing moves (1.5 s) | 0 | 0 | 0 | 0 |
| One pick (pointer over the drawer) | 0.14 ms | 0.27 ms | 0.13 ms | 0.31 ms |
| Dragging along Part V: worst / p95 frame | 4 / 4 ms | 13 / 8 ms | 8 / 6 ms | 8 / 8 ms |

**Bundles (gzip):**
- this page and the derived index: 32 KB;
- the scene: 9 KB;
- three.js WebGPU build: 195 KB, plus three.js core 100 KB (shared with the lab's other 3D concepts).

All of these load only on `#/codex`. The Constitution's text (722 KB uncompressed) loads in idle time once a Part is
open, or when an Article is.

### The moves a reader makes (after optimisation)

*Start* is the time from the click to the first frame that moves. *Moving* is the worst frame while the drawer moves.

| Move | Desktop 1×: start / moving | Desktop 6×: start / moving | 360 px 6×: start / moving |
|---|---|---|---|
| Open Part III | 33 / 8 ms | 133 / 33 ms | 132 / 13 ms |
| Pull out Article 19 | 24 / 13 ms | 89 / 63 ms* | 124 / 9 ms |
| Zoom to clause (2) | 13 / 4 ms | 67 / 8 ms | 58 / 8 ms |
| Back to the Article | 12 / 5 ms | 48 / 8 ms | 46 / 8 ms |
| Follow a thread, 19 → 358 (431 entries away) | 14 / 5 ms | 40 / 8 ms | 53 / 8 ms |
| Up to Part XVIII | 16 / 5 ms | 57 / 8 ms | 49 / 9 ms |
| Up to the Constitution | 14 / 5 ms | 57 / 17 ms | 43 / 8 ms |

The 95th-percentile frame is 4 ms at 1× and 4–8 ms at 6× for every move.

\* In this measurement the card is pulled about 60 ms after the Part opens. That is too soon for the idle-time text
prefetch, so the text is parsed in the middle of the move. After a reader's pause (3.5 s) the text is already loaded,
and that frame comes from laying out the new panel instead, before the move begins.

### WebGPU and WebGL 2 on the same build

In one matrix run (before the last two optimisations), every move's worst frame was within a few milliseconds on the
two backends. At 6× on desktop, opening a Part was 104 ms on WebGPU and 100 ms on WebGL 2; pulling a card was 59 ms
and 67 ms. At 1× every move was 4–25 ms on both. The GPU work in this scene is small: three instanced draws and a
few uniforms. Both backends start quickly; WebGL 2 compiles its shaders faster here. On this scene, WebGPU's advantage
does not show.

### Profile → cause → change → effect

| What was measured | Cause found (profile or trace) | Change | Effect (desktop 6×) |
|---|---|---|---|
| Opening a Part: a 125 ms frame; pulling a card: 71 ms | 148 ms of `getBoundingClientRect` self time. The label pass measured the stage every frame, forcing a whole-page layout right after the panel re-rendered. | Use the size the scene already holds (ResizeObserver) | 167 → 113 ms (single profile) |
| ~120 ms of React rendering in the first frames | The panel's new contents rendering in the same frame as the move begins | Render them as a React transition (time-sliced) | Part 125 → 104 ms; pull 71 → 33 ms |
| The remaining long frame | Layout, half of it text shaping, of rows far below the fold | `content-visibility: auto` on the panel's rows | Part 104 → 83 ms; pull 33 → 25 ms |
| ~20 ms layouts in the middle of moves | Trace: one long layout of the newly committed panel, plus small label-layer layouts (12 dirty objects) | CSS containment on the label layer and the panel; lines split once per card, not every frame | Little change: the long frame is the new panel's text, which has to be shaped once |
| A visible hitch in the first frames of every move | That one layout landing inside the motion | Commit and lay out the panel first, then start the move on the next frame | Worst frame *during motion* 8–33 ms; the cost became 40–133 ms of start latency at 6× (12–33 ms at 1×) |
| The first card pulled in a session | Parsing the full text (722 KB) during the pull | Prefetch it in idle time once a Part is open and the drawer has stopped | Moves the parse out of the move, given a reader's pause |

What could still be done:
- Render the panel's article text progressively, so the first rows are shaped first.
- Pre-shape the next likely panel during idle time.
- Measure on a real mid-range Android phone; 6× throttling is only a proxy.

## Critique

### What the space does that the panel alone cannot

- **Hierarchy you can see.** At the Part scale, the Part's own groups ("Right to Equality", "Right to Freedom", …)
  stand over runs of cards in order. Pulling a card out leaves a gap that says where it lives.
- **An Article's build, before reading it.** Article 21 is a card with one sentence. Article 22 has seven clauses,
  sub-clauses and a proviso. Article 19 has (1)(a)–(g), then clauses (2)–(6) limiting them. Article 395 is nearly empty
  (the Schedules are not its words).
- **References tied to their words.** A thread leaves the line that names the other Article; Article 358's heading
  line *names Article 19*. On the GPU it stays attached while the cards move.
- **Distance.** Following 358 to 19, the camera travels back over 431 entries. Hovering Part XVIII lights its threads
  reaching back into Part III.

### Where it falls short (as built today)

1. **The scene cannot be read on its own.** The card shows the shape of the text, not its words; the words are in the
   panel, which is deliberate (every word stays real DOM text). Whether people connect the lines on a card with the
   rows in the panel is untested. Hovering a panel row does not yet light its line on the card (an easy next step:
   the `focusLine` uniform already exists).
2. **The whole-scale threads are texture until you hover.** 337 arcs over the drawer show that the Constitution is
   densely cross-referenced, but not which Parts reach which; hovering does that. Card thickness (the share of
   words) is 1–2 px per card at this scale; the Parts' proportions are visible, single Articles are not.
3. **Most of an Article's threads leave the stage.** 38% cross Parts, so at the Article scale their far ends are
   pinned to the stage edges ("named by Article 305 →"). Only following one shows where it goes.
4. **Dense Articles drop clause markers.** Lines 11 px apart cannot all carry a label. The main clauses win; the
   panel lists everything.
5. **Big Parts are long rows.** Part V (107 Articles) and Part VI (90) need sliding along; no overview of a whole big
   Part exists yet (a strip map of the Part would be the next idea).
6. **On a phone the lab's own chrome leaves the stage under half the screen** until the page scrolls. The phone mode
   works (sideways swipe along the drawer, tap to open, pinch to step back, the same stance), but it is cramped.
7. **WebGPU does not make the difference here.** Both backends draw this scene equally well (below). What makes it
   possible is GPU-driven placement (TSL, one data texture, uniforms only), which runs on both. Compute shaders were
   considered and not used: placing 506 cards per vertex is cheaper than a compute pass. WebGPU's case would be a
   much larger drawer (Acts and Rules added: tens of thousands of cards). This was measured once, in the earlier
   Atlas tests (50,000 points), not in this experiment.
8. **Data honesty.** Lines and references are derived automatically from a research fixture that has not been
   legally verified. A thread means only that an Article's words name another by number; no other relationship is
   inferred, and nothing is reviewed knowledge.

### Not yet known (to test with people before any decision)

- Can a reader say which Part and group an Article is in, and what is near it, more often than with the panel alone?
- Can they tell a long Article from a short one, and a structured one (clauses, provisos) from a single sentence,
  from the cards?
- Do they read a thread as "these words name that Article", not as "related to"?
- Does the journey along a thread help them remember where the other Article is, or is it just a pleasant flight?

### Recommendation (for the team; not a decision)

Keep it in the lab. It is a candidate for the wide-screen "where it lives / how it is built" overview, opened from
the Constitution index and from an Article, if a small comparison with the panel alone and with Relief shows
it helps people answer the questions above. It is not a reading surface. The Explorer remains where the law is read.
