# Golden journeys — format and workflow (H4, T-JG-01)

| | |
|---|---|
| Task | W02-11 (format and template); real scenarios S1–S6 in W04-07 |
| Owners | WS4 writes and signs the expected journeys; WS6 runs them against the engine |
| Format | One YAML file per scenario: `content/<life_event>/golden/S<n>-<short-name>.yaml` |
| Template | [templates/golden-journey.template.yaml](templates/golden-journey.template.yaml) |
| Model | `backend/app/knowledge/golden.py`; editor schema `content/schema/golden-journey.schema.json` |

## Fields

| Field | Meaning |
|---|---|
| `scenario`, `title` | `S1`…; a short name (the slice's S1–S6 are listed in FIRST_VERTICAL_SLICE §5) |
| `life_event` | The LifeEvent id |
| `answers` | Closed-choice answers by question key. A question that is left out means "not answered", which the engine treats as unknown (KNOWLEDGE_MODEL §2.4) |
| `expected.steps` | The **exact ordered** step list the engine must return. Steps that do not apply are left out. Each step has `applicability` (`applies`, `may_apply` or `already_done`; DEC-018/019), and optionally `unknown_facts` (required for `may_apply`), `applies_because` (Condition ids, A2), `documents`, `authorities` (id + role), `timelines` |
| `expected.decision_points`, `rights`, `duties` | As the journey response lists them (API_SPECIFICATION `GET /journeys`) |
| `sign_off` | `status: draft` until WS4 signs it; then `signed` with `by` and `on`. A signed scenario changes only in a reviewed PR |
| `notes` | Optional free text for reviewers |

## Checks

`ks validate` (rule `GJ`) checks every scenario against the knowledge set:
- the life event, steps, Conditions, documents, authorities and timelines exist;
- each step belongs to the life event;
- documents, authorities (with their role) and timelines are real `REQUIRES`, `HANDLED_BY` and `HAS_TIMELINE` relations of that step;
- rights and duties are `HAS_RIGHT` and `HAS_DUTY` of the life event;
- every answer is a possible answer of its question;
- an answered question is never listed as unknown.

From W04 the engine harness (T-JG-01) compares the engine output with `expected` exactly. From W05 it also compares `applies_because` and `already_done` (T-JG-01/02 extended, baseline §10). A mismatch fails CI.

## Workflow

1. WS4 copies the template, fills it from the **reviewed** objects, and opens a PR (`content(W04-07): …`).
2. WS6 reviews it against the objects and the scenario description. `ks validate` must pass.
3. WS4 sets `sign_off: {status: signed, by, on}` in the same PR.
4. Gate 3 requires at least six signed scenarios for the slice, all passing (TESTING_STRATEGY §15 item 3).
