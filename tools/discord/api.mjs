/* Talking to Discord, and the few things setup.mjs and daily.mjs share. */
import fs from 'node:fs';
export const TOKEN = (process.env.DISCORD_BOT_TOKEN || '').trim(), SITE = 'https://kaatia.com/', GOLD = 0xecca8a, SEA = 0x93c4b8, CORAL = 0xe39b80, SKY = 0x8fb3cf;
const API = process.env.DISCORD_API || 'https://discord.com/api/v10', wait = ms => new Promise(r => setTimeout(r, ms));
/* files = pictures from the art folder that go with a message */
export async function ask(method, path, body, files = [], tries = 0) {
  const headers = {authorization: 'Bot ' + TOKEN, 'user-agent': 'DiscordBot (https://kaatia.com, 1.0)'}; let data;
  if (files.length) { data = new FormData(); data.set('payload_json', JSON.stringify({...body, attachments: files.map((f, id) => ({id, filename: f}))})); files.forEach((f, i) => data.set(`files[${i}]`, new Blob([fs.readFileSync(new URL('./art/' + f, import.meta.url))], {type: 'image/png'}), f)) } else if (body) { headers['content-type'] = 'application/json'; data = JSON.stringify(body) }
  const r = await fetch(API + path, {method, headers, body: data, signal: AbortSignal.timeout(30000)});
  if ((r.status === 429 || r.status >= 500) && tries < 6) { const o = await r.json().catch(() => ({})); await wait((o.retry_after || 2) * 1000 + 250); return ask(method, path, body, files, tries + 1) }
  const t = await r.text(), o = t ? JSON.parse(t) : null; if (!r.ok) throw Object.assign(new Error(`${method} ${path.replace(/\d{15,}/g, 'id')}: ${r.status} ${o?.message || ''} ${o?.errors ? JSON.stringify(o.errors).slice(0, 400) : ''}`), {status: r.status}); return o;
}
export const say = t => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n\n') };
/* channels are written "👋・welcome"; here they are simply called welcome */
export {plain} from '../../supabase/functions/discord/picks.js';
export const link = (label, url) => ({type: 2, style: 5, label, url: /^https:/.test(url) ? url : SITE + url}), press = (label, custom_id, style = 3) => ({type: 2, style, label, custom_id}), row = (...b) => [{type: 1, components: b}];
/* the bot's own message with this title: changed if it is there, written if it isn't. Changing one bothers nobody with a notification */
export async function put(channel, bot, post, files = []) {
  const title = post.embeds.find(e => e.title).title, L = await ask('GET', `/channels/${channel}/messages?limit=50`), old = L.find(m => m.author.id === bot && m.embeds?.some(e => post.mark ? e.footer?.text === post.mark : e.title === title)); const {mark, ...body} = post;
  return old ? ask('PATCH', `/channels/${channel}/messages/${old.id}`, body, files) : ask('POST', `/channels/${channel}/messages`, body, files);
}
