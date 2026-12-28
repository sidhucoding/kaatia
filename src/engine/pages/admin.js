/* The admin page: reports, feedback, speed, backups. The database refuses everyone but the admin, whatever this page shows. */
{
const M = $('#adm'), day = t => new Date(t).toLocaleString('en', {month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit'}), num = n => (+n || 0).toLocaleString(), some = (n, w) => `${num(n)} ${w}${+n === 1 ? '' : 's'}`, STATE = {open: 'Open', planned: 'Planned', doing: 'In progress', done: 'Done', closed: 'Closed'};
const none = t => `<div class="none glass"><p>${t}</p></div>`, table = (head, rows) => `<div class="tbl"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
/* "get rest/reviews" in words */
const NAME = {'function steam': 'Steam connection', 'function platforms': 'Xbox connection', 'function worker': 'Background worker'}, say = n => { if (NAME[n]) return NAME[n]; const [how, what = ''] = n.split(' '), [part, ...rest] = what.split('/'), w = rest.join(' ').replace(/^rpc /, '').replace(/_/g, ' '); return esc((part === 'auth' ? 'Logging in' : part === 'storage' ? 'Pictures' : part === 'functions' ? 'Connections' : how === 'get' ? 'Loading' : how === 'delete' ? 'Removing' : 'Saving') + (w && w !== 'other' ? ': ' + w : '')) };
let O, R, F;
async function load() {
  await ACC.ready;
  if (!await ACC.isAdmin()) { M.innerHTML = `<div class="head"><h1>Admin</h1></div><div class="none glass"><p>${ACC.user ? 'This page is only for the site’s admin.' : 'Log in with the admin account to open this page.'}</p>${ACC.user ? '<a class="btn main" href="./">Go home</a>' : '<a class="btn main" href="login?next=admin">Log in</a>'}</div>`; return }
  try { [O, R, F] = await Promise.all([ACC.admin.overview(), ACC.admin.reports(), ACC.feedback().catch(() => [])]) } catch (e) { M.innerHTML = `<div class="head"><h1>Admin</h1></div>${none(esc(e.message))}`; return }
  draw();
}
function draw() {
  const last = O.backups[0], fresh = last && Date.now() - Date.parse(last.at) < 36 * 36e5, recent = O.alerts.filter(a => Date.now() - Date.parse(a.at) < 864e5), down = O.breakers.filter(b => b.open), calls = O.speed.filter(s => s.name !== 'function worker'), slow = calls.filter(s => s.calls >= 5).sort((a, b) => b.p95 - a.p95)[0], todo = F.filter(f => !/done|closed/.test(f.status));
  M.innerHTML = `<div class="head"><div><h1>Admin</h1><p class="soft">${some(O.people, 'player')}, ${some(O.reviews, 'review')}, ${some(O.lists, 'list')} and ${some(O.loadouts, 'loadout')}.</p></div><button class="btn" data-again>Refresh</button></div>
  <div class="ops"><section class="glass ${fresh ? 'good' : 'bad'}"><h2>Backups</h2><p><b>${fresh ? 'Up to date' : 'No recent backup'}</b></p><p>${last ? `Last one ${day(last.at)}, ${num(last.rows)} saved things.` : 'The first one runs tonight.'}</p></section>
  <section class="glass ${O.waiting > 50 || O.failed.length ? 'bad' : 'good'}"><h2>Background jobs</h2><p><b>${O.failed.length ? `${O.failed.length} didn’t work` : 'All working'}</b></p><p>${O.waiting ? num(O.waiting) + ' waiting.' : 'Nothing is waiting.'}</p></section>
  <section class="glass ${down.length ? 'bad' : 'good'}"><h2>Outside services</h2><p><b>${down.length ? esc(down.map(b => b.name).join(', ')) + ' having trouble' : 'All answering'}</b></p><p>${down.length ? 'We stopped asking for a minute, and try again by ourselves.' : 'Steam and the others respond.'}</p></section>
  <section class="glass ${slow && slow.p95 > 1500 ? 'bad' : 'good'}"><h2>Speed</h2><p><b>${slow ? `Slowest part: ${(slow.p95 / 1000).toFixed(1)} s` : 'Not enough visits yet'}</b></p><p>${slow ? say(slow.name) + '. 95 of 100 requests are faster than this.' : 'Fills in as people use the site.'}</p></section></div>
  ${recent.length ? `<h2>Needs a look</h2><ul class="alr">${recent.map(a => `<li><b>${a.what.startsWith('Slow: ') ? 'Slow: ' + say(a.what.slice(6)) : esc(a.what)}</b> ${esc(a.detail || '')} <span class="soft">${day(a.at)}</span></li>`).join('')}</ul>` : ''}
  <h2>Reports</h2>${R.length ? `<div class="fbl">${R.map(r => `<article class="fbr one"><div><h3>${esc(r.kind[0].toUpperCase() + r.kind.slice(1))} ${r.kind === 'profile' ? 'of' : 'by'} ${r.author ? `<a href="profile?u=${encodeURIComponent(r.author)}">${esc(r.author)}</a>` : 'someone who has left'}</h3><p class="txt">${r.said ? esc(r.said) : 'It has already been deleted.'}</p>${r.reason ? `<p class="txt"><b>Why it was reported:</b> ${esc(r.reason)}</p>` : ''}<p class="mt"><span>${r.sender ? 'Reported by ' + esc(r.sender) + ', ' : ''}${day(r.created)}</span></p><div class="row"><button class="btn" data-keep="${r.id}">Keep it</button>${r.said ? `<button class="btn main" data-cut="${r.id}">${r.kind === 'profile' ? 'Remove their picture' : 'Delete it'}</button>` : ''}</div></div></article>`).join('')}</div>` : none('No open reports.')}
  <h2>Feedback</h2>${todo.length ? table(['Points', 'What', 'Status'], todo.sort((a, b) => b.points - a.points).slice(0, 50).map(f => [f.points, `${esc(f.title)}${f.by ? `<br><span class="soft">${esc(f.by)}</span>` : ''}`, `<select class="field" data-fb="${esc(f.id)}" aria-label="Status of ${esc(f.title)}">${Object.entries(STATE).map(([k, v]) => `<option value="${k}" ${k === f.status ? 'selected' : ''}>${v}</option>`).join('')}</select>`])) : none('No open feedback.')}
  <h2>Speed in the last 24 hours</h2>${calls.length ? table(['Part of the site', 'Requests', 'Usual time', 'p95', 'Didn’t work'], calls.slice(0, 30).map(s => [say(s.name), num(s.calls), num(s.p50) + ' ms', `<b class="${s.p95 > 1500 ? 'slow' : ''}">${num(s.p95)} ms</b>`, num(s.failed)])) + '<p class="soft">p95 means that 95 of 100 requests were at least this fast.</p>' : none('No visits measured yet.')}
  <h2>Backups</h2>${O.backups.length ? table(['Made', 'Saved things', 'Size'], O.backups.map(b => [day(b.at), num(b.rows), num(Math.ceil(b.bytes / 1024)) + ' KB'])) : none('The first backup runs tonight.')}
  ${O.failed.length ? `<h2>Jobs that didn’t work</h2>${table(['When', 'Job', 'Why'], O.failed.map(f => [day(f.at), esc(f.job?.do), esc(f.why)]))}` : ''}
  ${O.audit.length ? `<h2>What you did here</h2>${table(['When', 'What'], O.audit.map(a => [day(a.at), esc(a.what)]))}` : ''}`;
}
M.onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const {keep, cut} = b.dataset, end = async (id, x, t) => { await ACC.admin.decide(+id, x); toast(t); await load() };
  if ('again' in b.dataset) { b.disabled = true; load() }
  if (keep) { b.disabled = true; end(keep, false, 'Kept. The report is closed.').catch(x => { toast(x.message); b.disabled = false }) }
  if (cut) { const r = R.find(r => r.id === +cut); SOCIAL.sure(r.kind === 'profile' ? 'Remove their picture?' : `Delete this ${r.kind}?`, 'It disappears for everyone. A private copy is kept for 90 days in case it was a mistake.', r.kind === 'profile' ? 'Remove' : 'Delete', () => end(cut, true, 'Done. The report is closed.')) }
};
M.onchange = async e => { const s = e.target.closest('[data-fb]'); if (!s) return; s.disabled = true; try { await ACC.admin.status(s.dataset.fb, s.value); toast('Status changed to ' + STATE[s.value] + '.') } catch (x) { toast(x.message) } load() };
M.innerHTML = '<div class="head"><h1>Admin</h1></div><p class="soft">Loading</p>'; load();
}
