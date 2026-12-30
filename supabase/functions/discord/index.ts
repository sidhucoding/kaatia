/* Answers the buttons in KaaTia's Discord server: accepting the rules, and /post (post.js). Once a minute the database wakes it to follow the role emojis (follow.js).
   Discord signs every request; anything without its signature is refused. Needs the secret DISCORD_BOT_TOKEN. Deployed with verify_jwt off, because Discord can't log in. */
import {look} from './follow.js';
import {MEMBER, PICKS, plain} from './picks.js';
import {form, may, preview, send} from './post.js';
const API = Deno.env.get('DISCORD_API') || 'https://discord.com/api/v10', TOKEN = (Deno.env.get('DISCORD_BOT_TOKEN') || '').trim();
const J = (o: unknown, status = 200) => new Response(JSON.stringify(o), {status, headers: {'content-type': 'application/json'}});
const later = (p: Promise<unknown>) => { const E = (globalThis as any).EdgeRuntime; if (E?.waitUntil) E.waitUntil(p) };
async function ask(method: string, path: string, body?: unknown, bot = true, tries = 0): Promise<any> {
  const r = await fetch(API + path, {method, headers: {...(body instanceof FormData ? {} : {'content-type': 'application/json'}), 'user-agent': 'DiscordBot (https://kaatia.com, 1.0)', ...(bot ? {authorization: 'Bot ' + TOKEN} : {})}, body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000)});
  if ((r.status === 429 || r.status >= 500) && tries < 3) { const o = await r.json().catch(() => ({})); await new Promise(d => setTimeout(d, Math.min(5, o.retry_after || 1) * 1000 + 100)); return ask(method, path, body, bot, tries + 1) }
  /* an answer can overtake the first reply, and Discord doesn't know it yet */
  if (r.status === 404 && path.startsWith('/webhooks/') && tries < 5) { await new Promise(d => setTimeout(d, 300 * (tries + 1))); return ask(method, path, body, bot, tries + 1) }
  if (!r.ok) { const o = await r.json().catch(() => ({})); throw new Error(`${method} ${path.replace(/\/webhooks\/.*/, '/webhooks').replace(/\d{15,}/g, 'id')}: ${r.status} ${o.message || ''}`) }
  return r.status === 204 ? null : r.json();
}
/* who we are, and Discord's public key for checking signatures */
let me: Promise<{id: string, key: CryptoKey}> | null = null;
const hex = (s: string) => Uint8Array.from(s.match(/../g) || [], x => parseInt(x, 16));
const app = () => me ??= ask('GET', '/applications/@me').then(async a => ({id: a.id, key: await crypto.subtle.importKey('raw', hex(a.verify_key), 'Ed25519', false, ['verify'])})).catch(e => { me = null; throw e });
async function signed(q: Request, body: string) {
  const s = q.headers.get('x-signature-ed25519') || '', t = q.headers.get('x-signature-timestamp') || '';
  if (!/^[0-9a-f]{128}$/i.test(s) || !/^\d{9,12}$/.test(t) || Math.abs(Date.now() / 1000 - +t) > 300) return false;
  return crypto.subtle.verify('Ed25519', (await app()).key, hex(s), new TextEncoder().encode(t + body));
}
const known = new Map<string, {at: number, ids: Map<string, string>}>();
async function roles(guild: string) {
  const old = known.get(guild); if (old && Date.now() - old.at < 6e5) return old.ids;
  const L = await ask('GET', `/guilds/${guild}/roles`), ids = new Map<string, string>(L.filter((r: any) => !r.managed && r.permissions === '0').map((r: any) => [plain(r.name), r.id])); known.set(guild, {at: Date.now(), ids}); return ids;
}
/* our own database, for who picked what */
const HOME = Deno.env.get('SUPABASE_URL') || '', ADMIN = (() => { try { const k = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}'); if (k.default) return k.default } catch { /* older projects */ } return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '' })();
async function rpc(name: string, body = {}) { const r = await fetch(`${HOME}/rest/v1/rpc/${name}`, {method: 'POST', headers: {apikey: ADMIN, ...(ADMIN.startsWith('ey') ? {authorization: 'Bearer ' + ADMIN} : {}), 'content-type': 'application/json'}, body: JSON.stringify(body), signal: AbortSignal.timeout(10000)}); if (!r.ok) throw new Error(`database ${name} ${r.status}`); const t = await r.text(); return t ? JSON.parse(t) : null }
const find = (L: any[], name: string) => L.find(c => plain(c.name) === name)?.id;
/* looks every few seconds, for most of a minute */
async function follow(secs = 52, pause = 4) {
  const end = Date.now() + secs * 1000, mine = await ask('GET', '/users/@me/guilds'); if (mine.length !== 1) return; const guild = mine[0].id, channel = find(await ask('GET', `/guilds/${guild}/channels`), 'pick-your-roles'); if (!channel) return;
  const have = await rpc('discord_have'), note = (what: string, who: string, on: boolean) => rpc('discord_note', {what, who, have: on}); let check = Math.floor(Date.now() / 60000) % PICKS.length;
  while (Date.now() < end) { await look({ask, ids: await roles(guild), guild, channel, have, note, check}); check = -1; await new Promise(d => setTimeout(d, pause * 1000)) }
}
Deno.serve(async q => {
  if (q.method === 'GET') return J({ready: !!TOKEN && await app().then(() => true, () => false)});
  if (q.method !== 'POST') return J({error: 'Not allowed'}, 405);
  const key = q.headers.get('x-worker-token'); if (key) { if (!TOKEN || await rpc('worker_ok', {token: key}).catch(() => false) !== true) return new Response('Not found', {status: 404}); const go = follow(+(Deno.env.get('FOLLOW_SECS') ?? 52), +(Deno.env.get('FOLLOW_PAUSE') ?? 4)).catch(e => console.error('discord follow', e.message)); later(go); return J({ok: true}, 202) }
  const body = await q.text(); if (body.length > 1e5 || !TOKEN || !await signed(q, body).catch(() => false)) return new Response('Bad signature', {status: 401});
  const i = JSON.parse(body); if (i.type === 1) return J({type: 1});
  const no = (content: string) => J({type: 4, data: {flags: 64, content}});
  if (![2, 3, 5].includes(i.type) || !i.guild_id || !i.member) return no('That doesn’t work here.');
  if (i.type === 2) { const o = Object.fromEntries((i.data.options || []).map((x: any) => [x.name, x.value])); return i.data.name !== 'post' ? no('That command is out of date.') : !may(i) ? no('Only the team can post as KaaTia.') : J(form(o.channel, o.ping)) }
  const [what, more, extra] = i.data.custom_id.split(':'), hook = `/webhooks/${i.application_id}/${i.token}`, user = i.member.user.id, quiet = {allowed_mentions: {parse: []}};
  const edit = (data: any) => ask('PATCH', hook + '/messages/@original', data instanceof FormData ? data : {...quiet, ...data}, false);
  const sorry = (e: Error) => { console.error('discord', what, e.message); return ask('POST', hook, {...quiet, flags: 64, content: 'That didn’t work. Please try again in a minute. If it keeps happening, write to support@kaatia.com.'}, false).catch(() => {}) };
  if (['post', 'send', 'drop'].includes(what)) {
    if (!may(i)) return no('Only the team can post as KaaTia.');
    if (what === 'drop') return J({type: 7, data: {content: 'Cancelled. Nothing was posted.', embeds: [], components: [], attachments: []}});
    if (what === 'post') { later(preview(i, more, extra || '', edit).catch(sorry)); return J({type: 5, data: {flags: 64}}) }
    later(send(i, more, extra || '', {ask, edit, roles}).catch(sorry)); return J({type: 7, data: {content: 'Posting…', components: []}});
  }
  if (what === 'later') return J({type: 7, data: {content: `No problem. The roles are in ${/^\d+$/.test(more || '') ? `<#${more}>` : 'pick-your-roles'} whenever you like.${/^\d+$/.test(extra || '') ? ` Come and say hi in <#${extra}>.` : ''}`, components: []}});
  if (what !== 'accept') return no('That button is out of date. Roles are in the pick-your-roles channel now.');
  later((async () => {
    const ids = await roles(i.guild_id), id = ids.get(plain(MEMBER)); if (!id) throw new Error('no Member role');
    const had = i.member.roles.includes(id); if (!had) await ask('PUT', `/guilds/${i.guild_id}/members/${user}/roles/${id}`);
    const L = await ask('GET', `/guilds/${i.guild_id}/channels`), hall = find(L, 'introductions'), door = find(L, 'pick-your-roles'), at = (c: string) => `https://discord.com/channels/${i.guild_id}/${c}`;
    await edit({content: `**${had ? 'You’re already in.' : 'Thank you, you’re in!'}** Every channel is open to you now.${door ? `\n\n**Do you want to pick your roles?** They show on your profile card, so people can see what you play.` : ''}${hall ? `\n\nAfter that, come and say hi in <#${hall}>.` : ''}`, components: [{type: 1, components: [...(door ? [{type: 2, style: 5, label: 'Yes, pick my roles', url: at(door)}] : []), ...(hall ? [{type: 2, style: 5, label: 'Introduce yourself', url: at(hall)}] : []), {type: 2, style: 2, label: 'Not now', custom_id: `later:${door || ''}:${hall || ''}`}]}]});
    /* somebody who was here before gets back what they had picked */
    if (!had && HOME) for (const [k, L] of Object.entries(await rpc('discord_have') as Record<string, string[]>)) { const r = ids.get(k.split(':')[1]); if (r && L.includes(user)) await ask('PUT', `/guilds/${i.guild_id}/members/${user}/roles/${r}`) }
  })().catch(sorry)); return J({type: 5, data: {flags: 64}});
});
