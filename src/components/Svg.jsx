/* Icons and the logo are kept as SVG text in engine/ui.js, because the game pages use them too. This turns one into a React element. */
const parsed = new Map();
export default function Svg({of}) {
  if (!parsed.has(of)) { const e = new DOMParser().parseFromString(of.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement; const camel = s => s.startsWith('aria-') ? s : s.replace(/-(\w)/g, (_, c) => c.toUpperCase());
    parsed.set(of, {p: Object.fromEntries([...e.attributes].filter(a => a.name !== 'xmlns').map(a => [camel(a.name), a.value])), h: e.innerHTML.replace(/ xmlns="[^"]*"/g, '')}) }
  const {p, h} = parsed.get(of); return <svg {...p} dangerouslySetInnerHTML={{__html: h}}/>;
}
