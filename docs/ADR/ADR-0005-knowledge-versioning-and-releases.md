# ADR-0005: Versioned knowledge objects and immutable knowledge releases

- **Status:** Accepted — 24 September 2026 (team/mentor approval recorded in [DECISIONS.md](../DECISIONS.md))
- **Date:** 2026-09-24

## Context

Report §17.2 requires statuses (Draft, In Review, Published, Superseded), version numbers, and history instead of overwrites. Two further needs appeared while designing the journey engine:

1. **Consistency.** A journey combines many objects. If a reviewer publishes a new version of step 3 whose `NEXT_STEP` edges point to a step that is still in draft, a citizen could see a broken or mixed journey.
2. **Reproducibility.** For correction and audit ("the platform told me X on 3 March") we must know exactly which content versions produced a response.

## Options considered

| Option | For | Against |
|---|---|---|
| A. Per-object publishing only (latest published version of each object is live) | Simplest | Mixed-version journeys possible; responses not reproducible |
| **B. Per-object versions + release snapshots** | Consistent journeys; one id per response; rollback = re-activate previous release | One more concept (release) for the content team |
| C. Git-based content (YAML files; a release = a commit) | Free history, diff and PR review | Non-technical reviewers must use Git; the admin console (an MVP requirement, FR15–FR17) would have to write commits |
| D. Temporal tables (valid-time ranges on every row) | Point-in-time queries | Complex queries everywhere; overkill |

## Decision

**Option B.** Each `(id, version)` row has its own status. A **release** is an immutable list of `(id, version)` pairs. Exactly one release is `active`. Activating a release runs graph integrity rules G1–G9 on the snapshot and fails atomically if any rule fails. Journey and explanation responses carry `release_id`.

## Reason

It solves consistency and reproducibility with one small concept, and rollback becomes a pointer change rather than a data repair.

## Trade-offs

- Reviewers must understand "approve version" vs "publish release". Mitigation: the console's publish action creates a release automatically from all approved versions by default, so for most edits it is one click.
- Storage grows with every version. Negligible at this scale.

## Consequences

- Partial unique index: at most one `published` version per `id`.
- Releases are append-only; nothing is deleted. Withdrawal is a new release without the object.
- The retrieval index is tied to a release: passages are embedded when their source version is published, and retrieval filters by the active release's source versions.
