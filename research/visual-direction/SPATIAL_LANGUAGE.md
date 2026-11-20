# Nyayam spatial design language

**Concept — not approved.** Research notes, rewritten on 6 October 2026 after building three spatial concepts:
- the Constitution in Relief (Atlas II, `#/relief`);
- Layers, temporal legal strata (`#/layers`);
- the Complaint Clock, deadlines as a world (`#/clock`).

The first version of these notes came from two concepts. The Clock was built to test whether the language holds for a third subject without turning into one component library in three skins. These notes describe what worked. They are not a production design system.

Two tests were applied to every spatial decision:
1. **What legal understanding becomes easier because this is spatial?** If there is no one-sentence answer, flatten it.
2. **Could this have been a card layout?** If it could, the spatial model needs more work, or it should be flat.

---

## Part 1 — The shared grammar

These ideas held in all three worlds. They are rules about *meaning*, not about appearance.

### 1. Meaning-bearing dimensions

Each axis carries one legal meaning, and the interface states it on screen.

| | X | Y (up) | Z |
|---|---|---|---|
| Constitution in Relief | Reading order (Parts as territories, Articles within) | Relevance to your focus, or time in the History lens | Reading order, second axis of the page |
| Layers | Provision, grouped by rule | **Time**: a version is a block from the day it took effect to the day it was replaced | **Hierarchy**: the parent Act behind, the instrument that applies in front |
| Complaint Clock | **Time, to scale** (0.16 units a day), running towards you | **Consequence**: a gate's height and form say what the Act states happens at that deadline | **Who must act**: one lane each for you, the Commission, the opposite party and the laboratory |

If you cannot say what a dimension means, flatten it. Decorative depth is a defect.

### 2. Current-state representation: one present per world

Every world has exactly one object that stands for *now*, and the reader can move it.

| | The present | What it divides |
|---|---|---|
| Relief | The focus: the raised Article | What surrounds and connects to it, and what does not |
| Layers | A horizontal plane through the strata at the chosen date | What it cuts is in force; below is history; above has not happened |
| Clock | Today: a low glass sheet standing across every lane | Behind it, spent time (grey); ahead, time still running (the actor's colour). Gates whose day has passed lie down towards the past. |

The answer to the page's question is a place you can point at. The question is also answered in words above the space ("Day 35. The Commission has 7 more days to send your complaint to the opposite party: until 13 October 2026.").

### 3. Semantic zoom

What is named depends on how close you are, and labels that would collide are dropped by priority, never overlapped.

| | Far | Middle | Close |
|---|---|---|---|
| Relief | Part names | Article numbers | The Article's heading and its connections |
| Layers | Rule names | Provision citations | The provision's label and each version's instrument |
| Clock | Lane names and gates (*Whole procedure*) | The next two months: running deadlines with "N days left", then gates, then events (*Follow today*) | One period: its start, deadline, extension and consequence (focus) |

### 4. Spatial inspection: the object comes to the reader

Selecting something moves it towards you, keeps its context in view (dimmed), and opens a reading card beside it:
- Relief raises an Article and its connections;
- Layers pulls a provision out of the face like a core sample;
- the Clock turns the camera to face the period's gate.

### 5. Transformation instead of navigation

The world changes in place; the reader never leaves it to see another state. Moving the date, opening a provision, searching, entering what actually happened or switching view all transform the same scene. A key moment or key date is a chapter that moves the present there, not a link to a page.

### 6. Progressive disclosure, in the same order everywhere

1. The question, answered in one sentence for the current state.
2. The space: where that answer sits among everything else.
3. Labels on the space, by priority.
4. The reading card: the source's own words, dates and state.
5. Provenance: instrument, citation, source register ID and verification status.

Below the space, a full text equivalent holds everything at once.

### 7. Readable source text alongside

Every word, date, citation and value is DOM text, never drawn in the canvas:
- labels are placed by projection on each frame;
- callouts with leader lines go where labels would collide;
- reading cards use the lab's paper surface, Newsreader for the law's own words and Anek Latin for the interface;
- legal text is verbatim, with its source ID (for example SRC-CPA-2019-GAZ) and verification status.

The canvas carries shape, position and state; the DOM carries meaning.

### 8. Spatial search

A result is a place and, where time matters, a moment:
- Relief moves the camera to the Article;
- Layers moves the date to when the phrase is in force ("dark patterns" goes to 1 January 2027, r. 4(15));
- the Clock moves today into the matching period and opens its card ("reply" finds the opposite party's version).

Search accepts everyday words, not only citations. A query the set cannot answer says so plainly and points to where the answer lives if it is in the lab.

### 9. Meaningful motion

Motion is used only where it explains a change.

| Motion | What it explains |
|---|---|
| Layers: deposition when a topic loads | The law laid down in the order it was made |
| Layers: the plane easing to a key date (dragging is direct) | What changes between the two dates |
| Layers: the seam flash | The reach of an amendment |
| Layers: the core sliding out | Which provision you are reading, and where it came from |
| Relief: three beats | Part, then Article, then connections |
| Clock: a gate lying down when its day passes | That deadline is over |
| Clock: the world sliding under today while you drag | Time passing for you, not the procedure moving |

Under reduced motion every state is reached instantly and nothing is lost.

### 10. Unknowns and uncertainty are drawn, never hidden

- **Layers:** a commencement that is not in the registered sources is hatched (s. 94 and s. 101(2)(zg)). A date after today is labelled as *scheduled*, not as law in force. A text made but not yet in force is dashed, like the Clock's assumed dates: dashed means scheduled, solid means it has happened.
- **Clock:** a date the reader has not entered is an *assumption*, drawn dashed with a ring instead of a disc. Time that exists only if something happens (an extension if granted, a late appeal) is hatched floor. A late appeal with no outer limit fades out instead of ending.
- **Everywhere:** a missing date is never invented, and a state the source does not establish is never implied.

### 11. Fallbacks keep the meaning

Each world has a flat view that says the same thing and opens automatically without WebGL:
- Relief: the Outline;
- Layers: the Elevation (SVG);
- Clock: the Plan (SVG, the same world from above).

A fallback need not look like the 3D view; it must carry the same states, dates and texts.

### 12. The camera serves the question

The camera moves only to answer something: a topic, a group, an inspection, a search result, a key moment. How it relates to the present depends on the question (see Part 2): Layers keeps the world still while the date plane moves, because its question is *what changes*; the Clock keeps today fixed on screen while the world slides, because its question is *where am I*.

Framing is computed by projection into **safe areas measured from the DOM overlays**, so the scene is never under the question, the controls or the reading card. The reader can orbit and zoom a little; there are no free-spin controls.

---

## Part 2 — What must stay different

**A family of visual languages, not one component library wearing different skins.** The grammar above is shared. Each world's material, light, camera stance, colour meaning and motion signature come from its own subject.

| | Constitution in Relief | Layers | Complaint Clock |
|---|---|---|---|
| Question | Where does an Article live, and what does it connect to? | Which version applies on this date? | Where am I, and which deadline matters now? |
| Metaphor | The document as land | The record as rock: a geological section | Deadlines as a place you move through |
| Where the reader stands | Above the land, looking down | Outside a measured section, like an analyst | Inside the procedure, standing at today |
| Ground and light | Light terrain on paper | A dark archive; the present is a sheet of light | A pale drafting floor in daylight; cast shadows show how tall a gate is |
| Camera | Wider angle, high viewpoint | Long lens (17°): the geometry of a technical drawing | Low, looking along the lanes, so the next deadline is the largest thing in view |
| Time | An optional lens | Vertical, the subject itself | Horizontal, running towards you: distance is days left |
| What colour means | Parts of the Constitution | The instrument that made a text | Who must act |
| What is solid | Articles as land | Law in force | Consequences (walls) |
| Motion signature | Three beats | Deposition and the seam flash | Gates lying down; the world sliding under today |
| Flat view | Outline | Elevation | Plan |

Rules for keeping them apart:
- **A colour means one thing within one world**, and each world shows its own key. A reader never needs to carry a colour from one world into another. (Layers' amber is the 2026 Amendment Rules; the Clock's orange is "you".)
- **No shared scene code.** Each world is its own module with its own materials and camera behaviour. What a production version could share is the scaffolding: the DOM reading card, the label placer, safe-area measurement, framing by projection, reduced-motion handling and the fallback switch.
- **A new world takes the grammar, not the layout.** Before building one, write its column in the table above. If it comes out the same as an existing column, it is a skin; use the existing world or flatten.
- **Gimmick check:** switch the new world to its flat view and ask what was lost. If nothing, ship the flat view.

---

## Part 3 — Legal states as form

### Layers

One hue per instrument, everywhere in Layers. The state is carried by the material, never by colour alone.

| State | Material |
|---|---|
| In force | Solid instrument colour, with a hairline at every 1 January so time can be counted on the block; cut by the plane with a paper-white face |
| Replaced | Muted towards slate |
| Made, not yet in force | *Held apart* (default): no volume; a dashed seam and footprint at the date it will begin, and its words folded in the card under "Not in force on [date]". *Waiting strata* (behind the study switch): an outlined stratum above the plane. Compared in [P3_STUDY.md](P3_STUDY.md); how Nyayam presents such law is still P-3. |
| Not yet made on this date | Nothing (*Held apart*), or a faint trace (*Waiting strata*) |
| In force but displaced by a more specific instrument (the Act's figure behind the Rules) | Quieter body; the value struck through in its callout |
| Not recorded in the sources (a gap) | Hatched |
| Any state on a date after today | As above, with "scheduled" in every text that states it |

An amendment is a **seam** through exactly the provisions it changes. Substitution ends one block and starts another at the seam. An insertion is a new block beside the column, or a new column with nothing below it. A corrigendum is a hairline film.

### Complaint Clock

Colour is the actor; form is what the Act says.

| What the Act says at a deadline | Gate |
|---|---|
| The Act supplies the outcome (a deemed admission, s. 36(3)) or lets the Commission proceed | A solid wall |
| The period closes, but a late filing may be entertained for sufficient cause (s. 41) | A split wall |
| A target ("endeavour"; a later decision records reasons) or a period the Commission may extend | A dashed frame |
| Nothing is stated | A low dashed frame |

| Date | Mark |
|---|---|
| Entered by you | Ink disc |
| Fixed by the Act | Disc in the actor's colour |
| Assumed | Ring only, with a dashed outline and tether |

---

## Part 4 — Performance rules (each one measured, not assumed)

- Position DOM labels imperatively on each frame; never re-render React per frame. Write a style only when its value changed.
- Use instancing or merged meshes. Allocate nothing per frame. Rewrite geometry only when something moves.
- **Keep materials alive.** Disposing a material and creating its twin recompiles the shader (Clock: the cause of a 358 ms frame on entering a date at 6× CPU).
- Split the update: moving the present alone recolours; a structural change rebuilds.
- Update shadow maps on change, not every frame.
- Compile shaders when the page opens.
- Coalesce a drag to one update per animation frame. While dragging, snap what would otherwise animate (Clock: 510 renders → 90 for 90 pointer moves).
- Memoise panels and feed slow ones a deferred value.
- Create `Intl.DateTimeFormat` once, and cache formatted dates by day.
- Never read layout inside a loop that also writes it (Layers: a label height read per frame forced layout on topic switch).
- Measure at 6× CPU as well as 1×, at 360 px as well as desktop, with 5 fresh pages per figure. Resolve test targets before the measured window: Playwright's role queries run inside the page and cost up to ~100 ms at 6×.
- Test on a real low-end phone before any production use (not yet done).

---

## Part 5 — The remaining concepts

| Concept | The one thing it must make clear | Would spatial depth help? | Recommendation |
|---|---|---|---|
| Complaint Clock | When each time limit runs out, and what happens then | **Yes**: built as a world (6 October 2026) | Done in this pass. Its *Whole procedure* overview still reads close to a Gantt chart; the follow-today view is where the metaphor works. |
| Route | Which Commission, where, and whether you are still in time | Partly | Keep the 2D map. Draw the two-year limit (s. 69) as a physical edge, and the place and value choices as forks in one terrain. Depth only if routes multiply. |
| Situation Map | How rights, steps, authorities and documents connect for one situation | Not at its size (about 40 objects) | Stay SVG. Adopt the inspection pattern and unknowns-as-form. |
| Plain Sight | What a provision means, by its own words | No: the material is a sentence | Stay DOM. Borrow the seam idea: an exception or proviso as a visible seam within the text. |
| Legal document explainer (not built) | What a document obliges you to do, and by when | Mostly no | DOM source with spatial annotation (callouts, leader lines). A Clock-like floor only if the document sets many dated duties. |
| Rights, duties and authorities (not built) | Who owes what to whom, and who enforces it | Possibly | Hierarchy as depth (as in Layers' Z) only if there are more than two levels; otherwise a 2D graph. |

---

## Part 6 — From worlds to one product (7 October 2026)

The Nyayam prototype (`#/`) puts the worlds to work as ways of understanding legal objects:

| World | Its place in the product |
|---|---|
| The Relief | *Where it lives* for an Article |
| Layers | *Over time* for a set of Rules |
| The Situation Map, Route and the Complaint Clock | The three views of one situation |

The Article Explorer, the product's centre, uses **no** spatial rendering. For one Article, the structure that needs showing is a grid (which grounds limit which freedom) and a set of typed relations. HTML, CSS and SVG show both precisely; depth would add nothing. This is the language's own rule applied to itself: depth earns its place at the scale of the whole document, not inside a single provision.

What carried over from the worlds into the flat Explorer:
- the law's words never move and are never replaced;
- unknowns are drawn as gaps;
- one present: the amendment step chosen on the rail, like the date plane in Layers;
- inspection brings the words to you: a mark in the grid lights its exact phrase;
- one colour per relation family on the page.
