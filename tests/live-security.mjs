/* Asks the real database for things a stranger must not get, with nothing but the public key. Every request here should be refused. */
import fs from 'node:fs';
const w = {}; new Function('window', fs.readFileSync('config.js', 'utf8'))(w); const {supabaseUrl: U, supabaseKey: K} = w.CONFIG, bad = [];
const ask = async (path, body) => { const r = await fetch(U.replace(/\/$/, '') + path, {method: body ? 'POST' : 'GET', headers: {apikey: K, 'content-type': 'application/json'}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000)}); return {status: r.status, text: await r.text()} };
const no = async (name, path, body) => { const r = await ask(path, body); console.log(r.status, name); if (r.status < 400) bad.push(`${name} (${r.status})`) };
const open = await ask('/rest/v1/profiles?select=username&limit=1'); console.log(open.status, 'public profiles open'); if (open.status !== 200) bad.push('public data doesn’t open');
await no('write a review without an account', '/rest/v1/reviews', {game: 'x', name: 'x', cover: '', rating: 1, body: ''});
await no('read the request records', '/rest/v1/asks?select=*');
await no('read reports', '/rest/v1/reports?select=*');
await no('ask to be admin', '/rest/v1/rpc/is_admin', {});
await no('delete an account', '/rest/v1/rpc/delete_me', {name: 'KaaTia'});
for (const f of ['admin_overview', 'admin_reports', 'backup_read']) await no('call ' + f, '/rest/v1/rpc/' + f, {});
await no('add a background job', '/rest/v1/rpc/job_add', {job: {do: 'backup'}});
await no('start the worker', '/functions/v1/worker', {});
await no('open the backups', '/storage/v1/object/authenticated/backups/kaatia-2026-12-28.json.gz');
await no('open the backups as public files', '/storage/v1/object/public/backups/kaatia-2026-12-28.json.gz');
for (const f of ['steam', 'platforms']) await no(`use the ${f} function`, `/functions/v1/${f}`, {action: 'sync', platform: 'xbox'});
/* a browser's first question to a function needs no account, so it shows whether the function starts at all */
const awake = async f => { const r = await fetch(U.replace(/\/$/, '') + '/functions/v1/' + f, {method: 'OPTIONS', headers: {origin: 'https://kaatia.com', 'access-control-request-method': 'POST'}, signal: AbortSignal.timeout(20000)}); console.log(r.status, f, 'function is awake', r.headers.get('x-trace-id') ? '(traced)' : ''); if (r.status !== 204) bad.push(f + ' doesn’t start') };
await awake('steam'); await awake('platforms');
if (bad.length) { console.log('NOT SAFE: ' + bad.join(', ')); process.exit(1) } console.log('All refused, as they should be.');
