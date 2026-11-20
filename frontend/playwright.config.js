import { defineConfig, devices } from '@playwright/test';

// Uses the locally installed Google Chrome (channel "chrome"); no browser download is needed.
// E2E_BASE_URL points the suite at an already running deployment (e.g. the Compose proxy on
// http://127.0.0.1:8080) instead of `vite preview`, so the proxy's real headers are tested.
const external = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  reporter: [['list']],
  use: { baseURL: external ?? 'http://127.0.0.1:4173', channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'phone-360', use: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, channel: 'chrome' } },
  ],
  webServer: external ? undefined : {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
