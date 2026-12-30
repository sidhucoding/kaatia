/* The roles people can give themselves. tools/discord/setup.mjs makes them, and the discord function hands them out. They carry no rights at all: they only show on somebody's card. */
export const MEMBER = 'Member';
export const PICKS = [
  {id: 'plays', ask: 'What do you play on?', color: 0x9fb8d6, list: [['🖥️', 'PC'], ['🎮', 'PlayStation'], ['🕹️', 'Xbox'], ['🍄', 'Nintendo'], ['📱', 'Mobile']]},
  {id: 'kinds', ask: 'What kind of games do you like?', color: 0x93c4b8, list: [['🎯', 'FPS'], ['🪂', 'Battle royale'], ['🌍', 'Open world'], ['🎭', 'Roleplay'], ['🗡️', 'RPG'], ['📖', 'Story games'], ['🏎️', 'Racing'], ['⚽', 'Sports'], ['🥊', 'Fighting'], ['👻', 'Horror'], ['🪓', 'Survival'], ['♟️', 'Strategy'], ['🧩', 'Puzzle'], ['🌱', 'Cosy games'], ['💎', 'Indie']]},
  {id: 'style', ask: 'How do you play?', color: 0xe39b80, list: [['😎', 'Just for fun'], ['🏆', 'Competitive'], ['💯', 'Completionist'], ['🤝', 'Co-op'], ['🐺', 'Solo player'], ['🎥', 'Streamer']]},
  {id: 'where', ask: 'Which region do you play in?', color: 0xc9a5cf, one: 1, list: [['🌎', 'North America'], ['🌎', 'South America'], ['🌍', 'Europe'], ['🌍', 'Africa'], ['🌏', 'Middle East'], ['🌏', 'Asia'], ['🌏', 'Oceania']]},
  {id: 'pings', ask: 'What should we tell you about?', color: 0xecca8a, list: [['📣', 'News pings'], ['🎉', 'Event pings']]}
];
/* the two private messages somebody picks roles in (one can't hold them all). on = the roles they have, which are green. A press changes the colour in the same message */
const HALVES = [['plays', 'kinds'], ['style', 'where', 'pings']];
export const panel = (half, on) => HALVES[half].map(id => PICKS.find(p => p.id === id)).map(p => { const L = p.list.map(([name, label]) => ({type: 2, style: on.has(plain(label)) ? 3 : 2, label, emoji: {name}, custom_id: `role:${p.id}:${plain(label)}`})); return {type: 17, accent_color: p.color, components: [{type: 10, content: `**${p.ask}**${p.one ? ' Pick one.' : ''}`}, ...Array.from({length: Math.ceil(L.length / 5)}, (_, i) => ({type: 1, components: L.slice(i * 5, i * 5 + 5)}))]} });
export const halfOf = id => HALVES.findIndex(h => h.includes(id));
/* which buttons are green in a message */
export const green = L => new Set((L || []).flatMap(c => c.components ? [...green(c.components)] : c.style === 3 && c.custom_id?.startsWith('role:') ? [c.custom_id.split(':')[2]] : []));
/* roles are written "🎯 FPS"; here they are simply called fps */
export const plain = n => n.replace(/^[^\p{L}\p{N}]+/u, '').toLowerCase();
