import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router';
import './nav.js'; import './style.js'; import './engine/boot.js';
import './update.js';
import App from './App.jsx';
createRoot(document.getElementById('root')).render(<BrowserRouter><App/></BrowserRouter>);
