// Production-build smoke test: served by `vite preview` with the exact production CSP (constraint C6).
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspViolations.push(e.effectiveDirective));
  });
});

/** Scroll the whole page, so every lazy image, scene and the optional WebGL layer loads (DEC-066). */
async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
}

test('landing page renders under the production CSP with no violations, all the way down', async ({ page }) => {
  const response = await page.goto('/');
  expect(response.headers()['content-security-policy']).toContain("style-src 'self'");
  await expect(page.getByRole('heading', { level: 1 })).toContainText('WE, THE PEOPLE OF INDIA');
  await scrollThrough(page);
  await expect(page.getByTestId('disclaimer')).toContainText('It is not legal advice');
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});

test('start page renders under the production CSP with no violations', async ({ page }) => {
  await page.goto('/start');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Before you start');
  await expect(page.getByTestId('disclaimer')).toContainText('It is not legal advice');
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});

test('no request leaves the app origin (local-only, T-OFF-04 precursor)', async ({ page, baseURL }) => {
  const foreign = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL) && !r.url().startsWith('data:')) foreign.push(r.url());
  });
  await page.goto('/');
  await scrollThrough(page);
  await page.waitForLoadState('networkidle');
  expect(foreign).toEqual([]);
});

test('keyboard: first Tab reaches the skip link, which is visible when focused', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard path is checked on desktop');
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
});

test('no horizontal scroll at the viewport width', async ({ page }) => {
  await page.goto('/');
  await scrollThrough(page);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
