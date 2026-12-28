import '../engine/quizdata.js';
import quiz from '../engine/pages/quiz.js'; import Engine from '../components/Engine.jsx';
export default () => <Engine html={'<main class="wrap page qpage" id="quiz"></main>'} run={[quiz]}/>;
