// Complaint Clock measurements, against the production build (npm run preview, port 4380). Medians of RUNS fresh pages,
// at 1440 × 900 and 360 × 780, at normal CPU and 6× CPU throttling.
//   load: first paint, the answer ready, the 3D world ready;
//   drag: grabbing the world and pulling today through ten weeks over 2 s (today follows the pointer exactly);
//   step: 30 presses of → on the today handle (one day each);
//   jump: a key moment (today and the camera ease there; gates lie down or stand up);
//   search: “reply” and Enter (today moves, the camera reframes on the period, the reading card renders);
//   view: switching to the whole procedure (the camera moves; nothing is rebuilt);
//   facts: entering an admission date (the procedure is rebuilt; every dependent deadline moves).
// Results → measurements-clock.json.
// Targets are found before each measured window: Playwright's role queries run inside the page (computing accessible
// names across the document) and would otherwise be measured too — at 6× CPU they cost up to ~100 ms.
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

const browser = await chromium.launch({ channel: 'chrome' });
const out = { measured: new Date().toISOString(), runs: RUNS, browser: `Google Chrome ${browser.version()} (Playwright, headless)`, rows: [] };

async function run(cpu, width) {
  const narrow = width < 600;
  const page = await browser.newPage({ viewport: { width, height: narrow ? 780 : 900 }, isMobile: narrow, hasTouch: narrow });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.addInitScript(() => {
    new MutationObserver((_, obs) => {
      if (document.querySelector('[data-answer]')) {
        window.__answerAt = performance.now();
        obs.disconnect();
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(`${BASE}/clock`);
  await page.waitForFunction(() => window.__clock?.periodItems && window.__answerAt, null, { timeout: 120000 });
  const load = await page.evaluate(() => ({
    fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
    answerMs: Math.round(window.__answerAt),
    worldMs: Math.round(window.__clockReadyAt ?? 0),
    heapMb: +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1),
  }));
  await page.waitForTimeout(1200);
  const stage = await page.locator('[aria-roledescription="deadline world"]').boundingBox();
  const drag = await framesDuring(
    page,
    async () => {
      const y = stage.y + stage.height * 0.72;
      const x0 = stage.x + stage.width * 0.8;
      await page.mouse.move(x0, y);
      await page.mouse.down();
      await page.mouse.move(stage.x + stage.width * 0.15, y, { steps: 90 });
      await page.mouse.up();
    },
    2400,
  );
  const handle = page.getByRole('slider', { name: /^Today/ });
  await handle.focus();
  const step = await framesDuring(
    page,
    async () => {
      for (let i = 0; i < 30; i++) await page.keyboard.press('ArrowRight');
    },
    2000,
  );
  const moment = await page.getByRole('navigation', { name: 'Key moments' }).getByRole('button', { name: /^12 November 2026: Version due/ }).elementHandle();
  const jump = await framesDuring(page, () => moment.click(), 2200);
  const search = await page.locator('input[role="combobox"]:visible').elementHandle();
  await search.fill('reply');
  const searchRes = await framesDuring(page, () => search.press('Enter'), 2400);
  await page.locator('article[aria-labelledby="clock-card-title"]').getByRole('button', { name: 'Close' }).click();
  await page.waitForTimeout(1200);
  const whole = await page.locator('label:visible', { hasText: 'Whole procedure' }).elementHandle();
  const view = await framesDuring(page, () => whole.click(), 2200);
  await page.locator('summary:visible', { hasText: 'What has actually happened?' }).click();
  const admitted = await page.locator('details:visible').getByLabel('Admitted on').elementHandle();
  const facts = await framesDuring(page, () => admitted.fill('2026-09-10'), 2200);
  const heapAfter = await page.evaluate(() => +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1));
  await page.close();
  return { ...load, drag, step, jump, search: searchRes, view, facts, heapAfter };
}

for (const width of WIDTHS) {
  for (const cpu of CPUS) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await run(cpu, width));
    const row = { width, cpu: `${cpu}×` };
    for (const k of ['fcpMs', 'answerMs', 'worldMs', 'heapMb', 'heapAfter']) row[k] = median(runs.map((r) => r[k]));
    for (const k of ['drag', 'step', 'jump', 'search', 'view', 'facts']) row[k] = { median: median(runs.map((r) => r[k].median)), p95: median(runs.map((r) => r[k].p95)), worst: median(runs.map((r) => r[k].worst)) };
    out.rows.push(row);
    console.log(JSON.stringify(row));
  }
}
const g = await browser.newPage();
await g.goto(`${BASE}/`);
out.gpu = await g.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const i = gl.getExtension('WEBGL_debug_renderer_info');
  return i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
});
await browser.close();
writeFileSync(process.env.OUT ?? 'measurements-clock.json', `${JSON.stringify(out, null, 2)}\n`);
