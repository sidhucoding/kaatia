import {Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import GameCard from '../components/GameCard.jsx';
const KEYS = ['q', 'genre', 'platform', 'theme', 'year', 'score', 'sort'], {slug, matchGames, isNew, library, cols, fillTo} = window;
const read = () => { const P = new URLSearchParams(location.search); return {...Object.fromEntries(KEYS.map(k => [k, P.get(k) || ''])), soon: P.get('show') === 'soon', fresh: P.get('show') === 'new', page: Math.max(1, +P.get('page') || 1) | 0} };
const link = (v, p) => { const u = new URLSearchParams(); for (const k of KEYS) if (v[k]) u.set(k, v[k]); if (v.soon) u.set('show', 'soon'); if (v.fresh) u.set('show', 'new'); if (p > 1) u.set('page', p); const s = u.toString(); return s ? '?' + s : location.pathname };
function pick(L, v) {
  const now = Date.now() / 1000, gi = L.genres.indexOf(v.genre), pi = L.platforms.indexOf(v.platform), ti = L.themes.indexOf(v.theme), dec = /^(\d{4})s$/.exec(v.year), ws = slug(v.q), M = ws && new Map(matchGames(L, v.q));
  const R = L.games.filter(g => (!ws || M.has(g)) && (gi < 0 || g.g.includes(gi)) && (pi < 0 || g.p.includes(pi)) && (ti < 0 || g.th.includes(ti)) && (!v.score || g.r >= +v.score && g.v > 4) && (!v.year || (dec ? g.y >= +dec[1] && g.y < +dec[1] + 10 : v.year === 'old' ? g.y && g.y < 1980 : g.y === +v.year)) && (!v.soon || g.t > now) && (!v.fresh || isNew(g, 10)) && (v.sort !== 'new' || v.soon || g.t && g.t <= now));
  const by = {rating: (a, b) => (b.v >= 25) - (a.v >= 25) || b.r - a.r || b.v - a.v, new: (a, b) => b.t - a.t, old: (a, b) => (a.t || 9e12) - (b.t || 9e12), az: (a, b) => a.n.localeCompare(b.n), za: (a, b) => b.n.localeCompare(a.n)}[v.sort];
  if (by) R.sort(by); else if (ws) R.sort((a, b) => M.get(b) - M.get(a)); else if (v.soon) R.sort((a, b) => b.h - a.h);
  return R;
}
const Field = ({name, id, v, set, children}) => <label className="f">{name}<select className="field" id={id} value={v ?? ''} onChange={e => set(e.target.value)}>{children}</select></label>;
const All = ({all, of}) => <><option value="">{all}</option>{of?.map(x => <option value={x} key={x}>{x}</option>)}</>;
export default function Games() {
  const [L, setL] = useState(null), [fail, setFail] = useState(''), [v, setV] = useState(read), [q, setQ] = useState(v.q), [more, setMore] = useState(false), [per, setPer] = useState(48), box = useRef(null), t = useRef(0);
  useEffect(() => { let on = true; library().then(d => on && setL(d)).catch(e => on && setFail(e.message)); const back = () => { const n = read(); setV(n); setQ(n.q) }; addEventListener('popstate', back); return () => { on = false; clearTimeout(t.current); removeEventListener('popstate', back) } }, []);
  useLayoutEffect(() => { setPer(fillTo(48, cols(box.current, 'shelf'))) }, []); /* a page always ends on a full row */
  const lists = useMemo(() => L && {genres: [...L.genres].sort(), platforms: L.platforms.slice(0, 60), themes: [...L.themes].sort(), years: [...new Set(L.games.map(g => g.y).filter(Boolean))].sort((a, b) => b - a)}, [L]);
  const R = useMemo(() => L && pick(L, v), [L, v]), n = R ? Math.max(1, Math.ceil(R.length / per)) : 1, page = Math.min(v.page, n);
  const change = (next, how = 'pushState') => { const x = {...v, page: 1, ...next}; setV(x); if (L) history[how](null, '', link(x, x.page)) };
  const type = s => { setQ(s); clearTimeout(t.current); t.current = setTimeout(() => setV(o => { const x = {...o, q: s, page: 1}; history.replaceState(null, '', link(x, 1)); return x }), 160) };
  const clear = () => { setQ(''); change({...Object.fromEntries(KEYS.map(k => [k, ''])), soon: false, fresh: false}) }, field = k => ({v: v[k], set: x => change({q, [k]: x})});
  const turn = p => ({href: link(v, p), 'data-p': p, onClick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); change({page: p}); scrollTo({top: 0}) }});
  const title = !L ? 'All games' : v.soon ? 'Coming soon' : v.fresh ? 'New releases' : v.genre && !v.q ? v.genre + ' games' : v.sort === 'rating' && !v.q ? 'Top rated games' : 'All games';
  const count = fail ? '' : !R ? 'Loading the library' : R.length ? `${R.length.toLocaleString()} ${R.length === 1 ? 'game' : 'games'}${v.fresh ? ' from the last 10 months' : ''}${n > 1 ? `, page ${page} of ${n}` : ''}` : 'No games found';
  const near = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, n])].filter(p => p >= 1 && p <= n);
  return <main className="wrap page" ref={box}>
    <div className="head"><h1 id="gt">{title}</h1><p className="soft" id="gn" role="status">{count}</p></div>
    <form className={'filters glass' + (more ? ' open' : '')} id="ff" onSubmit={e => e.preventDefault()}>
      <label className="f wide">Search<input className="field" id="fq" type="search" placeholder="Name of a game" autoComplete="off" value={q} onChange={e => type(e.target.value)}/></label>
      <Field name="Genre" id="fgenre" {...field('genre')}>{lists && <All all="All genres" of={lists.genres}/>}</Field>
      <Field name="Platform" id="fplat" {...field('platform')}>{lists && <All all="All platforms" of={lists.platforms}/>}</Field>
      <Field name="Theme" id="ftheme" {...field('theme')}>{lists && <All all="All themes" of={lists.themes}/>}</Field>
      <Field name="Released" id="fyear" {...field('year')}>{lists && <><option value="">Any year</option><optgroup label="Decades">{[2020, 2010, 2000, 1990, 1980].map(y => <option value={y + 's'} key={y}>{y + 's'}</option>)}<option value="old">Before 1980</option></optgroup><optgroup label="Years">{lists.years.map(y => <option key={y}>{y}</option>)}</optgroup></>}</Field>
      <Field name="Score" id="fscore" {...field('score')}><option value="">Any score</option>{[90, 80, 70, 60].map(s => <option value={s} key={s}>{s + ' and up'}</option>)}</Field>
      <Field name="Sort by" id="fsort" {...field('sort')}><option value="">Most popular</option><option value="rating">Highest rated</option><option value="new">Newest first</option><option value="old">Oldest first</option><option value="az">A to Z</option><option value="za">Z to A</option></Field>
      <button type="button" className="btn" id="fclear" onClick={clear}>Clear filters</button>
    </form>
    <button className="btn" id="ftoggle" aria-expanded={more} onClick={() => setMore(!more)}>{more ? 'Hide filters' : 'Filter and sort'}</button>
    <div className="shelf" id="list">{fail ? <div className="none glass"><p>{fail}</p></div> : R && (R.length ? R.slice((page - 1) * per, page * per).map(g => <GameCard g={g} key={g.s}/>) : <div className="none glass"><p>No game matches all of those filters. Remove one and try again.</p><button className="btn main" id="reset" onClick={clear}>Clear filters</button></div>)}</div>
    <Pages n={n} page={page} near={near} turn={turn}/>
  </main>;
}
function Pages({n, page, near, turn}) {
  return <nav className="pages" id="pages" aria-label="Pages">{n > 1 && <>{page > 1 && <a {...turn(page - 1)}>Previous</a>}{near.map((p, i) => <Fragment key={p}>{i > 0 && p - near[i - 1] > 1 && <span>…</span>}{p === page ? <span aria-current="page">{p}</span> : <a {...turn(p)} aria-label={'Page ' + p}>{p}</a>}</Fragment>)}{page < n && <a {...turn(page + 1)}>Next</a>}</>}</nav>;
}
