import { reduce, PathSvg, cssStory } from './motion-common.jsx';
import { OPTS } from './JourneyApp.jsx';
// ---------------- A. CSS only (no animation library) ----------------
export const cssA = {
  Root: ({ children }) => children,
  List: ({ children }) => <ol className="m-0 list-none p-0">{children}</ol>,
  Item: ({ children }) => <li>{children}</li>,
  Reveal: ({ open, id, children }) => <div id={id} hidden={!open}>{open && <div className="css-reveal">{children}</div>}</div>,
  Marker: ({ y }) => <div aria-hidden="true" className="css-marker absolute left-1.5 top-0 h-4 w-4 rounded-full bg-blue-700" style={{ transform: `translateY(${y}px)` }} />,
  Progress: ({ fraction }) => <PathSvg><path className="css-path" d="M2 6 H298" stroke="#1d4ed8" strokeWidth="6" strokeLinecap="round" fill="none" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - fraction} /></PathSvg>,
  useStory: () => cssStory,
  Swap: ({ children }) => children,
  ScrollStory: ({ stages }) => <section className="mt-6" aria-labelledby="ss"><h2 id="ss" className="text-lg font-semibold">How the process moves</h2>
    <ol className="space-y-24 py-12">{stages.map((t, i) => <li key={t} className="scroll-stage rounded bg-white p-4 shadow" data-stage>{i + 1}. {t}</li>)}</ol></section>,
};

