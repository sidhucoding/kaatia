import '../engine/arena-set.js'; import '../engine/kitdata.js'; import '../engine/kits.js'; import '../engine/social.js'; import '../engine/steam.js'; import '../engine/platforms.js'; import '../engine/lost.js';
import game from '../engine/pages/game.js'; import Engine from '../components/Engine.jsx';
export default () => <Engine html={'<main id="game"><div class="wrap page"><p class="soft">Loading the game</p></div></main>'} run={[game]}/>;
