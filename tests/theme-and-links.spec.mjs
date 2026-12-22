import { expect, openStudy, PAGES, reader, sceneOf, STUDIES, test } from './site.mjs';

const theme = page => page.locator('html');
const toggle = page => page.getByRole('button', { name: 'Dark mode' });

test.describe('themes', () => {
  test('follow the system until someone chooses', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(theme(page)).toHaveAttribute('data-theme', 'light');
    await toggle(page).click();
    await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
  });

  test('are remembered on every page and set before anything is painted', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.goto('/');
    await toggle(page).click();
    const background = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor);
    // Scripts in files are held back: the choice has to be made by the page itself.
    await page.route('**/assets/*.js*', route => route.abort());
    for (const path of PAGES) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
      expect(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor)).toBe(background);
    }
  });

  test('chosen on one page are there when an earlier one comes back from the browser’s memory', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    for (const path of ['/', '/projects/vex/']) {
      await page.goto(path);
      await expect(theme(page)).toHaveAttribute('data-theme', 'light');
      await page.evaluate(() => { localStorage.setItem('portfolio-theme', 'dark'); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); });
      await expect(theme(page)).toHaveAttribute('data-theme', 'dark');
      await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true');
      await page.evaluate(() => localStorage.removeItem('portfolio-theme'));
    }
  });

  test('also change the scene and an open case study', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    // How bright the metal of the signature is, from 0 to 255.
    const shine = async () => (await sceneOf(page)).evaluate(c => new Promise(done => {
      c.scene.onFrame(({ stack }) => {
        const g = c.getContext('webgl'), k = g.drawingBufferWidth / c.clientWidth, px = new Uint8Array(4);
        g.readPixels((stack.x + stack.unit * .4) * k, g.drawingBufferHeight - (stack.y - stack.unit * .8) * k, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); // clear of the letters
        done((px[0] + px[1] + px[2]) / 3);
      });
      c.scene.measure();
    }));
    const light = await shine();
    expect(light).toBeGreaterThan(150);
    await toggle(page).click();
    await expect.poll(shine).toBeLessThan(light - 20);
    await openStudy(page, 'yare');
    await expect.poll(() => reader(page).locator('.sheet-back').evaluate(el => getComputedStyle(el).backgroundColor)).toBe(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundColor));
  });
});

test.describe('links', () => {
  /* Places outside this site. A new one has to be added here on purpose. */
  const OUTSIDE = [
    /^https:\/\/apps\.apple\.com\/us\/app\/mathscan-checker\/id6756082984$/,
    /^https:\/\/cad\.onshape\.com\/documents\/4364b8ee2a4e39a6e95e1ddc\//,
    /^https:\/\/quantifyai-by-as\.netlify\.app\/?$/,
    /^https:\/\/doi\.org\/10\.5281\/zenodo\.21875291$/, // every version of the paper, not the first one: its file is closed
    /^https:\/\/meetyare\.dev\/?$/,
    /^https:\/\/github\.com\/(Atharv-Sharma06|yare-org\/yare-doctor|generalaction\/emdash\/pulls?)(\/|\?|$)/,
    /^https:\/\/www\.linkedin\.com\/in\/atharv-sharma-150232408$/,
    /^https:\/\/score\.motion\.dev\/site\/atharv-sharma06\.github\.io$/,
  ];

  test('inside the site all lead somewhere', async ({ page, request, isMobile }) => {
    test.skip(isMobile, 'one browser is enough');
    test.setTimeout(60_000);
    const wanted = new Map();
    for (const path of PAGES) {
      await page.goto(path);
      for (const href of await page.locator('a[href]').evaluateAll(as => as.map(a => a.href))) {
        const url = new URL(href);
        if (url.origin === new URL(page.url()).origin) wanted.set(url.pathname + url.hash, path);
      }
    }
    expect(wanted.size).toBeGreaterThan(25);
    for (const [target, from] of wanted) {
      const [path, hash] = target.split('#');
      expect((await request.get(path)).status(), `${target} on ${from}`).toBe(200);
      if (!hash) continue;
      const html = await (await request.get(path)).text();
      expect(html.includes(`id="${hash}"`), `${target} on ${from}`).toBe(true);
    }
  });

  test('to other sites are expected, open apart and say so', async ({ page, isMobile }) => {
    test.skip(isMobile, 'one browser is enough');
    const seen = new Set();
    for (const path of PAGES) {
      await page.goto(path);
      for (const a of await page.locator('a[href^="http"]').evaluateAll(as => as.map(a => ({ href: a.href, own: a.origin === 'https://atharv-sharma06.github.io', target: a.target, rel: a.rel, name: a.textContent.trim() || a.querySelector('img')?.alt })))) {
        if (a.own) continue;
        seen.add(a.href);
        expect(OUTSIDE.some(o => o.test(a.href)), a.href).toBe(true);
        expect(a.name, a.href).toBeTruthy();
        if (a.target !== '_blank') continue;
        expect(a.rel, a.href).toContain('noopener');
        expect(a.name, a.href).toContain('(new tab)');
      }
    }
    expect(seen.size).toBeGreaterThan(14);
  });

  test('to write an email all use the one address, which the earlier site gave too', async ({ page, request }) => {
    await page.goto('/');
    const given = await page.locator('a[href^="mailto:"]').evaluateAll(as => as.map(a => a.getAttribute('href')));
    expect(given.length).toBeGreaterThan(2);
    expect(new Set(given).size).toBe(1);
    await expect(page.locator('#contact a.button')).toHaveText(given[0].replace('mailto:', ''));
    await expect(page.locator('#contact a.button')).toHaveAccessibleName(given[0].replace('mailto:', '')); // no space where the line may break
    expect(await (await request.get('/portfolio-archive.html')).text()).toContain(`href="${given[0]}"`);
  });

  test('the contact button writes an email and the résumé is a PDF', async ({ page }) => {
    await page.goto('/#contact');
    await expect(page.locator('#contact a.button[href^="mailto:"]')).toBeVisible();
    await expect(page.locator('#contact a[href="/resume.pdf"]')).toBeVisible();
  });
});

test('search engines and link previews get what they need', async ({ page, request }) => {
  const map = await (await request.get('/sitemap.xml')).text();
  for (const path of ['/', ...Object.values(STUDIES).map(([p]) => p)]) {
    expect(map).toContain(`<loc>https://atharv-sharma06.github.io${path}</loc>`);
    await page.goto(path);
    const head = await page.evaluate(() => Object.fromEntries(['og:title', 'og:description', 'og:url', 'og:image'].map(p => [p, document.querySelector(`meta[property="${p}"]`)?.content])));
    expect(head['og:url']).toBe(`https://atharv-sharma06.github.io${path}`);
    for (const p of ['og:title', 'og:description', 'og:image']) expect(head[p], `${p} on ${path}`).toBeTruthy();
    expect((await request.get(new URL(head['og:image']).pathname)).headers()['content-type']).toMatch(/^image\//);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  }
});
