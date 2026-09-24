# Definition of Done

Status words used in reports: **DONE**, **IN PROGRESS**, **BLOCKED**, **READY**. Never "mostly done" or "almost done". A task that meets its done condition except for an external dependency is **BLOCKED** on that dependency, not DONE.

## Task (code)
- [ ] Code, tests and docs merged in one PR; CI green (static, unit, policy, build; integration and E2E where they exist)
- [ ] `lint-imports` passes (journey ⟂ ML; no hosted-AI SDKs)
- [ ] No Hub model IDs, `from_pretrained`, hosted-AI SDKs, external URLs or TypeScript introduced
- [ ] No situation text in logs; no secrets
- [ ] Reviewed according to the PR template's review rules
- [ ] Evidence linked in the issue (test output, screenshots at 360 px and desktop incl. reduced motion for UI)
- [ ] Deployed to staging at the iteration end (once staging exists, W05-06)

## Content item (knowledge object)
- [ ] Validates (`ks validate`: schema + G1–G9)
- [ ] Cites a registered official source passage; no `verify:` flag
- [ ] Review #1 approved by a reviewer who is not the author, with the KNOWLEDGE_MODEL §7.3 checklist stored
- [ ] Included in a release candidate that passed review #2 (DEC-021)

## Life event
- [ ] Released (active release contains it); golden journeys pass (T-JG-01); enumeration passes (T-JG-02)
- [ ] E2E for the life event passes on desktop and 360 px, under the production CSP and in the offline profile
- [ ] Reviewed summaries and citations shown for every step; fallback works

## First vertical slice
- [ ] TESTING_STRATEGY §15 items 1–16, baseline §10.5 additions and T-OFF-01…05 (Gate 4)

## Gate
- [ ] Gate pack `docs/qa/gates/G<n>.md` complete, with evidence links and sign-offs as in MEP §15
