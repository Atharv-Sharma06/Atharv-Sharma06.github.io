/* Writes the static case-study pages, the 404 page, two short redirects and the
   sitemap. The drawings come from index.html, so each one exists only once. */
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export async function writePages({ root, react }) {
  const cache = path.join(root, 'node_modules/.cache/portfolio/page.mjs');
  await build({ entryPoints: [path.join(root, 'src/content/page.jsx')], outfile: cache, bundle: true, platform: 'node', format: 'esm', packages: 'external', logLevel: 'warning', ...react });
  const { ORDER, SITE, lostPage, pathOf, studyPage } = await import(`${pathToFileURL(cache)}?${Date.now()}`);

  const home = await readFile(path.join(root, 'index.html'), 'utf8');
  const plates = Object.fromEntries([...home.matchAll(/<!-- plate:([\w-]+) -->\s*([\s\S]*?)\s*<!-- \/plate -->/g)].map(([, id, markup]) => [id, markup]));
  const save = async (file, text) => {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), text);
  };
  const files = [];
  for (const id of ORDER) {
    if (!plates[id]) throw new Error(`index.html has no drawing marked plate:${id}`);
    const file = `${pathOf(id).slice(1)}index.html`;
    await save(file, studyPage(id, plates[id].replace('loading="lazy"', 'fetchpriority="high"')));
    files.push(file);
  }
  await save('404.html', lostPage());
  for (const part of ['projects', 'research']) {
    const name = part[0].toUpperCase() + part.slice(1);
    await save(`${part}/index.html`, `<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${name} — Atharv Sharma</title><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/#${part}"></head>\n<body><p><a href="/#${part}">Go to ${part}</a></p></body>\n</html>\n`);
  }
  const urls = [`${SITE}/`, ...ORDER.map(id => SITE + pathOf(id))];
  await save('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  await save('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
  return [...files, '404.html'];
}
