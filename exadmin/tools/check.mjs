// Checks for Exam Admin. Run: node exadmin/tools/check.mjs
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import * as E from '../engine.js';
import * as X from '../sheet.js';
import { fresh } from './calendar.mjs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), json = f => JSON.parse(read(f));
const tt = json('data/timetable-2027-s1.json'), cal = json('data/calendar-2027.json'), W = E.world(tt, cal);
let bad = 0; const ok = (name, c, more = '') => { if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}${c ? '' : ' ' + more}`); };
const eq = (name, a, b) => ok(name, JSON.stringify(a) === JSON.stringify(b), `got ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const open = (d, c = 1, w = W) => E.day(w, d, c).open;

// app.js touches the page, so it is parsed here and not run
const parse = spawnSync(process.execPath, ['--input-type=module', '--check', '-'], { input: read('app.js') });
ok('app.js parses', parse.status === 0, String(parse.stderr).slice(0, 300));

// dates and windows
eq('T1W4 is even and opens Term 1', [E.place(W, '2027-01-25'), open('2027-01-22'), open('2027-01-25')], [{ term: 1, week: 4, odd: false }, false, true]);
eq('Term 1 closes after W9, before W10', [open('2027-03-05'), open('2027-03-08')], [true, false]);
eq('Term 2 runs W2 to W9', [open('2027-03-22'), open('2027-03-30')], [false, true]);
eq('Term 3 closes after W9', [open('2027-08-27'), open('2027-08-30')], [true, false]);
ok('No WA in Term 4', !open('2027-09-22'));
eq('Sec 4 and 5 have no WA3; Sec 3 does', [open('2027-07-07', 4), open('2027-07-07', 5), open('2027-07-07', 3)], [false, false, true]);
eq('Chinese New Year: Friday before and Wednesday after are closed', [open('2027-02-05'), open('2027-02-10')], [false, false]);
eq('Good Friday: the Monday after is closed, unless set to calendar days', [open('2027-03-29'), open('2027-03-29', 1, E.world(tt, cal, { beside: 'calendar' }))], [false, true]);
ok('T2W9 has no open day in 2027', E.weekDates(W, 2, 9).every(d => !open(d)));
eq('HBL and Awards Day are closed', [open('2027-01-27'), open('2027-04-30')], [false, false]);
eq('A swap day is closed until set, then follows that day', [open('2027-02-11'), E.day(E.world(tt, cal, { swaps: { '2027-02-11': 5 } }), '2027-02-11', 1).tt], [false, 5]);

// timetable
ok('No names or emails in the timetable data', !/\b(MR|MRS|MS|MDM|DR)\b|@/.test(read('data/timetable-2027-s1.json')));
ok('Calendar copy matches Beatty for Parents', fresh(), 'run node exadmin/tools/calendar.mjs');
const row = (c, tg, s, part, t, w) => E.lines(W, c, tg, s, part, E.weekDates(W, t, w));
ok('Rule 6: one sitting for all levels in Maths, English, Science and Mother Tongue', E.COHORTS.every(c => E.groupsOf(W, c, 'EL').every(tg => ['MA', 'EL', 'SCI', 'MT'].every(s => row(c, tg, s, null, 1, 7).length === 1 && row(c, tg, s, null, 1, 4).length === 1))));
eq('Sec 1 Geography splits by level, since G2 and G3 never have it together', row(1, 'A', 'GEO', null, 1, 7).map(r => r.key), ['AG2', 'AG3']);
ok('No class has two lessons at once in one subject row', Object.values(tt.blocks).every(g => Object.values(g).every(b => b.every((x, i) => b.every((y, k) => i >= k || x.d !== y.d || x.b < y.a || y.b < x.a || (x.a === y.a && x.b === y.b))))));

// caps
const set = (n, s, tg = 'A') => ({ c: 3, tg, n, s }), at = (s, date, x = {}) => ({ id: s + date, c: 3, s, type: 'written', term: 1, sittings: [{ tg: 'A', lv: null, date, a: 1, b: 2 }], ...x });
const six = { EL: 'G3', MA: 'G3', MT: 'G3', SCI: 'G3', HUM: 'G3', ART: 'G3' }, mon = '2027-02-15', tue = '2027-02-16', wed = '2027-02-17';
const judge = (sets, had, c) => { const j = E.judge(W, sets, had, c); return [j.verdict, j.over]; };
const two = [at('EL', mon), at('MA', mon)], four = [at('EL', mon), at('MA', mon), at('MT', tue), at('SCI', tue)];
eq('Two in a day is clear', judge([set(100, six)], [two[0]], two[1]), ['clear', 0]);
eq('A third in a day: 5 students is flagged', judge([set(5, six)], two, at('HUM', mon)), ['flagged', 5]);
eq('A third in a day: 6 students is blocked', judge([set(6, six)], two, at('HUM', mon)), ['blocked', 6]);
eq('A fifth in a week: 5 flagged, 6 blocked', [judge([set(5, six)], four, at('HUM', wed)), judge([set(6, six)], four, at('HUM', wed))], [['flagged', 5], ['blocked', 6]]);
eq('Only students who read the subject count', judge([set(3, six), set(90, { EL: 'G3', MA: 'G3' })], two, at('HUM', mon)), ['flagged', 3]);
eq('The other teaching group is untouched', judge([set(90, six, 'B')], two, at('HUM', mon)), ['clear', 0]);
eq('Past the ceiling is blocked, even for one student', judge([set(1, six)], [...two, at('MT', mon)], at('HUM', mon)), ['blocked', 1]);
eq('Two papers in one combined subject count once', judge([set(50, six)], [...two, at('HUM', tue, { id: 'x' })], at('HUM', wed)), ['clear', 0]);
eq('Performance tasks never count', judge([set(50, six)], [...two, at('ART', mon, { type: 'task' })], at('MT', tue)), ['clear', 0]);
const oral = at('EL', mon, { id: 'o', type: 'oral' });
eq('An oral with two papers is a last resort: flagged for any number', (j => [j.verdict, j.exempt, j.over])(E.judge(W, [set(80, six)], [oral, at('MA', mon)], at('HUM', mon))), ['flagged', 80, 0]);
eq('Moving a booking does not count it twice', judge([set(50, six)], two, { ...two[1], sittings: [{ tg: 'A', lv: null, date: tue, a: 1, b: 2 }] }), ['clear', 0]);
eq('Level matters: a G2 sitting leaves G3 alone', judge([set(50, six)], two, at('HUM', mon, { sittings: [{ tg: 'A', lv: ['G2'], date: mon, a: 1, b: 2 }] })), ['clear', 0]);

// pairing and drafting
const best = E.options(W, [], [], { c: 3, s: 'MA', term: 1, week: 7, need: 60 }).best[0];
eq('Sec 3 Maths in T1W7: both groups on one day', best.gap.days, 0);
ok('A paper longer than the lesson is not offered', E.options(W, [], [], { c: 1, s: 'EL', term: 1, week: 7, need: 80 }).best.length === 0);
const sets = E.typicalSets(W), orals = E.fixedOrals(W);
for (const [c, t] of [[1, 1], [2, 2], [3, 1], [3, 2], [4, 1], [4, 2], [5, 1], [1, 3]]) { const d = E.draft(W, sets, orals, c, t, { tries: 1 }); ok(`Draft for Sec ${c} Term ${t}: every subject placed, no one over a cap`, !d.missed.length && !E.breaches(W, sets, [...orals, ...d.made]).length, d.missed.join()); }

// reading a candidature list
const guess = (h, c) => { const r = X.readHeading(h, c); return r?.s ? r.s + (r.lv || '') : r?.is || null; };
eq('Headings', ['Name', 'Class', 'EL G3', 'G2 English', 'A Math', 'Add Maths', 'E Math', 'G3 Mathematics', 'Comb Sci (Phy/Chem) G3', 'Pure Chemistry', 'Physics', 'Social Studies', 'Comb Hum (Hist)', 'Geography', 'Higher Chinese', 'Tamil', 'D&T', 'NFS', 'POA', 'Remarks', 'English Literature'].map(h => guess(h, 3)),
  ['name', 'class', 'ELG3', 'ELG2', 'AM', 'AM', 'MA', 'MAG3', 'SCIG3', 'CHEM', 'PHY', 'HUM', 'HUM', 'GEO', 'HMT', 'MT', 'DT', 'NFS', 'POA', null, 'LIT']);
eq('Classes', ['3A2', 'S3TGA', 'Sec 3 TG B', '5A1', '3-4', 'S1B5'].map(x => { const r = X.readClass(x); return r.c + (r.tg || '?'); }), ['3A', '3A', '3B', '5A', '3?', '1B']);
const rows = X.csv('List of candidates\nName,Class,EL G3,EL G2,Chinese,"Hum (SS, Geog)"\nStudent One,3A1,X,,x,X\nStudent Two,3B1,,X,,NA\nStudent Three,3-4,X,,,\n'), head = X.headingRow(rows), r = X.readStudents(rows, head, X.guessColumns(rows[head], rows[head - 1], 3), {});
eq('Crosses become subjects', [head, r.students.map(s => [s.c + s.tg, s.s]), r.unplaced], [1, [['3A', { EL: 'G3', MT: null, HUM: null }], ['3B', { EL: 'G2' }]], { '3-4': 1 }]);
ok('Combinations carry no names', !/Student/.test(JSON.stringify(E.setsFrom(r.students))));

// class and index as the reference
const ci = X.csv('S/N,Class,Index No,EL G3\n1,3A2,14,X\n2,3A2,9,X\n3,3A2,14,X\n'), cc = X.guessColumns(ci[0], null, 3), cr = X.readStudents(ci, 0, cc, {}).students;
eq('Index is read, and a running S/N is not taken for it', [cc.map(x => x?.is || x?.s || null), cr.map(x => x.id)], [[null, 'class', 'id', 'EL'], ['14', '9', '14']]);
eq('A student is named by class and index, in number order', [X.ref(cr[0]), X.ref({ ...cr[0], name: 'A Name' }), [...cr].sort(X.byRef).map(x => x.id), X.repeated(cr)], ['3A2 no. 14', 'A Name, 3A2 no. 14', ['9', '14', '14'], ['3A2 no. 14']]);

// one booking for each paper
const pap = (id, x) => ({ id, c: 1, s: 'EL', term: 1, type: 'written', part: null, ...x });
eq('The same paper booked twice is found; other terms, orals and separate lessons are not', E.twice([pap('a'), pap('b'), pap('c', { term: 2 }), pap('d', { type: 'oral' }), pap('e', { s: 'HUM', part: 'SS' }), pap('f', { s: 'HUM', part: 'EH' })]).map(x => x.map(b => b.id).join('')), ['ab']);

// house style: no dashes, and no hyphen between words, in what people read
const page = read('app.js').replace(/\/\*[\s\S]*?\*\//g, ''), seen = [...page.matchAll(/>([^<>`${}]*[A-Za-z]-[A-Za-z][^<>`${}]*)</g)].map(m => m[1]);
ok('House style', !/[\u2013\u2014]/.test(page + read('index.html')) && !seen.length, seen.join(' | '));
console.log(bad ? `${bad} FAILED` : 'All checks PASS'); process.exit(bad ? 1 : 0);
