#!/usr/bin/env node
/* Makes the made up data of Daily Ops: who is away, relief, students absent, one past drill and one past table top exercise. Every row is made by the app's own rules (live/rules.js).
     node portal/tools/daily.mjs     Run it after portal/tools/sample.py */
import fs from 'fs';
import { sample } from './desk.mjs';
import { open } from '../engine.js';
import { apply } from '../load.js';
import { act, needs, running, LIVE } from '../live/rules.js';

const S = JSON.parse(fs.readFileSync(new URL('../data/structure.json', import.meta.url), 'utf8')).tables, file = t => new URL(`../data/sample/${t}.csv`, import.meta.url), cell = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v ?? '');
let T = sample(); for (const t of [...LIVE.filter(t => t !== 'movements'), 'student_absences']) T[t] = []; for (const m of T.movements) m.told_at ??= '';
let db = open(T); const TODAY = '2027-01-12', DRILL = '2027-01-08', run = (who, name, q, stamp) => { db.today = stamp.slice(0, 10); const x = act(name, q, { db, me: who, role: db.roleOf(who), stamp }); if (x.why) throw new Error(`${name}: ${x.why}`); T = apply(T, x.ops, S); db = open(T); };
const boss = T.staff.find(s => s.type === 'leader' && !s.ro_id).staff_id, vp = T.staff.find(s => s.type === 'leader' && s.ro_id).staff_id, hod = T.staff.find(s => /\bHOD\b|^Head of Department/i.test(s.post)).staff_id, lessons = (id, d) => db.staffDay(id, d).filter(r => r.kind === 'lesson');
// two plain teachers with a day of lessons still ahead, in two departments, and one more tomorrow
const plain = T.staff.filter(s => s.type === 'teacher' && !s.post && !s.duties && !db.formClass(s.staff_id) && !db.rolesOf(s.staff_id).some(r => r.kind === 'emergency' && r.role !== 'Member') && !T.activity_staff.some(a => a.staff_id === s.staff_id)), first = plain.filter(s => lessons(s.staff_id, TODAY).filter(r => r.start > '10:30').length >= 2), a = first[0], b = first.find(s => s.department !== a.department), c = plain.find(s => ![a, b].includes(s) && lessons(s.staff_id, '2027-01-13').length >= 3);

run(vp, 'head.start', { kind: 'Drill', type: 'Fire' }, `${DRILL}T09:30`); const h = running(db, DRILL).headcount_id; [...db.classes.keys()].sort().forEach((class_id, i) => run(db.formTeachers(class_id)[0], 'head.count', { headcount_id: h, class_id, absent: i % 9 ? [] : [db.classList(class_id, DRILL)[i % 5].student_id] }, `${DRILL}T09:${33 + i % 6}`));
for (const [i, s] of T.staff.filter(s => s.type !== 'leader').entries()) if (i % 13) run(s.staff_id, 'head.safe', { headcount_id: h }, `${DRILL}T09:${34 + i % 5}`); run(boss, 'head.end', { headcount_id: h }, `${DRILL}T09:41`);
// a table top exercise after that drill: three teams answer two steps, then two things to put right
{ const lead = T.roles.find(r => r.kind === 'emergency' && r.team === 'Command Group' && r.role === 'IC').staff_id, at = m => `${DRILL}T14:${String(m).padStart(2, '0')}`, says = { 1: { 'Command Group': 'The first adult who sees smoke breaks the glass. The Command IC calls 995 and tells the Principal.', 'Headcount Team': 'We go to the assembly area and wait for the class lists.', 'First Aid Team': 'We bring the first aid bags from the General Office.' }, 2: { 'Command Group': 'One of us stands at the staircase and turns classes back.', 'Headcount Team': 'We expect these three classes to arrive late, so we do not mark them as missing yet.' } };
  run(lead, 'ttx.start', { scenario_id: 'starter.fire' }, at(5)); const exercise_id = T.exercises[0].exercise_id, who = team => T.roles.find(r => r.kind === 'emergency' && r.team === team).staff_id; let m = 7; for (const position of ['1', '2']) { for (const [team, answer] of Object.entries(says[position])) run(who(team), 'ttx.answer', { exercise_id, position, team, answer }, at(m++)); run(lead, 'ttx.show', { exercise_id }, at(++m)); if (position === '1') run(lead, 'ttx.next', { exercise_id, from: '1' }, at(m += 3)); m += 2; }
  run(lead, 'ttx.end', { exercise_id }, at(m + 2)); run(lead, 'ttx.fix', { exercise_id, text: 'Name one person for each staircase (made up)', owner_id: hod }, at(m + 4)); run(lead, 'ttx.fix', { exercise_id, text: 'Keep a second set of class lists at the gate (made up)' }, at(m + 5)); }
run(a.staff_id, 'away.add', { start_date: TODAY }, '2027-01-11T18:20'); run(hod, 'relief.fill', { date: TODAY }, '2027-01-12T06:50'); run(hod, 'relief.tell', { date: TODAY }, '2027-01-12T06:52'); run(a.staff_id, 'relief.note', { date: TODAY, start: needs(db, TODAY).find(n => n.staff_id === a.staff_id).start, staff_id: a.staff_id, note: 'Worksheet 3, on the shelf at the back (made up)' }, '2027-01-12T06:55');
run(hod, 'away.add', { staff_id: b.staff_id, start_date: TODAY, start: '10:30', end: '15:30' }, '2027-01-12T07:10'); run(c.staff_id, 'away.add', { start_date: '2027-01-13', end_date: '2027-01-14' }, '2027-01-11T20:05');
T.student_absences = ['1A2', '2B1', '3A3', '4B2'].map((k, i) => ({ date: TODAY, student_id: db.classList(k, TODAY)[i + 2].student_id, source: 'made up' }));

for (const t of [...LIVE, 'student_absences']) { const cols = S[t].columns.map(c => c.name); fs.writeFileSync(file(t), [cols, ...T[t].map(r => cols.map(c => cell(r[c])))].map(r => r.join(',')).join('\n') + '\n'); console.log(t.padEnd(20), T[t].length); }
console.log('away today', a.staff_id, a.name, b.staff_id, b.name, 'tomorrow', c.staff_id, c.name);
