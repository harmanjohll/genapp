/* One person at a time: adding someone, changing them, marking them as left, and who holds an admin role.
   The page uses these rules to say what is wrong before it saves. The server's desk uses the same rules again, because only the desk can be trusted.
   Nothing is deleted: a person who leaves gets a last day, and clearing that day brings them back. */
import { addDays } from './engine.js';
import { apply, GOV } from './load.js';
import { fits } from './rules.js';

const list = v => v ? v.split(';') : [], clean = v => String(v ?? '').replace(/\s+/g, ' ').trim(), NRIC = /\b[STFGM]\d{7}[A-Z]\b/i;
export const mails = s => [s.email, ...list(s.login_email)].map(e => clean(e).toLowerCase()).filter(Boolean);
/** The admin roles a person can be given, on top of what their post already lets them do. Kept in the duties of the staff list. */
export const ADMIN = {
  master: ['Master Admin', 'Gives and takes away admin roles, adds leaders, and can do what every other role can.', 'The Principal always is.'],
  data: ['Data Admin', 'Loads the lists. Adds, changes and removes staff and students.', 'Leaders and the General Office can do this already.'],
  exam: ['Exam Admin', 'Books any subject, decides exceptions and sets the limits.', 'Leaders can do this already.'],
  relief: ['Relief Admin', 'Sees which staff are away, and arranges relief.', 'HODs and leaders can do this already.'],
  gate: ['Movement Admin', 'Records who comes late and who leaves early.', 'The General Office and leaders can do this already.'],
  emergency: ['Emergency Admin', 'Starts and ends a headcount, and leads a table top exercise.', 'Leaders and the ICs and 2ICs of the emergency teams can do this already.'],
};
export const gone = (x, today) => !!x?.active_to && x.active_to < today;
const guarded = s => !!s && (s.type === 'leader' || list(s.duties).some(d => d === 'master' || d === 'data'));

/** What only a Master Admin may do, whichever way the change arrives: a file, a page or an undo. was and now are staff lists, role is the role of the person who asks. Answers why not, or nothing. */
export function onlyMaster(was, now, role) {
  if (role.master) return '';
  const at = new Map(now.map(s => [s.staff_id, s])), had = new Map(was.map(s => [s.staff_id, s]));
  for (const s of now) {
    const o = had.get(s.staff_id); if (o === s) continue;
    if ((s.type === 'leader') !== (o?.type === 'leader')) return `Only a Master Admin adds or removes a leader (${s.name}).`;
    if ((s.type === 'office') !== (o?.type === 'office') && !role.leader && !role.office) return `A Data Admin does not add or remove General Office staff (${s.name}). Ask a leader.`;
    if ((s.duties ?? '') !== (o?.duties ?? '')) return `Only a Master Admin changes who holds an admin role (${s.name}).`;
    if (guarded(o) && ['email', 'login_email', 'post', 'active_to'].some(c => (s[c] ?? '') !== (o[c] ?? ''))) return `Only a Master Admin changes the address, designation or last day of a leader or an admin (${s.name}).`;
  }
  return was.filter(s => guarded(s) && !at.has(s.staff_id)).map(s => `Only a Master Admin takes ${s.name} off the list.`)[0] ?? '';
}

const TABLES = ['staff', 'students', 'student_names', 'student_subjects', 'classes'], NAMES = { staff: 'staff_id', students: 'student_id' };
/** The form teachers of a class with one person put in or taken out. Someone who has left makes room. */
export function formTeachers(T, class_id, staff_id, today) {
  const staff = new Map(T.staff.map(s => [s.staff_id, s])), out = [];
  for (const c of T.classes) {
    const two = [c.ft1_id, c.ft2_id].map(x => x ?? ''), on = two.includes(staff_id); if (on === (c.class_id === class_id)) continue;
    if (on) { out.push({ ...c, ft1_id: two[0] === staff_id ? '' : two[0], ft2_id: two[1] === staff_id ? '' : two[1] }); continue; }
    const i = two.findIndex(x => !x || !staff.has(x) || gone(staff.get(x), today)); if (i < 0) return { why: `${class_id} already has two form teachers: ${two.map(x => staff.get(x).name).join(' and ')}. Change one of them first.` };
    two[i] = staff_id; out.push({ ...c, ft1_id: two[0], ft2_id: two[1] });
  }
  return { rows: out };
}

/** Looks at a change to one person. who: { role, today, trial }. was: the row the page started from, or null for someone new.
    Answers { why, status } when it may not be made, or { tables, log } when it may. */
export function checkPerson(T, ops, S, { role, today, trial = false, was }) {
  const no = (why, status = 400) => ({ why, status }), main = ops.find(o => NAMES[o.table]), table = main?.table, key = NAMES[table], row = main?.put[0];
  if (!role.data) return no('Only leaders, the General Office and Data Admins change people here.', 403);
  if (!row || ops.some(o => !TABLES.includes(o.table) || o.where || !o.put.length) || new Set(ops.map(o => o.table)).size !== ops.length || main.put.length !== 1) return no('This change could not be read.');
  const id = row[key], old = T[table].find(r => r[key] === id), other = table === 'staff' ? ['classes'] : ['student_names', 'student_subjects'], cols = S[table].columns.map(c => c.name);
  for (const o of ops) if (o !== main && (!other.includes(o.table) || o.table !== 'classes' && o.put.some(r => r.student_id !== id))) return no('This change is about more than one person.');
  if (!!old !== !!was || old && cols.some(c => (old[c] ?? '') !== (was[c] ?? ''))) return no('Someone else changed this person a moment ago. Open the page again, then make your change.', 409);
  for (const o of ops) for (const r of o.put) for (const v of Object.values(r)) if (NRIC.test(v)) return no('Please leave out NRIC numbers. The app does not keep them.');
  if (!fits('id', id)) return no('This change could not be read.');
  const next = apply(T, ops, S), here = r => !gone(r, today);

  if (table === 'staff') {
    if (clean(row.name).length < 2) return no('Please give a name.');
    if (list(row.duties).some(d => !ADMIN[d])) return no('This admin role is not known.');
    const mine = mails(row), had = old ? mails(old) : [], fresh = mine.filter(e => !had.includes(e));
    if (here(row) && (fresh.length || !here(old ?? row))) { const twin = T.staff.find(s => s.staff_id !== id && here(s) && mails(s).some(e => mine.includes(e))); if (twin) return no(`${twin.name} already has this address.`); }
    if (trial ? !mine.length || fresh.some(e => !e.endsWith('@example.org')) : fresh.some(e => !GOV.test(e))) return no(trial ? 'These are made up people, so the address must end with @example.org.' : 'Use a school or gov.sg address. Only those can sign in.');
    if (row.ro_id === id || row.co_id === id) return no('A person cannot report to themselves.');
    const why = onlyMaster(T.staff, next.staff, role); if (why) return no(why, 403);
    if (T.staff.some(s => here(s) && isMaster(s)) && !next.staff.some(s => here(s) && isMaster(s))) return no('The school needs a Principal or another Master Admin. Name one first.');
    for (const c of ops.find(o => o.table === 'classes')?.put ?? []) { const b = T.classes.find(x => x.class_id === c.class_id), of = x => [x.ft1_id, x.ft2_id].filter(i => i && i !== id && here(T.staff.find(s => s.staff_id === i))).sort().join(); if (!b || of(b) !== of(c)) return no('This change is about more than one person.'); }
  } else {
    const name = next.student_names.find(n => n.student_id === id)?.name; if (clean(name).length < 2) return no('Please give a name.');
    if (!T.classes.some(c => c.class_id === row.class_id)) return no('Choose a class.');
    if (row.index_no && here(row) && (!old || !here(old) || old.index_no !== row.index_no || old.class_id !== row.class_id)) { const twin = T.students.find(s => s.student_id !== id && s.class_id === row.class_id && s.index_no === row.index_no && here(s)); if (twin) return no(`Index number ${row.index_no} in ${row.class_id} belongs to ${T.student_names.find(n => n.student_id === twin.student_id)?.name ?? 'someone else'}.`); }
  }
  // the log says which boxes changed and what they hold now. Addresses are not copied into it
  const said = (t, r) => { const b = T[t].find(x => S[t].key.every(k => x[k] === r[k])), diff = S[t].columns.map(c => c.name).filter(c => (b?.[c] ?? '') !== (r[c] ?? '') && (b || r[c])), show = x => diff.map(c => /mail/.test(c) ? c : `${c}: ${x?.[c] ?? ''}`).join('; '); return diff.length ? { action: b ? 'change' : 'add', table: t, record: S[t].key.map(k => r[k]).join('|'), before: b ? show(b).slice(0, 400) : '', after: show(r).slice(0, 400) } : null; };
  const log = ops.flatMap(o => o.put.map(r => said(o.table, r))).filter(Boolean); return log.length ? { tables: next, log } : no('Nothing was changed.');
}
export const isMaster = s => list(s.duties).includes('master') || s.type === 'leader' && /^principal$/i.test(clean(s.post));

/** A new code that nobody has. */
export const newCode = (letter, rows, key) => { const used = new Set(rows.map(r => r[key])); let c; do c = letter + String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000 + 10000); while (used.has(c)); return c; };

/* From the boxes on the page to a change. Both answer { ops, was } or { why } */
export function staffChange(T, id, f, today) {
  const old = T.staff.find(s => s.staff_id === id), staff_id = old?.staff_id ?? newCode('S', T.staff, 'staff_id'), blank = { subjects: '', duties: '', timetable_name: clean(f.name), active_from: today };
  const row = { ...blank, ...old, staff_id, name: clean(f.name), email: clean(f.email).toLowerCase(), login_email: [...new Set(clean(f.login_email).toLowerCase().split(/[;,\s]+/).filter(Boolean))].join(';'), department: f.department ?? '', type: f.type, post: clean(f.post), ip_id: f.ip_id ?? '', ro_id: f.ro_id ?? '', co_id: f.co_id ?? '', active_to: f.active_to ?? '' };
  if (!row.name) return { why: 'Please give a name.' }; const bad = mails(row).find(e => !fits('email', e)); if (bad) return { why: `“${bad}” is not an email address.` };
  const form = formTeachers(T, f.class_id ?? '', staff_id, today); if (form.why) return form;
  return { id: staff_id, was: old ?? null, ops: [{ table: 'staff', put: [row] }, ...(form.rows.length ? [{ table: 'classes', put: form.rows }] : [])] };
}
/** f.subjects: [{ subjects, g_level, on }], or f.like: a classmate whose subjects are the same. */
export function studentChange(T, id, f, today) {
  const old = T.students.find(s => s.student_id === id), student_id = old?.student_id ?? newCode('B', T.students, 'student_id'), name = clean(f.name), names = T.student_names.find(n => n.student_id === student_id), yesterday = addDays(today, -1);
  if (!name) return { why: 'Please give a name.' }; if (!f.class_id) return { why: 'Choose a class.' }; if (f.index_no && !/^\d{1,2}$/.test(clean(f.index_no))) return { why: 'The index number is one or two digits.' };
  const row = { active_from: today, ...old, student_id, class_id: f.class_id, index_no: clean(f.index_no), active_to: f.active_to ?? '' }, had = new Map(T.student_subjects.filter(r => r.student_id === student_id).map(r => [r.subjects, r]));
  const want = f.like ? T.student_subjects.filter(r => r.student_id === f.like && !gone(r, today)).map(r => ({ subjects: r.subjects, g_level: r.g_level, on: true })) : f.subjects ?? [], takes = [];
  for (const w of want) { const b = had.get(w.subjects), now = b && !gone(b, today); if (!w.on) { if (now) takes.push({ ...b, active_to: yesterday }); } else if (!now || (b.g_level ?? '') !== (w.g_level ?? '')) takes.push({ exam_code: '', active_from: today, ...b, student_id, subjects: w.subjects, g_level: w.g_level ?? '', active_to: '' }); }
  const once = [...new Map(takes.map(r => [r.subjects, r])).values()];
  return { id: student_id, was: old ?? null, ops: [{ table: 'students', put: [row] }, ...(names?.name === name ? [] : [{ table: 'student_names', put: [{ student_id, name }] }]), ...(once.length ? [{ table: 'student_subjects', put: once }] : [])] };
}
/** Gives an admin role to a person, or takes it away. */
export function roleChange(T, id, duty, on) {
  const old = T.staff.find(s => s.staff_id === id); if (!old) return { why: 'Choose a person.' };
  return { id, was: old, ops: [{ table: 'staff', put: [{ ...old, duties: [...list(old.duties).filter(d => d !== duty), ...(on ? [duty] : [])].join(';') }] }] };
}
