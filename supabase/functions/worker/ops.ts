// What every server function shares: logs a machine can read, OpenTelemetry traces, time limits and circuit breakers.
// The same file sits next to each function, because each one is uploaded on its own. tests/ops.test.mjs checks that they match.
// @ts-nocheck
import {AsyncLocalStorage} from 'node:async_hooks';
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const here = new AsyncLocalStorage(), env = k => globalThis.Deno?.env.get(k) || '';
/* one line of JSON each, with the id of the request it belongs to. Never put keys, addresses with keys, or people's details in here */
export const log = (level, msg, more = {}) => { const s = here.getStore(); console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](JSON.stringify({at: new Date().toISOString(), level, service: s?.service, trace: s?.trace, span: s?.span, msg, ...more})) };
/* asks the database to run one of its own functions. Kept apart from call(), because the breakers and traces use it themselves */
const key = () => { try { const k = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}'); if (k.default) return k.default } catch { /* older projects */ } return env('SUPABASE_SERVICE_ROLE_KEY') };
export async function rpc(name, body = {}, ms = 8000) {
  const k = key(), r = await fetch(`${env('SUPABASE_URL')}/rest/v1/rpc/${name}`, {method: 'POST', headers: {apikey: k, ...(k.startsWith('ey') ? {authorization: 'Bearer ' + k} : {}), 'content-type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(ms)}), t = await r.text();
  if (!r.ok) throw new Error(`${name} ${r.status} ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null;
}
const later = p => globalThis.EdgeRuntime?.waitUntil ? EdgeRuntime.waitUntil(p) : p;
/* a step that is timed and belongs to the step around it */
export async function step(name, attrs, work) {
  const up = here.getStore(); if (!up) return work();
  const me = {...up, span: hex(8)}, at = Date.now(); let ok = true;
  try { return await here.run(me, work) } catch (e) { ok = !!e.status && e.status < 500; throw e } finally { up.spans.push({trace: up.trace, span: me.span, parent: up.span, name, service: up.service, started: at, ms: Date.now() - at, ok, attrs}) }
}
/* spans are kept in the database for 14 days, for the admin page. They also go to any OpenTelemetry collector whose address is saved as OTEL_EXPORTER_OTLP_ENDPOINT (and OTEL_EXPORTER_OTLP_HEADERS) */
const attr = o => Object.entries(o || {}).map(([key, v]) => ({key, value: typeof v === 'number' ? {doubleValue: v} : {stringValue: String(v)}}));
export const otlp = (service, spans) => ({resourceSpans: [{resource: {attributes: attr({'service.name': 'kaatia-' + service})}, scopeSpans: [{scope: {name: 'kaatia'}, spans: spans.map(s => ({traceId: s.trace, spanId: s.span, parentSpanId: s.parent || '', name: s.name, kind: s.parent ? 3 : 2, startTimeUnixNano: s.started + '000000', endTimeUnixNano: s.started + s.ms + '000000', attributes: attr(s.attrs), status: {code: s.ok ? 1 : 2}}))}]}]});
async function send(service, spans) {
  await rpc('spans_add', {list: spans.map(s => ({...s, parent: s.parent || null, started: new Date(s.started).toISOString(), attrs: s.attrs || {}}))}).catch(() => {});
  const to = env('OTEL_EXPORTER_OTLP_ENDPOINT'); if (!/^https:\/\//.test(to)) return;
  const headers = {'content-type': 'application/json'}; for (const p of env('OTEL_EXPORTER_OTLP_HEADERS').split(',')) { const i = p.indexOf('='); if (i > 0) headers[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()) }
  try { await fetch(to.replace(/\/$/, '') + '/v1/traces', {method: 'POST', headers, body: JSON.stringify(otlp(service, spans)), signal: AbortSignal.timeout(5000)}) } catch { /* tracing never gets in the way */ }
}
/* wraps a whole request: joins the caller's trace if there is one, and writes one summary line at the end */
export async function traced(service, req, work) {
  const p = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/.exec(req.headers.get('traceparent') || ''), s = {service, trace: p?.[1] || hex(16), span: hex(8), spans: []}, at = Date.now();
  return here.run(s, async () => {
    const r = await work(), ms = Date.now() - at; r.headers.set('x-trace-id', s.trace);
    s.spans.push({trace: s.trace, span: s.span, parent: p?.[2], name: `${req.method} ${service}`, service, started: at, ms, ok: r.status < 500, attrs: {'http.response.status_code': r.status}});
    if (req.method !== 'OPTIONS') { log(r.status >= 500 ? 'error' : 'info', 'request', {method: req.method, status: r.status, ms, steps: s.spans.slice(0, -1).map(x => [x.name, x.ms, x.ok])}); await later(send(service, s.spans)) }
    return r;
  });
}
/* the same key from the same person gets the answer the first request got, so a retry after a lost connection does nothing twice */
export async function once(req, user, answer, work) {
  const k = req.headers.get('idempotency-key') || ''; if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(k)) return work();
  const old = await rpc('answer_start', {who: user, idem: k}).catch(() => null); if (old) return answer(old.body, old.status);
  let r; try { r = await work() } catch (e) { await rpc('answer_end', {who: user, idem: k, code: 500, answer: {}}).catch(() => {}); throw e }
  await rpc('answer_end', {who: user, idem: k, code: r.status, answer: await r.clone().json()}).catch(() => {}); return r;
}
/* a circuit breaker: five failures in a row and the service is left alone for a minute. Then one request tries it, and decides.
   For outside services every copy of the function shares one breaker, kept in the database and looked at once every 15 seconds */
const B = new Map(), MOST = 5, REST = 60000, OURS = /^(database|accounts|files|steam|platforms)$/;
export class Resting extends Error { constructor(who) { super(who + ' is resting'); this.who = who } }
export async function call(who, name, url, init = {}, ms = 12000) {
  const b = B.get(who) || {fails: 0, until: 0, asked: 0, tell: false}; B.set(who, b); const shared = ms !== 60000 && !(OURS.test(who) && url.startsWith(env('SUPABASE_URL')));
  if (shared && Date.now() - b.asked > 15000) { b.asked = Date.now(); b.tell = true; if (await rpc('breaker_ok', {service: who}, 3000).catch(() => true) === false) { b.asked = 0; throw new Resting(who) } }
  if (b.fails >= MOST) { if (Date.now() < b.until) throw new Resting(who); b.until = Date.now() + ms } // this one is the try; the rest keep waiting
  const good = () => { if (b.fails >= MOST) log('info', 'circuit closed', {who}); b.fails = 0; if (shared && b.tell) { b.tell = false; later(rpc('breaker_note', {service: who, good: true}, 3000).catch(() => {})) } }, bad = why => { if (shared) { b.tell = true; later(rpc('breaker_note', {service: who, good: false}, 3000).catch(() => {})) } if (++b.fails >= MOST) { b.until = Date.now() + REST; log('error', 'circuit open', {who, why}) } };
  return step(`${who} ${name}`, {'peer.service': who}, async () => {
    let r; try { r = await fetch(url, {...init, signal: AbortSignal.timeout(ms)}) } catch (e) { bad(e.name); log('warn', 'no answer', {who, name, why: e.name}); throw e }
    if (r.status >= 500 || r.status === 429) { bad(r.status); log('warn', 'bad answer', {who, name, status: r.status}) } else good();
    return r;
  });
}
