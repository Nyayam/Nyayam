// The Nyayam prototype, measured against the production build (npm run preview, port 4380). Medians of RUNS fresh
// pages, at 1440 × 900 and 360 × 780, at normal CPU and 6× CPU throttling.
//   load:     first paint and the home page's question ready; Article 19's text ready (opened directly)
//   lenses:   moving through all six ways of reading Article 19, one click every 400 ms
//   grid:     choosing five grounds in the Structure grid (phones: the list), each marking words in the text
//   rail:     stepping through the six amendment steps in Over time
//   question: answering the six questions in order (each changes the view and the marked clauses)
//   next:     following "Where to go next" to Article 21 (time until its heading shows)
// Targets are resolved before each measured window: Playwright's role queries run inside the page and would
// otherwise be measured too. Results → measurements-nyayam.json (BASE, OUT, RUNS, WIDTHS, CPUS may be set).
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4380/#';
const RUNS = Number(process.env.RUNS ?? 5);
const WIDTHS = (process.env.WIDTHS ?? '1440,360').split(',').map(Number);
const CPUS = (process.env.CPUS ?? '1,6').split(',').map(Number);
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const stats = (f) => {
  const s = [...f].sort((a, b) => a - b);
  return { frames: s.length, median: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), worst: +s.at(-1).toFixed(1) };
};
async function framesDuring(page, act, ms) {
  await page.evaluate((ms) => {
    window.__frames = new Promise((res) => {
      const f = [];
      let last = performance.now();
      const end = last + ms;
      const tick = (t) => {
        f.push(t - last);
        last = t;
        if (t < end) requestAnimationFrame(tick);
        else res(f.slice(1));
      };
      requestAnimationFrame(tick);
    });
  }, ms);
  await act();
  return stats(await page.evaluate(() => window.__frames));
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'chrome' });
const out = { measured: new Date().toISOString(), runs: RUNS, browser: `Google Chrome ${browser.version()} (Playwright, headless)`, rows: [] };

async function run(cpu, width) {
  const narrow = width < 600;
  const page = await browser.newPage({ viewport: { width, height: narrow ? 780 : 900 }, isMobile: narrow, hasTouch: narrow });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  // Home: first paint and the question field ready.
  await page.goto(`${BASE}/`);
  await page.getByRole('searchbox').first().waitFor({ timeout: 120000 });
  const home = await page.evaluate(() => ({ fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), readyMs: Math.round(performance.now()) }));
  // Article 19 opened directly: the text ready.
  await page.goto('about:blank');
  const t0 = Date.now();
  await page.goto(`${BASE}/constitution/19`);
  await page.locator('#clause-1a').waitFor({ timeout: 120000 });
  const articleMs = Date.now() - t0;
  const heapMb = await page.evaluate(() => +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1));
  await page.waitForTimeout(800);
  const group = page.getByRole('group', { name: 'Read it as' });
  const lensHandles = [];
  for (const name of ['Meaning', 'Structure', 'Connections', 'Over time', 'In practice', 'Read']) lensHandles.push(await group.getByText(name, { exact: true }).elementHandle());
  const lenses = await framesDuring(
    page,
    async () => {
      for (const h of lensHandles) {
        await h.click();
        await pause(400);
      }
    },
    2800,
  );
  // Structure: five grounds.
  await group.getByText('Structure', { exact: true }).click();
  await page.waitForTimeout(500);
  const cells = await page.locator(narrow ? '.ground-chip' : '.grounds-mark').evaluateAll((els) => els.length);
  const cellHandles = [];
  for (let i = 0; i < Math.min(5, cells); i++) cellHandles.push(await page.locator(narrow ? '.ground-chip' : '.grounds-mark').nth(i * 3).elementHandle());
  const grid = await framesDuring(
    page,
    async () => {
      for (const h of cellHandles) {
        await h.click();
        await pause(350);
      }
    },
    2200,
  );
  // Over time: six steps.
  await group.getByText('Over time', { exact: true }).click();
  await page.waitForTimeout(500);
  const stepHandles = [];
  for (const y of ['1950', '1951', '1963', '1979', '2012', '2024']) stepHandles.push(await page.locator('.rail').getByText(y, { exact: true }).elementHandle());
  const rail = await framesDuring(
    page,
    async () => {
      for (const h of stepHandles) {
        await h.click();
        await pause(350);
      }
    },
    2600,
  );
  // Questions, in order.
  await page.getByRole('button', { name: 'Questions this page answers' }).click();
  await page.waitForTimeout(400);
  const qHandles = [];
  for (const q of ['Who has these freedoms?', 'What are the freedoms?', 'Are they absolute?', 'Can they be switched off?', 'How did the text come to read this way?', 'What can I do if a freedom is violated?']) qHandles.push(await page.getByRole('button', { name: q }).elementHandle());
  const question = await framesDuring(
    page,
    async () => {
      for (const h of qHandles) {
        await h.click();
        await pause(400);
      }
    },
    2800,
  );
  // The next legal object.
  const nextLink = await page.getByRole('region', { name: 'Where to go next' }).getByRole('link', { name: /^Article 21 / }).elementHandle();
  await nextLink.scrollIntoViewIfNeeded();
  const n0 = Date.now();
  await nextLink.click();
  await page.getByRole('heading', { level: 1, name: 'Article 21' }).waitFor();
  const nextMs = Date.now() - n0;
  const heapAfter = await page.evaluate(() => +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1));
  await page.close();
  return { ...home, articleMs, nextMs, heapMb, heapAfter, lenses, grid, rail, question };
}

for (const width of WIDTHS) {
  for (const cpu of CPUS) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await run(cpu, width));
    const row = { width, cpu: `${cpu}×` };
    for (const k of ['fcpMs', 'readyMs', 'articleMs', 'nextMs', 'heapMb', 'heapAfter']) row[k] = median(runs.map((r) => r[k]));
    for (const k of ['lenses', 'grid', 'rail', 'question']) row[k] = { median: median(runs.map((r) => r[k].median)), p95: median(runs.map((r) => r[k].p95)), worst: median(runs.map((r) => r[k].worst)) };
    out.rows.push(row);
    console.log(JSON.stringify(row));
  }
}
await browser.close();
writeFileSync(process.env.OUT ?? 'measurements-nyayam.json', `${JSON.stringify(out, null, 2)}\n`);
