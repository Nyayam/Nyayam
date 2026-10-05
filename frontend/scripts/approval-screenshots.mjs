// Approval screenshots (W03-10 visual approval): every prototype screen and state at the five review widths,
// from the real production build, in the installed Chrome. Reports any horizontal overflow.
//
//   npm run build && npm run preview -- --port 4173 --strictPort --host 127.0.0.1   (in another terminal)
//   node scripts/approval-screenshots.mjs <output-dir> [1440,375]   (optional comma-separated widths)
//   node scripts/approval-screenshots.mjs public/review/thumbs thumbs   (showroom previews: 1280x800, half scale, JPEG)
//
// Reduced motion is emulated so every picture is a settled state. Development tooling only; not shipped.
import { chromium } from '@playwright/test';

const [OUT, ONLY] = process.argv.slice(2);
const BASE = 'http://127.0.0.1:4173';
const WIDTHS = { 1440: 1000, 1024: 900, 768: 1000, 375: 812, 360: 780 };
const browser = await chromium.launch({ channel: 'chrome' });

const SCREENS = [
  ['01-disclaimer', '/', null],
  ['02-input-empty', '/describe?seed=none', async (p) => {
    await p.goto(`${BASE}/`);
    await p.getByRole('button', { name: 'I understand, continue' }).click();
    await p.getByRole('heading', { name: 'What happened?' }).waitFor();
  }],
  ['03-input-filled', '/describe?seed=example', null],
  ['04-input-error', '/describe?seed=too-short', null],
  ['05-input-too-long', '/describe?seed=too-long', null],
  ['06-input-service-error', '/describe?sample=error&seed=example', async (p) => {
    await p.getByRole('button', { name: 'Continue' }).click();
    await p.getByRole('alert').waitFor();
  }],
  ['07-decision-accept', '/understand?sample=accept&seed=example', null],
  ['08-decision-accept-options', '/understand?sample=accept&seed=example', async (p) => {
    await p.getByRole('button', { name: 'No, show other options' }).click();
    await p.getByRole('button', { name: 'Continue' }).click(); // validation: no choice yet
  }],
  ['09-decision-clarify-selected', '/understand?sample=clarify&seed=example', async (p) => {
    await p.getByText('Online fraud / cyber complaint').click();
  }],
  ['10-decision-out-of-scope', '/understand?sample=out_of_scope&seed=example', null],
  ['11-choose', '/choose?seed=example', null],
  ['12-not-covered', '/not-covered?seed=example', null],
  ['13-transition-confirmed', '/confirmed?seed=confirmed', null],
  ['14-review-index', '/review', null],
];

if (ONLY === 'thumbs') {
  for (const [name, path, act] of SCREENS.filter(([n]) => n !== '14-review-index')) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 0.5 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (!name.startsWith('02')) await page.goto(`${BASE}${path}`);
    if (act) await act(page);
    await page.waitForLoadState('networkidle');
    await page.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 72 });
    await page.close();
  }
  await browser.close();
  console.log('thumbs done');
  process.exit(0);
}

for (const [width, height] of Object.entries(WIDTHS)) {
  if (ONLY && !ONLY.split(',').includes(width)) continue;
  for (const [name, path, act] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: Number(width), height } });
    await page.emulateMedia({ reducedMotion: 'reduce' }); // settled states, no mid-transition frames
    if (!name.startsWith('02')) await page.goto(`${BASE}${path}`);
    if (act) await act(page);
    // Lazy images (the showroom's thumbnails) load only near the viewport: scroll once so a full-page capture has them.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState('networkidle');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 0) console.log(`OVERFLOW ${width} ${name}: ${overflow}px`);
    await page.screenshot({ path: `${OUT}/${width}-${name}.png`, fullPage: true });
    await page.close();
  }
}
await browser.close();
console.log('done');
