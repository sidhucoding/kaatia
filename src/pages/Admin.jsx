import '../engine/data.js'; import '../engine/social.js';
import admin from '../engine/pages/admin.js'; import Engine from '../components/Engine.jsx';
export default () => <Engine html={'<main class="wrap page" id="adm"></main>'} run={[admin]}/>;
