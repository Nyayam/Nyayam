## What and why

<!-- One or two sentences. Link the board task (e.g. W03-07) and any decision (DEC-0xx). -->

Task: Wnn-mm · Decisions: DEC-0xx

## Checklist (author)

- [ ] Tests added or updated in this PR; CI green
- [ ] API contract unchanged, **or** the spec PR was merged first (interface changes need a spec PR first)
- [ ] Knowledge schema unchanged, **or** KNOWLEDGE_MODEL.md was updated first
- [ ] No secrets, credentials or `.env` files
- [ ] No citizen situation text in logs
- [ ] No Hugging Face Hub model IDs, `from_pretrained` or hosted-AI SDKs in runtime code (local-only, DEC-031)
- [ ] No TypeScript; no third-party hosted assets (fonts, CDNs, analytics)
- [ ] `journey/` still imports nothing from `classify/`, `retrieval/`, `explain/` or ML libraries (`lint-imports` passes)
- [ ] Docs updated in this PR where behaviour changed
- [ ] UI changes: screenshots at 360 px and desktop, including reduced motion; axe clean

## Content PRs only (`content/`)

- [ ] Every object cites an official source registered in `content/sources/`
- [ ] Open facts carry an explicit `verify:` flag (flagged objects cannot be approved)
- [ ] Reviewer is not the author; the review checklist (KNOWLEDGE_MODEL §7.3) is attached

## Review rules

- At least **one approval from outside the author's workstream**.
- **Two approvals** for `backend/app/journey`, `backend/app/knowledge`, `backend/app/auth`, `backend/app/audit`, `backend/app/explain` (validator) and `content/`, one of them from the module's owner or supporting owner.
