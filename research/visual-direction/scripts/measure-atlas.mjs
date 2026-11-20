// Atlas II measurements, against the production build (npm run preview, port 4380):
//  1. the technology lab: each renderer in a fresh page, at 1× and 6× CPU (5 runs each, medians reported);
//  2. bundle cost per technology: the brotli size of each implementation and everything it imports;
//  3. the immersive Atlas itself (#/relief): load, first and warm focus, search, History lens; 1× and 6× CPU,
//     and load over a slow network. ONLY=relief re-measures just this part and keeps the lab results.
// Results → measurements-atlas.json.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:4380/#';
const RUNS = Number(process.env.RUNS ?? 5);
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const ONLY = process.env.ONLY;
const previous = existsSync('measurements-atlas.json') ? JSON.parse(readFileSync('measurements-atlas.json', 'utf8')) : {};
const out = { ...previous, measured: new Date().toISOString(), runs: RUNS, bundles: previous.bundles ?? {}, lab: previous.lab ?? [], relief: [] };

// ---------- Bundle cost per technology (transitive static imports, excluding the shared data module) ----------
const br = (file) => brotliCompressSync(readFileSync(`dist/${file}`)).length / 1024;
function closure(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);
  for (const imp of manifest[key]?.imports ?? []) closure(imp, seen);
  return seen;
}
for (const [id, key] of Object.entries({
  'three-webgl': 'src/concepts/techlab/three-webgl.js',
  'three-webgpu': 'src/concepts/techlab/three-webgpu.js',
  r3f: 'src/concepts/techlab/r3f.jsx',
  ogl: 'src/concepts/techlab/ogl.js',
})) {
  // Renderer-specific cost only: the shared lab page, runtime helpers, React and the data are excluded.
  const shared = /constitution|scene|index|react-dom|react-|TechLab|rolldown-runtime|jsx-runtime|preload-helper|model-/;
  const files = [...closure(key)].map((k) => manifest[k].file).filter((f) => !shared.test(f) || f.includes('r3f'));
  out.bundles[id] = { brotliKb: +files.reduce((s, f) => s + br(f), 0).toFixed(1), files };
}

// Atlas II: what opening the page costs (its route, the Constitution data, the reading panel) and what the 3D
// space adds on top, loaded only after the page is usable. And the lab's own entry, for comparison.
const filesOf = (key) => [...closure(key)].map((k) => manifest[k].file);
const kb = (files) => +files.reduce((s, f) => s + br(f), 0).toFixed(1);
const entryKey = Object.keys(manifest).find((k) => manifest[k].isEntry);
const entryFiles = filesOf(entryKey);
const routeFiles = filesOf('src/concepts/relief/Relief.jsx').filter((f) => !entryFiles.includes(f));
const spaceFiles = filesOf('src/concepts/relief/ReliefScene.js').filter((f) => !entryFiles.includes(f));
out.bundles.labEntry = { brotliKb: kb(entryFiles), files: entryFiles, three: entryFiles.some((f) => /three/.test(f)) };
out.bundles.reliefRoute = { brotliKb: kb(routeFiles), files: routeFiles, three: routeFiles.some((f) => /three/.test(f)) };
out.bundles.reliefSpace = { brotliKb: kb(spaceFiles), files: spaceFiles, loaded: 'dynamic import, after the route renders' };

if (ONLY === 'bundles') {
  writeFileSync('measurements-atlas.json', `${JSON.stringify({ ...out, relief: previous.relief ?? [] }, null, 2)}\n`);
  console.log(JSON.stringify(out.bundles, null, 1));
  process.exit(0);
}

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu', '--enable-precise-memory-info'] });
out.browser = `Google Chrome ${browser.version()} (Playwright, headless)`;

for (const cpu of ONLY === 'relief' ? [] : [1, 6]) {
  if (cpu === 1) out.lab = [];
  for (const tech of ['three-webgl', 'three-webgpu', 'r3f', 'ogl']) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const cdp = await page.context().newCDPSession(page);
      if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      await page.goto(`${BASE}/atlas-lab?tech=${tech}&auto=1`);
      await page.waitForFunction(() => window.__techlab, null, { timeout: 120000 });
      runs.push(await page.evaluate(() => window.__techlab));
      await page.close();
    }
    const ok = runs.filter((r) => !r.error);
    out.lab.push({
      tech,
      cpu: `${cpu}×`,
      backend: ok[0]?.backend ?? runs[0]?.error,
      loadMs: median(ok.map((r) => r.loadMs)),
      firstFrameMs: median(ok.map((r) => r.firstFrameMs)),
      median: median(ok.map((r) => r.median)),
      p95: median(ok.map((r) => r.p95)),
      worst: median(ok.map((r) => r.worst)),
      heapMb: median(ok.map((r) => r.heapMb)),
    });
    console.log(JSON.stringify(out.lab.at(-1)));
  }
}

// ---------- Atlas II itself ----------
const stats = (f) => {
  const s = [...f].sort((a, b) => a - b);
  return { frames: s.length, median: +s[s.length >> 1].toFixed(1), p95: +s[Math.floor(s.length * 0.95)].toFixed(1), worst: +s.at(-1).toFixed(1) };
};
/** Frame intervals while `act` runs and for `ms` after it starts. */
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
// A slow mobile connection: 1.6 Mbps down, 750 kbps up, 150 ms round trip; the HTTP cache is disabled for every run.
const SLOW = { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 };
const panelButton = (page, re) => page.locator('[aria-label="Reading panel"]').getByRole('button', { name: re }).first();

async function reliefRun(cpu, network) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (network) await cdp.send('Network.emulateNetworkConditions', SLOW);
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await page.addInitScript(() => {
    new MutationObserver((_, obs) => {
      if (document.querySelector('[aria-label="Reading panel"] h2')) {
        window.__readingAt = performance.now();
        obs.disconnect();
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(`${BASE}/relief`);
  await page.waitForFunction(() => window.__reliefReadyAt && window.__readingAt, null, { timeout: 180000 });
  const load = await page.evaluate(() => ({
    fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0),
    readingMs: Math.round(window.__readingAt),
    spaceMs: Math.round(window.__reliefReadyAt),
    transferKb: Math.round(
      performance.getEntriesByType('resource').reduce((t, r) => t + (r.transferSize || 0), performance.getEntriesByType('navigation')[0]?.transferSize ?? 0) / 1024,
    ),
  }));
  if (network) {
    await page.close();
    return load;
  }
  await page.waitForTimeout(800);
  const firstFocus = await framesDuring(page, () => panelButton(page, /^Article 32 Remedies/).click(), 3000);
  await page.getByRole('button', { name: 'Constitution', exact: true }).click();
  await page.waitForTimeout(1500);
  const warmFocus = await framesDuring(page, () => panelButton(page, /^Article 21 Protection/).click(), 3000);
  await page.getByRole('button', { name: 'Constitution', exact: true }).click();
  await page.waitForTimeout(1500);
  const search = await framesDuring(page, () => page.getByLabel('Find in the Constitution').fill('emergency'), 2000);
  await page.getByLabel('Find in the Constitution').fill('');
  await page.waitForTimeout(800);
  const history = await framesDuring(page, () => page.locator('label', { hasText: 'History' }).click(), 2500);
  const heapMb = await page.evaluate(() => +(performance.memory?.usedJSHeapSize / 1048576).toFixed(1));
  await page.close();
  return { ...load, firstFocus, warmFocus, search, history, heapMb };
}

const med = (runs, path) => median(runs.map((r) => path.split('.').reduce((o, k) => o[k], r)));
for (const [cpu, network] of [[1, false], [6, false], [1, true]]) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await reliefRun(cpu, network));
  const row = { cpu: `${cpu}×`, network: network ? 'slow: 1.6 Mbps, 150 ms RTT, cache off' : 'local, cache off' };
  for (const k of ['fcpMs', 'readingMs', 'spaceMs', 'transferKb']) row[k] = med(runs, k);
  if (!network) {
    for (const k of ['firstFocus', 'warmFocus', 'search', 'history']) row[k] = { median: med(runs, `${k}.median`), p95: med(runs, `${k}.p95`), worst: med(runs, `${k}.worst`) };
    row.heapMb = med(runs, 'heapMb');
  }
  out.relief.push(row);
  console.log(JSON.stringify(row));
}
out.reliefNote = 'Medians of fresh pages. Frame figures are intervals between frames (ms) during and after each action. Same machine and GPU as the lab (see browser, gpu).';
const gpuPage = await browser.newPage();
await gpuPage.goto(`${BASE}/`);
out.gpu = await gpuPage.evaluate(() => {
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
});
await gpuPage.close();

await browser.close();
writeFileSync('measurements-atlas.json', `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out.bundles, null, 1));
