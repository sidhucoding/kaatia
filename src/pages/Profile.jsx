import '../engine/arena-set.js'; import '../engine/kitdata.js'; import '../engine/kits.js'; import '../engine/social.js'; import '../engine/steam.js'; import '../engine/platforms.js'; import '../engine/lost.js';
import profile from '../engine/pages/profile.js'; import Engine from '../components/Engine.jsx';
export default () => <Engine html={'<main class="wrap page" id="me"><p class="soft">Loading</p></main>'} run={[profile]}/>;
