/* The player card on the front page: an example for visitors, your own once you're logged in. */
{
const box = $('#card'), G = (s, n) => `<img data-cov="${s}" alt="${esc(n)}">`, CR = '<svg viewBox="0 0 24 18" fill="#ecca8a" aria-hidden="true"><path d="M1 4l6 4.500L12 1l5 7.500L23 4l-2.500 13h-17Z"/></svg>';
const fill = r => library().then(L => $$('[data-cov]', r).forEach(e => { const g = L.by.get(e.dataset.cov); g ? e.src = igdb(g.c) : e.remove(); e.removeAttribute('data-cov') })).catch(() => {});
const face = ({name, pic, sub, tag, stats, crowns, open = [], now, foot}) => `<div class="pc1">${avatar(name, pic)}<div><b>${esc(name)}</b><small>${sub}</small></div>${tag ? `<em>${tag}</em>` : ''}</div><dl>${stats.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>
  <h3>Crowned</h3><ul class="pc2">${crowns.map(c => `<li><span class="pic">${c.html}</span>${CR}<small>${esc(c.t)}</small></li>`).join('')}${open.map(a => `<li class="free"><button data-arena="${a.id}"><span class="pic">Pick</span><small>${esc(a.q)}</small></button></li>`).join('')}</ul>
  <h3>Playing now</h3>${now.length ? `<ul class="pc3">${now.map(g => `<li>${g.html}<span><b>${esc(g.n)}</b>${g.t ? `<small>${esc(g.t)}</small>` : ''}</span></li>`).join('')}</ul>` : '<p class="soft">Open any game and mark it as Playing.</p>'}<div class="row">${foot}</div>`;
const sample = () => face({name: 'YourName', sub: 'This could be you', tag: 'Example', stats: [['128', 'games'], ['1,940', 'hours on Steam'], ['36', 'reviews']],
  crowns: [['grand-theft-auto-vice-city', 'Best GTA'], ['elden-ring', 'Best of 2022'], ['red-dead-redemption-2', 'Best of 2018'], ['hades--1', 'Best indie']].map(([s, t]) => ({html: G(s, ''), t})),
  now: [['baldurs-gate-iii', 'Baldur’s Gate III', '86 hours on Steam'], ['counter-strike-2', 'Counter-Strike 2', '412 hours on Steam']].map(([s, n, t]) => ({html: G(s, ''), n, t})), foot: '<button class="btn main" data-join="up">Create my card</button><button class="btn" data-join="in">Log in</button>'});
let run = 0;
async function draw() {
  const me = ++run; await ACC.ready; const u = ACC.user; $('#you').classList.toggle('in', !!u && !u.device);
  if (!u || u.device) { if (me === run) { box.innerHTML = u ? sample().replace(/<button class="btn main" data-join.*$/, '<a class="btn main" href="profile">Open my space</a></div>') : sample(); fill(box) } return }
  const [shelf, reviews, champs, steam] = await Promise.all([ACC.shelf(), ACC.reviews({user: u.id, limit: 300}), ACC.champions(), ACC.steam().catch(() => null)]); if (me !== run) return; const go = $('#steam .btn'); if (steam && go.dataset.join) go.outerHTML = '<a class="btn main" href="profile#steam">See my Steam games</a>';
  const C = Object.entries(champs || {}).filter(([a, k]) => ARENA.byId[a]?.by[k]).reverse(), P = shelf.filter(g => g.status === 'playing');
  box.innerHTML = face({name: u.name, pic: u.pic, sub: 'Your player card', stats: [[shelf.length.toLocaleString(), shelf.length === 1 ? 'game' : 'games'], steam ? [STEAM.hours(steam.minutes), 'hours on Steam'] : [C.length, C.length === 1 ? 'champion' : 'champions'], [reviews.length, reviews.length === 1 ? 'review' : 'reviews']],
    crowns: C.slice(0, 4).map(([a, k]) => ({html: ARENA.art(ARENA.byId[a].by[k], 1), t: ARENA.byId[a].q})), open: ['gta', 'all-time', 'protagonists', 'genre-s', 'cod', 'consoles', 'villains', 'genre-r'].filter(i => ARENA.byId[i] && !champs?.[i]).slice(0, Math.max(0, 4 - C.length)).map(i => ARENA.byId[i]), now: P.slice(0, 2).map(g => ({html: `<img src="${igdb(g.cover)}" alt="">`, n: g.name})),
    foot: `<a class="btn main" href="profile">Open my profile</a>${steam ? '' : '<button class="btn" data-join="steam">Connect Steam</button>'}`});
}
$('#you').addEventListener('click', async e => { const b = e.target.closest('[data-join]'); if (!b) return; await ACC.ready; const k = b.dataset.join; if (k === 'steam' && ACC.user && !ACC.user.device) return STEAM.connect(b); if (ACC.user) return void (location.href = 'profile' + (k === 'steam' ? '#steam' : '')); ACC.login(k === 'in' ? 'in' : 'up') });
/* "Catch up in a minute": news, streams and events. All of it comes from data/now.json, refreshed every hour, and calendar.js. Nobody has to fill anything in */
const SVG = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, OUT = 'target="_blank" rel="noopener"';
const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 6e4)), [n, w] = m < 60 ? [m, 'minute'] : m < 1440 ? [Math.round(m / 60), 'hour'] : [Math.round(m / 1440), 'day']; return `${n} ${w}${n === 1 ? '' : 's'} ago` };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, many = v => v >= 1000 ? (v / 1000).toFixed(v < 1e4 ? 1 : 0).replace('.0', '') + 'K' : String(v);
async function today() {
  const N = await fetch('data/now.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).catch(() => ({})), t = iso(new Date()), day = s => new Date(s + 'T12:00');
  const news = [...(N.news || [])], lead = news.findIndex(n => n.i), pro = (N.pro || []).filter(s => !s.r), live = [...pro, ...(N.top || []).filter(s => !pro.some(p => p.l === s.l))].slice(0, 4), next = EVENTS.filter(e => e.b >= t).sort((a, b) => a.a < b.a ? -1 : 1).slice(0, 4);
  if (lead > 0) news.unshift(...news.splice(lead, 1));
  const V = [
    news.length > 2 && {n: 'Latest news', t: `${ago(news[0].d)[0].toUpperCase() + ago(news[0].d).slice(1)}`, i: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2Z"/><path d="M17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5"/>', h: () => `<a class="tl" href="${esc(news[0].u)}" ${OUT}>${news[0].i ? `<img src="${esc(news[0].i)}" alt="" loading="lazy">` : ''}<b>${esc(news[0].t)}</b><small>${esc(news[0].s)}, ${ago(news[0].d)}</small></a>${news.slice(1, 3).map(n => `<a class="tr" href="${esc(n.u)}" ${OUT}><span><b>${esc(n.t)}</b><small>${esc(n.s)}, ${ago(n.d)}</small></span></a>`).join('')}`},
    live.length && {n: 'Live now', t: `${live[0].n}, ${many(live[0].v)} watching`, i: '<circle cx="12" cy="12" r="2.5"/><path d="M7.500 7.500a6.400 6.400 0 0 0 0 9M16.500 7.500a6.400 6.400 0 0 1 0 9M4.500 4.500a10.600 10.600 0 0 0 0 15M19.500 4.500a10.600 10.600 0 0 1 0 15"/>', h: () => live.map(s => `<a class="tr" href="news#streams">${s.i ? `<img src="${esc(s.i)}?${N.at}" alt="" loading="lazy">` : ''}<span><b>${esc(s.n)}</b><small>${esc(s.gn || s.t)}</small></span><em>${many(s.v)} watching</em></a>`).join('')},
    next.length && {n: 'Next big events', t: next[0].n, i: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>', h: () => next.map(e => { const d = day(e.a), n = Math.round((d - day(t)) / 864e5); return `<a class="tr" href="news#events"><span class="td"><b>${d.getDate()}</b>${d.toLocaleDateString('en', {month: 'short'})}</span><span><b>${esc(e.n)}</b><small>${esc(e.g)}. ${esc(e.w)}</small></span><em>${n <= 0 ? 'On now' : n === 1 ? 'Tomorrow' : `In ${n} days`}</em></a>` }).join('')}
  ].filter(Boolean);
  const show = i => { $$('#today .kt button').forEach((b, n) => b.setAttribute('aria-pressed', n === i)); $('#kv').innerHTML = `<div class="tv">${V[i].h()}</div>`; $$('#kv img').forEach(e => { e.onerror = () => e.remove() }) };
  $('#today .kt').innerHTML = V.map(v => `<button>${SVG(v.i)}<span><b>${v.n}</b><small>${esc(v.t)}</small></span></button>`).join(''); $$('#today .kt button').forEach((b, i) => { b.onclick = () => show(i) }); if (V.length) show(0); else $('#today').remove();
}
today();
$('#flow .fs').innerHTML = STEAM.LOGO; $('#steam [data-join]').insertAdjacentHTML('afterbegin', STEAM.LOGO); fill($('.you2')); ACC.on(() => draw().catch(() => {})); draw().catch(() => { box.innerHTML = sample(); fill(box) });
}
