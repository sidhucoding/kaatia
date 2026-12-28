// What every server function shares: logs a machine can read, OpenTelemetry traces, time limits and circuit breakers.
// The same file sits next to each function, because each one is uploaded on its own. tests/ops.test.mjs checks that they match.
// @ts-nocheck
import {AsyncLocalStorage} from 'node:async_hooks';
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, '0')).join('');
const here = new AsyncLocalStorage(), env = k => globalThis.Deno?.env.get(k) || '';
/* one line of JSON each, with the id of the request it belongs to. Never put keys, addresses with keys, or people's details in here */
export const log = (level, msg, more = {}) => { const s = here.getStore(); console[level === 'error' ? 'error' : level === 'warn' ? 'warn' : 'log'](JSON.stringify({at: new Date().toISOString(), level, service: s?.service, trace: s?.trace, span: s?.span, msg, ...more})) };
/* a step that is timed and belongs to the step around it */
export async function step(name, attrs, work) {
  const up = here.getStore(); if (!up) return work();
  const me = {...up, span: hex(8)}, at = Date.now(); let ok = true;
  try { return await here.run(me, work) } catch (e) { ok = !!e.status && e.status < 500; throw e } finally { up.spans.push({trace: up.trace, span: me.span, parent: up.span, name, service: up.service, started: at, ms: Date.now() - at, ok, attrs}) }
}
/* spans go to any OpenTelemetry collector whose address is saved as OTEL_EXPORTER_OTLP_ENDPOINT (and OTEL_EXPORTER_OTLP_HEADERS). Without one they stay in the logs */
const attr = o => Object.entries(o || {}).map(([key, v]) => ({key, value: typeof v === 'number' ? {doubleValue: v} : {stringValue: String(v)}}));
export const otlp = (service, spans) => ({resourceSpans: [{resource: {attributes: attr({'service.name': 'kaatia-' + service})}, scopeSpans: [{scope: {name: 'kaatia'}, spans: spans.map(s => ({traceId: s.trace, spanId: s.span, parentSpanId: s.parent || '', name: s.name, kind: s.parent ? 3 : 2, startTimeUnixNano: s.started + '000000', endTimeUnixNano: s.started + s.ms + '000000', attributes: attr(s.attrs), status: {code: s.ok ? 1 : 2}}))}]}]});
async function send(service, spans) {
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
    if (req.method !== 'OPTIONS') { log(r.status >= 500 ? 'error' : 'info', 'request', {method: req.method, status: r.status, ms, steps: s.spans.slice(0, -1).map(x => [x.name, x.ms, x.ok])}); const go = send(service, s.spans); if (globalThis.EdgeRuntime?.waitUntil) EdgeRuntime.waitUntil(go); else await go }
    return r;
  });
}
/* a circuit breaker: five failures in a row and the service is left alone for a minute. Then one request tries it, and decides */
const B = new Map(), MOST = 5, REST = 60000;
export class Resting extends Error { constructor(who) { super(who + ' is resting'); this.who = who } }
export async function call(who, name, url, init = {}, ms = 12000) {
  const b = B.get(who) || {fails: 0, until: 0}; B.set(who, b);
  if (b.fails >= MOST) { if (Date.now() < b.until) throw new Resting(who); b.until = Date.now() + ms } // this one is the try; the rest keep waiting
  const good = () => { if (b.fails >= MOST) log('info', 'circuit closed', {who}); b.fails = 0 }, bad = why => { if (++b.fails >= MOST) { b.until = Date.now() + REST; log('error', 'circuit open', {who, why}) } };
  return step(`${who} ${name}`, {'peer.service': who}, async () => {
    let r; try { r = await fetch(url, {...init, signal: AbortSignal.timeout(ms)}) } catch (e) { bad(e.name); log('warn', 'no answer', {who, name, why: e.name}); throw e }
    if (r.status >= 500 || r.status === 429) { bad(r.status); log('warn', 'bad answer', {who, name, status: r.status}) } else good();
    return r;
  });
}
