import { chromium } from 'playwright';
import { start } from './server.mjs';
const srv = await start(4173);
const b = await chromium.launch({ channel: 'chrome', headless: true });
for (const rm of ['no-preference', 'reduce']) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: rm }); const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:4173/gsap.html', { waitUntil: 'networkidle' }); await p.waitForTimeout(3000);
  const r = await p.evaluate(() => [...document.querySelectorAll('ol > li')].slice(0, 12).map(li => ({ step: li.querySelector('[data-step]')?.dataset.step, opacity: getComputedStyle(li).opacity, inline: li.getAttribute('style') })));
  console.log(rm, JSON.stringify(r.filter(x => x.step)));
  await ctx.close();
}
await b.close(); srv.close();
