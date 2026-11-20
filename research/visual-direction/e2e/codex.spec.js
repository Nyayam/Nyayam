// The Constitution, opened (#/codex): research lab, concept, not approved. Checks that the drawer is drawn from real
// data (every word of every Article on its lines, every reference on the line that makes it), that it runs on a GPU
// renderer (WebGPU, or the WebGL 2 backend), that every scale can be reached and left from the panel and the keyboard,
// that the address follows, and that without WebGPU and WebGL 2 the panel alone does the same job.
// Desktop Chrome and a 360 px phone (playwright.config.js).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import { linesOf, ownWords } from '../src/concepts/codex/lines.js';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
async function axe(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
    return r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target})`);
  });
}
const fixture = JSON.parse(readFileSync(new URL('../src/data/constitution.json', import.meta.url), 'utf8'));
const index = JSON.parse(readFileSync(new URL('../src/concepts/codex/codex-index.json', import.meta.url), 'utf8'));
const panel = (page) => page.getByRole('complementary', { name: 'The Constitution, as text' });
const ready = (page) => page.waitForFunction(() => window.__codex && !window.__codex.scene.busy, null, { timeout: 30000 });
// A move begins a frame after the panel's layout: wait for it to begin, then for it to end.
const settled = async (page) => {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => !window.__codex.scene.busy, null, { timeout: 15000 });
};

test.describe('data', () => {
  test.skip(({ isMobile }) => isMobile, 'data checks run once');
  test('every Article’s lines hold exactly its words, and the index matches them', () => {
    const lost = fixture.articles.filter((a) => linesOf(a.text).map((l) => l.line).join('').replace(/\s/g, '') !== ownWords(a.text).replace(/\s/g, ''));
    expect(lost.map((a) => a.n)).toEqual([]);
    for (const [i, a] of fixture.articles.entries()) {
      const lines = linesOf(a.text);
      expect(index.articles[i].n).toBe(a.n);
      expect(index.articles[i].lines.map(([role, len]) => `${role}:${len}`)).toEqual(lines.map((l) => `${l.role}:${l.line.length}`));
    }
  });
  test('every reference the fixture records is on a line of the Article that makes it (395: in its own words)', () => {
    const missing = [];
    for (const [i, a] of fixture.articles.entries()) {
      if (a.n === '395') continue;
      const found = new Set(index.articles[i].refs.map(([, n]) => n));
      for (const n of a.refs) if (!found.has(n)) missing.push(`${a.n}→${n}`);
      // And a line's reference is in that line's words.
      const lines = linesOf(a.text);
      for (const [li, n] of index.articles[i].refs) expect(lines[li].line, `${a.n} line ${li}`).toMatch(new RegExp(`\\b${n.replace(/[-]/g, '\\-')}\\b`));
    }
    expect(missing).toEqual([]);
  });
  test('Article 19 is set as printed: heading, (1) with (a)–(g), then (2)–(6) and (i), (ii)', () => {
    const lines = linesOf(fixture.articles.find((a) => a.n === '19').text).map((l) => l.line.replace(/^\[+/, '').slice(0, 4));
    expect(lines).toEqual(['19. ', '(1) ', '(a) ', '(b) ', '(c) ', '(d) ', '(e) ', '(f)*', '(g) ', '(2) ', '(3) ', '(4) ', '(5) ', '(6) ', '(i) ', '(ii)']);
  });
});

test('the drawer is drawn on a GPU renderer, ready without errors, and draws nothing while nothing moves', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/#/codex');
  await ready(page);
  expect(['WebGPU', 'WebGL 2']).toContain(await page.evaluate(() => window.__codex.backend));
  await expect(page.locator('.codex-backend')).toContainText(/drawn with WebGPU|drawn with WebGL 2/);
  await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('The Constitution of India');
  await expect(panel(page)).toContainText('26 Parts and 506 Articles (471 in force, 35 omitted)');
  await expect(page.locator('.codex-label.is-part').first()).toBeVisible();
  const idle = await page.evaluate(async () => {
    const a = window.__codex.scene.info().frames;
    await new Promise((r) => setTimeout(r, 1000));
    return window.__codex.scene.info().frames - a;
  });
  expect(idle).toBe(0);
  expect(errors).toEqual([]);
});

test('Constitution → Part → Article → line → a thread followed, from the panel; the address follows', async ({ page }) => {
  await page.goto('/#/codex');
  await ready(page);
  await panel(page).getByRole('button', { name: /^Part III\b/ }).click();
  await settled(page);
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Fundamental Rights');
  await expect(panel(page).getByRole('heading', { name: 'Right to Freedom', exact: true, level: 3 })).toBeVisible();
  expect(page.url()).toContain('#/codex?p=III');
  await panel(page).getByRole('button', { name: /^19 Protection of certain rights/ }).click();
  await settled(page);
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Protection of certain rights');
  await expect(panel(page).getByRole('list', { name: 'Its lines, as printed' }).getByRole('listitem')).toHaveCount(16);
  await expect(panel(page)).toContainText('(a) to freedom of speech and expression;');
  expect(page.url()).toContain('#/codex?a=19');
  // The card faces the reader inside the stage.
  const r = await page.evaluate(() => ({ face: window.__codex.faceRect('19'), stage: document.querySelector('.codex-stage').getBoundingClientRect().toJSON() }));
  expect(r.face.top).toBeGreaterThanOrEqual(-2);
  expect(r.face.bottom).toBeLessThanOrEqual(r.stage.height + 2);
  // A line: its words, verbatim.
  await panel(page).locator('.codex-line').nth(9).click();
  await settled(page);
  await expect(panel(page).locator('blockquote')).toContainText('[(2) Nothing in sub-clause (a) of clause (1) shall affect the operation of any existing law');
  expect(page.url()).toContain('&l=9');
  // Back to the Article, then follow a thread to where it comes from.
  await panel(page).getByRole('navigation', { name: 'Where you are' }).getByRole('button', { name: 'Article 19' }).click();
  await settled(page);
  await panel(page).getByRole('button', { name: /^Follow to Article 358\b/ }).click();
  await settled(page);
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Suspension of provisions of article 19 during emergencies');
  await expect(panel(page).locator('.codex-names').first()).toContainText('names Article 19');
  expect(page.url()).toContain('#/codex?a=358');
  expect(await axe(page)).toEqual([]);
});

test('the WebGL 2 backend draws the same drawer, and a thread can be followed on it (?gl=webgl2)', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#/codex?gl=webgl2&a=19');
  await ready(page);
  expect(await page.evaluate(() => window.__codex.backend)).toBe('WebGL 2');
  await expect(page.locator('.codex-backend')).toContainText('drawn with WebGL 2');
  await panel(page).getByRole('button', { name: /^Follow to Article 358\b/ }).click();
  await settled(page);
  expect(await page.evaluate(() => window.__codex.scene.state.card)).toBe(await page.evaluate(() => window.__codex.model.byN.get('358').index));
  const r = await page.evaluate(() => window.__codex.faceRect('358'));
  expect(r.bottom - r.top).toBeGreaterThan(100);
  expect(errors).toEqual([]);
});

test('an address opens its scale: an Article (not a line), a line, a Part', async ({ page }) => {
  await page.goto('/#/codex?a=358');
  await ready(page);
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Article 358');
  await expect(panel(page).getByRole('list', { name: 'Its lines, as printed' })).toBeVisible();
  await page.evaluate(() => {
    window.location.hash = '/codex?a=21&l=1';
  });
  await expect(panel(page).locator('blockquote')).toContainText('No person shall be deprived of his life or personal liberty except according to procedure established by law.');
  await page.evaluate(() => {
    window.location.hash = '/codex?p=XVIII';
  });
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Emergency Provisions');
});

test('keyboard: the stage steps up with Escape and along with the arrows; the panel is operable', async ({ page }) => {
  await page.goto('/#/codex?a=19');
  await ready(page);
  await page.locator('.codex-stage').focus();
  await page.keyboard.press('ArrowRight');
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Protection in respect of conviction for offences');
  await page.keyboard.press('Escape');
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Fundamental Rights');
  await page.keyboard.press('ArrowRight');
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Directive Principles');
  await page.keyboard.press('Escape');
  await expect(panel(page).getByRole('heading', { level: 2 })).toHaveText('The Constitution of India');
  await panel(page).getByRole('button', { name: /^Part XVIII\b/ }).focus();
  await page.keyboard.press('Enter');
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Emergency Provisions');
});

test('Go to an Article: a number goes there; a number not in the edition says so', async ({ page }) => {
  await page.goto('/#/codex');
  await ready(page);
  await panel(page).getByLabel('Go to an Article').fill('Article 21A');
  await panel(page).getByRole('button', { name: 'Go' }).click();
  await expect(panel(page).getByRole('heading', { level: 2 })).toContainText('Right to education');
  await page.goto('/#/codex');
  await page.reload();
  await ready(page);
  await panel(page).getByLabel('Go to an Article').fill('999');
  await panel(page).getByRole('button', { name: 'Go' }).click();
  await expect(panel(page).getByRole('status')).toHaveText('There is no Article 999 in this edition.');
});

test('reduced motion: every move lands at once', async ({ browser }, testInfo) => {
  const { viewport, isMobile, hasTouch } = testInfo.project.use;
  const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport, isMobile, hasTouch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/codex');
  await ready(page);
  await panel(page).getByRole('button', { name: /^Part III\b/ }).click();
  // The move begins a frame after the panel's layout; under reduced motion it lands in that same frame.
  await page.waitForFunction(() => window.__codex.scene.state.scale === 'part');
  expect(await page.evaluate(() => window.__codex.scene.busy)).toBe(false);
  await expect(page.locator('.codex-backend')).toContainText('reduced motion');
  await context.close();
});

test('without WebGPU or WebGL 2 the panel alone shows the same Constitution', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined, configurable: true });
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : get.call(this, type, ...rest);
    };
  });
  await page.goto('/#/codex');
  await expect(page.locator('.codex-fallback')).toContainText('This view needs WebGPU or WebGL 2');
  await panel(page).getByRole('button', { name: /^Part III\b/ }).click();
  await panel(page).getByRole('button', { name: /^21 Protection of life/ }).click();
  await expect(panel(page)).toContainText('No person shall be deprived of his life or personal liberty');
  expect(await axe(page)).toEqual([]);
});

test('no scale scrolls the page sideways, and each is axe clean', async ({ page }) => {
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const r of ['', '?p=III', '?a=19', '?a=19&l=9']) {
    await page.goto('about:blank');
    await page.goto(`/#/codex${r}`);
    await ready(page);
    expect(await over(), r || 'whole').toBeLessThanOrEqual(0);
    expect(await axe(page), r || 'whole').toEqual([]);
  }
});
