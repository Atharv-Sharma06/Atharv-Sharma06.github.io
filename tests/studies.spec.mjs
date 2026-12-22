import { BROKEN, expect, openStudy, reader, readerClosed, sceneOf, settled, STUDIES, studyLink, test, touch } from './site.mjs';

const title = page => reader(page).locator('#article-title').last();
const scroller = page => reader(page).locator('.scroller').last();
const plate = (page, id) => page.locator(`[data-plate="${id}"]`);
const scrolled = page => page.evaluate(() => Math.round(scrollY));
const next = page => reader(page).locator('a[data-next]').last();
const shut = page => reader(page).getByRole('button', { name: 'Close' });
/* Scrolls the homepage until a study's button is halfway down the window. */
const bring = (page, id) => studyLink(page, id).evaluate(link => link.scrollIntoView({ block: 'center', behavior: 'instant' }));
/* The sheet, its bar and the dimmed page are all there, and nothing is left of an earlier flight. */
const whole = async page => {
  await expect(reader(page).locator('.scroller')).toHaveCount(1);
  for (const part of ['.scrim', '.sheet-back', '.reader-bar', '.scroller']) await expect(reader(page).locator(part), part).toHaveCSS('opacity', '1');
  await expect.poll(() => reader(page).locator('.sheet-back').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)).toBe(0);
  await expect.poll(() => scroller(page).evaluate(el => el.style.inset + el.style.clipPath)).toBe('');
};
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

/* Pulls the sheet down by its bar, far enough to close it. */
const pull = async page => {
  const bar = await reader(page).locator('.reader-bar').boundingBox(), finger = await touch(page), at = { x: 120, y: bar.y + 20 };
  await finger.down(at);
  for (let i = 1; i <= 8; i++) { await finger.move({ x: at.x, y: at.y + i * 28 }); await page.waitForTimeout(16); }
  await finger.up();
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
    await bring(page, 'vex');
    await openStudy(page, 'vex');
    await settled(title(page));
    const { off, cut } = await landing(page, 'vex', () => pull(page));
    expect(off).toBeLessThan(3);
    expect(cut).toBeLessThan(1);
    await expect(page).toHaveURL('/');
    await expect(studyLink(page, 'vex')).toBeFocused();
  });

  for (const [far, edge] of Object.entries({ 170: '.reader-bar', 1500: '.sheet' })) test(`dragged away after ${far} pixels of reading, it keeps the words that were scrolled past out of sight`, async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch');
    await page.goto('/');
    await bring(page, 'vex');
    await openStudy(page, 'vex');
    await settled(title(page));
    await scroller(page).evaluate((el, far) => { el.scrollTop = far; }, Number(far));
    // How far any words reach above the edge they went behind, from the moment it is let go.
    await page.evaluate(edge => {
      Object.assign(window, { above: 0, watched: 0 });
      const rect = el => el.getBoundingClientRect(), cut = el => parseFloat(getComputedStyle(el).clipPath.match(/inset\(([\d.]+)px/)?.[1] || 0);
      const follow = () => {
        const box = document.querySelector('dialog.reader .scroller'), at = box && rect(document.querySelector(`dialog.reader ${edge}`));
        if (!box?.clientHeight) return;
        if (document.documentElement.matches('.leaving')) for (const el of box.querySelectorAll('.opener>:not(.opener-plate),.columns')) {
          window.watched++;
          const top = Math.max(rect(el).top + cut(el), rect(box).top + cut(box));
          if (getComputedStyle(el).opacity > .05 && rect(el).bottom > top) window.above = Math.max(window.above, (edge === '.sheet' ? at.top : at.bottom) - top);
        }
        requestAnimationFrame(follow);
      };
      follow();
    }, edge);
    await pull(page);
    await readerClosed(page);
    const { above, watched } = await page.evaluate(() => ({ above: window.above, watched: window.watched }));
    expect(watched).toBeGreaterThan(0);
    expect(above).toBeLessThan(2);
  });

  test('its drawing passes behind the bar of the page, not in front of it', async ({ page }) => {
    await page.goto('/');
    await plate(page, 'quantifyai').evaluate(el => scrollBy({ top: el.getBoundingClientRect().top + 60, behavior: 'instant' })); // its upper edge is out of sight
    await page.evaluate(() => {
      Object.assign(window, { behind: 0, before: 0 });
      const follow = () => {
        const drawing = document.querySelector('dialog.reader .landing'), r = drawing?.getBoundingClientRect();
        if (r && r.top < 20 && r.bottom > 90) window[drawing.contains(document.elementFromPoint(innerWidth / 2, 20)) ? 'before' : 'behind']++;
        requestAnimationFrame(follow);
      };
      follow();
    });
    await studyLink(page, 'quantifyai').evaluate(link => link.click());
    await expect(title(page)).toHaveText('QuantifyAI');
    await settled(title(page));
    const { behind, before } = await page.evaluate(() => ({ behind: window.behind, before: window.before }));
    expect(behind).toBeGreaterThan(0);
    expect(before).toBe(0);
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
    await bring(page, 'earnings-calls');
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

  test('that link takes the keyboard along, also when the address names Contact already', async ({ page }) => {
    await page.goto('/#contact');
    await bring(page, 'yare');
    await openStudy(page, 'yare');
    await reader(page).getByRole('link', { name: 'Get in touch' }).last().click();
    await readerClosed(page);
    await expect(page).toHaveURL('/#contact');
    await expect(page.locator('#contact h2')).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.querySelector('#contact').contains(document.activeElement))).toBe(true);
  });

  for (const reducedMotion of ['no-preference', 'reduce']) test(`closing keeps the page’s place when the address names a chapter (motion: ${reducedMotion})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion });
    for (const leave of [() => page.goBack(), () => page.keyboard.press('Escape')]) {
      await page.goto('/404.html'); // so that the next address loads the page afresh
      await page.goto('/#projects');
      await bring(page, 'yare');
      const before = await scrolled(page);
      await openStudy(page, 'yare');
      await settled(title(page));
      await leave();
      await readerClosed(page);
      await page.waitForTimeout(300); // the browser would have gone to the chapter by now
      expect(await scrolled(page)).toBe(before);
    }
  });

  test('from an old address too, one press leads to the homepage or to Contact', async ({ page }) => {
    for (const [press, url] of [[shut, '/'], [page => reader(page).getByRole('link', { name: 'Get in touch' }).last(), '/#contact']]) {
      await page.goto('/404.html');
      await page.goto('/#vex');
      await expect(title(page)).toHaveText('VEX Robotics');
      await settled(title(page));
      await next(page).click();
      await expect(title(page)).toHaveText('QuantifyAI');
      await settled(title(page));
      await press(page).click();
      await readerClosed(page);
      await expect(page).toHaveURL(url);
    }
    await expect(page.locator('#contact h2')).toBeInViewport({ ratio: 1 });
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
    test.setTimeout(90_000);
    const follow = async view => {
      for (const link of await view.locator('.rail a').all()) {
        await link.click();
        await settled(view.locator('.part').last());
        await expect(view.locator('.rail a[aria-current]')).toHaveText(await link.innerText());
      }
    };
    for (const [width, height] of [[1920, 1200], [2560, 1440]]) {
      await page.setViewportSize({ width, height });
      await page.goto(STUDIES['earnings-calls'][0]);
      await follow(page.locator('main'));
      await page.goto('/');
      await openStudy(page, 'earnings-calls');
      await settled(title(page));
      await follow(reader(page));
    }
  });

  test('the contents never mark a part that has left the window', async ({ page, isMobile }) => {
    test.skip(isMobile, 'phones have no list of contents');
    await page.goto(STUDIES.cascadebench[0]);
    const wrong = await page.evaluate(async () => {
      const out = [], { height } = document.querySelector('.bar').getBoundingClientRect(), words = document.createRange();
      for (let y = 0; y < document.documentElement.scrollHeight - innerHeight; y += 35) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const mark = document.querySelector('.rail a[aria-current]');
        if (!mark) continue;
        words.selectNodeContents(document.querySelector(mark.hash));
        if (words.getBoundingClientRect().bottom < height) out.push(`${y}: ${mark.textContent}`);
      }
      return out;
    });
    expect(wrong).toEqual([]);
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

  test('Back from the next study returns to where the reading stopped', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'mathscan');
    await settled(title(page));
    await next(page).evaluate(link => link.scrollIntoView({ behavior: 'instant' }));
    await settled(next(page));
    const read = () => scroller(page).evaluate(el => Math.round(el.scrollTop)), before = await read();
    expect(before).toBeGreaterThan(1000);
    await next(page).evaluate(link => link.click());
    await expect(title(page)).toHaveText('VEX Robotics');
    await settled(title(page));
    expect(await read()).toBe(0);
    await page.goBack();
    await expect(title(page)).toHaveText('MathScan AI');
    await expect.poll(read).toBe(before);
    await expect(next(page)).toBeFocused();
  });

  test('one that Forward brought back closes onto its place, and the page stays there', async ({ page }) => {
    await page.goto('/');
    await sceneOf(page);
    for (const moveOn of [false, true]) {
      await openStudy(page, 'vex');
      await settled(title(page));
      await page.goBack();
      await readerClosed(page);
      await page.goForward();
      await expect(title(page)).toHaveText('VEX Robotics');
      await settled(title(page));
      if (moveOn) {
        await next(page).click();
        await expect(title(page)).toHaveText('QuantifyAI');
        await settled(title(page));
      }
      const { off } = await landing(page, moveOn ? 'quantifyai' : 'vex', () => shut(page).click());
      expect(off).toBeLessThan(3);
      const place = await scrolled(page);
      await page.waitForTimeout(300);
      expect(await scrolled(page)).toBe(place);
      await expect(page).toHaveURL('/');
    }
  });

  test('one called back while it is still closing is whole', async ({ page }) => {
    await page.goto('/');
    for (const gap of [60, 250]) {
      await openStudy(page, 'vex');
      await settled(title(page));
      await page.evaluate(gap => new Promise(done => { history.back(); setTimeout(() => { history.forward(); done(); }, gap); }), gap);
      await page.waitForTimeout(700); // the closing is over by then
      await expect(page).toHaveURL('/projects/vex/');
      await expect(title(page)).toHaveText('VEX Robotics');
      await whole(page);
      await page.keyboard.press('Escape');
      await readerClosed(page);
    }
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
      await whole(page);
      expect(await scroller(page).evaluate(el => el.scrollTop)).toBe(0);
      await expect(scroller(page).locator('a[data-next] b')).toHaveCSS('visibility', 'visible');
      await expect(scroller(page).locator('a[data-next]')).not.toHaveAttribute('aria-busy');
      await tap('.reader-close');
      await page.goForward(); // pressed while it is still closing
      await expect(title(page)).toHaveText('VEX Robotics');
      await expect(page).toHaveURL('/projects/vex/');
      await whole(page);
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
      await bring(page, 'vex');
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

  test('two steps back at once lead to where the page was two steps ago', async ({ page }) => {
    const ways = {
      'pressed twice in a hurry': async () => { await page.evaluate(() => history.back()); await page.waitForTimeout(150); await page.evaluate(() => history.back()); },
      'picked from the browser’s list': () => page.evaluate(() => history.go(-2)),
    };
    for (const [how, back] of Object.entries(ways)) {
      await page.goto('/404.html');
      await page.goto('/');
      await sceneOf(page);
      await page.evaluate(() => { scrollTo({ top: 1300, behavior: 'instant' }); location.hash = 'research'; });
      await bring(page, 'earnings-calls');
      const before = await scrolled(page);
      await openStudy(page, 'earnings-calls');
      await settled(title(page));
      await back();
      await readerClosed(page);
      await expect(page, how).toHaveURL('/');
      await expect.poll(() => scrolled(page), how).toBe(1300);
      await page.waitForTimeout(400);
      expect(await scrolled(page), how).toBe(1300);
      // The place in between isn't lost either.
      await page.goForward();
      await expect(page, how).toHaveURL('/#research');
      await expect.poll(() => scrolled(page), how).toBe(before);
    }
  });

  test('one press closes it, also after its address was changed by hand', async ({ page }) => {
    await page.goto('/');
    await openStudy(page, 'vex');
    await page.evaluate(() => { location.hash = 'job'; });
    await next(page).evaluate(link => link.click());
    await expect(title(page)).toHaveText('QuantifyAI');
    await shut(page).click();
    await readerClosed(page);
    await expect(page).toHaveURL('/');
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
    await bring(page, 'vex');
    await openStudy(page, 'vex');
    await page.setViewportSize({ width: 844, height: 390 });
    await reader(page).getByRole('button', { name: 'Close' }).click();
    await readerClosed(page);
    await expect(studyLink(page, 'vex')).toBeInViewport({ ratio: 1 });
  });

  test('a reload stays on the study and starts at its top, and Back still finds the homepage’s place', async ({ page }) => {
    // The homepage's place can be where the study's own page has its footer, which looks the same on both.
    await page.goto(STUDIES.cascadebench[0]);
    const footer = await page.locator('footer').evaluate(el => Math.round(el.getBoundingClientRect().top + scrollY));
    for (const place of ['top', 'study', 'footer']) {
      await page.goto('/404.html');
      await page.goto('/');
      if (place === 'study') await bring(page, 'cascadebench');
      if (place === 'footer') await page.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), footer - 40);
      const before = await scrolled(page);
      await studyLink(page, 'cascadebench').evaluate(link => link.click());
      await expect(page).toHaveURL('/research/cascadebench/');
      await settled(title(page));
      await scroller(page).evaluate(el => { el.scrollTop = 900; });
      await page.reload();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('CascadeBench');
      await page.waitForTimeout(300); // the browser puts a page back where it was a moment after it has loaded
      expect(await scrolled(page)).toBe(0);
      await page.goBack();
      await expect(page).toHaveURL('/');
      await expect(page.getByRole('heading', { level: 1 })).toContainText('Atharv');
      await page.waitForTimeout(300);
      // The browser may look for the place before the typeface has arrived. That makes the page above it a line of text shorter.
      expect(Math.abs(await scrolled(page) - before), place).toBeLessThan(30);
    }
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
    await openStudy(page, 'mathscan');
    await expect(title(page)).toBeFocused();
    for (const name of ['VEX Robotics', 'QuantifyAI']) {
      await reader(page).locator('a[data-next]').last().click();
      await expect(title(page)).toHaveText(name);
    }
    await page.keyboard.press('Escape');
    await readerClosed(page);
    await expect(page).toHaveURL('/');
    // The page has moved on to the study that was read last.
    await expect(studyLink(page, 'quantifyai')).toBeFocused();
    await settled(studyLink(page, 'quantifyai'));
    await expect(studyLink(page, 'quantifyai')).toBeInViewport({ ratio: 1 });
    // A chapter is shown at once, without a look at the old place on the way.
    await openStudy(page, 'mathscan');
    await page.evaluate(() => { window.places = [scrollY]; addEventListener('scroll', () => { if (places.at(-1) !== scrollY) places.push(scrollY); }); });
    await reader(page).locator('a[href="/#contact"]').last().click();
    await expect(page).toHaveURL('/#contact');
    await expect(page.locator('#contact h2')).toBeInViewport();
    expect(await page.evaluate(() => places)).toHaveLength(2);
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
      const tangled = await view.locator('.ms-photo').evaluate(paper => {
        const corners = [...paper.querySelectorAll('.ms-corners i')].map(el => el.getBoundingClientRect()), words = document.createRange();
        return [...paper.querySelectorAll('.ms-note')].filter(note => {
          words.selectNodeContents(note);
          const r = words.getBoundingClientRect();
          return corners.some(c => Math.min(r.right, c.right) - Math.max(r.left, c.left) > -3 && Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top) > -3);
        }).map(note => note.textContent);
      });
      expect(tangled, 'marks on the lines keep clear of the corners').toEqual([]);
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
      // The point on the chart stands right above the handle of the slider.
      const heights = new Set();
      for (let day = 1; day <= 20; day++) {
        await slider.fill(String(day));
        await expect(demo.locator('.market-head').first()).toContainText(`Day ${day} of 20`);
        const [point, track, card] = await Promise.all([demo.locator('circle'), slider, demo].map(part => part.boundingBox()));
        expect(point.x + point.width / 2, `day ${day}`).toBeCloseTo(track.x + 14 + (track.width - 28) * (day - 1) / 19, 0);
        heights.add(Math.round(card.height));
      }
      expect([...heights], 'the page below stays put while the handle moves').toHaveLength(1);
    });
  }

  test('the slider card keeps its height whatever it says', async ({ page, isMobile }) => {
    await page.goto(STUDIES.quantifyai[0]);
    await expect(page.locator('.vis.market')).toBeVisible();
    for (const [width, height] of isMobile ? [[320, 800], [344, 800], [360, 800], [390, 800], [430, 800], [568, 320]] : [[1000, 800], [1020, 800], [1084, 800], [1280, 800], [1440, 800]]) for (const text of [100, 130, 150, 200]) {
      await page.setViewportSize({ width, height });
      const { heights, spill, shift } = await page.evaluate(text => {
        document.documentElement.style.fontSize = `${text}%`;
        const card = document.querySelector('.vis.market'), slider = card.querySelector('input'), seen = new Set(), words = document.createRange();
        const head = card.querySelector('.market-head'), right = el => { words.selectNodeContents(el); return head.getBoundingClientRect().right - words.getBoundingClientRect().right; };
        let spill = 0, shift = 0;
        for (let day = 1; day <= 20; day++) {
          slider.value = day;
          slider.dispatchEvent(new Event('input'));
          seen.add(Math.round(card.getBoundingClientRect().height));
          spill = Math.max(spill, -right(card.querySelector('output')));
          shift = Math.max(shift, Math.abs(right(head.querySelector('strong'))));
        }
        return { heights: [...seen], spill, shift };
      }, text);
      const where = `${width}×${height} pixels, text at ${text}%`;
      expect(heights, where).toHaveLength(1);
      expect(spill, `the price stays on the card, ${where}`).toBeLessThanOrEqual(1);
      expect(shift, `the day keeps to the edge of the card, ${where}`).toBeLessThanOrEqual(1);
    }
  });

  test('the handwriting stays on its sheet when the text is enlarged', async ({ page, isMobile }) => {
    await page.goto(STUDIES.mathscan[0]);
    await expect(page.locator('.vis.ms')).toBeVisible();
    for (const [width, height] of isMobile ? [[320, 640], [390, 844], [568, 320], [667, 375], [844, 390]] : [[1024, 768], [1440, 900]]) for (const text of [100, 125, 150, 200]) {
      await page.setViewportSize({ width, height });
      const room = await page.evaluate(text => {
        document.documentElement.style.fontSize = `${text}%`;
        const sheet = document.querySelector('.ms-photo'), words = document.createRange();
        return Math.min(...[...sheet.querySelectorAll('.hand')].map(line => { words.selectNodeContents(line); return sheet.getBoundingClientRect().right - words.getBoundingClientRect().right; }));
      }, text);
      expect(room, `${width}×${height}, text at ${text}%`).toBeGreaterThan(6);
    }
  });

  test('the pin between the two drums is never cut off and never touches the words', async ({ page, isMobile }) => {
    for (const [width, height] of isMobile ? [[320, 640], [390, 844], [768, 1024]] : [[1024, 768], [1160, 800], [1260, 800], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.goto(STUDIES.vex[0]);
      const wrong = await page.locator('.nip').evaluate(async box => {
        const out = [], pin = box.querySelector('.nip-pin'), words = [...box.closest('.part').querySelectorAll('h2,p')];
        for (let i = 2; i <= 18; i++) {
          const r = box.getBoundingClientRect();
          scrollTo({ top: scrollY + r.top - innerHeight + (innerHeight + r.height) * i / 20, behavior: 'instant' });
          await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
          const p = pin.getBoundingClientRect(), edge = getComputedStyle(pin.ownerSVGElement).overflow === 'visible' ? 0 : pin.ownerSVGElement.getBoundingClientRect().left;
          if (p.left < edge) out.push(`cut by ${Math.round(edge - p.left)} at ${i * 5}%`);
          for (const el of words) { const w = el.getBoundingClientRect(); if (Math.min(p.right, w.right) - Math.max(p.left, w.left) > -8 && Math.min(p.bottom, w.bottom) > Math.max(p.top, w.top)) out.push(`touches the words at ${i * 5}%`); }
        }
        return out;
      });
      expect(wrong, `${width}×${height}`).toEqual([]);
    }
  });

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
  for (const [what, serve] of Object.entries(BROKEN)) test(`one still reads when its script ${what}, and offers nothing that needs it`, async ({ page }) => {
    await page.route('**/assets/page.js*', serve);
    await page.goto('/projects/mathscan/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    for (const control of ['#theme', '#menu-open']) await expect(page.locator(control)).toBeHidden();
    await expect(page.locator('.demo')).toHaveText('This part needs JavaScript to run.');
  });

  test('three steps stand in a row or in a column, never two and one', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a resizable window');
    await page.goto('/projects/yare/');
    for (const width of [320, 480, 600, 680, 760, 840, 960, 1024, 1180, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const rows = await page.locator('.steps').first().evaluate(list => new Set([...list.children].map(step => Math.round(step.getBoundingClientRect().top))).size);
      expect([1, 3], `at ${width}`).toContain(rows);
    }
  });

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
