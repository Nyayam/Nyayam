import { Link, Outlet } from 'react-router';
import { DISCLAIMER } from '../content/disclaimer.js';
import { ReducedMotionToggle } from '../motion/index.js';

/** Page frame: skip link, header, main landmark, and the disclaimer on every page (FR14). */
export default function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          <Link to="/" className="text-lg font-bold text-navy">
            KanoonSetu
          </Link>
          <span className="text-sm text-slate-600">Legal awareness &amp; action</span>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto max-w-3xl px-4 py-3">
          <p className="text-sm text-slate-700" data-testid="disclaimer">
            {DISCLAIMER}
          </p>
          <ReducedMotionToggle />
        </div>
      </footer>
    </div>
  );
}
