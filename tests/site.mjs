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

/* Every test fails on a script error or a missing file. Nothing outside the site is contacted.
   The opening is marked as already seen unless a test asks for a fresh visit. */
export const test = base.extend({
  fresh: [false, { option: true }],
  page: async ({ page, fresh, baseURL }, use) => {
    const problems = [];
    page.on('pageerror', e => problems.push(`error: ${e.message}`));
    page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(baseURL) && r.request().resourceType() !== 'document') problems.push(`${r.status()}: ${r.url()}`); });
    await page.route(url => !url.href.startsWith(baseURL) && url.protocol.startsWith('http'), route => route.abort());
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
/* Waits until an element has stopped moving. */
export const settled = locator => expect(async () => {
  const a = await locator.boundingBox();
  await locator.page().waitForTimeout(120);
  expect(await locator.boundingBox()).toEqual(a);
}).toPass();
