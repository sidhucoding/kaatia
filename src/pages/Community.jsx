import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import '../engine/data.js'; import '../engine/kitdata.js'; import '../engine/kits.js'; import '../engine/social.js';
import {createScope} from '../scope.js';
/* the cards themselves are SOCIAL's, the same ones game pages and profiles show */
const T = {reviews: ['Reviews', () => ACC.reviews(), r => SOCIAL.review(r, 1), 'No reviews yet. Open any game and write the first one.'], loadouts: ['Loadouts', () => ACC.loadouts(), r => SOCIAL.loadout(r, 1), 'No loadouts yet. Open any game and share how you play.'], lists: ['Lists', async () => (await ACC.lists({limit: 60})).filter(l => l.items.length), r => SOCIAL.list(r), 'No lists yet. Start one from your profile.']};
export default function Community() {
  const [tab, setTab] = useState(() => T[location.hash.slice(1)] ? location.hash.slice(1) : 'reviews'), [got, setGot] = useState({}), [note, setNote] = useState(() => SOCIAL.note()), run = useRef(0), now = useRef([]), at = useRef(tab);
  const load = async () => { const k = at.current, me = ++run.current; setNote(SOCIAL.note()); try { const L = await T[k][1](); if (me !== run.current) return; now.current = L; setGot({k, L}) } catch (e) { if (me === run.current) setGot({k, fail: e.message}) } };
  useLayoutEffect(() => { const s = createScope(); s.SOCIAL.wire(document.body, (k, id) => now.current.find(r => r.id === id)); s.ACC.on(load); return () => { run.current = -1e9; s.end() } }, []);
  useEffect(() => { at.current = tab; load() }, [tab]);
  const pick = k => { setTab(k); history.replaceState(null, '', '#' + k) }, here = got.k === tab;
  return <main className="wrap page"><div className="head"><h1>Community</h1></div><div id="cn" dangerouslySetInnerHTML={{__html: note}}/>
    <div className="tabs" id="ct" role="group" aria-label="Show" style={{margin: '20px 0'}}>{Object.entries(T).map(([k, t]) => <button key={k} data-t={k} aria-pressed={k === tab} onClick={() => pick(k)}>{t[0]}</button>)}</div>
    {here && got.L?.length ? <div className="cards" id="cl" key="cards" dangerouslySetInnerHTML={{__html: got.L.map(T[tab][2]).join('')}}/>
      : <div className="cards" id="cl" key="none">{here && <div className="none glass"><p>{got.fail || T[tab][3]}</p>{!got.fail && <a className="btn main" href={tab === 'lists' ? 'profile#lists' : 'games'}>{tab === 'lists' ? 'Go to my lists' : 'Browse games'}</a>}</div>}</div>}
  </main>;
}
