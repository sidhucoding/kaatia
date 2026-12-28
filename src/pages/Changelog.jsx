import {Fragment} from 'react';
import {LOG} from './changelog-data.js';
const H = {new: 'New', better: 'Better', fixed: 'Fixed'};
export default function Changelog() {
  return <main className="wrap page legal"><article id="log"><h1>Changelog</h1><p className="soft">What’s new, better and fixed. Have an idea? <a href="feedback">Leave feedback</a>.</p>
    {LOG.map(r => <section className="rel" key={r.v}><div className="vn"><b>{r.v}</b><time dateTime={r.d}>{new Date(r.d + 'T12:00').toLocaleDateString('en', {month: 'long', day: 'numeric', year: 'numeric'})}</time></div>
      <div><h2>{r.t}</h2>{Object.keys(H).filter(k => r[k]).map(k => <Fragment key={k}><h3 className={'k-' + k}>{H[k]}</h3><ul>{r[k].map(x => <li key={x}>{x}</li>)}</ul></Fragment>)}</div></section>)}
  </article></main>;
}
