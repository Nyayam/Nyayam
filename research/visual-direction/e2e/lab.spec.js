import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ROUTES = ['/', '/plain-sight', '/situation-map', '/route', '/clock', '/layers', '/atlas', '/relief', '/atlas-lab'];
const SETTLE = { '/atlas': 2500, '/relief': 2500, '/layers': 2500 };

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
    await page.waitForTimeout(SETTLE[route] ?? 800);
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
      await page.waitForTimeout(SETTLE[route] ? 1800 : 400);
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

// ---------- Layers: temporal legal strata ----------

const strataStage = (page) => page.locator('[aria-roledescription="legal strata"]');
const question = (page) => page.getByRole('heading', { name: /^Which version applies on/ });
const summary = (page) => page.locator('[data-summary]:visible');
const keyDate = (page, re) => page.getByRole('navigation', { name: 'Key dates' }).getByRole('button', { name: re });
const card = (page) => page.locator('article[aria-labelledby="core-title"]').first();

test('Layers: the date plane decides what is in force; a key date moves it through the strata', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await expect(question(page)).toContainText('5 October 2026');
  await expect(summary(page)).toContainText('18 of these 25 provisions are in force');
  await expect(summary(page)).toContainText('G.S.R. 789(E) is made: from 1 January 2027 it substitutes 10 of them, inserts 7 new provisions');
  await keyDate(page, /^1 January 2027/).click();
  await expect(question(page)).toContainText('1 January 2027');
  await expect(summary(page)).toContainText('25 of these 25 provisions are in force; 11 of them as substituted');
  await expect.poll(() => page.evaluate(() => Math.abs(window.__strata.t - Date.UTC(2027, 0, 1)) < 86400000)).toBe(true);
});

test('Layers: a provision opens as a core — every version verbatim, and what changed', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(7)' }).click();
  await expect(card(page).getByRole('heading', { name: 'r. 4(7)' })).toBeVisible();
  await expect(card(page)).toContainText('On 5 October 2026: in force as made in 2020.');
  await expect(card(page).locator('del').first()).toHaveText(/endeavour on a best effort basis to/);
  await card(page).getByRole('button', { name: 'As printed' }).first().click();
  await expect(card(page)).toContainText('(7) Every e-commerce entity shall become a partner in the convergence process of the National Consumer Helpline of the Central Government.');
  expect(await page.evaluate(() => window.__strata.focus.inspected?.id)).toBe('r4.7');
});

test('Layers: search finds a duty in the strata, moves the date to when it applies and opens it', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  const q = page.getByRole('combobox', { name: /Find a provision/ });
  await q.fill('dark patterns');
  await expect(page.getByRole('option').first()).toContainText('r. 4(15)');
  await q.press('Enter');
  await expect(card(page).getByRole('heading', { name: 'r. 4(15)' })).toBeVisible();
  await expect(question(page)).toContainText('1 January 2027');
  await expect(card(page).locator('mark').first()).toHaveText(/dark patterns/i);
  await q.fill('Article 21');
  await expect(page.getByRole('link', { name: /Constitution in Relief/ }).last()).toHaveAttribute('href', '#/relief?q=Article%2021');
});

test('Layers: the Rules stand in front of the Act and displace its figure', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await page.locator('label:visible', { hasText: 'Value limits' }).click();
  await expect(summary(page)).toContainText('does not exceed fifty lakh rupees. The Act still prints one crore.');
  await keyDate(page, /Sections 34, 47, 58 in force/).click();
  await expect(summary(page)).toContainText('The Act’s own figures apply');
});

test('Layers: operable from the keyboard — provisions, reading, dates, and the date slider', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await strataStage(page).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(card(page).getByRole('heading', { name: 'r. 3(1)(j)' })).toBeFocused();
  await page.keyboard.press('Escape');
  await strataStage(page).focus();
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowUp');
  await expect(question(page)).toContainText('1 January 2027');
  const slider = strataStage(page).getByRole('slider');
  await slider.focus();
  await page.keyboard.press('PageDown');
  await expect(slider).toHaveAttribute('aria-valuetext', '1 January 2026');
});

test('Layers falls back to the elevation without WebGL, and when the 3D module cannot load', async ({ page, context }) => {
  await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : get.call(this, type, ...rest);
    };
  });
  await page.goto('/#/layers');
  await expect(page.getByText(/could not start 3D graphics/)).toBeVisible();
  await expect(page.getByRole('img', { name: 'Front elevation of the strata' })).toBeVisible();
  const other = await context.browser().newPage();
  await other.route(/StrataScene.*\.js$/, (r) => r.abort());
  await other.goto('/#/layers');
  await expect(other.getByText(/The 3D module could not be loaded/)).toBeVisible();
  await other.close();
});

test('Layers under reduced motion: no deposition, no easing; the date jumps straight there', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  expect(await page.evaluate(() => window.__strata.reduced && !window.__strata.deposit)).toBe(true);
  await keyDate(page, /^1 January 2027/).click();
  expect(await page.evaluate(() => Math.abs(window.__strata.t - Date.UTC(2027, 0, 1)) < 86400000)).toBe(true);
  await context.close();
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
    await page.waitForTimeout(SETTLE[route] ? 1800 : 400);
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

// ---------- Atlas II: the Constitution in Relief ----------

const panel = (page) => page.getByRole('complementary', { name: 'Reading panel' });
const space = (page) => page.locator('[aria-roledescription="Constitution space"]');
/** The space's targets for each Article (research hook), as { n: lift }. */
const lifts = (page) => page.evaluate(() => Object.fromEntries(window.__relief.inst.filter((i) => i.tlift > 0).map((i) => [i.a.n, i.tlift])));

test('Relief: selecting an Article raises it and every Article it mentions or is mentioned by; the panel quotes it', async ({ page }) => {
  await page.goto('/#/relief');
  await page.waitForFunction(() => window.__relief);
  await panel(page).getByRole('button', { name: /^Article 32 Remedies/ }).click();
  await expect(space(page).getByRole('button', { name: 'Connections', exact: true })).toHaveAttribute('aria-pressed', 'true', { timeout: 5000 });
  const l = await lifts(page);
  expect(l['32']).toBe(9);
  for (const n of ['32A', '35', '139', '226']) expect(l[n]).toBe(5.6);
  await expect(panel(page).getByRole('heading', { name: 'Article 32', exact: true })).toBeVisible();
  await expect(panel(page)).toContainText('The right to move the Supreme Court by appropriate proceedings');
  await expect(panel(page).locator('#relief-connects li')).toHaveCount(4);
  await expect(panel(page)).toContainText('Not written.');
});

test('Relief: the space is operable from the keyboard', async ({ page }) => {
  await page.goto('/#/relief');
  await page.waitForFunction(() => window.__relief);
  const where = page.getByRole('navigation', { name: 'Where you are' });
  await space(page).focus();
  await page.keyboard.press('ArrowDown');
  await expect(where.getByRole('button', { name: 'Part I', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(where).toContainText('Article 1');
  await expect(panel(page).getByRole('heading', { name: 'Article 1', exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(where).toContainText('Article 2');
  await page.keyboard.press('Escape');
  await expect(where).not.toContainText('Article 2');
  await expect(panel(page).getByRole('heading', { name: 'Part I', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel(page).getByRole('heading', { name: 'The whole Constitution' })).toBeVisible();
});

test('Relief: search raises every match in place and counts them by Part', async ({ page }) => {
  await page.goto('/#/relief');
  await page.waitForFunction(() => window.__relief);
  await page.getByLabel('Find in the Constitution').fill('emergency');
  const heading = panel(page).getByRole('heading', { level: 2 });
  await expect(heading).toContainText('for “emergency”');
  const count = Number((await heading.textContent()).match(/^(\d+)/)[1]);
  expect(count).toBeGreaterThan(5);
  expect(Object.keys(await lifts(page))).toHaveLength(count);
});

test('Relief: the History lens shows the Articles an Amendment Act changed', async ({ page }) => {
  await page.goto('/#/relief');
  await page.waitForFunction(() => window.__relief);
  await page.locator('label', { hasText: 'History' }).click();
  await panel(page).getByRole('button', { name: /^1951 First Amendment/ }).click();
  await expect(panel(page)).toContainText(/Its footnotes appear on \d+ entries/);
  expect(await page.evaluate(() => window.__relief.state.act?.year)).toBe(1951);
  await page.getByLabel(/Show amendments up to/).fill('1960');
  await expect(panel(page)).toContainText('1960');
});

test('Relief falls back to the Outline when WebGL is unavailable, and when the 3D module cannot load', async ({ page, context }) => {
  await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : get.call(this, type, ...rest);
    };
  });
  await page.goto('/#/relief');
  await expect(page.getByText(/could not start 3D graphics/)).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Outline of the Constitution' }).locator('summary')).toHaveCount(26);
  const other = await context.browser().newPage();
  await other.route(/ReliefScene.*\.js$/, (r) => r.abort());
  await other.goto('/#/relief');
  await expect(other.getByText(/The 3D module could not be loaded/)).toBeVisible();
  await other.close();
});

test('Relief under reduced motion: no timed beats; each beat can be stepped through', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/relief');
  await page.waitForFunction(() => window.__relief);
  await panel(page).getByRole('button', { name: /^Article 21 Protection/ }).click();
  const steps = space(page);
  await expect(steps.getByRole('button', { name: 'Connections', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(steps.getByRole('button', { name: 'Replay' })).toHaveCount(0);
  expect(await page.evaluate(() => window.__relief.reduced)).toBe(true);
  await steps.getByRole('button', { name: 'Part', exact: true }).click();
  expect((await lifts(page))['21']).toBeUndefined();
  await context.close();
});

test('Relief: switching to the Outline and back re-opens the space on the same focus', async ({ page }) => {
  await page.goto('/#/relief');
  await page.waitForFunction(() => window.__relief);
  await panel(page).getByRole('button', { name: /^Article 32 Remedies/ }).click();
  await expect(space(page).getByRole('button', { name: 'Connections', exact: true })).toHaveAttribute('aria-pressed', 'true', { timeout: 5000 });
  const first = await page.evaluate(() => window.__reliefReadyAt);
  await page.locator('label', { hasText: 'Outline' }).click();
  await expect(page.getByRole('navigation', { name: 'Outline of the Constitution' })).toBeVisible();
  await page.locator('label', { hasText: 'Space' }).click();
  await page.waitForFunction((t) => window.__reliefReadyAt > t, first);
  await expect.poll(async () => (await lifts(page))['32']).toBe(9);
});
