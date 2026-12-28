import {Suspense, lazy, memo, useEffect, useLayoutEffect, useRef} from 'react';
import {useLocation, useNavigate, useNavigationType} from 'react-router';
import HEADS from './heads.json';
import {nameOf, onLinkClick, setPush} from './nav.js';
import {showSheets} from './style.js';
import Header from './components/Header.jsx'; import Footer from './components/Footer.jsx'; import CookieBar from './components/CookieBar.jsx';

/* covers.js is written every night by tools/build.mjs, so it is fetched when a page needs it instead of being built in */
let covers; const withCovers = page => () => (covers ??= new Promise(done => { const s = document.createElement('script'); s.src = '/covers.js'; s.onload = s.onerror = done; document.head.append(s) })).then(page);
const PAGES = {
  '': lazy(withCovers(() => import('./pages/Home.jsx'))), arenas: lazy(withCovers(() => import('./pages/Arenas.jsx'))), game: lazy(withCovers(() => import('./pages/Game.jsx'))), profile: lazy(withCovers(() => import('./pages/Profile.jsx'))),
  games: lazy(() => import('./pages/Games.jsx')), quiz: lazy(() => import('./pages/Quiz.jsx')), news: lazy(() => import('./pages/News.jsx')), community: lazy(() => import('./pages/Community.jsx')), feedback: lazy(() => import('./pages/Feedback.jsx')),
  changelog: lazy(() => import('./pages/Changelog.jsx')), terms: lazy(() => import('./pages/Terms.jsx')), privacy: lazy(() => import('./pages/Privacy.jsx')), credits: lazy(() => import('./pages/Credits.jsx')),
  admin: lazy(() => import('./pages/Admin.jsx')),
  login: lazy(() => import('./pages/Door.jsx')), signup: lazy(() => import('./pages/Door.jsx')), welcome: lazy(() => import('./pages/Door.jsx')), confirm: lazy(() => import('./pages/Door.jsx')), 404: lazy(() => import('./pages/Lost.jsx'))
};
/* runs before the page below it draws: its styles, its title, and a clean start */
function Frame({name}) {
  useLayoutEffect(() => {
    const h = HEADS[name || 'index'], b = document.body; b.dataset.page = h.page; showSheets(h.css); document.title = h.title; document.querySelector('meta[name=description]')?.setAttribute('content', /name="description" content="([^"]*)"/.exec(h.head)?.[1] || '');
    return () => { b.removeAttribute('style'); document.onkeydown = null; for (const e of [...b.children]) if (e.id !== 'root' && e.id !== 'notes' && e.tagName !== 'SCRIPT') e.remove() };
  }, [name]);
  return null;
}
/* a message the last page left for this one, such as "You're logged out" */
const said = () => { try { const t = sessionStorage.getItem('kaatia-say'); if (t && document.body.dataset.page !== 'profile') { sessionStorage.removeItem('kaatia-say'); setTimeout(() => window.toast(t), 400) } } catch {} };
/* a link to a section, and the way back to where you were */
const places = new Map();
function Landing({spot, back}) {
  useEffect(() => {
    said(); const id = decodeURIComponent(location.hash.slice(1)); let stop;
    if (back && places.has(spot)) { const y = places.get(spot), until = performance.now() + 2000; let on = true; const end = () => { on = false }; stop = end; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(k => addEventListener(k, end, {once: true, passive: true})); const f = () => { if (!on) return; scrollTo({top: y, behavior: 'instant'}); if (performance.now() < until && Math.abs(scrollY - y) > 2) requestAnimationFrame(f) }; f() }
    else if (id && document.getElementById(id)?.offsetParent) window.land(id); else scrollTo({top: 0, behavior: 'instant'});
    const save = () => places.set(spot, scrollY); addEventListener('scroll', save, {passive: true}); return () => { stop?.(); removeEventListener('scroll', save) };
  }, []);
  return null;
}
const Page = memo(function Page({name, spot, back}) { const P = PAGES[name]; return <><Frame name={name}/><P name={name}/><Footer/><Landing spot={spot} back={back}/></> });

export default function App() {
  const at = useLocation(), how = useNavigationType(), move = useNavigate(), was = useRef(null);
  let name = nameOf(at.pathname); if (!PAGES[name] || name === '404' || at.pathname.lastIndexOf('/') > 0) name = '404';
  /* a new visit starts on every navigation. Going back inside one page (a section, or a filter of the library) stays in it, as it always did */
  const w = was.current, stays = w && w.name === name && (w.key === at.key || how === 'POP' && (name === 'games' || w.search === at.search));
  const now = stays ? {...w, key: at.key, search: at.search} : {name, key: at.key, search: at.search, spot: at.key, back: how === 'POP' && !!w};
  useLayoutEffect(() => { was.current = now });
  useLayoutEffect(() => { history.scrollRestoration = 'manual'; setPush((url, replace) => move(url, {replace})); document.addEventListener('click', onLinkClick); return () => document.removeEventListener('click', onLinkClick) }, []);
  return <><Header/><Suspense><Page key={now.spot} name={now.name} spot={now.spot} back={now.back}/></Suspense><CookieBar/></>;
}
