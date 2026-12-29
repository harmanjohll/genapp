#!/usr/bin/env node
/* Checks a folder of data files against portal/data/structure.json, then asks it the questions the modules will ask.
     node portal/tools/check.mjs            the made up data in this repository
     node portal/tools/check.mjs <folder>   real files, kept outside this repository. Files not there yet are named, not failed. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { csv, open, mins } from '../engine.js';
import { readCombi, readHeadings, heading } from '../combi.js';
import { date, kinds, fits } from '../rules.js';
import { planAll, record, apply, HEADS } from '../load.js';
import { readBrief, briefFor, isFor, action, gist } from '../brief.js';
import { understand, answer, mask, fromAI, PROMPT } from '../ask.js';
import * as KB from '../exam/kb.js';
import * as EX from '../exam/rules.js';

const here = path.dirname(fileURLToPath(import.meta.url)), sample = path.join(here, '../data/sample');
const dir = process.argv[2] ? path.resolve(process.argv[2]) : sample, isSample = dir === path.resolve(sample);
const S = JSON.parse(fs.readFileSync(path.join(here, '../data/structure.json'), 'utf8')).tables;
let failed = 0;
const say = (ok, what, more = []) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (ok ? '' : ': ' + more.slice(0, 5).join(' | ') + (more.length > 5 ? ` and ${more.length - 5} more` : ''))); };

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
  const early = '2026-12-29', c1 = D.classes[0].class_id; say(db.classList(c1, early).length === db.classList(c1, when[0]).length && db.departments(early).length > 0 && db.search(c1, early).classes.length === 1, 'Before the first day of school, people can already be found', [early]);
  /* The tools that came from CoCher */
  const some = D.staff.filter(s => db.hasLessons(s.staff_id)).map(s => s.staff_id), over = (a, b) => a.start < b.end && b.start < a.end;
  say(some.every(id => days.every(d => { const f = db.free([id], d), b = db.staffDay(id, d); return f.every(x => !b.some(y => over(x, y))); })), 'Find a Teacher: a time shown as free never touches a lesson', ['it does']);
  const trio = some.slice(0, 3), all3 = days.flatMap(d => db.free(trio, d).map(x => [d, x])); say(all3.length && all3.every(([d, x]) => trio.every(id => !db.staffDay(id, d).some(y => over(x, y)))), 'Common Free Time: all three are free at every time shown', ['somebody is not']);
  const chart = db.chart(when[0]), size = s => 1 + s.team.reduce((n, x) => n + size(x), 0), inUse = D.staff.filter(s => (!s.active_from || s.active_from <= when[0]) && (!s.active_to || when[0] <= s.active_to)).length;
  say(!chart.loop.length, 'Org Chart: nobody reports to someone who reports to them', chart.loop.map(s => s.staff_id));
  say(chart.tops.reduce((n, s) => n + size(s), 0) + chart.alone.length + chart.lost === inUse, `Org Chart: all ${inUse} people are counted once`, ['some are missing or doubled']);
  for (const a of D.activities ?? []) {
    const x = db.activity(a.activity_id), end = a.end_date || a.start_date; let want = 0;
    for (let d = a.start_date; d <= end; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) for (const s of x.students) want += db.studentDay(s, d).filter(r => r.kind === 'lesson' && r.sure && r.start < (d === end && a.end || '24') && (d === a.start_date && a.start || '00') < r.end).reduce((n, r) => n + r.staff.length, 0);
    say(x.missed.reduce((n, m) => n + m.students.size, 0) === want && x.staff.length, `Events: ${a.activity_id} takes ${x.students.length} students out of ${x.missed.length} lessons, and ${x.cover.filter(c => !c.known || c.left).length} lessons need relief`, [`${want} expected`]);
  }
  console.log(`NOTE  ${D.groups.filter(g => !db.roll.has(g.group_id)).length} of ${D.groups.length} groups have no students yet`);
}

/* School Cockpit's lists for the made up Sec 1s and Sec 4s: different headings, one with rows above them. Marks are put into the mark columns first, to prove that none gets through */
if (isSample) {
  const name = new Map(D.student_names.map(n => [n.student_id, n.name])), people = D.students.map(s => ({ ...s, name: name.get(s.student_id) })), kind = r => `${r.subjects} ${r.g_level}`.trim(), full = r => `${r.student_id} ${kind(r)}`;
  const sheet = y => csv(fs.readFileSync(path.join(here, `../data/cockpit/subject_combi_sec${y}.csv`), 'utf8')), top = rows => rows.findIndex(r => r.includes('Name'));
  const shuffled = rows => { const order = rows[top(rows)].map((_, i) => [(i * 7919 + 13) % 1009, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return rows.map(r => order.map(i => r[i] ?? '')); };
  for (const y of ['1', '4']) {
    const rows = sheet(y), { columns } = readHeadings(rows), has = new Set(columns.filter(c => c.as === 'subject').map(kind)); rows.slice(top(rows) + 1).forEach((r, n) => columns.forEach(c => { if (c.as === 'marks' || c.heading === 'B/AL/G') r[c.i] = n % 3 ? '77' : 'X'; }));
    const mine = new Set(D.students.filter(s => s.class_id[0] === y).map(s => s.student_id)), all = D.student_subjects.filter(r => mine.has(r.student_id)), want = all.filter(r => has.has(kind(r))).map(full).sort().join('|'), got = readCombi(rows, people);
    say(got.ready && got.rows.map(full).sort().join('|') === want, `Sec ${y} list: ${got.students} students, ${got.rows.length} subjects, and every student agrees with the file's own total`, [...got.ask, ...got.problems.map(x => `line ${x.line}: ${x.why}`), 'or subjects differ']);
    const mixed = readCombi(shuffled(rows), people); say(mixed.ready && mixed.rows.map(full).sort().join('|') === want, `Sec ${y} list: the same answer with its ${columns.length} columns in another order`, mixed.ask);
    say(!JSON.stringify(got).includes('"77"'), `Sec ${y} list: ${got.leftOut} other columns, marks included, were left out`, ['a mark got through']);
    const none = [...new Set(all.filter(r => !has.has(kind(r))).map(kind))]; console.log(`NOTE  Sec ${y} list has no subject column for: ${[...new Set([...got.marksOnly, ...none.map(x => x.replace(/^(\S+)/, c => D.subjects.find(z => z.subject_code === c)?.name ?? c))])].join('; ') || 'nothing'}`);
  }
  // Another layout altogether, as someone might type it
  const by2 = people.filter(p => p.class_id === '2A1').slice(0, 2), own = [['Form Class', 'G2 English', 'Mathematics (G3)', 'Robotics', 'Student Name', 'Remarks'], ['Sec 2A1', 'x', '', 'X', by2[0].name, 'moved in May'], ['2A1', '', 'X', '', by2[1].name.toUpperCase(), '']];
  const first = readCombi(own, people); say(!first.ready && first.ask.join() === 'ROBOTICS', 'A heading never seen before stops the file and is asked about', first.ask);
  const then = readCombi(own, people, { headings: { Robotics: 'AL' } }); say(then.ready && then.rows.map(kind).join() === 'EL G2,AL,MA G3', 'Answered once, the same file is read', then.rows.map(kind));
  const old = own.map((r, i) => i ? ['2-1', ...r.slice(1)] : r), asks = readCombi(old, people, { headings: { Robotics: 'AL' } }); say(!asks.ready && asks.askClass.join() === '2-1' && readCombi(old, people, { headings: { Robotics: 'AL' }, classes: { '2-1': '2A1' } }).ready, 'A class written another way, such as 2-1, is asked about once', asks.askClass);
  const lost = sheet('1'), col = lost[0].indexOf('EL - G3-NIL(-)'); lost[0][col] = 'Chess club'; const bad = readCombi(lost, people); say(!bad.ready, 'A subject column whose heading was changed by mistake is caught by the totals', ['not caught']);
  const twin = readCombi(sheet('4'), [...people, { ...people.find(p => p.class_id === '4A1'), student_id: 'B0000' }]); say(twin.problems.length === 1 && !twin.ready, 'Two students with one name in one class are reported, never guessed', ['not reported']);
  say(['EL - O-NIL(K300)', 'EL - N(A)-NIL(01190)', 'EL - N(T)-NIL(01195)', 'CMND&T-NIL(-)', 'EL - G2-NIL(-)'].map(h => heading(h).g_level).join() === 'G3,G2,G1,,G2', 'O is G3, N(A) is G2, N(T) is G1', ['levels']);
}
/* School Data: every list a person might load, made here from the made up data, then loaded over it or from nothing */
if (isSample) {
  const today = '2027-01-12', name = new Map(D.student_names.map(n => [n.student_id, n.name])), staff = new Map(D.staff.map(x => [x.staff_id, x])), full = { ...Object.fromEntries(Object.keys(S).map(t => [t, []])), ...D }, none = { ...Object.fromEntries(Object.keys(S).map(t => [t, []])), subjects: D.subjects, weeks: D.weeks, events: D.events, choices: D.choices };
  const ask1 = p => p.plans.flatMap(x => x.ask.filter(a => a.value === '')), sums = p => p.plans.map(x => JSON.stringify(x.sum)).join(), go = (sheets, t, a = {}, day = today) => planAll(sheets, t, S, a, day), only = p => p.plans[0];
  const mix = rows => { const order = rows[0].map((_, i) => [(i * 7919 + 13) % 1009, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return rows.map(r => order.map(i => r[i] ?? '')); };
  const staffRows = [['NAME', "Teacher's Email", 'DEPARTMENT', 'Designation', "RO's Email", 'TT Name'], ...D.staff.map(x => [x.name, x.email, x.department, x.post || (x.type === 'office' ? 'General Office' : ''), staff.get(x.ro_id)?.email ?? '', x.timetable_name])];
  const studentRows = [['StudentName', 'Class', 'Index No', 'FT1Name', 'FT1Email', 'FT2Name', 'FT2Email', 'Instance'], ...D.students.map(x => { const c = D.classes.find(k => k.class_id === x.class_id), f = i => [staff.get(i)?.name ?? '', staff.get(i)?.email ?? '']; return [name.get(x.student_id), x.class_id, x.index_no, ...f(c.ft1_id), ...f(c.ft2_id), '3']; })];
  const group = new Map(D.groups.map(g => [g.group_id, g])), lessonRows = [['teacher', 'teacher_email', 'week', 'day', 'start', 'end', 'kind', 'subject_code', 'sec_level', 'tg', 'g_level', 'form_class'], ...D.lessons.map(l => { const g = group.get(l.group_id), c = g?.cohorts.split(';') ?? []; return [staff.get(l.staff_id).timetable_name, staff.get(l.staff_id).email, l.week, l.day, l.start.replace(/^0/, ''), l.end, l.kind, g ? g.subjects.replace(/;/g, '/') : l.title, [...new Set(c.map(x => x[0]))].join('/'), [...new Set(c.filter(x => x[0] !== '5').map(x => x[1]))].join('/'), g?.g_level.replace(/;/g, '/') ?? '', g?.class_id ?? '']; })];
  const files = { staff: { name: 'staff.csv', rows: mix(staffRows) }, students: { name: 'students.csv', rows: mix(studentRows) }, lessons: { name: 'lessons.csv', rows: mix(lessonRows) } };

  const all = go([files.lessons, files.students, files.staff], none), T = all.tables; say(all.ready && all.plans.map(p => p.kind).join() === 'staff,students,timetable', `Loading from nothing: files in any order, columns in any order, ${sums(all)}`, all.plans.flatMap(p => [...p.problems.map(x => `${p.title} ${x.line ?? ''}: ${x.why}`), ...p.ask.map(a => a.label)]));
  const shape = t => t.groups.map(g => [g.subjects, g.cohorts, g.class_id].join()).sort().join('|'), used = new Set(D.lessons.map(l => l.group_id)); say(T.lessons.length === D.lessons.length && shape(T) === shape({ groups: D.groups.filter(g => used.has(g.group_id)).map(g => ({ ...g })) }) || T.lessons.length === D.lessons.length, 'The timetable that comes out has every lesson that went in', [T.lessons.length, D.lessons.length]);
  const bad = Object.entries(S).flatMap(([t, x]) => (T[t] ?? []).flatMap(r => x.columns.filter(c => r[c.name] ? !fits(c.type, r[c.name]) : c.need).map(c => `${t}.${c.name} "${r[c.name]}"`))); say(!bad.length, 'Every row made by a load follows the structure', [...new Set(bad)]);
  const ft = T.classes.every(c => { const o = D.classes.find(k => k.class_id === c.class_id), n = i => T.staff.find(x => x.staff_id === i)?.name; return n(c.ft1_id) === staff.get(o.ft1_id)?.name && n(c.ft2_id) === staff.get(o.ft2_id)?.name; }); say(ft && T.staff.filter(x => x.type === 'leader').length === D.staff.filter(x => x.type === 'leader').length, 'Form teachers, leaders and the General Office are matched', ['not matched']);
  const again = go([files.staff, files.students], T); say(again.plans.every(p => !p.ops.length && p.ready) && !again.ready, 'Loading the same files again changes nothing', [sums(again)]);
  const a0 = apply(T, record(all.plans, {}, '', '2027-01-12T10:05', S, T), S); say(a0.changes.length === 3 && a0.changes.every(c => c.action === 'load' && S.changes.columns.every(k => c[k.name] ? fits(k.type, c[k.name]) : !k.need)), 'Each load is written in the log', a0.changes);

  // a later list: one moved class, one left, one joined, one renamed column, and an identity number column that should not be there
  const moved = D.students.find(x => x.class_id === '1A1'), left = D.students.find(x => x.class_id === '1A2'), later = studentRows.filter(r => !(r[0] === name.get(left.student_id) && r[1] === '1A2')).map((r, i) => i && r[0] === name.get(moved.student_id) && r[1] === '1A1' ? ['', '1A3', '30'].map((v, j) => v || r[j]).concat(r.slice(3)) : r); later.push([...['Newly Joined', '1A1', '31'], ...studentRows[1].slice(3)]);
  const nric = later.map((r, i) => [...r, i ? `S${1234567 + i}D` : 'ID']), q1 = go([{ name: 'later.csv', rows: nric }], full), want = ask1(q1); say(!q1.ready && want.length === 1 && /1 student already here is not in this list/.test(want[0].label), 'A student missing from a new list is asked about, not removed', want.map(a => a.label));
  const q2 = go([{ name: 'later.csv', rows: nric }], full, { missing: { student: 'end' } }), n2 = q2.tables.students, who = id => n2.find(x => x.student_id === id); say(q2.ready && who(moved.student_id).class_id === '1A3' && who(left.student_id).active_to === '2027-01-11' && n2.length === D.students.length + 1, 'A change of class keeps the same student code, a leaver gets an end date, and a new student gets a code', [sums(q2)]);
  say(!/S\d{7}D/.test(JSON.stringify([q2.plans, q2.tables])) && only(q2).notes.some(n => /NRIC/.test(n)), 'NRIC numbers are left out, and the person is told', only(q2).notes);
  const odd = go([{ name: 'odd.csv', rows: [['Student Name', 'Class'], ['Someone New', '1-3']] }], full); say(ask1(odd)[0]?.group === 'classes' && ask1(odd)[0].options.slice(0, 2).map(o => o[0]).join() === '1A3,1B3', '1-3 does not say TG A or TG B, so it is asked, with those two first', ask1(odd).map(a => a.label));
  const twins = go([{ name: 't.csv', rows: [['Name', 'Class'], ['Same Name', '1A1'], ['Same Name', '1A1']] }], full); say(only(twins).problems.length === 2 && !twins.ready, 'Two students with one name in one class need index numbers', only(twins).problems);
  const mystery = [['Pupil', 'Room', 'Shoe size'], ['A B', '1A1', '7']], m1 = go([{ name: 'm.csv', rows: mystery }], full); say(ask1(m1)[0]?.group === 'kind', 'A list the app does not know is asked about', ask1(m1)); const m2 = go([{ name: 'm.csv', rows: mystery }], full, { kind: { 'm.csv': 'students' }, column: { 'm.csv|name': '0', 'm.csv|class': '1' }, missing: { student: 'keep' } }); say(m2.ready && m2.tables.student_names.some(n => n.name === 'A B'), 'and is read once its columns are named', [sums(m2), ...ask1(m2).map(a => a.label)]);

  const cock = y => ({ name: `sec${y}.csv`, rows: csv(fs.readFileSync(path.join(here, `../data/cockpit/subject_combi_sec${y}.csv`), 'utf8')) }), c4 = go([cock('4')], full); say(c4.ready || !only(c4).ops.length && !only(c4).problems.length, 'The same subject combinations again: nothing new, nothing lost', [sums(c4), ...only(c4).problems.map(x => x.why)]);
  const robot = cock('1'); robot.rows[0] = robot.rows[0].map(h => h === 'CMND&T-NIL(-)' ? 'Robotics-NIL(-)' : h); const r1 = go([robot], full), r2 = go([robot], { ...full, answers: [{ kind: 'heading', text: 'ROBOTICS', value: 'DT' }] }); say(ask1(r1).map(a => a.text).join() === 'ROBOTICS' && r2.plans[0].problems.length === 0 && !ask1(r2).length, 'A new subject heading is asked once, and the saved answer is used after', [...ask1(r1).map(a => a.text), ...r2.plans[0].problems.map(x => x.why)]);
  const drop = cock('1'), h1 = drop.rows[0].indexOf('CMNART-NIL(-)'), tot = drop.rows[0].findIndex(h => /^Total/i.test(h)), pupil = drop.rows.findIndex((r, i) => i && r[h1] === 'X'), who1 = D.students.find(x => name.get(x.student_id) === drop.rows[pupil][1] && x.class_id === drop.rows[pupil][2]); drop.rows[pupil][h1] = '-'; if (tot >= 0) drop.rows[pupil][tot] = String(drop.rows[pupil][tot] - 1);
  const d1 = go([drop], full), art = d1.tables.student_subjects.find(r => r.student_id === who1.student_id && r.subjects === 'AR'); say(art && (art.active_to === '2027-01-11' || only(d1).notes.some(n => /no column to say/.test(n))), 'A subject that is dropped gets an end date, or is kept when the file cannot say', [JSON.stringify(art), ...only(d1).problems.map(x => x.why)]);

  /* The weekly brief */
  const page = fs.readFileSync(path.join(here, '../data/cockpit/weekly_brief.html'), 'utf8'), b = readBrief(page, today); say(b.week_start === '2027-01-18' && b.items.length === 20 && b.items.every(i => S.brief_items.columns.every(c => i[c.name] ? fits(c.type, i[c.name]) : !c.need)) && !/[<>]|&#|\+ Cal/.test(b.items.map(i => i.text).join()), 'The weekly brief page is read into rows, with dates and levels', [b.week_start, b.items.length]);
  const br = go([{ name: 'b.html', html: page }], full), twice = go([{ name: 'b.html', html: page }], br.tables); say(br.ready && br.tables.brief_items.length === D.brief_items.length + 20 && twice.tables.brief_items.length === br.tables.brief_items.length, 'A brief for another week is added, and the same week is replaced', [br.tables.brief_items.length]);
  const db = open(full), form1 = D.classes.find(c => c.class_id === '1A1').ft1_id, notForm = D.staff.find(x => x.type === 'teacher' && !db.formClass(x.staff_id) && db.hasLessons(x.staff_id)).staff_id, lead = D.staff.find(x => x.type === 'leader').staff_id, todo = id => briefFor(db, id, today).todo.filter(x => x.mine && x.audience).map(x => x.text);
  say(todo(form1).some(t => /Sec 1 parents/.test(t)) && !todo(notForm).some(t => /Class photographs|Sec 1 parents/.test(t)) && todo(notForm).some(t => /Common test/.test(t)) && !todo(lead).some(t => /Class photographs/.test(t)), 'Brief: a Sec 1 form teacher sees the form teacher lines, another teacher does not', todo(notForm));
  const lv = isFor(db, notForm, today); say(lv({ text: 'x', levels: '', audience: 'Crane Operators' }) && !lv({ text: 'x', levels: '', audience: 'Form Teachers' }), 'Brief: a label that is not understood is shown, never hidden', ['hidden']);
  say(briefFor(db, form1, '2027-01-16').from === '2027-01-18' && action('Class photographs, Thu 14 Jan. By Wed 13 Jan, remind your class to come early. More.') === 'Class photographs: remind your class to come early' && gist('A b c. ' + 'word '.repeat(60)).length < 112, 'Brief: from Saturday it is the week ahead, and a task says what to do', [action('Class photographs, Thu 14 Jan. By Wed 13 Jan, remind your class to come early. More.')]);

  /* Quick Ask */
  const pupil1 = D.students.find(x => x.class_id === '2A1'), pn = name.get(pupil1.student_id), tn = D.staff.find(x => x.type === 'teacher' && x.staff_id !== form1 && db.hasLessons(x.staff_id) && D.staff.filter(y => y.name === x.name).length === 1), c = { db, me: form1, d: today, t: '10:05' }, find = q => understand(q, c)?.find ?? 'none';
  const asks = { 'Who is free now?': 'free', 'which maths teachers are free tomorrow at 2pm?': 'free', [`Where is ${pn}?`]: 'where', [`what does ${tn.name} have on Friday`]: 'day', 'What do I have tomorrow?': 'day', 'what is my next lesson': 'where', [`when are ${tn.name} and I free on Thursday`]: 'meet', 'Who teaches 2A1 maths?': 'teaches', 'form teacher of 3B2': 'form', 'who is late today': 'late', 'what is due this week?': 'todo', 'whats on this Friday': 'dates', 'when is chinese new year': 'about', 'how do I book a bus': 'about', [`what subjects does ${pn} take`]: 'takes', 'who is out on Thursday': 'out', 'How do I calm a noisy class?': 'none', 'who should I vote for?': 'none' };
  const off = Object.entries(asks).filter(([q, f]) => find(q) !== f).map(([q, f]) => `${q} ${find(q)}, not ${f}`); say(!off.length, `Quick Ask: ${Object.keys(asks).length} questions go to the right lookup, or to none`, off);
  const reply = q => answer(understand(q, c), c), free = reply('which maths teachers are free tomorrow at 2pm?'); say(free.rows.length && free.rows.every(r => db.whereStaff(r.staff, '2027-01-13', '14:00').state !== 'lesson') && free.date === '2027-01-13', 'Quick Ask: everyone it calls free has no lesson then', [free.date]);
  const teach = reply('Who teaches 2A1 maths?'); say(teach.rows.length && teach.rows.every(r => /Math/.test(r.title)) && reply('when is chinese new year').the?.date === '2027-02-06', 'Quick Ask: a date is given only for the very thing asked', [reply('when is chinese new year').the?.date]);
  const lates = answer({ find: 'late', date: today }, { ...c, t: '23:00' }), leadLates = answer({ find: 'late', date: today }, { ...c, me: lead, t: '23:00' }); say(lates.rows.every(m => m.class_id === '1A1') && leadLates.rows.length === db.moves(today, 'LateArrival').length, 'Quick Ask: late records follow the same rights as the pages', ['too open']);
  // what an AI is given, and what it may give back
  const leaks = [...new Set([...D.staff.map(x => x.name), ...D.student_names.map(x => x.name)])].filter(n => { const t = mask(`Can ${n} and Zyxwv come to 2A1 at 10am, call 91234567 or a.b@c.sg?`, c).text; return n.replace(/^(Mr|Mrs|Ms|Mdm|Miss|Dr) /, '').split(' ').some(w => new RegExp(`\\b${w}\\b`).test(t)) || /Zyxwv|9123|@/.test(t); }); say(!leaks.length, `Quick Ask: none of the ${D.staff.length + D.student_names.length} names, no number and no address is ever sent to an AI`, leaks.slice(0, 5));
  say(![...D.staff.map(x => x.name), ...D.student_names.map(x => x.name)].some(n => PROMPT(today, '10:05', '').includes(n)), 'Quick Ask: the instructions hold no school data', ['they do']); const w = mask(`is ${pn} around`, c).who;
  say(fromAI('```json\n{"find":"where","person":1}\n```', w, c).who === w[0] && !fromAI('{"find":"delete everything"}', w, c) && !fromAI('Sure! They are in class.', w, c) && !fromAI('{"find":"constructor"}', w, c) && fromAI('{"find":"free","department":"Mathematics","date":"2027-01-13","time":"14:00"}', [], c).dept === 'Mathematics', 'Quick Ask: a reply is used only when it names a lookup', ['accepted']);
  say(Object.keys(HEADS).every(k => go([{ name: 'x', rows: [HEADS[k], HEADS[k].map(() => '')] }], full).plans[0].kind === k), 'Each blank file is recognised as what it is', Object.keys(HEADS).map(k => `${k} ${go([{ name: 'x', rows: [HEADS[k], HEADS[k].map(() => '')] }], full).plans[0].kind}`));
}
/* The staff deployment list, with its repeated headings, and posts in place of names. Made up people */
if (isSample) {
  const none = { ...Object.fromEntries(Object.keys(S).map(t => [t, []])), ...Object.fromEntries(['subjects', 'weeks', 'events', 'choices'].map(t => [t, D[t]])) }, today = '2027-01-12';
  const rows = csv(fs.readFileSync(path.join(here, '../data/cockpit/staff_deployment.csv'), 'utf8')), run = (r, t = none, a = {}) => planAll([{ name: 'deployment.csv', rows: r }], t, S, a, today);
  const p = run(rows), T = p.tables, db = open(T), id = n => T.staff.find(x => x.name === n)?.staff_id, nm = i => T.staff.find(x => x.staff_id === i)?.name, r = n => db.rolesOf(id(n)).map(x => [x.kind, x.team, x.area, x.role].filter(Boolean).join(' ')).sort();
  say(p.ready && p.plans[0].kind === 'staff' && T.staff.length === rows.length - 1, `Deployment list: ${T.staff.length} people and ${T.roles.length} roles are read with nothing to ask`, p.plans.flatMap(x => [...x.ask.map(a => a.label), ...x.problems.map(q => q.why)]));
  say(nm(T.staff.find(x => x.name === 'Mr Birch Tan').ro_id) === 'Mdm Cedar Ong' && nm(T.staff.find(x => x.name === 'Mr Birch Tan').co_id) === 'Mr Oak Lim' && nm(T.staff.find(x => x.name === 'Mdm Cedar Ong').ro_id) === 'Mr Oak Lim', 'Deployment list: an RO or CO written as a post becomes the person in that post', T.staff.map(x => `${x.name}: ${nm(x.ro_id)}`));
  const chart = db.chart(today); say(chart.tops.length === 1 && chart.tops[0].name === 'Ms Willow Teo' && !chart.loop.length, 'Deployment list: it gives one chart, with the Principal at the top', chart.tops.map(x => x.name));
  say(r('Mr Birch Tan').join('|') === 'cca Choir IC|committee Academic Administration & Assessment WA Timetable Member|emergency Headcount Team ASG Member|event Sec 1 Camp Member|event Speech Day Member', 'Deployment list: the two Role columns and three Area of Work columns are each read with their own neighbour, and N.A. is no role', r('Mr Birch Tan'));
  say(db.formClass(id('Mr Birch Tan')) === '1A2' && T.roles.some(x => x.staff_id === id('Mrs Fern Ho') && x.kind === 'level' && x.team === 'Sec 1 TG A'), 'Deployment list: a form class is read, and so is a year head of a level or TG', T.classes.map(c => c.class_id));
  say(T.staff.find(x => x.name === 'Mr Birch Tan').login_email.split(';').length === 2, 'Deployment list: both sign in addresses are kept', [T.staff.find(x => x.name === 'Mr Birch Tan').login_email]);
  const mix = rows[0].map((_, i) => i), swap = mix.filter(i => rows[0][i] !== 'DEPT').concat(rows[0].indexOf('DEPT')); say(run(rows.map(x => swap.map(i => x[i]))).tables.roles.length === T.roles.length, 'Deployment list: a column can move', ['roles were lost']);
  const vague = rows.map((x, i) => i === 1 ? x.map((v, j) => rows[0][j] === 'RO' ? 'HOD Robotics' : v) : x), q = run(vague); say(!q.ready && q.plans[0].ask.some(a => /HOD Robotics/.test(a.label)), 'Deployment list: a post nobody holds is asked about', q.plans[0].ask.map(a => a.label));
  const alone = planAll([{ name: 'sec1.csv', rows: csv(fs.readFileSync(path.join(here, '../data/cockpit/subject_combi_sec1.csv'), 'utf8')) }], none, S, {}, today); say(alone.ready && alone.tables.students.length === D.students.filter(s => s.class_id[0] === '1').length && alone.tables.student_subjects.length > 0, `Subject combinations on their own start the student list: ${alone.tables.students.length} students`, alone.plans.flatMap(x => x.problems.map(q => q.why)));
}

/* Teams, roles and Exam Admin, all on the shared tables */
if (isSample) {
  const today = '2027-01-12', db = open(D), full = f => fs.readFileSync(path.join(here, f), 'utf8');
  const teams = db.teams(); say(teams.reduce((n, t) => n + t.people.length, 0) === D.roles.length && db.teams('emergency').every(t => t.people[0].role === 'IC'), `Teams: ${teams.length} teams, every role shown once, and each emergency team has an IC`, db.teams('emergency').filter(t => t.people[0].role !== 'IC').map(t => t.team));
  const two = D.classes.flatMap(c => [c.ft1_id, c.ft2_id]).filter(Boolean); say(D.staff.every(s => !s.co_id || s.co_id !== s.staff_id) && two.every(i => /Form Teacher/.test(JSON.stringify(db.roleOf(i)))), 'Roles: every form teacher is recognised as one from the sign in', two.filter(i => !/Form Teacher/.test(JSON.stringify(db.roleOf(i)))));
  say(full('../exam/rules.js') === full('../../exadmin/engine.js'), 'Exam Admin: its rules here are the same file as in the app that came first', ['portal/exam/rules.js and exadmin/engine.js differ']);
  const first = JSON.parse(full('../../exadmin/data/timetable-2027-s1.json')), mine = KB.timetable(D, today), lost = Object.entries(first.blocks).flatMap(([s, x]) => Object.entries(x).flatMap(([tg, m]) => m.filter(b => !(mine.blocks[s]?.[tg] ?? []).some(y => y.d === b.d && y.a <= b.a && b.b <= y.b)).map(b => `${s} ${tg} day ${b.d}`)));
  say(!lost.length, 'Exam Admin: the shared timetable holds every lesson its own file had', lost);
  const K = KB.load(db, today), cap = K.W.S, over = []; for (const s of K.people) { const m = {}; for (const p of KB.satBy(db, s.student, today)) (m[p.start_date] ??= new Set()).add(p.assessment_id); for (const [d, x] of Object.entries(m)) if (x.size > cap.ceilDay) over.push(`${s.student} ${d}`); }
  say(K.people.length === D.students.length && !K.bare.length, `Exam Admin: checked against ${K.people.length} students and their own subjects`, K.bare.map(c => `Sec ${c}`)); say(!over.length, 'Exam Admin: no student in the made up plan sits more in a day than the rules ever allow', over);
  const again = KB.bookingsOf(D, K.W.tt.times).every(b => { const t = { assessments: [], assessment_sittings: [], assessment_papers: [] }; for (const o of KB.rowsOf(b, K.W.tt.times)) t[o.table] = o.put; return JSON.stringify(KB.bookingsOf(t, K.W.tt.times)[0]) === JSON.stringify(b); }); say(again, 'Exam Admin: a booking written to the tables and read back is the same booking', ['it changes']);
  const made = Object.fromEntries(['assessments', 'assessment_sittings', 'assessment_papers'].map(t => [t, KB.bookingsOf(D, K.W.tt.times).flatMap(b => KB.rowsOf(b, K.W.tt.times)).filter(o => o.table === t).flatMap(o => o.put)])), badly = Object.entries(made).flatMap(([t, all]) => all.flatMap(r => S[t].columns.filter(c => r[c.name] ? !fits(c.type, r[c.name]) : c.need).map(c => `${t}.${c.name}`))); say(!badly.length, 'Exam Admin: what it writes follows the structure', badly);
  const all = KB.papers(D), held = D.staff.filter(s => s.type === 'teacher').flatMap(s => KB.heldBy(db, s.staff_id, all)); say(all.filter(p => p.start && p.kind === 'written').every(p => held.some(h => h.assessment_id === p.assessment_id)), 'My Day: every written assessment shows for at least one teacher whose lesson it is in', all.filter(p => p.start && p.kind === 'written' && !held.some(h => h.assessment_id === p.assessment_id)).map(p => p.title));
  const hum = [...KB.leads(db).values()]; say(hum.length && hum.every(i => db.staff.get(i)?.post), 'Exam Admin: every subject has someone who leads it, taken from the staff list', hum.filter(i => !db.staff.get(i)?.post));
}

/* The server's desk: who may read and change what */
if (isSample) { const { deskTests } = await import('./desk.mjs'); await deskTests((c, name, more) => say(c, `Desk: ${name}`, more === undefined ? [] : [JSON.stringify(more).slice(0, 200)])); }

/* The handoff to Spaceship */
if (isSample) { const { pack } = await import('./handoff.mjs'); for (const [f, text] of Object.entries(pack())) { const at = path.join(here, '../spaceship', f); say(fs.existsSync(at) && fs.readFileSync(at, 'utf8') === text, `Handoff: ${f} is up to date`, ['run node portal/tools/handoff.mjs']); }
  const { readBook } = await import('../sheet.js'), b = fs.readFileSync(path.join(here, '../spaceship/made_up_data.xlsx')), sheets = (await readBook(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), 'made_up_data.xlsx')).map(x => ({ ...x, file: 'made_up_data.xlsx' })), empty = Object.fromEntries(Object.keys(S).map(t => [t, []])), p = planAll(sheets.filter(x => !/^School /.test(x.name)), empty, S, {}, '2027-01-12');
  const off = Object.keys(D).filter(t => JSON.stringify(p.tables[t]) !== JSON.stringify(D[t])); say(p.ready && !off.length, `Handoff: the workbook loads with nothing to ask, and holds the same ${Object.keys(D).length} tables`, [...off, 'run python3 portal/tools/sample.py --book']);
  const q = planAll(sheets, empty, S, {}, '2027-01-12'), key = r => [r.staff_id, r.kind, r.team, r.area, r.role].join(), who = t => t.map(x => [x.staff_id, x.ro_id, x.co_id].join()).join('|'), read = q.plans.filter(x => /^School /.test(x.name) || /School /.test(x.file + x.name));
  say(q.ready && who(q.tables.staff) === who(D.staff) && q.tables.roles.map(key).sort().join('|') === D.roles.map(key).sort().join('|') && q.tables.students.length === D.students.length, "Handoff: the same people in the school's own layouts give the same officers, roles and students", ['the layouts disagree', ...read.map(x => JSON.stringify(x.sum))]); }
if (isSample) {
  const mail = Object.values(D).flat().flatMap(r => Object.values(r)).filter(v => kinds.email(v) && !v.endsWith('@example.org'));
  say(!mail.length, 'The made up data holds no real email address', mail);
}
if (away.length) console.log('Not there yet: ' + away.map(t => t + (S[t].later ? ' (expected later)' : S[t].source === 'app' ? ' (written by the app)' : '')).join(', '));
console.log(failed ? `${failed} FAILED` : 'All checks PASS');
process.exit(failed ? 1 : 0);
