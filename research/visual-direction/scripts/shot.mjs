// Quick iteration screenshots against the running preview (npm run preview).
// Usage: node scripts/shot.mjs <hash-route> <width> <out.png> [full] [actions-json]
// actions: [{"click": "text=Unfolded"}, {"wait": 1200}, {"check": "label:has-text('…') input"}, {"fill": ["sel", "v"]}, {"key": "ArrowRight"}]
import { chromium } from '@playwright/test';

const [route = '/', width = '1440', out = 'shot.png', full = '', actionsJson = '[]'] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan'] });
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(width) < 600 ? 780 : 900 }, deviceScaleFactor: 1 });
const problems = [];
page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`); });
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1:4380')) problems.push(`external request: ${r.url()}`); });
await page.addInitScript(() => {
  document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP violation: ${e.violatedDirective} ${e.blockedURI}`));
});
await page.goto(`http://127.0.0.1:4380/#${route}`, { waitUntil: 'networkidle' });
await page.waitForTimeout(600);
for (const a of JSON.parse(actionsJson)) {
  if (a.click) await page.locator(a.click).first().click();
  if (a.check) await page.locator(a.check).first().check();
  if (a.fill) await page.locator(a.fill[0]).first().fill(a.fill[1]);
  if (a.key) await page.keyboard.press(a.key);
  if (a.hover) await page.locator(a.hover).first().hover();
  if (a.scroll) await page.locator(a.scroll).first().scrollIntoViewIfNeeded();
  if (a.eval) await page.evaluate(a.eval);
  await page.waitForTimeout(a.wait ?? 250);
}
if (full.startsWith('el:')) await page.locator(full.slice(3)).first().screenshot({ path: out });
else await page.screenshot({ path: out, fullPage: full === 'full' });
const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
console.log(JSON.stringify({ out, overflow, problems }));
await browser.close();
