/* The desk: the one place that decides who may read and who may change what. It runs on the server, never in the page.
   The page asks; the desk works out the person's role again from the staff list, every time, and hands over only what that person may have.

     const desk = makeDesk({ S, store, day, seed, owners, test });
     const { status, body } = await desk(email, request);        email comes from the sign in, never from the page

   S       the "tables" part of data/structure.json
   store   where the tables are kept: version(), load(), save(), hold(), held(). See memory.js for what each one does
   day     a second store of the same kind, for what happens during the day: relief, late coming, headcounts. Many people write there at once,
           and it never touches the loaded lists. Without it, everything goes to the first store
   seed    the lists that are the same for everyone before anything is loaded: subjects, weeks, events, choices, links
   owners  emails that may load the first list, and may try the app as any made up person
   ai      { name, ask: async (system, text) => reply }: the server's own AI model, for questions the app cannot read by itself. It gets the question with the names taken out, and never any data. Without it the app says so
   test    true while the app is being tried. It has no effect once a real person is in the staff list */
import { open } from '../engine.js';
import { apply } from '../load.js';
import { fits } from '../rules.js';
import { checkPerson, onlyMaster } from '../people.js';
import { checkDate } from '../calendar.js';
import { saveRoster, classesOf, testClasses, asTest } from '../roster.js';
import { testLists } from '../testlists.js';
import { feed, WHAT } from '../feed.js';
import { load as exams, bookingsOf, leads } from '../exam/kb.js';
import { judge, place, day as schoolDay, samePaper } from '../exam/rules.js';
import { act, running, LIVE, BACK, CHANGED, LEFT, undoable, reverse, later, stands } from '../live/rules.js';
import { READ, masked } from '../live/exercise.js';
import { TABLES as PLANS, READ as PLANNED } from '../live/plan.js';
import { PROMPT } from '../ask.js';

/* Every table a signed in member of staff may read in full. A table that is in neither list is never sent */
const OPEN = new Set(['staff', 'roles', 'classes', 'students', 'student_names', 'subjects', 'student_subjects', 'groups', 'group_members', 'group_checks', 'timetables', 'lessons', 'rooms', 'weeks', 'events', 'choices', 'headcounts', 'headcount_classes', 'activities', 'activity_students', 'activity_staff', 'activity_tasks', 'activity_risks', 'templates', 'links', 'resources', 'brief_items', 'assessments', 'assessment_sittings', 'assessment_papers', 'settings']);
/* The rest, row by row. p is the person, with their role */
const SOME = {
  // who is missing or absent, and who is in which room: all staff while a headcount is running. Afterwards leaders and the ICs of the emergency teams. Who left early that day: those who record it, too
  headcount_people: (r, p, db) => p.role.emergency || running(db, p.today)?.headcount_id === r.headcount_id || p.role.move && (r.state === 'Left' || r.note === LEFT) && r.set_at.startsWith(p.today), headcount_rooms: (r, p, db) => p.role.emergency || running(db, p.today)?.headcount_id === r.headcount_id,
  ...READ, ...PLANNED, // the table top exercise, and what is typed for the tasks of an event
  movements: (r, p, db) => db.mayRead(p.id, r.class_id), student_absences: (r, p, db) => p.role.leader || p.role.office || db.formClass(p.id) !== undefined && db.students.get(r.student_id)?.class_id === db.formClass(p.id),
  // who is away: those who arrange relief, and the person. A lesson's relief: everyone, once the relief teacher is told. Before that, those who arrange it, and the teacher whose lesson it is
  staff_absences: (r, p) => p.role.relief || r.staff_id === p.id, relief: (r, p) => r.status === 'told' || p.role.relief || [r.staff_id, r.stood_down_id].includes(p.id),
  changes: (r, p) => p.role.leader || p.role.master || p.role.data && r.action === 'load', answers: (r, p) => p.role.data,
};
const START = ['subjects', 'weeks', 'events', 'choices', 'links'], BOOKING = ['assessments', 'assessment_sittings', 'assessment_papers'];
const SETTING = /^exam\.(capDay|capWeek|ceilDay|ceilWeek|beside|windows\.[123]\.[01]|limit\.[1-5]|effect\.[\w-]{1,20}|swap\.\d{4}-\d\d-\d\d)$/;

class No extends Error { constructor(status, why) { super(why); this.status = status; } }
const no = (why, status = 403) => { throw new No(status, why); }, clean = e => String(e ?? '').trim().toLowerCase(), mails = s => [s.email, ...(s.login_email ?? '').split(';')].map(clean).filter(Boolean);
/* Made up people have addresses at example.org, which nobody can own. One real address and the trying stops */
const madeUp = T => T.staff.length > 0 && T.staff.every(s => mails(s).length && mails(s).every(e => e.endsWith('@example.org')));
/* A load travels zipped. Unzipping stops when it grows past any list a school could have */
async function unzip(z) {
  if (typeof z !== 'string') no('This change could not be read.', 400); const out = [], most = 40e6; let n = 0;
  try { const r = new Blob([Uint8Array.from(atob(z), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')).getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > most) { await r.cancel(); break; } out.push(value); } if (n <= most) return JSON.parse(await new Blob(out).text()); } catch { no('This change could not be read.', 400); }
  no('This is too much at once.', 400);
}
/* Which events there are, and which version of each, in a few letters. A page reads the events again only when this is another one */
const marks = new WeakMap(), mark = rows => { if (!marks.has(rows)) { let h = 5381; for (const a of rows) for (const c of `${a.activity_id}.${a.rev ?? ''};`) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; marks.set(rows, `${rows.length}.${h.toString(36)}`); } return marks.get(rows); };
const DAY = [...LIVE, 'changes'], rest = n => new Promise(f => setTimeout(f, Math.random() * Math.min(400, 20 * (n + 1)))); // a short wait of chance length, so that people who save together do not keep meeting
const now = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' }).slice(0, 16).replace(' ', 'T');

export function makeDesk({ S, store, day, practice, reach, ai, seed = {}, owners = [], test = false, clock = now }) {
  const boss = new Set(owners.map(clean)), empty = () => Object.fromEntries(Object.keys(S).map(t => [t, START.includes(t) ? seed[t] ?? [] : []])), kept = [];
  /* The tables as they are now. Kept in memory until a version changes. When many people ask at the same moment, the lists are read once for all of them */
  const held = new Map(), reading = new Map();
  async function latest(s, name) {
    const v = await s.version(), had = held.get(name); if (had?.version === v) return had; const k = `${name} ${v}`;
    if (!reading.has(k)) reading.set(k, s.load().then(x => { const now = held.get(name); if (!now || now.version <= x.version) held.set(name, x); return x; }).finally(() => reading.delete(k))); return reading.get(k);
  }
  let filled = null; // the test lists of a practice: made once for each version of the lists
  /* room: the practice, for the people who joined it. It has a store of its own, so it never touches a real record */
  async function current(room) {
    const d = room ? practice : day, [x, y] = await Promise.all([latest(store, 'lists'), d ? latest(d, room ? 'practice' : 'day') : null]), had = kept[+!!room]; if (had?.x === x && had.y === y) return had;
    const T = x.version ? { ...empty(), ...Object.fromEntries(Object.keys(S).map(t => [t, x.tables[t] ?? []])) } : empty(), over = y ? DAY.filter(t => y.tables[t]?.length).map(t => ({ table: t, put: y.tables[t] })) : [], own = new Set((y?.tables.activities ?? []).map(a => a.activity_id));
    // an event that came with the lists, and was changed since, counts only as it is in the day's store
    let all = over.length ? apply(own.size ? { ...T, ...Object.fromEntries(PLANS.map(t => [t, T[t].filter(r => !own.has(r.activity_id))])) } : T, over, S) : T;
    let db = open(all); if (room && !(filled?.x === x && filled.date === room.date)) filled = { x, date: room.date, rows: testLists(db, room.date) }; const made = room ? filled.rows : []; if (made.length) { all = { ...all, group_members: [...all.group_members, ...made] }; db = open(all); } // only in a practice, and never saved
    return kept[+!!room] = { x, y, version: x.version, undo: x.undo ?? null, T: all, lists: T, db };
  }
  /** Who this is. as and at count only while the owner tries the app on made up people. */
  function whois(k, email, { as, at } = {}, room) {
    const mail = clean(email), owner = boss.has(mail), trial = test && madeUp(k.T), stamp = trial && owner && fits('date and time', String(at ?? '')) ? at : clock(), real = stamp, now = room ? `${room.date}T${stamp.slice(11)}` : stamp, today = now.slice(0, 10); let s;
    if (trial) { if (owner) s = k.T.staff.find(x => x.staff_id === as) ?? k.T.staff.find(x => x.type === 'leader' && !x.ro_id) ?? k.T.staff[0]; }
    else { const all = k.T.staff.filter(x => !(x.active_to && x.active_to < today) && mails(x).includes(mail)); if (all.length > 1) no('Two people in the staff list have this email address. Ask the General Office to correct it.'); s = all[0]; }
    k.db.today = today; const role = k.db.roleOf(s?.staff_id); if (owner && !trial && s) role.master = role.data = role.exam = role.relief = role.move = role.emergency = true; // the owner of the app can never be locked out
    return { mail, owner, trial, first: !k.T.staff.length && owner, id: s?.staff_id ?? '', role, stamp: now, real, today, room };
  }
  /* The owner may see the app as another member of staff finds it, to try what a teacher gets. as works on made up people only; this works on the real lists.
     It gives what that person may read, and of that only what the owner may read too. Nothing can be changed this way, except in a practice, where nothing is real. Every start of it is written down */
  function eyes(k, p, see) {
    if (see === undefined || p.trial || see === p.id) return p; const s = k.T.staff.find(x => x.staff_id === see && !(x.active_to && x.active_to < p.today)); if (!p.owner || !p.id || !s) no('You cannot see the app as this person any more.', 410);
    return { ...p, id: s.staff_id, role: k.db.roleOf(s.staff_id), owner: false, by: p };
  }
  const loads = p => p.first || !!p.id && p.role.data;
  const mins = (a, b) => (Date.parse(b + ':00Z') - Date.parse(a + ':00Z')) / 6e4, step = (k, p) => { const s = p.id && k.y?.undo?.steps?.[p.id]; return s && mins(s.at, p.real) >= 0 && mins(s.at, p.real) <= BACK ? s : null; };
  const opened = async () => (day && practice && (await latest(practice, 'practice')).undo?.open) || null;
  const state = (k, p, open) => ({ see: p.by ? { id: p.id } : p.owner && p.id && !p.trial ? { id: '' } : null, step: p.by && !p.room ? '' : step(k, p)?.act ?? '', practice: day && practice ? { date: open?.date ?? '', by: open?.by ?? '', in: !!p.room } : null, me: p.id, email: p.mail, test: p.trial, first: p.first, master: !!p.id && p.role.master, reach: !!reach && !!p.id && !!p.role.master, ai: ai && p.id ? ai.name : '', own: true, changed: false, kept: loads(p) && (!!k.undo || p.trial), undo: loads(p) ? k.undo?.what ?? '' : '', recorded: k.T.movements.length > 0, version: k.version, day: k.y?.version ?? k.version, plans: mark(k.T.activities), head: p.id ? running(k.db, p.today)?.headcount_id ?? '' : '' });

  /* The address a person signs in with goes to those who keep the list, and to that person. Others get the school address only */
  const staffFor = (rows, p) => p.role.data ? rows : rows.map(s => s.staff_id === p.id || !s.login_email ? s : { ...s, login_email: '' });
  function read(k, p, names) {
    if (!Array.isArray(names)) no('Nothing was asked for.', 400); const out = {};
    for (const t of new Set(names)) out[t] = p.first ? (START.includes(t) ? k.T[t] : []) : !p.id ? [] : t === 'staff' ? staffFor(k.T.staff, p) : OPEN.has(t) ? k.T[t] ?? [] : Object.hasOwn(SOME, t) ? (k.T[t] ?? []).filter(r => SOME[t](r, p, k.db) && (!p.by || SOME[t](r, p.by, k.db))).map(r => t !== 'exercise_steps' ? r : p.by ? masked(masked(r, p, k.db), p.by, k.db) : masked(r, p, k.db)) : [];
    return out;
  }

  /* A question for the AI. The page has taken the names out. The desk writes what the AI is asked to do, so that nobody can use it for anything else. The reply names one lookup, which the page checks again */
  const asked = new Map(), hour = () => Math.floor(Date.now() / 36e5);
  async function think(k, p, q) {
    if (!ai) no('No AI is connected here.', 400); if (!p.id) no('Only staff can ask.'); const text = typeof q.text === 'string' ? q.text.trim() : ''; if (!text || text.length > 300) no('Ask in one or two sentences.', 400);
    const n = asked.get(p.id), used = n?.[0] === hour() ? n[1] : 0; if (used >= 60) no('That is many questions in one hour. Please try again later.', 429); asked.set(p.id, [hour(), used + 1]);
    const date = /^\d{4}-\d\d-\d\d$/.test(q.date) && !isNaN(Date.parse(q.date)) ? q.date : p.today, time = /^([01]\d|2[0-3]):[0-5]\d$/.test(q.time) ? q.time : '08:00'; let r;
    try { r = await ai.ask(PROMPT(date, time, k.T.subjects.map(s => `${s.subject_code} ${s.name}`).join(', ')), text); } catch { no('The AI did not answer. Please try again.', 502); }
    return String(r ?? '').slice(0, 4000);
  }

  /* Changes come as a list of { table, put: rows, where }. Every row is checked against data/structure.json before anything else */
  function checked(ops, tables) {
    if (!Array.isArray(ops) || !ops.length || ops.length > 400) no('This change could not be read.', 400); let n = 0;
    return ops.map(o => {
      if (!o || !tables.includes(o.table) || !Array.isArray(o.put)) no('This change is not allowed here.'); const cols = new Map(S[o.table].columns.map(c => [c.name, c])), bad = w => no(`A row for ${o.table} is not right: ${w}.`, 400); if ((n += o.put.length) > 60000) no('This is too much at once.', 400);
      if (o.where !== undefined) { const w = Object.entries(o.where ?? {}); if (!w.length && !(['roles', 'events'].includes(o.table) && o.put.length) /* a staff list brings every role again, and a school calendar every date */ || w.some(([c, v]) => !cols.has(c) || typeof v !== 'string' || !v)) bad('its rows are not named'); }
      const put = o.put.map(r => { const row = {}; for (const [c, v] of Object.entries(r ?? {})) { if (!cols.has(c)) bad(`${String(c).slice(0, 40)} is not a column`); if (v === undefined) continue; /* a row saved before this column was there */ if (typeof v !== 'string' || v.length > 4000) bad(`${c} is not text`); if (v && !fits(cols.get(c).type, v)) bad(`${c} is not ${cols.get(c).type}`); row[c] = v; }
        for (const c of cols.values()) { row[c.name] ??= ''; if (c.need && !row[c.name] && o.table !== 'settings') bad(`${c.name} is empty`); } if (o.where && Object.entries(o.where).some(([c, v]) => row[c] !== v)) bad('it belongs somewhere else'); return row; });
      return { table: o.table, put, ...(o.where && { where: { ...o.where } }) };
    });
  }
  /* Every code must lead to a row that is there */
  function linked(ops, T) { for (const o of ops) for (const c of S[o.table].columns) if (c.link && !c.link.startsWith('choices:')) { const [t, key] = c.link.split('.'), ok = new Set(T[t].map(r => r[key])); if (ok.size) for (const r of o.put) if (r[c.name] && !r[c.name].split(';').every(v => ok.has(v))) no(`${o.table}: ${c.name} “${r[c.name]}” is not in the ${t} list. Nothing was saved.`, 400); } }
  /* Whoever changes the staff list must still be in it afterwards, and still keep it */
  const returns = (T, p) => { const me = T.staff.filter(s => mails(s).includes(p.mail) && !(s.active_to && s.active_to < p.today)); return me.length === 1 && (p.owner || open(T).roleOf(me[0].staff_id).data); };
  const log = (k, p, rows, C = 'C') => ({ table: 'changes', put: rows.map((r, i) => ({ change_id: C + String((C === 'C' ? k.lists : k.y.tables).changes?.length + i + 1 || i + 1).padStart(6, '0'), at: p.stamp, by: p.id, action: 'change', table: '', record: '', before: '', after: '', ...r })) });

  /* Exam Admin. The same rules as the page, run again on the bookings as they are at this moment */
  function book(k, p, ops) {
    if (ops.every(o => o.table === 'settings')) { if (!p.role.exam) no('Only an exam admin or a leader changes the rules.'); for (const o of ops) for (const r of o.put) { if (!SETTING.test(r.key) || !/^\w{0,20}$/.test(r.value)) no('This rule is not known.', 400); r.set_by = p.id; r.set_at = p.stamp; } return { ops, log: ops.flatMap(o => o.put.map(r => ({ table: 'settings', record: r.key, before: k.T.settings.find(x => x.key === r.key)?.value ?? '', after: r.value }))) }; }
    const ids = new Set(); for (const o of ops) { if (!BOOKING.includes(o.table) || (o.table === 'assessments') === !!o.where || o.where && Object.keys(o.where).join() !== 'assessment_id') no('This change is not allowed here.'); if (!o.where) o.put.forEach(r => ids.add(r.assessment_id)); } if (ops.some(o => o.where && !ids.has(o.where.assessment_id))) no('This change is not allowed here.');
    const S2 = apply(k.T, ops, S), was = exams(k.db, p.today), at = was.W.tt.times, old = new Map(bookingsOf(k.T, at).map(b => [b.id, b])), all = bookingsOf(S2, at), live = all.filter(b => ['booked', 'draft'].includes(b.state)), others = [...was.all.filter(b => b.fixed), ...live], lead = leads(k.db), run = p.role.exam, lines = [];
    const same = b => JSON.stringify((b?.sittings ?? []).map(x => [x.tg, x.lv, x.date, x.end, x.a, x.b])), said = b => b ? `${b.state} ${b.sittings.map(x => `${x.tg ?? ''} ${x.date}`.trim()).join(', ')}` : '';
    for (const id of ids) {
      const b = all.find(x => x.id === id), o = old.get(id), row = ops.flatMap(x => x.table === 'assessments' ? x.put : []).find(r => r.assessment_id === id);
      if (!run && !(p.role.head && lead.get(b.s) === p.id)) no('Only the IP Head of this subject or an exam admin can book it.'); if (o && (o.s !== b.s || o.c !== b.c)) no('A booking keeps its subject and its level.');
      if (o?.state === 'declined' && b.state === 'booked' && !run || b.state === 'declined' && !run) no('Only an exam admin or a leader decides an exception.');
      if (b.state !== 'cancelled' && b.state !== 'declined') {
        if (!b.sittings.length) no('A booking needs a date.', 400); const moved = o?.state !== 'booked' || same(o) !== same(b);
        for (const x of b.sittings) { const at = place(was.W, x.date); if (!at || at.term !== b.term) no('That date is not in this term.'); if (moved && was.W.noSchool(x.date)) no('There is no school that day.'); if (b.type !== 'task' && (x.a == null || x.b == null || x.b < x.a)) no('That is not a lesson.', 400); if (moved && b.type === 'written' && !schoolDay(was.W, x.date, b.c).open) no('That day is closed for assessments.'); }
        if (b.state !== 'asked' && live.some(x => x.id !== id && samePaper(x, b))) no('This assessment is already booked. Someone may have booked it a moment ago.', 409);
        if (moved && b.type !== 'task') {
          const j = judge(was.W, was.sets, others, b); if (j.ceiling) no('Some students would pass the most that is ever allowed, so this cannot be booked.', 409);
          if (b.state !== 'asked' && j.verdict === 'blocked' && !(run && row.reason)) no(run ? 'Too many students would go over. Give a reason to allow it.' : 'Too many students would go over. Someone may have booked a moment ago. Choose another slot, or ask the exam admin.', 409);
          if (b.state === 'booked' && j.exempt && !row.reason) no('Please give a reason.', 400);
        }
        if (b.state === 'asked' && !row.reason) no('Please give a reason.', 400);
      }
      row.booked_by = run && k.db.staff.has(row.booked_by) ? row.booked_by : o?.by && o.by === row.booked_by ? o.by : p.id; row.booked_at = p.stamp;
      lines.push({ action: b.state === 'cancelled' ? 'cancel' : o ? 'change' : 'add', table: 'assessments', record: id, before: said(o), after: said(b) });
    }
    return { ops, log: lines };
  }

  /* One person: added, changed, marked as left, or given an admin role. The rules are in people.js, which the page uses too */
  function one(k, p, q) {
    if (!p.id) no('Your sign in is not in the staff list.'); const ops = checked(q.ops, ['staff', 'students', 'student_names', 'student_subjects', 'classes', 'events']), x = ops[0].table === 'events' ? { tables: apply(k.T, ops, S), ...checkDate(k.T, ops, { role: p.role, was: q.was }) } : checkPerson(k.T, ops, S, { role: p.role, today: p.today, trial: p.trial, was: q.was }); if (x.why) no(x.why, x.status);
    linked(ops, x.tables); if (!p.trial && !returns(x.tables, p)) no('After this change you could not come back in. Ask another Master Admin to make it.', 409);
    return { ops, log: x.log, undo: ops.some(o => k.undo?.tables[o.table]) ? null : k.undo };
  }

  /* The list of one teaching group, checked by its teacher. The rules are in roster.js, which the page uses too */
  function group(k, p, q) { const x = saveRoster(k.db, q, { me: p.id, role: p.role, today: p.today, stamp: p.stamp }); if (x.why) no(x.why, x.status); const ops = checked(x.ops, ['group_members', 'group_checks']); linked(ops, apply(k.T, ops, S)); return { ops, log: x.log, undo: ops.some(o => k.undo?.tables[o.table]) ? null : k.undo }; }

  /* School Data. What one person loads, everyone uses */
  function take(k, p, all, what) {
    if (!loads(p)) no('Only leaders, the General Office and Data Admins load lists.'); const free = p.trial || p.first || p.role.leader || p.role.exam, may = Object.keys(S).filter(t => t !== 'changes' && (free || ![...BOOKING, 'settings', ...LIVE, 'student_absences'].includes(t)));
    const ops = checked(all.filter(o => o?.table !== 'changes'), may), T = apply(k.T, ops, S); linked(ops, T);
    // a date may say that parents see it only when it is one of the dates that came from Beatty for Parents
    const told = new Set([...seed.events ?? [], ...k.T.events].filter(e => e.audience === 'everyone').map(e => `${e.start_date} ${e.title}`)), leak = told.size && ops.filter(o => o.table === 'events').flatMap(o => o.put).find(e => e.audience === 'everyone' && !told.has(`${e.start_date} ${e.title}`)); if (leak) no(`“${leak.title}” is marked as seen by parents, but it is not on Beatty for Parents. Nothing was saved.`, 400);
    const over = p.first ? '' : onlyMaster(k.T.staff, T.staff, p.role); if (over) no(`${over} Nothing was saved.`);
    const trial = test && madeUp(T); if (madeUp(k.T) && !madeUp(T)) no('The made up people are still here. Clear them first, then load the real lists.', 409);
    if (!trial && !returns(T, p)) no(`After this load you could not come back in, because ${p.mail} would not be a leader, General Office staff or a Data Admin in the list. Add it to the staff file, then load again. Nothing was saved.`, 409);
    const by = p.id || T.staff.find(s => mails(s).includes(p.mail))?.staff_id || '', lines = all.filter(o => o?.table === 'changes').flatMap(o => o.put ?? []).filter(r => r?.action === 'load' && Object.hasOwn(S, r.table)).slice(0, 50).map(r => ({ action: 'load', table: r.table, record: String(r.record ?? '').slice(0, 200), after: String(r.after ?? '').slice(0, 400), by }));
    for (const o of ops) if (o.table === 'answers') for (const r of o.put) { r.answered_by = by; r.answered_at = p.stamp; }
    const touched = [...new Set(ops.map(o => o.table))]; return { ops, log: lines.length ? lines : [{ action: 'load', table: touched[0], record: 'Lists', after: touched.join(', '), by }], undo: { what: String(what ?? '').slice(0, 200), tables: Object.fromEntries(touched.map(t => [t, k.T[t]])) } };
  }

  /* The first change to an event that came with the lists takes all of it along into the day's store */
  function adopt(k, ops) {
    if (!k.y) return []; const ids = new Set(ops.filter(o => PLANS.includes(o.table)).flatMap(o => [...o.put, ...(o.where ? [o.where] : [])]).map(r => r.activity_id)), here = new Set((k.y.tables.activities ?? []).map(a => a.activity_id)), take = r => ids.has(r.activity_id) && !here.has(r.activity_id);
    return ids.size ? PLANS.map(table => ({ table, put: k.lists[table].filter(take) })).filter(o => o.put.length) : [];
  }
  /* Relief, late coming, headcounts and events. The page says what is wanted. The rows are worked out here, from the tables as they are at this moment */
  function live(k, p, q) {
    if (q.act === 'undo') {
      if (!p.id) no('Your sign in is not in the staff list.'); const s = step(k, p); if (!s) no(`There is nothing to undo. Only your last change can be undone, within ${BACK} minutes.`, 409); if (!stands(k.T, s.ops, S)) no(CHANGED, 409);
      return { ops: later(k.T, s.back), log: [{ action: 'cancel', table: s.ops[0].table, record: s.act, after: 'Undone' }], day: true, step: null };
    }
    if (p.room && /^ttx\./.test(String(q.act))) no('A table top exercise keeps its own record. Leave the practice first.', 409);
    const x = act(String(q.act), q.with, { db: k.db, me: p.id, role: p.role, stamp: p.stamp }); if (x.why) no(x.why, x.status);
    const ops = checked(x.ops, LIVE); linked(ops, apply(k.T, ops, S)); const copy = adopt(k, ops), gone = q.act === 'event.remove' && k.y && k.lists.activities.some(a => a.activity_id === q.with.activity_id); if (gone) no('This one came with the lists. Cancel it instead.', 409);
    return { ops: [...copy, ...ops], log: x.log, day: true, step: undoable(q.act) ? { act: String(q.act), at: p.real, ops, back: reverse(k.T, ops, S) } : undefined };
  }

  const whole = tables => Object.entries(tables).map(([table, put]) => ({ table, where: {}, put })); // every row of these tables, replaced
  const DO = {
    read: null, state: null, start: null, reach: null, practice: null, ask: null,
    write: (k, p, q) => { if (!p.id) no('Your sign in is not in the staff list.'); const x = book(k, p, checked(q.ops, [...BOOKING, 'settings'])), hit = x.ops.some(o => k.undo?.tables[o.table]); return { ...x, undo: hit ? null : k.undo }; },
    person: one, live, roster: group, classes: null, teacher: null,
    look: (k, p, q) => { const x = eyes(k, p, q.see); if (!x.by) no('Choose another person.', 400); return { ops: [], log: [{ action: 'look up', table: 'staff', record: x.id, after: 'The app was seen as this person' }], day: true, undo: k.undo }; },
    save: (k, p, q) => take(k, p, Array.isArray(q.ops) ? q.ops : [], q.what),
    undo: (k, p) => { if (!loads(p) || p.first) no('Only leaders, the General Office and Data Admins load lists.'); if (!k.undo) no('There is nothing to undo.', 409); const over = k.undo.tables.staff && onlyMaster(k.T.staff, k.undo.tables.staff, p.role); if (over) no(over); return { ops: whole(k.undo.tables), log: [{ action: 'cancel', table: Object.keys(k.undo.tables)[0], record: k.undo.what, after: 'The last load was undone' }], undo: null }; },
    clear: (k, p) => { if (!p.trial || !p.owner) no('Only the made up lists can be cleared, and only by the owner of the app.'); return { ops: whole(empty()), log: [], undo: null }; },
  };
  const none = () => Object.fromEntries(DAY.map(t => [t, []]));
  /* Practice: a Master Admin opens it on a school day of their choice, starts it again, or ends it. Each of these leaves it empty. Whoever joins sees it; everybody else goes on with the real records */
  async function rehearse(email, q) {
    for (let tries = 0; tries < 10; tries++) {
      const k = await current(), p = whois(k, email, q), open = await opened(); if (!day || !practice) no('Practice is not switched on here.', 400); if (!p.id || !p.role.master) no('Only a Master Admin opens or ends the practice.');
      if (!['open', 'reset', 'end'].includes(q.what)) no('This was not understood.', 400); if (q.what !== 'open' && !open) no('The practice has already ended.', 409); if (q.what === 'open' && open) no('A practice is already open.', 409);
      if (q.what === 'open' && !(fits('date', String(q.date ?? '')) && k.db.day(q.date).school)) no('There is no school on that day. Please choose a school day.', 400);
      const next = q.what === 'end' ? null : q.what === 'open' ? { date: q.date, by: p.id, at: p.real } : open, y = await latest(practice, 'practice');
      if (await practice.save({ version: y.version, tables: none(), ops: whole(none()), undo: next && { open: next, steps: {} } })) { const now = await opened(), room = q.practice === true && now || null, k2 = await current(room); return { status: 200, body: { state: state(k2, whois(k2, email, q, room), now) } }; }
      await rest(tries);
    } no('Many people are saving at once. Please try again.', 409);
  }
  const SEEING = ['read', 'state', 'start', 'ask', 'classes', 'teacher', 'live', 'look'], STOP = 'You are seeing the app as someone else, so nothing was saved. Stop that first.', who = (k, email, q, room) => eyes(k, whois(k, email, q, room), q.see);
  return async function desk(email, request) {
    try {
      let q = request && typeof request === 'object' ? request : {}; if (!clean(email)) no('Please sign in.', 401); if (q.do !== 'part' && !Object.hasOwn(DO, q.do)) no('This was not understood.', 400); if (q.see !== undefined && !SEEING.includes(q.do)) no(STOP, 409);
      if (q.do === 'part' || q.do === 'save' && (q.z !== undefined || q.parts !== undefined)) {
        const k = await current(), p = whois(k, email, q), { id, n, of, text } = q.parts ?? {}, whole = i => Number.isInteger(i) && i >= 0 && i <= 1000; if (!loads(p)) no('Only leaders, the General Office and Data Admins load lists.');
        if (q.z === undefined && !/^[\w-]{8,40}$/.test(id)) no('This change could not be read.', 400); const name = `${p.mail}/${id}`; // a person can only ever join their own pieces
        if (q.do === 'part') { if (!whole(n) || typeof text !== 'string' || !text || text.length > 200000) no('This change could not be read.', 400); await store.hold(name, n, text); return { status: 200, body: { state: state(k, p, await opened()) } }; }
        if (q.z === undefined) { const all = await store.held(name); if (!whole(of) || !all.length || all.length !== of) no('Part of this load did not arrive. Nothing was saved. Please try again.', 409); q = { ...q, z: all.join('') }; }
        q = { ...q, ops: await unzip(q.z), z: undefined, parts: undefined };
      }
      if (q.do === 'reach') { const k = await current(), p = whois(k, email, q); if (!state(k, p).reach) no('Only a Master Admin checks the connections.'); return { status: 200, body: { state: state(k, p), reached: await reach() } }; }
      if (q.do === 'ask') { const k = await current(), p = who(k, email, q); return { status: 200, body: { state: state(k, p), reply: await think(k, p, q) } }; }
      if (q.do === 'classes') {
        const k = await current(), me = whois(k, email, {}), p = eyes(k, me, q.see); if (!p.id) no('Your sign in is not in the staff list.'); const classes = classesOf(k.db, p.id, p.today), room = await opened(); if (p.by) classes.lists = classes.lists.map(asTest); // to try with, never as the owner’s own
        if (room?.by === me.id) classes.lists.push(...testClasses((await current(room)).db, p.id, room.date, !!p.by)); // whoever opened the practice can try CoCher too
        return { status: 200, body: { state: state(k, p), classes } };
      }
      /* CoCher shows a teacher their day. It is made from what this person would be sent here, and from nothing else. Whoever opened a practice sees the day of the practice there */
      if (q.do === 'teacher') {
        if (!WHAT.includes(q.what)) no('This was not understood.', 400); let k = await current(), p = whois(k, email, {}); if (!p.id) no('Your sign in is not in the staff list.');
        const room = await opened(), mine = room?.by === p.id; if (mine) { k = await current(room); p = whois(k, email, {}, room); } p = eyes(k, p, q.see);
        const db = open(read(k, p, Object.keys(S))); db.today = p.today; return { status: 200, body: { answer: feed(q.what, db, p.id, p.today, p.stamp.slice(11), { practice: mine, see: !!p.by }) } };
      }
      if (q.do === 'roster' && q.practice === true) no('Class lists are always real. Leave the practice first, then check yours.', 409);
      if (q.do === 'practice') return await rehearse(email, q);
      const inside = ['read', 'state', 'live'].includes(q.do);
      for (let tries = 0; ; tries++) {
        const open = await opened(), room = q.practice === true && open || null; if (q.practice === true && !open && q.do === 'live') no('The practice has ended. Nothing was saved.', 409);
        const see = async more => { const now = await opened(), r = q.practice === true && now || null, k = await current(r), p = who(k, email, q, r); return { status: 200, body: { state: state(k, p, now), ...more?.(k, p) } }; };
        if (!DO[q.do]) return await see((k, p) => ({ ...(q.do === 'read' && { tables: read(k, p, q.tables) }), ...(q.do === 'start' && { tables: loads(p) ? { events: (seed.events ?? []).filter(e => e.audience === 'everyone') } : {} }) }));
        if (q.do === 'live' && q.see !== undefined && !room) no(STOP, 409);
        const k = await current(inside && room), p = (q.do === 'live' ? who : whois)(k, email, q, inside && room), x = DO[q.do](k, p, structuredClone(q)), d = room ? practice : day;
        if (x.day && d) {
          const ops = [...x.ops, ...(x.log.length ? [log(k, p, x.log, 'L')] : [])], was = Object.fromEntries(DAY.map(t => [t, k.y.tables[t] ?? []])), T = apply(was, ops, S), old = k.y.undo?.steps ?? {}, steps = Object.fromEntries(Object.entries(old).filter(([id, s]) => (id !== p.id || x.step === undefined) && mins(s.at, p.real) <= BACK)); if (x.step) steps[p.id] = x.step;
          if (await d.save({ version: k.y.version, tables: Object.fromEntries([...new Set(ops.map(o => o.table))].map(t => [t, T[t]])), ops, undo: Object.keys(steps).length || room ? { ...(room && { open: room }), steps } : null })) return await see();
          if (tries > 40) no('Many people are saving at once. Please try again.', 503); await rest(tries); continue;
        }
        if (q.do === 'clear' && day && !await day.save({ version: k.y.version, tables: none(), ops: whole(none()), undo: null })) { await rest(tries); continue; }
        const ops = [...(k.version ? [] : whole(Object.fromEntries(START.map(t => [t, k.T[t]])))), ...x.ops, ...(x.log.length ? [log(k, p, x.log)] : [])], T = apply(k.lists, ops, S), tables = [...new Set(ops.map(o => o.table))];
        // saved only if nobody else saved since we read. If somebody did, everything is checked again on what is there now
        if (await store.save({ version: k.version, tables: Object.fromEntries(tables.map(t => [t, T[t]])), ops, undo: x.undo ?? null })) return await see();
        if (tries > 9) no('Many people are saving at once. Please try again.', 409); await rest(tries);
      }
    } catch (e) { if (e instanceof No) return { status: e.status, body: { why: e.message } }; console.error(e); return { status: 500, body: { why: 'Something went wrong here. Nothing was changed.' } }; }
  };
}
