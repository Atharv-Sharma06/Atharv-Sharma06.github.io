import { expect, openStudy, posed, reader, readerClosed, sceneOf, settled, studyLink, test } from './site.mjs';

const PROJECTS = ['mathscan', 'vex', 'quantifyai', 'yare'];
const card = (page, id) => page.locator(`#case-${id} .frame`);
const lean = (page, id) => page.locator(`[data-plate="${id}"]`).evaluate(el => el.style.transform);

test('the opening carries the signature to its place in one move, and leaves it exactly there', async ({ page }) => {
  await page.goto('/');
  await sceneOf(page);
  await page.waitForTimeout(300);
  const { steps, rest } = await page.evaluate(async () => {
    const canvas = document.querySelector('#stage'), { scene } = canvas, frame = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    let now;
    scene.onFrame(({ stack, spiral }) => { const top = canvas.getBoundingClientRect().top; now = { x: stack.x, y: stack.y + top, unit: stack.unit, yaw: stack.yaw, turn: spiral.phase, gap: Math.hypot(stack.x - spiral.x, stack.y - spiral.y) }; });
    scene.measure();
    await frame();
    const rest = now, steps = [];
    for (let t = 1.15; t < 3.1; t += .05) { scene.hold(t); await frame(); steps.push(now); }
    return { rest, steps };
  });
  const last = steps.at(-1), way = Math.hypot(rest.x - steps[0].x, rest.y - steps[0].y);
  for (const part of ['x', 'y', 'unit', 'yaw', 'turn']) expect(Math.abs(last[part] - rest[part]), part).toBeLessThan(.05);
  const pace = steps.slice(1).map((s, i) => Math.hypot(s.x - steps[i].x, s.y - steps[i].y) / way);
  expect(Math.max(...pace), 'no dash: at most a tenth of the way in a twentieth of a second').toBeLessThan(.1);
  expect(Math.max(...pace.slice(1).map((p, i) => Math.abs(p - pace[i]))), 'and no jolt').toBeLessThan(.025);
});

test('the spiral runs on after the page stops, and rests where the page’s place puts it', async ({ page }) => {
  await page.goto('/');
  await sceneOf(page);
  const before = await posed(page, 0);
  const turns = await page.evaluate(async () => {
    const seen = [];
    document.querySelector('#stage').scene.onFrame(({ spiral }) => seen.push([performance.now(), spiral.phase]));
    scrollTo({ top: 150, behavior: 'instant' });
    const stopped = performance.now();
    await new Promise(done => setTimeout(done, 1600));
    return seen.map(([at, phase]) => [at - stopped, phase]);
  });
  const after = await posed(page);
  expect(after.phase - before.phase).toBeCloseTo(150 * .0042, 2);
  const early = turns.find(([at]) => at > 0)[1] - before.phase, late = turns.filter(([, phase]) => after.phase - phase > .02).at(-1)[0];
  expect(early, 'it takes a moment to get going').toBeLessThan(.2);
  expect(late, 'and a moment to stop').toBeGreaterThan(120);
  expect(Math.max(...turns.map(([, phase]) => phase)) - after.phase, 'without swinging back').toBeLessThan(.02);
});

test('chapters arrive as they are reached, and nothing stays hidden, not even what was jumped over', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(200);
  const hidden = () => page.evaluate(() => [...document.querySelectorAll('main :is(h2,h3,p,li,.frame)')].filter(el => el.checkVisibility() && !el.closest('.sr,[hidden]') && Number(getComputedStyle(el).opacity) < 1).map(el => el.textContent.trim().slice(0, 30)));
  expect((await hidden()).length).toBeGreaterThan(10);
  await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect.poll(hidden).toEqual([]);
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.arriving')].length)).toBe(0);
  // Nothing of the movement is left behind on the elements.
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.seen')].filter(el => el.style.transform || el.style.opacity || el.style.clipPath).length)).toBe(0);
});

test('a project’s picture leans toward a pointer and lies flat again without it', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const id of PROJECTS) {
    await card(page, id).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await settled(card(page, id));
    const { x, y, width, height } = await card(page, id).boundingBox(), to = { x: x + width * .85, y: Math.max(80, y + height * .2) };
    if (isMobile) { await page.touchscreen.tap(8, 400); expect(await lean(page, id)).toBe(''); continue; }
    await page.mouse.move(to.x - 20, to.y + 10);
    await page.mouse.move(to.x, to.y);
    await expect.poll(async () => Number((await lean(page, id)).match(/rotateY\(([-\d.]+)/)?.[1] || 0), id).toBeGreaterThan(.7);
    expect(Math.max(...(await lean(page, id)).match(/-?[\d.]+(?=deg)/g).map(Math.abs)), 'it stays subtle').toBeLessThan(3.5);
    await page.mouse.move(2, 500);
    await expect.poll(() => lean(page, id), id).toBe('');
  }
});

test('a project’s name and picture are carried into its study and back, and only one of each is ever seen', async ({ page }) => {
  await page.goto('/');
  for (const id of ['mathscan', 'yare']) {
    await card(page, id).evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await settled(page.locator(`#t-${id}`));
    // Follows the letters of the name: how far from the ones on the page they begin and end.
    await page.evaluate(id => {
      const ink = el => { const words = document.createRange(); words.selectNodeContents(el); return words.getBoundingClientRect(); };
      const name = document.querySelector(`#t-${id} a`);
      Object.assign(window, { trail: [], twice: 0 });
      const follow = () => {
        const title = [...document.querySelectorAll('dialog.reader .title')].at(-1);
        if (title && ink(title).width) {
          const at = ink(title), home = ink(name);
          window.trail.push(Math.max(Math.abs(at.left - home.left), Math.abs(at.top - home.top), Math.abs(at.right - home.right)));
          if (name.style.visibility !== 'hidden') window.twice++;
        }
        window.following = requestAnimationFrame(follow);
      };
      follow();
    }, id);
    await openStudy(page, id);
    await settled(reader(page).locator('#article-title'));
    await page.keyboard.press('Escape');
    await readerClosed(page);
    const { trail, twice } = await page.evaluate(() => { cancelAnimationFrame(window.following); return { trail: window.trail, twice: window.twice }; });
    expect(trail[0], 'the name sets out from its own place').toBeLessThan(12); // this looks one frame after it has left
    expect(Math.max(...trail), 'it does travel').toBeGreaterThan(40);
    expect(trail.at(-1), 'and lands on its own place').toBeLessThan(3);
    expect(twice).toBe(0);
    await expect(page.locator(`#t-${id} a`)).toBeVisible();
    await expect(studyLink(page, id)).toBeFocused();
  }
});

test('the line in the bar follows the chapter, and a fainter one the pointer', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has the menu');
  await page.goto('/');
  const mark = page.locator('.chapter-mark:not(.chapter-hint)'), hint = page.locator('.chapter-hint');
  const under = async (line, name) => {
    const link = page.locator('.chapters a', { hasText: name });
    await settled(line);
    const [a, b] = [await line.boundingBox(), await link.evaluate(el => { const r = el.getBoundingClientRect(), pad = parseFloat(getComputedStyle(el).paddingLeft); return { x: r.x + pad, width: r.width - 2 * pad }; })];
    expect(Math.abs(a.x - b.x)).toBeLessThan(1.1);
    expect(Math.abs(a.width - b.width)).toBeLessThan(1.1);
  };
  await page.locator('.chapters a', { hasText: 'Research' }).click();
  await under(mark, 'Research');
  for (const name of ['Contact', 'Projects']) {
    await page.locator('.chapters a', { hasText: name }).hover();
    await expect(hint).toHaveCSS('opacity', '1');
    await under(hint, name);
  }
  await page.mouse.move(700, 500);
  await expect(hint).toHaveCSS('opacity', '0');
  await under(mark, 'Research');
});

test('the lines in the bar never take a press meant for the link above them', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a phone has the menu');
  await page.goto('/');
  await page.locator('.chapters a', { hasText: 'Research' }).hover();
  const hint = page.locator('.chapter-hint');
  await expect(hint).toHaveCSS('opacity', '1');
  await settled(hint);
  const { x, y, width, height } = await hint.boundingBox();
  await page.mouse.click(x + width / 2, y + height / 2);
  await expect(page).toHaveURL('/#research');
});

for (const [width, height] of [[1440, 900], [1920, 1080]]) test(`every link the keyboard reaches can be seen, however low in the window it is, at ${width}×${height}`, async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  await page.setViewportSize({ width, height });
  await page.goto('/');
  await page.waitForTimeout(200);
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; }); // no waiting for smooth scrolling
  const ink = () => page.evaluate(() => { let o = 1; for (let n = document.activeElement; n; n = n.parentElement) o *= getComputedStyle(n).opacity; return o; });
  const hidden = [], stops = page.locator(':focus');
  let n = 0;
  for (await page.keyboard.press('Tab'); await stops.count() && n < 80; await page.keyboard.press('Tab'), n++) {
    await page.waitForTimeout(40);
    if (await ink() === 1) continue;
    await page.waitForTimeout(900); // long enough for anything on its way to arrive
    if (await ink() < 1) hidden.push((await stops.textContent()).trim());
  }
  expect(n).toBeGreaterThan(40);
  expect(hidden).toEqual([]);
});

/* Brings the list of pull requests in from below and holds its last row partway through its entrance. The row before it has the focus. */
const partway = page => page.evaluate(async () => {
  document.documentElement.style.scrollBehavior = 'auto';
  const rows = [...document.querySelectorAll('.pulls li')], last = rows.at(-1);
  rows.at(-2).querySelector('a').focus({ preventScroll: true });
  scrollBy({ top: rows[0].getBoundingClientRect().top - 200, behavior: 'instant' });
  while (!last.getAnimations().length) await new Promise(requestAnimationFrame);
  for (const run of last.getAnimations()) { run.pause(); run.currentTime = run.effect.getTiming().delay + 100; }
});
const look = row => row.evaluate(el => { const { opacity, transform } = getComputedStyle(el); return { opacity: Number(opacity), moved: new DOMMatrix(transform).m42 }; });

test('a link the keyboard reaches while it is still arriving is there at once', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  await page.goto('/');
  await page.waitForTimeout(200);
  const last = page.locator('.pulls li').last();
  await partway(page);
  expect((await look(last)).opacity).toBeLessThan(1);
  await page.keyboard.press('Tab');
  await expect(last.locator('a')).toBeFocused();
  expect(await look(last)).toEqual({ opacity: 1, moved: 0 });
  await expect.poll(() => last.evaluate(el => el.style.cssText)).toBe(''); // and nothing of the movement stays on it
});

test('a link pressed while it is still arriving does not slip away from the pointer', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse');
  await page.goto('/');
  await page.waitForTimeout(200);
  const last = page.locator('.pulls li').last();
  await partway(page);
  const before = await look(last), { x, y, height } = await last.boundingBox();
  expect(before.moved).toBeGreaterThan(1);
  await page.mouse.move(x + 60, y + height / 2);
  await page.mouse.down();
  await expect(last.locator('a')).toBeFocused();
  expect(await look(last)).toEqual(before);
});

test('a button keeps still under the pointer, so that a page that scrolls it there does not move it from a press', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse');
  await page.goto('/');
  await sceneOf(page); // the button for the layers waits for it
  for (const name of ['.hero-body .button', '.bar .mail', '#inspect', '.work-mathscan .try', '.work-mathscan .button']) {
    const button = page.locator(name).first();
    await button.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await settled(button);
    const watch = button.evaluate(async el => {
      const seen = [], until = performance.now() + 700, top = () => el.getBoundingClientRect().top;
      while (performance.now() < until) { seen.push(top()); await new Promise(requestAnimationFrame); }
      return Math.max(...seen) - Math.min(...seen);
    });
    await button.hover();
    expect(await watch, name).toBeLessThan(.1);
    await page.mouse.move(2, 450);
  }
});

test('none of it happens for people who ask for less motion', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.waitForTimeout(200);
  expect(await page.evaluate(() => document.querySelectorAll('.arriving,.sheen').length)).toBe(0);
  if (!isMobile) {
    await card(page, 'yare').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await card(page, 'yare').hover({ position: { x: 40, y: 40 } });
    await page.waitForTimeout(150);
    expect(await lean(page, 'yare')).toBe('');
  }
  await openStudy(page, 'yare');
  expect(await reader(page).locator('.sheet-back,.landing,.title').evaluateAll(all => all.map(el => getComputedStyle(el).transform).filter(t => t !== 'none'))).toEqual([]);
});
