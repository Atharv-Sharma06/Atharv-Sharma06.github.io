import { expect, test } from './site.mjs';

const html = page => page.locator('html');
const heading = page => page.getByRole('heading', { level: 1 });
const inked = locator => locator.evaluate(el => { let o = 1; for (let n = el; n; n = n.parentElement) o *= getComputedStyle(n).opacity; return o; });
const readable = async page => {
  await expect(html(page)).not.toHaveAttribute('data-intro', /.*/);
  await expect.poll(() => inked(page.locator('h1 span').first())).toBe(1);
  await expect(page.locator('#projects')).toBeVisible();
};

test.describe('a fresh visit', () => {
  test.use({ fresh: true });

  test('plays the opening once, then shows the page', async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await expect(page.getByRole('button', { name: 'Skip intro' })).toBeVisible();
    await readable(page);
    await expect(page.locator('.bar')).toBeVisible();

    await page.reload();
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/);
  });

  test('can be skipped at once with the button', async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await page.getByRole('button', { name: 'Skip intro' }).click();
    await expect(html(page)).not.toHaveAttribute('data-intro', 'play', { timeout: 500 });
    await readable(page);
  });

  for (const [how, act] of Object.entries({
    'the Escape key': page => page.keyboard.press('Escape'),
    'scrolling': page => page.evaluate(() => scrollTo(0, 300)),
  })) test(`can be skipped by ${how}`, async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await act(page);
    await expect(html(page)).not.toHaveAttribute('data-intro', 'play', { timeout: 500 });
    await readable(page);
  });

  test('is reachable by keyboard while it plays', async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await page.locator('#skip-intro').focus();
    await page.keyboard.press('Enter');
    await readable(page);
  });

  test('does not play when someone arrives at a section or a case study', async ({ page }) => {
    await page.goto('/#research');
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/);
    await page.goto('/projects/vex/');
    await page.getByRole('link', { name: 'Atharv Sharma, home' }).click();
    await expect(page).toHaveURL('/');
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/);
  });

  test('does not play for people who ask for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/);
    await readable(page);
  });

  test('never blocks the page when WebGL is missing', async ({ page }) => {
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.goto('/');
    await readable(page);
    await expect(page.locator('.hero .stage-poster')).toBeVisible();
    expect(await page.locator('.hero .stage-poster').evaluate(img => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(500);
  });

  test('never blocks the page when the script fails to load', async ({ page }) => {
    await page.route('**/assets/site.js*', route => route.abort());
    await page.goto('/');
    await expect(html(page)).not.toHaveAttribute('data-intro', /.*/, { timeout: 4000 });
    await expect.poll(() => inked(page.locator('h1 span').first())).toBe(1);
  });

  test('keeps the page readable when drawing stops halfway', async ({ page }) => {
    await page.goto('/');
    await expect(html(page)).toHaveAttribute('data-intro', 'play');
    await page.evaluate(() => { document.querySelector('#stage').getContext('webgl').getExtension('WEBGL_lose_context').loseContext(); });
    await readable(page);
    await expect(page.locator('.hero .stage-poster')).toBeVisible();
  });
});

test.describe('a machine without a graphics chip', () => {
  test.use({ fresh: true, graphics: false });

  test('gets the still artwork and no opening', async ({ page }) => {
    await page.goto('/');
    await readable(page);
    for (const theme of ['light', 'dark']) {
      await expect(page.locator('.hero .stage-poster')).toHaveAttribute('src', new RegExp(`^/assets/stage/hero-${theme}(-small)?\\.webp$`));
      if (theme === 'light') await page.getByRole('button', { name: 'Dark mode' }).click();
    }
    await expect(page.locator('#inspect')).toBeHidden();
    await expect(page.getByRole('link', { name: 'Replay intro' })).toBeHidden();
    await expect(page.locator('.contact .stage-poster')).toBeVisible();
  });
});

test('a browser that blocks storage still gets the opening, the page and both themes', async ({ page }) => {
  await page.addInitScript(() => {
    for (const area of ['localStorage', 'sessionStorage']) Object.defineProperty(window, area, { get() { throw new DOMException('blocked', 'SecurityError'); } });
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await expect(html(page)).toHaveAttribute('data-intro', 'play');
  await readable(page);
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
  await page.goto('/projects/yare/');
  await page.getByRole('button', { name: 'Dark mode' }).click();
  await expect(html(page)).toHaveAttribute('data-theme', 'dark');
});

test('Replay intro plays it again and hands the page back', async ({ page }) => {
  await page.goto('/#contact');
  await page.getByRole('link', { name: 'Replay intro' }).click();
  await expect(html(page)).toHaveAttribute('data-intro', 'play');
  await page.waitForTimeout(700);
  await expect(html(page)).toHaveAttribute('data-intro', 'play'); // moving to the top is not a skip
  await readable(page);
  await expect(heading(page)).toBeInViewport();
});

test('the page reads without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(heading(page)).toBeVisible();
  await expect(page.locator('.hero .stage-poster')).toBeVisible();
  await page.locator('.button[href="/projects/mathscan/"]').click();
  await expect(page).toHaveURL('/projects/mathscan/');
  await expect(heading(page)).toHaveText('MathScan AI');
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible();
  await context.close();
});
