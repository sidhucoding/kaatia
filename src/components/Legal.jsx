/* The parts of the terms, privacy and credits pages that depend on settings. */
const mail = String(window.CONFIG?.contact || '').trim(), ok = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(mail), Mail = () => <a href={'mailto:' + mail}>{mail}</a>;
export const CLOUD = window.ACC.cloud;
export const Contact = () => ok ? <>Write to <Mail/>.</> : <>Open an issue on <a href="https://github.com/sidhucoding/kaatia/issues" target="_blank" rel="noopener">KaaTia’s GitHub page</a>. Issues are public, so leave out private details and we’ll agree on a private way to talk.</>;
export const ContactPlain = ({children}) => ok ? <>write to <Mail/></> : children;
export function Photos() {
  const seen = new Set(), L = Object.values(window.PHOTOS).filter(p => !seen.has(p.t) && seen.add(p.t));
  return L.map(p => <li key={p.t}><a target="_blank" rel="noopener" href={'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(p.t.replace(/ /g, '_'))}>{p.t.replace(/\.\w+$/, '')}</a>{` ${p.a ? 'by ' + p.a + ', ' : ''}${p.l}`}</li>);
}
