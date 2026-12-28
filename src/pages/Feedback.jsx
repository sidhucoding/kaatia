import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import '../engine/data.js'; import '../engine/social.js';
import Svg from '../components/Svg.jsx';
/* The feedback board. Anyone can read it. Posting and giving points needs an account. */
const KIND = {suggestion: 'Suggestion', bug: 'Bug', idea: 'Idea', content: 'Missing or wrong game', other: 'Something else'}, STATE = {open: 'Open', planned: 'Planned', doing: 'In progress', done: 'Done', closed: 'Closed'};
const TABS = {active: ['Active', r => !/done|closed/.test(r.status)], top: ['Top', () => true], new: ['New', () => true], done: ['Done', r => r.status === 'done'], mine: ['Mine', r => ACC.user && r.user_id === ACC.user.id]}, FIRST = 'Nothing here yet. Be the first to suggest something.';
const EMPTY = {active: FIRST, top: FIRST, new: FIRST, done: 'Nothing finished yet. Ideas move here once they’re live.', mine: 'You haven’t left any feedback yet.'};
const UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>', mail = window.CONFIG?.contact;
function Row({r, act}) {
  const own = ACC.user && r.user_id === ACC.user.id;
  return <article className={'fbr' + (r.mine ? ' on' : '')}><button className="up" data-up={r.id} aria-pressed={!!r.mine} aria-label={`${r.mine ? 'Take back your point' : 'Give a point'}: ${r.title}, ${r.points} point${r.points === 1 ? '' : 's'}`} onClick={() => act.vote(r)}><Svg of={UP}/><b>{r.points}</b></button>
    <div><h2>{r.title}</h2>{r.body && <p className="txt">{r.body}</p>}<p className="mt"><span className={'k k-' + r.kind}>{KIND[r.kind] || KIND.other}</span>{r.status !== 'open' && <span className={'k s-' + r.status}>{STATE[r.status]}</span>}<span>{`${own ? 'You' : r.by}, ${new Date(r.created).toLocaleDateString('en', {month: 'short', day: 'numeric', year: 'numeric'})}`}</span>
      {own ? <><button data-edit={r.id} onClick={() => act.write(r)}>Edit</button><button data-drop={r.id} onClick={() => act.drop(r)}>Delete</button></> : ACC.cloud && <button data-report={r.id} onClick={() => act.report(r)}>Report</button>}</p></div></article>;
}
/* the form lives in the site's one dialog */
function Form({r, kind, done}) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), title = useRef(null); useEffect(() => { if (!r) title.current.focus() }, []);
  const send = async e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); setErr(''); if (v.title.trim().length < 5) return setErr('Write at least 5 letters so people know what it’s about.'); setBusy(true); try { await ACC.saveFeedback({id: r?.id, kind: v.kind, title: v.title.trim(), body: v.body.trim()}); done(!r) } catch (x) { setErr(x.message); setBusy(false) } };
  return <form style={{display: 'grid', gap: 16}} onSubmit={send}><fieldset className="kinds"><legend>What is it?</legend>{Object.entries(KIND).map(([k, v]) => <label key={k}><input type="radio" name="kind" value={k} defaultChecked={k === (r?.kind || kind || 'suggestion')}/><span>{v}</span></label>)}</fieldset>
    <label className="f">In one line<input className="field" name="title" maxLength={100} defaultValue={r?.title} placeholder="Such as Add an arena for racing games" ref={title}/></label><label className="f">Tell us more (optional)<textarea className="field" name="body" maxLength={2000} placeholder="For a bug: what you did, what happened, and which device you were on." defaultValue={r?.body}/></label>
    <p className="soft">Everyone can read this, so leave out private details.</p><p className="err" role="alert">{err}</p><div className="row"><button className="btn main" disabled={busy}>{r ? 'Save changes' : 'Post feedback'}</button></div></form>;
}
export default function Feedback() {
  const [tab, setTab] = useState(() => TABS[location.hash.slice(1)] ? location.hash.slice(1) : 'active'), [kind, setKind] = useState(''), [D, setD] = useState([]), [fail, setFail] = useState(''), [n, setN] = useState(30), [form, setForm] = useState(null), run = useRef(0), busy = useRef(new Set());
  const load = async () => { const me = ++run.current; try { const L = await ACC.feedback(); if (me === run.current) { setD(L); setFail('') } } catch (e) { if (me === run.current) setFail(e.message) } };
  useEffect(() => { load(); const off = ACC.on(load); return () => { run.current = -1e9; off() } }, []);
  const act = {
    async write(r) { if (!await ACC.need()) return; const d = window.sheet(r ? 'Edit your feedback' : 'Give feedback', '<div style="display:contents"></div>', '600px'); setForm({r, d, at: d.querySelector('.bd').lastChild}); d.addEventListener('close', () => setForm(null), {once: true}) },
    drop: r => SOCIAL.sure('Delete this feedback?', 'Its points go too, and it can’t be brought back.', 'Delete', async () => { await ACC.dropFeedback(r.id); window.toast('Deleted.'); await load() }),
    async report(r) { if (await ACC.need()) SOCIAL.sure('Report this feedback?', 'We’ll check whether it breaks the rules.', 'Report', async () => { await ACC.report('feedback', r.id, ''); window.toast('Report sent. Thank you.') }) },
    async vote(r) { if (busy.current.has(r.id) || !await ACC.need()) return; busy.current.add(r.id); const on = !r.mine; try { await ACC.vote(r.id, on); setD(L => L.map(x => x.id === r.id ? {...x, mine: on, points: x.points + (on ? 1 : -1)} : x)) } catch (x) { window.toast(x.message) } finally { busy.current.delete(r.id) } }
  };
  const saved = async fresh => { form.d.close(); window.toast(fresh ? 'Feedback posted. Thank you!' : 'Changes saved.'); if (fresh) { setTab('new'); setKind('') } await load() };
  const L = D.filter(r => TABS[tab][1](r) && (!kind || r.kind === kind)).sort((a, b) => (tab === 'active' || tab === 'top' ? b.points - a.points : 0) || (a.created < b.created ? 1 : -1));
  return <main className="wrap page" id="fb">
    <div className="head"><div><h1>Feedback</h1><p className="soft">Tell us what to add, change or fix. Give a point to anything you agree with, and it moves up.{mail && <> For help with your account, write to <a href={'mailto:' + mail}>{mail}</a>.</>}</p></div><button className="btn main" id="give" onClick={() => act.write()}>Give feedback</button></div>
    <div id="fn">{!ACC.cloud && <p className="guest">Accounts aren’t open yet, so for now your feedback and points are saved only in this browser. They’ll be shared once you can log in.</p>}</div>
    <div className="bar2"><div className="tabs" id="ft" role="group" aria-label="Show">{Object.entries(TABS).map(([k, t]) => <button key={k} data-t={k} aria-pressed={k === tab} onClick={() => { setTab(k); setN(30); history.replaceState(null, '', '#' + k) }}>{t[0]}</button>)}</div><label className="f fk">Category<select className="field" id="fk" value={kind} onChange={e => { setKind(e.target.value); setN(30) }}><option value="">All categories</option>{Object.entries(KIND).map(([k, v]) => <option value={k} key={k}>{v}</option>)}</select></label></div>
    <div className="fbl" id="fl" aria-live="polite">{fail ? <div className="none glass"><p>{fail}</p></div> : L.length ? <>{L.slice(0, n).map(r => <Row r={r} act={act} key={r.id}/>)}{L.length > n && <div className="morec"><button className="btn main" data-more="" onClick={() => setN(n + 30)}>Show more</button></div>}</> : <div className="none glass"><p>{kind ? 'Nothing in this category yet.' : EMPTY[tab]}</p></div>}</div>
    {form && createPortal(<Form r={form.r} kind={kind} done={saved}/>, form.at)}
  </main>;
}
