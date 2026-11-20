// P-3 study: the two treatments of law that is made but not yet in force, captured in the same states for comparison.
// From the production build served by `npm run preview` (port 4380). Output: screenshots/p3/<state>-<width>-<style>.jpg;
// scripts/p3-sheets.py then pairs them side by side (colour and greyscale) for the write-up in P3_STUDY.md.
//   before  — 5 August 2026: G.S.R. 789(E) not yet made
//   waiting — 5 October 2026 (today): made on 9 September 2026, in force from 1 January 2027
//   after   — 1 January 2027: in force, as scheduled (a date after today)
//   core    — today, r. 4(5) opened: the reading card for a provision the amendment will replace
//   new     — today, r. 4(15) opened: a provision that exists only from 1 January 2027
//   flat    — today, the elevation (the 2D view and WebGL fallback)
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const BASE = process.env.BASE ?? 'http://127.0.0.1:4380/#';
const OUT = 'screenshots/p3';
const STYLES = ['strata', 'held'];
const slider = '[aria-roledescription="legal strata"] [role="slider"]';
const STATES = {
  before: async (page) => {
    await page.locator(slider).focus();
    for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(2200);
  },
  waiting: async (page) => page.waitForTimeout(500),
  after: async (page) => {
    await page.locator('nav[aria-label="Key dates"] button[aria-label^="1 January 2027"]:visible').click();
    await page.waitForTimeout(2600);
  },
  core: async (page) => {
    await page.locator('section[aria-labelledby="strata-text"] button:has-text("r. 4(5)")').click();
    await page.waitForTimeout(3200);
  },
  new: async (page) => {
    await page.locator('section[aria-labelledby="strata-text"] button:has-text("r. 4(15)")').click();
    await page.waitForTimeout(3200);
  },
  flat: async (page) => {
    await page.locator('label:visible:has-text("Elevation")').click();
    await page.waitForTimeout(1600);
  },
};

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
for (const [width, height, mobile] of [[1440, 900, false], [375, 812, true]]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  for (const style of STYLES) {
    for (const [state, act] of Object.entries(STATES)) {
      await page.goto('about:blank');
      await page.goto(`${BASE}/layers?p3=${style}`, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.__strata?.pieces || document.querySelector('[aria-label="Front elevation of the strata"]'));
      await page.waitForTimeout(2800);
      await act(page);
      // Phones: the reading card sits below the stage; show it.
      if (mobile && (state === 'core' || state === 'new')) {
        // The card's top, just below the sticky lab bar.
        await page.evaluate(() => {
          const top = document.querySelector('article[aria-labelledby="core-title"]').getBoundingClientRect().top;
          const bar = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
          window.scrollBy(0, top - bar - 12);
        });
      } else await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${OUT}/${state}-${width}-${style}.jpg`, type: 'jpeg', quality: 82 });
      console.log(`${state}-${width}-${style}`);
    }
  }
  await page.close();
}
await browser.close();
