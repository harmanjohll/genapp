#!/usr/bin/env node
/* Makes portal/spaceship/index.html: one page with every step for Spaceship, each with the text to copy and the checks to make.
     node portal/tools/handoff.mjs
   The rules come from spaceship/HANDOFF.md, the tables and headings from the app itself, and every right answer is worked out by the app from the made up data. check.mjs fails when the page is out of date. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { open, table, csv } from '../engine.js';
import { planAll, COLS, MUST } from '../load.js';
import { KNOWN } from '../combi.js';
import { understand, answer } from '../ask.js';
import * as KB from '../exam/kb.js';
import * as EX from '../exam/rules.js';

const text = f => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), S = JSON.parse(text('../data/structure.json')).tables;
const D = () => Object.fromEntries(Object.keys(S).map(t => { const u = new URL(`../data/sample/${t}.csv`, import.meta.url); return [t, fs.existsSync(u) ? table(fs.readFileSync(u, 'utf8')) : []]; }));
const clock = t => `${(+t.slice(0, 2) + 11) % 12 + 1}.${t.slice(3)}${+t.slice(0, 2) > 11 ? 'pm' : 'am'}`, nice = d => new Date(d + 'T00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '');

/* Parts of the text */
const rules = text('../spaceship/HANDOFF.md'), section = n => { const m = rules.match(new RegExp(`^## ${n}\\. ([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm')); return m[1].trim().replace(/^(.+)/, (_, t) => t.toUpperCase()); };
const tables = () => ['THE TABLES', 'Each line is: the table, what it holds, who may read it. Then its columns. * means that it must be filled. KEY means that it is part of the key. A list has ; between its values. Dates are 2027-01-04 and times are 07:55.', '',
  ...Object.entries(S).filter(([, T]) => !T.later).map(([t, T]) => `${t}: ${T.what}. Read by ${T.who}.\n  ${T.columns.map(c => `${c.name}${c.need ? '*' : ''} (${c.type}${T.key.includes(c.name) ? ', KEY' : ''}${c.link ? `, links to ${c.link.replace('choices:', 'choices, list ')}` : ''})`).join('; ')}`)].join('\n');
const MEANS = { staff: { staff_id: 'code (made by the app when there is none)', name: 'name', timetable_name: 'name as printed in the timetable', email: 'school email', post: 'appointment', role: 'used as the appointment when there is no Designation', type: 'teacher, leader, office, support or relief', department: 'department', s1: 'subject', s2: 'second subject', ro: 'reporting officer', co: 'countersigning officer', login: 'government address', login2: 'second government address', ip: 'IP Head', duties: 'admin role, in the first list only: master, data, exam or relief', form: 'form class' },
  students: { student_id: 'code (made by the app when there is none)', name: 'name', class: 'class', index: 'index number', ft1: 'form teacher', ft1_email: 'form teacher, email', ft2: 'second form teacher', ft2_email: 'second form teacher, email' },
  timetable: { name: 'teacher', email: 'teacher, email', week: 'Odd or Even', day: 'Mon to Fri', start: 'start', end: 'end', kind: 'lesson or school (assembly and the like)', code: 'subject code, more than one with ; between', sec: 'level, 1 to 5', tg: 'A, B or A;B', g: 'G1, G2 or G3 when known', form: 'class, when the lesson is for one class' } };
const headings = () => { const names = new Map(table(text('../data/sample/subjects.csv')).map(x => [x.subject_code, x.name])), m = new Map(); for (const [w, c] of KNOWN) m.set(c, [...(m.get(c) ?? []), w]);
  return ['ACCEPTED HEADINGS', 'Compare after taking out spaces and signs and turning to capitals. * means that the list must have it.', '', ...Object.entries({ staff: 'Staff list', students: 'Student list', timetable: 'Timetable' }).flatMap(([k, title]) => [`${title}:`, ...Object.entries(MEANS[k]).map(([c, what]) => `  ${what}${MUST[k].includes(c) ? '*' : ''}: ${[...COLS[k]].filter(([, to]) => to === c).map(([h]) => h).join(', ')}`), '']), 'Subject names in the headings of a School Cockpit list, and the code each one gives:', ...[...m].map(([c, w]) => `  ${c} (${c.split(';').map(x => names.get(x)).join(' with ')}): ${w.join(', ')}`)].join('\n'); };

/* The checks: who to be, what to do, what to see */
function checks() {
  const T = D(), db = open(T), day = '2027-01-12', t = '10:05', out = {}, ask = (step, as, q, a) => (out[step] ??= []).push([as, q, a]);
  const nm = id => db.staff.get(id)?.name ?? 'nobody', kid = new Map(T.student_names.map(n => [n.student_id, n.name])), who = id => `${kid.get(id)}, ${db.students.get(id).class_id}`, form = T.staff.find(s => db.formClass(s.staff_id) === '2A1'), hod = T.staff.find(s => s.post === 'HOD/Math'), run = T.staff.find(s => s.duties === 'exam'), office = T.staff.find(s => s.type === 'office'), head = T.staff.find(s => s.post === 'Principal'), other = T.staff.find(s => s.type === 'teacher' && !db.formClass(s.staff_id) && !s.post && !s.duties && db.hasLessons(s.staff_id));
  // the shared tables
  ask(2, 'You', 'Open School Data in the app and choose the made up Excel file. Save it.', `${T.staff.length} staff, ${T.classes.length} classes, ${T.students.length} students, ${T.lessons.length} lessons`); ask(2, 'You', 'Choose the same file again.', 'The app says that nothing changes'); ask(2, form.name, 'Change to this person in the yellow strip. What roles are shown?', db.roleOf(form.staff_id).words.join('. ')); ask(2, run.name, 'And this person?', db.roleOf(run.staff_id).words.join('. ')); ask(2, other.name, 'Open School Data as this person.', 'Not allowed. Only leaders, the General Office and Data Admins may load lists');
  // the school's own layouts
  const none = { ...Object.fromEntries(Object.keys(S).map(k => [k, []])), ...Object.fromEntries(['subjects', 'weeks', 'events', 'choices'].map(k => [k, T[k]])) }, load = y => planAll([{ name: `sec${y}`, rows: csv(text(`../data/cockpit/subject_combi_sec${y}.csv`)) }], none, S, {}, day).tables, count = y => { const x = load(y), n = l => x.student_subjects.filter(r => r.g_level === l).length; return `${x.students.length} students in ${x.classes.length} classes, ${x.student_subjects.length} subjects (${n('G3')} at G3, ${n('G2')} at G2, ${n('G1')} at G1)`; };
  ask(3, office.name, 'Choose the made up Excel file again. It now also reads the sheet School Staff List.', `${T.staff.length} people and ${T.roles.length} roles, with no question to answer`); ask(3, office.name, 'Look at the table of posts.', `HOD/Math is ${hod.name}. P is ${head.name}`); ask(3, office.name, 'Look at School Cockpit Sec 1.', count(1)); ask(3, office.name, 'Look at School Cockpit Sec 4.', count(4)); ask(3, office.name, 'Look for marks. The two Cockpit sheets have made up marks in them.', 'No mark appears anywhere. The app says how many columns it left out'); ask(3, 'You', 'In a copy of the Excel file, change the heading CMNART-NIL(-) to Robotics-NIL(-), and choose that file.', 'The app asks what Robotics is, and does not save until you answer');
  // people
  const x = db.whereStaff(form.staff_id, day, t); ask(4, other.name, `Search for ${form.name}.`, `Now teaching ${x.now[0].title}, ${x.now[0].sitting}, until ${clock(x.now[0].end)}`);
  for (const id of ['2A1', '4B1', '3B4'].map(k => db.classList(k, day)[0].student_id)) { const p = db.whereStudent(id, day, t), y = p.now[0], sure = p.now.length === 1 && y.sure && y.staff.length === 1; ask(4, other.name, `Search for ${who(id)}.`, sure ? `In ${y.title} ${y.level}, until ${clock(y.end)}, with ${nm(y.staff[0])}` : `The app says that it is not certain. ${[...new Set(p.now.map(k => k.title))].join(' or ')}, with ${[...new Set(p.now.flatMap(k => k.staff))].map(nm).join(' or ')}`); }
  const free = T.staff.filter(s => s.department === 'Mathematics' && s.type === 'teacher' && db.whereStaff(s.staff_id, '2027-01-13', '14:00').state !== 'lesson'); ask(4, other.name, 'People, Teachers: which Mathematics teachers are free on Wed 13 Jan at 2pm?', `${free.length} teachers: ${free.map(s => s.name).join(', ')}`);
  const trio = T.staff.filter(s => s.department === 'Science' && db.hasLessons(s.staff_id)).slice(0, 3), both = db.free(trio.map(s => s.staff_id), '2027-01-13'); ask(4, other.name, `People, Free Time: when are ${trio.map(s => s.name).join(', ').replace(/, ([^,]+)$/, ' and $1')} all free on Wed 13 Jan?`, both.map(f => `${clock(f.start)} to ${clock(f.end)}`).join(' and '));
  const team = db.teams('emergency').find(k => k.team === 'Headcount Team'); ask(4, other.name, 'People, Teams: who leads the Headcount Team, and how many are in it?', `${nm(team.people[0].staff_id)}. ${team.people.length} people`);
  const chart = db.chart(day), n = s => 1 + s.team.reduce((k, y) => k + n(y), 0); ask(4, other.name, 'People, Org Chart: how many are in the tree under the Principal, counting the Principal?', `${n(chart.tops.find(s => s.post === 'Principal'))}. Another ${chart.alone.length} have no reporting officer, and are listed apart`);
  const m = T.movements.find(k => k.type === 'LateArrival' && k.date <= day && !k.cancelled_by && !db.mayRead(other.staff_id, k.class_id)), ft = db.classes.get(m.class_id).ft1_id, c = db.late(m.student_id, day).length;
  ask(4, nm(ft), `Open the page of ${who(m.student_id)}. How often late this term?`, `${c}. This person is the form teacher`); ask(4, other.name, 'Open the same page.', 'No late record at all. This person is not the form teacher');
  // home and calendar
  ask(5, form.name, `Open Home. The strip says ${nice(day)}, 10.05am.`, `Greeted by name, with ${db.roleOf(form.staff_id).words.join('. ')}. Lessons today: ${db.staffDay(form.staff_id, day).filter(r => r.kind === 'lesson').map(r => `${clock(r.start)} ${r.title}`).join('; ')}`);
  for (const d of ['2027-01-27', '2027-02-08']) { const k = db.day(d); ask(5, form.name, `Change the date to ${nice(d)}.`, k.school ? 'A Home Based Learning day. Lessons are at home' : `No school: ${k.why}`); } const w = T.weeks.find(k => k.week_start === '2027-01-11'); ask(5, form.name, 'Go back to Tue 12 Jan. Which week is it?', `Term ${w.term} Week ${w.week_no}, ${w.week}`);
  const a = T.activities.find(k => k.status === 'approved'), act = db.activity(a.activity_id); ask(5, form.name, `Calendar, Events: open ${a.title}.`, `${act.students.length} students go. ${act.missed.length} lessons are missed. ${act.cover.filter(k => !k.known || k.left).length} lessons need relief`); ask(5, form.name, 'Open the app on your phone. From any page, go to each of the six places.', 'One tap each. The bar is at the bottom');
  // Exam Admin
  const K = KB.load(db, day), W = K.W, best = week => EX.options(W, K.sets, K.all, { c: 3, s: 'MA', term: 1, week, need: 60 }).best, slot = j => j.sittings.map(y => `TG ${y.tg} ${nice(y.date)} ${clock(W.tt.times[y.a][0])}`).join(', ');
  ask(6, hod.name, 'Exams, My Subjects: which Sec 3 WA1 is not booked yet?', EX.subjectsOf(W, 3).filter(s => !K.bookings.some(b => b.c === 3 && b.s === s && b.term === 1)).map(s => EX.subjectName(s, 3)).join(', '));
  for (const week of [4, 7]) ask(6, hod.name, `Book Sec 3 Mathematics WA1, 60 minutes. Choose Week ${week}. What does the app suggest?`, `${slot(best(week)[0])}. ${best(week)[0].over ? `${best(week)[0].over} students to engage` : 'No student goes over'}`);
  ask(6, hod.name, 'Choose Week 6.', best(6).length ? 'There is a slot' : 'No open day: Chinese New Year, the day next to it, and a timetable swap');
  let bad; for (const week of EX.weeksOf(W, 1)) bad ??= best(week).filter(o => o.verdict === 'blocked').at(-1); ask(6, hod.name, `Choose ${slot(bad)} by hand.`, `Refused: ${bad.over} students would go over, and the limit is ${bad.limit}. It clashes with ${bad.clash.map(k => EX.subjectName(k.t, 3)).join(', ')}. The app shows slots that work, and lets you ask for an exception`);
  ask(6, hod.name, 'Book the slot suggested for Week 4. Then open Calendar.', 'The booking is there. You did not type it twice'); const pupil = db.classList('3A1', day)[0].student_id; ask(6, other.name, `Open the page of ${who(pupil)}. Which Term 1 assessments are listed?`, KB.satBy(db, pupil, day).filter(p => p.start_date < '2027-03-15').map(p => `${p.short.replace(' WA1', '')} ${nice(p.start_date)}`).join('; ') + '; and Mathematics, which you just booked'); ask(6, other.name, 'Open Exams.', 'Plan and Share only. No Book'); ask(6, run.name, 'Open Exams.', 'Plan, Book, To Engage, Share and Rules');
  // questions
  ask(7, form.name, 'Type: who do I report to', `RO ${nm(form.ro_id)}, CO ${nm(form.co_id)}`); ask(7, form.name, 'Type: who is free now', 'A list of teachers with no lesson at 10.05am'); const q = 'who teaches 2A1 maths', ctx = { db, me: form.staff_id, d: day, t }, got = answer(understand(q, ctx), ctx); ask(7, form.name, `Type: ${q}`, [...new Set(got.rows.flatMap(k => [k.staff, k.staff_id].flat().filter(Boolean)))].map(nm).join(', ') || [...new Set(T.staff.filter(s => ['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-18', '2027-01-19', '2027-01-20', '2027-01-21', '2027-01-22'].some(d => db.classList('2A1', d).some(k => db.studentDay(k.student_id, d).some(r => r.sure && r.title === 'Mathematics' && r.staff.includes(s.staff_id))))).map(s => s.name))].join(', ')); ask(7, form.name, 'Type: when is chinese new year', 'Sat 6 Feb and Sun 7 Feb, with Mon 8 Feb a holiday'); ask(7, other.name, `Type: how many times was ${kid.get(m.student_id)} late`, 'Not allowed for this person');
  ask(8, 'You', 'Before Spaceship removes the made up people: ask a colleague to open the app and book the same slot as you, at the same moment.', 'One booking is accepted. The other person is told why not'); ask(8, 'You', 'In Spaceship, open the Testing tab and press Generate my security report.', 'No outside service is listed'); ask(8, 'You', 'Look for the yellow strip and the made up people.', 'Both are gone. School dates and subjects are still there');
  return out;
}

const first = 'This is for an internal app for Beatty Secondary School, called Admin One-Stop. All people in the examples are made up.';
const STEPS = () => [
  { title: 'Sign in test', why: 'This tells us whether the app can know who a person is.', copy: `I want to build an internal app for Beatty Secondary School, called Admin One-Stop. First, read what the whole app is meant to do. Then build only the first small step, below. We will add the rest to the same app, one step at a time.

${section(0)}

THE FIRST STEP: A SIGN IN TEST
For now the app does one thing.

1. A person opens the published app and signs in with their government account. Use the sign in that Spaceship already has for published apps. Do not make passwords.
2. The page shows exactly what the app is told about the signed in person: each field name and its value, such as name, work email, agency and any code.
3. If the app is told nothing about the person, say so on the page in plain words.
4. Store nothing.

Before you build, answer these in simple words:
- Can a published app know who is signed in? Which fields does it get, and can the server trust them?
- Is Singpass or sgID used? Can the app receive the person's work email from it?
- Which email address will a school teacher have there: schools.gov.sg, moe.gov.sg, moe.edu.sg or btyss.moe.edu.sg?`,
    checks: [['You', 'Publish the app and open its link.', 'Your name or work email is shown'], ['You', 'Ask one teacher to open the same link.', 'It opens, and shows their email, not yours'], ['You', 'Ask one General Office staff to open the same link.', 'It opens, and shows their own email']], after: 'Stop here and tell Claude what each of the three saw: which fields, and the ending of the email address (such as schools.gov.sg). No need to send names. Step 2 can wait until then.' },
  { title: 'The shared tables', why: 'One Knowledge Base. Every later page reads from it.', copy: `${first}

Add the shared tables and a first School Data page to this app.

1. Make the tables listed at the end, with those names, columns, types, keys and links. These are the only tables. Every page that we add later must read and write them. No page may keep its own copy of staff, students, timetable or calendar.
2. Match the signed in email to the staff table, and work out the person's roles on the server for every request, as described below.
3. Build a page called School Data. I choose an Excel file from my computer. A sheet with the same name as a table fills that table. Skip any other sheet for now, and say which were skipped. Show how many rows would be added, changed or removed, and save only when I agree. Also give me a box to paste rows copied from Excel, in case a file is refused.
4. For testing, add a yellow strip at the top where I can choose any made up person, a date and a time. Start at Tuesday 12 January 2027, 10.05am. Every page then behaves as if that person were signed in at that time. The strip must be removed before real data is loaded.
5. Under the person's name, show their roles.
6. Use fixed rules for all of this. Do not use AI.

Show me your plan first. Tell me in simple words if there is anything that you cannot do.

${section(1)}

${section(3)}

${tables()}`, file: true },
  { title: 'Reading our real layouts', why: 'So that you can upload the deployment list and the School Cockpit files as they are.', copy: `${first}

Teach the School Data page to read our school's own files, following the rules below. The Excel file that I test with now has three more sheets to read: School Staff List, School Cockpit Sec 1 and School Cockpit Sec 4.

1. Work out what each sheet is from its headings, not from its name.
2. After reading a staff list, show a table of every post that was matched to a person, such as HOD/Math, so that I can check it.
3. After reading a School Cockpit list, show the number of students, classes and subjects, and how many at G3, G2 and G1.
4. Never read an NRIC, a mark, a grade, a total or a percentage, except Total Subjects as the check. Say how many columns were left out.
5. Add Undo for the last load, and write each load in the table changes.
6. Use fixed rules. Do not use AI.

${section(4)}

${headings()}`, file: true },
  { title: 'People', why: 'Find anyone, see teams, free time and the Org Chart.', copy: `${first}

Now add People, with five tabs: Students, Teachers, Teams, Free Time and Org Chart. Also add a page for one student, one class and one teacher, the search box, and the bar with Home, People, Calendar, Exams and Forms. For now, Home, Calendar, Exams and Forms can say "Coming next".

1. Follow the rules below word for word, most of all "Where is this person?" and "Certainty". When the data cannot tell, the page says so.
2. Teams shows committees, CCA, emergency teams, school events and exchange programmes from the table roles, with the IC first.
3. The late record goes only to the form teachers of that class, the General Office and leaders. The server checks this and sends nothing to anyone else.
4. Use the shared tables only.

${section(5)}

${section(7)}` },
  { title: 'Home and Calendar', why: 'What each person sees first.', copy: `${first}

Now build Home, My Day, Calendar (tabs: Dates and Events), Forms and Links, and Settings. Keep the bar and the look the same as on the People pages.

1. Home shows a greeting with the person's roles, the lesson now and the next one, Your Brief (Today or This Week), and five tiles: Daily Ops, People, Calendar, Exam Admin, Forms and Links. Each tile says one useful thing.
2. Your Brief is put together from the timetable, the person's own event tasks with their due dates, the school calendar and the table brief_items. Today is at most four lines. Show a person only the lines for them: for all staff, for their role, or for a level that they teach. If the app cannot tell whom a line is for, show it. Play shows the same brief one card at a time, with a honeycomb that fills as things are done, a quick check and the comic. No score, no ranking, and nobody else sees what is ticked.
3. My Day shows five school days of lessons, the form class, what is coming, and the person's roles.
4. For each event, show who goes, the lessons missed, the teachers to tell, and the lessons that need relief. An event changes where a person is shown to be only when it is approved.
5. If a table is empty, say so in plain words. Never show 0 when there is no record.

${section(2)}` },
  { title: 'Exam Admin', why: 'Booking assessments with the clash rules. It uses the same tables.', copy: `${first}

Now build Exams, inside this app and on the same tables.

1. It has no list of its own. Lessons come from lessons and groups, dates from weeks and events, who takes what from student_subjects, and who may book from staff.
2. Put all the clash rules in one place on the server. The page, the suggestions and the final check use the same rules.
3. When a booking is saved, check it again against the latest bookings, in one transaction.
4. A booking then shows in Calendar, in My Day of the teachers whose lessons it uses, on the page of each student who sits it, and on Home. Nothing is copied to make this happen.
5. An IP Head sees under My Subjects only the subjects they lead. Other teachers see Plan and Share only.
6. Every change can be undone for a short time, and is written in the table changes.

${section(6)}` },
  { title: 'Questions, and AI', why: 'Ask in plain words. AI only where it is needed.', copy: `${first}

Let the search box take questions.

1. First, with fixed rules and no AI: who is free, where someone is, who teaches a class, who the form teachers are, what is due, what is on, when something is, who is in charge of a team, who I report to, and my roles.
2. Then stop and tell me in simple words: is there an AI model that this app may use? Which one, where does it run, and does any data leave Spaceship?
3. If there is one and no data leaves, use the lightest model that works, only to turn a question that the rules do not understand into one of the lookups above. Replace names, emails and numbers before the question goes to the model. The app then finds the answer itself, with the same access rules.
4. If there is none, or if data would leave, stop after point 1. The app must work fully without AI.

${section(8)}` },
  { title: 'Safety check', why: 'Before any real name goes in.', copy: `${first}

Now check the whole app before real data goes in. Show me the result of each point in simple words.

1. For each data request in the app, list who may call it and how the server checks that. Try each one as a person who is not allowed. Nothing must come back.
2. Try two bookings of the same slot at the same moment. Only one may be accepted.
3. List every outside service that the app contacts. There must be none.
4. Then remove the yellow strip and all the made up people, and keep the school dates, subjects, weeks and links.

${section(9)}` },
];

const about = () => section(0).split('\n').slice(1).join('\n').trim().split(/\n\n/).map(b => { const w = x => esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'); return b.startsWith('- ') ? `<ul>${b.split('\n').map(l => `<li>${w(l.slice(2))}</li>`).join('')}</ul>` : `<p>${w(b)}</p>`; }).join('');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function page() {
  const C = checks(), steps = STEPS();
  const row = ([as, q, a], i, k) => `<li><label><input type="checkbox" data-tick="${k}.${i}"><span><b>${esc(q)}</b>${as === 'You' ? '' : ` <em>As ${esc(as)}</em>`}<br>You should see: ${esc(a)}</span></label><button type="button" class="fix" data-fix="${esc(`This is not right yet. ${as === 'You' ? '' : `As ${as}, `}I did this: ${q} I should see this: ${a}. I see something else. Find the cause, fix only this, and tell me in simple words what was wrong.`)}">Not right</button></li>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin One-Stop on Spaceship: step by step</title>
<style>
:root{--navy:#000C53;--yellow:#FFE200;--ink:#1B1E2E;--mute:#5C6070;--line:#DCDEE6;--soft:#F4F5F8}
*{box-sizing:border-box}body{margin:0;font:17px/1.5 Calibri,Carlito,"Segoe UI",system-ui,sans-serif;color:var(--ink);background:#fff}
header{background:var(--navy);color:#fff;padding:26px 20px;border-bottom:5px solid var(--yellow)}header div,main{max-width:820px;margin:0 auto}
h1,h2,h3{font-family:Georgia,"Times New Roman",serif;line-height:1.2;margin:0}h1{font-size:1.75rem}header p{margin:8px 0 0}
main{padding:22px 20px 80px}h2{color:var(--navy);font-size:1.3rem;margin:0 0 10px}h3{color:var(--navy);font-size:1.05rem;margin:22px 0 6px}
ol,ul{margin:0;padding-left:22px}li{margin:5px 0}.box{background:var(--soft);padding:16px 18px;border-radius:8px;margin-bottom:26px}
details.step{border:1px solid var(--line);border-radius:8px;margin:0 0 12px}details.step[open]{border-color:var(--navy)}
.step>summary{cursor:pointer;list-style:none;display:flex;gap:14px;align-items:center;padding:14px 16px;min-height:60px}.step>summary::-webkit-details-marker{display:none}
.num{flex:none;width:34px;height:34px;border-radius:50%;border:2px solid var(--navy);color:var(--navy);display:grid;place-items:center;font-weight:700}.done .num{background:var(--navy);color:#fff}
.step>summary b{font-family:Georgia,serif;color:var(--navy);font-size:1.1rem}.step>summary span span{display:block;color:var(--mute);font-size:.95rem}.in{padding:2px 18px 20px}
button{font:inherit;cursor:pointer}.copy{background:var(--navy);color:#fff;border:0;border-radius:6px;padding:12px 22px;min-height:48px;font-weight:700}.copy.ok{background:#17663A}
.fix{border:1px solid var(--line);background:#fff;border-radius:6px;color:var(--navy);padding:6px 12px;min-height:40px;flex:none}
.checks{list-style:none;padding:0}.checks li{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;border-top:1px solid var(--line);padding:10px 0;margin:0}.checks label{display:flex;gap:10px;cursor:pointer}.checks input{width:20px;height:20px;flex:none;margin:3px 0 0;accent-color:var(--navy)}.checks em{font-style:normal;background:var(--yellow);padding:1px 7px;border-radius:4px;white-space:nowrap;font-size:.92em}
.see summary{cursor:pointer;color:var(--navy);text-decoration:underline;padding:10px 0}textarea{width:100%;height:220px;font:13px/1.45 Consolas,Menlo,monospace;border:1px solid var(--line);border-radius:6px;padding:10px;color:var(--ink)}
.about p{margin:12px 0}.about ul{margin:0}.stop{border-left:5px solid var(--yellow);background:var(--soft);padding:10px 14px;margin:18px 0 0}.mute{color:var(--mute)}:focus-visible{outline:3px solid var(--yellow);outline-offset:2px;box-shadow:0 0 0 5px var(--navy)}
@media(max-width:560px){.checks li{flex-direction:column;gap:6px}.fix{margin-left:30px}}
</style></head><body>
<header><div><h1>Admin One-Stop on Spaceship</h1><p>Step by step. One page, one made up Excel file.</p></div></header>
<main>
<details class="step"><summary><span class="num">?</span><span><b>What this app does</b><span>In full. It is also at the start of Step 1, so Spaceship reads it first.</span></span></summary><div class="in about">${about()}</div></details>
<section class="box" style="margin-top:14px"><h2>How each step works</h2><ol><li>Press <b>Copy</b>.</li><li>Paste it into Spaceship's chat, and send it. There is no file to attach. All that Spaceship needs is in the text.</li><li>Spaceship shows a plan. Agree to it. If it asks something that you cannot answer, send Claude the question.</li><li>When it has finished, do the checks. If one is wrong, press <b>Not right</b>. That copies a message for you. Paste it into Spaceship.</li></ol><p>A yellow tag, such as <b>As Mrs Amber</b>, means: first choose that made up person in the yellow strip at the top of your new app. Then do the check.</p>
<h3>The two Excel files</h3><ul><li><b>Made up data</b>: for testing, from Step 2. You choose it in the app that Spaceship builds, on the page School Data. You do not send it to the chat.</li><li><b>Your real file</b>: only in Step 9, in the same way.</li></ul></section>
${steps.map((s, i) => { const k = i + 1, list = s.checks ?? C[k] ?? []; return `<details class="step" data-step="${k}"${k === 1 ? ' open' : ''}><summary><span class="num">${k}</span><span><b>${esc(s.title)}</b><span>${esc(s.why)}</span></span></summary><div class="in"><button type="button" class="copy" data-copy="${k}">Copy Step ${k}</button><details class="see"><summary>See the text</summary><textarea readonly id="t${k}" aria-label="Text of Step ${k}">${esc(s.copy)}</textarea></details><h3>Then check</h3>${s.file ? '<p class="mute">Use the made up Excel file here, in the app itself.</p>' : ''}<ul class="checks">${list.map((c, n) => row(c, n, k)).join('')}</ul>${s.after ? `<p class="stop">${esc(s.after)}</p>` : ''}</div></details>`; }).join('\n')}
<details class="step" data-step="9"><summary><span class="num">9</span><span><b>Your real lists</b><span>This step has no text to copy. You do it inside the finished app.</span></span></summary><div class="in"><ol><li>Publish the app to a few testers first.</li><li>In the app, open School Data and choose your real Excel file, BTY 2027 Admin One-Stop. Check that the Org Chart has you at the top, and that each tester sees the right roles.</li><li>Take the marks columns out of each School Cockpit file. Then choose the files in the same place.</li><li>Ask three teachers to compare their day in the app with their own timetable.</li></ol><p class="stop">Never paste a real name, list or the weekly brief into Spaceship's chat.</p></div></details>
<section class="box" style="margin-top:26px"><h2>If you are stuck</h2><ul><li>Spaceship says that the text is too long: tell Claude, who will split that step.</li><li>The app refuses the Excel file: open the file, copy one sheet, and paste it into the box on School Data.</li><li>Anything else: send Claude what Spaceship said, or a picture of it. Use made up people only.</li></ul></section>
</main>
<script>
const KEY='aos.spaceship',get=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}},T=get(),keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(T))}catch{}};
const old=async s=>{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();return ok};
const copy=async s=>{try{await navigator.clipboard.writeText(s);return true}catch{try{return await old(s)}catch{return false}}};
const mark=()=>document.querySelectorAll('.step').forEach(d=>{const b=[...d.querySelectorAll('[data-tick]')];d.classList.toggle('done',b.length>0&&b.every(x=>x.checked))});
document.querySelectorAll('[data-tick]').forEach(b=>{b.checked=!!T[b.dataset.tick];b.onchange=()=>{T[b.dataset.tick]=b.checked;keep();mark()}});mark();
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy],[data-fix]');if(!b)return;const box=b.dataset.copy&&document.getElementById('t'+b.dataset.copy),was=b.dataset.was??=b.textContent,ok=await copy(box?box.value:b.dataset.fix);if(ok){b.textContent=box?'Copied. Now paste it into Spaceship':'Copied';b.classList.add('ok')}else if(box){box.closest('details').open=true;box.focus();box.select();b.textContent='Press Ctrl and C to copy'}setTimeout(()=>{b.textContent=was;b.classList.remove('ok')},4000)});
</script></body></html>
`;
}
export const pack = () => ({ 'index.html': page() });
export const sizes = () => STEPS().map(s => [s.title, s.copy.length, s.copy.split(/\s+/).length]);
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(new URL('../spaceship/index.html', import.meta.url), page()); console.table(sizes()); for (const [k, l] of Object.entries(checks())) for (const [as, q, a] of l) console.log(k, `[${as}]`, q, '=>', a); }
