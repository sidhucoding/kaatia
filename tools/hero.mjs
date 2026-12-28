/* The game of the moment on the front page: the one people are talking about and playing now. The nightly build asks this file.
   A game can stand there for three reasons:
     new      it came out in the last 200 days
     chapter  a new chapter, expansion or online part of it came out in the last 60 days (so GTA VI comes back when it gets one)
     talk     it's in the headlines of many outlets at once
   Its score is how big the game is (how many people waited for it, and rated it since), fading as the news gets older, plus today's buzz:
   Twitch's most watched list, the headlines, and how many people are playing it or looking it up on IGDB. */
const DAY = 86400, roman = ['', 'i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi'];
export const flat = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const size = g => (g.hypes || 0) + Math.min(g.hypes || 0, g.total_rating_count || 0), fade = (days, half) => 2 ** (-Math.max(0, days) / half);
/* cosmetics and extras are not a reason to come back */
const EXTRA = /\b(pack|skins?|bundle|soundtrack|pass|costumes?|outfits?|currency|cards?|points|credits|upgrade|edition|starter|cosmetics?|artbook|demo|beta)\b/i;
/* every way a headline may write a game: "Grand Theft Auto VI", "GTA VI", "GTA 6" */
export function spellings(name, nick = {}) {
  const n = flat(name), out = new Set([n]); for (const [k, L] of Object.entries(nick)) if (k.length > 1) for (const full of L) { const f = flat(full); if (n === f || n.startsWith(f + ' ')) out.add((k + n.slice(f.length)).trim()) }
  for (const x of [...out]) { const w = x.split(' '), i = w.length - 1, r = roman.indexOf(w[i]); if (r > 1) out.add([...w.slice(0, i), r].join(' ')); else if (+w[i] > 1 && roman[+w[i]]) out.add([...w.slice(0, i), roman[+w[i]]].join(' ')) }
  /* one short everyday word ("Control", "Fable") proves nothing on its own, so it needs four letters or a number */
  return [...out].filter(x => x.length > 4 || /\d|\b[ivx]+$/.test(x));
}
/* all: the library. parts: chapters and expansions [{parent, name, date}]. twitch: IGDB ids, most watched first. news: [{t: title, s: outlet}]. played: {id: 0 to 1} */
export function moment(all, now, {parts = [], twitch = [], news = [], played = {}, nick = {}} = {}) {
  const heads = news.map(x => [` ${flat(x.t)} `, x.s]), place = new Map(twitch.map((id, i) => [String(id), i + 1])), age = t => (now - t) / DAY, byId = new Map(all.map(g => [g.id, g])), fresh = new Map();
  const add = (g, name, date) => { const a = age(date); if (!g || a < 0 || a > 60 || EXTRA.test(name) || date < g.first_release_date + 21 * DAY) return; if (!fresh.has(g.id) || fresh.get(g.id).date < date) fresh.set(g.id, {name, date}) };
  for (const p of parts) add(byId.get(p.parent), p.name, p.date);
  /* an online part is sometimes listed as a game of its own: "Grand Theft Auto VI Online" */
  const big = all.filter(g => size(g) >= 300); for (const p of all) if (p.first_release_date && age(p.first_release_date) >= 0 && age(p.first_release_date) <= 60) for (const g of big) if (g !== p && flat(p.name).startsWith(flat(g.name) + ' ')) add(g, p.name, p.first_release_date);
  const watch = g => { const r = place.get(String(g.id)); return r ? 1 - Math.log(r) / Math.log(101) : 0 }, L = [];
  for (const g of all) {
    if (!g.first_release_date || age(g.first_release_date) < 0) continue;
    const days = age(g.first_release_date), s = size(g), w = watch(g), part = fresh.get(g.id), isNew = days <= 200 && ((g.hypes || 0) >= 60 || w > .2); if (!isNew && !part && s < 300) continue;
    const talk = new Set(); if (heads.length) { const S = spellings(g.name, nick); for (const [t, src] of heads) if (S.some(x => t.includes(` ${x} `))) talk.add(src + t) }
    const loud = talk.size >= 6; if (!isNew && !(part && (s >= 100 || w > .2 || talk.size > 3)) && !loud) continue;
    const old = isNew ? s * fade(days, 45) : 0, back = part ? Math.max(s, 150) * .8 * fade(age(part.date), 30) : 0, buzz = .4 * w + .35 * Math.min(1, talk.size / 12) + .25 * (played[g.id] || 0);
    L.push({g, score: Math.max(old, back) + 900 * buzz, why: part && back > old ? 'chapter' : isNew ? 'new' : 'talk', part: part && back > old ? part : null, talk: talk.size, watched: place.get(String(g.id)) || 0});
  }
  return L.sort((a, b) => b.score - a.score);
}
