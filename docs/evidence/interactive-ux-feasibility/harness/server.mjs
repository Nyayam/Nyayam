// DISPOSABLE static server for dist/ with the production CSP from docs/SECURITY_SPECIFICATION.md.
// ?csp=strict (default) | nonce (per-response nonce added to style-src and exposed via <meta>) | none
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { randomBytes } from 'node:crypto';
import { gzipSync, brotliCompressSync } from 'node:zlib';

const ROOT = join(import.meta.dirname, 'dist');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
export const STRICT = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

export function start(port = 4173) {
  const srv = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const path = normalize(join(ROOT, decodeURIComponent(url.pathname === '/' ? '/normal.html' : url.pathname)));
    if (!path.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    try {
      let body = await readFile(path); const type = TYPES[extname(path)] ?? 'application/octet-stream';
      const headers = { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' };
      if (type.startsWith('text/html')) {
        const mode = url.searchParams.get('csp') ?? 'strict';
        if (mode === 'strict') headers['Content-Security-Policy'] = STRICT;
        if (mode === 'nonce') {
          const nonce = randomBytes(16).toString('base64');
          headers['Content-Security-Policy'] = STRICT.replace("style-src 'self'", `style-src 'self' 'nonce-${nonce}'`);
          body = Buffer.from(body.toString().replace('<head>', `<head><meta name="csp-nonce" content="${nonce}">`));
        }
      }
      const ae = req.headers['accept-encoding'] ?? '';
      if (/^(text|application\/json|image\/svg)/.test(type)) {
        if (ae.includes('br')) { body = brotliCompressSync(body); headers['Content-Encoding'] = 'br'; }
        else if (ae.includes('gzip')) { body = gzipSync(body, { level: 9 }); headers['Content-Encoding'] = 'gzip'; }
        headers['Vary'] = 'Accept-Encoding';
      }
      res.writeHead(200, headers).end(body);
    } catch { res.writeHead(404).end('not found'); }
  });
  return new Promise(r => srv.listen(port, '127.0.0.1', () => r(srv)));
}
if (process.argv[1] === import.meta.filename) start().then(() => console.log('serving on 4173'));
