// Bundle report (W02-02): sizes of the built frontend, and the initial-JS budget check.
//
//   npm run build && npm run bundle-report
//
// "Initial JS" is every script the built index.html loads before the app can render (module entry
// scripts plus modulepreload links). Budget: 90 KB brotli (DEC-048, UX constraint C7). Lazy chunks are
// listed but do not count. In CI the table is also written to the job summary. Exit code 1 if over budget.
import { appendFileSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';

const DIST = join(process.cwd(), 'dist');
const BUDGET_BR_BYTES = 90 * 1024;

const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const initial = new Set(
  [...html.matchAll(/<script[^>]+src="\/([^"]+)"|<link[^>]+rel="(?:modulepreload|stylesheet)"[^>]+href="\/([^"]+)"/g)].map(
    (m) => m[1] ?? m[2],
  ),
);

function files(dir, prefix = '') {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path, `${prefix}${name}/`) : [`${prefix}${name}`];
  });
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const rows = files(DIST)
  .filter((f) => /\.(js|css)$/.test(f))
  .map((file) => {
    const data = readFileSync(join(DIST, file));
    const br = brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
    return { file, raw: data.length, gzip: gzipSync(data, { level: 9 }).length, br, initial: initial.has(file) };
  })
  .sort((a, b) => Number(b.initial) - Number(a.initial) || b.br - a.br);

const initialBr = rows.filter((r) => r.initial && r.file.endsWith('.js')).reduce((sum, r) => sum + r.br, 0);
const ok = initialBr <= BUDGET_BR_BYTES && initial.size > 0;
const table = [
  '| File | Initial | Raw | gzip | brotli |',
  '|---|---|---|---|---|',
  ...rows.map((r) => `| ${r.file} | ${r.initial ? 'yes' : 'lazy'} | ${kb(r.raw)} | ${kb(r.gzip)} | ${kb(r.br)} |`),
  '',
  `**Initial JS: ${kb(initialBr)} brotli of ${kb(BUDGET_BR_BYTES)} budget (${((100 * initialBr) / BUDGET_BR_BYTES).toFixed(0)}%) — ${ok ? 'within budget' : 'OVER BUDGET'}**`,
].join('\n');

console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## Frontend bundle\n\n${table}\n`);
if (!ok) {
  console.error(initial.size === 0 ? 'No entry script found in dist/index.html' : 'Initial JS is over budget (DEC-048)');
  process.exit(1);
}
