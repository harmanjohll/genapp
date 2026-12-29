/* The rules of the Admin Portal, with no screens and no storage: tables in, answers out.
   The page, the checker and, later, Spaceship all follow these same rules.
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
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], dayOf = d => DAYS[new Date(d).getUTCDay()], monday = d => addDays(d, -((new Date(d).getUTCDay() + 6) % 7));

const by = (rows, k) => rows.reduce((m, r) => (m.get(r[k])?.push(r) ?? m.set(r[k], [r]), m), new Map()), one = (rows, k) => new Map(rows.map(r => [r[k], r]));
const list = v => v ? v.split(';') : [], inUse = d => r => (!r.active_from || r.active_from <= d) && (!r.active_to || d <= r.active_to);
const sorted = rows => rows.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

/** Tables by name, each a list of rows. Those not there yet are treated as empty. */
export function open(tables) {
  const T = new Proxy(tables, { get: (o, k) => o[k] ?? [] }), names = one(T.student_names, 'student_id'), cache = new Map();
  const groups = one(T.groups, 'group_id'), staff = one(T.staff, 'staff_id'), students = one(T.students, 'student_id'), classes = one(T.classes, 'class_id'), subjects = one(T.subjects, 'subject_code');
  const memberOf = by(T.group_members, 'student_id'), roll = by(T.group_members, 'group_id'), takes = by(T.student_subjects, 'student_id');
  const db = { T, groups, staff, students, classes, subjects, memberOf, roll, takes, nameOf: id => names.get(id)?.name || id };

  /* What kind of day it is, and what is on */
  db.day = d => {
    const week = T.weeks.find(w => w.week_start === monday(d)), events = T.events.filter(e => e.start_date <= d && d <= (e.end_date || e.start_date));
    const timetable = T.timetables.find(x => x.valid_from <= d && (!x.valid_to || d <= x.valid_to))?.timetable_id, dow = dayOf(d), off = events.find(e => ['ph', 'holiday'].includes(e.effect));
    const why = off ? off.title : dow === 'Sat' || dow === 'Sun' ? 'Weekend' : !week ? 'Outside the school terms' : !timetable ? 'No timetable for this date' : '';
    return { date: d, dow, term: week?.term, week_no: week?.week_no, week: week?.week, timetable, events, school: !why, why, home: events.find(e => e.effect === 'hbl'), changed: events.filter(e => ['closed', 'swap'].includes(e.effect)) };
  };
  /* Every lesson on a date */
  db.lessons = d => {
    if (cache.has(d)) return cache.get(d);
    const i = db.day(d), rows = i.school ? T.lessons.filter(l => l.timetable_id === i.timetable && l.week === i.week && l.day === i.dow) : [], x = { rows, staff: by(rows, 'staff_id'), group: by(rows.filter(l => l.group_id), 'group_id'), school: [...by(rows.filter(l => l.kind === 'school'), 'title').values()].map(v => v[0]) };
    cache.set(d, x); return x;
  };

  /* Names for things */
  const subject = c => subjects.get(c)?.name ?? c;
  /** 'SP;SC' is Science (Physics, Chemistry); 'SS;GE' is Humanities (Social Studies, Geography). */
  db.subject = codes => {
    const n = list(codes).map(subject); if (n.length < 2) return n[0] ?? '';
    const sci = n.map(x => x.match(/^Science \((.+)\)$/)?.[1]); return sci.every(Boolean) ? `Science (${sci.join(', ')})` : codes.startsWith('SS;') ? `Humanities (${n.join(', ')})` : n.join(' or ');
  };
  /** '4A;4B;5A' is Sec 4 TGA, 4 TGB and 5 TGA. A whole class goes by its own name. */
  db.sitting = g => g.class_id || 'Sec ' + list(g.cohorts).map(c => `${c[0]} TG${c[1]}`).join(', ').replace(/, ([^,]+)$/, ' and $1');

  /* The subject combination says what a student takes. The group list says with whom. Until there is a group list, name every group it could be. */
  // A subject on its own (Geography) goes to its own group; as part of a combined subject (Humanities with Geography) it goes to the shared block, where the cohort has one.
  const alone = new Set(), block = new Set();
  for (const g of T.groups) for (const c of list(g.cohorts)) for (const x of list(g.subjects)) (g.subjects.includes(';') ? block : alone).add(c + x);
  const fits = (entry, g, c) => { const want = list(entry), has = list(g.subjects); return want.some(x => has.includes(x) && (want.length === 1 ? has.length === 1 || !alone.has(c + x) : has.length > 1 || !block.has(c + x))); };
  const level = (g, lv) => !g.g_level || !lv || list(g.g_level).includes(lv);
  const placed = new Map();
  db.groupsOf = (id, d) => {
    const s = students.get(id), k = id + d; if (placed.has(k)) return placed.get(k);
    const known = (memberOf.get(id) ?? []).filter(inUse(d)).map(m => groups.get(m.group_id)).filter(Boolean), mine = (takes.get(id) ?? []).filter(inUse(d)), cohort = s.class_id.slice(0, 2);
    const entry = g => mine.find(t => fits(t.subjects, g, cohort)) ?? mine.find(t => list(t.subjects).some(c => list(g.subjects).includes(c)));
    const out = known.map(g => ({ g, takes: entry(g), sure: true }));
    for (const t of mine) if (!known.some(g => fits(t.subjects, g, cohort))) {
      const could = T.groups.filter(g => (g.class_id ? g.class_id === s.class_id : list(g.cohorts).includes(cohort)) && fits(t.subjects, g, cohort) && level(g, t.g_level));
      // certain only when no other group in the whole timetable would do
      for (const g of could) out.push({ g, takes: t, sure: could.filter(x => x.subjects === g.subjects).length === 1 });
    }
    placed.set(k, out); return out;
  };

  /* One person's day, in order. A row: start, end, title, level, staff, groups, sure */
  const same = (a, b) => a.start === b.start && a.end === b.end && a.title === b.title;
  db.studentDay = (id, d) => {
    const L = db.lessons(d), rows = [];
    for (const { g, takes: t, sure } of db.groupsOf(id, d)) for (const l of L.group.get(g.group_id) ?? []) {
      const part = t ? list(t.subjects).filter(c => list(g.subjects).includes(c)) : list(g.subjects), row = { kind: 'lesson', start: l.start, end: l.end, title: db.subject(part.join(';')), level: t?.g_level || '', staff: [l.staff_id], groups: [g.group_id], room: l.room_id, sure };
      const had = rows.find(r => same(r, row)); if (!had) rows.push(row); else { if (!had.staff.includes(l.staff_id)) had.staff.push(l.staff_id); if (!had.groups.includes(g.group_id)) had.groups.push(g.group_id); }
    }
    for (const l of L.school) rows.push({ kind: 'school', start: l.start, end: l.end, title: l.title, level: '', staff: [], groups: [], sure: true });
    return sorted(rows.filter(r => r.sure || !rows.some(x => x !== r && x.sure && x.start < r.end && r.start < x.end)));
  };
  db.staffDay = (id, d) => sorted((db.lessons(d).staff.get(id) ?? []).map(l => { const g = groups.get(l.group_id); return { kind: l.kind, start: l.start, end: l.end, title: g ? db.subject(g.subjects) : l.title, level: g?.g_level ?? '', sitting: g ? db.sitting(g) : '', groups: g ? [g.group_id] : [], room: l.room_id, sure: true }; }));

  /** now and next, from a day's rows. state: off, before, lesson, gap, after */
  db.at = (rows, d, t) => {
    const day = db.day(d); if (!day.school) return { state: 'off', why: day.why, now: [] };
    const now = rows.filter(r => r.start <= t && t < r.end), next = rows.find(r => r.start > t);
    const from = rows.reduce((m, r) => r.end <= t && r.end > m ? r.end : m, '');
    return { state: now.length ? 'lesson' : !rows.length ? 'none' : t < rows[0].start ? 'before' : next ? 'gap' : 'after', now, next, from, last: rows.reduce((m, r) => r.end > m ? r.end : m, ''), home: day.home, changed: day.changed };
  };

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
    return out ? { ...x, state: out.left_at && out.left_at <= t ? 'left' : 'leaving', move: out } : x;
  };
  db.whereStaff = (id, d, t) => db.at(db.staffDay(id, d), d, t);

  db.classList = (c, d) => T.students.filter(s => s.class_id === c && inUse(d)(s)).sort((a, b) => a.index_no - b.index_no || a.student_id.localeCompare(b.student_id));
  db.formClass = id => T.classes.find(c => c.ft1_id === id || c.ft2_id === id)?.class_id;
  /** Late counts and reasons: the office, leaders, and the student's own form teachers. */
  db.mayRead = (viewer, c) => ['office', 'leader'].includes(staff.get(viewer)?.type) || [classes.get(c)?.ft1_id, classes.get(c)?.ft2_id].includes(viewer);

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
    const q = flat(text).replace(/\b(?:sec|s) ?(?=[1-5] ?[ab] ?\d?\b)/, '').replace(/\b([1-5]) ?([ab]) ?(\d)\b/, '$1$2$3'), words = q.split(' ').filter(Boolean), found = { classes: [], staff: [], students: [], close: false };
    if (!q) return found;
    const people = T.students.filter(inUse(d)), adults = T.staff.filter(inUse(d)), c = q.match(/^([1-5][ab]\d?)(?: (?:no |index )?(\d{1,2}))?$/);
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
    go(false); if (!found.students.length && !found.staff.length) { go(true); found.close = true; }
    return found;
  };
  return db;
}
