/* Answers the buttons in KaaTia's Discord server: accepting the rules, picking roles, and /post (post.js).
   Discord signs every request; anything without its signature is refused. Needs the secret DISCORD_BOT_TOKEN. Deployed with verify_jwt off, because Discord can't log in. */
import {MEMBER, PICKS, green, halfOf, panel, plain} from './picks.js';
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
Deno.serve(async q => {
  if (q.method === 'GET') return J({ready: !!TOKEN && await app().then(() => true, () => false)});
  if (q.method !== 'POST') return J({error: 'Not allowed'}, 405);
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
  /* 64 = only they can see it, 32768 = the newer kind of message, with text between the buttons */
  const OWN = 64 | 32768, yours = (ids: Map<string, string>, L = i.member.roles) => new Set([...ids].filter(([, id]) => L.includes(id)).map(([n]) => n));
  if (what === 'accept') {
    later((async () => {
      const ids = await roles(i.guild_id), id = ids.get(plain(MEMBER)); if (!id) throw new Error('no Member role');
      const had = i.member.roles.includes(id); if (!had) await ask('PUT', `/guilds/${i.guild_id}/members/${user}/roles/${id}`);
      const hall = /^\d+$/.test(more || '') ? more : (await ask('GET', `/guilds/${i.guild_id}/channels`)).find((c: any) => plain(c.name) === 'introductions')?.id;
      await edit({content: `**${had ? 'You’re already in.' : 'Thank you, you’re in!'}** Every channel is open to you now.\n\n**First stop:** say hi in ${hall ? `<#${hall}>` : 'introductions'} and tell us what you’re playing.\n**Then:** pick your roles here. Green ones are yours, and they show on your profile card. You can change them any time with **Pick your roles** under the rules.`, components: hall ? [{type: 1, components: [{type: 2, style: 5, label: 'Introduce yourself', url: `https://discord.com/channels/${i.guild_id}/${hall}`}]}] : []});
      const on = yours(ids); for (const n of [0, 1]) await ask('POST', hook, {...quiet, flags: OWN, components: panel(n, on)}, false);
    })().catch(sorry)); return J({type: 5, data: {flags: 64}});
  }
  if (what === 'roles') {
    const ids = await roles(i.guild_id).catch(() => null); if (!ids) return no('That didn’t work. Please try again in a minute.');
    const on = yours(ids); if (!on.has(plain(MEMBER))) return no('**Accept the rules first,** with the green button next to this one.');
    later(ask('POST', hook, {...quiet, flags: OWN, components: panel(1, on)}, false).catch(sorry)); return J({type: 4, data: {...quiet, flags: OWN, components: panel(0, on)}});
  }
  /* a role: the button changes colour at once, in the same message, and the role follows. If that fails, the colours go back to what is true */
  const p: any = PICKS.find(p => p.id === more), all: string[] = p?.list.map(([, n]: string[]) => plain(n)) || []; if (what !== 'role' || !all.includes(extra) || !((i.message?.flags || 0) & 32768)) return no('That button is out of date. Press **Pick your roles** under the rules.');
  const on = green(i.message.components), off = on.has(extra), drop = off ? [extra] : p.one ? all.filter(n => on.has(n)) : []; for (const n of drop) on.delete(n); if (!off) on.add(extra);
  later((async () => {
    const ids = await roles(i.guild_id), at = (n: string) => { if (!ids.get(n)) throw new Error('no role ' + n); return `/guilds/${i.guild_id}/members/${user}/roles/${ids.get(n)}` };
    for (const n of drop) await ask('DELETE', at(n)); if (!off) await ask('PUT', at(extra));
  })().catch(async e => { await sorry(e); const ids = await roles(i.guild_id), now = await ask('GET', `/guilds/${i.guild_id}/members/${user}`); await edit({components: panel(halfOf(more), yours(ids, now.roles))}) }).catch(() => {}));
  return J({type: 7, data: {components: panel(halfOf(more), on)}});
});
