/* Events that staff organise: a learning journey, a competition, a camp. What may be done, who may do it, and the rows it makes.
   rules.js runs these actions with the others, in the page and again on the server. The page is events.js.
   planning, then sent, checked by the reporting officer, approved by a school leader. Only an approved event takes people out of lessons. */
import { addDays, dayOf } from '../engine.js';
import { date as isDate, fits } from '../rules.js';
import { STARTERS } from './hazards.js';

export const TABLES = ['activities', 'activity_students', 'activity_staff', 'activity_tasks', 'activity_details', 'activity_risks'];
const CONSENT = ['Yes', 'No'], FUNDS = ['School budget', 'Department budget', 'MOE grant', 'Students pay', 'Sponsor'];
/* before: how many days before the event a task is due. After the event it is a minus number. Suggested dates only: anybody planning the event may change them.
   states: how far a task can be. fields: what is typed for it, as [name, label, kind, hint] */
export const TASKS = {
  students: { task: 'Student list', before: 14 },
  risk: { task: 'Risk assessment', before: 14 },
  venue: { task: 'Venue booking', before: 21, states: ['not started', 'draft', 'submitted', 'completed'], fields: [['Contact', 'Person at the venue', 'text'], ['Phone', 'Phone number of the venue', 'text'], ['Address', 'Address', 'text'], ['Time booked', 'Time booked', 'text', 'Such as 9.00am to 12.30pm'], ['Needs', 'What you need there', 'long']] },
  bus: { task: 'Bus booking', before: 14, link: 'bus', states: ['not started', 'draft', 'submitted', 'completed'], fields: [['Pick up', 'Pick up from', 'text'], ['Drop off', 'Drop off at', 'text'], ['Leaves', 'Bus leaves', 'time'], ['Comes back', 'Bus leaves the venue', 'time'], ['Passengers', 'Passengers', 'number', 'Students and staff'], ['Buses', 'Buses', 'number'], ['Needs', 'Special needs', 'long', 'Such as a wheelchair, or space for equipment']] },
  aor: { task: 'AOR', before: 21, link: 'aor', states: ['not started', 'draft', 'submitted', 'approved'], fields: [['Cost', 'Total cost', 'text', 'Such as $850.00'], ['Funding', 'Paid from', FUNDS], ['Budget code', 'Budget code', 'text'], ['Breakdown', 'What it is for', 'long', 'One item on each line']] },
  parents: { task: 'Notice to parents', before: 10, states: ['not started', 'draft', 'completed'], fields: [['Consent', 'Consent needed', CONSENT], ['Fee', 'Cost for each student', 'text', 'Such as $5.00, or nothing'], ['Attire', 'Attire', 'text'], ['Bring', 'What to bring', 'text'], ['Meals', 'Meals', 'text'], ['Message', 'Message', 'long']] },
  teachers: { task: 'Notice to teachers', before: 5, states: ['not started', 'draft', 'completed'], fields: [] },
  report: { task: 'Report after the event', before: -7, states: ['not started', 'draft', 'completed'], fields: [['Good', 'What went well', 'long'], ['Change', 'What to do differently', 'long'], ['Incidents', 'Anything that went wrong', 'long', 'Leave out names of students. The official record of an incident is kept elsewhere'], ['Follow up', 'What still has to be done', 'long']] },
};
export const KEY = Object.fromEntries(Object.entries(TASKS).map(([k, x]) => [x.task, k])), DONE = ['approved', 'completed'];
export const STATE = { 'not started': 'Not started', draft: 'Started', submitted: 'Sent', approved: 'Approved', completed: 'Done' };
const BACK = 'Sent back', HANDS = ['start_date', 'end_date', 'start', 'end', 'venue', 'in_school']; // what an approval is about: when and where. The risk assessment is the other half

/** When a task is due. On a weekend it moves to the nearest school day that still keeps it in time. */
export function dueOf(a, key, today = '') { const n = TASKS[key].before; let d = addDays(n < 0 ? a.end_date || a.start_date : a.start_date, -n); while (['Sat', 'Sun'].includes(dayOf(d))) d = addDays(d, n < 0 ? 1 : -1); return d < today ? today : d; }
/** What a person may do with one event. edit: whoever is in charge or goes along, the General Office and leaders. check: the reporting officer, an HOD or a leader. approve: a leader. Never one's own, except for the Principal. */
export function may(db, a, me, role) {
  const own = a.owner_id === me, boss = db.staff.get(a.owner_id); if (!me) return { edit: false, check: false, approve: false, read: false };
  const approve = !!role.leader && (!own || !!role.principal), check = approve || !own && (!!role.hod || boss?.ro_id === me || boss?.ip_id === me), edit = own || !!role.leader || !!role.master || !!role.office || db.goesOn(me, a.activity_id); return { edit, check, approve, read: edit || check };
}
/** The person who looks at it first: the reporting officer, or else the IP Head. Nobody, when that is a leader, who approves it in one go. */
export function checker(db, a) { const s = db.staff.get(a.owner_id), id = [s?.ro_id, s?.ip_id].find(x => x && x !== a.owner_id && db.staff.has(x) && !db.left(x)); return id && !db.roleOf(id).leader ? id : ''; }
/** Whose turn it is: check, approve, or nobody's. */
export const turn = (db, a) => a.status !== 'planning' || !a.sent_at ? '' : !a.checked_by && checker(db, a) ? 'check' : 'approve';
/** The events that wait for this person. */
export const asks = (db, me, role) => !me ? [] : db.T.activities.filter(a => { const t = turn(db, a); return t === 'check' ? checker(db, a) === me : t === 'approve' && may(db, a, me, role).approve; }).sort((a, b) => a.start_date.localeCompare(b.start_date));
/** What is still missing before it can be sent: [the part of the event, what to do]. */
export function gaps(db, a) {
  const of = t => db.T[t].filter(r => r.activity_id === a.activity_id), risks = of('activity_risks'), open = risks.filter(r => !(+r.severity && +r.likelihood && r.controls)).length;
  return [!a.venue && ['change', 'Say where it is'], !of('activity_staff').length && ['staff', 'Add the staff who go'], !of('activity_students').length && ['students', 'Add the students'], of('activity_tasks').some(k => k.task === TASKS.risk.task) && (!risks.length ? ['risk', 'Write the risk assessment'] : open && ['risk', open === 1 ? 'Finish one hazard in the risk assessment' : `Finish ${open} hazards in the risk assessment`])].filter(Boolean);
}
/* What is typed for a task, and why an event was sent back, is for those who plan, check and approve it. The rest is for all staff */
export const READ = { activity_details: (r, p, db) => { const a = db.event(r.activity_id); return !!a && may(db, a, p.id, p.role).read; } };

export const plan = ({ no, words, clean }) => {
  const list = v => [...new Set(Array.isArray(v) ? v.filter(x => typeof x === 'string') : [])], text = (v, most) => { words(v, most); return String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim(); };
  const find = (c, q) => c.db.event(q.activity_id) ?? no('This event is no longer there.', 409), rows = (c, t, a) => c.db.T[t].filter(r => r.activity_id === a.activity_id), next = (a, more) => ({ table: 'activities', put: [{ ...a, ...more, rev: String((+a.rev || 0) + 1) }] });
  const mine = (c, q) => { const a = find(c, q); if (!may(c.db, a, c.me, c.role).edit) no('Only the teacher in charge, the staff who go, the General Office and leaders change this event.', 403); if (a.status === 'cancelled') no('This event is cancelled. Bring it back first.', 409); return a; };
  const same = (a, q) => { if (String(q.rev ?? '') !== String(a.rev || '0')) no('Somebody changed this event a moment ago. Look at it again first.', 409); };
  const set = (c, a, key, more) => { const k = rows(c, 'activity_tasks', a).find(r => r.task === TASKS[key].task); return k ? [{ table: 'activity_tasks', put: [{ ...k, ...more }] }] : []; };
  const blank = { sent_by: '', sent_at: '', checked_by: '', checked_at: '', approved_by: '', approved_at: '' };
  /* When, where or a risk has changed. While it waits, it cannot. After approval it goes back to planning, unless a person who approves made the change */
  const again = (c, a) => { if (turn(c.db, a) && !may(c.db, a, c.me, c.role).approve) no('This event is waiting for approval. Take it back first, then change it.', 409); return ['approved', 'done'].includes(a.status) && !may(c.db, a, c.me, c.role).approve ? { ...blank, status: 'planning' } : {}; };
  const who = (c, id) => { if (!c.db.staff.has(id) || c.db.left(id)) no('This person is not in the staff list.'); return id; };
  function basics(c, q, old) {
    const title = words(q.title, 120), start_date = String(q.start_date ?? ''), end_date = q.end_date && q.end_date !== start_date ? String(q.end_date) : '', start = String(q.start ?? ''), end = String(q.end ?? '');
    if (title.length < 3) no('Please give the event a name.'); if (!c.db.T.choices.some(x => x.list === 'activity_kind' && x.value === q.kind)) no('Please choose what kind of event it is.'); if (!isDate(start_date)) no('Please give the date.'); if (start_date !== old?.start_date && start_date < c.today) no('That day is over.');
    if (end_date && (!isDate(end_date) || end_date < start_date)) no('The last day comes before the first.'); if (end_date > addDays(start_date, 30)) no('An event can last a month at most.'); if (!start !== !end) no('Please give both times, or leave both empty for the whole day.'); if (start && !(fits('time', start) && fits('time', end))) no('Please give the times.'); if (start && !end_date && end <= start) no('It ends before it starts.');
    return { title, kind: q.kind, start_date, end_date, start, end, venue: words(q.venue, 120), in_school: q.in_school === 'yes' ? 'yes' : '', purpose: words(q.purpose, 500) };
  }
  return {
    /* A new event. from: an earlier one to start with. Its tasks, details and risks are copied, but no people and no dates */
    'event.add'(c, q) {
      const id = String(q.activity_id ?? ''); if (!/^A\d{5}$/.test(id) || c.db.event(id)) no('Please try again.', 409); const from = q.from ? find(c, { activity_id: q.from }) : null, b = basics(c, q), owner = q.owner_id && q.owner_id !== c.me ? (c.role.leader || c.role.office || c.role.hod ? who(c, q.owner_id) : no('You can plan an event only in your own name. The teacher in charge can be changed later.', 403)) : c.me;
      const a = { activity_id: id, ...b, owner_id: owner, consent_by: '', status: 'planning', ...blank, rev: '1' }, want = list(q.tasks), on = Object.keys(TASKS).filter(k => ['students', 'teachers', 'report'].includes(k) || k === 'risk' && !b.in_school || want.includes(k)), put = (table, rows) => rows.length ? [{ table, put: rows }] : [];
      const old = t => from ? rows(c, t, from) : [], keeps = old('activity_details').filter(r => on.includes(KEY[r.task]) && KEY[r.task] !== 'report' && !['Message', 'Passengers', 'Buses', BACK].includes(r.field)), risks = on.includes('risk') ? old('activity_risks').map(r => ({ ...r, activity_id: id, officer_id: '' })) : [];
      return { ops: [{ table: 'activities', put: [a] }, { table: 'activity_staff', put: [{ activity_id: id, staff_id: owner }] }, { table: 'activity_tasks', put: on.map(k => ({ activity_id: id, task: TASKS[k].task, status: k === 'risk' && risks.length ? 'draft' : 'not started', owner_id: owner, due_date: dueOf(a, k, c.today), record: '' })) }, ...put('activity_details', keeps.map(r => ({ ...r, activity_id: id }))), ...put('activity_risks', risks)], log: [['add', 'activities', id, '', b.title]] };
    },
    'event.set'(c, q) {
      const a = mine(c, q); same(a, q); const b = basics(c, q, a), owner_id = q.owner_id ? who(c, q.owner_id) : a.owner_id, big = HANDS.some(k => (a[k] ?? '') !== b[k]), days = Math.round((Date.parse(b.start_date) - Date.parse(a.start_date)) / 864e5), tasks = rows(c, 'activity_tasks', a), moved = new Map();
      if (days) for (const k of tasks) if (!DONE.includes(k.status) && k.due_date) { const d = addDays(k.due_date, days); moved.set(k.task, { ...k, due_date: d < c.today ? c.today : d }); }
      if (owner_id !== a.owner_id) for (const k of tasks) if (!DONE.includes(k.status) && k.owner_id === a.owner_id) moved.set(k.task, { ...(moved.get(k.task) ?? k), owner_id });
      const state = big ? again(c, a) : {}, risk = TASKS.risk.task; if (state.status) { const k = moved.get(risk) ?? tasks.find(x => x.task === risk); if (k) moved.set(risk, { ...k, status: 'draft' }); } if (!b.in_school && !tasks.some(k => k.task === risk)) moved.set(risk, { activity_id: a.activity_id, task: risk, status: 'not started', owner_id, due_date: dueOf(b, 'risk', c.today), record: '' });
      return { ops: [next(a, { ...b, owner_id, ...state }), ...(moved.size ? [{ table: 'activity_tasks', put: [...moved.values()] }] : [])], log: [['change', 'activities', a.activity_id, `${a.start_date} ${a.start} ${a.venue}`.trim(), `${b.start_date} ${b.start} ${b.venue}`.trim()]] };
    },
    /* A task that is needed after all, or not */
    'event.need'(c, q) {
      const a = mine(c, q), t = TASKS[q.key] ?? no('This was not understood.'), has = rows(c, 'activity_tasks', a).some(k => k.task === t.task); if (q.on) { if (has) no('This is on the list already.', 409); return { ops: [next(a), { table: 'activity_tasks', put: [{ activity_id: a.activity_id, task: t.task, status: 'not started', owner_id: a.owner_id, due_date: dueOf(a, q.key, c.today), record: '' }] }] }; }
      if (q.key === 'students') no('Every event has a student list.'); if (q.key === 'risk' && !a.in_school) no('An event outside school needs a risk assessment.'); if (q.key === 'risk') again(c, a); const where = { activity_id: a.activity_id, task: t.task }; return { ops: [next(a), { table: 'activity_tasks', where, put: [] }, { table: 'activity_details', where, put: [] }], log: [['cancel', 'activity_tasks', a.activity_id, t.task, 'Not needed']] };
    },
    /* One task: what is typed, how far it is, who does it and by when. was: what the page started from */
    'event.task'(c, q) {
      const a = mine(c, q), t = TASKS[q.key] ?? no('This was not understood.'), k = rows(c, 'activity_tasks', a).find(r => r.task === t.task) ?? no('This task is no longer on the list.', 409), names = new Set((t.fields ?? []).map(f => f[0])), had = Object.fromEntries(rows(c, 'activity_details', a).filter(r => r.task === t.task && names.has(r.field)).map(r => [r.field, r.value])), f = { ...had };
      if (q.fields) { for (const n of names) if ((q.was?.[n] ?? '') !== (had[n] ?? '')) no('Somebody changed this a moment ago. Open it again, then make your change.', 409); for (const [n, , type] of t.fields) { const v = text(q.fields[n], type === 'long' ? 3000 : 200); if (v && Array.isArray(type) && !type.includes(v) || v && ['number', 'time'].includes(type) && !fits(type, v)) no(`Please look at “${t.fields.find(x => x[0] === n)[1]}” again.`); f[n] = v; } }
      const status = t.states ? q.status ?? k.status : k.status; if (t.states && !t.states.includes(status)) no('This was not understood.'); const due_date = q.due_date ?? k.due_date; if (due_date && !isDate(due_date)) no('Please give the date.'); const owner_id = q.owner_id ? who(c, q.owner_id) : k.owner_id, consent = q.key === 'parents' && q.consent_by !== undefined ? q.consent_by : a.consent_by ?? ''; if (consent && !isDate(consent)) no('Please give the date for consent.');
      const over = (a.end_date || a.start_date) <= c.today, put = Object.entries(f).filter(([, v]) => v).map(([field, value]) => ({ activity_id: a.activity_id, task: t.task, field, value }));
      return { ops: [next(a, { consent_by: consent, ...(q.key === 'report' && status === 'completed' && a.status === 'approved' && over && { status: 'done' }) }), { table: 'activity_tasks', put: [{ ...k, status, due_date, owner_id, record: q.record === undefined ? k.record : words(q.record, 200) }] }, ...(q.fields && names.size ? [{ table: 'activity_details', where: { activity_id: a.activity_id, task: t.task }, put }] : [])], log: status === k.status ? [] : [['change', 'activity_tasks', `${a.activity_id} ${t.task}`, k.status, status]] };
    },
    /* Who goes. The page says who to add and who to take off, so that two people can work on the list at once */
    'event.students'(c, q) {
      const a = mine(c, q), add = list(q.add), drop = new Set(list(q.drop)), now = rows(c, 'activity_students', a), had = new Set(now.map(r => r.student_id)); if (!add.length && !drop.size) no('Nothing was changed.'); if (add.some(id => !c.db.students.has(id) || c.db.left(id))) no('One of these students is not in the student list.', 409);
      const put = [...now.filter(r => !drop.has(r.student_id)), ...add.filter(id => !had.has(id)).map(student_id => ({ activity_id: a.activity_id, student_id }))]; if (put.length > 2000) no('That is too many students.'); return { ops: [next(a), { table: 'activity_students', where: { activity_id: a.activity_id }, put }, ...set(c, a, 'students', { status: put.length ? 'completed' : 'not started' })], log: [['change', 'activity_students', a.activity_id, `${now.length} students`, `${put.length} students`]] };
    },
    'event.staff'(c, q) {
      const a = mine(c, q), add = list(q.add).map(id => who(c, id)), drop = new Set(list(q.drop)), now = rows(c, 'activity_staff', a), had = new Set(now.map(r => r.staff_id)); if (!add.length && !drop.size) no('Please choose a person.');
      const put = [...now.filter(r => !drop.has(r.staff_id)), ...add.filter(id => !had.has(id)).map(staff_id => ({ activity_id: a.activity_id, staff_id }))]; return { ops: [next(a), { table: 'activity_staff', where: { activity_id: a.activity_id }, put }], log: [['change', 'activity_staff', a.activity_id, now.map(r => r.staff_id).join(' '), put.map(r => r.staff_id).join(' ')]] };
    },
    /* The risk assessment. add: usual hazards to begin with */
    'event.risks'(c, q) {
      const a = mine(c, q), state = again(c, a), now = rows(c, 'activity_risks', a), add = STARTERS.filter(s => list(q.add).includes(s.key) && !now.some(r => r.step === s.step && r.hazard === s.hazard)); if (!add.length) no('Please tick a hazard.'); let n = now.reduce((m, r) => Math.max(m, +r.risk_no), 0);
      return { ops: [next(a, state), { table: 'activity_risks', put: add.map(s => ({ activity_id: a.activity_id, risk_no: String(++n), step: s.step, hazard: s.hazard, injury: s.injury, severity: '', likelihood: '', controls: s.controls, officer_id: '', remarks: '' })) }, ...(may(c.db, a, c.me, c.role).approve && a.status === 'approved' ? [] : set(c, a, 'risk', { status: 'draft' }))] };
    },
    'event.risk'(c, q) {
      const a = mine(c, q), state = again(c, a), now = rows(c, 'activity_risks', a), old = q.risk_no ? now.find(r => r.risk_no === String(q.risk_no)) ?? no('This hazard is no longer there.', 409) : null, kept = may(c.db, a, c.me, c.role).approve && a.status === 'approved' ? [] : set(c, a, 'risk', { status: 'draft' });
      if (q.off) return { ops: [next(a, state), { table: 'activity_risks', where: { activity_id: a.activity_id, risk_no: old?.risk_no ?? no('This hazard is no longer there.', 409) }, put: [] }, ...kept], log: [['cancel', 'activity_risks', a.activity_id, `${old.step}: ${old.hazard}`, 'Removed']] };
      if (old && q.was !== undefined && JSON.stringify(q.was) !== JSON.stringify(old.controls + old.severity + old.likelihood)) no('Somebody changed this hazard a moment ago. Open it again, then make your change.', 409);
      const step = words(q.step, 200), hazard = words(q.hazard, 200), level = v => { const x = String(v ?? ''); if (x && !/^[1-5]$/.test(x)) no('Please choose how bad and how likely it is.'); return x; }; if (!step || !hazard) no('Please say what is done, and what could go wrong.');
      return { ops: [next(a, state), { table: 'activity_risks', put: [{ activity_id: a.activity_id, risk_no: old?.risk_no ?? String(now.reduce((m, r) => Math.max(m, +r.risk_no), 0) + 1), step, hazard, injury: words(q.injury, 200), severity: level(q.severity), likelihood: level(q.likelihood), controls: text(q.controls, 1500), officer_id: q.officer_id ? who(c, q.officer_id) : '', remarks: words(q.remarks, 300) }] }, ...kept] };
    },
    /* Approval */
    'event.send'(c, q) { const a = mine(c, q), g = gaps(c.db, a); if (a.status !== 'planning') no('This event is approved already.', 409); if (a.sent_at) no('It has been sent already.', 409); if (g.length) no(`Not ready yet. ${g[0][1]}.`); return { ops: [next(a, { ...blank, sent_by: c.me, sent_at: c.stamp }), ...set(c, a, 'risk', { status: 'submitted' }), { table: 'activity_details', where: { activity_id: a.activity_id, field: BACK }, put: [] }], log: [['change', 'activities', a.activity_id, 'planning', 'sent for approval']] }; },
    'event.recall'(c, q) { const a = mine(c, q); if (!turn(c.db, a)) no('It is not waiting for approval.', 409); return { ops: [next(a, blank), ...set(c, a, 'risk', { status: 'draft' })], log: [['change', 'activities', a.activity_id, 'sent for approval', 'taken back']] }; },
    'event.check'(c, q) { const a = find(c, q); if (!may(c.db, a, c.me, c.role).check) no('The reporting officer, an HOD or a leader checks it. Nobody checks their own.', 403); if (!turn(c.db, a)) no('It is not waiting for a check.', 409); same(a, q); return { ops: [next(a, { checked_by: c.me, checked_at: c.stamp })], log: [['change', 'activities', a.activity_id, 'sent for approval', 'checked']] }; },
    'event.approve'(c, q) { const a = find(c, q), g = gaps(c.db, a); if (!may(c.db, a, c.me, c.role).approve) no('Only a school leader approves an event, and never their own.', 403); if (!turn(c.db, a)) no('It is not waiting for approval.', 409); same(a, q); if (g.length) no(`Not ready yet. ${g[0][1]}.`); return { ops: [next(a, { status: 'approved', approved_by: c.me, approved_at: c.stamp }), ...set(c, a, 'risk', { status: 'approved' })], log: [['change', 'activities', a.activity_id, 'sent for approval', 'approved']] }; },
    /* Sent back with a reason. A leader may also take back an approval this way */
    'event.back'(c, q) {
      const a = find(c, q), m = may(c.db, a, c.me, c.role), value = text(q.reply, 500); if (!m.check) no('The reporting officer, an HOD or a leader sends it back.', 403); if (!turn(c.db, a) && !(a.status === 'approved' && m.approve)) no('It is not waiting for approval.', 409); if (!value) no('Please say what to change.');
      return { ops: [next(a, { ...blank, status: 'planning' }), ...set(c, a, 'risk', { status: 'draft' }), { table: 'activity_details', put: [{ activity_id: a.activity_id, task: TASKS.risk.task, field: BACK, value }] }], log: [['change', 'activities', a.activity_id, a.status === 'approved' ? 'approved' : 'sent for approval', 'sent back']] };
    },
    'event.cancel'(c, q) { const a = mine(c, q); return { ops: [next(a, { status: 'cancelled' })], log: [['cancel', 'activities', a.activity_id, a.status, 'cancelled']] }; },
    'event.restore'(c, q) { const a = find(c, q); if (!may(c.db, a, c.me, c.role).edit) no('Only those who plan it bring it back.', 403); if (a.status !== 'cancelled') no('This event is not cancelled.', 409); return { ops: [next(a, { ...blank, status: 'planning' }), ...set(c, a, 'risk', { status: rows(c, 'activity_risks', a).length ? 'draft' : 'not started' })], log: [['change', 'activities', a.activity_id, 'cancelled', 'planning']] }; },
    /* For a mistake or a try. An event that was approved once is cancelled instead, so that the record stays */
    'event.remove'(c, q) { const a = find(c, q); if (!may(c.db, a, c.me, c.role).edit) no('Only those who plan it delete it.', 403); if (a.status !== 'planning' || a.sent_at) no('This event was sent or approved. Cancel it instead.', 409); const where = { activity_id: a.activity_id }; return { ops: TABLES.map(table => ({ table, where, put: [] })), log: [['cancel', 'activities', a.activity_id, a.title, 'Deleted']] }; },
  };
};
export const sentBack = (db, a) => db.T.activity_details.find(r => r.activity_id === a.activity_id && r.field === BACK)?.value ?? '';
