/* The cookie choice. KaaTia sets no cookies of its own; only the Twitch and YouTube players do, so they wait for a yes.
   Kept in this browser as kaatia-cookies: yes or no. Closing the box leaves the players off and asks again next visit. */
{
const KEY = 'kaatia-cookies', get = (s, k) => { try { return s.getItem(k) } catch { return null } }, put = (s, k, v) => { try { s.setItem(k, v) } catch {} };
const C = window.COOKIES = {
  get choice() { return get(localStorage, KEY) },
  get ok() { return C.choice === 'yes' },
  set(v) { put(localStorage, KEY, v) },
  /* a video player, or the question first when cookies aren't allowed */
  player: (src, title, extra = '') => C.ok ? frame(src, title, extra) : `<div class="ckask" data-src="${esc(src)}" data-title="${esc(title)}" data-extra="${esc(extra)}"><p>This video comes from ${/twitch/.test(src) ? 'Twitch' : 'YouTube'}, which may use cookies.</p><button class="btn main" data-ckplay>Allow cookies and play</button></div>`,
  open(back) {
    $('.ckbar')?.remove(); const now = C.choice, b = document.createElement('section'); b.className = 'ckbar'; b.setAttribute('aria-label', 'Cookies'); b.tabIndex = -1;
    b.innerHTML = `<div><h2>Cookies on KaaTia</h2><p>KaaTia has no tracking cookies. Twitch and YouTube may use their own when you play a video here. <a href="privacy#cookies">Read more</a></p>${now ? `<p class="soft">Right now they’re ${now === 'yes' ? 'allowed' : 'not allowed'}.</p>` : ''}</div><div class="row"><button class="btn" data-ck="no">Deny</button><button class="btn main" data-ck="yes">Allow</button></div><button class="x" data-ck="" aria-label="Close without choosing">${ICON.x}</button>`;
    b.onclick = e => { const t = e.target.closest('[data-ck]'); if (!t) return; const v = t.dataset.ck; if (v) { C.set(v); toast(v === 'yes' ? 'Cookies are allowed.' : 'Cookies are off. Everything else works as usual.') } else put(sessionStorage, KEY, 'later'); b.remove(); room(); back?.focus() };
    document.body.append(b); room(); if (back) b.focus();
  }
};
const frame = (src, title, extra) => `<iframe src="${esc(src)}" title="${esc(title)}" allow="autoplay; fullscreen; encrypted-media" allowfullscreen ${extra}></iframe>`;
/* messages and the end of the page stay clear of the box */
const room = () => document.documentElement.style.setProperty('--ck', ($('.ckbar') ? $('.ckbar').offsetHeight + 16 : 0) + 'px');
addEventListener('resize', room);
document.addEventListener('click', e => {
  const f = e.target.closest('[data-cookies]'), p = e.target.closest('[data-ckplay]');
  if (f) C.open(f);
  if (p) { const a = p.parentElement, d = a.dataset; C.set('yes'); $('.ckbar')?.remove(); room(); a.outerHTML = frame(d.src, d.title, d.extra) }
});
if (!C.choice && get(sessionStorage, KEY) !== 'later') C.open();
}
