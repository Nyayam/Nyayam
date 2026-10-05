import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes } from 'react-router';
import AppShell from './components/AppShell.jsx';
import FlowProviders, { RequireDisclaimer } from './flow/FlowProviders.jsx';
import DescribePage from './pages/DescribePage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import StartPage from './pages/StartPage.jsx';

// Route-level splitting (DEC-048 budget). The welcome and the input load with the app; every later screen is
// its own same-origin chunk, fetched in idle time after the first render so it is ready before it is needed.
// The showroom is review chrome and is only fetched when opened.
const LATER = {
  understand: () => import('./pages/UnderstandPage.jsx'),
  choose: () => import('./pages/ChoosePage.jsx'),
  notCovered: () => import('./pages/NotCoveredPage.jsx'),
  confirmed: () => import('./pages/ConfirmedPage.jsx'),
  previewEnd: () => import('./pages/PreviewEndPage.jsx'),
};
const UnderstandPage = lazy(LATER.understand);
const ChoosePage = lazy(LATER.choose);
const NotCoveredPage = lazy(LATER.notCovered);
const ConfirmedPage = lazy(LATER.confirmed);
const PreviewEndPage = lazy(LATER.previewEnd);
const ReviewPage = lazy(() => import('./pages/ReviewPage.jsx'));

function usePrefetchLaterScreens() {
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((callback) => window.setTimeout(callback, 200));
    idle(() => Object.values(LATER).forEach((load) => load()));
  }, []);
}

/**
 * Route table. Citizen flow (W03-10): start (first-use disclaimer) → describe → understand / choose →
 * confirmed or not covered. Question screens arrive with W04-10, the journey with W05-08, admin with W06-07.
 * `client` replaces the fixture API client (tests; W04-11 brings the real one).
 */
export default function App({ client }) {
  usePrefetchLaterScreens();
  return (
    <FlowProviders client={client}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<StartPage />} />
          <Route element={<RequireDisclaimer />}>
            <Route path="describe" element={<DescribePage />} />
            <Route path="understand" element={<UnderstandPage />} />
            <Route path="choose" element={<ChoosePage />} />
            <Route path="not-covered" element={<NotCoveredPage />} />
            <Route path="confirmed" element={<ConfirmedPage />} />
          </Route>
          {/* Review aids for the visual-approval prototype (fixtures only; removed or gated in W04-11). */}
          <Route
            path="review"
            element={<ReviewPage />}
          />
          <Route path="preview/next" element={<PreviewEndPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </FlowProviders>
  );
}
