import {useLayoutEffect} from 'react';
import {createScope} from '../scope.js';
/* A page whose moving parts (duels, canvases, long forms) are run by its own code in engine/pages. React places it, starts it and stops it.
   React never draws over it: the markup is given once, and the page's own code takes care of it from there. */
export default function Engine({html, run}) {
  useLayoutEffect(() => { const s = createScope(); for (const f of run) f(s); return () => s.end() }, []);
  return <div style={{display: 'contents'}} dangerouslySetInnerHTML={{__html: html}}/>;
}
