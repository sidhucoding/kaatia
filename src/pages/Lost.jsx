import {useLayoutEffect, useRef} from 'react';
import '../engine/lost.js';
export default function Lost() { const box = useRef(null); useLayoutEffect(() => { window.lost(box.current) }, []); return <main className="wrap" ref={box}/> }
