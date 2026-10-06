// Measurements for the research report, against the production build (npm run preview, port 4380).
// Frame intervals are recorded with requestAnimationFrame during each concept's own motion; "6×" uses Chrome's
// CPU throttling (the project's low-end proxy profile, UX report §5). Results → measurements.json.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:4380/#';
const out = { measured: new Date().toISOString(), environment: {}, bundles: [], frames: [], atlas: [], loads: [] };

// ---------- Bundles ----------
for (const f of readdirSync('dist/assets')) {
  const buf = readFileSync(`dist/assets/${f}`);
  if (!/\.(js|css)$/.test(f)) continue;
  out.bundles.push({ file: f, kb: +(statSync(`dist/assets/${f}`).size / 1024).toFixed(1), gzipKb: +(gzipSync(buf).length / 1024).toFixed(1), brotliKb: +(brotliCompressSync(buf).length / 1024).toFixed(1) });
}
out.bundles.sort((a, b) => b.kb - a.kb);

const stats = (f) => {
  const s = [...f].sort((a, b) => a - b);
  const p = (q) => s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0;
  return { frames: s.length, median: +p(0.5).toFixed(1), p95: +p(0.95).toFixed(1), worst: +(s[s.length - 1] ?? 0).toFixed(1), over50: s.filter((x) => x > 50).length };
};

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu'] });
out.environment.browser = `Google Chrome ${browser.version()} (Playwright, headless)`;

async function newPage(throttle) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  if (throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.addInitScript(() => {
    window.__record = (ms) =>
      new Promise((resolve) => {
        const f = [];
        let last = performance.now();
        const end = last + ms;
        const tick = (t) => {
          f.push(t - last);
          last = t;
          if (t < end) requestAnimationFrame(tick);
          else resolve(f.slice(1));
        };
        requestAnimationFrame(tick);
      });
  });
  return page;
}

async function framesDuring(page, label, throttle, action, ms) {
  const rec = page.evaluate((d) => window.__record(d), ms);
  await action();
  const f = await rec;
  out.frames.push({ label, cpu: throttle ? `${throttle}×` : '1×', ...stats(f) });
}

for (const throttle of [0, 6]) {
  const page = await newPage(throttle);
  // Plain Sight: the unfold (GSAP Flip over ~200 words).
  await page.goto(`${BASE}/plain-sight`, { waitUntil: 'networkidle' });
  await page.getByText('(7) “consumer” means any person who—').waitFor();
  await framesDuring(page, 'Plain Sight: unfold (FLIP + Web Animations, ~200 words)', throttle, () => page.getByText('Unfolded', { exact: true }).click(), 1600);
  // Situation Map: re-centre (Motion springs, ~40 nodes and edges).
  await page.goto(`${BASE}/situation-map`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(600);
  await framesDuring(page, 'Situation Map: re-centre (Motion layout)', throttle, () => page.locator('aside button:has-text("Consumer")').first().click(), 1500);
  // Route: line drawing after an answer (Motion pathLength).
  await page.goto(`${BASE}/route`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await framesDuring(page, 'Route: draw the line (Motion pathLength)', throttle, () => page.locator('input[inputmode=numeric]').fill('45000'), 1200);
  // Complaint Clock: play (GSAP tween driving React).
  await page.goto(`${BASE}/clock`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  await framesDuring(page, 'Complaint Clock: play (GSAP → React, SVG lanes)', throttle, () => page.getByRole('button', { name: 'Play the procedure' }).click(), 3000);
  // Layers (rebuilt as temporal strata) has its own, fuller measurement: scripts/measure-layers.mjs. Here, one
  // comparable motion: a key-date jump that eases the date plane through the strata.
  await page.goto(`${BASE}/layers`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__strata?.pieces);
  await page.waitForTimeout(2200);
  await framesDuring(page, 'Layers: a key-date jump (three.js strata)', throttle, () => page.getByRole('navigation', { name: 'Key dates' }).getByRole('button', { name: /^1 January 2027/ }).click(), 2000);
  await page.close();
}

// Atlas: renderer × load, a 3-second camera sweep each, at 1× and 6× CPU.
for (const throttle of [0, 6]) {
  for (const renderer of ['three.js (WebGPU or WebGL 2)', 'Canvas 2D']) {
    for (const load of ['None', '+10,000', '+50,000']) {
      const page = await newPage(throttle);
      const t0 = Date.now();
      await page.goto(`${BASE}/atlas`, { waitUntil: 'networkidle' });
      await page.getByText(/Drawn with/).waitFor({ timeout: 60000 });
      const ready = Date.now() - t0;
      await page.getByText('Renderer research').click();
      if (renderer === 'Canvas 2D') await page.getByText('Canvas 2D', { exact: true }).click();
      if (load !== 'None') await page.getByText(load, { exact: true }).click();
      await page.waitForTimeout(load === '+50,000' ? 4000 : 1500);
      await page.getByText(/Drawn with/).waitFor();
      const backend = (await page.getByText(/Drawn with/).textContent()).replace('Drawn with ', '').replace(', on demand', '');
      await page.getByRole('button', { name: /Measure a 3-second camera sweep/ }).click();
      await page.locator('table.tabular tbody tr').first().waitFor({ timeout: 60000 });
      const cells = await page.locator('table.tabular tbody tr').first().locator('td').allTextContents();
      out.atlas.push({ cpu: throttle ? `${throttle}×` : '1×', renderer: backend, points: cells[1], arcs: cells[2], median: cells[3], p95: cells[4], worst: cells[5], readyMs: load === 'None' ? ready : undefined });
      await page.close();
    }
  }
}

// Load: time from navigation to useful content, per page (1× and 6× CPU; local server, no network throttling).
for (const throttle of [0, 6]) {
  for (const [route, ready] of [
    ['/', 'h1'],
    ['/plain-sight', 'text=(7) “consumer” means any person who—'],
    ['/situation-map', 'text=Defective product, refund refused'],
    ['/route', 'text=How much did you pay?'],
    ['/clock', 'text=Days since you filed'],
    ['/layers', '[data-summary]'],
    ['/atlas', 'text=/Drawn with/'],
  ]) {
    const page = await newPage(throttle);
    const t0 = Date.now();
    await page.goto(`${BASE}${route}`);
    await page.locator(ready).first().waitFor({ timeout: 60000 });
    const fcp = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null);
    out.loads.push({ route, cpu: throttle ? `${throttle}×` : '1×', readyMs: Date.now() - t0, fcpMs: fcp && Math.round(fcp) });
    await page.close();
  }
}

await browser.close();
writeFileSync('measurements.json', `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify({ frames: out.frames, atlas: out.atlas, loads: out.loads, bundles: out.bundles.slice(0, 8) }, null, 1));
