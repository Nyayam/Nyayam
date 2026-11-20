// Probe (research): how the showroom's research-map hover behaves under real pointer movement.
// Usage: node scripts/probe-hover.mjs [baseUrl]  (default http://127.0.0.1:4380)
// Records, per animation frame: the frame interval, every concept dot's radius and group opacity. Reports frame
// times, whether the dot radius animates or snaps, flicker (a group that brightens and dims again while the pointer
// moves between labels), and how many DOM mutations each hover causes (a proxy for React work).
import { chromium } from '@playwright/test';

const base = process.argv[2] ?? 'http://127.0.0.1:4380';
const width = Number(process.argv[3] ?? 1440);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width, height: 900 } });
await page.goto(`${base}/#/`, { waitUntil: 'networkidle' });
// Experiments: switch one style off. Inserted through the CSSOM: the production CSP rightly blocks <style> tags.
if (process.env.PROBE_CSS) await page.evaluate((rule) => document.styleSheets[0].insertRule(rule, document.styleSheets[0].cssRules.length), process.env.PROBE_CSS);
await page.waitForTimeout(600);

const labels = await page.$$eval('ul.absolute.inset-0 a', (els) =>
  els.map((a) => {
    const r = a.getBoundingClientRect();
    return { name: a.textContent.trim().slice(0, 24), x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }),
);

async function record(fn) {
  await page.evaluate(() => {
    window.__rec = [];
    window.__mut = 0;
    window.__mo?.disconnect();
    window.__mo = new MutationObserver((m) => (window.__mut += m.length));
    window.__mo.observe(document.querySelector('main'), { attributes: true, childList: true, subtree: true, characterData: true });
    let last = performance.now();
    window.__on = true;
    const tick = (t) => {
      const gs = [...document.querySelectorAll('svg circle')].map((c) => c.parentElement).filter((g) => g.tagName === 'g');
      // Dot size as drawn (radius or scale, whichever the build animates), in viewBox units relative to r = 11.
      const size = (c) => (c.getBoundingClientRect().width / c.ownerSVGElement.getBoundingClientRect().width) * 1000 / 2;
      window.__rec.push({ dt: t - last, op: gs.map((g) => +getComputedStyle(g).opacity), r: gs.map((g) => size(g.querySelector('circle'))) });
      last = t;
      if (window.__on) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await fn();
  await page.waitForTimeout(500);
  return page.evaluate(() => {
    window.__on = false;
    return { rec: window.__rec.slice(1), mut: window.__mut };
  });
}

function report(name, { rec, mut }) {
  const dts = rec.map((f) => f.dt).sort((a, b) => a - b);
  const q = (p) => dts[Math.min(dts.length - 1, Math.floor(p * dts.length))].toFixed(1);
  // Radius: does it pass through intermediate values (animated) or jump 11 → 15 (snapped)?
  const radii = new Set(rec.flatMap((f) => f.r.map((v) => v.toFixed(1))));
  const intermediate = [...radii].filter((v) => v > 11.2 && v < 15.2).length;
  // Flicker: a group whose opacity goes up by > 0.2 and back down by > 0.2 within 400 ms.
  let flicker = 0;
  const n = rec[0]?.op.length ?? 0;
  for (let g = 0; g < n; g++) {
    let t = 0;
    let lo = null;
    let hi = null;
    for (const f of rec) {
      t += f.dt;
      const v = f.op[g];
      if (lo == null || v < lo.v - 0.001) lo = { v, t }, hi = null;
      else if (v > lo.v + 0.2 && (!hi || v > hi.v)) hi = { v, t };
      else if (hi && v < hi.v - 0.2 && t - lo.t < 400) {
        flicker += 1;
        lo = { v, t };
        hi = null;
      }
    }
  }
  console.log(`${name.padEnd(30)} frames ${String(rec.length).padStart(4)} | median ${q(0.5)} p95 ${q(0.95)} worst ${q(0.999)} ms | radius steps seen ${intermediate} | flicker ${flicker} | DOM mutations ${mut}`);
}

const map = await page.$eval('svg[viewBox="0 0 1000 560"]', (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }).catch(() => null);
console.log(base, `@${width}px —`, map && map.w > 0 ? `map shown, ${labels.length} labels` : 'MAP NOT SHOWN (list instead)');
if (!map || map.w === 0) process.exit(0);
report('Slow: each label, 350 ms', await record(async () => {
  for (const l of labels) {
    await page.mouse.move(l.x, l.y, { steps: 12 });
    await page.waitForTimeout(350);
  }
}));
report('Rapid sweep across labels', await record(async () => {
  for (let k = 0; k < 3; k++) for (const l of labels) await page.mouse.move(l.x, l.y, { steps: 3 });
  await page.mouse.move(40, 860, { steps: 4 });
}));
report('Repeated in/out, one label', await record(async () => {
  const l = labels[0];
  for (let k = 0; k < 8; k++) {
    await page.mouse.move(l.x, l.y, { steps: 2 });
    await page.waitForTimeout(60);
    await page.mouse.move(map.x + map.w * 0.12, map.y + map.h * 0.92, { steps: 2 }); // empty map area, bottom-left
    await page.waitForTimeout(60);
  }
}));
await browser.close();
