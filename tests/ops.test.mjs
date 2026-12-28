/* The server functions themselves, run here against a pretend Steam and database. node --test tests/ops.test.mjs */
import {test} from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const src = f => fs.readFileSync(new URL('../supabase/functions/' + f, import.meta.url), 'utf8');
test('all functions carry the same ops.ts', () => { for (const f of ['platforms', 'worker']) assert.equal(src('steam/ops.ts'), src(f + '/ops.ts')) });
const box = fs.mkdtempSync(path.join(os.tmpdir(), 'fn-')); let handler, reply, asked = [], lines = [];
fs.writeFileSync(box + '/ops.mjs', src('steam/ops.ts')); fs.writeFileSync(box + '/steam.mjs', src('steam/index.ts').replace("'./ops.ts'", "'./ops.mjs'"));
const KEY = '0123456789abcdef0123456789abcdef';
globalThis.Deno = {env: {get: k => ({STEAM_API_KEY: KEY, SUPABASE_URL: 'https://db.test', SUPABASE_ANON_KEY: 'pub', SUPABASE_SERVICE_ROLE_KEY: 'sec'})[k]}, serve: h => { handler = h }};
for (const k of ['log', 'warn', 'error']) { const o = console[k]; console[k] = (...a) => typeof a[0] === 'string' && a[0].startsWith('{"at"') ? lines.push(a[0]) : o(...a) }
const real = globalThis.fetch; globalThis.fetch = async (u, i) => { asked.push(String(u)); return reply(String(u), i) };
const J = (o, status = 200) => new Response(JSON.stringify(o), {status});
await import(box + '/steam.mjs');
const send = (body, head = {}) => handler(new Request('https://f.test/steam', {method: 'POST', headers: {origin: 'https://kaatia.com', authorization: 'Bearer x', ...head}, body: JSON.stringify(body)}));
let steamUp = true, me = {id: 'u1'}, old = '2020-01-01T00:00:00Z';
const RPC = {}, said = []; const db = (u, i) => { const n = u.split('/rpc/')[1], b = JSON.parse(i.body); said.push([n, b]); return RPC[n] ? RPC[n](b) : null };
reply = (u, i) => u.includes('/rpc/') ? J(db(u, i)) : u.includes('/auth/v1/user') ? me ? J(me) : J({}, 401) : u.includes('db.test') ? J(u.includes('steam?user_id') && u.includes('select') ? [{steam_id: '1', synced: old}] : []) : steamUp ? J({response: {players: [{personaname: 'P'}], games: [{appid: 1, name: 'G', playtime_forever: 9}], game_count: 1}}) : J({}, 500);
test('nobody gets in without an account', async () => { me = null; assert.equal((await send({action: 'sync'})).status, 401); me = {id: 'u1'} });
test('a refresh works, keeps the caller’s trace, and logs one line of JSON for it', async () => {
  lines = []; const t = 'a'.repeat(32), r = await send({action: 'sync'}, {traceparent: `00-${t}-${'b'.repeat(16)}-01`}); assert.equal(r.status, 200); assert.equal(r.headers.get('x-trace-id'), t);
  const l = JSON.parse(lines.at(-1)); assert.equal(l.trace, t); assert.equal(l.msg, 'request'); assert.ok(l.steps.length >= 4) });
test('Steam failing opens the circuit: it stops being asked, and people get a clear answer', async () => {
  steamUp = false; for (let i = 0; i < 3; i++) await send({action: 'sync'}); asked = []; const r = await send({action: 'sync'}), o = await r.json(); assert.equal(r.status, 503); assert.match(o.error, /trouble right now/); assert.equal(asked.filter(u => u.includes('steampowered')).length, 0) });
test('the circuit closes again after a minute', async () => { const n = Date.now; Date.now = () => n() + 61000; steamUp = true; await send({action: 'sync'}); const r = await send({action: 'sync'}); Date.now = n; assert.equal(r.status, 200) });
test('the Steam key is never logged', () => assert.ok(!lines.join().includes(KEY)));
test('the same key gets the same answer, and the work is done once', async () => {
  const kept = {}; RPC.answer_start = b => kept[b.idem] || (kept[b.idem] = {status: 409, body: {error: 'busy'}}, null); RPC.answer_end = b => { kept[b.idem] = {status: b.code, body: b.answer} };
  const k = {'idempotency-key': '11111111-2222-3333-4444-555555555555'}, a = await send({action: 'sync'}, k); asked = []; const b = await send({action: 'sync'}, k); assert.equal(a.status, 200); assert.deepEqual(await a.json(), await b.json()); assert.equal(asked.filter(u => u.includes('steampowered')).length, 0) });
test('only the worker may refresh somebody else', async () => {
  const user = '11111111-2222-3333-4444-555555555555'; RPC.worker_ok = b => b.token === 'right'; assert.equal((await send({action: 'refresh', user})).status, 404); assert.equal((await send({action: 'refresh', user}, {'x-worker-token': 'wrong'})).status, 404); assert.equal((await send({action: 'refresh', user}, {'x-worker-token': 'right'})).status, 200) });
test('the worker makes a backup it can read back, removes only old backups, and puts a hopeless job aside', async () => {
  fs.writeFileSync(box + '/worker.mjs', src('worker/index.ts').replace("'./ops.ts'", "'./ops.mjs'")); await import(box + '/worker.mjs'); const run = t => handler(new Request('https://f.test/worker', {method: 'POST', headers: {'x-worker-token': t}}));
  assert.equal((await run('wrong')).status, 404);
  const jobs = [{id: 1, tries: 1, job: {do: 'backup', day: '2026-12-28'}}, {id: 2, tries: 1, job: {do: 'nonsense'}}, {id: 3, tries: 2, job: {do: 'steam', user: 'x'}}], store = {}, gone = []; said.length = 0;
  Object.assign(RPC, {job_take: () => jobs.splice(0, 1), backup_read: () => ({profiles: [{a: 'é'}], reviews: [1, 2], made: 'now'})}); const was = reply;
  reply = async (u, i) => { if (u.includes('/storage/')) { const m = i.method || 'GET'; if (u.includes('/list/')) return J([...Array(17)].map((_, n) => ({name: `kaatia-2026-12-${String(n + 10)}.json.gz`})).concat({name: 'keep-me.txt'})); if (m === 'DELETE') { gone.push(...JSON.parse(i.body).prefixes); return J([]) } if (m === 'POST') { store.f = i.body; return J({}) } return new Response(store.f) } if (u.includes('/functions/v1/steam')) return J({}, 500); return was(u, i) };
  assert.equal((await run('right')).status, 202); reply = was; const ends = said.filter(s => s[0] === 'job_end').map(s => s[1]);
  assert.deepEqual(said.find(s => s[0] === 'backup_note')[1].count, 3); assert.deepEqual(gone, ['kaatia-2026-12-12.json.gz', 'kaatia-2026-12-11.json.gz', 'kaatia-2026-12-10.json.gz']);
  assert.deepEqual(ends.map(e => [e.job_id, !!e.why]), [[1, false], [2, true]]) }); // job 3 stays in the queue and is tried again
