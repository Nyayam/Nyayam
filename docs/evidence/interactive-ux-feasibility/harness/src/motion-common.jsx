// DISPOSABLE BENCHMARK PROTOTYPE — three interchangeable motion back-ends with the same interface.
import { OPTS } from './JourneyApp.jsx';

export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'off';

export function PathSvg({ pathProps, children }) {
  return <svg viewBox="0 0 300 12" className="mt-2 h-3 w-full" aria-hidden="true">
    <path d="M2 6 H298" stroke="#e2e8f0" strokeWidth="6" strokeLinecap="round" fill="none" />
    {children}</svg>;
}
export const cssStory = el => { if (!el) return; const secs = [...el.querySelectorAll('[data-sec]')];
  secs.forEach((s, i) => { setTimeout(() => s.classList.add('story-on'), i * 400); setTimeout(() => s.classList.remove('story-on'), i * 400 + 380); }); };

