// DISPOSABLE performance harness. Chrome (installed, headless) + CDP throttling.
// Usage: node bench.mjs [reps]
import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
import { start } from './server.mjs';

const REPS = Number(process.argv[2] ?? 3);
const PROFILES = {
  desktop: { ctx: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }, cpu: 1, net: null },
  mobile4x: { ctx: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, cpu: 4, net: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8, offline: false } },
  mobile6x: { ctx: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, cpu: 6, net: { latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8, offline: false } },
};
const PAGES = (process.env.PAGES ?? 'normal,fm,gsap,flow,worst,three').split(',');

const INIT = () => {
  window.__m = { frames: [], lt: [], ev: [], paint: {}, lcp: 0, visibleAt: null };
  const loop = t => { __m.frames.push(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  const obs = (type, fn, extra = {}) => { try { new PerformanceObserver(l => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...extra }); } catch {} };
  obs('longtask', e => __m.lt.push([e.startTime, e.duration]));
  obs('event', e => __m.ev.push([e.name, e.startTime, e.duration, e.interactionId]), { durationThreshold: 16 });
  obs('paint', e => { __m.paint[e.name] = e.startTime; });
  obs('largest-contentful-paint', e => { __m.lcp = e.startTime; });
  const eff = el => { let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return 0; o *= parseFloat(cs.opacity); } return o; };
  const check = () => { const els = document.querySelectorAll('article[data-step] h3 button, [data-testid=you-are-here], [data-essential]');
    if (els.length && [...els].every(e => eff(e) > 0.98)) { __m.visibleAt = performance.now(); return; } requestAnimationFrame(check); };
  requestAnimationFrame(check);
};

const q = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };
function windowStats(m, t0, t1) {
  const f = m.frames.filter(t => t >= t0 && t <= t1); const iv = f.slice(1).map((t, i) => t - f[i]);
  const lt = m.lt.filter(([s]) => s >= t0 && s <= t1);
  const ev = m.ev.filter(([, s, , id]) => s >= t0 - 5 && s <= t0 + 400 && id > 0);
  return { frames: f.length, p50: q(iv, 0.5), p95: q(iv, 0.95), max: iv.length ? Math.max(...iv) : null,
    janky: iv.filter(x => x > 25).length, severe: iv.filter(x => x > 50).length,
    longtasks: lt.length, longtask_ms: Math.round(lt.reduce((a, [, d]) => a + d, 0)),
    latency: ev.length ? Math.max(...ev.map(e => e[2])) : null };
}

async function run(browser, pageName, profName) {
  const P = PROFILES[profName];
  const ctx = await browser.newContext(P.ctx); const page = await ctx.newPage(); await page.addInitScript(INIT);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable'); await cdp.send('Network.enable');
  if (P.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: P.cpu });
  if (P.net) await cdp.send('Network.emulateNetworkConditions', P.net);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const mobile = !!P.ctx.hasTouch;
  const act = async (id) => { const l = page.getByTestId(id); await l.scrollIntoViewIfNeeded(); await page.waitForTimeout(250); return mobile ? l.tap() : l.click(); };
  const now = () => page.evaluate(() => performance.now());
  const W = {}; const mark = async (name, fn, ms) => { const t0 = await now(); await fn(); await page.waitForTimeout(ms); W[name] = [t0, await now()]; };

  await page.goto(`http://127.0.0.1:4173/${pageName}.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__m.visibleAt !== null, null, { timeout: 20000 }).catch(() => errors.push('essential content never fully visible'));
  await page.waitForTimeout(1500);
  const loadM = await page.evaluate(() => ({ fcp: __m.paint['first-contentful-paint'], lcp: __m.lcp, visibleAt: __m.visibleAt,
    dcl: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
    js_kb: Math.round(performance.getEntriesByType('resource').filter(r => r.name.endsWith('.js')).reduce((a, r) => a + r.transferSize, 0) / 1024),
    css_kb: Math.round(performance.getEntriesByType('resource').filter(r => r.name.endsWith('.css')).reduce((a, r) => a + r.transferSize, 0) / 1024),
    load_longtask_ms: Math.round(__m.lt.filter(([s]) => s < 6000).reduce((a, [, d]) => a + d, 0)),
    tbt: Math.round(__m.lt.filter(([s]) => s < 6000).reduce((a, [, d]) => a + Math.max(0, d - 50), 0)) }));
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const m0 = await metrics();

  const toggle = page.getByTestId('toggle-PR-4');
  if (await toggle.getAttribute('aria-expanded') !== 'true') await mark('reveal', () => act('toggle-PR-4'), 900);
  await mark('current_step', () => act('done-PR-1'), 1100);
  await mark('answer_change', () => act('ans-online'), 1100);
  await mark('branch', () => act('branch-PR-5b'), 900);
  await mark('story', () => act('story-PR-4'), 2800);
  await mark('citation', async () => { await act('cite-PR-4'); await page.waitForTimeout(400); await page.getByTestId('close-cite').click(); }, 400);
  if (pageName === 'worst') await mark('flip3d', () => act('flip3d'), 1000);
  await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
  await mark('scroll', () => cdp.send('Input.synthesizeScrollGesture', { x: 180, y: 400, yDistance: -3500, speed: 1600, gestureSourceType: mobile ? 'touch' : 'mouse' }), 300);

  let graph = null;
  if (pageName === 'flow') {
    await page.evaluate(() => scrollTo(0, 0));
    const t0 = await now();
    await mark('graph_open', () => act('show-graph'), 1500);
    graph = await page.evaluate(t0 => ({ ready_ms: window.__graphReady ? Math.round(window.__graphReady - t0) : null, nodes: document.querySelectorAll('.react-flow__node').length }), t0);
    await page.getByTestId('graph').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
    const box = await page.getByTestId('graph').boundingBox();
    const cx = box.x + box.width / 2, cy = Math.min(box.y + box.height / 2, (page.viewportSize().height) - 60);
    await mark('graph_pan', async () => {
      if (mobile) await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(cx), y: Math.round(cy), xDistance: -150, yDistance: -250, speed: 800, gestureSourceType: 'touch', preventFling: true });
      else { await page.mouse.move(cx, cy); await page.mouse.down(); for (let i = 0; i < 30; i++) await page.mouse.move(cx - i * 5, cy - i * 8); await page.mouse.up(); }
    }, 300);
    await mark('graph_zoom', async () => {
      if (mobile) await cdp.send('Input.synthesizePinchGesture', { x: Math.round(cx), y: Math.round(cy), scaleFactor: 1.6, relativeSpeed: 600, gestureSourceType: 'touch' });
      else { await page.mouse.move(cx, cy); for (let i = 0; i < 10; i++) { await page.mouse.wheel(0, -60); await page.waitForTimeout(16); } }
    }, 400);
    graph.transform_after = await page.evaluate(() => document.querySelector('.react-flow__viewport')?.style.transform);
  }
  const m1 = await metrics();
  const m = await page.evaluate(() => window.__m);
  const windows = Object.fromEntries(Object.entries(W).map(([k, [a, b]]) => [k, windowStats(m, a, b)]));
  const res = { page: pageName, profile: profName, errors, load: loadM, graph, windows,
    heap_mb_after_load: +(m0.JSHeapUsedSize / 1048576).toFixed(1), heap_mb_end: +(m1.JSHeapUsedSize / 1048576).toFixed(1), dom_nodes_end: m1.Nodes,
    scenario: { script_ms: Math.round((m1.ScriptDuration - m0.ScriptDuration) * 1000), layout_ms: Math.round((m1.LayoutDuration - m0.LayoutDuration) * 1000),
      style_ms: Math.round((m1.RecalcStyleDuration - m0.RecalcStyleDuration) * 1000), task_ms: Math.round((m1.TaskDuration - m0.TaskDuration) * 1000),
      layouts: m1.LayoutCount - m0.LayoutCount, style_recalcs: m1.RecalcStyleCount - m0.RecalcStyleCount } };
  await ctx.close(); return res;
}

const srv = await start(4173);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
for (let r = 0; r < REPS; r++) for (const prof of Object.keys(PROFILES)) for (const p of PAGES) {
  try { const x = await run(browser, p, prof); x.rep = r; results.push(x); console.error(`done ${p} ${prof} rep${r}`); }
  catch (e) { console.error(`FAIL ${p} ${prof} rep${r}: ${e.message.split('\n')[0]}`); results.push({ page: p, profile: prof, rep: r, fatal: e.message.split('\n')[0] }); }
}
await writeFile('bench-results.json', JSON.stringify(results, null, 1));
await browser.close(); srv.close();
