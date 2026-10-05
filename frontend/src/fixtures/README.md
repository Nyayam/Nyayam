# Citizen-flow fixtures (W03-10)

Week 3 builds the citizen UI against JSON fixtures, not the live API (MEP §7 Week 3, "WS1 builds against JSON fixtures"). `src/api/fixtureClient.js` serves these files. W04-11 replaces it with the real API client and its Zod contract tests. The screens only use the client's three methods, so they do not change when it is replaced.

**Nothing here is legal content.** Life-event names are the five approved MVP situations (DEC-002). Every other text is sample UI data, written to exercise the screens. Text that will come from the reviewed release, such as the legal-aid pointer and question wording, is marked as a sample.

## Files and the contract they follow

| File | Shape | Contract |
|---|---|---|
| `situation-accept.json`, `situation-clarify.json`, `situation-out-of-scope.json` | `POST /situations` 200 body, without `meta` | API_SPECIFICATION §2 (example values for `accept`) |
| `meta.json` | The `meta` block added to every response | API_SPECIFICATION §1 |
| `questions-LE-CONS-0001.json` | `questions` of the `POST /situations/{id}/confirm` 200 body | API_SPECIFICATION §2 (example values) |
| `life-events.json` | `GET /life-events` body: `{ "life_events": [ { id, slug, display_name, description } ] }` | API_SPECIFICATION §5 lists the fields; the wrapper is **proposed** here for W03-11 |
| `legal-aid.json` | `{ sample, name, description }` | **Proposed** for W03-11: the API does not yet say how the legal-aid pointer reaches the citizen screens (U16) |

`POST /situations/{id}/confirm` with `life_event_id: null` ("none of these") returns `{ "life_event": null, "questions": [] }` here. The API says only that it "returns out_of_scope guidance", so this shape is also a proposal for W03-11.

## Choosing a sample in the running app

The preview bar at the top of every page selects the sample response: `accept`, `clarify`, `out_of_scope` or `error`. A link can pre-select one with `?sample=clarify`. The bar exists only while the app runs on fixtures.

## Review links (visual approval)

Two more query parameters exist only on fixtures. Each is read once, when the app starts.

- `?seed=` opens a screen directly in a given state:
  - `example`: a sample description and the selected sample response;
  - `confirmed`: a confirmed consumer situation;
  - `too-short` and `too-long`: the input with its error shown.
- **Mark draft copy** in the preview bar outlines wording that is not yet approved (`data-copy="draft"`).

`/review` lists every screen with these links. When the real client replaces the fixtures, the bar, the seeds and the marking switch off with it.
