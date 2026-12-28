/* The cookie choice, shared by the React box (components/CookieBar.jsx) and the players inside the game pages. */
const KEY = 'kaatia-cookies', get = (s, k) => { try { return s.getItem(k) } catch { return null } }, put = (s, k, v) => { try { s.setItem(k, v) } catch {} };
const {esc} = window, bus = new Set(); let open = null;
const frame = (src, title, extra) => `<iframe src="${esc(src)}" title="${esc(title)}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen ${extra}></iframe>`;
const set = o => { open = o; bus.forEach(f => f()) };
export const COOKIES = window.COOKIES = {
  get choice() { return get(localStorage, KEY) }, get ok() { return COOKIES.choice === 'yes' }, get state() { return open }, on(f) { bus.add(f); return () => bus.delete(f) },
  set(v) { put(localStorage, KEY, v) }, open(back = null) { set({back, now: COOKIES.choice, n: Date.now()}) }, close() { set(null) }, later() { put(sessionStorage, KEY, 'later') },
  player: (src, title, extra = '') => COOKIES.ok ? frame(src, title, extra) : `<div class="ckask" data-src="${esc(src)}" data-title="${esc(title)}" data-extra="${esc(extra)}"><p>This video comes from ${/twitch/.test(src) ? 'Twitch' : 'YouTube'}, which may use cookies.</p><button class="btn main" data-ckplay>Allow cookies and play</button></div>`
};
document.addEventListener('click', e => { const p = e.target.closest('[data-ckplay]'); if (!p) return; const a = p.parentElement, d = a.dataset; COOKIES.set('yes'); COOKIES.close(); a.outerHTML = frame(d.src, d.title, d.extra) });
if (!COOKIES.choice && get(sessionStorage, KEY) !== 'later') open = {back: null, now: null, n: 0};
