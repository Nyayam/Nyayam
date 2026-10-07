// Nyayam, the prototype product: one experience organised around legal objects, not a list of demos. Its own frame
// (no concept list): the mark, one field to ask or find, and Explore. The research concepts live under #/lab.
// Concept — not approved; research data; explanations are drafts, not reviewed, not legal advice.
import { Suspense, lazy, useEffect } from 'react';
import { Stamp } from '../lab/Shell.jsx';
import { useMotionPreference } from '../lab/motion.js';
import AskField from './AskField.jsx';
import Home from './home/Home.jsx';

const ArticlePage = lazy(() => import('./Article.jsx'));
const ConstitutionIndex = lazy(() => import('./Index.jsx'));
const Results = lazy(() => import('./Results.jsx'));
const Atlas = lazy(() => import('./Embedded.jsx').then((m) => ({ default: m.Atlas })));
const Rules = lazy(() => import('./Embedded.jsx').then((m) => ({ default: m.Rules })));
const Situation = lazy(() => import('./Embedded.jsx').then((m) => ({ default: m.Situation })));

function Mark() {
  return (
    <a href="#/" className="product-mark" aria-label="Nyayam, home">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-7">
        <path d="M8 3H4v18h4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="square" />
        <circle cx="15" cy="12" r="4.2" className="fill-stamp" />
      </svg>
      <span className="display text-[1.5rem] leading-none">Nyayam</span>
    </a>
  );
}

function MotionSetting() {
  const { system, toggle, setToggle } = useMotionPreference();
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2">
      <input type="checkbox" className="size-4 accent-ink" checked={system || toggle} disabled={system} onChange={(e) => setToggle(e.target.checked)} />
      Reduce motion
    </label>
  );
}

function Route({ path }) {
  if (path === '/') return <Home />;
  if (path === '/ask') return <Results />;
  if (path === '/constitution') return <ConstitutionIndex />;
  if (path === '/constitution/atlas') return <Atlas />;
  const atlas = path.match(/^\/constitution\/([^/]+)\/atlas$/);
  if (atlas) return <Atlas n={decodeURIComponent(atlas[1])} />;
  const art = path.match(/^\/constitution\/([^/]+)$/);
  if (art) return <ArticlePage key={art[1]} n={decodeURIComponent(art[1])} />;
  if (path === '/situations/defective-product') return <Situation />;
  if (path === '/rules/e-commerce') return <Rules />;
  return (
    <div className="page">
      <h1 className="display-tight text-hero">Nothing here</h1>
      <p className="mt-3 text-lg">
        This address is not part of the prototype. <a href="#/" className="text-link">Start again</a>
      </p>
    </div>
  );
}

export default function Product({ path }) {
  useEffect(() => {
    if (path === '/') document.title = 'Nyayam — understand the law (concept)';
  }, [path]);
  // The home page tells a story on its own dark ground first, so the frame around it goes dark too.
  const home = path === '/';
  return (
    <div className={home ? 'product is-home' : 'product'}>
      <div className="product-status">
        <div className="page page-tight flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
          <Stamp tone={home ? 'dark' : 'light'} />
          <p className="text-[0.8125rem] text-ink-2">
            <span className="max-sm:hidden">Research prototype on fixture data. </span>Nyayam’s explanations are drafts, not reviewed, and not legal advice.
          </p>
        </div>
      </div>
      <header className="product-header">
        <div className="page page-tight flex flex-wrap items-center gap-x-6 gap-y-2 py-2">
          <Mark />
          <div className="order-3 w-full sm:order-none sm:w-auto sm:min-w-[20rem] sm:flex-1 lg:max-w-[30rem]">
            {!home && <AskField size="small" id="header-ask" />}
          </div>
          <nav aria-label="Explore" className="ms-auto flex items-center gap-1 text-[0.9375rem]">
            <a href="#/constitution" className="nav-link" aria-current={path.startsWith('/constitution') ? 'page' : undefined}>
              The Constitution
            </a>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<p className="page py-16 text-ink-2">Loading…</p>}>
          <Route path={path} />
        </Suspense>
      </main>
      <footer className="product-footer">
        <div className="page page-tight flex flex-wrap items-center justify-between gap-4 py-6 text-[0.875rem]">
          <p className="max-w-2xl text-ink-2 text-pretty">
            Nyayam research prototype, internal and not approved. The law’s words are verbatim from the sources each page names; everything in Nyayam’s own voice is marked as a draft.
          </p>
          <div className="flex flex-wrap items-center gap-x-5">
            <MotionSetting />
            <a href="#/lab" className="text-link">
              The research lab behind it
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
