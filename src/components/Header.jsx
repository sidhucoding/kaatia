import {memo, useEffect, useRef, useState} from 'react';
import {go, nameOf, useAddress} from '../nav.js';
import Svg from './Svg.jsx';
const I = window.ICON, HOVER = matchMedia('(hover:hover) and (pointer:fine) and (min-width:1081px)');
const GENRES = ['Shooter', 'Role-playing', 'Adventure', 'Racing', 'Fighting', 'Sport', 'Platform', 'Strategy', 'Indie', 'Simulator'], NAMES = {Sport: 'Sports', Platform: 'Platformers'};
const MENUS = [
  {name: 'Browse', cls: 'menu two2', cols: [[['Sorted by', [['Top rated', 'games?sort=rating'], ['New releases', 'games?sort=new&show=new'], ['Coming soon', 'games?show=soon'], ['Classics first', 'games?sort=old']]], ['Platforms', [['PC', 'PC'], ['PS5', 'PlayStation 5'], ['Xbox Series X|S', 'Xbox Series X|S'], ['Switch 2', 'Switch 2']].map(([v, n]) => [n, 'games?platform=' + encodeURIComponent(v)])]], ['Genres', GENRES.map(g => [NAMES[g] || g, 'games?genre=' + encodeURIComponent(g)])]]},
  {name: 'Arenas', cls: 'menu', cols: [['Play', [['All arenas', 'arenas#all'], ['Game of the year', 'arenas#years'], ['Game quiz', 'arenas#quiz']]], ['Types of arena', [['Franchises', 'arenas#franchises'], ['Genres', 'arenas#genres'], ['Heroes and villains', 'arenas#characters'], ['Maps, guns and gear', 'arenas#gear'], ['All time', 'arenas#all-time']]], ['Yours', [['My champions', 'arenas#champions']]]]},
  {name: 'News and esports', cls: 'menu', cols: [['Read and watch', [['Latest news', 'news#news'], ['Live streams', 'news#streams']]], ['Esports', [['Schedules and results', 'news#coming-up'], ['World events', 'news#events']]], ['People', [['Famous players', 'news#players']]]]}
];
/* which part of the menu matches what is on screen, and the exact link inside it */
const sorted = s => { const p = new URLSearchParams(s); p.delete('page'); p.delete('v'); p.sort(); return p.toString() };
function lit() {
  const page = nameOf(location.pathname), q = new URLSearchParams(location.search), h = location.hash.slice(1);
  if (page === 'community') return {top: 'Community'};
  if (page === 'games') return ['sort', 'genre', 'platform', 'theme', 'year', 'score', 'show'].some(k => q.get(k)) ? {top: 'Browse', link: u => sorted(u.search) === sorted(location.search)} : {top: 'games'};
  if (page === 'news') return {top: 'News and esports', link: u => u.hash.slice(1) === (h || 'news')};
  if (page === 'arenas' || page === 'quiz' || !page && /^(play|won)$/.test(h)) return {top: 'Arenas', link: u => u.hash.slice(1) === (page === 'quiz' ? 'quiz' : h || (page === 'arenas' ? 'all' : ''))};
  return {};
}
function Menu({m, on, open, set}) {
  const t = useRef(0), links = m.cols.flatMap(c => Array.isArray(c[0]) ? c : [c]).flatMap(c => c[1]), here = on.top === m.name && links.find(([, u]) => on.link(new URL(u, location.href)))?.[1];
  const over = e => { if (!HOVER.matches || e.pointerType !== 'mouse') return; clearTimeout(t.current); set(m.name) }, out = e => { if (!HOVER.matches || e.pointerType !== 'mouse') return; clearTimeout(t.current); t.current = setTimeout(() => set(o => o === m.name ? null : o), 180) };
  const group = ([title, L]) => <section key={title}><strong>{title}</strong>{L.map(([n, u]) => <a href={u} key={u} aria-current={here === u ? 'page' : undefined}>{n}</a>)}</section>;
  return <div onPointerEnter={over} onPointerLeave={out}>
    <button aria-expanded={open} data-menu="" aria-current={on.top === m.name ? 'true' : undefined} onClick={e => set(HOVER.matches && e.detail ? m.name : o => o === m.name ? null : m.name)}>{m.name} <Svg of={I.down}/></button>
    <div className={m.cls} hidden={!open}>{m.cols.map((c, i) => Array.isArray(c[0]) ? <div key={i}>{c.map(group)}</div> : group(c))}</div>
  </div>;
}
function Hit({g}) { return <a className="hit" href={window.gameUrl(g.s)}><img src={window.igdb(g.c, 'cover_small')} alt="" loading="lazy"/><span><b>{g.n}</b><small>{g.y || 'No date yet'}</small></span></a> }
/* the search box is an icon until it is needed: a mouse opens it by pointing, a tap or the keyboard by pressing */
function Search({open, setOpen}) {
  const [q, setQ] = useState(''), [hits, setHits] = useState(null), box = useRef(null), input = useRef(null), t = useRef(0), typing = useRef(0), pinned = useRef(false), all = 'games?q=' + encodeURIComponent(q.trim());
  const show = on => { setOpen(on); if (!on) { pinned.current = false; setHits(null); if (document.activeElement === input.current) input.current.blur() } };
  const seek = async v => { v = v.trim(); if (!v) return setHits(null); try { const L = window.findGames(await window.library(), v); if (input.current?.value.trim() === v) setHits({L}) } catch (e) { setHits({fail: e.message}) } };
  useEffect(() => { const f = e => { if (!box.current.contains(e.target)) show(false) }, k = e => { if (e.key !== 'Escape') return; if (box.current.contains(document.activeElement)) box.current.querySelector('#seekb').focus(); show(false) }; document.addEventListener('click', f); addEventListener('keydown', k); return () => { document.removeEventListener('click', f); removeEventListener('keydown', k) } }, []);
  return <div className={'seek' + (open ? ' open' : '')} id="seekw" role="search" ref={box}
    onPointerEnter={e => { if (e.pointerType !== 'mouse') return; clearTimeout(t.current); t.current = setTimeout(() => { show(true); if (document.activeElement === document.body) input.current.focus({preventScroll: true}) }, 60) }}
    onPointerLeave={e => { if (e.pointerType !== 'mouse') return; clearTimeout(t.current); t.current = setTimeout(() => { if (!pinned.current && !input.current.value) show(false) }, 320) }}
    onPointerDown={e => { if (e.target === input.current) pinned.current = true }} onBlur={e => { if (e.relatedTarget && !box.current.contains(e.relatedTarget)) show(false) }}>
    <button id="seekb" aria-label="Search games" aria-expanded={open} aria-controls="seek" onClick={() => { if (open && q.trim()) return go(all); show(true); pinned.current = true; input.current.focus() }}><Svg of={I.seek}/></button>
    <input id="seek" ref={input} type="search" placeholder="Search games" autoComplete="off" enterKeyHint="search" aria-label="Search games" tabIndex={open ? 0 : -1} value={q}
      onChange={e => { const v = e.target.value; setQ(v); clearTimeout(typing.current); typing.current = setTimeout(() => seek(v), 120) }} onFocus={() => { setOpen(true); window.library().catch(() => {}); if (q) seek(q) }}
      onKeyDown={e => { if (e.key === 'Enter' && q.trim()) go(all); if (e.key === 'ArrowDown') { e.preventDefault(); box.current.querySelector('#hits a')?.focus() } }}/>
    <button className="seekx" id="seekx" aria-label="Close search" onClick={() => { setQ(''); show(false); box.current.querySelector('#seekb').focus() }}><Svg of={I.x}/></button>
    <div className="hits" id="hits" hidden={!hits}>{hits?.fail ? <p className="hit">{hits.fail}</p> : hits && <>{hits.L.map(g => <Hit g={g} key={g.s}/>)}<a className="hit" href={'games?q=' + encodeURIComponent(q.trim())}><b>{hits.L.length ? 'See all results' : 'Nothing found. Search the full library'}</b></a></>}</div>
  </div>;
}
/* filled in by engine/account.js: who is logged in */
const Who = memo(() => <span id="who"/>), WhoNav = memo(() => <section className="navwho" id="navwho" hidden/>);
export default function Header() {
  useAddress(); const on = lit(), [menu, setMenu] = useState(null), [nav, setNav] = useState(false), [seek, setSeek] = useState(false), [down, setDown] = useState(scrollY > 12), path = location.pathname + location.search;
  useEffect(() => {
    const s = () => setDown(scrollY > 12), k = e => { if (e.key === 'Escape') { setMenu(null); setNav(false) } };
    const c = e => { if (!e.target.closest('[data-menu]')) setMenu(null); if (!e.target.closest('#burger') && (!e.target.closest('#nav') || e.target.closest('#nav a'))) setNav(false); if (e.target.closest('[data-close]')) e.target.closest('dialog').close(); else if (e.target.tagName === 'DIALOG') e.target.close() };
    s(); addEventListener('scroll', s, {passive: true}); addEventListener('keydown', k); document.addEventListener('click', c); return () => { removeEventListener('scroll', s); removeEventListener('keydown', k); document.removeEventListener('click', c) };
  }, []);
  useEffect(() => { window.drawWho() }, []);
  useEffect(() => { setMenu(null); setNav(false); setSeek(false) }, [path]);
  return <><div className="back" aria-hidden="true"><i/></div>
    <header className={'top' + (down ? ' down' : '')}><div className="wrap"><div className="bar glass">
      <a className="brand" href="./" aria-label="KaaTia home"><Svg of={window.LOGO}/></a>
      <nav className={'nav' + (nav ? ' open' : '')} id="nav" aria-label="Main"><WhoNav/>
        <a href="games" aria-current={on.top === 'games' ? 'page' : undefined}>All games</a>
        {MENUS.map(m => <Menu key={m.name} m={m} on={on} open={menu === m.name} set={setMenu}/>)}
        <a href="community" aria-current={on.top === 'Community' ? 'page' : undefined}>Community</a>
      </nav>
      <Search open={seek} setOpen={v => { setSeek(v); if (v) setNav(false) }}/>
      <Who/>
      <button className="burger" id="burger" aria-expanded={nav} aria-controls="nav" aria-label="Menu" onClick={() => setNav(n => !n)}><Svg of={I.burger}/></button>
    </div></div></header></>;
}
