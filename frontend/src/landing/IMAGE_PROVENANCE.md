> **Also used by the opening's lit manuscript (20 Nov 2026):** `manuscript-preamble`, unchanged, is the texture of `src/landing/hero.js`.
>
> **Added in the product (20 Nov 2026):** `sarnath-lion-capital`, the Lion Capital from Sarnath, beside the bridge's six lines. It is the only image under a licence that needs attribution and share-alike, and the only one cropped to an outline. See "The Lion Capital, Sarnath" at the end of this file.
>
> **Product copy (DEC-065).** Copied unchanged from `research/visual-direction/HOMEPAGE_IMAGE_PROVENANCE.md` (branch `research/nyayam-visual-direction`, `d23b4bb`) together with the images in `./img/`. Keep the two in step: every image added here gets its row here first. Paths below that start with `src/nyayam/home/img/` are `frontend/src/landing/img/` in the product.

# Homepage image provenance

**Concept — not approved. Research prototype only.**

This file covers every image on the homepage at `#/`: who or what it shows, where it came from, its rights status, its date, why it is used, and what about it is uncertain. It was researched on 7 October 2026. The B. R. Ambedkar refinement (his portrait, the 1948 Draft, the "credit" scene) was researched the same day.

## The rules

**Real material only.**
- The page uses only real photographs, real pages of the calligraphed Constitution, and real pages of the Gazette of India.
- It uses no generated images, no stock photographs, no illustrations made for the page, and no reconstructed "scenes".

**Images are kept as found.** They are resized, cropped, and converted to greyscale (photographs only), then saved as WebP. Nothing is retouched, recoloured or composited.
- The script is `scripts/home_images.py`.
- The output is in `src/nyayam/home/img/`.
- The code registry, holding the alt text and caption for each image, is `src/nyayam/home/images.js`.

**Marks drawn over an image are annotations, never part of it.**
- Two kinds appear: the gold marks over the Draft's blank date (`gazette-1948-blank`) and the name labels on the committee photograph (`drafting-committee`).
- Both are page elements placed over the unaltered image. They are not written into the image file.

**Some stage views are data, not images.**
- The first day's register (with names lit) and the field of 7,635 amendment marks are drawn from the record's text and figures.
- They are not pictures of anything, and are not listed here. Their sources are in `src/nyayam/home/story.js` and are checked by the tests.

**Captions repeat the source.** A caption repeats what the source says about the image, shortened. Where the source's claim is doubtful, this file says so, and so does the caption.

**Rights follow Wikimedia Commons, or the Government of India for its own Gazette.**
- Commons lists Indian photographs from before the 1960s as public domain in India (60 years after publication).
- It lists the calligraphed Constitution and the 1948 Gazette under "EdictGov-India" (government edicts are not copyrighted).
- This is enough for an internal research prototype. Anything shipped publicly needs its own rights review.

**Not every photo has a primary archive.** Most of these photographs reached Commons from secondary websites. Where a primary archive is named in the source chain, it is recorded below.

The checks in `e2e/nyayam-content.spec.js` confirm that every image the story uses is listed here, exists on disk, and has alt text, a caption, a credit and a source page.

## The manuscript: the motif's hinge

The calligraphed Constitution comes from one source.

| | |
|---|---|
| Item | *The Constitution of India (Original Calligraphed and Illuminated Version)* |
| Format | A scan of one of the 1,000 photolithographic reproductions. The original is in the Library of Parliament. |
| Source | World Digital Library (Library of Congress), via Wikimedia Commons. The file is a 479-page DjVu: [commons.wikimedia.org/wiki/File:The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu](https://commons.wikimedia.org/wiki/File:The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu) |
| Rights | EdictGov-India (public domain) |
| What the catalogue says | "The calligraphy in the book was done by Prem Behari Narain Raizada. It was illuminated by Nandalal Bose and other artists." |
| How the pages were obtained | Commons' rendering at 1,920 px, cropped to the illuminated frame |

The signatures on these pages are as **reproduced** in the photolithographic edition, not the originals.

| Key | Scan page | What it shows | Why it is here |
|---|---|---|---|
| `manuscript-preamble` | 7 | The Preamble, hand-lettered inside a painted border. It reads "SOVEREIGN DEMOCRATIC REPUBLIC" and "unity of the Nation": the 1949 words, before the 1976 amendment. | The page's central moment. The handwritten page lifts away into the Preamble as the current edition prints it (src/data/constitution.json, page 32 of the 2024 edition). The two phrases the 42nd Amendment substituted are marked. |
| `manuscript-signatures` | 451 (manuscript p. 222) | The end of the Eighth Schedule, then the first page of members' signatures. | "The members present sign, each in their own hand." Legible on it, read from the scan: Rajendra Prasad (also in Devanagari), Jawaharlal Nehru, Alladi Krishnaswami Iyer, T. Prakasam, G. Durgabai, B. Pattabhi Sitaramayya, Ammu Swaminathan, K. Santhanam. Only clearly legible signatures are named. |
| `manuscript-signatures-detail` | 451 | A closer crop of the same signatures. | Shown on the stage so the hands can be read at phone size. Also the thumbnail beside "They adopted it." before Nyayam. |
| `manuscript-colophon` | 469 | The colophon. It reads (transcribed by eye; the scan has no text layer) "Calligraphed by Prem Behari Narain Raizada (Saxena) s/o Shree Brij Behari Narain Raizada of Delhi", then an address line not transcribed, then "Illuminated by Shri Nandalal Bose and other artists of Santiniketan Visvabharati", then "Photolithographed at the Survey of India Offices, Hathibarkala, Dehra Dun." | "The book names who lettered and illuminated it." This is Raizada's and Bose's presence on the page: the book's own words instead of portraits. They are named as the makers of the physical book, not as drafters. No reliably sourced photograph of Raizada was found, and the only Commons images of Bose are a postage stamp and a signature. The quoted words agree with the World Digital Library's catalogue description. |

## The Draft Constitution, 1948: the Gazette of India

The Draft that B. R. Ambedkar's committee settled, as the Government published it. This is the strongest primary source on the page after the Assembly's own debates.

| | |
|---|---|
| Item | *The Gazette of India Extraordinary*, New Delhi, Thursday 26 February 1948: "The Draft Constitution of India, as settled by the Drafting Committee of the Constituent Assembly, together with a letter from the Chairman of the Committee to the President of the Constituent Assembly". 222 pages. |
| Source | Government of India e-Gazette, [egazette.gov.in/WriteReadData/1948/E-2361-1948-0000-109815.pdf](https://egazette.gov.in/WriteReadData/1948/E-2361-1948-0000-109815.pdf), retrieved 7 October 2026 (SHA-256 `e819a2df…`). |
| Same file elsewhere | Wikimedia Commons, [File:Draft Constitution of India, 1948.pdf](https://commons.wikimedia.org/wiki/File:Draft_Constitution_of_India,_1948.pdf), which gives the old address `egazette.nic.in/…`. That host no longer resolves. The file at the current e-Gazette address is byte-for-byte identical (same SHA-256). |
| Rights | EdictGov-India (public domain): a Government of India publication |
| How the pages were obtained | The page images are 1-bit scans (about 300 dpi), extracted from the PDF unchanged. They are cropped to the printed area and kept black and white. |
| Text | The quotations come from the PDF's text layer, checked against the page images. Two scanning errors in quoted passages were corrected by eye: "sign the; Draft" → "sign the Draft" and "Shri S, N. Mukerjee" → "Shri S. N. Mukerjee". The text layer garbles the Preamble's last sentence around its blank lines, so that sentence was transcribed by eye (`scripts/home_sources.py`). |

| Key | Gazette page (PDF page) | What it shows | Why it is here |
|---|---|---|---|
| `gazette-1948-title` | 127 (1) | The Gazette's masthead, the notice publishing the Draft "as settled by the Drafting Committee", and the opening of Ambedkar's letter of 21 February 1948 to the President of the Assembly. A registry number is handwritten on the scan. | "February 1948. The Draft is published. He signs it for the Committee." The letter says: "Although I have been authorized to sign the Draft on behalf of the members of the Committee…" |
| `gazette-1948-signed` | 136 (10) | The letter's last paragraph, thanking "Sir B. N. Rau, the Constitutional Adviser, Shri S. N. Mukerjee, Joint Secretary and Draftsman, and the staff of the Constituent Assembly Secretariat", then "Yours truly, B. R. AMBEDKAR." | Shown as an inset over the title page. His name as the document prints it, and his thanks to others, in the same crop. The signature is typeset: it is not his handwriting. |
| `gazette-1948-preamble` | 137 (11) | "DRAFT CONSTITUTION OF INDIA": the Draft's Preamble. Its date is left in blank lines ("… day of May, 1948 A.D."), with a footnote on the Commonwealth question. | "4 November 1948. He introduces the Draft in the Assembly." This is the first page of what he moved (CAD Vol. VII). |
| `gazette-1948-blank` | 137 (11) | The Preamble's last lines alone: the date left blank, expecting May 1948. | "The Draft left the day blank." The day it got is given beside it: "this twenty-sixth day of November, 1949" (the Preamble as adopted). The gold marks over the blank lines are page annotations. |

## B. R. Ambedkar's portrait

| | |
|---|---|
| Key | `ambedkar-portrait` |
| Shows | B. R. Ambedkar seated at a desk in glasses and a dark coat, pen in hand over a sheaf of papers |
| Where it is used | Full-screen, between the two stages. His name is set in the largest type on the page, with "Chairman of the Drafting Committee" and "1947–1949". It is also the only solo portrait on the page. |
| Source chain | [Wikimedia Commons, File:B.R. Ambedkar in 1950.jpg](https://commons.wikimedia.org/wiki/File:B.R._Ambedkar_in_1950.jpg) (1,000 × 667). Commons gives its source as `outlookindia.com/printarticle.aspx?290562`. That URL now returns HTTP 410. The Internet Archive's copy (4 May 2014) shows it was the illustration of a book review in *Outlook*, 12 May 2014 ("Further Echoes From Babasaheb"), with **no caption, date or photographer**. |
| Date | **Not established.** "1950" is the Commons uploader's date only. The caption therefore says "Undated in its source; Wikimedia Commons gives 1950". The page does not claim the photograph shows him drafting the Constitution. |
| Rights | Public domain in India (PD-India) as Commons records it. Photographer unknown. |
| Why this one | It is the only well-resolved solo portrait found that carries no watermark and no doubtful "via Internet" source date. The identity is not in question. |
| What would make it better | A primary archive copy with a date and a caption, such as Photo Division, Ministry of Information and Broadcasting. Photo Division's site was reachable, and its stated policy allows reproduction with acknowledgement. Its search returned nothing for archival Ambedkar items from a script, and the Library of Congress refused automated access (HTTP 403). Neither was bypassed. A curator should replace this file with an archive print before anything ships. |

Other Ambedkar images considered and **rejected**:
- 1946 photographs from *LIFE* on Commons: rejected, because they carry the agency's watermark.
- "Dr. Bhimrao Ambedkar.jpg": rejected. Its source is a dead personal page, and its date is "after 1948 or 1950s".
- "Dr. B. R. Ambedkar at Delhi in 1948.jpg", "Dr. Ambedkar in the Parliament.jpg", "Dr. Ambedkar listening to the proceedings of the Constituent Assembly.jpg" and "A Constituent Assembly of India meeting in 1950.jpg": rejected. They are small (about 450–800 px wide), their sources are "via Internet", navayan.com or an Outlook photo gallery, and their dates are uncertain or "unknown".
- `final-draft-1949` (Ambedkar handing a bound volume to Rajendra Prasad, from mid-day.com, which dates it 25 November 1949): used in the previous version, now removed. The event is not in the record, the source is a newspaper website, and his own words that day (the "credit" scene) say more, from the official record.

## The photographs

| Key | Subject | Date and context, as the source gives it | Source chain | Rights | Why it is here | Uncertainty |
|---|---|---|---|---|---|---|
| `dandi-1930` | M. K. Gandhi picking up salt at Dandi. Behind him, per the source: Manilal Gandhi and Mithuben Petit. | 5 April 1930, the end of the Salt March | [Commons](https://commons.wikimedia.org/wiki/File:Gandhi_at_Dandi_5_April_1930.jpg), from *Gandhi* (Phaidon, 2002). Photographer unknown. | Public domain | The struggle, in one image: "First, a struggle." It is the only pre-Assembly photograph on the page. It returns as the thumbnail beside "They fought." | The identifications of the people behind Gandhi are the source's. |
| `assembly-1946` | Members of the Constituent Assembly in the chamber. The source names B. R. Ambedkar, B. G. Kher, Vallabhbhai Patel and K. M. Munshi in the front row. | Commons: 11 December 1946; its caption says "First day of Constituent Assembly" | [Commons](https://commons.wikimedia.org/wiki/File:Indian_Constituent_Assembly.JPG), from C. Subramaniam, *Hand of Destiny*, vol. 1. Photographer unknown. | Public domain | "9 December 1946. The Constituent Assembly meets for the first time." It returns beside "They debated." | The caption's "first day" and its date (11 December) disagree; the first meeting was on 9 December (CAD Vol. I). The page therefore captions it "December 1946" and does not claim it shows the first day. |
| `nehru-1946` | Jawaharlal Nehru addressing the Assembly. Per the source, Sachchidananda Sinha is in the chair and H. V. R. Iyengar is beside Nehru. | The NMML caption reads "taken on Dec.10 … (13/12/1946)" | [Commons](https://commons.wikimedia.org/wiki/File:Jawaharlal_Nehru_addressing_the_constituent_assembly_in_1946.jpg), from the Nehru Memorial Museum & Library photo gallery | Public domain | The Objectives Resolution (13 December 1946, CAD Vol. I) | The caption gives two dates, so the page says only "December 1946". Sinha was the provisional chairman, so a 10 December date is plausible. The photograph may therefore not show the resolution being moved. |
| `pledge-1947` | Nehru and other members taking the pledge | The midnight session of 14–15 August 1947 | [Commons](https://commons.wikimedia.org/wiki/File:Jawaharal_Nehru_and_other_members_taking_pledge.jpg), from the NMML photo gallery | Public domain | "At midnight, the members take the pledge." | None noted beyond the caption. The scene's "record" quotes the Indian Independence Act. |
| `drafting-committee` | The Drafting Committee and staff. Commons names, seated: N. Madhava Rao, Syed Muhammad Saadulla, B. R. Ambedkar (Chairman), Alladi Krishnaswamy Iyer, B. N. Rau. Standing: S. N. Mukherjee, Jugal Kishor Khanna, Kewal Krishnan. | Commons: 29 August 1947 | [Commons](https://commons.wikimedia.org/wiki/File:Dr._Babasaheb_Ambedkar_Chairman,_Drafting_Committee_of_the_Indian_Constitution_with_other_members_on_Aug._29,_1947.jpg). The source is given only as "via Internet". | Public domain (as recorded) | The "credit" scene (25 November 1949). The photograph opens on its Chairman and draws back to the group. Labels appear on three people his speech names: B. R. Ambedkar, B. N. Rau and S. N. Mukherjee, placed where the source's description puts them. It returns beside "They drafted." | **The date is doubtful.** The 29 August 1947 motion names B. L. Mitter, not N. Madhava Rao (CAD Vol. V), yet Madhava Rao is in the photograph. The caption's source line therefore says "date not established". **The labels rest on the source's identifications** (left to right, seated and standing); the scene's sources say so. The source chain is the weakest on the page, and a primary archive copy (e.g. Photo Division) should replace it. |
| `aizaz-rasul-1938` | Begum Aizaz Rasul (Qudsia Aizaz Rasul) | Published in *The Indian Listener*, 9 April 1938, p. 465 | [Commons](https://commons.wikimedia.org/wiki/File:BegumAizazRasul1938.png). No photographer credited. | Public domain | An inset on 29 August 1947. That day, the record shows her moving that the President may fill any vacancy on the committee (CAD Vol. V). | The portrait is nine years older than the scene; its caption gives its own date. |
| `committee-1949` | Nehru addressing a committee of the Assembly. The source says Rajendra Prasad and Vallabhbhai Patel are seated at right. | New Delhi, 1949 | [Commons](https://commons.wikimedia.org/wiki/File:Jawaharlal_Nehru_addressing_a_meeting_of_a_committee_of_the_Constituent_Assembly_New_Delhi,_1949.jpg), from the NMML photo gallery | Public domain | Prasad (26 November 1949) on the committees chaired by Nehru or Patel, "to whom thus goes the credit for the fundamentals of our Constitution". This follows Ambedkar's "credit" scene: the credit spreads further. | Which committee it shows is not given. |
| `signing-1950` | Jawaharlal Nehru signing the Constitution | New Delhi, 24 January 1950 | [Commons](https://commons.wikimedia.org/wiki/File:Jawaharlal_Nehru_signing_the_Constitution_of_India,_New_Delhi,_24_January_1950.jpg), from the NMML photo gallery | Public domain | "Nehru signs first. The President signs last." The CAD record of 24 January 1950 says exactly this. | None noted |
| `ammu-swaminathan-1945` | Ammu Swaminathan | Published in the *Indian Express*, 4 December 1945, p. 1 ("Congress Triumphs in Madras") | [Commons](https://commons.wikimedia.org/wiki/File:AmmuSwaminathan1945.png). No photographer credited. | Public domain | An inset on the signature page. Her name is in the first day's register (9 December 1946), and her signature is legible on the page shown. Name, face and hand appear together. | The portrait is from before the Assembly met; its caption gives its own date. |

## Present by their words, not by a photograph

These members are on the page through what the official record says they said, and through their names lit in the first day's register exactly as it prints them. No photograph is used for them.

**Hansa Mehta.** 19 December 1946, on the Objectives Resolution: "What we have asked for is social justice, economic justice, and political justice." Her register entry is "Mrs. Hansa Mehta, M.L.C.".
- The only Commons portrait found ("Hansa Jivraj Mehta.jpg") is a small crop whose source is given as alchetron.com, under a doubtful CC BY-SA claim. It was rejected on provenance.
- A 1945 *Indian Listener* (Commons, public domain) was checked page by page. It mentions her radio play but has no portrait.

**Jaipal Singh.** 19 December 1946: "You cannot teach democracy to the tribal people; you have to learn democratic ways from them." His register entry is "Mr. Jaipal Singh.".
- The only photograph found is the 1928 Olympic hockey team, which is unrelated to his Assembly work. It is not used.

**Dakshayani Velayudhan.** 29 November 1948, on the clause against untouchability: "The working of the Constitution will depend upon how the people will conduct themselves in the future, not on the actual execution of the law." Her register entry is "Shrimati Dakshayani Velayudan, M.L.C. (Cochin).", spelt as printed.
- No sourced photograph was found. She is not shown, rather than shown with an uncertain image.

All three quotations are from the Lok Sabha Secretariat's official scans (elibrary.sansad.in) and are checked word for word by the tests.

## Considered and not used

**Prem Behari Narain Raizada and Nandalal Bose.**
- No reliably sourced photograph of Raizada was found.
- Bose appears on Commons only as a postage stamp and a signature.
- Both are present through the colophon instead.

**B. N. Rau, solo portraits.**
- One is a 1909 portrait from *The Modern Review* (public domain), forty years before the work.
- Another is a 1988 postage stamp.
- He is labelled instead in the committee photograph, where Ambedkar's 25 November 1949 speech puts him: "who prepared a rough draft of the Constitution for the consideration of the Drafting Committee".

**Vallabhbhai Patel, solo portraits.**
- One candidate is a 1930 portrait from the Trier city archive database (public domain); another is a CC BY-SA crop from a website.
- Patel appears instead in two sourced group photographs (`assembly-1946`, `committee-1949`). Those are tied to the record's own words.

**Rajendra Prasad, solo portrait.**
- A 1962 White House portrait (JFK Library) is well-sourced, but it is from his presidency.
- He appears in the 1949 photographs instead.

**Other figures named in the earlier brief** (Tilak, Naoroji, Gokhale, Besant, Motilal Nehru, M. N. Roy and others).
- Public-domain portraits exist on Commons.
- None was used, because the page has no sourced moment that needs them (the brief: "a person should appear because the current visual chapter needs them").
- Adding the pre-1946 constitutional drafts (the Commonwealth of India Bill 1925, the Nehru Report 1928) would be the honest way to bring them in. It would need those texts retrieved and verified first.

## The Lion Capital, Sarnath (product addition, 20 Nov 2026)

**Key:** `sarnath-lion-capital` (`img/sarnath-lion-capital.webp`, 679 × 1400; `img/sarnath-lion-capital-760.webp`, 369 × 760).

**Subject:** the Lion Capital from Sarnath, Mauryan period, about 250 BCE, in the Sarnath Museum. Four lions back to back on a drum carved with a wheel, a bull and an elephant, above a bell-shaped lotus base.

**Source:**
- [Wikimedia Commons, File:Sarnath_capital.jpg](https://commons.wikimedia.org/wiki/File:Sarnath_capital.jpg).
- Photograph by Chrisi1964, 9 July 2011.
- Licence: CC BY-SA 4.0.
- The original is 2667 × 4760 px, 7,852,942 bytes, SHA-256 `d30ccf13c5fd9ab50bf7f766ffb1059554f85f42618d551cbf2ca2a64f761128`.
- The lead downloaded it on 20 Nov 2026, after Commons refused automated downloads (HTTP 429).

**What was done to it: a shaped crop, and nothing else.**
- The object is cut from its museum wall along its own outline. A hand-traced outline was snapped to the photograph's edges by a graph cut, at two sizes.
- The base is cut flat where the lotus meets its plinth.
- It is resized and saved as RGBA WebP.
- Pixels inside the outline are the photograph's own. Nothing is retouched, recoloured or painted in. The alpha edge is inset by one pixel, so no wall shows at the rim.
- The method and the outline are in `frontend/scripts/lion_capital_cutout.py`. It is a one-off developer tool, kept as the record; it is not part of the build.

**An exception to "kept as found", for the lead to confirm.**
- Every other image is cropped to a rectangle. This one is cropped to the object's outline, because the lead asked that it feel part of the page rather than a photograph placed on it.
- The reading taken is that a shaped crop changes nothing inside the outline.
- That reading is recorded here. It has not been approved.

**Colour.**
- The file keeps the photograph's colour. The page's photographs are greyscale, but this one shows a material object, not a historical scene.
- On the page, the optional WebGL layer (`src/landing/stambh.js`) shows it in greyscale until the light reaches each part, then in its own colour. This is a rendering effect; the file is unchanged.

**Licence terms on the page.**
- The cut-out is a derivative of a CC BY-SA 4.0 work, so it is shared under CC BY-SA 4.0 too.
- Beside the object, the label credits the photographer and names the licence. It links to the Commons file page, which carries the full licence notice.
- The Sources and images list gives the full credit, including the changes ("cut out from the museum wall, resized and converted to WebP").

**Why it is here.**
- The lead asked for the Ashok Stambh in the bridge section, beside "They fought. They debated. They drafted. They adopted it."
- An earlier version showed the uncut photograph in a dark case. The lead found that it looked placed on the page, not part of it.

**The State Emblem.**
- The State Emblem of India (Prohibition of Improper Use) Act, 2005 protects the State Emblem: the government's adaptation of this capital, with the motto *Satyameva Jayate*.
- The page shows the archaeological object, not the emblem:
  - it is whole, with the bell-shaped lotus base that the emblem leaves out;
  - the elephant on the drum is shown;
  - there is no motto;
  - it is captioned as the museum object, with its period;
  - it stands beside the history lines, never beside Nyayam's name or its call to action.
- This is a reading of the Act, not legal advice. A mentor or legal check is advised before any public release.

**Uncertainty.**
- "About 250 BCE" is the conventional dating to Ashoka's reign; the caption says "about".
- The photograph's author, date and licence are as Commons gives them; they were not checked against another record.
