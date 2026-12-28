/* Moving between pages without loading the site again. The game logic uses NAV.href = ... where it once used location.href. */
import {useSyncExternalStore} from 'react';
import HEADS from './heads.json';
const PAGES = ['', 'arenas', 'games', 'game', 'news', 'community', 'profile', 'quiz', 'feedback', 'changelog', 'terms', 'privacy', 'credits', 'admin'], DOORS = ['login', 'signup', 'welcome', 'confirm'];
export const nameOf = path => path.split('/').pop().replace(/\.html$/, '').replace(/^index$/, '');
/* the account code looks at which page this is as soon as it starts, before React has drawn anything */
document.body.dataset.page = (HEADS[nameOf(location.pathname) || 'index'] || HEADS[404]).page;
let push = null; export const setPush = f => { push = f };
export function go(url, replace = false) {
  const u = new URL(url, location.href), to = nameOf(u.pathname);
  /* logging in and out always starts from a clean page, and so does any other site */
  if (!push || window.ACC?.leaving || window.ACC?.cloud && window.ACC.user && !window.ACC.user.named || /* no username yet: it is asked for first */ u.origin !== location.origin || !PAGES.includes(to) || DOORS.includes(nameOf(location.pathname))) return location[replace ? 'replace' : 'assign'](u.href);
  const same = u.pathname === location.pathname && u.search === location.search;
  if (same && u.hash && u.hash !== location.hash) { if (replace) { history.replaceState(null, '', u.href); dispatchEvent(new HashChangeEvent('hashchange')) } else location.hash = u.hash; return }
  push('/' + to + u.search + u.hash, replace);
}
window.NAV = {set href(v) { go(v) }, replace: v => go(v, true)};
export function onLinkClick(e) {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = e.target.closest?.('a[href]'); if (!a || a.target && a.target !== '_self' || a.hasAttribute('download') || a.origin !== location.origin || a.getAttribute('href').startsWith('#')) return;
  const to = nameOf(a.pathname); if (!PAGES.includes(to) || a.pathname.includes('/data/')) return;
  e.preventDefault(); go(a.href);
}
/* the address as it is now, also when a page changes it by itself (filters, tabs) */
for (const k of ['pushState', 'replaceState']) { const f = history[k]; history[k] = function (...a) { f.apply(this, a); queueMicrotask(() => dispatchEvent(new Event('kaatia:address'))) } }
const subscribe = f => { const E = ['kaatia:address', 'popstate', 'hashchange']; E.forEach(k => addEventListener(k, f)); return () => E.forEach(k => removeEventListener(k, f)) };
export const useAddress = () => useSyncExternalStore(subscribe, () => location.pathname + location.search + location.hash);
