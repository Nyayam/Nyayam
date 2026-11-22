import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
// The Nyayam prototype (/, /constitution…) and the research lab (/lab and the concepts).
const ROUTES = ['/', '/understand', '/constitution', '/constitution/19', '/constitution/21', '/constitution/14', '/constitution/32', '/constitution/358', '/constitution/19/atlas', '/situations/defective-product', '/rules/e-commerce', '/ask?q=election', '/lab', '/unfold', '/see', '/see/21', '/see/19', '/see/368', '/plain-sight', '/situation-map', '/route', '/clock', '/layers', '/atlas', '/relief', '/codex', '/atlas-lab'];
// '/': the landing page's opening words arrive one at a time (about 2 s); axe counts opacity, so it checks the settled
// state, as the product's own e2e does (frontend/e2e/landing.spec.js).
// '/see/…': the scroll-synced drawings ease to the scroll position (about 1 s); axe checks them settled.
const SETTLE = { '/': 2500, '/see/21': 1500, '/see/19': 1500, '/see/368': 1500, '/atlas': 2500, '/relief': 2500, '/codex': 2500, '/layers': 2500, '/constitution/19/atlas': 2500, '/rules/e-commerce': 2500 };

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
  test.setTimeout(240_000); // 20 routes × 6 widths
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

// ---------- Complaint Clock: deadlines as a world ----------

const clockQuestion = (page) => page.getByRole('heading', { name: /^Where are you on/ });
const answer = (page) => page.locator('[data-answer]');
const today = (page) => page.getByRole('slider', { name: /^Today/ });
const clockCard = (page) => page.locator('article[aria-labelledby="clock-card-title"]');
const procedureRow = (page, name) => page.getByRole('region', { name: /The procedure as a table/ }).getByRole('row').filter({ has: page.getByRole('button', { name, exact: true }) });
const clockReady = (page) => page.waitForFunction(() => window.__clock?.periodItems?.length);

test('Complaint Clock: the question is answered for today, and moving today changes the legal state', async ({ page }) => {
  await page.goto('/#/clock');
  await clockReady(page);
  await expect(clockQuestion(page)).toContainText('6 October 2026');
  await expect(answer(page)).toContainText('Day 35. The Commission has 7 more days to send your complaint to the opposite party');
  await expect(procedureRow(page, 'Send your complaint to the opposite party')).toContainText('Running');
  await today(page).focus();
  await page.keyboard.press('PageUp');
  await expect(today(page)).toHaveAttribute('aria-valuetext', '6 November 2026, day 66 since filing');
  await expect(answer(page)).toContainText('The opposite party has 6 more days to give its version: until 12 November 2026');
  await expect(procedureRow(page, 'Send your complaint to the opposite party')).toContainText('Passed');
  await expect(procedureRow(page, 'The opposite party gives its version')).toContainText('Running');
  // Past its deadline, a gate lies down; ahead of today, it stands.
  await page.waitForFunction(() => {
    const it = (id) => window.__clock.periodItems.find((p) => p.p.id === id);
    return it('refer').fall === 1 && it('version').fall === 0;
  });
});

test('Complaint Clock: operable from the keyboard — moments, the period that matters, and back', async ({ page }) => {
  await page.goto('/#/clock');
  await clockReady(page);
  const world = page.locator('[aria-roledescription="deadline world"]');
  await world.focus();
  await page.keyboard.press('ArrowDown');
  await expect(clockQuestion(page)).toContainText('13 October 2026');
  await expect(answer(page)).toContainText('The Commission’s last day to send your complaint to the opposite party is today');
  // The eased jump lands exactly on the moment: the world shows the same day as the words.
  await expect.poll(() => page.evaluate(() => window.__clock.t)).toBe(Date.UTC(2026, 9, 13));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Send your complaint to the opposite party', level: 2 })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(clockCard(page)).toHaveCount(0);
  await world.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(clockQuestion(page)).toContainText('20 October 2026');
});

test('Complaint Clock: search finds a deadline in everyday words, moves today to it and opens its source', async ({ page }) => {
  await page.goto('/#/clock');
  await clockReady(page);
  const search = page.locator('input[role="combobox"]:visible');
  await search.fill('reply');
  await expect(page.getByRole('option').first()).toContainText('The opposite party gives its version');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'The opposite party gives its version', level: 2 })).toBeFocused();
  await expect(clockQuestion(page)).toContainText('13 October 2026');
  const c = clockCard(page);
  await expect(c).toContainText('CPA 2019, s. 38(2)(a)');
  await expect(c).toContainText('within a period of thirty days or such extended period not exceeding fifteen days');
  await expect(c).toContainText('(assumed date)');
  await expect(c).toContainText('SRC-CPA-2019-GAZ');
  // A word the procedure does not hold is said so; a laboratory test can be added when the search asks for it.
  await search.fill('lab');
  await expect(page.getByRole('button', { name: /Add a laboratory test/ })).toBeVisible();
  await search.fill('zebra');
  await expect(page.getByText(/Nothing in this procedure mentions “zebra”/)).toBeVisible();
});

test('Complaint Clock: entering what happened moves every deadline that counts from it; assumptions say so', async ({ page }) => {
  await page.goto('/#/clock');
  await clockReady(page);
  const facts = page.locator('details:visible');
  await facts.locator('summary').click();
  await expect(procedureRow(page, 'The opposite party gives its version')).toContainText('(assumed date)');
  await facts.getByLabel('Admitted on').fill('2026-09-10');
  await expect(procedureRow(page, 'Send your complaint to the opposite party')).toContainText('1 October 2026');
  await facts.getByLabel('Sent to the opposite party on').fill('2026-09-15');
  // Receipt cannot come before sending: the entry stays, is marked, and the assumption is kept.
  await facts.getByLabel('Notice received on').fill('2026-09-12');
  await expect(facts.getByLabel('Notice received on')).toHaveAttribute('aria-invalid', 'true');
  await expect(facts.getByText(/Not used\. Choose a date from 15 September 2026/)).toBeVisible();
  await facts.getByLabel('Notice received on').fill('2026-09-20');
  const version = procedureRow(page, 'The opposite party gives its version');
  await expect(version).toContainText('20 September 2026 — notice received');
  await expect(version).not.toContainText('(assumed date)');
  await expect(version).toContainText('20 October 2026, or 4 November 2026 if extended');
  await expect(procedureRow(page, 'Decide the complaint')).toContainText('20 December 2026');
  await facts.getByLabel('The goods need a laboratory test').check();
  await expect(procedureRow(page, 'The laboratory reports its findings')).toBeVisible();
  await expect(procedureRow(page, 'Decide the complaint')).toContainText('20 February 2027');
});

test('Complaint Clock: selecting a period in the space opens it for inspection', async ({ page }) => {
  await page.goto('/#/clock');
  await clockReady(page);
  await page.waitForTimeout(800);
  const at = await page.evaluate(() => {
    const s = window.__clock;
    const it = s.periodItems.find((p) => p.p.id === 'refer');
    const p = s.project(s.xOf(s.t) + 0.35, 0.06, it.cz);
    const r = s.host.getBoundingClientRect();
    return { x: r.left + p.x, y: r.top + p.y };
  });
  await page.mouse.click(at.x, at.y);
  await expect(page.getByRole('heading', { name: 'Send your complaint to the opposite party', level: 2 })).toBeFocused();
  await expect(clockCard(page)).toContainText('On 6 October 2026: running — 7 days left, until 13 October 2026.');
  await expect(clockCard(page)).toContainText('CPA 2019, s. 38(2)(a)');
});

test('Complaint Clock: rapid interaction leaves one consistent state and no errors', async ({ page }) => {
  const problems = await watch(page);
  await page.goto('/#/clock');
  await clockReady(page);
  await today(page).focus();
  for (let i = 0; i < 60; i++) await page.keyboard.press('ArrowRight');
  for (const v of ['Whole procedure', 'Plan', 'Follow today', 'Whole procedure', 'Follow today']) await page.locator('label:visible', { hasText: v }).click();
  await clockReady(page);
  const search = page.locator('input[role="combobox"]:visible');
  for (const q of ['ap', 'appeal', 'dee', 'deemed']) await search.fill(q);
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: /^Deemed admitted/, level: 2 })).toBeFocused();
  await expect(clockQuestion(page)).toContainText('22 September 2026');
  await page.waitForFunction(() => Math.abs(window.__clock.tt - Date.UTC(2026, 8, 22)) < 86400000);
  expect(problems).toEqual([]);
});

test('Complaint Clock falls back to the Plan without WebGL, and when the 3D module cannot load', async ({ page, context }) => {
  await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : get.call(this, type, ...rest);
    };
  });
  await page.goto('/#/clock');
  await expect(page.getByText(/could not start 3D graphics/)).toBeVisible();
  await expect(page.getByRole('img', { name: /^Plan of the procedure seen from above/ })).toBeVisible();
  await expect(answer(page)).toContainText('7 more days');
  const other = await context.browser().newPage();
  await other.route(/ClockScene.*\.js$/, (r) => r.abort());
  await other.goto('/#/clock');
  await expect(other.getByText(/The 3D module could not be loaded/)).toBeVisible();
  await other.close();
});

test('Complaint Clock under reduced motion: today jumps straight to a moment; nothing eases', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/clock');
  await clockReady(page);
  expect(await page.evaluate(() => window.__clock.reduced)).toBe(true);
  await page.getByRole('navigation', { name: 'Key moments' }).getByRole('button', { name: /^12 November 2026: Version due/ }).click();
  expect(await page.evaluate(() => Math.abs(window.__clock.t - Date.UTC(2026, 9, 13)) < 86400000 && window.__clock.cam.d === window.__clock.tcam.d)).toBe(true);
  await context.close();
});

test('lab index: the research-map hover shows one concept at a time and moves nothing', async ({ page }) => {
  await page.goto('/#/lab');
  await page.evaluate(() => document.fonts.ready);
  const links = page.locator('ul.absolute.inset-0 a');
  test.skip(!(await links.first().isVisible()), 'The research map is not shown at this width');
  await page.waitForTimeout(300);
  const box = (els) => els.map((a) => a.getBoundingClientRect().toJSON());
  const before = await links.evaluateAll(box);
  await links.nth(0).hover();
  await expect(page.locator('.map-dot-mark[data-on]')).toHaveCount(1);
  await links.nth(4).hover();
  await expect(page.locator('.map-dot-mark[data-on]')).toHaveCount(1);
  expect(await page.locator('.map-dot[data-dim]').count()).toBeGreaterThan(0);
  expect(await links.evaluateAll(box)).toEqual(before);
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
  // The plane settles exactly on the key date, not just short of the seam it was sent to.
  await expect.poll(() => page.evaluate(() => window.__strata.t)).toBe(Date.UTC(2027, 0, 1));
});

test('Layers: a provision opens as a core — every version verbatim, and what changed', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(7)' }).click();
  await expect(card(page).getByRole('heading', { name: 'r. 4(7)' })).toBeVisible();
  await expect(card(page)).toContainText('On 5 October 2026: in force as made in 2020.');
  // The 2027 text is not the law on this date: it is folded away until the reader opens it.
  await card(page).locator('details', { hasText: 'Not in force on 5 October 2026' }).locator('summary').click();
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

// P-3 study: two treatments of law that is made but not yet in force (G.S.R. 789(E): made 9 September 2026, in force
// 1 January 2027). The study compares them; it does not decide P-3.
const feet = (page) => page.evaluate(() => window.__strata.feet.geometry.drawRange.count);

test('Layers P-3 "Held apart": only law in force has volume; a made text is a footprint; an unmade one is not drawn', async ({ page }) => {
  await page.goto('/#/layers?p3=held');
  await page.waitForFunction(() => window.__strata?.pieces);
  expect(await page.evaluate(() => window.__strata.pendingStyle)).toBe('held');
  // Today: 10 substituted texts, 7 inserted provisions and 1 inserted clause wait for 1 January 2027 — 18 footprints.
  await expect.poll(() => feet(page)).toBe(18 * 8);
  await expect(page.getByText('Made, not yet in force: begins at the dashed line').filter({ visible: true })).toBeVisible();
  // 5 August 2026: the amendment had not been made, so nothing of it is drawn.
  const slider = strataStage(page).getByRole('slider');
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuetext', '5 August 2026');
  await expect.poll(() => feet(page)).toBe(0);
  // 1 January 2027: in force, so solid — no footprints left.
  await keyDate(page, /^1 January 2027/).click();
  await expect.poll(() => feet(page)).toBe(0);
});

test('Layers P-3 "Held apart": the card reads the text in force first and folds the waiting text under its date', async ({ page }) => {
  await page.goto('/#/layers?p3=held');
  await page.waitForFunction(() => window.__strata?.pieces);
  await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(5)' }).click();
  const strata = card(page).locator('ol').first().locator(':scope > li');
  await expect(strata.first()).toContainText('As made in the E-Commerce Rules, 2020');
  await expect(strata.first()).toContainText('In force');
  const waiting = card(page).locator('details', { hasText: 'Not in force on 5 October 2026: the text that takes effect on 1 January 2027' });
  await expect(waiting).toHaveCount(1);
  await expect(waiting).not.toHaveAttribute('open', '');
  await expect(waiting.getByText('Made on 9 September 2026 by G.S.R. 789(E) (Amendment Rules, 2026). It is not the law on this date.')).toBeHidden();
  await waiting.locator('summary').click();
  await expect(waiting.getByText('Made, not yet in force')).toBeVisible();
  // A provision that exists only from 1 January 2027 says so before anything else.
  await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(15)' }).click();
  await expect(card(page)).toContainText('Nothing in this provision is in force on 5 October 2026.');
});

test('Layers P-3: "Held apart" is the default; the switch changes the treatment everywhere', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await expect.poll(() => page.evaluate(() => window.__strata.pendingStyle)).toBe('held');
  await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(5)' }).click();
  const first = card(page).locator('ol').first().locator(':scope > li').first();
  await expect(first).toContainText('In force');
  // Waiting strata: the core's order, newest on top, so the 2027 text comes first and open; no footprints.
  await page.getByRole('group', { name: /How law not yet in force is drawn/ }).getByText('Waiting strata').click();
  expect(await page.evaluate(() => window.__strata.pendingStyle)).toBe('strata');
  await expect(first).toContainText('Made, not yet in force');
  await expect.poll(() => feet(page)).toBe(0);
  await page.locator('label:visible', { hasText: 'Elevation' }).click();
  const dashes = page.locator('svg[aria-label="Front elevation of the strata"] line[stroke-dasharray="5 3"]');
  await expect(dashes).toHaveCount(0);
  await page.getByRole('group', { name: /How law not yet in force is drawn/ }).getByText('Held apart').click();
  await expect(dashes).toHaveCount(18);
});

test('Layers: a date after today is labelled as scheduled, not as law in force', async ({ page }) => {
  await page.goto('/#/layers');
  await page.waitForFunction(() => window.__strata?.pieces);
  await expect(summary(page)).not.toContainText('after today');
  await keyDate(page, /^1 January 2027/).click();
  await expect(summary(page)).toContainText('This date is after today (5 October 2026): it shows what the registered sources schedule for it, not law already in force.');
  await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(5)' }).click();
  await expect(card(page).getByText('In force (scheduled)')).toBeVisible();
  await expect(card(page).getByText('Replaced (scheduled)')).toBeVisible();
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
  await page.waitForFunction(() => window.__clock?.reduced === true);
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
