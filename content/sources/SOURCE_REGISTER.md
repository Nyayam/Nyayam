# Source register — Consumer: defective product / refund refused (slice 1)

| | |
|---|---|
| Task | W01-08 (MEP §26; backlog E2-1): start the consumer legal source register |
| Owner | WS4 (Vishal Baniwal). Registered by the implementation agent on 24 Sep 2026 for WS4 review. |
| Retrieval date | **24 Sep 2026** for every file, except `cpa-2019-gazette.pdf` (downloaded from eGazette during the feasibility sprint, same date). |
| Storage | `content/sources/files/`, byte-exact (`.gitattributes` marks the folder binary so the SHA-256 values below stay valid) |
| Rules | Official sources only (DEC-024). The server never fetches sources; they are downloaded at development time and uploaded (DEC-023, exception X3). **Registering a source is not legal verification.** No legal conclusions are drawn here. |
| Format note | This is a pre-validator register (Markdown). From W02 the entries become `Source` / `SourceVersion` records (KNOWLEDGE_MODEL §5) validated by `ks validate`; the fields below map one to one. |

**Status vocabulary**

| Field | Values |
|---|---|
| Extraction | `TEXT` (text layer extractable), `IMAGE-ONLY` (needs OCR or manual transcription), `HTML` |
| Verification | `PENDING` (registered, not legally reviewed), `IN REVIEW`, `VERIFIED` (reviewer ≠ author, checklist stored) |

---

## 1. Register

| ID | Title (as shown by the issuing site; see identification) | Issuing authority | Type | Version / date (from the document's own text) | Canonical location (official) | Local file | SHA-256 | Extraction | Verification | Review due |
|---|---|---|---|---|---|---|---|---|---|---|
| SRC-CPA-2019-GAZ | The Consumer Protection Act, 2019 (No. 35 of 2019) | Legislative Department, Ministry of Law and Justice; Gazette of India | Act (as enacted) | Gazette of India Extraordinary, Part II Section 1, No. 54, 9 August 2019 | egazette.gov.in (sprint download); also listed at consumeraffairs.gov.in/pages/consumer-protection-acts | `files/cpa-2019-gazette.pdf` (40 pages) | `0ae7f82ab5b77d50087cd4cd2dd2dbc12755c0bdb31371fdefd042b020d50756` | TEXT (127,820 chars) | PENDING | Set by WS4 |
| SRC-CPA-2019-CORR | Corrigendum to CP Act 2019 | Ministry of Law and Justice (Legislative Department) — **read from the rendered image, 25 Sep 2026**; the department's site only lists it | Corrigendum | Gazette of India Extraordinary, Part II Section 1, No. 27, 24 April 2020, CG-DL-E-24042020-219118; corrects Gazette p. 20 lines 12–13 (s. 38(5)): for “sub-sections (1) and (2)” read “sub-sections (2) and (3)” (transcription in [W02-09 V-07](../research/W02-09_VERIFY_RESEARCH.md); reviewer cross-check pending) | consumeraffairs.gov.in/public/upload/files/CP%20Act%202019-corrigendum_1732702741.pdf | `files/cpa-2019-corrigendum.pdf` (1 page) | `3f6edfe5afd9f8b5101d364546afb8b67891ec956af5d6440c979cf2064e73af` | **IMAGE-ONLY** | PENDING | Set by WS4 |
| SRC-CPA-2019-COMM | Notification regarding the Consumer Protection Act, 2019 coming into force | Department of Consumer Affairs | Notification (commencement) | Text shows S.O. 2351(E), 15 July 2020 | consumeraffairs.gov.in/public/upload/files/Act%20into%20force_1732702865.pdf | `files/cpa-2019-commencement-notification.pdf` (2 pages) | `636aa9e92a972c1cf556f0421aedf0c181bd2a29bbc37f484917d987cd488ed5` | TEXT | PENDING | Set by WS4 |
| SRC-CP-JURIS-2021 | The Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021 | Department of Consumer Affairs | Rules (pecuniary jurisdiction) | Text shows G.S.R. 912(E), 30 December 2021 | consumeraffairs.gov.in/public/upload/files/232278_1732705181.pdf (**identical file** also at …/232278_1732705029.pdf) | `files/jurisdiction-rules-2021.pdf` (2 pages) | `dd22dbfa7ac8bc0ef968765d6cd521ad7a29742afb071b9a919c164f83b765b7` | TEXT | PENDING — **must confirm this is the operative instrument and has no later amendment** | Set by WS4 |
| SRC-CP-ECOM-2020 | Consumer Protection (E-Commerce) Rules, 2020 | Department of Consumer Affairs | Rules | Gazette of India Extraordinary, Thursday 23 July 2020, Gazette ID CG-DL-E-23072020-220661 (the corrigendum below refers to G.S.R. 462(E) of 23 July 2020) | consumeraffairs.gov.in/public/upload/files/E%20commerce%20rules_1732703966.pdf | `files/ecommerce-rules-2020.pdf` (11 pages) | `3012b37f6f6dba2d29523abf10f43fbb3a503768e578ef0fa02e4b9e4593bd0c` | TEXT (37,078 chars; some pages bilingual) | PENDING | Set by WS4 |
| SRC-CP-ECOM-2020-CORR | Corrigendum to the Consumer Protection (E-Commerce) Rules, 2020 | Department of Consumer Affairs | Corrigendum | Text shows G.S.R. 488(E), 4 August 2020 | consumeraffairs.gov.in/public/upload/files/Corrigendum%20to%20e%20commerce%20rules_1732704181.pdf | `files/ecommerce-rules-2020-corrigendum.pdf` (1 page) | `47f56d66c0df51a58694acb8b2833714bd65a85bd781161535708dfa59fb2086` | TEXT | PENDING | Set by WS4 |
| SRC-CP-ECOM-AMD-2021 | Consumer Protection (E-Commerce) (Amendment) Rules, 2021 | Department of Consumer Affairs | Amendment rules | Text shows G.S.R. 328(E), 17 May 2021 | consumeraffairs.gov.in/public/upload/files/Consumer%20Protection%20(E-Commerce)%20(Amendment)%20Rules,%202021_1732704241.pdf | `files/ecommerce-amendment-rules-2021.pdf` (2 pages) | `a7db1f7a8c900e0bc9c7fcb1f2921130ff85e6fac517fb5222efcf76cf559654` | TEXT | PENDING | Set by WS4 |
| SRC-CP-ECOM-AMD-2026 | The Consumer Protection (E-Commerce) (Amendment) Rules, 2026 | Department of Consumer Affairs | Amendment rules | **G.S.R. 789(E), 9 September 2026; in force from 1 January 2027** (r. 1(2); numbers read from the rendered page because the text layer drops digits, 25 Sep 2026); Gazette ID CG-DL-E-10092026-276125 | consumeraffairs.gov.in/public/upload/files/E%20Commerce%20Amendment%20Rules%202026_1789127949.pdf | `files/ecommerce-amendment-rules-2026.pdf` (7 pages) | `78b0b8de1b6c0e9c8b9c639e4b2bc17ec65abcb807b34690529129e2a3014ab3` | TEXT (18,712 chars) | PENDING — **currency alert (§2)** | Set by WS4 |
| SRC-NCH-PORTAL | National Consumer Helpline portal (home page snapshot) | Department of Consumer Affairs, National Consumer Helpline | Official portal (procedure / authority channels) | Snapshot 24 Sep 2026 of the page served at consumerhelpline.gov.in/public/ | https://consumerhelpline.gov.in/public/ | `files/nch-portal-home-snapshot.html` (118,034 bytes) | `de11d62f807b3333a08ec5d9ea7f844078d351adeb2d3b60e3bb548ca1489768` | HTML | PENDING — **the specific procedure pages are not yet identified** (W02-09) | Set by WS4 |

"Review due" is left for WS4. KNOWLEDGE_MODEL requires a `next_review_due` for every source but defines no default interval, so none is invented here.

## 2. Alerts for the legal critical path (become `verify` issues in W02-09)

| # | Alert | Why it matters for slice 1 | Action |
|---|---|---|---|
| A-1 | **E-Commerce (Amendment) Rules, 2026 exist** (Gazette ID dated by encoding 10 Sep 2026; listed on the department's site). | Slice step 3 (complaint to the platform's grievance officer) cites the E-Commerce Rules 2020. An amendment two weeks old may change the obligations relied on. | WS4 reads the 2020 Rules together with the 2021 and 2026 amendments and the 2020 corrigendum before any step-3 draft. The operative text is the Rules **as amended**. |
| A-2 | The **Corrigendum to the CP Act 2019** is image-only. | A corrigendum may correct wording in sections the slice cites. It cannot be machine-extracted or cited as text until transcribed. | WS4 transcribes it (reviewer cross-checks) or OCRs it; records which sections it corrects. |
| A-3 | The Act's pecuniary limits (Gazette s. 34(1) etc.) are superseded or supplemented by the **Jurisdiction Rules, 2021**, per the sprint's [VERIFY] note (FIRST_VERTICAL_SLICE §4). | The value band question and "which Commission" depend on the operative limits. | WS4 confirms from the rules text that G.S.R. 912(E) is operative and checks for later amendments (department listing, eGazette, India Code). |
| A-4 | The Gazette copy of the Act is **as enacted** (9 Aug 2019). | Later amendments to the Act itself, if any, would not be reflected. | Check India Code (reachable on 24 Sep 2026) for the Act's amendment history; register any amending Act. |
| A-5 | The department's listing page mislabels at least one link: one file is linked under two different rule titles. | Titles must come from the document's own text, not from link labels. | Always identify an instrument from its first page (G.S.R./S.O. number and date), as done above. |
| A-6 | NCH portal pages are dynamic. | The procedure and contact details used for Authority objects need the specific page, captured on the day it is verified (KNOWLEDGE_MODEL §7.3 item 7). | WS4 identifies the pages (grievance registration, contact channels) and snapshots them with `verified_on`. |

## 3. Not registered (on purpose)

- Secondary sources (news, blogs, law-firm summaries): may guide research, never cited (DEC-024).
- Consumer Commission procedure regulations and mediation rules/regulations: listed on the department's site, but outside the W01-08 scope. WS4 adds them if a slice step cites them (e.g. mediation, step 7).

## 4. Change log

| Date | Change | By |
|---|---|---|
| 24 Sep 2026 | Register created; 8 official files downloaded from consumeraffairs.gov.in and consumerhelpline.gov.in, plus the sprint's Gazette copy; hashes recorded; alerts A-1…A-6 | Implementation agent (for WS4 review) |
| 25 Sep 2026 | W02-09 research ([W02-09_VERIFY_RESEARCH.md](../research/W02-09_VERIFY_RESEARCH.md)): hashes re-checked 9/9; SRC-CPA-2019-CORR identified from its own text (issuer corrected: Legislative Department, 24 Apr 2020, s. 38(5)); SRC-CP-ECOM-AMD-2026 identified as G.S.R. 789(E) of 9 Sep 2026, in force 1 Jan 2027 (substitutes r. 4(2), (5), (6), (7) of the 2020 Rules). Alerts A-1…A-4, A-6 now tracked as V-01…V-10. No file or hash changed. | Implementation agent (for WS4 review) |
