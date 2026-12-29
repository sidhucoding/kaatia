import '../engine/arena-set.js'; import '../engine/steam.js'; import '../engine/calendar.js';
import app from '../engine/pages/app.js'; import you from '../engine/pages/you.js'; import flow from '../engine/pages/flow.js'; import hero from '../engine/pages/hero.js';
import html from '../html/index.html?raw'; import Engine from '../components/Engine.jsx';
export default () => <Engine html={html} run={[app, you, flow, hero]}/>;
