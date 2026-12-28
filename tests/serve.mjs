/* A small web server for tests that answers like GitHub Pages: /games opens games.html, and a missing page gets 404.html. */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const TYPE = {html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2'};
export const serve = (dir, port = 0) => new Promise(done => {
  const root = path.resolve(dir), s = http.createServer((q, r) => {
    let p = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(root)) { r.writeHead(403).end(); return }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); else if (!fs.existsSync(p) && fs.existsSync(p + '.html')) p += '.html';
    const ok = fs.existsSync(p); if (!ok) p = path.join(root, '404.html');
    r.writeHead(ok ? 200 : 404, {'content-type': TYPE[path.extname(p).slice(1)] || 'application/octet-stream'}); fs.createReadStream(p).pipe(r);
  }).listen(port, '127.0.0.1', () => done({url: `http://localhost:${s.address().port}/`, close: () => s.close()}));
});
if (process.argv[1] === new URL(import.meta.url).pathname) serve(process.argv[2] || '_site', +process.argv[3] || 8123).then(s => console.log(s.url));
