/* Everything a page starts belongs to one visit to it. When the page closes, end() stops its timers, frames and listeners. */
/* the same object, with one of its calls replaced */
const but = (o, name, f) => new Proxy(o, {get: (t, k) => k === name ? f : Reflect.get(t, k)});
export function createScope() {
  let over = false; const undo = [], blank = document.createElement('div');
  const live = f => (...a) => { if (!over) return f(...a) };
  const listen = target => (type, f, o) => { target.addEventListener(type, f, o); undo.push(() => target.removeEventListener(type, f, o)) };
  const S = {
    /* a page that has closed finds a blank element, so an answer that arrives late changes nothing */
    $: (s, e = document) => over ? blank : window.$(s, e), $$: (s, e = document) => over ? [] : window.$$(s, e),
    addEventListener: listen(window), removeEventListener: (...a) => window.removeEventListener(...a), onDocument: listen(document),
    setTimeout: (f, ms, ...a) => window.setTimeout(live(f), ms, ...a), requestAnimationFrame: f => window.requestAnimationFrame(live(f)),
    setInterval: (f, ms) => { const t = window.setInterval(live(f), ms); undo.push(() => clearInterval(t)); return t },
    get ACC() { return but(window.ACC, 'on', f => { undo.push(window.ACC.on(f)) }) },
    get SOCIAL() { return window.SOCIAL && but(window.SOCIAL, 'wire', (root, get) => window.SOCIAL.wire(root === document.body ? {addEventListener: listen(root)} : root, get)) },
    get HERO() { return window.HERO }, get heroRun() { return window.heroRun },
    onEnd: f => undo.push(f), get over() { return over },
    end() { over = true; undo.splice(0).forEach(f => f()) }
  };
  return S;
}
