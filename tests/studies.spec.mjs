import { expect, openStudy, reader, readerClosed, settled, STUDIES, studyLink, test } from './site.mjs';

const title = page => reader(page).locator('#article-title').last();
const scroller = page => reader(page).locator('.scroller').last();

test.describe('a case study over the homepage', () => {
  for (const [id, [path, name]] of Object.entries(STUDIES)) {
    test(`${name} opens, takes the real address and closes`, async ({ page }) => {
      await page.goto('/');
      const home = await page.title();
      await openStudy(page, id);
      await expect(page).toHaveURL(path);
      await expect(title(page)).toHaveText(name);
      await expect(title(page)).toBeFocused();
      await expect(page).toHaveTitle(new RegExp(name));
      await expect(reader(page)).toHaveAccessibleName(name);
      await reader(page).getByRole('button', { name: 'Close' }).click();
      await readerClosed(page);
      await expect(page).toHaveURL('/');
      await expect(page).toHaveTitle(home);
      await expect(studyLink(page, id)).toBeFocused();
      await expect(page.locator(`[data-plate="${id}"]`)).toHaveCSS('visibility', 'visible');
    });
  }

  test('Escape, the dimmed page and Back all close it', async ({ page, isMobile }) => {
    await page.goto('/');
    const at = () => page.evaluate(() => Math.round(scrollY));
    const ways = [() => page.keyboard.press('Escape'), () => page.goBack()];
    if (!isMobile) ways.push(() => page.mouse.click(14, 420));
    for (const leave of ways) {
      await openStudy(page, 'vex');
      await settled(title(page));
      const before = await at();
      await leave();
      await readerClosed(page);
      await expect(page).toHaveURL('/');
      expect(await at()).toBe(before);
    }
  });

  test('keeps focus inside and the page behind still', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/');
    await openStudy(page, 'yare');
    const before = await page.evaluate(() => scrollY);
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement === document.body || document.querySelector('dialog.reader').contains(document.activeElement))).toBe(true);
    }
    await scroller(page).hover();
    await page.mouse.wheel(0, 900);
    await expect.poll(() => scroller(page).evaluate(el => el.scrollTop)).toBeGreaterThan(300);
    expect(await page.evaluate(() => scrollY)).toBe(before);
  });

  test('Next, Back and Forward walk through the studies', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'mathscan');
    await reader(page).locator('a[data-next]').last().click();
    await expect(page).toHaveURL('/projects/vex/');
    await expect(title(page)).toHaveText('VEX Robotics');
    await expect(title(page)).toBeFocused();
    expect(await scroller(page).evaluate(el => el.scrollTop)).toBe(0);
    await page.goBack();
    await expect(page).toHaveURL('/projects/mathscan/');
    await expect(title(page)).toHaveText('MathScan AI');
    await page.goForward();
    await expect(title(page)).toHaveText('VEX Robotics');
    await expect(reader(page).locator('.scroller')).toHaveCount(1);
    await reader(page).getByRole('button', { name: 'Close' }).click();
    await readerClosed(page);
    await expect(page).toHaveURL('/');
    for (const id of ['mathscan', 'vex']) await expect(page.locator(`[data-plate="${id}"]`)).toHaveCSS('visibility', 'visible');
  });

  test('closing after Next lands on the study that was read, with its button in view', async ({ page }) => {
    const ids = Object.keys(STUDIES);
    await page.goto('/');
    await openStudy(page, ids[0]);
    for (const id of [...ids.slice(1), ids[0]]) {
      await reader(page).locator('a[data-next]').last().click();
      await expect(title(page)).toHaveText(STUDIES[id][1]);
      await reader(page).getByRole('button', { name: 'Close' }).click();
      await readerClosed(page);
      await expect(studyLink(page, id)).toBeFocused();
      await expect(studyLink(page, id)).toBeInViewport({ ratio: 1 });
      await expect(page.locator(`[data-plate="${id}"]`)).toBeInViewport({ ratio: .6 });
      await studyLink(page, id).press('Enter');
      await expect(title(page)).toHaveText(STUDIES[id][1]);
    }
  });

  test('hurrying never leaves it stuck', async ({ page }) => {
    await page.goto('/');
    const tap = selector => page.evaluate(s => [...document.querySelectorAll(s)].at(-1).click(), selector);
    for (const gap of [0, 60, 130]) {
      await openStudy(page, 'mathscan');
      await tap('.reader a[data-next]');
      await page.waitForTimeout(gap);
      await tap('.reader-close');
      await readerClosed(page);
      await expect(page).toHaveURL('/');
      await studyLink(page, 'vex').press('Enter');
      await expect(title(page)).toHaveText('VEX Robotics');
      await page.evaluate(() => { const next = document.querySelector('.reader a[data-next]'); next.click(); next.click(); });
      await expect(title(page)).toHaveText('QuantifyAI'); // two presses at once move on once
      await page.waitForTimeout(gap);
      await tap('.reader a[data-next]');
      await expect(title(page)).toHaveText('Yare');
      await page.waitForTimeout(gap);
      await page.goBack();
      await expect(title(page)).toHaveText('QuantifyAI');
      await expect(scroller(page)).toHaveCSS('opacity', '1');
      expect(await scroller(page).evaluate(el => el.scrollTop)).toBe(0);
      await expect(scroller(page).locator('a[data-next] b')).toHaveCSS('visibility', 'visible');
      await expect(scroller(page).locator('a[data-next]')).not.toHaveAttribute('aria-busy');
      await tap('.reader-close');
      await page.goForward(); // pressed while it is still closing
      await expect(title(page)).toHaveText('VEX Robotics');
      await expect(page).toHaveURL('/projects/vex/');
      await page.keyboard.press('Escape');
      await readerClosed(page);
      await expect(page).toHaveURL('/');
    }
  });

  test('a reload stays on the study, and Back still returns to the homepage', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'cascadebench');
    await expect(page).toHaveURL('/research/cascadebench/');
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('CascadeBench');
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.locator('#projects')).toBeAttached();
  });

  test('a new tab gets the page itself', async ({ page, context, isMobile }) => {
    test.skip(isMobile, 'modifier keys');
    await page.goto('/');
    const link = page.locator('[data-open="yare"].button');
    const [tab] = await Promise.all([context.waitForEvent('page'), link.click({ modifiers: ['ControlOrMeta'] })]);
    await expect(tab).toHaveURL('/projects/yare/');
    await expect(reader(page)).toBeHidden();
  });

  test('follows the link when the reader cannot load', async ({ page }) => {
    await page.route('**/assets/reader.js*', route => route.abort());
    await page.goto('/');
    await page.locator('[data-open="mathscan"].button').click();
    await expect(page).toHaveURL('/projects/mathscan/');
    await expect(page.locator('dialog.reader')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('MathScan AI');
  });

  test('works without motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await openStudy(page, 'quantifyai');
    await expect(title(page)).toBeFocused();
    await reader(page).locator('a[data-next]').last().click();
    await expect(title(page)).toHaveText('Yare');
    await page.keyboard.press('Escape');
    await readerClosed(page);
    await expect(page).toHaveURL('/');
  });
});

test.describe('the demos', () => {
  const places = {
    'over the homepage': async (page, id) => { await page.goto('/'); await openStudy(page, id); return reader(page); },
    'on the case-study page': async (page, id) => { await page.goto(STUDIES[id][0]); return page.locator('main'); },
  };
  for (const [where, open] of Object.entries(places)) {
    test(`MathScan worksheet, ${where}`, async ({ page }) => {
      const view = await open(page, 'mathscan');
      await expect(view.getByText('built-in answer key')).toBeVisible();
      await view.getByRole('button', { name: 'Check the work' }).click();
      await view.getByRole('button', { name: 'x = 4' }).click();
      await expect(view.locator('.ms-proof')).toContainText('Try again');
      await view.getByRole('button', { name: 'x = 5' }).click();
      await expect(view.locator('.ms-proof')).toContainText('3 × 5 + 5 = 20');
      await view.getByRole('button', { name: 'Reset the sample' }).click();
      await expect(view.locator('.ms-final')).toContainText('x = 3');
      await expect(view.getByRole('button', { name: 'Check the work' })).toBeVisible();
    });

    test(`VEX intake, ${where}`, async ({ page }) => {
      const view = await open(page, 'vex');
      const pin = view.locator('.vd-pin'), slider = view.getByRole('slider', { name: 'Pin position' });
      const where0 = await pin.evaluate(el => el.style.transform);
      await slider.fill('60');
      await expect(slider).toHaveAttribute('aria-valuetext', /^60%, /);
      await expect(view.locator('.intake-stages .now')).toHaveCount(1);
      expect(await pin.evaluate(el => el.style.transform)).not.toBe(where0);
      await view.getByRole('button', { name: 'Play intake' }).click();
      await expect(view.getByRole('button', { name: 'Pause' })).toBeVisible();
      await expect(view.getByRole('button', { name: 'Replay intake' })).toBeVisible();
      await expect(slider).toHaveValue('100');
    });

    test(`QuantifyAI risk demo, ${where}`, async ({ page }) => {
      const view = await open(page, 'quantifyai');
      const demo = view.locator('[data-demo="market"]');
      await expect(demo).toContainText(/illustrat|invented|made[- ]up|sample/i);
      const before = await demo.innerText();
      const slider = demo.locator('input[type=range]').first();
      await slider.focus();
      for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
      await expect.poll(() => demo.innerText()).not.toBe(before);
    });
  }

  test('the homepage buttons open straight into them', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-open="vex#demo"]').click();
    await expect(reader(page).getByRole('button', { name: 'Pause' })).toBeVisible();
    await page.keyboard.press('Escape');
    await readerClosed(page);
    await page.locator('[data-open="mathscan#demo"]').click();
    await expect(reader(page).getByRole('button', { name: 'Check the work' })).toBeInViewport();
    await page.keyboard.press('Escape');
    await readerClosed(page);
    await page.locator('[data-open="quantifyai#demo"]').click();
    await expect(reader(page).locator('[data-demo="market"]')).toBeInViewport();
  });

  test('without motion the intake moves one stage at a time', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/projects/vex/');
    const next = page.getByRole('button', { name: 'Next stage' });
    for (const at of ['30', '62']) { await next.click(); await expect(page.getByRole('slider')).toHaveValue(at); }
    await next.click();
    await expect(page.getByRole('button', { name: 'Start again' })).toBeVisible();
  });
});

test.describe('the case-study pages', () => {
  for (const [id, [path, name]] of Object.entries(STUDIES)) {
    test(`${name} stands on its own`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(name);
      await expect(page).toHaveTitle(new RegExp(name));
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', `https://atharv-sharma06.github.io${path}`);
      expect((await page.locator('meta[name=description]').getAttribute('content')).length).toBeGreaterThan(40);
      const parts = page.locator('.rail a');
      for (const href of await parts.evaluateAll(as => as.map(a => a.getAttribute('href')))) await expect(page.locator(href)).toHaveCount(1);
      await expect(page.locator('a[data-next]')).toHaveCount(1);
      await page.locator('a[data-next]').click();
      expect(Object.values(STUDIES).map(([p]) => p)).toContain(new URL(page.url()).pathname);
      expect(page.url()).not.toContain(path);
    });
  }

  test('images load and none is stretched', async ({ page }) => {
    for (const path of ['/', '/projects/quantifyai/']) {
      await page.goto(path);
      for (const image of await page.locator('main img:not(.stage-poster)').all()) {
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
        const off = await image.evaluate(i => getComputedStyle(i).objectFit === 'cover' ? 0 : Math.abs(i.clientWidth / i.clientHeight / (i.naturalWidth / i.naturalHeight) - 1));
        expect(off, await image.getAttribute('src')).toBeLessThan(.02);
      }
    }
  });
});
