# Nyayam — Knowledge Model

| | |
|---|---|
| Status | **Approved — 24 September 2026** (team/mentor approval recorded in [DECISIONS.md](DECISIONS.md)) |
| Owners | Legal knowledge (primary), Backend (schema implementation) |
| Related | [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md), [ADR-0004](ADR/ADR-0004-knowledge-graph-in-postgres.md), [ADR-0005](ADR/ADR-0005-knowledge-versioning-and-releases.md), [FIRST_VERTICAL_SLICE.md](FIRST_VERTICAL_SLICE.md) |

This document defines *what* legal knowledge Nyayam stores, *how* the pieces relate, and the rules that keep it correct, reviewable and citable. It implements report §15 (Data/Knowledge Architecture) and §17 (Legal Knowledge Management).

---

## 1. Design principles

1. **Knowledge is data, not code.** Adding a life event must not require a code change (report NFR "Scalability").
2. **Every legal statement is citable.** Every knowledge object except `Source` must link to at least one `Source` through `CITES`, and preferably to a specific `Passage` (section/clause/page).
3. **Only published content is visible to citizens.** The journey engine and retrieval service read *only* from a published release. Drafts are invisible to them (report §17.3).
4. **Nothing is overwritten.** Every change creates a new version. Old versions stay in history.
5. **Two-person rule.** The person who publishes a version cannot be the person who authored it.
6. **The model is deliberately small.** Nine object types and a fixed set of relationship types. New types need an ADR.
7. **Plain language is authored and reviewed, not generated.** Each object carries a human-written `plain_summary`. The explanation layer may re-phrase it, but the reviewed summary is the baseline the citizen always sees (see [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §8).

---

## 2. Object types

Every object shares a **common header**; each type then adds its own fields (the **payload**).

### 2.1 Common header (all types)

| Field | Type | Required | Rule |
|---|---|---|---|
| `id` | string | yes | Stable, never reused. Format in §4. |
| `type` | enum | yes | One of the nine types below. |
| `version` | integer ≥ 1 | yes | Incremented on every change. `(id, version)` is unique. |
| `status` | enum | yes | `draft`, `in_review`, `published`, `superseded`, `withdrawn` (§6). |
| `title` | string ≤ 120 | yes | Short, citizen-readable. |
| `plain_summary` | string ≤ 600 | yes (except `Source`, `Condition`) | Plain-language text shown to citizens. Must be traceable to the cited source. |
| `life_events` | list of LifeEvent ids | yes (except `Source`, `Authority`) | Which life events this object belongs to. Shared objects list several. |
| `jurisdiction` | string | yes | `IN` (central) or an ISO 3166-2:IN state code such as `IN-DL`. |
| `language` | string | yes | `en` for the MVP. Translations are separate versions with the same `id` and a different `language` (extended scope). |
| `authored_by` | user id | yes | Set by the system. |
| `reviewed_by` | user id | when `published` | Must differ from `authored_by`. |
| `review_checklist` | object | when `published` | Completed checklist (§7.3). |
| `valid_from` / `valid_to` | date | optional | Legal validity window, if the source states it. |
| `next_review_due` | date | yes | Content past this date is flagged (FR17). Default: the earliest `next_review_due` of its cited sources. |
| `change_note` | string | yes for version > 1 | Why this version exists. |
| `created_at`, `updated_at` | timestamp | yes | Set by the system. |

### 2.2 Type-specific payloads

| Type | Purpose | Required payload fields | Optional payload fields |
|---|---|---|---|
| **LifeEvent** | A citizen situation the platform supports. | `slug` (e.g. `consumer_refund`), `display_name`, `description`, `clarifying_questions` (list, §2.3), `entry_step` (Procedure id), `out_of_scope_notes` | `synonyms` (for search), `related_life_events` |
| **Right** | Something the citizen may be entitled to. | `statement` | `limits` (plain text of stated limits), `holder` (e.g. "consumer") |
| **Duty** | Something the citizen is responsible for doing or providing. | `statement` | `consequence_if_missed` (only if the source states it) |
| **Procedure** (a *step*) | One step of the process. | `action` (imperative, e.g. "Send a written complaint to the seller"), `step_kind` (`prepare`, `contact`, `file`, `wait`, `decide`, `escalate`, `outcome`), `optional` (bool) | `expected_outcome`, `tips` (reviewed), `channel` (`online`, `offline`, `either`), `why_it_matters` (≤ 200 chars, reviewed like `plain_summary`, must be supported by a passage the step cites; if no source supports a reason it stays empty and the UI falls back to `expected_outcome` and linked Timeline/Duty text — added 24 Sep 2026, DEC-022) |
| **Document** | Evidence or a form the citizen should keep or submit. | `name`, `purpose` | `mandatory` (bool, only if the source says so), `format_notes` |
| **Authority** | Office, forum, helpline or portal. | `name`, `authority_kind` (`court`, `commission`, `police`, `helpline`, `portal`, `department`, `legal_aid`), `contact_channels` (list of `{kind, value, verified_on}`) | `jurisdiction_rule` (plain text), `hours` |
| **Timeline** | A time rule stated by a source. | `statement` (e.g. "within two years from the cause of action"), `duration` (`{value, unit}`), `anchor` (what the clock starts from) | `extendable` (bool), `extension_rule` |
| **Condition** | A machine-checkable predicate over clarifying answers. | `expression` (§2.4), `description` (plain text) | — |
| **Source** | An authoritative document in the source register. | `source_kind` (`act`, `rules`, `notification`, `official_portal`, `official_guidance`), `issuing_body`, `url`, `retrieved_on`, `file_sha256`, `authority_rank` (1 = Act/Rules, 2 = official portal, 3 = other official guidance) | `act_number`, `effective_date`, `version_label`, `amended_by` (list of Source ids), `notes` |

Timelines are stored **only when a source states them** (report §15.1). An object must not contain a number, date, amount or duration that is absent from its cited passage — this is checked at review time (§7.3) and by the same number-check the explanation validator uses.

### 2.3 Clarifying questions (part of LifeEvent)

```yaml
clarifying_questions:
  - key: purchase_channel          # fact name used by Conditions
    text: "Where did you buy the product?"
    kind: single_choice            # single_choice | yes_no | amount_band | date_band
    options: [{value: online, label: "Online (website or app)"},
              {value: offline, label: "In a shop"}]
    required: true
    why_we_ask: "Online purchases have an extra step through the platform's grievance officer."
```

Rules: at most **five** questions per life event (report: "a small number"); every question must be referenced by at least one `Condition`, otherwise it does not change the journey and must be removed; free-text answers are not allowed (they would carry personal data and are not machine-checkable). No option may have the value `unknown`: the API adds it to every question as "Not sure" (API_SPECIFICATION §3), and the evaluator reads it as no answer; a Condition tests it with `is_unknown` (added 20 Nov 2026, W03-03 review).

### 2.4 Condition expressions

A Condition is a small, **non-Turing-complete** JSON expression evaluated by the journey engine. No `eval`, no scripting.

```json
{"all": [
  {"fact": "purchase_channel", "op": "eq", "value": "online"},
  {"any": [
    {"fact": "contacted_seller", "op": "eq", "value": "yes"},
    {"fact": "days_since_purchase", "op": "lte", "value": 730}
  ]}
]}
```

Allowed operators: `eq`, `neq`, `in`, `lt`, `lte`, `gt`, `gte`, `is_unknown`. Combinators: `all`, `any`, `not`. Every `fact` must be a `key` of a clarifying question of a life event the Condition belongs to (validated on save). **Unknown facts** evaluate to `unknown`, never `false`; a step guarded by an unknown condition is shown as "may apply — check …", not hidden.

---

## 3. Relationships

Relationships are typed, directed edges between object **ids** (not versions). The edge set itself is versioned with the *source* object of the edge (an edge changes only when its owner gets a new version).

| Relationship | From → To | Cardinality | Meaning | Edge properties |
|---|---|---|---|---|
| `HAS_RIGHT` | LifeEvent → Right | 1..n | Rights relevant to this life event | `order` |
| `HAS_DUTY` | LifeEvent → Duty | 0..n | Citizen responsibilities | `order` |
| `HAS_PROCEDURE` | LifeEvent → Procedure | 1 (entry step) | First step of the journey | — |
| `NEXT_STEP` | Procedure → Procedure | 0..n | Ordered flow; several outgoing edges = decision point | `order`, `label` (e.g. "If the seller does not reply") |
| `APPLIES_IF` | Procedure / Right / Duty / Document / NEXT_STEP edge → Condition | 0..1 | Object or branch applies only if the Condition holds | — |
| `REQUIRES` | Procedure → Document | 0..n | Documents needed for the step | `mandatory` |
| `HANDLED_BY` | Procedure → Authority | 0..n | Who handles the step | `role` (`receives`, `decides`, `helps`) |
| `HAS_TIMELINE` | Procedure / Right → Timeline | 0..n | Time rules for the step or right | — |
| `EXCEPTION` | Right / Procedure → Condition | 0..n | Situations where it does **not** apply | `note` |
| `CITES` | any non-Source → Source | ≥ 1 | Provenance | `passage_id` (preferred), `locator` (e.g. "s. 69(1)"), `quote_sha256` |
| `SUPERSEDES` | Source → Source | 0..1 | Newer source replaces older | `effective_date` |

`HAS_PROCEDURE`, `HAS_TIMELINE` and `EXCEPTION` extend the seven relationships named in the report; they were needed to express the report's own examples (entry step, timelines, "Exception / Condition" object).

### 3.1 Allowed-triple table

The database enforces that only the `(from_type, relationship, to_type)` combinations in the table above can be stored (see [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) `relation_rule`). Anything else is rejected at write time.

### 3.2 Graph integrity rules (checked before publishing a release)

| # | Rule | Why |
|---|---|---|
| G1 | Every LifeEvent has exactly one `HAS_PROCEDURE`. | Journey needs an entry point. |
| G2 | The `NEXT_STEP` graph reachable from the entry step is **acyclic**. | Deterministic ordering; no infinite journeys. |
| G3 | Every Procedure is reachable from some entry step. | No orphan steps. |
| G4 | Every non-Source object has ≥ 1 `CITES` to a `published` Source. | Report §15.1: "Every object must link to at least one Source". |
| G5 | Every `CITES.passage_id` belongs to the cited Source's current version. | Citations must point at text that still exists. |
| G6 | Every Condition references only facts defined by its life events' questions. | No dead conditions. |
| G7 | At every decision point, for every combination of answers, **at least one** outgoing branch applies (or an explicit "unknown" branch exists). | The citizen is never left at a dead end. |
| G8 | No published object cites a `superseded` or `withdrawn` Source. | No outdated citations. |
| G9 | Every clarifying question is used by ≥ 1 Condition. | Questions must change something. |

G2 and G7 are checked by exhaustively enumerating answer combinations; with ≤ 5 questions of ≤ 4 options this is ≤ 1,024 combinations per life event — trivial to check in CI.

---

## 4. Identifiers

```
<TYPE>-<DOMAIN>-<NNNN>
```

| Type | Prefix | Example |
|---|---|---|
| LifeEvent | `LE` | `LE-CONS-0001` |
| Right | `RT` | `RT-CONS-0003` |
| Duty | `DU` | `DU-CONS-0001` |
| Procedure | `PR` | `PR-CONS-0005` |
| Document | `DOC` | `DOC-CONS-0002` |
| Authority | `AU` | `AU-GEN-0004` (shared authorities use `GEN`) |
| Timeline | `TL` | `TL-CONS-0001` |
| Condition | `CD` | `CD-CONS-0002` |
| Source | `SRC` | `SRC-CPA-2019-GAZ` (sources use a readable mnemonic) |
| Passage | `<source mnemonic>-S<section>[-<clause>][-P<part>]` | `CPA2019-S69`, `CPA2019-S2-10`, `CPA2019-S35-P1` |

Domains for the MVP: `CONS` (consumer), `WAGE` (salary), `TEN` (tenancy), `CYB` (cyber fraud), `POL` (police complaint), `GEN` (shared).

Rules: ids are assigned by the system on first save; never reused, even after withdrawal; a citation in a response is `id@version` so it stays reproducible.

---

## 5. Sources and passages

A **Source** is a whole document (an Act, a set of Rules, a portal page). A **Passage** is a citable unit of that source: a section, a definition clause, or a sub-section group. Passages are what retrieval searches and what explanations cite.

| Passage field | Rule |
|---|---|
| `id` | Deterministic from locator (see §4). |
| `source_id`, `source_version` | The exact source version it was cut from. |
| `locator` | Human-readable (`s. 35(1)`, `s. 2(10)`, portal page heading). |
| `heading` | Section heading (margin note) where available. |
| `text` | Verbatim text; no editing except whitespace normalisation. |
| `text_sha256` | Detects silent changes on re-ingestion. |
| `status` | Follows its Source (published only when the Source version is published). |
| `embedding` | Computed at publish time with the pinned embedding model version (see [RAG_SPECIFICATION.md](RAG_SPECIFICATION.md) §3). |

**Chunking rule** (validated in the retrieval experiment, [RETRIEVAL_EVALUATION.md](RETRIEVAL_EVALUATION.md)): one passage per section; definition sections split per defined term; sections longer than ~1,400 characters split at sub-section boundaries; passages longer than the embedding model's window (512 tokens) are split further. Margin notes must be stored as `heading`, not mixed into `text` — the prototype showed that inline margin notes leak into extractive explanations.

**Source currency.** An Act's text alone can be outdated in practice. Example found during this sprint: s. 34(1) of the Consumer Protection Act, 2019 (as published in the Gazette) sets the District Commission's pecuniary limit at one crore rupees; the team's understanding is that this was later changed by rules made under the Act. *This must be verified by the legal-knowledge owner*, and it illustrates why a Source carries `amended_by` and why every Right/Timeline must cite the operative source, not only the parent Act.

---

## 6. Publication states and lifecycle

```
            edit                submit             approve (reviewer ≠ author)
  (new) ──► draft ◄──────────── in_review ──────────────────────► published
              │   request changes    ▲                                 │
              └──────────────────────┘                                 │ new version published
                                                                       ▼
                                   withdraw (reviewer/admin)      superseded
                     published ─────────────────────────────► withdrawn
```

| State | Visible to citizens? | Editable? | Who moves it |
|---|---|---|---|
| `draft` | No | Yes (author, editors) | Editor |
| `in_review` | No | No (locked) | Editor submits; reviewer approves or returns |
| `published` | **Yes**, via the current release | No — changes create a new draft version | Reviewer |
| `superseded` | No (kept for history and old citations) | No | System, when a newer version is published |
| `withdrawn` | No | No | Reviewer/admin, with a mandatory reason |

Constraints: at most **one** `published` version per `id` at any time; publishing version *n+1* moves version *n* to `superseded` in the same transaction; a `withdrawn` object that is still referenced by a published object blocks the release (G4/G8).

### 6.1 Releases

Publishing individual objects is not enough for consistency: a journey built from half-updated content could be wrong. The unit citizens see is a **knowledge release** — an immutable snapshot of `(id, version)` pairs.

- A reviewer publishes a *release* containing one or more approved versions.
- Before a release is activated, the graph integrity rules G1–G9 run on the whole snapshot; any failure blocks activation.
- Every journey and explanation response records `release_id`, so "what did the citizen see?" is always answerable.
- Rolling back = re-activating the previous release (no data is deleted).

---

## 7. Validation

### 7.1 Schema validation (on every save)

Implemented once as typed models (Pydantic) shared by the API, the YAML import tool and CI:

- required fields present, lengths within limits, enums valid;
- `id` prefix matches `type`;
- `plain_summary` contains no URL other than an allow-listed official domain;
- Condition expressions parse and reference known facts;
- relationship triple allowed (§3.1).

### 7.2 Graph validation (before a release is activated)

Rules G1–G9 (§3.2).

### 7.3 Human review checklist (before `published`)

The reviewer — never the author — confirms each item and the checklist is stored with the version:

1. The cited passage exists in the current source version and was opened by the reviewer.
2. Every number, amount, date and duration in `title`, `plain_summary` and payload appears in the cited passage.
3. The `plain_summary` does not state more than the passage (no added promises, outcomes or advice).
4. The object states the jurisdiction correctly; state-specific rules are marked with the state.
5. Language is neutral ("you may", not "you will win") and free of legal advice.
6. `next_review_due` is set.
7. For Authorities: every contact channel was checked on the official site on `verified_on`.
8. For Procedures with `why_it_matters`: the reason is stated or directly supported by a cited passage (same rules as items 2–5).

**Review #2 (release level, DEC-021).** Before a release is activated, a second member — neither the author nor reviewer #1 — spot-checks every approved object in the release candidate against its source and records a sign-off on the release PR. This is a process gate (Gate 3), not a database rule.

---

## 8. Versioning of non-content artefacts

| Artefact | Versioned how | Recorded in each response |
|---|---|---|
| Knowledge content | `release_id` | yes |
| Classifier model | semantic version + training-data hash | yes (`classifier_version`) |
| Embedding model | pinned model name + revision hash | yes (`index_version`) |
| Explanation prompt/template | version string | yes (`explainer_version`) |

Changing the embedding model requires re-embedding all passages and creates a new `index_version`; the old index is kept until the new one is activated.

---

## 9. Example (illustrative only — not reviewed legal content)

```yaml
- id: TL-CONS-0001
  type: Timeline
  version: 1
  status: draft
  title: "Time limit to file a consumer complaint"
  plain_summary: "A complaint should normally be filed within two years from the date the problem arose. A Commission can accept a late complaint if you show a good reason."
  life_events: [LE-CONS-0001]
  jurisdiction: IN
  language: en
  payload:
    statement: "within two years from the date on which the cause of action has arisen"
    duration: {value: 2, unit: years}
    anchor: "date on which the cause of action arose"
    extendable: true
    extension_rule: "if the complainant satisfies the Commission that there was sufficient cause"
  relations:
    - {type: CITES, to: SRC-CPA-2019-GAZ, passage_id: CPA2019-S69, locator: "s. 69(1)-(2)"}
  next_review_due: 2027-03-31
```

The passage text for `CPA2019-S69` was taken from the Gazette copy of the Act during this sprint. The object itself is a **draft**: it must go through the §7.3 review before it can be published.
