// The homepage's photographs and manuscript pages: real, sourced, and reproduced as found (resized, cropped and, for
// the photographs, shown in greyscale; nothing retouched or generated). Full provenance — source, rights, date,
// why each is here, and what about it is uncertain — in HOMEPAGE_IMAGE_PROVENANCE.md. `caption` is the source's own
// description, shortened; `who` the people it names, when that is long (shown with the source); `alt` describes
// what can be seen. `pageLabel` names the source page when it is not Wikimedia Commons. Built by
// scripts/home_images.py.
import aizazRasul from './img/aizaz-rasul-1938.webp';
import ambedkar640 from './img/ambedkar-portrait-640.webp';
import ambedkar from './img/ambedkar-portrait.webp';
import ammu from './img/ammu-swaminathan-1945.webp';
import assembly800 from './img/assembly-1946-800.webp';
import assembly from './img/assembly-1946.webp';
import committee from './img/committee-1949.webp';
import dandi720 from './img/dandi-1930-720.webp';
import dandi from './img/dandi-1930.webp';
import drafting from './img/drafting-committee.webp';
import gazetteBlank from './img/gazette-1948-blank.webp';
import gazettePreamble600 from './img/gazette-1948-preamble-600.webp';
import gazettePreamble from './img/gazette-1948-preamble.webp';
import gazetteSigned from './img/gazette-1948-signed.webp';
import gazetteTitle600 from './img/gazette-1948-title-600.webp';
import gazetteTitle from './img/gazette-1948-title.webp';
import colophon from './img/manuscript-colophon.webp';
import preamble720 from './img/manuscript-preamble-720.webp';
import preamble from './img/manuscript-preamble.webp';
import signatures600 from './img/manuscript-signatures-600.webp';
import signaturesDetail from './img/manuscript-signatures-detail.webp';
import signatures from './img/manuscript-signatures.webp';
import nehru from './img/nehru-1946.webp';
import pledge from './img/pledge-1947.webp';
import sarnath760 from './img/sarnath-lion-capital-760.webp';
import sarnath from './img/sarnath-lion-capital.webp';
import signing from './img/signing-1950.webp';

const COMMONS = (f) => `https://commons.wikimedia.org/wiki/File:${f}`;
const NMML = 'Nehru Memorial Museum & Library photo gallery, via Wikimedia Commons';
const WDL = 'World Digital Library (Library of Congress) scan, via Wikimedia Commons';
const GAZETTE = 'https://egazette.gov.in/WriteReadData/1948/E-2361-1948-0000-109815.pdf';
const GAZETTE_CREDIT = (p) => `The Gazette of India Extraordinary, 26 February 1948, p. ${p}: official scan, Government of India e-Gazette (also on Wikimedia Commons). Public domain (Government of India edict).`;

export const IMAGES = {
  // The one image under a licence that needs attribution and share-alike (DEC-066 landing additions, 20 Nov 2026).
  // The archaeological object, whole (its lotus base too), never the State Emblem: no motto; see IMAGE_PROVENANCE.md.
  // A shaped crop: cut along the object's outline from its museum wall (scripts/lion_capital_cutout.py).
  'sarnath-lion-capital': {
    src: sarnath,
    srcSet: `${sarnath760} 369w, ${sarnath} 679w`,
    small: sarnath760,
    w: 679,
    h: 1400,
    alt: 'The Lion Capital from Sarnath: four lions back to back on a drum carved with a wheel, a bull and an elephant, above a bell-shaped lotus base.',
    caption: 'The Lion Capital, Sarnath, Mauryan period, about 250 BCE.',
    credit: 'Photograph: Chrisi1964, 9 July 2011, via Wikimedia Commons. CC BY-SA 4.0; cut out from the museum wall, resized and converted to WebP (the cut-out is also CC BY-SA 4.0).',
    page: COMMONS('Sarnath_capital.jpg'),
  },
  'dandi-1930': {
    src: dandi,
    srcSet: `${dandi720} 720w, ${dandi} 1400w`,
    w: 1400,
    h: 1958,
    alt: 'Gandhi, bent low on a beach, picks up salt; a crowd stands behind him.',
    caption: 'Gandhi at Dandi, picking salt on the beach at the end of the Salt March, 5 April 1930.',
    credit: 'Photographer unknown. Public domain. Wikimedia Commons, from Gandhi (Phaidon, 2002).',
    page: COMMONS('Gandhi_at_Dandi_5_April_1930.jpg'),
  },
  'ambedkar-portrait': {
    src: ambedkar,
    srcSet: `${ambedkar640} 640w, ${ambedkar} 1000w`,
    w: 1000,
    h: 667,
    alt: 'B. R. Ambedkar, in glasses and a dark coat, seated at a desk, pen in hand over a sheaf of papers.',
    caption: 'B. R. Ambedkar at a desk, pen in hand. Undated in its source; Wikimedia Commons gives 1950.',
    credit: 'Photographer unknown. Public domain (PD-India, as Wikimedia Commons records it). Wikimedia Commons, from an illustration in Outlook (12 May 2014) that gives no date or credit.',
    page: COMMONS('B.R._Ambedkar_in_1950.jpg'),
  },
  'assembly-1946': {
    src: assembly,
    srcSet: `${assembly800} 800w, ${assembly} 1600w`,
    w: 1600,
    h: 908,
    alt: 'Members seated in rows of wooden benches in the Assembly chamber.',
    caption: 'The Constituent Assembly, December 1946.',
    who: 'The source names B. R. Ambedkar, B. G. Kher, Vallabhbhai Patel and K. M. Munshi in the front row.',
    credit: 'Photographer unknown. Public domain. Wikimedia Commons, from C. Subramaniam, Hand of Destiny, vol. 1.',
    page: COMMONS('Indian_Constituent_Assembly.JPG'),
  },
  'nehru-1946': {
    src: nehru,
    w: 640,
    h: 437,
    alt: 'Nehru stands at a lectern in the chamber, members seated around him.',
    caption: 'Jawaharlal Nehru addressing the Constituent Assembly, December 1946.',
    credit: `Photographer unknown. Public domain. ${NMML}.`,
    page: COMMONS('Jawaharlal_Nehru_addressing_the_constituent_assembly_in_1946.jpg'),
  },
  'pledge-1947': {
    src: pledge,
    w: 597,
    h: 385,
    alt: 'A row of members standing, reading from papers held in front of them.',
    caption: 'Jawaharlal Nehru and other members taking the pledge at the midnight session of 14–15 August 1947.',
    credit: `Photographer unknown. Public domain. ${NMML}.`,
    page: COMMONS('Jawaharal_Nehru_and_other_members_taking_pledge.jpg'),
  },
  'drafting-committee': {
    src: drafting,
    w: 800,
    h: 553,
    alt: 'Five men seated in a row with three standing behind them.',
    caption: 'The Drafting Committee and its staff; B. R. Ambedkar, its Chairman, seated at centre.',
    who: 'The source names, seated: N. Madhava Rao, Syed Muhammad Saadulla, B. R. Ambedkar (Chairman), Alladi Krishnaswamy Iyer, B. N. Rau; standing: S. N. Mukherjee, Jugal Kishor Khanna, Kewal Krishnan.',
    credit: 'Photographer unknown. Public domain. Wikimedia Commons (source given as “via Internet”); date not established.',
    page: COMMONS('Dr._Babasaheb_Ambedkar_Chairman,_Drafting_Committee_of_the_Indian_Constitution_with_other_members_on_Aug._29,_1947.jpg'),
  },
  'aizaz-rasul-1938': {
    src: aizazRasul,
    w: 530,
    h: 742,
    alt: 'Portrait of a woman in round glasses and a shawl.',
    caption: 'Begum Aizaz Rasul, in The Indian Listener, 9 April 1938.',
    credit: 'No photographer credited. Public domain. Wikimedia Commons, from The Indian Listener (9 April 1938), p. 465.',
    page: COMMONS('BegumAizazRasul1938.png'),
  },
  'committee-1949': {
    src: committee,
    w: 606,
    h: 368,
    alt: 'Nehru standing at a long table, speaking; others seated around it.',
    caption: 'Jawaharlal Nehru addressing a committee of the Constituent Assembly, New Delhi, 1949. Rajendra Prasad and Vallabhbhai Patel are seated at right.',
    credit: `Photographer unknown. Public domain. ${NMML}.`,
    page: COMMONS('Jawaharlal_Nehru_addressing_a_meeting_of_a_committee_of_the_Constituent_Assembly_New_Delhi,_1949.jpg'),
  },
  'gazette-1948-title': {
    src: gazetteTitle,
    srcSet: `${gazetteTitle600} 600w, ${gazetteTitle} 1000w`,
    w: 1000,
    h: 1555,
    alt: 'A printed page headed “The Gazette of India, Extraordinary”, New Delhi, 26 February 1948: a notice publishing the Draft Constitution, then the opening of a letter of 21 February 1948 to the President of the Constituent Assembly.',
    caption: 'The Gazette of India, 26 February 1948: the Draft Constitution published, with the Chairman’s letter.',
    credit: GAZETTE_CREDIT(127),
    page: GAZETTE,
    pageLabel: 'The Gazette (PDF) on egazette.gov.in',
  },
  'gazette-1948-signed': {
    src: gazetteSigned,
    w: 900,
    h: 420,
    alt: 'The letter’s last paragraph, thanking Sir B. N. Rau, S. N. Mukerjee and the staff of the Secretariat, and its close: “Yours truly, B. R. AMBEDKAR.”',
    caption: 'The letter’s close, as the Gazette printed it.',
    credit: GAZETTE_CREDIT(136),
    page: GAZETTE,
    pageLabel: 'The Gazette (PDF) on egazette.gov.in',
  },
  'gazette-1948-preamble': {
    src: gazettePreamble,
    srcSet: `${gazettePreamble600} 600w, ${gazettePreamble} 1000w`,
    w: 1000,
    h: 1192,
    alt: 'A printed page headed “Draft Constitution of India”: the Preamble, from “WE, THE PEOPLE OF INDIA” to its date, left in blank lines, and a footnote.',
    caption: 'The Draft’s Preamble, as the Gazette printed it.',
    credit: GAZETTE_CREDIT(137),
    page: GAZETTE,
    pageLabel: 'The Gazette (PDF) on egazette.gov.in',
  },
  'gazette-1948-blank': {
    src: gazetteBlank,
    w: 1000,
    h: 272,
    alt: 'The Draft Preamble’s last lines: “IN OUR CONSTITUENT ASSEMBLY this”, blank lines, then “day of May, 1948 A.D.), do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.”',
    caption: 'The Draft’s Preamble ends with its date left blank: a day in May 1948.',
    credit: GAZETTE_CREDIT(137),
    page: GAZETTE,
    pageLabel: 'The Gazette (PDF) on egazette.gov.in',
  },
  'signing-1950': {
    src: signing,
    w: 597,
    h: 361,
    alt: 'Nehru bends over a large open book, pen in hand.',
    caption: 'Jawaharlal Nehru signing the Constitution of India, New Delhi, 24 January 1950.',
    credit: `Photographer unknown. Public domain. ${NMML}.`,
    page: COMMONS('Jawaharlal_Nehru_signing_the_Constitution_of_India,_New_Delhi,_24_January_1950.jpg'),
  },
  'manuscript-signatures': {
    src: signatures,
    srcSet: `${signatures600} 600w, ${signatures} 1050w`,
    w: 1050,
    h: 1486,
    alt: 'A manuscript page in a border of painted flowers: the end of the Eighth Schedule, then two columns of handwritten signatures.',
    caption: 'The first page of signatures in the hand-written Constitution, as reproduced in its photolithographic edition.',
    credit: `${WDL}, scan page 451. Public domain (Government of India edict).`,
    page: COMMONS('The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu'),
  },
  'manuscript-signatures-detail': {
    src: signaturesDetail,
    w: 750,
    h: 590,
    alt: 'Close view of handwritten signatures in two columns.',
    caption: 'The signatures, closer.',
    credit: `${WDL}, scan page 451.`,
    page: COMMONS('The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu'),
  },
  'ammu-swaminathan-1945': {
    src: ammu,
    w: 416,
    h: 672,
    alt: 'Newspaper portrait of a woman in a printed sari.',
    caption: 'Ammu Swaminathan, in the Indian Express, 4 December 1945.',
    credit: 'No photographer credited. Public domain. Wikimedia Commons, from the Indian Express (4 December 1945), p. 1.',
    page: COMMONS('AmmuSwaminathan1945.png'),
  },
  'manuscript-colophon': {
    src: colophon,
    w: 850,
    h: 270,
    alt: 'Four lines of italic calligraphy naming the calligrapher and the illuminators.',
    caption: 'The colophon of the hand-written Constitution.',
    credit: `${WDL}, scan page 469. Public domain (Government of India edict).`,
    page: COMMONS('The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu'),
  },
  'manuscript-preamble': {
    src: preamble,
    srcSet: `${preamble720} 720w, ${preamble} 1336w`,
    small: preamble720,
    w: 1336,
    h: 1800,
    alt: 'The Preamble, hand-lettered in brown and gold inside a wide painted border of animals, flowers and geometric panels.',
    caption: 'The Preamble in the hand-written Constitution: “SOVEREIGN DEMOCRATIC REPUBLIC”, “unity of the Nation”.',
    credit: `${WDL}, scan page 7. Public domain (Government of India edict).`,
    page: COMMONS('The_Constitution_of_India_(Original_Calligraphed_and_Illuminated_Version).djvu'),
  },
};
