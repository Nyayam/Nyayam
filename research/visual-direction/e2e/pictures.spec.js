// The Constitution in pictures (#/see, #/see/21): every Article drawn. These checks hold the pictures to the plan's
// rules (LAB_REDESIGN_PLAN.md): the law's words stay exact, one question and one picture per screen, a text version
// and a keyboard path for every picture, reduced motion respected. The shared checks (CSP, other origins, axe, stamp,
// one h1, sideways scroll, touch targets) come from lab.spec.js, which lists #/see, #/see/21, #/see/19 and #/see/368.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { coverage, labelOf, shapeOf } from '../src/visuals/pictures/shape.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/constitution.json', import.meta.url), 'utf8'));
const TEXT = new Map(DATA.articles.map((a) => [a.n, a.text ?? '']));
const SHAPES = DATA.articles.map(shapeOf);
// The illustrated Articles (src/visuals/pictures/scenes.jsx).
const SCENED = ['14', '17', '19', '21', '32'];

const words = (s) => s.split(/\s+/).filter(Boolean);
// The edition's amendment marks are not words: "[or co-operative societies]" reads "or co-operative societies", and
// "* * *" (words omitted by an amendment) is a gap.
const plain = (s) => words(s.replace(/\*(\s*\*)*/g, ' ').replace(/[[\]]/g, '')).join(' ');

function allParts(shape) {
  const out = [];
  for (const c of shape.clauses) {
    for (const s of c.sentences) out.push(...s.parts);
    out.push(...c.items, ...c.provisos, ...c.explanations, ...c.tail);
  }
  return out;
}

// ---------- the reading rules, on all 506 entries ----------

test('every part of every drawn Article is a span of its own text, exactly', () => {
  const bad = [];
  for (const s of SHAPES)
    for (const p of allParts(s)) {
      // The picture's text is the stored text (or, for Article 395, its start: the Schedules that follow are cut off).
      if (!TEXT.get(s.n).startsWith(s.text)) bad.push(`${s.n}: the picture's text is not the stored text`);
      if (!p.words || s.text.slice(p.at[0], p.at[1]) !== p.words) bad.push(`${s.n}: ${p.role ?? 'item'} "${p.words}"`);
      // A label is the span's first words, amendment marks left out: the same words, in the same order.
      const label = labelOf(p.words, 12).replace(/…$/, '');
      if (!plain(p.words).startsWith(label)) bad.push(`${s.n}: label "${label}" is not the start of "${p.words}"`);
    }
  expect(bad).toEqual([]);
});

test('the rules read at least four in five clauses in force, and say plainly what they cannot read', () => {
  const { all, read } = coverage(SHAPES);
  // Measured 22 Nov 2026: 929 of 1,082 clauses in force (85.9 %; Article 395 without the Schedules the research text
  // runs on into). The rest are drawn as plain statements, never guessed.
  expect(all).toBeGreaterThan(1050);
  expect(read / all).toBeGreaterThanOrEqual(0.8);
  expect(SHAPES.filter((s) => s.kind === 'omitted').length).toBe(DATA.articles.filter((a) => a.omitted).length);
});

test('the sentence shapes are read as the law states them, on the Articles people ask about', () => {
  const kind = (n, i = 0) => SHAPES.find((s) => s.n === n).clauses[i].kind;
  const role = (n, r, i = 0) => SHAPES.find((s) => s.n === n).clauses[i].sentences[0].parts.find((p) => p.role === r)?.words;
  expect([kind('14'), role('14', 'actor'), role('14', 'verb')]).toEqual(['prohibit', 'The State', 'shall not']);
  expect([kind('21'), role('21', 'actor'), role('21', 'except')]).toEqual(['prohibit', 'No person', 'except according to procedure established by law.']);
  expect([kind('19'), role('19', 'actor'), SHAPES.find((s) => s.n === '19').clauses[0].items.length]).toEqual(['right', 'All citizens', 6]);
  expect([kind('19', 1), role('19', 'target', 1)]).toEqual(['saving', 'Nothing in sub-clause (a) of clause (1)']);
  expect([kind('52'), role('52', 'verb'), role('52', 'action')]).toEqual(['create', 'There shall be', 'a President of India.']);
  expect([kind('44'), role('44', 'verb')]).toEqual(['aim', 'shall endeavour']);
  expect([kind('12'), role('12', 'actor')]).toEqual(['define', '“the State”']);
  expect([kind('245'), role('245', 'actor'), role('245', 'subject')]).toEqual(['power', 'Parliament', 'Subject to the provisions of this Constitution']);
  expect([kind('368'), role('368', 'override')]).toEqual(['power', 'Notwithstanding anything in this Constitution']);
  expect([kind('25'), role('25', 'actor'), role('25', 'subject')]).toEqual(['right', 'all persons', 'Subject to public order, morality and health and to the other provisions of this Part']);
  expect(kind('17')).toBe('abolish');
});

// ---------- the illustrated scenes ----------

for (const n of SCENED) {
  test(`Article ${n}'s scene draws only its own words, and every part shows them when chosen`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/#/see/${n}`);
    await expect(page.locator('svg.sc')).toBeVisible();
    const law = plain(TEXT.get(n));
    // Everything written in the picture is the Article's own words, except the marks of an omitted sub-clause.
    const drawn = await page.locator('svg.sc text').evaluateAll((ts) => ts.map((t) => [...t.querySelectorAll('tspan')].map((s) => s.textContent).join(' ') || t.textContent));
    for (const d of drawn.filter((d) => !['(f)', 'omitted'].includes(d))) expect(law, `"${d}" is not in Article ${n}`).toContain(plain(d));
    // Each part of the picture can be chosen, by pointer and by keyboard, and shows words of the Article.
    const hot = page.locator('svg.sc .sc-hot');
    const count = await hot.count();
    expect(count).toBeGreaterThanOrEqual(3);
    for (let i = 0; i < count; i++) {
      await hot.nth(i).focus();
      await page.keyboard.press('Enter');
      const shown = await page.locator('.pv-words q').innerText();
      expect(law).toContain(plain(shown));
    }
  });
}

test('an illustrated Article: one question, its picture on the first screen, one draft sentence', async ({ page }) => {
  await page.goto('/#/see/21');
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveText('Can my life or liberty be taken away?');
  expect(words(await h1.innerText()).length).toBeLessThanOrEqual(10);
  const box = await page.locator('svg.sc').boundingBox();
  expect(box.y).toBeLessThan(page.viewportSize().height - 160);
  const sentence = await page.locator('.pv-sentence').innerText();
  expect(words(sentence.replace('Draft — not reviewed', '')).length).toBeLessThanOrEqual(20);
  await expect(page.locator('.pv-sentence .draft-label')).toHaveText('Draft — not reviewed');
});

test('the scene plays once and settles; reduced motion shows it finished at once', async ({ page }) => {
  await page.goto('/#/see/21');
  const scene = page.locator('svg.sc');
  await expect(scene).toHaveAttribute('data-play', 'run');
  await expect(scene).toHaveAttribute('data-play', 'done', { timeout: 9000 });
  // Nothing in the picture keeps moving once it has played.
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('about:blank');
  await page.goto('/#/see/21');
  await expect(page.locator('svg.sc')).not.toHaveAttribute('data-play');
  await expect(page.getByRole('button', { name: 'Play again' })).toHaveCount(0);
  await expect(page.locator('.s21-proc')).toHaveCSS('opacity', '1');
});

test('"Sentence by sentence" draws the same Article by its rules; "Read the law" marks the chosen words', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/see/21');
  await page.getByRole('button', { name: 'Sentence by sentence' }).click();
  await expect(page.locator('.ap-clause')).toHaveCount(1);
  await page.locator('.ap-except').click();
  await expect(page.locator('.pv-words q')).toHaveText('except according to procedure established by law.');
  await page.getByRole('button', { name: 'Read the law' }).click();
  await expect(page.locator('.pv-law mark')).toHaveText('except according to procedure established by law.');
  expect(plain(await page.locator('.pv-law').innerText())).toBe(plain(TEXT.get('21')));
});

// ---------- every other Article ----------

test('every one of the 506 entries opens on a picture, with no error', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && problems.push(m.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/see/1');
  await expect(page.locator('.ap')).toBeVisible();
  const missing = [];
  for (const a of DATA.articles) {
    await page.evaluate((n) => {
      window.location.hash = `#/see/${n}`;
    }, a.n);
    await expect(page.locator('.pv-eyebrow')).toContainText(`Article ${a.n} ·`);
    const ok = await page.locator('.pv-figure :is(.ap, .sc, .ap-empty)').count();
    if (!ok) missing.push(a.n);
  }
  expect(missing).toEqual([]);
  expect(problems).toEqual([]);
});

test('a drawn Article: one row per clause, its mark named, its parts showing their exact words', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/see/245');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Extent of laws made by Parliament and by the Legislatures of States');
  await expect(page.locator('.ap-clause')).toHaveCount(2);
  await expect(page.locator('.ap-clause').first().locator('.ap-kind')).toHaveText('Allows');
  await expect(page.locator('.pv-legend')).toContainText('Allows');
  await page.locator('.ap-clause').first().getByRole('button', { name: /^Parliament$/ }).click();
  await expect(page.locator('.pv-words q')).toHaveText('Parliament');
  await page.getByRole('button', { name: /^Yields to/ }).click();
  await expect(page.locator('.pv-words q')).toHaveText('Subject to the provisions of this Constitution');
});

test('a drawn Article draws itself as it comes into view, then holds still', async ({ page }) => {
  await page.goto('/#/see/368');
  const first = page.locator('.ap-clause').first();
  await expect(first).toHaveAttribute('data-play', 'done', { timeout: 5000 });
  // Clauses below the screen wait until they are scrolled to.
  await expect(page.locator('.ap-clause').last()).toHaveAttribute('data-play', 'wait');
  await page.locator('.ap-clause').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.ap-clause').last()).toHaveAttribute('data-play', 'done', { timeout: 5000 });
});

// ---------- the wall ----------

test('the wall: all 506 entries by Part, each marked; a mark finds its Articles; a tile opens its picture', async ({ page }) => {
  await page.goto('/#/see');
  await expect(page.getByRole('heading', { level: 1, name: 'What does each Article do?' })).toBeVisible();
  await expect(page.locator('.pv-tile')).toHaveCount(506);
  await expect(page.locator('.pv-part')).toHaveCount(DATA.parts.length);
  // The five illustrated Articles are marked out.
  await expect(page.locator('.pv-tile[data-scene]')).toHaveCount(SCENED.length);
  const forbids = page.getByRole('button', { name: /^Forbids/ });
  await forbids.click();
  await expect(forbids).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pv-wall')).toHaveAttribute('data-only', 'prohibit');
  await expect(page.locator('.pv-tile[data-kind="prohibit"] a').first()).toHaveCSS('opacity', '1');
  await page.getByRole('link', { name: /^Article 21, Forbids/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Can my life or liberty be taken away?');
});
