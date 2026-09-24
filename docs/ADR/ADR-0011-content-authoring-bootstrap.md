# ADR-0011: YAML draft import to unblock content work before the admin console exists

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24

## Context

Legal knowledge is the critical path ([FEASIBILITY_REPORT.md](../FEASIBILITY_REPORT.md) §8). The admin console (FR15–FR17) cannot be usable before roughly Week 5–6, but the content team must start structuring knowledge in Week 1. If they write in free-form documents, everything must later be re-entered and re-reviewed.

## Options considered

1. Content team waits for the console.
2. Content in spreadsheets, converted later.
3. **Content written as YAML drafts in `content/`, validated by the same schema code, imported into the database as `draft` versions.**
4. Git/YAML as the permanent system of record (the console writes commits).

## Decision

**Option 3.** YAML is an *import format*, not a second source of truth: importing creates or updates **draft** versions in PostgreSQL; review and publishing always happen in the database through the review workflow (API/console). Once the console exists, editors may keep using YAML for bulk work or switch to forms.

## Reason

Content work starts immediately in a structured, machine-validated form. CI runs the schema and graph rules (G1–G9) on the YAML, so structural errors are caught weeks before the console exists. Keeping the database as the only system of record avoids the synchronisation problems of option 4.

## Trade-offs

- Non-technical editors must learn a small YAML format. Mitigation: templates per object type, the validator's error messages name the field and the rule, and one team member pairs with the content owner in Week 1.
- If someone edits a draft in the console and then re-imports an older YAML file, the import would overwrite the draft. Mitigation: import refuses to update a draft whose `updated_at` is newer than the YAML file's `based_on_version` marker.

## Consequences

- `content/<life_event>/*.yaml` with a JSON Schema generated from the Pydantic models (editor autocompletion in VS Code).
- `ks validate` and `ks import` CLI commands; `POST /admin/imports` for the console.
