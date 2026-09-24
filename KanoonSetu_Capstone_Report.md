<!-- COVER -->

# KanoonSetu

## India's Legal Awareness & Action Platform

**B.Tech Final Year Capstone Project Report**

Two-Semester Combined Capstone Project · Planned Duration: approximately Five Months

Section: K4C0204

| Name | Registration No. |
|---|---|
| Hardik Saini | 12321767 |
| Veronica | 12324909 |
| Swastik Singh | 12320353 |
| Vishal Baniwal | 12317488 |
| Mohit | 12318066 |
| Harsh Pawar | 12322298 |

Project Mentor: Hitesh Jangid

September 2026

<!-- END COVER -->

<!-- TOC -->

# 1. Project Title

**KanoonSetu – India's Legal Awareness & Action Platform**

"Kanoon" means *law* and "Setu" means *bridge*. The name describes the purpose of the project: to act as a bridge between complex Indian legal information and the ordinary citizen who needs to understand it and act on it.

| Item | Detail |
|---|---|
| Project title | KanoonSetu – India's Legal Awareness & Action Platform |
| Domain | LegalTech · Applied Machine Learning · Human-Centred Design |
| Project type | B.Tech Final Year Capstone Project (two-semester combined) |
| Planned duration | Approximately five months |
| Team size | Six students |
| Section | K4C0204 |
| Core approach | Structured legal knowledge first; grounded AI explanation last |

# 2. Team Members

| # | Name | Registration No. | Section |
|---|---|---|---|
| 1 | Hardik Saini | 12321767 | K4C0204 |
| 2 | Veronica | 12324909 | K4C0204 |
| 3 | Swastik Singh | 12320353 | K4C0204 |
| 4 | Vishal Baniwal | 12317488 | K4C0204 |
| 5 | Mohit | 12318066 | K4C0204 |
| 6 | Harsh Pawar | 12322298 | K4C0204 |

The planned division of primary responsibilities among the six members is described in Section 24 (Team Work Distribution).

# 3. Project Overview / Abstract

KanoonSetu is a citizen-centric LegalTech platform designed to bridge the gap between complex Indian legal information and everyday citizens. When people face a legal problem, they rarely begin with the name of an Act or a section number. They begin with a situation: "my salary has not been paid", "the seller is refusing my refund", "I lost money in an online fraud", or "my landlord is not returning my deposit".

KanoonSetu starts from that situation. The citizen describes the problem in ordinary language. The system identifies the relevant life event, asks a small number of clarifying questions, and connects the situation to a controlled, reviewed legal knowledge base. From this knowledge it presents the relevant rights, duties, documents, authorities and timelines as a visual step-by-step journey, followed by a practical action checklist. Finally, an AI explanation layer explains any selected step in simple language, using only the retrieved source material and showing citations.

The central product flow is: **Situation → Understand → Connect → Navigate → Act → Explain.**

KanoonSetu is not a generic legal chatbot. Machine learning is a core part of the platform, but it is used in a controlled way: the models run inside the project environment on project-maintained data rather than through third-party AI services, and the legal route shown to the citizen is built from structured, reviewed knowledge before any AI-generated explanation is produced. This "AI-last" or grounded-AI approach is intended to reduce unsupported or misleading answers.

The platform is designed for legal awareness, understanding and process navigation. It does not replace lawyers, courts or government authorities. The capstone is planned as a two-semester combined project of approximately five months, delivered by a team of six students, with an MVP covering five common citizen life events.

# 4. Introduction

India has a large and continuously evolving body of laws, rules, procedures, authorities and official portals. Much of this information is publicly available. For an ordinary citizen, however, access to legal text is not the same as understanding what to do. Legal documents are written for precision rather than readability, search results return isolated provisions without context, and the practical sequence of steps (who to approach, what to keep ready, what happens next) is rarely presented in one place.

At the same time, many people now type legal questions into general-purpose AI chatbots. Such tools can produce fluent answers, but those answers are not necessarily tied to a verified source, may refer to outdated or non-existent provisions, and are usually not organised into a clear process.

KanoonSetu addresses this gap by treating legal help as a *navigation* problem rather than a *search* problem. Instead of answering "what does the law say?", it aims to answer "what does this mean for me, what are my options, and what can I do next?" The project combines software engineering, structured knowledge modelling, visualisation and machine learning in a way that keeps legal content traceable to its sources.

This report describes the problem, the proposed solution, its architecture, the approach to AI and legal knowledge, the requirements, the five-month implementation plan, the team structure, the testing strategy, and the project's scope and limitations.

# 5. Problem Statement

Ordinary citizens in India often cannot convert available legal information into a clear understanding of their own situation and a practical next step. The difficulty is not the absence of law but the distance between legal information and real-life situations. Four recurring barriers create this distance:

| Barrier | What it means for the citizen |
|---|---|
| Comprehension | Formal legal wording is difficult to understand without legal training. |
| Context | A rule is only useful when it is connected to the citizen's specific facts. |
| Navigation | Citizens often do not know which authority, process or order of steps applies. |
| Action | Even after reading information, the practical next step and required documents remain unclear. |

As a result, a person can find a law and still not know whether it applies, know a right and still not know how to exercise it, or know where to complain and still not know what evidence to keep or what to do if the first step fails.

**Problem statement:** *To design and build a platform that takes a citizen's everyday description of a legal problem, connects it to structured and source-backed legal knowledge, and presents the relevant rights, duties, procedure, documents, timelines and next actions as an understandable visual journey, with AI used to understand the situation and to explain retrieved and cited information, not to invent the legal answer.*

# 6. Background and Motivation

The project emerged from team and mentor discussions during the problem-selection phase. Several earlier proposals from team members addressed useful problems, but mentor feedback highlighted two weaknesses common to many of them: a missing day-to-day use case for ordinary people, and a heavy dependence on data or vendors that the team could not realistically access. A citizen-centric legal awareness platform addresses both concerns. Everyday legal situations affect almost everyone, and the primary knowledge source, official legal and government material, is publicly available.

The mentor's review of existing legal-information platforms observed that most help users *find* or *read* laws, while very few provide a complete, problem-centred path from a situation to a solution. This became the motivation for KanoonSetu: to act like a guide who can take a problem, explain the relevant options in the simplest possible way, and show the process visually.

Three design positions also came from these discussions and shape the whole project:

- **Citizen-centric and educational.** The platform informs and guides; it is not directed against any person or institution.
- **Options, not instructions.** KanoonSetu presents the possible routes open to the citizen and their implications. The decision remains the citizen's.
- **Minimal text, maximum clarity.** Because Indian law is vast, the platform must keep text short and use visual, practical presentation rather than long legal paragraphs.

# 7. Target Users / Stakeholders

| Stakeholder | Role / interest |
|---|---|
| Citizens (primary users) | People facing an everyday legal situation such as a consumer complaint, unpaid salary, tenancy deposit dispute, online fraud or police complaint, who need to understand their position and next step. |
| First-time and non-expert users | Students, young employees, tenants and online shoppers encountering a legal process for the first time. |
| Users with limited legal or digital literacy | Users who benefit from short text, visual journeys and, where feasible, Hindi and voice support. |
| Content editors and reviewers (project team) | Collect, structure, review and publish legal knowledge through the admin console. |
| Platform administrator | Manages roles, publishing permissions and system configuration. |
| Legal-aid services and authorities (indirect) | Benefit when citizens arrive better prepared; the platform points users to them for complex matters. |
| Faculty mentor and evaluators | Assess the project's design, implementation and results. |

# 8. Existing Problems / Existing System

Citizens today typically rely on one of the following types of resource. Each is useful, but none provides a complete path from a situation to an understood next step.

| Existing approach | Strength | Limitation addressed by KanoonSetu |
|---|---|---|
| Official Acts and government portals | Authoritative and official | Written for legal precision; no situation-based guidance or visual process. |
| Lawyer consultation / marketplace services | Expert, personalised advice | Cost and time barriers; not suited to quick first-level understanding. |
| Static FAQs and awareness pages | Simple language | Generic; not connected to the user's facts; little process visualisation. |
| General-purpose AI chatbots | Conversational and flexible | No guaranteed source grounding or citation; not organised into a process; risk of confident but incorrect answers. |
| Search engines | Fast access to many pages | Mixed quality of sources; user must judge relevance and reliability alone. |

**Key gap:** existing resources mainly help people *find* legal information. KanoonSetu is designed to help people *understand, navigate and act on* it, through situation-first entry, structured knowledge, a visual journey, practical action guidance and source-grounded explanations.

# 9. Proposed Solution

KanoonSetu converts a citizen's real-life situation into a structured, visual and source-backed legal journey. It works in six stages:

| Stage | What happens |
|---|---|
| **Situation** | The citizen describes the problem in everyday language. |
| **Understand** | A machine-learning classifier, supported by rules, identifies the relevant life event; clarifying questions narrow down the situation. |
| **Connect** | The system retrieves the relevant rights, duties, documents, authorities, procedures and timelines from the reviewed knowledge base and knowledge graph. |
| **Navigate** | The journey engine arranges the applicable steps into an ordered, visual journey (flow/timeline), showing options at decision points. |
| **Act** | The citizen receives a practical checklist: what to keep ready, whom to approach and what happens next. |
| **Explain** | On request, the AI explanation layer explains a selected step in simple language, using only retrieved source material, and shows citations. |

## 9.1 How KanoonSetu differs from a generic AI legal chatbot

**Generic approach:** Citizen asks AI → AI generates a legal response from its general training.

**KanoonSetu approach:** Citizen describes situation → system identifies context → structured knowledge is retrieved → legal relationships are connected → process/journey is generated → action guidance is presented → AI explains the retrieved, source-grounded information.

| Aspect | Generic AI chatbot | KanoonSetu |
|---|---|---|
| Entry point | Free-form question | Everyday situation mapped to a supported life event |
| Source of legal content | Model's general training data | Project-maintained, reviewed knowledge base |
| Output | Paragraph of text | Visual journey, rights and duties, checklist, cited explanation |
| Role of AI | Decides and writes the whole answer | Understands the situation and explains retrieved content; does not invent the legal route |
| Citations | Often missing | Required for explanations |
| Unsupported situations | May still produce an answer | Asks more questions or clearly states that the situation is outside current coverage |
| Dependency | Usually an external AI service | Models run within the project environment; no third-party AI API |

![Figure 1: Citizen end-to-end journey in KanoonSetu (Situation → Understand → Connect → Navigate → Act → Explain)](KanoonSetu_Report_Figures/fig01_citizen_journey.png)

# 10. Project Objectives

| # | Objective | Linked features |
|---|---|---|
| O1 | Allow a citizen to describe a legal situation in everyday language and identify the matching supported life event. | Situation input, situation understanding model, clarifying questions |
| O2 | Represent legal information for the supported life events as structured, reviewed and versioned knowledge objects. | Legal knowledge base, knowledge graph, admin console |
| O3 | Generate an ordered legal journey showing rights, duties, documents, authorities and timelines. | Journey engine, rights and duties view |
| O4 | Present the journey visually and convert it into practical action guidance. | Visual journey, action checklist |
| O5 | Provide simple-language explanations grounded in retrieved sources, with visible citations. | Retrieval service, local explanation model, citation display |
| O6 | Behave safely when information is insufficient or the situation is unsupported. | Confidence checks, fallback behaviour, disclaimers, legal-aid pointers |
| O7 | Protect user data and restrict who can change legal content. | Authentication, role-based access, data minimisation, audit trail |
| O8 | Evaluate the platform for correctness, grounding, usability and safety using defined test methods. | Testing and validation strategy (Section 25) |

# 11. Key Features

## 11.1 MVP features (must work for the capstone to be successful)

- **Situation-first input:** a simple text box where the citizen describes the problem in their own words.
- **Life-event identification:** a machine-learning classifier, supported by keyword rules, maps the description to one of the supported life events and reports a confidence level.
- **Clarifying questions:** a short, life-event-specific set of questions that narrows the situation.
- **Rights and duties view:** what the citizen may be entitled to and what the citizen is responsible for, shown together.
- **Documents and evidence:** what the citizen should keep ready.
- **Authorities and procedure:** which office, forum or portal handles each stage.
- **Visual legal journey:** the process shown as ordered steps with a flow/timeline view and options at decision points.
- **Action checklist:** practical next steps that can be ticked off.
- **Grounded AI explanation:** "explain this step" produces a simple explanation built only from retrieved source text, with citations.
- **Source citations and "last reviewed" information** for legal statements.
- **Disclaimer and safe fallback:** clear boundaries and honest responses when coverage or confidence is insufficient.
- **Admin and content console (basic):** source register, knowledge editing, review status and publishing.

## 11.2 Extended features (planned within the project where feasible)

- Hindi-language explanations and Hindi/Hinglish input for the situation classifier.
- Voice input and text-to-speech narration, using locally run speech components.
- Optional user accounts with saved journeys and progress tracking.
- Feedback on whether an explanation or step was understandable.
- A simple "what happens if I act / if I delay" view where the reviewed source supports it.

## 11.3 Future scope (after the capstone)

Additional life events and regional languages, a constitution explorer, a citizen learning mode, legal-aid handoff, document drafting assistance and low-bandwidth/offline mobile support. These are discussed in Section 29.

# 12. Major Functional Modules

| Module | Purpose | Release |
|---|---|---|
| M1 Citizen Interface | Situation input, clarifying questions, journey view, checklist and explanation panel; simple, mobile-friendly design. | MVP |
| M2 Situation Understanding (ML) | Classifies the citizen's description into a supported life event with a confidence score; extracts simple facts such as dates or amounts where possible. | MVP |
| M3 Life-Event & Clarification Engine | Applies confidence thresholds, selects the clarifying questions for the life event and confirms the situation. | MVP |
| M4 Journey Engine | Walks the knowledge graph to build the ordered journey with rights, duties, documents, authorities and timelines; deterministic and testable without any AI. | MVP |
| M5 Visual Journey & Action Guidance | Renders the journey as steps, a flow or a timeline and produces the action checklist. | MVP |
| M6 Legal Knowledge Base & Graph | Stores published legal knowledge objects, their relationships and source metadata. | MVP |
| M7 Retrieval Service | Hybrid keyword and semantic search over approved source passages, restricted to published content. | MVP |
| M8 Explanation Service | Locally run model that explains a selected step using only retrieved context; validates citations; falls back safely. | MVP |
| M9 Admin & Content Console | Source register, knowledge editing, review workflow, publishing, version history and feedback queue. | MVP (basic) |
| M10 Accounts, Saved Journeys & Feedback | Optional login, saving progress and collecting feedback. | Extended |
| M11 Language & Voice Support | Hindi explanations, voice input and narration. | Extended |
| Cross-cutting | Security and access control, logging and audit trail, disclaimers and fallback rules. | MVP |

![Figure 2: Module interaction diagram (numbers show the order of a typical request)](KanoonSetu_Report_Figures/fig02_module_interaction.png)

# 13. User Workflow / End-to-End Journey

The example below shows how a common situation moves through the platform. It is an illustration of system behaviour; the actual legal content shown to users will come from the reviewed knowledge base.

**Situation:** "I bought a product online. It is defective and the seller is refusing a refund."

| Step | Stage | What the platform does |
|---|---|---|
| 1 | Situation | The citizen types the problem in ordinary words. |
| 2 | Understand | The classifier identifies the life event "Defective product / refund refused" with a confidence score. If confidence is low, the citizen is shown the closest options to choose from or asked to rephrase. |
| 3 | Clarify | Short questions are asked, for example whether the purchase was online or offline, whether the seller has been contacted, and whether an invoice is available. |
| 4 | Connect | Relevant knowledge objects are retrieved: the consumer's rights, the consumer's responsibilities, required documents and the grievance routes named in the reviewed sources. |
| 5 | Navigate | A visual journey is shown, for example: keep evidence → contact the seller in writing → use the official consumer grievance route → formal complaint stage, with options at each decision point. |
| 6 | Act | A checklist is generated: invoice, product photos, order and chat records, copy of written complaint, and the next step to take. |
| 7 | Explain | The citizen taps "explain this step". The explanation service returns a short plain-language explanation with citations and the date the content was last reviewed. |
| 8 | Follow-up | (Extended) The journey can be saved, progress marked and feedback recorded. |

**The result is more than an answer.** The citizen leaves with six things: their rights, their duties, the documents to keep, the relevant authority, the expected sequence of steps and a practical next action.

# 14. System Architecture

The architecture is described in technology-neutral terms. Possible implementation technologies are listed in Section 21.

KanoonSetu follows a layered architecture:

- **Presentation layer:** the citizen web application and the admin/content console.
- **Application layer:** a backend API responsible for authentication, role-based access control, input validation, orchestration of services and logging.
- **Core services:** situation understanding (ML), life-event and clarification engine, journey engine, action guidance, retrieval service, explanation service and knowledge management.
- **Data layer:** an application database, a legal knowledge graph, a search and vector index, and a source document store.

The key architectural rule is that **the legal route is decided by deterministic, testable logic over reviewed knowledge**. The journey engine, rights and duties, documents and checklist all work without any text-generating model. Machine learning is used to *understand* the citizen's description, to *find* relevant passages and to *explain* the retrieved material. All models run within the project environment, so the platform does not depend on a third-party AI service.

![Figure 3: High-level system architecture](KanoonSetu_Report_Figures/fig03_system_architecture.png)

**Architecture flow in one line:** Problem → Understand → Match life event → Retrieve knowledge → Connect relationships → Sequence steps → Visualise → Act → Explain → Feedback.

# 15. Data / Knowledge Architecture

KanoonSetu handles different kinds of information, and each is stored in the way that suits it best.

| Data store (logical) | What it holds | Why it is separate |
|---|---|---|
| Application database | User accounts (optional), saved journeys, feedback, audit logs | Ordinary application data with frequent reads and writes |
| Legal knowledge graph | Legal knowledge objects and the relationships between them | Relationships such as "life event → requires → document" are the core of journey generation |
| Search and vector index | Source passages, keyword index and embeddings (numerical representations of text meaning) | Supports both exact-term search and meaning-based search |
| Source document store | Original official texts and their metadata | Keeps the authoritative source available for citation and re-review |

## 15.1 Legal knowledge objects

Each supported life event is represented by a set of typed objects:

| Object type | Example content |
|---|---|
| Life Event | "Salary not paid", "Security deposit not returned" |
| Right | What the citizen may be entitled to |
| Duty | What the citizen is responsible for doing or providing |
| Procedure Step | An ordered step in the process, with conditions and branches |
| Document / Evidence | Records the citizen should keep or submit |
| Authority | Office, forum, helpline or portal that handles a stage |
| Timeline | Time-related information, recorded only when stated in the source |
| Exception / Condition | Situations where a step or right does not apply |
| Source | Title, issuing body, URL, version or effective date where available, date last reviewed |

Relationships include HAS_RIGHT, HAS_DUTY, REQUIRES, HANDLED_BY, NEXT_STEP, APPLIES_IF and CITES. Every object must link to at least one Source object, which makes citations possible.

![Figure 4: Legal knowledge management flow](KanoonSetu_Report_Figures/fig04_knowledge_management_flow.png)

![Figure 5: Example of how one life event is represented in the knowledge graph (illustrative)](KanoonSetu_Report_Figures/fig05_knowledge_graph_example.png)

# 16. AI and RAG Approach

## 16.1 Why AI is needed

Machine learning is a core part of KanoonSetu. Citizens describe problems in many different ways, with spelling mistakes, mixed languages and missing details. Legal text is written in formal language that most citizens find difficult. Fixed rules alone cannot handle this variety well. AI is therefore used for three tasks:

1. **Understanding the situation:** classifying a free-text description into a supported life event.
2. **Finding relevant passages:** meaning-based (semantic) search over the approved knowledge base.
3. **Explaining in simple language:** rewriting retrieved legal content into short, understandable explanations.

## 16.2 Where AI is not used

AI does not decide the legal route. It does not decide which rights, duties, documents, authorities or steps apply; the journey engine takes those from the reviewed knowledge graph. AI is not given open internet access and is not asked to answer legal questions from its own memory.

## 16.3 Own models on local data (no third-party AI API)

As a project decision, KanoonSetu does not send citizen data to third-party AI APIs. All machine-learning components run within the project environment and are trained, fine-tuned or configured using project-maintained local data:

| Component | Purpose | Candidate approaches (final choice during implementation) |
|---|---|---|
| Situation classifier | Map description → life event + confidence | A baseline such as TF-IDF with logistic regression or a linear SVM, compared with a classifier built on a locally run multilingual sentence-embedding model. It is trained on a project-created dataset of example descriptions for each life event. |
| Embedding model | Represent passages and queries for semantic search | A locally run, openly available sentence-embedding model |
| Explanation generator | Produce plain-language explanations from retrieved text | A small, openly available language model hosted locally, constrained to retrieved context. A template-based and extractive explanation (selecting and simplifying source sentences) is kept as an always-available fallback that does not depend on a generative model. |

The training dataset for the classifier will be created by the team: realistic example descriptions for each supported life event, including paraphrases, Hinglish variants where feasible and "out-of-scope" examples, split into training and test sets.

## 16.4 How retrieval-augmented generation (RAG) works in KanoonSetu

RAG means that, before the model writes an explanation, the system first *retrieves* relevant passages and supplies them to the model as its only source material. In KanoonSetu, RAG runs only after the journey engine has already chosen the life event and step. Figure 6 shows the complete flow, and each stage is described below.

![Figure 6: AI/RAG workflow for grounded explanation of a journey step](KanoonSetu_Report_Figures/fig06_ai_rag_workflow.png)

1. **Journey step selected:** the citizen asks for an explanation of a specific step.
2. **Query built:** from the step ID, life event, clarifying answers, preferred language and reading level.
3. **Hybrid retrieval:** keyword search plus semantic search, restricted to *published* passages in the knowledge base.
4. **Graph cross-check:** only passages linked to the legal objects of that step, and to the current source version, are kept.
5. **Sufficiency check:** if the retrieved context is insufficient, the system does not generate an explanation and uses the fallback instead.
6. **Context builder:** assembles the top passages, related graph facts and source metadata into a bounded context.
7. **Local explanation model:** instructed to use only the supplied context, write simply, cite source IDs and say when something is not covered.
8. **Output validation:** checks that citations are present and refer to supplied sources, and that no section numbers, dates or amounts appear that are absent from the context.
9. **Display:** the explanation is shown with clickable citations, the "last reviewed" date and the disclaimer.

## 16.5 What information is supplied to the AI

- The selected journey step and life event
- The citizen's answers to clarifying questions (minimum necessary; no identity details)
- Retrieved passages from approved, published sources
- Linked legal objects (rights, duties, documents, authorities)
- Source ID, version and review date
- Requested language and simplicity level

## 16.6 Why source grounding and citations matter

Legal information can change what a person decides to do. Showing the source behind every explanation allows the citizen, the content reviewers and evaluators to check whether the explanation is faithful to the source. Citations also make errors easier to find and correct.

## 16.7 When information is insufficient

If the classifier's confidence is low, the citizen is shown the closest supported options or asked to rephrase. If the situation is outside the supported life events, the system says so clearly. If retrieval returns insufficient context, or the generated explanation fails validation, the system shows only the structured step and its sources and states that a reliable explanation is not available. Where appropriate, it points the citizen to the official authority or a legal-aid service. The gap is also logged for the content team.

## 16.8 Hallucination risk and evaluation

"Hallucination" means an AI model producing statements that sound correct but are not supported by facts. The KanoonSetu design does **not** eliminate this risk completely. It reduces it through structured knowledge, controlled retrieval, source grounding, mandatory citations, deterministic journey logic, output validation and fallback behaviour. AI output will be evaluated through:

- a fixed test set of situation descriptions to measure classification accuracy;
- a set of journey steps whose explanations are manually checked, sentence by sentence, against the retrieved passages (grounding check);
- automated checks for missing or invalid citations and for numbers, dates or section references not present in the context;
- out-of-scope and adversarial inputs to confirm that fallback behaviour works.

# 17. Legal Knowledge Management

The team will not attempt to maintain the entire Indian legal system. KanoonSetu uses a **controlled project knowledge base** limited to the supported life events.

## 17.1 Source collection and authority

Legal content will be collected only from authoritative sources, in this order of preference:

1. Official texts of Acts and rules (for example India Code and the Legislative Department).
2. Official government portals and helplines for procedures and authorities (for example the National Consumer Helpline, the National Cyber Crime Reporting Portal and NALSA).
3. Other official notifications or published guidance, where needed.

Secondary summaries (news, blogs) may help the team understand a topic but will not be used as a cited source.

## 17.2 Structured storage, metadata and versioning

Every source is entered in a **source register** with a source ID, title, issuing body, URL, version or effective date where available, date collected and date last reviewed. Knowledge objects are created from these sources and linked to them. Each object has a status (Draft, In Review, Published, Superseded) and a version number. Updates create a new version; old versions are kept in history rather than overwritten.

## 17.3 Review and correction workflow

- **Two-person rule:** content structured by one member is checked against the original source by another member using a review checklist before it is published.
- **Faculty or expert review:** where available, samples of legal content will be shared with the faculty mentor or a legally trained reviewer for feedback. The project does not claim formal legal certification of its content.
- **Only published content is used:** draft or unreviewed content is invisible to the journey engine and the retrieval service.
- **Corrections:** errors reported by users or found in testing enter a review queue, are corrected as a new version and are re-reviewed.
- **Scheduled re-review:** each source has a review date; content past its review date is flagged in the admin console.

## 17.4 Fallback when reliable information is unavailable

If a situation, step or detail is not covered by reviewed content, the platform does not fill the gap with generated text. It says what is and is not covered and points the user to the relevant official authority or legal-aid service.

# 18. Security, Privacy and Responsible Use

## 18.1 System boundaries

KanoonSetu **is intended for:** legal awareness, legal understanding, process navigation and general action guidance.

KanoonSetu **is not intended to:** replace lawyers, courts or government authorities; guarantee legal outcomes; fabricate legal provisions; act as an autonomous legal decision-maker; or present uncertain information as certain.

A clear disclaimer is shown at first use and next to explanations: *"KanoonSetu provides general legal information and process guidance. It is not legal advice. For complex, urgent or disputed matters, consult a qualified advocate or a legal-aid service."*

## 18.2 Security and privacy measures

| Area | Planned measure |
|---|---|
| Authentication | Secure login for accounts; passwords stored only as salted hashes; citizens can use core features without an account. |
| Authorisation | Role-based access control (citizen, content editor, reviewer, administrator); only reviewers can publish legal content. |
| Data minimisation | Only information needed to build the journey is collected; identity details are not required to use the service. |
| Sensitive information | Problem descriptions are not stored linked to identity unless the user chooses to save a journey; users are advised not to enter unnecessary personal details. |
| User control | Users can delete saved journeys and their account. |
| Secure transport and storage | HTTPS for all traffic; databases not exposed publicly; secrets kept out of source code. |
| Application security | Input validation, rate limiting and protection against common web vulnerabilities, using the OWASP Top 10 as a checklist. |
| No third-party AI data sharing | Citizen text is processed by locally run models and is not sent to external AI APIs. |
| Content integrity | Source citations, version tracking, review status and an audit trail of content changes. |
| Safe fallback | Honest "not covered / not sure" responses instead of guesses. |

The privacy design is guided by the principles of India's Digital Personal Data Protection Act, 2023, such as purpose limitation, data minimisation and user consent. As a student project, KanoonSetu does not claim formal legal compliance or security certification.

# 19. Functional Requirements


| ID | Requirement |
|---|---|
| FR1 | The system shall allow a citizen to enter a description of a legal situation in text. |
| FR2 | The system shall classify the description into one of the supported life events and compute a confidence score. |
| FR3 | The system shall show the closest supported options or ask the user to rephrase when confidence is below a set threshold. |
| FR4 | The system shall inform the user when a situation is outside the supported life events. |
| FR5 | The system shall ask life-event-specific clarifying questions and use the answers to select the applicable journey branch. |
| FR6 | The system shall display the relevant rights and duties for the confirmed situation. |
| FR7 | The system shall display required documents/evidence and the relevant authorities for each step. |
| FR8 | The system shall generate an ordered journey of procedure steps, including decision points, from the knowledge graph. |
| FR9 | The system shall display the journey visually as steps and a flow or timeline view. |
| FR10 | The system shall generate an action checklist from the journey. |
| FR11 | The system shall provide an "explain this step" function that returns a plain-language explanation based only on retrieved published sources. |
| FR12 | The system shall display source citations and "last reviewed" dates for legal statements and explanations. |
| FR13 | The system shall use a fallback response when retrieved context is insufficient or the explanation fails validation. |
| FR14 | The system shall display a disclaimer describing the platform's informational scope. |
| FR15 | Content editors shall be able to register sources and create or edit knowledge objects in the admin console. |
| FR16 | Reviewers shall be able to review, approve and publish knowledge objects; each change shall be versioned and logged. |
| FR17 | The system shall flag content whose review date has passed. |
| FR18 | (Extended) Registered users shall be able to save journeys, mark steps complete and delete their data. |
| FR19 | (Extended) Users shall be able to give feedback on the understandability of a step or explanation. |
| FR20 | (Extended) The system shall provide Hindi explanations and voice input/narration where feasible. |

# 20. Non-Functional Requirements

| Quality | Requirement (project goal, to be verified by testing) |
|---|---|
| Security | Role-based access for all admin functions; no publicly exposed databases; passwords hashed; common web vulnerabilities checked against the OWASP Top 10. |
| Privacy | Core features usable without an account; no citizen text sent to third-party AI services; user-deletable saved data. |
| Usability | A first-time user should be able to go from entering a problem to seeing a journey without help; measured in usability sessions. |
| Accessibility | Readable fonts, sufficient colour contrast, keyboard navigation and text alternatives for visual journeys, checked against WCAG 2.1 guidance. |
| Reliability | Core journey features continue to work if the explanation model is unavailable (graceful degradation). |
| Performance | Journey pages should load quickly on an ordinary laptop or mobile connection; explanation generation time will be measured and optimised on the available hardware. |
| Maintainability | Legal content is stored as data, not hard-coded; modular services with documented APIs; version control for code and content. |
| Scalability | New life events can be added through the admin console and knowledge model without changing application code. |
| Transparency | Every legal statement and explanation traceable to a source. |

# 21. Proposed Technology Stack

The architecture is technology-neutral. **The final technology stack will be selected during the implementation phase based on feasibility, performance, integration requirements, project scope and team expertise.** Possible implementation technologies include:

| Layer | Possible technologies |
|---|---|
| Frontend | React or Next.js, or another suitable modern frontend framework; a diagram/flow library for visual journeys |
| Backend / API | Node.js (for example Express) or Python (for example FastAPI), or another suitable backend framework |
| Application database | PostgreSQL or MongoDB, or another suitable database |
| Knowledge graph | Neo4j or another suitable graph solution (a relational model with relationship tables is a simpler alternative) |
| Search and retrieval | A keyword search engine (for example OpenSearch or database full-text search) together with a vector store (for example Qdrant, FAISS or pgvector) |
| Machine learning | Python with scikit-learn for baseline classifiers; locally run open-source embedding and language models through suitable local model-serving tools |
| Speech (extended) | Locally run speech-to-text and text-to-speech components, if feasible |
| Source document storage | File or object storage (for example MinIO or cloud object storage) |
| Deployment | Containerised services (for example Docker) on a suitable cloud or university server |
| Collaboration | Git-based version control, an issue tracker and shared documentation |

An important constraint for the choice is that all AI models must run within the project environment and not through third-party AI APIs. The hardware available to the team will therefore influence the size of the explanation model.

# 22. Development Methodology / SDLC

KanoonSetu follows an iterative SDLC with two connected tracks: a **software track** (requirements, design, development, testing, deployment) and a **legal-knowledge track** (source collection, structuring, review, publishing, updating). Work is organised in two-week iterations. Each iteration ends with a working increment, a short review with the team and, where possible, the mentor.

| Phase | KanoonSetu activities | Main outputs |
|---|---|---|
| Requirements | Problem analysis, user personas, life-event shortlist, user stories, functional and non-functional requirements | Requirements document, scope, user journeys |
| Design | UI/UX wireframes, architecture, APIs, data and knowledge model, security design | Wireframes, architecture diagrams, API contracts, knowledge schema |
| Legal knowledge preparation | Collect official sources, build source register, structure knowledge objects, peer review | Source register, reviewed knowledge objects for each life event |
| Development | Frontend, backend, journey engine, admin console, ML models, retrieval and explanation services | Working modules with unit tests |
| Integration | Connect modules end to end; add RAG after the non-AI journey works | Integrated system, integration test results |
| Testing | Functional, integration, security, usability, accessibility, grounding and legal-content checks | Test reports, issue log, evaluation results |
| Deployment | Test environment, then final deployment with monitoring and backups | Deployed demo build, deployment guide |
| Iteration / maintenance | Fix issues, update content, re-review sources, act on feedback | Versioned releases, updated knowledge base |

**Definition of done for a life event:** a user can go from problem description to action checklist; all legal statements link to reviewed sources; the explanation passes the grounding check; fallback behaviour works; and test evidence and known limitations are recorded.

# 23. Five-Month Implementation Timeline

KanoonSetu is a **two-semester combined capstone project with a total planned duration of approximately five months**. The plan builds the non-AI core journey first, then integrates the machine-learning and grounded explanation features, and reserves the final month for validation, deployment and finalisation. Testing, documentation, security, legal knowledge review and integration continue throughout the project, not only at the end.

![Figure 7: Five-month development timeline (two-semester combined capstone)](KanoonSetu_Report_Figures/fig07_five_month_timeline.png)

## Month 1 — Problem Analysis, Research & Requirements

**Activities:** finalise the problem statement; identify target users; study existing systems and their limitations; define project scope and confirm the five MVP life events; gather trusted legal sources and start the source register; define functional and non-functional requirements; prepare initial user journeys; define the high-level architecture and initial knowledge structure; plan team responsibilities; set up the repository, issue tracker and development environment; prepare the test plan outline.

**Expected outputs:** finalised problem statement, requirements, initial scope, user journeys, initial architecture, legal knowledge plan, team work distribution.

## Month 2 — System Design & Knowledge Foundation

**Activities:** UI/UX design and information architecture; database and knowledge-graph design; API planning; life-event definitions; rights, duties and procedure modelling; source metadata and versioning design; authentication and authorisation design; begin structuring and peer-reviewing knowledge for the first life events; start the classifier training dataset; set up the frontend and backend foundation; begin core module implementation.

**Expected outputs:** UI/UX design, data model, API structure, knowledge model, initial reviewed knowledge base, classifier dataset (first version), development foundation.

## Month 3 — Core Platform Development

**Activities:** citizen problem input; life-event identification (rules plus a first baseline classifier); clarifying questions; legal knowledge retrieval from the graph; rights and duties display; journey generation; timeline/flow visualisation; action checklist; basic admin/content console; backend APIs and database integration; core frontend; unit and API testing alongside development; completing reviewed knowledge for all five life events.

**Expected output:** a functioning end-to-end **non-AI** core workflow for the supported life events.

## Month 4 — AI/RAG, Integration & Advanced Features

**Activities:** improved situation classifier and evaluation on the test set; embedding-based retrieval pipeline; locally run explanation model with RAG; citation handling and output validation; fallback behaviour; Hindi explanations and voice support where feasible; saved journeys and feedback where feasible; integration of the remaining modules; security improvements; validation and error handling; performance improvement; initial deployment to a test environment.

**Expected output:** an integrated working system with AI explanation grounded in the project knowledge base.

## Month 5 — Testing, Validation, Deployment & Finalisation

**Activities:** functional, integration, security, usability and accessibility testing; AI/RAG grounding evaluation; legal-content validation; bug fixing; performance optimisation; final deployment; documentation; final screenshots and diagrams; final report; presentation and demo preparation; final project evaluation.

**Expected output:** a stable, demonstrable capstone product with documentation, presentation and a demo/deployment build.

## Milestones

| Milestone | Target | Evidence |
|---|---|---|
| M1 Requirements, scope and architecture approved | End of Month 1 | Requirements document, architecture diagram, source register started |
| M2 Design and knowledge model ready | End of Month 2 | Wireframes, schema, API contracts, reviewed knowledge for first life events |
| M3 Non-AI workflow works end to end | End of Month 3 | Demo of all five life events without AI explanation |
| M4 Integrated system with grounded AI | End of Month 4 | Explanations with citations, fallback, test deployment |
| M5 Final release | End of Month 5 | Test reports, deployed build, final report, presentation |

# 24. Team Work Distribution

KanoonSetu is one integrated product built by one team, not six separate sub-projects. Each member has a **primary area of responsibility** and a **supporting area**, so that every module has an owner and a second person who understands it. All six members share integration, testing, legal knowledge review, documentation, final deployment and the final presentation.

| Member | Primary responsibility | Supporting responsibility |
|---|---|---|
| Hardik Saini | Project coordination, requirements and documentation; integration planning and release management | Usability testing, final report and presentation |
| Veronica | Frontend and UI/UX: citizen interface, visual journey and checklist views, accessibility | Admin console interface, usability testing |
| Swastik Singh | Backend and core logic: APIs, life-event and clarification engine, journey engine | Integration, API testing |
| Vishal Baniwal | Legal knowledge base: source collection, source register, structuring knowledge objects, knowledge-graph content | Legal-content review and correction workflow |
| Mohit | Database, security and infrastructure: data model, authentication and access control, deployment, backups | Security testing, performance testing |
| Harsh Pawar | AI/ML and retrieval: classifier dataset and model, embeddings and retrieval, local explanation model, RAG validation | Grounding evaluation, knowledge-base structuring |

**Shared team activities:**

- **Legal knowledge preparation and review:** every member structures or reviews content for at least one life event, following the two-person review rule.
- **Integration:** weekly integration of all modules on a shared branch.
- **Testing:** each member writes tests for their own modules and reviews another member's work.
- **Documentation:** each member documents their own module; the coordinator compiles the final documentation.
- **Final deployment, demo and presentation:** prepared together in Month 5.

Responsibilities may be rebalanced during the project based on progress and workload, in agreement with the mentor.

# 25. Testing and Validation Strategy

Testing is continuous. Unit and API tests are written alongside development from Month 2 onwards, integration testing begins in Month 3, and Month 5 concentrates on full validation.

| Test type | What is tested | Method |
|---|---|---|
| Unit testing | Journey engine rules, API endpoints, validation functions | Automated unit tests for each module |
| Integration testing | End-to-end flow from input to explanation | Scripted test scenarios for each life event |
| Classifier evaluation | Accuracy of life-event identification | Held-out test set of situation descriptions; accuracy, per-class precision and recall, confusion matrix |
| Grounding evaluation | Whether explanations are supported by retrieved sources | Manual sentence-by-sentence check of a sample of explanations; automated citation checks |
| Fallback testing | Safe behaviour for unsupported, vague or adversarial inputs | Dedicated set of out-of-scope and tricky inputs |
| Legal-content validation | Accuracy of knowledge objects against sources | Two-person review checklist; mentor or expert feedback where available |
| Security testing | Access control, input validation, common vulnerabilities | Role-permission tests, OWASP Top 10 checklist review, basic vulnerability scanning |
| Usability testing | Whether users understand the journey and next step | Task-based sessions with volunteer users (for example students and family members), followed by a short questionnaire |
| Accessibility testing | Contrast, keyboard use, screen-reader labels | Automated accessibility checker plus manual checks against WCAG 2.1 |
| Performance testing | Page load and explanation response times | Measurements on the deployment hardware |

## 25.1 Evaluation criteria

The project will be evaluated against the following questions. These are **planned evaluation criteria**; results will be reported only after testing.

| Evaluation question | How it will be measured |
|---|---|
| Can a user describe a legal situation? | Task completion in usability sessions |
| Can the system identify a supported life event? | Classifier accuracy on the held-out test set |
| Does it ask appropriate clarifying questions? | Scenario tests: correct branch selected for each test case |
| Does it retrieve relevant legal knowledge? | Proportion of test scenarios where the expected knowledge objects are retrieved |
| Does it generate a meaningful journey? | Scenario tests compared against manually prepared expected journeys |
| Are rights and duties presented clearly? | Usability questionnaire responses |
| Are sources visible? | Check that every legal statement and explanation displays a citation |
| Are AI explanations grounded? | Share of sampled explanation sentences supported by the retrieved passages |
| Does the visual journey improve understanding? | Users state the correct next step after using the journey (task-based check) |
| Does the system behave safely when information is unavailable? | Share of out-of-scope inputs correctly handled by the fallback |

# 26. Expected Outcomes

At the end of the five-month project, the team expects to deliver:

- A working web platform where a citizen can describe a supported legal situation and receive a structured, visual journey.
- A reviewed and versioned knowledge base covering the five MVP life events, with a source register and citations.
- A situation-understanding model trained on a project-created dataset, with documented evaluation results.
- A grounded explanation feature using locally run models, with citation checks and fallback behaviour.
- A basic admin and content console supporting review, publishing and versioning.
- Test reports covering functionality, grounding, security, usability and accessibility.
- Project documentation, a deployment build, a final report and a live demonstration.

For citizens, the intended outcome is greater legal awareness and more informed decisions: understanding applicable rights and responsibilities, identifying timely next steps and feeling less confused when navigating legal procedures. The extent to which the prototype achieves this will be assessed through the evaluation described in Section 25.

# 27. Project Scope

## 27.1 MVP life events

The MVP will cover five common, everyday situations:

| # | Area | Life event |
|---|---|---|
| 1 | Consumer | Defective product / refund refused |
| 2 | Employment | Salary not paid |
| 3 | Housing | Tenant security deposit not returned |
| 4 | Cyber | Online fraud / cyber complaint |
| 5 | Police process | Filing a police complaint (process navigation) |

## 27.2 In scope

Situation input, life-event identification, clarifying questions, rights and duties, documents, authorities, procedure journey, visual timeline, action checklist, grounded explanation with citations, disclaimer and fallback, basic admin console, security and privacy controls, testing and deployment of a demonstration build. English is the primary language. Hindi, voice support, saved journeys and feedback are extended features to be added where feasible.

## 27.3 Out of scope for the capstone

Complete coverage of Indian law; legal advice for individual cases; court filing or representation; integration with government systems; state-by-state coverage of every rule; lawyer marketplace features; payment features.

Where a rule differs between states (for example, tenancy), the knowledge base will record the specific source it follows and state this clearly to the user.

# 28. Limitations

- **Limited initial legal coverage:** only five life events will be covered in the MVP, and not every state-specific variation.
- **Dependence on maintained sources:** accuracy depends on the quality and currency of the project knowledge base, which requires regular review.
- **AI limitations:** locally run models are smaller than large commercial models, so classification and explanation quality may be lower. Grounding reduces, but does not remove, the risk of incorrect explanations.
- **Limited training and evaluation data:** the classifier dataset is created by the team and may not reflect all the ways real citizens describe problems.
- **Limited real-world validation:** usability testing will involve a small number of volunteer users, not a large public trial.
- **No formal legal review guarantee:** content is reviewed by the team, with mentor or expert feedback where available, but is not certified by legal professionals.
- **Hardware constraints:** explanation speed and model size depend on the hardware available to the team.
- **Prototype maturity:** the final build is a capstone prototype, not a production service ready for public launch.
- **Student-project time constraints:** extended features such as Hindi, voice and saved journeys depend on progress with the core platform.

# 29. Future Scope

- More life events (for example family matters, property, education grievances and road-traffic issues).
- Additional regional languages and fuller voice-based interaction.
- A constitution explorer presenting fundamental rights and duties in a visual, navigable form.
- A citizen learning mode with short lessons on consumer, tenant, employment and digital-safety rights.
- Legal-aid handoff to appropriate legal services authorities or verified pro-bono services for complex cases.
- Assisted drafting of simple complaint letters for user review.
- Low-bandwidth and offline-friendly mobile access.
- Broader content governance with legal professionals and partner organisations.
- Aggregated, anonymised insights on where citizens most often get stuck, to improve content.

# 30. Risks and Mitigation

| Risk | Impact | Mitigation |
|---|---|---|
| Incorrect or outdated legal content | Users may act on wrong information | Official sources only, two-person review, versioning, review dates, visible "last reviewed" date, correction workflow |
| AI hallucination | Misleading explanations | AI does not decide the legal route; retrieval from published content only; citation and number checks; fallback; manual grounding evaluation |
| Scope expansion | Core features left incomplete | Fixed MVP of five life events; extended features only after the non-AI core works; prioritised backlog |
| Difficulty structuring legal information | Delays in the knowledge base | Start in Month 1; simple, fixed object model; one life event completed end to end first as a template |
| Integration complexity | Late failures when joining modules | Agreed API contracts in Month 2; weekly integration; non-AI core working before AI integration |
| Limited five-month duration | Unfinished features | Milestone tracking every two weeks; early warning and re-planning with the mentor; features ranked by priority |
| Privacy concerns | Exposure of sensitive user information | Data minimisation, no account required, no third-party AI APIs, access control, user-deletable data |
| Performance limits of local models | Slow explanations | Small models, caching of common explanations, template-based fallback, measurement on target hardware |
| Limited training and evaluation data | Weak classifier accuracy | Team-written paraphrase dataset, clarifying questions and confidence thresholds, manual option selection |
| Dependence on external services | Outages or changes outside team control | No third-party AI API by design; official portals linked for reference only, not called at run time |
| Changing legal information | Content becomes outdated after release | Source register with review dates, staleness flags and a re-review process |
| Uneven workload across team | Bottlenecks on key modules | Primary and supporting owners for each module; shared tasks; regular stand-ups |

# 31. Conclusion

KanoonSetu addresses a practical problem: citizens can often find legal information but cannot easily understand how it applies to their situation or what to do next. The project responds with a situation-first platform that connects a citizen's everyday description to a controlled, reviewed legal knowledge base and presents the result as rights, duties, documents, authorities, timelines, a visual journey and a practical checklist.

Machine learning is a core part of the platform. It is used to understand the citizen's description, to find relevant passages and to explain the retrieved content in simple language, with models that run within the project environment on project-maintained data. The legal route itself is built from structured, reviewed knowledge before any explanation is generated, and every explanation is tied to visible sources. This design separates KanoonSetu from a generic AI chatbot and makes its behaviour easier to test and trust.

The scope has been deliberately limited to five common life events so that a team of six students can build, test and demonstrate a complete, reliable workflow within a two-semester combined capstone of approximately five months. The platform is designed for legal awareness and navigation, not legal advice, and its limitations are stated openly. If the core journey is shown to be correct, understandable and safe, the same structure can later be extended to more situations, languages and users.

# 32. References / Sources

## 32.1 Internal project sources

1. KanoonSetu Final Project Documentation, Version 2.0 (DOCX/PDF), team K4C0204, September 2026.
2. Team member details spreadsheet (final), K4C0204_members_finaldetails.xlsx, September 2026.
3. Capstone concept report on citizen legal understanding (earlier version of the concept, shared by the project mentor), September 2026.
4. Official capstone group discussion record (project selection, scope and AI approach decisions), September 2026.

## 32.2 Official legal and government sources (planned knowledge sources)

All URLs were accessed on 18 September 2026.

5. India Code, Legislative Department, Ministry of Law and Justice, Government of India. https://www.indiacode.nic.in
6. Legislative Department, Ministry of Law and Justice, Government of India. https://legislative.gov.in
7. Department of Justice, Government of India. https://doj.gov.in
8. National Legal Services Authority (NALSA). https://nalsa.gov.in
9. National Consumer Helpline, Department of Consumer Affairs, Government of India. https://consumerhelpline.gov.in
10. National Cyber Crime Reporting Portal, Ministry of Home Affairs, Government of India. https://cybercrime.gov.in
11. National Portal of India. https://www.india.gov.in
12. Ministry of Electronics and Information Technology, Data Protection Framework (Digital Personal Data Protection Act, 2023). https://www.meity.gov.in/data-protection-framework

Candidate Acts for the MVP life events, to be verified against their official texts on India Code during Month 1: the Consumer Protection Act, 2019; the Code on Wages, 2019; the Model Tenancy Act, 2021 and applicable state tenancy laws; the Information Technology Act, 2000; and the Bharatiya Nagarik Suraksha Sanhita, 2023.

## 32.3 Technical references

13. P. Lewis et al., "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks," *Advances in Neural Information Processing Systems (NeurIPS)*, 2020. https://arxiv.org/abs/2005.11401
14. N. Reimers and I. Gurevych, "Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks," *Proceedings of EMNLP-IJCNLP*, 2019. https://arxiv.org/abs/1908.10084
15. OWASP Foundation, "OWASP Top Ten." https://owasp.org/www-project-top-ten/
16. World Wide Web Consortium (W3C), "Web Content Accessibility Guidelines (WCAG) 2.1." https://www.w3.org/TR/WCAG21/
