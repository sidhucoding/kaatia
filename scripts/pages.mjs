/* After the build: one HTML file per page, each with its own title and description, so links, search engines and shared previews work as before.
   The page's own code is fetched right away, without waiting for the main file to ask for it. */
import fs from 'node:fs';
const heads = JSON.parse(fs.readFileSync('src/heads.json', 'utf8')), base = fs.readFileSync('dist/index.html', 'utf8');
for (const [name, h] of Object.entries(heads)) fs.writeFileSync(`dist/${name}.html`, base.replace(/<!--head-->[\s\S]*?<!--\/head-->/, () => h.head));
console.log(Object.keys(heads).length + ' pages written');
