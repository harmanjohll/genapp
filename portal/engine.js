/* The rules of Admin One-Stop, with no screens and no storage: tables in, answers out.
   The page, the checker and both CoCher versions, GitHub and Spaceship, follow these same rules.
   The timetable says where everyone should be. Anything else is a recorded departure from it. */
export function csv(text) {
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
export const table = text => { const [head, ...rows] = csv(text.replace(/^\uFEFF/, '')); return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? '']))); };

/* Dates and times: 2027-01-12 and 10:05, always the school's own clock */
export const mins = t => +t.slice(0, 2) * 60 + +t.slice(3), addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
/** A risk of up to the first number is low, up to the second is medium, and above it is high. */
export const RISK = [4, 9];
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], dayOf = d => DAYS[new Date(d).getUTCDay()], monday = d => addDays(d, -((new Date(d).getUTCDay() + 6) % 7));

const by = (rows, k) => rows.reduce((m, r) => (m.get(r[k])?.push(r) ?? m.set(r[k], [r]), m), new Map()), one = (rows, k) => new Map(rows.map(r => [r[k], r]));
const list = v => v ? v.split(';') : [], inUse = d => r => (!r.active_from || r.active_from <= d) && (!r.active_to || d <= r.active_to);
const sorted = rows => rows.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

/** What sort of date it is, from what it does and what it is called. */
const HEADS = /^(HOD|SH|LH|YH|AYH|SSD|VP|P)\b|\bhead\b|principal|staff developer/i;
export const dateKind = e => e.department ? 'staff' : ['ph', 'holiday', 'hbl'].includes(e.effect) ? 'off' : /\bSMC\b/.test(e.title) ? 'smc' : /\bSEC\b|\bexam|\boral\b|prelim|\bmarking\b|\bresults\b/i.test(e.title) ? 'exam' : /\bstaff\b|\bSCT\b|\bWFH\b|protected leave|year head|department meeting/i.test(e.title) ? 'staff' : 'school';
/** Tables by name, each a list of rows. Those not there yet are treated as empty. */
export function open(tables) {
  const T = new Proxy(tables, { get: (o, k) => o[k] ?? [] }), names = one(T.student_names, 'student_id'), cache = new Map();
  const groups = one(T.groups, 'group_id'), staff = one(T.staff, 'staff_id'), students = one(T.students, 'student_id'), classes = one(T.classes, 'class_id'), subjects = one(T.subjects, 'subject_code');
  const memberOf = by(T.group_members, 'student_id'), roll = by(T.group_members, 'group_id'), takes = by(T.student_subjects, 'student_id');
  // Before the first day of school nobody has started yet, but people still need to be found: use the first date instead
  const begins = rows => rows.reduce((m, r) => r.active_from < m ? r.active_from : m, '9999'), opens = { staff: begins(T.staff), students: begins(T.students) }, present = (kind, d) => inUse(d < opens[kind] && opens[kind] < '9999' ? opens[kind] : d);
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Singapore' }), db = { T, today /* set by whoever knows the day in use */, groups, staff, students, classes, subjects, memberOf, roll, takes, nameOf: id => names.get(id)?.name || id };

  /* What kind of day it is, and what is on */
  db.day = d => {
    const week = T.weeks.find(w => w.week_start === monday(d)), events = T.events.filter(e => e.start_date <= d && d <= (e.end_date || e.start_date));
    const timetable = T.timetables.find(x => x.valid_from <= d && (!x.valid_to || d <= x.valid_to))?.timetable_id, dow = dayOf(d), off = events.find(e => ['ph', 'holiday'].includes(e.effect)), follows = events.find(e => e.effect === 'swap' && e.follows)?.follows ?? '', runs = follows ? follows.split(' ') : [week?.week, dow];
    const why = off ? off.title : dow === 'Sat' || dow === 'Sun' ? 'Weekend' : !week ? 'Outside the school terms' : !timetable ? 'No timetable for this date' : '';
    return { date: d, dow, term: week?.term, week_no: week?.week_no, week: week?.week, timetable, events, follows, runs, school: !why, why, home: events.find(e => e.effect === 'hbl'), changed: events.filter(e => ['closed', 'swap'].includes(e.effect)) };
  };
  /** Is this date for this person? A department's own dates go to that department, and the School Management Committee's to those who sit in it. Leaders see all. all: the Calendar page, where SMC dates show to everyone. */
  db.dateFor = (id, all) => { const s = staff.get(id), lead = s?.type === 'leader', smc = all || lead || HEADS.test(s?.post ?? '') || T.staff.some(x => x.ip_id === id && x.staff_id !== id); return e => (!e.department || lead || e.department === s?.department) && (smc || dateKind(e) !== 'smc'); };
  /* Every lesson on a date */
  db.lessons = d => {
    if (cache.has(d)) return cache.get(d);
    const i = db.day(d), rows = i.school ? T.lessons.filter(l => l.timetable_id === i.timetable && l.week === i.runs[0] && l.day === i.runs[1]) : [], x = { rows, staff: by(rows, 'staff_id'), group: by(rows.filter(l => l.group_id), 'group_id'), school: [...by(rows.filter(l => l.kind === 'school'), 'title').values()].map(v => v[0]) };
    cache.set(d, x); return x;
  };

  /* Names for things */
  const subject = c => subjects.get(c)?.name ?? c;
  /** 'SP;SC' is Science (Physics, Chemistry); 'SS;GE' is Humanities (Social Studies, Geography). */
  db.subject = codes => {
    const n = list(codes).map(subject); if (n.length < 2) return n[0] ?? '';
    const sci = n.map(x => x.match(/^Science \((.+)\)$/)?.[1]); return sci.every(Boolean) ? `Science (${sci.join(', ')})` : codes.startsWith('SS;') ? `Humanities (${n.join(', ')})` : n.join(' or ');
  };
  /** '4A;4B;5A' is Sec 4 TG A, 4 TG B and 5 TG A. A whole class goes by its own name. */
  db.sitting = g => g.class_id || 'Sec ' + list(g.cohorts).map(c => `${c[0]} TG ${c[1]}`).join(', ').replace(/, ([^,]+)$/, ' and $1');

  /* The subject combination says what a student takes. The group list says with whom. Until there is a group list, name every group it could be. */
  // A subject on its own (Geography) goes to its own group; as part of a combined subject (Humanities with Geography) it goes to the shared block, where the cohort has one.
  // Only the groups of the timetable in use on that day count. Those of an older timetable stay in the table for past days.
  const byTerm = new Map(), groupsNow = d => {
    const t = (T.timetables.find(x => x.valid_from <= d && (!x.valid_to || d <= x.valid_to)) ?? T.timetables.find(x => x.valid_from > d) ?? T.timetables.at(-1))?.timetable_id; if (byTerm.has(t)) return byTerm.get(t);
    const used = new Set(T.lessons.filter(l => l.timetable_id === t).map(l => l.group_id)), rows = T.groups.filter(g => used.has(g.group_id)), out = { rows: rows.length ? rows : T.groups, alone: new Set(), block: new Set(), meets: by(T.lessons.filter(l => l.timetable_id === t && l.group_id), 'group_id') };
    for (const g of out.rows) for (const c of list(g.cohorts)) for (const x of list(g.subjects)) (g.subjects.includes(';') ? out.block : out.alone).add(c + x); byTerm.set(t, out); return out;
  };
  const fits = (entry, g, c, { alone, block }) => { const want = list(entry), has = list(g.subjects); return want.some(x => has.includes(x) && (want.length === 1 ? has.length === 1 || !alone.has(c + x) : has.length > 1 || !block.has(c + x))); };
  const level = (g, lv) => !g.g_level || !lv || list(g.g_level).includes(lv);
  const could = (s, t, g, now) => (g.class_id ? g.class_id === s.class_id : list(g.cohorts).includes(s.class_id.slice(0, 2))) && fits(t.subjects, g, s.class_id.slice(0, 2), now) && level(g, t.g_level);
  db.groupsNow = groupsNow;
  /** Was this list picked at random, for a practice? See testlists.js. */
  db.testList = g => (roll.get(g) ?? []).some(m => m.test);
  /** Do two groups have a lesson at the same time? Then nobody can be in both. */
  db.meetTogether = (a, b, d) => { const { meets } = groupsNow(d); return (meets.get(a) ?? []).some(x => (meets.get(b) ?? []).some(y => x.week === y.week && x.day === y.day && x.start < y.end && y.start < x.end)); };
  /** Could this student sit in this group? By class and by the subjects they take. A student whose subjects are not known yet could. */
  db.couldSit = (id, g, d) => { const s = students.get(id), mine = (takes.get(id) ?? []).filter(inUse(d)), now = groupsNow(d); return mine.length ? mine.some(t => could(s, t, g, now)) : g.class_id ? g.class_id === s.class_id : list(g.cohorts).includes(s.class_id.slice(0, 2)); };
  const placed = new Map();
  db.groupsOf = (id, d) => {
    const s = students.get(id), k = id + d, now = groupsNow(d); if (placed.has(k)) return placed.get(k);
    const known = (memberOf.get(id) ?? []).filter(inUse(d)).map(m => groups.get(m.group_id)).filter(g => g && now.rows.includes(g)), mine = (takes.get(id) ?? []).filter(inUse(d)), cohort = s.class_id.slice(0, 2);
    const entry = g => mine.find(t => fits(t.subjects, g, cohort, now)) ?? mine.find(t => list(t.subjects).some(c => list(g.subjects).includes(c)));
    const out = known.map(g => ({ g, takes: entry(g), sure: true }));
    for (const t of mine) {
      // A group whose list is known, without this student in it, is out. One subject can have two teachers, each with a group of their own: the second still counts until its list is known, unless it meets at the same time as the first
      const has = known.filter(g => fits(t.subjects, g, cohort, now)), all = now.rows.filter(g => !known.includes(g) && could(s, t, g, now)), open = all.filter(g => !roll.has(g.group_id) && !has.some(k => db.meetTogether(k.group_id, g.group_id, d))), may = has.length || open.length ? open : all;
      // certain only when no other group in the whole timetable would do
      for (const g of may) out.push({ g, takes: t, sure: !has.length && may.filter(x => x.subjects === g.subjects).length === 1 });
    }
    placed.set(k, out); return out;
  };

  db.takesOn = (id, d) => (takes.get(id) ?? []).filter(r => inUse(d < opens.students && opens.students < '9999' ? opens.students : d)(r));
  /* The day itself, on top of the timetable: who is away, and who takes the lesson. Relief counts here once the relief teacher is told */
  let had, told; const reliefOn = d => { const r = T.relief; if (had !== r) { had = r; told = by(r.filter(x => x.status === 'told' && x.relief_staff_id), 'date'); } return told.get(d) ?? []; };
  /** The relief of one lesson, if somebody has been told to take it. */
  db.cover = (d, start, id) => reliefOn(d).find(r => r.start === start && r.staff_id === id);
  /** The hours a person is away on a date, as far as this viewer is sent them. */
  db.awayOf = (id, d) => T.staff_absences.filter(a => a.staff_id === id && !a.cancelled_by && a.start_date <= d && d <= a.end_date).map(a => ({ start: a.start || '00:00', end: a.end || '23:59', absence: a }));
  /* One person's day, in order. A row: start, end, title, level, staff, groups, sure */
  const same = (a, b) => a.start === b.start && a.end === b.end && a.title === b.title;
  db.studentDay = (id, d) => {
    const L = db.lessons(d), rows = [];
    for (const { g, takes: t, sure } of db.groupsOf(id, d)) for (const l of L.group.get(g.group_id) ?? []) {
      const part = t ? list(t.subjects).filter(c => list(g.subjects).includes(c)) : list(g.subjects), row = { kind: 'lesson', start: l.start, end: l.end, title: db.subject(part.join(';')), level: t?.g_level || '', staff: [db.cover(d, l.start, l.staff_id)?.relief_staff_id ?? l.staff_id], groups: [g.group_id], room: l.room_id, sure }; if (row.staff[0] !== l.staff_id) row.relief = true;
      const had = rows.find(r => same(r, row)); if (!had) rows.push(row); else { if (!had.staff.includes(l.staff_id)) had.staff.push(l.staff_id); if (!had.groups.includes(g.group_id)) had.groups.push(g.group_id); }
    }
    for (const l of L.school) rows.push({ kind: 'school', start: l.start, end: l.end, title: l.title, level: '', staff: [], groups: [], sure: true });
    return sorted(rows.filter(r => r.sure || !rows.some(x => x !== r && x.sure && x.start < r.end && r.start < x.end)));
  };
  const taught = (l, more) => { const g = groups.get(l.group_id); return { kind: l.kind, start: l.start, end: l.end, title: g ? db.subject(g.subjects) : l.title, level: g?.g_level ?? '', sitting: g ? db.sitting(g) : '', groups: g ? [g.group_id] : [], room: l.room_id, sure: true, ...more }; };
  /* cover: who takes this lesson instead. kind relief: a lesson this person takes for somebody else */
  db.staffDay = (id, d) => sorted([...(db.lessons(d).staff.get(id) ?? []).map(l => { const c = l.kind === 'lesson' && db.cover(d, l.start, id); return taught(l, c && { cover: c.relief_staff_id }); }), ...reliefOn(d).filter(r => r.relief_staff_id === id).map(r => taught({ ...r, kind: 'relief' }, { for: r.staff_id, note: r.note }))]);

  /** now and next, from a day's rows. state: off, before, lesson, gap, after */
  db.at = (rows, d, t) => {
    const day = db.day(d); if (!day.school) return { state: 'off', why: day.why, now: [] };
    const now = rows.filter(r => r.start <= t && t < r.end), next = rows.find(r => r.start > t);
    const from = rows.reduce((m, r) => r.end <= t && r.end > m ? r.end : m, '');
    return { state: now.length ? 'lesson' : !rows.length ? 'none' : t < rows[0].start ? 'before' : next ? 'gap' : 'after', taught: rows.some(r => r.kind === 'lesson'), now, next, from, last: rows.reduce((m, r) => r.end > m ? r.end : m, ''), home: day.home, changed: day.changed };
  };

  /* Free time. The school day runs from the first lesson anyone has to the last. Free means free of lessons, relief and events: meetings and duties are not in the data. */
  db.hasLessons = id => T.lessons.some(l => l.staff_id === id);
  db.free = (ids, d, least = 30) => {
    const all = db.lessons(d).rows; if (!all.length) return [];
    const out = [], end = all.reduce((m, r) => r.end > m ? r.end : m, ''), busy = sorted(ids.flatMap(id => [...db.staffDay(id, d), ...db.eventsOf('staff', id, d), ...db.awayOf(id, d)]).map(r => ({ start: r.start, end: r.end })));
    let from = all.reduce((m, r) => r.start < m ? r.start : m, '99');
    for (const b of [...busy, { start: end, end }]) { if (b.start > from && mins(b.start) - mins(from) >= least) out.push({ start: from, end: b.start }); if (b.end > from) from = b.end; }
    return out;
  };

  /* Events that take people out of lessons. Only an approved one changes where a person is shown to be. */
  const kept = (t, f) => { let was, got; return () => was === T[t] ? got : got = f(was = T[t]); }; // worked out again when the table is a new one, because events change during the day
  const acts = kept('activities', r => one(r, 'activity_id')), going = { student: kept('activity_students', r => by(r, 'student_id')), staff: kept('activity_staff', r => by(r, 'staff_id')) };
  db.event = id => acts().get(id); db.goesOn = (id, activity) => (going.staff().get(id) ?? []).some(r => r.activity_id === activity);
  const hours = (a, d) => ({ start: d === a.start_date && a.start || '00:00', end: d === (a.end_date || a.start_date) && a.end || '23:59' }), on = (a, d) => a.start_date <= d && d <= (a.end_date || a.start_date);
  db.eventsOf = (kind, id, d) => (going[kind]().get(id) ?? []).map(x => acts().get(x.activity_id)).filter(a => a && ['approved', 'done'].includes(a.status) && on(a, d)).map(a => ({ ...hours(a, d), activity: a }));
  const away = (kind, id, d, t, x) => { const e = db.eventsOf(kind, id, d).find(e => e.start <= t && t < e.end); return e ? { ...x, state: 'out', activity: e.activity, until: e.end } : x; };
  /** One event: who goes, the lessons the students miss, and the lessons of the staff who go. `left` is how many students of that lesson stay behind. */
  db.activity = id => {
    const a = acts().get(id); if (!a) return; const pick = t => T[t].filter(r => r.activity_id === id), ids = pick('activity_students').map(r => r.student_id), who = pick('activity_staff').map(r => r.staff_id), missed = new Map(), cover = [], gone = new Set(ids); let guess = 0;
    const roll = r => new Set(r.groups.flatMap(g => (db.roll.get(g) ?? []).map(m => m.student_id)));
    for (let d = a.start_date; d <= (a.end_date || a.start_date); d = addDays(d, 1)) {
      const h = hours(a, d), hit = r => r.kind === 'lesson' && r.start < h.end && h.start < r.end;
      for (const s of ids) for (const r of db.studentDay(s, d).filter(hit)) { if (!r.sure) { guess++; continue; } for (const t of r.staff) { const k = [d, r.start, r.end, t].join(); if (!missed.has(k)) missed.set(k, { date: d, start: r.start, end: r.end, title: r.title, staff_id: t, students: new Set() }); missed.get(k).students.add(s); } }
      for (const s of who) for (const r of db.staffDay(s, d).filter(hit)) { const all = roll(r); cover.push({ date: d, staff_id: s, ...r, known: all.size > 0, left: [...all].filter(x => !gone.has(x)).length }); }
    }
    const order = (x, y) => x.date.localeCompare(y.date) || x.start.localeCompare(y.start);
    return { ...a, students: ids, staff: who, tasks: pick('activity_tasks'), details: pick('activity_details'), risks: pick('activity_risks'), missed: [...missed.values()].sort(order), cover: cover.sort(order), guess };
  };
  /** The risk score as CoCher works it out: severity times likelihood. */
  db.risk = r => { const n = r.severity * r.likelihood; return n ? `${n}, ${n <= RISK[0] ? 'low' : n <= RISK[1] ? 'medium' : 'high'}` : ''; };

  /* Who reports to whom. Two people who report to each other have no place in a chart, so they are named instead. */
  db.chart = d => {
    const people = T.staff.filter(present('staff', d)), here = new Set(people.map(s => s.staff_id)), under = by(people.filter(s => here.has(s.ro_id)), 'ro_id'), seen = new Set();
    const walk = s => { seen.add(s.staff_id); return { ...s, team: (under.get(s.staff_id) ?? []).filter(x => !seen.has(x.staff_id)).map(walk) }; };
    const free = people.filter(s => !here.has(s.ro_id)).map(walk), loop = people.filter(s => !seen.has(s.staff_id) && (() => { let x = s, n = 0; do x = staff.get(x.ro_id); while (x !== s && n++ < people.length); return x === s; })());
    return { tops: free.filter(s => s.team.length || s.type === 'leader'), alone: free.filter(s => !s.team.length && s.type !== 'leader'), loop, lost: people.filter(s => !seen.has(s.staff_id)).length };
  };
  db.departments = d => [...new Set(T.staff.filter(present('staff', d)).map(s => s.department).filter(Boolean))].sort();

  /* Late in, early out. A cancelled row never counts. */
  db.moves = (d, type) => T.movements.filter(m => m.date === d && !m.cancelled_by && (!type || m.type === type)).sort((a, b) => a.time.localeCompare(b.time));
  db.term = d => T.weeks.find(w => w.week_start === monday(d))?.term;
  /** Times late this term, up to and including this date. The count restarts each term. */
  db.late = (id, d) => { const n = db.term(d); return n ? T.movements.filter(m => m.student_id === id && m.type === 'LateArrival' && !m.cancelled_by && m.date <= d && db.term(m.date) === n) : []; };
  /** Where a student is: the timetable, unless the day is off, they have left, or they are marked absent. */
  db.whereStudent = (id, d, t) => {
    const x = db.at(db.studentDay(id, d), d, t); if (x.state === 'off') return x;
    if (T.student_absences.some(a => a.date === d && a.student_id === id)) return { ...x, state: 'absent' };
    const out = db.moves(d, 'EarlyLeave').filter(m => m.student_id === id && m.time <= t).at(-1);
    return out ? { ...x, state: out.left_at && out.left_at <= t ? 'left' : 'leaving', move: out } : away('student', id, d, t, x);
  };
  db.whereStaff = (id, d, t) => {
    const x = db.at(db.staffDay(id, d), d, t); if (x.state === 'off') return x; const a = db.awayOf(id, d).find(a => a.start <= t && t < a.end), r = x.now.find(r => r.cover); // somebody who may not read who is away still sees that another teacher takes the lesson
    return a || r ? { ...x, state: 'away', until: a ? a.end : r.end, cover: r?.cover } : away('staff', id, d, t, x);
  };

  db.classList = (c, d) => T.students.filter(s => s.class_id === c && present('students', d)(s)).sort((a, b) => a.index_no - b.index_no || a.student_id.localeCompare(b.student_id));
  db.formClass = id => T.classes.find(c => c.ft1_id === id || c.ft2_id === id)?.class_id;
  /** What the staff list says a person is. Nobody chooses a role: it comes with the name, and the name comes from the sign in.
      head: an IP Head. master: gives admin roles, which the Principal always may. data: keeps the lists. exam: runs Exam Admin. relief: arranges cover, and so does every HOD. gate: records who comes late and leaves early, and so does the General Office. Leaders may do the last four as well.
      emergency: starts and ends a headcount, and leads a table top exercise. It comes with being IC or 2IC of an emergency team, or with the admin role. */
  db.left = id => { const x = staff.get(id) ?? students.get(id); return !!x?.active_to && x.active_to < db.today; };
  db.formTeachers = c => [classes.get(c)?.ft1_id, classes.get(c)?.ft2_id].filter(id => id && staff.has(id) && !db.left(id));
  db.roleOf = id => {
    const s = staff.get(id), here = x => !db.left(x.staff_id), team = s ? T.staff.filter(x => x.ip_id === id && here(x)) : [], head = team.some(x => x.staff_id !== id), form = s ? db.formClass(id) : undefined, leader = s?.type === 'leader', office = s?.type === 'office', duties = list(s?.duties ?? ''), hod = /\bHOD\b|^head of department/i.test(s?.post ?? ''), principal = leader && /^principal$/i.test((s.post ?? '').trim()), master = principal || duties.includes('master');
    const job = (s?.post ?? '').replace(/^N\.?A\.?$/i, ''), words = [job && !/^teacher$/i.test(job) ? job : leader ? 'School Leader' : s?.type === 'office' ? 'General Office' : '', form && `Form Teacher of ${form}`, head && `IP Head${s.department ? `, ${s.department}` : ''}`, master && 'Master Admin', !master && duties.includes('data') && 'Data Admin', !master && duties.includes('exam') && 'Exam Admin', !master && duties.includes('relief') && 'Relief Admin', !master && duties.includes('gate') && 'Movement Admin', !master && duties.includes('emergency') && 'Emergency Admin'].filter(Boolean);
    return { person: !!s, leader, office, head, hod, form, principal, master, data: leader || office || master || duties.includes('data'), exam: leader || master || duties.includes('exam'), relief: leader || master || hod || duties.includes('relief'), move: leader || office || master || duties.includes('gate'), emergency: leader || master || duties.includes('emergency') || !!s && db.rolesOf(id).some(r => r.kind === 'emergency' && ['IC', '2IC'].includes(r.role)), reports: s ? T.staff.filter(x => x.ro_id === id && here(x)).length : 0, words: words.length ? words : s ? [s.type === 'relief' ? 'Relief Teacher' : s.type === 'support' ? 'Support Staff' : 'Teacher'] : [] };
  };
  /** What a person does besides teaching: committees, CCA, emergency team, school events, programmes. */
  const roles = by(T.roles, 'staff_id'); db.rolesOf = id => roles.get(id) ?? [];
  const RANK = ['IC', '2IC', '3IC', 'Member'];
  /** Every team of one kind, or of all: { kind, team, area, people: [{ staff_id, role, area }] }, those in charge first. */
  db.teams = kind => { const m = new Map(); for (const r of T.roles) if ((!kind || r.kind === kind) && staff.has(r.staff_id) && !db.left(r.staff_id)) { const k = r.kind + '|' + r.team; if (!m.has(k)) m.set(k, { kind: r.kind, team: r.team, area: r.kind === 'emergency' ? r.area : '', people: [] }); m.get(k).people.push({ staff_id: r.staff_id, role: r.role, area: r.kind === 'emergency' ? '' : r.area }); } for (const x of m.values()) x.people.sort((a, b) => RANK.indexOf(a.role) - RANK.indexOf(b.role) || staff.get(a.staff_id).name.localeCompare(staff.get(b.staff_id).name)); return [...m.values()].sort((a, b) => a.team.localeCompare(b.team)); };
  /** Late counts and reasons: the office, leaders, and the student's own form teachers. */
  db.mayRead = (viewer, c) => ['office', 'leader'].includes(staff.get(viewer)?.type) || list(staff.get(viewer)?.duties ?? '').some(x => x === 'gate' || x === 'master') || [classes.get(c)?.ft1_id, classes.get(c)?.ft2_id].includes(viewer);

  /* Search */
  const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const near = (a, b) => { // one letter wrong, missing, extra or swapped
    if (Math.abs(a.length - b.length) > 1 || a === b) return a === b; let i = 0; while (a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  };
  const score = (name, words, loose) => {
    const w = flat(name).split(' '), left = [...w]; let total = 0;
    for (const q of words) {
      const i = left.findIndex(x => x === q), j = i >= 0 ? i : left.findIndex(x => x.startsWith(q)), k = j >= 0 ? j : loose && q.length > 3 ? left.findIndex(x => near(q, x) || near(q, x.slice(0, q.length))) : -1;
      if (k < 0) return 0; total += i >= 0 ? 3 : j >= 0 ? 2 : 1; left.splice(k, 1);
    }
    return total + (w[0].startsWith(words[0]) ? .5 : 0);
  };
  /** A name in any order, a class (2A1, Sec 2A1), a class and index (2A1 5), or a student code. */
  db.search = (text, d) => {
    const q = flat(text).replace(/\b(?:sec|s) ?(?=[1-5] ?[ab] ?\d?\b)/, '').replace(/\b([1-5]) ?([ab]) ?(\d)\b/, '$1$2$3'), words = q.split(' ').filter(Boolean), found = { departments: [], classes: [], staff: [], students: [], close: false };
    if (!q) return found;
    const people = T.students.filter(present('students', d)), adults = T.staff.filter(present('staff', d)), c = q.match(/^([1-5][ab]\d?)(?: (?:no |index )?(\d{1,2}))?$/);
    if (c) {
      const cls = c[1].toUpperCase();
      if (c[2]) found.students = people.filter(s => s.class_id === cls && +s.index_no === +c[2]); else found.classes = T.classes.filter(x => x.class_id.startsWith(cls)).map(x => x.class_id);
      return found;
    }
    if (/^[1-5]$/.test(q)) { found.classes = T.classes.filter(x => x.class_id[0] === q).map(x => x.class_id); return found; }
    const inClass = words.find(w => /^[1-5][ab]\d$/.test(w)), rest = words.filter(w => w !== inClass);
    const go = loose => {
      const rank = (rows, name) => rows.map(r => [score(name(r), rest, loose), r]).filter(x => x[0]).sort((a, b) => b[0] - a[0] || name(a[1]).localeCompare(name(b[1]))).map(x => x[1]);
      found.students = rank(people.filter(s => !inClass || s.class_id === inClass.toUpperCase()), s => db.nameOf(s.student_id)); if (!inClass) found.staff = rank(adults, s => s.name);
    };
    const code = people.find(s => s.student_id.toLowerCase() === q); if (code) { found.students = [code]; return found; }
    if (q.length > 2) found.departments = db.departments(d).filter(x => words.every(w => flat(x).split(' ').some(p => p.startsWith(w) || w === 'maths' && p === 'mathematics')));
    go(false); if (!found.departments.length && !found.students.length && !found.staff.length) { go(true); found.close = true; }
    return found;
  };
  return db;
}
