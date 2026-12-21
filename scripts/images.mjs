/* Renders the pictures that stand in for the live scene, from the scene itself:
   the posters shown when WebGL is missing, and the link preview.
   Run `npm run images` after changing the scene or the hero. */
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serve } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = await serve(4174), home = 'http://localhost:4174/';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await mkdir(path.join(root, 'assets/stage'), { recursive: true });

for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 900, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
  await page.goto(home);
  await page.addStyleTag({ content: '[data-stage]{position:relative!important;inset:auto!important;width:900px!important;height:900px!important;margin:0!important}' });
  for (const name of ['hero', 'contact']) {
    const data = await page.evaluate(name => new Promise(done => {
      const canvas = document.querySelector('#stage'), slot = document.querySelector(`[data-stage=${name}]`);
      canvas.scene.measure();
      scrollTo({ top: slot.getBoundingClientRect().top + scrollY, behavior: 'instant' });
      let frames = 0;
      canvas.scene.onFrame(() => { if (++frames === 3) done(canvas.toDataURL('image/webp', 0.86)); });
      const nudge = setInterval(() => { if (frames < 3) canvas.scene.measure(); else clearInterval(nudge); }, 60);
    }), name);
    await writeFile(path.join(root, `assets/stage/${name}-${theme}.webp`), Buffer.from(data.split(',')[1], 'base64'));
  }
  await page.close();
}

const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' });
await page.goto(home);
// The same hero with the controls out of the way.
await page.addStyleTag({ content: '.bar,.proof,.inspect,.hero-body .actions{display:none!important}.hero{padding-block:0!important;min-height:630px!important;grid-template-rows:1fr auto!important}.hero-head{align-self:end}.hero-body{margin:30px 0 74px!important;max-width:33rem!important}.role{font-size:24px!important}h1{font-size:144px!important}.lead{font-size:27px!important}' });
await page.waitForTimeout(600);
await page.screenshot({ path: path.join(root, 'assets/preview.png') });
await browser.close();
server.close();
