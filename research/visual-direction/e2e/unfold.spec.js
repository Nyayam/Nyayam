// Unfold (LAB_REDESIGN_PLAN.md, Phase 0 spike): the first visual of the visual-first lab. These checks are the
// plan's screen rules and the visual's "done when"; the shared checks (CSP, other origins, axe on load, stamp, one h1,
// no sideways scroll on load) come from lab.spec.js, which lists #/unfold.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';
import { S2_7 } from '../src/data/sources.js';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const words = (s) => s.split(/\s+/).filter(Boolean);
const norm = (s) => words(s).join(' ');

async function open(page) {
  await page.goto('about:blank'); // a fresh load each time: going to the same hash again would keep the state
  await page.goto('/#/unfold');
  await expect(page.getByRole('heading', { level: 1, name: 'Am I a consumer in law?' })).toBeVisible();
}

/** Unfold, and wait until the words have landed and the wires are drawn. */
async function unfold(page) {
  await page.getByRole('button', { name: 'Unfold the sentence' }).click();
  await expect(page.locator('.uf-wires path')).toHaveCount(8);
}

/** Pick a purchase, and wait until the parts have folded and the verdict is shown. */
async function pick(page, name) {
  await page.getByText(name, { exact: true }).click();
  await expect(page.locator('.uf-wires path.is-on').first()).toBeAttached();
  await page.waitForTimeout(1800); // folding (560 ms), then the highlighter and the route, one part after another
}

async function axe(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
    return r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target})`);
  });
}

test('first screen: one question of ten words at most, the picture and its action in view, 60 of our words at most', async ({ page }) => {
  await open(page);
  expect(words(await page.locator('h1').innerText()).length).toBeLessThanOrEqual(10);
  const height = page.viewportSize().height;
  expect((await page.locator('.uf-sheet').boundingBox()).y).toBeLessThan(height - 120);
  const action = await page.getByRole('button', { name: 'Unfold the sentence' }).boundingBox();
  expect(action.y + action.height).toBeLessThanOrEqual(height);
  // The law's own words are the picture, so they are not counted; everything else on the page before a tap is.
  const [all, law] = await page.evaluate(() => [document.querySelector('main').innerText, document.querySelector('[data-law]').innerText]);
  expect(words(all).length - words(law).length).toBeLessThanOrEqual(60);
});

test('unfolding moves the words into the parts of the rule and changes none of them', async ({ page }) => {
  await open(page);
  const source = S2_7.segments.flatMap((s) => words(s.text));
  expect(await page.locator('[data-law] .uf-w').allInnerTexts()).toEqual(source);
  await unfold(page);
  // Every word is still there, once, and each part holds its own words in their order.
  expect((await page.locator('[data-law] .uf-w').allInnerTexts()).sort()).toEqual([...source].sort());
  for (const seg of S2_7.segments) {
    const where = { head: '.uf-headline', 'expl-head': '.uf-aside' }[seg.id] ?? `.uf-lane[data-part="${seg.id}"] > .uf-row > .uf-words`;
    expect(norm(await page.locator(`[data-law] ${where}`).innerText())).toBe(norm(seg.text));
  }
  // The five jobs the sentence does are named on the picture.
  for (const [name, count] of [['Who counts', 2], ['Also counts', 2], ['Does not count', 2], ['Exception', 1], ['Clarification', 1]]) {
    await expect(page.locator('.uf-name').filter({ hasText: new RegExp(`^${name}$`) })).toHaveCount(count);
  }
  // Back to print: the sentence as it was.
  await page.getByRole('button', { name: 'Show it as printed' }).click();
  await expect(page.locator('.uf-printed')).toBeVisible();
  expect(await page.locator('[data-law] .uf-w').allInnerTexts()).toEqual(source);
});

test('done when: after picking the resale purchase, the part that excludes resale is marked, without reading a paragraph', async ({ page }) => {
  await open(page);
  await unfold(page);
  await pick(page, '20 phones to resell');
  await expect(page.locator('[aria-live] .display')).toHaveText('Does not count');
  const exclusion = page.locator('.uf-lane[data-part="goods-exclude"]');
  await expect(exclusion).toHaveAttribute('data-state', 'on');
  await expect(exclusion.locator(':scope > .uf-row .uf-name')).toHaveText('Does not count');
  await expect(exclusion.locator(':scope > .uf-row .uf-dot')).toHaveText('2');
  await expect(exclusion.locator(':scope > .uf-row .uf-words')).toContainText('resale');
  await expect(page.locator('.uf-lane[data-part="goods-rule"] > .uf-row .uf-dot')).toHaveText('1');
  await expect(page.locator('.uf-lane[data-state="on"]')).toHaveCount(2);
  await expect(page.locator('.uf-lane[data-state="off"]')).toHaveCount(6);
  await expect(page.locator('.uf-wires path.is-on')).toHaveCount(2);
  // A folded part shows its first words; the rest stay in the text for screen readers.
  const folded = page.locator('.uf-lane[data-part="service-include"] > .uf-row .uf-words');
  expect(norm(await folded.textContent())).toBe(`${norm(SEG('service-include'))} …`);
  expect(await axe(page)).toEqual([]);
  // "Show all parts" brings every part back in full.
  await page.getByRole('button', { name: 'Show all parts' }).click();
  await expect(page.locator('.uf-lane[data-state]')).toHaveCount(0);
  await expect(page.locator('.uf-more')).toHaveCount(0);
});

test('every purchase gives the clause’s own outcome and numbers its parts in order', async ({ page }) => {
  await open(page);
  await unfold(page);
  for (const e of S2_7.examples) {
    await page.locator('label').filter({ has: page.locator(`input[value="${e.id}"]`) }).click();
    await expect(page.locator('[aria-live] .display')).toHaveText(e.outcome);
    for (const [i, part] of e.path.entries()) {
      await expect(page.locator(`.uf-lane[data-part="${part}"] > .uf-row .uf-dot`)).toHaveText(String(i + 1));
    }
    await expect(page.locator('.uf-lane[data-state="on"]')).toHaveCount(e.path.length);
  }
});

test('reduced motion: every change is instant, nothing moves, and the end state is complete', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.getByRole('button', { name: 'Unfold the sentence' }).click();
  await expect(page.locator('.uf-wires path')).toHaveCount(8, { timeout: 500 });
  await page.getByText('20 phones to resell', { exact: true }).click();
  await expect(page.locator('[aria-live] .display')).toHaveText('Does not count', { timeout: 500 });
  const moving = await page.evaluate(() => ({
    // The lab's reduced-motion rule shortens CSS transitions to 0.01 ms; anything longer is motion.
    animations: document.getAnimations().filter((a) => a.playState === 'running' && a.effect.getComputedTiming().duration > 1).length,
    lifted: [...document.querySelectorAll('[data-law] *')].filter((el) => el.style.position === 'absolute').length,
    unmarked: [...document.querySelectorAll('.uf-mark')].filter((el) => el.style.getPropertyValue('--mark') !== '').length,
  }));
  expect(moving).toEqual({ animations: 0, lifted: 0, unmarked: 0 });
});

test('no sideways scroll on a phone, before and after picking a purchase', async ({ page }) => {
  const bad = [];
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    await unfold(page);
    await pick(page, 'Laptop online, in instalments');
    const r = await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, x: window.scrollX }));
    if (r.overflow > 0 || r.x !== 0) bad.push(`${width}: overflow ${r.overflow}px, scrolled ${r.x}px`);
  }
  expect(bad).toEqual([]);
});

test('the deciding parts are on screen after a pick, and the answer with them', async ({ page }) => {
  await open(page);
  await unfold(page);
  await pick(page, 'Laptop online, in instalments'); // its second part, the clarification, is the last part of the rule
  const height = page.viewportSize().height;
  for (const part of ['goods-rule', 'expl-b']) {
    const box = await page.locator(`.uf-lane[data-part="${part}"] > .uf-row .uf-dot`).boundingBox();
    if (page.viewportSize().width >= 1024) expect(box.y + box.height, `${part} in view`).toBeLessThanOrEqual(height);
  }
  await expect(page.locator('[aria-live] .display')).toBeInViewport();
});

function SEG(id) {
  return S2_7.segments.find((s) => s.id === id).text;
}
