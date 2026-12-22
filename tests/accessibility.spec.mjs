import { createRequire } from 'node:module';
import { expect, faults, openStudy, PAGES, posed, reader, sceneOf, settled, test } from './site.mjs';

const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const audit = async page => {
  if (!await page.evaluate(() => 'axe' in window)) await page.addScriptTag({ path: axe });
  const { violations } = await page.evaluate(tags => window.axe.run(document, { runOnly: tags }), TAGS);
  return violations.flatMap(v => v.nodes.map(n => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message || ''}`));
};

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} theme`, () => {
    test.use({ colorScheme: theme });

    test('axe finds nothing on any page', async ({ page }) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      const found = {};
      for (const path of PAGES) {
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const list = await audit(page);
        if (list.length) found[path] = list;
      }
      expect(found).toEqual({});
    });

    test('axe finds nothing in the reader, the menu or a finished demo', async ({ page, isMobile }) => {
      test.setTimeout(90_000);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto('/');
      const found = {};
      const check = async name => { const list = await audit(page); if (list.length) found[name] = list; };
      await page.locator('#inspect').click();
      await check('inspecting');
      if (isMobile) {
        await page.getByRole('button', { name: 'Menu' }).click();
        await check('menu');
        await page.getByRole('button', { name: 'Close', exact: true }).click();
      }
      for (const id of ['mathscan', 'vex', 'quantifyai', 'prompt-injection']) {
        await openStudy(page, id);
        await settled(reader(page).locator('#article-title'));
        if (id === 'mathscan') { await reader(page).getByRole('button', { name: 'Check the work' }).click(); await check('mathscan, checked'); await reader(page).getByRole('button', { name: 'x = 5' }).click(); }
        await check(id);
        await page.keyboard.press('Escape');
        await expect(reader(page)).toBeHidden();
      }
      expect(found).toEqual({});
    });
  });
}

/* Goes through every stop with the keyboard, there and back, and lists what is wrong with any of them. */
const walk = async (page, count) => {
  const problems = [];
  for (const [key, steps] of [['Tab', count], ['Shift+Tab', count - 1]]) {
    for (let i = 0; i < steps; i++) {
      await page.keyboard.press(key);
      await page.waitForTimeout(20);
      const problem = await page.evaluate(() => {
        const el = document.activeElement, r = el.getBoundingClientRect(), s = getComputedStyle(el), open = el.closest('dialog');
        if (el === document.body) return 'focus was lost';
        const name = `${el.tagName} "${el.textContent.trim().slice(0, 30)}"`, bar = (open || document).querySelector(open ? '.reader-bar' : '.bar');
        if (s.outlineStyle === 'none' || parseFloat(s.outlineWidth) < 2) return `no focus ring: ${name}`;
        if (r.bottom < 1 || r.top > innerHeight - 1) return `off screen: ${name}`;
        if (r.height < innerHeight / 2 && r.bottom > innerHeight - 6) return `against the lower edge: ${name}`;
        if (el.closest('.bar,.skip,.reader-bar,.scroller') === el || el.closest('.bar,.skip,.reader-bar')) return '';
        return r.top < bar.getBoundingClientRect().bottom - 1 ? `behind the bar: ${name}` : '';
      });
      if (problem) problems.push(`${key}: ${problem}`);
    }
  }
  return problems;
};
const STOPS = 'a[href]:not([tabindex="-1"]),button,input';

test('every keyboard stop is visible, clear of the bar and marked, in both directions', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // no waiting for smooth scrolling
  for (const path of ['/', '/projects/mathscan/', '/research/cascadebench/']) {
    await page.goto(path);
    await expect(page.locator('html')).not.toHaveAttribute('data-intro');
    const stops = await page.evaluate(stops => [...document.querySelectorAll(stops)].filter(el => el.checkVisibility({ visibilityProperty: true }) && !el.closest('dialog')).length, STOPS);
    expect(await walk(page, stops), path).toEqual([]);
  }
  await page.goto('/');
  await openStudy(page, 'vex');
  await settled(reader(page).locator('#article-title'));
  const stops = await reader(page).locator(STOPS).filter({ visible: true }).count();
  expect(await walk(page, stops - 1), 'the reader').toEqual([]);
});

test('on a phone the keyboard goes down the page in the order it is read', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'larger screens have things side by side');
  await page.goto('/');
  const back = await page.evaluate(stops => {
    const seen = [...document.querySelectorAll(`main :is(${stops})`)].filter(el => el.checkVisibility({ visibilityProperty: true })), top = el => el.getBoundingClientRect().top;
    return seen.slice(1).filter((el, i) => top(el) < top(seen[i]) - 12).map(el => el.textContent.trim());
  }, STOPS);
  expect(back).toEqual([]);
});

test('scrolling turns the spiral, unless less motion is asked for', async ({ page }) => {
  await page.goto('/');
  await sceneOf(page);
  await posed(page);
  const turn = async () => { const a = await posed(page, 0), b = await posed(page, 160); return Math.abs(b.phase - a.phase) + Math.abs(b.spread - a.spread); };
  expect(await turn()).toBeGreaterThan(.01);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await sceneOf(page);
  expect(await turn()).toBe(0);
});

test('the scene draws both the spiral and the signature', async ({ page }) => {
  await page.goto('/');
  await sceneOf(page);
  await posed(page);
  const covered = await page.evaluate(() => new Promise(done => {
    const canvas = document.querySelector('#stage');
    canvas.scene.onFrame(({ stack }) => {
      const gl = canvas.getContext('webgl'), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, k = W / canvas.clientWidth, px = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const n = { signature: [0, 0], around: [0, 0] };
      for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) {
        const far = Math.hypot(x / k - stack.x, (H - y) / k - stack.y) / stack.unit;
        const part = far < .8 ? n.signature : far > 1.7 && far < 3 ? n.around : null; // the shadow is fainter than what is counted
        if (part) { part[0] += px[(y * W + x) * 4 + 3] > 120; part[1]++; }
      }
      done(Object.fromEntries(Object.entries(n).map(([name, [on, all]]) => [name, on / all])));
    });
  }));
  expect(covered.signature).toBeGreaterThan(.95);
  expect(covered.around).toBeGreaterThan(.03);
});

test('nothing moves for people who ask for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of ['/', '/projects/vex/']) {
    await page.goto(path);
    await page.waitForTimeout(400);
    const moving = () => page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && !(a.timeline instanceof (window.ScrollTimeline || class {})) && a.effect?.getComputedTiming().duration > 1).map(a => a.animationName || a.transitionProperty || 'script'));
    expect(await moving()).toEqual([]);
    await page.evaluate(() => scrollTo({ top: 1800, behavior: 'instant' }));
    await page.waitForTimeout(150);
    expect(await moving()).toEqual([]);
  }
  // In the reader too: no part of a study waits lower down to move up later.
  await page.goto('/');
  await openStudy(page, 'mathscan');
  const parts = reader(page).locator('.part,.onward');
  expect(await parts.count()).toBeGreaterThan(5);
  expect(await parts.evaluateAll(list => list.map(el => new DOMMatrix(getComputedStyle(el).transform).m42).filter(Boolean))).toEqual([]);

  await page.goto('/');
  await sceneOf(page);
  const frames = await page.evaluate(async () => {
    let n = 0;
    document.querySelector('#stage').scene.onFrame(() => n++);
    await new Promise(done => setTimeout(done, 200));
    n = 0;
    await new Promise(done => setTimeout(done, 700));
    return n;
  });
  expect(frames).toBe(0);
});

test('the scene rests when nothing is happening', async ({ page }) => {
  await page.goto('/');
  await sceneOf(page);
  await page.waitForTimeout(1800);
  const frames = await page.evaluate(async () => {
    let n = 0;
    document.querySelector('#stage').scene.onFrame(() => n++);
    await new Promise(done => setTimeout(done, 700));
    return n;
  });
  expect(frames).toBeLessThanOrEqual(1);
});

for (const [width, height] of [[320, 900], [360, 740], [390, 900], [568, 320], [768, 900], [1280, 900]]) test(`text can grow to twice its size without losing anything, ${width}×${height} pixels`, async ({ page, isMobile }) => {
  test.skip(isMobile !== width < 900, 'covered by the other browser');
  test.setTimeout(60_000);
  await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
  for (const path of PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    const menu = page.getByRole('button', { name: 'Menu' });
    if (await menu.isVisible()) await expect(menu, path).toBeInViewport({ ratio: 1 });
    const cut = await page.evaluate(() => [...document.querySelectorAll('main :is(h1,h2,h3,p,li,a,button,dd,dt)')].filter(el => el.checkVisibility() && getComputedStyle(el).overflow === 'hidden' && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)).map(el => el.textContent.trim().slice(0, 40)));
    expect(cut, path).toEqual([]);
    expect((await page.evaluate(faults, 'main')).filter(fault => /overlap|off the side/.test(fault)), path).toEqual([]);
  }
});

test('no word is broken in two when the text is enlarged', async ({ page, isMobile }) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const path of PAGES) {
    await page.goto(path);
    for (const [width, height, ...sizes] of isMobile
      ? [[320, 900, 100, 125, 150], [390, 900, 125, 150, 200], [768, 900, 150, 200], [568, 320, 125, 150, 200], [667, 375, 150, 175, 200], [932, 430, 150, 200]]
      : [[1024, 900, 100, 125, 150, 200], [1280, 900, 125, 150, 200], [1440, 900, 125, 150, 200], [1920, 900, 150, 200]]) for (const size of sizes) {
      await page.setViewportSize({ width, height });
      const broken = await page.evaluate(size => {
        document.documentElement.style.fontSize = `${size}%`;
        const out = [], range = document.createRange();
        for (const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); walk.nextNode();) {
          const { currentNode: node } = walk;
          if (!node.parentElement.checkVisibility({ visibilityProperty: true }) || node.parentElement.closest('svg,script,noscript')) continue;
          for (const word of node.data.matchAll(/[\p{L}\d]{4,}/gu)) {
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const tops = [...range.getClientRects()].filter(r => r.width > 1).map(r => r.top);
            if (Math.max(...tops) - Math.min(...tops) > 8) out.push(word[0]);
          }
        }
        return out;
      }, size);
      expect(broken, `${path}, ${width}×${height} pixels, text at ${size}%`).toEqual([]);
    }
  }
});

test('text can be spaced out without losing anything', async ({ page }) => {
  for (const path of ['/', '/projects/mathscan/', '/projects/yare/', '/research/cascadebench/']) {
    await page.goto(path);
    await page.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}' });
    const { width } = page.viewportSize();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    const cut = await page.evaluate(width => [...document.querySelectorAll('main :is(h1,h2,h3,p,li,a,button,dd,dt,th,td),.bar :is(a,button)')]
      .filter(el => el.checkVisibility({ visibilityProperty: true }) && !el.closest('svg'))
      .filter(el => { for (let n = el; n; n = n.parentElement) if (getComputedStyle(n).clipPath === 'inset(50%)') return false; return true; }) // for screen readers only
      .filter(el => { const r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 1 && (r.right > width + 1 || r.left < -1 || s.overflow === 'hidden' && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)); })
      .map(el => `${el.tagName} ${el.textContent.trim().slice(0, 40)}`), width);
    expect(cut, path).toEqual([]);
  }
});

test('nothing disappears in a high-contrast mode', async ({ page, isMobile }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/');
  await sceneOf(page);
  const look = await page.evaluate(() => {
    const style = (el, part) => getComputedStyle(el, part), shown = (el, part) => { const s = style(el, part); return s.maskImage === 'none' || s.backgroundColor !== style(document.body).backgroundColor; };
    return {
      arrows: [...document.querySelectorAll('.ext')].filter(el => !shown(el, '::after')).length,
      buttons: [...document.querySelectorAll('.button,.try,#inspect')].filter(el => !parseFloat(style(el).borderTopWidth)).map(el => el.textContent),
    };
  });
  expect(look).toEqual({ arrows: 0, buttons: [] });
  if (isMobile) return;
  await page.locator('#research').scrollIntoViewIfNeeded();
  const now = page.locator('.chapters a[aria-current]');
  await expect(now).toHaveCount(1);
  const [current, other] = await Promise.all([now, page.locator('.chapters a:not([aria-current])').first()].map(l => l.evaluate(el => { const s = getComputedStyle(el), m = getComputedStyle(el, '::after'); return [s.color, s.textDecorationLine, s.borderBottomWidth, m.content, m.backgroundColor, m.opacity, m.transform].join(); })));
  expect(current).not.toBe(other);
});

test('a high-contrast mode decides between light and dark by itself', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('portfolio-theme', 'dark')); // chosen earlier
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });
  const root = page.locator('html');
  for (const path of ['/', '/projects/vex/']) {
    await page.goto(path);
    await expect(root).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('#theme')).toBeHidden();
  }
  await page.emulateMedia({ forcedColors: 'none' });
  await expect(root).toHaveAttribute('data-theme', 'dark'); // the choice counts again
  await expect(page.locator('#theme')).toBeVisible();
});

test('an open case study prints whole, and without the page under it', async ({ page }) => {
  await page.goto('/');
  await openStudy(page, 'yare');
  await settled(reader(page).locator('#article-title'));
  await page.emulateMedia({ media: 'print' });
  const { rest, tall, hidden } = await page.evaluate(() => {
    const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }), box = document.querySelector('dialog.reader .scroller');
    return {
      rest: [...document.querySelectorAll('body>:not(dialog),dialog.reader :is(.scrim,.reader-bar,.rail,.onward)')].filter(el => visible(el) && el.getBoundingClientRect().height).map(el => el.className || el.tagName),
      tall: Math.min(document.documentElement.scrollHeight, box.clientHeight) - box.querySelector('.article').offsetHeight,
      hidden: [...box.querySelectorAll('h1,h2,h3,p,dd')].filter(el => !el.closest('.onward,.sr') && !visible(el)).map(el => el.textContent.trim().slice(0, 40)),
    };
  });
  expect(rest).toEqual([]);
  expect(tall).toBeGreaterThanOrEqual(-60); // the links at its end aren't printed
  expect(hidden).toEqual([]);
});

test('the pages print as plain documents', async ({ page }) => {
  for (const path of ['/', '/projects/vex/']) {
    await page.setViewportSize({ width: 718, height: 1000 }); // A4 between its margins
    await page.goto(path);
    await page.emulateMedia({ media: 'print', colorScheme: 'dark' });
    const { ink, extras, unseen, moving } = await page.evaluate(() => {
      const shade = getComputedStyle(document.querySelector('main p')).color.match(/[\d.]+/g).slice(0, 3).reduce((a, b) => a + Number(b), 0) / 3;
      const visible = el => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      return {
        ink: shade,
        extras: [...document.querySelectorAll('.skip,.bar,.try,#stage,.opening')].filter(visible).length,
        moving: document.getAnimations().filter(a => a.timeline !== document.timeline).length, // drawings that follow the scroll would print half finished
        unseen: [...document.querySelectorAll('main :is(h1,h2,h3,p,dt,dd)')].filter(el => !el.closest('[hidden],.demo,.sr,.inspect,.onward') && !visible(el)).map(el => el.textContent.trim().slice(0, 40)),
      };
    });
    expect(ink, path).toBeLessThan(120); // dark ink, whatever the theme
    expect(extras, path).toBe(0);
    expect(unseen, path).toEqual([]);
    expect(moving, path).toBe(0);
    // On its side the paper is wide enough for the list of parts, which isn't printed: the text takes that room too.
    await page.setViewportSize({ width: 1062, height: 700 });
    for (const parts of await page.locator('.parts').all()) expect(await parts.evaluate(el => el.offsetWidth / el.parentElement.offsetWidth), path).toBeGreaterThan(.85);
    await page.emulateMedia({ media: 'screen' });
  }
});

test('works in browsers without scroll-driven animation', async ({ page }) => {
  await page.addInitScript(() => {
    delete window.ViewTimeline;
    delete window.ScrollTimeline;
    const { supports } = CSS;
    CSS.supports = (...query) => !/timeline/.test(query.join()) && supports.apply(CSS, query);
  });
  await page.route(/\.(css|js)(\?.*)?$/, async route => {
    if (!route.request().url().includes('/assets/')) return route.fallback();
    const response = await route.fetch(), body = await response.text();
    await route.fulfill({ response, body: body.replaceAll('animation-timeline', 'animation-tempo').replaceAll('view-timeline', 'view-tempo') });
  });
  await page.goto('/');
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(done => setTimeout(done, 60)); } });
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.plate,.frame,main :is(h2,h3,p)')].filter(el => !el.closest('[hidden],.sr') && el.checkVisibility() && (parseFloat(getComputedStyle(el).opacity) < .99)).map(el => el.className || el.textContent.trim().slice(0, 30)))).toEqual([]);
  await openStudy(page, 'mathscan');
  await reader(page).getByRole('button', { name: 'Close' }).click();
  await expect(reader(page)).toBeHidden();
});
