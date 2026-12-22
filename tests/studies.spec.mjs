import { expect, openStudy, reader, readerClosed, sceneOf, settled, STUDIES, studyLink, test, touch } from './site.mjs';

const title = page => reader(page).locator('#article-title').last();
const scroller = page => reader(page).locator('.scroller').last();
const plate = (page, id) => page.locator(`[data-plate="${id}"]`);
const scrolled = page => page.evaluate(() => Math.round(scrollY));
/* Follows the drawing while a study closes. Tells how far from its place on the homepage it was when that took over,
   and how much of it was ever cut off by the edge of the scrolling part. */
const landing = async (page, id, leave) => {
  await page.evaluate(id => {
    const home = document.querySelector(`[data-plate="${id}"]`);
    Object.assign(window, { off: 0, cut: 0 });
    const follow = () => {
      const flying = [...document.querySelectorAll('dialog.reader .landing')].at(-1);
      if (!flying) return;
      const a = flying.getBoundingClientRect(), b = home.getBoundingClientRect(), box = flying.closest('.scroller').getBoundingClientRect();
      if (a.width) { // it measures nothing once the window has shut
        window.off = Math.max(Math.abs(a.left - b.left), Math.abs(a.top - b.top));
        window.cut = Math.max(window.cut, box.top - Math.max(0, a.top), box.left - Math.max(0, a.left), Math.min(innerWidth, a.right) - box.right, Math.min(innerHeight, a.bottom) - box.bottom);
      }
      requestAnimationFrame(follow);
    };
    follow();
  }, id);
  await leave();
  await readerClosed(page);
  return page.evaluate(() => ({ off: window.off, cut: window.cut }));
};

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
      if (await plate(page, id).isVisible()) await expect(plate(page, id)).toHaveCSS('visibility', 'visible');
      expect(await page.evaluate(() => [...document.querySelectorAll('.frame,.plate')].filter(el => el.style.visibility).length)).toBe(0);
    });
  }

  test('a title and a picture open it too, and focus comes back to its button', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('heading', { name: 'QuantifyAI' }).locator('a').click();
    await expect(title(page)).toHaveText('QuantifyAI');
    await page.keyboard.press('Escape');
    await readerClosed(page);
    const picture = page.locator('.cover[data-open="mathscan"]');
    await picture.scrollIntoViewIfNeeded();
    await picture.click({ position: { x: 40, y: 40 } });
    await expect(title(page)).toHaveText('MathScan AI');
    await page.keyboard.press('Escape');
    await readerClosed(page);
    await expect(studyLink(page, 'mathscan')).toBeFocused();
  });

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

  test('Escape pressed twice closes it once, and what is opened next stays open', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'vex');
    await settled(title(page));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(60);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    await studyLink(page, 'quantifyai').evaluate(link => link.click());
    await expect(title(page)).toHaveText('QuantifyAI');
    await page.waitForTimeout(1200);
    await expect(reader(page)).toBeVisible();
    await expect(page).toHaveURL('/projects/quantifyai/');
  });

  test('dragging it down closes it, and its drawing lands where it belongs', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch');
    await page.goto('/');
    await studyLink(page, 'vex').evaluate(link => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await openStudy(page, 'vex');
    await settled(title(page));
    const bar = await reader(page).locator('.reader-bar').boundingBox(), finger = await touch(page), at = { x: 120, y: bar.y + 20 };
    const { off, cut } = await landing(page, 'vex', async () => {
      await finger.down(at);
      for (let i = 1; i <= 8; i++) { await finger.move({ x: at.x, y: at.y + i * 28 }); await page.waitForTimeout(16); }
      await finger.up();
    });
    expect(off).toBeLessThan(3);
    expect(cut).toBeLessThan(1);
    await expect(page).toHaveURL('/');
    await expect(studyLink(page, 'vex')).toBeFocused();
  });

  test('closing leaves the page exactly where it was', async ({ page }) => {
    await page.goto('/');
    await sceneOf(page);
    const check = async (id, open) => {
      const before = await scrolled(page), box = await open.boundingBox();
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2); // `open.click()` would scroll the page itself
      await expect(title(page)).toHaveText(STUDIES[id][1]);
      await settled(title(page));
      expect(await scrolled(page)).toBe(before);
      await page.keyboard.press('Escape');
      await readerClosed(page);
      expect(await scrolled(page)).toBe(before);
    };
    for (const part of [.16, .5, .9]) { // how far down the window its button is
      await studyLink(page, 'vex').evaluate((link, part) => { const r = link.getBoundingClientRect(); scrollBy({ top: (r.top + r.bottom) / 2 - part * innerHeight, behavior: 'instant' }); }, part);
      await check('vex', studyLink(page, 'vex'));
    }
    const picture = page.locator('.cover[data-open="quantifyai"]'); // with the button still further down
    await picture.evaluate(el => scrollBy({ top: el.getBoundingClientRect().bottom - innerHeight + 4, behavior: 'instant' }));
    await check('quantifyai', picture);
  });

  for (const reducedMotion of ['no-preference', 'reduce']) test(`a link to Contact closes it and goes there, and Back returns to the study’s place (motion: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto('/');
    await studyLink(page, 'earnings-calls').evaluate(link => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const before = await scrolled(page);
    await openStudy(page, 'earnings-calls');
    await reader(page).getByRole('link', { name: 'Get in touch' }).last().click();
    await readerClosed(page);
    await expect(page).toHaveURL('/#contact');
    await expect(page.locator('#contact h2')).toBeInViewport({ ratio: 1 });
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect.poll(() => scrolled(page)).toBe(before);
  });

  test('the pin is where the homepage has it when the drawing gets there', async ({ page }) => {
    await page.goto('/');
    await sceneOf(page);
    await openStudy(page, 'mathscan');
    await reader(page).locator('a[data-next]').last().click();
    await expect(title(page)).toHaveText('VEX Robotics');
    await settled(title(page));
    await page.evaluate(() => {
      const follow = () => { const robot = document.querySelector('dialog.reader .intake'); if (robot) { window.pin = Number(robot.dataset.at); requestAnimationFrame(follow); } };
      follow();
    });
    await reader(page).getByRole('button', { name: 'Close' }).click();
    await readerClosed(page);
    await page.waitForTimeout(300); // long enough for the homepage to place its own
    const [last, now] = await page.evaluate(() => [window.pin, Number(document.querySelector('[data-plate=vex]').dataset.at)]);
    expect(Math.abs(last - now)).toBeLessThan(.02);
  });

  test('the contents mark the part that was asked for, even when it can’t reach the top', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones have no list of contents');
    await page.setViewportSize({ width: 1920, height: 1200 });
    const follow = async view => {
      for (const link of await view.locator('.rail a').all()) {
        await link.click();
        await settled(view.locator('.part').last());
        await expect(view.locator('.rail a[aria-current]')).toHaveText(await link.innerText());
      }
    };
    await page.goto(STUDIES['earnings-calls'][0]);
    await follow(page.locator('main'));
    await page.goto('/');
    await openStudy(page, 'earnings-calls');
    await settled(title(page));
    await follow(reader(page));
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
    await expect(reader(page).locator('.scroller')).toHaveCount(1, { timeout: 1000 });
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
    test.setTimeout(60_000);
    const ids = Object.keys(STUDIES);
    await page.goto('/');
    await openStudy(page, ids[0]);
    for (const id of [...ids.slice(1), ids[0]]) {
      await reader(page).locator('a[data-next]').last().click();
      await expect(title(page)).toHaveText(STUDIES[id][1]);
      await settled(title(page));
      const drawn = await plate(page, id).evaluate(el => el.getBoundingClientRect().width > 0); // phones leave two diagrams to their studies
      const { off, cut } = await landing(page, id, () => reader(page).getByRole('button', { name: 'Close' }).click());
      if (drawn) expect(off, id).toBeLessThan(3);
      if (drawn) expect(cut, id).toBeLessThan(1);
      await expect(studyLink(page, id)).toBeFocused();
      await expect(studyLink(page, id)).toBeInViewport({ ratio: 1 });
      if (drawn) await expect(plate(page, id)).toBeInViewport({ ratio: .6 });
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

  test('after closing, Back still returns to the same place on the homepage', async ({ page }) => {
    await page.goto('/');
    await sceneOf(page);
    const at = () => page.evaluate(() => Math.round(scrollY));
    for (const leave of [() => reader(page).getByRole('button', { name: 'Close' }).click(), () => page.keyboard.press('Escape'), () => page.goBack()]) {
      await studyLink(page, 'vex').evaluate(link => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const before = await at();
      await openStudy(page, 'vex');
      await settled(title(page));
      await leave();
      await readerClosed(page);
      await page.evaluate(() => { location.hash = 'contact'; });
      await expect.poll(at).toBeGreaterThan(before + 2000);
      await page.goBack();
      await expect.poll(at).toBe(before);
    }
  });

  test('Forward after a reload finds the study again, contents links included', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'vex');
    await page.reload();
    const heading = page.getByRole('heading', { level: 1 });
    await page.evaluate(() => { location.hash = 'demo'; });
    await expect(page).toHaveURL('/projects/vex/#demo');
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(heading).toContainText('Atharv');
    for (const path of ['/projects/vex/', '/projects/vex/#demo']) {
      await page.goForward();
      await expect(page).toHaveURL(path);
      await expect(heading).toHaveText('VEX Robotics');
    }
  });

  test('Forward still finds it when the homepage has hardly begun to load', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'vex');
    await page.reload();
    await page.route('**/assets/site.js*', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
    await page.goBack({ waitUntil: 'commit' });
    const heading = page.getByRole('heading', { level: 1 });
    await expect(heading).toContainText('Atharv');
    await page.goForward({ waitUntil: 'commit' });
    await expect(heading).toHaveText('VEX Robotics');
    await expect(page).toHaveURL('/projects/vex/');
  });

  test('turning the phone while reading still leads back to the study’s place', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phones turn');
    await page.goto('/');
    await studyLink(page, 'vex').evaluate(link => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await openStudy(page, 'vex');
    await page.setViewportSize({ width: 844, height: 390 });
    await reader(page).getByRole('button', { name: 'Close' }).click();
    await readerClosed(page);
    await expect(studyLink(page, 'vex')).toBeInViewport({ ratio: 1 });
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
      const check = view.getByRole('button', { name: 'Check the work' });
      await check.scrollIntoViewIfNeeded();
      await settled(check);
      const before = await check.boundingBox();
      await check.click();
      await expect(view.getByRole('button', { name: 'x = 4' })).toBeVisible();
      expect((await view.locator('.vis.ms .btn, .vis.ms button').first().boundingBox()).y).toBeCloseTo(before.y, 0); // it doesn't jump away from under the pointer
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
      const pin = view.locator('.landing > :first-child .vd-pin'), slider = view.getByRole('slider', { name: 'Pin position' });
      const where0 = await pin.evaluate(el => el.style.transform);
      await slider.fill('60');
      await expect(slider).toHaveAttribute('aria-valuetext', /^60%, /);
      await expect(view.locator('.intake-stages .now')).toHaveCount(1);
      expect(await pin.evaluate(el => el.style.transform)).not.toBe(where0);
      await view.getByRole('button', { name: 'Play intake' }).click();
      await expect(view.getByRole('button', { name: 'Pause' })).toBeVisible();
      await expect(view.getByRole('button', { name: 'Replay intake' })).toBeVisible();
      await expect(slider).toHaveValue('100');
      await expect(view.locator('.intake-stages li').last()).toHaveAttribute('aria-current', 'step');
      await expect(view.locator('.intake-run').getByRole('status')).toHaveText('4 of 4: Scoring mechanism');
    });

    test(`QuantifyAI risk demo, ${where}`, async ({ page }) => {
      const view = await open(page, 'quantifyai');
      const demo = view.locator('[data-demo="market"]');
      await expect(demo).toContainText('Illustrative data');
      const slider = view.getByRole('slider', { name: 'Trading day' }), says = demo.locator('.insight');
      const dot = () => demo.locator('circle').evaluate(c => ({ x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) }));
      await expect(demo.locator('output')).toHaveText('$109.00');
      await expect(says).toHaveText('You’re up 9% overall, but 6.8% below the $117 peak. That drop is called drawdown.');
      const before = await dot();
      await slider.focus();
      for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
      await expect(demo.locator('output')).toHaveText('$123.00');
      await expect(says).toHaveText('New high. The portfolio has no drawdown today.');
      const after = await dot();
      expect(after.x).toBeGreaterThan(before.x + 100);
      expect(after.y).toBeLessThan(before.y - 50);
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
    for (const [i, at] of ['28', '60', '100'].entries()) {
      await next.click();
      await expect(page.getByRole('slider')).toHaveValue(at);
      await expect(page.locator('.intake-stages .now')).toHaveCount(1);
      await expect(page.locator('.intake-stages li').nth(i + 1)).toHaveClass(/now/);
    }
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

  /* If one of these fails because the work has moved on, change the claim first and the test second. */
  test('unfinished work says so wherever it is shown', async ({ page, isMobile }) => {
    test.skip(isMobile, 'one browser is enough');
    const SAYS = {
      '/': [['#study-earnings', 'Inconclusive.'], ['#study-earnings', 'its figures aren’t published yet'], ['#study-injection', 'There are no results to report yet.'], ['#cascadebench', 'No paid or frontier model has been scored yet.'], ['#case-yare', 'An unreleased Mac app']],
      '/research/earnings-calls/': [['main', 'This study can’t tell.'], ['main', 'not accepted'], ['main', 'the numbers on this page come from the first version']],
      '/research/prompt-injection/': [['main', 'no results to report yet'], ['main', 'no published results']],
      '/research/cascadebench/': [['main', 'No paid or frontier model has been scored yet.'], ['main', 'The paid pilot hasn’t been run']],
      '/projects/yare/': [['main', 'It isn’t released.'], ['main', 'we haven’t measured a speed-up']],
    };
    for (const [path, claims] of Object.entries(SAYS)) {
      await page.goto(path);
      for (const [where, words] of claims) await expect(page.locator(where), `${path} ${where}`).toContainText(words);
    }
  });

  test('images load and none is stretched', async ({ page }) => {
    for (const path of ['/', '/projects/quantifyai/', '/projects/mathscan/']) {
      await page.goto(path);
      for (const image of await page.locator('main img:visible').all()) {
        await image.scrollIntoViewIfNeeded();
        await expect.poll(() => image.evaluate(i => i.complete && i.naturalWidth > 0)).toBe(true);
        const off = await image.evaluate(i => getComputedStyle(i).objectFit === 'cover' ? 0 : Math.abs(i.clientWidth / i.clientHeight / (i.naturalWidth / i.naturalHeight) - 1));
        expect(off, await image.getAttribute('src')).toBeLessThan(.02);
      }
    }
  });
});
