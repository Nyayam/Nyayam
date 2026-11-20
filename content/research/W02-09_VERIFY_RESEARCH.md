# W02-09 — [VERIFY] research for the consumer slice

| | |
|---|---|
| Task | W02-09: research every slice [VERIFY] item, one issue each (MEP §9.3) |
| Date | 25 Sep 2026 |
| Researched by | Implementation agent, for WS4 (Vishal Baniwal). **Not a legal review.** Every result below is *evidence for WS4*. Nothing counts as resolved until a WS4 author confirms it and a second member reviews it (DEC-020/021). |
| Sources used | Only files in the [source register](../sources/SOURCE_REGISTER.md), re-hashed before use (9/9 SHA-256 match). Text extracted locally with pypdf. Where the text layer dropped characters (the 2026 amendment's numbers; the image-only corrigendum), the page was **rendered and read visually**, and that is noted. Two official websites were tried for currency checks (see V-09). |
| Output | This record, plus register updates (dated entry, 25 Sep 2026). **No production YAML was written:** unresolved facts stay out of `content/<life_event>/` (MEP §9.1). |

## Status summary

| # | Item (origin) | Status | Blocks |
|---|---|---|---|
| V-01 | Step 3: platform grievance officer (slice §4 row 3) | **Evidence found** — WS4 confirm | Step-3 draft |
| V-02 | E-Commerce (Amendment) Rules 2026 (alert A-1) | **Evidence found; decision ESCALATED** (validity windows) | Step-3 and 5a drafts |
| V-03 | Commission pecuniary limits / value bands (slice §4 `value_band`, §4 note; alert A-3) | **Evidence found** for the 2021 Rules; **later-amendment check ESCALATED** | `value_band` question, filing step |
| V-04 | Step 1: source for evidence guidance (slice §4 row 1) | **Not found** in registered sources — **ESCALATED** | Step-1 draft |
| V-05 | Step 2: write to the seller first (slice §4 row 2) | **Partial** (online marketplace sellers only) — **ESCALATED** | Step-2 draft |
| V-06 | Step 5a: NCH settlement support; NCH channels (slice §4 row 5a, authorities note; alert A-6) | **Partial** (home-page snapshot only) — **ESCALATED** for page capture | Step 5a, NCH Authority object |
| V-07 | Corrigendum to the CP Act 2019 is image-only (alert A-2) | **Transcribed** (visual read) — reviewer cross-check | Any object citing s. 38(5) |
| V-08 | Time limit and delay (s. 69) used by S3 | **Evidence found** (registered Gazette text) | Timeline object |
| V-09 | Amendments to the Act itself (alert A-4) | **ESCALATED** (official site unreachable) | Every Act-based object before Gate 3 |
| V-10 | Draft rights/duties: s. 2(9), s. 35, s. 39 (slice §4 note) | **Evidence found** (registered Gazette text) — WS4 to select passages | Rights, filing step |

A-5 (link labels on the department's listing are unreliable) is a working rule, not a fact to verify. It was applied throughout: every instrument is identified from its own first page.

Out of slice scope and not researched here: labour-law state variation (FIRST_VERTICAL_SLICE §1, life event 2, W09).

---

## Issues (ready to paste into GitHub as `verify` issues; template `.github/ISSUE_TEMPLATE/legal-verify.md`)

### V-01 — VERIFY: e-commerce platforms must have a grievance officer who acknowledges and redresses complaints

- **Statement to verify:** "For online purchases: raise a complaint with the platform's grievance officer" (FIRST_VERTICAL_SLICE §4, step 3, condition `purchase_channel = online`).
- **Where used:** LE-CONS-0001, step 3; question `purchase_channel`.
- **Candidate official source:** SRC-CP-ECOM-2020, Consumer Protection (E-Commerce) Rules, 2020 (G.S.R. 462(E), 23 Jul 2020), file `ecommerce-rules-2020.pdf` (`3012b37f…`).
- **Evidence:**
  - Rule 4(4) (English text, PDF p. 8): every e-commerce entity "shall appoint a grievance officer for consumer grievance redressal, and shall display the name, contact details, and designation of such officer on its platform".
  - Rule 4(5) (PDF p. 9): the grievance officer "acknowledges the receipt of any consumer complaint within forty-eight hours and redresses the complaint within one month from the date of receipt of the complaint".
  - Rule 4(2)(d) requires the officer's contact details to be displayed.
  - Rule 6(3) (sellers on a marketplace) is relevant to V-05.
- **Amendments checked:**
  - Corrigendum G.S.R. 488(E) (SRC-CP-ECOM-2020-CORR) only corrects clause labels (क→a … च→f) on pp. 8–10.
  - Amendment 2021 G.S.R. 328(E) (SRC-CP-ECOM-AMD-2021) substitutes only rule 4(1).
  - Neither changes rule 4(4)–(5).
  - The 2026 amendment does change rule 4(5), from 1 Jan 2027 → **V-02**.
- **Resolution:** source registered: yes. Passage: r. 4(4), r. 4(5). Result: **supported as of 25 Sep 2026, subject to V-02**. WS4 to confirm and cut passages `ECOM2020-S4-4` and `ECOM2020-S4-5`. Note: the passage id format in KNOWLEDGE_MODEL §4 uses `S` for rule numbers too.

### V-02 — VERIFY: effect of the Consumer Protection (E-Commerce) (Amendment) Rules, 2026 (alert A-1)

- **Statement to verify:** the step-3 and step-5a drafts rely on the E-Commerce Rules 2020; an amendment was published in September 2026.
- **Where used:** step 3 (grievance officer); step 5a (NCH); any Right citing the E-Commerce Rules.
- **Candidate official source:** SRC-CP-ECOM-AMD-2026, file `ecommerce-amendment-rules-2026.pdf` (`78b0b8de…`).
- **Evidence** (English text PDF pp. 5–7; **numbers read visually from the rendered page**, because the text layer drops digits):
  - It is **G.S.R. 789(E), New Delhi, 9 September 2026**.
  - Rule 1(2): it "shall come into force with effect from 1st January, 2027".
  - Rule 3(a) substitutes rule 4 sub-rules **(2), (5), (6) and (7)** of the 2020 Rules. Among the changes:
    - new 4(5): the grievance officer "acknowledges the receipt of any consumer complaint within forty-eight hours, **provides the complainant with a copy of the complaint as recorded by the grievance officer** and redresses the complaint within one month";
    - new 4(7): "Every e-commerce entity **shall become a partner** in the convergence process of the National Consumer Helpline". The 2020 text says it "shall endeavour on a best effort basis to become a partner".
  - It also amends rules 3(1)(j), 4(11), 5(3), 6(5) and 7(1), and inserts new sub-rules on sponsored listings, prior price, invoices and dark patterns. These do not affect the slice's steps as drafted.
- **Consequence:**
  - Today, and at Release 1 (W06, about November 2026), the **2020 text** of rule 4(5) and 4(7) is operative.
  - During the final demo and submission (W20, about February 2027), the **2026 text** is operative.
- **Decision needed (ESCALATED to WS4 + mentor):** how to represent a rule that changes during the project. Recommended option, which uses fields that already exist:
  1. Register the 2026 amendment in `amended_by` of SRC-CP-ECOM-2020.
  2. Publish step-3 and NCH objects citing r. 4(5)/(7) (2020) with `valid_to: 2026-12-31`.
  3. Prepare a second version citing the amended rules with `valid_from: 2027-01-01`, in a release activated before the demo.

  The engine does not filter by `valid_from`/`valid_to` today; that would be a spec change (API/engine). The simpler alternative is one release switch on 1 Jan 2027. Either way, **no draft may state the "copy of the complaint" duty before 1 Jan 2027**.
- **Resolution:** source registered: yes. Passage: G.S.R. 789(E) r. 1(2), r. 3(a). Result: **evidence found; representation decision pending**.

### V-03 — VERIFY: which Commission, by value (pecuniary jurisdiction; alert A-3)

- **Statement to verify:** "`value_band`: bands aligned to Commission limits [VERIFY current limits under the rules]", and "s. 34(1) … one crore … later changed by rules".
- **Where used:** question `value_band`; filing step ("which Commission"); scenario S6.
- **Candidate official source:** SRC-CP-JURIS-2021, Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021, **G.S.R. 912(E), 30 Dec 2021**, file `jurisdiction-rules-2021.pdf` (`dd22dbfa…`).
- **Evidence** (English text, PDF p. 2), made under the provisos to s. 34(1), s. 47(1)(a)(i) and s. 58(1)(a)(i):
  - r. 1(2): in force "on the date of their publication in the official gazette", i.e. 30 Dec 2021.
  - r. 3: the District Commission has jurisdiction "where the value of the goods or services paid as consideration does not exceed fifty lakh rupees".
  - r. 4: the State Commission, where it "exceeds fifty lakh rupees but does not exceed two crore rupees".
  - r. 5: the National Commission, where it "exceeds two crore rupees".
- **Consequences for the draft:**
  - The measure is the value **paid as consideration**, not the value claimed. The question text must ask what was paid.
  - The band boundaries are ₹50 lakh and ₹2 crore.
  - The Act's s. 34(1) Gazette figure must not be cited alone: the Rules are the operative source, and SRC-CPA-2019-GAZ gets `amended_by: [SRC-CP-JURIS-2021]` or an equivalent relation.
- **Open (ESCALATED):** whether G.S.R. 912(E) has itself been amended since 30 Dec 2021. Attempts on 25 Sep 2026:
  - India Code timed out (as in the feasibility sprint, W12);
  - the department's rules listing returned a script-rendered page with no readable list.

  WS4 to check the eGazette search for amendments to G.S.R. 912(E), and record the result here and in the register.
- **Resolution:** source registered: yes. Passages: r. 3, r. 4, r. 5. Result: **supported for the 2021 Rules; currency check pending**.

### V-04 — VERIFY: source for the evidence guidance in step 1

- **Statement to verify:** "Keep your evidence together (bill, photos, order and chat records, warranty card)".
- **Where used:** step 1; documents (invoice and others); scenario S4 ("other proof of purchase").
- **Candidate official source:** none of the 9 registered sources states this guidance. The NCH home snapshot shows only an "Upload Documents" function.
- **Result:** **not supported by any registered source**. Under baseline U11, no step may state it until a source is found.
- **Next action (ESCALATED to WS4):**
  - look for official guidance, such as NCH knowledge-base pages or DoCA consumer guidance, or a rule that requires documents with a complaint (for example the Consumer Protection (Consumer Commission Procedure) Regulations, which are not yet registered);
  - otherwise reword step 1 to only what a source supports, or drop it.
- **Resolution:** source registered: no. Result: **open**.

### V-05 — VERIFY: step 2 "write to the seller or manufacturer first"

- **Statement to verify:** "Write to the seller/manufacturer asking for repair, replacement or refund; keep a copy" (step 2; `contacted_seller` → `already_done`, DEC-019).
- **Evidence found:**
  - For **marketplace sellers only**, SRC-CP-ECOM-2020 r. 6(3) (PDF p. 9): no seller on a marketplace "shall … refuse to refund consideration, if paid, if such goods or services are defective, deficient or spurious …".
  - Nothing registered says that a written approach to the seller is required, or recommended, before a complaint under s. 35.
- **Result:** **partial**. The step must not imply that writing first is a legal requirement.
- **Next action (ESCALATED to WS4):**
  - decide whether step 2 is phrased as an option, and find an official source for it (NCH or DoCA guidance), or cite r. 6(3) for online purchases only;
  - offline purchases need a source or the step must say less.
- **Resolution:** source registered: partly. Result: **open**.

### V-06 — VERIFY: National Consumer Helpline as a settlement route and its contact channels (alert A-6)

- **Statement to verify:** "Optional: seek settlement support through the National Consumer Helpline" (step 5a), and the NCH Authority's contact channels.
- **Candidate official source:** SRC-NCH-PORTAL home-page snapshot (24 Sep 2026, `de11d62f…`).
- **Evidence:**
  - The page shows "Toll Free 1915 (8AM to 8PM)" and "WhatsApp +918800001915".
  - It offers "Register Grievance", "Track Your Grievance" and "Upload Documents", and names "NCH INGRAM Integrated Grievance Redressal Mechanism".
  - It links to `/public/contact`, `/public/convergenceprogram` and `/public/convergencepartners`.
  - Separately, E-Commerce Rules r. 4(7) makes platforms NCH convergence partners: best effort until 31 Dec 2026, mandatory from 1 Jan 2027 (V-02).
- **Result:** **partial**. A home page is not a procedure description, and contact channels need `verified_on` from the page that states them (KNOWLEDGE_MODEL §7.3 item 7).
- **Next action (ESCALATED to WS4):**
  - capture `/public/contact` and the grievance-registration and convergence-programme pages (snapshot + SHA-256, register them);
  - find an official statement of what NCH does, whether it is pre-litigation settlement, and in which words.
- **Resolution:** source registered: home page only. Result: **open**.

### V-07 — VERIFY: content of the image-only corrigendum to the CP Act 2019 (alert A-2)

- **Candidate official source:** SRC-CPA-2019-CORR, file `cpa-2019-corrigendum.pdf` (`3f6edfe5…`), no text layer. It was **rendered and read visually**.
- **Evidence (transcription):**
  - Gazette of India Extraordinary, Part II Section 1, No. 27, New Delhi, 24 April 2020, CG-DL-E-24042020-219118.
  - Issued by the Ministry of Law and Justice (Legislative Department), CORRIGENDUM: "In the Consumer Protection Act, 2019 (No. 35 of 2019) as published in the Gazette of India, Extraordinary, Part II, Section 1, dated the 9th August, 2019 (Issue No. 54) at page No. 20, in lines 12-13, *for* "sub-sections (1) and (2)", *read* "sub-sections (2) and (3)"."
  - Signed Dr. G. Narayana Raju, Secretary to the Govt. of India.
- **Where it applies:** Gazette p. 20 carries s. 38(4)–(7) (s. 38 starts on p. 19). The phrase "sub-sections (1) and (2)" occurs on p. 20 in **s. 38(5)**: "No proceedings complying with the procedure laid down in sub-sections (1) and (2) shall be called in question …". The corrected reading is "sub-sections (2) and (3)".
- **Consequences:**
  1. A passage cut from s. 38(5) must use the corrected text, and cite both sources.
  2. The register's issuer for this record was "Department of Consumer Affairs (listing)". The document itself shows the **Legislative Department** (register updated).
  3. The slice does not currently cite s. 38(5).
- **Resolution:** result: **transcribed**. A reviewer must cross-check the transcription against the image (two-person rule) before any passage uses it.

### V-08 — VERIFY: the time limit and the delay provision (s. 69), used by scenario S3

- **Candidate official source:** SRC-CPA-2019-GAZ (`0ae7f82a…`), PDF p. 28.
- **Evidence:**
  - s. 69(1): a Commission "shall not admit a complaint unless it is filed within two years from the date on which the cause of action has arisen";
  - s. 69(2): a later complaint may be entertained if the complainant "satisfies" the Commission that there was sufficient cause, with reasons recorded.

  This matches the KNOWLEDGE_MODEL §9 example (TL-CONS-0001).
- **Open:** subject to V-09 (no later amendment to s. 69 known or checked).
- **Resolution:** source registered: yes. Passage `CPA2019-S69`. Result: **supported, pending V-09**.

### V-09 — VERIFY: amendments to the Consumer Protection Act, 2019 itself (alert A-4)

- **Statement to verify:** the Gazette copy (9 Aug 2019) is the Act as enacted; later amending Acts, if any, are not reflected.
- **Attempts (25 Sep 2026):** India Code (`indiacode.nic.in`, handle for Act 35 of 2019) timed out at 25 s. No other official consolidated text is registered.
- **Result:** **ESCALATED to WS4**:
  - retry India Code from a campus or home network;
  - otherwise search the eGazette for "Consumer Protection (Amendment) Act";
  - record either "no amending Act found as of <date>" with the search evidence, or register the amending Act.

  Required before Gate 3 for every object citing the Act.

### V-10 — VERIFY: draft rights and the filing provision (s. 2(9), s. 35, s. 39)

- **Candidate official source:** SRC-CPA-2019-GAZ.
- **Evidence:**
  - s. 2(9) "consumer rights" (PDF p. 3), clauses (i) onwards;
  - s. 35(1) (PDF p. 18): who may file a complaint with a District Commission;
  - s. 39(1) (PDF p. 21): the orders a District Commission may make (repair, replacement, refund and others).
- **Result:** the passages exist. **WS4 selects** the clauses each Right cites (chunking rule: definitions per clause), and writes plain summaries that state no more than the passages. Subject to V-09 and V-07.
- **Resolution:** source registered: yes. Result: **supported as passages; drafting is W03-06**.

---

## What changes for the W03-06 drafts

1. Step 3 may be drafted, citing r. 4(4)–(5) (2020), with `verify:` pointing at V-02 until the representation decision is made.
2. `value_band` uses the ₹50 lakh / ₹2 crore boundaries on the amount **paid**, citing G.S.R. 912(E) r. 3–5, with `verify:` pointing at the V-03 currency check.
3. Steps 1, 2 and 5a and the NCH Authority **carry `verify:`** (V-04, V-05, V-06) and cannot be approved until sources are found.
4. The time limit (s. 69) and the rights passages can be drafted. Every object carries `verify:` for V-09 until the amendment check is recorded.

---

## Addendum — 25 Sep 2026 (remediation pass)

Nothing was closed. Each item still needs the approved process: WS4 confirms, and a second member reviews (DEC-020/021). No new source was registered, and no production YAML was written.

| # | Can it close from registered or allow-listed official sources today? | Status |
|---|---|---|
| V-01 | Evidence is in registered sources (r. 4(4)–(5), 2020 Rules) | **REVIEW REQUIRED** (WS4 confirm + second review); step-3 wording also depends on V-02 |
| V-02 | Evidence is complete (G.S.R. 789(E), in force 1 Jan 2027) | **DECISION REQUIRED (legal)**: how content handles the date, proposal [P-3](../../docs/proposals/W02_DECISIONS_REQUIRED.md) |
| V-03 | The 2021 Rules text is registered; whether they were later amended cannot be checked here | **BLOCKED**: India Code retried on 25 Sep 2026, both URLs timed out at 45 s. WS4 to check the eGazette or India Code from another network |
| V-04 | No registered source states the evidence guidance | **REVIEW REQUIRED**: WS4 to find an official source or reword step 1 |
| V-05 | Partial (r. 6(3), marketplace sellers only) | **REVIEW REQUIRED** |
| V-06 | NCH home-page snapshot only | **REVIEW REQUIRED**: WS4 to capture and register the specific pages with `verified_on` |
| V-07 | Transcription done | **REVIEW REQUIRED**: second member cross-checks against the image |
| V-08 | Evidence is in the registered Gazette text | **REVIEW REQUIRED**; also depends on V-09 |
| V-09 | India Code unreachable (retried 25 Sep 2026) | **BLOCKED**: as V-03 |
| V-10 | Passages exist in the registered Gazette text | **REVIEW REQUIRED** (WS4 selects clauses in W03-06) |

## Addendum — 5 Oct 2026 (access retry)

Nothing was closed, and no source was registered.

| URL | Result (5 Oct 2026) |
|---|---|
| `https://www.indiacode.nic.in/` (home page) | HTTP 200 in 0.6 s |
| India Code page for Act 35 of 2019 | Timed out at 45 s |
| India Code search for "Consumer Protection Act 2019" | Timed out at 60 s (command line), and the page did not respond in a browser |
| `https://egazette.gov.in/` | HTTP 200 in 1.5 s |

- **V-03 and V-09 stay BLOCKED for India Code.** The eGazette is reachable, so WS4 can do the fallback the research recommends: search the eGazette for amendments to G.S.R. 912(E) (V-03) and for a "Consumer Protection (Amendment) Act" (V-09). Record the search terms, date and result here.
- **The eGazette search form may use a CAPTCHA, so a person must run that search.**
