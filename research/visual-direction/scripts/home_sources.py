# The homepage's historical sources, turned into the two data files the page and its tests read.
#   python scripts/home_sources.py <dir> <edition.pdf>   → frontend/src/landing/register.json and src/data/landing-excerpts.json
#
# <edition.pdf> is the lab's Constitution edition (SHA-256 819ba7ad…, see src/data/constitution.json): the Preamble.
# <dir> holds what was retrieved on 7 October 2026 (see frontend/src/landing/story.js, SOURCES):
#   sansad-vol1-9dec.pdf          Constituent Assembly Debates, Vol. I, 9 Dec 1946 (sansad.in, official scan)
#   official-<date>-*.txt         text layers of the official scans from the Lok Sabha e-library (elibrary.sansad.in)
#   karachi2.txt, iia.txt         CLPR transcriptions (constitutionofindia.net): Karachi Resolution 1931; Indian
#                                 Independence Act 1947
#   gazette-1948.pdf              The Gazette of India Extraordinary, 26 February 1948 (the Draft Constitution), from
#                                 egazette.gov.in (SHA-256 e819a2df…, the same file as on Wikimedia Commons)
# register.json: the members who "presented their credentials and signed their names in the Register" on the first
# day, province by province, exactly as printed. excerpts.json: the passages around every quotation the page uses, so
# e2e/nyayam-content.spec.js can check each quotation without the network.
import glob, json, os, re, subprocess, sys
import pymupdf

src, edition = sys.argv[1], sys.argv[2]
# The landing page is the product's (DEC-065); the lab keeps only the evidence the quotation check reads.
LANDING = os.path.join('..', '..', 'frontend', 'src', 'landing')
DATA = os.path.join('src', 'data')

def norm(s):
    s = s.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    s = re.sub(r'-\n(?=[a-z])', '', s)
    return re.sub(r'\s+', ' ', s).strip()

# ---------- the register of 9 December 1946 ----------
vol1 = ''.join(p.get_text() for p in pymupdf.open(os.path.join(src, 'sansad-vol1-9dec.pdf')))
a = vol1.find('The following Members then presented their credentials')
seg = vol1[a:]
seg = seg[: seg.find('The Chairman (Dr. Sachchidananda Sinha): If any')]
groups, cur = [], None
for line in [l.strip() for l in seg.split('\n')][1:]:
    if not line:
        continue
    if re.fullmatch(r"[A-Z][A-Z .'&\-]+", line) and len(line) > 2:
        cur = {'printed': line, 'names': []}
        groups.append(cur)
        continue
    if cur is None or line.startswith(('The Chairman', 'there is no', 'circumstances', 'certificates')):
        continue
    m = re.match(r'^(\d+)\.?\s*(.*)$', line)
    if m:
        cur['names'].append(m.group(2).strip())
    elif cur['names']:
        cur['names'][-1] = (cur['names'][-1] + ' ' + line).strip()
LABEL = {'C.P. AND BERAR': 'C.P. and Berar', 'N.W. F. PROVINCE': 'N.W.F. Province', 'AJMER-MERWARA': 'Ajmer-Merwara'}
register = {
    'source': 'cad-1946-12-09',
    'note': 'As printed in the Constituent Assembly Debates, Vol. I, 9 December 1946, under "Presentation of Credentials and Signing of the Register". Names, titles and abbreviations exactly as printed, including printing errors.',
    'provinces': [{'printed': g['printed'], 'label': LABEL.get(g['printed'], g['printed'].title()), 'names': g['names']} for g in groups],
}
json.dump(register, open(os.path.join(LANDING, 'register.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
print('register', sum(len(g['names']) for g in groups), 'entries in', len(groups), 'provinces')

# ---------- excerpts ----------
texts = {'cad-1946-12-09': norm(vol1)}
for f in glob.glob(os.path.join(src, 'official-*.txt')):
    texts['cad-' + os.path.basename(f)[9:19]] = norm(open(f, encoding='utf-8').read())
texts['karachi-1931'] = norm(open(os.path.join(src, 'karachi2.txt'), encoding='utf-8').read())
texts['iia-1947'] = norm(open(os.path.join(src, 'iia.txt'), encoding='utf-8').read())
# The Preamble page of the edition, without its footnote markers ("1[", "]").
pre = next(p.get_text() for p in pymupdf.open(edition) if 'WE, THE PEOPLE OF INDIA' in p.get_text() and 'SOVEREIGN' in p.get_text())
body, _, notes = pre.partition('______')
texts['coi-2024'] = norm(re.sub(r'\d\[|\]', '', body)) + ' ' + norm(re.sub(r'(?m)^\d\. ', '', notes.strip('_')))

# The hand-written Constitution's colophon (scan page 469 of the World Digital Library reproduction), transcribed by
# eye from the scan — the page has no text layer. Only the words read with confidence; the line between them (an
# address) is left out.
texts['wdl-manuscript'] = norm('Calligraphed by Prem Behari Narain Raizada (Saxena) s/o Shree Brij Behari Narain Raizada of Delhi … '
                               'Illuminated by Shri Nandalal Bose and other artists of Santiniketan Visvabharati. '
                               'Photolithographed at the Survey of India Offices, Hathibarkala, Dehra Dun.')

# The Draft Constitution as the Gazette published it: the text layer of the notice and letter (PDF pages 1–10) and
# the Preamble (page 11), with the scanning errors in the quoted passages corrected by eye against the page images,
# and the Preamble's last sentence (which the text layer garbles around its blank lines) transcribed by eye.
gz = pymupdf.open(os.path.join(src, 'gazette-1948.pdf'))
gazette = norm(''.join(gz[i].get_text() for i in range(11)))
for wrong, right in [('sign the; Draft', 'sign the Draft'), ('Shri S, N. Mukerjee', 'Shri S. N. Mukerjee')]:
    assert wrong in gazette, wrong
    gazette = gazette.replace(wrong, right)
texts['gazette-1948'] = gazette + ' ' + norm('IN OUR CONSTITUENT ASSEMBLY this … day of May, 1948 A.D.), do HEREBY ADOPT, ENACT AND GIVE TO OURSELVES THIS CONSTITUTION.')

# Every quotation the page uses from these sources, as story.js lists them.
quotes = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import('../../frontend/src/landing/story.js').then((m) => console.log(JSON.stringify(m.sourceQuotes())))"], capture_output=True, encoding="utf-8", check=True).stdout)
excerpts, seen = [], set()
for source, q in quotes:
    t, nq = texts[source], norm(q)
    i = t.find(nq)
    if i < 0:
        raise SystemExit(f'not found in {source}: {q[:90]}')
    s = t.rfind(' ', 0, max(0, i - 160)) + 1
    e = t.find(' ', i + len(nq) + 160)
    passage = t[s : e if e > 0 else len(t)]
    if (source, passage) not in seen:
        seen.add((source, passage))
        excerpts.append({'source': source, 'passage': passage})
NOTE = 'Passages around each quotation on the homepage, from the sources in frontend/src/landing/story.js (retrieved 7 October 2026), whitespace-normalised and with curly quotes made straight. Built by scripts/home_sources.py; read by e2e/nyayam-content.spec.js.'
json.dump({'note': NOTE, 'excerpts': excerpts}, open(os.path.join(DATA, 'landing-excerpts.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
print('quotes', len(quotes), 'excerpts', len(excerpts))
