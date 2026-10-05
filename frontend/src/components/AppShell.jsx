import { Link, Outlet, useLocation } from 'react-router';
import { PATH_OVERVIEW, STEP_BY_PATH } from '../flow/state.js';
import { ReducedMotionToggle } from '../motion/index.js';
import DisclaimerStatement from './DisclaimerStatement.jsx';
import FlowProgress from './FlowProgress.jsx';
import PreviewBar from './PreviewBar.jsx';

const CONTAINER = 'mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8';

/**
 * Page frame for every screen. Skip link; preview bar (fixtures only); header; then the flow layout:
 * from lg, the progress rail in a 15rem column beside the content; below lg, the progress path above it.
 * The content column is at most 40rem (about 70 characters). The disclaimer stays in the footer of every
 * page (FR14). The shell stays mounted across flow pages, so the rail moves when the stage changes.
 */
export default function AppShell() {
  const { pathname } = useLocation();
  const step = STEP_BY_PATH[pathname] ?? (PATH_OVERVIEW.has(pathname) ? -1 : undefined);
  const inFlow = step !== undefined;
  return (
    <div className="flex min-h-screen flex-col bg-surface-muted text-ink antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-20 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <PreviewBar />
      <header className="border-b border-border bg-surface">
        <div className={`${CONTAINER} flex flex-wrap items-baseline gap-x-3 gap-y-1 py-4`}>
          <Link to="/" className="flex flex-col text-xl font-semibold tracking-tight text-navy">
            Nyayam
            <span aria-hidden="true" className="mt-0.5 block h-0.5 w-6 rounded-chip bg-saffron" />
          </Link>
          <span className="text-sm text-ink-muted">Legal awareness &amp; action</span>
        </div>
      </header>

      <div
        className={`${CONTAINER} flex-1 py-6 sm:py-8 lg:py-12 ${
          inFlow ? 'lg:grid lg:grid-cols-[15rem_minmax(0,40rem)] lg:gap-16' : ''
        }`}
      >
        {inFlow && (
          <div className="mb-8 lg:sticky lg:top-12 lg:mb-0 lg:self-start">
            <FlowProgress current={step} />
          </div>
        )}
        <main id="main" className="max-w-[40rem]">
          <Outlet />
        </main>
      </div>

      <footer className="border-t border-border bg-surface">
        <div className={`${CONTAINER} max-w-5xl space-y-2 py-5 [&>p]:max-w-[40rem]`}>
          <DisclaimerStatement />
          <ReducedMotionToggle />
        </div>
      </footer>
    </div>
  );
}
