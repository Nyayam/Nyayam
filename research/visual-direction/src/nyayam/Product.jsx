// Nyayam, the prototype product: one experience organised around legal objects, not a list of demos. Its own frame
// (no concept list): the mark, one field to ask or find, and Explore. The research concepts live under #/lab.
// Concept — not approved; research data; explanations are drafts, not reviewed, not legal advice.
import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Stamp } from '../lab/Shell.jsx';
import { useMotionPreference } from '../lab/motion.js';
import { useHashQuery } from '../lab/router.js';
import AskField from './AskField.jsx';

// The home page is Nyayam's one landing page, the product's own (Landing.jsx).
const Landing = lazy(() => import('./Landing.jsx'));
const ArticlePage = lazy(() => import('./Article.jsx'));
const ConstitutionIndex = lazy(() => import('./Index.jsx'));
const Door = lazy(() => import('./Door.jsx'));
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

/** The landing page's "Start with your situation" leads into the product's flow (/start). That flow is the product
 *  app's; in the lab, the same buttons open the prototype's consumer situation, its nearest page. */
function ToSituation() {
  useEffect(() => window.location.replace('#/situations/defective-product'), []);
  return null;
}

function Route({ path, query }) {
  if (path === '/') return <Landing />;
  if (path === '/start') return <ToSituation />;
  if (path === '/ask') return <Results key={query} />;
  if (path === '/understand') return <Door />;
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

/** The frame of every product page. On a phone it is one line of status and one bar, so the law comes first: the
 *  Find field opens from a button instead of taking a row of its own. */
function ProductFrame({ path }) {
  const [find, setFind] = useState(false);
  const input = useRef(null);
  useEffect(() => setFind(false), [path]);
  useEffect(() => {
    if (find) input.current?.focus();
  }, [find]);
  return (
    <>
      <div className="product-status">
        <div className="page page-tight flex items-center gap-x-3 py-1.5">
          <Stamp tone="light" />
          <p className="text-[0.8125rem] text-ink-2">
            <span className="max-sm:hidden">Research prototype on fixture data. Nyayam’s explanations are drafts, not reviewed, and not legal advice.</span>
            <span className="sm:hidden">Drafts. Not legal advice.</span>
          </p>
        </div>
      </div>
      <header className="product-header">
        <div className="page page-tight product-bar">
          <Mark />
          <div id="product-find" className="product-find" data-open={find ? '' : undefined}>
            <AskField size="small" id="header-ask" inputRef={input} onGo={() => setFind(false)} />
          </div>
          <nav aria-label="Explore" className="ms-auto flex items-center gap-1 text-[0.9375rem]">
            <button type="button" className="find-toggle" aria-expanded={find} aria-controls="product-find" onClick={() => setFind((v) => !v)}>
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M13 13l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
              Find
            </button>
            <a href="#/constitution" className="nav-link" aria-current={path.startsWith('/constitution') ? 'page' : undefined}>
              The Constitution
            </a>
          </nav>
        </div>
      </header>
    </>
  );
}

export default function Product({ path }) {
  const query = useHashQuery();
  useEffect(() => {
    if (path === '/') document.title = 'Nyayam — understand the law (concept)';
  }, [path]);
  // The home page tells a story on its own dark ground first, so the frame around it goes dark too.
  const home = path === '/';
  return (
    <div className={home ? 'product is-home' : 'product'}>
      {home ? (
        <>
          {/* The home page's frame, unchanged (the approved homepage is locked). */}
          <div className="product-status">
            <div className="page page-tight flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5">
              <Stamp tone="dark" />
              <p className="text-[0.8125rem] text-ink-2">
                <span className="max-sm:hidden">Research prototype on fixture data. </span>Nyayam’s explanations are drafts, not reviewed, and not legal advice.
              </p>
            </div>
          </div>
          <header className="product-header">
            <div className="page page-tight flex flex-wrap items-center gap-x-6 gap-y-2 py-2">
              <Mark />
              <div className="order-3 w-full sm:order-none sm:w-auto sm:min-w-[20rem] sm:flex-1 lg:max-w-[30rem]" />
              <nav aria-label="Explore" className="ms-auto flex items-center gap-1 text-[0.9375rem]">
                {/* The landing page is the product's and links no research page, so the way in is named here. */}
                <a href="#/understand" className="nav-link">
                  Understand the law
                </a>
                <a href="#/constitution" className="nav-link">
                  The Constitution
                </a>
              </nav>
            </div>
          </header>
        </>
      ) : (
        <ProductFrame path={path} />
      )}
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<p className="page py-16 text-ink-2">Loading…</p>}>
          <Route path={path} query={query} />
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
