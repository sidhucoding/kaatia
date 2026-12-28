/* The nightly check. "before" compares the new library with the last one, and stops the publish if games went missing.
   "after" opens every page of the live site. A failure here makes GitHub email the owner. */
import fs from 'node:fs';
const [mode, a, b] = process.argv.slice(2), say = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n') }, load = f => JSON.parse(fs.readFileSync(f, 'utf8'));
if (mode === 'before') {
  if (!fs.existsSync(b)) { say('No earlier library to compare with.'); process.exit(0) }
  const n = load(a).games, o = load(b).games, was = new Set(o.map(g => g[0])), fresh = n.filter(g => !was.has(g[0]));
  if (n.length < o.length * .9) { say(`Only ${n.length} games came back, and there were ${o.length}. The site stays as it was.`); process.exit(1) }
  say(`Games: ${o.length} before, ${n.length} now. New: ${fresh.slice(0, 30).map(g => g[1]).join(', ') || 'none'}${fresh.length > 30 ? ` and ${fresh.length - 30} more` : ''}.`);
} else {
  const want = b, home = a.replace(/\/?$/, '/'), bad = [], pages = fs.readdirSync('.').filter(f => f.endsWith('.html') && f !== '404.html').map(f => f === 'index.html' ? '' : f.replace('.html', ''));
  for (const p of [...pages, 'data/library.json', 'data/now.json', 'data/steam.json', 'covers.js', 'data/g/0.json']) {
    let ok = false, why = ''; for (let t = 0; t < 6 && !ok; t++) { try { const r = await fetch(home + p, {signal: AbortSignal.timeout(20000)}), x = await r.text(); ok = r.ok && x.length > 300 && !(want && /(^|\/)[a-z]*$/.test(p) && !x.includes('?v=' + want)); /* a page must also be the new version */ why = r.status } catch (e) { why = e.name } if (!ok) await new Promise(r => setTimeout(r, 8000)) }
    if (!ok) bad.push(`${p || 'front page'} (${why})`);
  }
  say(bad.length ? 'Not opening: ' + bad.join(', ') : `All ${pages.length} pages and their data open.`); process.exit(bad.length ? 1 : 0);
}
