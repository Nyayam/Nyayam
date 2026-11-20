"""Cleaning for the Constitution research data: Part titles, groups, omissions (from each entry's own
heading or own text), provenance. Usage: python clean_coi.py parsed.json source.pdf out.json"""
import hashlib, json, re, sys
src, pdf, out = sys.argv[1:4]
d = json.load(open(src, encoding='utf-8'))
STRAY = re.compile(r'^\[?Omitted\.?\]?$')
OWN = re.compile(r'^\W*\d{1,3}[A-Z]{0,3}(?:-?[A-Z]{1,2})?\.\s*\[?[^—\n]{0,240}?\]?\.?\s*—\s*(Omitted|Rep\.)')
for p in d['parts']:
    gs = []
    for g in p['groups']:
        g = re.sub(r'\s+', ' ', g.replace('\uf0be', '')).strip()
        if g in ('SCHEDULES', 'ARTICLES') or re.match(r'^\d', g) or STRAY.match(g):
            continue
        if gs and (gs[-1].endswith((' its', ' and')) or g[:1].islower()):
            gs[-1] = gs[-1] + ' ' + g
        else:
            gs.append(g)
    p['groups'] = gs
    t = p['title']
    for w in [' Within ', ' Under ', ' Between ', ' Relating ', ' Certain ']:
        t = t.replace(w, w.lower())
    p['title'] = t.replace('Co-Operative', 'Co-operative')
arts, prev = [], {}
for a in d['articles']:
    for k in ('refs', 'partRefs', 'amendments'):
        a[k] = a.get(k) or []
    text = re.sub(r'[ \t]+', ' ', a.get('text') or '').replace(' ,', ',').strip() or None
    if text:
        # A footnote number printed against the Article number ("4268A.", "3*[239A.") is not part of the text.
        num = re.escape(a['n'].replace('-', ''))
        text = re.sub(r'^(\W*?)\d{1,2}\s*\**\s*(?=\[?' + num + r'\.)', r'\1', text)
    omitted = bool(a['omitted'] or a['heading'].startswith('Articles ') or a['heading'] == 'Omitted' or (text and OWN.match(text)))
    g = a.get('group')
    g = re.sub(r'\s+', ' ', g.replace('\uf0be', '')).strip() if g else None
    if g and STRAY.match(g):
        g = None
    part = next(p for p in d['parts'] if p['id'] == a['part'])
    if g and g not in part['groups']:
        m = [x for x in part['groups'] if x.startswith(g)]
        g = m[0] if m else g
    if g is None:
        g = prev.get(a['part'])
    prev[a['part']] = g
    arts.append({'n': a['n'], 'part': a['part'], 'group': g, 'heading': a['heading'], 'omitted': omitted,
                 'text': text, 'refs': a['refs'], 'partRefs': a['partRefs'], 'amendments': a['amendments']})
d['articles'] = arts
d['source'] = {
    'title': 'The Constitution of India [As on 1st May, 2024] (sixth pocket size edition, diglot form: English text)',
    'publisher': 'Government of India, Ministry of Law and Justice, Legislative Department (Official Languages Wing)',
    'url': 'https://www.legislative.gov.in/static/uploads/2025/07/ca7ce5c746fa7480804bbdeb6cb704f0.pdf',
    'requestedUrl': 'https://lddashboard.legislative.gov.in/sites/default/files/coi/COI_2024.pdf',
    'requestedUrlNote': 'The requested lddashboard file could not be reached from the research machine on 5 Oct 2026 (TCP connection refused on ports 80 and 443, also from Chrome). The same edition was taken from the Legislative Department site; the two files were not byte-compared.',
    'retrieved': '2026-10-05',
    'sha256': hashlib.sha256(open(pdf, 'rb').read()).hexdigest(),
    'currency': 'Edition as on 1 May 2024; its preface states that it incorporates all amendments up to the Constitution (One Hundred and Sixth Amendment) Act, 2023.',
    'status': 'Research fixture only. Not a registered Nyayam source; extracted automatically and checked structurally (see README), not legally verified.',
}
json.dump(d, open(out, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
om = [a['n'] for a in arts if a['omitted']]
print(f"parts {len(d['parts'])}; entries {len(arts)}; omitted {len(om)}; in force {len(arts) - len(om)}; refs {sum(len(a['refs']) for a in arts)}")
print('omitted:', om)
