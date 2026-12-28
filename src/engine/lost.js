/* The "not found" screen: a big 404 whose 0 is a controller that broke in two. Tap it and it goes back together.
   Used by 404.html, and by lost(element, {title, text, links}) for a game, player or list that isn't there. */
{
const CSS = `
.lost{flex:1;display:grid;place-items:center;align-content:center;gap:clamp(14px,2vw,24px);text-align:center;padding-block:118px 70px;min-height:min(860px,92dvh)}
.lost .n4{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:clamp(2px,1vw,18px);width:min(980px,100%)}
.lost .n4>b{font:900 clamp(108px,27vw,330px)/.8 var(--show);color:var(--gold);text-shadow:0 .025em 0 #a9763d,0 .09em .18em rgba(12,14,26,.5)}
.lost .pad{display:block;width:100%;padding:0;background:none;border-radius:40px;cursor:pointer;-webkit-tap-highlight-color:transparent}.lost .pad svg{display:block;width:100%;height:auto;overflow:visible}
.lost h1{font-size:clamp(34px,5vw,64px);max-width:28ch}.lost p{margin:0;max-width:46ch;color:var(--soft);font-size:clamp(17px,1.3vw,20px);text-wrap:pretty}.lost .row{justify-content:center;gap:10px}
.pl,.pr,.cord,.off{transition:transform .55s cubic-bezier(.3,1.7,.5,1)}.pl,.pr,.off{transform-box:view-box}
.pl{transform-origin:120px 180px;transform:translate(-12px,8px) rotate(-11deg)}.pr{transform-origin:360px 180px;transform:translate(14px,-4px) rotate(12deg)}
.off{transform-origin:0 0;transform:translate(-26px,146px)}
.idle .pl{animation:pl 5s ease-in-out infinite}.idle .pr{animation:pr 5s ease-in-out infinite}
@keyframes pl{50%{transform:translate(-16px,12px) rotate(-13deg)}}@keyframes pr{50%{transform:translate(19px,1px) rotate(14.500deg)}}
.sp path{stroke-dasharray:30;stroke-dashoffset:30;animation:sp 2.6s linear infinite}.sp path:nth-child(2){animation-delay:.18s}.sp path:nth-child(3){animation-delay:1.3s}.sp path:nth-child(4){animation-delay:1.45s}@keyframes sp{0%{stroke-dashoffset:30;opacity:1}9%{stroke-dashoffset:0}18%{stroke-dashoffset:-30;opacity:1}19%,to{stroke-dashoffset:-30;opacity:0}}
.led{fill:#5b4a55;transition:fill .3s .4s}.idle .led{animation:led 2.6s steps(1) infinite}@keyframes led{0%,12%{fill:#e39b80}6%,18%,to{fill:#5b4a55}}
.fixed .pl,.fixed .pr,.fixed .off{transform:none}.fixed .sp,.fixed .bits{opacity:0}.fixed .led{fill:#93c4b8}.fixed .crk{opacity:0;transition:opacity .3s .35s}.fixed svg{animation:hop .5s .35s}@keyframes hop{40%{transform:translateY(-16px)}}
.bits{transition:opacity .2s}.plug{transition:transform .5s cubic-bezier(.3,1.5,.5,1)}
@media(max-width:560px){.lost{align-content:start;padding-block:104px 56px;min-height:78dvh}.lost .n4{gap:0}.lost .n4{margin-inline:-8px;width:calc(100% + 16px)}.lost .n4>b{font-size:27vw}.lost .row .btn{flex:1 1 40%}.lost .row .btn.main{flex-basis:100%}}
@media(prefers-reduced-motion:reduce){.lost *{animation:none!important;transition:none!important}.sp path{stroke-dashoffset:0}}`;
/* one body, drawn twice and cut along the same zigzag, so the halves fit together exactly */
const BODY = 'M118 74C150 60 180 62 200 68H280C300 62 330 60 362 74C404 92 436 196 440 258C443 304 404 316 378 284L336 232C330 225 322 222 312 222H168C158 222 150 225 144 232L102 284C76 316 37 304 40 258C44 196 76 92 118 74Z', ZIG = '252 40 236 84 256 112 230 146 254 174 234 206 248 250', L = `<clipPath id="cl"><path d="M0 0H252${ZIG.split(' ').reduce((a, x, i) => a + (i % 2 ? ' ' + x : 'L' + x), '')}V340H0Z"/></clipPath>`, R = `<clipPath id="cr"><path d="M480 0H252${ZIG.split(' ').reduce((a, x, i) => a + (i % 2 ? ' ' + x : 'L' + x), '')}V340H480Z"/></clipPath>`, crack = `<polyline class="crk" points="${ZIG}" fill="none" stroke="#131b26" stroke-width="6" stroke-linejoin="round" clip-path="url(#cb)"/>`;
const shell = `<path d="${BODY}" fill="url(#pb)" stroke="#f7eddd" stroke-opacity=".3" stroke-width="3"/><path d="M122 86C152 74 178 76 200 82H280C302 76 328 74 358 86" fill="none" stroke="#fff4e2" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/>`;
const PAD = `<svg viewBox="0 0 480 350" aria-hidden="true"><defs>${L}${R}<clipPath id="cb"><path d="${BODY}"/></clipPath><linearGradient id="pb" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#7c6684"/><stop offset=".55" stop-color="#53506e"/><stop offset="1" stop-color="#37425a"/></linearGradient></defs>
<ellipse cx="240" cy="332" rx="178" ry="11" fill="#0b111a" opacity=".32"/>
<g class="pl"><path d="M132 66C142 48 178 46 190 60L188 72H128Z" fill="#6b6f8c"/><g clip-path="url(#cl)">${shell}${crack}</g><path d="M124 116h22v22h22v22h-22v22h-22v-22h-22v-22h22z" fill="#1f2937" stroke="#fff4e2" stroke-opacity=".22" stroke-width="2"/><circle cx="196" cy="190" r="25" fill="#1f2937"/><circle cx="196" cy="186" r="18" fill="#4c4a66" stroke="#fff4e2" stroke-opacity=".28" stroke-width="2"/></g>
<g class="pr"><path d="M290 60C302 46 338 48 348 66L352 72H292Z" fill="#6b6f8c"/><g clip-path="url(#cr)">${shell}${crack}</g><circle cx="286" cy="190" r="25" fill="#1f2937"/><circle cx="286" cy="186" r="18" fill="#4c4a66" stroke="#fff4e2" stroke-opacity=".28" stroke-width="2"/><circle cx="344" cy="116" r="13" fill="#ecca8a"/><circle cx="372" cy="144" r="13" fill="#e39b80"/><circle cx="316" cy="144" r="13" fill="#93c4b8"/><circle cx="344" cy="172" r="13" fill="#1f2937"/><circle class="led" cx="276" cy="108" r="6"/></g>
<g class="off"><circle cx="344" cy="172" r="13" fill="#b99bc0" stroke="#fff4e2" stroke-opacity=".4" stroke-width="2"/></g>
<g class="sp" fill="none" stroke="#ffe3a6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M240 62l-9-17 12-6-5-19"/><path d="M252 58l10-13-6-7 13-12"/><path d="M243 246l-10 13 11 7-9 16"/><path d="M252 244l14 8-3 10 15 8"/></g>
<g class="bits" fill="#7c6684"><path d="M226 292l12-6 5 11-13 5z"/><path d="M262 306l9-8 8 9-11 5z" fill="#53506e"/><path d="M206 312l7-5 5 7-8 4z" fill="#ecca8a"/></g></svg>`;
document.head.append(Object.assign(document.createElement('style'), {textContent: CSS}));
window.lost = (el, {title = 'You broke it. Just kidding.', text = 'This page doesn’t exist, or it moved. Tap the controller to fix it, then get back in the game.', links = [['Front page', './'], ['All games', 'games'], ['Arenas', 'arenas']]} = {}) => {
  document.title = 'Not found | KaaTia'; el.classList.add('lost'); el.innerHTML = `<div class="n4"><b aria-hidden="true">4</b><button class="pad idle" aria-label="Broken controller. Press to fix it">${PAD}</button><b aria-hidden="true">4</b></div><h1>${title}</h1><p role="status">${text}</p><div class="row">${links.map(([t, u], i) => `<a class="btn${i ? '' : ' main'}" href="${u}">${t}</a>`).join('')}</div>`;
  const b = el.querySelector('.pad'), p = el.querySelector('p'), h = el.querySelector('h1'); b.onclick = () => { const on = b.classList.toggle('fixed'); b.classList.toggle('idle', !on); b.setAttribute('aria-label', on ? 'Fixed controller. Press to break it again' : 'Broken controller. Press to fix it'); h.innerHTML = on ? 'Good as new!' : title; p.textContent = on ? 'Player one, you’re back in. Where to?' : 'And it broke again. Tap to fix it.' };
};
{ const el = document.querySelector('[data-lost]'); if (el) lost(el) }
}
