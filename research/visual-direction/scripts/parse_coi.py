"""Parse the official Constitution of India text (Legislative Department, "As on May, 2022", English pocket
diglot edition) into research data: Parts, groups, Articles (number, heading, omitted?), body text,
amendment footnotes and textual cross-references. Research quality: automatic extraction, not verified."""
import hashlib
import json
import re
import sys

import pymupdf

SRC = sys.argv[1]
OUT = sys.argv[2]

doc = pymupdf.open(SRC)
pages = [p.get_text() for p in doc]
sha = hashlib.sha256(open(SRC, 'rb').read()).hexdigest()

# ---------- 1. Contents: Parts, groups, Articles ----------
lines = []
for i, t in enumerate(pages[3:45], start=4):
    for line in t.split('\n'):
        lines.append(line.rstrip())
start = next(i for i, l in enumerate(lines) if l.strip() == 'PART I')
end = next(i for i, l in enumerate(lines) if l.strip().startswith('FIRST SCHEDULE'))
lines = lines[start:end]

SKIP = re.compile(r'^\s*(Contents|ARTICLES|\(\w+\)|=====PAGE.*|)\s*$')
PART = re.compile(r'^\s*\[?PART\s+([IVXL]+[A-C]?)\s*(?:\.\W*(Omitted)\]?)?\s*$')
NUM = re.compile(r'^\s*(\[)?\s*(\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?)\s*\.\s*(.*)$')
CHAPTER = re.compile(r'^\s*CHAPTER\s+([IVX]+)\.?\s*[—-]?\s*(.*)$')

parts, articles = [], []
cur_part = cur_group = None
pending = []  # Articles whose heading is still being read, in order (numbers can precede their headings)
awaiting_title = False
complete = lambda h: h.endswith(('.', '.]', ']'))
for raw in lines:
    line = raw.strip()
    if SKIP.match(raw) or not line:
        continue
    m = PART.match(raw)
    if m:
        cur_part = {'id': m.group(1), 'title': '', 'groups': [], 'omitted': bool(m.group(2))}
        parts.append(cur_part)
        cur_group, pending, awaiting_title = None, [], True
        continue
    if awaiting_title:
        if line.upper() == line and not NUM.match(raw) and not CHAPTER.match(raw):
            cur_part['title'] = (cur_part['title'] + ' ' + line).strip()
            continue
        awaiting_title = False
    m = CHAPTER.match(raw)
    if m and not pending:
        cur_group = {'title': f'Chapter {m.group(1)}' + (f' — {m.group(2).strip().title()}' if m.group(2) else ''), 'kind': 'chapter'}
        cur_part['groups'].append(cur_group)
        continue
    m = NUM.match(raw)
    if m:
        bracket, num, rest = m.groups()
        a = {'n': num, 'part': cur_part['id'], 'group': cur_group['title'] if cur_group else None,
             'heading': rest.strip(), 'omitted': False}
        articles.append(a)
        if not complete(a['heading']):
            pending.append(a)
        continue
    if pending:
        a = pending[0]
        a['heading'] = (a['heading'] + ' ' + line).strip()
        if complete(a['heading']):
            pending.pop(0)
        continue
    # A non-numbered line with no heading pending: a group heading inside the Part.
    if cur_part is not None:
        if cur_group and cur_group.get('kind') == 'chapter' and line.isupper():
            cur_group['title'] += ' ' + line.title()
            continue
        cur_group = {'title': line, 'kind': 'group'}
        cur_part['groups'].append(cur_group)

for p in parts:
    for g in p['groups']:
        g['title'] = re.sub(r'\s+', ' ', g['title'].replace('', '')).replace('— —', '—').strip()
for a in articles:
    h = re.sub(r'\s+', ' ', a['heading'].replace('', '')).strip()
    if 'Omitted' in h:
        a['omitted'] = True
    h = re.sub(r'\s*—\s*Omitted\.?\]?$', '', h).strip(' .]')
    a['heading'] = h.replace(' .', '.')

# ---------- 2. Body: article text, footnotes, references ----------
body_pages = []
first_body = next(i for i, t in enumerate(pages) if i > 30 and re.search(r'^\s*PREAMBLE\s*$', t, re.M))
for i in range(first_body, len(pages)):
    t = pages[i]
    if re.search(r'^\s*FIRST SCHEDULE', t, re.M) and i > first_body + 300:
        break
    main, _, foot = t.partition('______________________________________________')
    notes = {}
    for m in re.finditer(r'(?m)^\s*(\d{1,2})\.?\s+(.+?)(?=^\s*\d{1,2}\.?\s+[A-Z]|\Z)', foot, re.S):
        notes[m.group(1)] = re.sub(r'\s+', ' ', m.group(2)).strip()
    main_lines = [l for l in main.split('\n')
                  if not re.match(r'^\s*(THE CONSTITUTION OF\s+INDIA|\(Part [^)]*\)|\d{1,3}|=====PAGE.*)\s*$', l)]
    body_pages.append(('\n'.join(main_lines), notes))

stream = []  # (text, notes) per page joined in order
full = ''
offsets = []
for text, notes in body_pages:
    offsets.append((len(full), notes))
    full += text + '\n'


def notes_at(pos):
    current = {}
    for off, notes in offsets:
        if off <= pos:
            current = notes
        else:
            break
    return current


positions = []
cursor = 0
for a in articles:
    # Omitted entries are located too: their notes are text boundaries for the Article before them.
    first = re.escape(a['heading'].split()[0])
    num_pat = re.escape(a['n']).replace(r'\-', '-?')  # the body prints 243I where the contents print 243-I
    pat = re.compile(r'(?m)^\s*(?:\d{1,2}\s*\**\s*)?\[?\s*' + num_pat + r'\s*\.\s+(?:\d{1,2}\s*\**\s*)?\[?\s*' + first)
    m = pat.search(full, cursor)
    if not m:
        a['text'] = None
        continue
    positions.append((m.start(), a))
    cursor = m.end()

REF = re.compile(r'\b[Aa]rticles?\s+((?:\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?)(?:\s*(?:,|and|or|to)\s*\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?)*)')
PARTREF = re.compile(r'\bPart\s+([IVXL]+[A-C]?)\b')
valid = {a['n'] for a in articles}
for idx, (pos, a) in enumerate(positions):
    stop = positions[idx + 1][0] if idx + 1 < len(positions) else len(full)
    raw = full[pos:stop]
    raw = re.split(r'(?m)^\s*(?:PART\s+[IVXL]+[A-C]?|CHAPTER\s+[IVX]+)\b', raw)[0]
    notes = notes_at(pos)
    used = sorted(set(re.findall(r'(\d{1,2})\s*(?:\[|\*\*\*)', raw)), key=int)
    a['amendments'] = [notes[n] for n in used if n in notes]
    clean = re.sub(r'(\d{1,2})\s*(?=\[|\*\*\*)', '', raw)
    clean = re.sub(r'[ \t]+', ' ', clean)
    clean = re.sub(r'\n(?!\s*\()', ' ', clean)
    a['text'] = re.sub(r'\s+\n', '\n', clean).strip()
    refs = set()
    for m in REF.finditer(clean):
        for n in re.findall(r'\d{1,3}[A-Z]{0,3}(?:-[A-Z]{1,2})?', m.group(1)):
            if n in valid and n != a['n']:
                refs.add(n)
    a['refs'] = sorted(refs, key=lambda s: (int(re.match(r'\d+', s).group()), s))
    a['partRefs'] = sorted((set(PARTREF.findall(clean)) & {p['id'] for p in parts}) - {a['part']})

data = {
    'source': {
        'title': 'The Constitution of India [As on May, 2022] (English text from the pocket diglot edition)',
        'publisher': 'Government of India, Ministry of Law and Justice, Legislative Department',
        'url': 'https://cdnbbsr.s3waas.gov.in/s380537a945c7aaa788ccfcdf1b99b5d8f/uploads/2023/05/2023050195.pdf',
        'retrieved': '2026-10-05',
        'sha256': sha,
        'currency': 'Amendments up to the Constitution (One Hundred and Fifth Amendment) Act, 2021. Does NOT include the One Hundred and Sixth Amendment Act, 2023.',
        'status': 'Research fixture only. Not a registered Nyayam source; automatic extraction, not verified; headings, texts and references may contain extraction errors.',
    },
    'parts': [{'id': p['id'], 'omitted': p['omitted'], 'title': p['title'].title().replace(' And ', ' and ').replace(' Of ', ' of ').replace(' The ', ' the ').replace(' To ', ' to ').replace(' In ', ' in ').replace(' For ', ' for '),
               'groups': [g['title'] for g in p['groups']]} for p in parts],
    'articles': articles,
}
json.dump(data, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(parts), 'parts', len(articles), 'articles', sum(1 for a in articles if a.get('text')), 'with text',
      sum(len(a.get('refs', [])) for a in articles), 'refs')
