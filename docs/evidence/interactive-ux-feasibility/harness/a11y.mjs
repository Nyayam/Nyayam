// DISPOSABLE accessibility / reduced-motion / keyboard / graph-failure checks.
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { start } from './server.mjs';

const srv = await start(4173);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const R = { axe: [], motion: [], parity: [], keyboard: [], graph_failure: [], targets: [], aria: [] };
const DESK = { viewport: { width: 1280, height: 800 } };
const MOB = { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const ensureOpen = async (page, id) => { const t = page.getByTestId(`toggle-${id}`); if (await t.getAttribute('aria-expanded') !== 'true') await t.click(); };
async function scenario(page, snap) {
  await ensureOpen(page, 'PR-4'); await snap?.('reveal');
  await page.getByTestId('done-PR-1').click(); await snap?.('current_step');
  await page.getByTestId('ans-online').click(); await snap?.('answer_change');
  await page.getByTestId('branch-PR-5b').click(); await snap?.('branch');
  await page.getByTestId('story-PR-4').click(); await snap?.('story');
}
const open = async (ctxOpts, url, media = {}) => {
  const ctx = await browser.newContext({ ...ctxOpts, reducedMotion: media.reducedMotion ?? 'no-preference' });
  const page = await ctx.newPage(); await page.goto(url, { waitUntil: 'networkidle' }); await page.waitForTimeout(800); return { ctx, page };
};

// 1. axe (WCAG 2.1 A/AA rule tags) after expanding steps
const axeTargets = [['normal', ''], ['fm', ''], ['gsap', ''], ['worst', ''], ['three', ''], ['flow', '&graph=hidden&show'], ['flow', '&graph=native&show']];
for (const [p, extra] of axeTargets) for (const [pn, prof] of [['desktop', DESK], ['mobile', MOB]]) {
  const { ctx, page } = await open(prof, `http://127.0.0.1:4173/${p}.html?x=1${extra}`);
  await ensureOpen(page, 'PR-4'); await page.waitForTimeout(500);
  if (extra.includes('show')) { await page.getByTestId('show-graph').click(); await page.waitForSelector('.react-flow__node'); await page.waitForTimeout(500); }
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  R.axe.push({ page: p + extra, profile: pn, violations: r.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') })), passes: r.passes.length });
  await ctx.close();
}

// 2. Reduced motion: does the UI reach its final state immediately? (screenshot at +60 ms vs +1500 ms)
for (const p of ['normal', 'fm', 'gsap', 'worst', 'three']) for (const rm of ['no-preference', 'reduce']) {
  const { ctx, page } = await open(DESK, `http://127.0.0.1:4173/${p}.html`, { reducedMotion: rm });
  const moving = [];
  await scenario(page, async name => {
    await page.waitForTimeout(60); const a = await page.screenshot({ animations: 'allow' });
    await page.waitForTimeout(1500); const b = await page.screenshot({ animations: 'allow' });
    moving.push({ name, changed_after_60ms: !a.equals(b) });
  });
  const visibleAt = await page.evaluate(() => window.__m?.visibleAt ?? null);
  R.motion.push({ page: p, reducedMotion: rm, moving }); await ctx.close();
}

// 3. Text + accessibility-tree parity: motion on vs reduced vs motion=off
for (const p of ['fm', 'gsap', 'worst']) {
  const texts = {}; const trees = {};
  for (const [mode, q, rm] of [['on', '', 'no-preference'], ['reduced', '', 'reduce'], ['off', '?motion=off', 'no-preference']]) {
    const { ctx, page } = await open(DESK, `http://127.0.0.1:4173/${p}.html${q}`, { reducedMotion: rm });
    await scenario(page); await page.waitForTimeout(3000);
    texts[mode] = await page.locator('main').innerText(); trees[mode] = await page.locator('main').ariaSnapshot();
    await ctx.close();
  }
  R.parity.push({ page: p, text_equal_on_reduced: texts.on === texts.reduced, text_equal_on_off: texts.on === texts.off,
    tree_equal_on_reduced: trees.on === trees.reduced, tree_equal_on_off: trees.on === trees.off, text_len: texts.on.length,
    diff_sample: texts.on === texts.off ? null : [...texts.on.split('\n')].filter(l => !texts.off.includes(l)).slice(0, 3) });
}

// 4. Keyboard-only walk: reachability, visible focus, focus not lost after state changes
for (const p of ['normal', 'fm', 'gsap', 'flow', 'worst']) for (const graph of (p === 'flow' ? ['hidden', 'native'] : ['-'])) {
  const { ctx, page } = await open(DESK, `http://127.0.0.1:4173/${p}.html?graph=${graph}`);
  if (p === 'flow') { await page.getByTestId('show-graph').click(); await page.waitForSelector('.react-flow__node'); await page.evaluate(() => document.activeElement.blur()); }
  const seen = []; let noIndicator = 0, hiddenFocus = 0;
  for (let i = 0; i < 160; i++) {
    await page.keyboard.press('Tab');
    const f = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e); const indicator = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== 'none';
      return { tid: e.dataset.testid ?? null, tag: e.tagName, rf: !!e.closest('.react-flow'), inHidden: !!e.closest('[aria-hidden="true"]'), indicator }; });
    if (!f) continue; seen.push(f); if (!f.indicator) noIndicator++; if (f.inHidden) hiddenFocus++;
  }
  const toggles = new Set(seen.filter(s => s.tid?.startsWith('toggle-')).map(s => s.tid));
  // keyboard activation of "Mark as done" then check focus
  await page.getByTestId('done-PR-1').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(600);
  const afterDone = await page.evaluate(() => document.activeElement === document.body ? 'LOST (body)' : (document.activeElement.dataset.testid ?? document.activeElement.tagName));
  await page.getByTestId('ans-online').focus(); await page.keyboard.press('Space'); await page.waitForTimeout(600);
  const afterAnswer = await page.evaluate(() => document.activeElement === document.body ? 'LOST (body)' : (document.activeElement.dataset.testid ?? document.activeElement.tagName));
  R.keyboard.push({ page: p, graph, tab_stops: seen.length, step_toggles_reached: toggles.size, rf_tab_stops: seen.filter(s => s.rf).length,
    focus_inside_aria_hidden: hiddenFocus, focus_without_visible_indicator: noIndicator, focus_after_mark_done: afterDone, focus_after_answer_change: afterAnswer });
  await ctx.close();
}

// 5. Graph unavailable: block the lazily loaded React Flow chunk
{ const ctx = await browser.newContext(DESK); const page = await ctx.newPage();
  await page.route(/FlowGraph-.*\.js$/, r => r.abort());
  await page.goto('http://127.0.0.1:4173/flow.html', { waitUntil: 'networkidle' });
  await page.getByTestId('show-graph').click(); await page.waitForTimeout(1500);
  const msg = await page.getByTestId('graph-failed').isVisible().catch(() => false);
  await ensureOpen(page, 'PR-4'); const listWorks = await page.getByTestId('branch-PR-5b').isVisible();
  R.graph_failure.push({ fallback_message_shown: msg, list_still_works: listWorks }); await ctx.close(); }

// 6. Touch target sizes on mobile (interactive elements, CSS px)
for (const p of ['normal', 'flow']) {
  const { ctx, page } = await open(MOB, `http://127.0.0.1:4173/${p}.html`); await ensureOpen(page, 'PR-4');
  if (p === 'flow') { await page.getByTestId('show-graph').click(); await page.waitForSelector('.react-flow__node'); }
  const t = await page.evaluate(() => [...document.querySelectorAll('button, a, input, [role=radio], .react-flow__node')].filter(e => e.getClientRects().length)
    .map(e => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, tid: e.dataset.testid ?? e.tagName, rf: !!e.closest('.react-flow') }; }));
  R.targets.push({ page: p, total: t.length, under24: t.filter(x => Math.min(x.w, x.h) < 24).map(x => `${x.tid}${x.rf ? '(graph)' : ''} ${Math.round(x.w)}x${Math.round(x.h)}`).slice(0, 12),
    under44: t.filter(x => Math.min(x.w, x.h) < 44).length });
  await ctx.close();
}

// 7. Screen-reader path proxy: accessibility-tree snapshot of the journey (list view)
{ const { ctx, page } = await open(DESK, 'http://127.0.0.1:4173/fm.html'); await ensureOpen(page, 'PR-4');
  const snap = await page.locator('section[aria-labelledby=jh]').ariaSnapshot();
  const cur = await page.evaluate(() => document.querySelectorAll('[aria-current=step]').length);
  R.aria.push({ has_all_titles: ['Keep your evidence together', 'Write to the seller', 'If the seller does not resolve it', 'Possible orders'].every(t => snap.includes(t)),
    expanded_states_exposed: snap.includes('[expanded]'), aria_current_count: cur, snapshot_head: snap.split('\n').slice(0, 14) });
  await ctx.close(); }

await writeFile('a11y-results.json', JSON.stringify(R, null, 1));
await browser.close(); srv.close();
console.log('a11y done');
