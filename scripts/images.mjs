/* Renders the pictures that stand in for the live scene, from the scene itself:
   the posters shown when WebGL is missing, and the link preview.
   Run `npm run images` after changing the scene or the hero. */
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
  await page.goto(home);
  await page.waitForFunction(() => document.querySelector('#stage').scene);
  return page;
};
await mkdir(path.join(root, 'assets/stage'), { recursive: true });

for (const theme of ['light', 'dark']) {
  const page = await open({ viewport: { width: 900, height: 900 }, colorScheme: theme });
  await page.addStyleTag({ content: '[data-stage]{position:relative!important;inset:auto!important;width:900px!important;height:900px!important;margin:0!important}' });
  for (const name of ['hero', 'contact']) {
    const pictures = await page.evaluate(name => new Promise(done => {
      const canvas = document.querySelector('#stage'), slot = document.querySelector(`[data-stage=${name}]`);
      canvas.scene.measure();
      scrollTo({ top: slot.getBoundingClientRect().top + scrollY, behavior: 'instant' });
      const picture = size => {
        const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(canvas, 0, 0, size, size);
        return c.toDataURL('image/webp', 0.84).split(',')[1];
      };
      let frames = 0;
      canvas.scene.onFrame(() => { if (++frames === 3) done({ '': picture(900), '-small': picture(560) }); });
      const nudge = setInterval(() => { if (frames < 3) canvas.scene.measure(); else clearInterval(nudge); }, 60);
    }), name);
    for (const [size, data] of Object.entries(pictures)) await writeFile(path.join(root, `assets/stage/${name}-${theme}${size}.webp`), Buffer.from(data, 'base64'));
  }
  await page.close();
}

const page = await open({ viewport: { width: 1200, height: 630 }, colorScheme: 'light' });
// The same hero with the controls out of the way.
await page.addStyleTag({ content: '.bar,.proof,.inspect,.hero-body .actions{display:none!important}.hero{padding-block:0!important;min-height:630px!important;grid-template-rows:1fr auto!important}.hero-head{align-self:end}.hero-body{margin:30px 0 74px!important;max-width:33rem!important}.role{font-size:24px!important}h1{font-size:144px!important}.lead{font-size:27px!important}' });
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(root, 'assets/preview.png') });
await browser.close();
server.close();
