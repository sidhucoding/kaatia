/* Shared pieces from the original shell.js that are not part of the header or footer. */
{
const ICON = window.ICON = {
down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
seek: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>',
x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
burger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.500l2.900 6.100 6.600.900-4.800 4.600 1.200 6.600L12 17.500l-5.900 3.200 1.200-6.600L2.500 9.500l6.600-.900Z"/></svg>'};
/* the full name, for the header and footer. The app icon is icon.svg */
const LOGO = window.LOGO = '<svg viewBox="0 0 187.5 64" aria-hidden="true"><path d="M2.2 16.4L2.2 2.4L12.35 8.4L22.5 0.4L32.65 8.4L42.8 2.4L42.8 16.4ZM2 20H15V62H2ZM17.6 40.6L28.6 20H43L32 40.6L43.6 62H29.2Z" fill="#ecca8a"/><path d="M57.99 62.72Q52.68 62.72 49.74 60.34Q46.8 57.95 46.8 53.54Q46.8 48.8 49.86 46.46Q52.92 44.12 58.44 44.12H65.76Q65.46 41.75 64.35 40.4Q63.24 39.05 60.78 39.05Q59.07 39.05 57.81 39.83Q56.55 40.61 55.68 41.96L47.49 39.26Q48.54 37.07 50.3 35.25Q52.05 33.44 54.63 32.36Q57.21 31.28 60.66 31.28Q65.34 31.28 68.56 33.02Q71.79 34.76 73.43 37.9Q75.06 41.03 75.03 45.26L74.94 62H66.18L66.06 58.94Q64.83 60.8 62.79 61.76Q60.75 62.72 57.99 62.72ZM60.06 55.64Q61.77 55.64 63.09 54.92Q64.41 54.2 65.16 52.97Q65.91 51.74 65.91 50.3V50.15H61.95Q58.95 50.15 57.63 50.97Q56.31 51.8 56.31 53.3Q56.31 54.41 57.3 55.02Q58.29 55.64 60.06 55.64ZM89.42 62.72Q84.11 62.72 81.17 60.34Q78.23 57.95 78.23 53.54Q78.23 48.8 81.29 46.46Q84.35 44.12 89.87 44.12H97.19Q96.89 41.75 95.78 40.4Q94.67 39.05 92.21 39.05Q90.5 39.05 89.24 39.83Q87.98 40.61 87.11 41.96L78.92 39.26Q79.97 37.07 81.73 35.25Q83.48 33.44 86.06 32.36Q88.64 31.28 92.09 31.28Q96.77 31.28 100 33.02Q103.22 34.76 104.86 37.9Q106.49 41.03 106.46 45.26L106.37 62H97.61L97.49 58.94Q96.26 60.8 94.22 61.76Q92.18 62.72 89.42 62.72ZM91.49 55.64Q93.2 55.64 94.52 54.92Q95.84 54.2 96.59 52.97Q97.34 51.74 97.34 50.3V50.15H93.38Q90.38 50.15 89.06 50.97Q87.74 51.8 87.74 53.3Q87.74 54.41 88.73 55.02Q89.72 55.64 91.49 55.64ZM119.7 62V28.86H107.46V20H141.54V28.86H129.35V62ZM144.13 62V32H153.49V62ZM148.82 28.14Q146.71 28.14 145.13 26.55Q143.54 24.97 143.54 22.86Q143.54 20.68 145.13 19.13Q146.71 17.58 148.82 17.58Q150.99 17.58 152.55 19.13Q154.1 20.68 154.1 22.86Q154.1 24.97 152.55 26.55Q150.99 28.14 148.82 28.14ZM168.49 62.72Q163.18 62.72 160.24 60.34Q157.3 57.95 157.3 53.54Q157.3 48.8 160.36 46.46Q163.42 44.12 168.94 44.12H176.26Q175.96 41.75 174.85 40.4Q173.74 39.05 171.28 39.05Q169.57 39.05 168.31 39.83Q167.05 40.61 166.18 41.96L157.99 39.26Q159.04 37.07 160.8 35.25Q162.55 33.44 165.13 32.36Q167.71 31.28 171.16 31.28Q175.84 31.28 179.07 33.02Q182.29 34.76 183.93 37.9Q185.56 41.03 185.53 45.26L185.44 62H176.68L176.56 58.94Q175.33 60.8 173.29 61.76Q171.25 62.72 168.49 62.72ZM170.56 55.64Q172.27 55.64 173.59 54.92Q174.91 54.2 175.66 52.97Q176.41 51.74 176.41 50.3V50.15H172.45Q169.45 50.15 168.13 50.97Q166.81 51.8 166.81 53.3Q166.81 54.41 167.8 55.02Q168.79 55.64 170.56 55.64Z" fill="#f7eddd"/></svg>';
/* grids end on a full row: how many columns a grid has right now, and the next count that fills its rows */
window.cols = (box, cls) => { const e = document.createElement('div'); e.className = cls; box.append(e); const t = getComputedStyle(e).gridTemplateColumns; e.remove(); return !t || /repeat|none/.test(t) ? 4 : t.split(' ').length };
window.fillTo = (n, c) => Math.ceil(n / c) * c;
window.whole = (n, c) => n > c ? n - n % c : n;
window.onCols = (box, cls, f) => { let c = 0; new ResizeObserver(() => { if (!box.clientWidth) return; const n = cols(box, cls); if (c && n !== c) f(); c = n }).observe(box) };

/* go to a section and stay on it while pictures and lists above it are still filling in, unless the visitor takes over */
let landing = 0;
window.land = id => {
  const me = ++landing; if (!id) return; const until = performance.now() + 2500, stop = () => { landing++; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => removeEventListener(k, stop)) };
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => addEventListener(k, stop, {passive: true}));
  const f = () => { if (me !== landing) return; const e = document.getElementById(id); if (e && e.offsetParent) e.scrollIntoView({behavior: 'instant', block: 'start'}); if (performance.now() < until) requestAnimationFrame(f); else stop() }; f();
};

/* the library, fetched once and only when something needs it */
let libP; window.library = () => libP ??= fetch('data/library.json').then(r => { if (!r.ok) throw 0; return r.json() }).then(d => {
  d.games = d.games.map(([s, n, t, c, r, v, g, p, th, h]) => ({s, n, t, c, r, v, g, p, th, h, y: t ? new Date(t * 1000).getUTCFullYear() : 0, k: slug(n).replace(/-/g, ' ')})); d.by = new Map(d.games.map(g => [g.s, g])); return d }).catch(e => { libP = null; throw new Error('The game library didn’t load. Check your connection and reload the page.') });
/* new releases: out already, and no longer ago than this many months */
window.isNew = (g, months) => { const d = new Date; d.setMonth(d.getMonth() - months); return g.t > 0 && g.t <= Date.now() / 1000 && g.t >= d / 1000 };
window.findGames = (d, q, n = 8) => matchGames(d, q).slice(0, n).map(x => x[0]);
window.hitRow = (g, tag = 'a') => `<${tag} class="hit" ${tag === 'a' ? `href="${gameUrl(g.s)}"` : `type="button" data-pick-game="${g.s}"`}><img src="${igdb(g.c, 'cover_small')}" alt="" loading="lazy"><span><b>${esc(g.n)}</b><small>${g.y || 'No date yet'}</small></span></${tag}>`;
window.score = r => r ? `<span class="sc" title="IGDB score out of 100">${ICON.star}${r}</span>` : '';
window.gameCard = g => `<a class="gc" href="${gameUrl(g.s)}"><span class="pic"><img src="${igdb(g.c)}" alt="${esc(g.n)} cover" loading="lazy" width="264" height="352"></span><span><b>${esc(g.n)}</b><span class="by"><span>${g.y || 'No date yet'}</span>${score(g.r)}</span></span></a>`;
window.toast = t => { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 3600) };
/* one dialog reused for every form; returns it once it is open */
window.sheet = (title, body, width) => { let d = $('#sheet'); if (!d) { d = document.createElement('dialog'); d.id = 'sheet'; document.body.append(d) } if (d.open) d.close(); d.style.setProperty('--dw', width || '640px'); d.innerHTML = `<div class="sheet"><div class="bd"><div class="hd"><h2>${esc(title)}</h2><button class="x" data-close aria-label="Close">${ICON.x}</button></div>${body}</div></div>`; d.showModal(); return d };
/* rows that run off the side have no scroll bar: grab them with the mouse, or swipe on a touch screen */
{
const ROWS = '.strip,.yrs,.tabs,.shots,.brk,.jump'; let g = null, slid = false, glide = 0;
const edge = r => { const max = r.scrollWidth - r.clientWidth, w = r.matches('.strip') ? Math.round(Math.min(120, r.clientWidth * .2)) + 'px' : '44px'; r.style.setProperty('--fl', r.scrollLeft > 4 ? w : '0px'); r.style.setProperty('--fr', r.scrollLeft < max - 4 ? w : '0px'); r.classList.toggle('slides', max > 4) };
window.edges = () => $$(ROWS).forEach(edge);
document.addEventListener('scroll', e => { if (e.target.matches?.(ROWS)) edge(e.target) }, true); addEventListener('resize', edges); addEventListener('load', edges);
new MutationObserver(() => { clearTimeout(edges.t); edges.t = setTimeout(edges, 60) }).observe(document.body, {childList: true, subtree: true});
document.addEventListener('pointerdown', e => { slid = false; cancelAnimationFrame(glide); if (e.pointerType !== 'mouse' || e.button) return; const r = e.target.closest?.(ROWS); if (r && r.scrollWidth > r.clientWidth + 4) g = {r, x: e.clientX, s: r.scrollLeft, lx: e.clientX, t: e.timeStamp, v: 0} });
addEventListener('pointermove', e => { if (!g) return; const dx = e.clientX - g.x; if (!slid && Math.abs(dx) > 6) { slid = true; g.r.classList.add('grab') } if (!slid) return; g.r.scrollLeft = g.s - dx; g.v = g.v * .6 - (e.clientX - g.lx) / Math.max(1, e.timeStamp - g.t) * .4; g.lx = e.clientX; g.t = e.timeStamp });
const drop = e => { if (!g) return; const {r, t} = g; let v = slid && e.timeStamp - t < 90 ? Math.max(-2.6, Math.min(2.6, g.v)) : 0, last = performance.now(); g = null; const f = n => { const dt = Math.min(40, n - last); last = n; r.scrollLeft += v * dt; v *= Math.exp(-dt * .0042); if (Math.abs(v) > .03) glide = requestAnimationFrame(f); else r.classList.remove('grab') }; if (Math.abs(v) > .03) glide = requestAnimationFrame(f); else r.classList.remove('grab') };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
document.addEventListener('dragstart', e => { if (e.target.closest?.(ROWS)) e.preventDefault() });
document.addEventListener('click', e => { if (slid) { slid = false; if (e.target.closest?.(ROWS)) { e.preventDefault(); e.stopPropagation() } } }, true);
}
/* a picture that fails to load gives way to whatever is behind it */
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.style.visibility = 'hidden' }, true);
}
