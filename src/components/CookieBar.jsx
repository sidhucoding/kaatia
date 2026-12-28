import {useLayoutEffect, useRef, useSyncExternalStore} from 'react';
import {createPortal} from 'react-dom';
import {COOKIES} from '../cookies.js';
import Svg from './Svg.jsx';
export default function CookieBar() {
  const at = useSyncExternalStore(COOKIES.on, () => COOKIES.state), box = useRef(null);
  /* messages and the end of the page stay clear of the box */
  useLayoutEffect(() => { const room = () => document.documentElement.style.setProperty('--ck', (box.current ? box.current.offsetHeight + 16 : 0) + 'px'); room(); addEventListener('resize', room); if (at?.back) box.current.focus(); return () => removeEventListener('resize', room) }, [at]);
  if (!at) return null;
  const pick = v => { const b = at.back; if (v) { COOKIES.set(v); window.toast(v === 'yes' ? 'Cookies are allowed.' : 'Cookies are off. Everything else works as usual.') } else COOKIES.later(); COOKIES.close(); b?.focus() };
  return createPortal(<section className="ckbar" aria-label="Cookies" tabIndex={-1} ref={box}>
    <div><h2>Cookies on KaaTia</h2><p>KaaTia has no tracking cookies. Twitch and YouTube may use their own when you play a video here. <a href="privacy#cookies">Read more</a></p>{at.now && <p className="soft">Right now they’re {at.now === 'yes' ? 'allowed' : 'not allowed'}.</p>}</div>
    <div className="row"><button className="btn" data-ck="no" onClick={() => pick('no')}>Deny</button><button className="btn main" data-ck="yes" onClick={() => pick('yes')}>Allow</button></div>
    <button className="x" data-ck="" aria-label="Close without choosing" onClick={() => pick('')}><Svg of={window.ICON.x}/></button>
  </section>, document.getElementById('root'));
}
