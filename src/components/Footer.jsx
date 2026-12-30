import Svg from './Svg.jsx';
import {COOKIES} from '../cookies.js';
const COLS = {
  Explore: [['All games', 'games'], ['Arenas', 'arenas'], ['Game quiz', 'arenas#quiz'], ['News and esports', 'news'], ['Community', 'community'], ['My space', 'profile']],
  Discover: [['Top rated', 'games?sort=rating'], ['New releases', 'games?sort=new&show=new'], ['Coming soon', 'games?show=soon'], ['Game of the year', 'arenas#years'], ['World events', 'news#events']],
  'Get in touch': [...(window.CONFIG?.contact ? [['Email support', 'mailto:' + window.CONFIG.contact]] : []), ['Feedback', 'feedback'], ['Changelog', 'changelog'], ['Discord', /^https:\/\/discord\.gg\/[\w-]+$/.test(window.CONFIG?.discord) ? window.CONFIG.discord : '']],
  Legal: [['Terms and conditions', 'terms'], ['Privacy policy', 'privacy'], ['Copyright and credits', 'credits'], ['Cookie settings', '#cookies']]
}; /* no address yet = shown as coming soon */
const up = () => scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
export default function Footer() {
  return <footer><div className="wrap"><div className="foot">
    <div className="fabout"><a className="brand" href="./" aria-label="KaaTia home"><Svg of={window.LOGO}/></a><p>Crown the greatest games, two at a time. Keep track of what you play, and find what to play next.</p></div>
    {Object.entries(COLS).map(([t, L]) => <nav aria-label={t} key={t}><h2>{t}</h2>{L.map(([n, u]) => u === '#cookies' ? <button data-cookies="" key={n} onClick={e => COOKIES.open(e.currentTarget)}>{n}</button> : u ? <a href={u} key={n} {...(/^https/.test(u) ? {target: '_blank', rel: 'noopener'} : {})}>{n}</a> : <span key={n}>{n} <i>Soon</i></span>)}</nav>)}
  </div><div className="fend"><span>© 2026 KaaTia</span><button id="totop" onClick={up}>Back to top</button></div></div></footer>;
}
