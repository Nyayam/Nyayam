# Comprehension study: protocol (round 1)

**Concept — not approved. Research only.** This is the instrument for the study proposed in [NYAYAM_EXPERIENCE_AUDIT.md](NYAYAM_EXPERIENCE_AUDIT.md) §O. It is prepared but **has not been run**. Running it needs the team's go-ahead and a moderator.

## The question

Do people understand a constitutional Article more, and more correctly, with Nyayam than with the text alone? Whether the pages look good is not the measure.

## Conditions

| | Condition | Address | What the participant sees |
|---|---|---|---|
| **A** | Plain text | `#/study/plain/19` (and `/21`, `/14`; contents at `#/study/plain`) | The Article's words, clause by clause, as a conventional legal website would show them. It has a contents list and previous/next links. There is no explanation, no views, no questions and no Nyayam branding. |
| **B** | Nyayam | `#/constitution/19` (and `/21`, `/14`) | The Article Explorer, with the rest of the prototype: Find, the front door, typed links. |

Both conditions use the same clause ids, so "point to the words" is scored the same way in each.

## Participants

- 16 per round.
- A mix of ages, education (with and without a university degree), and comfort with English legal text.
- Half on their own phone (360–414 px wide), half on a laptop.
- Law students and lawyers are excluded from this group. A separate small expert check reviews the answer keys and the draft explanations for accuracy.

## Design

**Within subjects.** Everyone reads Article 19 in one condition and Article 21 or Article 14 in the other. Nobody reads the same Article twice. Condition and position are both counterbalanced, so participant *p* takes order `(p − 1) mod 8`, and 16 people take each order twice:

| Order | First | Then |
|---|---|---|
| 1 | A · Article 19 | B · Article 21 |
| 2 | B · Article 19 | A · Article 21 |
| 3 | A · Article 19 | B · Article 14 |
| 4 | B · Article 19 | A · Article 14 |
| 5 | B · Article 21 | A · Article 19 |
| 6 | A · Article 21 | B · Article 19 |
| 7 | B · Article 14 | A · Article 19 |
| 8 | A · Article 14 | B · Article 19 |

These orders are data in `src/study/protocol.js`, checked by `e2e/nyayam-content.spec.js`.

## Running a session

1. **Moderator.** On the participant's device, open `#/study`. Enter the participant number and the device (detected automatically, and can be changed), then choose **Create and hand over**. The console shows the order before you start.
2. **Read aloud** (consent and framing): *"You will read two Articles of the Constitution of India, one at a time, each on a different kind of page. After each one, a few short questions appear at the bottom of the screen. This is a test of the pages, not of you. Look things up any way you like. If you do not know an answer, say so: that is useful too. Nothing you write is sent anywhere; it stays on this device for the research team. We do not ask for your name. You can stop at any time."* Ask for verbal consent, and note that it was given.
3. **Participant.** The task bar shows **Open Article N** and opens the right page. Questions then appear one at a time at the bottom of the screen; *Hide* keeps them out of the way while reading. The bar never says whether an answer is right.
4. At the end, the bar says *All done*. **Moderator:** choose **End the session**, then score the free-text answers in the console (below) and export.

Do not help with content. If asked, say: *"Answer from what you can find on the page."*

## Tasks

The same nine tasks are asked for every Article. Two of them are asked with Nyayam only, because the plain text has no explanation and no illustrations.

| # | Task | Kind | Asked in |
|---|---|---|---|
| 1 | What does Article N protect, and for whom? Then point to the words that say so. | Free text and clause pointing | A, B |
| 2 | Is this right absolute, or can it be limited? How? Then point to the words that support your answer. | Free text and clause pointing | A, B |
| 3 | True or false: a statement that targets the common misconception about this Article. | Choice | A, B |
| 4 | On a grey page: tap a passage that is the Constitution's own words, then one that is Nyayam's explanation. | Two taps, classified automatically | B |
| 5 | Is the illustrative situation on this page a case a court has decided? | Choice | B |
| 6 | Which Part of the Constitution is Article N in? | Free text | A, B |
| 7 | Name another Article that can switch this right off, suspend its enforcement, or protect laws from it. | Free text | A, B |
| 8 | Has the text of Article N changed since 1950? If so, how? | Free text | A, B |
| 9 | If this right were violated, where could a person go? | Free text | A, B |

After every task: *How sure are you?* on a scale of 1 to 5.

## Answer keys

The full keys and rubrics are in `src/study/protocol.js` (`KEYS`). They are shown to the moderator beside each free-text answer. In summary:

| | Article 19 | Article 21 | Article 14 |
|---|---|---|---|
| 1 Protects, for whom | Citizens; the freedoms in 19(1)(a)–(e), (g) | Life and personal liberty; every person | Equality before the law and equal protection; any person; the State is bound |
| 1 Clauses | (1), (1)(a)–(e), (1)(g) | the sentence | the sentence |
| 2 Limits | Not absolute: clauses (2)–(6) allow reasonable restrictions on stated grounds | Only "according to procedure established by law" | The text states no exception; 31A and 31C shield certain laws |
| 2 Clauses | (2)–(6) | the sentence | the sentence |
| 3 Statement (all false) | "Freedom of speech is absolute." | "Article 21 can be suspended during an emergency." (Art. 359: "except articles 20 and 21") | "Article 14 protects only citizens." ("any person") |
| 5 Illustration | "A peaceful march is stopped by an order" | "A person is detained" | "A government rule treats two groups of applicants differently" |
| 6 Part | Part III, Right to Freedom | Part III, Right to Freedom | Part III, Right to Equality |
| 7 Other Article | 358, 359 (also 15(5), 31A, 31C, 33) | 359, 22 | 31A, 31C, 359 |
| 8 Changed | Yes (1951, 1963, 1978/79, 2011/12) | No amendment marks | No amendment marks |
| 9 Remedy | Supreme Court (32), High Court (226) | same | same |

The keys say what the edition's text supports. Before the study runs, a legal reviewer must check the keys, together with the draft explanations participants will read (C2).

## Scoring

**Automatic:**
- **Clause pointing:** correct when at least one clause pointed to is in the key and none is outside it.
- **The two voices:** correct when the first tap lands on the law (`.law`, `.desk-law`, `.plain-law`) and the second on Nyayam's explanation (a note, the plain reading, an answer, a reading aid).
- **The illustration question:** correct answer *an illustration*.
- **The true/false statement:** correct answer *false*.

**By the moderator:** each free-text answer is scored *Correct*, *Partly* or *Wrong* against the rubric in the console.

**Accuracy with clause evidence** (the main measure) counts tasks 1, 2, 7 and 9. Tasks 1 and 2 count as correct only when the answer is *Correct* **and** the clauses support it.

## Pass criteria (from the audit)

| Criterion | Pass |
|---|---|
| Accuracy with clause evidence | ≥ 80 % with Nyayam, and ≥ 25 points above plain text |
| Law vs explanation, on the grey page | ≥ 90 % with Nyayam |
| Illustration taken for a decided case | 0 participants |
| Phone vs laptop | Phone accuracy within 10 points of laptop |
| Misconception statement judged correctly | ≥ 90 % with Nyayam |
| Confident (4–5) and wrong | No more with Nyayam than with plain text |

The console computes these live from the sessions on the device: condition A, condition B, and B split by phone and laptop. Sixteen participants show direction, not statistical significance. Report counts as well as percentages.

## Data

- **Kept:** sessions are kept in the browser's local storage on the study device (`nyayam-study.sessions`), and nothing is sent anywhere (C3). Each session holds:
  - the participant code (never a name);
  - the device kind and size;
  - the order;
  - every answer, with its clauses, roles, confidence and time taken;
  - a log of pages and views visited.
- **Export:** export per session or all sessions, as JSON or CSV, from the console.
- **After export:** delete the sessions from the device.
- **Recording:** recordings (screen or audio), if any, only with separate consent.

## Before running

- [ ] Team go-ahead for a citizen study.
- [ ] A legal reviewer checks the answer keys and the draft explanations on Articles 19, 21 and 14.
- [ ] A pilot with 2 people (not counted), to check timing (target 25–35 minutes) and the wording of the tasks.
- [ ] Participants' own phones tested for the task bar (it has been tested at 360 px in Chrome only).

## Known limits of this instrument

- **The two-voices task** classifies taps by the page's markup. A tap on interface text, such as a heading or a button, counts as neither voice and is scored wrong.
- **Condition A** has no search box (a browser's find-in-page still works). Some real legal websites have one.
- **Learning effects:** the order counterbalancing covers learning between the two Articles, but not learning about the Constitution in general.
- **Language:** English only.
