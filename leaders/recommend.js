/* Chooses what to offer, from the time a person has, where they are, what is on their plate, what they care about and what they have done.
   There is no model behind it and nothing is sent anywhere. Every choice can say why, in a sentence, and the same answers give the same choice on the same day.

     servings(content)            every way in which every piece can be taken: { key, item, type, id, form, way, mins, places, strand, plates, title, line }
     choose(content, c)           the best few, with reasons. c: { now, mins, place, plate, prefs, progress, sessions, since, skip, courses } */
const DAY = 86400000;
export const WAY_WORD = { read: 'Read', listen: 'Listen', decide: 'Decide', make: 'Make', talk: 'Talk', book: 'Book', walk: 'Walk' };
/** A walk is for a weekday, at an hour when there is something to see. */
export const openNow = (hours, now = Date.now()) => { const d = new Date(now + 8 * 3600000); return !hours || (d.getUTCDay() > 0 && d.getUTCDay() < 6 && d.getUTCHours() >= hours[0] && d.getUTCHours() < hours[1]); };

const PART = { cards: ['read', ['desk', 'move', 'evening']], sort: ['decide', ['desk', 'move', 'evening']], flag: ['decide', ['desk', 'move', 'evening']], check: ['decide', ['desk', 'move', 'evening']], task: ['make', ['desk']], story: ['read', ['desk', 'move', 'evening']], picture: ['read', ['desk', 'move', 'evening']] };
export function servings({ ideas, cases, tools, books, paths = [], walks = [], parts = [] }) {
  const out = [], add = (type, x, form, way, mins, places) => out.push({ key: `${type}:${x.id}/${form}`, item: `${type}:${x.id}`, type, id: x.id, form, way, mins, places, strand: x.strand, plates: x.plates ?? [], title: x.title, line: x.line ?? x.why, private: !!x.private, ...(x.hours ? { hours: x.hours } : {}) });
  for (const i of ideas) {
    add('idea', i, 'short', 'read', i.short + 1, ['desk', 'move', 'evening']); add('idea', i, 'hear', 'listen', i.short + 1, ['move', 'evening']); add('idea', i, 'listen', 'listen', i.long + 1, ['move', 'evening']);
    add('idea', i, 'long', 'read', i.long + 1, ['desk', 'move', 'evening']); add('idea', i, 'team', 'talk', i.team, ['team']); add('idea', i, 'ask', 'talk', 3, ['team']);
    const partner = cases.find(c => c.id === i.case), tool = tools.find(t => t.id === i.tool); if (partner || tool) add('sitting', i, 'sitting', 'decide', i.long + 1 + (partner?.mins ?? 0) + (tool?.mins ?? 0) + 2, ['desk', 'evening']);
  }
  for (const c of cases) { add('case', c, 'case', 'decide', c.mins, ['desk', 'move', 'evening']); add('case', c, 'team', 'talk', c.mins + 10, ['team']); }
  for (const t of tools) add('tool', t, 'tool', 'make', t.mins, t.places);
  for (const w of walks) add('walk', w, 'walk', 'walk', w.mins, ['desk', 'team']);
  for (const p of parts) { add('part', p, 'part', ...[PART[p.kind][0], p.mins, PART[p.kind][1]]); if (p.kind === 'sort') add('part', p, 'team', 'talk', p.mins + 6, ['team']); }
  for (const b of books) add('book', b, 'book', 'book', 40, ['evening', 'desk']);
  for (const p of paths) { const all = p.steps.filter(s => s.startsWith('idea:')).map(s => ideas.find(i => i.id === s.slice(5))).filter(Boolean); add('path', { ...p, plates: all[0]?.plates }, 'queue', 'listen', all.reduce((n, i) => n + i.long + 1, 0), ['move', 'evening']); }
  return out;
}

const week = t => Math.floor((t + 3 * DAY) / (7 * DAY)), hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

export function choose(content, { now = Date.now(), mins = 10, place = 'desk', plate = 'any', prefs, progress = [], sessions = [], since = '', skip = [], many = 3, courses } = {}) {
  const strands = new Set(prefs?.strands ?? []), ways = new Set(prefs?.ways ?? []), by = new Map(progress.map(p => [p.item, p])), day = Math.floor(now / DAY), P = content.plates.find(p => p.id === plate);
  const last = [...progress].filter(p => p.state === 'done').sort((a, b) => b.at - a.at).slice(0, 2), lastWays = last.flatMap(p => p.forms ?? []), lastStrand = last[0] && content.strandOf(last[0].item);
  const path = content.paths.find(p => p.id === prefs?.path), next = path?.steps.find(s => by.get(s)?.state !== 'done');
  const soon = sessions.filter(s => s.start > now && s.start - now < 28 * DAY && s.going !== 'no').sort((a, b) => a.start - b.start)[0], ahead = new Set((soon?.ideas ?? []).map(i => `idea:${i}`));
  /* Of a course, only what comes next: the next part of the short way through, or for a team, the next one that suits a table */
  const upNext = new Map(); for (const k of content.courses ?? []) { if (courses && !courses.includes(k.id)) continue; const own = content.parts.filter(p => p.course === k.id), left = own.filter(p => by.get(`part:${p.id}`)?.state !== 'done'), begun = own.some(p => by.has(`part:${p.id}`)) ? content.modules?.find(m => m.id === k.id)?.name ?? '' : '', core = left.find(p => p.core), table = left.find(p => p.kind === 'sort'); if (core) upNext.set(`part:${core.id}/part`, begun); if (table) upNext.set(`part:${table.id}/team`, begun); }
  const score = s => {
    const why = [], give = (n, text) => { if (text) why.push([n, text]); return n; }, was = by.get(s.item); let n = 0;
    n += 26 * Math.min(1, s.mins / mins);                                           // use the time that there is
    if (plate !== 'any') n += s.plates.includes(plate) ? give(46, P?.why) - 7 * s.plates.indexOf(plate) : -46;
    if (strands.size) n += strands.has(s.strand) ? give(20, `You chose ${content.strandName(s.strand)} as something that matters to you now.`) : -4;
    if (ahead.has(s.item)) n += give(26, `It leads into the session on ${content.date(soon.start)}.`);
    if (next === s.item) n += give(30, `It is next on your path, ${path.title}.`);
    if (upNext.get(s.key)) n += give(30, `It is next in ${upNext.get(s.key)}.`);
    if (since === 'new' && content.paths.find(p => p.id === 'first-term')?.steps.includes(s.item) && !path) n += give(10, 'It is one of five things worth holding in the first term of the role.');
    if (ways.size) n += ways.has(s.way) ? 9 : -3; if (place === 'move' && s.way === 'listen') n += 12; if (place === 'evening' && (s.way === 'book' || s.way === 'listen')) n += 6; if (plate === 'stretched' && s.mins > 12) n -= 12;
    if (s.type === 'sitting') n += mins >= 20 && mins - s.mins < 25 ? 8 : 0;
    if (was?.state === 'done') n -= was.feel === 'known' ? 90 : ['team', 'ask'].includes(s.form) && !was.forms?.includes('team') ? 10 : 70; else if (was?.forms?.length && now - was.at < 21 * DAY) n += was.forms.includes(s.form) ? 2 : give(8, 'You started this one, and there is more to it.');
    if (was?.feel === 'later') n += now - was.at < 14 * DAY ? -45 : 6; if (lastWays.includes(s.form)) n -= 5; if (lastStrand === s.strand && plate === 'any') n -= 5;
    n += hash(`${s.key}/${day}`) * 9; if (skip.includes(s.item)) n -= 300;
    return { ...s, score: n, why: why.sort((a, b) => b[0] - a[0]).map(w => w[1]) };
  };
  const pool = servings(content).filter(s => s.type !== 'part' || upNext.has(s.key)), fits = pool.filter(s => s.mins <= mins && s.places.includes(place) && openNow(s.hours, now)), all = (fits.length ? fits : pool.filter(s => s.places.includes(place) && openNow(s.hours, now)).sort((a, b) => a.mins - b.mins).slice(0, 20)).map(score).sort((a, b) => b.score - a.score);
  const first = all[0]; if (!first) return [];
  const out = [first], other = many > 2 && all.find(s => s.way !== first.way && s.item !== first.item && s.id !== first.id && !(plate !== 'any' && first.plates.includes(plate) && !s.plates.includes(plate))); if (other) out.push(other); // a second way of learning, so that it is never all reading
  for (const s of all) { if (out.length >= many - 1) break; if (!out.some(o => o.item === s.item || o.id === s.id || (o.strand === s.strand && o.way === s.way))) out.push(s); }
  /* One from outside the person's usual range, so that the app widens what they see and does not narrow it. The strand changes each week */
  const far = content.strands.map(s => s.id).filter(s => !strands.has(s) && !out.some(o => o.strand === s)), turn = far.length ? far[week(now) % far.length] : '';
  const wide = all.find(s => s.strand === turn && by.get(s.item)?.state !== 'done' && !skip.includes(s.item)) ?? all.find(s => !out.some(o => o.item === s.item));
  if (wide && out.length < many && !out.some(o => o.item === wide.item)) out.push({ ...wide, wide: strands.size > 0 && !strands.has(wide.strand), why: strands.size && !strands.has(wide.strand) ? ['A little outside what you usually choose.'] : wide.why });
  for (const s of out) if (!s.why.length) s.why = [place === 'team' ? 'It works well with a small group around a table.' : s.type === 'walk' ? 'It gets you away from the desk, and you come back with something.' : mins <= 3 ? 'It is short, and you can stop at any point.' : 'You have not met this one yet.'];
  return out;
}

/** What to bring back to mind today: one at a time, and only when it is due. */
export const due = (progress, now = Date.now()) => progress.filter(p => p.item.startsWith('idea:') && p.state === 'done' && p.due && p.due <= now && p.feel !== 'known').sort((a, b) => a.due - b.due)[0] ?? null;
