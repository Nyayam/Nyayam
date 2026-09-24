// DISPOSABLE: per-entry transitive JS/CSS size (raw, gzip-9, brotli) from the Vite manifest.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
const man = JSON.parse(readFileSync('dist-extra/.vite/manifest.json', 'utf8'));
const size = f => { const b = readFileSync('dist-extra/' + f); return { raw: b.length, gz: gzipSync(b, { level: 9 }).length, br: brotliCompressSync(b).length }; };
const add = (a, b) => ({ raw: a.raw + b.raw, gz: a.gz + b.gz, br: a.br + b.br });
function closure(key, seen = new Set(), dyn = new Set()) {
  if (seen.has(key)) return { seen, dyn }; seen.add(key); const e = man[key];
  for (const i of e.imports ?? []) closure(i, seen, dyn);
  for (const d of e.dynamicImports ?? []) dyn.add(d);
  return { seen, dyn };
}
const kb = x => ({ raw_kb: +(x.raw / 1024).toFixed(1), gz_kb: +(x.gz / 1024).toFixed(1), br_kb: +(x.br / 1024).toFixed(1) });
const out = {};
for (const [k, e] of Object.entries(man)) if (e.isEntry) {
  const { seen, dyn } = closure(k);
  let js = { raw: 0, gz: 0, br: 0 }, css = { raw: 0, gz: 0, br: 0 };
  for (const s of seen) { js = add(js, size(man[s].file)); for (const c of man[s].css ?? []) css = add(css, size(c)); }
  const lazy = {};
  for (const d of dyn) { const { seen: ds } = closure(d); let lj = { raw: 0, gz: 0, br: 0 }; for (const s of ds) if (!seen.has(s)) { lj = add(lj, size(man[s].file)); for (const c of man[s].css ?? []) lj = add(lj, size(c)); } lazy[d] = kb(lj); }
  out[e.name ?? k] = { js: kb(js), css: kb(css), lazy };
}
writeFileSync('bundle-extra-results.json', JSON.stringify(out, null, 1));
const base = out['x-react-hooks'].js;
for (const [n, v] of Object.entries(out)) console.log(n.padEnd(16), 'JS gz', String(v.js.gz_kb).padStart(6), 'br', String(v.js.br_kb).padStart(6), '| delta vs react gz', (v.js.gz_kb - base.gz_kb).toFixed(1).padStart(6), '| CSS gz', v.css.gz_kb, Object.keys(v.lazy).length ? '| lazy ' + JSON.stringify(v.lazy) : '');
