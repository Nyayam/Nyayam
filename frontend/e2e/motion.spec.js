// Motion module in the production build (W02-08): lazy features under the strict CSP, reduced motion,
// and the T-MO-03 skeleton (no looping or over-long animation on the page).
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspViolations.push(e.effectiveDirective));
  });
});

test('Motion features load lazily from the same origin with no CSP violation', async ({ page }) => {
  const chunks = [];
  page.on('response', (r) => {
    if (/\/assets\/features-[\w-]+\.js$/.test(r.url())) chunks.push(r.status());
  });
  await page.goto('/start');
  await page.waitForLoadState('networkidle');
  expect(chunks).toEqual([200]);
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});

test('the device reduced-motion setting is honoured and explained', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/start');
  const toggle = page.getByRole('checkbox', { name: 'Reduce motion' });
  await expect(toggle).toBeChecked();
  await expect(toggle).toBeDisabled();
  await expect(page.getByText('Your device setting already reduces motion.')).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
});

test('the in-app toggle reduces motion and is remembered across reloads', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/start');
  const toggle = page.getByRole('checkbox', { name: 'Reduce motion' });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Reduce motion' })).toBeChecked();
  const box = await page.getByText('Reduce motion').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44); // primary target size (UX C8)
});

test('same visible text with and without reduced motion (T-MO-01 skeleton)', async ({ page }) => {
  const text = async (reducedMotion) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/start');
    return (await page.locator('main').innerText()) + (await page.getByTestId('disclaimer').innerText());
  };
  expect(await text('reduce')).toBe(await text('no-preference'));
});

test('no infinite or over-long animation on the page (T-MO-03 skeleton)', async ({ page }) => {
  await page.goto('/start');
  await page.waitForLoadState('networkidle');
  const offenders = await page.evaluate(() =>
    document.getAnimations().flatMap((a) => {
      const t = a.effect?.getComputedTiming();
      return t && (t.iterations === Infinity || t.duration > 450) ? [String(a.animationName ?? a.id)] : [];
    }),
  );
  expect(offenders).toEqual([]);
});
