/* Builds KaaTia's Discord server: roles, channels, rules, welcome, moderation and the invite link.
   Run it from GitHub: Actions > Set up Discord > Run workflow. It needs the secret DISCORD_BOT_TOKEN. The channels and texts are in server.mjs.
   Safe to run again: it looks for what is already there, changes that, and adds what is missing. It never deletes anything, except the bot's own old messages (OLD_RULES).
   daily.mjs keeps the website channel, the duels and the news fresh. */
import fs from 'node:fs';
import {MEMBER} from '../../supabase/functions/discord/picks.js';
import {COMMANDS} from '../../supabase/functions/discord/post.js';
import {TOKEN, ask, plain, put, say} from './api.mjs';
import {ABOUT, AREAS, FILTERS, P, POSTS, ROLES, OLD_RULES, ROLE_POSTS, sum} from './server.mjs';
const DOOR = process.env.DISCORD_DOOR || 'https://nuusqaloznxjunlszhzm.supabase.co/functions/v1/discord';
const soft = async (what, f) => { try { const r = await f(); console.log('Done: ' + what); return r } catch (e) { missed.push(`${what} (${e.message})`); console.log('Skipped: ' + missed.at(-1)) } }, missed = [];
/* the messages. This part works without Administrator */
async function texts(C, bot) {
  for (const [name, {art, pin, ...post}] of Object.entries(POSTS(C))) await soft('message in ' + name, async () => {
    if (art) post.embeds = [{color: post.embeds[0].color, image: {url: 'attachment://' + art}}, ...post.embeds];
    const m = await put(C[name], bot.id, post, art ? [art] : []); if (pin && !m.pinned) await ask('PUT', `/channels/${C[name]}/messages/pins/${m.id}`).catch(() => ask('PUT', `/channels/${C[name]}/pins/${m.id}`));
  });

  /* nobody can add other emojis there, so these are the only ones */
  for (const {marks, post} of ROLE_POSTS) await soft('roles: ' + post.embeds[0].title, async () => {
    const c = C['pick-your-roles'], m = await put(c, bot.id, post), bare = e => e.replace(/\ufe0f/g, ''); for (const e of marks) if (!m.reactions?.some(r => r.me && bare(r.emoji.name) === bare(e))) await ask('PUT', `/channels/${c}/messages/${m.id}/reactions/${encodeURIComponent(e)}/@me`);
    if (!m.pinned) await ask('PUT', `/channels/${c}/messages/pins/${m.id}`).catch(() => ask('PUT', `/channels/${c}/pins/${m.id}`));
  });
  await soft('tidying the rules channel', async () => { for (const m of await ask('GET', `/channels/${C.rules}/messages?limit=50`)) if (m.author.id === bot.id && m.embeds?.length === 1 && OLD_RULES.includes(m.embeds[0].title)) await ask('DELETE', `/channels/${C.rules}/messages/${m.id}`) });
}
async function main() {
  if (!TOKEN) throw new Error('The secret DISCORD_BOT_TOKEN is missing. Add it in the repository under Settings > Secrets and variables > Actions.');
  const bot = await ask('GET', '/users/@me').catch(e => { throw e.status === 401 ? new Error('Discord didn’t accept the bot token. Make a new one (Bot > Reset Token) and save it again.') : e }), mine = await ask('GET', '/users/@me/guilds');
  const add = `https://discord.com/oauth2/authorize?client_id=${(await ask('GET', '/oauth2/applications/@me')).id}&scope=bot&permissions=8`;
  if (!mine.length) { say(`**The bot isn’t in a server yet.** Open this link, choose your new server, press Authorize, then run this again:\n\n${add}`); return }
  const pick = process.env.DISCORD_SERVER ? mine.filter(g => g.id === process.env.DISCORD_SERVER) : mine; if (pick.length !== 1) throw new Error('The bot is in more than one server. Remove it from the others first, so nothing is changed in the wrong one.');
  const id = pick[0].id, G = '/guilds/' + id; 
  if (!(BigInt(pick[0].permissions) & 8n)) {
    const have = await ask('GET', G + '/channels'), C = {}; for (const c of AREAS.flatMap(a => a.list)) C[c.name] = have.find(x => plain(x.name) === plain(c.name))?.id;
    if (Object.values(C).some(x => !x)) throw new Error(`The bot needs Administrator to add channels. Open this link again and leave the box ticked: ${add}`);
    await texts(C, bot); say('The messages are up to date. Channels, roles and settings were left alone, because the bot has no Administrator.'); if (missed.length) { say('These parts didn’t work:\n- ' + missed.join('\n- ')); process.exitCode = 1 } return;
  }
  let all = await ask('GET', G + '/channels'); const known = new Set(AREAS.flatMap(a => [a.name, a.was, ...a.list.flatMap(c => [c.name, c.was])]).filter(Boolean).map(plain)), other = all.filter(c => !known.has(plain(c.name))); if (other.length > 5 && process.env.FORCE !== 'true') throw new Error(`This server already has ${other.length} channels of its own, so nothing was changed. Is it the right one?`);

  /* the buttons must work before any channel is hidden, or nobody could get in */
  const door = await fetch(DOOR, {signal: AbortSignal.timeout(20000)}).then(r => r.json()).catch(() => ({})); if (!door.ready) throw new Error('The part that answers the buttons isn’t ready, so nothing was changed. Does Supabase have the current bot token (Edge Functions > Secrets > DISCORD_BOT_TOKEN)?');
  await ask('PATCH', '/applications/@me', {interactions_endpoint_url: DOOR}); console.log('Done: buttons');

  const roles = await ask('GET', G + '/roles'), R = {}; for (const r of ROLES) { const old = roles.find(x => !x.managed && plain(x.name) === plain(r.name)), body = {permissions: '0', hoist: false, mentionable: false, ...r}; R[r.name] = (old ? await ask('PATCH', `${G}/roles/${old.id}`, body) : await ask('POST', G + '/roles', body)).id }
  const base = roles.find(r => r.id === id); await ask('PATCH', `${G}/roles/${id}`, {permissions: String(BigInt(base.permissions) & ~(P.everyone | P.manage | P.channels | P.guild | P.kick | P.ban | 8n))}); console.log('Done: roles');

  /* the bot keeps its own way in, so it can still write in read-only and team channels */
  const lock = (c, a) => {
    const team = {id: R.Moderator, type: 0, allow: sum('view', 'send', 'history'), deny: '0'}, us = {id: bot.id, type: 1, allow: sum('view', 'send', 'history', 'embed', 'attach', 'polls', 'everyone', ...(c?.emojis ? ['react', 'manage'] : [])), deny: '0'}, quiet = c?.read ? ['send', 'newthread', 'sendthread'] : [];
    if (a.secret) return [{id, type: 0, allow: '0', deny: sum('view')}, team, us];
    if (c?.first) return [{id, type: 0, allow: sum('view', 'history'), deny: sum(...quiet)}, team, us];
    return [{id, type: 0, allow: '0', deny: sum('view', ...quiet, ...(c?.emojis ? ['react'] : []))}, {id: R[MEMBER], type: 0, allow: sum('view'), deny: '0'}, team, us] };
  /* Discord's own welcome questions need channels that are open to everybody, so they make way for the button */
  await ask('PUT', G + '/onboarding', {enabled: false, prompts: [], default_channel_ids: [], mode: 0}); console.log('Done: welcome questions off');
  const C = {}, make = async (name, type, was, body) => { const fits = c => type === 4 ? c.type === 4 : type === 2 ? c.type === 2 : c.type === 0 || c.type === 5, old = all.find(c => fits(c) && plain(c.name) === plain(name)) || (was && all.find(c => fits(c) && plain(c.name) === plain(was))); return old ? ask('PATCH', '/channels/' + old.id, {name, ...body}) : ask('POST', G + '/channels', {name, type, ...body}) };
  for (const [i, a] of AREAS.entries()) {
    const top = await make(a.name, 4, a.was, {position: i, permission_overwrites: lock(null, a)});
    for (const [n, c] of a.list.entries()) { const x = await make(`${c.e}・${c.name}`, c.voice ? 2 : 0, c.was, {parent_id: top.id, position: n, permission_overwrites: lock(c, a), ...(c.voice ? {user_limit: c.limit || 0} : {topic: c.topic, rate_limit_per_user: c.slow || 0})}); C[c.name] = x.id }
  }
  console.log('Done: channels');

  const art = n => 'data:image/png;base64,' + fs.readFileSync(new URL(`./art/${n}.png`, import.meta.url)).toString('base64'), icon = art('icon'), g = await ask('GET', G);
  await soft('name, picture and safety settings', () => ask('PATCH', G, {name: 'KaaTia', icon, verification_level: 2, explicit_content_filter: 2, default_message_notifications: 1, system_channel_id: C.general, afk_channel_id: null}));
  await soft('the bot’s own profile card', async () => { if (!bot.avatar) await ask('PATCH', '/users/@me', {avatar: icon}); await ask('PATCH', '/applications/@me', {description: ABOUT, tags: ['gaming', 'games', 'community', 'polls', 'news']}) });
  await soft('the bot’s banner', async () => { if (!bot.banner) await ask('PATCH', '/users/@me', {banner: art('bot-banner')}); else console.log('The bot already has a banner, so it stays.') });
  await soft('the /post command', async () => ask('PUT', `/applications/${(await ask('GET', '/oauth2/applications/@me')).id}/guilds/${id}/commands`, COMMANDS));
  await soft('community features', () => ask('PATCH', G, {features: [...new Set([...g.features, 'COMMUNITY'])], rules_channel_id: C.rules, public_updates_channel_id: C['mod-alerts'], verification_level: 2, explicit_content_filter: 2, preferred_locale: 'en-US', description: 'Crown the greatest games, two at a time. The community of kaatia.com.'}));
  await soft('announcement channel people can follow', async () => { const x = all.find(c => c.id === C.announcements); if (x?.type !== 5) await ask('PATCH', '/channels/' + C.announcements, {type: 5}) });

  await texts(C, bot);
  await soft('automatic moderation', async () => { const have = await ask('GET', G + '/auto-moderation/rules'); for (const f of FILTERS(C['mod-alerts'])) { const old = have.find(r => r.name === f.name || r.trigger_type === f.trigger_type), {trigger_type, ...rest} = {...f, event_type: 1, enabled: true, exempt_roles: [R.Moderator]}; const make = () => ask('POST', G + '/auto-moderation/rules', {trigger_type, ...rest}); /* a new server lists starter rules that don't really exist yet */ await (old ? ask('PATCH', `${G}/auto-moderation/rules/${old.id}`, rest).catch(e => { if (/404/.test(e.message)) return make(); throw e }) : make()) } });

  /* one invite that never runs out, for the website */
  const old = (await ask('GET', G + '/invites')).find(i => i.inviter?.id === bot.id && !i.max_age && !i.max_uses), code = (old || await ask('POST', `/channels/${C.welcome}/invites`, {max_age: 0, max_uses: 0, unique: true})).code;
  say(`**Your Discord server is ready.**\n\nInvite link for the website: https://discord.gg/${code}`);
  if (missed.length) say('These parts didn’t work:\n- ' + missed.join('\n- '));
  say('Last step: the bot stays, to refresh the channels every day, but it no longer needs full control. In Discord, open **Server settings > Roles**, choose the bot’s own role, switch **Manage Roles** on (it hands out the roles), and switch **Administrator** off.');
  if (missed.length) process.exitCode = 1;
}
main().catch(e => { say('**Stopped.** ' + e.message); process.exitCode = 1 });
