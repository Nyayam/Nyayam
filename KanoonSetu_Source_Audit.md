# KanoonSetu – Internal Source Audit

**Purpose:** internal record of how the teacher-facing capstone report was reconciled from the project evidence. This file is **not** part of the faculty submission.
**Audit date:** 18 September 2026
**Outputs produced:** `KanoonSetu_Capstone_Report.md` (master), `.docx`, `.pdf`, `KanoonSetu_Project_Timeline.md`, this audit, and `KanoonSetu_Report_Figures/` (7 diagrams, PNG + SVG).

---

## 1. Assets inspected

The capstone folder is flat, with no subfolders. Every file was opened and read in full.

| # | File | Date (file) | Type | Purpose / finding | Status |
|---|---|---|---|---|---|
| 1 | `CAPSTONE PROJECT K4RGC0204.zip` | 18 Sep 2026 | ZIP | Official WhatsApp group export, containing `chat.txt` and `chat.md`. Both were extracted and read in full; they hold the same messages, with `chat.md` as a formatted copy. Covers 3–18 Sep 2026. | **Primary source for decisions** |
| 2 | `KanoonSetu_finaldocumentation.docx` | 12 Sep 2026 (last modified by Hardik Saini) | DOCX | Latest formal KanoonSetu documentation, "Version 2.0": 17 sections, MVP/VP module map, AI-last design, governance, a 90-day plan. It has no images; its diagrams are tables and text. | Main formal source; partly superseded (see §4) |
| 3 | `KanoonSetu_finaldocumentation.pdf` | 12 Sep 2026 | PDF (13 pp.) | PDF export of item 2. The text was compared with the DOCX and matches. Visual defect: the "CAPSTONE PROJECT DOCUMENTATION" line is duplicated on the cover. | Duplicate of item 2 |
| 4 | `K4C0204_members_finaldetails.xlsx` | 12 Sep 2026, 13:44 | XLSX | **Final** team sheet: six members with registration numbers, section K4C0204, title "KanoonSetu – India's Legal Awareness & Action Platform", 50-word description and outcome. | **Authoritative for team data** |
| 5 | `K4C0204_members_details.xlsx` | 12 Sep 2026, 07:41 | XLSX | Earlier version of item 4 with the same members and IDs. Title was "VidhiYatra – India's Legal Understanding & Action Platform", and the outcome contained unverified numeric claims. | Superseded |
| 6 | `NyayaSetu_OS_Capstone_Report.pdf` | 9 Sep 2026 | PDF (23 pp.) | Mentor-shared concept report "NyayaSetu OS". It contains the original AI-last architecture, 14 modules, a fixed stack (React, Node/Express, MongoDB, Neo4j, OpenSearch, Qdrant, MinIO, a "hosted LLM API"), numeric targets and a 5-phase roadmap. It has no images; its diagrams are ASCII. | Origin of the concept; superseded in name, AI approach and stack |
| 7 | `Capstone_Brief_ClaimSense_LaneLedger.pdf` | 6 Sep 2026 (author: Swastik Singh) | PDF (11 pp.) | Two unrelated individual proposals: ClaimSense (warranty claim adjudication) and LaneLedger (freight billing), both on MERN plus Python ML. | **Unrelated; excluded** |

**Referenced in the chat but not present in the folder** (not inspectable): `BTech_Final_Year_Capstone_Project_Requirements_10_Sections_Final.docx` (university requirements template), `Capstone_Project_Proposals.pdf`, `Capstone Idea.pdf`, `ARTHA_One_Year_Capstone_Proposal.pptx`, `FINOS_One_Year_Capstone_Proposal.pptx`, `ASLI_Project_Report.docx`, `CoLoad_Sentinel_Capstone_Proposals.pdf`, `ClearRing_and_Sieve_Detailed_Capstone_Proposals.pdf`, one voice message, and two unnamed documents sent by Swastik Singh. Because the university's 10-section requirements template was not available, the user's 33-item structure was used as specified.

---

## 2. Participant identification (from the WhatsApp export)

| Chat identity | Identified as | Basis |
|---|---|---|
| Group creator / "sir" | **Project mentor, Hitesh Jangid** | Hardik tagged "@~Hitesh Jangid sir kindly review" on 12 Sep, and this number replied with the review. This number also shared the NyayaSetu report. |
| "Hardik🫂" | Hardik Saini | Shared the final spreadsheet and final documentation |
| "Veronica👺" | Veronica | Display name |
| "You" (exporter) | Swastik Singh | Author metadata on the spreadsheets and the ClaimSense brief |
| Number added by Hardik after "add Harsh Pawar" | Harsh Pawar | Timing; another member said "harsh ne present kiya tha" about this person's idea |
| Number that replied "Vishal" in the roll-call | Vishal Baniwal | Self-identification |
| Number that replied "~mohit" in the roll-call | Mohit | Self-identification |

Group name in the export: "CAPSTONE PROJECT **K4RGC0204**". Section in both spreadsheets: **K4C0204**. The report uses the spreadsheet value (see §6).

---

## 3. Reconstructed project history

| Date (2026) | Event | Source |
|---|---|---|
| 3 Sep | Mentor forms the group, shares the requirements template, and asks every student for 2 researched ideas ("no one-prompt AI ideas"). | Chat |
| 6 Sep | Individual proposals are submitted (Vishal: 2 ideas; Swastik: ClaimSense/LaneLedger; Harsh: ARTHA/FINOS/ASLI; Hardik: CoLoad/Sentinel; Veronica: ClearRing/Sieve). Mentor prefers Vishal's second idea for now. | Chat, item 7 |
| 8 Sep | Mentor feedback: ideas lack a **day-to-day use case**, and most **depend on data or vendors** the team cannot get. | Chat |
| 9 Sep | Mentor suggests combinations (land digitisation, CoLoad, NAAC, finance), then shares **NyayaSetu OS**: "Existing platforms help users find laws. NyayaSetu helps users understand, navigate, and act on laws…" Harsh and Vishal note that Harsh had pitched a similar rights-awareness idea earlier, which the mentor had then rejected. The mentor says the idea was refined to be **citizen-centric and educational**. | Chat, item 6 |
| 10 Sep (00:00–00:22) | Key design discussion: "not against anyone… **not a bot**… give all possible options, rest is their choice"; "problem to solution, simplest way to explain and visualise"; "keep text minimal, simplified, visual, practical"; **"AI is the last layer. The core system should work well even without AI APIs"**; "no Gemini/Groq-type LLM APIs"; "RAG is one part, not the complete tech stack"; "knowledge changes". Harsh proposes RAG as a retrieval layer, with versioning, amendments and judgments. | Chat |
| 10 Sep | Mentor asks for the final title and a 50-word description per member. | Chat |
| 12 Sep, 07:41 | First spreadsheet: **VidhiYatra**, with numeric outcome claims. | Item 5 |
| 12 Sep, 13:11 | Mentor: "Make the outcome properly" and **"change the name; 'Vidhi' is not allowed, a faculty member in our department has that name."** | Chat |
| 12 Sep, 13:44–20:05 | Final spreadsheet and final documentation are shared under **KanoonSetu**. Harsh casually suggests "Paardarshi"; there is no follow-up. | Items 2–4, chat |
| 12 Sep, 21:13–21:14 | Mentor reviews the final documentation: **"Add AI part — without AI not possible. AI is core. But no AI API model; use own machine learning based on local data."** | Chat (latest design decision) |
| 18 Sep | Attendance messages only; no design content. | Chat |

---

## 4. Conflicts and how they were resolved

| # | Conflict | Sources | Resolution in the report | Confidence |
|---|---|---|---|---|
| C1 | **Project name**: NyayaSetu OS → VidhiYatra → KanoonSetu (plus a "Paardarshi" suggestion) | Items 5, 6, 4, 2; chat | **KanoonSetu** everywhere. "Vidhi" was rejected by the mentor; Paardarshi was a single casual suggestion that was never adopted. | High |
| C2 | **Subtitle**: "Legal *Understanding* & Action Platform" (NyayaSetu, VidhiYatra, final DOCX) vs "Legal *Awareness* & Action Platform" (final spreadsheet) | Items 2, 4, 5, 6 | "**Awareness**". It is the later value in the final spreadsheet and matches the user's instruction. | High |
| C3 | **Role of AI**: NyayaSetu used a "hosted LLM API" as the last layer. On 10 Sep the mentor said AI is the last layer, the system must work without AI APIs, and no Gemini/Groq. On 12 Sep, the mentor's **latest** word was "AI is core… no AI API model, own ML on local data". The user's brief suggested "an appropriate LLM/API". | Item 6, chat, user brief | AI is described as a **core component** (situation classifier, semantic retrieval, grounded explanation) running **within the project environment on project-maintained data, with no third-party AI API**. The **AI-last principle is kept for the legal route**: the journey is built deterministically, and generative explanation comes last. The stack section is flexible on *which* local models are used, but not on using third-party AI APIs, because the mentor's later explicit decision overrides the earlier documents and the generic brief. | High (mentor's explicit latest decision) |
| C4 | **Duration**: the final DOCX has a "90-day plan"; Harsh said "we have 1 year to implement"; the proposal filenames say "One_Year". | Item 2, chat | **Two-semester combined capstone, approximately five months**, per the user's instruction. The 90-day plan was removed entirely. | High (user instruction) |
| C5 | **Technology stack**: NyayaSetu and the final DOCX name React/Node/MongoDB/Neo4j/OpenSearch/Qdrant/MinIO/Docker. MERN appears only in the unrelated ClaimSense brief. The chat never finalises a stack. | Items 2, 6, 7; chat | Architecture is described technology-neutrally, and these tools are listed only as **possible** technologies, with the statement that the final stack will be chosen during implementation. | High |
| C6 | **Numeric targets**: VidhiYatra/NyayaSetu claimed "within 3 interactions", "100% citation", "8+ life events", "Hindi + 2 regional languages", "≥85% comprehension". The final DOCX says numbers are targets to be reported only after testing, but leaves a dangling sentence about "numerical values above" with no numbers present. The mentor asked for the outcome to be rewritten. | Items 2, 5, 6; chat | Unverified numbers removed. Evaluation criteria are stated as measurement methods, clearly labelled as planned and not achieved. | High |
| C7 | **Life-event coverage**: NyayaSetu lists 8+ (lost job, cyber fraud, property, marriage/divorce, consumer, tenant, salary, college grievance). The final DOCX recommends a first five. | Items 2, 6 | **MVP = five life events** from the final DOCX (consumer refund, salary not paid, tenant deposit, online fraud, police complaint). The others go to future scope. | High |
| C8 | **Voice and multilingual**: the final spreadsheet description says "plain language **or voice**" and "diverse languages". The final DOCX MVP is text-based, with multilingual/voice as VP. Harsh suggested multilingual support in chat. | Items 2, 4; chat | Text input is the MVP. Hindi and voice are **extended features "where feasible"** (Month 4). Regional languages are future scope. Voice is not presented as a firm requirement. | Medium–High |
| C9 | **Module list**: NyayaSetu/DOCX have 14 modules, including Constitution Explorer, Learning Mode and the Consequence Engine. | Items 2, 6 | MVP modules are M1–M9 plus cross-cutting. Accounts/feedback and language/voice are extended. Constitution Explorer and Learning Mode are future scope. Consequence view is extended, "where the reviewed source supports it". | High |
| C10 | **Legal specifics in the old report**: NyayaSetu included concrete but unverified legal details (e.g., "1 month post-vacation" deposit timeline, "15 days" seller response). | Item 6 | **Excluded.** Examples in the report are marked illustrative, and the legal content is to come from the reviewed knowledge base. | High |
| C11 | **Compliance claims**: the old documents speak of "DPDP-aligned", "published SLA" and "encryption at rest". | Items 2, 6 | Rephrased as "guided by DPDP Act principles; no formal compliance or certification claimed". No SLA is claimed. | High |
| C12 | **Section code**: the group is named K4RGC0204; the spreadsheets say K4C0204. | Chat, items 4–5 | Report uses **K4C0204** (the formal spreadsheet value). The group code is not used in the report. | Medium (a possible group code vs section distinction was not confirmed) |

---

## 5. Decisions treated as final

- Project: **KanoonSetu – India's Legal Awareness & Action Platform**.
- Team of six members, with names and registration numbers exactly as in `K4C0204_members_finaldetails.xlsx`.
- A citizen-centric, educational, situation-first platform that gives neutral options (not directed against anyone) and is **not a chatbot**.
- Product flow: Situation → Understand → Connect → Navigate → Act → Explain (derived from the final DOCX "Understand/Connect/Act/Explain" plus the journey).
- Structured legal knowledge objects (rights, duties, procedures, documents, authorities, timelines), a knowledge graph, a visual journey and an action checklist.
- **AI-last for the legal route**, and **AI as a core component** using own/local ML on local data, with **no third-party AI API** (mentor, 10 and 12 Sep).
- RAG as a retrieval layer, not the whole system (mentor and Harsh, 10 Sep).
- Legal knowledge governance: source register, versioning, review, fallback (final DOCX, and the mentor's "knowledge changes").
- Minimal text; simple, visual and practical presentation (mentor, 10 Sep).
- Five-month, two-semester duration (user instruction).

## 6. Items treated as proposals or open (kept flexible)

- Specific frameworks and databases (React/Next.js, Node/Python, PostgreSQL/MongoDB, Neo4j, OpenSearch/Qdrant/FAISS/pgvector, MinIO, Docker).
- The exact local explanation model (a small open model vs template/extractive generation), which depends on hardware.
- Hindi, Hinglish, voice input and TTS, saved journeys, feedback, and a consequence view (extended, "where feasible").
- **The team work distribution in Section 24 was proposed by the report author.** Nothing in the chat assigns roles. The allocation was inferred from weak signals: Harsh built a prior law-advisor AI project and led the RAG discussion; Hardik compiled and submitted the final documents; Swastik produced backend-heavy proposals and the spreadsheets. **The team should confirm or adjust it.**
- Mentor name on the cover ("Hitesh Jangid"), taken from the WhatsApp tag. **The team should confirm the spelling and title.**
- Candidate Acts for the MVP life events are listed as "to be verified in Month 1", not as confirmed legal mappings.

## 7. Outdated or unrelated information excluded

- The names NyayaSetu / NyayaSetu OS, VidhiYatra and Paardarshi.
- The 90-day plan, "Day 15/30/45…" checkpoints and the "Priority rule for the 90 days".
- The "hosted LLM API" as the AI layer.
- Numeric success claims (≤3 interactions, 100% citation, ≥85% comprehension, 8+ life events, ≥95% fallback).
- Unverified statutory timelines and sample legal outcomes from the NyayaSetu walkthrough.
- The ClaimSense and LaneLedger proposals, the MERN stack reference, and other members' unrelated proposals (ARTHA, FINOS, ASLI, CoLoad, Sentinel, ClearRing, Sieve).
- Administrative chat content: attendance, marks warnings, the Academic Fair notice and the SIH question.
- The duplicated cover line from the old PDF.

## 8. Unresolved ambiguities

1. **Duration wording.** The chat mentions "1 year to implement" and "One_Year" proposals. The user specified five months across two semesters, and the report follows the user. If the university calendar differs, only Section 23 and the timeline file need to change.
2. **Group code vs section.** The difference between K4RGC0204 (group name) and K4C0204 (spreadsheet section) is unexplained.
3. **How "own machine learning" is interpreted.** The report reads this as locally run models, trained or fine-tuned (or configured) on project data, with no external API. If the mentor intends models trained only from scratch (no pre-trained open models), the explanation component should fall back to template/extractive generation, and the embedding choice may change.
4. **The university's 10-section requirements template** was not available in the folder. The report follows the user's 33-item structure, which can be mapped onto the template if needed.
5. **Legal review capacity.** No legal expert is identified in any source. The report commits only to team review, with mentor or expert feedback where available.

## 9. Final consistency audit (performed after generating the PDF)

| Check | Result |
|---|---|
| Project name "KanoonSetu" used throughout; no NyayaSetu/VidhiYatra/ClaimSense/LaneLedger/Paardarshi in the report, DOCX or PDF | Verified by automated text search (see §10) |
| Five months, two-semester combined, stated explicitly; no 90-day plan | Verified |
| Stack flexible; only possible technologies listed | Verified (Section 21) |
| Team names and IDs match the final spreadsheet | Verified |
| WhatsApp decisions reflected (name change, not-a-bot, options, minimal text, AI-last route, AI core, no AI API) | Verified |
| Casual ideas not presented as requirements (voice, multilingual, Paardarshi) | Verified |
| MVP, extended and future scope separated | Verified (Sections 11, 12, 27, 29) |
| No unsupported statistics; evaluation criteria labelled as planned | Verified |
| No placeholder/TODO text | Verified by automated search |
| TOC page numbers match actual PDF pages (32 entries) | Verified by script |
| PDF inspected page by page for overflow, clipping, broken tables, blank pages | Done; issues found and fixed (see §10) |
| Markdown, DOCX and PDF contain the same content | Verified by automated text comparison (see §10) |

## 10. PDF quality-assurance log

| Iteration | Issue found | Fix |
|---|---|---|
| 1 | Diagram text too small for print (1400 px canvases scaled to 16 cm meant ~4.5 pt text) | Redrew all diagrams at 1000 px width with 16–22 px text; split the knowledge diagram into a flow diagram and an example graph |
| 1 | All captions read "Figure 1" | Set explicit sequence values in the caption fields |
| 1 | List of Figures on its own nearly blank page | Compacted the TOC/LoF spacing so both fit on page 2 |
| 1 | Numbered reference lists restarted at 1 | Converter keeps the original numbers |
| 2 | Table first column split "Comprehension" mid-word | Column widths now respect the longest word in each column |
| 2 | Literal asterisks in the "16.2" heading | Removed emphasis markup from the heading |
| 2 | Page 17 about 70% blank (RAG figure pushed to the next page) | Moved Figure 6 before the step list |
| 3 | Last page held a single reference line | References typeset at 10 pt with single spacing; the report now ends on page 31 |
| Diagrams | Arrow and label overlaps (Figures 1, 4, 5, 7); clipped bottom box (Figure 3); overflow in the Citizen box (Figure 1) | Rerouted arrows, added white label backgrounds, resized canvases |
