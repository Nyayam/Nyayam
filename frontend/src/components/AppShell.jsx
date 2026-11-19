import { Link, Outlet, useLocation } from 'react-router';
import { DISCLAIMER } from '../content/disclaimer.js';
import { STEP_BY_PATH } from '../flow/state.js';
import { ReducedMotionToggle } from '../motion/index.js';
import FlowProgress from './FlowProgress.jsx';
import PreviewBar from './PreviewBar.jsx';

/**
 * Page frame: skip link, preview bar (fixtures only), header with the flow progress, main landmark, and the
 * disclaimer in the footer of every page (FR14). One column, left-aligned, at most 42rem wide; the landing page
 * (DEC-065) is full width under a night header.
 */
export default function AppShell() {
  const { pathname } = useLocation();
  const step = STEP_BY_PATH[pathname];
  const landing = pathname === '/'; // the landing page is full width, under a night header (DEC-065)
  return (
    <div className="flex min-h-screen flex-col bg-surface-muted text-ink" data-landing={landing ? '' : undefined}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-10 focus:rounded-control focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <PreviewBar />
      <header
        className={`app-header border-b ${landing ? 'border-night-rule bg-night text-night-text' : 'border-border bg-surface'}`}
      >
        <div className={`mx-auto flex flex-wrap items-baseline gap-x-3 px-4 py-4 ${landing ? 'max-w-[86rem]' : 'max-w-2xl'}`}>
          <Link to="/" className={`display text-2xl ${landing ? 'text-night-text' : 'text-navy'}`}>
            Nyayam
          </Link>
          <span className={`text-sm ${landing ? 'text-night-text-2' : 'text-ink-muted'}`}>Legal awareness &amp; action</span>
        </div>
        {step !== undefined && <FlowProgress current={step} />}
      </header>
      <main id="main" className={landing ? 'flex-1' : 'mx-auto w-full max-w-2xl flex-1 px-4 py-8'}>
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
