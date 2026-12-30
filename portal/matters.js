/* What matters to one person today and this week, the most important first. The film, My Day and CoCher all ask here, so they never tell a different story.
   The words for times and dates that these share are here too. No screens and no storage. */
import { addDays, dayOf } from './engine.js';
import { briefFor, gist, action, startOf, endOf, clockAt, levelsOf } from './brief.js';
import { papers, heldBy } from './exam/kb.js';
import { progress } from './roster.js';

const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
export const short = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`, dd = d => `${dayOf(d)} ${short(d)}`;
export const ap = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}.${t.slice(3)}${h < 12 ? 'am' : 'pm'}`; };
export const many = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`;
/** Times as they are written in the brief, in the form of this app: '7:30 to 7:55 am' is '7.30 to 7.55am' */
export const hm = t => t.replace(/\b(\d{1,2})[:.]00(?!\d)/g, '$1').replace(/\b(\d{1,2}):(\d\d)/g, '$1.$2').replace(/ (?=[ap]m\b)/g, '');
export const span = r => `${ap(r.start)} to ${ap(r.end)}`;
export const dueWord = (x, d) => !x ? 'To do' : x < d ? 'Overdue' : x === d ? 'Due today' : `Due ${dayOf(x)}${x > addDays(d, 6) ? ' ' + short(x) : ''}`;
export const what = r => [r.title, r.level && r.level.replace(';', ', ')].filter(Boolean).join(' ');

/** The assessments that touch one person: held in their own lessons, or sat by their form class. */
export const examsOf = (db, id) => { if (!id) return []; const all = papers(db.T), c = db.formClass(id), own = new Set(heldBy(db, id, all)); return all.flatMap(p => own.has(p) ? [{ ...p, say: `${p.title}, in your lesson` }] : c && +c[0] === p.cohort && (!p.tg || p.tg === c[1]) ? [{ ...p, say: `${c}: ${p.short}` }] : []); };
/** The brief of one person, with the relief they take and their assessments on each day. */
export function dayBrief(db, id, d) {
  const b = briefFor(db, id, d), own = examsOf(db, id);
  for (const x of new Set([...b.days, b.today])) if (x) { x.relief = id ? db.staffDay(id, x.date).filter(r => r.for) : []; x.papers = own.filter(p => p.start_date <= x.date && x.date <= (p.end_date || p.start_date)); }
  return b;
}
/** The lines of one day, what changes a person's own day first: [when, what, the page of the app, how far down]. t: the time now, so that what is over is left out. */
export const linesOf = (x, t = '', brisk = !!t) => [
  ...(x.relief ?? []).filter(r => !t || r.end > t).map(r => [hm(ap(r.start)), `Relief: ${what(r)}, ${r.sitting}`, ['relief']]),
  ...x.out.map(a => [a.start && a.end ? brisk ? hm(ap(a.start)) : hm(span(a)) : 'Today', `${a.in_school ? 'You are at' : 'You are out'}: ${a.title}`, ['events', a.activity_id]]),
  ...x.away.filter(a => a.start >= t).map(a => [ap(a.start), `${many(a.n, 'student')} away from your ${a.title}: ${a.activity.title}`, ['events', a.activity.activity_id]]),
  ...(x.papers ?? []).filter(p => !p.end || p.end > t).map(p => [p.start ? hm(ap(p.start)) : 'Today', p.say, ['exam', 'plan'], 1]),
  ...x.items.filter(i => i.mine && !(t && endOf(i.time_text) && endOf(i.time_text) <= t)).map(i => [hm(brisk ? startOf(i.time_text) : i.time_text), gist(i.text), ['today'], i.important ? 1 : 2]),
  ...x.dates.filter(e => !e.end || e.end > t).map(e => [e.start ? hm(ap(e.start)) : 'Today', e.title, ['dates'], 3]),
];

/* The picture that goes with it. What a person has to do comes before what it is about: 'send your paper' is a form to hand in, not an examination */
const DO = [['approve', /^(check|approve) the event/i], ['tell', /\bnotice to\b|\b(remind|tell|inform|let your|brief your|share with your)\b/i], ['hand', /\b(submit|send|upload|hand in|return|complete|fill|indicate|update|key in|register|sign up|nominate|reply)\b/i]];
const ABOUT = [['meet', /\bmeeting|briefing|\bPD\b|workshop|training|\bSCT\b|conference|retreat|sharing/i], ['photo', /photo/i], ['exam', /\bexam|\btests?\b|\boral\b|prelim|\bmarking\b|assessment|\bWA ?\d|\bpapers?\b/i], ['duty', /\bduty|duties|supervis|\busher/i], ['trip', /journey|\bcamp\b|\btrip\b|excursion|\bvisit\b|competition/i], ['parents', /parent/i], ['stage', /assembly|\btalk\b|launch|ceremony|parade|investiture|celebrat|concert|\bday\b/i], ['swap', /\b(subject|level|timetable|room|venue|time) changes?\b|\bswap/i]];
export const pictureOf = (text, task) => ((task ? DO : []).concat(ABOUT).find(([, r]) => r.test(text)) ?? [task ? 'hand' : 'note'])[0];

/* What the full text says beyond the title: a sentence with something new in it, or with a date of its own. "By Fri 15 Jan, ..." is said already, as the day it is due */
const TIME = /^(\d+|\d+(\.\d+)?[ap]m|mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)$/, wordsOf = s => s.toLowerCase().match(/[a-z0-9’'.]*[a-z0-9]/g) ?? [], WEAK = new Set('a an the and or of in on at to for by from is are be your you this that with'.split(' '));
export const beyond = (text, say) => { const had = new Set(wordsOf(say)); return text.split(/(?<=[a-z0-9)][.!?]) (?=[A-Z])/).filter(x => { const more = wordsOf(x).filter(w => !had.has(w) && !WEAK.has(w)); return more.filter(w => !TIME.test(w)).length > 2 || !/^by /i.test(x) && more.some(w => TIME.test(w)); }).join(' '); };

/** b: what dayBrief() gave. done: the keys of what the person has ticked. week: the whole week, else the day only.
    One matter: weight, kind (its picture), date, start (24 hour, or empty), when (in words), say, more, go (the page of the app), key, tick (true when the person can tick it here). */
export function matters(db, id, d, { t = '', week = false, done = new Set(), b = dayBrief(db, id, d) } = {}) {
  const out = [], mine = levelsOf(db, id, d), add = (weight, x) => out.push({ start: '', more: '', tick: false, ...x, weight, key: x.key ?? `${x.kind}.${x.date}.${x.start ?? ''}.${x.say}` }), days = week ? b.days.filter(x => x.date >= d) : [b.today].filter(Boolean);
  for (const x of days) {
    const { day, date } = x, over = end => date === d && !!t && !!end && end <= t, at = (s, words) => s ? hm(words ?? ap(s)) : week ? 'All day' : 'Today', go = ['dates'];
    if (!day.school) { if (!['Sat', 'Sun'].includes(day.dow) && day.term) add(82, { kind: 'off', date, when: 'All day', say: `No school: ${day.why}`, go }); continue; }
    if (day.home) add(95, { kind: 'home', date, when: 'All day', say: 'Home Based Learning', more: 'Students are at home. Lessons are online.', go });
    if (day.follows) add(95, { kind: 'swap', date, when: 'All day', say: `Lessons follow ${day.follows.split(' ')[0]} Week ${LONG[day.follows.split(' ')[1]]}`, more: 'The timetable is swapped on this day.', go });
    for (const e of day.changed) if (e.effect === 'closed' && (!e.levels || e.levels.split(';').some(l => mine.has(l)))) add(76, { kind: 'swap', date, start: e.start, when: at(e.start), say: e.title, more: 'Some lessons will not run as usual.', go });
    for (const r of x.relief) if (!over(r.end)) add(100, { kind: 'relief', date, start: r.start, when: at(r.start), say: `Relief: ${what(r)}`, more: [r.sitting, r.for && `for ${db.staff.get(r.for)?.name ?? ''}`, r.note && `Work for the class: ${r.note}`].filter(Boolean).join('. '), go: ['relief'] });
    for (const a of x.out) if (!over(a.end)) add(92, { kind: 'trip', date, start: a.start, when: at(a.start), say: `${a.in_school ? 'You are at' : 'You are out at'} ${a.title}`, more: a.venue, go: ['events', a.activity_id] });
    for (const p of x.papers) if (!over(p.end)) add(p.say.endsWith('in your lesson') ? 90 : 78, { kind: 'exam', date, start: p.start, when: at(p.start), say: p.say, go: ['exam', 'plan'] });
    for (const i of x.items) if (i.mine && !over(endOf(i.time_text))) add(i.important ? 84 : i.levels || !/^(all staff)?$/i.test(i.audience) ? 60 : 52, { kind: pictureOf(i.text), date, start: clockAt(i.time_text), when: hm(startOf(i.time_text)) || 'Today', say: gist(i.text, 90), more: beyond(i.text, gist(i.text, 90)), go: ['today'], key: i.item_id });
    for (const a of x.away) if (!over(a.start)) add(56, { kind: 'trip', date, start: a.start, when: at(a.start), say: `${many(a.n, 'student')} away from your ${a.title}`, more: a.activity.title, go: ['events', a.activity.activity_id] });
    for (const e of x.dates) if (!over(e.end) && !day.changed.includes(e)) add(40, { kind: pictureOf(e.title), date, start: e.start, when: at(e.start), say: e.title.replace(/ \(made up\)$/, ''), go });
  }
  for (const k of b.todo) {
    if (!k.mine || done.has(k.key) || !(week ? !k.due || k.due <= addDays(b.from, 6) : !k.due ? k.important : k.due <= addDays(d, 3) || k.important)) continue;
    const left = k.due ? (Date.parse(k.due) - Date.parse(d)) / 864e5 : 9, say = action(k.text);
    add((left < 0 ? 87 : left < 1 ? 86 : left < 2 ? 74 : left < 4 ? 66 : 54) + (k.important ? k.activity_id ? 12 : 5 : 0), { kind: pictureOf(k.text, true), date: k.due && k.due > d ? k.due : d, when: k.due ? dueWord(k.due, d) : k.activity_id ? 'Waiting for you' : 'To do', say, more: beyond(k.text, say), go: k.activity_id ? ['events', k.activity_id] : ['today'], key: k.key, tick: !k.activity_id, link: k.link, task: true });
  }
  const s = db.staff.get(id), left = s && db.T.students.length && s.type !== 'office' ? progress(db, id, d).left.length : 0; if (left) add(45, { kind: 'lists', date: d, when: 'This week', say: left === 1 ? 'Check one class list' : `Check ${left} class lists`, more: 'Say who is in your groups. The timetable, relief and CoCher then use it.', go: ['lists'], key: 'lists', task: true });
  return out.sort((p, q) => q.weight - p.weight || `${p.date}${p.start || '99'}`.localeCompare(`${q.date}${q.start || '99'}`));
}
/** Where a time in words sits in the day. For the order only: it is never shown, because recess is not at the same time for every level. */
export const about = m => m.start || ([['07:30', /assembly|before school|morning/i], ['10:15', /recess/i], ['12:30', /lunch/i], ['14:30', /after (school|lessons)/i]].find(([, r]) => r.test(m.when))?.[0] ?? '');
/** The few to remember, in the order they come. A notice that asks nothing of this person, such as a stall that is closed, is not one of them, unless there is nothing else. In a week, two at most from one day, so that the whole week is seen. */
export const fewest = (all, n, week) => { const on = new Map(), big = all.filter(m => m.weight > 60), few = week ? 2 : 1, pick = (big.length >= few ? big : all.slice(0, few)).filter(m => { const k = on.get(m.date) ?? 0; if (week && k > 1) return false; on.set(m.date, k + 1); return true; }).slice(0, n), at = m => `${m.date}${m.task ? '98' : about(m) || '97'}`, seen = new Set();
  pick.sort((a, b) => at(a).localeCompare(at(b)) || b.weight - a.weight); // each with a picture of its own where the words allow it, so that two are never mixed up
  return pick.map(m => { const other = seen.has(m.kind) && ABOUT.find(([k, r]) => !seen.has(k) && r.test(m.say))?.[0], kind = other || m.kind; seen.add(kind); return { ...m, kind }; }); };
