/* The server functions themselves, run here against a pretend Steam and database. node --test tests/ops.test.mjs */
import {test} from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const src = f => fs.readFileSync(new URL('../supabase/functions/' + f, import.meta.url), 'utf8');
test('both functions carry the same ops.ts', () => assert.equal(src('steam/ops.ts'), src('platforms/ops.ts')));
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
reply = u => u.includes('/auth/v1/user') ? me ? J(me) : J({}, 401) : u.includes('db.test') ? J(u.includes('steam?user_id') && u.includes('select') ? [{steam_id: '1', synced: old}] : []) : steamUp ? J({response: {players: [{personaname: 'P'}], games: [{appid: 1, name: 'G', playtime_forever: 9}], game_count: 1}}) : J({}, 500);
test('nobody gets in without an account', async () => { me = null; assert.equal((await send({action: 'sync'})).status, 401); me = {id: 'u1'} });
test('a refresh works, keeps the caller’s trace, and logs one line of JSON for it', async () => {
  lines = []; const t = 'a'.repeat(32), r = await send({action: 'sync'}, {traceparent: `00-${t}-${'b'.repeat(16)}-01`}); assert.equal(r.status, 200); assert.equal(r.headers.get('x-trace-id'), t);
  const l = JSON.parse(lines.at(-1)); assert.equal(l.trace, t); assert.equal(l.msg, 'request'); assert.ok(l.steps.length >= 4) });
test('Steam failing opens the circuit: it stops being asked, and people get a clear answer', async () => {
  steamUp = false; for (let i = 0; i < 3; i++) await send({action: 'sync'}); asked = []; const r = await send({action: 'sync'}), o = await r.json(); assert.equal(r.status, 503); assert.match(o.error, /trouble right now/); assert.equal(asked.filter(u => u.includes('steampowered')).length, 0) });
test('the circuit closes again after a minute', async () => { const n = Date.now; Date.now = () => n() + 61000; steamUp = true; await send({action: 'sync'}); const r = await send({action: 'sync'}); Date.now = n; assert.equal(r.status, 200) });
test('the Steam key is never logged', () => assert.ok(!lines.join().includes(KEY)));
