# YAML draft format and `ks validate`

Owner: WS2 (tooling), for WS4 (authors). Decisions: [ADR-0011](../docs/ADR/ADR-0011-content-authoring-bootstrap.md) (YAML is an *import* format; the database is the system of record), [KNOWLEDGE_MODEL.md](../docs/KNOWLEDGE_MODEL.md) (what the fields mean). Implemented in W02-03, W02-05 and W02-06 (`backend/app/knowledge/`).

## 1. Run the validator

```sh
cd backend
uv run ks validate ../content                 # every YAML file under content/: schema, then G1-G9
uv run ks validate --schema-only FILE.yaml     # one file on its own (skips the cross-file rules)
uv run ks validate --release ../content        # release rules: everything published, no verify: items
uv run ks schema --out ../content/schema       # regenerate the editor JSON Schemas after a model change
```

It reads local files only. Exit code 0 means no problems; 1 means problems (CI fails); 2 means a usage error.

Every problem is one line that names the file, line, object, field and rule:

```text
content/consumer_refund/steps.yaml:41: [SCHEMA] PR-CONS-0003 payload.step_kind: Input should be 'prepare', 'contact', ...
content/consumer_refund/steps.yaml:88: [G7] PR-CONS-0004 dead end for LE-CONS-0001 when seller_replied='no': no branch applies
```

## 2. Files

| Kind | Where | Shape |
|---|---|---|
| Objects | `content/<life_event>/*.yaml` | A YAML **list** of knowledge objects (KNOWLEDGE_MODEL §9 is an example) |
| Passages | `content/sources/passages/<SOURCE-ID>-v<version>.yaml` | A mapping: `source_id`, `source_version`, `passages` (id, locator, heading, verbatim `text`, `text_sha256`, `ordinal`) |
| Golden journeys | `content/<life_event>/golden/S<n>-<name>.yaml` | A mapping with `scenario`: see [docs/qa/GOLDEN_JOURNEYS.md](../docs/qa/GOLDEN_JOURNEYS.md) (W02-11) |

The validator checks all files together, so a Condition in one file can use a question from a life event in another.

## 3. Rules for YAML drafts

- **Drafts only.** `status: draft`. Review and publishing happen in the database, never in YAML (rule `Y1`).
- **No system fields:** `authored_by`, `reviewed_by`, `review_checklist`, `created_at` and `updated_at` are set by the system (rule `Y2`).
- **`based_on_version`** (optional, a whole number, rule `Y3`) is the version you edited from. From W03-02, `ks import` uses it to refuse overwriting newer database edits.
- **Open legal facts go in `verify:`**, a list of questions such as `verify: ["Which rule sets the operative pecuniary limit?"]` (MEP §9.1). An object with open `verify:` items can be drafted and reviewed but never published, and `--release` fails on it.
- **Unknown fields are errors.** A misspelt field is reported, never ignored.
- **Plain summaries** may contain URLs only on the official allow-list (SECURITY_SPECIFICATION §11).
- **YAML 1.2 booleans.** Only `true` and `false` are booleans; `yes`, `no`, `on` and `off` stay text. That is why `value: yes` in a Condition means the answer "yes".
- **No anchors or aliases** (`&name`, `*name`), no duplicate keys, and files of at most 1 MB.
- **An edge's condition:** a `NEXT_STEP` edge may carry `applies_if: CD-…`. This is how KNOWLEDGE_MODEL §3 expresses "APPLIES_IF from a NEXT_STEP edge".

## 4. Rules reported

| Rule | Meaning |
|---|---|
| `YAML` | The file cannot be read (syntax, duplicate key, alias, wrong top-level shape, size) |
| `SCHEMA` | One object breaks KNOWLEDGE_MODEL §2/§7.1: a required field, length, enum, id prefix, relationship triple, edge property or Condition expression |
| `Y1`–`Y3` | YAML-only rules (§3 above) |
| `DUP` | The same id appears twice in the set |
| `REF` | A referenced id (relation target, `life_events`, `entry_step`, `applies_if`, `amended_by`) is missing or has the wrong type |
| `REL` | (`--release` only) an object is not `published`, or has open `verify:` items |
| `G1`–`G9` | Graph integrity rules, KNOWLEDGE_MODEL §3.2 |
| `GJ` | A golden journey refers to something that is not in the set, or to an impossible answer or relation |

How the rules are interpreted where §3.2 is not explicit (full text in `backend/app/knowledge/integrity.py`):

- **G1:** the single `HAS_PROCEDURE` edge must also equal `payload.entry_step`.
- **G4, draft mode:** the cited Source may still be a draft, but not superseded or withdrawn. **Release mode:** it must be published.
- **G6** also rejects values no answer can take (for example `eq: onlien`) and ordering operators (`lt`, `lte`, `gt`, `gte`) on questions whose answers are not numbers.
- **G7:** a decision point is a step with two or more `NEXT_STEP` edges. A branch applies when the edge's `applies_if` and the target step's own `APPLIES_IF` both hold. Every combination of answers, including "not answered", is tried. With every fact answered, some branch must be TRUE. With a fact unanswered, some branch must be TRUE or UNKNOWN (shown to the citizen as "may apply").
- **G8** is applied to drafts too: a draft citing a superseded or withdrawn Source could never be published.

## 5. Editor autocompletion (VS Code)

Install the Red Hat YAML extension and put this first line in each file (adjust the relative path):

```yaml
# yaml-language-server: $schema=../schema/knowledge-objects.schema.json
```

The schemas in `content/schema/` are generated from the Pydantic models. CI fails if they are out of date (`ks schema --check`). They describe single-object fields; the graph rules still need `ks validate`.

## 6. Example

A complete, fictional graph that passes every rule is in [`backend/tests/fixtures/knowledge/valid/`](../backend/tests/fixtures/knowledge/valid/). One file per error class is in `.../invalid/`, and each states the rule and field it must trigger. The fixtures are test data, **not legal content**.
