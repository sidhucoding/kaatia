/* Browsers keep a page open for days. When a new version has been published, load it once, but never in the middle of something. */
const mine = document.querySelector('script[type=module][src*="/assets/"]')?.getAttribute('src'), first = Date.now(); let last = 0;
async function fresh() {
  if (!mine || Date.now() - last < 12e4) return; last = Date.now();
  try {
    const now = /src="(\/assets\/index-[^"]+\.js)"/.exec(await (await fetch('/', {cache: 'no-cache'})).text())?.[1]; if (!now || now === mine || sessionStorage.getItem('kaatia-v') === now) return;
    if (document.querySelector('dialog[open]') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName) || location.hash === '#play' && Date.now() - first > 5000) { last = 0; return }
    sessionStorage.setItem('kaatia-v', now); location.reload();
  } catch {}
}
addEventListener('load', fresh); document.addEventListener('visibilitychange', () => { if (!document.hidden) fresh() });
/* a page's code that is no longer there, because a newer version replaced it */
addEventListener('vite:preloadError', e => { if (sessionStorage.getItem('kaatia-v') !== mine) { e.preventDefault(); sessionStorage.setItem('kaatia-v', mine); location.reload() } });
