import { expect, faults, openStudy, PAGES, posed, reader, sceneOf, settled, STUDIES, studyLink, test } from './site.mjs';

/* Phones upright and on their side, tablets, laptops and a desktop. 390×664 is a phone with the browser's own bars showing,
   and 640×400 is also what a 1280×800 laptop shows at 200% zoom. */
const SIZES = [[320, 640], [375, 667], [390, 664], [390, 844], [430, 932], [600, 960], [640, 400], [667, 375], [812, 375], [844, 390], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];

for (const [width, height] of SIZES) {
  test.describe(`${width}×${height}`, () => {
    test.use({ viewport: { width, height } });
    test.skip(({ isMobile }) => isMobile !== width < 900, 'phones and tablets run as touch devices, the rest as desktops');

    test('every page fits, reads and can be tapped', async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const found = {};
      for (const path of PAGES) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const list = await page.evaluate(faults, 'main');
        if (list.length) found[path] = list;
      }
      expect(found).toEqual({});
    });

    test('the bar never covers the page it is on', async ({ page }) => {
      await page.goto('/');
      const bar = page.locator('.bar');
      expect((await bar.boundingBox()).height).toBeLessThanOrEqual(62);
      expect(await page.evaluate(faults, '.bar')).toEqual([]);
      const [head, first] = [await bar.boundingBox(), await page.locator('.role').boundingBox()];
      expect(first.y).toBeGreaterThanOrEqual(head.y + head.height);
    });

    test('the first screen says who, what, why and where next', async ({ page }) => {
      await page.goto('/');
      for (const text of [page.getByRole('heading', { level: 1 }), page.locator('.hero-body p').first(), page.getByRole('link', { name: 'See projects' }), page.locator('.hero-body').getByRole('link', { name: 'Research' })]) {
        await expect(text).toBeInViewport({ ratio: 1 });
      }
      if (height > 660) await expect(page.locator('.proof li').first()).toBeInViewport({ ratio: 1 });
    });

    test('case studies and the menu fit too', async ({ page, isMobile }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      if (width <= 900) {
        await page.getByRole('button', { name: 'Menu' }).click();
        expect(await page.evaluate(faults, '#menu')).toEqual([]);
        for (const link of await page.locator('#menu a').all()) await expect(link).toBeInViewport({ ratio: 1 });
        if (isMobile) for (const link of await page.locator('#menu a, #menu button').all()) expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(40);
        await page.getByRole('button', { name: 'Close', exact: true }).click();
      }
      const found = {};
      for (const id of Object.keys(STUDIES)) {
        await openStudy(page, id);
        await settled(reader(page).locator('#article-title'));
        const list = await page.evaluate(faults, 'dialog.reader .scroller');
        if (list.length) found[id] = list;
        await page.keyboard.press('Escape');
        await expect(reader(page)).toBeHidden();
      }
      expect(found).toEqual({});
    });
  });
}

/* How much of the scene, in counted pixels, lies behind some words. */
const behind = (page, words) => page.evaluate(words => new Promise(done => {
  const canvas = document.querySelector('#stage');
  canvas.scene.onFrame(() => {
    const gl = canvas.getContext('webgl'), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, k = W / canvas.clientWidth, px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let n = 0;
    for (const el of document.querySelectorAll(words)) for (const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); walk.nextNode();) {
      if (walk.currentNode.parentElement.closest('.sr')) continue; // for screen readers only
      const range = document.createRange();
      range.selectNodeContents(walk.currentNode);
      for (const r of range.getClientRects()) for (let y = Math.max(0, r.top); y < Math.min(innerHeight, r.bottom); y += 3) for (let x = r.left; x < r.right; x += 3) n += px[((H - 1 - Math.floor(y * k)) * W + Math.floor(x * k)) * 4 + 3] > 40;
    }
    done(n);
  });
}), words);

for (const [width, height, text = 100] of [[1180, 820], [1180, 820, 125], [1280, 720, 150], [1440, 900], [1440, 900, 200], [1920, 1080], [2560, 1440]]) test(`the artwork keeps clear of the words at ${width}×${height}${text > 100 ? `, with text at ${text}%` : ''}`, async ({ page, isMobile }) => {
  test.skip(isMobile, 'below this width it has places of its own');
  test.setTimeout(90_000);
  await page.setViewportSize({ width, height });
  await page.addInitScript(text => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${text}%`; }), text);
  await page.goto('/');
  await sceneOf(page);
  await posed(page, 0);
  expect(await behind(page, '.role,h1,.hero-body>*,.proof li'), 'at the top').toBe(0);
  for (const words of ['.work-mathscan .work-text>*', '.research-open .lead', '.research-open + .study .study-name', '.research-open + .study .study-text>*', '.about p']) {
    const top = await page.locator(words).first().evaluate(el => el.getBoundingClientRect().top + scrollY);
    for (const share of [.95, .75, .55, .35, .15]) {
      await posed(page, Math.round(top - height * share));
      expect(await behind(page, words), `${words}, ${share} of the way down the window`).toBe(0);
    }
  }
});

test('nothing moves sideways when a study takes the scrollbar away', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones draw it over the page');
  await page.goto('/');
  const places = () => page.evaluate(() => [...document.querySelectorAll('.bar a,h1,.hero-body,#t-mathscan')].map(el => el.getBoundingClientRect().left));
  const before = await places();
  await studyLink(page, 'mathscan').evaluate(link => link.click());
  await expect(reader(page)).toBeVisible();
  expect(await places()).toEqual(before);
});

test('no button of the page looks out from behind an open study', async ({ page, isMobile }) => {
  test.skip(isMobile, 'its bar has no filled button there');
  for (const [width, height] of [[1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await studyLink(page, 'mathscan').evaluate(link => link.click());
    const sheet = reader(page).locator('.sheet-back');
    await settled(sheet);
    const [{ x, y }, words, button] = await Promise.all([sheet, page.locator('.hero-body'), page.locator('.bar .mail')].map(part => part.boundingBox()));
    expect(y).toBeLessThanOrEqual(button.y);
    expect(x, 'no slivers of the words down the side either').toBeLessThanOrEqual(words.x);
  }
});

test('the glass on the MathScan picture shows the line under it whole, and crosses the lines in view', async ({ page }) => {
  await page.goto('/');
  const { line, rim } = await page.locator('.plate-mathscan').evaluate(plate => {
    const words = plate.querySelector('.ms-under').getBBox(), glass = plate.querySelector('.ms-slab rect[stroke]').getBBox();
    return { line: words.x + words.width, rim: glass.x + glass.width - 1.5 };
  });
  expect(line).toBeLessThan(rim - 4);
  const seen = await page.evaluate(async () => {
    const plate = document.querySelector('.plate-mathscan'), glass = plate.querySelector('.ms-slab'), top = plate.getBoundingClientRect().top + scrollY;
    let steps = 0;
    for (let i = 0; i < 60; i++) {
      scrollTo({ top: top - innerHeight + i * 12, behavior: 'instant' });
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
      const box = glass.getBoundingClientRect(), { m42 } = new DOMMatrix(getComputedStyle(glass).transform);
      if (m42 < 0 && m42 > -262 && (box.top + box.bottom) / 2 < innerHeight) steps++;
    }
    return steps;
  });
  expect(seen, 'steps of 12px in which the glass moves and shows').toBeGreaterThan(15);
});

test('the name of every study fits the bar of the reader on a small phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phones');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/');
  await openStudy(page, 'mathscan');
  const name = reader(page).locator('.reader-name'), seen = new Set();
  while (seen.size < Object.keys(STUDIES).length) {
    seen.add(await name.textContent());
    expect(await name.evaluate(el => el.scrollWidth - el.clientWidth), await name.textContent()).toBeLessThanOrEqual(0);
    const next = reader(page).locator('a[data-next]').last(), study = STUDIES[await next.getAttribute('data-next')][1];
    await next.evaluate(link => link.click());
    await expect(reader(page).locator('#article-title').last()).toHaveText(study);
  }
});

for (const [width, height] of [[320, 640], [390, 844], [667, 375], [844, 390], [768, 1024], [1440, 900]]) test(`the layers can be inspected at ${width}×${height}, and every label stays on screen`, async ({ page, isMobile }) => {
  test.skip(isMobile === width > 900, 'covered by the other browser');
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await sceneOf(page);
  const button = page.locator('#inspect');
  await expect(button).toHaveText('Inspect layers');
  const closed = (await posed(page)).spread;
  await button.click();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  let above = 60;
  for (const label of await page.locator('#layer-key li').all()) {
    await settled(label);
    const box = await label.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y).toBeGreaterThanOrEqual(above); // below the bar, and below the label before it
    // Its line leads away from the layers. Turned further, it would run through the name, and the name would lie on the drawing.
    expect(Math.abs(await label.evaluate(el => parseFloat(el.style.getPropertyValue('--slant'))))).toBeLessThan(1.65);
    above = box.y + box.height - 2;
  }
  expect((await posed(page)).spread).toBeGreaterThan(closed + .3);
  await button.click();
  await expect(page.locator('#layer-key')).toBeHidden();
  expect((await posed(page)).spread).toBeCloseTo(closed, 2);
});
