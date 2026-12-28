import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

/* The files in src/engine are the site's own game logic, word for word. Two small things are adapted while building:
   - "location.href = x" becomes a React navigation, so the page isn't loaded again;
   - a file in engine/pages starts each time its page opens. Its timers and listeners belong to that visit and stop when the page closes. */
const engine = {
  name: 'kaatia-engine', enforce: 'pre',
  transform(code, id) {
    const f = id.split('?')[0]; if (!/\/src\/engine\/.*\.js$/.test(f)) return;
    code = code.replace(/(?<![\w.])location\.href\s*=(?!=)/g, 'NAV.href =').replace(/(?<![\w.])location\.replace\(/g, 'NAV.replace(');
    if (f.includes('/engine/pages/')) code = 'export default function (SCOPE) {\nconst {$, $$, addEventListener, removeEventListener, setTimeout, setInterval, requestAnimationFrame, SOCIAL, ACC, HERO, heroRun} = SCOPE;\n'
      + code.replace(/(?<![\w.])document\.addEventListener\(/g, 'SCOPE.onDocument(') + '\n}';
    return {code, map: null};
  }
};
export default defineConfig({plugins: [engine, react()], build: {target: 'es2022', cssMinify: false, /* the styles stay exactly as written */ assetsInlineLimit: 0, chunkSizeWarningLimit: 900}});
