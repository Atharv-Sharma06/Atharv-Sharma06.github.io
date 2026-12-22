/* Renders pictures from the live scene: the stills shown when it can't be drawn,
   the ribbon that closes each case study, and the link preview. Also makes the
   two small pictures of the résumé from assets/resume/page-1.webp.
   Run `npm run images` after changing the scene, the hero or the résumé. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serve } from './serve.mjs';
import { drawInSoftware } from '../tests/site.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(4174), home = 'http://localhost:4174/';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const open = async options => {
  const page = await browser.newPage({ reducedMotion: 'reduce', ...options });
  await page.addInitScript(drawInSoftware);
  await page.route(url => url.origin !== new URL(home).origin && url.protocol.startsWith('http'), route => route.abort());
  await page.goto(home);
  await page.addStyleTag({ content: 'html{scrollbar-gutter:auto!important}' }); // the pictures go right to the edge
  await page.waitForFunction(() => document.querySelector('#stage').scene);
  return page;
};
await mkdir(path.join(root, 'assets/stage'), { recursive: true });

/* Scrolls one opening into view, waits until the scene has settled there and copies its part of the canvas,
   and as much below and above it as asked for. */
const shoot = async (page, name, file, width, below = 0, above = 0) => save(`stage/${file}`, await page.evaluate(([name, width, below, above]) => new Promise(done => {
  const canvas = document.querySelector('#stage'), slot = document.querySelector(`[data-stage=${name}]`);
  canvas.scene.measure();
  scrollTo({ top: slot.getBoundingClientRect().top + scrollY, behavior: 'instant' });
  const picture = () => {
    const all = canvas.getBoundingClientRect(), part = slot.getBoundingClientRect(), k = canvas.width / all.width;
    const tall = above + part.height + below, height = Math.round(width * tall / part.width);
    const c = Object.assign(document.createElement('canvas'), { width, height }), g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(canvas, (part.left - all.left) * k, (part.top - above - all.top) * k, part.width * k, tall * k, 0, 0, width, height);
    // The finest steps of transparency weigh more than the drawing and can't be seen. A shadow needs more of them than glass.
    const pixels = g.getImageData(0, 0, width, height), { data } = pixels;
    for (let i = 3; i < data.length; i += 4) {
      const step = data[i] < 80 ? 2 : 6;
      data[i] = data[i] > 249 ? 255 : Math.round(data[i] / step) * step;
    }
    g.putImageData(pixels, 0, 0);
    return c.toDataURL('image/webp', 0.76).split(',')[1];
  };
  let frames = 0;
  canvas.scene.onFrame(() => { if (++frames === 3) done(picture()); });
  const nudge = setInterval(() => { if (frames < 3) canvas.scene.measure(); else clearInterval(nudge); }, 60);
}), [name, width, below, above]));
const save = (file, data) => writeFile(path.join(root, `assets/${file}.webp`), Buffer.from(data, 'base64'));

for (const theme of ['light', 'dark']) {
  const square = await open({ viewport: { width: 900, height: 900 }, colorScheme: theme });
  await square.addStyleTag({ content: '[data-stage]{position:relative!important;inset:auto!important;width:900px!important;height:900px!important;margin:0!important}' });
  await shoot(square, 'contact', `contact-${theme}`, 900);
  await square.addStyleTag({ content: '[data-stage=hero]{width:760px!important;height:1080px!important}' });
  await shoot(square, 'hero', `hero-${theme}`, 760);
  await square.close();
  const wide = await open({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1.5, colorScheme: theme });
  await shoot(wide, 'research', `research-${theme}`, 640);
  await wide.close();
  // The hero of an upright phone, wide enough for any of them.
  const phone = await open({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2, colorScheme: theme });
  await phone.addStyleTag({ content: '[data-stage=hero]{height:200px!important}' });
  await shoot(phone, 'hero', `hero-wide-${theme}`, 1280, 48, 24);
  await phone.close();
  // The spiral on its side, for the end of every case study.
  const strip = await open({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 2, colorScheme: theme });
  await strip.addStyleTag({ content: '[data-stage=research]{height:194px!important}' });
  await shoot(strip, 'research', `ribbon-${theme}`, 2000);
  await strip.close();
}

const page = await open({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
// The same hero with the controls out of the way.
await page.addStyleTag({ content: '.bar,.proof,.inspect,.hero-body .actions{display:none!important}.hero{padding-block:0!important;min-height:630px!important;grid-template-rows:1fr auto!important}.hero-head{align-self:end}.hero-body{margin:30px 0 74px!important;max-width:33rem!important}.role{font-size:24px!important}h1{font-size:144px!important}.lead{font-size:27px!important}' });
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(root, 'assets/preview.png') });

for (const [file, width] of [['thumb', 444], ['thumb-296', 296]]) await save(`resume/${file}`, await page.evaluate(async width => {
  const page = await createImageBitmap(await (await fetch('/assets/resume/page-1.webp')).blob()), height = Math.round(width * page.height / page.width);
  const c = Object.assign(document.createElement('canvas'), { width, height });
  c.getContext('2d').drawImage(await createImageBitmap(page, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' }), 0, 0);
  return c.toDataURL('image/webp', .8).split(',')[1];
}, width));
await browser.close();
server.close();
