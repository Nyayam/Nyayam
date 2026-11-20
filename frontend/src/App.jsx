import { Component, lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router';
import AppShell from './components/AppShell.jsx';
import { BUTTON } from './components/buttonStyles.js';
import FlowProviders, { RequireDisclaimer } from './flow/FlowProviders.jsx';
import ChoosePage from './pages/ChoosePage.jsx';
import ConfirmedPage from './pages/ConfirmedPage.jsx';
import DescribePage from './pages/DescribePage.jsx';
import NotCoveredPage from './pages/NotCoveredPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import StartPage from './pages/StartPage.jsx';
import UnderstandPage from './pages/UnderstandPage.jsx';

// The landing page is a lazy chunk: it is large (images, the Constitution's shape, an optional WebGL scene), and
// the initial-JS budget (DEC-048) covers only what every page needs.
const LandingPage = lazy(() => import('./landing/LandingPage.jsx'));

/**
 * If the landing chunk cannot load or render (a dropped connection, a deploy that replaced the chunk), the first
 * screen still leads into the citizen flow instead of going blank. The flow's own pages are in the main bundle.
 */
class LandingFallback extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-8">
        <h1 className="display text-title text-ink">Nyayam</h1>
        <p className="text-ink-muted">This page could not be loaded. You can still start with your situation.</p>
        <Link to="/start" className={BUTTON.primary}>
          Start with your situation
        </Link>
      </div>
    );
  }
}

/**
 * Route table. The approved landing page is the first screen (DEC-065); its buttons lead to /start. Citizen
 * flow (W03-10): start (first-use disclaimer) → describe → understand / choose → confirmed or not covered. Question screens arrive with W04-10, the journey with W05-08, admin with W06-07.
 * `client` replaces the fixture API client (tests; W04-11 brings the real one).
 */
export default function App({ client }) {
  return (
    <FlowProviders client={client}>
      <Routes>
        <Route element={<AppShell />}>
          <Route
            index
            element={
              <LandingFallback>
                <Suspense fallback={<div className="min-h-screen bg-night" />}>
                  <LandingPage />
                </Suspense>
              </LandingFallback>
            }
          />
          <Route path="start" element={<StartPage />} />
          <Route element={<RequireDisclaimer />}>
            <Route path="describe" element={<DescribePage />} />
            <Route path="understand" element={<UnderstandPage />} />
            <Route path="choose" element={<ChoosePage />} />
            <Route path="not-covered" element={<NotCoveredPage />} />
            <Route path="confirmed" element={<ConfirmedPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </FlowProviders>
  );
}
