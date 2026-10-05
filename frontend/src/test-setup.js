import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Vitest globals are off, so React Testing Library needs an explicit cleanup between tests.
afterEach(cleanup);

// Later screens are lazy chunks (src/App.jsx) that the app prefetches in idle time. Load them here once, as
// the browser would have, so a test that navigates sees the next screen without waiting on a dynamic import.
// DOM tests only: the node-environment policy tests stay light (cold-start limit, see repo-policy.test.js).
if (typeof window !== 'undefined') {
  await Promise.all([
    import('./pages/UnderstandPage.jsx'),
    import('./pages/ChoosePage.jsx'),
    import('./pages/NotCoveredPage.jsx'),
    import('./pages/ConfirmedPage.jsx'),
    import('./pages/PreviewEndPage.jsx'),
    import('./pages/ReviewPage.jsx'),
  ]);
}
