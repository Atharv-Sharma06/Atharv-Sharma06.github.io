import { expect, openStudy, PAGES, posed, reader, sceneOf, settled, STUDIES, test } from './site.mjs';

/* The last two phones lie on their side. 640×400 is also what a 1280×800 laptop shows at 200% zoom. */
const SIZES = [[320, 640], [375, 667], [390, 844], [430, 932], [667, 375], [640, 400], [844, 390], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];

/* Everything a layout can get wrong that a script can see. Returns a list of problems. */
const faults = scope => {
  const out = [], W = document.documentElement.clientWidth, view = document.querySelector(scope);
  const name = el => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : el.classList.length ? `.${el.classList[0]}` : ''} "${(el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const shown = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && el.getBoundingClientRect().width > 1 && !el.closest('.skip');
  const clipped = el => { for (let n = el; n && n !== view; n = n.parentElement) if (getComputedStyle(n).clipPath === 'inset(50%)') return true; return false; };
  if (document.documentElement.scrollWidth > W) out.push(`page is ${document.documentElement.scrollWidth}px wide in ${W}px`);
  if (view.scrollWidth > view.clientWidth + 1) out.push(`${name(view)} scrolls sideways`);

  const words = [], walk = document.createTreeWalker(view, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const el = n.parentElement;
    if (!n.data.trim() || !shown(el) || clipped(el) || el.closest('script,style,noscript,title,desc,option')) continue;
    const range = document.createRange(); range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter(r => r.width > 1 && r.height > 1);
    if (!rects.length) continue;
    const svg = el.closest('svg'), scale = svg ? el.getScreenCTM().a : 1, size = parseFloat(getComputedStyle(el).fontSize) * scale;
    // Pictures of products are pictures; their own small print is described in the text beside them.
    if (size < 11.5) out.push(`${size.toFixed(1)}px text: ${name(el)}`);
    for (const r of rects) if (r.left < -1 || r.right > W + 1) out.push(`text off the side: ${name(el)}`);
    // The part of each line the letters fill, without the space above and below them.
    words.push({ el, rects: rects.map(r => ({ left: r.left, right: r.right, top: (r.top + r.bottom) / 2 - size * .36, bottom: (r.top + r.bottom) / 2 + size * .36 })) });
  }

  // Text on top of other text.
  for (let i = 0; i < words.length; i++) for (let j = i + 1; j < words.length; j++) {
    const a = words[i], b = words[j];
    if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const hit = a.rects.some(p => b.rects.some(q => Math.min(p.right, q.right) - Math.max(p.left, q.left) > 3 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2));
    if (hit) out.push(`text overlaps: ${name(a.el)} / ${name(b.el)}`);
  }

  // Targets: 24px at least, or enough space around them (WCAG 2.2, 2.5.8). Links inside a sentence are exempt.
  // The pictures are links too, for a mouse; their buttons lie on top of them on purpose.
  const boxes = [...view.querySelectorAll('a[href]:not(.cover),button,input,summary,[tabindex="0"]')].filter(shown).map(el => ({ el, r: el.getBoundingClientRect() })).filter(({ r }) => r.width);
  for (const { el, r } of boxes) {
    if (r.width >= 24 && r.height >= 24) continue;
    if (el.matches('p a, li a') && getComputedStyle(el).display === 'inline' && el.parentElement.textContent.trim().length > el.textContent.trim().length + 12) continue;
    out.push(`small target ${Math.round(r.width)}×${Math.round(r.height)}: ${name(el)}`);
  }
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const { el: a, r: p } = boxes[i], { el: b, r: q } = boxes[j];
    if (a.contains(b) || b.contains(a)) continue;
    if (Math.min(p.right, q.right) - Math.max(p.left, q.left) > 2 && Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 2) out.push(`targets overlap: ${name(a)} / ${name(b)}`);
  }
  return [...new Set(out)];
};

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
