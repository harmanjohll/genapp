#!/usr/bin/env node
/* Writes the parts of the Spaceship handoff that must agree with the app: every table, every heading, and test questions with the answers this app gives.
     node portal/tools/handoff.mjs
   The words in HANDOFF.md and PROMPTS.md are written by hand. check.mjs fails when these files are out of date. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { csv, open, table } from '../engine.js';
import { planAll, COLS, MUST } from '../load.js';
import { KNOWN } from '../combi.js';
import { readBrief } from '../brief.js';
import * as KB from '../exam/kb.js';
import * as EX from '../exam/rules.js';

const text = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), S = JSON.parse(text('../data/structure.json')).tables;
const line = r => r.map(v => (/[",\n]/.test(v = String(v ?? '')) ? `"${v.replace(/"/g, '""')}"` : v)).join(','), file = rows => rows.map(line).join('\n') + '\n';

const tables = () => file([['Table', 'What it holds', 'Who may read it', 'Filled by', 'Column', 'Type', 'Must be filled', 'Part of the key', 'Points to'],
  ...Object.entries(S).filter(([, T]) => !T.later).flatMap(([t, T]) => T.columns.map((c, i) => [t, i ? '' : T.what, i ? '' : T.who, i ? '' : T.source === 'app' ? 'the app' : 'an upload', c.name, c.type, c.need ? 'yes' : '', T.key.includes(c.name) ? 'yes' : '', c.link ?? '']))]);

/* What each column is for. The loader's own list of accepted headings comes with it, so the two cannot drift apart */
const MEANS = { staff: { staff_id: 'Code. Made by the app when the file has none', name: 'Name', timetable_name: 'Name as printed in the timetable', email: 'School email. The match for every other list', post: 'Appointment. Decides what the person may do', role: 'Used when there is no Designation. A second Role column, just before CCA, is the role in the CCA', type: 'teacher, leader, office, support or relief. Worked out from the appointment when left out', department: 'Department', s1: 'Subject', s2: 'Second subject', ro: 'Reporting officer: an email, a name or a post such as HOD/Math', co: 'Countersigning officer, in the same way', login: 'Government address, for the sign in', login2: 'Second government address, for the sign in', ip: 'IP Head', duties: 'exam or relief', form: 'Form class. S1A2 is 1A2. S1A is Sec 1 TG A, and S1AB is all of Sec 1: a year head, not a form teacher' },
  students: { student_id: 'Code. Made by the app when the file has none', name: 'Name', class: 'Class, such as 1A3', index: 'Index number. Needed where two students in a class share a name', ft1: 'Form teacher', ft1_email: 'Form teacher, email', ft2: 'Second form teacher', ft2_email: 'Second form teacher, email' },
  timetable: { name: 'Teacher', email: 'Teacher, email', week: 'Odd or Even', day: 'Mon to Fri', start: 'Start, such as 07:55', end: 'End', kind: 'lesson or school (assembly and the like)', code: 'Subject code, or more than one with ; between them', sec: 'Level, 1 to 5', tg: 'A, B or A;B', g: 'G1, G2 or G3 when known', form: 'Class, when the lesson is for one class' } };
const LIST = { staff: 'Staff list', students: 'Student list', timetable: 'Timetable, one row a lesson' };
const subjects = () => { const names = new Map(table(text('../data/sample/subjects.csv')).map(x => [x.subject_code, x.name])), m = new Map(); for (const [w, c] of KNOWN) m.set(c, [...(m.get(c) ?? []), w]); return [...m].map(([c, w]) => ['Subject in a heading', `${c}: ${c.split(';').map(x => names.get(x)).join(' with ')}`, w.join('; '), '']); };
const headings = () => file([['List', 'Meaning', 'Headings accepted (capitals, spaces and signs do not matter)', 'Must be there'],
  ...Object.entries(COLS).flatMap(([k, m]) => Object.entries(MEANS[k]).map(([c, what]) => [LIST[k], what, [...m].filter(([, to]) => to === c).map(([h]) => h).join('; '), MUST[k].includes(c) ? 'yes' : ''])),
  ['Staff list', 'One role each: committee, with the Area of Work just after it', '1ST COMMITTEE; 2ND COMMITTEE; 3RD COMMITTEE', ''], ['Staff list', 'CCA, with the Role just before it', 'CCA', ''], ['Staff list', 'School events, more than one with ; between them', 'AA/RECOGDAY/GRADPROM/S1CAMP/OTHERS; SCHOOL EVENTS', ''], ['Staff list', 'Overseas exchange programmes', 'NX301/302, or any heading that starts with NX and a number', ''], ['Staff list', 'Emergency team. [ASG] Headcount Team is the Headcount Team of the group ASG', 'SES GROUP/ TEAM', ''], ['Staff list', 'Role in the emergency team: IC, 2IC, 3IC or empty', 'SES ROLE', ''],
  ['Subject combinations', 'One column for each subject and level. X means the student takes it', '<subject> - G3-NIL(-); <subject> - G2-NIL(-); <subject> - G1-NIL(-); or O, N(A) and N(T) in place of G3, G2 and G1, with an examination code in place of -', 'yes'], ['Subject combinations', 'Student and class', 'NAME; CLASS', 'yes'], ['Subject combinations', 'The check: how many subjects the student takes', 'TOTAL SUBJECTS', 'yes'], ['Subject combinations', 'Marks, grades, totals and percentages: never read', 'every heading after TOTAL SUBJECTS; B/AL/G', ''],
  ...subjects()]);

const D = () => Object.fromEntries(Object.keys(S).map(t => { const u = new URL(`../data/sample/${t}.csv`, import.meta.url); return [t, fs.existsSync(u) ? table(fs.readFileSync(u, 'utf8')) : []]; }));
const clock = t => t && `${(+t.slice(0, 2) + 11) % 12 + 1}.${t.slice(3)}${+t.slice(0, 2) > 11 ? 'pm' : 'am'}`, nice = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');

function answers() {
  const T = D(), db = open(T), day = '2027-01-12', t = '10:05', out = [], ask = (step, as, q, a) => out.push([out.length + 1, step, as, q, a]);
  const nm = id => db.staff.get(id)?.name ?? 'nobody', kid = new Map(T.student_names.map(n => [n.student_id, n.name])), who = id => { const s = db.students.get(id); return `${kid.get(id)}, ${s.class_id}`; }, form = T.staff.find(s => db.formClass(s.staff_id) === '2A1'), hod = T.staff.find(s => s.post === 'Head of Department' && s.department === 'Mathematics'), run = T.staff.find(s => s.duties === 'exam'), office = T.staff.find(s => s.type === 'office'), lead = T.staff.find(s => s.post === 'Principal'), other = T.staff.find(s => s.type === 'teacher' && !db.formClass(s.staff_id) && !s.post && !s.duties && db.hasLessons(s.staff_id));
  // the lists
  ask(2, 'Office', 'Load made_up_data.xlsx. How many people, classes, students and lessons are there?', `${T.staff.length} staff, ${T.classes.length} classes, ${T.students.length} students, ${T.lessons.length} lessons`);
  ask(2, 'Office', 'Load made_up_data.xlsx again. What changes?', 'Nothing. The app says so before it saves');
  const none = { ...Object.fromEntries(Object.keys(S).map(k => [k, []])), ...Object.fromEntries(['subjects', 'weeks', 'events', 'choices'].map(k => [k, T[k]])) }, load = f => planAll([{ name: f, rows: csv(text(`../data/cockpit/${f}`)) }], none, S, {}, day);
  for (const y of [1, 4]) { const p = load(`subject_combi_sec${y}.csv`), n = p.tables.student_subjects, g = l => n.filter(r => r.g_level === l).length; ask(2, 'Office', `In an empty app, load subject_combi_sec${y}.csv. What is read?`, `${p.tables.students.length} students in ${p.tables.classes.length} classes and ${n.length} subjects: ${g('G3')} at G3, ${g('G2')} at G2, ${g('G1')} at G1, ${n.length - g('G3') - g('G2') - g('G1')} with no level. No mark is kept`); }
  const dep = load('staff_deployment.csv').tables, dn = i => dep.staff.find(x => x.staff_id === i)?.name, bt = dep.staff.find(x => x.name === 'Mr Birch Tan');
  ask(2, 'Office', 'In an empty app, load staff_deployment.csv. Who are the RO and CO of Mr Birch Tan?', `RO ${dn(bt.ro_id)}, because the list says HOD/Math. CO ${dn(bt.co_id)}, because it says VP Lim`);
  ask(2, 'Office', 'And his roles?', dep.roles.filter(r => r.staff_id === bt.staff_id).map(r => `${r.team}${r.area ? ` (${r.area})` : ''}${r.role === 'Member' ? '' : `, ${r.role}`}`).join('; '));
  ask(2, 'Office', 'Change one heading of subject_combi_sec1.csv to Robotics-NIL(-) and load it. What happens?', 'The app stops and asks what Robotics is. It never guesses, and nothing is saved until it is answered');
  // the calendar
  for (const d of ['2027-01-12', '2027-01-27', '2027-02-08']) { const x = db.day(d), w = T.weeks.find(k => k.week_start <= d && d <= EX.addDays(k.week_start, 6)); ask(3, 'Anyone', `What kind of day is ${nice(d)}?`, `Term ${w.term} Week ${w.week_no}, ${w.week}. ${x.school ? x.home ? `Home Based Learning${x.why ? `: ${x.why}` : ''}` : 'School day' : `No school: ${x.why}`}`); }
  // people
  const rows = db.staffDay(form.staff_id, day).filter(r => r.kind === 'lesson');
  ask(3, form.name, `Home on ${nice(day)} at 10.05am. Who am I, and what do I teach today?`, `Form Teacher of 2A1. ${rows.map(r => `${clock(r.start)} ${r.title}`).join('; ')}`);
  const x = db.whereStaff(form.staff_id, day, t); ask(3, 'Anyone', `Where is ${form.name} on ${nice(day)} at 10.05am?`, x.state === 'lesson' ? `Teaching ${x.now[0].title}, ${x.now[0].sitting}, until ${clock(x.now[0].end)}` : 'Not in a lesson');
  for (const id of ['2A1', '4B1', '3B4'].map(k => db.classList(k, day)[0].student_id)) { const p = db.whereStudent(id, day, t), y = p.now[0], sure = p.now.length === 1 && y.sure && y.staff.length === 1; ask(3, 'Anyone', `Where is ${who(id)}, on ${nice(day)} at 10.05am?`, p.state === 'lesson' ? sure ? `In ${y.title} ${y.level}, until ${clock(y.end)}, with ${nm(y.staff[0])}` : `Not certain, and the app says so, because the class has no group list. One of: ${[...new Set(p.now.map(k => k.title))].join(', ')}, with ${[...new Set(p.now.flatMap(k => k.staff))].map(nm).join(' or ')}` : `Not in a lesson: ${p.state}`); }
  const free = T.staff.filter(s => s.department === 'Mathematics' && s.type === 'teacher' && db.whereStaff(s.staff_id, '2027-01-13', '14:00').state !== 'lesson'); ask(3, 'Anyone', 'Which Mathematics teachers are free on Wed 13 Jan at 2pm?', `${free.length} of ${T.staff.filter(s => s.department === 'Mathematics' && s.type === 'teacher').length}: ${free.map(s => s.name).join(', ')}`);
  const trio = T.staff.filter(s => s.department === 'Science' && db.hasLessons(s.staff_id)).slice(0, 3), both = db.free(trio.map(s => s.staff_id), '2027-01-13'); ask(3, 'Anyone', `When are ${trio.map(s => s.name).join(', ')} all free on Wed 13 Jan?`, both.length ? both.map(f => `${clock(f.start)} to ${clock(f.end)}`).join('; ') : 'At no time');
  const chart = db.chart(day), n = s => 1 + s.team.reduce((k, y) => k + n(y), 0); ask(3, 'Anyone', 'In the Org Chart, how many people are under the Principal, counting the Principal? How many have no reporting officer and nobody under them?', `${n(chart.tops.find(s => s.post === 'Principal') ?? chart.tops[0])}, and ${chart.alone.length}`);
  const co = form.co_id ? ` CO ${nm(form.co_id)}` : ''; ask(3, form.name, 'Who do I report to?', `RO ${nm(form.ro_id)}.${co}`);
  const team = db.teams('emergency').find(k => k.team === 'Headcount Team'); ask(3, 'Anyone', 'Who is in charge of the Headcount Team, and how many are in it?', `${nm(team.people[0].staff_id)}. ${team.people.length} people`);
  // what a person may not see
  const late = T.movements.filter(m => m.type === 'LateArrival' && m.date <= day && !m.cancelled_by), m = late.find(k => ![k].some(y => db.mayRead(other.staff_id, y.class_id))), cls = m.class_id, ft = db.classes.get(cls).ft1_id, c = db.late(m.student_id, day).length;
  ask(3, nm(ft), `How often has ${who(m.student_id)} come late this term, up to ${nice(day)}?`, String(c)); ask(3, other.name, 'The same question', 'No answer. This person is not a form teacher of the class, and the server must not send the record at all'); ask(3, office.name, 'The same question', String(c));
  // events
  const a = T.activities.find(k => k.status === 'approved'), act = db.activity(a.activity_id); ask(3, 'Anyone', `${a.title}, ${nice(a.start_date)}: how many students go, how many lessons do they miss, and how many lessons need relief?`, `${act.students.length} students, ${act.missed.length} lessons missed, ${act.cover.filter(k => !k.known || k.left).length} need relief`);
  const brief = readBrief(text('../data/cockpit/weekly_brief.html'), '2027-01-18'); ask(3, 'Office', 'Load weekly_brief.html. What week is it for, and how many items?', `Week of ${nice(brief.week_start)}, ${brief.items.length} items`);
  // Exam Admin
  const K = KB.load(db, day), W = K.W, need = EX.subjectsOf(W, 3).filter(s => !K.bookings.some(b => b.c === 3 && b.s === s && b.term === 1)); ask(4, hod.name, 'Which Sec 3 WA1 is not booked yet?', need.map(s => EX.subjectName(s, 3)).join(', '));
  const w4 = K.bookings.filter(b => b.c === 3 && b.term === 1).flatMap(b => b.sittings.map(y => [b, y])).sort((p, q) => p[1].date.localeCompare(q[1].date))[0]; ask(4, 'Anyone', 'Which Sec 3 assessment comes first in Term 1?', `${EX.subjectName(w4[0].s, 3)}, ${nice(w4[1].date)}, ${clock(W.tt.times[w4[1].a][0])}`);
  for (const week of [4, 5, 7, 8]) { const o = EX.options(W, K.sets, K.all, { c: 3, s: 'MA', term: 1, week, need: 60 }), j = o.best[0]; ask(4, hod.name, `Book Sec 3 Mathematics WA1, 60 minutes, in Week ${week}. What is the best slot?`, !j ? 'None' : `${j.sittings.map(y => `TG ${y.tg}: ${nice(y.date)} ${clock(W.tt.times[y.a][0])}`).join('; ')}. ${j.verdict === 'blocked' ? `Cannot be booked: ${j.over} students go over` : j.over ? `Can be booked: ${j.over} students to engage` : 'No student goes over'}`); }
  const shut = EX.options(W, K.sets, K.all, { c: 3, s: 'MA', term: 1, week: 6, need: 60 }); ask(4, hod.name, 'And in Week 6?', shut.best.length ? 'There is a slot' : `No. ${[...new Set(EX.weekDates(W, 1, 6).map(d => EX.day(W, d, 3).why))].join('; ')}`);
  let bad; for (const week of EX.weeksOf(W, 1)) bad ??= EX.options(W, K.sets, K.all, { c: 3, s: 'MA', term: 1, week, need: 60 }).best.filter(o => o.verdict === 'blocked').at(-1);
  if (bad) ask(4, hod.name, `Try Sec 3 Mathematics WA1 at ${bad.sittings.map(y => `TG ${y.tg} ${nice(y.date)} ${clock(W.tt.times[y.a][0])}`).join(' and ')}.`, `Refused: ${bad.over} students would go over, and the limit is ${bad.limit}. It clashes with ${bad.clash.map(k => EX.subjectName(k.t, 3)).join(', ')}. The app offers slots that work, or a request to the exam admin`);
  const pupil = db.classList('3A1', day)[0].student_id; ask(4, 'Anyone', `Which Term 1 assessments does ${who(pupil)} sit?`, KB.satBy(db, pupil, day).filter(p => p.start_date < '2027-03-15').map(p => `${p.short} ${nice(p.start_date)}`).join('; '));
  ask(4, other.name, 'Can this person book an assessment?', 'No. They see Plan and Share only'); ask(4, run.name, 'And this one?', 'Yes, for every subject. They also see To Engage and Rules, because the staff list gives them the duty exam');
  ask(4, lead.name, 'And this one?', 'Yes, as the exam admin');
  return file([['No', 'After step', 'Signed in as', 'Ask or do', 'The right answer'], ...out]);
}
export const pack = () => ({ 'tables.csv': tables(), 'headings.csv': headings(), 'answers.csv': answers() });
if (process.argv[1] === fileURLToPath(import.meta.url)) for (const [f, t] of Object.entries(pack())) { fs.writeFileSync(new URL(`../spaceship/${f}`, import.meta.url), t); console.log(f, t.split('\n').length - 1, 'lines'); }
