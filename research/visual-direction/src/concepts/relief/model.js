// The Constitution in Relief: model and layout, computed once from the research data (As on 1st May, 2024).
// Everything here is derived from the dataset; nothing is invented. Positions are world units on the ground
// plane: x to the right, z towards the viewer (down the "page"), y up.

export const FAMILIES = [
  { id: 'rights', label: 'Rights, duties and principles', parts: ['II', 'III', 'IV', 'IVA'], color: '#3b3fbf', tint: '#e3e4f6' },
  { id: 'union', label: 'The Union', parts: ['I', 'V'], color: '#0a7a4c', tint: '#dcefe5' },
  { id: 'states', label: 'States, territories and local government', parts: ['VI', 'VII', 'VIII', 'IX', 'IXA', 'IXB', 'X'], color: '#a35b00', tint: '#f4e8d6' },
  { id: 'relations', label: 'Relations, finance and trade', parts: ['XI', 'XII', 'XIII'], color: '#1d5fc4', tint: '#dde8f7' },
  { id: 'services', label: 'Services, tribunals and elections', parts: ['XIV', 'XIVA', 'XV'], color: '#7a3a9e', tint: '#ece0f2' },
  { id: 'special', label: 'Special provisions, language and emergency', parts: ['XVI', 'XVII', 'XVIII', 'XXI'], color: '#b42318', tint: '#f6e0dd' },
  { id: 'misc', label: 'Amendment and other provisions', parts: ['XIX', 'XX', 'XXII'], color: '#4b5260', tint: '#e5e7ea' },
];
export const familyOf = (partId) => FAMILIES.find((f) => f.parts.includes(partId)) ?? FAMILIES[6];

const ACT = /Constitution \(([^)]+?) Amendment\) Act,?\s*(\d{4})/g;
const ACTION = /^\s*(Ins|Subs|Added|Omitted|Rep|Renumbered|Re-numbered|Am)\w*\.?/i;

/** Clause structure of an Article's text, for the reading surface: each line with its role. */
export function clauses(text) {
  if (!text) return [];
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const role = /^Provided\b/.test(line)
        ? 'proviso'
        : /^Explanation\b/.test(line)
          ? 'explanation'
          : /^\(\d+[A-Z]?\)/.test(line)
            ? 'clause'
            : /^\([a-z]{1,4}\)/.test(line)
              ? 'sub-clause'
              : 'text';
      return { role, line };
    });
}

export function buildModel(data) {
  const parts = data.parts.map((p, i) => ({ ...p, index: i, family: familyOf(p.id), articles: [] }));
  const partById = new Map(parts.map((p) => [p.id, p]));
  const articles = data.articles.map((a, i) => {
    const part = partById.get(a.part);
    const art = {
      ...a,
      index: i,
      partRef: part,
      length: a.text ? a.text.length : 0,
      out: [],
      in: [],
      events: [],
    };
    part.articles.push(art);
    return art;
  });
  const byN = new Map(articles.map((a) => [a.n, a]));
  for (const a of articles) {
    for (const r of a.refs ?? []) {
      const t = byN.get(r);
      if (t) {
        a.out.push(t);
        t.in.push(a);
      }
    }
  }
  // Amendment events from footnotes: only notes that name a Constitution Amendment Act, with its year.
  const acts = new Map();
  for (const a of articles) {
    for (const note of a.amendments ?? []) {
      ACT.lastIndex = 0;
      let m;
      while ((m = ACT.exec(note))) {
        const name = `${m[1].replace(/^\w/, (c) => c.toUpperCase())} Amendment`;
        const year = Number(m[2]);
        const key = `${year} ${name}`;
        if (!acts.has(key)) acts.set(key, { key, name, year, articles: new Set() });
        acts.get(key).articles.add(a);
        const action = (note.match(ACTION)?.[1] ?? '').toLowerCase();
        if (!a.events.some((e) => e.key === key)) a.events.push({ key, name, year, action, note });
      }
    }
  }
  const actList = [...acts.values()].sort((x, y) => x.year - y.year || x.name.localeCompare(y.name));
  return { parts, articles, byN, acts: actList, source: data.source };
}

/**
 * Layout: Parts in reading order, left to right and row by row, like a page. Inside a Part, Articles in
 * reading order, a new row at each of the Constitution's own sub-headings or Chapters.
 */
/** `width`: the world width Parts wrap within, like text in a column (narrower on phones: more rows). */
export function layoutModel(model, { width: worldWidth = 118 } = {}) {
  const CELL = 1.5;
  const PAD = 1.1;
  const GAP_X = 3.2;
  const GAP_Z = 5.2;
  const WORLD_W = worldWidth;
  const maxLen = Math.max(...model.articles.map((a) => a.length));
  for (const p of model.parts) {
    const n = p.articles.length;
    const cols = Math.max(3, Math.min(13, Math.round(Math.sqrt(n) * 1.25)));
    let col = 0;
    let row = 0;
    let lastGroup = p.articles[0]?.group;
    for (const a of p.articles) {
      if ((a.group !== lastGroup && col > 0) || col >= cols) {
        col = 0;
        row += 1;
      }
      lastGroup = a.group;
      a.cell = { col, row };
      col += 1;
    }
    p.cols = cols;
    p.rows = row + 1;
    p.w = cols * CELL + PAD * 2;
    p.d = p.rows * CELL + PAD * 2;
  }
  // Rows of Parts, centred, in reading order.
  const rows = [];
  let current = [];
  let width = 0;
  for (const p of model.parts) {
    if (current.length && width + p.w > WORLD_W) {
      rows.push(current);
      current = [];
      width = 0;
    }
    current.push(p);
    width += p.w + GAP_X;
  }
  if (current.length) rows.push(current);
  let z = 0;
  for (const r of rows) {
    const total = r.reduce((s, p) => s + p.w, 0) + GAP_X * (r.length - 1);
    let x = -total / 2;
    const depth = Math.max(...r.map((p) => p.d));
    for (const p of r) {
      p.x = x;
      p.z = z;
      x += p.w + GAP_X;
    }
    z += depth + GAP_Z;
  }
  const totalD = z - GAP_Z;
  for (const p of model.parts) {
    p.z -= totalD / 2;
    p.cx = p.x + p.w / 2;
    p.cz = p.z + p.d / 2;
    for (const a of p.articles) {
      a.x = p.x + PAD + a.cell.col * CELL + CELL / 2;
      a.z = p.z + PAD + a.cell.row * CELL + CELL / 2;
      a.h = a.omitted ? 0.06 : 0.35 + 2.4 * Math.sqrt(a.length / maxLen);
    }
  }
  const N = model.articles.length;
  model.arcs = [];
  for (const a of model.articles) {
    for (const t of a.out) {
      const reach = Math.abs(a.index - t.index) / N;
      model.arcs.push({ from: a, to: t, height: 1.6 + 16 * Math.pow(reach, 0.6) });
    }
  }
  model.bounds = { w: WORLD_W, d: totalD };
  model.cell = CELL;
  return model;
}

/** Search: by number ("21", "Article 21A"), heading words, or the Article's text. Ranked, then in order. */
export function search(model, query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const num = q.replace(/^art(icle)?\.?\s*/, '').replace(/\s+/g, '');
  const words = q.split(/\s+/).filter((w) => w.length > 1);
  const hits = [];
  for (const a of model.articles) {
    let score = 0;
    if (a.n.toLowerCase() === num || a.n.toLowerCase().replace('-', '') === num) score = 100;
    else {
      const head = a.heading.toLowerCase();
      const text = (a.text ?? '').toLowerCase();
      if (words.length && words.every((w) => head.includes(w))) score = 20;
      else if (words.length && words.every((w) => text.includes(w))) score = 5;
    }
    if (score) hits.push({ a, score });
  }
  return hits.sort((x, y) => y.score - x.score || x.a.index - y.a.index);
}
