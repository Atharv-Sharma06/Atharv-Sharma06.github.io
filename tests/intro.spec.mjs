import { BROKEN, drawInSoftware, expect, reader, sceneOf, stayInside, still, test, touch } from './site.mjs';

const html = page => page.locator('html');
const heading = page => page.getByRole('heading', { level: 1 });
const inked = locator => locator.evaluate(el => { let o = 1; for (let n = el; n; n = n.parentElement) o *= getComputedStyle(n).opacity; return o; });
const readable = async page => {
  await expect(html(page)).not.toHaveAttribute('data-intro', /.*/);
  await expect.poll(() => inked(page.locator('h1 span').first())).toBe(1);
  await expect(page.locator('#projects')).toBeVisible();
};
const playing = page => expect(html(page)).toHaveAttribute('data-intro', 'play');
/* It has to be over at once, the drawing as well as the words. */
const over = async page => {
  await expect(html(page)).not.toHaveAttribute('data-intro', 'play', { timeout: 500 });
  await expect.poll(() => page.evaluate(() => document.querySelector('#stage').scene.playing), { timeout: 1500 }).toBe(false);
  await readable(page);
};
/* Every state the opening has been in since the page began, so that not even a flash of it goes unnoticed. */
const states = page => page.evaluate(() => window.opening);
const quiet = async page => {
  await sceneOf(page);
  await page.waitForTimeout(200);
  expect(await states(page)).toEqual([]);
};
const watch = page => page.addInitScript(() => {
  window.opening = [];
  new MutationObserver(() => {
    const state = document.documentElement?.dataset.intro;
    if (state && state !== window.opening.at(-1)) window.opening.push(state);
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-intro'] });
});
test.beforeEach(({ page }) => watch(page));

test.describe('a fresh visit', () => {
  test.use({ fresh: true });

  test('plays the opening once, then shows the page', async ({ page }) => {
    await page.goto('/');
    await playing(page);
    await expect(page.getByRole('button', { name: 'Skip intro' })).toBeVisible();
    await readable(page);
    await expect(page.locator('.bar')).toBeVisible();
    expect(await states(page)).toEqual(['wait', 'play', 'reveal']);

    await page.reload();
    await quiet(page);
  });

  test('can be skipped at once with the button', async ({ page }) => {
    await page.goto('/');
    await playing(page);
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await over(page);
  });

  for (const [how, act] of Object.entries({
    'the Escape key': page => page.keyboard.press('Escape'),
    'scrolling': page => page.evaluate(() => scrollTo(0, 300)),
  })) test(`can be skipped by ${how}`, async ({ page }) => {
    await page.goto('/');
    await playing(page);
    await act(page);
    await over(page);
  });

  for (const key of ['Space', 'PageDown']) test(`${key} ends it and leaves the page at the top`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/');
    await playing(page);
    await page.keyboard.press(key);
    await over(page);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  for (const [when, reached] of Object.entries({
    'while the page settles in': page => expect(html(page)).toHaveAttribute('data-intro', 'reveal'),
    'once it has ended by itself': readable,
  })) test(`leaves the first press of Space to the page ${when}`, async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    // Nothing is drawn here. In software that takes so long that Chromium drops a key's scroll now and then, on any page.
    await page.addInitScript(() => { WebGLRenderingContext.prototype.drawElements = () => {}; });
    await page.goto('/');
    await playing(page);
    await reached(page);
    await page.keyboard.press('Space');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  });

  for (const how of ['the button', 'Space']) test(`can be skipped with ${how} before it has begun, and then never begins`, async ({ page, isMobile }) => {
    test.skip(isMobile && how === 'Space', 'keyboard');
    await page.route('**/assets/site.js*', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
    await page.goto('/', { waitUntil: 'commit' });
    const button = page.getByRole('button', { name: 'Skip intro' });
    await expect(button).toBeVisible();
    await (how === 'Space' ? page.keyboard.press('Space') : button.click());
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/, { timeout: 300 });
    await sceneOf(page);
    await readable(page);
    expect(await states(page)).toEqual(['wait']);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('hands over to the page without a jump when a swipe ends it', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch');
    await page.goto('/');
    await playing(page);
    // How far below the top of its place the signature is drawn, during the opening and after it.
    await page.evaluate(() => {
      const canvas = document.querySelector('#stage'), top = el => el.getBoundingClientRect().top;
      window.seats = [];
      canvas.scene.onFrame(({ stack }) => window.seats.push([canvas.scene.playing, top(canvas) + stack.y - top(document.querySelector('[data-stage=hero]'))]));
    });
    const finger = await touch(page);
    await finger.down({ x: 200, y: 600 });
    for (let i = 1; i <= 6; i++) { await finger.move({ x: 200, y: 600 - i * 40 }); await page.waitForTimeout(30); }
    await finger.up();
    await over(page);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(40);
    const [last, first] = await page.evaluate(() => { const at = window.seats.findIndex(([playing]) => !playing); return [window.seats[at - 1][1], window.seats[at][1]]; });
    expect(Math.abs(first - last)).toBeLessThan(3);
  });

  test('is the second stop for a keyboard, and Tab alone does not end it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/');
    await playing(page);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#skip-intro')).toBeFocused();
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await page.keyboard.press('Enter');
    await over(page);
    await expect(heading(page)).toBeFocused(); // the button is gone, and the page begins here
    await page.keyboard.press('Tab');
    await expect(page.locator('.hero :focus')).toHaveText('Inspect layers');
  });

  test('keeps the keyboard to itself while it plays', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/');
    await playing(page);
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => { const at = document.activeElement; return at === document.body || at.matches('.skip,#skip-intro') ? '' : at.outerHTML; })).toBe('');
    }
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
  });

  test('takes a slow press without passing it on to what is underneath', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch');
    await page.goto('/');
    await playing(page);
    const button = await page.evaluate(() => { const r = document.querySelector('.hero-body .button').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const finger = await touch(page);
    await finger.down(button);
    await page.waitForTimeout(350);
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await finger.up();
    await over(page);
    await expect(page).toHaveURL('/');
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('ends when the tab is left', async ({ page }) => {
    await page.goto('/');
    await playing(page);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await over(page);
  });

  test('waits in a background tab until someone looks', async ({ page }) => {
    await page.addInitScript(() => { window.unseen = true; Object.defineProperty(document, 'hidden', { get: () => window.unseen }); });
    await page.goto('/');
    await quiet(page);
    await page.evaluate(() => { window.unseen = false; document.dispatchEvent(new Event('visibilitychange')); });
    await playing(page);
    await readable(page);
    expect(await states(page)).toEqual(['play', 'reveal']); // nothing is left to wait for
  });

  test('does not play again in another tab, until half an hour has passed', async ({ page, context, baseURL }) => {
    await stayInside(context, baseURL);
    const visit = async () => {
      const tab = await context.newPage();
      await tab.addInitScript(drawInSoftware);
      await watch(tab);
      await tab.goto('/');
      return tab;
    };
    await page.goto('/');
    await playing(page);
    await quiet(await visit());
    await page.evaluate(() => { localStorage.setItem('portfolio-intro', String(Date.now() - 31 * 60_000)); });
    await playing(await visit());
  });

  test('does not play when someone arrives at a section or a case study', async ({ page }) => {
    await page.goto('/#research');
    await quiet(page);
    await page.goto('/projects/vex/');
    await page.getByRole('link', { name: 'Atharv Sharma, home' }).click();
    await expect(page).toHaveURL('/');
    await quiet(page);
  });

  test('does not play for people who ask for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await quiet(page);
    await readable(page);
    await expect(page.getByRole('link', { name: 'Replay intro' })).toBeHidden();
  });

  test('never blocks the page when WebGL is missing', async ({ page, request }) => {
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.goto('/');
    await readable(page);
    for (const place of ['hero', 'research', 'contact']) expect((await request.get(await still(page, place))).headers()['content-type']).toBe('image/webp');
  });

  for (const [what, serve] of Object.entries(BROKEN)) test(`never blocks the page when the script ${what}, and offers nothing that needs it`, async ({ page }) => {
    await page.route('**/assets/site.js*', serve);
    await page.goto('/');
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/, { timeout: 1000 });
    await expect.poll(() => inked(page.locator('h1 span').first())).toBe(1);
    expect(await still(page, 'hero')).toMatch(/^\/assets\/stage\/hero-/);
    for (const control of ['#theme', '#menu-open', '#inspect', '#replay']) await expect(page.locator(control)).toBeHidden();
  });

  test('leaves the still pictures, and nothing running, when the graphics driver refuses the scene', async ({ page }) => {
    await page.addInitScript(() => {
      const gl = WebGLRenderingContext.prototype, { getProgramParameter } = gl;
      gl.getProgramParameter = function (program, name) { return name === this.LINK_STATUS ? false : getProgramParameter.call(this, program, name); };
    });
    await page.goto('/');
    await readable(page);
    expect(await still(page, 'hero')).toMatch(/^\/assets\/stage\/hero-/);
    for (let i = 0; i < 4; i++) { await page.evaluate(() => scrollBy({ top: 300, behavior: 'instant' })); await page.waitForTimeout(60); } // an error here fails the test
  });

  test('keeps the page readable when drawing stops halfway', async ({ page }) => {
    await page.goto('/');
    await playing(page);
    await page.evaluate(() => { document.querySelector('#stage').getContext('webgl').getExtension('WEBGL_lose_context').loseContext(); });
    await readable(page);
    expect(await still(page, 'hero')).toMatch(/^\/assets\/stage\/hero-/);
    for (const control of ['#inspect', '#replay']) await expect(page.locator(control)).toBeHidden();
  });
});

test.describe('a machine without a graphics chip', () => {
  test.use({ fresh: true, graphics: false });

  test('gets the still artwork and no opening', async ({ page, isMobile }) => {
    const fetched = new Set();
    page.on('request', request => { const [, place] = request.url().match(/\/stage\/([a-z]+)/) || []; if (place) fetched.add(place); });
    await page.goto('/');
    await readable(page);
    expect([...fetched]).toEqual(['hero']); // the others wait until they're near
    expect(await states(page)).toEqual(['wait']);
    for (const theme of ['light', 'dark']) {
      expect(await still(page, 'hero')).toBe(`/assets/stage/hero-${isMobile ? 'wide-' : ''}${theme}.webp`);
      expect(await still(page, 'research')).toBe(`/assets/stage/${isMobile ? 'ribbon' : 'research'}-${theme}.webp`);
      expect(await still(page, 'contact')).toBe(`/assets/stage/contact-${theme}.webp`);
      if (theme === 'light') await page.getByRole('button', { name: 'Dark mode' }).click();
    }
    await expect(page.locator('#inspect')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Replay intro' })).toBeHidden();
  });
});

test('a browser that blocks storage still gets the opening, the page and both themes', async ({ page }) => {
  await page.addInitScript(() => {
    for (const area of ['localStorage', 'sessionStorage']) Object.defineProperty(window, area, { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await playing(page);
  await readable(page);
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }); // back out of the browser's memory
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await page.goto('/projects/yare/');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
});

test('Replay intro plays it again and hands the page back, however often it is pressed', async ({ page }) => {
  await page.goto('/#contact');
  await sceneOf(page);
  const replay = page.getByRole('link', { name: 'Replay intro' });
  await replay.click();
  await playing(page);
  await page.waitForTimeout(700);
  await expect(html(page)).toHaveAttribute('data-intro', 'play'); // moving to the top is not a skip
  await page.keyboard.press('Escape');
  await expect(html(page)).toHaveAttribute('data-intro', 'reveal');
  await page.waitForTimeout(600);
  await replay.evaluate(link => link.click());
  await playing(page);
  await page.waitForTimeout(1200); // the first opening would have finished by now
  await expect(html(page)).toHaveAttribute('data-intro', 'play');
  await readable(page);
  await expect(heading(page)).toBeInViewport();
});

test('Replay intro closes the layers first', async ({ page }) => {
  await page.goto('/');
  await sceneOf(page);
  const inspect = page.locator('#inspect'), names = page.locator('#layer-key');
  await inspect.click();
  await expect(names).toBeVisible();
  await page.getByRole('link', { name: 'Replay intro' }).click();
  await playing(page);
  await expect(names).toBeHidden();
  await readable(page);
  await expect(names).toBeHidden();
  await expect(inspect).toHaveText('Inspect layers');
});

test('the page reads without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  await stayInside(context, baseURL);
  const page = await context.newPage();
  await page.goto('/');
  await expect(heading(page)).toBeVisible();
  for (const control of ['#theme', '#menu-open', '#inspect', '#replay']) await expect(page.locator(control)).toBeHidden();
  await page.locator('.button[href="/projects/mathscan/"]').click();
  await expect(page).toHaveURL('/projects/mathscan/');
  await expect(heading(page)).toHaveText('MathScan AI');
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
  await expect(page.locator('.demo')).toHaveText('This part needs JavaScript to run.');
  await expect(reader(page)).toHaveCount(0);
  await context.close();
});
