import {useEffect, useRef, useState} from 'react';
import '../engine/calendar.js';
import {Tabs, useCols} from '../components/bits.jsx';
/* The News and esports page. Headlines, streams and schedules come from data/now.json, refreshed every hour. Tournaments and players come from engine/calendar.js. */
const {slug, igdb, gameUrl, whole, fillTo} = window, DAY = 864e5, OUT = {target: '_blank', rel: 'noopener'};
const num = v => v >= 1000 ? (v / 1000).toFixed(v < 1e4 ? 1 : 0).replace('.0', '') + 'K' : String(v), some = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 6e4)); return m < 2 ? 'just now' : m < 60 ? some(m, 'minute') + ' ago' : m < 1440 ? some(Math.round(m / 60), 'hour') + ' ago' : some(Math.round(m / 1440), 'day') + ' ago' };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, day = s => new Date(s + 'T12:00'), mon = (d, o = 'short') => d.toLocaleDateString('en', {month: o});
const KINDS = {'': 'Everything', esports: 'Esports', pc: 'PC', playstation: 'PlayStation', xbox: 'Xbox', nintendo: 'Nintendo'}, None = ({children}) => <div className="none glass"><p>{children}</p></div>, More = ({children, ...p}) => <div className="morec"><button className="btn main" {...p}>{children}</button></div>;
const watch = s => window.sheet(s.n, `<div class="view">${COOKIES.player(`https://player.twitch.tv/?channel=${encodeURIComponent(s.l)}&parent=${encodeURIComponent(location.hostname || 'localhost')}`, s.n + ' on Twitch')}</div><div class="row"><a class="btn main" href="https://www.twitch.tv/${encodeURIComponent(s.l)}" target="_blank" rel="noopener">Open on Twitch</a>${s.g ? `<a class="btn" href="${gameUrl(s.g)}">About ${esc(s.gn)}</a>` : ''}</div>`, '1100px').addEventListener('close', e => e.target.replaceChildren(), {once: true});

function Headlines({D}) {
  const [kind, setKind] = useState(''), [shown, setShown] = useState(13), box = useRef(null), c = useCols(box, 'nl') || 4, focus = useRef(-1);
  useEffect(() => { if (focus.current >= 0) box.current.querySelectorAll('.ns')[focus.current]?.focus({preventScroll: true}); focus.current = -1 });
  let L = (D.news || []).filter(n => !kind || n.k === kind); const have = new Set((D.news || []).map(n => n.k)), K = Object.fromEntries(Object.entries(KINDS).filter(([k]) => !k || have.has(k)));
  /* the first story is big, so give that place to one with a picture */
  const p = L.findIndex(n => n.i); if (p > 0) L = [L[p], ...L.slice(0, p), ...L.slice(p + 1)];
  const lead = c > 1 ? 3 : 0, max = whole(L.length + lead, c) - lead, N = Math.min(fillTo(shown + 3, c) - lead, max); /* the big first story takes four places */
  return <section id="news" ref={box} hidden={!D.at}><div className="head"><h1>Latest news</h1>{D.at && <p className="soft">{`Updated ${ago(D.at)}`}</p>}</div><Tabs tabs={K} value={kind} pick={k => { setKind(k); setShown(13) }}/>
    {L.length ? <><div className="nl">{L.slice(0, N).map(n => <a className={'ns' + (n.i ? '' : ' np')} href={n.u} {...OUT} key={n.u}>{n.i && <span className="im"><img src={n.i} alt="" loading="lazy"/></span>}<span className="tx"><b>{n.t}</b><small>{`${n.s}, ${ago(n.d)}`}</small></span></a>)}</div>{max > N && <More data-more="" onClick={() => { focus.current = N; setShown(shown + 12) }}>Show more stories</More>}</> : <None>No headlines right now. They refresh every hour.</None>}</section>;
}
const Stream = ({s, at}) => <div className="tvc"><button data-watch={s.l} onClick={() => watch(s)}><span className="im">{s.i && <img src={`${s.i}?${at}`} alt="" loading="lazy"/>}<em className={s.r ? 're' : undefined}>{`${s.r ? 'Rerun, ' : ''}${num(s.v)} watching`}</em></span><span className="tx"><b>{s.n}</b><span>{s.t}</span></span></button>{s.g ? <a href={gameUrl(s.g)}>{s.gn}</a> : <small>{s.gn || ''}</small>}</div>;
function Streams({D}) {
  const [tv, setTv] = useState(''), box = useRef(null), c = useCols(box, 'tvg') || 4, pro = D.pro || [], top = D.top || [], v = tv || (pro.some(s => !s.r) ? 'pro' : 'top'), L = v === 'pro' ? pro : top;
  return <section id="streams" ref={box} hidden={!D.at}><h2>Live streams</h2><p className="lead">{`On Twitch as of ${ago(D.at)}. Press one to watch it here.`}</p><Tabs tabs={{pro: 'Esports and official channels', top: 'Most watched'}} value={v} pick={setTv}/>
    {L.length ? <div className="tvg">{(v === 'pro' ? L : L.slice(0, whole(L.length, c))).map(s => <Stream s={s} at={D.at} key={s.l}/>)}{v === 'pro' && L.length % c > 0 && <button className="fillr" onClick={() => setTv('top')} style={{gridColumn: `span ${c - L.length % c}`}}><b>Want more?</b><span>See the most watched streams</span></button>}</div> : <None>{v === 'pro' ? 'None of the big esports channels were live at the last check. See what’s coming up below.' : 'We couldn’t reach Twitch at the last check. Try again in an hour.'}</None>}</section>;
}
function Schedule({D}) {
  const L = (D.soon || []).filter(x => (x.e || x.d + 3 * 36e5) > Date.now()).slice(0, 24), days = new Map(), all = D.dota || [], one = !(all.length && L.length), res = useRef(null), [keep, setKeep] = useState(99);
  for (const x of L) { const k = new Date(x.d).toLocaleDateString('en', {weekday: 'long', month: 'long', day: 'numeric'}); days.set(k, [...(days.get(k) || []), x]) }
  useEffect(() => { if (one && res.current) setKeep(whole(all.length, getComputedStyle(res.current).gridTemplateColumns.split(' ').length)) }, []);
  return <section id="coming-up" hidden={!D.at}><h2>Schedules and results</h2><div className={'two' + (one ? ' one' : '')}><div>{L.length ? <><p className="lead">What the official channels have scheduled, in your local time.</p>{[...days].map(([k, X]) => <Day k={k} X={X} key={k}/>)}</> : <p className="lead">The official channels haven’t published a schedule for the next three weeks. The tournaments below have their dates.</p>}</div>{'\n  '}
    {all.length > 0 && <div><h3>Latest Dota 2 results</h3><ul className="res" ref={res}>{all.slice(0, keep).map(s => { const [[a, x], [b, y]] = s.w; return <li key={s.id}><a href={'https://www.opendota.com/matches/' + +s.id} {...OUT}><span className={x > y ? 'w' : ''}><b>{a}</b><b>{x}</b></span><span className={y > x ? 'w' : ''}><b>{b}</b><b>{y}</b></span><small>{`${s.l}, ${ago(s.d)}`}</small></a></li> })}</ul></div>}</div></section>;
}
const Day = ({k, X}) => <><h3>{k}</h3><ul className="sch">{X.map((x, i) => <li key={i}><time>{new Date(x.d).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}</time><span><b>{x.t}</b><small>{x.n + (x.gn ? ', ' + x.gn : '')}</small></span>{x.d < Date.now() && <i>On now</i>}<a href={'https://www.twitch.tv/' + x.l} {...OUT} aria-label={`Open ${x.n} on Twitch`}>Channel</a></li>)}</ul></>;
function Calendar({D}) {
  const [cal, setCal] = useState(''), [all, setAll] = useState(false), t = iso(new Date()), known = new Set(EVENTS.map(e => slug(e.n)));
  const L = [...EVENTS, ...(D.shows || []).filter(e => !known.has(slug(e.n))).map(e => ({a: iso(new Date(e.d)), b: iso(new Date(e.e > e.d ? e.e : e.d)), n: e.n, g: 'Showcase', w: 'Online', k: 's', u: e.u}))].filter(e => e.b >= t && (!cal || e.k === cal)).sort((a, b) => a.a < b.a ? -1 : a.a > b.a ? 1 : 0), X = all ? L : L.slice(0, 10);
  const when = e => { const a = day(e.a), b = day(e.b), m = mon(a, 'long'); return e.a === e.b ? `${m} ${a.getDate()}` : a.getMonth() === b.getMonth() ? `${m} ${a.getDate()} to ${b.getDate()}` : `${m} ${a.getDate()} to ${mon(b, 'long')} ${b.getDate()}` };
  return <section id="events"><h2>Events around the world</h2><Tabs tabs={{'': 'All events', e: 'Esports', s: 'Shows and conventions'}} value={cal} pick={setCal}/>
    {X.length ? <><ol className="cal">{X.map(e => { const a = day(e.a), on = e.a <= t, n = Math.round((a - day(t)) / DAY); return <li className={on ? 'on' : undefined} key={e.n + e.a}><span className="dt"><b>{a.getDate()}</b>{mon(a)}</span><span className="tx"><b>{e.u ? <a href={e.u} {...OUT}>{e.n}</a> : e.n}</b><span>{`${e.g}. ${e.w}`}</span>{e.x && <small>{e.x}</small>}</span><span className="wh"><b>{on ? 'On now' : n === 1 ? 'Tomorrow' : `In ${n} days`}</b>{when(e)}</span></li> })}</ol>{L.length > X.length && <More data-all="" onClick={() => setAll(true)}>{`Show all ${L.length} events`}</More>}</> : <None>Nothing on the calendar yet.</None>}
    {cal !== 's' && <p className="lead later"><b>Announced, dates to come:</b>{` ${LATER.join('; ')}.`}</p>}<p className="lead">Dates can move. Check the organiser’s own site before you book a trip.</p></section>;
}
function Players({D}) {
  const [who, setWho] = useState(''), box = useRef(null), cols = useCols(box, 'pls') || 4, live = new Set(D.fame || []), L = PLAYERS.filter(p => !who || p.y === who);
  return <section id="players" ref={box}><h2>Famous players</h2><Tabs tabs={{'': 'Everyone', p: 'Pro players', s: 'Streamers'}} value={who} pick={setWho}/><div className="pls">
    {L.map(p => { const own = D.faces?.[slug(p.n)], c = D.covers?.[p.k]; return <article className="pl" key={p.n}>{own ? <img src={'players/' + own} alt={p.n} loading="lazy"/> : c ? <img src={igdb(c)} alt="" loading="lazy"/> : null}<div><h3>{p.n}</h3><p className="sub">{(p.r === p.n ? '' : p.r + ', ') + p.c}</p><p>{p.x}</p><p className="ln"><span>{p.g}</span>{p.t && live.has(p.t) && <button data-watch={p.t} onClick={() => watch({l: p.t, n: p.n})}>Live now</button>}{p.l.map(([w, u]) => <a href={u} {...OUT} aria-label={`${p.n} on ${w}`} key={u}>{w}</a>)}</p></div></article> })}
    {L.length % cols > 0 && <a className="fillr" href="feedback" style={{gridColumn: `span ${cols - L.length % cols}`}}><b>Who’s missing?</b><span>Suggest a player or streamer</span></a>}</div></section>;
}
export default function News() {
  const [D, setD] = useState(null);
  useEffect(() => { let on = true; fetch('/data/now.json', {cache: 'no-cache'}).then(r => r.ok ? r.json() : {}).catch(() => ({})).then(d => on && setD(d)); return () => { on = false } }, []);
  useEffect(() => { if (!D) return; const land = () => { const e = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (e) window.land(e.id) }; land(); addEventListener('hashchange', land); return () => removeEventListener('hashchange', land) }, [D]);
  return <main className="wrap page now" id="now">{D && <>{!D.at && <None>The live parts of this page didn’t load. Reload to try again. Events and players are below.</None>}<Headlines D={D}/><Streams D={D}/><Schedule D={D}/><Calendar D={D}/><Players D={D}/></>}</main>;
}
