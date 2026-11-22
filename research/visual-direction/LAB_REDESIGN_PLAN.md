# Lab redesign plan: visual first

**Status:** plan for the lead, 20 Nov 2026. Nothing in it is decided or built yet. **Concept — not approved.**

## The brief

The mentor reviewed the lab and liked it. He asked for two changes:
- make it easier to understand and less complex;
- focus on the visualization, not the content.

## Recommendation: a major redesign, not a restart

- **Keep** what the lab already proved: each concept's data, decision logic, text equivalent and tests.
- **Rebuild** everything a visitor sees first, starting with the picture.
- **Turn eight concepts into five visuals**, in 2D, animated with anime.js.
- **Move the technical write-up** to a Research notes page, for the report and the mentor.

## What makes it hard today

Measured on 20 Nov 2026 on the running lab (127.0.0.1:4380, this branch at `d23b4bb`). The word counts are the visible text of each page.

| Measure | Value |
|---|---|
| Words on the lab's front page | 2,582 |
| Length of that page | about 10 screens (8,869 px at 1440 × 900) |
| Labelled paragraphs on every concept card | 6 |
| Words on the Layers screen | 1,292 |

**What the numbers mean:**
- **Text comes before pictures.** Each card carries six paragraphs before its small screenshot: the problem, how you use it, the medium, why that medium, the version without graphics, and the data.
- **Engineering words are in the visitor's path.** Examples: "WebGPURenderer", "TSL shaders", "FLIP", "instancing", "clipping planes", and frame times.
- **Three concepts do one job.** Constitution Atlas, Constitution in Relief and The Constitution, opened all show how the Constitution is organised and connected.
- **The research map must be decoded first.** It has two axes to read, and three of its labels overlap.
- **Controls come before answers.** Layers opens with:
  - mode switches;
  - five rule tabs;
  - eight date chips;
  - a five-part legend.
- **Each 3D view has a metaphor to learn before the law:** a glass plane, strata, core samples, plumb lines, a drawer of cards.
- **Two small faults:**
  - the heading says "Seven ways" while there are eight concepts;
  - The Constitution, opened has no preview image (it loads as 0 × 0).

## The rules every screen follows

1. **One screen, one question.** The question is the heading, ten words at most.
2. **The picture answers.** It is on the first screen at 1440 px and at 390 px wide, without scrolling.
3. **One sentence under the picture,** twenty words at most. Labels on the picture are four words at most.
4. **The rest is one tap away:** "Read the law", "Sources", "How this works".
5. **Motion shows a change:** a sentence splitting, a route drawing, time running out. Nothing moves just to decorate, and nothing loops.
6. **The law's words stay exact.** Pictures split, highlight and order the words; they never rephrase them.
7. **Plain words only.** No renderer names, file names or frame times outside Research notes.

## The new lab: three doors, five pictures

The home page's hero is a live demo: the 140-word "consumer" sentence comes apart into its five parts in about three seconds.

Below it are the lab's own three doors. Each opens on live previews of the real visuals, not screenshots.

| Door | Visuals |
|---|---|
| Understand a rule | Unfold; Then and now |
| See how law connects | Constitution map; Situation map |
| Start from what happened | Your route |

Two further pages sit below the line:
- **Research notes** holds today's concept text, findings and measurements, unchanged.
- **The Archive** keeps today's 3D builds running, linked from Research notes.

| New | Built from today's | What changes |
|---|---|---|
| Unfold | Plain Sight | The unfolding becomes the whole screen. Side panels and options go behind "Try a purchase". |
| Then and now | Layers | Its existing 2D Elevation view becomes the main view. The 3D strata go to the Archive. |
| Your route | Route + Complaint Clock | One line: where to file, then how much time is left. The 3D glass plane goes to the Archive. |
| Situation map | Situation Map | It starts with six circles, not about forty objects. One group opens at a time. |
| Constitution map | Atlas + Relief + The Constitution, opened | One 2D map of Parts and Articles, with references drawn as arcs. The three 3D builds go to the Archive. |

## The five visuals

**Unfold.** *Am I a consumer in law?*
- **What you see:** section 2(7) of the Consumer Protection Act, 2019 as printed. The same words then slide into five coloured parts: rule, includes, excludes, exception, clarification. Pick a purchase and the parts that apply light up.
- **Beats:** read it as printed; watch it unfold; try a purchase.
- **anime.js:** splitText, createLayout, stagger, createTimeline.
- **Done when:** a first-time visitor can point to the part that excludes resale without reading a paragraph.

**Then and now.** *Which version applies on this date?*
- **What you see:** one row per provision, split at every amendment. You drag a date line across the rows; what it crosses is the law in force on that day. Changes not yet in force are dashed.
- **anime.js:** createDraggable, animate, stagger.
- **Done when:** dragging the line to 2027 shows which rules change, with no legend to read first.

**Your route.** *Where do I file, and am I still in time?*
- **What you see:** a transit line draws itself as you answer three questions: what you paid, where, and when it happened. Each station names the rule that decided it. The line ends at the commission, then becomes a strip showing the time left.
- **Rules kept:** Jurisdiction Rules r. 3–5; ss. 34(2), 35, 69.
- **anime.js:** createDrawable, createMotionPath, createTimeline.
- **Done when:** three answers show, in one picture, where to file and how much time is left.

**Situation map.** *My product is faulty. What is involved?*
- **What you see:** you in the centre, five groups around you (rights, steps, offices, documents, deadlines). Opening a group brings in its items, each tied to you by a named line. At most about twelve things are on screen.
- **anime.js:** createLayout, createDrawable, stagger.
- **Done when:** the first screen shows six circles and nothing else to read.

**Constitution map.** *How is the Constitution organised?*
- **What you see:**
  - the 26 Parts as blocks, sized by how many Articles each holds;
  - open a Part and its Articles fan out;
  - pick an Article and arcs draw to every Article it names and every Article that names it, with its text opening beside the map;
  - search lights up the matches.
- **anime.js:** createLayout, createDrawable, stagger (grid), animate.
- **Done when:** from the first screen, a visitor can find Article 21 and see what refers to it in two taps.

## anime.js

- **Version:** the latest release is v4.5.0, marked "Latest" on GitHub, 22 June. The year isn't shown on the release page. Checked 20 Nov 2026.
- **Modules this plan uses,** all listed on animejs.com:
  - animate, createTimeline, stagger;
  - createDrawable, morphTo, createMotionPath;
  - createDraggable, createLayout, splitText;
  - onScroll, createScope.
- **It replaces both Motion and GSAP in the lab** for 2D work. three.js, React Three Fiber and OGL stay only in the Archive.
- **It fits the strict CSP.** It is installed from npm and bundled, with no CDN and no inline script. Because it ships as ES modules, only the parts in use are bundled.
- **Size:** the site lists 24.5 KB for the full library, and 0.35 KB (SVG) to 6.4 KB (Draggable) per module. It does not say whether these figures are compressed. Measure with the bundle report.
- **Reduced motion:** each visual gets one scope that follows the system setting and the lab's Reduce motion switch. With either on, every visual shows its end state in steps.
- **Checked when installing (20 Nov 2026):** the licence is MIT, the v4.5 call forms were read from the installed type definitions, and the size was measured. Details are in the Phase 0 record at the end.
- **Not for the product yet.** The product has its own motion rules, motion-lint and a 90 KB budget, so adding anime.js there needs its own decision.

## Order of work

Sizes are relative, not dates.

| Phase | What | Size | Done when |
|---|---|---|---|
| 0 · Spike | Add anime.js to the lab; check its licence, size and CSP; build Unfold as a spike | S | The mentor has seen Unfold and agrees with the direction |
| 1 · Front page | New home; Research notes; the landing page's look; fix the two small faults | M | 300 words or fewer, and a moving picture on the first screen at 1440 and 390 px |
| 2 · Three strongest | Unfold, Your route, Constitution map | L | Each meets its "done when" and passes the five-second test |
| 3 · The rest | Then and now, Situation map; the Archive; remove Motion and GSAP from the lab | M | All five are live, and the Archive builds still run |
| 4 · Proof | Tests, a short check with people new to the lab, the mentor's review | M | The measures below are met and recorded |
| 5 · Product | Optional, needs the lead's go: the same text budget on the landing page | M | Decided separately; the landing page is the approved homepage |

## How we will know it is easier

**Targets:**
- **Front page:** 300 words or fewer (now 2,582).
- **Each visual's first screen:** 60 words or fewer before any tap.
- **Five-second test:** 4 of 5 people new to the lab say what a screen answers after five seconds.
- **Task test:** 4 of 5 finish one task per visual alone, in under a minute.

**New automated check:** a browser test counts the words visible on each first screen and fails above the budget.

**Checks that stay:**
- no CSP violation;
- axe clean;
- reduced motion respected;
- no sideways scroll;
- a text version for every picture.

## What does not change

- The law's words are exact and sourced. Draft plain-language lines stay marked as not reviewed.
- Every concept keeps its "Concept — not approved" stamp.
- Local-only, strict CSP, no TypeScript, no hosted services.
- Every picture keeps a text version and a keyboard path.
- The research branch stays apart from the product.

## Decisions for the lead

The first option in each row is the recommended one.

| Decision | Options |
|---|---|
| How deep a change | **Major redesign: rebuild what visitors see, keep data and logic**; or a complete restart |
| Eight concepts or five | **Five, merged as above**; or keep eight and simplify each |
| The 3D builds | **Move to the Archive, still working**; or delete; or keep on the main pages |
| Motion library | **anime.js as the lab's one 2D library, replacing Motion and GSAP there**; the product decides separately |
| Scope now | **The lab only**; the landing page only with the lead's explicit go |

## Risks

- **A simpler picture can overstate the law.** Pictures show only what the text and the decision model say, and the "verification pending" status stays visible.
- **The depth that impressed could be lost.** The 3D builds and the measurements stay in the Archive and Research notes.
- **Two motion libraries during the move.** Motion and GSAP leave the lab in Phase 3.
- **Time.** Every phase ends with a working lab.

## Phase 0 record: Unfold spike (20 Nov 2026)

Built on branch `research/lab-visual-first`, from `main` at `46f7996`. The five decisions above are still open; nothing here decides them. The spike follows the recommended options only where Phase 0 needs one (anime.js, the lab only).

**Where:** `#/unfold`, with the lab bar and without the concept frame. Code in `src/visuals/unfold/`; data and the six purchases are Plain Sight's, unchanged.

**anime.js, checked on install:**
- **Version:** 4.5.0, pinned exactly; npm's `latest` tag on 20 Nov 2026.
- **Licence:** MIT (the installed `LICENSE.md`, copyright Julian Garnier).
- **Call forms:** read from the installed type definitions, not from memory: `createLayout(root, { children })` with `record()` and `animate({ enterFrom, leaveTo, onUpdate, onComplete })`; `createDrawable(paths)` with `draw`; `animate` on a CSS custom property (`'--mark'`); `stagger`.
- **CSP:** it writes styles only through `element.style` and the Web Animations API; no `<style>` tags, no `style` attributes. No violation under the production CSP.
- **Size:** the Unfold chunk is 70.7 KB raw, 22.7 KB brotli (JS), plus 1.3 KB brotli (CSS). It holds anime.js's `animate`, `createLayout`, `createDrawable`, `stagger` and the visual. It loads only on `#/unfold`.
- **splitText is not used.** React owns the words, and splitText rewrites the DOM React manages. The words are split in React instead, each with a stable id.
- **createScope is not used for reduced motion,** unlike the plan above. The lab already has one source of truth for it (`useReducedMotion`: the system setting or the lab's switch), and with it on, the visual skips every anime.js call and shows each end state at once.

**What a visitor sees:**
1. The question and the sentence as printed.
2. "Unfold the sentence": every word moves to the part of the rule it belongs to (Who counts, Also counts, Does not count, Exception, Clarification), then the lines between the parts are drawn in.
3. "Try it on a purchase": the answer appears at the top of the picture, the deciding words are highlighted and numbered in the order the clause decides, and the other parts fold to their first words.

**Measured against the plan's rules** (`e2e/unfold.spec.js`, 14 tests on desktop and a 360 px phone, all passing):
- one question of 6 words; the picture and its action on the first screen;
- our words on the first screen, the law's words not counted: at most 60 (tested);
- every word kept, once, and in order within its part (tested);
- the "done when": after the resale purchase, the part that excludes resale is marked and numbered (tested);
- reduced motion: every change instant, nothing lifted or moving (tested);
- no sideways scroll at 320, 360 and 390 px after picking (tested); axe clean after picking (tested).

**Measured frame cost (open: must be fixed before Phase 0 can close).** Chrome on this laptop, the production build, the longest main-thread task while each change plays:

| Change | Normal speed | 6× CPU slowdown (the lab's low-end phone) |
|---|---|---|
| Unfold the sentence | no long task; worst frame 54 ms (desktop), 73 ms (phone) | 384–483 ms |
| Pick a purchase | one task of 62–67 ms | **1.1–1.4 s** |

At 6× this is not acceptable: picking a purchase freezes the page for over a second. The likely cost is createLayout reading the computed style of every element of the sheet, before and after each change. Plain Sight met the same wall with GSAP Flip (1.45 s at 6×) and solved it with a hand-written FLIP on the Web Animations API. Next step: profile it, then either let createLayout track only the parts that change or move the words with a hand FLIP and anime.js's WAAPI path. Measure again before the mentor's review.

**Found while building, kept for Phases 1–3:**
- `createLayout` lifts every element under its root out of the flow while it moves. Text that must keep its place needs an element of its own (a bare text node slides under its neighbours).
- A grid item and a `fieldset` are as wide as their content by default. A scrolling chip row inside either widened the page to 1,111 px on a phone until `min-width: 0` was set.
- With anything inserted above the moving picture, the picture jumped. The answer now sits inside the picture, and the purchases sit beside it (desktop) or in a bar at the bottom of the screen (phone).

## The Constitution, drawn as you read (22–23 Nov 2026)

On 22 Nov 2026 the lead asked for the Constitution to be learnt through animated illustration, Article by Article, with less written content. On 23 Nov they set the direction: *visual does not mean pictures only*. Every clause of every Article should have animation running beside it while the reader scrolls the Article.

This is the work so far. It is in the lab only, on the same branch, and decides none of the five decisions above.

**Where:**
- `#/see/21` is one Article, read by scrolling. Code: `src/visuals/pictures/`; tests: `e2e/pictures.spec.js`.
- `#/see` is the wall: all 506 entries by Part, each marked by what its first sentence does.

**How an Article page works** (`ScrollArticle.jsx`):
- **The words.** The Article's exact words appear clause by clause, the whole text and nothing else (tested on Articles 19, 22, 245 and 368).
- **The stage.** Beside the words (below the bar on a phone), a stage stays on screen.
- **Scrolling through a clause runs its drawing,** and lights its words in the same order: who, then *must / may / must not*, then what, then the exception, the proviso and the listed items.
- **Scrolling on hands the stage to the next clause.** Scrolling back runs it all backwards. This is anime.js `onScroll` with `sync`: the scroll position is the animation's position. Nothing plays by itself, and nothing loops.

**Every clause of every Article is drawn by rule** (`shape.js`, `Tableau.jsx`). The Constitution is written in a few sentence shapes, and each has one mark:

| Shape | Example | Mark |
|---|---|---|
| shall not, No … shall | 14, 21 | arrow stopped by a bar |
| shall have the right | 19 | double line |
| shall | 52, 79 | solid arrow |
| may | 245, 368 | dashed arrow |
| shall endeavour | Part IV | dotted path to a target |
| There shall be | 52, 124 | a burst |
| means, includes | 12, 366 | a ring |
| Nothing in … shall | 15(3), 19(2) | a gate in another rule |

The drawing also shows:
- the phrases that change a clause, as tags: "Notwithstanding" (overrides), "Subject to" (yields to), "If" or "When";
- exceptions, as an opening gate;
- provisos, as a branch;
- listed items, as cards.

**What is checked:**
- Every part of every drawing is a span of the Article's exact text, tested for all 506 entries.
- The rules read 929 of 1,082 clauses in force (85.9 %). The others are drawn as plain statements, never guessed.

**Six Articles have an illustrated scene** that the scroll runs across all their clauses (`scenes.jsx`):
- **14:** people on uneven steps are levelled under one canopy, and the State's "shall not deny" is stopped.
- **17:** "Untouchability" is struck out, a wall falls, and the scales mark the offence.
- **19:** the six freedoms around the citizens; their "reasonable restrictions" fences appear as clauses (2) to (6) are read.
- **21:** an arrow is stopped at the person's ring. A door opens only for "procedure established by law", and a dot travels that path in (createMotionPath).
- **21A:** an age line, the band "six to fourteen", and the children in it joined to the school.
- **32:** the guaranteed road to the Supreme Court, with the dot travelling it, and the five writs.

Each scene's question is the page heading. Its draft reading follows the Article, marked "Draft — not reviewed". Every word drawn in a scene is checked against the text.

**Access:**
- The words on the page are the text version. The stage only repeats their first words, so it is hidden from assistive technology and holds nothing that takes focus.
- With reduced motion, nothing is driven by the scroll: each clause is shown drawn beside its words, and each scene is shown finished.

**Why SVG and anime.js, not WebGL, for the Articles:**
- the words stay real, sharp and exact at any zoom;
- the drawings cost little on a low-end phone;
- anime.js links them to the scroll in both directions.

WebGL stays for what has thousands of things at once, such as the whole Constitution as one space (Relief, Atlas).

**Measured at 6× CPU, 390 px** (`scripts/probe-pictures.mjs`, production build, before the scroll version):
- **While a drawing plays:** 2–3 frames over 50 ms in seven seconds.
- **On load:** tasks of 100–190 ms, mostly loading the edition's text (the same chunk the Article pages already load).
- **Building the drawings:** all 506 at once was a task of about 110 ms. Now an Article's page builds only its own, and the wall builds its marks in batches between frames.
- **The wall's tile entrance was removed.** It was decoration (rule 5), and it cost a 50–60 ms task every frame for half a second. The wall's worst frame went from 475 ms to 179 ms.
- **Not yet measured:** scroll-driven frames on long Articles (366, 371D). Measure them next.

**Found while building:**
- **Article 395 in the research text** runs on into all the Schedules (79,637 characters). Its drawing stops at the First Schedule and says so. The fixture itself is unchanged.
- **The first version drew pictures in place of the text.** The lead corrected it on 23 Nov: the words stay, and the motion runs beside them.

**Open, for the lead:**
- **Which Articles get a scene next.** Candidates: 15 (the five grounds and the special provisions), 51A (the duties), 368 (amending), and 352/356 (emergencies).
- **The draft readings and the rule-read drawings need a legal reviewer** before anyone outside the team sees them. The rules read the words' grammar, not their legal effect.
- **Whether the product's Article page should use this reading.** That is a product change and needs its own decision.
