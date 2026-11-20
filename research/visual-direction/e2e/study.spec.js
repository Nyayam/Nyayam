// The comprehension study's instrument (src/study, STUDY_PROTOCOL.md): a moderator creates a session; the participant
// answers on the condition pages; pointing to clauses, the two-voices task on a grey page and the illustration question
// are recorded and scored; everything exports from this device. Also: condition A is plain text with no Nyayam words.
// Desktop Chrome and a 360 px phone.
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
const bar = (page) => page.getByRole('complementary', { name: 'Study' });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('nyayam-study.sessions') ?? '[]'));

test.beforeEach(async ({ page }) => {
  await page.goto('/#/study');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test('a session in the Nyayam condition: clauses pointed to, the two voices on a grey page, the illustration question', async ({ page }) => {
  // Participant 2 reads Article 19 with Nyayam first (order B·19, then A·21).
  await page.getByLabel('Participant number').fill('2');
  await expect(page.getByText('Order for participant 2: B · Article 19, then A · Article 21')).toBeVisible();
  await page.getByRole('button', { name: 'Create and hand over' }).click();
  await bar(page).getByRole('button', { name: 'Open Article 19' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Article 19');
  const answer = bar(page).getByPlaceholder('Your answer, in your own words');
  const next = () => bar(page).getByRole('button', { name: /Next question|Finish this Article/ }).click();

  // 1. What it protects: an answer, and the words pointed to (taps on the text select clauses, nothing else).
  await answer.fill('Freedoms such as speech, for citizens');
  await bar(page).getByRole('button', { name: /Point to the words/ }).click();
  await page.locator('#clause-1').click();
  await page.locator('#clause-1a').click();
  await expect(page.locator('#clause-1a')).toHaveAttribute('data-study-picked', '');
  await bar(page).getByRole('button', { name: 'Done' }).click();
  await bar(page).getByText('4', { exact: true }).click();
  await next();
  // 2. Limits, pointed to clause (2). 3. The statement.
  await answer.fill('It can be limited by law');
  await bar(page).getByRole('button', { name: /Point to the words/ }).click();
  await page.locator('#clause-2').click();
  await bar(page).getByRole('button', { name: 'Done' }).click();
  await next();
  await bar(page).getByLabel('False').check();
  await next();
  // 4. The two voices: the page turns grey; the first tap is the law, the second Nyayam's explanation.
  await expect(page.locator('html')).toHaveAttribute('data-study-grey', '');
  await page.locator('.desk-law').nth(1).click();
  await page.locator('.art-section .article-meaning').click();
  await expect(page.locator('html')).not.toHaveAttribute('data-study-grey', '');
  await expect(bar(page)).toContainText('Both chosen.');
  await next();
  // 5. The illustration question.
  await bar(page).getByLabel('No, an illustration').check();
  await next();

  const [s] = await stored(page);
  expect(s.device.kind).toBe(page.viewportSize().width < 600 ? 'phone' : 'laptop');
  expect(s.answers.map((a) => a.task)).toEqual(['protects', 'limits', 'statement', 'voices', 'example']);
  expect(s.answers[0].clauses.sort()).toEqual(['1', '1a']);
  expect(s.answers[0].confidence).toBe(4);
  expect(s.answers[3].roles.law.role).toBe('law');
  expect(s.answers[3].roles.explanation.role).toBe('explanation');
  expect(s.answers[4].value).toBe('illustration');
  expect(s.answers.every((a) => a.c === 'B' && a.n === '19' && a.ms >= 0)).toBe(true);

  // The console scores what it can, and exports.
  await page.goto('/#/study');
  await page.locator('.study-session summary').click();
  await expect(page.locator('.study-answers')).toContainText('Pointed to: 1, 1a (supports the answer)');
  await expect(page.locator('.study-answers')).toContainText('Scored automatically: correct');
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export all (CSV)' }).click()]);
  const csv = readFileSync(await download.path(), 'utf8');
  expect(csv.split('\n')).toHaveLength(6);
  expect(csv).toContain('"voices"');
  expect(await axe(page)).toEqual([]);
});

test('condition A is the plain text: the same clauses, no Nyayam explanation, no views, no questions', async ({ page }) => {
  await page.goto('/#/study/plain/19');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Article 19');
  await expect(page.locator('#clause-1a')).toContainText('(a) to freedom of speech and expression;');
  await expect(page.locator('#clause-2')).toBeVisible();
  for (const nyayam of ['.note', '.draft-label', '.deeper-item', '.question', '.article-meaning']) await expect(page.locator(nyayam)).toHaveCount(0);
  await expect(page.getByText('Nyayam')).toHaveCount(0);
  await page.getByRole('link', { name: 'Contents' }).click();
  await expect(page.locator('.plain-part')).toHaveCount(26);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  expect(await axe(page)).toEqual([]);
});
