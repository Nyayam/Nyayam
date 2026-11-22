// The landing page, "The Hand and the Word": Nyayam's one landing page, the product's own (frontend/src/landing;
// DEC-065, DEC-066), which the lab shows at #/ (src/nyayam/Landing.jsx). These checks walk the story:
// the opening words → 1930 → a demand and a right → the Assembly → B. R. Ambedkar, the Draft and the many who
// changed and signed it → the hand-written Preamble lifting into print → the living framework → the questions → the
// story in six lines → Nyayam. They check that what the page shows is the sources'
// own words and real, sourced images; that scrolling (or the keyboard) changes what it should; that the WebGL moment
// has a working fallback; that the text stays light; and that the story survives reduced motion, a 360 px phone and
// a screen reader's view. Desktop Chrome and a 360 px phone. The words and images are also checked against their
// sources without a browser in nyayam-content.spec.js.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
async function axe(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] });
    return r.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${v.id}: ${v.nodes.length} (${v.nodes[0]?.target})`);
  });
}

const json = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const excerpts = json('../src/data/landing-excerpts.json').excerpts;
const register = json('../../../frontend/src/landing/register.json');
const index = json('../src/nyayam/data/constitution-index.json');
const byN = Object.fromEntries(json('../src/data/constitution.json').articles.map((a) => [a.n, a.text]));
const plain = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const narrow = (page) => page.viewportSize().width < 1024;
const running = (page) => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length);
/** The section holding a scene (there are two stages), and the frame on its stage now. */
const stageOf = (page, id) => page.locator('section', { has: page.locator(`#hp-scene-${id}`) });
const onStage = (page, id) => stageOf(page, id).locator('.hp-frame[data-on]');

async function open(page) {
  await page.goto('/#/');
  await expect(page.locator('h1')).toHaveText('WE, THE PEOPLE OF INDIA,', { timeout: 15000 });
}
/** Bring a step's words to the reading line: 40 % down the screen, or below the Assembly's stage on phones. */
async function reach(page, selector) {
  const line = narrow(page) && selector.startsWith('#hp-scene') ? 0.8 : 0.4;
  await page.locator(selector).evaluate((el, line) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - innerHeight * line + 40), line);
  await expect(page.locator(selector)).toHaveAttribute('data-current', '');
}
/** Scroll to a fraction of the way through the manuscript section. */
async function through(page, f) {
  await page.locator('.hp-hand').evaluate((el, f) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + f * (el.offsetHeight - innerHeight)), f);
}

test('the story: seven movements in order, Nyayam only at the end, and every image a real, local one with a description', async ({ page }) => {
  await open(page);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.locator('main h2').allTextContents()).toEqual([
    'First, a struggle.',
    'Then, an Assembly.',
    'B. R. Ambedkar',
    'From the hand, the law.',
    'A living framework.',
    'Its words answer yours.',
    'The Constitution belongs to everyone. Understanding it should too.',
    'Sources and images',
  ]);
  // Nyayam is not the hero of the history: nothing before the last movement names it.
  const text = await page.locator('main').textContent();
  expect(text.slice(0, text.indexOf('The working of a Constitution'))).not.toContain('Nyayam');
  // The Constitution was made by many: the page never says one person wrote it.
  expect(text).not.toMatch(/Ambedkar wrote|wrote the Constitution|author of the Constitution|father of the Constitution|architect of the Constitution/i);
  // Images: all from this site (no remote or generated source); each one a reader meets has a description; the
  // stage's copies are decoration (aria-hidden) beside scenes that carry the caption as text.
  const imgs = await page.locator('main img').evaluateAll((els) => els.map((e) => ({ src: e.getAttribute('src'), alt: e.getAttribute('alt'), hidden: Boolean(e.closest('[aria-hidden="true"]')) })));
  expect(imgs.length).toBeGreaterThanOrEqual(3);
  for (const i of imgs) {
    expect(i.src).toMatch(/^\/assets\/.+\.webp$/);
    if (!i.hidden) expect(i.alt.length).toBeGreaterThan(10);
  }
  // Eleven scenes have an image and three an inset (two portraits, one page): each carries its caption as text.
  await expect(page.locator('.hp-scene .hp-credit-line')).toHaveCount(14);
});

test('visual first: no screen at 360 px (or desktop) carries a wall of text', async ({ page }) => {
  await open(page);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const counts = [];
  for (let y = 0; y < total; y += Math.round(page.viewportSize().height / 2)) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await page.waitForTimeout(120);
    counts.push(
      await page.evaluate(() => {
        // Words a reader can see: text on screen, outside decoration (aria-hidden) and closed disclosures.
        const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
        const r = document.createRange();
        let words = 0;
        for (let n = walker.nextNode(); n; n = walker.nextNode()) {
          const el = n.parentElement;
          if (!el || !n.textContent.trim() || el.closest('[aria-hidden="true"], .sr-only')) continue;
          const d = el.closest('details');
          if (d && !d.open && !el.closest('summary')) continue;
          r.selectNodeContents(n);
          const rects = [...r.getClientRects()];
          const on = rects.filter((x) => x.bottom > 0 && x.top < innerHeight && x.width > 0).length;
          if (on) words += Math.round((n.textContent.trim().split(/\s+/).length * on) / rects.length);
        }
        return words;
      }),
    );
  }
  // The densest screen is the Preamble itself (the law's own 85 words); everywhere else is far lighter.
  expect(Math.max(...counts)).toBeLessThanOrEqual(125);
  expect([...counts].sort((a, b) => a - b)[counts.length >> 1]).toBeLessThanOrEqual(70);
});

test('every quotation on the page is its source’s own words; every name in the register is the record’s', async ({ page }) => {
  await open(page);
  const shown = await page.evaluate(() =>
    [...document.querySelectorAll('[data-src], [data-article]')].map((el) => {
      const c = el.cloneNode(true);
      c.querySelectorAll('[data-ed]').forEach((e) => e.remove()); // markers shown beside the words (1976)
      return { src: el.dataset.src, n: el.dataset.article, text: c.textContent.replace(/^…/, '') };
    }),
  );
  expect(shown.length).toBeGreaterThan(45);
  const bad = [];
  for (const s of shown) {
    for (const part of s.text.split(' … ')) {
      const ok = s.n ? plain(byN[s.n]).includes(plain(part)) : excerpts.some((e) => e.source === s.src && e.passage.includes(plain(part)));
      if (!ok) bad.push(`${s.n ? `Article ${s.n}` : s.src}: ${part.slice(0, 80)}`);
    }
  }
  expect(bad).toEqual([]);
  expect(await page.locator('[data-register]').allTextContents()).toEqual(register.provinces.flatMap((p) => p.names));
});

test('the Assembly: its stage puts each scene’s image, or the register with the people it is about, on screen', async ({ page }) => {
  await open(page);
  await expect(page.locator('.hp-frame')).toHaveCount(17);
  const on = onStage(page, 'first');
  await reach(page, '#hp-scene-first');
  await expect(on).toHaveCount(1);
  await expect(on.locator('.hp-frame-count')).toHaveText('01 / 17');
  await reach(page, '#hp-scene-register');
  await expect(on).toHaveAttribute('data-kind', 'register');
  await expect(on.locator('.hp-field')).toHaveAttribute('data-signed', '');
  await expect(page.locator('#hp-scene-register')).toContainText('207 members sign its register on the first day.');
  // Voices from the debate: the speakers lit in the register, their words in the scene.
  await reach(page, '#hp-scene-voices');
  await expect(on).toHaveAttribute('data-kind', 'field');
  await expect(on.locator('.hp-field-name[data-lit]')).toHaveText(['Mrs. Hansa Mehta, M.L.C.', 'Mr. Jaipal Singh.']);
  await expect(page.locator('#hp-scene-voices figcaption')).toHaveText(['Hansa Mehta', 'Jaipal Singh']);
  if (narrow(page)) {
    // On a phone the register's other entries are lines, not 7.5 px text; the two speakers are written out, large
    // enough to read, and both above the field's fade.
    await expect(on.locator('.hp-field-name:not([data-lit]) .hp-field-t').first()).toBeHidden();
    const field = await on.locator('.hp-field').boundingBox();
    for (const name of await on.locator('.hp-field-name[data-lit]').all()) {
      const b = await name.boundingBox();
      expect(parseFloat(await name.evaluate((e) => getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16);
      expect(b.y + b.height).toBeLessThan(field.y + field.height * 0.72);
    }
  }
  // The committee: the five named members the register holds, the Chairman-to-be brightest.
  await reach(page, '#hp-scene-committee');
  await expect(on.locator('.hp-frame-count')).toHaveText('06 / 17');
  await expect(on.locator('.hp-field-name[data-lit]')).toHaveCount(5);
  await expect(on.locator('.hp-field-name[data-lit="first"]')).toHaveText('Dr. B. R. Ambedkar.');
  await expect(on.locator('img')).toHaveCount(1); // Begum Aizaz Rasul
  if (narrow(page)) {
    // On a phone: his name, readable, clear of the portrait beside the register.
    const name = await on.locator('.hp-field-name[data-lit="first"]').boundingBox();
    const inset = await on.locator('.hp-frame-inset-solo').boundingBox();
    const field = await on.locator('.hp-field').boundingBox();
    expect(name.x + name.width).toBeLessThanOrEqual(inset.x);
    expect(name.y + name.height).toBeLessThan(field.y + field.height * 0.72);
  }
  await page.locator('#hp-scene-committee summary').click();
  await expect(page.locator('#hp-scene-committee')).toContainText('Five of the seven are in the first day’s register, lit on the stage; Saiyid Mohd. Saadulla and Sir B. L. Mitter are not.');
  // On a phone the current scene's words are on screen, below the stage, while its image is on the stage.
  if (narrow(page)) await expect(page.locator('#hp-scene-committee .hp-line')).toBeInViewport();
});

test('B. R. Ambedkar: his portrait and role, the Draft he signed and introduced, and the credit he gave to others', async ({ page }) => {
  await open(page);
  const chair = page.locator('.hp-chair');
  await chair.scrollIntoViewIfNeeded();
  await expect(page.getByRole('heading', { name: 'B. R. Ambedkar' })).toBeVisible();
  await expect(chair.locator('.hp-chair-role')).toHaveText('Chairman of the Drafting Committee');
  await expect(chair.locator('.hp-chair-years')).toHaveText('1947–1949');
  await expect(chair.locator('img')).toHaveAttribute('alt', /B\. R\. Ambedkar/);
  await expect(chair.locator('.hp-credit-line')).toContainText('Undated in its source');
  const on = onStage(page, 'gazette');
  await reach(page, '#hp-scene-gazette');
  await expect(on).toHaveAttribute('data-kind', 'document');
  await expect(on.locator('img')).toHaveCount(2); // the Gazette's notice, and the letter's close
  await reach(page, '#hp-scene-moves');
  await expect(page.locator('#hp-scene-moves .hp-voice-quote blockquote')).toHaveText('I introduce the Draft Constitution as settled by the Drafting Committee and move that it be taken into consideration.');
  // 7,635 amendments tabled, one mark each, drawn on a canvas; the moved ones lit in gold.
  await reach(page, '#hp-scene-amendments');
  await expect(on).toHaveAttribute('data-kind', 'amendments');
  await expect(page.locator('#hp-scene-amendments .hp-figure')).toHaveText(['7,635', '2,473']);
  await expect
    .poll(
      () =>
        on.locator('canvas').evaluate((c) => {
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let gold = 0;
          for (let i = 0; i < d.length; i += 4) if (d[i] > 180 && d[i + 2] < 140) gold++;
          return gold;
        }),
      { timeout: 5000 },
    )
    .toBeGreaterThan(1000);
  await reach(page, '#hp-scene-velayudhan');
  await expect(on.locator('.hp-field-name[data-lit]')).toHaveText(['Shrimati Dakshayani Velayudan, M.L.C. (Cochin).']);
  await reach(page, '#hp-scene-blank');
  await expect(on.locator('.hp-doc-mark')).toHaveCount(2);
  await expect(page.locator('#hp-scene-blank .hp-answer')).toHaveText('this twenty-sixth day of November, 1949');
  // One to many: the committee photograph draws back from its Chairman to the people his own words credit.
  await reach(page, '#hp-scene-credit');
  await expect(on).toHaveAttribute('data-kind', 'zoom');
  await expect(on.locator('.hp-zoom-label')).toHaveText(['B. R. Ambedkar', 'B. N. Rau', 'S. N. Mukherjee']);
  await expect(page.locator('#hp-scene-credit .hp-voice-quote blockquote')).toHaveText('The credit that is given to me does not really belong to me.');
  await expect.poll(() => on.locator('.hp-zoom-label').last().evaluate((e) => getComputedStyle(e).opacity), { timeout: 6000 }).toBe('1');
  await page.locator('#hp-scene-credit summary').click();
  await expect(page.locator('#hp-scene-credit')).toContainText('date not established');
});

test('then the Constitution: adopted, signed, and lettered by hand', async ({ page }) => {
  await open(page);
  const on = onStage(page, 'adopted');
  await reach(page, '#hp-scene-adopted');
  await expect(on).toHaveAttribute('data-kind', 'words');
  await reach(page, '#hp-scene-hands');
  await expect(page.locator('#hp-scene-hands')).toContainText('Ammu Swaminathan');
  await reach(page, '#hp-scene-makers');
  await expect(on.locator('.hp-frame-count')).toHaveText('17 / 17');
  await expect(page.locator('#hp-scene-makers')).toContainText('Calligraphed by Prem Behari Narain Raizada');
  await expect(page.locator('#hp-scene-makers')).toContainText('Illuminated by Shri Nandalal Bose and other artists of Santiniketan');
  if (narrow(page)) await expect(page.locator('#hp-scene-makers .hp-line')).toBeInViewport();
});

test('before Nyayam, the story in six lines: four in the past, beside images already met; two in the present', async ({ page }) => {
  await open(page);
  const arc = page.locator('.hp-arc');
  await arc.scrollIntoViewIfNeeded();
  await expect(arc.locator('li')).toHaveText(['They fought.', 'They debated.', 'They drafted.', 'They adopted it.', 'We live under it.', 'We should understand it.']);
  await expect(arc.locator('img')).toHaveCount(4);
  await expect(arc).toHaveAttribute('data-seen', '');
  await expect.poll(() => arc.locator('li').last().evaluate((e) => getComputedStyle(e).opacity), { timeout: 5000 }).toBe('1');
  // Then the problem, said once, and Nyayam as the answer.
  const bridge = page.locator('.hp-bridge');
  await expect(bridge.locator('.hp-bridge-turn')).toHaveText('Its words are not always easy to understand.');
  const order = await bridge.evaluate((b) => [...b.querySelectorAll('.hp-ambedkar, .hp-bridge-turn, #hp-bridge-title')].map((e) => e.id || e.className));
  expect(order).toEqual(['hp-ambedkar', 'hp-bridge-turn', 'hp-bridge-title']);
});

test('the hand-written Preamble lifts into print (WebGL), with the 1976 changes marked; the button switches it', async ({ page }) => {
  await open(page);
  await through(page, 0);
  const hand = page.locator('.hp-hand');
  await expect(hand).toHaveAttribute('data-gl', '', { timeout: 15000 });
  // The canvas fills its frame (OGL writes its own inline size; a 300 × 150 canvas was a real regression).
  const sizes = await page.evaluate(() => {
    const c = document.querySelector('.hp-hand-canvas').getBoundingClientRect();
    const f = document.querySelector('.hp-hand-frame').getBoundingClientRect();
    return [Math.round(c.width), Math.round(f.width), Math.round(c.height), Math.round(f.height)];
  });
  expect(sizes[0]).toBe(sizes[1]);
  expect(sizes[2]).toBe(sizes[3]);
  // A phone takes the 720 px page (it is also the texture): the 1,336 px one only cost upload time there.
  if (narrow(page) && page.viewportSize().width < 600) expect(await page.locator('.hp-hand-img').evaluate((i) => i.currentSrc)).toContain('manuscript-preamble-720');
  await expect(hand).toHaveAttribute('data-shown', 'hand');
  await expect(page.locator('.hp-hand-state')).toHaveText('1949 · hand-lettered, illuminated');
  await through(page, 0.8);
  await expect(hand).toHaveAttribute('data-shown', 'print');
  await expect(page.locator('.hp-print')).toHaveAttribute('data-marked', '');
  await expect(page.locator('.hp-amend')).toHaveText(['SOVEREIGN SOCIALIST SECULAR DEMOCRATIC REPUBLIC 1976', 'unity and integrity of the Nation 1976'].map((t) => new RegExp(t.replace(/ 1976$/, '').replace(/ /g, '\\s*'))));
  await page.getByRole('button', { name: 'Show the hand-written page' }).click();
  await expect(hand).toHaveAttribute('data-shown', 'hand');
  await page.getByRole('button', { name: 'Show the printed text' }).click();
  await expect(hand).toHaveAttribute('data-shown', 'print');
});

test('without WebGL the same moment works: the page image stays, and the two states crossfade', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/.test(type) ? null : original.call(this, type, ...rest);
    };
  });
  await open(page);
  await through(page, 0.05);
  const hand = page.locator('.hp-hand');
  await page.waitForTimeout(1500);
  await expect(hand).not.toHaveAttribute('data-gl', '');
  await expect(page.locator('.hp-hand-img')).toBeVisible();
  expect(await page.locator('.hp-hand-img').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await through(page, 0.8);
  await expect(hand).toHaveAttribute('data-shown', 'print');
  await expect.poll(() => page.locator('.hp-hand-img').evaluate((e) => getComputedStyle(e).opacity)).toBe('0');
  await expect(page.locator('.hp-print-text')).toContainText('SOVEREIGN SOCIALIST SECULAR DEMOCRATIC REPUBLIC');
});

test('the living framework: one mark per entry; the steps and the questions light what they name', async ({ page }) => {
  await open(page);
  await expect(page.locator('.hp-cell')).toHaveCount(index.articles.length);
  await expect(page.locator('.hp-cell[data-k="omitted"]')).toHaveCount(index.articles.filter((a) => a.omitted).length);
  const cap = page.locator('.hp-map-cap');
  await reach(page, '[data-step="amended"]');
  await expect(page.locator('.hp-map')).toHaveAttribute('data-amended', '');
  await expect(page.locator('[data-step="amended"]')).toContainText(`${index.articles.filter((a) => a.marked).length} of the ${index.articles.filter((a) => !a.omitted).length} Articles in force`);
  await reach(page, '[data-step="kind-rights"]');
  await expect(cap).toHaveText('Part III, Fundamental Rights: 30 entries');
  await reach(page, '[data-step="q-court"]');
  await expect(cap).toHaveText('Articles 32 and 226');
  await expect(page.locator('.hp-cell[data-lit]')).toHaveCount(2);
});

test('keyboard: Begin leads into the story, focus drives the stage, and the invitation starts with the reader’s situation', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Begin' }).focus();
  await page.keyboard.press('Enter');
  const first = page.getByRole('heading', { name: 'First, a struggle.' });
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport();
  // Tabbing to a scene's "Sources" makes that scene current, without scrolling by hand.
  await page.locator('#hp-scene-signed summary').focus();
  await expect(page.locator('#hp-scene-signed')).toHaveAttribute('data-current', '');
  await expect(onStage(page, 'signed').locator('.hp-frame-count')).toHaveText('15 / 17');
  await page.keyboard.press('Enter');
  await expect(page.locator('#hp-scene-signed details')).toHaveAttribute('open', '');
  await expect(page.locator('#hp-scene-signed')).toContainText('(The Honourable Shri Jawaharlal Nehru then signed the copies of the Constitution.)');
  // The questions: the refund one is the product's first situation and leads into it; the others are answered by
  // Articles, which the landing page names as text (DEC-065).
  await expect(page.getByRole('link', { name: 'Can I say what I think?' })).toHaveCount(0);
  await expect(page.getByText('Can I say what I think?', { exact: true })).toBeAttached();
  await page.getByRole('link', { name: 'The shop won’t refund a faulty product.' }).focus();
  await expect(page.locator('.hp-map-cap')).toHaveText('Article 245');
  // The end of the story is the start of the product: the reader's own situation. (In the lab, /start opens the
  // prototype's consumer situation; in the product app it is the citizen flow.)
  await page.getByRole('link', { name: 'Start with your situation', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText('A faulty product, and the seller refuses a refund');
});

test('reduced motion: the same story in steps — nothing animates, no WebGL, every state still reachable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  for (const o of await page.locator('.hp-word').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))) expect(o).toBe('1');
  expect(await page.locator('.hp-carry').first().evaluate((e) => getComputedStyle(e).backgroundSize)).toMatch(/^100% /);
  await expect.poll(() => running(page)).toBe(0); // the 0.01 ms transitions reduced motion leaves settle within a frame or two
  await reach(page, '#hp-scene-register');
  await expect.poll(() => running(page)).toBe(0); // the 0.01 ms transitions reduced motion leaves settle within a frame or two
  await expect(onStage(page, 'register')).toHaveAttribute('data-kind', 'register');
  // The portrait's name and the committee photograph's names are simply there; the photograph does not zoom.
  await page.locator('.hp-chair').scrollIntoViewIfNeeded();
  expect(await page.locator('.hp-chair-surname').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await reach(page, '#hp-scene-credit');
  await expect.poll(() => running(page)).toBe(0);
  expect(await onStage(page, 'credit').locator('.hp-zoom-label').first().evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  await expect(onStage(page, 'credit').locator('.hp-zoom-photo')).toHaveCSS('scale', 'none');
  await through(page, 0.2);
  await page.waitForTimeout(800);
  await expect(page.locator('.hp-hand')).not.toHaveAttribute('data-gl', '');
  await expect(page.locator('.hp-hand')).toHaveAttribute('data-shown', 'hand');
  await through(page, 0.8);
  await expect(page.locator('.hp-hand')).toHaveAttribute('data-shown', 'print');
  await expect.poll(() => running(page)).toBe(0); // the 0.01 ms transitions reduced motion leaves settle within a frame or two
  // The six closing lines are all there at once.
  await page.locator('.hp-arc').scrollIntoViewIfNeeded();
  for (const o of await page.locator('.hp-arc-line').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))) expect(o).toBe('1');
});

test('the lab’s own reduced-motion setting works on the home page too', async ({ page }) => {
  await page.addInitScript(() => window.localStorage.setItem('nyayam-lab.reduceMotion', 'on'));
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
  expect(await page.locator('.hp-carry').first().evaluate((e) => getComputedStyle(e).backgroundSize)).toMatch(/^100% /);
  for (const o of await page.locator('.hp-word').evaluateAll((els) => els.map((e) => getComputedStyle(e).opacity))) expect(o).toBe('1');
});

test('touch and small screens: every control is at least 44 px, and nothing overflows', async ({ page }) => {
  await open(page);
  for (const sel of ['#hp-scene-committee summary', '.hp-hand-trail summary']) await page.locator(sel).click();
  const small = await page.locator('.hp-story').evaluate((root) =>
    [...root.querySelectorAll('a, button, input, select, textarea, summary')]
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 1 && r.height > 1)
      .filter(({ r }) => r.width < 44 || r.height < 44)
      .map(({ el, r }) => `${el.tagName} "${el.textContent.trim().slice(0, 40)}" ${Math.round(r.width)}×${Math.round(r.height)}`),
  );
  expect(small).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('accessibility: no serious axe violations through the story', async ({ page }) => {
  await open(page);
  await page.waitForTimeout(2000);
  expect(await axe(page)).toEqual([]);
  for (const s of ['#hp-scene-register', '#hp-scene-voices', '#hp-scene-amendments', '#hp-scene-credit', '#hp-scene-hands']) {
    await reach(page, s);
    await page.waitForTimeout(1200);
    expect(await axe(page)).toEqual([]);
  }
  for (const f of [0.05, 0.85]) {
    await through(page, f);
    await page.waitForTimeout(1200);
    expect(await axe(page)).toEqual([]);
  }
  await page.locator('.hp-chair').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('link', { name: 'Start with your situation', exact: true }).scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500); // the six closing lines arrive one by one
  expect(await axe(page)).toEqual([]);
});
