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
/* A finger that can rest and drag. */
export const touch = async page => {
  const cdp = await page.context().newCDPSession(page), send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  return { down: at => send('touchStart', [at]), move: at => send('touchMove', [at]), up: () => send('touchEnd', []) };
};
/* Waits until an element has stopped moving. */
export const settled = locator => expect(async () => {
  const a = await locator.boundingBox();
  await locator.page().waitForTimeout(120);
  expect(await locator.boundingBox()).toEqual(a);
}).toPass();
