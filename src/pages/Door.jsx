/* Log in, sign up, choose a username, and confirm an email. */
import backs from '../engine/pages/backs.js'; import Engine from '../components/Engine.jsx';
const HTML = '<div class="authbg" id="authbg" aria-hidden="true"></div>\n<main class="auth"><div class="authc glass" id="auth"></div></main>';
const START = {
  login: b => { if (window.BACK) { b.innerHTML = '<p role="status">Logging you in. This only takes a second.</p>'; ACC.googleFinish(window.BACK); delete window.BACK } else ACC.authPage(b, false) },
  signup: b => ACC.authPage(b, true), welcome: b => ACC.welcome(b), confirm: b => ACC.confirm(b)
};
export default ({name}) => <Engine html={HTML} run={[backs, () => { heroRun($('#authbg'), HERO.city); START[name]($('#auth')) }]}/>;
