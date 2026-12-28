/* Which two games stand in the front page match. The biggest new game leads until a bigger one comes out: a game's weight is how many people
   waited for it (and rated it since), and it halves every 45 days, so GTA VI steps aside for the next big release by itself. */
const DAY = 86400, HALF = 45, WINDOW = 200, ENOUGH = 60;
export const weight = (g, now) => { const h = g.hypes || 0, v = g.total_rating_count || 0; return (h + Math.min(h, v)) * 2 ** (-(now - g.first_release_date) / DAY / HALF) };
export const lead = (all, now) => all.filter(g => g.first_release_date > now - WINDOW * DAY && g.first_release_date <= now && (g.hypes || 0) >= ENOUGH).sort((a, b) => weight(b, now) - weight(a, now))[0];
/* series: [{name, slugs}], the series IGDB files the game under. The rival is the best known earlier game of the same series, or else the next biggest new game */
export function pair(all, now, top, series = []) {
  if (!top) return null;
  if (top.slug === 'grand-theft-auto-vi') return {q: 'Which is the better GTA?', a: top.slug, b: 'grand-theft-auto-san-andreas'};
  const base = g => g.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), old = s => all.filter(g => s.slugs.includes(g.slug) && g.slug !== top.slug && g.first_release_date && g.first_release_date < top.first_release_date - 200 * DAY && (g.total_rating_count || 0) > 30 && base(g) !== base(top)).sort((a, b) => b.total_rating_count - a.total_rating_count)[0];
  for (const s of series) { const b = old(s); if (b) return {q: s.name.length > 22 ? 'Which one is better?' : `Which is the better ${s.name}?`, a: top.slug, b: b.slug} }
  const b = all.filter(g => g !== top && g.first_release_date > now - WINDOW * DAY && g.first_release_date <= now && g.hypes >= 20).sort((a, b) => weight(b, now) - weight(a, now))[0];
  return b ? {q: 'Which would you play first?', a: top.slug, b: b.slug} : null;
}
