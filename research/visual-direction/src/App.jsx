import { Suspense, lazy, useMemo } from 'react';
import { MotionConfig } from 'motion/react';
import { CONCEPTS, byPath } from './lab/concepts.js';
import { MotionContext, useMotionState } from './lab/motion.js';
import { useHashRoute } from './lab/router.js';
import { ConceptFrame, LabBar } from './lab/Shell.jsx';
import { isProductPath } from './nyayam/paths.js';
import Showroom from './showroom/Showroom.jsx';

const TechLab = lazy(() => import('./concepts/techlab/TechLab.jsx'));
// The Nyayam prototype: the concepts working as one product, organised around legal objects (#/, #/constitution/19).
const Product = lazy(() => import('./nyayam/Product.jsx'));
// The comprehension study (#/study): its console and plain-text pages, and the task bar shown over every page while a
// session is active. Loaded only when used.
const Study = lazy(() => import('./study/Study.jsx'));
const TaskBar = lazy(() => import('./study/TaskBar.jsx'));
const studyActive = () => {
  try {
    return Boolean(window.localStorage.getItem('nyayam-study.active'));
  } catch {
    return false;
  }
};

// Each concept is its own chunk: three.js loads only with the Atlas, GSAP only with the concepts that use it.
const LAZY = Object.fromEntries(CONCEPTS.map((c) => [c.id, lazy(c.load)]));

// The visual-first redesign (LAB_REDESIGN_PLAN.md): one question and one picture per screen, without the concept
// frame's six paragraphs. Each visual is its own chunk; anime.js loads only with them.
const VISUALS = {
  '/unfold': lazy(() => import('./visuals/unfold/Unfold.jsx')),
  // The Constitution in pictures: #/see (every Article) and #/see/21 (one Article, drawn).
  '/see': lazy(() => import('./visuals/pictures/Pictures.jsx')),
};
const visualOf = (path) => VISUALS[path] ?? (path.startsWith('/see/') ? VISUALS['/see'] : null);

function Loading() {
  return <p className="mx-auto max-w-[96rem] px-4 py-24 text-ink-2 sm:px-6">Loading the concept…</p>;
}

export default function App() {
  const motion = useMotionState();
  const path = useHashRoute();
  const concept = byPath(path);
  const Concept = useMemo(() => (concept ? LAZY[concept.id] : null), [concept]);
  const Visual = visualOf(path);
  const lab = path === '/lab' || path === '/atlas-lab' || Boolean(concept) || Boolean(Visual);

  return (
    <MotionContext.Provider value={motion}>
      <MotionConfig reducedMotion={motion.reduced ? 'always' : 'never'}>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:bg-paper focus:px-4 focus:py-2">
          Skip to content
        </a>
        {path.startsWith('/study') ? (
          <Suspense fallback={<Loading />}>
            <Study path={path} />
          </Suspense>
        ) : !lab || isProductPath(path) ? (
          <Suspense fallback={<Loading />}>
            <Product path={path} />
          </Suspense>
        ) : (
          <>
        <LabBar path={path} />
        <main id="main" tabIndex={-1} className="outline-none">
          {path === '/atlas-lab' ? (
            <Suspense fallback={<Loading />}>
              <TechLab />
            </Suspense>
          ) : Visual ? (
            <Suspense fallback={<Loading />}>
              <Visual />
            </Suspense>
          ) : concept ? (
            <ConceptFrame concept={concept}>
              <Suspense fallback={<Loading />}>
                <Concept />
              </Suspense>
            </ConceptFrame>
          ) : (
            <Showroom />
          )}
        </main>
          </>
        )}
        {studyActive() && path !== '/study' && (
          <Suspense fallback={null}>
            <TaskBar path={path} />
          </Suspense>
        )}
      </MotionConfig>
    </MotionContext.Provider>
  );
}
