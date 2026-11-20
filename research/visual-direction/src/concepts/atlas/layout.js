// Atlas layout: deterministic, computed once from the data. Parts become territories laid out in reading
// order (left to right, row by row, like a page); inside each territory, Articles spiral outwards in number
// order (phyllotaxis), so position always means something: where an Article sits in the Constitution.

export const FAMILIES = [
  { id: 'rights', label: 'Rights, duties and principles', parts: ['II', 'III', 'IV', 'IVA'], color: '#3b3fbf' },
  { id: 'union', label: 'The Union', parts: ['I', 'V'], color: '#0a7a4c' },
  { id: 'states', label: 'States, territories and local government', parts: ['VI', 'VII', 'VIII', 'IX', 'IXA', 'IXB', 'X'], color: '#a35b00' },
  { id: 'relations', label: 'Relations, finance and trade', parts: ['XI', 'XII', 'XIII'], color: '#1d5fc4' },
  { id: 'services', label: 'Services, tribunals and elections', parts: ['XIV', 'XIVA', 'XV'], color: '#7a3a9e' },
  { id: 'special', label: 'Special provisions, language and emergency', parts: ['XVI', 'XVII', 'XVIII', 'XXI'], color: '#b42318' },
  { id: 'misc', label: 'Amendment and other provisions', parts: ['XIX', 'XX', 'XXII'], color: '#4b5260' },
];
export const familyOf = (partId) => FAMILIES.find((f) => f.parts.includes(partId)) ?? FAMILIES[6];

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const SPACING = 15; // world units between neighbouring Articles

export function buildAtlas(data) {
  const parts = data.parts.map((p) => ({ ...p, articles: data.articles.filter((a) => a.part === p.id) }));
  // Territory radius grows with the square root of its size; small Parts keep room for their label.
  for (const p of parts) {
    p.r = SPACING * Math.sqrt(Math.max(p.articles.length, 1)) * 0.95 + 12;
    p.slot = Math.max(p.r, 84);
  }
  // Rows in reading order.
  const WIDTH = 1900;
  const rows = [];
  let row = [];
  let x = 0;
  for (const p of parts) {
    if (x + 2 * p.slot > WIDTH && row.length) {
      rows.push(row);
      row = [];
      x = 0;
    }
    row.push(p);
    x += 2 * p.slot + 26;
  }
  if (row.length) rows.push(row);
  let y = 0;
  for (const r of rows) {
    const h = Math.max(...r.map((p) => p.slot));
    const total = r.reduce((s, p) => s + 2 * p.slot + 26, -26);
    let cx = (WIDTH - total) / 2;
    for (const p of r) {
      p.cx = cx + p.slot;
      p.cy = y + h;
      cx += 2 * p.slot + 26;
    }
    y += 2 * h + 96;
  }

  const nodes = [];
  const index = new Map();
  for (const p of parts) {
    const fam = familyOf(p.id);
    p.articles.forEach((a, i) => {
      const rr = SPACING * Math.sqrt(i + 0.5) * 0.95;
      const th = i * GOLDEN;
      const n = {
        id: a.n,
        article: a,
        part: p.id,
        x: p.cx + Math.cos(th) * rr,
        y: p.cy + Math.sin(th) * rr,
        color: a.omitted ? '#b6bcc6' : fam.color,
        omitted: a.omitted,
        synthetic: false,
      };
      index.set(a.n, nodes.length);
      nodes.push(n);
    });
  }
  const edges = [];
  for (const a of data.articles) {
    for (const r of a.refs ?? []) {
      if (index.has(a.n) && index.has(r)) edges.push([index.get(a.n), index.get(r)]);
    }
  }
  const incoming = new Map();
  for (const [s, t] of edges) {
    const k = nodes[t].id;
    if (!incoming.has(k)) incoming.set(k, []);
    incoming.get(k).push(nodes[s].id);
  }
  const bounds = { minX: -40, minY: -40, maxX: WIDTH + 40, maxY: y + 40 };
  return { parts, nodes, edges, index, incoming, bounds };
}

/** Synthetic load-test points (NOT law): a separate field to the right, to measure renderer headroom. */
export function syntheticField(count, bounds, seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const nodes = [];
  const edges = [];
  const x0 = bounds.maxX + 160;
  const side = Math.sqrt(count) * 9;
  for (let i = 0; i < count; i++) {
    nodes.push({ id: `S${i}`, x: x0 + rnd() * side, y: bounds.minY + rnd() * side, color: '#c3c8d0', synthetic: true });
  }
  for (let i = 0; i < count / 2; i++) edges.push([Math.floor(rnd() * count), Math.floor(rnd() * count)]);
  return { nodes, edges, extent: { maxX: x0 + side + 40, maxY: Math.max(bounds.maxY, bounds.minY + side + 40) } };
}

/** An arc between two points: a quadratic curve bent to one side, so direction reads consistently. */
export function arcPoints(a, b, segments = 14) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const bend = Math.min(0.28 * len, 260);
  const cx = mx - (dy / len) * bend;
  const cy = my + (dx / len) * bend;
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const u = 1 - t;
    pts.push([u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]);
  }
  return pts;
}
