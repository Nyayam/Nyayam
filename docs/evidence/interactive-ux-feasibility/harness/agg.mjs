import { readFileSync, writeFileSync } from 'node:fs';
const R = JSON.parse(readFileSync('bench-results.json', 'utf8')).filter(r => !r.fatal);
const med = a => { const s = a.filter(x => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
const key = r => `${r.page}|${r.profile}`; const groups = {};
for (const r of R) (groups[key(r)] ??= []).push(r);
const out = {};
for (const [k, rs] of Object.entries(groups)) {
  const [page, profile] = k.split('|');
  const load = {}; for (const f of ['fcp', 'lcp', 'visibleAt', 'js_kb', 'css_kb', 'tbt', 'load_longtask_ms']) load[f] = Math.round(med(rs.map(r => r.load[f])));
  const win = {}; for (const w of Object.keys(rs[0].windows)) { win[w] = {}; for (const f of ['latency', 'p95', 'max', 'janky', 'severe', 'longtask_ms']) win[w][f] = med(rs.map(r => r.windows[w]?.[f])); }
  const scen = {}; for (const f of Object.keys(rs[0].scenario)) scen[f] = med(rs.map(r => r.scenario[f]));
  out[k] = { page, profile, n: rs.length, errors: rs.flatMap(r => r.errors), load, heap_mb_end: med(rs.map(r => r.heap_mb_end)), heap_mb_after_load: med(rs.map(r => r.heap_mb_after_load)), dom_nodes_end: med(rs.map(r => r.dom_nodes_end)), scen, win,
    graph: rs[0].graph ? { ready_ms: med(rs.map(r => r.graph.ready_ms)), nodes: rs[0].graph.nodes, transform_after: rs.map(r => r.graph.transform_after) } : null,
    worst_latency: Math.max(...Object.values(win).map(w => w.latency ?? 0)), total_janky: Object.values(win).reduce((a, w) => a + (w.janky ?? 0), 0), total_severe: Object.values(win).reduce((a, w) => a + (w.severe ?? 0), 0) };
}
writeFileSync('bench-summary.json', JSON.stringify(out, null, 1));
for (const prof of ['desktop', 'mobile4x', 'mobile6x']) {
  console.log(`\n== ${prof}`);
  console.log('page    FCP  visAll  JSkB TBT heapMB nodes | script layout style ms | worstLat janky severe');
  for (const p of ['normal', 'fm', 'gsap', 'flow', 'worst', 'three']) { const x = out[`${p}|${prof}`]; if (!x) continue;
    console.log(p.padEnd(7), String(x.load.fcp).padStart(4), String(x.load.visibleAt).padStart(6), String(x.load.js_kb).padStart(5), String(x.load.tbt).padStart(3), String(x.heap_mb_end).padStart(6), String(x.dom_nodes_end).padStart(5), '|', x.scen.script_ms, x.scen.layout_ms, x.scen.style_ms, '|', x.worst_latency, x.total_janky, x.total_severe, x.errors.length ? 'ERR ' + x.errors[0] : '');
  }
  console.log('per-interaction latency ms (median of 3):');
  for (const p of ['normal', 'fm', 'gsap', 'flow', 'worst', 'three']) { const x = out[`${p}|${prof}`]; if (!x) continue;
    console.log('  ', p.padEnd(7), Object.entries(x.win).map(([w, v]) => `${w}:${v.latency ?? '-'}/${v.max != null ? Math.round(v.max) : '-'}`).join(' ')); }
  const f = out[`flow|${prof}`]; if (f?.graph) console.log('   graph ready ms', f.graph.ready_ms, 'nodes', f.graph.nodes, 'transform', f.graph.transform_after[0]);
}
