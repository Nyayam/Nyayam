// DISPOSABLE: desktop CPU / GPU / memory while each variant animates continuously (~12 s),
// sampled with Windows performance counters. Chrome is headless; WebGL/compositing run on the Intel iGPU (ANGLE D3D11).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { start } from './server.mjs';

const PS = `$c='\\Process(chrome*)\\% Processor Time','\\Process(chrome*)\\Working Set - Private','\\GPU Engine(*engtype_3D)\\Utilization Percentage';
Get-Counter -Counter $c -SampleInterval 1 -MaxSamples 11 | ForEach-Object { $t=$_.Timestamp; $cpu=0; $ws=0; $gpu=0;
 foreach($s in $_.CounterSamples){ if($s.Path -like '*% processor time'){ $cpu+=$s.CookedValue } elseif($s.Path -like '*working set - private'){ $ws+=$s.CookedValue } else { $gpu+=$s.CookedValue } }
 "{0:F1};{1:F0};{2:F1}" -f ($cpu/100), ($ws/1MB), $gpu }`;
const sample = () => new Promise(res => { let out = ''; const p = spawn('powershell', ['-NoProfile', '-Command', PS]); p.stdout.on('data', d => out += d); p.on('close', () => res(out.trim().split(/\r?\n/).filter(l => /^\d/.test(l)).map(l => l.split(';').map(Number)))); });
const summarize = rows => { const r = rows.slice(1); const avg = i => +(r.reduce((a, x) => a + x[i], 0) / r.length).toFixed(1); return { cpu_cores_avg: avg(0), chrome_private_mb_avg: avg(1), gpu3d_pct_avg_systemwide: avg(2), samples: r.length }; };

const srv = await start(4173);
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const out = {};
out.idle_no_browser_page = summarize(await sample());
for (const p of ['normal', 'fm', 'gsap', 'flow', 'worst', 'three']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:4173/${p}.html`, { waitUntil: 'networkidle' });
  const t = page.getByTestId('toggle-PR-4'); if (await t.getAttribute('aria-expanded') !== 'true') await t.click();
  if (p === 'flow') await page.getByTestId('show-graph').click();
  let stop = false;
  const loop = (async () => { while (!stop) {
    await page.getByTestId('story-PR-4').click().catch(() => {}); await page.waitForTimeout(700);
    await page.getByTestId('ans-online').click().catch(() => {}); await page.waitForTimeout(500);
    await page.getByTestId('branch-PR-5b').click().catch(() => {}); await page.waitForTimeout(400);
    await page.getByTestId('branch-PR-5a').click().catch(() => {}); await page.waitForTimeout(400);
    if (p === 'flow') { const b = await page.getByTestId('graph').boundingBox().catch(() => null); if (b) { await page.mouse.move(b.x + 200, b.y + 200); await page.mouse.wheel(0, -80); await page.mouse.wheel(0, 80); } }
  } })();
  out[p] = summarize(await sample()); stop = true; await loop; await ctx.close();
}
await writeFile('resources-results.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out, null, 1));
await browser.close(); srv.close();
