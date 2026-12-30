/* Builds KaaTia's Discord server: roles, channels, rules, welcome, moderation and the invite link.
   Run it from GitHub: Actions > Set up Discord > Run workflow. It needs the secret DISCORD_BOT_TOKEN.
   Safe to run again: it looks for what is already there, changes that, and adds what is missing. It never deletes anything.
   Change the text below and run it again to update the server. */
import fs from 'node:fs';
const API = process.env.DISCORD_API || 'https://discord.com/api/v10', TOKEN = (process.env.DISCORD_BOT_TOKEN || '').trim(), SITE = 'https://kaatia.com/', GOLD = 0xecca8a, SEA = 0x93c4b8, CORAL = 0xe39b80;
const wait = ms => new Promise(r => setTimeout(r, ms)), P = {invite: 1n << 0n, kick: 1n << 1n, ban: 1n << 2n, channels: 1n << 4n, guild: 1n << 5n, audit: 1n << 7n, view: 1n << 10n, send: 1n << 11n, manage: 1n << 13n, history: 1n << 16n, everyone: 1n << 17n, connect: 1n << 20n, mute: 1n << 22n, deafen: 1n << 23n, move: 1n << 24n, nicks: 1n << 27n, threads: 1n << 34n, newthread: 1n << 35n, sendthread: 1n << 38n, timeout: 1n << 40n}, sum = (...k) => String(k.reduce((a, x) => a | P[x], 0n));

/* ---- what the server looks like ---- */
const ROLES = [
  {name: 'Moderator', color: GOLD, hoist: true, permissions: sum('kick', 'ban', 'audit', 'manage', 'mute', 'deafen', 'move', 'nicks', 'threads', 'timeout')},
  {name: 'PC', color: 0x9fb8d6}, {name: 'PlayStation', color: 0x8fa3d9}, {name: 'Xbox', color: 0x9cc79a}, {name: 'Nintendo', color: CORAL}, {name: 'Mobile', color: 0xc9a5cf},
  {name: 'News pings', color: SEA}, {name: 'Event pings', color: SEA}
];
/* was = the names Discord gives a new server's own channels, so those are reused. read = only the team can write */
const AREAS = [
  {name: 'Start here', list: [{name: 'welcome', read: 1, topic: 'What this server is, and where to go first.'}, {name: 'rules', read: 1, topic: 'Short, fair, and the same for everyone.'}, {name: 'announcements', read: 1, news: 1, topic: 'New features on kaatia.com and big gaming news. Press Follow to get them in your own server.'}]},
  {name: 'Community', was: 'Text Channels', list: [{name: 'general', was: 'general', topic: 'Talk about anything to do with games.'}, {name: 'introductions', topic: 'Say hi: your favourite game, what you play on, and what you’re playing now.'}, {name: 'this-or-that', topic: 'Two games, one winner. Defend your picks from the arenas on kaatia.com.', slow: 5}, {name: 'screenshots-and-clips', topic: 'Your best moments. Hide spoilers with ||two bars|| on each side.', slow: 5}]},
  {name: 'Games', list: [{name: 'looking-for-group', topic: 'Find people to play with. Say the game, platform, region and time.', slow: 30}, {name: 'what-to-play-next', topic: 'Ask for a recommendation, or give one.'}, {name: 'gta-6', topic: 'Everything GTA VI. Mark story spoilers.'}, {name: 'news-and-esports', topic: 'Releases, tournaments and streams worth watching.'}]},
  {name: 'KaaTia', list: [{name: 'help-and-ideas', topic: 'Something broken, or an idea for the site? Vote on ideas at kaatia.com/feedback'}]},
  {name: 'Voice', was: 'Voice Channels', list: [{name: 'Lounge', was: 'General', voice: 1}, {name: 'Squad 1', voice: 1, limit: 4}, {name: 'Squad 2', voice: 1, limit: 4}]},
  {name: 'Team', secret: 1, list: [{name: 'mod-chat', topic: 'For moderators.'}, {name: 'mod-alerts', topic: 'Messages that were stopped automatically, and notices from Discord.'}]}
];
const link = (label, url) => ({type: 2, style: 5, label, url: SITE + url}), row = (...b) => [{type: 1, components: b}];
const POSTS = c => ({
  welcome: {embeds: [{color: GOLD, title: 'Welcome to KaaTia', description: `Crown the greatest games, two at a time. This is where the arguments happen.\n\n**Start with these**\n<#${c.rules}> Read this first. It takes a minute.\n<#${c.introductions}> Tell us what you play.\n<#${c['this-or-that']}> Defend your picks.\n<#${c['looking-for-group']}> Find people to play with.\n<#${c['help-and-ideas']}> Get help with the site, or suggest something.\n\nYou can choose your platforms and news pings under **Channels & Roles** at the top of the channel list.`}], components: row(link('Open KaaTia', ''), link('Play an arena', 'arenas'), link('Take a quiz', 'arenas#quiz'))},
  rules: {embeds: [{color: SEA, title: 'Rules', description: ['**Be kind.** Argue about games, not about people. No harassment, threats, hate or slurs.', '**Keep it clean.** Nothing sexual, violent or shocking. People as young as 13 are here.', '**No spam or selling.** That includes invites, referral links and unasked-for private messages.', '**Mark spoilers.** Put ||two bars|| on each side, and say which game it is.', '**No cheats, hacks or pirated games.**', '**Protect your privacy, and everyone else’s.** Don’t share real names, addresses, accounts or passwords. Nobody from KaaTia will ever ask for your password.', '**Use the right channel,** and listen to the moderators.'].map((r, i) => `${i + 1}. ${r}`).join('\n\n') + '\n\nYou must be at least 13, or older if your country says so. Moderators can remove messages, pause someone’s chat, or ban them. If you see a problem, tell a moderator.'}], components: row(link('Terms of the website', 'terms'), link('Privacy policy', 'privacy'))},
  'help-and-ideas': {embeds: [{color: CORAL, title: 'Help and ideas', description: '**Something broken?** Say which page, which device, and what happened. A screenshot helps, but hide your email address first.\n\n**Have an idea?** Post it on the feedback board, where everyone can vote for it.\n\n**A problem with your account?** Don’t post it here. Write to support@kaatia.com.'}], components: row(link('Feedback board', 'feedback'), link('What’s new', 'changelog'))}
});
const FILTERS = team => [
  {name: 'Slurs and sexual content', trigger_type: 4, trigger_metadata: {presets: [2, 3], allow_list: []}, actions: [{type: 1, metadata: {custom_message: 'That goes against the rules. Please keep it friendly.'}}, {type: 2, metadata: {channel_id: team}}]},
  {name: 'Spam', trigger_type: 3, trigger_metadata: {}, actions: [{type: 1, metadata: {}}, {type: 2, metadata: {channel_id: team}}]},
  {name: 'Too many mentions', trigger_type: 5, trigger_metadata: {mention_total_limit: 6, mention_raid_protection_enabled: true}, actions: [{type: 1, metadata: {custom_message: 'That mentions too many people at once.'}}, {type: 2, metadata: {channel_id: team}}, {type: 3, metadata: {duration_seconds: 600}}]}
];

/* ---- building it ---- */
async function ask(method, path, body, tries = 0) {
  const r = await fetch(API + path, {method, headers: {authorization: 'Bot ' + TOKEN, 'user-agent': 'DiscordBot (https://kaatia.com, 1.0)', ...(body ? {'content-type': 'application/json'} : {})}, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20000)});
  if ((r.status === 429 || r.status >= 500) && tries < 6) { const o = await r.json().catch(() => ({})); await wait((o.retry_after || 2) * 1000 + 250); return ask(method, path, body, tries + 1) }
  const t = await r.text(), o = t ? JSON.parse(t) : null; if (!r.ok) throw Object.assign(new Error(`${method} ${path.replace(/\d{15,}/g, 'id')}: ${r.status} ${o?.message || ''} ${o?.errors ? JSON.stringify(o.errors).slice(0, 400) : ''}`), {status: r.status}); return o;
}
const soft = async (what, f) => { try { const r = await f(); console.log('Done: ' + what); return r } catch (e) { missed.push(`${what} (${e.message})`); console.log('Skipped: ' + missed.at(-1)) } }, missed = [];
const say = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n\n') };
async function main() {
  if (!TOKEN) throw new Error('The secret DISCORD_BOT_TOKEN is missing. Add it in the repository under Settings > Secrets and variables > Actions.');
  const bot = await ask('GET', '/users/@me').catch(e => { throw e.status === 401 ? new Error('Discord didn’t accept the bot token. Make a new one (Bot > Reset Token) and save it again.') : e }), mine = await ask('GET', '/users/@me/guilds');
  const add = `https://discord.com/oauth2/authorize?client_id=${(await ask('GET', '/oauth2/applications/@me')).id}&scope=bot&permissions=8`;
  if (!mine.length) { say(`**The bot isn’t in a server yet.** Open this link, choose your new server, press Authorize, then run this again:\n\n${add}`); return }
  const pick = process.env.DISCORD_SERVER ? mine.filter(g => g.id === process.env.DISCORD_SERVER) : mine; if (pick.length !== 1) throw new Error('The bot is in more than one server. Remove it from the others first, so nothing is changed in the wrong one.');
  const id = pick[0].id, G = '/guilds/' + id; if (!(BigInt(pick[0].permissions) & 8n)) throw new Error(`The bot needs Administrator while it builds the server. Open this link again and leave the box ticked: ${add}`);
  let all = await ask('GET', G + '/channels'); const known = new Set(AREAS.flatMap(a => [a.name, a.was, ...a.list.flatMap(c => [c.name, c.was])])), other = all.filter(c => !known.has(c.name)); if (other.length > 5 && process.env.FORCE !== 'true') throw new Error(`This server already has ${other.length} channels of its own, so nothing was changed. Is it the right one?`);
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();

  const roles = await ask('GET', G + '/roles'), R = {}; for (const r of ROLES) { const old = roles.find(x => x.name === r.name), body = {permissions: '0', hoist: false, mentionable: false, ...r}; R[r.name] = (old ? await ask('PATCH', `${G}/roles/${old.id}`, body) : await ask('POST', G + '/roles', body)).id }
  const base = roles.find(r => r.id === id); await ask('PATCH', `${G}/roles/${id}`, {permissions: String(BigInt(base.permissions) & ~(P.everyone | P.manage | P.channels | P.guild | P.kick | P.ban | 8n))}); console.log('Done: roles');

  /* the bot keeps its own way in, so it can still write in read-only and team channels */
  const lock = (c, a) => [...(a.secret ? [{id, type: 0, allow: '0', deny: sum('view')}, {id: R.Moderator, type: 0, allow: sum('view', 'send', 'history'), deny: '0'}] : c?.read ? [{id, type: 0, allow: sum('view', 'history'), deny: sum('send', 'newthread', 'sendthread')}, {id: R.Moderator, type: 0, allow: sum('send'), deny: '0'}] : []), ...(a.secret || c?.read ? [{id: bot.id, type: 1, allow: sum('view', 'send', 'history'), deny: '0'}] : [])];
  const C = {}, make = async (name, type, was, body) => { const fits = c => type === 4 ? c.type === 4 : type === 2 ? c.type === 2 : c.type === 0 || c.type === 5, old = all.find(c => fits(c) && c.name === name) || (was && all.find(c => fits(c) && same(c.name, was))); return old ? ask('PATCH', '/channels/' + old.id, {name, ...body}) : ask('POST', G + '/channels', {name, type, ...body}) };
  for (const [i, a] of AREAS.entries()) {
    const top = await make(a.name, 4, a.was, {position: i, permission_overwrites: lock(null, a)});
    for (const [n, c] of a.list.entries()) { const x = await make(c.name, c.voice ? 2 : 0, c.was, {parent_id: top.id, position: n, permission_overwrites: lock(c, a), ...(c.voice ? {user_limit: c.limit || 0} : {topic: c.topic, rate_limit_per_user: c.slow || 0})}); C[c.name] = x.id }
  }
  console.log('Done: channels');

  const icon = 'data:image/png;base64,' + fs.readFileSync(new URL('./discord-icon.png', import.meta.url)).toString('base64'), g = await ask('GET', G);
  await soft('name, picture and safety settings', () => ask('PATCH', G, {name: 'KaaTia', icon, verification_level: 2, explicit_content_filter: 2, default_message_notifications: 1, system_channel_id: C.general, afk_channel_id: null}));
  await soft('community features', () => ask('PATCH', G, {features: [...new Set([...g.features, 'COMMUNITY'])], rules_channel_id: C.rules, public_updates_channel_id: C['mod-alerts'], verification_level: 2, explicit_content_filter: 2, preferred_locale: 'en-US', description: 'Crown the greatest games, two at a time. The community of kaatia.com.'}));
  await soft('announcement channel people can follow', async () => { const x = all.find(c => c.id === C.announcements); if (x?.type !== 5) await ask('PATCH', '/channels/' + C.announcements, {type: 5}) });

  for (const [name, post] of Object.entries(POSTS(C))) await soft('message in ' + name, async () => { const old = (await ask('GET', `/channels/${C[name]}/messages?limit=50`)).find(m => m.author.id === bot.id && m.embeds?.[0]?.title === post.embeds[0].title); if (old) return ask('PATCH', `/channels/${C[name]}/messages/${old.id}`, post); const m = await ask('POST', `/channels/${C[name]}/messages`, post); if (name === 'help-and-ideas') await ask('PUT', `/channels/${C[name]}/messages/pins/${m.id}`).catch(() => ask('PUT', `/channels/${C[name]}/pins/${m.id}`)) });

  await soft('automatic moderation', async () => { const have = await ask('GET', G + '/auto-moderation/rules'); for (const f of FILTERS(C['mod-alerts'])) { const old = have.find(r => r.name === f.name || r.trigger_type === f.trigger_type), {trigger_type, ...rest} = {...f, event_type: 1, enabled: true, exempt_roles: [R.Moderator]}; await (old ? ask('PATCH', `${G}/auto-moderation/rules/${old.id}`, rest) : ask('POST', G + '/auto-moderation/rules', {trigger_type, ...rest})) } });

  await soft('questions for new members', async () => {
    const now = await ask('GET', G + '/onboarding'); let n = Date.now(); const fresh = () => String((BigInt(n++) - 1420070400000n) << 22n);
    const q = (title, L, more) => { const old = now.prompts?.find(p => p.title === title); return {id: old?.id || fresh(), type: 0, title, single_select: false, required: false, in_onboarding: true, ...more, options: L.map(([t, d, e, role]) => ({id: old?.options.find(o => o.title === t)?.id || fresh(), title: t, description: d, emoji_name: e, role_ids: [R[role]], channel_ids: []}))} };
    await ask('PUT', G + '/onboarding', {enabled: true, mode: 0, default_channel_ids: ['welcome', 'rules', 'announcements', 'general', 'introductions', 'this-or-that', 'screenshots-and-clips', 'looking-for-group', 'what-to-play-next', 'gta-6', 'news-and-esports', 'help-and-ideas'].map(k => C[k]), prompts: [
      q('What do you play on?', [['PC', null, '🖥️', 'PC'], ['PlayStation', null, '🎮', 'PlayStation'], ['Xbox', null, '🕹️', 'Xbox'], ['Nintendo', null, '🍄', 'Nintendo'], ['Mobile', null, '📱', 'Mobile']]),
      q('What should we tell you about?', [['Site news', 'New features on kaatia.com', '📣', 'News pings'], ['Events', 'Tournaments and community game nights', '🏆', 'Event pings']])]});
  });

  /* one invite that never runs out, for the website */
  const old = (await ask('GET', G + '/invites')).find(i => i.inviter?.id === bot.id && !i.max_age && !i.max_uses), code = (old || await ask('POST', `/channels/${C.welcome}/invites`, {max_age: 0, max_uses: 0, unique: true})).code;
  say(`**Your Discord server is ready.**\n\nInvite link for the website: https://discord.gg/${code}`);
  if (missed.length) say('These parts didn’t work:\n- ' + missed.join('\n- '));
  say('Last step: the bot isn’t needed any more. In Discord, open Server settings > Members and kick it, or it keeps Administrator. To change the server later, add it again with this link: ' + add);
  if (missed.length) process.exitCode = 1;
}
main().catch(e => { say('**Stopped.** ' + e.message); process.exitCode = 1 });
