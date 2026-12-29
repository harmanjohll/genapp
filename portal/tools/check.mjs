#!/usr/bin/env node
/* Checks a folder of data files against portal/data/structure.json, then asks it the questions the modules will ask.
     node portal/tools/check.mjs            the made up data in this repository
     node portal/tools/check.mjs <folder>   real files, kept outside this repository. Files not there yet are named, not failed. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { csv, open, mins } from '../engine.js';
import { readCombi, heading, LABELS } from '../combi.js';

const here = path.dirname(fileURLToPath(import.meta.url)), sample = path.join(here, '../data/sample');
const dir = process.argv[2] ? path.resolve(process.argv[2]) : sample, isSample = dir === path.resolve(sample);
const S = JSON.parse(fs.readFileSync(path.join(here, '../data/structure.json'), 'utf8')).tables;
let failed = 0;
const say = (ok, what, more = []) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (ok ? '' : ': ' + more.slice(0, 5).join(' | ') + (more.length > 5 ? ` and ${more.length - 5} more` : ''))); };

const date = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const kinds = {
  id: v => /^[A-Z]\d{3,}$/.test(v), text: () => true, codes: () => true, list: () => true, date, number: v => /^\d+$/.test(v),
  time: v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v), email: v => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(v), class: v => /^[1-5][AB]\d$/.test(v),
  cohorts: v => v.split(';').every(x => /^[1-5][AB]$/.test(x)), 'date and time': v => /^.{10}T\d\d:\d\d$/.test(v) && date(v.slice(0, 10)),
};
const fits = (type, v) => type.startsWith('one of ') ? type.slice(7).split(', ').includes(v) : kinds[type](v);

/* The structure itself */
const wrong = [];
for (const [t, T] of Object.entries(S)) {
  const names = T.columns.map(c => c.name);
  T.key.forEach(k => names.includes(k) || wrong.push(`${t}: key ${k}`));
  for (const c of T.columns) {
    if (!c.type.startsWith('one of ') && !kinds[c.type]) wrong.push(`${t}.${c.name}: type ${c.type}`);
    if (c.link && !c.link.startsWith('choices:')) { const [a, b] = c.link.split('.'); if (!S[a]?.columns.some(x => x.name === b)) wrong.push(`${t}.${c.name}: link ${c.link}`); }
  }
}
say(!wrong.length, 'The structure is complete: every key, type and link exists', wrong);

/* The files */
const D = {}, away = [];
for (const [t, T] of Object.entries(S)) {
  const f = path.join(dir, t + '.csv');
  if (!fs.existsSync(f)) { away.push(t); continue; }
  const [head, ...rows] = csv(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, ''));
  D[t] = rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
  const bad = [], seen = new Set(), cols = T.columns.map(c => c.name);
  cols.filter(c => !head.includes(c)).forEach(c => bad.push('missing column ' + c));
  head.filter(h => !cols.includes(h)).forEach(h => bad.push('unknown column ' + h));
  D[t].forEach((r, i) => {
    for (const c of T.columns) { const v = r[c.name]; if (!v) { if (c.need) bad.push(`row ${i + 2}: ${c.name} is empty`); } else if (!fits(c.type, v)) bad.push(`row ${i + 2}: ${c.name} "${v}" is not ${c.type}`); }
    const k = T.key.map(x => r[x]).join(' ');
    if (seen.has(k)) bad.push(`row ${i + 2}: ${k} is there twice`); seen.add(k);
  });
  say(!bad.length, `${t}: ${rows.length} rows, columns and values`, bad);
}
const broken = [];
for (const [t, T] of Object.entries(S)) for (const c of T.columns) {
  if (!c.link || !D[t]) continue;
  const list = c.link.startsWith('choices:') ? c.link.slice(8) : null, [a, b] = c.link.split('.');
  if (!D[list ? 'choices' : a]) continue;
  const have = new Set(list ? D.choices.filter(x => x.list === list).map(x => x.value) : D[a].map(x => x[b]));
  const lost = D[t].flatMap(r => (c.type === 'codes' ? r[c.name].split(';') : [r[c.name]])).filter(v => v && !have.has(v));
  if (lost.length) broken.push(`${t}.${c.name} not in ${c.link}: ${[...new Set(lost)].slice(0, 4).join(', ')}`);
}
say(!broken.length, 'Every link between files leads somewhere', broken);

/* Rules that a single column cannot show */
const by = (rows, k) => rows.reduce((m, r) => (m.get(r[k])?.push(r) ?? m.set(r[k], [r]), m), new Map());
const clash = rows => { const s = [...rows].sort((a, b) => (a.timetable_id + a.week + a.day + a.start).localeCompare(b.timetable_id + b.week + b.day + b.start)); return s.filter((r, i) => i && ['timetable_id', 'week', 'day'].every(k => s[i - 1][k] === r[k]) && s[i - 1].end > r.start); };
if (D.lessons) {
  say(D.lessons.every(l => l.start < l.end && (l.kind === 'school' ? l.title : l.group_id)), 'Every lesson ends after it starts and has a group or a title', ['see lessons.csv']);
  const two = [...by(D.lessons, 'staff_id').values()].flatMap(clash);
  say(!two.length, 'No teacher is in two places', two.map(l => `${l.staff_id} ${l.week} ${l.day} ${l.start}`));
}
if (D.groups) { const x = D.groups.filter(g => g.class_id && g.cohorts !== g.class_id.slice(0, 2)); say(!x.length, 'A class name gives the level and TG: 1A3 is Sec 1, TG A', x.map(g => g.group_id)); }
if (D.movements) {
  const x = D.movements.filter(m => (m.reason === 'Others' && !m.other_reason) || (m.type === 'EarlyLeave' && !m.approved_by) || (m.type === 'LateArrival' && m.left_at));
  say(!x.length, 'Movements: Others is explained, early leave is approved', x.map(m => m.movement_id));
}

/* The questions the app asks, through the same engine the pages use */
if (['lessons', 'groups', 'group_members', 'students', 'weeks', 'timetables', 'movements', 'classes', 'staff'].every(t => D[t])) {
  const db = open(D), when = ['2027-01-12', '10:05'], days = ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22'], ids = D.students.map(s => s.student_id);
  const two = ids.filter(id => days.some(d => db.studentDay(id, d).filter(r => r.sure).some((r, i, a) => i && a[i - 1].end > r.start)));
  say(!two.length, 'Search: no student is in two places over two weeks', two);
  const at = ids.map(id => db.whereStudent(id, ...when)), has = at.filter(x => x.state === 'lesson').length;
  say(has > ids.length * .7, `Search: on ${when.join(' at ')}, ${has} of ${ids.length} students have a lesson and a teacher`, ['too few']);
  const busy = D.staff.filter(s => db.whereStaff(s.staff_id, ...when).state === 'lesson').length, free = D.staff.filter(s => s.type === 'teacher' && db.whereStaff(s.staff_id, ...when).state !== 'lesson').length;
  say(free && busy, `Relief: at that time ${busy} teachers are teaching and ${free} are not`, ['nobody']);
  if (D.student_subjects) {
    // Take every group list away. Whatever the app still calls certain must be right.
    const bare = open({ ...D, group_members: [] }), wrong = []; let all = 0, sure = 0;
    for (const id of ids.filter(i => db.memberOf.has(i))) for (const d of days) { const got = bare.studentDay(id, d); for (const r of db.studentDay(id, d)) if (r.kind === 'lesson' && r.sure) { const g = got.filter(x => x.start <= r.start && r.start < x.end), m = mins(r.end) - mins(r.start); all += m; if (g.length === 1 && g[0].sure) { sure += m; if (!g[0].staff.includes(r.staff[0])) wrong.push(`${id} ${d} ${r.start}`); } } }
    say(!wrong.length, `Search: with subject combinations but no group lists, ${Math.round(100 * sure / all)}% of lessons are certain, and none of those is wrong`, wrong);
  }
  const off = db.day('2027-02-08'), wknd = db.day('2027-01-16'); say(!off.school && !wknd.school && db.day('2027-01-27').home, 'Today: a holiday, a weekend and a Home Based Learning day are each known', [off.why, wknd.why]);
  /* The late count restarts each term */
  const lates = D.movements.filter(m => m.type === 'LateArrival' && !m.cancelled_by), late = by(lates, 'student_id'), noTerm = lates.filter(m => !date(m.date) || !db.term(m.date));
  say(!noTerm.length, 'Student Movement: every late arrival falls in a term', noTerm.map(m => `${m.movement_id} ${m.date}`));
  const both = [...late.keys()].find(id => new Set(late.get(id).filter(m => date(m.date)).map(m => db.term(m.date))).size > 1);
  if (both) { const mine = late.get(both).map(m => m.date).sort(), last = db.late(both, mine.at(-1)).length, before = mine.filter(d => db.term(d) !== db.term(mine.at(-1))).length; say(last + before === mine.length, `Student Movement: the count restarts each term. ${both}: ${before} before, ${last} in Term ${db.term(mine.at(-1))}`, ['the terms do not add up']); }
  else if (isSample) say(false, 'Student Movement: the count restarts each term', ['nobody in the made up data was late in both terms']);
  const s = D.students.find(x => x.student_id === lates[0]?.student_id), ft = db.classes.get(s?.class_id)?.ft1_id, other = D.staff.find(x => x.type === 'teacher' && db.formClass(x.staff_id) && db.formClass(x.staff_id) !== s?.class_id)?.staff_id, office = D.staff.find(x => x.type === 'office')?.staff_id;
  say(db.mayRead(ft, s?.class_id) && db.mayRead(office, s?.class_id) && !db.mayRead(other, s?.class_id) && !db.mayRead(undefined, s?.class_id), 'The late record opens for the form teacher and the office, not for another teacher', [s?.class_id]);
  const out = D.movements.find(m => m.type === 'EarlyLeave' && m.left_at && date(m.date));
  say(out && db.whereStudent(out.student_id, out.date, out.left_at).state === 'left', 'A student seen out at the gate shows as left, whatever the timetable says', ['still in class']);
  say(D.movements.some(m => date(m.date) && db.moves(m.date, 'EarlyLeave').length), 'Emergency Ops: students who left can be taken off the headcount; absentees need their own file', ['no movements']);
  console.log(`NOTE  ${D.groups.filter(g => !db.roll.has(g.group_id)).length} of ${D.groups.length} groups have no students yet`);
}

/* School Cockpit's subject combination list, on the made up Sec 4s. Marks are put into its mark columns first, to prove that none gets through */
if (isSample) {
  const rows = csv(fs.readFileSync(path.join(here, '../data/cockpit/subject_combi.csv'), 'utf8')), head = rows.find(r => r.includes('Name')), name = new Map(D.student_names.map(n => [n.student_id, n.name])), people = D.students.map(s => ({ ...s, name: name.get(s.student_id) }));
  const start = rows.indexOf(head) + 1, marks = head.map((h, i) => i > 3 && !heading(h)); rows.slice(start).forEach(r => marks.forEach((m, i) => { if (m) r[i] = '77'; }));
  const got = readCombi(rows, people), key = r => `${r.student_id} ${r.subjects} ${r.g_level}`, four = new Set(D.students.filter(s => s.class_id[0] === '4').map(s => s.student_id));
  const silent = new Set(got.marksOnly.map(x => `${LABELS[x.slice(0, -3).toUpperCase()]} ${x.slice(-2)}`)), have = new Set(got.rows.map(key)), want = D.student_subjects.filter(r => four.has(r.student_id)).map(key), lost = want.filter(k => !have.has(k) && !silent.has(k.slice(k.indexOf(' ') + 1))), extra = [...have].filter(k => !want.includes(k));
  say(!lost.length && !extra.length && !got.unplaced.length && !got.unknown.length, `Subject combination list: ${got.students} students and ${got.rows.length} subjects read, as G3, G2 and G1`, [...lost, ...extra, ...got.unknown]);
  console.log(`NOTE  The list has marks but no subject column for: ${got.marksOnly.join('; ')}`);
  say(marks.filter(Boolean).length > 100 && !JSON.stringify(got).includes('77"') && !got.rows.some(r => Object.values(r).includes('77')), `Subject combination list: ${marks.filter(Boolean).length} other columns, marks included, were not read`, ['a mark got through']);
  say(['EL - O-NIL(K300)', 'EL - N(A)-NIL(01190)', 'EL - N(T)-NIL(01195)', 'PE-NIL(-)'].map(h => heading(h).g_level).join() === 'G3,G2,G1,' && !heading('EL - G3') && !heading('B/AL/G'), 'O is G3, N(A) is G2, N(T) is G1', ['levels']);
  const twin = readCombi(rows, [...people, { ...people.find(p => four.has(p.student_id)), student_id: 'B0000' }]); say(twin.unplaced.length === 1, 'Two students with one name in one class are reported, never guessed', ['not reported']);
}
if (isSample) {
  const mail = Object.values(D).flat().flatMap(r => Object.values(r)).filter(v => kinds.email(v) && !v.endsWith('@example.org'));
  say(!mail.length, 'The made up data holds no real email address', mail);
}
if (away.length) console.log('Not there yet: ' + away.map(t => t + (S[t].later ? ' (expected later)' : S[t].source === 'app' ? ' (written by the app)' : '')).join(', '));
console.log(failed ? `${failed} FAILED` : 'All checks PASS');
process.exit(failed ? 1 : 0);
