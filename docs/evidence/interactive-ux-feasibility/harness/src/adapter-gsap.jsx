import { Component, Children, useRef, createRef } from 'react';
import { reduce, PathSvg, cssStory } from './motion-common.jsx';
import { OPTS } from './JourneyApp.jsx';
// ---------------- C. GSAP (+ ScrollTrigger, Flip, useGSAP) ----------------
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);
const d = x => (reduce() ? 0 : x);
class GsapList extends Component { // Flip needs the "before" state -> getSnapshotBeforeUpdate
  ref = createRef();
  keys = p => Children.toArray(p.children).map(c => c.key).join('|');
  componentDidMount() { this.enter = gsap.from(this.ref.current.children, { opacity: 0, y: 8, stagger: d(0.04), duration: d(0.24) }); }
  getSnapshotBeforeUpdate(prev) {
    this.enter?.progress(1); // FIX: never leave the entrance tween half-finished (it left step 1 at opacity 0)
    return this.keys(prev) !== this.keys(this.props) ? Flip.getState(this.ref.current.children) : null; // FIX: only when steps change
  }
  componentDidUpdate(_, __, state) { if (state) Flip.from(state, { duration: d(0.24), ease: 'power3.out', onEnter: els => gsap.fromTo(els, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: d(0.24) }) }); }
  render() { return <ol ref={this.ref} className="m-0 list-none p-0">{this.props.children}</ol>; }
}
function GsapPanel({ children }) { const ref = useRef(null);
  useGSAP(() => { gsap.from(ref.current, { height: 0, opacity: 0, duration: d(0.24), ease: 'power3.out', clearProps: 'height' }); }, { scope: ref });
  return <div ref={ref} style={{ overflow: 'hidden' }}>{children}</div>; }
export const gsapA = {
  Root: ({ children }) => children,
  List: GsapList,
  Item: ({ children, id }) => <li data-flip-id={id}>{children}</li>,
  Reveal: ({ open, id, children }) => <div id={id}>{open && <GsapPanel>{children}</GsapPanel>}</div>,
  Marker: function Marker({ y }) { const ref = useRef(null);
    useGSAP(() => { gsap.to(ref.current, { y, duration: d(0.3), ease: 'power3.out' }); }, { dependencies: [y] });
    return <div ref={ref} aria-hidden="true" className="absolute left-1.5 top-0 h-4 w-4 rounded-full bg-blue-700" />; },
  Progress: function Progress({ fraction }) { const ref = useRef(null);
    useGSAP(() => { gsap.to(ref.current, { strokeDashoffset: 1 - fraction, duration: d(0.24) }); }, { dependencies: [fraction] });
    return <PathSvg><path ref={ref} d="M2 6 H298" stroke="#1d4ed8" strokeWidth="6" strokeLinecap="round" fill="none" pathLength="1" strokeDasharray="1" strokeDashoffset="1" /></PathSvg>; },
  useStory: () => el => { if (!el) return; const secs = el.querySelectorAll('[data-sec]'); if (reduce()) return cssStory(el);
    gsap.timeline().to(secs, { backgroundColor: 'rgba(254,243,199,1)', scale: 1.01, duration: 0.2, stagger: 0.4 })
      .to(secs, { backgroundColor: 'rgba(254,243,199,0)', scale: 1, duration: 0.3 }, '-=0.1'); },
  Swap: function Swap({ k, children }) { const ref = useRef(null);
    useGSAP(() => { gsap.from(ref.current, { opacity: 0, x: 12, duration: d(0.24) }); }, { dependencies: [k] });
    return <div ref={ref}>{children}</div>; },
  ScrollStory: function ScrollStory({ stages }) { const ref = useRef(null);
    useGSAP(() => { if (reduce()) return; ref.current.querySelectorAll('[data-stage]').forEach(el =>
      gsap.fromTo(el, { opacity: 0.35, x: -12 }, { opacity: 1, x: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top 90%', end: 'center 55%', scrub: true } })); }, { scope: ref, dependencies: [stages.join('|')] });
    return <section ref={ref} className="mt-6" aria-labelledby="ss"><h2 id="ss" className="text-lg font-semibold">How the process moves</h2>
      <ol className="space-y-24 py-12">{stages.map((t, i) => <li key={t} className="rounded bg-white p-4 shadow" data-stage>{i + 1}. {t}</li>)}</ol></section>; },
};
