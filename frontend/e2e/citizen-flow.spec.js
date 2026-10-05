// W03-10 in the production build: the citizen flow on fixtures, served by `vite preview` with the exact
// production CSP. Runs on desktop and on a 360 px phone (playwright.config.js).
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, test } from '@playwright/test';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const TEXT = 'The mixer I bought online stopped working after two days and the seller refuses a refund.';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__cspViolations = [];
    document.addEventListener('securitypolicyviolation', (e) => window.__cspViolations.push(e.effectiveDirective));
  });
});

/** Every axe rule, colour contrast included. axe is evaluated through DevTools, not as a page script. */
async function expectAccessible(page) {
  await page.evaluate(AXE);
  const violations = await page.evaluate(async () => {
    const results = await window.axe.run(document);
    return results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
  });
  expect(violations).toEqual([]);
}

/** No CSP violation, no horizontal scroll at this viewport. */
async function expectSound(page) {
  expect(await page.evaluate(() => window.__cspViolations)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

async function start(page, sample) {
  await page.goto(`/?sample=${sample}`);
  await page.getByRole('button', { name: 'I understand, continue' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What happened?');
}

async function describe(page, text = TEXT) {
  await page.getByRole('textbox', { name: 'What happened?' }).fill(text);
  await page.getByRole('button', { name: 'Continue' }).click();
}

test('first use: the disclaimer page is accessible and leads to the input', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('You don’t need to know the law.');
  await expect(page.getByRole('main')).toContainText('It is not legal advice');
  await expect(page.getByRole('list', { name: 'What Nyayam can help with' }).getByRole('listitem')).toHaveCount(5);
  await expectAccessible(page);
  await expectSound(page);
  await page.getByRole('button', { name: 'I understand, continue' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('situation input: counter, warning, consent, errors; accessible in every state', async ({ page }) => {
  await start(page, 'accept');
  await expect(page.getByText('0 of 1,000 characters')).toBeVisible();
  await expect(page.getByText("Don't enter names, phone numbers, account numbers or addresses.")).toBeVisible();
  await expectAccessible(page);
  await describe(page, 'ab');
  await expect(page.getByText('Describe what happened in at least 3 characters.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'What happened?' })).toBeFocused();
  await expectAccessible(page);
  await describe(page, 'x'.repeat(1200));
  await expect(page.getByText('1,200 of 1,000 characters, 200 too many')).toBeVisible();
  await expectAccessible(page);
  await expectSound(page);
});

test('accept: explicit confirmation, then the confirmed situation', async ({ page }) => {
  await start(page, 'accept');
  await describe(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Is this your situation?');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expectAccessible(page);
  await expectSound(page);
  await page.getByRole('button', { name: 'No, show other options' }).click();
  await expect(page.getByRole('heading', { name: 'Which is closest to your situation?' })).toBeFocused();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Choose an option to continue.')).toBeVisible();
  await expectAccessible(page);
  await page.getByText('Filing a police complaint').click(); // the whole row is the target
  await expect(page.getByRole('radio', { name: 'Filing a police complaint' })).toBeChecked();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Filing a police complaint');
  await expectAccessible(page);
  await expectSound(page);
});

test('clarify: options and "none of these", by keyboard only', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard path is checked on desktop');
  await start(page, 'clarify');
  await page.keyboard.press('Tab'); // from the focused heading into the form
  await page.keyboard.type(TEXT);
  await page.keyboard.press('Tab'); // consent
  await page.keyboard.press('Tab'); // continue
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Which is closest to your situation?');
  await expect(page.getByRole('radio')).toHaveCount(4);
  // Tab from the heading, past the description recap's edit link, to the first option.
  for (let i = 0; i < 5 && !(await page.getByRole('radio').first().evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(page.getByRole('radio').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Online fraud / cyber complaint' })).toBeChecked();
  await page.keyboard.press('Tab'); // continue
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Online fraud / cyber complaint');
});

test('out of scope: options and legal aid; "none of these" is not a dead end', async ({ page }) => {
  await start(page, 'out_of_scope');
  await describe(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This might not be covered yet');
  await expect(page.getByRole('region', { name: 'Free legal help' })).toBeVisible();
  await expectAccessible(page);
  await expectSound(page);
  await page.getByText('None of these', { exact: true }).click(); // the card is the target
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nyayam does not cover this yet');
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Choose from the five situations' }).click();
  await expect(page.getByRole('radio')).toHaveCount(6);
  await expectAccessible(page);
  await expectSound(page);
});

test('service error: the text is kept and the list is offered', async ({ page }) => {
  await start(page, 'error');
  await describe(page);
  await expect(page.getByRole('alert')).toContainText('Your description could not be checked right now.');
  await expect(page.getByRole('textbox', { name: 'What happened?' })).toHaveValue(TEXT);
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Choose your situation from the list' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Choose your situation');
});

test('the situation text never leaves the page and is not stored in the browser', async ({ page, baseURL }) => {
  const requests = [];
  page.on('request', (r) => requests.push(r));
  await start(page, 'accept');
  await describe(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Is this your situation?');
  expect(requests.filter((r) => !r.url().startsWith(baseURL))).toEqual([]);
  expect(requests.filter((r) => (r.postData() ?? '').includes('mixer'))).toEqual([]);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(stored).not.toContain('mixer');
});

test('every primary control is at least 44 px high', async ({ page }) => {
  await start(page, 'clarify');
  // The consent row is one target: a click on its explanation ticks the box.
  const consent = page.getByRole('checkbox', { name: 'Help improve Nyayam' });
  await page.getByText('personal details removed').scrollIntoViewIfNeeded();
  const hint = await page.getByText('personal details removed').boundingBox();
  await page.mouse.click(hint.x + 10, hint.y + hint.height / 2); // a real pointer click on the explanation
  await expect(consent).toBeChecked();
  await page.mouse.click(hint.x + 10, hint.y + hint.height / 2);
  await expect(consent).not.toBeChecked();
  for (const control of [page.getByRole('button', { name: 'Continue' })]) {
    expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await describe(page);
  const rows = page.locator('fieldset div.relative');
  for (const row of await rows.all()) expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect((await page.getByRole('link', { name: 'Describe it differently' }).boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('reduced motion: same text on every screen; nothing runs when reduced, only short feedback otherwise (T-MO-01/03)', async ({ page }) => {
  const walk = async (reducedMotion) => {
    await page.emulateMedia({ reducedMotion });
    const texts = [];
    await start(page, 'accept');
    texts.push(await page.locator('main').innerText());
    await describe(page);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Is this your situation?');
    texts.push(await page.locator('main').innerText());
    const animations = await page.evaluate(() =>
      document.getAnimations().map((a) => {
        const timing = a.effect.getComputedTiming();
        return { running: a.playState === 'running', duration: timing.duration, iterations: timing.iterations };
      }),
    );
    // Reduced: nothing runs. Otherwise only M0 feedback: finite and at most 250 ms (baseline §6, DEC-046).
    if (reducedMotion === 'reduce') expect(animations.filter((a) => a.running && a.duration > 1)).toEqual([]);
    for (const a of animations) {
      expect(a.iterations).not.toBe(Infinity);
      expect(a.duration).toBeLessThanOrEqual(250);
    }
    await page.getByRole('button', { name: 'Yes, continue' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Defective product / refund refused');
    texts.push(await page.locator('main').innerText());
    await page.evaluate(() => sessionStorage.clear());
    return texts;
  };
  expect(await walk('reduce')).toEqual(await walk('no-preference'));
});

test('reflows at 320 px with no horizontal scroll, on every screen (WCAG 1.4.10)', async ({ page, isMobile }) => {
  test.skip(isMobile, 'one run is enough; the viewport is set here');
  await page.setViewportSize({ width: 320, height: 700 });
  const fits = async () =>
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.goto('/?sample=out_of_scope');
  await fits();
  await page.getByRole('button', { name: 'I understand, continue' }).click();
  await describe(page, 'x'.repeat(1200));
  await fits();
  await describe(page);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This might not be covered yet');
  await fits();
  await page.getByText('None of these', { exact: true }).click(); // the card is the target
  await page.getByRole('button', { name: 'Continue' }).click();
  await fits();
  await page.getByRole('link', { name: 'Choose from the five situations' }).click();
  await expect(page.getByRole('radio')).toHaveCount(6);
  await fits();
});

// ------------------------------------------------------------------ visual-approval prototype

const SEEDED = [
  '/',
  '/describe?seed=example',
  '/describe?seed=too-long',
  '/understand?sample=accept&seed=example',
  '/understand?sample=clarify&seed=example',
  '/understand?sample=out_of_scope&seed=example',
  '/choose?seed=example',
  '/not-covered?seed=example',
  '/confirmed?seed=confirmed',
  '/review',
];

test('every screen fits 1440, 1024, 768, 375 and 360 px; the thread is labelled from 768', async ({ page, isMobile }) => {
  test.skip(isMobile, 'the widths are set here');
  for (const width of [1440, 1024, 768, 375, 360]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of SEEDED) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectSound(page);
      if (path.startsWith('/describe') || path.startsWith('/understand') || path.startsWith('/confirmed')) {
        await expect(page.getByText(/^Step \d of 4$/)).toBeVisible();
        await expect(page.getByText('You are here')).toBeAttached(); // announced, not shown
        // From md every stage is labelled on the thread; on phones the current stage is named in the sentence.
        const label = page.getByRole('region', { name: 'Progress' }).getByText('Your route', { exact: true });
        const box = await label.boundingBox();
        if (width >= 768) expect(box.width).toBeGreaterThan(20);
        else expect(box.width).toBeLessThanOrEqual(1); // visually hidden, still read
      }
    }
  }
});

test('every seeded screen passes axe, desktop and phone', async ({ page }) => {
  for (const path of SEEDED) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expectAccessible(page);
  }
});

test('the journey thread moves when the stage changes (240 ms), and not under reduced motion', async ({ page, isMobile }) => {
  test.skip(isMobile, 'checked once, on desktop');
  const transitionsAfterConfirm = async (reducedMotion) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/understand?sample=accept&seed=example');
    await page.getByRole('button', { name: 'Yes, continue' }).click();
    await expect(page.getByText('We understand what you’re dealing with.')).toBeVisible();
    return page.evaluate(() =>
      document
        .getAnimations()
        .filter((a) => a.transitionProperty && a.effect.target.closest('[aria-label="Progress"]'))
        .map((a) => ({ property: a.transitionProperty, duration: a.effect.getComputedTiming().duration })),
    );
  };
  const moving = await transitionsAfterConfirm('no-preference');
  expect(moving.length).toBeGreaterThan(0);
  for (const t of moving) expect(t.duration).toBe(240);
  const reduced = await transitionsAfterConfirm('reduce');
  for (const t of reduced) expect(t.duration).toBeLessThanOrEqual(1);
});

test('"Mark draft copy" outlines draft wording and never the approved disclaimer', async ({ page, isMobile }) => {
  if (isMobile) {
    // On phones the review controls live in the showroom; the brand link keeps the in-memory setting.
    await page.goto('/review');
    await page.getByRole('main').getByRole('checkbox', { name: 'Mark draft copy' }).check();
    await page.getByRole('link', { name: 'Nyayam' }).click();
  } else {
    await page.goto('/');
    await page.getByRole('checkbox', { name: 'Mark draft copy' }).check();
  }
  await expect(page.getByRole('heading', { level: 1 })).toContainText('You don’t need to know the law.');
  const outlined = await page.evaluate(() =>
    [...document.querySelectorAll('main *')]
      .filter((el) => getComputedStyle(el).outlineStyle === 'dashed')
      .map((el) => el.textContent),
  );
  expect(outlined.length).toBeGreaterThan(0);
  expect(outlined.join(' ')).not.toContain('It is not legal advice');
  await expectSound(page);
});
