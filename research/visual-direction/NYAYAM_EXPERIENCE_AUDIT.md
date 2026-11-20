# Nyayam — experience architecture and design-language audit

**Concept — not approved. Research document, written 7 October 2026. Nothing in it is built; it proposes, for review.**

## The brief

This audit answers *"What is the best possible way for someone to understand this?"* for the whole of Nyayam, now that the homepage (`#/`) is the approved opening. It covers:
- what exists;
- what deserves to graduate from the lab into the product;
- how the design languages should divide the work;
- what the product after the homepage should be;
- how we would know it works.

**Method.**
- I read every document in `research/visual-direction/`: README, CONCEPT_MATRIX, EXPERIENCE_PROPOSAL, SPATIAL_LANGUAGE, P3_STUDY, NOTE_LEARN_WORDING, the homepage docs, the tests and the measurements. I also read the V3 master brief in `docs/design/` (read only).
- I ran the production build and rendered every route at 1440 × 900 and 360 × 780, 57 screens each, with a fresh page load at every stop:
  - each of Article 19's six lenses and its question mode;
  - Articles 21, 14, 32 and 358;
  - *Where it lives*;
  - the situation's three views;
  - the E-Commerce Rules;
  - Ask, with 14 everyday questions;
  - the lab and all eight lab pages.
- I measured page lengths, chrome height and where the law first appears on screen.

Numbers quoted without a source are from that tour.

**Bottom line.**
- **The architecture is mostly right.** Legal objects, understood through several views, reached through a few doors.
- **The real problems are elsewhere:**
  - **reading depth on a phone:** at 360 px the first screen of an Article contains *no law at all*;
  - **lens overload:** six tabs read like features, not understanding;
  - **only one entry route is honest at scale:** the Constitution;
  - **the review pipeline (C2)** limits everything else.
- **Two lab ideas are the strongest evidence for Nyayam's purpose, and neither is yet in the product the way it should be:**
  - Plain Sight's *Try it*: pick a purchase and see which words decide it;
  - the Explorer's *Questions this page answers*.
- **The 3D worlds earn a place only as optional overviews.** They are never the reading surface, and never the phone default.

---

## A. Current Nyayam experience map

```text
#/ (approved homepage: "The Hand and the Word")
 │  story: struggle → Assembly → B. R. Ambedkar and the Draft → hand → print → living framework → questions
 │  → "Its words are not always easy to understand." → Nyayam
 │
 ├─ "Begin with the Constitution" ───────────────► #/constitution           index of 26 Parts, 506 entries (a list)
 ├─ "Or read one slowly" (19, 21, 14, 32) ───────► #/constitution/19 …      Article Explorer
 ├─ five questions ("Can I say what I think?") ──► #/constitution/19?q=…    Explorer, question open, words marked
 │                    ("The shop won't refund…") ► #/situations/defective-product
 └─ "Or ask" ────────────────────────────────────► #/ask?q=…  → straight to the best place, or a list, or "nothing"

Product frame on every page: status stamp · Nyayam mark · Find field · "The Constitution"

#/constitution/:n            any of 471 Articles (+35 omitted entries); 4 explained (19, 21, 14, 32)
   lenses  Read · Meaning · Structure · Connections · Over time · In practice   (+ "Questions this page answers")
   then    Where to go next · Where it lives (strip) · Sources and status
#/constitution/:n/atlas      "Where it lives": the Relief (three.js), opened on the Article
#/situations/defective-product   one situation; views: How it connects (Situation Map) · Where to file (Route)
                                 · What happens after you file (Complaint Clock)
#/rules/e-commerce           the E-Commerce Rules over time (Layers, 3D)
#/lab                        showroom, seven concepts + Atlas II technology lab (footer link only)
```

**What this map shows:**

| Finding | Evidence |
|---|---|
| The Constitution is the only door that is complete. | All 471 Articles have exact text and a page; four have explanations. Every other door covers one example: one situation, one set of Rules, one Act definition (in the lab). |
| Two product objects are islands. | The situation page is reached only from the homepage's refund question or Ask ("refund", "faulty phone"). Its breadcrumb says "Start from what happened" but links to `#/`, which no longer has that door. The Rules page is reached only from the situation page. |
| Ask is smarter than its surface. | Everyday wording lands precisely: "can I protest" → 19(1)(b) and (3); "is speech absolute" → 19, question open, 19(1)(a) and (2) marked; "police arrested me" → 22; "what is a writ" → 32. Paraphrases miss: "can the government ban a book" → nothing. The matcher is 12 hand-written rules (`data/ask.js`), and "my employer did not pay salary" (one of the five MVP situations in the master brief) → nothing, with only "Browse the Constitution" offered. |
| The homepage hands off to a list. | The main call to action lands on the index: 26 Parts and 506 entries, 3,226 px long on desktop and 5,888 px at 360 px. That is a steep drop from a cinematic story to a table of contents. |
| On a phone, the Explorer hides the law. | At 360 px the product frame is 192 px, a quarter of the screen. Article 19's first words of law start at **837 px, below the first screen**, after the title, the draft summary, the "what this page has" legend, two rows of lens tabs and the questions toggle. The page is 5,235 px long in Read and 7,654 px in Connections. |
| Lens switching is the slowest interaction in the product. | README (*The Nyayam prototype*, measured on battery at 60 Hz): six ways of reading at 6× CPU, worst frame 1,033 ms (1440 px) and 716 ms (360 px). |
| One teardown bug | Leaving Layers throws `Cannot read properties of null (reading 'clientWidth')` (seen leaving both `#/layers` and `#/rules/e-commerce`). |

## B. Research-lab graduation matrix

Ratings come from what I saw rendered and from what is measured, not from intent: ●●● strong · ●● partial · ● weak · — not applicable.

| Concept (question) | Comprehension | Legal use | Unique | Citizen value | Scales | IA fit | Visual | Interaction | Mobile | A11y | Perf | Provenance burden | **Verdict** |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Article Explorer** (how do I understand an Article?) | ●●● | ●●● | ●● | ●●● | ●●● (template on 471) | ●●● (it *is* the object page) | ●● | ●● | ● | ●●● | ●● (lens switch) | High (glosses, relations, history) | **GRADUATE** (flagship), with the phone and lens redesign in §N |
| **Constitution index** (what is in it?) | ●● | ●●● | ● | ●● | ●●● | ●●● | ●● | ●● | ● (5,888 px list) | ●●● | ●●● | Low | **GRADUATE**, as part of a redesigned Constitution front door (§M) |
| **Constitution Atlas** (2D/WebGPU dots) | ● | ● | ● | ● | ●●● (50k points) | ● | ●● | ● | ● | ●● (Outline) | ●● | Low | **RETIRE** from the product path; keep in the lab as the renderer load test |
| **Constitution in Relief** (where does it live, what reaches it?) | ●● (location and links, not meaning) | ●● | ●●● | ● | ●●● | ●● | ●●● | ●● | ● (small; Outline faster) | ●● | ●● (151 KB chunk) | High (its parsed history is wrong for some Articles) | **REDESIGN THEN GRADUATE**, only as an optional "map" overview from the index and Articles; never a reading surface |
| **Layers** (which version applies on a date?) | ●●● for scope, duration and displacement | ●●● | ●●● | ●● | ●● | ●● | ●●● | ●● | ● (3D at 360 px) | ●● (strata as text) | ●● | High (dates, versions) | **COMBINE**: its question becomes the *Over time* lens of every Act and Rules object; the 3D strata stay an optional full view. Fix the teardown bug |
| **Complaint Clock** (which deadline matters now?) | ●●● in *Follow today*; ● in *Whole procedure* | ●●● | ●●● | ●●● | ●● (procedure data) | ●●● | ●●● | ●● | ● (3D); ●● (Plan) | ●● | ●● | High ("ordinarily", assumed dates) | **REDESIGN THEN GRADUATE** as the *Time limits* lens of a procedure and situation; 2D "today track" by default, 3D optional on wide screens |
| **Situation Map** (what connects to what?) | ● (the side list explains; the graph decorates) | ●● | ● | ●● | ● (hairball risk) | ●● | ●● | ●● | ● | ●● | ●●● | Medium | **COMBINE + REDESIGN**: becomes the situation's "how it fits together" summary, grouped by the citizen's questions, not a free graph |
| **Route** (where do I file, am I in time?) | ●●● | ●●● | ●● | ●●● | ●●● (decision data) | ●●● | ●● | ●●● (native questions) | ●●● (questions first) | ●●● | ●●● | High (rules, review) | **GRADUATE**, as the situation's "What you can do" view, after legal review |
| **Plain Sight** (am I a "consumer"?) | ●●● (*Try it*) | ●●● | ●●● | ●●● | ●●● (clause roles as data) | ●● (no Act pages yet) | ●●● | ●●● | ●● | ●●● | ●●● | Medium | **COMBINE**: becomes the *Structure* lens for Act sections and definitions, and its *Try it* pattern becomes a product-wide pattern (§K) |
| **Atlas II technology lab** | — | — | — | — | — | — | — | — | — | — | — | — | **KEEP IN LAB** (renderer evidence) |
| **Showroom** (`#/lab`) | — | — | — | — | — | — | — | — | — | — | — | — | **KEEP IN LAB** |
| **Ask / Find** (product) | ●● | ●● | ● | ●●● | ● (12 regex rules) | ●●● | ● | ●● | ●● | ●●● | ●●● | High (each mapping is a legal claim) | **REDESIGN THEN GRADUATE**: a reviewed question index, with the match named before you go |
| **Situation page** (product) | ●● | ●● | ●● | ●●● | ●● | ●● | ●● | ●● | ● | ●● | ●● | High | **REDESIGN** (order by the citizen's questions; §H) |

## C. What should remain in the Lab

- **Constitution Atlas (first version):** its value was measuring scale (50,000 points; Canvas 2D freezes, the GPU does not). There is no comprehension case for dots.
- **Atlas II technology lab:** evidence for renderer choices; never user-facing.
- **The showroom and research map:** for reviewers.
- **Layers' 3D strata and the Clock's 3D world as standalone pages:** keep them, as research and as the "full view" targets, until a study shows citizens read them better than the text equivalents.
- **Layers' "waiting strata" treatment (P-3 option A):** the study recommended B for readers; A stays an analyst view in the lab.

## D. What should graduate

1. **The Article Explorer**, as the object page for every Article. The redesign is in §N.
2. **The Constitution index**, inside a redesigned front door (§M).
3. **Route**, as the "What you can do" view of a situation: one question at a time, the line drawn, and the route written out with the rule behind every station.
4. **"Questions this page answers"**, promoted from a hidden toggle to the main way into an object (§N). It is the closest thing the product has to a tutor that respects C5: a reading order, no scoring.

## E. What should be combined

| Into | From | What carries over |
|---|---|---|
| **Structure lens of Act sections and definitions** | Plain Sight | The unfold of the same words into their logical structure; *Try it* (pick a case, see which clause decides) |
| **Over time lens of Acts and Rules** | Layers | "Which version applies on this date"; the date control; the text of the version in force; scheduled law held apart (P-3 option B); the 3D strata as "Open the full view" |
| **Time limits lens of a procedure** | Complaint Clock | Periods, deadlines and their consequences in the Act's own words; assumed dates drawn as assumed; "today" as a movable present |
| **"How it fits together" summary of a situation** | Situation Map | The kinds of things that matter (your rights, your steps, who decides, documents, time limits, the law that says so), as grouped answers, not a graph |
| **Where it lives** | Relief (and the index's map strip) | Location in reading order; what reaches this Article from elsewhere |

## F. What should be redesigned

| Experience | What is wrong (evidence) | Redesign direction |
|---|---|---|
| Article Explorer on phones | The law starts at 837 px; two rows of lens tabs; 5,235–7,654 px pages | Law first; one sentence of meaning; questions as the way in; lenses as "Go deeper" (§N, §Q) |
| Lens bar | Six equal tabs read as features; on 14, 21 and 32 some lenses have little in them (no amendment marks, no structure grid) | Show a lens only when it has content. Name lenses by the reader's question ("What limits it?" instead of "Connections") |
| Connections lens | The longest view (5,270 px desktop, 7,654 px phone); the figure and the list say the same thing twice | Lead with the 2–3 relations that change the answer ("switched off in a war emergency: Article 358"); the rest folded by family |
| Situation page | Opens on the graph; the most useful view (Route) is second; its trail points to a door the homepage no longer has | Open on "What you can do" (Route) with the answer; then "By when" (Clock, 2D); then "How it fits together"; fix the trail |
| Ask results | A direct link shows only "Go to the best match"; paraphrases miss | Name the match and why ("Article 19(1)(b), the freedom to assemble"); a reviewed question index with synonyms; honest "not covered" plus the nearest real doors |
| The Relief as "Where it lives" | Small on phones; its reading panel duplicates the Explorer, with empty plain language and parsed history | Overview only: location and incoming links; reading always hands back to the Explorer; Outline by default on phones |

## G. What should be retired

- **The first Constitution Atlas** as a product candidate (it stays in the lab, §C).
- **The Relief's own reading panel and its auto-parsed amendment history** for product use. The README and EXPERIENCE_PROPOSAL record that the parsed footnotes misattribute (the 103rd Amendment attached to Article 19). The Explorer's hand-verified history replaces it.
- **The Clock's *Whole procedure* overview** as a default: from above at an angle it reads as a Gantt chart (the Clock's own outcome note). *Follow today* and *Plan* carry the meaning.
- **"Lens" as user-facing vocabulary.** It is our architecture word, not the reader's.

## H. Recommended Nyayam user journey

```text
CARE        #/  the approved story (unchanged)
              │  "Its words are not always easy to understand." → Nyayam
              ▼
ENTER       The Constitution's front door (new threshold, §M)
              the Preamble as printed (the words the homepage dissolved into)
              one Find field: a question, a citation, or what happened
              "Start here": four explained Articles, by the questions they answer
              the 26 Parts as a map you can open; every Article one tap away
              ▼
UNDERSTAND  An Article (or later a section, a rule, a situation)
              surface      what it says, in its exact words, plus one plain sentence (marked draft)
              ↓ questions  "Who has this right?" "Is it absolute?" "Can it be switched off?" "What can I do?"
              ↓ go deeper  structure · what limits or enforces it · how it came to read this way · in practice
              ↓ where it lives (overview) · sources and status, always one tap away
              ▼
FOLLOW      typed relations to the next object ("Article 358 switches this off in a war emergency")
APPLY       from a right to a situation; from a situation to "what you can do" and "by when"
```

**One rule for the whole journey:** every step can be reached directly by its address, and every step answers one question. There is no wizard and no dashboard.

## I. Recommended information architecture

| Address | Object | Status |
|---|---|---|
| `#/` | Home: the story | Approved, locked |
| `#/constitution` | **The Constitution's front door** (§M) | Redesign of today's index |
| `#/constitution/part/III` | A Part: its groups, its Articles, its place | New (today an anchor in the index) |
| `#/constitution/19` (`?q=…`, `?view=…`, `#clause-2`) | Article | Exists; view names change (§N) |
| `#/constitution/19/map` | Where it lives (overview) | Exists as `/atlas`; rename to match its job |
| `#/acts/cpa-2019/s/2-7` | Act section (Plain Sight *Structure*) | Future (Phase 4) |
| `#/rules/e-commerce` (`?date=…`) | Rules, over time | Exists |
| `#/situations/defective-product` | Situation: what you can do · by when · how it fits together | Exists; reorder (§F) |
| `#/find?q=…` | Find (today `ask`) | Rename: "find" promises less than "ask" (C5) |
| `#/lab/…` | Research | Separate; footer link only |

**Navigation:**
- **Global:** the mark, Find, and *The Constitution*. *Situations* is added only when there are enough of them to browse; until then they appear as examples.
- **Local:** the law's own hierarchy trail (exists).
- **Between objects:** typed relations (exist).

There is no feature menu.

## J. Recommended legal-object architecture

**The idea under review:** one legal object, understood through several views.

**Critique.** It is right as the *data and address* model. It is risky as the *interface* model:

| Strength | Risk seen in the prototype | Mitigation |
|---|---|---|
| One page per object; every view shares the exact words; deep links per view and clause | Six equal views become a feature menu ("lens overload"); readers do not arrive wanting "Structure" | Views are named as questions and shown only when they have content; the questions are the primary navigation |
| The same model for Articles, sections, rules, situations | A situation's job is *doing*; an Article's is *understanding*. Forcing one template on both makes the situation page open on a graph | One object model, two page grammars: *understand* (law-first) and *act* (answer-first) |
| Relations make the law explorable | Relation types are interpretations ("switches off"); they do not scale without review | Typed relations carry a review state and show "reading, draft" until reviewed |
| Readiness levels let 471 pages go live honestly | Empty views erode trust | A view that has nothing is not shown; the page says once what it does not have yet (exists for 358) |

**Object types**, with their primary job and the views that are allowed to exist:

| Object | Primary job | Views (only where there is content) |
|---|---|---|
| Constitution · Part | Orientation | Contents, map, what the Part is for (reviewed) |
| Article · clause | Understand | Words, meaning, questions, structure, what limits or enforces it, history, in practice, where it lives |
| Act · section · rule | Understand | Words, meaning, structure (*Try it*), over time (date), time limits, where it lives |
| Concept ("reasonable restriction") | Understand | Where the law uses it (exact words), meaning, related concepts |
| Situation | Act | What you can do (route), by when (time limits), how it fits together, the law it rests on |
| Procedure · authority · document | Act | Steps, who decides, what to bring, time limits |

**Every statement carries one of five kinds**, stored as data, never inferred by the interface:
1. **authoritative text;**
2. **plain-language explanation;**
3. **illustrative example;**
4. **inference or interpretation** (relation types, "what it leaves open");
5. **unsourced or pending review.**

**Each item also carries:** source, locator, edition, review state (draft, reviewed, with reviewer and date) and validity dates for law that changes.

**Production prerequisites (unchanged from EXPERIENCE_PROPOSAL §4):**
- a knowledge-model ADR for Article and Provision objects, typed relations and examples;
- the Constitution registered as a source (today it is a research fixture);
- review capacity under C2.

## K. Recommended design-language system

**One grammar, used everywhere.** These meanings already exist in the prototype; this table fixes them as rules.

| Meaning | Treatment | Never |
|---|---|---|
| **Authoritative law** | Serif (Newsreader), ink on paper, the largest reading size on the page; amendment brackets visible but quiet; never boxed, never animated, never paraphrased in place | Shown in a dark "source well"; cropped to fit; moved by motion |
| **Nyayam's explanation** | Sans (Anek Latin), smaller, on the explanation tint, beside or under the exact words it explains, always labelled *Draft — not reviewed* until reviewed | Above the law as if it were the law; without its label |
| **Historical record** | Archival images in greyscale on night; captions that repeat the source's own claim and its uncertainty | Colourised, retouched, generated |
| **Illustrative example** | Its own frame and the word *Illustrative*; three fixed parts: what the text settles · what it leaves open · who decides | A named real person; an outcome |
| **Inference / interpretation** | A small "reading" label on relation types and on "what it leaves open" | Phrased as a fact about the law |
| **Unsourced / pending** | A drawn gap (dashed outline, "not in the sources"); stated once | An empty box; silence |
| **Scheduled / future law** | Dashed line at its date, "not in force yet"; its words one deliberate step away (P-3 option B) | First in a card; solid like law in force |
| **The reader's focus** | The mark yellow on the exact words being explained | Used as decoration |
| **Interaction** | One link/focus colour; native controls; 44 px targets; typographic selectors, not pills | Pills and chips for every choice |

**Grounds** (the homepage's sequence, continued into the product):
- night, for history;
- the manuscript's paper and gold, for the moment of the Constitution;
- warm paper, for the living law (the homepage's framework section, and the front door, §M);
- the product's white, for reading and acting.

**Motion principles:**
- Motion shows change, relation, cause, sequence or transformation of the *same* words.
- Words that move are the same DOM text, moved with FLIP.
- Under reduced motion every state is reachable as a step and nothing is lost (§R).

**Spatial principles** (SPATIAL_LANGUAGE.md):
- every dimension means one thing;
- one present per world;
- unknowns are drawn;
- the reading always stays in DOM text beside the space.

## L. Design language → experience mapping (decided from evidence)

| Language | Where it earns its place | Where it does not | Evidence |
|---|---|---|---|
| **Interactive legal editorial** | Article and section pages; the front door; every quotation | The 3D worlds' panels (they should hand reading back to the editorial page) | Reading desk works on desktop; the law-vs-explanation split is clear in colour |
| **Spatial knowledge visualization** | Where it lives (Relief, overview); Layers' scope and duration of change; the Clock's *today* | Inside one Article (a grid and a list say more); the situation graph at about 40 objects | Relief outcome note: helps "where and what connects", not "what it says"; Situation Map's side list carries the meaning |
| **Guided discovery** | Questions this page answers; typed relations; Find; Route's one-question-at-a-time | A wizard that hides the law | Ask's precise landings; Route's native questions |
| **Explanatory motion** | Plain Sight's unfold; history steps (words inserted and struck); the Route line growing; the homepage dissolve | Lens switching (it should be instant: it is the slowest interaction today) | Lens switch worst frame 716–1,033 ms at 6× |
| **Immersive / advanced visualization** | The homepage (approved); optional full views of Layers, Clock and Relief on wide screens | Any default phone view; any reading surface | 3D views at 360 px are small and slower than their text equivalents |
| **Visual storytelling** | Homepage; front door (Preamble, the map of Parts) | Inside object pages (no decorative imagery around law) | Homepage approved |
| **Purposeful interaction** | *Try it* (Plain Sight); moving the date (Layers); "what actually happened" (Clock) | Hover-only reveals; scroll-jacking | These three are the lab's strongest moments |
| **Progressive depth** | Everywhere, starting with the phone Explorer | — | The law below the fold at 360 px |
| **Visual semantics** | Everywhere (§K) | — | Today's colour systems collide across lenses (EXPERIENCE_PROPOSAL §1.6) |
| **Reduced-motion equivalence** | Everywhere (§R) | — | Already tested for the homepage and the product |

## M. Recommended product entry experience

**The three doors, evaluated:**

| Door | Useful? | Honest at today's scale? | Recommendation |
|---|---|---|---|
| **Understand something** (a question) | Highest: it is how people think | Only where a reviewed mapping exists; 12 rules today | A Find field everywhere, backed by a reviewed question index; it always names where it is taking you |
| **Explore the Constitution** | High: the one complete body of law here | Yes: 471 exact texts, a trail, relations | **The primary door** for the demo |
| **Start from what happened** | High for action | One situation in the prototype (the master brief names five MVP situations; four are not in this prototype) | Shown as "what happened" *examples* on the front door, each a real situation page; never a category grid |

**The front door (replacing today's index as the call-to-action target):**
1. **The Preamble as printed today** (the words the homepage's manuscript dissolves into), with "Read it as a whole" and the 1976 marks. This is visual continuity from the homepage, on warm paper.
2. **One Find field**, "What would you like to understand?", with three example questions that land precisely today:
   - "Can I protest?"
   - "Is free speech absolute?"
   - "What can I do if my rights are violated?"
3. **Start here:** the four explained Articles, each introduced by the question it answers, not by its heading.
4. **The Constitution as a map:** the homepage's paper map of 506 marks, with Parts labelled. Selecting a Part opens its page; *Open the 3D map* is optional and wide-screen-first.
5. **From what happened:** the situation examples that exist, as plain links.

No cards, no metrics, no recent items.

## N. Constitution / Article Explorer strategy

**Which Article first.**

| Article | What the text alone can teach | What it lacks | Role |
|---|---|---|---|
| **19** | Six freedoms; each one's limiting clause; the grounds grid; switched off by 358; history verified page by page | Case law | **Flagship.** The richest shape the registered text supports |
| **21** | One sentence; 359 cannot suspend it | Almost all of its meaning comes from judgments | **Honesty test:** shows clearly where text stops ("Important cases: Nyayam has no reviewed case material") |
| **14** | Sentence anatomy (who is bound, who is protected, two guarantees) | Doctrine | Template test for one-sentence Articles |
| **32** | The remedy: who may go, what the Court can do | Procedure | **The bridge to action:** "What can I do?" from every right |

**Recommendation:** lead with 19. Pair it with 32 as "what you can do", and with 21 as the visible limit of text-only understanding. That covers *understand → act → know the limits*.

**What changes per Article:**
- **Show a view only when it has something.** On 14, 21 and 32 the edition prints no amendment marks: say "Unchanged since 1950 in the text" in one line, not as a whole view.
- **Structure takes the form the text has:** a grid (19), sentence parts (14, 21) or a list of powers (32).
- **What limits or enforces it is ordered by consequence:** switches off, then carves out, then enforces, then refers to.

**The page, redesigned for progressive depth.** One order, phone first:
1. **The law's words, first screen.** The Article heading and its opening clauses, in serif, within the first 780 px at 360 px (today: 837 px *before* the first word). The product frame shrinks on Article pages, and the status stamp becomes one line.
2. **One plain sentence beside or under it**, labelled *Draft*.
3. **"Questions this page answers"**, open by default as a short list. Each question opens its answer, the exact words marked, and its clause.
4. **Go deeper:** structure · what limits or enforces it · how it came to read this way · in practice. These are named as questions; on phones they open one at a time (a native disclosure), not as tabs.
5. **Where it lives** (strip and optional map) · where to go next · sources and status.

**How examples and provenance stay honest:**
- **Examples** keep today's three fixed parts (what the text settles · what it leaves open · who decides) and are never outcomes.
- **Provenance:** every clause cites edition and page; every explanation shows its review state; every history step cites its footnote. "Not in the sources" is shown, not hidden.

**Engineering before the study:**
- **Instant lens/view switching**, under 100 ms worst frame at 6× CPU on a phone. Today it is 716 ms.
- **Fix the Layers teardown error.**

## O. Comprehension validation plan

**The question:** do people understand more, and more correctly, with Nyayam than with the text alone? Whether it looks impressive is not the measure.

**Participants:**
- 16 people per round;
- mixed by age, education (with and without a university degree), and comfort with English legal text;
- half on their own phone at 360–414 px, half on a laptop.

Exclude law students and lawyers from the main group, and run a separate small expert check for accuracy.

**Design:**
- **Within subjects, two conditions:** (A) the edition's text as a plain page; (B) the Explorer.
- **Counterbalanced Articles:** each person does Article 19 in one condition and Article 21 or 14 in the other, in a Latin square, so no one reads the same Article twice.
- **A third, exploratory condition in round 2:** the Relief's panel or map, only to test "where it lives".

**Tasks** (each answer must point to the exact words):
1. What does this provision protect, and for whom?
2. What restrictions apply? Is it absolute?
3. Which exact clause supports your answer?
4. Which words are the Constitution's, and which are Nyayam's explanation? (Shown in greyscale too.)
5. Is this example a decided case, or an illustration?
6. Where does this Article sit in the Constitution?
7. Which other Article can switch it off or limit it?
8. What changed in its text over time?
9. If this right were violated, where could you go?

**Measures:**
- correct answers;
- correct clause cited;
- confusion of law and explanation;
- confusion of illustration and outcome;
- time on task;
- confidence (1–5), compared with correctness, to catch over-confident wrong answers;
- the two known misconceptions: "speech is absolute" and "these rights can never be suspended".

**Success criteria for graduation:**

| Criterion | Pass |
|---|---|
| Accuracy with clause evidence (tasks 1–3, 7, 9) | ≥ 80 % in B, and **≥ 25 points above A** |
| Law vs explanation (task 4), including greyscale | ≥ 90 % correct in B |
| Illustration vs outcome (task 5) | **0** participants take an example as a decided case |
| Phone parity | Phone accuracy within 10 points of laptop |
| Misconceptions | "Speech is absolute" falls to ≤ 10 % in B |
| Over-confidence | Confident-and-wrong answers in B ≤ A |

**Ethics and data:** informed consent; no personal legal problems collected; sessions recorded only with consent; results stored locally (C3).

## P. Homepage → product transition

- **Keep the homepage as it is** (locked). Its bridge already ends on the problem ("Its words are not always easy to understand.") and the promise.
- **Change only where its call to action lands:** the front door (§M), not the index list. The same five homepage questions keep landing on their Articles with the question open. They are the best transition: the reader goes from a question asked in the story to the exact words that answer it.
- **Atmosphere:**
  - The front door continues the homepage's *warm paper* ground and its paper map of 506 marks, so the step from story to product is a change of task, not of world.
  - Inside an Article the ground becomes the product's white: clarity takes over from atmosphere.
  - Nothing cinematic inside object pages.
- **What remains immersive:** the homepage, and the optional full views (Layers, Clock, map) opened deliberately on wide screens.

## Q. Mobile strategy

1. **Law in the first screen** on every object page (today it is below it on Articles).
2. **A one-line product frame** on object pages. Find becomes a search icon that opens the field.
3. **Progressive depth:** surface → questions → go deeper, one disclosure at a time. No tab rows that wrap.
4. **Text equivalents first:**
   - Plan view (Clock), strata as text (Layers), the Outline (map), the route written out;
   - the 3D views are offered, not loaded, at under 600 px.
5. **One idea per screen** for situation pages: the answer, then what to do, then by when.
6. **Budget:** no object page longer than about 4 screens before "go deeper". Today Article 19 is about 6.7 screens in Read, and Connections is about 9.8.

## R. Accessibility strategy

**Already in place (keep):**
- semantic HTML;
- the law in the DOM everywhere;
- native radio groups and buttons;
- real tables for the grid;
- list equivalents for figures;
- `aria-hidden` decoration;
- axe clean on every product view and lab route;
- 44 px targets on the homepage (the product uses 24 px minimum on desktop; raise it to 44 px on touch);
- reduced-motion equivalence tested.

**Gaps to close before graduation:**
- **Testing with screen-reader users** on NVDA and TalkBack: the 3D worlds' keyboard models (arrows, Escape) and the questions flow. Nothing tested with assistive-technology users yet.
- **Disclosures announce their state;** each question's answer announces its clause.
- **Reduced-motion equivalence table** for every graduated experience:

| Experience | With motion | Reduced motion |
|---|---|---|
| Plain Sight unfold | The same words move into structure | Instant re-layout, with headings |
| History | Inserted words appear, removed words strike | Steps, each a static state |
| Route | The line draws as you answer | The full line, and the route as text |
| Clock / Layers | The world slides under today / the date plane moves | Step through dates; Plan and strata as text |

## S. Performance strategy

- **The citizen app's budget stays:** 90 KB brotli initial JavaScript (DEC-048). Graduated experiences must fit it. Three.js (151 KB chunk) and OGL load only when an optional full view opens.
- **Targets on a phone at 6× CPU:**
  - first paint ≤ 1.5 s;
  - an object page usable ≤ 2.5 s;
  - any view switch ≤ 100 ms worst frame;
  - no scroll frame over 100 ms;
  - renderer start in its own task. The homepage's manuscript start was cut from 262 ms to 38 ms this way.
- **Measure on a real low-end Android phone before any graduation.** It has never been done; ADR-0013 requires it.
- **Memory:** dispose renderers on leaving (the Layers teardown bug shows this is not yet clean everywhere).

## T. What should not be built yet

| Not now | Why |
|---|---|
| Generated answers, chat, free-text Q&A | C5; deterministic routing only (C1) |
| More 3D worlds | The existing three have not yet beaten their text equivalents with citizens |
| Explanations for all 471 Articles | Review capacity (C2) is the limit; readiness levels make pages honest without them |
| Case-law summaries | No registered judgment source |
| Lessons, quizzes, scores, streaks | C5 and DEC-045 (Tier C) |
| A "Situations" catalogue or category grid | One situation in the prototype; five MVP situations in the master brief. Examples only |
| An Act-wide atlas | No Act section pages exist yet |
| Personal accounts, saved items, recents | Dashboard drift; not needed to understand |
| Hindi and other languages in the product | Needs a reviewed legal glossary first; plan it, do not fake it |
| WebGPU paths | Measured: no benefit at this scale (Atlas II lab) |

## U. Major UX and product risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Review capacity (C2) cannot keep up** with explanations, relations and examples | High | High | Readiness levels; review queues; show drafts only in research |
| **Scope:** the Constitution is "future scope" in the approved report (§29), and the data is a research fixture | High | High | Team and mentor decision; register the source |
| **Lens overload:** the product reads as features | Medium | High | Questions first; views only with content (§N) |
| **Misreading an illustration as advice** | Medium | High | Fixed example frame; study criterion (0 tolerance) |
| **Interpretation shown as law** (relation types) | Medium | High | "Reading" label; review state |
| **Tonal cliff** from homepage to product | Medium | Medium | Front door on warm paper (§M, §P) |
| **3D on low-end phones** | High if defaulted | Medium | Text first on phones; 3D opt-in |
| **The hand-written Ask rules** do not scale and can mislead | Medium | Medium | Reviewed question index; name the match |
| **Advanced rendering in the product depends on DEC-056/057**, which are pending team confirmation | — | High | No 3D view graduates until the team confirms; this research follows ADR-0013 only voluntarily |
| **P-3** (law made but not in force) is undecided | — | Medium | Layers already follows option B; WS4 decides |
| **The mission wording** ("understand and learn") against C5 | — | Low | NOTE_LEARN_WORDING.md; the team decides |

## V. Phased roadmap

Each phase passes the same gate: **research → evidence → validation → review → approval → product.** The homepage is untouched in every phase.

| Phase | Scope | Exit evidence |
|---|---|---|
| **0. Review this audit** | Decisions in the list below | Recorded decisions |
| **1. Make the flagship ready to test** (lab only) | Front door (§M); the Explorer with law in the first screen, questions open, "go deeper", views only with content; instant view switching; Find names its match; fix the Layers teardown and the situation trail | 360 px and desktop checks; 6× view switch ≤ 100 ms; axe; reduced motion |
| **2. Comprehension study, round 1** | Articles 19, 21 and 14; text vs Explorer; phone and laptop (§O) | The pass criteria, or a list of what failed |
| **3. Content and model** | Reviewed glosses for 19, 21, 14 and 32; knowledge-model ADR (Article/Provision, typed relations, examples); the Constitution registered | ADR accepted; reviews recorded |
| **4. Second object grammar: act** | One Act section with Plain Sight's structure and *Try it* (CPA s. 2(7)); the situation page reordered (Route, then Time limits in 2D, then how it fits together); Layers as *Over time* for the Rules | Round-2 study on the situation: "where do I file, am I in time?" |
| **5. Scale with honesty** | Readiness levels across Articles; more situations from the MVP; the map overview only if the study shows it beats the Outline | Study evidence; real low-end Android measurements |

## Decisions needed (Phase 0)

1. **Front door.** Should the homepage's call to action land on a new Constitution front door (§M) instead of the index list?
2. **Explorer.** Adopt the progressive-depth order (§N): law first on phones, questions open, views as "go deeper" and shown only with content?
3. **Graduation verdicts.**
   - **Retire** the first Atlas from the product path.
   - **Graduate** Route into the situation page.
   - **Combine:**
     - Plain Sight into section *Structure*;
     - Layers into *Over time*;
     - the Clock into *Time limits*;
     - the Situation Map into "how it fits together".
4. **3D policy.** 3D views stay optional, wide-screen-first and lab-only until DEC-056/057 are confirmed by the team and a citizen study shows they help.
5. **Study.** Run the comprehension study (§O) with these pass criteria before anything else graduates.

*Nothing here changes the approved homepage, production code, `docs/design/`, or any decision record.*
