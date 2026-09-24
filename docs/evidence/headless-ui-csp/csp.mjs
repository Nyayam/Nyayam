import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { join, extname } from 'node:path'; import { randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
const STRICT = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer(async (req, res) => { const u = new URL(req.url, 'http://x'); try {
  let body = await readFile(join(import.meta.dirname, 'dist', u.pathname)); const h = { 'Content-Type': T[extname(u.pathname)] ?? 'application/octet-stream' };
  if (u.pathname.endsWith('.html')) { if (u.searchParams.get('csp') === 'nonce') { const n = randomBytes(16).toString('base64');
      h['Content-Security-Policy'] = STRICT.replace("style-src 'self'", `style-src 'self' 'nonce-${n}'`); body = Buffer.from(body.toString().replace('<head>', `<head><meta name="csp-nonce" content="${n}">`)); }
    else h['Content-Security-Policy'] = STRICT; }
  res.writeHead(200, h).end(body); } catch { res.writeHead(404).end(); } }).listen(4174);
const b = await chromium.launch({ channel: 'chrome' });
for (const lib of ['aria', 'radix']) for (const mode of ['strict', 'nonce']) {
  const ctx = await b.newContext({ hasTouch: true }); const p = await ctx.newPage(); const v = [];
  await p.exposeFunction('__v', x => v.push(x));
  await p.addInitScript(() => document.addEventListener('securitypolicyviolation', e => window.__v(e.effectiveDirective)));
  await p.goto(`http://127.0.0.1:4174/${lib}.html?csp=${mode}`); await p.getByTestId('open').click(); await p.waitForTimeout(300);
  const open = await p.getByRole('dialog').isVisible(); await p.getByTestId('close').click(); await p.waitForTimeout(200);
  console.log(lib.padEnd(6), mode.padEnd(7), 'dialog opened:', open, '| CSP violations:', v.length, [...new Set(v)].join(','));
  await ctx.close(); }
await b.close(); srv.close();
