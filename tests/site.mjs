/* What the tests share. */
import { expect, test as base } from '@playwright/test';

export const STUDIES = {
  mathscan: ['/projects/mathscan/', 'MathScan AI'],
  vex: ['/projects/vex/', 'VEX Robotics'],
  quantifyai: ['/projects/quantifyai/', 'QuantifyAI'],
  yare: ['/projects/yare/', 'Yare'],
  'earnings-calls': ['/research/earnings-calls/', 'Earnings calls and stock returns'],
  'prompt-injection': ['/research/prompt-injection/', 'Prompt injection in language models'],
  cascadebench: ['/research/cascadebench/', 'CascadeBench'],
};
export const PAGES = ['/', ...Object.values(STUDIES).map(([path]) => path), '/404.html'];

/* The site leaves the live scene out on machines that would draw it in software. Test machines do
   exactly that, so this lets them draw it anyway. */
export const drawInSoftware = () => {
  const canvas = HTMLCanvasElement.prototype, gl = WebGLRenderingContext.prototype, { getContext } = canvas, { getExtension } = gl;
  canvas.getContext = function (type, options) { return getContext.call(this, type, { ...options, failIfMajorPerformanceCaveat: false }); };
  gl.getExtension = function (name) { return name === 'WEBGL_debug_renderer_info' ? null : getExtension.call(this, name); };
};

const outside = baseURL => [url => !url.href.startsWith(baseURL) && url.protocol.startsWith('http'), route => route.abort()];
export const stayInside = (context, baseURL) => context.route(...outside(baseURL));

/* Every test fails on a script error or a missing file. Nothing outside the site is contacted.
   The opening is marked as already seen unless a test asks for a fresh visit. */
export const test = base.extend({
  fresh: [false, { option: true }],
  graphics: [true, { option: true }],
  page: async ({ page, fresh, graphics, baseURL }, use) => {
    if (graphics) await page.addInitScript(drawInSoftware);
    const problems = [];
    page.on('pageerror', e => problems.push(`error: ${e.message}`));
    page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(baseURL) && r.request().resourceType() !== 'document') problems.push(`${r.status()}: ${r.url()}`); });
    await page.route(...outside(baseURL));
    if (!fresh) await page.addInitScript(() => { try { sessionStorage.setItem('portfolio-intro', '1'); } catch { /* storage is blocked */ } });
    await use(page);
    expect(problems).toEqual([]);
  },
});
export { expect };

export const reader = page => page.locator('dialog.reader');
export const studyLink = (page, id) => page.locator(`.button[data-open="${id}"]`);
export const openStudy = async (page, id) => {
  await studyLink(page, id).click();
  await expect(reader(page)).toBeVisible();
};
export const readerClosed = async page => {
  await expect(reader(page)).toBeHidden();
  await expect(page.locator('html')).not.toHaveClass(/reading/);
};
/* The live scene, once it is there. */
export const sceneOf = async page => {
  await page.waitForFunction(() => document.querySelector('#stage').scene);
  return page.locator('#stage');
};
/* What the scene is showing at this scroll position, after it has come to rest there. */
export const posed = (page, y) => page.evaluate(async y => {
  const { scene } = document.querySelector('#stage');
  if (y !== undefined) scrollTo({ top: y, behavior: 'instant' });
  let now, quiet = 0;
  scene.onFrame(({ spiral, stack }) => { now = { phase: spiral.phase, unit: spiral.unit, spread: stack.spread, y: stack.y }; quiet = 0; });
  while (quiet < 6) { await new Promise(done => setTimeout(done, 50)); quiet++; }
  return now;
}, y);
/* The picture that stands in for the scene in one of its places. The lower ones come once they are near. */
export const still = async (page, place) => {
  const slot = page.locator(`[data-stage=${place}]`);
  const picture = () => slot.evaluate(el => getComputedStyle(el, '::before').backgroundImage.match(/\/assets\/[^"')]+/)?.[0]);
  if (place !== 'hero') await slot.evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
  await expect.poll(picture).toBeTruthy();
  return picture();
};
/* Everything a layout can get wrong that a script can see. Returns a list of problems. */
export const faults = scope => {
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
/* A finger that can rest and drag. */
export const touch = async page => {
  const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  return { down: at => send('touchStart', [at]), move: at => send('touchMove', [at]), up: () => send('touchEnd', []) };
};
/* What can happen to a page's own script on the way. */
export const BROKEN = {
  'fails to load': route => route.abort(),
  'stops halfway': route => route.fulfill({ contentType: 'text/javascript', body: 'export {};' }),
};
/* Waits until an element has stopped moving. */
export const settled = locator => expect(async () => {
  const a = await locator.boundingBox();
  await locator.page().waitForTimeout(120);
  expect(await locator.boundingBox()).toEqual(a);
  // A part of a study waits a little low until it is in view. That is standing still, but not at rest.
  expect(await locator.evaluate(el => el.closest('.part-in')?.style.transform || 'none')).toBe('none');
}).toPass();
