import { defineConfig, devices } from '@playwright/test';

// The research lab's checks, against the production build served with the production CSP (vite.config.js).
// Uses the locally installed Google Chrome (channel "chrome"); no browser download.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:4380', channel: 'chrome', launchOptions: { args: ['--enable-unsafe-webgpu'] } },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: 'chrome', launchOptions: { args: ['--enable-unsafe-webgpu'] } } },
    { name: 'phone-360', use: { viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, channel: 'chrome' } },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://127.0.0.1:4380',
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
