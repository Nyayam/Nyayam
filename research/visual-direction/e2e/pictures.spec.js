// The Constitution drawn (#/see, #/see/21): every Article read by scrolling, its exact words clause by clause, each
// clause drawn beside its words as it is read. These checks hold it to the plan's rules (LAB_REDESIGN_PLAN.md): the
// law's words stay exact and complete, the scroll drives the motion both ways, reduced motion shows everything drawn.
// The shared checks (CSP, other origins, axe, stamp, one h1, sideways scroll, touch targets) come from lab.spec.js,
// which lists #/see, #/see/21, #/see/19 and #/see/368.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { bodyStart, coverage, labelOf, shapeOf } from '../src/visuals/pictures/shape.js';

const DATA = JSON.parse(readFileSync(new URL('../src/data/constitution.json', import.meta.url), 'utf8'));
const TEXT = new Map(DATA.articles.map((a) => [a.n, a.text ?? '']));
const SHAPES = DATA.articles.map(shapeOf);
// The illustrated Articles (src/visuals/pictures/scenes.jsx).
const SCENED = ['14', '17', '19', '21', '21A', '32'];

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

/** Scroll so that a fraction of the page has been passed, and let the synced motion settle. */
async function scrollTo(page, f) {
  await page.evaluate((f) => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * f), f);
  await page.waitForTimeout(1200);
}

// ---------- the reading rules, on all 506 entries ----------

test('every part of every drawn Article is a span of its own text, exactly', () => {
  const bad = [];
  for (const s of SHAPES)
    for (const p of allParts(s)) {
      // The drawing's text is the stored text (or, for Article 395, its start: the Schedules that follow are cut off).
      if (!TEXT.get(s.n).startsWith(s.text)) bad.push(`${s.n}: the drawing's text is not the stored text`);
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

// ---------- one Article, read by scrolling ----------

test('the page holds the whole Article, word for word, clause by clause', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const n of ['19', '22', '245', '368']) {
    await page.goto('about:blank');
    await page.goto(`/#/see/${n}`);
    const steps = page.locator('.sa-step');
    await expect(steps).toHaveCount(SHAPES.find((s) => s.n === n).clauses.length);
    const shown = (await page.locator('.sa-law').allInnerTexts()).join(' ');
    const text = SHAPES.find((s) => s.n === n).text;
    expect(plain(shown)).toBe(plain(text.slice(bodyStart(text))));
  }
});

test('scrolling through a clause draws it and lights its words in order; scrolling back undoes it', async ({ page }) => {
  await page.goto('/#/see/245');
  const first = page.locator('.sa-step').first();
  const mark = (role) => first.locator(`.sa-w[data-role="${role}"]`).first().evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--mark')));
  const layer = page.locator('.sa-stage .tb-layer[data-i="0"]');
  // Read about a quarter of the way into the first clause: who is drawn, what is still to come.
  await first.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - innerHeight * 0.55));
  await page.waitForTimeout(1200);
  expect(await mark('actor')).toBeGreaterThan(0.5);
  expect(await mark('action')).toBeLessThan(0.5);
  await expect(layer).not.toHaveCSS('opacity', '0');
  // Past the clause: its words are all lit, and its drawing has made way for the next clause's.
  await page.locator('.sa-step').nth(1).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - innerHeight * 0.3));
  await page.waitForTimeout(1400);
  expect(await mark('action')).toBeGreaterThan(0.95);
  await expect(page.locator('.sa-stage .tb-layer[data-i="1"]')).not.toHaveCSS('opacity', '0');
  // Back to the top: the drawing runs back.
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1400);
  expect(await mark('action')).toBeLessThan(0.5);
});

test('an illustrated Article: its question, its scene on the first screen, run by the scroll to the end', async ({ page }) => {
  await page.goto('/#/see/21');
  const h1 = page.getByRole('heading', { level: 1 });
  await expect(h1).toHaveText('Can my life or liberty be taken away?');
  expect(words(await h1.innerText()).length).toBeLessThanOrEqual(10);
  const box = await page.locator('.sa-stage svg.sc').boundingBox();
  expect(box.y).toBeLessThan(page.viewportSize().height - 200);
  // At the top the door is still shut; at the end of the Article, the procedure's way in is drawn and named.
  await expect(page.locator('.s21-proc')).toHaveCSS('opacity', '0');
  await scrollTo(page, 1);
  await expect(page.locator('.s21-proc')).toHaveCSS('opacity', '1');
  // The draft reading comes after the Article, marked as a draft.
  const sentence = await page.locator('.pv-sentence').innerText();
  expect(words(sentence.replace('In short', '').replace('Draft — not reviewed', '')).length).toBeLessThanOrEqual(20);
  await expect(page.locator('.pv-sentence .draft-label')).toHaveText('Draft — not reviewed');
});

for (const n of SCENED) {
  test(`Article ${n}'s scene draws only its own words`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`/#/see/${n}`);
    await expect(page.locator('svg.sc')).toBeVisible();
    const law = plain(TEXT.get(n));
    // Everything written in the scene is the Article's own words, except the marks of an omitted sub-clause.
    const drawn = await page.locator('svg.sc text').evaluateAll((ts) => ts.map((t) => [...t.querySelectorAll('tspan')].map((s) => s.textContent).join(' ') || t.textContent));
    for (const d of drawn.filter((d) => !['(f)', 'omitted'].includes(d))) expect(law, `"${d}" is not in Article ${n}`).toContain(plain(d));
    // And every part of it is named by words of the Article.
    for (const w of await page.locator('svg.sc [data-words]').evaluateAll((gs) => gs.map((g) => g.dataset.words))) expect(law).toContain(plain(w));
  });
}

test('reduced motion: nothing is driven by the scroll, each clause is shown drawn beside its words', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/see/245');
  await expect(page.locator('.sa')).toHaveAttribute('data-mode', 'static');
  await expect(page.locator('.sa-stage')).toHaveCount(0);
  await expect(page.locator('.sa-step svg.sa-inline')).toHaveCount(2);
  expect(await page.locator('.sa-w').first().evaluate((el) => getComputedStyle(el).getPropertyValue('--mark').trim())).toBe('1');
  await page.goto('about:blank');
  await page.goto('/#/see/21');
  await expect(page.locator('svg.sc')).not.toHaveAttribute('data-play');
  await expect(page.locator('.s21-proc')).toHaveCSS('opacity', '1');
});

test('the drawings repeat the words, so they are hidden from assistive technology; the words are the text version', async ({ page }) => {
  await page.goto('/#/see/22');
  await expect(page.locator('.sa-stage')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByRole('list', { name: 'Article 22, clause by clause' })).toBeVisible();
  // Nothing inside the hidden stage can take focus.
  expect(await page.locator('.sa-stage :is(a, button, [tabindex])').count()).toBe(0);
});

test('every one of the 506 entries opens on its words and drawings, with no error', async ({ page }) => {
  test.setTimeout(240_000);
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && problems.push(m.text()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/see/1');
  await expect(page.locator('.sa-steps')).toBeVisible();
  const missing = [];
  for (const a of DATA.articles) {
    await page.evaluate((n) => {
      window.location.hash = `#/see/${n}`;
    }, a.n);
    await expect(page.locator('.pv-eyebrow')).toContainText(`Article ${a.n} ·`);
    const ok = a.omitted ? await page.locator('.ap-empty').count() : await page.locator('.sa-step').count();
    if (!ok) missing.push(a.n);
  }
  expect(missing).toEqual([]);
  expect(problems).toEqual([]);
});

// ---------- the wall ----------

test('the wall: all 506 entries by Part, each marked; a mark finds its Articles; a tile opens the Article', async ({ page }) => {
  await page.goto('/#/see');
  await expect(page.getByRole('heading', { level: 1, name: 'What does each Article do?' })).toBeVisible();
  await expect(page.locator('.pv-tile')).toHaveCount(506);
  await expect(page.locator('.pv-part')).toHaveCount(DATA.parts.length);
  // The illustrated Articles are marked out.
  await expect(page.locator('.pv-tile[data-scene]')).toHaveCount(SCENED.length);
  const forbids = page.getByRole('button', { name: /^Forbids/ });
  await forbids.click();
  await expect(forbids).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.pv-wall')).toHaveAttribute('data-only', 'prohibit');
  await expect(page.locator('.pv-tile[data-kind="prohibit"] a').first()).toHaveCSS('opacity', '1');
  await page.getByRole('link', { name: /^Article 21, Forbids/ }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Can my life or liberty be taken away?');
});
