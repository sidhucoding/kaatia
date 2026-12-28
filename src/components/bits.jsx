import {useLayoutEffect, useState} from 'react';
export const None = ({children}) => <div className="none glass">{children}</div>;
export const Tabs = ({tabs, value, pick}) => <div className="tabs" role="group" aria-label="Show">{Object.entries(tabs).map(([k, n]) => <button key={k} data-v={k} aria-pressed={k === value} onClick={() => pick(k)}>{n}</button>)}</div>;
/* how many columns a grid has right now, so rows can end full. 0 until it has been measured */
export function useCols(ref, cls) { const [n, set] = useState(0); useLayoutEffect(() => { const f = () => ref.current?.clientWidth && set(window.cols(ref.current, cls)); f(); const o = new ResizeObserver(f); o.observe(ref.current); return () => o.disconnect() }, []); return n }
