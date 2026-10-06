// Layers measurements, against the production build (npm run preview, port 4380). Medians of RUNS fresh pages, at
// 1440 × 900 and 360 × 780, at normal CPU and 6× CPU throttling.
//   load: first paint, question and summary ready, the 3D strata ready;
//   scrub: dragging the date thumb from 2019 to 2027 over 2 s (the plane follows the pointer exactly);
//   jump: a key-date button (the plane eases through the strata, seams flash);
//   inspect: opening a core (the column slides out, the camera moves, the reading card renders);
//   topic: switching to Value limits (the strata are laid down again).
// Results → measurements-layers.json (BASE and OUT may be overridden to measure another build).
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
      if (document.querySelector('[data-summary]')) {
        window.__summaryAt = performance.now();
        obs.disconnect();
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(`${BASE}/layers`);
  await page.waitForFunction(() => window.__strata?.pieces && window.__summaryAt, null, { timeout: 120000 });
  const load = await page.evaluate(() => ({
    fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
    summaryMs: Math.round(window.__summaryAt),
    strataMs: Math.round(window.__strataReadyAt ?? 0),
    heapMb: +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1),
  }));
  await page.waitForTimeout(2200); // the deposition
  const thumb = page.getByRole('slider');
  const box = await thumb.boundingBox();
  const track = await page.evaluate(() => {
    const s = window.__strata;
    return { top: s.axisAt(Date.UTC(2027, 11, 1)).y, bottom: s.axisAt(Date.UTC(2019, 7, 1)).y, stage: document.querySelector('[aria-roledescription="legal strata"]').getBoundingClientRect().top };
  });
  const scrub = await framesDuring(
    page,
    async () => {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, track.stage + track.bottom, { steps: 20 });
      await page.mouse.move(box.x + box.width / 2, track.stage + track.top, { steps: 60 });
      await page.mouse.up();
    },
    2400,
  );
  const jumpTo = await page.getByRole('navigation', { name: 'Key dates' }).getByRole('button', { name: /^1 January 2027/ }).elementHandle();
  const jump = await framesDuring(page, () => jumpTo.click(), 2200);
  const core = await page.getByRole('region', { name: /strata as a table/ }).getByRole('button', { name: 'r. 4(5)' }).elementHandle();
  await core.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const inspect = await framesDuring(page, () => core.click(), 2200);
  await page.getByRole('button', { name: /Close this provision/ }).click();
  await page.waitForTimeout(1200);
  const valueLimits = await page.locator('label:visible', { hasText: 'Value limits' }).elementHandle();
  await valueLimits.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  const topic = await framesDuring(page, () => valueLimits.click(), 2600);
  const heapAfter = await page.evaluate(() => +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1));
  await page.close();
  return { ...load, scrub, jump, inspect, topic, heapAfter };
}

for (const width of WIDTHS) for (const cpu of CPUS) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await run(cpu, width));
  const row = { width, cpu: `${cpu}×` };
  for (const k of ['fcpMs', 'summaryMs', 'strataMs', 'heapMb', 'heapAfter']) row[k] = median(runs.map((r) => r[k]));
  for (const k of ['scrub', 'jump', 'inspect', 'topic']) row[k] = { median: median(runs.map((r) => r[k].median)), p95: median(runs.map((r) => r[k].p95)), worst: median(runs.map((r) => r[k].worst)) };
  out.rows.push(row);
  console.log(JSON.stringify(row));
}
const g = await browser.newPage();
await g.goto(`${BASE}/`);
out.gpu = await g.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const i = gl.getExtension('WEBGL_debug_renderer_info');
  return i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
});
await browser.close();
writeFileSync(process.env.OUT ?? 'measurements-layers.json', `${JSON.stringify(out, null, 2)}\n`);
