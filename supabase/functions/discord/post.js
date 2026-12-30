/* /post: the team writes something, sees how it looks, and the bot posts it in KaaTia's style. index.ts has already checked that the request comes from Discord. */
export const COMMANDS = [{name: 'post', type: 1, description: 'Post something as KaaTia. You see a preview first.', default_member_permissions: '32', options: [{type: 7, name: 'channel', description: 'Where should it go?', required: true, channel_types: [0, 5]}, {type: 3, name: 'ping', description: 'Tell people who asked for it', choices: [{name: 'News pings', value: 'news pings'}, {name: 'Event pings', value: 'event pings'}]}]}];
const GOLD = 0xecca8a, TYPES = {'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp'};
/* only people who can manage the server */
export const may = i => !!(BigInt(i.member?.permissions || 0) & 40n);
const field = (label, custom_id, more, description) => ({type: 18, label, ...(description ? {description} : {}), component: {type: 4, custom_id, style: 1, ...more}});
export const form = (channel, ping = '') => ({type: 9, data: {custom_id: `post:${channel}:${ping}`, title: 'Post as KaaTia', components: [field('Title', 'title', {max_length: 200}), field('Message', 'text', {style: 2, max_length: 3500}, 'You can use **bold**, emojis and links.'), {type: 18, label: 'Picture', description: 'Not needed. Up to 8 MB.', component: {type: 19, custom_id: 'picture', required: false, min_values: 0, max_values: 1, file_types: ['image']}}, field('Link for a button', 'link', {required: false, max_length: 400, placeholder: 'https://kaatia.com/arenas'}, 'Not needed.')]}});
export function web(t) { try { const u = new URL(/^[a-z]+:/i.test(t) ? t : 'https://' + t); return u.protocol === 'https:' && u.hostname.includes('.') ? u.href : null } catch { return null } }
/* pictures are fetched from Discord's own servers only, and sent along again so they never expire */
async function picture(url) {
  if (!url) return null; const u = new URL(url); if (u.protocol !== 'https:' || !['cdn.discordapp.com', 'media.discordapp.net'].includes(u.hostname)) throw new Error('odd picture address');
  const r = await fetch(url, {headers: {}, signal: AbortSignal.timeout(20000)}); if (!r.ok) throw new Error('picture ' + r.status); const kind = (r.headers.get('content-type') || '').split(';')[0]; if (!TYPES[kind]) throw new Error('picture type'); const b = await r.arrayBuffer(); if (b.byteLength > 8388608) throw new Error('picture size'); return {name: 'picture.' + TYPES[kind], blob: new Blob([b], {type: kind})};
}
const pack = (o, pic) => { if (!pic) return o; const f = new FormData(); f.set('payload_json', JSON.stringify({...o, embeds: [{...o.embeds[0], image: {url: 'attachment://' + pic.name}}], attachments: [{id: 0, filename: pic.name}]})); f.set('files[0]', pic.blob, pic.name); return f };
const go = url => ({type: 1, components: [{type: 2, style: 5, label: url.includes('kaatia.com') ? 'Open on KaaTia' : 'Open', url}]});
export async function preview(i, channel, ping, edit) {
  const v = Object.fromEntries(i.data.components.map(c => [c.component?.custom_id, c.component])), file = i.data.resolved?.attachments?.[v.picture?.values?.[0]], typed = (v.link?.value || '').trim(), link = typed && web(typed), notes = [];
  if (typed && !link) notes.push('⚠️ That link doesn’t look right, so I left it out.');
  let pic = null; if (file) try { if (file.size > 8388608) throw new Error('picture size'); pic = await picture(file.url) } catch { notes.push('⚠️ I couldn’t use that picture. It must be a PNG, JPG, GIF or WebP of up to 8 MB.') }
  await edit(pack({content: [`**Preview.** This goes to <#${channel}>${ping ? `, and pings everyone with **${ping}**` : ''}. Only you can see this.`, ...notes].join('\n'), embeds: [{color: GOLD, title: v.title.value, description: v.text.value}], components: [...(link ? [go(link)] : []), {type: 1, components: [{type: 2, style: 3, label: 'Post it', custom_id: `send:${channel}:${ping}`}, {type: 2, style: 4, label: 'Cancel', custom_id: 'drop'}]}]}, pic));
}
export async function send(i, channel, ping, {ask, edit, roles}) {
  const e = i.message.embeds[0], keep = {content: i.message.content, components: i.message.components};
  try {
    const role = ping ? (await roles(i.guild_id)).get(ping) : null, links = i.message.components.filter(r => r.components.every(b => b.style === 5)).map(r => go(r.components[0].url));
    const m = await ask('POST', `/channels/${channel}/messages`, pack({content: role ? `<@&${role}>` : '', allowed_mentions: {parse: [], roles: role ? [role] : []}, embeds: [{color: GOLD, title: e.title, description: e.description}], components: links}, await picture(e.image?.url)));
    await edit({content: `✅ **Posted** in <#${channel}>. To take it down, press the message there and choose **Delete Message**.`, embeds: [], attachments: [], components: [{type: 1, components: [{type: 2, style: 5, label: 'See it', url: `https://discord.com/channels/${i.guild_id}/${channel}/${m.id}`}]}]});
  } catch (x) { console.error('discord post', x.message); await edit({...keep, content: '⚠️ **That didn’t work, so nothing was posted.** Try again in a minute.\n' + keep.content}) }
}
