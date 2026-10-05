# W03-10 visual approval: the first Nyayam citizen screens

| | |
|---|---|
| Status | **For team approval.** Open [approval.html](approval.html) in a browser for the visual summary. W03-10 is not DONE; this is the visual direction it will ship with once approved. |
| Branch | `ws1/W03-10-visual-approval`, from `ws1/W03-10-ui-fixtures` (which is cut from `w02-foundation`). Local only: not pushed, not merged. |
| Built with | The production frontend: React 19 (JSX), Vite, Tailwind 4, the W02-08 tokens and motion module, the existing CSP. Same components, no separate mock-up. |
| Data | Contract-shaped JSON fixtures ([frontend/src/fixtures](../../../../frontend/src/fixtures/README.md)). Not connected to the API. **Nothing shown is legal content.** |
| Open decision | DEC-049 (O-5) stays open: these screens use only native controls, and need no dialog or disclosure widget. |

## How to open it

```bash
cd frontend
npm run build
npm run preview -- --port 4173 --host 127.0.0.1
```

Then open <http://127.0.0.1:4173/review>. That page links every screen and state. The dark preview bar on every page can:
- switch the sample response;
- **Mark draft copy**, which outlines wording that is not yet approved;
- open the screen index.

The bar exists only while the app runs on fixtures.

| Screen | Route |
|---|---|
| First-use disclaimer | `/` |
| Situation input: empty / with text / too short / too long | `/describe`, `/describe?seed=example`, `/describe?seed=too-short`, `/describe?seed=too-long` |
| Situation input: service error | `/describe?sample=error&seed=example`, then press Continue |
| Decision: confident match | `/understand?sample=accept&seed=example` ("No, show other options" opens the choices) |
| Decision: unclear match | `/understand?sample=clarify&seed=example` |
| Decision: not covered | `/understand?sample=out_of_scope&seed=example` |
| Choose from the list / none of these | `/choose`, `/not-covered` |
| Transition after a choice | `/confirmed?seed=confirmed` |
| Where the prototype ends | `/preview/next` |

## Design rationale

**One civic, calm system, not a dashboard.**
- The existing tokens carry the whole design: navy for identity and the primary action, ink for text, cool slate surfaces, one accessible focus blue.
- Saffron is used for one thing only: where you are.
- No gradients, glass, illustrations or legal imagery.
- System fonts only (constraint C3/C6). Hierarchy comes from the type scale, plus one new display size for page titles on large screens.

**The memorable element is the path.**
- From 1024 px, a vertical rail sits beside the content: Describe, Confirm, Questions, Your route. Each stage has a one-line summary, and the current stage has a saffron node and "You are here".
- Below 1024 px, the same list becomes a four-part path above the content.
- It is one component and one DOM, restyled by breakpoint.
- This is the visual language W05-08 extends into the journey rail with step cards (U6: "you are here" in text, `aria-current="step"`).

**One column, one edge, one primary action.**
- Content sits in a 40rem column (about 70 characters), left-aligned on the same edge on every screen.
- Every decision screen has the same top: Back, the question, a short lead, and the citizen's own words.
- Choices are full-width rows. Selection shows as a filled radio plus a navy border and tint, never colour alone.
- Exactly one primary button per screen, with the alternative as a secondary button.

**Honest by construction.**
- The approved disclaimer leads the first page and stays in every footer.
- The citizen always confirms; nothing is pre-selected; no confidence number is shown.
- The transition screen says the route is built after the questions and that nothing has been worked out yet.
- "Not covered" is never a dead end.
- Draft wording is marked, not passed off as approved.

**Motion follows the project rules, not a generic recommendation.**
- The baseline (§6.3) requires the clarification and the confirmation of the situation to be instantly readable. So **content never animates**.
- Continuity comes from the persistent rail: on a stage change, the progress fill and the stage marker move in 240 ms. That is the `enter-exit` motion token, the M0 use "highlighting the current step", done with interruptible CSS transitions.
- Choices answer in 120 ms (the `feedback` token). Buttons scale to 0.96 on press.
- With reduced motion (the device setting or the in-app toggle) all of it is instant, and the text is identical.

## Screenshots

These are actual renders of the production build in Chrome, with reduced motion so every frame is settled. They are in [desktop-1440/](desktop-1440/) and [mobile-375/](mobile-375/).

Every screen was also checked at 1024, 768 and 360 px. To regenerate all widths, run `frontend/scripts/approval-screenshots.mjs`.

| # | Screen | Desktop 1440 | Mobile 375 |
|---|---|---|---|
| 1 | First-use disclaimer | [view](desktop-1440/01-disclaimer.png) | [view](mobile-375/01-disclaimer.png) |
| 2 | Input, empty | [view](desktop-1440/02-input-empty.png) | [view](mobile-375/02-input-empty.png) |
| 3 | Input, with text | [view](desktop-1440/03-input-filled.png) | [view](mobile-375/03-input-filled.png) |
| 4 | Input, too short | [view](desktop-1440/04-input-error.png) | [view](mobile-375/04-input-error.png) |
| 5 | Input, too long | [view](desktop-1440/05-input-too-long.png) | [view](mobile-375/05-input-too-long.png) |
| 6 | Input, service error | [view](desktop-1440/06-input-service-error.png) | [view](mobile-375/06-input-service-error.png) |
| 7 | Decision, confident match | [view](desktop-1440/07-decision-accept.png) | [view](mobile-375/07-decision-accept.png) |
| 8 | Decision, other options, no choice yet | [view](desktop-1440/08-decision-accept-options.png) | [view](mobile-375/08-decision-accept-options.png) |
| 9 | Decision, unclear match, one selected | [view](desktop-1440/09-decision-clarify-selected.png) | [view](mobile-375/09-decision-clarify-selected.png) |
| 10 | Decision, not covered | [view](desktop-1440/10-decision-out-of-scope.png) | [view](mobile-375/10-decision-out-of-scope.png) |
| 11 | Choose from the list | [view](desktop-1440/11-choose.png) | [view](mobile-375/11-choose.png) |
| 12 | None of these | [view](desktop-1440/12-not-covered.png) | [view](mobile-375/12-not-covered.png) |
| 13 | Transition: situation confirmed | [view](desktop-1440/13-transition-confirmed.png) | [view](mobile-375/13-transition-confirmed.png) |
| 14 | Screen index (review aid) | [view](desktop-1440/14-review-index.png) | [view](mobile-375/14-review-index.png) |

## Fixture data

| File | Used for |
|---|---|
| `situation-accept.json`, `situation-clarify.json`, `situation-out-of-scope.json` | The three decision screens (`POST /situations` shapes) |
| `questions-LE-CONS-0001.json` | The transition screen's "Next: a few short questions" |
| `life-events.json` | Choose from the list (the five DEC-002 situations; descriptions are sample text) |
| `legal-aid.json` | Free legal help (sample entry, pending WS4 review) |
| `meta.json` | The `meta` block, including the approved disclaimer |

The sample description used by the review links is: "I bought a mixer grinder online. It stopped working after two days. The seller says the warranty does not cover it and refuses to replace it or refund my money." It is sample text, not a real case.

## Copy status

| Approved wording (never reworded) | Draft wording (outlined by "Mark draft copy") |
|---|---|
| The disclaimer (report §18.1) | "What Nyayam does" and "What Nyayam does not do" |
| The privacy warning (SECURITY_SPECIFICATION §6) | The storage sentence on the first page, and the consent explanation |
| The five situation names (DEC-002) | The input hint ("It helps to say…"), the decision leads, the not-covered lead |
| Decision behaviour (API_SPECIFICATION §2: always confirm; options + "none of these"; legal aid on out-of-scope) | Life-event descriptions, the legal-aid entry, the transition screen's question list and route sentence |

The remaining UI microcopy follows the wireframes; per wireframes §"Open for the WS1 review", its exact wording is WS1's.

## Component inventory

| Primitive | File | Used by |
|---|---|---|
| Page shell: skip link, preview bar, header, rail/path column, content column, footer | `components/AppShell.jsx` | Every screen |
| Progress rail (desktop) / path (below 1024 px) | `components/FlowProgress.jsx` | Every flow screen |
| Page title (focus on navigation, document title) | `components/PageHeading.jsx` | Every screen |
| Type and surface styles: `TITLE`, `LEAD`, `HEADING`, `PANEL` | `components/styles.js` | Every screen |
| Buttons (`BUTTON.primary`, `BUTTON.secondary`) and `TEXT_LINK` | `components/styles.js` | Every screen |
| Text field style (`FIELD`) | `components/styles.js` | Situation input |
| Choice rows: native radio group, validation, focus to the first option | `components/ChoiceForm.jsx` (+ `CHOICE` style) | Decisions, choose |
| Notice: privacy, error (alert + focus), success | `components/Notice.jsx` | Disclaimer, input, decisions, choose |
| Disclaimer statement: lead and footer | `components/DisclaimerStatement.jsx` | Disclaimer page, footer |
| Back link | `components/BackLink.jsx` | Decisions, choose, transition |
| The citizen's own words, with Edit | `components/DescriptionRecap.jsx` | Decisions, transition |
| Legal-aid pointer | `components/LegalAidPointer.jsx` | Not covered (decision and page) |
| Icons (inline SVG, currentColor) | `components/icons.jsx` | Notices, rail, back, transition |
| Preview bar, screen index, prototype end | `components/PreviewBar.jsx`, `pages/ReviewPage.jsx`, `pages/PreviewEndPage.jsx` | Review aids (fixtures only) |

New design tokens (`src/index.css`, each covered by contrast tests): `--color-surface-note`, `--text-display`. These sit beside the tokens added earlier in W03-10: `--color-danger`, `--color-navy-strong`, `--color-surface-selected` and `--radius-control`.

## Results

**Accessibility**
- **axe-core, all rules including colour contrast:** 0 violations on every seeded screen, on desktop and on a 360 px phone. In jsdom, 0 violations on 9 more states.
- **Keyboard path tested:**
  - the skip link comes first;
  - focus moves to the new title after each navigation;
  - choices use arrow keys;
  - a failed request moves focus to its alert.
- **Targets:** 44 px for buttons, choice rows, the consent row and the back link. The consent row and choice rows are each one target.
- **Colour is never the only cue:** "You are here" and "Step n of 4" are text; selection shows a filled radio; errors have an icon and text.
- **Reflow:** no horizontal scroll at 1440, 1024, 768, 375 or 360 px on every screen, or at 320 px along the main path (disclaimer, input with errors, not covered, the list).

**Unit tests:** 113 passed, 0 failed, lint clean. These include flow, axe, fixture-contract, token-contrast and repository-policy tests (no TypeScript, no external URLs, the CSP unchanged).

**Browser tests**
- 41 passed and 5 skipped by design, on desktop and a 360 px phone, against the production build with the production CSP.
- The suite repeated 4 times: 164 of 164. The focus tests repeated 15 times: 105 of 105.
- One earlier run showed 2 focus-assertion failures that did not reproduce in any later run.

**Bundle:** initial JS **86.6 KB brotli of the 90 KB budget**.
- That was 84.2 KB on the W03-10 branch and 78.8 KB before W03-10.
- Route splitting was tried: it saved only 1.0 KB, because the screens are small, so it was not kept.
- The weight that matters later is the W05-08 journey, which should be a lazy route.

## From prototype to production W03-10

On approval:
1. Finalize the outlined draft copy: WS1 for the microcopy, WS4 for the claims about what Nyayam does and stores.
2. Keep every component and style as is. They are the production components.
3. When the real API client replaces the fixtures (W04-11), the review aids switch off on their own: the preview bar, seeding, and "Mark draft copy" are all tied to the fixture client. Remove the `/review` and `/preview/next` routes then.
4. Point "Continue to the questions" at the W04-10 question screen.
5. Take the legal-aid pointer from the API once W03-11 defines it.
6. Settle DEC-049 (O-5) before W04-10 needs a disclosure ("Why we ask").

**Concerns to note**
- Bundle headroom is 3.4 KB.
- The preview bar is three rows tall on phones; it is review chrome only.
- The start page's "What happens next" list is hidden from 1024 px, where the rail shows the same path.
