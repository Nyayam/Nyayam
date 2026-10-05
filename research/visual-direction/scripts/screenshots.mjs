// Review screenshots and showroom previews, from the production build served by `npm run preview` (port 4380).
//   node scripts/screenshots.mjs previews   → public/previews/<concept>.jpg (used by the showroom)
//   node scripts/screenshots.mjs review     → screenshots/desktop-1440/*.jpg and screenshots/mobile-375/*.jpg
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:4380/#';
const mode = process.argv[2] ?? 'review';

// Each shot: a route, the steps that put the concept in a meaningful state, and what to scroll to.
const SHOTS = [
  { id: 'showroom', route: '/', steps: [], focus: null },
  { id: 'showroom-exhibits', route: '/', steps: [], focus: 'section[aria-labelledby="ex-plain-sight"]' },
  { id: 'plain-sight', preview: true, route: '/plain-sight', steps: [['check', 'text=I bought a sewing machine'], ['click', 'text=Unfolded', 1200], ['check', 'text=Show plain words', 700]], focus: 'text=Read it' },
  { id: 'plain-sight-printed', route: '/plain-sight', steps: [['check', 'text=I bought a sewing machine']], focus: 'text=Read it' },
  { id: 'situation-map', preview: true, route: '/situation-map', steps: [['click', 'aside button:has-text("Consumer")', 900], ['click', 'aside button:has-text("Right to seek redressal")', 900], ['click', 'aside button:has-text("File a complaint")', 1300]], focus: 'fieldset' },
  { id: 'situation-map-start', route: '/situation-map', steps: [], focus: 'fieldset' },
  { id: 'route', preview: true, route: '/route', steps: [['fill', 'input[inputmode=numeric]', '45000'], ['check', 'text=Where you live, or personally work for gain'], ['check', 'text=Less than two years ago', 1200]], focus: 'text=Every road is drawn', mobileFocus: 'text=Your route' },
  { id: 'route-unsure', route: '/route', steps: [['check', 'text=Over ₹50 lakh, up to ₹2 crore'], ['check', 'text=I’m not sure', 1200]], focus: 'text=Every road is drawn', mobileFocus: 'text=When did it start?' },
  { id: 'clock', preview: true, route: '/clock', steps: [['check', 'text=The goods need a laboratory test'], ['fill', 'input[type=range]', '80', 500]], focus: 'text=Days since you filed' },
  { id: 'clock-appeal', route: '/clock', steps: [['fill', 'input[type=range]', '150', 500]], focus: 'text=Days since you filed' },
  { id: 'layers', preview: true, route: '/layers', steps: [['wait', 1200]], focus: 'text=Up to what value' },
  { id: 'layers-2027', route: '/layers', steps: [['click', 'text=An online platform’s duty'], ['click', 'text=Amendment in force', 1300]], focus: 'text=What must a platform' },
  { id: 'atlas', preview: true, route: '/atlas', steps: [['wait', 2500]], focus: 'text=Find an Article' },
  { id: 'atlas-article-32', route: '/atlas', steps: [['wait', 2000], ['click', 'button:has-text("Article 32")', 1600]], focus: 'text=Find an Article' },
  { id: 'atlas-outline', route: '/atlas', steps: [['wait', 1500], ['click', 'text=Outline', 600]], focus: 'text=Find an Article' },
];

async function capture(page, shot, width) {
  await page.goto(`${BASE}${shot.route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  for (const [kind, sel, a, b] of shot.steps) {
    if (kind === 'wait') await page.waitForTimeout(sel);
    else if (kind === 'check') await page.locator(sel).first().check();
    else if (kind === 'click') await page.locator(sel).first().click();
    else if (kind === 'fill') await page.locator(sel).first().fill(a);
    await page.waitForTimeout((kind === 'fill' ? b : a) ?? 300);
  }
  const focus = width < 600 ? shot.mobileFocus ?? shot.focus : shot.focus;
  if (focus) {
    const box = await page.locator(focus).first().boundingBox();
    const top = await page.evaluate(() => window.scrollY);
    if (box) await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, box.y + top - (width < 600 ? 120 : 80)));
    await page.waitForTimeout(500);
  }
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu'] });
if (mode === 'previews') {
  mkdirSync('public/previews', { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const shot of SHOTS.filter((s) => s.preview)) {
    await capture(page, shot, 1440);
    await page.screenshot({ path: `public/previews/${shot.id}.jpg`, type: 'jpeg', quality: 78 });
    console.log('preview', shot.id);
  }
} else {
  for (const [dir, viewport] of [
    ['desktop-1440', { width: 1440, height: 900 }],
    ['mobile-375', { width: 375, height: 812 }],
  ]) {
    mkdirSync(`screenshots/${dir}`, { recursive: true });
    const page = await browser.newPage({ viewport, isMobile: viewport.width < 600, hasTouch: viewport.width < 600 });
    for (const shot of SHOTS) {
      await capture(page, shot, viewport.width);
      await page.screenshot({ path: `screenshots/${dir}/${shot.id}.jpg`, type: 'jpeg', quality: 80 });
      console.log(dir, shot.id);
    }
    await page.close();
  }
}
await browser.close();
