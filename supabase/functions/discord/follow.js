/* Follows the emojis under the messages in pick-your-roles: pressing one gives the role, pressing it again takes it away. */
import {PICKS, mark, plain} from './picks.js';
export const same = e => e.replace(/\ufe0f/g, '');
/* one look. have = who has which role because of an emoji, as we last knew it. check = the question whose lists are read again even if the numbers fit, in case one person left as another came */
export async function look({ask, ids, guild, channel, have, note, check = -1}) {
  const L = await ask('GET', `/channels/${channel}/messages?limit=50`); let changed = 0;
  for (const [n, p] of PICKS.entries()) {
    const m = L.find(m => m.author.bot && m.embeds?.[0]?.title === p.ask && m.reactions); if (!m) continue;
    const key = o => `${p.id}:${plain(o[1])}`, was = o => have[key(o)] ??= [], role = (u, o) => `/guilds/${guild}/members/${u}/roles/${ids.get(plain(o[1]))}`;
    /* somebody who left the server can't get or lose a role; that's fine */
    const set = async (u, o, on) => { await ask(on ? 'PUT' : 'DELETE', role(u, o)).catch(e => { if (!/ 404 /.test(e.message)) throw e }); await note(key(o), u, on); have[key(o)] = on ? [...was(o), u] : was(o).filter(x => x !== u); changed++ };
    for (const o of p.list) {
      const r = m.reactions.find(r => same(r.emoji.name || '') === same(mark(o))), many = r ? r.count - (r.me ? 1 : 0) : 0; if (!ids.get(plain(o[1])) || (many === was(o).length && !(n === check && many))) continue;
      const now = []; if (many) for (let after = '0';;) { const U = await ask('GET', `/channels/${channel}/messages/${m.id}/reactions/${encodeURIComponent(mark(o))}?limit=100&after=${after}`); now.push(...U.filter(u => !u.bot).map(u => u.id)); if (U.length < 100) break; after = U.at(-1).id }
      for (const u of was(o).filter(u => !now.includes(u))) await set(u, o, false);
      for (const u of now.filter(u => !was(o).includes(u))) {
        /* only one of these at a time: the emoji somebody pressed before goes away */
        if (p.one) for (const x of p.list.filter(x => x !== o && was(x).includes(u))) { await ask('DELETE', `/channels/${channel}/messages/${m.id}/reactions/${encodeURIComponent(mark(x))}/${u}`).catch(e => console.error('discord one', e.message)); await set(u, x, false) }
        await set(u, o, true);
      }
    }
  }
  return changed;
}
