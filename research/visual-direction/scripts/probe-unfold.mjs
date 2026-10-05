import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome' });
for (const rate of [1, 6]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await page.goto('http://127.0.0.1:4380/#/plain-sight', { waitUntil: 'networkidle' });
  await page.getByText('(7) “consumer” means any person who—').waitFor();
  await page.waitForTimeout(800);
  await cdp.send('Performance.enable');
  const rec = page.evaluate(() => new Promise((res) => { const f = []; let l = performance.now(); const end = l + 1800; const t = (x) => { f.push(x - l); l = x; x < end ? requestAnimationFrame(t) : res(f.slice(1)); }; requestAnimationFrame(t); }));
  const t0 = Date.now();
  await page.getByText('Unfolded', { exact: true }).click();
  const f = await rec;
  console.log(`${rate}x worst ${Math.max(...f).toFixed(0)}ms, frames ${f.length}, >50ms ${f.filter((x) => x > 50).length}`);
  await page.close();
}
await browser.close();
