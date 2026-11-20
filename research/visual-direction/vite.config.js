import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// The research lab is held to the production Content-Security-Policy (SECURITY_SPECIFICATION §8, constraint C6;
// ADR-0013 requirement 6), copied verbatim from frontend/vite.config.js. `vite preview` serves the build with it,
// and the Playwright suite fails on any violation or any request to another origin.
export const PRODUCTION_CSP =
  "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; " +
  "frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The lab's home page is the product's landing page itself (frontend/src/landing; DEC-065), not a copy. Its files
  // import react, react-router and ogl by name, and the nearest node_modules to them is the product's; dedupe makes
  // them use the lab's single copies (two Reacts break hooks). The dev server may read the product's source.
  resolve: { dedupe: ['react', 'react-dom', 'react-router', 'ogl', 'motion'] },
  server: { fs: { allow: ['.', '../../frontend/src'] } },
  build: {
    sourcemap: false,
    manifest: true,
    chunkSizeWarningLimit: 2000,
  },
  preview: {
    headers: {
      'Content-Security-Policy': PRODUCTION_CSP,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    },
  },
});
