// The landing page (DEC-065) in the production build, under the exact production CSP, on desktop and a 360 px
// phone. WebGL is the optional layer of DEC-066: never in the first load, and the page works without it.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspViolations.push(e.effectiveDirective));
  });
});

async function scrollThrough(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
  });
}

/** Every axe rule, colour contrast included. */
async function axeViolations(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    const results = await window.axe.run(document);
    return results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  });
}

function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return errors;
}

test('accessible at the top and after scrolling through every scene (axe, all rules)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('WE, THE PEOPLE OF INDIA');
  // The opening words arrive one at a time and scenes reveal with a staggered fade (up to about 2 s). axe counts
  // opacity, so it checks the settled state; the reduced-motion test below checks every end state at once.
  await page.waitForTimeout(2500);
  expect(await axeViolations(page)).toEqual([]);
  await scrollThrough(page);
  await page.waitForTimeout(2500);
  expect(await axeViolations(page)).toEqual([]);
});

test('the WebGL layer is not part of the first load; it loads only when its scene approaches', async ({ page }) => {
  const ink = [];
  page.on('request', (r) => /\/assets\/ink-[\w-]+\.js$/.test(r.url()) && ink.push(r.url()));
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(ink).toEqual([]);
  await scrollThrough(page);
  await page.waitForLoadState('networkidle');
  expect(ink.length).toBeLessThanOrEqual(1); // requested once, when the manuscript scene comes near
});

test('works without WebGL or canvas: no errors, no CSP violations, the manuscript image stays', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  const errors = collectErrors(page);
  await page.goto('/');
  await scrollThrough(page);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  await expect(page.locator('.hp-hand img').first()).toBeVisible();
});

test('reduced motion: no errors, no CSP violations, and the flow is one link away', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = collectErrors(page);
  await page.goto('/');
  await scrollThrough(page);
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  expect(await axeViolations(page)).toEqual([]); // every end state at once, nothing mid-fade
  await page.getByRole('link', { name: /start with your situation/i }).last().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Before you start');
});

test('the lit manuscript loads after the page, then stops drawing once the light settles', async ({ page }) => {
  const heroBeforeLoad = [];
  let loaded = false;
  page.on('load', () => (loaded = true));
  page.on('request', (r) => /\/assets\/hero-[\w-]+\.js$/.test(r.url()) && !loaded && heroBeforeLoad.push(r.url()));
  const errors = collectErrors(page);
  await page.goto('/');
  const hero = page.locator('.hp-hero');
  await expect(hero).toHaveAttribute('data-live', '', { timeout: 15000 });
  expect(heroBeforeLoad).toEqual([]); // not part of the first load
  await expect(hero).toHaveAttribute('data-motion', 'idle', { timeout: 20000 }); // the arrival has played and ended
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});

test('reduced motion: the manuscript is drawn once, lit, and never moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const hero = page.locator('.hp-hero');
  await expect(hero).toHaveAttribute('data-live', '', { timeout: 15000 });
  await expect(hero).toHaveAttribute('data-motion', 'idle', { timeout: 3000 });
});

test('without WebGL the still page stays in the opening', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(800);
  await expect(page.locator('.hp-hero')).not.toHaveAttribute('data-live', '');
  await expect(page.locator('.hp-hero-still')).toBeVisible();
});

// ---- The Lion Capital beside the bridge's six lines (Stambh.jsx, stambh.js; DEC-066)

/** Scrolls so the six lines' row is `offset` px from the top of the viewport. */
async function scrollToArc(page, offset) {
  await page.locator('.hp-bridge-arc').waitFor({ state: 'attached' });
  await page.evaluate((o) => {
    const top = document.querySelector('.hp-bridge-arc').getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top - o);
  }, offset);
}

test('the Lion Capital stands on the last line’s baseline, as tall as the six lines', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'beside the lines from 1024 px; under them on a phone');
  await page.emulateMedia({ reducedMotion: 'reduce' }); // every line in place at once
  await page.goto('/');
  await scrollToArc(page, 100);
  const m = await page.evaluate(async () => {
    await document.fonts.ready;
    const lines = [...document.querySelectorAll('.hp-arc-line span')];
    const baselineOf = (span) => {
      const probe = document.createElement('i');
      probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      span.appendChild(probe);
      const y = probe.getBoundingClientRect().top;
      probe.remove();
      return y;
    };
    const cs = getComputedStyle(lines[0]);
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const capTop = baselineOf(lines[0]) - ctx.measureText('T').actualBoundingBoxAscent;
    const object = document.querySelector('.hp-stambh-object').getBoundingClientRect();
    const arc = document.querySelector('.hp-arc').getBoundingClientRect();
    return { bottom: object.bottom - baselineOf(lines.at(-1)), top: object.top - capTop, gap: object.left - arc.right };
  });
  expect(Math.abs(m.bottom)).toBeLessThanOrEqual(2);
  expect(Math.abs(m.top)).toBeLessThanOrEqual(4);
  expect(m.gap).toBeGreaterThan(40); // beside the lines, clear of them
});

test('the Lion Capital’s light comes down with the lines, then stops drawing', async ({ page }) => {
  const errors = collectErrors(page);
  await page.goto('/');
  await page.waitForLoadState('load');
  await scrollToArc(page, 900); // still below the fold: the scene gets ready before the lines arrive
  const object = page.locator('.hp-stambh-object');
  await expect(object).toHaveAttribute('data-live', '', { timeout: 15000 });
  await expect(object).toHaveAttribute('data-motion', 'idle', { timeout: 5000 }); // waiting, not drawing
  await scrollToArc(page, 80);
  await expect(object).toHaveAttribute('data-motion', 'moving', { timeout: 3000 });
  await expect(object).toHaveAttribute('data-motion', 'idle', { timeout: 8000 }); // played once and settled
  await expect(page.getByRole('img', { name: /lion capital from sarnath/i })).toBeAttached();
  expect(errors).toEqual([]);
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
});

test('reduced motion: the Lion Capital is drawn once, at rest, and never moves', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForLoadState('load');
  await scrollToArc(page, 80);
  const object = page.locator('.hp-stambh-object');
  await expect(object).toHaveAttribute('data-live', '', { timeout: 15000 });
  await expect(object).toHaveAttribute('data-motion', 'idle', { timeout: 3000 });
});

test('without WebGL the Lion Capital’s photograph stands, with its label', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto('/');
  await page.waitForLoadState('load');
  await scrollToArc(page, 80);
  await page.waitForTimeout(1200);
  await expect(page.locator('.hp-stambh-object')).not.toHaveAttribute('data-live', '');
  await expect(page.locator('.hp-stambh-still')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Photograph: Chrisi1964, CC BY-SA 4.0' })).toBeVisible();
});
