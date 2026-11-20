# P-3 study: drawing law that is made but not yet in force

**Concept — not approved.** Research study, 7 October 2026, in the Layers concept (`#/layers`). It compares two visual treatments. **It does not decide P-3.**

## What P-3 is, and what this study is not

P-3 in `docs/proposals/W02_DECISIONS_REQUIRED.md` is a **legal decision for WS4, with the mentor informed**. G.S.R. 789(E), made on 9 September 2026, comes into force on 1 January 2027 and replaces rule 4(5) and 4(7) of the E-Commerce Rules, 2020. The record lists three options:
1. two reviewed versions with `valid_to` / `valid_from`;
2. engine filtering by date;
3. the 2020 text only, re-reviewed in January 2027.

It adds: "Either way, no draft may state the new 'copy of the complaint' duty before 1 Jan 2027."

This study asks a narrower, visual question. When a text is made but not yet in force, how should a spatial view draw it, so that a reader cannot casually confuse three states:
- **not yet in force**;
- **in force**;
- **replaced**?

It changes no legal state. Every date and every state comes from the instruments' own text, as before. Whether Nyayam's content includes the 2027 text before 1 January 2027 at all is still P-3.

## The case

G.S.R. 789(E), the Consumer Protection (E-Commerce) (Amendment) Rules, 2026:
- made 9 September 2026, in force from 1 January 2027;
- substitutes 10 of the 25 provisions in Layers' section, inserts 7 new provisions, and adds a clause to r. 4(11).

The reader's date in the study is 5 October 2026 (the lab's fixed "today"), with three other dates for comparison.

## The two treatments

| | A. Waiting strata (as built in `ba02366`) | B. Held apart |
|---|---|---|
| Idea | The new text is already a stratum, deposited above the date plane and drawn in outline | Only law in force has volume. A made text is marked where it will begin; its words stay folded away. |
| 3D section | Outlined amber blocks above the plane, from 1 January 2027 to the top | A dashed amber seam across the front of each affected provision, and a dashed footprint on top, at 1 January 2027; no volume |
| Before it was made (5 August 2026) | A faint outline and the seam label "substituted · 1 January 2027" | Nothing |
| Elevation (2D, and the fallback) | Solid amber outline rectangles above the line | A dashed amber line at 1 January 2027 |
| Seam label | "G.S.R. 789(E) · substituted · 1 January 2027" | "G.S.R. 789(E) · from 1 January 2027 · not in force yet" |
| Reading card | Newest on top, as in the core: the 2027 text first, open, with "What changed" highlighting the new words; a "Made, not yet in force" chip | The text in force first. Below it, a folded section: "Not in force on 5 October 2026: the text that takes effect on 1 January 2027", which says when it was made and that it is not the law on this date. |
| A provision that exists only from 2027 (r. 4(15)) | Its text, open | "Nothing in this provision is in force on 5 October 2026", then the folded text |

The convention in B is the one the Complaint Clock already uses for assumed dates: **dashed means scheduled, solid means it has happened.** When the date reaches 1 January 2027, the dashed seam becomes the solid seam (with its one flash) and the volume appears. On and after that date, A and B are identical.

The switch is under the legend (*Law not yet in force (P-3 study)*) and in the URL: `#/layers?p3=strata` or `?p3=held`.

### Fixes made for both treatments during the study

- **Dates after today are labelled as scheduled.** The summary, the card and the table add: "This date is after today (5 October 2026): it shows what the registered sources schedule for it, not law already in force." Chips read "In force (scheduled)" and "Replaced (scheduled)". Before this, a reader on 1 February 2027 saw "In force" with nothing to say it had not happened yet.
- **The date plane now lands exactly on a key date.** The easing stopped once it was within 0.6 day of its target. After "2026 amendment in force", the plane could rest on 31 December 2026, 09:38, while the question said 1 January 2027, drawing the 2027 texts as not yet in force (found by the phone test below, reproduced with a trace, fixed in `StrataScene.js`). The Complaint Clock had the same pattern, with a 1.2-hour window, and was fixed the same way.
- **A's legend swatch is now a solid outline, like the blocks it stands for.** It was dashed, which in B means something else.

## How they were compared

- **Captures.** `scripts/p3-study.mjs` shows both treatments in six states, at 1440 px and 375 px; `scripts/p3-sheets.py` puts them side by side, in colour and (at 1440) in greyscale. The six states:
  - before (5 August 2026);
  - waiting (5 October 2026);
  - after (1 January 2027);
  - r. 4(5) inspected;
  - r. 4(15) inspected;
  - the elevation.

  The output is in `screenshots/p3/`.
- **Tests** (`e2e/lab.spec.js`, desktop and 360 px):
  - B draws 18 footprints on 5 October 2026, none on 5 August 2026 and none on 1 January 2027;
  - B's card reads the text in force first, and the waiting text is folded and hidden until opened;
  - the switch changes the scene, the card and the elevation;
  - a date after today says "scheduled";
  - the plane lands exactly on a key date.

## Findings

| Test | A. Waiting strata | B. Held apart | Evidence |
|---|---|---|---|
| **What the eye lands on first** at the plane | The 2027 amber volumes: the most saturated, highest objects in the view | The paper-white cut faces of the law in force | `sheet-waiting-1440.jpg` |
| **Greyscale** | The outlined blocks become pale outlines as bright as the cut faces, so "not yet" and "now" have the same weight at the top of the section | The cut faces stay the brightest; the waiting change is a faint dashed line, readable by its dash pattern and position | `sheet-waiting-1440-grey.jpg` |
| **What the card says first** (r. 4(5), 5 October 2026) | The 2027 text, with the new duty highlighted: "provides the complainant with a copy of the complaint as recorded by the grievance officer". Only a small chip says it is not yet in force. | The 2020 text in force. The 2027 text appears only when the reader opens a section that says it is not the law on this date. | `sheet-core-1440.jpg`, `sheet-core-375.jpg` |
| **A provision that does not exist yet** (r. 4(15)) | The dark-patterns duty, open, as the first thing in the card | "Nothing in this provision is in force on 5 October 2026." | `sheet-new-1440.jpg` |
| **Before the instrument existed** (5 August 2026) | Draws the 2027 rewrite and labels it, five weeks before it was made: knowledge from the future | Draws nothing of it | `sheet-before-1440.jpg` |
| **State in words, wherever it is drawn** | Summary, card chip | Summary, card section heading, seam label ("not in force yet"), core label ("From 1 Jan 2027: not in force yet") | captures |
| **Scope of the coming change** | Shown as volume: how much new text, and that it runs on | Shown as position: a dashed seam at its date across exactly the 18 places it changes (10 substituted provisions, 7 inserted, 1 added clause). Its extent appears when the date reaches 1 January 2027. | `sheet-waiting-1440.jpg` |
| **The flat view** | Solid outlines above the line | Dashed lines at the date | `sheet-flat-1440.jpg` |

Both treatments share one weakness, which this study did not change: below the plane, a replaced version and the version in force differ by colour, and in greyscale only by position. A replaced block never reaches the plane; the block in force is the one the plane cuts.

**What B costs.** An analyst asking "what will these Rules look like next year?" sees it at a glance in A, and must move the date in B. B also hides the 2027 words behind one click. That is the intent, but it is a cost for someone who came to read them.

## Recommendation

**B, *Held apart*, is the clearer treatment for a reader who is asking what the law is on a date.** It is now the default in Layers. A stays available behind the switch, as a view for someone studying what is coming.

Reasons, in order:
1. A leads with a text that is not yet law, in the card, where people read. On 5 October 2026 its first words are the new "copy of the complaint" duty, which the P-3 record says no draft may state before 1 January 2027.
2. A's strongest visual weight goes to what is not in force, in colour and in greyscale.
3. A shows an instrument before it existed.
4. B uses one rule the lab already uses elsewhere (dashed means scheduled), so it adds no new vocabulary.

**Not established.** "Impossible to casually confuse" is a design judgement from these captures, not a measured result. The next step is a five-second test with citizens: show each treatment at 5 October 2026 and ask "Is the copy-of-the-complaint duty law today?".

**Still open: P-3 itself.** Under option 3, B's folded section would simply be absent until January 2027. Under option 1, B is the visual counterpart of `valid_to` / `valid_from`. Option 2 is an engine change. The choice is WS4's, with the mentor informed.
