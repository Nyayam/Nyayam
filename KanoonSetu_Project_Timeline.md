# KanoonSetu – Five-Month Implementation Timeline

**Project:** KanoonSetu – India's Legal Awareness & Action Platform
**Type:** B.Tech Final Year Capstone, two-semester combined project
**Planned duration:** approximately five months
**Team:** Section K4C0204, six members (Hardik Saini, Veronica, Swastik Singh, Vishal Baniwal, Mohit, Harsh Pawar)

> This timeline is the same plan as Section 23 of the capstone report (`KanoonSetu_Capstone_Report.md`). The report's Figure 7 shows it as a chart (`KanoonSetu_Report_Figures/fig07_five_month_timeline.png`).

---

## Planning principles

1. **Non-AI core first.** The situation → journey → checklist workflow must work end to end without any text-generating model by the end of Month 3.
2. **AI is core, but grounded and local.** The situation classifier, semantic retrieval and explanation model run on project infrastructure using project-maintained data. No third-party AI API is used.
3. **Continuous work.** Testing, documentation, security, legal-knowledge review and integration happen in every month, not only at the end.
4. **Fixed MVP scope.** The MVP covers five life events: defective product/refund, salary not paid, tenant security deposit, online fraud/cyber complaint, and police complaint navigation. Extended features (Hindi, voice, saved journeys, feedback) are added only when the core is stable.
5. **Two-week iterations.** Each iteration ends with a working increment and a short review with the team and, where possible, the mentor.

---

## Month 1 — Problem Analysis, Research & Requirements

| Week | Focus | Activities |
|---|---|---|
| 1 | Problem and users | Finalise the problem statement; identify target users and personas; study existing systems and their limitations |
| 2 | Scope and sources | Confirm the five MVP life events; identify trusted official sources; start the source register |
| 3 | Requirements | Define functional and non-functional requirements; prepare initial user journeys for each life event |
| 4 | Architecture and setup | High-level architecture; initial knowledge structure; team responsibilities; repository, issue tracker and development environment; test-plan outline |

**Expected outputs:** finalised problem statement, requirements, initial scope, user journeys, initial architecture, legal knowledge plan, team work distribution.
**Milestone M1:** requirements, scope and architecture approved.

## Month 2 — System Design & Knowledge Foundation

| Week | Focus | Activities |
|---|---|---|
| 5 | UI/UX | Wireframes, information architecture, visual journey design |
| 6 | Data and knowledge model | Database design; knowledge-graph design; rights/duties/procedure modelling; source metadata and versioning |
| 7 | APIs and security design | API contracts; authentication and role-based access design; start the classifier training dataset |
| 8 | Foundation build | Frontend and backend setup; begin core modules; structure and peer-review knowledge for the first life events |

**Expected outputs:** UI/UX design, data model, API structure, knowledge model, initial reviewed knowledge base, first classifier dataset, development foundation.
**Milestone M2:** design and knowledge model ready.

## Month 3 — Core Platform Development (non-AI workflow)

| Week | Focus | Activities |
|---|---|---|
| 9 | Input and identification | Problem input; life-event identification (rules plus baseline classifier); clarifying questions |
| 10 | Journey engine | Knowledge retrieval from the graph; rights and duties; documents and authorities; journey generation |
| 11 | Visual journey and checklist | Timeline/flow visualisation; action checklist; basic admin/content console |
| 12 | Complete the core | Backend and database integration; core frontend; reviewed knowledge for all five life events; unit and API tests |

**Expected output:** a working end-to-end **non-AI** core workflow for the supported life events.
**Milestone M3:** non-AI workflow works end to end.

## Month 4 — AI/RAG, Integration & Advanced Features

| Week | Focus | Activities |
|---|---|---|
| 13 | Machine learning | Improve the situation classifier; evaluate it on the held-out test set; set up the local embedding model |
| 14 | Retrieval and explanation | Hybrid retrieval pipeline; locally run explanation model with RAG; citation handling |
| 15 | Safety and extended features | Output validation and fallback; Hindi explanations, voice, saved journeys and feedback where feasible |
| 16 | Integration | Integrate remaining modules; security improvements; error handling; performance tuning; initial test deployment |

**Expected output:** an integrated working system whose AI explanations are grounded in the project knowledge base.
**Milestone M4:** integrated system with grounded AI.

## Month 5 — Testing, Validation, Deployment & Finalisation

| Week | Focus | Activities |
|---|---|---|
| 17 | System testing | Functional, integration and security testing; AI/RAG grounding evaluation |
| 18 | Validation | Usability and accessibility testing; legal-content validation; bug fixing |
| 19 | Deployment | Performance optimisation; final deployment; documentation; screenshots and final diagrams |
| 20 | Finalisation | Final report; presentation and demo preparation; final project evaluation |

**Expected output:** a stable, demonstrable capstone product with documentation, presentation and a demo/deployment build.
**Milestone M5:** final release, report and demo.

---

## Continuous workstreams (all months)

| Workstream | Month 1 | Month 2 | Month 3 | Month 4 | Month 5 |
|---|---|---|---|---|---|
| Legal knowledge collection and review | Source register | Structure and review first life events | Complete all five life events | Corrections, re-review | Final content validation |
| Testing | Test plan | Unit tests begin | Unit, API and integration tests | Classifier and grounding tests | Full validation |
| Security and privacy | Requirements | Access-control design | Implementation | Hardening | Security testing |
| Documentation | Requirements document | Design documents | Module documentation | Integration notes | Final report |
| Integration | Environment setup | API contracts | Weekly integration | Full integration | Release build |

## Milestone summary

| Milestone | Target | Evidence |
|---|---|---|
| M1 Requirements, scope and architecture approved | End of Month 1 | Requirements document, architecture diagram, source register started |
| M2 Design and knowledge model ready | End of Month 2 | Wireframes, schema, API contracts, reviewed knowledge for first life events |
| M3 Non-AI workflow works end to end | End of Month 3 | Demo of all five life events without AI explanation |
| M4 Integrated system with grounded AI | End of Month 4 | Explanations with citations, fallback, test deployment |
| M5 Final release | End of Month 5 | Test reports, deployed build, final report, presentation |

## Primary owners by workstream

Each member also has a supporting role, and all members share integration, testing, legal knowledge review, documentation and the final presentation. See Section 24 of the report.

| Workstream | Primary owner |
|---|---|
| Coordination, requirements, documentation, release | Hardik Saini |
| Frontend, UI/UX, visual journey | Veronica |
| Backend, APIs, life-event and journey engines | Swastik Singh |
| Legal knowledge base and knowledge graph content | Vishal Baniwal |
| Database, security, infrastructure, deployment | Mohit |
| AI/ML, retrieval, grounded explanation | Harsh Pawar |
