// Probe (research debugging aid): focus an Article and list long frames relative to the click,
// with long tasks, so their cause can be found. Usage: node scripts/probe-relief.mjs [article]
import { chromium } from '@playwright/test';
const n = process.argv[2] ?? '21';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
await page.goto('http://127.0.0.1:4380/#/relief', { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__relief);
await page.waitForTimeout(800);
if (process.env.WARM) {
  // Warm-up: focus another Article first, so first-use costs (fonts, raster of the reading panel) are excluded.
  await page.locator('[aria-label="Reading panel"]').getByRole('button', { name: /^Article 14 / }).first().click();
  await page.waitForTimeout(2500);
  await page.getByRole('button', { name: 'Constitution', exact: true }).click();
  await page.waitForTimeout(1500);
}
await page.evaluate(() => {
  window.__lt = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask' });
  window.__f = [];
  let l = performance.now();
  const t = (x) => { window.__f.push([Math.round(x), +(x - l).toFixed(1)]); l = x; if (window.__f.length < 900) requestAnimationFrame(t); };
  requestAnimationFrame(t);
});
const t0 = await page.evaluate(() => performance.now());
await page.locator('[aria-label="Reading panel"]').getByRole('button', { name: new RegExp(`^Article ${n} `) }).first().click();
await page.waitForTimeout(3200);
const r = await page.evaluate(() => ({ f: window.__f, lt: window.__lt }));
const f = r.f.map((x) => x[1]).sort((a, b) => a - b);
console.log('frames', f.length, 'median', f[f.length >> 1], 'p95', f[Math.floor(f.length * 0.95)], 'worst', f.at(-1));
console.log('long frames (ms after click, duration):', JSON.stringify(r.f.filter((x) => x[1] > 25).map(([t, d]) => [Math.round(t - t0), d])));
console.log('long tasks:', JSON.stringify(r.lt.map(([t, d]) => [Math.round(t - t0), d])));
console.log(JSON.stringify(await page.evaluate(() => { const s = window.__relief; return { lifted: s.inst.filter((i) => i.tlift > 0).length, tubes: (s.tubeSpecs || []).map((t) => t.built).length }; })));
console.log('GPU:', await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'); const i = gl.getExtension('WEBGL_debug_renderer_info'); return i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); }));
await browser.close();
