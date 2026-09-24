import { useRef } from 'react';
import { reduce, PathSvg, cssStory } from './motion-common.jsx';
import { OPTS } from './JourneyApp.jsx';
// ---------------- B. Framer Motion (package "motion") ----------------
import { motion, AnimatePresence, MotionConfig, useReducedMotion, useScroll, useTransform, animate } from 'motion/react';
const nonce = document.querySelector('meta[name="csp-nonce"]')?.content;
const T = r => (r ? { duration: 0 } : { duration: 0.24, ease: [0.2, 0.7, 0.2, 1] });
function FmStage({ t, i }) {
  const ref = useRef(null); const r = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.35, 1]); const x = useTransform(scrollYProgress, [0, 1], [-12, 0]);
  return <motion.li ref={ref} style={r ? {} : { opacity, x }} className="rounded bg-white p-4 shadow" data-stage>{i + 1}. {t}</motion.li>;
}
export const fmA = {
  Root: ({ children }) => <MotionConfig reducedMotion="user" nonce={nonce}>{children}</MotionConfig>,
  List: ({ children }) => <ol className="m-0 list-none p-0"><AnimatePresence initial mode={OPTS.pop ? 'popLayout' : 'sync'}>{children}</AnimatePresence></ol>,
  Item: function Item({ children, id, ref }) {
    const r = useReducedMotion();
    return <motion.li ref={ref} layout={r ? false : 'position'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={T(r)}>{children}</motion.li>;
  },
  Reveal: function Reveal({ open, id, children }) {
    const r = useReducedMotion();
    return <div id={id}><AnimatePresence initial={false}>{open && <motion.div key="p" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={T(r)} style={{ overflow: 'hidden' }}>{children}</motion.div>}</AnimatePresence></div>;
  },
  Marker: function Marker({ y }) { const r = useReducedMotion();
    return <motion.div aria-hidden="true" className="absolute left-1.5 top-0 h-4 w-4 rounded-full bg-blue-700" initial={false} animate={{ y }} transition={r ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 34 }} />; },
  Progress: function Progress({ fraction }) { const r = useReducedMotion();
    return <PathSvg><motion.path d="M2 6 H298" stroke="#1d4ed8" strokeWidth="6" strokeLinecap="round" fill="none" initial={false} animate={{ pathLength: Math.max(fraction, 0.001) }} transition={T(r)} /></PathSvg>; },
  useStory: () => { const r = useReducedMotion(); return el => { if (!el) return; const secs = [...el.querySelectorAll('[data-sec]')];
    if (r) return cssStory(el);
    animate(secs.flatMap(s => [[s, { backgroundColor: ['rgba(254,243,199,0)', 'rgba(254,243,199,1)'], scale: [1, 1.01] }, { duration: 0.2 }], [s, { backgroundColor: 'rgba(254,243,199,0)', scale: 1 }, { duration: 0.2 }]])); }; },
  Swap: function Swap({ k, children }) { const r = useReducedMotion();
    return <AnimatePresence mode={OPTS.pop ? 'popLayout' : 'wait'} initial={false}><motion.div key={k} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={T(r)}>{children}</motion.div></AnimatePresence>; },
  ScrollStory: ({ stages }) => <section className="mt-6" aria-labelledby="ss"><h2 id="ss" className="text-lg font-semibold">How the process moves</h2>
    <ol className="space-y-24 py-12">{stages.map((t, i) => <FmStage key={t} t={t} i={i} />)}</ol></section>,
};

