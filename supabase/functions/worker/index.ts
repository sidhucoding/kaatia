// The background worker. The database calls it when jobs are waiting (at most once a minute), and it does them one by one.
// Only the scheduler can start it: the token it sends was made inside the database and is kept in its vault.
// @ts-nocheck
import {call, log, rpc, traced} from './ops.ts';
const HOME = Deno.env.get('SUPABASE_URL'), KEEP = 14, TRIES = 5;
const named = (list, old) => { try { const k = JSON.parse(Deno.env.get(list) || '{}'); if (k.default) return k.default } catch { /* older projects */ } return Deno.env.get(old) || '' };
const ADMIN = named('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const files = async (path, init = {}) => {
  const r = await call('files', (init.method || 'GET') + ' backups', `${HOME}/storage/v1/object/${path}`, {...init, headers: {apikey: ADMIN, ...(ADMIN.startsWith('ey') ? {authorization: 'Bearer ' + ADMIN} : {}), ...init.headers}}, 60000);
  if (!r.ok) throw new Error(`files ${r.status} ${(await r.text()).slice(0, 200)}`); return r;
};
const squeeze = (data, how) => new Response(new Blob([data]).stream().pipeThrough(how));
const rows = o => Object.values(o).reduce((n, L) => n + (Array.isArray(L) ? L.length : 0), 0);
/* what people made, in one squeezed file. It is read back and counted before it counts as a backup */
async function backup({day}) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) throw new Error('no day');
  const all = await rpc('backup_read', {}, 60000), name = `kaatia-${day}.json.gz`, body = new Uint8Array(await squeeze(JSON.stringify(all), new CompressionStream('gzip')).arrayBuffer());
  await files('backups/' + name, {method: 'POST', headers: {'content-type': 'application/gzip', 'x-upsert': 'true'}, body});
  const back = await squeeze(await (await files('authenticated/backups/' + name)).arrayBuffer(), new DecompressionStream('gzip')).json();
  if (rows(back) !== rows(all) || back.made !== all.made) throw new Error('the backup doesn’t read back the same');
  await rpc('backup_note', {file: name, size: body.length, count: rows(all)});
  const L = await (await files('list/backups', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prefix: '', limit: 200, sortBy: {column: 'name', order: 'desc'}})})).json();
  const old = L.map(f => f.name).filter(n => /^kaatia-\d{4}-\d\d-\d\d\.json\.gz$/.test(n)).sort().reverse().slice(KEEP);
  if (old.length) await files('backups', {method: 'DELETE', headers: {'content-type': 'application/json'}, body: JSON.stringify({prefixes: old})});
  log('info', 'backup made', {name, bytes: body.length, rows: rows(all), removed: old.length});
}
/* a player's games are read again by the function that already knows how */
async function refresh(fn, body, token) {
  const r = await call(fn, 'refresh', `${HOME}/functions/v1/${fn}`, {method: 'POST', headers: {authorization: 'Bearer ' + (Deno.env.get('SUPABASE_ANON_KEY') || ''), 'content-type': 'application/json', 'x-worker-token': token}, body: JSON.stringify({action: 'refresh', ...body})}, 60000);
  if (!r.ok) throw new Error(`${fn} ${r.status} ${(await r.text()).slice(0, 200)}`);
}
const DO = {backup, steam: (j, t) => refresh('steam', {user: j.user}, t), link: (j, t) => refresh('platforms', {user: j.user, platform: j.platform}, t)};
async function work(token) {
  const end = Date.now() + 100000; let done = 0, failed = 0;
  while (Date.now() < end) {
    const L = await rpc('job_take', {most: 1, secs: 150}); if (!L?.length) break;
    const {id, tries, job} = L[0];
    try { if (!Object.hasOwn(DO, job.do)) throw Object.assign(new Error('unknown job'), {never: true}); await DO[job.do](job, token); await rpc('job_end', {job_id: id}); done++ }
    /* it comes back to the queue by itself after a while. After five tries it is put aside, with the reason */
    catch (e) { failed++; log('warn', 'job failed', {id, job: job.do, tries, why: e.message}); if (e.never || tries >= TRIES) await rpc('job_end', {job_id: id, why: e.message}); if (failed >= 5) break }
  }
  log('info', 'worker done', {done, failed});
}
Deno.serve(req => traced('worker', req, async () => {
  const token = req.headers.get('x-worker-token') || '';
  if (req.method !== 'POST' || !token || await rpc('worker_ok', {token}) !== true) return new Response('Not found', {status: 404});
  const go = work(token).catch(e => log('error', 'worker stopped', {why: e.message}));
  if (globalThis.EdgeRuntime?.waitUntil) EdgeRuntime.waitUntil(go); else await go; // answer right away, work on in the background
  return new Response('{"ok":true}', {status: 202, headers: {'content-type': 'application/json'}});
}));
