/* Once a day: refreshes the website channel, starts a duel, posts the news, and announces new versions of the site.
   Everything comes from kaatia.com itself. It needs no special rights on the server. Does nothing while there is no bot. */
import fs from 'node:fs'; import vm from 'node:vm';
import {CORAL, GOLD, SEA, SITE, SKY, TOKEN, ask, link, plain, put, row, say} from './api.mjs';
const FROM = process.env.KAATIA || SITE, NOW = Date.now(), DAY = 864e5, day = Math.floor(NOW / DAY), root = new URL('../../', import.meta.url);
const get = async (u, o) => { const r = await fetch(u, {...o, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error(`${new URL(u).pathname} answered ${r.status}`); return r.json() };
const missed = [], step = async (what, f) => { try { const r = await f(); console.log(`${what}: ${r || 'done'}`) } catch (e) { missed.push(`${what}: ${e.message}`); console.log(`${what} skipped: ${e.message}`) } };
/* names are shown as they are: nothing in them can become a link, a mention or bold text */
const safe = s => String(s ?? '').slice(0, 140).replace(/([\\*_~`|>[\]()#@<])/g, '\\$1'), at = (t, f) => `<t:${Math.round(t)}:${f}>`, cut = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
/* the same pick for everyone on one day, a different one the next */
const dice = seed => () => (seed = Math.imul(seed ^ seed >>> 15, 2246822519) + 0x9e3779b9 | 0, ((seed ^ seed >>> 13) >>> 0) / 4294967296);
const game = g => `[**${safe(g.n)}**](${SITE}game?g=${encodeURIComponent(g.s)})`, cover = g => ({url: `https://images.igdb.com/igdb/image/upload/t_cover_big/${g.c}.jpg`}), medal = i => ['🥇', '🥈', '🥉'][i] || `**${i + 1}.**`;

const box = {window: {}}; vm.createContext(box); for (const f of ['util.js', 'nick.js', 'data.js', 'keys.js', 'calendar.js', 'config.js']) vm.runInContext(fs.readFileSync(new URL(f, root), 'utf8'), box);
const {ARENAS, EVENTS, CONFIG, LIBRARY, slug} = box.window, LOG = vm.runInNewContext(/const LOG = (\[[\s\S]*?\n\]);/.exec(fs.readFileSync(new URL('changelog.js', root), 'utf8'))[1]);
const people = async (view, q) => get(`${process.env.KAATIA_DB || CONFIG.supabaseUrl}/rest/v1/${view}?${q}`, {headers: {apikey: CONFIG.supabaseKey}});
const arenas = ARENAS.map(([id, , q, , , L]) => ({id, q, items: L.split('|').map(e => e.split(';')[0])})).filter(a => a.items.length >= 4), byId = new Map(arenas.map(a => [a.id, a]));
function duel(n) { const r = dice(n * 7919 + 13), a = arenas[Math.floor(r() * arenas.length)], i = Math.floor(r() * a.items.length); let j = Math.floor(r() * (a.items.length - 1)); if (j >= i) j++; return {a, x: a.items[i], y: a.items[j]} }

async function main() {
  if (!TOKEN) return console.log('No Discord bot yet, so there is nothing to do.');
  const bot = (await ask('GET', '/users/@me')).id, G = await ask('GET', '/users/@me/guilds'); if (!G.length) return console.log('The bot isn’t in a server yet.'); if (G.length > 1) throw new Error('The bot is in more than one server.');
  const C = Object.fromEntries((await ask('GET', `/guilds/${G[0].id}/channels`)).filter(c => c.type !== 4).map(c => [plain(c.name), c.id])), need = n => C[n] || (() => { throw new Error('the channel is missing') })();
  const latest = async n => (await ask('GET', `/channels/${need(n)}/messages?limit=50`)).filter(m => m.author.id === bot);
  const lib = await get(FROM + 'data/library.json'), games = lib.games.map(([s, n, t, c, r, v, g, p, th, h]) => ({s, n, t, c, r, v, g, h})), by = new Map(games.map(g => [g.s, g])), T = NOW / 1000;

  /* ---- the website channel: five boards, changed in place ---- */
  const W = 'website-updates', stamp = {text: 'Refreshed every day from kaatia.com'}, board = (e, buttons, files) => put(need(W), bot, {embeds: files ? [{color: e.color, image: {url: 'attachment://' + files[0]}}, e] : [e], components: row(...buttons)}, files);
  await step('new games', async () => { const L = games.filter(g => g.t > T - 75 * 86400 && g.t <= T && g.c && (!g.r || g.r >= 65)).sort((a, b) => b.v - a.v || b.h - a.h).slice(0, 8); if (!L.length) return 'none'; await board({color: GOLD, title: '🆕 New games', description: 'Out in the last ten weeks, and the ones people talk about most.\n\n' + L.map(g => `${game(g)}\nOut ${at(g.t, 'D')}${g.r ? `, scored **${g.r}** out of 100` : ''}`).join('\n\n'), thumbnail: cover(L[0]), footer: stamp}, [link('All new releases', 'games?sort=new&show=new')], ['updates.png']) });
  await step('coming soon', async () => { const L = games.filter(g => g.t > T && g.c && g.h).sort((a, b) => b.h - a.h).slice(0, 8).sort((a, b) => a.t - b.t); if (!L.length) return 'none'; await board({color: SKY, title: '⏳ Coming soon', description: 'The games people are waiting for most.\n\n' + L.map(g => `${game(g)}\n${/12-31$/.test(new Date(g.t * 1000).toISOString().slice(0, 10)) ? 'Some time in ' + new Date(g.t * 1000).getUTCFullYear() : `${at(g.t, 'D')}, ${at(g.t, 'R')}`}`).join('\n\n'), thumbnail: cover([...L].sort((a, b) => b.h - a.h)[0]), footer: stamp}, [link('Everything on the way', 'games?show=soon')]) });
  /* the kinds come from the site's own list in data.js, sorted by hand. IGDB counts a game like Super Metroid as a shooter */
  const bare = s => slug(s.replace(/ \(\d{4}\)$/, '')), names = new Map(); for (const g of games) { const k = bare(g.n); names.set(k, [...(names.get(k) || []), g]) }
  const real = LIBRARY.map(g => ({kind: g.g[0], y: g.y, n: g.n, m: (names.get(bare(g.n)) || []).find(x => Math.abs(new Date(x.t * 1000).getUTCFullYear() - g.y) < 2)})).filter(g => g.m?.r && g.m.v >= 60 && g.m.c && g.m.t <= T);
  const best = (kind, n, not) => real.filter(g => g.kind === kind && !not?.test(g.n)).map(g => g.m).filter((g, i, L) => L.indexOf(g) === i).sort((a, b) => b.r - a.r || b.v - a.v).slice(0, n), top = L => L.map((g, k) => `${medal(k)} ${game(g)} **${g.r}** (${new Date(g.t * 1000).getUTCFullYear()})`).join('\n');
  const THIRD = /galaga|duck hunt|contra|star fox|metal slug|max payne|gears|splatoon|warframe|sunset|hotline|helldivers|returnal|saros|remnant|space marine|marvel rivals|arc raiders|spec ops|ace combat|battlefront|perfect dark zero/i; /* shooters that aren't first person */
  await step('best FPS', async () => { const L = best('s', 10, THIRD); if (L.length < 5) return 'too few'; await board({color: CORAL, title: '🎯 Best FPS games of all time', description: 'By the scores of players and critics, out of 100.\n\n' + top(L), thumbnail: cover(L[0]), footer: stamp}, [link('All shooters', 'games?genre=Shooter&sort=rating'), link('Crown the best shooter', 'arenas#genre-s'), link('Best COD gun ever', 'arenas#cod-guns')]) });
  await step('best of another kind', async () => { const K = [['r', 'role-playing games', '🗡️'], ['c', 'racing games', '🏎️'], ['a', 'action-adventures', '🧭'], ['f', 'fighting games', '🥊'], ['p', 'platformers', '🍄'], ['h', 'horror games', '👻'], ['i', 'indie games', '🌱'], ['g', 'strategy games', '♟️'], ['t', 'sports games', '⚽']].filter(k => best(k[0], 5).length === 5); if (!K.length) return 'too few'; const [k, w, e] = K[day % K.length], L = best(k, 5), mark = 'A different kind every day, from kaatia.com'; await put(need(W), bot, {mark, embeds: [{color: SEA, title: `${e} Today’s top five: ${w}`, description: top(L), thumbnail: cover(L[0]), footer: {text: mark}}], components: row(link('Pick your own winner', 'arenas#genre-' + k), link('Top rated games', 'games?sort=rating'))}) });
  await step('what people are playing', async () => {
    const own = new Map(); try { for (const r of await people('shelf', 'select=game,name&status=eq.playing&limit=5000')) own.set(r.game, {n: by.get(r.game)?.n || r.name, s: r.game, c: (own.get(r.game)?.c || 0) + 1}) } catch (e) { console.log('  KaaTia players skipped: ' + e.message) }
    const map = Object.entries(await get(FROM + 'data/steam.json')).filter(([a, s]) => by.has(s)), rank = new Map(games.map((g, i) => [g.s, i])), seen = new Map(), app = map.sort((a, b) => rank.get(a[1]) - rank.get(b[1])).slice(0, 60).concat(map.filter(([, s]) => ['counter-strike-2', 'dota-2', 'pubg-battlegrounds', 'apex-legends', 'rust', 'warframe', 'team-fortress-2', 'marvel-rivals', 'helldivers-2', 'path-of-exile-2', 'war-thunder', 'dead-by-daylight', 'arc-raiders', 'delta-force'].includes(s)));
    for (let i = 0; i < app.length; i += 8) await Promise.all(app.slice(i, i + 8).map(async ([a, s]) => { try { const n = (await get(`${process.env.STEAM_API || 'https://api.steampowered.com'}/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${+a}`)).response.player_count; if (n > (seen.get(s) || 0)) seen.set(s, n) } catch { /* no longer on Steam */ } }));
    const L = [...seen].sort((a, b) => b[1] - a[1]).slice(0, 8), K = [...own.values()].sort((a, b) => b.c - a.c).slice(0, 5); if (!L.length && !K.length) return 'no numbers today';
    await board({color: SKY, title: '🔥 What people are playing', ...(L[0] ? {thumbnail: cover(by.get(L[0][0]))} : {}), fields: [...(L.length ? [{name: 'On Steam right now', value: L.map(([s, n], i) => `${medal(i)} ${game(by.get(s))} ${n.toLocaleString('en')} players`).join('\n').slice(0, 1024)}] : []), ...(K.length ? [{name: 'On KaaTia', value: K.map(g => game(g)).join('\n').slice(0, 1024)}] : [])], footer: {text: 'Refreshed every day. Player numbers change by the minute.'}}, [link('Mark what you’re playing', 'profile#games')]);
  });
  const today = duel(day);
  await step('arenas', async () => {
    let lead = []; try { const V = new Map(); for (const r of await people('arena_counts', 'select=arena,pick,votes&limit=5000')) { const o = V.get(r.arena) || {all: 0, n: 0}; o.all += r.votes; if (r.votes > o.n) Object.assign(o, {n: r.votes, pick: r.pick}); V.set(r.arena, o) } lead = [...V].map(([id, o]) => { const a = byId.get(id), name = a ? a.items.find(i => slug(i) === o.pick) : by.get(o.pick)?.n; return name && {q: a?.q || (/^year-(\d+)$/.exec(id) ? 'Game of the year ' + id.slice(5) : ''), name, all: o.all} }).filter(x => x?.q).sort((a, b) => b.all - a.all).slice(0, 5) } catch (e) { console.log('  arena votes skipped: ' + e.message) }
    const r = dice(day + 99), more = [...arenas].sort(() => r() - .5).slice(0, 4);
    await board({color: GOLD, title: '👑 The arenas', fields: [{name: `Arena of the day: ${safe(today.a.q)}`, value: `${today.a.items.length} picks, one crown. Today’s duel is <#${C['this-or-that'] || C[W]}>.`}, ...(lead.length ? [{name: 'Who’s wearing the crown', value: lead.map(x => `👑 **${safe(x.name)}** is ${safe(x.q)}`).join('\n')}] : []), {name: 'Try one of these', value: more.map(a => `• ${safe(a.q)}`).join('\n')}], footer: stamp}, [link('Play today’s arena', 'arenas#' + today.a.id), link('All arenas', 'arenas'), link('Game of the year', 'arenas#years')]);
  });

  /* ---- one duel a day ---- */
  await step('duel', async () => {
    if ((await latest('this-or-that')).some(m => m.poll && NOW - Date.parse(m.timestamp) < 20 * 36e5)) return 'already running';
    await ask('POST', `/channels/${need('this-or-that')}/messages`, {content: `**${safe(today.a.q)}** <${SITE}arenas#${today.a.id}>`, allowed_mentions: {parse: []}, poll: {question: {text: cut(`${today.a.q}: this or that?`, 300)}, answers: [today.x, today.y].map((t, i) => ({poll_media: {text: cut(t, 55), emoji: {name: ['🟠', '🔵'][i]}}})), duration: 24, allow_multiselect: false}});
  });

  /* ---- the news: only stories that name a game we know, so films and gadgets stay out ---- */
  await step('news', async () => {
    if ((await latest('news-and-esports')).some(m => m.embeds?.[0]?.footer?.text?.startsWith('KaaTia briefing') && NOW - Date.parse(m.timestamp) < 20 * 36e5)) return 'already posted';
    const N = await get(FROM + 'data/now.json'), key = s => ' ' + slug(s).replace(/-/g, ' ') + ' ', known = games.slice(0, 1500).filter(g => g.n.length > 4 && !/^(control|prey|rust|limbo|journey|inside|celeste|destiny|worms|doom)$/i.test(g.n)).map(g => key(g.n)).concat(' gta 6 ', ' gta vi ', ' call of duty ', ' warzone ', ' pokemon ', ' zelda ', ' counter strike ', ' valorant ', ' fortnite ', ' minecraft ', ' league of legends ', ' cs2 ');
    const off = /\b(loadout|movie|film|season \d|episode|trailer reaction|laptops?|deals?|netflix|hbo|disney|lego sets?|merch)\b/i, S = [], src = new Set(); for (const n of N.news || []) { const k = key(n.t); if (NOW - n.d < 1.6 * DAY && !off.test(n.t) && !src.has(n.s) && /^https:/.test(n.u) && known.some(x => k.includes(x))) { src.add(n.s); S.push(n) } if (S.length === 4) break }
    const d = new Date(NOW), iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`, E = [...EVENTS].filter(e => e.b >= iso).sort((a, b) => a.a < b.a ? -1 : 1).slice(0, 3), out = games.filter(g => g.t && Math.floor(g.t / 86400) === day && (g.h > 5 || g.v > 5)).slice(0, 4); if (!S.length && !out.length) return 'nothing new';
    await ask('POST', `/channels/${need('news-and-esports')}/messages`, {allowed_mentions: {parse: []}, embeds: [{color: SKY, title: d.toLocaleDateString('en', {weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC'}), description: S.map(n => `**[${safe(n.t)}](${n.u.replace(/[()\s]/g, c => '%' + c.charCodeAt(0).toString(16))})**\n${safe(n.s)}`).join('\n\n').slice(0, 3500), fields: [...(out.length ? [{name: '🆕 Out today', value: out.map(game).join('\n')}] : []), ...(E.length ? [{name: '🏆 Next events', value: E.map(e => `**${safe(e.n)}** ${e.a <= iso ? 'is on now' : 'starts ' + at(Date.parse(e.a + 'T12:00Z') / 1000, 'D')}`).join('\n')}] : [])], footer: {text: 'KaaTia briefing. Headlines link to the original stories'}}], components: row(link('All news', 'news'), link('Live streams', 'news#streams'))});
  });

  /* ---- a new version of the site ---- */
  await step('announcement', async () => {
    const v = LOG[0], title = `KaaTia ${v.v}: ${v.t}`; if (NOW - Date.parse(v.d) > 5 * DAY || (await latest('announcements')).some(m => m.embeds?.some(e => e.title === title))) return 'nothing new';
    const part = (k, name) => v[k]?.length ? [{name, value: v[k].map(x => '• ' + safe(x).replace(/\\([()])/g, '$1')).join('\n').slice(0, 1024)}] : [];
    await ask('POST', `/channels/${need('announcements')}/messages`, {allowed_mentions: {parse: []}, embeds: [{color: GOLD, title, fields: [...part('new', '✨ New'), ...part('better', '👍 Better'), ...part('fixed', '🔧 Fixed')]}], components: row(link('See it on KaaTia', ''), link('Full changelog', 'changelog'))});
  });
  if (missed.length) { say('Some parts didn’t work today:\n- ' + missed.join('\n- ')); if (missed.length > 3) process.exitCode = 1 }
}
main().catch(e => { say('**Stopped.** ' + e.message); process.exitCode = 1 });
