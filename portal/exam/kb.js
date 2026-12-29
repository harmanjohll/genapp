/* Exam Admin reads and writes the shared tables here. It has no timetable, calendar, student list or staff list of its own.
     the calendar      weeks, events                  when lessons are   timetables, lessons, groups
     who takes what    students, student_subjects     who may do what    staff (db.roleOf)
     the bookings      assessments, assessment_sittings, assessment_papers      its rules   settings
   Other pages ask this file too: Calendar, My Day, and the page of a student or a class show the same bookings. */
import { addDays, world, setsFrom, typicalSets, fixedOrals, subjectName, DEFAULTS, COHORTS, LEVELS } from './rules.js';

const list = v => (v ? v.split(';') : []), DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
/* A subject code of the shared tables, as Exam Admin counts subjects. Any Mother Tongue is one subject; so are the parts of Combined Science and of Combined Humanities */
const ONE = { EL: 'EL', CL: 'MT', ML: 'MT', TL: 'MT', HC: 'HMT', HM: 'HMT', HT: 'HMT', HI: 'MT', PU: 'MT', BU: 'MT', TH: 'MT', JP: 'MT', AB: 'MT', FR: 'MT', MT: 'MT', HMT: 'HMT', MA: 'MA', AM: 'AM', ST: 'SCI', SC: 'SCI', SP: 'SCI', SB: 'SCI', PC: 'CHEM', PP: 'PHY', PB: 'BIO', GE: 'GEO', HE: 'HIST', LI: 'LIT', PG: 'GEO', HU: 'HU', SS: 'HUM', AR: 'ART', DT: 'DT', NF: 'NFS', PO: 'POA', CB: 'CP', CA: 'CP' };
/** The subject, or nothing when it is not assessed this way, such as PE. */
export const subjectOf = (codes, cohort) => { const c = list(codes); return c.includes('SS') ? cohort >= 3 ? 'HUM' : undefined : ['AR', 'DT', 'FC', 'MU'].includes(c[0]) && cohort < 3 ? undefined : c.some(x => ['SC', 'SP', 'SB'].includes(x)) ? 'SCI' : ONE[c[0]]; };

export function calendar(T) {
  const starts = Map.groupBy ? Map.groupBy(T.weeks, w => w.term) : T.weeks.reduce((m, w) => m.set(w.term, [...(m.get(w.term) ?? []), w]), new Map());
  return {
    // a term is from its first school day to its last Friday; the days that are not school days are events of their own
    terms: [...starts].map(([t, w]) => ({ id: +t, start: w[0].week_start, end: addDays(w.at(-1).week_start, 4) })).sort((a, b) => a.id - b.id),
    // a date for staff only counts here when it changes the lessons, such as a special timetable. A meeting does not
    events: T.events.filter(e => (e.audience !== 'staff' || !['info', ''].includes(e.effect)) && !e.department).map(e => ({ id: e.event_id, d: e.start_date, ...(e.end_date && { e: e.end_date }), t: e.title, ...(e.levels && { lv: list(e.levels).map(Number) }), fx: e.effect || 'info', ...(e.effect === 'oral' && { s: ONE[list(e.subjects)[0]], ...(e.g_level && { lvl: list(e.g_level) }) }) })),
  };
}

/** When each subject is taught to each Teaching Group, as blocks of periods. Which teacher does not matter here. */
export function timetable(T, d) {
  const now = T.timetables.find(t => t.valid_from <= d && (!t.valid_to || d <= t.valid_to)) ?? T.timetables.find(t => t.valid_from > d) ?? T.timetables.at(-1), groups = new Map(T.groups.map(g => [g.group_id, g])), all = T.lessons.filter(l => l.timetable_id === now?.timetable_id), rows = all.filter(l => l.kind === 'lesson' && groups.has(l.group_id));
  const marks = [...new Set(all.flatMap(l => [l.start, l.end]))].sort(), times = marks.slice(1).map((e, i) => [marks[i], e]), from = new Map(times.map((t, i) => [t[0], i])), to = new Map(times.map((t, i) => [t[1], i])), blocks = {};
  const put = (s, tg, key, b, lv) => { const all = (blocks[s] ??= {})[tg] ??= new Map(), k = [b.d, b.a, b.b, b.part].join(), had = all.get(k); if (!had) all.set(k, { ...b, ...(lv && { lv: new Set(lv) }) }); else if (lv && had.lv) lv.forEach(x => had.lv.add(x)); };
  for (const l of rows) {
    const g = groups.get(l.group_id), codes = list(g.subjects), lv = list(g.g_level), b = { d: DAY.indexOf(l.day) + (l.week === 'Even' ? 5 : 0), a: from.get(l.start), b: to.get(l.end) };
    for (const tg of list(g.cohorts)) {
      const c = +tg[0], s = subjectOf(g.subjects, c), hum = codes.some(x => ['SS', 'GE', 'HE'].includes(x)); if (codes.some(x => x === 'PC') && c >= 3) put('CHEM', tg, 0, b);
      if (c >= 3 && (codes.includes('SS') || codes.join() === 'GE,HE' || codes.join() === 'HE' || codes.join() === 'GE' && lv.length)) put('HUM', tg, 0, { ...b, part: codes.includes('SS') ? 'Social Studies' : 'Geography or History' }, c < 5 && lv.length ? lv : null);
      else if (s === 'SCI' && c >= 3) put('SCI', tg, 0, { ...b, part: codes.includes('SC') ? 'Chemistry' : 'Physics or Biology' });
      else if (s && s !== 'CHEM') put(s, tg, 0, b, (hum || ['LI', 'HU'].includes(codes[0])) && c < 3 && lv.length || s === 'NFS' && lv.length ? lv : null);
    }
  }
  // where one level has a class of its own, the shared class is for the other level
  for (const m of Object.values(blocks.NFS ?? {})) if ([...m.values()].some(b => b.lv)) for (const b of m.values()) b.lv ??= new Set(['G3']);
  return { id: now?.timetable_id ?? '', times, blocks: Object.fromEntries(Object.entries(blocks).map(([s, x]) => [s, Object.fromEntries(Object.entries(x).sort(([p], [q]) => p.localeCompare(q)).map(([tg, m]) => [tg, [...m.values()].map(b => ({ ...b, ...(b.lv && { lv: [...b.lv].sort() }) })).sort((p, q) => p.d - q.d || p.a - q.a)]))])) };
}

/** Who takes what: one entry for each student in school on this date. */
export function candidates(db, d) {
  const out = [], opens = db.T.students.reduce((m, r) => r.active_from < m ? r.active_from : m, '9999'), on = opens < '9999' && d < opens ? opens : d;
  for (const x of db.T.students) {
    if (x.active_from > on || x.active_to && x.active_to < on) continue; const c = +x.class_id[0], s = {};
    for (const t of db.takesOn(x.student_id, d)) { const k = subjectOf(t.subjects, c); if (k) s[k] = t.g_level || s[k] || null; }
    if (Object.keys(s).length) out.push({ c, tg: x.class_id[1], cls: x.class_id, id: x.index_no, student: x.student_id, s });
  }
  return out;
}

/* Settings: one row for each value that differs from the usual, such as exam.capDay */
export function settingsOf(T) {
  const S = structuredClone(DEFAULTS); S.effects = {}; S.swaps = {};
  // which day a swap follows comes with the date. An exam admin can still say otherwise
  for (const e of T.events) if (e.effect === 'swap' && e.follows) { const [w, d] = e.follows.split(' '); S.swaps[e.start_date] = DAY.indexOf(d) + (w === 'Even' ? 5 : 0); }
  for (const { key, value } of T.settings) {
    const [app, a, b, c] = key.split('.'); if (app !== 'exam') continue;
    if (a === 'effect') S.effects[b] = value; else if (a === 'swap') { if (value !== '') S.swaps[b] = +value; } else if (a === 'beside') S.beside = value; else if (a === 'windows') S.windows[b][c] = +value; else if (a === 'limit') S.limit[b] = +value; else if (typeof S[a] === 'number') S[a] = +value;
  }
  return S;
}

/* Bookings: rows in the tables, one object for the rules */
const levels = l => (l?.length ? l.join(';') : '');
export function bookingsOf(T, times) {
  const from = new Map(times.map((t, i) => [t[0], i])), to = new Map(times.map((t, i) => [t[1], i])), by = rows => rows.reduce((m, r) => m.set(r.assessment_id, [...(m.get(r.assessment_id) ?? []), r]), new Map()), sit = by(T.assessment_sittings), pap = by(T.assessment_papers);
  return T.assessments.map(a => ({
    id: a.assessment_id, c: +a.cohort, s: a.subject, term: +a.term, type: a.kind, part: a.part || null, title: a.title, state: a.state, ...(a.state === 'draft' && { draft: true }), ...(a.reason && a.state === 'booked' && { ex: a.reason }), reason: a.reason, reply: a.reply, by: a.booked_by, at: a.booked_at,
    det: { ...(a.weight && { weight: a.weight }), ...Object.fromEntries((pap.get(a.assessment_id) ?? []).map(p => [p.g_level, { dur: p.minutes, marks: p.marks, topics: p.topics }])) },
    sittings: (sit.get(a.assessment_id) ?? []).map(x => ({ tg: x.tg || null, lv: x.levels ? list(x.levels) : null, date: x.date, ...(x.end_date && { end: x.end_date }), ...(from.has(x.start) && to.has(x.end) && { a: from.get(x.start), b: to.get(x.end) }) })),
  }));
}
/** One booking as changes to the three tables. */
export const rowsOf = (b, times) => [
  { table: 'assessments', put: [{ assessment_id: b.id, cohort: String(b.c), subject: b.s, term: String(b.term), kind: b.type, part: b.part ?? '', title: b.title ?? '', weight: String(b.det?.weight ?? ''), state: b.state, reason: b.ex ?? b.reason ?? '', reply: b.reply ?? '', booked_by: b.by ?? '', booked_at: b.at ?? '' }] },
  { table: 'assessment_sittings', where: { assessment_id: b.id }, put: b.sittings.map((x, i) => ({ assessment_id: b.id, sitting_no: String(i + 1), tg: x.tg ?? '', levels: levels(x.lv), date: x.date, end_date: x.end ?? '', start: x.a == null ? '' : times[x.a][0], end: x.b == null ? '' : times[x.b][1] })) },
  { table: 'assessment_papers', where: { assessment_id: b.id }, put: LEVELS.filter(l => b.det?.[l] && Object.values(b.det[l]).some(Boolean)).map(l => ({ assessment_id: b.id, g_level: l, minutes: String(b.det[l].dur ?? ''), marks: String(b.det[l].marks ?? ''), topics: b.det[l].topics ?? '' })) },
];

/** Everything the rules need, from the shared tables as they are on this date. */
export function load(db, d) {
  const T = db.T, tt = timetable(T, d), W = world(tt, calendar(T), settingsOf(T)), rows = bookingsOf(T, tt.times), people = candidates(db, d), known = setsFrom(people), has = new Set(known.map(x => x.c));
  const bookings = rows.filter(b => b.state === 'booked' || b.state === 'draft');
  return { W, people, bookings, asked: rows.filter(b => b.state === 'asked' || b.state === 'declined'), sets: [...known, ...typicalSets(W).filter(x => !has.has(x.c))], bare: COHORTS.filter(c => !has.has(c)), all: [...fixedOrals(W), ...bookings] };
}

/* For the other pages: what is booked, in words. Drafts are left out, because nobody has agreed to them yet */
const add = (t, m) => { const n = +t.slice(0, 2) * 60 + +t.slice(3) + m; return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; };
export function papers(T) {
  const about = new Map(T.assessments.filter(a => a.state === 'booked').map(a => [a.assessment_id, a])), long = new Map(); for (const p of T.assessment_papers) long.set(p.assessment_id, Math.max(long.get(p.assessment_id) ?? 0, +p.minutes || 0));
  return T.assessment_sittings.filter(x => about.has(x.assessment_id)).map(x => {
    const a = about.get(x.assessment_id), n = long.get(a.assessment_id), over = n && x.start && add(x.start, n) < x.end ? add(x.start, n) : x.end, what = a.kind === 'oral' ? 'oral' : a.kind === 'task' ? 'performance task' : `WA${a.term}`;
    return { assessment_id: a.assessment_id, cohort: +a.cohort, subject: a.subject, tg: x.tg, levels: x.levels, start_date: x.date, end_date: x.end_date, start: x.start, end: over, kind: a.kind, title: `Sec ${a.cohort}${x.tg ? ` TG ${x.tg}` : ''} ${subjectName(a.subject, +a.cohort)} ${what}`, short: `${subjectName(a.subject, +a.cohort)} ${what}` };
  }).sort((a, b) => a.start_date.localeCompare(b.start_date) || a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}
/** Which of them one student sits. */
export const satBy = (db, id, d, all = papers(db.T)) => { const c = db.students.get(id)?.class_id ?? '', s = {}; for (const t of db.takesOn(id, d)) { const k = subjectOf(t.subjects, +c[0]); if (k) s[k] = t.g_level || s[k] || ''; } return all.filter(p => p.cohort === +c[0] && (!p.tg || p.tg === c[1]) && p.subject in s && (!p.levels || !s[p.subject] || list(p.levels).includes(s[p.subject]))); };
/** Which of them happen in one teacher's own lessons. */
export const heldBy = (db, id, all = papers(db.T)) => all.filter(p => p.start && db.staffDay(id, p.start_date).some(r => r.start < p.end && p.start < r.end && r.groups.some(g => { const x = db.groups.get(g); return list(x.cohorts).some(c => +c[0] === p.cohort && (!p.tg || c[1] === p.tg)) && (subjectOf(x.subjects, p.cohort) === p.subject || p.subject === 'CHEM' && list(x.subjects).includes('PC')) && (!p.levels || !x.g_level || list(p.levels).some(l => list(x.g_level).includes(l))); })));
/** Who leads each subject: the IP Head whose teachers have the most lessons in it. A person in no list of IP Heads leads nothing. */
export function leads(db) {
  const heads = new Set(db.T.staff.map(s => s.ip_id).filter(Boolean)), n = new Map(), one = (s, id, k = 1) => { if (s && id) { const m = n.get(s) ?? n.set(s, new Map()).get(s); m.set(id, (m.get(id) ?? 0) + k); } }, head = s => s?.ip_id || (heads.has(s?.staff_id) ? s.staff_id : '');
  for (const l of db.T.lessons) { const g = db.groups.get(l.group_id), id = head(db.staff.get(l.staff_id)); if (g && id) for (const s of new Set(list(g.cohorts).flatMap(c => [subjectOf(g.subjects, +c[0]), list(g.subjects).includes('PC') && +c[0] > 2 && 'CHEM']))) one(s, id); }
  for (const s of db.T.staff) for (const c of list(s.subjects)) for (const y of [1, 3]) one(subjectOf(c, y), head(s), .001); // before there is a timetable, the subjects in the staff list
  return new Map([...n].map(([s, m]) => [s, [...m].reduce((a, b) => b[1] > a[1] ? b : a)[0]]));
}
