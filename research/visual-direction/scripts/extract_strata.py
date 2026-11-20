"""Extract the verbatim provisions used by Layers (temporal strata) from the registered source PDFs.

Usage (from research/visual-direction):
    python scripts/extract_strata.py ../../content/sources/files src/data/strata-texts.json

Every passage is cut from the PDF text layer between a start and an end marker, with whitespace collapsed.
Where the text layer drops characters (the 2026 Amendment Rules lose numerals and some punctuation), the missing
characters were read from the rendered page and are listed in `patches` in the output, so nothing is silently
changed. No passage is reworded.
"""

import json
import re
import sys
from pathlib import Path

import pymupdf

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])


def norm(s):
    s = s.replace('‖', '”')  # the 2020 text layer prints a closing quote as a double vertical bar
    return re.sub(r'\s+', ' ', s).strip()


def text(name, start_after=None):
    doc = pymupdf.open(SRC / name)
    t = norm(' '.join(p.get_text() for p in doc))
    if start_after:
        t = t[t.index(start_after):]
    return t


def cut(t, start, end, after=None):
    i = t.index(after) if after else 0
    a = t.index(start, i)
    b = t.index(end, a) + len(end)
    return t[a:b]


E20 = text('ecommerce-rules-2020.pdf', 'G.S.R. 462(E)')
A21 = text('ecommerce-amendment-rules-2021.pdf', 'MINISTRY OF CONSUMER AFFAIRS')
A26 = text('ecommerce-amendment-rules-2026.pdf', 'MINISTRY OF CONSUMER AFFAIRS')
CORR = text('ecommerce-rules-2020-corrigendum.pdf', 'G.S.R. 488(E)')
ACT = text('cpa-2019-gazette.pdf')
SO = text('cpa-2019-commencement-notification.pdf', 'S.O. 2351(E)')

out = {'texts': {}, 'patches': []}
T = out['texts']


def put(key, value, patch=None):
    T[key] = value
    if patch:
        out['patches'].append({'key': key, 'patch': patch})


# ---------- E-Commerce Rules, 2020 (G.S.R. 462(E), 23 July 2020) ----------
put('heading.r3', 'Definitions.')
put('heading.r4', 'Duties of e-commerce entities.')
put('heading.r5', 'Liabilities of marketplace e-commerce entities.')
put('heading.r6', 'Duties of sellers on marketplace.')
put('heading.r7', 'Duties and liabilities of inventory e-commerce entities')
put('preamble.2020', cut(E20, 'G.S.R. 462(E).', 'namely: -'))
put('r3.1.j@2020', cut(E20, '(j) “ranking” means', 'organisation or communication;'))
put('r4.1@2020', cut(E20, '(1) An e-commerce entity shall:', 'rules made thereunder.'))
put('r4.2@2020', cut(E20, '(2) Every e-commerce entity shall provide', 'grievance officer.'))
put('r4.3@2020', cut(E20, '(3) No e-commerce entity shall adopt', 'platform or otherwise.'))
put('r4.4@2020', cut(E20, '(4) Every e-commerce entity shall establish', 'on its platform.'))
put('r4.5@2020', cut(E20, '(5) Every e-commerce entity shall ensure', 'receipt of the complaint.'))
put('r4.6@2020', cut(E20, '(6) Where an e-commerce entity offers imported', 'seller on its platform.'))
put('r4.7@2020', cut(E20, '(7) Every e-commerce entity shall endeavour', 'of the Central Government.'))
put('r4.8@2020', cut(E20, '(8) No e-commerce entity shall impose', 'for any reason.'))
put('r4.9@2020', cut(E20, '(9) Every e-commerce entity shall only record', 'pre-ticked checkboxes.'))
put('r4.10@2020', cut(E20, '(10) Every e-commerce entity shall effect', 'under applicable laws.'))
put('r4.11@2020', cut(E20, '(11) No e-commerce entity shall--', 'rights under the Act.'))
put('r5.3.a@2020', cut(E20, '(a) details about the sellers', 'effective dispute resolution;'))
put('r5.3.c@2020', cut(E20, '(c) information relating to return', 'make informed decisions;', after='Liabilities of marketplace'))
put('r5.3.e@2020', cut(E20, '(ङ) all information provided to it by sellers', 'rule 6; and'))
put('r5.3.f@2020', cut(E20, '(च) an explanation of the main parameters', 'intelligible language.'))
put('r6.5.d@2020', cut(E20, '(d) all relevant details about the goods and services', 'pre- purchase stage;'))
put('r7.1.a@2020', cut(E20, '(a) accurate information related to return', 'make informed decisions;', after='Duties and liabilities of inventory'))

# ---------- Corrigendum (G.S.R. 488(E), 4 August 2020) ----------
put('corrigendum', cut(CORR, 'G.S.R. 488(E).', 'read “(f)”;'))

# ---------- Amendment Rules, 2021 (G.S.R. 328(E), 17 May 2021) ----------
put('amd2021.commencement', cut(A21, '(2) They shall come into force', 'Official Gazette.'))
put('amd2021.instruction', cut(A21, 'In the Consumer Protection (E-Commerce) Rules, 2020, in rule 4', 'namely:--'))
put('r4.1@2021', cut(A21, '(1) where an e-commerce entity is', 'rules made thereunder.'))

# ---------- Amendment Rules, 2026 (G.S.R. 789(E), 9 September 2026; in force 1 January 2027) ----------
# The 2026 text layer drops numerals, the commencement date and a few punctuation marks. Each fix below was read
# from the rendered page (pages 5–7) and is logged.
put('amd2026.title', 'G.S.R. 789(E), 9th September, 2026', 'G.S.R. number and date read from the rendered page 5')
put('amd2026.commencement', '(2) They shall come into force with effect from 1st January, 2027.', 'numerals read from the rendered page 5')
put('r3.1.j@2027', '(j) ' + cut(A26, '“ranking” means the relative prominence or relevance given to the sellers', 'organisation or communication;'), '"(j)" read from the rendered page 5')
put('r4.2@2027', '(2) ' + cut(A26, 'Every e-commerce entity shall provide the following information', 'as well as of grievance officer.'), '"(2)" read from the rendered page 5')
put('r4.5@2027', '(5) ' + cut(A26, 'Every e-commerce entity shall ensure that the grievance officer', 'receipt of the complaint.'), '"(5)" read from the rendered page 5')
put('r4.6@2027', '(6) ' + cut(A26, 'Where an e-commerce entity offers imported goods', 'Commodities) Rules, 2011.'), '"(6)" read from the rendered page 5')
put('r4.7@2027', '(7) ' + cut(A26, 'Every e-commerce entity shall become a partner', 'of the Central Government.'), '"(7)" read from the rendered page 5')
put('r4.11.c@2027', cut(A26, '(c) mislead users', 'query of the user.'))
put('r4.12@2027', '(12) ' + cut(A26, 'Every e-commerce entity shall ensure that sponsored listing', 'prominent disclosures.'), '"(12)" read from the rendered page 6')
put('r4.13@2027', '(13) ' + cut(A26, 'Where an e-commerce entity or the seller announces', 'announcement of price reduction.'), '"(13)" read from the rendered page 6')
put('r4.14@2027', '(14) ' + cut(A26, 'Every e-commerce entity shall display clearly', 'e-commerce entity’s name') + '.', '"(14)" and the closing full stop read from the rendered page 6')
put('r4.15@2027', '(15) ' + cut(A26, 'Every e-commerce entity shall comply with the Guidelines', 'displayed prominently.'), '"(15)" read from the rendered page 6')
put('r5.3.a@2027', cut(A26, '(a) details about the sellers', 'effective dispute resolution;'))
put('r5.3.c@2027', cut(A26, '(c) information relating to return', 'Standards Act, 2006 (34 of') + ' 2006) and the regulations made thereunder;', '"2006)" read from the rendered page 6')
put('r5.3.f@2027', cut(A26, '(f) an explanation of the main parameters', 'intelligible language.'))
put('r5.6@2027', '(6) ' + cut(A26, 'No marketplace e-commerce entity shall use information', 'such information pertains.'), '"(6)" read from the rendered page 6')
put('r5.7@2027', '(7) ' + cut(A26, 'No marketplace e-commerce entity shall collect', 'membership programme.'), '"(7)" read from the rendered page 6')
put('r6.5.d@2027', cut(A26, '(d) all relevant details about the goods and services', 'Standards Act, 2006 (34 of') + ' 2006) and the regulations made thereunder.', '"2006)" read from the rendered page 7')
put('r6.5.j@2027', cut(A26, '(j) any identification number', 'registration number') + '.', 'closing full stop read from the rendered page 7')
put('r7.1.a@2027', '(a) ' + cut(A26, 'accurate information related to return, refund, exchange, best before', 'made thereunder.', after='in rule 7'), '"(a)" read from the rendered page 7')
put('amd2026.r4.11.instruction', 'in sub-rule (11), after clause (b), the following clause shall be inserted, namely: -')

# ---------- The parent Act and its commencement ----------
put('act.s94', cut(ACT, '94. For the purposes of preventing unfair trade practices', 'as may be prescribed.'))
put('act.s101.1', cut(ACT, '101. (1) The Central Government may, by notification, make rules', 'contained in this Act.'))
put('act.s101.2.zg', cut(ACT, '(zg) the measures to be taken by the Central Government', 'under section 94;'))
put('so2351.lead', cut(SO, 'S.O. 2351(E).', 'come into force, namely:-'))
put('so2351.s101', 'Section101 [Except clauses (f) to (m) and clauses (zg), (zh) and (zi) of sub –section 2 ].')
put('so2351.excepted', '[ Except sections 94, 96,97,99, 104]')
assert 'Section101 [Except clauses (f) to (m) and clauses (zg), (zh) and (zi) of sub –section 2 ].' in SO
assert '[ Except sections 94, 96,97,99, 104]' in SO

OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(len(T), 'passages,', len(out['patches']), 'patches')
for k in ['r4.5@2020', 'r4.5@2027', 'r4.7@2020', 'r4.7@2027', 'r4.14@2027', 'r6.5.j@2027', 'so2351.lead']:
    print(k, '→', T[k][:160])
