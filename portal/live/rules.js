/* The day as it happens: relief, late coming and early leaving, and headcounts.
   A page does not send rows. It says what a person wants done, and act() works out the rows from what is true at that moment.
   The page runs it to say what is wrong before it asks. The server's desk runs it again, on its own tables, because only the desk can be trusted. */
import { addDays, mins } from '../engine.js';
import { date as isDate, kinds } from '../rules.js';
import { TABLES, exercise } from './exercise.js';
import { TABLES as PLANS, plan } from './plan.js';

/** The tables these actions write. On a server they may have a store of their own, so that a busy morning never touches the loaded lists. */
export const LIVE = ['staff_absences', 'relief', 'movements', 'headcounts', 'headcount_classes', 'headcount_rooms', 'headcount_people', ...TABLES, ...PLANS];

const list = v => v ? v.split(';') : [], clean = v => String(v ?? '').replace(/\s+/g, ' ').trim(), NRIC = /\b[STFGM]\d{7}[A-Z]\b/i, over = (a, b) => a.start < b.end && b.start < a.end;
class No extends Error { constructor(why, status) { super(why); this.status = status; } }
const no = (why, status = 400) => { throw new No(why, status); };
const words = (v, most = 500) => { const x = clean(v); if (x.length > most) no('That is too long.'); if (NRIC.test(x)) no('Please leave out NRIC numbers. The app does not keep them.'); return x; };

/* ---------- Relief ---------- */
/** Who is away on a date, and when: staff_id to a list of { start, end, absence or activity }. */
export function awayOn(db, d) {
  const out = new Map(), put = (id, x) => out.set(id, [...(out.get(id) ?? []), x]);
  for (const id of new Set(db.T.staff_absences.map(a => a.staff_id))) for (const a of db.awayOf(id, d)) put(id, a);
  for (const id of new Set(db.T.activity_staff.map(a => a.staff_id))) for (const a of db.eventsOf('staff', id, d)) put(id, a);
  return out;
}
const rowOf = (db, d, start, id) => db.T.relief.find(r => r.date === d && r.start === start && r.staff_id === id);
/** Every lesson on a date whose teacher is away. state: open, chosen (not told yet), told, none */
export function needs(db, d) {
  if (!db.day(d).school) return []; const out = [], trips = new Map(), trip = id => { if (!trips.has(id)) trips.set(id, db.activity(id)); return trips.get(id); };
  for (const [id, spans] of awayOn(db, d)) for (const r of db.staffDay(id, d)) {
    const away = r.kind === 'lesson' && spans.find(s => over(r, s)); if (!away) continue;
    const row = rowOf(db, d, r.start, id), on = row && row.status !== 'off' ? row : undefined, empty = !!away.activity && trip(away.activity.activity_id).cover.some(c => c.date === d && c.staff_id === id && c.start === r.start && c.known && !c.left); // the whole class is on the same trip
    out.push({ date: d, start: r.start, end: r.end, staff_id: id, group_id: r.groups[0], title: r.title, level: r.level, sitting: r.sitting, away, row, empty, by: on?.relief_staff_id ?? '', note: on?.note ?? '', state: on?.relief_staff_id ? on.status === 'told' ? 'told' : 'chosen' : on?.status === 'none' || empty ? 'none' : 'open' });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || a.staff_id.localeCompare(b.staff_id));
}
const given = (r, but) => r.relief_staff_id && ['open', 'told'].includes(r.status) && !(but && r.date === but.date && r.start === but.start && r.staff_id === but.staff_id);
const FULL = 210; // six periods of 35 minutes: more than that is a full day already, as in CoCher
/** Who could take one lesson. The order: the same subject, then the same department, then the lightest: lessons that day and reliefs this term, counted together. A person with a full day comes last.
    rows: the relief rows to count, for when several lessons are being filled at once. */
export function choices(db, n, rows = db.T.relief) {
  const d = n.date, away = awayOn(db, d), term = db.term(d), want = list(db.groups.get(n.group_id)?.subjects), dept = db.staff.get(n.staff_id)?.department, tt = db.day(d).timetable;
  const teaches = new Map(); for (const l of db.T.lessons) if (l.timetable_id === tt && l.group_id && !teaches.get(l.staff_id)) teaches.set(l.staff_id, list(db.groups.get(l.group_id)?.subjects).some(s => want.includes(s)));
  const now = new Map(), done = new Map(); for (const r of rows) if (given(r, n)) { if (r.date === d) now.set(r.relief_staff_id, [...(now.get(r.relief_staff_id) ?? []), r]); if (r.date !== d && db.term(r.date) === term) done.set(r.relief_staff_id, (done.get(r.relief_staff_id) ?? 0) + 1); }
  const out = [];
  for (const s of db.T.staff) {
    const id = s.staff_id; if (id === n.staff_id || !['teacher', 'relief'].includes(s.type) || s.active_from > d || s.active_to && s.active_to < d || !teaches.has(id) && s.type !== 'relief') continue;
    const own = db.staffDay(id, d).filter(r => r.kind !== 'relief'), extra = now.get(id) ?? []; if ([...own, ...extra, ...(away.get(id) ?? [])].some(x => over(x, n))) continue;
    const all = [...own.filter(r => r.kind === 'lesson'), ...extra], long = all.reduce((m, r) => m + mins(r.end) - mins(r.start), 0), terms = (done.get(id) ?? 0) + extra.length;
    out.push({ id, name: s.name, subject: !!teaches.get(id), dept: !!dept && s.department === dept, lessons: all.length, term: terms, full: long > FULL, spare: s.type === 'relief' });
  }
  const tier = x => x.subject ? 0 : x.dept ? 1 : 2, light = x => x.lessons + x.term;
  return out.sort((a, b) => a.full - b.full || tier(a) - tier(b) || light(a) - light(b) || a.term - b.term || a.name.localeCompare(b.name));
}
/** The best person for each lesson that is still open. The lesson with the fewest people to choose from goes first. */
export function fill(db, d) {
  const picks = [], rows = [...db.T.relief]; let open = needs(db, d).filter(n => n.state === 'open').map(n => [choices(db, n).length, n]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  for (const n of open) { const best = choices(db, n, rows)[0]; if (!best) continue; picks.push([n, best.id]); rows.push({ date: d, start: n.start, end: n.end, staff_id: n.staff_id, relief_staff_id: best.id, status: 'open' }); }
  return picks;
}

/* ---------- Headcounts ---------- */
/** What a headcount can be for: its name, and how people are counted. A lockdown is counted by room, because the classes stay where they are. */
export const TYPES = { Fire: ['Fire', 'Classes go to the assembly area and are counted there'], Holding: ['External Holding Area', 'Count before the school moves out, then count again on arrival'], Lockdown: ['Lockdown', 'Everyone stays inside. Each teacher reports who is in the room'], Other: ['Others', 'Classes are counted wherever they are'] };
export const LEFT = 'Left early, confirmed'; // said by the gate, the office or an IC, for a student whose teacher marked them as left
const twelve = t => `${+t.slice(0, 2) % 12 || 12}.${t.slice(3)}${t < '12' ? 'am' : 'pm'}`;
/** The headcount that is running now, if there is one. One that nobody ended stops counting the next day. */
export const running = (db, d) => db.T.headcounts.find(h => !h.ended_at && h.started_at.slice(0, 10) === d);
/** Where a headcount stands. Classes, with who is expected and who is not there, and the staff. left: may have left early, and nobody has confirmed it. open: nobody has said anything yet.
    In a lockdown a student is safe once a teacher has them in a room, whatever was said before. */
export function board(db, h) {
  const d = h.started_at.slice(0, 10), rows = new Map(db.T.headcount_people.filter(r => r.headcount_id === h.headcount_id).map(r => [r.person_id, r])), counts = new Map(db.T.headcount_classes.filter(r => r.headcount_id === h.headcount_id).map(r => [r.class_id, r]));
  const lock = h.type === 'Lockdown', rooms = lock ? db.T.headcount_rooms.filter(r => r.headcount_id === h.headcount_id) : [], inside = new Set(rooms.flatMap(r => list(r.students)));
  const classes = [...db.classes.keys()].sort().map(class_id => {
    const all = db.classList(class_id, d).map(s => s.student_id), of = id => inside.has(id) ? 'Here' : rows.get(id)?.state, is = st => all.filter(id => of(id) === st), out = is('Out'), missing = is('Missing'), absent = is('Absent'), left = is('Left'), count = counts.get(class_id);
    const rest = all.length - out.length - missing.length - absent.length - left.length, here = lock ? is('Here').length : count ? rest : 0; return { class_id, expected: all.filter(id => !out.includes(id)), out, missing, absent, left, count, here, open: lock ? all.filter(id => !of(id)) : count ? [] : all.filter(id => !['Out', 'Missing', 'Absent', 'Left'].includes(of(id))) };
  }).filter(c => c.expected.length || c.out.length), total = k => classes.reduce((n, c) => n + c[k].length, 0), named = k => classes.flatMap(c => c[k].map(id => ({ id, class_id: c.class_id, row: rows.get(id) })));
  const people = db.T.staff.filter(s => s.active_from <= d && !(s.active_to && s.active_to < d)).map(s => s.staff_id), state = id => rows.get(id)?.state;
  return { classes, counted: classes.filter(c => c.count).length, expected: classes.reduce((n, c) => n + c.expected.length, 0), here: classes.reduce((n, c) => n + c.here, 0), absent: total('absent'), out: total('out'), open: total('open'), roll: total('expected') + total('out'), missing: named('missing'), left: named('left'), lock, rooms, staff: { here: people.filter(id => state(id) === 'Here'), out: people.filter(id => state(id) === 'Out'), waiting: people.filter(id => !['Here', 'Out'].includes(state(id))) } };
}
/** In a lockdown: who was teaching when it began, and who else has reported. A room: { staff_id, title, place, row } */
export function roomsOf(db, h) {
  const d = h.started_at.slice(0, 10), t = h.started_at.slice(11), rows = new Map(db.T.headcount_rooms.filter(r => r.headcount_id === h.headcount_id).map(r => [r.staff_id, r])), off = new Set(db.T.headcount_people.filter(r => r.headcount_id === h.headcount_id && r.state === 'Out').map(r => r.person_id));
  const due = db.T.staff.filter(s => !db.left(s.staff_id) && !off.has(s.staff_id)).flatMap(s => { const now = db.staffDay(s.staff_id, d).find(r => ['lesson', 'relief'].includes(r.kind) && !r.cover && r.start <= t && t < r.end); return now || rows.has(s.staff_id) ? [{ staff_id: s.staff_id, title: now ? [now.title, now.sitting].filter(Boolean).join(', ') : '', place: now?.room ?? '', row: rows.get(s.staff_id) }] : []; });
  return due.sort((a, b) => !!a.row - !!b.row || db.staff.get(a.staff_id).name.localeCompare(db.staff.get(b.staff_id).name));
}
/** Who should be with this teacher when the lockdown began. sure: from the group list. maybe: students whose subjects fit this group and another one. */
export function withTeacher(db, h, staff_id) {
  const d = h.started_at.slice(0, 10), t = h.started_at.slice(11), sure = [], maybe = [], now = db.staffDay(staff_id, d).find(r => ['lesson', 'relief'].includes(r.kind) && !r.cover && r.start <= t && t < r.end); if (!now) return { sure, maybe };
  for (const s of db.T.students) if (!db.left(s.student_id) && db.classes.has(s.class_id)) for (const r of db.studentDay(s.student_id, d)) if (r.start <= t && t < r.end && r.staff.includes(staff_id)) { (r.sure && r.staff.length === 1 ? sure : maybe).push(s.student_id); break; }
  const by = id => { const s = db.students.get(id); return `${s.class_id} ${String(s.index_no).padStart(2, '0')}`; }, order = (a, b) => by(a).localeCompare(by(b)); return { sure: sure.sort(order), maybe: maybe.sort(order) };
}

/* ---------- What a person may do ---------- */
const DO = {
  'away.add'(c, q) {
    const { db, me, role, today } = c, id = q.staff_id || me, s = db.staff.get(id); if (!s || db.left(id)) no('Please choose who is away.'); if (id !== me && !role.relief) no('You can mark only yourself as away. Relief Admins, HODs and leaders can do it for others.', 403);
    const from = clean(q.start_date), to = clean(q.end_date) || from, start = clean(q.start), end = clean(q.end); if (!isDate(from) || !isDate(to)) no('Please give the first day.'); if (to < from) no('The last day is before the first day.'); if (to < today) no('That day is over.'); if (to > addDays(from, 200)) no('That is more than 200 days. Please check the dates.');
    if (!!start !== !!end) no('Please give both times, or leave both empty for the whole day.'); if (start && (!kinds.time(start) || !kinds.time(end) || end <= start)) no('The time it ends must be after the time it starts.'); if (start && from !== to) no('Times are for one day only. For more than one day, leave them empty.');
    const hours = { start: start || '00:00', end: end || '23:59' }, same = db.T.staff_absences.find(a => a.staff_id === id && !a.cancelled_by && a.start_date <= to && from <= a.end_date && over(hours, { start: a.start || '00:00', end: a.end || '23:59' })); if (same) no(`${id === me ? 'You are' : `${s.name} is`} already marked as away then.`, 409);
    // lessons this person was going to take for somebody else need another person
    const lost = db.T.relief.filter(r => r.relief_staff_id === id && ['open', 'told'].includes(r.status) && r.date >= from && r.date <= to && r.date >= today && over(r, hours)), row = { absence_id: `${id}.${from}.${start || 'day'}.${c.stamp.slice(5)}`, staff_id: id, start_date: from, end_date: to, start, end, entered_by: me, entered_at: c.stamp, cancelled_by: '' };
    return { ops: [{ table: 'staff_absences', put: [row] }, ...(lost.length ? [{ table: 'relief', put: lost.map(r => ({ ...r, relief_staff_id: '', status: 'open', set_by: me, set_at: c.stamp })) }] : [])], log: [['add', 'staff_absences', id, '', `${from}${to > from ? ` to ${to}` : ''}${start ? `, ${start} to ${end}` : ''}`]], lost: lost.length };
  },
  'away.end'(c, q) {
    const { db, me, role, today } = c, a = db.T.staff_absences.find(x => x.absence_id === q.absence_id && !x.cancelled_by); if (!a) no('This is no longer in the list.', 409); if (a.staff_id !== me && !role.relief) no('You can change only your own days away.', 403);
    const still = db.T.staff_absences.filter(x => x !== a && x.staff_id === a.staff_id && !x.cancelled_by), kept = r => still.some(x => x.start_date <= r.date && r.date <= x.end_date && over(r, { start: x.start || '00:00', end: x.end || '23:59' })), rows = db.T.relief.filter(r => r.staff_id === a.staff_id && r.status !== 'off' && r.date >= a.start_date && r.date <= a.end_date && r.date >= today && over(r, { start: a.start || '00:00', end: a.end || '23:59' }) && !kept(r));
    return { ops: [{ table: 'staff_absences', put: [{ ...a, cancelled_by: me }] }, ...(rows.length ? [{ table: 'relief', put: rows.map(r => ({ ...r, stood_down_id: r.status === 'told' ? r.relief_staff_id : r.stood_down_id, relief_staff_id: '', status: 'off', set_by: me, set_at: c.stamp })) }] : [])], log: [['cancel', 'staff_absences', a.staff_id, a.start_date, 'Not away after all']] };
  },
  'relief.set'(c, q) {
    const n = need(c, q), was = n.by, id = q.relief_staff_id || ''; if ((q.was ?? was) !== was) no(was ? `${c.db.staff.get(was)?.name} was chosen for this lesson a moment ago. Look at it again.` : 'Somebody changed this lesson a moment ago. Look at it again.', 409);
    if (id && !choices(c.db, n).some(x => x.id === id)) no(`${c.db.staff.get(id)?.name ?? 'This person'} is not free then.`, 409); const told = n.state === 'told' && was !== id ? was : n.row?.stood_down_id ?? '';
    return { ops: [{ table: 'relief', put: [line(c, n, { relief_staff_id: id, status: q.none ? 'none' : 'open', stood_down_id: told === id ? '' : told })] }], log: n.state === 'told' ? [['change', 'relief', `${n.date} ${n.start} ${n.staff_id}`, was, id || (q.none ? 'no relief needed' : 'open again')]] : [] };
  },
  'relief.fill'(c, q) {
    arranges(c); day(c, q.date); const picks = fill(c.db, q.date); if (!picks.length) no('Nobody is free for the lessons that are left. Please look at them one by one.', 409);
    return { ops: [{ table: 'relief', put: picks.map(([n, id]) => line(c, n, { relief_staff_id: id, status: 'open', stood_down_id: n.row?.stood_down_id === id ? '' : n.row?.stood_down_id ?? '' })) }], filled: picks.length };
  },
  'relief.tell'(c, q) {
    arranges(c); day(c, q.date); const all = needs(c.db, q.date).filter(n => n.state === 'chosen' && (!q.who || n.by === q.who)); if (!all.length) no('Everybody has been told already.', 409);
    return { ops: [{ table: 'relief', put: all.map(n => line(c, n, { status: 'told' })) }], told: new Set(all.map(n => n.by)).size };
  },
  'relief.note'(c, q) { const n = need(c, q, true); return { ops: [{ table: 'relief', put: [line(c, n, { note: words(q.note) })] }] }; },

  'move.late'(c, q) {
    const s = arrives(c, q), had = c.db.moves(c.today, 'LateArrival').find(m => m.student_id === s.student_id); if (had) no(`${c.db.nameOf(s.student_id)} is already recorded as late today, at ${had.time}.`, 409);
    if (!kinds.time(String(q.time ?? '')) || q.time > c.time) no('Please check the time. It cannot be later than now.'); return { ops: [{ table: 'movements', put: [move(c, s, q, 'LateArrival')] }] };
  },
  'move.early'(c, q) {
    const s = arrives(c, q), had = c.db.moves(c.today, 'EarlyLeave').find(m => m.student_id === s.student_id); if (had) no(`${c.db.nameOf(s.student_id)} is already recorded as leaving early today, at ${had.time}.`, 409);
    if (!kinds.time(String(q.time ?? ''))) no('Please give the time.'); if (!c.db.staff.has(q.approved_by) || c.db.left(q.approved_by)) no('Please choose who approved it.'); return { ops: [{ table: 'movements', put: [move(c, s, q, 'EarlyLeave')] }] };
  },
  // during a headcount, a student who is seen out is no longer expected
  'move.out'(c, q) { records(c); const m = moved(c, q.movement_id); if (m.type !== 'EarlyLeave' || m.left_at) no('This student has already been seen out.', 409); const h = running(c.db, c.today), r = h && c.db.T.headcount_people.find(x => x.headcount_id === h.headcount_id && x.person_id === m.student_id); return { ops: [{ table: 'movements', put: [{ ...m, left_at: c.time }] }, ...(h && !['Out', 'Here'].includes(r?.state) ? [{ table: 'headcount_people', put: [{ headcount_id: h.headcount_id, person_id: m.student_id, class_id: m.class_id, state: 'Out', note: `Left at ${twelve(c.time)}`, set_by: c.me, set_at: c.stamp }] }] : [])] }; },
  'move.cancel'(c, q) { records(c); const m = moved(c, q.movement_id); return { ops: [{ table: 'movements', put: [{ ...m, cancelled_by: c.me }] }], log: [['cancel', 'movements', m.movement_id, `${m.type} ${m.time}`, 'A mistake']] }; },
  'move.told'(c, q) { records(c); const ids = new Set(Array.isArray(q.ids) ? q.ids : []), rows = c.db.moves(c.today).filter(m => ids.has(m.movement_id)); if (!rows.length) no('There is nothing to tell.'); return { ops: [{ table: 'movements', put: rows.map(m => ({ ...m, told_at: c.stamp })) }] }; },

  /* after: the headcount that is running, when the school is counted again. What is known by then is kept */
  'head.start'(c, q) {
    if (!c.role.emergency) no('Leaders, Emergency Admins and the ICs of the emergency teams start a headcount.', 403); if (!['Drill', 'Real'].includes(q.kind)) no('Please say whether it is a drill.'); if (q.type && !Object.hasOwn(TYPES, q.type)) no('Please say what kind of emergency it is.'); const { db, today, time } = c, on = running(db, today); if (on && q.after !== on.headcount_id) no('A headcount is already running.', 409); if (!on && q.after) no('This headcount has ended.', 409); if (!db.T.students.length) no('There is no student list yet.');
    let headcount_id = `H${c.stamp}`; for (let i = 2; db.T.headcounts.some(h => h.headcount_id === headcount_id); i++) headcount_id = `H${c.stamp}.${i}`; const row = (person_id, class_id, state, note) => ({ headcount_id, person_id, class_id, state, note, set_by: c.me, set_at: c.stamp }), rows = new Map(), add = (id, state, note) => { if (!rows.has(id) && db.students.has(id) && !db.left(id)) rows.set(id, row(id, db.students.get(id).class_id, state, note)); };
    // who left early. Seen out at the gate: not expected. Due to leave by now, but nobody saw them go: they may have left, so somebody has to say
    for (const m of db.moves(today, 'EarlyLeave')) if (m.left_at && m.left_at <= time) add(m.student_id, 'Out', `Left at ${twelve(m.left_at)}`); else if (!m.left_at && m.time <= time) add(m.student_id, 'Left', `Due to leave at ${twelve(m.time)}. Not seen out at the gate`);
    for (const a of db.T.activity_students) { const e = db.eventsOf('student', a.student_id, today).find(e => e.start <= time && time < e.end); if (e && !e.activity.in_school) add(a.student_id, 'Out', `At ${e.activity.title}`); } /* at an event in school they are counted with their class */ for (const a of db.T.student_absences) if (a.date === today) add(a.student_id, 'Out', 'Absent today');
    if (on) { const was = new Map(db.T.headcount_people.filter(r => r.headcount_id === on.headcount_id).map(r => [r.person_id, r])); for (const k of board(db, on).classes) for (const [state, ids] of [['Out', k.out], ['Missing', k.missing], ['Absent', k.absent], ['Left', k.left]]) for (const id of ids) { rows.delete(id); add(id, state, was.get(id).note); } }
    const staff = [...awayOn(db, today)].filter(([, spans]) => spans.some(s => s.start <= time && time < s.end && !s.activity?.in_school)).map(([id]) => row(id, '', 'Out', '')), put = [...rows.values(), ...staff];
    return { ops: [{ table: 'headcounts', put: [...(on ? [{ ...on, ended_by: c.me, ended_at: c.stamp }] : []), { headcount_id, kind: q.kind, type: q.type ?? '', started_by: c.me, started_at: c.stamp, ended_by: '', ended_at: '' }] }, ...(put.length ? [{ table: 'headcount_people', put }] : [])], log: [...(on ? [['change', 'headcounts', on.headcount_id, 'running', 'counted again']] : []), ['add', 'headcounts', headcount_id, '', [q.kind, TYPES[q.type]?.[0]].filter(Boolean).join(', ')]] };
  },
  /* missing, absent, left: who is not there. here: somebody who was not expected, and is */
  'head.count'(c, q) {
    const h = live(c, q), b = board(c.db, h).classes.find(x => x.class_id === q.class_id); if (h.type === 'Lockdown') no('In a lockdown each teacher reports a room.', 409); if (!b) no('This class is not in the list.'); const { missing, absent, left, here, all } = marks(q, b.expected); if (here.some(id => !b.out.includes(id) || all.includes(id))) no(UNFIT, 409);
    const set = { headcount_id: h.headcount_id, class_id: b.class_id, set_by: c.me, set_at: c.stamp }, put = [...told(c, set, { missing, absent, left }), ...[...here, ...[...b.missing, ...b.absent, ...b.left].filter(id => !all.includes(id))].map(person_id => ({ ...set, person_id, state: 'Here', note: '' }))];
    return { ops: [{ table: 'headcount_classes', put: [{ headcount_id: h.headcount_id, class_id: b.class_id, counted_by: c.me, counted_at: c.stamp }] }, ...(put.length ? [{ table: 'headcount_people', put }] : [])] };
  },
  /* A lockdown: one teacher says where they are and who is with them. An IC can write it down for a teacher who calls */
  'head.room'(c, q) {
    const h = live(c, q), id = q.staff_id || c.me; if (h.type !== 'Lockdown') no('This is only for a lockdown. Please count your class.', 409); if (id !== c.me && !c.role.emergency) no('You can report only your own room.', 403); if (!c.db.staff.has(id)) no('This person is not in the staff list.');
    const is = x => c.db.students.has(x) && !c.db.left(x), students = [...new Set(Array.isArray(q.students) ? q.students : [])], { missing, absent, left, all } = marks(q, null, is); if (!students.every(is) || students.some(x => all.includes(x))) no(UNFIT, 409); const others = clean(q.others) || '0'; if (!/^\d{1,3}$/.test(others)) no('Please give a number for the other people.');
    const place = words(q.place, 100), set = { headcount_id: h.headcount_id, set_by: c.me, set_at: c.stamp }, put = told(c, set, { missing, absent, left }).map(r => ({ ...r, class_id: c.db.students.get(r.person_id).class_id, ...(r.state === 'Missing' && !r.note && { note: `Not with ${c.db.staff.get(id).name}` }) }));
    return { ops: [{ table: 'headcount_rooms', put: [{ headcount_id: h.headcount_id, staff_id: id, place, students: students.join(';'), others, set_by: c.me, set_at: c.stamp }] }, { table: 'headcount_people', put: [...put, { ...set, person_id: id, class_id: '', state: 'Here', note: '' }] }] };
  },
  'head.found'(c, q) { const h = live(c, q), s = c.db.students.get(q.person_id), b = board(c.db, h), k = s && b.classes.find(x => x.class_id === s.class_id); if (!k || !(k.missing.includes(q.person_id) || b.lock && [...k.open, ...k.left].includes(q.person_id))) no('This student is no longer marked as missing.', 409); return { ops: [{ table: 'headcount_people', put: [{ headcount_id: h.headcount_id, person_id: q.person_id, class_id: s.class_id, state: 'Here', note: '', set_by: c.me, set_at: c.stamp }] }] }; },
  /* Somebody who may have left early. The gate, the office or an IC says whether they did. If nobody saw them go, they are missing.
     An early leave record that was still open is closed with it, at the time it gave. Without a record, the Late and Early page asks the office for one */
  'head.left'(c, q) {
    if (!c.role.emergency && !c.role.move) no('The General Office, Movement Admins and the emergency ICs confirm this.', 403); const h = live(c, q), r = c.db.T.headcount_people.find(x => x.headcount_id === h.headcount_id && x.person_id === q.person_id); if (r?.state !== 'Left') no('This student is no longer marked as may have left.', 409); const m = q.gone && c.db.moves(c.today, 'EarlyLeave').find(m => m.student_id === q.person_id && !m.left_at);
    return { ops: [...(m ? [{ table: 'movements', put: [{ ...m, left_at: m.time }] }] : []), { table: 'headcount_people', put: [{ ...r, state: q.gone ? 'Out' : 'Missing', note: q.gone ? LEFT : 'Nobody saw this student leave', set_by: c.me, set_at: c.stamp }] }], log: [['change', 'headcount_people', `${h.headcount_id} ${r.person_id}`, 'May have left early', q.gone ? 'Left early' : 'Missing']] };
  },
  'head.safe'(c, q) { const h = live(c, q), id = q.staff_id || c.me; if (id !== c.me && !c.role.emergency) no('You can mark only yourself.', 403); if (!c.db.staff.has(id)) no('This person is not in the staff list.'); return { ops: [{ table: 'headcount_people', put: [{ headcount_id: h.headcount_id, person_id: id, class_id: '', state: 'Here', note: '', set_by: c.me, set_at: c.stamp }] }] }; },
  'head.end'(c, q) { if (!c.role.emergency) no('Leaders, Emergency Admins and the ICs of the emergency teams end a headcount.', 403); const h = live(c, q); return { ops: [{ table: 'headcounts', put: [{ ...h, ended_by: c.me, ended_at: c.stamp }] }], log: [['change', 'headcounts', h.headcount_id, 'running', 'ended']] }; },
  ...exercise({ no, words, clean }), ...plan({ no, words, clean }),
};
const UNFIT = 'This count does not fit the class list. Please open the class again.';
function marks(q, among, is = id => among.includes(id)) { const of = k => [...new Set(Array.isArray(q[k]) ? q[k] : [])], x = { missing: of('missing'), absent: of('absent'), left: of('left'), here: of('here') }, all = [...x.missing, ...x.absent, ...x.left]; if (new Set(all).size !== all.length || !all.every(is)) no(UNFIT, 409); return { ...x, all }; }
/* SCMobile may still say absent for a student who came late. The gate knows better, so such a student is missing until somebody finds them */
function told(c, set, { missing, absent, left }) {
  const came = new Map(c.db.moves(c.today, 'LateArrival').map(m => [m.student_id, m.time])), had = new Map(c.db.T.headcount_people.filter(r => r.headcount_id === set.headcount_id).map(r => [r.person_id, r])), row = (person_id, state, note = '') => ({ ...set, person_id, state, note });
  return [...missing.map(id => row(id, 'Missing', had.get(id)?.state === 'Missing' ? had.get(id).note : '')), ...absent.map(id => came.has(id) ? row(id, 'Missing', `Marked absent, but came late at ${twelve(came.get(id))}`) : row(id, 'Absent')), ...left.map(id => row(id, 'Left', had.get(id)?.state === 'Left' ? had.get(id).note : 'No early leave record'))];
}
const arranges = c => { if (!c.role.relief) no('HODs, Relief Admins and leaders arrange relief.', 403); }, records = c => { if (!c.role.move) no('The General Office, Movement Admins and leaders record this.', 403); };
const day = (c, d) => { if (!isDate(String(d ?? ''))) no('Please give the date.'); if (d < c.today) no('That day is over.'); };
/* The lesson as it stands now. mine: its own teacher may do this too */
function need(c, q, mine) { if (!(mine && q.staff_id === c.me)) arranges(c); day(c, q.date); return needs(c.db, q.date).find(n => n.start === q.start && n.staff_id === q.staff_id) ?? no('This lesson does not need relief any more.', 409); }
const line = (c, n, more) => ({ date: n.date, start: n.start, end: n.end, staff_id: n.staff_id, group_id: n.group_id, relief_staff_id: n.by, stood_down_id: n.row?.stood_down_id ?? '', note: n.note, status: { told: 'told', none: 'none' }[n.state] ?? 'open', ...more, set_by: c.me, set_at: c.stamp });
function arrives(c, q) {
  records(c); const s = c.db.students.get(q.student_id); if (!s || c.db.left(q.student_id)) no('Please choose the student.'); if (!c.db.day(c.today).school) no('There is no school today.');
  const may = k => c.db.T.choices.filter(x => x.list === k && x.active === 'yes').map(x => x.value); if (!may('centre').includes(q.centre)) no('Please choose where.'); if (!may('reason').includes(q.reason)) no('Please choose a reason.'); if (q.reason === 'Others' && !clean(q.other_reason)) no('Please say what the reason is.'); return s;
}
const move = (c, s, q, type) => { const all = new Set(c.db.T.movements.map(m => m.movement_id)); let id = `${type[0]}${c.today}.${s.student_id}`; for (let i = 2; all.has(id); i++) id = `${type[0]}${c.today}.${s.student_id}.${i}`; return { movement_id: id, student_id: s.student_id, class_id: s.class_id, type, date: c.today, time: q.time, centre: q.centre, reason: q.reason, other_reason: q.reason === 'Others' ? words(q.other_reason, 200) : '', approved_by: type === 'EarlyLeave' ? q.approved_by : '', left_at: '', told_at: '', recorded_by: c.me, recorded_at: c.stamp, cancelled_by: '' }; };
const moved = (c, id) => c.db.moves(c.today).find(m => m.movement_id === id) ?? no('This record is no longer there.', 409);
const live = (c, q) => { const h = running(c.db, c.today); return h && h.headcount_id === q.headcount_id ? h : no('This headcount has ended.', 409); };

/* ---------- One step back ---------- */
const keyOf = (S, t, r) => Object.fromEntries(S[t].key.map(k => [k, r[k]])), rowAt = (T, S, t, r) => T[t].find(x => S[t].key.every(k => x[k] === r[k]));
export const BACK = 10; // minutes in which a person may undo what they just did. A headcount is never undone: it is ended, or a class is counted again
export const undoable = name => /^(away|relief|move|event)\./.test(name);
const fit = (r, where) => Object.entries(where).every(([k, v]) => r[k] === v);
/** The version of an event only goes up, also when a change is taken back. So nobody saves on top of a page that is out of date */
export const later = (T, ops) => ops.map(o => o.table !== 'activities' ? o : { ...o, put: o.put.map(a => ({ ...a, rev: String(Math.max(+a.rev || 0, +T.activities.find(x => x.activity_id === a.activity_id)?.rev || 0) + 1) })) });
/** What puts the tables back as they were before these ops. A row that was new goes away again. */
export const reverse = (T, ops, S) => ops.flatMap(({ table, put, where }) => where ? [{ table, where, put: T[table].filter(r => fit(r, where)) }] : put.map(r => { const o = rowAt(T, S, table, r); return o ? { table, put: [o] } : { table, where: keyOf(S, table, r), put: [] }; }));
/** Are the rows still as this step left them? If somebody changed one since, undoing would take away their change too. */
export const stands = (T, ops, S) => ops.every(({ table, put, where }) => (!where || T[table].filter(r => fit(r, where)).length === put.length) && put.every(r => { const o = rowAt(T, S, table, r); return o && S[table].columns.every(({ name }) => (o[name] ?? '') === (r[name] ?? '')); }));
export const CHANGED = 'Somebody changed this since, so it cannot be undone. Please correct it by hand.';

/** One action. Answers { ops, log } or { why, status }. me and role come from the sign in, stamp is the time now (2027-01-12T10:05). */
export function act(name, q, { db, me, role, stamp }) {
  try {
    if (!Object.hasOwn(DO, name) || !q || typeof q !== 'object') no('This was not understood.'); if (!me) no('Your sign in is not in the staff list.', 403);
    const x = DO[name]({ db, me, role, stamp, today: stamp.slice(0, 10), time: stamp.slice(11) }, q); return { ...x, log: (x.log ?? []).map(([action, table, record, before, after]) => ({ action, table, record, before, after })) };
  } catch (e) { if (e instanceof No) return { why: e.message, status: e.status }; throw e; }
}
