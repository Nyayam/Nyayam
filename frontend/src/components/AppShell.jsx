import { Suspense } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { STEP_BY_PATH } from '../flow/state.js';
import { ReducedMotionToggle } from '../motion/index.js';
import DisclaimerStatement from './DisclaimerStatement.jsx';
import PreviewBar from './PreviewBar.jsx';
import { ThreadMark } from './SituationIcon.jsx';
import ThreadProgress from './ThreadProgress.jsx';
import { CONTAINER } from './styles.js';

/**
 * Page frame for every screen: skip link, preview bar (fixtures only), header with the brand and, inside
 * the flow, the journey thread; the page itself; a quiet footer with the approved disclaimer (FR14) and the
 * reduce-motion switch. Pages own their composition and width (some have full-width moments). The shell
 * stays mounted across pages, so the thread moves when the stage changes.
 */
export default function AppShell() {
  const { pathname } = useLocation();
  const step = STEP_BY_PATH[pathname];
  const night = pathname === '/';
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-20 focus:rounded-chip focus:bg-surface focus:px-4 focus:py-2 focus:shadow-lift"
      >
        Skip to content
      </a>
      <PreviewBar />
      <header className={night ? 'bg-night' : 'bg-canvas'}>
        <div className={`${CONTAINER} flex flex-wrap items-center justify-between gap-x-10 gap-y-4 py-4 md:py-5`}>
          <Link
            to="/"
            className={`-ms-1 flex min-h-target items-center gap-2.5 rounded-chip px-1 font-display text-[1.375rem] font-semibold tracking-tight ${
              night ? 'text-on-night focus-visible:outline-focus-on-night' : 'text-navy'
            }`}
          >
            <ThreadMark onNight={night} />
            Nyayam
          </Link>
          {step !== undefined && <ThreadProgress current={step} />}
        </div>
      </header>

      <main id="main" className={`flex-1 ${night ? '' : 'pb-16 lg:pb-24'}`}>
        {/* Later screens are lazy chunks, prefetched in idle time; nothing shows while one loads. */}
        <Suspense fallback={null}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="border-t border-line">
        <div className={`${CONTAINER} grid gap-4 py-8 lg:grid-cols-[minmax(0,40rem)_auto] lg:justify-between lg:gap-10`}>
          <div className="space-y-3">
            <p className="flex items-center gap-2 font-display text-section font-semibold text-navy">
              <ThreadMark className="size-5" />
              Nyayam
            </p>
            <DisclaimerStatement />
          </div>
          <ReducedMotionToggle />
        </div>
      </footer>
    </div>
  );
}
