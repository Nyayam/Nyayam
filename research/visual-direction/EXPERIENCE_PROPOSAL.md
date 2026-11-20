# Nyayam as a law-understanding platform — experience architecture and the Article Explorer

**Concept — not approved. Proposal for evaluation, written 7 October 2026. Nothing in it is built yet.**

The north star for this phase: **make Indian law easy to understand and learn.** This document does three things:
1. audits the research showroom as it stands (`#/`, seven concepts);
2. proposes the experience architecture that would make the concepts one product;
3. proposes the flagship: a **Constitution Article Explorer** that teaches an Article, starting with Article 19.

The prototype comes only after this is agreed. Section 7 lists the decisions needed.

---

## Summary

- **The showroom is a gallery of seven separate demos**, each with its own data, look and dead end. There is nowhere to start from a question, and nothing to follow from one legal object to the next. The Constitution concepts show *where* an Article is and *what mentions it*, but they do not teach what it means: the Relief's plain-language section is deliberately empty, and its amendment history comes from auto-parsed footnotes that are wrong for at least Articles 15 and 19.
- **Proposed architecture: organise Nyayam around legal objects, not features.** Every object has one page, and the research patterns become *lenses* on it:

  | Pattern | Lens it becomes |
  |---|---|
  | Plain Sight | Structure |
  | Situation Map | Connections |
  | Layers | Over time |
  | Complaint Clock | Time limits |
  | Relief and Atlas | Where it lives |
  | Route | What to do |

  People arrive through three doors (ask, explore, start from what happened). Every page follows one learning loop: answer → the exact words → meaning → structure → connections → history → practice → next. Typed relations take them on to the next object.
- **Proposed flagship: the Article Explorer, on Article 19.**
  - **Layout:** the exact text is the hero and never leaves the screen. Explanation sits beside the words it explains, as margin notes on wide screens and under each clause on phones.
  - **Six ways of reading the same text:** Read, Meaning, Structure, Limits from elsewhere, Over time, In practice.
  - **Guided reading:** an optional step-by-step order that answers six questions a citizen actually has.
  - **What earns a visual form:** two things, the grid of which grounds may limit which freedom, and the other Articles that limit or switch off this one.
  - **Technology:** HTML, CSS, SVG and the browser's own animation. **No WebGL**; one Article does not need it.
- **What would block production** (named, not hidden):
  - Nyayam's knowledge model has no type for a Constitution Article, a clause gloss or an example; that needs an ADR.
  - Plain language must be reviewed (C2), and the Constitution is "future scope".
  - "Learn" sits next to C5 ("not an e-learning platform") and DEC-045 (lessons and quizzes are future Tier C). The design stays on the understanding side of that line: no lessons, quizzes, scores or streaks.
  - There is no registered source for case law, so the "important cases" slot shows a gap.

---

## 1. Audit of the research showroom

Inspected: the showroom (`src/showroom/Showroom.jsx`), the shell and navigation (`src/lab/Shell.jsx`), the seven concepts, the Constitution data (`src/data/constitution.json`), Nyayam's knowledge model (`docs/KNOWLEDGE_MODEL.md`), the approved constraints (`docs/DECISIONS.md` C1–C8, DEC-045, DEC-056), and the V3 master brief (`docs/design/NYAYAM_VISUAL_DIRECTION_V3_MASTER_BRIEF.md`).

### 1.1 Information architecture: a gallery, not a product

| What exists | Problem for the north star |
|---|---|
| Seven concepts, each at its own route, each with its own data: consumer law (Plain Sight, Situation Map, Route, Clock), E-Commerce Rules (Layers), the Constitution (Atlas, Relief) | **No shared objects.** CPA s. 35 appears in the Clock, the Situation Map and Route, but they do not link; you cannot follow one provision across views. The only cross-link in the lab is Layers' search sending "Article 21" to the Relief. |
| Each concept answers its own question and stops | **No next step.** After understanding one thing, the reader has nowhere to go but the top bar. |
| Concepts are named after research ideas (Plain Sight, Route, Layers) | **The names mean something to us, not to a citizen.** Nobody arrives wanting "Layers"; they arrive wanting to know which version of a rule applies. |
| The showroom's "One product, three doors" section already sketches the right idea | It is a paragraph at the bottom of a gallery, not the structure of the experience. |

### 1.2 Navigation: a list of demos

The top bar lists seven concept names as pills. That is a lab index. It does not scale to 500 situations or 471 Articles, and it has no search, no "where am I" in the law's own hierarchy, and no way back to a provision you were reading.

### 1.3 Entry: speaks to reviewers

"Seven ways to make Indian law understandable" and a research map with axes ("how much law × what it makes clear") are right for a design review. For a citizen they are the wrong first screen: there is no question box, no example question, and no way in through the Constitution or through a situation.

### 1.4 Learning flow: none across concepts, good fragments within them

The fragments are strong, and the proposal reuses them:

| Concept | What it already teaches |
|---|---|
| Plain Sight | A provision's structure, by moving its own words |
| Layers | Which version applies, and why |
| Complaint Clock | Where you are in time, and what happens at a deadline |
| Relief | Where an Article lives, and what mentions it |

What is missing is the loop: start from a question, land on the exact words, understand them, see what connects, go on.

### 1.5 The Constitution concepts locate; they do not teach

The Relief's Article panel (`src/concepts/relief/panels.jsx`) is five stacked sections: where it is, what it says, plain language, connections, history. It is exactly the "vertical pile of cards" the brief warns against (§5). Three content gaps make it a location tool rather than a teaching tool:
- **Plain language is empty**, on purpose: unreviewed text is not shown (C2).
- **Connections count only "article N" mentions.** "This Part" is not resolved, so Article 13 (laws taking away these rights are void) and Article 32 (the right to go to the Supreme Court to enforce them) do not appear as connections of any fundamental right. The only Part-level mentions captured are the literal words "Part III" (seven Articles: 36, 145, 226, 358, 359, 368, 395).
- **History is auto-parsed from the edition's footnotes and is not reliable.** In Article 19 the 2024 edition's text carries at least four amendment marks: the brackets around clause (2), "[the sovereignty and integrity of India]", "[(f)* * *]" and "[or co-operative societies]". The parsed footnotes name only two Acts, the Ninety-seventh (2011) and the One Hundred and Third (2019). The 103rd Amendment is generally understood to have amended Articles 15 and 16, not 19 (to be verified against the edition's pages). Article 15's own parsed list names the Twenty-fourth Amendment, whose s. 2 the same data attributes to Article 13. The README already warns that a footnote "can land on a neighbour"; for teaching, that is not good enough.

### 1.6 Visual language: strong worlds, noisy chrome

- **What works:**
  - typography that separates the law (Newsreader serif) from the interface (Anek Latin);
  - text always in the DOM;
  - honest status stamps;
  - each spatial world has its own reason to exist (SPATIAL_LANGUAGE.md).
- **What works against the north star:**
  - **Pills everywhere.** Segmented controls, chips, key-date buttons and the top navigation are all rounded pills; the brief lists "excessive pills" as a generic SaaS cue (§11).
  - **Middle-dot meta strings** ("G.S.R. 789(E) · from 1 January 2027 · not in force yet") are template chrome, not information design.
  - **Several colour systems that would collide on one page.** Plain Sight's roles, the forum colours, the knowledge kinds, Layers' instruments and the Clock's actors each use amber, red and green for different things. In separate worlds that is fine. On one object page with several lenses it would mean "amber = exception" in one place and "amber = the 2026 Amendment Rules" a few centimetres away.
  - **The law's own words are often in a dark "source well" box** (the Relief, the Clock card). Visually that makes the source secondary to the explanation, the opposite of what a citizen needs to trust.
- **Stale content:** the showroom's findings still describe the deleted GSAP Clock.

### 1.7 What to keep

- verbatim text with provenance everywhere;
- the honesty rules (assumptions drawn as assumptions, gaps drawn as gaps, "scheduled" for the future);
- semantic fallbacks and text equivalents;
- performance discipline;
- the spatial worlds themselves, used where they explain something;
- the "everything comes from data" principle.

---

## 2. Proposed experience architecture

### 2.1 Organise around legal objects, not features

```text
OBJECTS     Constitution → Part → Article → clause      Act → section → sub-section      Rules → rule
            Concept ("reasonable restriction", "consumer")     Situation (life event)     Procedure step
            Authority     Source (and, once registered, judgments)

RELATIONS   typed and cited: defines · limits · switches off · protects · enforces · amends / replaced by
            · made under · applies in (a situation) · time limit of

LENSES      ways of understanding one object (the research patterns, re-homed):
            Read · Meaning · Structure · Connections · Over time · Time limits · Where it lives · In practice · Sources

DOORS       Ask (a question or a citation) · Explore (the Constitution, an Act, a topic) · Start from what happened

TRAILS      where to go next, chosen by relation; curated reading orders ("Your freedoms: 19 → 21 → 22 → 32")
```

Each object type gets the lenses that mean something for it:

| Lens (source pattern) | Constitution Article | Act section / rule | Situation | Concept |
|---|---|---|---|---|
| Read: the exact text | ● | ● | (its sources) | (its sources) |
| Meaning: reviewed plain language beside the words | ● | ● | ● | ● |
| Structure (Plain Sight) | ● | ● | | |
| Connections / limits from elsewhere (Situation Map, Relief) | ● | ● | ● | ● |
| Over time (Layers) | ● amendments | ● versions | | |
| Time limits (Complaint Clock) | | ● where it sets one | ● | |
| Where it lives (Relief, Atlas) | ● | ● | | |
| In practice | ● illustrative | ● illustrative | ● the route (Route) | ● |
| Sources | ● | ● | ● | ● |

This is what turns seven demos into one product: **a person reading Article 19 and a person whose protest was stopped land on the same object, through different doors, and see the same lenses.**

### 2.2 Navigation model

- **Global, three things only:** the Nyayam mark (home), one field that takes a question or a citation ("Article 21", "s. 35 CPA", "can my landlord keep my deposit"), and *Explore*. No list of features.
- **Local, the law's own hierarchy:** a trail such as `Constitution › Part III Fundamental Rights › Right to Freedom › Article 19 › clause (2)`, with previous and next in the document. This is what lawyers use, and it teaches the shape of the law as a side effect.
- **Object to object, by typed relation:** links name the relation, not just the target ("Article 358 switches this off during a war emergency"), so following a link is itself understanding.
- **Stable addresses per object, lens and clause** (e.g. `/constitution/19?lens=structure#clause-2`), so a teacher, a journalist or a friend can send exactly what they mean.

### 2.3 Entry experience

```text
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│ Nyayam                                                     [ Ask or find a law…        ]  │
│                                                                                           │
│   You can understand the law here.                                                        │
│                                                                                           │
│   [ What would you like to understand?                                              → ]   │
│     e.g.  Is freedom of speech absolute?   What is Article 21?   My refund was refused    │
│                                                                                           │
│   Understand                   Explore                          Start from what happened  │
│   A right, a rule, a word.     The Constitution, Part by Part.  Describe it in your own   │
│   Article 19 · Article 21 ·    Acts and Rules Nyayam holds.     words; see what law it    │
│   "reasonable restriction"                                      touches and what to do.   │
│                                                                                           │
│   The Constitution, Article by Article   (the index of Parts; the atlas is one tap away)  │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

- The five MVP situations appear as examples under *Start from what happened*, never as the home page's identity (brief §4).
- The research map and the exhibits move to `/lab`, where reviewers need them.

### 2.4 The learning loop (the same on every object page)

```text
arrive with a question
 → the answer in one sentence (only where reviewed; otherwise "not yet explained")
 → the exact words it rests on, highlighted in place
 → what they mean (beside the words)
 → how the words are built (structure)
 → what limits, extends or enforces them (connections)
 → how they came to read this way (over time)
 → what it looks like in a life (in practice; illustrative, never an outcome)
 → where to go next (trail, chosen by relation)
 → sources: always one tap away, never at the end of a scroll
```

Each step is optional and reachable directly. The loop is the order of the page, not a wizard.

### 2.5 Visual language for the platform

**Three voices, set differently, never mixed:**

| Voice | Role | Set as |
|---|---|---|
| **The law** | The authority | Newsreader, large, on paper, as the hero of the page: the law is read, not peeked at in a box |
| **Nyayam's explanation** | Help | Anek Latin, smaller, on its own tinted ground, placed beside the exact words it explains, and marked *draft* or *reviewed* |
| **Provenance** | Trust | A small, consistent citation mark: source, locator, edition, and status, shown on demand |

- **One colour system per page.** One interaction colour (focus and links). Relation types get their own hues: limits, switches off, protects or enforces, defines; each measured for contrast and never the only cue. Instrument and actor colours stay inside their own lenses (Over time, Time limits) and are keyed there.
- **Fewer pills.** Lenses are a labelled radio group set as type, not a row of capsules. Citations are marks, not chips.
- **Spatial worlds as figures you can step into.** Inside an object page, the Relief, Layers and Clock appear as a framed figure (as a diagram appears in a book), with "Open full view" when the reader wants the immersive world. They stop being separate destinations.
- **Motion transforms the same words between lenses.** This is the FLIP technique measured in Plain Sight, where the browser does the moving. Connectors draw to the exact clause. Under reduced motion every change is instant.

---

## 3. The flagship: Constitution Article Explorer

### 3.1 Which Article first

| Candidate | What the registered text can teach on its own | What it would need beyond the text | Verdict |
|---|---|---|---|
| **Article 19** (freedoms) | Six freedoms, each paired with its own limiting clause; the grounds differ per freedom; one freedom (property, f) removed; other Articles that limit or switch it off (358, 359, 15(5), 31A, 31C, 33 via "this Part") | Verified amendment history; reviewed glosses | **Recommended.** It is the richest shape (rights, exceptions, inside and outside limits, history) that the registered text supports without case law. |
| Article 21 (life and liberty) | One sentence; Article 359 says its enforcement cannot be suspended even in an emergency ("except articles 20 and 21") | Almost everything people know about Article 21 comes from judgments, which Nyayam has no registered source for | Second, as the test case: it shows honestly where text alone stops. |
| Article 14 (equality) | One sentence; 31A and 31C limit it | Doctrine from judgments | Test case for one-sentence Articles. |
| Article 32 (enforcement) | Who may go to the Supreme Court, which writs, the power to empower other courts | Procedure detail lives elsewhere | Test case for a remedy; it is the natural "next" after 19. |

**Proposal:** build Article 19 in full. Render 21, 14 and 32 with the same template, to prove it generalises and to show its honest gaps.

### 3.2 What a reader should be able to answer after a few minutes

These six questions are the design brief for the Explorer and the test for it (section 5):
1. **Who has these rights?** Citizens: 19(1) says "All citizens", unlike Article 21's "No person".
2. **What are the freedoms?** Six today: (a) speech, (b) assembly, (c) associations, (d) movement, (e) residence, (g) profession. (f) was removed.
3. **Are they absolute?** No. Clauses (2) to (6) let the State make laws imposing "reasonable restrictions", each on specific grounds. Speech has the most grounds.
4. **Can they be switched off?** Article 358: during a war or external-aggression emergency, nothing in Article 19 restricts the State. Article 359 lets enforcement of Part III rights be suspended, except Articles 20 and 21.
5. **How did the text get this way?** Through the amendment points marked in the text (to be verified, section 1.5).
6. **What can I do if a freedom is violated?** Article 32 guarantees the right to move the Supreme Court; Article 226 gives the High Courts writ powers.

### 3.3 The page

**The idea: an annotated reading desk.** The Article's exact text is the centre column and never leaves the screen. The right margin carries explanation, aligned to the clause it explains, like a sidenote in a well-made edition. The left gutter carries structure: clause numbers, amendment marks, and the arrival points of other Articles that act on a clause. Changing the way of reading rearranges what is around the same words, not the page.

Desktop:

```text
 Constitution › Part III Fundamental Rights › Right to Freedom › Article 19                  [ Ask or find… ]

 Article 19
 Six freedoms every citizen has, and the limits the State may set on each.        draft · not reviewed  ⓘ

 Read   Meaning   Structure   Limits from elsewhere   Over time   In practice           Read it step by step →
 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
 GUTTER            THE LAW (Newsreader, verbatim, 1 May 2024 edition)       MARGIN (Nyayam's explanation)
                   19. Protection of certain rights regarding freedom
                   of speech, etc.—
  (1)              (1) All citizens shall have the right—                  Only citizens. Article 21 says
                                                                           "No person", so it covers everyone.
  (a) ◄ 358        (a) to freedom of speech and expression;                You may say, write, print or
                                                                           show what you think …
  (b)              (b) to assemble peaceably and without arms;
   …                …
  (f) ✕ 1978       [(f)* * * * *]                                         A right that was here has been
                                                                           removed (verify: which Act, when).
  (2) ──┐          [(2) Nothing in sub-clause (a) of clause (1) shall      The limit on (a), and only on (a).
        └→ (a)     … reasonable restrictions … in the interests of         Eight grounds; see Structure.
                   [the sovereignty and integrity of India], the security …
 ───────────────────────────────────────────────────────────────────────────────────────────────────────────
 Sources: The Constitution of India, as on 1 May 2024 (Legislative Department), p. ⟨n⟩ · SHA-256 819b… · research fixture
```

Phone (360 px): one column. The law, clause by clause. Each clause's explanation is folded beneath it and opens with a tap. Lenses are a native radio group that scrolls. The gutter marks become a short line above the clause ("Limited by clause (2) · Switched off by Article 358 in a war emergency").

### 3.4 The six ways of reading

Every lens keeps the exact text on screen and adds one kind of understanding to it. Each has a complete text equivalent.

**Read.** The verbatim text, with its parts made visible:
- the clause numbers as a structure;
- the edition's square-bracket amendment marks, made legible ("changed by an amendment; see Over time");
- defined words linked to where they are defined: "the State" to Article 12, "law" to Article 13(3)(a);
- internal references resolved: "sub-clause (a) of clause (1)" in clause (2) points to (a).

*Why it matters:* reading 19(2) alone, nobody can tell which freedom it limits without going back up the page.

**Meaning.** One plain sentence for the whole Article, and one beside each clause, in Nyayam's voice and marked *draft* until reviewed (C2). It never replaces the law's words; it sits beside them.

**Structure: the grid of freedoms and their limits.** This is the main visual figure. The six freedoms are rows. The grounds on which the State may restrict them are columns:
- sovereignty and integrity of India;
- security of the State;
- friendly relations with foreign States;
- public order;
- decency or morality;
- contempt of court;
- defamation;
- incitement to an offence;
- the interests of the general public;
- the protection of Scheduled Tribes;
- professional qualifications;
- State trade.

A cell is filled where that ground is in that freedom's limiting clause. Each cell names its clause, and the exact words light up in the text column beside it. The grid makes three things obvious that the text hides:
- speech can be limited on the most grounds;
- "public order" limits speech, assembly and association, but not movement or profession;
- movement and residence share one clause (5), which is also the only one that protects Scheduled Tribes.

The ghost row for (f) says that a freedom existed and was removed. It is an HTML table drawn as a figure: the same table is the accessible equivalent. A grid is not a gimmick here, because the Article itself is a grid written as prose.

**Limits from elsewhere.** The other Articles that act on this one, by what they do:

| Relation | Articles | The words |
|---|---|---|
| Switches off | 358 | "nothing in article 19 shall restrict the power of the State …", while a war or external-aggression emergency is in operation |
| Lets enforcement be suspended | 359 | Part III rights, "except articles 20 and 21" |
| Carves out | 15(5) | "Nothing in this article or in sub-clause (g) of clause (1) of article 19 shall prevent the State from making any special provision, by law, for the advancement of …" |
| Saves laws from challenge | 31A, 31C | the laws they cover are not "deemed to be void on the ground that it is inconsistent with, or takes away or abridges any of the rights conferred by [article 14 or article 19]" (the edition's brackets) |
| Modifies for the forces | 33 | through "this Part" |
| Protects | 13 | laws taking away these rights are void |
| Enforces | 32, 226 | the right to go to the courts |

Each appears in the gutter at the clause it touches, quoting its own words. A small SVG figure above the text shows Article 19 with the relations arriving, grouped by type, with "Open in the atlas" to see where those Articles live (the Relief). The Relations come from the text's own mentions, plus "this Part" resolved, and are then **typed and checked by hand**. The type ("switches off") is a reading, so it is a draft until reviewed.

**Over time.** The text as it read at each amendment point, with inserted words appearing in place and removed words struck through. This is the Layers idea in type: a year rail in the gutter, the plane replaced by the line you are reading. Only steps a source supports are shown:
- the edition's footnotes often quote the replaced words ("Subs. … for '…'"), so many earlier readings can be reconstructed and each step cites its footnote;
- where the earlier wording is not in a registered source, the step says so instead of guessing.

The original 1950 text and the Amendment Acts would be registered as sources for the full history.

**In practice.** Three or four illustrative situations, each placed against the clauses it engages. Each states plainly:
- what the text settles;
- what it leaves to the courts;
- who decides.

For example: a march is stopped at night. The text puts it under 19(1)(b), the freedom to assemble, and under 19(3), which allows restrictions "in the interests of … public order". Whether a particular order is a *reasonable* restriction is decided by the courts, under Article 32 or 226. Examples never state an outcome, never use real people, are marked illustrative, and are reviewed before any production use.

**Important cases** is a visible gap: "Nyayam has no reviewed case material yet." Courts shape what these words mean in practice. A teaching tool that hid that would mislead, and one that invented case summaries would be worse.

### 3.5 Read it step by step

An optional guided order through the same page. Each step is one of the six questions in 3.2 and puts the page into the lens that answers it, with the exact words highlighted. Next and Back move through it; any lens stays one tap away. There are no scores, no quiz and no completion badge: this is a reading order, which keeps it on the understanding side of C5 and DEC-045.

### 3.6 Content: what one Article needs, and how it scales to 471

**An Article teaching record**, one per Article, every field cited and carrying its review status:

| Field | Produced | Status in the prototype |
|---|---|---|
| Verbatim text, clause tree, heading, place in the Part | Automatic from the edition | Verbatim (research fixture) |
| Defined terms and internal references | Semi-automatic, checked by hand | Checked by hand |
| Relations to other Articles: target, type, quoted words | Automatic mentions + "this Part" resolved, then typed by hand | Draft (the type is a reading) |
| Amendment history: steps, earlier wording, Act, date | Footnotes read by hand from the edition's pages; Amendment Acts when registered | Verified against the edition only |
| One-sentence meaning; per-clause glosses | Written by a person | Draft, not reviewed |
| Structure grid (for Articles that have one) | Authored from the text, each cell citing its clause | Draft, checked against the text |
| Illustrative situations | Written by a person | Draft, not reviewed |
| Cases | Needs judgments as registered sources | Not available |

**Levels of readiness**, so 471 Articles can go live without empty boxes:

| Level | What the page has |
|---|---|
| 0 | The exact text, its structure, where it lives and what it mentions, all automatic. The page says "not yet explained". |
| 1 | Relations typed and history verified |
| 2 | Reviewed meaning beside the words |
| 3 | Structure figure, illustrative situations, guided reading |

A page never shows an empty "plain language" box. It shows what it has, and says once what it does not have yet.

### 3.7 Technology

| Need | Technology | Why this, not more |
|---|---|---|
| The reading desk; margin notes aligned to clauses | HTML and CSS grid; one measurement per resize to align the notes | It is text |
| The grid; the relations figure; connectors from gutter to clause | SVG and HTML tables | A few dozen marks, all of them labelled |
| Moving the same words between lenses | FLIP with the Web Animations API (measured in Plain Sight: 29 ms worst frame for ~200 words, 221 ms at 6× CPU) | The browser does the moving |
| Where it lives in the whole Constitution | A link to the Relief (three.js), loaded only when asked | 3D shows location among 471 Articles; it does not explain one |

There is **no WebGL in the Explorer itself.** The brief's test (§9) "Can ordinary HTML/SVG express this elegantly?" answers yes for one Article. The spatial world earns its place one level up, at the scale of the whole document.

### 3.8 Accessibility and fallbacks

- Semantic headings per lens. The grid is a real table; the relations figure has a list equivalent grouped by relation type; the history has a list of steps with before and after text.
- Lenses are a native radio group; the guided order is buttons; every margin note is reachable by keyboard and announced with its clause.
- Reduced motion: lens changes are instant. Nothing depends on motion or colour; relation types carry words as well as hues.
- 360 px first: one column, explanations folded under clauses, no horizontal scroll at 320 px. Targets are 44 px where the device is touch.

---

## 4. What production would need (outside this prototype)

| Item | Why | Owner (per the decision log) |
|---|---|---|
| Knowledge-model extension (ADR): an Article/Provision object with clause-level `plain_summary`; typed relations between provisions (limits, switches off, enforces, defines); an illustrative-example object; `judgment` as a source kind | Today's nine types are built around life events; `life_events` is required on every object, and new types need an ADR (KNOWLEDGE_MODEL §1.6) | WS2 + WS4 |
| Register the Constitution as a source (it is a research fixture today), with the original 1950 text and the Amendment Acts for history | C2: only published, reviewed knowledge reaches citizens | WS4 |
| Review capacity for glosses and examples | Two-person rule, C2 | WS4 + mentor |
| Wording of the mission: "understand and learn" vs C5 "not an e-learning platform" and DEC-045 Tier C | The Explorer is designed as reading aid, not lessons, but the words should agree | Team + mentor |
| Scope: the Constitution explorer is "future scope" in the approved report (§29) | This phase is research | Team + mentor |
| DEC-056 conditions if any lens uses advanced rendering (the Explorer itself does not) | Isolation, fallbacks, bundle | WS1 |

---

## 5. How we will know it advances the mission

**Comprehension test.** Use the six questions in 3.2, each answerable only by finding the right words. Compare three conditions with the same people:
- the bare edition text;
- today's Relief panel;
- the Explorer.

Measure:
- correct answers, and whether the person can point to the clause that supports the answer;
- time taken;
- misconceptions, especially "freedom of speech is absolute" and "these rights can never be suspended".

**Pass bar:**
- with the Explorer, a first-time reader answers at least 5 of 6 correctly and points to the right clause;
- nobody comes away believing an example decided a legal outcome.

**Before any citizen study** (the internal checks the prototype must pass):
- the Article test (brief §28) on 19, 21, 14 and 32 with one template;
- every statement traced to a passage, and every draft marked;
- the five-second test: can someone tell the law's words from Nyayam's explanation at a glance, in colour and in greyscale?
- the gimmick check: switch any figure to its text equivalent and see what is lost;
- 360 px, keyboard, screen reader, reduced motion, 6× CPU.

---

## 6. Prototype plan (once agreed)

1. **A new research route, `#/article/19`, in the lab.** Article 19 gets the reading desk, all six lenses, guided reading and the full content record. Plain language and examples are drafts marked as such. History is read by hand from the edition's pages.
2. **The same template on 21, 14 and 32,** to show it generalises and where the gaps are, at their honest readiness levels.
3. **A thin platform shell in the lab:**
   - a home page with the question field and three doors;
   - the Constitution index;
   - the law-hierarchy trail;
   - typed relation links;
   - the Relief linked as "Where it lives".

   It is enough to walk the learning loop end to end. The existing concepts stay reachable under `/lab`, unchanged.
4. **Tests and measurement:** e2e tests (keyboard, 360 px, reduced motion, no-JS figure equivalents, axe), measurements at 1× and 6× CPU, and screenshots compared with the Relief's Article panel.
5. **Nothing outside `research/visual-direction`; nothing pushed.**

---

## 7. Decisions needed before building

1. **Flagship Article:** Article 19 (recommended), with 21, 14 and 32 as template tests? Or Article 21 first, accepting that most of its meaning would show as a gap?
2. **Draft explanation in the research prototype:** write draft glosses and illustrative situations, clearly marked "draft, not reviewed"? Or leave them empty, as the Relief does? A teaching prototype cannot be evaluated with empty meaning, so drafts are recommended.
3. **"Learn" and C5:** agree that the Explorer stays a reading aid (no lessons, quizzes, scores or completion), and that the mission wording is raised with the team and mentor separately?
4. **History:** verify Article 19's amendment steps by reading the edition's footnotes page by page, and show the rest as not yet sourced? Or wait for the Amendment Acts to be registered?
5. **Scope of the shell:** prototype the home, index and trail around the Explorer (recommended, so the learning loop can be judged), or the Explorer alone?

---

## 8. Outcome (built 7 October 2026)

**Decisions, as approved:**
1. Article 19 first, with 21, 14 and 32 as same-template tests.
2. Draft explanations and illustrative examples are allowed, labelled "Draft — not reviewed", and research-only.
3. The Explorer stays a reading aid (C5): no lessons, quizzes, scores or completion. The wording question is raised separately in [NOTE_LEARN_WORDING.md](NOTE_LEARN_WORDING.md).
4. Article 19's history is verified now against the edition, and only supported steps are shown.
5. The thin platform shell is built.

**Built:**
- **The product layer.** `#/` and `src/nyayam/`, with the lab moved to `#/lab`.
- **The Article Explorer.** Every Article has a page; 19, 21, 14 and 32 are explained.
- **The Constitution index and the law's hierarchy trail.**
- **Typed relation links.**
- **Where it lives.** The Relief opens on the Article; its one change is an `article` parameter.
- **A situation page.** The Situation Map, Route and Clock are its three views.
- **The E-Commerce Rules over time.** Layers, inside the product.
- **Tests.**
  - The data checks: verbatim clauses; every quotation and marked phrase found in its source; the index current.
  - The end-to-end flow on desktop and at 360 px, plus keyboard, reduced motion, axe per view and overflow per view.
- **A measurement script.** See README, *The Nyayam prototype*.

**Where it differs from the proposal, and why:**
- **"Questions this page answers" is folded behind a button.** Open, it pushed the law's words below the first screen on a laptop; the brief says the law stays primary. It opens by itself when the reader arrives with a question.
- **The lens is called *Connections*, not *Limits from elsewhere*.** It also shows what protects and enforces the Article (13, 32, 226), and switching something off is one family among four.
- **"This Part" was resolved by hand, not automatically,** for 13, 32 and 33, and each says so ("Article 13 speaks of 'this Part', which is Part III and includes Article 19"). Automatic resolution is left for the data pipeline.
- **Texts load on demand.** The full edition made the first paint wait about 2.9 s at 6× CPU; a small index is now loaded instead.
- **History found a data error.** The automatically parsed footnotes attach the 103rd Amendment (2019) to Article 19; on the page it belongs to Article 16(6). The Relief still shows the parsed footnotes, as it did before. Its own note says a footnote "can land on a neighbour".

**Is it one product now?** The checks in section 5's spirit, as built:

| Check | Result |
|---|---|
| A list of demos in the navigation | Gone: the mark, one question field, *The Constitution* |
| Can a reader start from a question? | Yes: everyday words, an Article number, or a situation; one deterministic look-up, no generated answers |
| Does each page lead to another legal object? | Yes: typed links ("switches off Article 358"), the law's hierarchy trail, previous and next in the Part |
| Do the research worlds still stand alone? | No: they open as views of an object (*Where it lives*, *Over time*, a situation's three views), inside the product's frame |
| Where the seams still show | The embedded worlds keep their own chrome and panels; only one situation; no Act section pages, so consumer-law views cannot link back to a provision as the Constitution's do |

**Next:**
- Run the comprehension test in section 5 with citizens: the bare text against today's Relief panel against the Explorer.
- Have the draft explanations reviewed (WS4, C2).
- Propose the knowledge-model ADR in section 4.
