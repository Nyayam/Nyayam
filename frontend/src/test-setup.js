import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Vitest globals are off, so React Testing Library needs an explicit cleanup between tests.
afterEach(cleanup);
