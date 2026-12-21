import { createRequire } from 'node:module';
import { expect, openStudy, PAGES, reader, settled, test } from './site.mjs';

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

test('every keyboard stop is visible, clear of the bar and marked', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // no waiting for smooth scrolling
  for (const path of ['/', '/projects/mathscan/', '/research/cascadebench/']) {
    await page.goto(path);
    const stops = await page.evaluate(() => [...document.querySelectorAll('a[href],button,input')].filter(el => el.checkVisibility({ visibilityProperty: true }) && !el.closest('dialog')).length);
    const problems = [];
    for (let i = 0; i < stops; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(20);
      const problem = await page.evaluate(() => {
        const el = document.activeElement, r = el.getBoundingClientRect(), s = getComputedStyle(el);
        if (el === document.body) return 'focus was lost';
        const name = `${el.tagName} "${el.textContent.trim().slice(0, 30)}"`;
        if (s.outlineStyle === 'none' || parseFloat(s.outlineWidth) < 2) return `no focus ring: ${name}`;
        if (r.bottom < 1 || r.top > innerHeight - 1) return `off screen: ${name}`;
        if (!el.closest('.bar,.skip') && r.bottom <= document.querySelector('.bar').getBoundingClientRect().bottom) return `behind the bar: ${name}`;
        return '';
      });
      if (problem) problems.push(problem);
    }
    expect(problems, path).toEqual([]);
  }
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
  await page.goto('/');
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
  await page.waitForTimeout(1800);
  const frames = await page.evaluate(async () => {
    let n = 0;
    document.querySelector('#stage').scene.onFrame(() => n++);
    await new Promise(done => setTimeout(done, 700));
    return n;
  });
  expect(frames).toBeLessThanOrEqual(1);
});

test('text can grow to twice its size without losing anything', async ({ page, isMobile }) => {
  test.skip(isMobile, 'one browser is enough');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '200%'; }));
  for (const path of ['/', '/projects/quantifyai/', '/research/prompt-injection/']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(1280);
    const cut = await page.evaluate(() => [...document.querySelectorAll('main :is(h1,h2,h3,p,li,a,button,dd,dt)')].filter(el => el.checkVisibility() && getComputedStyle(el).overflow === 'hidden' && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)).map(el => el.textContent.trim().slice(0, 40)));
    expect(cut, path).toEqual([]);
  }
});
