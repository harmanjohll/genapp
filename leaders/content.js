/* Loads what there is to learn from: lists at the start, and the full text of an idea or a case only when it is opened. */
import { parse } from './md.js';
const base = new URL('content/', import.meta.url), kept = new Map();
const get = (p, as) => { if (!kept.has(p)) kept.set(p, fetch(new URL(p, base)).then(r => { if (!r.ok) throw new Error(p); return r[as](); }).catch(e => { kept.delete(p); throw e; })); return kept.get(p); };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], ZONE = 8 * 3600000; // Singapore time, whatever the phone says
const at = t => new Date(t + ZONE), two = n => String(n).padStart(2, '0');
export const when = {
  date: t => { const d = at(t); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`; }, year: t => at(t).getUTCFullYear(), weekday: t => ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][at(t).getUTCDay()],
  time: t => { const d = at(t), h = d.getUTCHours(), m = d.getUTCMinutes(); return `${h % 12 || 12}${m ? `.${two(m)}` : ''} ${h < 12 ? 'am' : 'pm'}`; }, span: (a, b) => `${when.time(a)} to ${when.time(b)}`,
  month: t => `${MONTHS[at(t).getUTCMonth()]} ${at(t).getUTCFullYear()}`, input: t => at(t).toISOString().slice(0, 16), from: s => { const t = Date.parse(`${s}:00Z`); return Number.isFinite(t) ? t - ZONE : 0; }, day: t => Math.floor((t + ZONE) / 86400000),
  ago: (t, now = Date.now()) => { const d = when.day(now) - when.day(t); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : d < 7 ? `${d} days ago` : d < 14 ? 'last week' : d < 60 ? `${Math.floor(d / 7)} weeks ago` : `in ${when.month(t)}`; },
  until: (t, now = Date.now()) => { const d = when.day(t) - when.day(now); return d < 0 ? 'past' : d === 0 ? 'today' : d === 1 ? 'tomorrow' : d < 14 ? `in ${d} days` : `in ${Math.round(d / 7)} weeks`; },
};
/** The parts of every course, each knowing which course it belongs to. */
export const partsOf = courses => (courses ?? []).flatMap(k => k.parts.map(p => ({ ...p, id: `${k.id}-${p.id}`, course: k.id, strand: k.strand, plates: k.plates })));
export const decksOf = (courses, what = 'decks') => (courses ?? []).flatMap(k => (k[what] ?? []).map(d => ({ ...d, id: `${k.id}-${d.id}`, course: k.id, strand: k.strand })));
export async function load() {
  const [index, strands, tools, books, paths, schools, modules, talk, walks] = await Promise.all(['index', 'strands', 'tools', 'books', 'paths', 'schools', 'modules', 'talk', 'walks'].map(n => get(`${n}.json`, 'json')));
  const c = { ...index, ...strands, tools, books, paths, schools, talk, walks, ...modules, parts: partsOf(index.courses), decks: decksOf(index.courses), plans: decksOf(index.courses, 'plans') }, sets = { idea: c.ideas, case: c.cases, tool: c.tools, walk: c.walks, book: c.books, path: c.paths, sitting: c.ideas, part: c.parts, deck: c.decks };
  c.find = item => { const [t, id] = (item ?? '').split(':'), x = sets[t]?.find(y => y.id === id); return x && { type: t, ...x }; };
  c.strandName = id => c.strands.find(s => s.id === id)?.name ?? ''; c.strandOf = item => c.find(item)?.strand ?? ''; c.date = t => when.date(t);
  c.idea = async id => parse(await get(`ideas/${id}.md`, 'text')); c.case = id => get(`cases/${id}.json`, 'json');
  c.course = id => get(`courses/${id}/course.json`, 'json'); c.extra = (id, name) => get(`courses/${id}/${name}.json`, 'json'); c.part = p => get(`courses/${p.course}/${p.id.slice(p.course.length + 1)}.json`, 'json'); c.deck = d => get(`courses/${d.course}/deck-${d.id.slice(d.course.length + 1)}.json`, 'json'); c.plan = async p => (await get(`courses/${p.course}/plans.json`, 'json')).find(x => x.id === p.id.slice(p.course.length + 1));
  c.address = (id, file) => new URL(`courses/${id}/${file}`, base).href; return c;
}
