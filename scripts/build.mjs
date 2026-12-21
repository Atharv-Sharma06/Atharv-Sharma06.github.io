/* Builds the checked-in assets and the static case-study pages.
   Run `npm install` once, then `npm run build`. GitHub Pages serves the output as is. */
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { writePages } from './pages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const at = p => path.join(root, p);
const shared = { bundle: true, minify: true, legalComments: 'none', target: ['chrome111', 'safari16.2', 'firefox113'], absWorkingDir: root, logLevel: 'warning', external: ['/assets/*'] };
const notice = libraries => ({ banner: { js: `/* Includes ${libraries}, MIT licensed. See /assets/third-party.txt */` } });
const react = { jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' } };
const versions = {};
const stamp = async f => { versions[f] = createHash('sha256').update(await readFile(at(f))).digest('hex').slice(0, 8); };

const style = async (outfile, names) => {
  const contents = names.map(n => `@import "./src/styles/${n}.css";`).join('\n');
  await build({ ...shared, outfile, stdin: { contents, resolveDir: root, loader: 'css' } });
  await stamp(outfile);
};
const script = async (outfile, entry, options = {}) => {
  await build({ ...shared, ...options, entryPoints: [entry], outfile, format: 'esm' });
  await stamp(outfile);
};

await Promise.all([
  style('assets/site.css', ['base', 'frame', 'plates', 'home']),
  style('assets/article.css', ['base', 'frame', 'plates', 'demos', 'article']),
  style('assets/reader.css', ['demos', 'article', 'reader']),
  script('assets/page.js', 'src/page.js'),
]);
/* Files name the exact version of what they load, so a deploy never mixes old and new. */
const link = f => JSON.stringify(`/${f}?v=${versions[f]}`);
await script('assets/reader.js', 'src/reader.jsx', { ...react, ...notice('Motion and React') });
await script('assets/site.js', 'src/main.js', { ...notice('Motion'), define: { READER_JS: link('assets/reader.js'), READER_CSS: link('assets/reader.css') } });

const licence = async name => {
  const folder = at(`node_modules/${name}`), file = (await readdir(folder)).find(f => /^licen[cs]e/i.test(f));
  return `${name}\n\n${(await readFile(path.join(folder, file), 'utf8')).trim()}\n`;
};
await writeFile(at('assets/third-party.txt'), (await Promise.all(['motion', 'react', 'react-dom', 'scheduler'].map(licence))).join(`\n${'-'.repeat(72)}\n\n`));

for (const page of ['index.html', ...await writePages({ root, react })]) {
  const html = await readFile(at(page), 'utf8');
  const next = html.replace(/\/(assets\/(?:site|article|page)\.(?:css|js))(?:\?v=\w+)?/g, (_, f) => `/${f}?v=${versions[f]}`);
  if (next !== html) await writeFile(at(page), next);
}
console.log(Object.entries(versions).map(([f, v]) => `${f} ${v}`).join('\n'));
