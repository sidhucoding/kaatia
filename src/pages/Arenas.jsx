import '../engine/arena-set.js'; import '../engine/quizdata.js';
import app from '../engine/pages/app.js'; import quiz from '../engine/pages/quiz.js';
import html from '../html/arenas.html?raw'; import Engine from '../components/Engine.jsx';
export default () => <Engine html={html} run={[app, quiz]}/>;
