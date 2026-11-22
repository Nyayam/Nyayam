// Long tasks and frame gaps on the Constitution in pictures at 6x CPU (CDP throttling), 390 px, against the running
// preview (npm run preview). Usage: node scripts/probe-pictures.mjs /see /see/21 …
import { chromium } from '@playwright/test';
const routes = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
for (const route of routes) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await page.addInitScript(() => {
    window.__long = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true });
    window.__gaps = [];
    let last = performance.now();
    const tick = (t) => { window.__gaps.push(t - last); last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  await page.goto('http://127.0.0.1:4380/#' + route, { waitUntil: 'networkidle' });
  await page.waitForTimeout(7000);
  const r = await page.evaluate(() => {
    const g = window.__gaps.slice(5).sort((a, b) => b - a);
    return { long: window.__long.sort((a, b) => b - a).slice(0, 5), worstFrames: g.slice(0, 5).map(Math.round), over50: g.filter((x) => x > 50).length, frames: g.length };
  });
  console.log(route, JSON.stringify(r));
  await page.close();
}
await browser.close();
