import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ROUTES = ['/', '/plain-sight', '/situation-map', '/route', '/clock', '/layers', '/atlas'];

/** Collect CSP violations, console errors and any request that leaves the origin. */
async function watch(page) {
  const problems = [];
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
  });
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith('http://127.0.0.1:4380') && !url.startsWith('data:') && !url.startsWith('blob:')) problems.push(`external request: ${url}`);
  });
  return problems;
}

async function axe(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
    return r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target})`);
  });
}

for (const route of ROUTES) {
  test(`${route}: loads under the production CSP, no errors, no other origin, axe clean`, async ({ page }) => {
    const problems = await watch(page);
    await page.goto(`/#${route}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(route === '/atlas' ? 2500 : 800);
    await expect(page.getByText('Concept — not approved').first()).toBeVisible();
    expect(problems).toEqual([]);
    expect(await axe(page)).toEqual([]);
  });
}

test('every page carries the status stamp and has one h1', async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(`/#${route}`);
    await page.waitForTimeout(400);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.getByText('Concept — not approved').count()).toBeGreaterThan(0);
  }
});

test('no horizontal overflow at 1440, 1024, 768, 375, 360 and 320 px', async ({ page }) => {
  const bad = [];
  for (const width of [1440, 1024, 768, 375, 360, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ROUTES) {
      await page.goto(`/#${route}`);
      await page.waitForTimeout(route === '/atlas' ? 1500 : 400);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (overflow > 0) bad.push(`${route} @${width}: ${overflow}px`);
    }
  }
  expect(bad).toEqual([]);
});

test('Plain Sight: unfolding keeps every word', async ({ page }) => {
  await page.goto('/#/plain-sight');
  await expect(page.getByText('(7) “consumer” means any person who—')).toBeVisible();
  const words = async () => (await page.locator('section[aria-label^="Section 2(7)"] [data-flip-id]').allTextContents()).sort().join(' ');
  const before = await words();
  await page.getByText('Unfolded', { exact: true }).click();
  await page.waitForTimeout(1200);
  expect(await words()).toBe(before);
});

test('Route: answers produce the written route with its citations', async ({ page }) => {
  await page.goto('/#/route');
  await page.locator('input[inputmode=numeric]').fill('4500000');
  await page.getByText('Where the problem arose, wholly or in part').check();
  await page.getByText('More than two years ago').check();
  const route = page.locator('[aria-live="polite"]').last();
  await expect(route).toContainText('the District Commission');
  await expect(route).toContainText('Jurisdiction Rules 2021, r. 3');
  await expect(route).toContainText('CPA 2019, s. 34(2)(c)');
  await expect(route).toContainText('CPA 2019, s. 69(2)');
});

test('Complaint Clock: the list equivalent contains every event, and the day can be set from the keyboard', async ({ page }) => {
  await page.goto('/#/clock');
  const slider = page.getByLabel('Move through the days');
  await slider.focus();
  for (let i = 0; i < 25; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('heading', { name: 'On day 25' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'The whole procedure, in order' })).toBeVisible();
  expect(await page.locator('section ol li').count()).toBeGreaterThanOrEqual(8);
});

test('Layers: the text in force changes with the date', async ({ page }) => {
  await page.goto('/#/layers');
  const reading = page.locator('section').filter({ hasText: 'The instruments in this stack' });
  await page.getByRole('button', { name: /Act in force/ }).click();
  await expect(reading).toContainText('does not exceed one crore rupees');
  await page.getByRole('button', { name: /2021 Rules/ }).click();
  await expect(reading).toContainText('does not exceed fifty lakh rupees');
});

test('Atlas: the outline lists every Article, and selecting one shows its text', async ({ page }) => {
  await page.goto('/#/atlas');
  await page.getByText('Outline', { exact: true }).click();
  await expect(page.getByRole('navigation', { name: 'Outline of the Constitution' }).locator('summary')).toHaveCount(26);
  // Part III opens by itself: it holds the selected Article.
  await page.getByRole('button', { name: /^22 Protection against arrest/ }).click();
  await expect(page.getByRole('heading', { name: 'Article 22' })).toBeVisible();
  await expect(page.getByLabel('Text of Article 22')).toContainText('within a period of twenty-four hours');
});

test('Atlas falls back to Canvas 2D when the GPU module cannot load', async ({ page }) => {
  await page.route(/three\.webgpu.*\.js$/, (r) => r.abort());
  await page.goto('/#/atlas');
  await expect(page.getByText('Drawn with Canvas 2D, on demand')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/The GPU renderer could not start/)).toBeVisible();
});

test('reduced motion: the device setting is honoured and timed motion is switched off', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/clock');
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  await expect(page.getByRole('button', { name: /Play the procedure/ })).toBeDisabled();
  await page.goto('/#/atlas');
  await page.getByText('Renderer research').click();
  await expect(page.getByRole('button', { name: /Measure a 3-second camera sweep/ })).toBeDisabled();
  await context.close();
});

test('touch targets: no interactive control is smaller than 24 px', async ({ page }) => {
  const small = [];
  for (const route of ROUTES) {
    await page.goto(`/#${route}`);
    await page.waitForTimeout(route === '/atlas' ? 1500 : 400);
    const found = await page.evaluate(() =>
      [...document.querySelectorAll('a[href], button, input, select, summary, label:has(input)')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          if (r.width === 0 || r.height === 0 || s.visibility === 'hidden' || el.closest('[aria-hidden="true"]')) return false;
          if (el.matches('input') && el.closest('label')) return false; // the label is the target
          if (el.matches('input.sr-only, .sr-only')) return false;
          return r.height < 24 || r.width < 24;
        })
        .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}"`),
    );
    for (const f of found) small.push(`${route}: ${f}`);
  }
  expect(small).toEqual([]);
});
