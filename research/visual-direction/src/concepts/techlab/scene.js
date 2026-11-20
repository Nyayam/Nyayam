// The micro-scene every renderer draws, identically: ~500 Article blocks on the ground (instanced boxes, one
// colour per family), ~300 reference arcs, and one scripted focus transition: the most-connected Article and
// its neighbours rise while the rest dims and the camera moves in. The same data, the same timings.
import data from '../../data/constitution.json';
import { buildModel, layoutModel } from '../relief/model.js';

export const TRANSITION_MS = 1200;

export function microScene() {
  const model = layoutModel(buildModel(data));
  const focus = [...model.articles].sort((x, y) => y.out.length + y.in.length - (x.out.length + x.in.length))[0];
  const lifted = new Map([[focus.index, 7]]);
  for (const t of [...focus.out, ...focus.in]) lifted.set(t.index, 4.2);
  const blocks = model.articles.map((a) => ({
    x: a.x,
    z: a.z,
    h: a.h,
    color: a.omitted ? '#c8ccd2' : a.partRef.family.color,
  }));
  const arcs = model.arcs.map((r) => ({ a: r.from.index, b: r.to.index, height: r.height }));
  return {
    blocks,
    arcs,
    lifted,
    focus: { x: focus.x, z: focus.z, n: focus.n },
    camera: { from: [0, 70, 78], to: [focus.x, 22, focus.z + 30] },
    targetFrom: [0, 0, 0],
    targetTo: [focus.x, 3, focus.z],
  };
}

export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const mixHex = (hex, k, bg = [0.93, 0.94, 0.95]) => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map((v, i) => v * k + bg[i] * (1 - k));
};

/** Points along an arc between two blocks (quadratic, rising to `height`). */
export function arcPoints(p, q, height, seg = 12) {
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push([p.x + (q.x - p.x) * t, 4 * height * t * (1 - t) + (p.y ?? 0) * (1 - t) + (q.y ?? 0) * t, p.z + (q.z - p.z) * t]);
  }
  return pts;
}

/** Records frame intervals while `run` animates; resolves with stats. */
export function recordFrames(durationMs) {
  return new Promise((resolve) => {
    const f = [];
    let last = performance.now();
    const end = last + durationMs;
    const tick = (t) => {
      f.push(t - last);
      last = t;
      if (t < end) requestAnimationFrame(tick);
      else {
        const s = f.slice(1).sort((a, b) => a - b);
        const p = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
        resolve({ frames: s.length, median: p(0.5), p95: p(0.95), worst: s[s.length - 1] ?? 0 });
      }
    };
    requestAnimationFrame(tick);
  });
}
