// The Nyayam prototype: one product organised around legal objects. These checks walk the flow the brief asks for —
// Home → Article 19 → Read → Meaning → Structure → Connections → Over time → In practice → the next legal object →
// Where it lives — and check the rules: the law's words primary and verbatim, Nyayam's words always labelled, honest
// gaps, keyboard, reduced motion, 360 px. Runs on desktop Chrome and a 360 px phone (playwright.config.js).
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
const lens = (page, name) => page.getByRole('group', { name: 'Read it as' }).getByText(name, { exact: true });
const desk = (page) => page.getByRole('list', { name: 'The text, clause by clause' });
const clause = (page, id) => page.locator(`#clause-${id}`);
const narrow = (page) => page.viewportSize().width < 768;

test('the complete flow: Home → Article 19 → six ways of reading → the next Article → where it lives', async ({ page }) => {
  await page.goto('/#/');
  await expect(h1(page)).toHaveText('WE, THE PEOPLE OF INDIA,');
  // The home page's story ends at the Articles Nyayam explains (its own checks: e2e/home.spec.js).
  await page.getByRole('link', { name: /^Article 19 Protection of certain rights/ }).click();
  await expect(h1(page)).toHaveText('Article 19');
  await expect(page.getByRole('navigation', { name: 'Where this is in the law' })).toContainText('Part III Fundamental Rights');

  // Read: the exact words; a defined word points to where it is defined.
  await expect(clause(page, '1a')).toContainText('(a) to freedom of speech and expression;');
  await expect(clause(page, '2')).toContainText('“the State” is defined in Article 12');

  // Meaning: Nyayam's words beside each clause — every one labelled.
  await lens(page, 'Meaning').click();
  const notes = desk(page).locator('.note');
  await expect(notes.first()).toBeVisible();
  const count = await notes.count();
  expect(count).toBeGreaterThan(10);
  expect(await desk(page).locator('.note .draft-label').count()).toBe(count);
  await expect(clause(page, '1')).toContainText('Article 21, by contrast, speaks of every person.');

  // Structure: a ground in the grid lights its exact words in the text.
  await lens(page, 'Structure').click();
  await (narrow(page) ? page.getByRole('button', { name: /^The security of the State/ }) : page.getByRole('button', { name: /^\(2\): “the security of the State”/ })).click();
  await expect(clause(page, '2')).toHaveAttribute('data-focus', '');
  await expect(clause(page, '2').locator('.m-focus')).toHaveText('the security of the State');

  // Connections: what switches it off, in its own words.
  await lens(page, 'Connections').click();
  const r358 = page.locator('.rel-item').filter({ has: page.getByRole('link', { name: /switches off\s*Article 358/ }) });
  await expect(r358).toContainText('“nothing in article 19 shall restrict the power of the State');
  await expect(r358).toContainText('Draft — not reviewed');

  // Over time: only what the edition's footnotes give; the rest is a gap.
  await lens(page, 'Over time').click();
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

  // In practice: a situation lights the words it engages; no outcome, no invented case law.
  await lens(page, 'In practice').click();
  await page.locator('.practice-choice', { hasText: 'A peaceful march is stopped by an order' }).click();
  await expect(clause(page, '1b')).toHaveAttribute('data-focus', '');
  await expect(clause(page, '3')).toHaveAttribute('data-focus', '');
  await expect(page.locator('.practice-detail')).toContainText('What it leaves open');
  await expect(page.getByRole('region', { name: 'Important cases' })).toContainText('Nyayam holds no reviewed case material yet');

  // The next legal object, by relation.
  await page.getByRole('region', { name: 'Where to go next' }).getByRole('link', { name: /^Article 21 / }).click();
  await expect(h1(page)).toHaveText('Article 21');
  await expect(page.getByRole('navigation', { name: 'Where this is in the law' })).toContainText('Right to Freedom');

  // Where it lives: the atlas, opened on the Article.
  await page.getByRole('link', { name: 'Open the atlas at Article 21' }).click();
  await expect(h1(page)).toHaveText('Where Article 21 lives');
  await expect(page.getByRole('heading', { name: 'Article 21', level: 2 })).toBeVisible({ timeout: 15000 });
  await page.getByRole('link', { name: /^Back to Article 21/ }).click();
  await expect(h1(page)).toHaveText('Article 21');
});

test('asking a question goes to the place that answers it, with the words it rests on marked', async ({ page }) => {
  await page.goto('/#/');
  await page.getByRole('searchbox', { name: 'What would you like to understand?' }).fill('Is freedom of speech absolute?');
  await page.keyboard.press('Enter');
  await expect(h1(page)).toHaveText('Article 19');
  await expect(page.locator('.answer')).toContainText('No. Clauses (2) to (6) let the State make laws imposing reasonable restrictions');
  await expect(page.locator('.answer')).toContainText('Draft — not reviewed');
  await expect(lens(page, 'Structure').locator('input')).toBeChecked();
  for (const id of ['2', '3', '4', '5', '6']) await expect(clause(page, id)).toHaveAttribute('data-focus', '');
  await page.getByRole('button', { name: 'Show me the words' }).click();
  await expect(clause(page, '2')).toBeInViewport();
  // The next question in the reading order changes the view and the marked words.
  await page.getByRole('button', { name: /^Next question: Can they be switched off\?/ }).click();
  await expect(lens(page, 'Connections').locator('input')).toBeChecked();
  // An Article by number, and a situation in everyday words.
  await page.getByRole('searchbox', { name: 'What would you like to understand?' }).last().fill('article 32');
  await page.keyboard.press('Enter');
  await expect(h1(page)).toHaveText('Article 32');
  await page.getByRole('searchbox', { name: 'What would you like to understand?' }).last().fill('the shop refused to refund a faulty product');
  await page.keyboard.press('Enter');
  await expect(h1(page)).toHaveText('A faulty product, and the seller refuses a refund');
});

test('ask says plainly when it has nothing, and lists places when there are several', async ({ page }) => {
  await page.goto('/#/ask?q=zebra');
  await expect(page.getByText('No Article’s heading or text contains “zebra”.')).toBeVisible();
  await page.goto('about:blank');
  await page.goto('/#/ask?q=election');
  await expect(page.getByRole('heading', { name: /Articles whose heading contains “election”/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /^324 / })).toBeVisible();
});

test('keyboard: the ways of reading are a radio group; questions, grid and rail are reachable', async ({ page }) => {
  await page.goto('/#/constitution/19');
  const read = lens(page, 'Read').locator('input');
  await read.focus();
  await page.keyboard.press('ArrowRight');
  await expect(lens(page, 'Meaning').locator('input')).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(lens(page, 'Structure').locator('input')).toBeChecked();
  const toggle = page.getByRole('button', { name: 'Questions this page answers' });
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Who has these freedoms?' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.answer')).toContainText('Citizens.');
  await expect(lens(page, 'Read').locator('input')).toBeChecked();
});

test('reduced motion: nothing animates; every state is reached at once', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/#/constitution/19?lens=structure');
  const t = await page.locator('.lens').first().evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(parseFloat(t)).toBeLessThan(0.02);
  await lens(page, 'Over time').click();
  await page.locator('.rail').getByText('1951', { exact: true }).click();
  await expect(clause(page, '2').locator('ins.t-new').first()).toBeVisible();
  await context.close();
});

test('an Article without a teaching record shows its exact text and says what it lacks', async ({ page }) => {
  await page.goto('/#/constitution/358');
  await expect(h1(page)).toHaveText('Article 358');
  await expect(page.getByText('Not yet explained in this prototype.')).toBeVisible();
  await expect(desk(page)).toContainText('nothing in article 19 shall restrict the power of the State');
  await lens(page, 'Connections').click();
  await expect(page.getByRole('region', { name: 'It mentions' }).getByRole('link', { name: /Article 19/ })).toBeVisible();
  await lens(page, 'Over time').click();
  await expect(page.getByText(/footnotes have not yet been checked by hand for this Article/)).toBeVisible();
  await lens(page, 'Meaning').click();
  await expect(page.getByText(/Not yet explained\. This Article has no reviewed or draft explanation/)).toBeVisible();
});

for (const n of ['21', '14', '32']) {
  test(`Article ${n} uses the same template, with its honest gaps`, async ({ page }) => {
    await page.goto(`/#/constitution/${n}`);
    await expect(h1(page)).toHaveText(`Article ${n}`);
    await expect(page.locator('.article-meaning')).toContainText('Draft — not reviewed');
    await lens(page, 'Structure').click();
    await expect(page.locator('.anatomy-part').first()).toBeVisible();
    await page.locator('.anatomy-part').first().click();
    await expect(page.locator('.desk .m-focus').first()).toBeVisible();
    await lens(page, 'Over time').click();
    await expect(page.getByText(`The edition prints no amendment marks in Article ${n}`)).toBeVisible();
    await lens(page, 'In practice').click();
    await expect(page.getByRole('region', { name: 'Important cases' })).toContainText('Nyayam holds no reviewed case material yet');
  });
}

test('every way of reading Article 19 is axe clean', async ({ page }) => {
  await page.goto('/#/constitution/19');
  for (const name of ['Read', 'Meaning', 'Structure', 'Connections', 'Over time', 'In practice']) {
    await lens(page, name).click();
    await page.waitForTimeout(400);
    expect(await axe(page), name).toEqual([]);
  }
  await page.getByRole('button', { name: 'Questions this page answers' }).click();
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

test('no way of reading scrolls the page sideways (360 px and desktop)', async ({ page }) => {
  for (const n of ['19', '21', '32', '358']) {
    await page.goto('about:blank');
    await page.goto(`/#/constitution/${n}`);
    for (const name of ['Read', 'Meaning', 'Structure', 'Connections', 'Over time', 'In practice']) {
      await lens(page, name).click();
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(over, `${n} ${name}`).toBeLessThanOrEqual(0);
    }
  }
});

test('360 px: each explanation sits under the clause it explains', async ({ page }) => {
  test.skip(!narrow(page), 'phone layout');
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

test('a situation is one object with the research worlds as its ways of seeing it', async ({ page }) => {
  await page.goto('/#/situations/defective-product');
  await expect(h1(page)).toHaveText('A faulty product, and the seller refuses a refund');
  await page.getByRole('group', { name: 'See it as' }).getByText('What happens after you file', { exact: true }).click();
  await expect(page.locator('[aria-roledescription="deadline world"]')).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
});
