# Definition of Ready

A task may move to **In progress** only when every applicable item is true (MEP §21.7).

## Every task
- [ ] Linked to a board task ID (`Wnn-mm`) or backlog ID, with the owner workstream assigned
- [ ] "Done when" copied from the plan or written as checkable acceptance criteria
- [ ] Every dependency is **done**, or explicitly **mocked with a committed fixture** (named in the issue)
- [ ] Decisions it relies on are listed (`DEC-0xx`); none is `OPEN`
- [ ] It does not start work that the plan schedules for a later week (MEP §7), unless the plan lists it as parallel work

## Interface-changing tasks (API, knowledge schema, ML service interface, motion classes)
- [ ] The spec PR has been merged first (MEP §21.5)

## Content tasks (`content/`)
- [ ] The source is registered in `content/sources/SOURCE_REGISTER.md` with a SHA-256 hash
- [ ] Open facts are raised as `verify` issues
- [ ] Author and reviewer are named, and are different people

## UI tasks
- [ ] The wireframe for the screen is agreed ([docs/design/WIREFRAMES.md](../design/WIREFRAMES.md))
- [ ] The data it shows exists in the API contract or a committed fixture

## ML tasks
- [ ] The model or artifact is listed in `ml/MODEL_REGISTRY.md` with SHA-256 and a local path
- [ ] The evaluation set is frozen and named
