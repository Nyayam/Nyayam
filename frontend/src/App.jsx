import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import AppShell from './components/AppShell.jsx';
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
              <Suspense fallback={<div className="min-h-screen bg-night" />}>
                <LandingPage />
              </Suspense>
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
