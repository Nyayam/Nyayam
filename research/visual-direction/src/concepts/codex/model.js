// The Codex: the Constitution as an index drawer. Every Article is a card standing in reading order; every Part is a
// section of the drawer with a divider tab; a card is as thick as the Article is long, and on its face the Article's
// lines (heading, clauses, sub-clauses, provisos, explanations) are set as lines of text, as long as their words.
// Everything is derived from codex-index.json (scripts/build-codex-index.mjs); nothing is invented.
//
// World units: x runs along the drawer in reading order (to the reader's right), y is up, z towards the reader, who
// stands in front of the drawer at every scale. A closed card stands edge-on, its face looking along the drawer (-x);
// when its Part is opened it turns towards the reader, and when it is pulled out it faces the reader squarely.
//
// The GPU places every card from a few numbers (src/concepts/codex/CodexScene.js); poseOf() below is the same rule in
// JavaScript, for picking, labels and framing. Change one, change the other.
import data from './codex-index.json';

export const H = 10; // card height
export const D = 7.2; // card width (across the face)
export const K = 0.00022; // thickness per character of the Article's own words
export const T_MIN = 0.05; // a card with (almost) no words: an omitted Article keeps its place
export const GAP = { card: 0.035, group: 0.4, part: 1.7 };
export const RIFFLE = { card: 3.4, group: 2.6 }; // spacing of a Part's cards when it is opened
// An opened Part's cards turn 108° about their own upright: a little past square-on, so each card's face looks to the
// reader's right and its left half — where the clause markers and the indentation of its lines show the Article's
// build — lies in front of the next card, like a fanned hand of cards.
export const TURN = (108 * Math.PI) / 180;
// An Article pulled out to be read turns square to the reader, rises a little and comes forward out of the row.
export const LIFT = 1.4;
export const PULL_Z = D * 1.05;
export const MARGIN = 0.42; // the card's margin around its lines
export const MARGIN_LEFT = 1.1; // wider on the left, where the clause markers stand
export const PITCH = 0.2; // the distance between two lines of text on a card, before a long Article is set smaller
export const CHARS_PER_UNIT = 10.5; // characters per world unit of line width

export const SOURCE = data.source;
// Colour means one thing in this world: what a thread says. Everything else is paper and ink.
export const COLORS = {
  ground: '#e7e3da',
  paper: '#fbfaf5',
  ink: '#1d2027',
  out: '#2343c4', // this Article names that one (blue)
  in: '#c2410c', // this Article is named by that one (orange)
};
export const ROLE_NAMES = ['text', 'clause', 'sub-clause', 'proviso', 'explanation', 'heading'];
const INDENT = [0, 0, 0.55, 0.3, 0.3, 0]; // by role, in world units

export function buildModel() {
  const parts = data.parts.map((p, i) => ({ ...p, index: i, cards: [], groupsUsed: [] }));
  const partById = new Map(parts.map((p) => [p.id, p]));
  const cards = data.articles.map((a, i) => ({ ...a, index: i, partRef: partById.get(a.part), t: Math.max(T_MIN, a.len * K), out: [], in: [] }));
  const byN = new Map(cards.map((c) => [c.n, c]));
  for (const c of cards) c.partRef.cards.push(c);

  // Closed: cards side by side in reading order; a wider gap at each of the Constitution's own groups and Parts.
  let x = 0;
  let group = 0;
  for (const p of parts) {
    p.x0 = x;
    let last;
    for (const [k, c] of p.cards.entries()) {
      if (k > 0) x += c.group !== last ? GAP.group : GAP.card;
      if (k === 0 || c.group !== last) {
        group += 1;
        p.groupsUsed.push({ name: c.group, first: c, global: group });
      }
      c.group0 = group;
      c.k = k;
      c.x0 = x + c.t / 2;
      x += c.t;
      last = c.group;
    }
    p.x1 = x;
    p.closed = p.x1 - p.x0;
    x += GAP.part;
  }
  const length = x - GAP.part;
  // Centre the drawer on x = 0.
  for (const p of parts) {
    p.x0 -= length / 2;
    p.x1 -= length / 2;
  }
  for (const c of cards) c.x0 -= length / 2;

  // Opened (riffled): a Part's cards at an even spacing, wider between groups, from where the Part begins; every later
  // Part moves along by the extra length (shift).
  for (const p of parts) {
    let r = 0;
    let last;
    for (const [k, c] of p.cards.entries()) {
      if (k > 0) r += c.group !== last ? RIFFLE.group : RIFFLE.card;
      c.xr = p.x0 + c.t / 2 + r;
      last = c.group;
    }
    const lastCard = p.cards.at(-1);
    p.opened = lastCard ? lastCard.xr + lastCard.t / 2 - p.x0 : 0;
    p.shift = Math.max(0, p.opened - p.closed);
  }

  // Lines on each card's face, top to bottom, as long as their words. A long Article is set smaller (its pitch shrinks)
  // so that all of it fits on its card.
  const lines = [];
  const usable = H - 2 * MARGIN;
  for (const c of cards) {
    c.line0 = lines.length;
    const width = D - MARGIN - MARGIN_LEFT;
    const rows = c.lines.map(([role, len]) => {
      const w = width - INDENT[role];
      const perLine = Math.max(8, w * CHARS_PER_UNIT);
      const n = Math.max(1, Math.ceil(len / perLine));
      return { role, len, w, n, last: len / perLine - (n - 1) };
    });
    const totalRows = rows.reduce((s, r) => s + r.n + (r.role === 5 ? 0.6 : 0.35), 0);
    const pitch = Math.min(PITCH, usable / Math.max(1, totalRows));
    c.pitch = pitch;
    let y = H / 2 - MARGIN;
    rows.forEach((r, i) => {
      const h = r.n * pitch;
      const y0 = y;
      const y1 = y - h;
      lines.push({ card: c.index, i, role: r.role, y0, y1, z0: -D / 2 + MARGIN_LEFT + INDENT[r.role], w: r.w, rows: r.n, last: Math.max(0.08, Math.min(1, r.last)), pitch, mentions: [] });
      y = y1 - pitch * (r.role === 5 ? 0.6 : 0.35);
    });
    c.lineCount = rows.length;
    c.textBottom = y;
  }

  // Threads: one per line that names another Article, from those words to the Article named.
  const threads = [];
  for (const c of cards) {
    for (const [li, n] of c.refs) {
      const to = byN.get(n);
      if (!to) continue;
      const line = lines[c.line0 + li];
      const th = { index: threads.length, from: c, to, line, lineIndex: li };
      line.mentions.push(th);
      threads.push(th);
      if (!c.out.includes(to)) c.out.push(to);
      if (!to.in.includes(c)) to.in.push(c);
    }
  }
  for (const p of parts) {
    const inPart = new Set(p.cards);
    p.words = p.cards.reduce((s, c) => s + c.len, 0);
    p.threadsOut = threads.filter((t) => inPart.has(t.from) && !inPart.has(t.to));
    p.threadsIn = threads.filter((t) => inPart.has(t.to) && !inPart.has(t.from));
    p.inForce = p.cards.filter((c) => !c.omitted).length;
  }
  const words = cards.reduce((s, c) => s + c.len, 0);
  const pairs = new Set(threads.map((t) => `${t.from.n}>${t.to.n}`)).size;
  return { parts, cards, byN, lines, threads, length, words, pairs, inForce: cards.filter((c) => !c.omitted).length };
}

/**
 * Where a card is and how far it has turned, for the scene's current state — the same rule as the vertex shader.
 * `u`: { fA, rA, shA, fB, rB, shB, pulled, pull }. `k`: how far the card is pulled out (0–1).
 */
export function poseOf(c, u) {
  const p = c.partRef.index;
  const inA = p === u.fA;
  const inB = p === u.fB;
  const offA = (inA ? c.xr - c.x0 : p > u.fA ? u.shA : 0) * u.rA;
  const offB = (inB ? c.xr - c.x0 : p > u.fB ? u.shB : 0) * u.rB;
  const k = c.index === u.pulled ? u.pull : 0;
  const riffleK = (inA ? u.rA : 0) + (inB ? u.rB : 0);
  return { x: c.x0 + offA + offB, turn: TURN * riffleK * (1 - k) + (Math.PI / 2) * k, k };
}

/** A point given in a card's own frame (relative to its centre), in the world, for a pose from poseOf(). */
export function placeOnCard(pose, lx, ly, lz) {
  const cs = Math.cos(pose.turn);
  const sn = Math.sin(pose.turn);
  return [pose.x + lx * cs + lz * sn, ly + pose.k * LIFT, -lx * sn + lz * cs + pose.k * PULL_Z];
}

export const findCard = (model, n) => model.byN.get(String(n).trim().toUpperCase().replace(/^ART(ICLE)?\.?\s*/, '')) ?? null;
