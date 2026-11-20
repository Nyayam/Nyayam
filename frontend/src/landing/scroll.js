// Scroll as the story's clock, never its driver: the page scrolls normally (nothing is hijacked, DEC-057) and these
// observers only report where the reader is. Approved by the lead, 7 Oct 2026.
import { useEffect, useState } from 'react';

/**
 * The current step of a scene: the last [data-step] block to cross the reading line — 40 % down the viewport, or
 * `narrowLine` on narrow screens, where a pinned image fills the top of the screen. Moving keyboard focus into a step
 * makes it current too, so nothing depends on scrolling alone; if that step is not on the reading line, it is
 * brought there (as the browser would scroll a focused element into view, but to where the story is read).
 */
export function useStep(ref, { line = 0.4, narrowLine = line } = {}) {
  const [step, setStep] = useState(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const at = typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1023px)').matches ? narrowLine : line;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setStep(e.target.dataset.step);
      },
      { rootMargin: `-${Math.round(at * 100)}% 0px -${99 - Math.round(at * 100)}% 0px` },
    );
    root.querySelectorAll('[data-step]').forEach((el) => io.observe(el));
    const onFocus = (e) => {
      const s = e.target.closest?.('[data-step]');
      if (!s || !root.contains(s)) return;
      setStep(s.dataset.step);
      if (!e.target.matches?.(':focus-visible')) return; // a pointer is already where the reader is looking
      const r = s.getBoundingClientRect();
      const y = window.innerHeight * at;
      if (r.top <= y && r.bottom >= y) return;
      const wide = at === line && !(typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1023px)').matches);
      const top = wide ? (window.innerHeight - r.height) / 2 : window.innerHeight * Math.max(0, at - 0.15);
      window.scrollTo(0, window.scrollY + r.top - Math.min(top, y - 8));
    };
    root.addEventListener('focusin', onFocus);
    return () => {
      io.disconnect();
      root.removeEventListener('focusin', onFocus);
    };
  }, [ref, line, narrowLine]);
  return step;
}

/**
 * Marks each [data-reveal] block as seen (data-seen) once it is well inside the viewport, once. CSS draws what that
 * changes; under reduced motion CSS shows the seen state from the start, so nothing waits on scrolling.
 */
export function useSeen(ref) {
  useEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.dataset.seen = '';
          io.unobserve(e.target);
        }
      },
      { rootMargin: '0px 0px -30% 0px' },
    );
    root.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ref]);
}
