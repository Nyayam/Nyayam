import { Link, Outlet, useLocation } from 'react-router';
import { DISCLAIMER } from '../content/disclaimer.js';
import { STEP_BY_PATH } from '../flow/state.js';
import { ReducedMotionToggle } from '../motion/index.js';
import FlowProgress from './FlowProgress.jsx';
import PreviewBar from './PreviewBar.jsx';

/**
 * Page frame: skip link, preview bar (fixtures only), header with the flow progress, main landmark, and the
 * disclaimer in the footer of every page (FR14). One column, left-aligned, at most 42rem wide.
 */
export default function AppShell() {
  const { pathname } = useLocation();
  const step = STEP_BY_PATH[pathname];
  return (
    <div className="flex min-h-screen flex-col bg-surface-muted text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <PreviewBar />
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-2xl flex-wrap items-baseline gap-x-3 px-4 py-4">
          <Link to="/" className="text-xl font-semibold tracking-tight text-navy">
            Nyayam
          </Link>
          <span className="text-sm text-ink-muted">Legal awareness &amp; action</span>
        </div>
        {step !== undefined && <FlowProgress current={step} />}
      </header>
      <main id="main" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-2xl space-y-2 px-4 py-4">
          <p className="text-sm text-ink-muted" data-testid="disclaimer">
            {DISCLAIMER}
          </p>
          <ReducedMotionToggle />
        </div>
      </footer>
    </div>
  );
}
