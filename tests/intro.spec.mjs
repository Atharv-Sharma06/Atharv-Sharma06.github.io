import { expect, reader, sceneOf, stayInside, still, test, touch } from './site.mjs';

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
test.beforeEach(({ page }) => page.addInitScript(() => {
  window.opening = [];
  new MutationObserver(() => {
    const state = document.documentElement?.dataset.intro;
    if (state && state !== window.opening.at(-1)) window.opening.push(state);
  }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-intro'] });
}));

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

  test('can be skipped before it has begun, and then never begins', async ({ page }) => {
    await page.route('**/assets/site.js*', async route => { await new Promise(done => setTimeout(done, 1500)); await route.continue(); });
    await page.goto('/', { waitUntil: 'commit' });
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/, { timeout: 300 });
    await sceneOf(page);
    await readable(page);
    expect(await states(page)).toEqual(['wait']);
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

  test('never blocks the page when the script fails to load, and offers nothing that needs it', async ({ page }) => {
    await page.route('**/assets/site.js*', route => route.abort());
    await page.goto('/');
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/, { timeout: 1000 });
    await expect.poll(() => inked(page.locator('h1 span').first())).toBe(1);
    expect(await still(page, 'hero')).toMatch(/^\/assets\/stage\/hero-/);
    for (const control of ['#theme', '#menu-open', '#inspect', '#replay']) await expect(page.locator(control)).toBeHidden();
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
