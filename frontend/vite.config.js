import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Production Content-Security-Policy (docs/SECURITY_SPECIFICATION.md §8, constraint C6 — must stay unchanged).
// `vite preview` serves the production build with it, so the Playwright smoke test checks the real policy.
// The dev server cannot use it (hot reload injects <style> tags); only built output is CSP-tested.
export const PRODUCTION_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; " +
  "frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: { sourcemap: false },
  preview: {
    headers: {
      'Content-Security-Policy': PRODUCTION_CSP,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.js'],
    include: ['src/**/*.test.{js,jsx}', 'policy/**/*.test.js'],
  },
});
