/* Quick Ask. A question becomes one lookup, and the app looks it up in its own data.
   The app reads the common questions by itself. For the rest a connected AI may read the question, never the data:
   names are taken out first, and it answers only with the name of a lookup. It cannot make up an answer, because it does not write one. */
import { addDays, dayOf, monday, mins } from './engine.js';
import { KNOWN } from './combi.js';
import { briefFor, isFor, gist } from './brief.js';
import { papers } from './exam/kb.js';

const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), key = s => s.toUpperCase().replace(/[^A-Z0-9]/g, '');
const DAY = 'sunday monday tuesday wednesday thursday friday saturday'.split(' '), MONTH = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' '), pad = n => String(n).padStart(2, '0');
const SMALL = new Set('a about after all am an and any anyone anybody anything something everything are around as at away be before between by can class classes colleague colleagues combination come coming could date day days department do does doing done due during early every everyone find first for form free from get go going gone got group groups had happening has have having he help her him his how i in into is it its last late lately leaving left lesson lessons level list look me meet meeting mine month morning most must my need needs next no not now of off on one or our out over period please relief school sec secondary see she show should sit some student students subject subjects take takes taking teach teacher teachers teaches teaching tell term test than that the their them then there these they this those time timetable to today tomorrow tonight too under until up us was we week weekend were what whats when where wheres which who whos whose why will with work year yesterday you your afternoon evening available busy brief calendar event events deadline deadlines task tasks outstanding important holiday holidays exam exams assembly duty parents trip learning journey competition camp workshop taught available sits both together attend attending start starts end ends ending finish finishes'.split(' '));
/* Ordinary words that are still worth looking up */
const THING = new Set('parents evening exam exams assembly duty trip learning journey competition camp workshop holiday holidays relief meeting'.split(' '));
const TITLE = new Set(['mr', 'mrs', 'ms', 'mdm', 'miss', 'dr']);
export const isQuestion = q => /\?\s*$/.test(q) || /^(who|what|when|where|which|how|is|are|am|do|does|did|can|will|show|tell|list|my|any|anything|find me)\b/i.test(q.trim()) && q.trim().split(/\s+/).length > 1;

/** The date, dates and time a question speaks of. */
export function whenIn(text, d, t) {
  let q = ` ${text.toLowerCase().replace(/[’]/g, "'")} `, from, to, time; const eat = (r, f) => { const m = q.match(r); if (m && f(m) !== false) { q = q.replace(m[0], ' '); return true; } };
  eat(/\b(\d{1,2})(?:[.:](\d\d))? ?(am|pm)\b/, m => { if (+m[1] > 12) return false; time = `${pad(+m[1] % 12 + (m[3] === 'pm' ? 12 : 0))}:${m[2] ?? '00'}`; }) || eat(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/, m => { time = `${pad(+m[1] < 7 ? +m[1] + 12 : m[1])}:${m[2]}`; }) || eat(/\bat (\d{1,2})\b(?! ?[a-z]{3})/, m => { if (+m[1] > 12 || !+m[1]) return false; time = `${pad(+m[1] < 7 ? +m[1] + 12 : m[1])}:00`; }) || eat(/\b(right now|now|currently|at the moment)\b/, () => { time = t; from = d; });
  const week = n => { const s = addDays(monday(d), 7 * n); from = n || ['Sat', 'Sun'].includes(dayOf(d)) ? s : d; to = addDays(s, 6); };
  eat(/\bday after tomorrow\b/, () => { from = addDays(d, 2); }) || eat(/\btomorrow\b/, () => { from = addDays(d, 1); }) || eat(/\byesterday\b/, () => { from = addDays(d, -1); }) || eat(/\btoday\b|\btonight\b/, () => { from = d; }) || eat(/\bnext week\b/, () => week(1)) || eat(/\bthis week\b|\bthe week\b/, () => week(0)) || eat(/\bthis month\b/, () => { from = d; to = d.slice(0, 8) + '31'; })
    || eat(/\b(\d{1,2})(?:st|nd|rd|th)? ?(?:of )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/, m => { from = `${d.slice(0, 4)}-${pad(MONTH.indexOf(m[2]) + 1)}-${pad(m[1])}`; }) || eat(/\b(\d{1,2})\/(\d{1,2})\b/, m => { if (+m[2] > 12) return false; from = `${d.slice(0, 4)}-${pad(m[2])}-${pad(m[1])}`; })
    || eat(new RegExp(`\\b(next |on |this )?(${DAY.join('|')}|sun|mon|tues?|wed|thur?s?|fri|sat)\\b`), m => { const n = (DAY.findIndex(x => x.startsWith(m[2].slice(0, 3))) - DAY.findIndex(x => x.startsWith(dayOf(d).toLowerCase())) + 7) % 7; from = addDays(d, n + (m[1] === 'next ' && addDays(d, n) <= addDays(monday(d), 6) ? 7 : 0)); });
  if (from && isNaN(Date.parse(from))) from = undefined; if (to && isNaN(Date.parse(to))) to = addDays(from, 27); return { from, to, time, rest: q.trim() };
}

/** Words of the question that are people's names. Each run of them is one person, with everyone it could be. */
function people(rest, db, d) {
  const words = rest.split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean), names = db.nameWords ??= new Set([...db.T.staff.map(s => s.name), ...db.T.student_names.map(s => s.name)].flatMap(n => flat(n).split(' ')).filter(w => w.length > 1 && !TITLE.has(w))), subj = subjectWords(db), runs = []; let run = [];
  const end = () => { if (run.length) runs.push(run); run = []; };
  words.forEach((w, i) => { const f = flat(w); if (TITLE.has(f) || names.has(f) && !SMALL.has(f) && !(subj.has(key(f)) && w === w.toLowerCase())) run.push(w.replace(/[’'](?:s|)$/, '')); else end(); if (/[’']s$/.test(w)) end(); }); end();
  return runs.map(r => { const f = db.search(r.filter(w => !TITLE.has(flat(w))).join(' ') || r.join(' '), d), titled = TITLE.has(flat(r[0])), staff = f.staff.map(s => ['staff', s.staff_id]), students = f.students.map(s => ['student', s.student_id]); return { said: r.join(' '), who: titled && staff.length ? staff : f.close ? [] : [...staff, ...students] }; }).filter(p => p.who.length);
}
const subjectWords = db => db.subjectWords ??= new Map([...KNOWN].concat(db.T.subjects.flatMap(s => [[key(s.name), s.subject_code]]), [['MOTHERTONGUE', 'CL'], ['HUMANITIES', 'SS'], ['SOCIALSTUDIES', 'SS']]).filter(([k]) => k.length > 1));
const subjectIn = (rest, db) => { const w = rest.replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' '), m = subjectWords(db); for (let n = 3; n; n--) for (let i = 0; i + n <= w.length; i++) { const k = key(w.slice(i, i + n).join('')); if (m.has(k) && !(n === 1 && (SMALL.has(k.toLowerCase()) || k.length < 3 && w[i] !== w[i].toUpperCase()))) return m.get(k); } };
const deptIn = (rest, db, d) => { const w = new Set(flat(rest).split(' ')); return db.departments(d).find(x => flat(x).split(' ').some(p => w.has(p) || p === 'mathematics' && w.has('maths'))); };

/* A committee, CCA or emergency team by the words of its name. Words that many teams share do not count on their own */
const PLAIN = new Set('team group teams groups club post and the of for school boys girls events management committee committees cca ccas in is are who which runs run ic 2ic charge leads lead head heads member members emergency'.split(' '));
const teamsIn = (rest, db) => { const said = new Set(flat(rest).split(' ')); let most = 0, out = []; for (const x of db.teams()) if (x.kind !== 'level') { const w = flat(x.team).split(' '), key = w.filter(k => !PLAIN.has(k)); if (!key.length || !key.every(k => said.has(k))) continue; const n = w.filter(k => said.has(k)).length; if (n > most) { most = n; out = [x]; } else if (n === most) out.push(x); } return out; };

/** The question as one lookup, or nothing when the app is not sure. */
export function understand(q, { db, me, d, t }) {
  const { from, to, time, rest } = whenIn(q, d, t), c = rest.match(/\b([1-5]) ?([ab]) ?(\d)\b/i), cls = c && (c[1] + c[2] + c[3]).toUpperCase(), plain = c ? rest.replace(c[0], ' ') : rest, original = (() => { let o = q; if (c) o = o.replace(new RegExp(c[0].replace(/ /g, ' ?'), 'i'), ' '); return o; })();
  const who = people(original, db, d), subject = subjectIn(original.replace(/[?.,!]/g, ' '), db), dept = deptIn(plain, db, d), level = rest.match(/\bsec(?:ondary)? ?([1-5])\b/i)?.[1], has = r => r.test(` ${flat(rest)} `), date = from ?? d, x = { date, time, to }, mine = has(/ (i|my|me|we|us|our) /), one = who[0];
  if (cls && !db.classes.has(cls)) return { find: 'nothing', why: `There is no class ${cls}.` };
  if (has(/ (form teachers?|ft|fts) /) && (cls || one)) return { find: 'form', cls, who: one };
  if (has(/ (teach|teaches|teaching|taught|takes|teacher|teachers) /) && has(/ (who|which|whos|teacher|teachers) /) && (cls || one?.who[0][0] === 'student')) return time && cls && !subject ? { find: 'where', cls, ...x } : { find: 'teaches', cls, who: one, subject, ...x };
  if (has(/ (free|available|cover|relieve|common free|common time) /) && who.length && !mine) return time ? { find: 'where', who: one, ...x } : { find: 'meet', who, solo: true, ...x };
  if (has(/ (free|available|cover|relieve|common free|common time) /)) return who.length ? { find: 'meet', who, ...x } : mine && !has(/ (who|which|anyone|any|teachers?|cover|relieve) /) ? { find: 'meet', who: [], ...x } : { find: 'free', dept, ...x, time: time ?? (from && from !== d ? undefined : t) };
  if (has(/ (late|latecomers?) /)) return { find: 'late', cls, who: one, ...x };
  if (has(/ (leaving early|left early|early|gone home) /)) return { find: 'early', cls, ...x };
  if (has(/ (reports?|reporting|ro|boss|supervisor) /) && (one?.who[0][0] === 'staff' || mine)) return { find: 'boss', who: one ?? { said: 'you', who: [['staff', me]] } };
  if (has(/ (roles?|ccas?|committees?|emergency|appointments?|portfolios?) /) && (one?.who[0][0] === 'staff' || mine)) return { find: 'roles', who: one ?? { said: 'you', who: [['staff', me]] } };
  if (!one && !cls && !has(/ when /) && has(/ (who|whos|which|runs?|ic|2ic|charge|leads?|heads?|members?|team|teams|committee|cca) /)) { const teams = teamsIn(rest, db); if (teams.length) return { find: 'team', teams }; }
  if (one && has(/ (subjects?|combination|combi|take|takes|taking) /) && one.who[0][0] === 'student') return { find: 'takes', who: one };
  if (one) return has(/ (timetable|lessons?|schedule|teach|teaching|have|day) /) || from && !time && from !== d ? { find: 'day', who: one, ...x } : { find: 'where', who: one, ...x };
  if (cls) return has(/ (timetable|lessons?|have) /) || from && from !== d ? { find: 'day', cls, ...x } : { find: 'where', cls, ...x };
  if (has(/ (due|to do|todo|deadlines?|outstanding|tasks?|need to do|must do|should i do) /)) return { find: 'todo' };
  if (has(/ (out|away|on course) /) && has(/ (who|which|anyone|teachers?|students?) /)) return { find: 'out', ...x };
  if (mine && has(/ (next|now) /) || mine && time) return { find: 'where', who: { said: 'you', who: [['staff', me]] }, ...x };
  if (mine && has(/ (lessons?|timetable|teach|teaching|have|day|schedule) /) && !to) return { find: 'day', who: { said: 'you', who: [['staff', me]] }, ...x };
  const about = flat(rest).split(' ').filter(w => w.length > 2 && (!SMALL.has(w) || THING.has(w)) && !DAY.some(y => y.startsWith(w)));
  if (about.length) { const l = { find: 'about', words: about, level, from, to: to ?? from, when: /^\s*when\b/i.test(q) && flat(q), next: has(/ next /) }; if (about.length < 5 && results(l, { db, me, d, t }).length) return l; if (about.some(w => !THING.has(w))) return null; }
  return from || level || has(/ (on|happening|events?|brief|anything|dates?|week) /) ? { find: 'dates', level, from: date, to: to ?? (from ? from : addDays(d, 6)) } : null;
}

/* Everything with a date or an address, for questions about a thing and not a person */
function results({ words = [], level, from, to }, { db, me, d }) {
  const hit = s => { const f = ` ${flat(s)} `; return words.every(w => f.includes(` ${w}`) || w.endsWith('s') && f.includes(` ${w.slice(0, -1)}`)); }, inside = (a, b) => !from || a && a <= (to ?? from) && (b || a) >= from, s = db.staff.get(me), lv = l => !level || !l || l.split(';').includes(level);
  const mine = isFor(db, me, d), out = [];
  for (const e of db.T.events) if (hit(e.title) && lv(e.levels) && (from ? inside(e.start_date, e.end_date) : (e.end_date || e.start_date) >= d) && (!e.department || e.department === s?.department || s?.type === 'leader')) out.push({ date: e.start_date, end: e.end_date, time: e.start, text: e.title });
  for (const p of papers(db.T)) if ((words.length || level) && hit(`${p.title} assessment test`) && lv(String(p.cohort)) && (from ? inside(p.start_date, p.end_date) : (p.end_date || p.start_date) >= d)) out.push({ date: p.start_date, end: p.end_date, time: p.start, text: p.title, go: ['exam', 'plan'] });
  for (const a of db.T.activities) if (a.status !== 'cancelled' && hit(`${a.title} ${a.kind} ${a.venue}`) && (from ? inside(a.start_date, a.end_date) : (a.end_date || a.start_date) >= d)) out.push({ date: a.start_date, end: a.end_date, time: a.start, text: a.title, go: ['events', a.activity_id] });
  for (const b of db.T.brief_items) if (b.kind !== 'lead' && hit(b.text) && lv(b.levels) && (words.length || mine(b) || level) && (from ? inside(b.date, b.end_date) : (b.end_date || b.date || addDays(b.week_start, 6)) >= d)) out.push({ date: b.kind === 'do' ? b.end_date : b.date, end: b.kind === 'do' ? '' : b.end_date, said: b.time_text, text: words.length ? b.text : gist(b.text), go: ['today'], due: b.kind === 'do' });
  if (words.length && !from) for (const l of db.T.links) if (hit(`${l.title} ${l.note}`)) out.push({ text: l.title, note: l.note, url: l.url });
  return out.sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.time ?? '').localeCompare(b.time ?? ''));
}

/** Looks it up. The answer is plain data: the page decides how it looks. */
export function answer(l, ctx) {
  const { db, me, d, t } = ctx, viewer = me, cap = 12;
  if (l.find === 'nothing') return { kind: 'say', text: l.why };
  if (['where', 'day', 'takes', 'form', 'boss', 'roles'].includes(l.find) && l.who?.who.length > 1) { const all = l.who.who; return { kind: 'which', find: l.find, said: l.who.said, who: all.slice(0, cap), more: all.length - cap, date: l.date, time: l.time ?? (l.date === d ? t : undefined) }; }
  const one = l.who?.who?.[0];
  if (l.find === 'where') { if (l.cls) return { kind: 'class', cls: l.cls, date: l.date, time: l.time ?? t }; return { kind: 'where', who: one, date: l.date, time: l.time ?? (l.date === d ? t : '08:00') }; }
  if (l.find === 'day') return l.cls ? { kind: 'class', cls: l.cls, date: l.date, time: l.time ?? t } : { kind: 'day', who: one, date: l.date };
  if (l.find === 'team') return { kind: 'team', teams: l.teams };
  if (l.find === 'roles') return { kind: 'roles', who: one };
  if (l.find === 'boss') return { kind: 'boss', who: one, ro: db.staff.get(one[1])?.ro_id, co: db.staff.get(one[1])?.co_id };
  if (l.find === 'takes') return { kind: 'takes', who: one };
  if (l.find === 'form') { const cls = l.cls ?? (one[0] === 'student' ? db.students.get(one[1]).class_id : db.formClass(one[1])), c = db.classes.get(cls); return c ? { kind: 'form', cls, staff: [c.ft1_id, c.ft2_id].filter(Boolean) } : { kind: 'say', text: 'No form class was found.' }; }
  if (l.find === 'teaches') {
    const ids = l.cls ? db.classList(l.cls, l.date).map(s => s.student_id) : [one[1]], days = Array.from({ length: 14 }, (_, i) => addDays(monday(l.date), i)), got = new Map();
    for (const id of ids) for (const x of days) for (const r of db.studentDay(id, x)) if (r.kind === 'lesson' && r.sure && (!l.subject || r.groups.some(g => db.groups.get(g).subjects.split(';').some(c => l.subject.split(';').includes(c))))) for (const s of r.staff) { const k = r.title + '|' + s; if (!got.has(k)) got.set(k, { title: r.title, staff: s, ids: new Set() }); got.get(k).ids.add(id); }
    return { kind: 'teaches', cls: l.cls, who: one, all: ids.length, rows: [...got.values()].sort((a, b) => a.title.localeCompare(b.title) || b.ids.size - a.ids.size).map(r => ({ ...r, n: r.ids.size })) };
  }
  if (l.find === 'free') {
    const day = db.day(l.date); if (!day.school) return { kind: 'say', text: `No school: ${day.why}.`, date: l.date }; const all = db.T.staff.filter(s => db.hasLessons(s.staff_id) && (!l.dept || s.department === l.dept) && (!s.active_to || l.date <= s.active_to));
    const at = l.time, rows = all.map(s => ({ s, free: db.free([s.staff_id], l.date, 5) })).map(x => ({ staff: x.s.staff_id, slot: at ? x.free.find(f => f.start <= at && at < f.end) : null, slots: x.free.filter(f => mins(f.end) - mins(f.start) >= 30) })).filter(x => at ? x.slot : x.slots.length).sort((a, b) => at ? b.slot.end.localeCompare(a.slot.end) : 0);
    return { kind: 'free', dept: l.dept, date: l.date, time: at, all: all.length, rows };
  }
  if (l.find === 'meet') { const vague = l.who.find(p => p.who.filter(w => w[0] === 'staff').length !== 1); if (vague) return { kind: 'which', find: 'meet', said: vague.said, who: vague.who.filter(w => w[0] === 'staff').slice(0, cap), more: 0, date: l.date }; const ids = [...new Set([...(db.hasLessons(me) && !l.solo ? [me] : []), ...l.who.map(p => p.who.find(w => w[0] === 'staff')[1])])]; return { kind: 'meet', ids, date: l.date, slots: db.day(l.date).school ? db.free(ids, l.date) : [], why: db.day(l.date).why }; }
  if (l.find === 'late' || l.find === 'early') {
    if (one?.[0] === 'student') { const s = db.students.get(one[1]); return db.mayRead(viewer, s.class_id) ? { kind: 'latecount', who: one, n: db.late(one[1], l.date).length } : { kind: 'say', text: 'The late record is open to the form teachers, General Office and leaders.' }; }
    const type = l.find === 'late' ? 'LateArrival' : 'EarlyLeave', rows = db.moves(l.date, type).filter(m => (!l.cls || m.class_id === l.cls) && (l.date !== d || m.time <= t)), may = rows.filter(m => db.mayRead(viewer, m.class_id)); return { kind: 'moves', type, date: l.date, cls: l.cls, form: db.formClass(viewer), all: ['office', 'leader'].includes(db.staff.get(viewer)?.type), rows: may };
  }
  if (l.find === 'out') { const on = db.T.activities.filter(a => a.status !== 'cancelled' && a.start_date <= l.date && l.date <= (a.end_date || a.start_date)).map(a => db.activity(a.activity_id)); return { kind: 'out', date: l.date, rows: on }; }
  if (l.find === 'todo') return { kind: 'todo', rows: briefFor(db, me, d).todo.filter(x => x.mine) };
  const rows = results(l, ctx), dated = rows.filter(r => r.date), asked = new Set((l.when || '').split(' '));
  // one date is given as the answer only when it is the only one, the next one was asked for, or its title is what was asked
  const the = !l.when ? null : dated.length === 1 || l.next ? dated[0] : dated.find(r => !r.said && flat(r.text.replace(/\(.*?\)/g, '')).split(' ').every(w => asked.has(w)));
  return { kind: 'things', the, rows: l.next && the ? [the] : the ? [the, ...rows.filter(r => r !== the)] : rows, from: l.from, to: l.to, level: l.level, words: l.words };
}

/* When the app is not sure: what an AI is asked, and what may come back */
/** The question with every name taken out. Any other word with a capital letter that is not known goes too, and so do long numbers and addresses. */
export function mask(q, { db, d }) {
  let out = q; const who = []; for (const p of people(q, db, d)) { who.push(p); const at = p.said.split(' ').map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^\\p{L}\\p{N}]+'); out = out.replace(new RegExp(at, 'u'), `[person ${who.length}]`); }
  const known = new Set([...SMALL, ...DAY, ...DAY.map(x => x.slice(0, 3)), ...MONTH, 'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december', 'tga', 'tgb', 'aor', 'rams', 'cca', 'ptm', 'hod', 'moe', 'ip', 'ro', ...subjectWords(db).keys()].map(x => x.toLowerCase())), depts = new Set(db.departments(d).flatMap(x => flat(x).split(' ')));
  out = out.replace(/\S+@\S+/g, '[address]').replace(/\b[A-Z]?\d{4,}[A-Z]?\b/gi, '[number]').replace(/(\[[^\]]*\])|\p{Lu}[\p{L}'’-]*/gu, (w, tag, i) => tag || known.has(flat(w).replace(/ /g, '')) || known.has(w.toLowerCase()) || depts.has(flat(w)) || /^(Sec|I)$/.test(w) || /[1-5]\s*$/.test(out.slice(0, i)) && w.length < 2 ? w : '[name]');
  return { text: out.trim(), who };
}
const FINDS = { where: 'where a person or class is at a time', day: 'the lessons of a person or class on a date', free: 'which teachers are free, in a department or all', meet: 'when the asker and the named teachers are all free', teaches: 'who teaches a class or student, for a subject or all', form: 'form teachers of a class or student', takes: 'the subjects a student takes', late: 'who came late', early: 'who is leaving early', out: 'who is out on an event', team: 'who is in a committee, CCA or emergency team, and who is in charge of it', roles: 'the roles of a teacher or the asker: committee, CCA, emergency team', boss: 'who a teacher or the asker reports to', todo: 'what the asker has to do, and when it is due', dates: 'what is on in school between two dates', about: 'search school dates, events, the weekly brief and forms for words' };
export const PROMPT = (d, t, subjects) => `You turn a question from a teacher in a Singapore secondary school into ONE lookup. You never answer the question itself.
Reply with JSON only: {"find": string, "person": number or null, "class": string or null, "subject": string or null, "level": "1" to "5" or null, "department": string or null, "date": "YYYY-MM-DD" or null, "to": "YYYY-MM-DD" or null, "time": "HH:MM" or null, "words": list of strings}
"find" is one of:
${Object.entries(FINDS).map(([k, v]) => `- ${k}: ${v}`).join('\n')}
- none: when no lookup fits
People are written as [person 1], [person 2]: give the number. "class" looks like 2A1. "subject" is one of these codes: ${subjects}. "words" is only for about and team: one to three plain words that would appear in the title or in the name of the team. Now it is ${dayOf(d)} ${d}, ${t}.`;
/** Turns the reply into a lookup. Anything outside the list is refused. */
export function fromAI(reply, who, { db, me, d, t }) {
  let r; try { r = JSON.parse(String(reply).replace(/^[\s\S]*?(\{[\s\S]*\})[\s\S]*$/, '$1')); } catch { return null; }
  if (!r || !Object.hasOwn(FINDS, r.find)) return null; const str = v => typeof v === 'string' ? v : '', ok = v => /^\d{4}-\d\d-\d\d$/.test(str(v)) && !isNaN(Date.parse(v)) ? v : undefined;
  const cls = db.classes.has(str(r.class).toUpperCase()) ? r.class.toUpperCase() : undefined, p = who[+r.person - 1], date = ok(r.date) ?? d, l = { find: r.find, cls, who: p, subject: db.subjects.has(str(r.subject)) ? r.subject : undefined, level: /^[1-5]$/.test(r.level) ? String(r.level) : undefined, dept: str(r.department) && deptIn(r.department, db, d), date, to: ok(r.to), time: /^([01]\d|2[0-3]):[0-5]\d$/.test(str(r.time)) ? r.time : undefined };
  if (l.find === 'meet') return { ...l, who: who }; if (l.find === 'dates') return { ...l, from: date, to: l.to ?? date }; if (l.find === 'free') return { ...l, time: l.time ?? (date === d && !r.date ? t : undefined) };
  if (l.find === 'about') { const words = (Array.isArray(r.words) ? r.words : []).flatMap(w => flat(str(w)).split(' ')).filter(w => w.length > 2).slice(0, 4); return words.length ? { ...l, words, from: ok(r.date), to: l.to ?? ok(r.date) } : null; }
  if (l.find === 'team') { const teams = teamsIn((Array.isArray(r.words) ? r.words : []).map(str).join(' '), db); return teams.length ? { ...l, teams } : null; }
  if (['roles', 'boss'].includes(l.find) && p && p.who[0][0] !== 'staff') return null;
  if (['where', 'day', 'roles', 'boss'].includes(l.find) && !p && !cls) return { ...l, who: { said: 'you', who: [['staff', me]] } };
  return ['form', 'teaches'].includes(l.find) && !p && !cls || l.find === 'takes' && p?.who[0][0] !== 'student' ? null : l;
}

/** Gemini, with the teacher's own key. The model is chosen from the ones that key can use today, because names change often. */
export const gemini = keyOf => {
  const at = 'https://generativelanguage.googleapis.com/v1beta/models', call = (path, body) => fetch(at + path, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': keyOf(), ...(body && { 'Content-Type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(20000) }); let model;
  const why = s => s === 429 ? 'Gemini is busy. Try again in a minute.' : [400, 401, 403].includes(s) ? 'Google did not accept the key. Check it in Settings.' : `Gemini answered with an error (${s}).`;
  const choose = async () => {
    const r = await call('?pageSize=200'); if (!r.ok) throw new Error(why(r.status));
    const all = ((await r.json()).models ?? []).filter(m => m.supportedGenerationMethods?.includes('generateContent')).map(m => m.name.replace('models/', '')).filter(m => /^gemini-\d/.test(m) && /flash/.test(m) && !/image|tts|audio|live|embedding|vision|robotics|computer|nano|exp/.test(m)), rank = m => (parseFloat(m.match(/\d+(\.\d+)?/)[0]) * 100) - (/lite/.test(m) ? 20 : 0) - (/preview/.test(m) ? 1000 : 0);
    if (!all.length) throw new Error('This key has no Gemini model the app can use.'); return all.sort((a, b) => rank(b) - rank(a));
  };
  return {
    name: 'Gemini', ready: () => !!keyOf(), check: async () => { model = null; await choose(); return true; },
    async ask(system, text) {
      for (const m of model ? [model] : (await choose()).slice(0, 3)) {
        const r = await call(`/${m}:generateContent`, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0, maxOutputTokens: 2048 } });
        if (r.status === 404) { model = null; continue; } if (!r.ok) throw new Error(why(r.status)); model = m;
        return ((await r.json()).candidates?.[0]?.content?.parts ?? []).filter(p => p.text && !p.thought).map(p => p.text).join('');
      }
      throw new Error('Gemini did not offer a model that works with this key. Try again.');
    },
  };
};
