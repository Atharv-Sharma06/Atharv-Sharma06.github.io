import { expect, reader, settled, STUDIES, test } from './site.mjs';

const CHAPTERS = { Projects: '#projects', Research: '#research', 'Open source': '#contributions', Experience: '#experience', Contact: '#contact' };
/* The section's heading ends up on screen and clear of the bar. */
const landed = async (page, hash) => {
  const heading = page.locator(`${hash} h2`).first();
  await settled(heading);
  await expect(heading).toBeInViewport({ ratio: 1 });
  const [text, bar] = [await heading.boundingBox(), await page.locator('.bar').boundingBox()];
  expect(text.y).toBeGreaterThanOrEqual(bar.y + bar.height);
};

test.describe('chapters', () => {
  test('links go to their section and the current one is marked', async ({ page, isMobile }) => {
    await page.goto('/');
    for (const [name, hash] of Object.entries(CHAPTERS)) {
      if (isMobile) {
        await page.getByRole('button', { name: 'Menu' }).click();
        await page.locator('#menu .menu-main > li > a', { hasText: name }).click();
        await expect(page.locator('#menu')).toBeHidden();
      } else await page.locator('.chapters a', { hasText: name }).click();
      await expect(page).toHaveURL(`/${hash}`);
      await landed(page, hash);
      const mark = page.locator(isMobile ? '.menu-main > li > a[aria-current]' : '.chapters a[aria-current]');
      await expect(mark).toHaveCount(1);
      await expect(mark).toHaveText(name);
    }
  });

  test('the progress line matches how far the page has been read', async ({ page }) => {
    await page.goto('/');
    const line = page.locator('.progress');
    const drawn = () => line.evaluate(el => el.getBoundingClientRect().width / innerWidth);
    for (const part of [0, .5, 1]) {
      await page.evaluate(p => scrollTo({ top: p * (document.documentElement.scrollHeight - innerHeight), behavior: 'instant' }), part);
      await expect.poll(async () => Math.abs(await drawn() - part)).toBeLessThan(.02);
    }
  });

  test('Skip to projects is the first stop and moves past the bar', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await page.goto('/');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText('Skip to projects');
    await expect(page.locator(':focus')).toBeInViewport();
    await page.keyboard.press('Enter');
    await landed(page, '#projects');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveText(/^Read the case study/);
  });
});

test.describe('the menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('holds focus, closes with Escape and gives focus back', async ({ page }) => {
    await page.goto('/');
    const opener = page.getByRole('button', { name: 'Menu' });
    await opener.press('Enter');
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    const inside = () => page.evaluate(() => document.activeElement === document.body || document.querySelector('#menu').contains(document.activeElement));
    for (let i = 0; i < 16; i++) { await page.keyboard.press('Tab'); expect(await inside()).toBe(true); }
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(opener).toBeFocused();
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe('hidden');
  });

  test('goes straight to a project', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'QuantifyAI' }).click();
    await expect(page.locator('#t-quantifyai')).toBeInViewport();
    await expect(page.locator('#case-quantifyai .plate')).toBeInViewport();
  });
});

test.describe('addresses from earlier versions still work', () => {
  for (const [hash, id] of Object.entries({ mathscan: 'mathscan', vex: 'vex', quantifyai: 'quantifyai', yare: 'yare', 'earnings-study': 'earnings-calls', 'injection-sok': 'prompt-injection' })) {
    test(`#${hash} opens ${STUDIES[id][1]}`, async ({ page }) => {
      await page.goto(`/#${hash}`);
      await expect(reader(page).locator('#article-title')).toHaveText(STUDIES[id][1]);
      await page.keyboard.press('Escape');
      await expect(reader(page)).toBeHidden();
      await expect(page).toHaveURL('/');
    });
  }

  for (const [hash, target] of Object.entries({
    about: '#about', experience: '#experience', resume: '#resume', research: '#research', projects: '#projects', papers: '#research',
    cascadebench: '#cascadebench', contributions: '#contributions', contact: '#contact', 'case-vex': '#case-vex',
  })) {
    test(`#${hash} lands in view`, async ({ page }) => {
      await page.goto(`/#${hash}`);
      await expect(page.locator(target)).toBeInViewport();
      await expect.poll(() => page.evaluate(t => document.querySelector(t).getBoundingClientRect().top < innerHeight * .8, target)).toBe(true);
    });
  }

  test('work.html, /projects/ and /research/ lead to the right section', async ({ page }) => {
    for (const [from, to] of [['/work.html', '/#research'], ['/work.html#experience', '/#experience'], ['/projects/', '/#projects'], ['/research/', '/#research']]) {
      await page.goto(from);
      await expect(page).toHaveURL(to);
    }
  });

  test('the archive, the résumé and Claude Lifetime are still there', async ({ page, request }) => {
    expect((await request.get('/resume.pdf')).headers()['content-type']).toBe('application/pdf');
    expect((await request.get('/claude-lifetime/')).status()).toBe(200);
    await page.goto('/portfolio-archive.html');
    await expect(page).toHaveTitle(/Atharv/);
    await expect(page.locator('body')).not.toBeEmpty();
  });

  test('a missing page says so and leads back', async ({ page }) => {
    expect((await page.goto('/nothing/here')).status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.getByRole('link', { name: /home|projects/i }).last().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/');
  });
});
