// The Assembly's amendments as a field of marks: one mark for each of the 7,635 amendments tabled, the 2,473 moved
// in the House lit (the counts are B. R. Ambedkar's, 25 November 1949; which marks are lit says nothing about which
// amendments were moved — they are lit in reading order, to show the share). A data figure on a 2D canvas: 7,635 DOM
// nodes would cost far more than they show. Drawn once per size; when its scene comes on stage the lit marks fill in
// over about a second (all at once under reduced motion), then nothing runs. Approved by the lead, 7 Oct 2026.
import { useEffect, useRef } from 'react';

const FILL_MS = 1300;

export default function Amendments({ tabled, moved, on, reduced }) {
  const canvas = useRef(null);
  const lit = useRef(reduced ? moved : 0); // marks lit so far; kept across re-renders
  const draw = useRef(null);
  // Layout and drawing: the largest square cell at which every mark fits the frame.
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext('2d');
    if (!ctx) return undefined;
    const css = getComputedStyle(c);
    const dim = css.getPropertyValue('--hp-amend-dim').trim() || '#3a404b';
    const gold = css.getPropertyValue('--hp-gold').trim() || '#c9a96a';
    let layout = null;
    const cellAt = (i) => [layout.ox + (i % layout.cols) * layout.cell, layout.oy + Math.floor(i / layout.cols) * layout.cell];
    const paint = (from, to, colour) => {
      const s = Math.max(1, layout.cell * 0.7);
      ctx.fillStyle = colour;
      for (let i = from; i < to; i++) {
        const [x, y] = cellAt(i);
        ctx.fillRect(x, y, s, s);
      }
    };
    const resize = () => {
      const r = c.parentElement.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      let cell = Math.sqrt((r.width * r.height) / tabled);
      let cols = Math.max(1, Math.floor(r.width / cell));
      while (Math.ceil(tabled / cols) * cell > r.height) {
        cell *= 0.98;
        cols = Math.max(1, Math.floor(r.width / cell));
      }
      const rows = Math.ceil(tabled / cols);
      layout = { cell, cols, ox: (r.width - cols * cell) / 2, oy: (r.height - rows * cell) / 2 };
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, r.width, r.height);
      paint(lit.current, tabled, dim);
      paint(0, lit.current, gold);
    };
    // Light marks [from, to): only the new ones are painted.
    draw.current = (from, to) => layout && paint(from, to, gold);
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c.parentElement);
    return () => {
      ro.disconnect();
      draw.current = null;
    };
  }, [tabled]);

  // On stage: fill in the moved amendments, once.
  useEffect(() => {
    if (!on || lit.current >= moved) return undefined;
    if (reduced) {
      draw.current?.(lit.current, moved);
      lit.current = moved;
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const from = lit.current;
    const step = (now) => {
      const t = Math.min(1, (now - start) / FILL_MS);
      const to = Math.round(from + (moved - from) * (1 - (1 - t) ** 3));
      draw.current?.(lit.current, to);
      lit.current = to;
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [on, moved, reduced]);

  return <canvas ref={canvas} className="hp-amend-canvas" />;
}
