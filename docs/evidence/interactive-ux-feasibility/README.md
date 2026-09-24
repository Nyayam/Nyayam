# Evidence — Interactive UX feasibility (24 Sep 2026)

Raw results and the **disposable** benchmark harness behind [../../INTERACTIVE_UX_FEASIBILITY_REPORT.md](../../INTERACTIVE_UX_FEASIBILITY_REPORT.md).

**This is not product code.**
- `harness/` is a throwaway prototype written only to measure: six variants of one consumer journey, with plain CSS, Motion, GSAP, React Flow, a worst-case page and three.js.
- The journey text follows the unreviewed first-slice draft and is **not legal content**.
- Do not copy these files into the product; the production frontend starts from the approved baseline.

| File | What it holds |
|---|---|
| `results/bench-results.json` | Every performance run (6 pages × 3 profiles × 3 repetitions). The GSAP rows are from the corrected adapter. |
| `results/bench-summary.json` | Medians used in the report |
| `results/bench-results-run1.json`, `bench-summary-run1.json` | First run, including the original GSAP adapter that left the current step at opacity 0 (report §4.3) |
| `results/a11y-results.json` | axe, reduced-motion, text/accessibility-tree parity, keyboard, graph-failure, touch-target and ARIA snapshot checks |
| `results/smoke.json` | CSP probe under the production policy, and under a nonce variant |
| `results/resources-results.json` | Desktop CPU, GPU and memory counters while each variant animates |
| `results/bundle-results.json`, `bundle-extra-results.json` | Per-page and per-library bundle sizes (raw, gzip-9, brotli) |

**To reproduce** (Windows, Node 22, Chrome installed), inside a copy of `harness/`:

```bash
npm ci
npx vite build && npx vite build -c vite.extra.config.js
node smoke.mjs > smoke.json
node bench.mjs 3
node agg.mjs
node a11y.mjs
node resources.mjs
node bundle.mjs
node bundle-extra.mjs
```

The full benchmark takes about an hour. Close other heavy applications first: the numbers depend on machine load.
