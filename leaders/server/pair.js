/* Who talks with whom. These are rules that can be read, and there is no AI in them. The same people always give the same pairs.

     match(pool, { met, late })   [[id, id], ...], with one group of three when the number is odd
         pool   [{ id, cluster, school, since, topic, gives: [topics], free: [half days] }]
         met    (a, b) => true when the two have been paired before
         late   true once the round has been paired: only across clusters, and nobody joins a pair that has begun
     opens(group)                 the one who makes the first move

   What counts, from the most to the least: a different cluster; someone new; one of them can help with what is on the other's mind; a time when both are free; a different number of years in the role. Two people from one school are never paired. */
const WORTH = { any: 20, cluster: 100, met: -50, help: 6, both: 2, time: 2, years: 1 };
const near = (a, b) => !!a.cluster && a.cluster === b.cluster; // someone who works across schools has no cluster, and is near nobody
export const helps = (a, b) => !!b.topic && (a.gives ?? []).includes(b.topic);
export function worth(a, b, { met = () => false, late } = {}) {
  if (a.id === b.id || (a.cluster && a.school === b.school) || (late && near(a, b))) return -Infinity; const one = helps(a, b), two = helps(b, a);
  return Math.max(1, WORTH.any + (near(a, b) ? 0 : WORTH.cluster) + (met(a.id, b.id) ? WORTH.met : 0) + (one ? WORTH.help : 0) + (two ? WORTH.help : 0) + (one && two ? WORTH.both : 0) + ((a.free ?? []).some(t => (b.free ?? []).includes(t)) ? WORTH.time : 0) + (a.since && b.since && a.since !== b.since ? WORTH.years : 0));
}
export function match(pool, how = {}) {
  const all = [...pool].sort((a, b) => (a.id < b.id ? -1 : 1)), w = (a, b) => (a && b ? worth(a, b, how) : 0), pairs = [], used = new Set();
  /* The best pair first, then the next */
  const edges = all.flatMap((a, i) => all.slice(i + 1).map(b => [w(a, b), a, b])).filter(([n]) => n > 0).sort((x, y) => y[0] - x[0]);
  for (const [, a, b] of edges) if (!used.has(a.id) && !used.has(b.id)) { used.add(a.id); used.add(b.id); pairs.push([a, b]); }
  for (const a of all) if (!used.has(a.id)) pairs.push([a, null]);
  /* Then look for two pairs that would do better if they changed partners, until there are none. Every change makes the total larger, so this ends */
  for (let again = true, turns = 0; again && turns < 60; turns++) { again = false;
    for (let i = 0; i < pairs.length; i++) for (let j = i + 1; j < pairs.length; j++) { const [a, b] = pairs[i], [c, d] = pairs[j], now = w(a, b) + w(c, d), x = w(a, c) + w(b, d), y = w(a, d) + w(b, c); if (Math.max(x, y) > now) { [pairs[i], pairs[j]] = x >= y ? [[a, c], [b, d]] : [[a, d], [b, c]]; again = true; } } }
  const groups = pairs.map(p => p.filter(Boolean)), whole = groups.filter(g => g.length === 2);
  if (!how.late) for (const [a] of groups.filter(g => g.length === 1)) { const best = whole.filter(g => g.length === 2).map(g => [w(a, g[0]) + w(a, g[1]), g]).filter(([n]) => n > 0).sort((x, y) => y[0] - x[0])[0]; if (best) best[1].push(a); }
  return whole.map(g => g.map(p => p.id));
}
/** The one who can help makes the first move, so that the one who is asking does not have to. After that, the one who has been in the role for longer. */
export const opens = group => { const years = { long: 2, some: 1, new: 0 }, can = a => group.filter(b => b !== a && helps(a, b)).length; return [...group].sort((a, b) => can(b) - can(a) || (years[b.since] ?? 0) - (years[a.since] ?? 0) || (a.id < b.id ? -1 : 1))[0].id; };
