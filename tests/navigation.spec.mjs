import { expect, reader, sceneOf, settled, STUDIES, test } from './site.mjs';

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

  test('a link to a section shows its words, and the first project with its picture finished', async ({ page, isMobile }) => {
    await page.goto('/');
    for (const [width, height] of isMobile ? [[320, 568], [390, 664], [390, 844], [667, 375], [844, 390]] : [[1024, 768], [1093, 513], [1280, 585], [1280, 633], [1366, 600], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      for (const hash of ['#projects', '#research', '#contributions', '#experience']) {
        await page.evaluate(hash => { scrollTo({ top: 0, behavior: 'instant' }); location.hash = ''; location.hash = hash; }, hash);
        await landed(page, hash);
        const { y, height: tall } = await page.locator(`${hash} h2`).first().boundingBox();
        expect((y + tall) / height, `${hash} at ${width}×${height}`).toBeLessThan(.65);
        if (hash !== '#projects') continue;
        const picture = page.locator('.plate-mathscan'), box = await picture.boundingBox();
        if (height - box.y < box.height / 2) continue; // it has only begun to come in
        await expect(picture.locator('.ms-answer'), `${width}×${height}`).toHaveCSS('opacity', '1');
        expect(await picture.locator('.ms-slab').evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42)).toBe(0);
      }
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
    expect(await page.evaluate(() => document.querySelector('#projects').contains(document.activeElement))).toBe(true);
  });

  test('the mark follows when the window changes shape', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a resizable window');
    await page.setViewportSize({ width: 1440, height: 700 });
    await page.goto('/');
    await sceneOf(page);
    await page.evaluate(() => scrollTo({ top: document.querySelector('#projects').getBoundingClientRect().top + scrollY - innerHeight * .38 + 6, behavior: 'instant' }));
    const mark = page.locator('.chapters a[aria-current]');
    await expect(mark).toHaveText('Projects');
    await page.setViewportSize({ width: 1440, height: 1000 });
    await expect(mark).toHaveCount(0);
    await expect.poll(async () => (await page.locator('#stage').boundingBox()).height).toBe(1000);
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

  test('keeps its shape while it fades away', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).click();
    await settled(page.locator('#menu .menu-foot'));
    const moved = await page.evaluate(() => new Promise(done => {
      const menu = document.querySelector('#menu'), places = () => [...menu.querySelectorAll('a,button')].map(el => { const r = el.getBoundingClientRect(); return [r.left, r.top]; }), before = places();
      menu.close();
      requestAnimationFrame(() => done(menu.getClientRects().length ? Math.max(...places().map(([x, y], i) => Math.hypot(x - before[i][0], y - before[i][1]))) : 0));
    }));
    expect(moved).toBeLessThan(2);
  });

  test('shows every stop in a very small window, in both directions', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 }); // what a 1280×1024 screen shows at 400% zoom
    await page.goto('/');
    await page.getByRole('button', { name: 'Menu' }).press('Enter');
    await settled(page.locator('#menu .menu-foot'));
    const stops = await page.locator('#menu :is(a,button)').count();
    for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i <= stops; i++) {
      await page.keyboard.press(key);
      await page.waitForTimeout(30);
      const hidden = await page.evaluate(() => {
        const el = document.activeElement, r = el.getBoundingClientRect(), x = r.left + Math.min(20, r.width / 2);
        if (el === document.body) return ''; // the browser's own buttons have a turn too
        return [r.top + 6, r.bottom - 6].every(y => el.contains(document.elementFromPoint(x, y))) ? '' : el.textContent.trim();
      });
      expect(hidden, key).toBe('');
    }
  });

  test('works the same on a case study, and marks the one being read', async ({ page }) => {
    await page.goto('/projects/vex/');
    await page.getByRole('button', { name: 'Menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu.locator('a[aria-current=page]')).toHaveText('VEX Robotics');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await menu.getByRole('link', { name: 'Contact' }).click();
    await expect(page).toHaveURL('/#contact');
    await landed(page, '#contact');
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

  test('one that means nothing is ignored', async ({ page }) => {
    await page.goto('/#%E0%A4%A');
    await sceneOf(page);
    await expect(reader(page)).toHaveCount(0);
  });

  test('one from before still leads to its study when the reader cannot load', async ({ page }) => {
    await page.route('**/assets/reader.js*', route => route.abort());
    await page.goto('/#injection-sok');
    await expect(page).toHaveURL('/research/prompt-injection/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prompt injection in language models');
  });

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
