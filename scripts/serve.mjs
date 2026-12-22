/* Serves the repository the way GitHub Pages does: folder indexes, .html
   without its extension, 404.html for anything missing, and gzip. */
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', woff2: 'font/woff2', pdf: 'application/pdf', xml: 'application/xml', txt: 'text/plain; charset=utf-8' };
const isFile = async f => { try { return (await stat(f)).isFile(); } catch { return false; } };

export const serve = port => new Promise(ready => {
  const server = createServer(async (req, res) => {
    let url, file, status = 200;
    try {
      url = new URL(req.url, 'http://localhost');
      file = path.join(root, path.normalize(decodeURIComponent(url.pathname)));
    } catch { res.writeHead(400).end(); return; }
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if (url.pathname.endsWith('/')) file = path.join(file, 'index.html');
    else if (!(await isFile(file))) {
      if (await isFile(`${file}.html`)) file += '.html';
      else if (await isFile(path.join(file, 'index.html'))) { res.writeHead(301, { location: `${url.pathname}/${url.search}` }).end(); return; }
    }
    if (!(await isFile(file))) { status = 404; file = path.join(root, '404.html'); }
    const type = TYPES[path.extname(file).slice(1)] || 'application/octet-stream';
    let body = await readFile(file);
    const out = { 'content-type': type, 'cache-control': 'max-age=600' };
    if (/text|javascript|json|svg|xml/.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) { body = gzipSync(body); out['content-encoding'] = 'gzip'; }
    res.writeHead(status, out).end(body);
  });
  server.listen(port, () => ready(server));
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 4173;
  await serve(port);
  console.log(`http://localhost:${port}`);
}
