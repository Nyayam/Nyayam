// Review screenshots and showroom previews, from the production build served by `npm run preview` (port 4380).
//   node scripts/screenshots.mjs previews   → public/previews/<concept>.jpg (used by the showroom)
//   node scripts/screenshots.mjs review     → screenshots/desktop-1440/*.jpg and screenshots/mobile-375/*.jpg
//   a third argument captures only the shots whose id starts with it (e.g. `review clock`)
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = 'http://127.0.0.1:4380/#';
const mode = process.argv[2] ?? 'review';
const only = process.argv[3]; // optional: capture only the shots whose id starts with this

// Each shot: a route, the steps that put the concept in a meaningful state, and what to scroll to.
const SHOTS = [
  // The Nyayam prototype: the flow Home → Article 19 → six ways of reading → the next Article → where it lives.
  { id: 'nyayam-home', route: '/', steps: [], focus: null },
  { id: 'nyayam-19', route: '/constitution/19', steps: [], focus: null },
  { id: 'nyayam-19-meaning', route: '/constitution/19?lens=meaning', steps: [], focus: '.lens-intro' },
  { id: 'nyayam-19-structure', route: '/constitution/19?lens=structure', steps: [['click', ':is(.grounds-mark, .ground-chip):visible >> nth=3', 500]], focus: '.lens-intro', mobileFocus: '.figure' },
  { id: 'nyayam-19-connections', route: '/constitution/19?lens=connections', steps: [['wait', 500]], focus: '.lens-intro' },
  { id: 'nyayam-19-time-1950', route: '/constitution/19?lens=time', steps: [['click', '.rail label:has-text("1950")', 500]], focus: '#clause-1c', mobileFocus: '#clause-2' },
  { id: 'nyayam-19-practice', route: '/constitution/19?lens=practice', steps: [], focus: '.lens-intro' },
  { id: 'nyayam-19-question', route: '/constitution/19?q=off', steps: [], focus: '.ways' },
  { id: 'nyayam-21-structure', route: '/constitution/21?lens=structure', steps: [['click', '.anatomy-part >> nth=3', 500]], focus: '.lens-intro' },
  { id: 'nyayam-358', route: '/constitution/358', steps: [['wait', 600]], focus: null },
  { id: 'nyayam-index', route: '/constitution', steps: [], focus: null },
  { id: 'nyayam-atlas-19', route: '/constitution/19/atlas', steps: [['wait', 3500]], focus: null },
  { id: 'nyayam-situation', route: '/situations/defective-product', steps: [['wait', 1500]], focus: null },
  { id: 'showroom', route: '/lab', steps: [], focus: null },
  { id: 'showroom-exhibits', route: '/lab', steps: [], focus: 'section[aria-labelledby="ex-plain-sight"]' },
  { id: 'plain-sight', preview: true, route: '/plain-sight', steps: [['check', 'text=I bought a sewing machine'], ['click', 'text=Unfolded', 1200], ['check', 'text=Show plain words', 700]], focus: 'text=Read it' },
  { id: 'plain-sight-printed', route: '/plain-sight', steps: [['check', 'text=I bought a sewing machine']], focus: 'text=Read it' },
  { id: 'situation-map', preview: true, route: '/situation-map', steps: [['click', 'aside button:has-text("Consumer")', 900], ['click', 'aside button:has-text("Right to seek redressal")', 900], ['click', 'aside button:has-text("File a complaint")', 1300]], focus: 'fieldset' },
  { id: 'situation-map-start', route: '/situation-map', steps: [], focus: 'fieldset' },
  { id: 'route', preview: true, route: '/route', steps: [['fill', 'input[inputmode=numeric]', '45000'], ['check', 'text=Where you live, or personally work for gain'], ['check', 'text=Less than two years ago', 1200]], focus: 'text=Every road is drawn', mobileFocus: 'text=Your route' },
  { id: 'route-unsure', route: '/route', steps: [['check', 'text=Over ₹50 lakh, up to ₹2 crore'], ['check', 'text=I’m not sure', 1200]], focus: 'text=Every road is drawn', mobileFocus: 'text=When did it start?' },
  // Complaint Clock: deadlines as a world. Today is moved with the today handle (a slider); 'press' repeats a key.
  { id: 'clock', preview: true, route: '/clock', steps: [['wait', 2500], ['press', '[role="slider"]', 'PageUp', 2600]], focus: null },
  { id: 'clock-today', route: '/clock', steps: [['wait', 3000]], focus: null },
  { id: 'clock-appeal', route: '/clock', steps: [['wait', 2500], ['press', '[role="slider"]', 'PageUp', 100, 3], ['press', '[role="slider"]', 'Shift+ArrowRight', 2600, 3]], focus: null },
  { id: 'clock-inspect', route: '/clock', steps: [['wait', 2500], ['fill', 'input[role="combobox"]:visible', 'reply', 400], ['press', 'input[role="combobox"]:visible', 'Enter', 3000]], focus: null, mobileFocus: 'article[aria-labelledby="clock-card-title"]' },
  { id: 'clock-lab', route: '/clock', steps: [['wait', 2500], ['click', 'summary:visible:has-text("What has actually happened?")', 300], ['check', 'details:visible >> text=The goods need a laboratory test', 300], ['click', 'summary:visible:has-text("What has actually happened?")', 300], ['press', '[role="slider"]', 'PageUp', 2800, 3]], focus: null },
  { id: 'clock-whole', route: '/clock', steps: [['wait', 2500], ['click', 'label:visible:has-text("Whole procedure")', 2600]], focus: null },
  { id: 'clock-plan', route: '/clock', steps: [['wait', 1500], ['click', 'label:visible:has-text("Plan")', 1200]], focus: null },
  // Layers: temporal strata. Controls sit in the stage on desktop and below it on phones, hence :visible.
  { id: 'layers', preview: true, route: '/layers', steps: [['wait', 3500]], focus: null },
  { id: 'layers-2027', route: '/layers', steps: [['wait', 3000], ['click', 'nav[aria-label="Key dates"] button[aria-label^="1 January 2027"]:visible', 2600]], focus: null },
  { id: 'layers-core', route: '/layers', steps: [['wait', 3000], ['click', 'section[aria-labelledby="strata-text"] button:has-text("r. 4(7)")', 3200]], focus: null },
  { id: 'layers-search', route: '/layers', steps: [['wait', 3000], ['fill', 'input[role="combobox"]:visible', 'dark patterns', 600], ['click', '[role="option"]:visible', 3200]], focus: null },
  { id: 'layers-value', route: '/layers', steps: [['wait', 3000], ['click', 'label:visible:has-text("Value limits")', 3400]], focus: null },
  { id: 'layers-elevation', route: '/layers', steps: [['wait', 2500], ['click', 'label:visible:has-text("Elevation")', 1600]], focus: null },
  { id: 'atlas', preview: true, route: '/atlas', steps: [['wait', 2500]], focus: 'text=Find an Article' },
  { id: 'atlas-article-32', route: '/atlas', steps: [['wait', 2000], ['click', 'button:has-text("Article 32")', 1600]], focus: 'text=Find an Article' },
  { id: 'atlas-outline', route: '/atlas', steps: [['wait', 1500], ['click', 'text=Outline', 600]], focus: 'text=Find an Article' },
  // Atlas II. Selecting from the reading panel scrolls the space into view by itself, so those shots keep that scroll.
  { id: 'relief', preview: true, route: '/relief', steps: [['wait', 2500], ['click', '[aria-label="Reading panel"] button:has-text("Article 32 ")', 3800]], focus: null },
  { id: 'relief-whole', route: '/relief', steps: [['wait', 2500]], focus: 'text=Find in the Constitution' },
  { id: 'relief-article-21', route: '/relief', steps: [['wait', 2500], ['click', '[aria-label="Reading panel"] button:has-text("Article 21 ")', 3800]], focus: null },
  { id: 'relief-part', route: '/relief', steps: [['wait', 2500], ['click', 'aside li button:has(span:text-is("Part XVIII"))', 2500]], focus: null },
  { id: 'relief-search', route: '/relief', steps: [['wait', 2500], ['fill', 'input[type=search]', 'emergency', 2500]], focus: 'text=Find in the Constitution' },
  { id: 'relief-history', route: '/relief', steps: [['wait', 2500], ['click', 'label:has-text("History")', 2500], ['click', '[aria-label="Reading panel"] button:has-text("Forty-second Amendment")', 2000]], focus: 'text=Find in the Constitution' },
  { id: 'relief-outline', route: '/relief', steps: [['wait', 1500], ['click', 'label:has-text("Outline")', 600]], focus: 'text=Find in the Constitution' },
  { id: 'atlas-lab', route: '/atlas-lab', steps: [['wait', 800], ['click', 'text=Load and run the transition', 3500]], focus: null },
  { id: 'atlas-lab-findings', route: '/atlas-lab', steps: [['wait', 800]], focus: 'text=What the measurements showed' },
];

async function capture(page, shot, width) {
  // A fresh document for every shot: going to the same hash URL would not reload, and would keep the last state.
  await page.goto('about:blank');
  await page.goto(`${BASE}${shot.route}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(500);
  for (const [kind, sel, a, b, times = 1] of shot.steps) {
    if (kind === 'wait') await page.waitForTimeout(sel);
    else if (kind === 'press') {
      await page.locator(sel).first().focus();
      for (let i = 0; i < times; i++) await page.keyboard.press(a);
    }
    else if (kind === 'check') await page.locator(sel).first().check();
    else if (kind === 'click') await page.locator(sel).first().click();
    else if (kind === 'fill') await page.locator(sel).first().fill(a);
    await page.waitForTimeout((kind === 'fill' || kind === 'press' ? b : a) ?? 300);
  }
  const focus = width < 600 ? shot.mobileFocus ?? shot.focus : shot.focus;
  if (focus) {
    const box = await page.locator(focus).first().boundingBox();
    const top = await page.evaluate(() => window.scrollY);
    if (box) await page.evaluate((y) => window.scrollTo(0, y), Math.max(0, box.y + top - (width < 600 ? 120 : 124)));
    await page.waitForTimeout(500);
  }
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu'] });
if (mode === 'previews') {
  mkdirSync('public/previews', { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const shot of SHOTS.filter((s) => s.preview && (!only || s.id.startsWith(only)))) {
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
    for (const shot of SHOTS.filter((s) => !only || s.id.startsWith(only))) {
      await capture(page, shot, viewport.width);
      await page.screenshot({ path: `screenshots/${dir}/${shot.id}.jpg`, type: 'jpeg', quality: 80 });
      console.log(dir, shot.id);
    }
    await page.close();
  }
}
await browser.close();
