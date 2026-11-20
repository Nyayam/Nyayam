# W03-10 status — UI on fixtures: situation input, decision screens, first-use disclaimer

| | |
|---|---|
| Task | W03-10 (MEP §26; BACKLOG E6-1, E6-2, E6-8). Owner WS1. Dependencies W02-08 and W01-11 are both DONE. |
| Branch | `ws1/W03-10-ui-fixtures`, from `w02-foundation` at `9d256c4`. In `main` from 20 Nov 2026, through `ws1/landing-entry` (addendum of 20 Nov 2026). |
| Built by | Swastik Singh (WS2 lead), in parallel with WS1's availability. **WS1 review is still required**; nothing here records a WS1 approval. |
| Status | **IN PROGRESS.** The pages run on sample data, and WS1 review is still required. First recorded as DONE on branch `ws1/W03-10-ui-fixtures`; the visual-approval pass reopened it. Merged into `main` on 20 Nov 2026 on the lead's go (DEC-064), without WS1 review and before Week 3's Gate 2 dependency (MEP §7) was signed. |

## What was built

Implemented from the wireframes (W01-11 §0–§2), baseline U3/U11/U16 and API_SPECIFICATION §2/§5:

- **Start page.** The first-use disclaimer, as a page rather than a dialog (wireframes §0). It shows the approved text, what happens next and the privacy warning. It is acknowledged once per browser session (sessionStorage, DEC-047), and flow pages redirect to it until then. The footer still shows the disclaimer on every page.
- **Describe page:**
  - a labelled field with a linked character counter (code points after NFC and trim, as the server counts);
  - errors under 3 and over 1,000 characters, shown on submit and updated while typing; nothing is truncated;
  - the PII warning, with the SECURITY_SPECIFICATION §6 text verbatim;
  - an unticked consent box;
  - on a failed check, the text is kept and the manual list is offered.
- **Understand page** (`accept`, `clarify`, `out_of_scope`):
  - The citizen always confirms; nothing is pre-selected and the confidence is not shown.
  - "No, show other options" lists the remaining options.
  - `clarify` and `out_of_scope` offer "none of these" and "describe it differently"; `out_of_scope` adds the legal-aid pointer.
- **Choose page:** the manual list (`GET /life-events`, risk R4), always reachable.
- **Not covered:** said plainly, with legal aid and two ways back. Never a dead end.
- **Confirmed:** the chosen situation, with a way to change it, and the number of questions that come next. The question screens are W04-10, and the page says so.

Every new screen has no motion (MEP §8 stages 1 and 3; baseline §6.3). After an in-app navigation, focus moves to the page heading.

## DEC-049 (O-5): left open

DEC-049 is still awaiting WS1 and team confirmation (DECISIONS.md O-5, "before W03-10"). This task does not settle it.

- W03-10 needs no dialog and no disclosure widget. The disclaimer is a page by design (wireframes §0). "Choose your situation" is a page. "Why we ask" is a disclosure, but it belongs to W04-10.
- The controls used are plain native elements, which every option under DEC-049 keeps: `<fieldset>` with radios, a checkbox, a textarea, buttons, links and one `<select>` in the preview bar.
- No headless UI library was added.
- O-5 still decides the dialog and disclosure primitives for W04-10 (why we ask) and W06-06 (citation dialog).

## Fixtures

See `frontend/src/fixtures/README.md`. The fixture shapes follow API_SPECIFICATION. Three shapes are **proposals for W03-11**, because the API does not define them yet:

- the `GET /life-events` wrapper;
- how the legal-aid pointer reaches the screens;
- the response to "none of these".

One more gap for W03-11: the manual path confirms a life event without a `situation_id`, but `POST /situations/{id}/confirm` needs one. The legal-aid text is marked as a sample pending WS4 review. No legal statements were written.

## Evidence

- **Unit:** 105 passed (64 before).
  - 20 flow tests, 9 axe-core tests across all screens and states, 8 fixture-contract tests, and 2 new token tests.
  - 7 deliberate code mutations were each caught.
- **Browser** (production build, production CSP, desktop and 360 px): 35 passed, 3 skipped by design (keyboard-only on desktop; 320 px reflow runs once). The suite checks:
  - axe with every rule, colour contrast included, on every screen and error state;
  - no CSP violation and no request off the origin;
  - the situation text is not sent or stored;
  - a keyboard-only path;
  - 44 px targets;
  - no horizontal scroll at 360 px and 320 px;
  - identical text with reduced motion, and only short, finite feedback transitions otherwise.
- **Bundle:** initial JS 84.2 KB brotli of the 90 KB budget (78.8 KB before; +5.4 KB). See the finding below.
- **Tokens:** `--color-danger`, `--color-navy-strong`, `--color-surface-selected` and `--radius-control` were added, each covered by contrast tests.

## Findings for later tasks

1. **Bundle headroom is 5.8 KB.** W04-10 and W05-08 should split by route (lazy screens) before adding the journey.
2. **Open WS1 review question** (wireframes): a separate start page or one combined with the input. It is built as a separate page, the wireframe default.
3. The progress path marks "Describe" as done on the manual path too. That is acceptable for W03-10; revisit when W05-08 turns the path into the journey rail.

## Addendum — 5 Oct 2026: visual-approval prototype

Branch `ws1/W03-10-visual-approval`, from `ws1/W03-10-ui-fixtures`. The approval package, with routes, rationale, screenshots, inventory and results, is [docs/design/approval/W03-10/](../design/approval/W03-10/README.md).

- **Visual system:**
  - a progress rail beside the content from 1024 px, and the path above it below 1024 px;
  - shared primitives for titles, leads, panels, buttons, fields, choices and notices;
  - a Back link and the citizen's own words on every decision screen;
  - a transition screen after a choice.
- **Motion:** only the rail moves on a stage change (240 ms, CSS, instant under reduced motion). Content never animates (baseline §6.3).
- **Review aids (fixtures only):** a preview bar to switch the sample response and mark draft copy; a screen index at `/review`; seeded deep links.
- **Results:**
  - unit tests 113 passed;
  - browser tests 41 passed, 5 skipped by design;
  - axe 0 violations, contrast included, on every screen on desktop and at 360 px;
  - no overflow at 1440, 1024, 768, 375 or 360 px;
  - initial JS 86.6 of 90 KB brotli.
- **Not done:** draft copy review (WS1 and WS4), the WS1 review itself, and DEC-049 (O-5), which W04-10 needs. W03-10 stays IN PROGRESS until the team approves the direction.

## Addendum — 5 Oct 2026: direction 1 rejected; direction 2 for approval

- **Direction 1** (commit `37fdf00`) was rejected by the product lead: technically solid, but visually a formal portal.
- **Direction 2** ("the Nyayam thread") rethinks the experience from the product's purpose, which is to make law understandable. The engineering foundation is unchanged: routing, fixtures, client, flow state, CSP, motion rules and tests.
- **What changed:**
  - a welcome with a night moment;
  - a writing sheet as the hero;
  - situation cards over native radios;
  - the citizen's words in a story column;
  - a "we understand you" transition with the next stages as a thread;
  - the journey thread in the header;
  - a showroom with real previews;
  - a display serif for meaning and story (system fonts only);
  - new role tokens (canvas, sunken, control, thread, night), with every pair measured.
- **Motion:** the approved M0 uses only (the thread fills, cards lift, options reveal; CSS, instant under reduced motion). Explanatory motion (M1) is designed but not built, pending DEC-045 approval.
- **Results:**
  - unit tests 117 passed;
  - browser tests 41 passed, 5 skipped by design;
  - axe 0 violations, contrast included, on every screen on desktop and at 360 px;
  - no overflow at 1440, 1024, 768, 375 or 360 px, or at 320 px on the main path.
- **Bundle:** initial JS 87.2 of 90 KB brotli. Later screens are lazy chunks, prefetched in idle time.
- **Package:** [docs/design/approval/W03-10/](../design/approval/W03-10/README.md). W03-10 stays IN PROGRESS until the team approves.

## Addendum — 20 Nov 2026: what is in `main`

- **The screens.** The W03-10 screens reached `main` through `ws1/landing-entry` (DEC-065). They are this branch's screens, at `/start` onwards, in the landing page's look (`docs/status/LANDING_ENTRY_STATUS.md`).
- **Direction 2 is in `main` as a record only** (the lead's choice, 20 Nov 2026). `ws1/W03-10-visual-approval` is merged so that its approval package, [docs/design/approval/W03-10/](../design/approval/W03-10/README.md), and the addenda above are kept.
  - Its page code is not in `main`. It stays in the branch history at `3d9e412`.
  - The package's `/review` screen index and its previews were part of that code. Its links to them do not work in `main`.
- **Not recorded:** a team approval of any visual direction, or a WS1 review. The lead chose the landing page's look for the flow under DEC-065.
