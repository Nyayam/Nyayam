// DISPOSABLE smoke + CSP probe: loads every page under each CSP mode, runs a short interaction,
// records page errors and securitypolicyviolation events.
import { chromium } from 'playwright';
import { start } from './server.mjs';

const srv = await start(4173);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const init = () => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push({ dir: e.effectiveDirective, blocked: e.blockedURI, src: (e.sourceFile || '').split('/').pop(), line: e.lineNumber, sample: e.sample })); };
const pages = ['normal', 'fm', 'gsap', 'flow', 'worst', 'three', 'lib-motion', 'lib-motion-lazy', 'lib-gsap', 'lib-flow'];
const variants = [['strict', ''], ['strict', '&pop=1'], ['nonce', '&pop=1'], ['strict', '&graph=native']];
const out = [];
const ensureOpen = async (page, id) => { const t = page.getByTestId(`toggle-${id}`); if (await t.getAttribute('aria-expanded') !== 'true') await t.click(); await page.waitForTimeout(300); };
for (const p of pages) for (const [csp, extra] of variants) {
  if (extra === '&pop=1' && p !== 'fm') continue;
  if (extra === '&graph=native' && p !== 'flow') continue;
  const ctx = await browser.newContext(); const page = await ctx.newPage(); await page.addInitScript(init);
  const errors = []; page.on('pageerror', e => errors.push(String(e.message).slice(0, 160)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 160)); });
  await page.goto(`http://127.0.0.1:4173/${p}.html?csp=${csp}${extra}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  if (!p.startsWith('lib-')) {
    await ensureOpen(page, 'PR-1');
    await page.getByTestId('done-PR-1').click(); await page.waitForTimeout(400);
    await page.getByTestId('ans-online').click(); await page.waitForTimeout(400);   // removes a step (exit animation)
    await ensureOpen(page, 'PR-4');
    await page.getByTestId('branch-PR-5b').click(); await page.waitForTimeout(400); // branch swap
    await page.getByTestId('branch-PR-5a').click(); await page.waitForTimeout(400);
    if (p === 'flow') { await page.getByTestId('show-graph').click(); await page.waitForSelector('[data-testid=graph] .react-flow__node', { timeout: 5000 }).catch(() => errors.push('graph did not render')); }
  }
  const csps = await page.evaluate(() => window.__csp);
  const rfStyled = p === 'flow' ? await page.evaluate(() => { const n = document.querySelector('.react-flow__node'); return n ? getComputedStyle(n).position : 'no-node'; }) : null;
  const webgl = p === 'three' ? await page.evaluate(() => window.__webgl) : null;
  out.push({ page: p, csp, extra, errors, csp_violations: csps, rfStyled, webgl });
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close(); srv.close();
