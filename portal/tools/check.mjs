#!/usr/bin/env node
/* Checks a folder of data files against portal/data/structure.json, then asks it the questions the modules will ask.
     node portal/tools/check.mjs            the made up data in this repository
     node portal/tools/check.mjs <folder>   real files, kept outside this repository. Files not there yet are named, not failed. */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url)), sample = path.join(here, '../data/sample');
const dir = process.argv[2] ? path.resolve(process.argv[2]) : sample, isSample = dir === path.resolve(sample);
const S = JSON.parse(fs.readFileSync(path.join(here, '../data/structure.json'), 'utf8')).tables;
let failed = 0;
const say = (ok, what, more = []) => { if (!ok) failed++; console.log((ok ? 'PASS ' : 'FAIL ') + what + (ok ? '' : ': ' + more.slice(0, 5).join(' | ') + (more.length > 5 ? ` and ${more.length - 5} more` : ''))); };

function csv(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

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
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3), by = (rows, k) => rows.reduce((m, r) => (m.get(r[k])?.push(r) ?? m.set(r[k], [r]), m), new Map());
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

/* The questions the modules will ask */
if (['lessons', 'groups', 'group_members', 'students', 'weeks', 'timetables', 'movements', 'classes', 'staff'].every(t => D[t])) {
  const mine = by(D.group_members, 'student_id'), taught = by(D.lessons.filter(l => l.group_id), 'group_id'), roll = by(D.group_members, 'group_id');
  const at = (d, t) => {
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(d).getUTCDay()], monday = new Date(Date.parse(d) - ((new Date(d).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
    const week = D.weeks.find(w => w.week_start === monday)?.week, tt = D.timetables.find(x => x.valid_from <= d && (!x.valid_to || d <= x.valid_to))?.timetable_id;
    return l => week && l.timetable_id === tt && l.week === week && l.day === day && l.start <= t && t < l.end;
  };
  const where = (s, d, t) => mine.get(s).flatMap(m => taught.get(m.group_id) ?? []).filter(at(d, t));
  const two = D.students.filter(s => clash([...mine.get(s.student_id).flatMap(m => taught.get(m.group_id)).reduce((m, l) => m.set([l.group_id, l.week, l.day, l.start], l), new Map()).values()].filter((l, i, a) => a.findIndex(x => x.group_id === l.group_id && x.week === l.week && x.day === l.day && x.start === l.start) === i)).length);
  say(!two.length, 'Student Finder: no student is in two places', two.map(s => s.student_id));
  const when = ['2027-01-12', '10:00'], found = D.students.filter(s => where(s.student_id, ...when).length).length;
  say(found > D.students.length * .7, `Student Finder: on ${when.join(' at ')}, ${found} of ${D.students.length} students have a lesson and a teacher`, ['too few']);
  const busy = new Set(D.lessons.filter(at(...when)).map(l => l.staff_id)), free = D.staff.filter(s => s.type === 'teacher' && !busy.has(s.staff_id));
  say(free.length && busy.size, `Relief: at that time ${busy.size} teachers are teaching and ${free.length} are free`, ['nobody']);
  /* The late count restarts each term */
  const monday = d => new Date(Date.parse(d) - ((new Date(d).getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10);
  const term = d => date(d) ? D.weeks.find(w => w.week_start === monday(d))?.term : undefined;
  const lates = D.movements.filter(m => m.type === 'LateArrival' && !m.cancelled_by), late = by(lates, 'student_id');
  const count = (s, t) => (late.get(s) ?? []).filter(m => term(m.date) === t).length;
  const both = [...late.keys()].filter(s => count(s, '1') && count(s, '2')).sort((a, b) => count(b, '1') - count(a, '1'))[0];
  const cls = D.classes.find(c => c.class_id === D.students.find(s => s.student_id === (both ?? lates[0].student_id)).class_id), ft = D.staff.find(s => s.staff_id === cls.ft1_id);
  say(ft?.email, `Student Movement: the form teacher is found through the class, ${cls.class_id}`, ['not found']);
  const noTerm = lates.filter(m => !term(m.date));
  say(!noTerm.length, 'Student Movement: every late arrival falls in a term', noTerm.map(m => `${m.movement_id} ${m.date}`));
  if (both) say(count(both, '1') + count(both, '2') === late.get(both).length, `Student Movement: the count restarts each term. ${both}: ${count(both, '1')} in Term 1, ${count(both, '2')} in Term 2`, ['the terms do not add up']);
  else if (isSample) say(false, 'Student Movement: the count restarts each term', ['nobody in the made up data was late in both terms']);
  const day = D.movements[0].date, gone = D.movements.filter(m => m.date === day && m.type === 'EarlyLeave' && m.left_at).length;
  say(gone > 0, `Emergency Ops: on ${day}, expect ${D.students.length} students less ${gone} who left, less absentees once that file exists`, ['no movements']);
  const bare = D.groups.filter(g => !roll.has(g.group_id));
  console.log(`NOTE  ${bare.length} of ${D.groups.length} groups have no students yet`);
}
if (isSample) {
  const mail = Object.values(D).flat().flatMap(r => Object.values(r)).filter(v => kinds.email(v) && !v.endsWith('@example.org'));
  say(!mail.length, 'The made up data holds no real email address', mail);
}
if (away.length) console.log('Not there yet: ' + away.map(t => t + (S[t].later ? ' (expected later)' : S[t].source === 'app' ? ' (written by the app)' : '')).join(', '));
console.log(failed ? `${failed} FAILED` : 'All checks PASS');
process.exit(failed ? 1 : 0);
