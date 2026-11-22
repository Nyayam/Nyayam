// The Nyayam prototype: one product organised around legal objects. These checks walk the flow — Home → Article 19 →
// the exact words → the questions it answers → a plain reading → the deeper views it has → the next legal object →
// Where it lives — and check the rules: the law's words first and verbatim, Nyayam's words always labelled, a view
// only where there is something in it, honest gaps, keyboard, reduced motion, 360 px. Also the Constitution's front
// door, Find's named matches, and the four fixes made before the comprehension study (NYAYAM_EXPERIENCE_AUDIT §F).
// Runs on desktop Chrome and a 360 px phone (playwright.config.js).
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

const h1 = (page) => page.getByRole('heading', { level: 1 });
const view = (page, k) => page.locator(`.deeper-item[data-view="${k}"]`);
const views = (page) => page.locator('.deeper-item').evaluateAll((els) => els.map((e) => e.dataset.view));
const desk = (page) => page.getByRole('list', { name: 'The text, clause by clause' });
const clause = (page, id) => page.locator(`#clause-${id}`);
const narrow = (page) => page.viewportSize().width < 768;

test('the complete flow: Article 19 → the law, its questions, its deeper views → the next Article → where it lives', async ({ page }) => {
  // The home page is the product's landing page (its own checks: e2e/home.spec.js). It names Articles as text
  // (DEC-065), so the flow starts at the Article itself.
  await page.goto('/#/constitution/19');
  await expect(h1(page)).toHaveText('Article 19');
  await expect(page.getByRole('navigation', { name: 'Where this is in the law' })).toContainText('Part III Fundamental Rights');

  // The exact words come first; a defined word points to where it is defined.
  await expect(clause(page, '1a')).toContainText('(a) to freedom of speech and expression;');
  await expect(clause(page, '2')).toContainText('“the State” is defined in Article 12');
  // Only the views Article 19 has something for, each named by the question it answers.
  expect(await views(page)).toEqual(['meaning', 'structure', 'connections', 'time', 'practice']);
  await expect(view(page, 'structure')).toContainText('Which grounds may limit which freedom?');

  // In plain words, clause by clause: Nyayam's words beside each clause — every one labelled.
  await view(page, 'meaning').click();
  const notes = desk(page).locator('.note');
  await expect(notes.first()).toBeVisible();
  const count = await notes.count();
  expect(count).toBeGreaterThan(10);
  expect(await desk(page).locator('.note .draft-label').count()).toBe(count);
  await expect(clause(page, '1')).toContainText('Article 21, by contrast, speaks of every person.');

  // Structure: a ground in the grid lights its exact words in the text.
  await view(page, 'structure').click();
  await (narrow(page) ? page.getByRole('button', { name: /^The security of the State/ }) : page.getByRole('button', { name: /^\(2\): “the security of the State”/ })).click();
  await expect(clause(page, '2')).toHaveAttribute('data-focus', '');
  await expect(clause(page, '2').locator('.m-focus')).toHaveText('the security of the State');
  // The grid sits above the text: the lit words are brought into view.
  await expect(clause(page, '2').locator('.m-focus')).toBeInViewport();

  // What acts on it: what switches it off, in its own words, quoted once.
  await view(page, 'connections').click();
  const r358 = page.locator('.rel-item').filter({ has: page.getByRole('link', { name: /switches off\s*Article 358/ }) });
  await expect(r358).toContainText('“nothing in article 19 shall restrict the power of the State');
  await expect(r358).toContainText('Draft — not reviewed');
  await expect(page.getByText('“nothing in article 19 shall restrict the power of the State', { exact: false })).toHaveCount(1);

  // How its words changed: only what the edition's footnotes give; the rest is a gap.
  await view(page, 'time').click();
  const rail = page.locator('.rail');
  await rail.getByText('1950', { exact: true }).click();
  await expect(clause(page, '2')).toContainText('Earlier words not in the registered sources');
  await expect(clause(page, '1c')).not.toContainText('co-operative');
  await rail.getByText('1963', { exact: true }).click();
  await expect(clause(page, '2').locator('ins.t-new')).toContainText('the sovereignty and integrity of India');
  // In 1963, clause (5) still read "sub-clauses (d), (e) and (f)": the law as it then was, not struck through.
  await expect(clause(page, '5').locator('.t-earlier')).toContainText('sub-clauses (d), (e) and (f)');
  await expect(clause(page, '5').locator('del')).toHaveCount(0);
  await rail.getByText('1979', { exact: true }).click();
  await expect(clause(page, '5').locator('del.t-removed')).toContainText('sub-clauses (d), (e) and (f)');
  await expect(clause(page, '5').locator('ins.t-new')).toContainText('sub-clauses (d) and (e)');
  await rail.getByText('2012', { exact: true }).click();
  await expect(clause(page, '1c').locator('ins.t-new')).toContainText('or co-operative societies');
  await expect(page.locator('.figure')).toContainText('Ins. by the Constitution (Ninety-seventh Amendment) Act, 2011, s. 2 (w.e.f. 8-2-2012).');

  // In a life: an illustrative situation lights the words it engages; no outcome, no invented case law.
  await view(page, 'practice').click();
  await page.locator('.practice-choice', { hasText: 'A peaceful march is stopped by an order' }).click();
  await expect(clause(page, '1b')).toHaveAttribute('data-focus', '');
  await expect(clause(page, '3')).toHaveAttribute('data-focus', '');
  await expect(page.locator('.practice-detail')).toContainText('What it leaves open');
  await expect(page.getByRole('region', { name: 'Important cases' })).toContainText('Nyayam holds no reviewed case material yet');

  // Back to the exact words.
  await page.getByRole('button', { name: 'Back to the exact words' }).first().click();
  await expect(page.locator('.law-kicker')).toBeVisible();

  // The next legal object, by relation.
  await page.getByRole('region', { name: 'Where to go next' }).getByRole('link', { name: /^Article 21 / }).click();
  await expect(h1(page)).toHaveText('Article 21');
  await expect(page.getByRole('navigation', { name: 'Where this is in the law' })).toContainText('Right to Freedom');

  // Where it lives: the atlas, opened on the Article — without the retired History lens.
  await page.getByRole('link', { name: 'Open the atlas at Article 21' }).click();
  await expect(h1(page)).toHaveText('Where Article 21 lives');
  await expect(page.getByRole('heading', { name: 'Article 21', level: 2 })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('group', { name: 'Height shows' }).getByText('History', { exact: true })).toHaveCount(0);
  await expect(page.locator('#relief-history')).toHaveCount(0);
  await page.getByRole('link', { name: /^Back to Article 21/ }).click();
  await expect(h1(page)).toHaveText('Article 21');
});

test('a question marks its words in the text and offers the view that explains it further', async ({ page }) => {
  await page.goto('/#/constitution/19?q=absolute');
  await expect(h1(page)).toHaveText('Article 19');
  const lead = page.getByRole('region', { name: 'The question you came with' });
  await expect(lead).toContainText('No. Clauses (2) to (6) let the State make laws imposing reasonable restrictions');
  await expect(lead).toContainText('Draft — not reviewed');
  for (const id of ['2', '3', '4', '5', '6']) await expect(clause(page, id)).toHaveAttribute('data-focus', '');
  // The law is shown as it is (not switched to another view) …
  await expect(page.locator('.law-kicker')).toBeVisible();
  await lead.getByRole('button', { name: 'Show me the words' }).click();
  await expect(clause(page, '2')).toBeInViewport();
  // … and the view that explains it further is one tap away.
  await lead.getByRole('button', { name: 'Go deeper: Which grounds may limit which freedom?' }).click();
  await expect(view(page, 'structure')).toHaveAttribute('aria-pressed', 'true');
  // Another question, from the list after the law.
  await page.getByRole('button', { name: 'Can they be switched off?' }).click();
  await expect(page.locator('.questions .answer')).toContainText('Article 358');
});

test('Find names the question it matched before the reader follows it — including a paraphrase', async ({ page }) => {
  await page.goto('/#/understand'); // the front door's own field (the header's Find field has the same label)
  await page.locator('#door-ask').fill('Is freedom of speech absolute?');
  await page.keyboard.press('Enter');
  const match = page.getByRole('region', { name: 'The closest question Nyayam holds' });
  await expect(match).toContainText('Is freedom of speech absolute?');
  await expect(match).toContainText('Article 19, clauses (1)(a) and (2)');
  await expect(match).toContainText('this match has not been checked by a legal reviewer');
  await match.getByRole('link', { name: /Read the answer/ }).click();
  await expect(h1(page)).toHaveText('Article 19');
  await expect(page.locator('.answer')).toContainText('No. Clauses (2) to (6)');

  // A natural paraphrase the old look-up missed.
  await page.goto('about:blank');
  await page.goto('/#/ask?q=can the government ban a book');
  await expect(match).toContainText('Can the State restrict what I say, write or publish?');
  await expect(match).toContainText('Matched because your question mentions “ban” and “book”');
  await match.getByRole('link', { name: /Read the answer/ }).click();
  await expect(h1(page)).toHaveText('Article 19');
  for (const id of ['1a', '2']) await expect(clause(page, id)).toHaveAttribute('data-focus', '');

  // An Article by number goes straight there; a situation in everyday words is named first.
  await page.goto('about:blank');
  await page.goto('/#/constitution');
  if (narrow(page)) await page.locator('.find-toggle').click();
  await page.getByRole('searchbox', { name: 'What would you like to understand?' }).fill('article 32');
  await page.keyboard.press('Enter');
  await expect(h1(page)).toHaveText('Article 32');
  if (narrow(page)) await page.locator('.find-toggle').click();
  await page.getByRole('searchbox', { name: 'What would you like to understand?' }).first().fill('the shop refused to refund a faulty product');
  await page.keyboard.press('Enter');
  await match.getByRole('link', { name: /Read the answer/ }).click();
  await expect(h1(page)).toHaveText('A faulty product, and the seller refuses a refund');
});

test('Find says plainly when it has nothing, and lists places when there are several', async ({ page }) => {
  await page.goto('/#/ask?q=zebra');
  await expect(page.getByText('No Article’s heading or text contains “zebra”.')).toBeVisible();
  await page.goto('about:blank');
  await page.goto('/#/ask?q=election');
  await expect(page.getByRole('heading', { name: /Articles whose heading contains “election”/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^324 / })).toBeVisible();
  // A new search from the results page is a new results page.
  await page.getByRole('searchbox', { name: 'What would you like to understand?' }).last().fill('zebra');
  await page.keyboard.press('Enter');
  await expect(page.getByText('No Article’s heading or text contains “zebra”.')).toBeVisible();
});

test('the Constitution’s front door: one field, four questions, the Preamble, the whole document as a map', async ({ page }) => {
  await page.goto('/#/understand');
  await expect(h1(page)).toHaveText('What would you like to understand?');
  await expect(page.locator('#door-ask')).toBeVisible();
  const start = page.getByRole('region', { name: 'Start with a question' });
  await expect(start.getByRole('link')).toHaveCount(4);
  await expect(page.locator('.door-preamble-text')).toContainText('WE, THE PEOPLE OF INDIA, having solemnly resolved');
  await expect(page.locator('.door-amend')).toHaveCount(2);
  await expect(page.locator('.door-cell')).toHaveCount(506);
  await page.getByText('All 26 Parts').click();
  await expect(page.locator('.door-part')).toHaveCount(26);
  // An example of Find shows the named match.
  await page.getByRole('link', { name: 'Can the government ban a book?' }).click();
  await expect(page.getByRole('region', { name: 'The closest question Nyayam holds' })).toContainText('Can the State restrict what I say, write or publish?');
  // An entry question opens the Article with its own question answered and its words marked.
  await page.goto('about:blank');
  await page.goto('/#/understand');
  await start.getByRole('link', { name: /Can I be held without a reason\?/ }).click();
  await expect(h1(page)).toHaveText('Article 21');
  await expect(page.getByRole('region', { name: 'The question you came with' })).toContainText('according to procedure established by law');
  expect(await axe(page)).toEqual([]);
});

test('a view appears only where the Article has something for it; what is missing is said once', async ({ page }) => {
  for (const [n, expected] of [['21', ['meaning', 'structure', 'connections', 'practice']], ['14', ['meaning', 'structure', 'connections', 'practice']], ['32', ['meaning', 'structure', 'connections', 'practice']], ['358', ['connections']]]) {
    await page.goto('about:blank');
    await page.goto(`/#/constitution/${n}`);
    await expect(h1(page)).toHaveText(`Article ${n}`);
    expect(await views(page), `Article ${n}`).toEqual(expected);
  }
  // 358 has no explanation and no checked history: said once, not shown as empty views.
  await expect(page.getByText('Not yet explained in this prototype.')).toBeVisible();
  await expect(desk(page)).toContainText('nothing in article 19 shall restrict the power of the State');
  await expect(page.getByText(/footnotes have not yet been checked by hand for this Article/)).toBeVisible();
  await view(page, 'connections').click();
  await expect(page.getByRole('region', { name: 'It mentions' }).getByRole('link', { name: /Article 19/ })).toBeVisible();
  // An address naming a view the Article does not have shows the exact words.
  await page.goto('about:blank');
  await page.goto('/#/constitution/21?lens=time');
  await expect(page.locator('.law-kicker')).toBeVisible();
});

for (const n of ['21', '14', '32']) {
  test(`Article ${n} uses the same pattern, with its honest gaps`, async ({ page }) => {
    await page.goto(`/#/constitution/${n}`);
    await expect(h1(page)).toHaveText(`Article ${n}`);
    await expect(page.locator('.art-section .article-meaning')).toContainText('Draft — not reviewed');
    await expect(page.locator('.law-note')).toContainText(`The edition prints no amendment marks in Article ${n}`);
    await view(page, 'structure').click();
    await expect(page.locator('.anatomy-part').first()).toBeVisible();
    await page.locator('.anatomy-part').first().click();
    await expect(page.locator('.desk .m-focus').first()).toBeVisible();
    await expect(page.getByRole('region', { name: 'Important cases' })).toContainText('Nyayam holds no reviewed case material yet');
  });
}

test('keyboard: the page index, the deeper views and the questions are reachable and move focus where they lead', async ({ page }) => {
  await page.goto('/#/constitution/19');
  await page.getByRole('navigation', { name: 'On this page' }).getByRole('button', { name: 'Go deeper' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Go deeper', level: 2 })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(view(page, 'meaning')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(view(page, 'meaning')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.art-law')).toBeFocused();
  await page.getByRole('button', { name: 'Who has these freedoms?' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.questions .answer')).toContainText('Citizens.');
});

test('reduced motion: nothing animates; every state is reached at once', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/constitution/19?lens=structure');
  const t = await page.locator('.question').first().evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(parseFloat(t)).toBeLessThan(0.02);
  await view(page, 'time').click();
  await page.locator('.rail').getByText('1951', { exact: true }).click();
  await expect(clause(page, '2').locator('ins.t-new').first()).toBeVisible();
  await context.close();
});

test('every view of Article 19 is axe clean, and so is a question', async ({ page }) => {
  await page.goto('/#/constitution/19');
  expect(await axe(page), 'read').toEqual([]);
  for (const k of ['meaning', 'structure', 'connections', 'time', 'practice']) {
    await view(page, k).click();
    await page.waitForTimeout(400);
    expect(await axe(page), k).toEqual([]);
  }
  await page.getByRole('button', { name: 'Are they absolute?' }).click();
  await page.waitForTimeout(400); // let the pressed state's colour transition finish
  expect(await axe(page), 'question').toEqual([]);
});

test('the grounds grid is a real table; on phones the same facts are a list', async ({ page }) => {
  await page.goto('/#/constitution/19?lens=structure');
  if (narrow(page)) {
    await expect(page.getByRole('table')).toHaveCount(0);
    await expect(page.locator('.grounds-card')).toHaveCount(7);
  } else {
    const table = page.getByRole('table');
    await expect(table.getByRole('rowheader')).toHaveCount(12);
    await expect(table.locator('thead').getByRole('columnheader')).toHaveCount(8);
  }
});

test('no view scrolls the page sideways (360 px and desktop), and neither does the front door', async ({ page }) => {
  const over = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  for (const n of ['19', '21', '32', '358']) {
    await page.goto('about:blank');
    await page.goto(`/#/constitution/${n}`);
    expect(await over(), `${n} read`).toBeLessThanOrEqual(0);
    for (const k of await views(page)) {
      await view(page, k).click();
      expect(await over(), `${n} ${k}`).toBeLessThanOrEqual(0);
    }
  }
  for (const r of ['/understand', '/ask?q=can the government ban a book']) {
    await page.goto('about:blank');
    await page.goto(`/#${r}`);
    expect(await over(), r).toBeLessThanOrEqual(0);
  }
});

test('360 px: the law comes first — within the first screen — and each explanation sits under its clause', async ({ page }) => {
  test.skip(!narrow(page), 'phone layout');
  for (const n of ['19', '21', '14']) {
    await page.goto('about:blank');
    await page.goto(`/#/constitution/${n}`);
    const first = await page.locator('.desk-law').first().boundingBox();
    expect(first.y, `Article ${n}`).toBeLessThan(page.viewportSize().height * 0.6);
  }
  // Arriving with a question: the answer first, and the law still starts within the first screen.
  await page.goto('about:blank');
  await page.goto('/#/constitution/19?q=absolute');
  expect((await page.locator('.desk-law').first().boundingBox()).y).toBeLessThan(page.viewportSize().height);
  // A lit clause's bar sits beside its words, not over them.
  const row = await clause(page, '2').boundingBox();
  const words = await clause(page, '2').locator('.desk-law').boundingBox();
  expect(words.x).toBeGreaterThanOrEqual(row.x + 8);
  // The frame is one line of status and one bar; Find opens from a button.
  expect((await page.locator('main').boundingBox()).y).toBeLessThan(110);
  await expect(page.getByRole('searchbox', { name: 'What would you like to understand?' })).toBeHidden();
  await page.locator('.find-toggle').click();
  await expect(page.getByRole('searchbox', { name: 'What would you like to understand?' })).toBeFocused();
  await page.goto('about:blank');
  await page.goto('/#/constitution/19?lens=meaning');
  const law = await clause(page, '1a').locator('.desk-law').boundingBox();
  const note = await clause(page, '1a').locator('.desk-margin').boundingBox();
  expect(note.y).toBeGreaterThan(law.y + law.height - 1);
  expect(Math.abs(note.x - law.x)).toBeLessThan(16);
});

test('the Constitution index: every Part, the explained Articles marked, a Part opened from the trail', async ({ page }) => {
  await page.goto('/#/constitution');
  await expect(page.locator('.part')).toHaveCount(26);
  const row = page.getByRole('link', { name: /^19 Protection of certain rights/ });
  await expect(row).toContainText('explained');
  await page.goto('about:blank');
  await page.goto('/#/constitution?part=XVIII');
  await expect(page.locator('#part-XVIII details')).toHaveAttribute('open', '');
});

test('a situation opens on what you can do; its trail leads to the front door; the Clock has no retired overview', async ({ page }) => {
  await page.goto('/#/situations/defective-product');
  await expect(h1(page)).toHaveText('A faulty product, and the seller refuses a refund');
  const seeAs = page.getByRole('group', { name: 'See it as' });
  await expect(seeAs.getByRole('radio').first()).toBeChecked();
  await expect(seeAs.getByText('Where to file, and whether you are in time', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Start from what happened' })).toHaveAttribute('href', '#/understand');
  await seeAs.getByText('What happens after you file', { exact: true }).click();
  await expect(page.locator('[aria-roledescription="deadline world"]')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Whole procedure', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await page.getByRole('link', { name: 'Start from what happened' }).click();
  await expect(h1(page)).toHaveText('What would you like to understand?');
});

test('leaving Layers raises no error (it read a detached element on the way out)', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [from, to] of [['/rules/e-commerce', '/constitution/19'], ['/layers', '/atlas']]) {
    await page.goto(`/#${from}`);
    await page.waitForTimeout(2500);
    await page.evaluate((to) => { window.location.hash = to; }, to);
    await page.waitForTimeout(1200);
  }
  expect(errors).toEqual([]);
});

// The journey the comprehension study starts from: the homepage's main invitation opens the front door, and the reader
// moves through Articles 19, 21 and 14 by the page's own links, back (with the browser) to the front door, and on to a
// situation. Each stop: no sideways scroll, axe clean; the whole way: no page error. Once by pointer, once by keyboard
// with reduced motion.
async function journey(page, go) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const stop = async (name) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBeLessThanOrEqual(0);
    expect(await axe(page), name).toEqual([]);
  };
  const door = 'What would you like to understand?';
  await page.goto('/#/');
  // The home page is the product's landing page, which links no research page; the prototype's header names the way in.
  const cta = page.getByRole('navigation', { name: 'Explore' }).getByRole('link', { name: 'Understand the law' });
  await expect(cta).toHaveAttribute('href', '#/understand');
  await go(cta);
  await expect(h1(page)).toHaveText(door);
  await stop('front door');
  await go(page.getByRole('region', { name: 'Start with a question' }).getByRole('link', { name: /Can I say what I think\?/ }));
  await expect(h1(page)).toHaveText('Article 19');
  await expect(page.getByRole('region', { name: 'The question you came with' })).toContainText('No. Clauses (2) to (6)');
  await stop('Article 19');
  await go(page.getByRole('region', { name: 'Where to go next' }).getByRole('link', { name: /^Article 21 / }));
  await expect(h1(page)).toHaveText('Article 21');
  await stop('Article 21');
  // Article 21 does not link to 14; its trail's Part does, through the index.
  await go(page.getByRole('navigation', { name: 'Where this is in the law' }).getByRole('link', { name: /^Part III/ }));
  await expect(page.locator('#part-III details')).toHaveAttribute('open', '');
  await go(page.getByRole('link', { name: /^14 Equality before law/ }));
  await expect(h1(page)).toHaveText('Article 14');
  await stop('Article 14');
  // Back to the front door the way a reader would: no Article page links to it, so the browser's Back.
  for (let i = 0; i < 6 && (await h1(page).textContent()) !== door; i++) await page.goBack();
  await expect(h1(page)).toHaveText(door);
  await go(page.getByRole('region', { name: 'Start from what happened' }).getByRole('link', { name: /The shop won’t refund a faulty product/ }));
  await expect(h1(page)).toHaveText('A faulty product, and the seller refuses a refund');
  await stop('situation');
  expect(errors).toEqual([]);
}

test('the journey by pointer: Home → front door → Article 19 → 21 → 14 → back to the front door → a situation', async ({ page }) => {
  await journey(page, async (link) => {
    await link.scrollIntoViewIfNeeded();
    await link.click();
  });
});

test('the journey by keyboard, with reduced motion', async ({ browser }, testInfo) => {
  const { viewport, isMobile, hasTouch } = testInfo.project.use;
  const context = await browser.newContext({ baseURL: testInfo.project.use.baseURL, viewport, isMobile, hasTouch, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await journey(page, async (link) => {
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press('Enter');
  });
  await context.close();
});
