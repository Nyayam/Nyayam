# Nyayam spatial design language

**Concept — not approved.** Research notes, written 6 October 2026 after building two spatial concepts: the Constitution in Relief (Atlas II, `#/relief`) and Layers (temporal strata, `#/layers`). These notes describe what worked when depth was used to explain law. They are not a production design system.

The test applied throughout: **could this have been a card layout?** If it could, the spatial model needs more work, or it should be flat.

## 1. One meaning per dimension, declared

Each axis carries one legal meaning, and the interface states it.

| | X | Y | Z |
|---|---|---|---|
| Constitution in Relief | Reading order (Parts as territories, Articles within) | Relevance to your focus, or time in the History lens | Reading order, second axis of the page |
| Layers | Provision, grouped by rule | **Time**: a version is a block from the day it took effect to the day it was replaced | **Hierarchy**: the parent Act behind, the instrument that applies in front |

If you cannot say what a dimension means, flatten it. Decorative depth is a defect.

## 2. The present is a plane

For law that changes over time, the chosen date is a physical plane through the record:
- what the plane cuts is the law in force;
- what lies below it is its history;
- what floats above it has not happened yet.

The answer to "Which version applies?" is a place you can point at. The scrubber is not a page slider: its track is the projected time axis, and its thumb sits where the plane meets the strata.

## 3. Materials are legal states; colour is the instrument

One hue per instrument, everywhere (for example, the 2026 Amendment Rules are amber in Layers and in any future view). The state is carried by the material, never by colour alone.

| State | Material |
|---|---|
| In force | Solid instrument colour, with a hairline at every 1 January so time can be counted on the block |
| Replaced | Muted towards slate |
| Made, not yet in force | Bright outline above the plane |
| Not yet made on this date | Faint trace |
| In force but displaced by a more specific instrument (the Act's figure behind the Rules) | Quieter body; the value struck through in its callout |
| Not recorded in the sources (a gap) | Hatched |

Unknowns are drawn, never hidden. Layers shows the Consumer Protection Act's s. 94 and s. 101(2)(zg) hatched, because S.O. 2351(E) left them out and their commencement is not in the registered sources.

## 4. Change is an event with a place

An amendment is a **seam** through exactly the provisions it changes. Substitution ends one block and starts another at the seam. An insertion is a new block beside the column, or a new column with nothing below it. A corrigendum is a hairline film.

When the date plane passes a seam, the seam flashes once across its reach: in one glance it shows that on 1 January 2027 G.S.R. 789(E) substitutes 10 provisions, inserts 7 and adds a clause to one more.

## 5. The camera moves only to answer a question

The camera moves only for these:
- changing topic;
- zooming to a group;
- inspecting;
- a search result.

It never moves when you scrub the date: the world stays still while the present moves.

Framing is computed by projection into **safe areas measured from the DOM overlays**, so the scene is never under the question, the controls or the reading card.

Lenses differ by purpose:
- **Measured sections** (Layers) use a long lens (17°) for the geometry of a technical drawing.
- **Terrain** (Relief) uses a wider angle and a higher viewpoint.

The reader can orbit a little (limited azimuth and elevation) and zoom. There are no free-spin controls.

## 6. Inspection brings the object to the reader

Relief raises an Article and its connections. Layers pulls a provision out of the face like a core sample. Either way, the context stays in view, dimmed, and the reading happens beside the object in an editorial card.

## 7. Text is never in the canvas

Every word, date, citation and value is DOM text:
- labels are positioned by projection on each frame;
- callouts with leader lines go where labels would collide;
- reading cards use the lab's paper surface, Newsreader for the law's own words and Anek Latin for the interface.

The canvas carries shape, position and state; the DOM carries meaning. This also makes every view accessible.

## 8. Search is a place

A result is a location, not a list row. Choosing one moves the camera to it and, in Layers, moves the date to when the phrase is in force. Searching "dark patterns" takes you to 1 January 2027, where r. 4(15) first exists.

A query outside the set says so plainly, and points to where the answer lives if it is in the lab. For example, "Article 21" offers the Constitution in Relief via `#/relief?q=…`.

## 9. Semantic zoom for words

- **Overview:** group names only (Rule 4, Duties of e-commerce entities).
- **Zoomed to a group:** provision citations.
- **The object in focus:** its full label.

Labels that would collide are dropped or turned into callouts, never overlapped.

## 10. Motion explains; it does not decorate

| Motion | What it explains |
|---|---|
| Deposition when a topic loads | The law laid down in the order it was made |
| The plane easing to a key date (dragging is direct) | What changes between the two dates |
| The seam flash | The reach of the amendment |
| The core sliding out | Which provision you are reading, and where it came from |
| The Relief's three beats | Part, then Article, then connections |

Under reduced motion every state is reached instantly and nothing is lost.

## 11. One family, two environments

**Constitution in Relief** is light terrain: the document as land. **Layers** is a dark archive: the record as rock.

They share:
- instrument colours;
- state materials;
- the plane;
- callouts;
- the paper reading card;
- the two typefaces;
- framing by projection.

They do not share a scene. A new concept should take the language, not the layout.

## 12. Fallbacks keep the meaning

- **Layers:** the Elevation, a 2D SVG section with the same states, seams, plane and data; automatic without WebGL.
- **Relief:** the Outline.

Both keep a full text equivalent below the space. A fallback need not look like the high-end view; it must say the same thing.

## 13. Performance rules (each one measured, not assumed)

- Position DOM labels imperatively on each frame; never re-render React per frame.
- Use instancing or merged meshes. Allocate nothing per frame. Rewrite geometry only when it moves.
- Compile shaders when the page opens.
- Memoise panels, and feed slow panels a deferred date.
- Create `Intl.DateTimeFormat` once: per-call construction was most of a drag's frame in Layers.
- Read layout once per gesture, not once per pointer move.
- Measure at 6× CPU as well as 1×, and on a real low-end phone before any production use (not yet done).

## Applying the language to the other concepts (evaluation, not built in this pass)

| Concept | The one thing it must make clear | Would spatial depth help? | Recommendation |
|---|---|---|---|
| Complaint Clock | When each time limit runs out, and what happens then | **Yes.** It is the closest relative of Layers: time is the environment. | Make "today" a plane sweeping across the procedural lanes. Show deadlines as seams and use the state materials (running, expired, not started). Strongest next candidate. |
| Route | Which Commission, where, and whether you are still in time | Partly | Keep the 2D map. Draw the two-year limit (s. 69) as a physical edge, and the place and value choices as forks in one terrain. Depth only if routes multiply. |
| Situation Map | How rights, steps, authorities and documents connect for one situation | Not at its size (about 40 objects) | Stay SVG. Adopt the state materials and callouts, and the "inspection brings the object to you" pattern. |
| Plain Sight | What a provision means, by its own words | No: the material is a sentence | Stay DOM. Borrow the seam idea: an exception or proviso as a visible seam within the text. |
| Legal document explainer (not built) | What a document obliges you to do, and by when | Mostly no | Use the DOM for the source with spatial annotation (callouts, leader lines). Show dates on a single plane only if the document has many. |
| Rights, duties and authorities (not built) | Who owes what to whom, and who enforces it | Possibly | Use hierarchy as depth (as in Layers' Z) only if there are more than two levels; otherwise a 2D graph. |
