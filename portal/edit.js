/* The pages for one person at a time: add, change, mark as left. And the page where a Master Admin gives admin roles.
   app.js places them and hands over h: the data, the person using the app, and a way to save. The rules are in people.js. */
import { ADMIN, checkPerson, staffChange, studentChange, roleChange, isMaster, gone } from './people.js';
import { LESSONS, dateChange, checkDate } from './calendar.js';
import { apply } from './load.js';
import { structure } from './upload.js';

const TYPES = [['teacher', 'Teacher'], ['support', 'Support staff'], ['office', 'General Office'], ['relief', 'Relief teacher'], ['leader', 'School leader']], LEVELS = [['G3', 'G3'], ['G2', 'G2'], ['G1', 'G1'], ['', 'No level']];
const list = v => v ? v.split(';') : [], byName = (a, b) => a.name.localeCompare(b.name);
const opts = (esc, rows, on) => rows.map(([v, t]) => `<option value="${esc(v)}"${v === (on ?? '') ? ' selected' : ''}>${esc(t)}</option>`).join('');
const here = h => h.db.T.staff.filter(s => !gone(s, h.today)).sort(byName);

/* Every subject a student at this school takes now, as the lists name them, and every other subject on its own */
const subjectsOf = h => [...new Set([...h.db.T.student_subjects.map(r => r.subjects), ...h.db.T.subjects.map(s => s.subject_code)])].filter(c => !['MT', 'HMT', 'SE'].includes(c)).map(c => [c, h.db.subject(c)]).sort((a, b) => a[1].localeCompare(b[1]));
const classmates = (h, cls) => cls ? h.db.classList(cls, h.today).filter(s => h.db.T.student_subjects.some(r => r.student_id === s.student_id && !gone(r, h.today))).map(s => [s.student_id, `${s.index_no ? s.index_no + '. ' : ''}${h.db.nameOf(s.student_id)}`]) : [];
const subjectRow = (h, code, level, add) => `<li class="takes-row"${add ? ' data-added' : ` data-subject="${h.esc(code)}"`}>${add ? `<label class="vh" for="aos-add-${add}">Subject</label><select id="aos-add-${add}" data-new-subject>${opts(h.esc, [['', 'Choose a subject'], ...subjectsOf(h)], '')}</select>` : `<span>${h.esc(h.db.subject(code))}</span>`}<select data-level aria-label="${add ? 'Level' : `${h.esc(h.db.subject(code))}: level`}">${opts(h.esc, [...LEVELS, ...(add ? [] : [['-', 'Not taking it']])], level)}</select></li>`;

/* One date. What parents see is not changed here, and a date added here never reaches them */
function dateView(h, id) {
  const { db, esc, to, role, dd } = h, fresh = id === 'new', e = fresh ? undefined : db.T.events.find(x => x.event_id === id), depts = [...new Set([...db.T.staff.map(s => s.department), e?.department].filter(Boolean))].sort(), box = (label, inner, note = '') => `<label class="field"><span>${label}</span>${inner}${note ? `<small>${note}</small>` : ''}</label>`, put = (n, type, v) => `<input type="${type}" name="${n}" value="${esc(v ?? '')}">`;
  if (!role.data) return ['Not Open to You', '<h1>Not Open to You</h1><p class="sub">Leaders, the General Office and Data Admins add and change dates.</p>']; if (!fresh && !e) return null;
  if (e?.audience === 'everyone') return [e.title, `<h1>${esc(e.title)}</h1><p class="sub">${dd(e.start_date)}. Parents see this date too, so it is changed on Beatty for Parents first. It then comes here with the next version of the app.</p><p><a class="btn" href="${to('dates', e.start_date.slice(0, 7))}">Back to Calendar</a></p>`];
  return [fresh ? 'Add a Date' : 'Change a Date', `<h1>${fresh ? 'Add a Date' : 'Change a Date'}</h1><p class="sub">For staff only. Parents do not see it.${e?.source === 'calendar' ? ' This one came from the school calendar in Outlook. Change it there too, or the next load brings the old one back.' : ''}</p><form class="edit" data-edit="date" data-id="${esc(id)}" novalidate>
    <section><h2>What and When</h2><div class="fields">${box('What it is', `<input name="title" value="${esc(e?.title ?? '')}" autocomplete="off" maxlength="200" required>`, 'If it is for some levels only, say so, such as Sec 3 talk')}${box('First day', put('start_date', 'date', e?.start_date))}${box('Last day', put('end_date', 'date', e?.end_date), 'Only if it is more than one day')}${box('Starts', put('start', 'time', e?.start), 'Leave empty for the whole day')}${box('Ends', put('end', 'time', e?.end))}</div></section>
    <section><h2>Who and How</h2><div class="fields">${box('For', `<select name="department">${opts(esc, [['', 'All staff'], ...depts.map(d => [d, d])], e?.department)}</select>`)}${box('Lessons that day', `<select name="lessons">${opts(esc, LESSONS, e?.effect === 'swap' ? e.follows : e?.effect === 'closed' ? 'closed' : '')}</select>`)}${box('Details', `<textarea name="note" rows="4" maxlength="2000">${esc(e?.note ?? '')}</textarea>`, 'Such as the venue, or a link')}</div></section>
    <p class="warn" role="alert" data-edit-said hidden></p><p class="act-row"><button class="btn main-btn">${fresh ? 'Add' : 'Save'}</button>${fresh ? '' : '<button class="btn" name="remove" value="yes">Remove This Date</button>'}<a class="btn" href="${to('dates', ...(e ? [e.start_date.slice(0, 7)] : []))}">Cancel</a></p></form>`];
}

export function view(h, kind, id) {
  if (kind === 'date') return dateView(h, id);
  const { db, esc, to, role } = h, T = db.T, fresh = id === 'new', staff = kind === 'staff', p = fresh ? undefined : (staff ? db.staff : db.students).get(id);
  if (!role.data) return ['Not Open to You', '<h1>Not Open to You</h1><p class="sub">Leaders, the General Office and Data Admins add and change people.</p>'];
  if (!['staff', 'student'].includes(kind) || !fresh && !p) return null;
  const name = fresh ? '' : staff ? p.name : db.nameOf(id), title = fresh ? staff ? 'Add a Staff Member' : 'Add a Student' : `Change ${name}`, back = fresh ? to(staff ? 'teachers' : 'students') : to(kind, id), box = (label, inner, note = '') => `<label class="field"><span>${label}</span>${inner}${note ? `<small>${note}</small>` : ''}</label>`, text = (n, v = '', more = '') => `<input name="${n}" value="${esc(v)}" autocomplete="off" spellcheck="false" ${more}>`, pick = (n, rows, on) => `<select name="${n}">${opts(esc, rows, on)}</select>`;
  const last = fresh ? '' : `<section><h2>Leaving the School</h2><div class="fields">${box('Last day', `<input type="date" name="active_to" value="${esc(p.active_to)}">`, `After this day ${esc(name)} no longer shows${staff ? ' and cannot sign in' : ''}. Nothing is deleted: clear the date to bring them back.`)}</div></section>`;
  const foot = `<p class="warn" role="alert" data-edit-said hidden></p><p class="act-row"><button class="btn main-btn">${fresh ? 'Add' : 'Save'}</button><a class="btn" href="${back}">Cancel</a></p>`;
  let body;
  if (staff) {
    const people = [['', 'Nobody chosen'], ...here(h).filter(s => s.staff_id !== id).map(s => [s.staff_id, s.name])], heads = [['', 'Nobody chosen'], ...here(h).filter(s => /^(HOD|SH|LH|YH)\b/i.test(s.post) || s.staff_id === p?.ip_id || T.staff.some(x => x.ip_id === s.staff_id)).map(s => [s.staff_id, `${s.name}${s.post ? `, ${s.post}` : ''}`])], still = (rows, v) => !v || rows.some(r => r[0] === v) ? rows : [...rows, [v, db.staff.get(v)?.name ?? v]];
    const depts = [...new Set(T.staff.map(s => s.department).filter(Boolean))].sort(), types = role.master || p?.type === 'leader' ? TYPES : TYPES.slice(0, 4);
    body = `<section><h2>Who They Are</h2><div class="fields">${box('Name', text('name', p?.name, 'required'))}${box('Type of staff', pick('type', types, p?.type ?? 'teacher'))}${box('Designation', text('post', p?.post, 'list="aos-posts"'), 'Such as Teacher, HOD/Math or General Office')}${box('Department', pick('department', [['', 'None'], ...depts.map(d => [d, d])], p?.department))}${box('Form class', pick('class_id', [['', 'None'], ...T.classes.map(c => c.class_id).sort().map(c => [c, c])], fresh ? '' : db.formClass(id)))}</div><datalist id="aos-posts">${[...new Set(T.staff.map(s => s.post).filter(Boolean))].sort().map(x => `<option value="${esc(x)}">`).join('')}</datalist></section>
      <section><h2>Address</h2><div class="fields">${box('School email', text('email', p?.email, 'inputmode="email" autocapitalize="off"'), 'Everyone sees this one')}${box('Signs in with', text('login_email', p?.login_email, 'inputmode="email" autocapitalize="off"'), 'Only if it is another address, such as one at schools.gov.sg')}</div></section>
      <section><h2>Reports To</h2><div class="fields">${box('Reporting officer', pick('ro_id', still(people, p?.ro_id), p?.ro_id))}${box('Countersigning officer', pick('co_id', still(people, p?.co_id), p?.co_id))}${box('IP Head', pick('ip_id', still(p && heads.every(x => x[0] !== id) && p.ip_id === id ? [...heads, [id, p.name]] : heads, p?.ip_id), p?.ip_id))}</div></section>${last}`;
  } else {
    const mine = T.student_subjects.filter(r => r.student_id === id && !gone(r, h.today)).sort((a, b) => db.subject(a.subjects).localeCompare(db.subject(b.subjects)));
    body = `<section><h2>Who They Are</h2><div class="fields">${box('Name', text('name', name, 'required'))}${box('Class', `<select name="class_id" data-edit-class>${opts(esc, [['', 'Choose'], ...T.classes.map(c => c.class_id).sort().map(c => [c, c])], p?.class_id)}</select>`)}${box('Index number', text('index_no', p?.index_no, 'inputmode="numeric" maxlength="2"'))}</div></section>
      <section><h2>Subjects</h2>${mine.length ? '' : `<div class="fields">${box('Same subjects as', `<select name="like">${opts(esc, [['', p ? 'Choose a classmate' : 'Choose the class first'], ...classmates(h, p?.class_id)])}</select>`, 'The quickest way. Or add them one by one below, or leave them for the next subject combination file.')}</div>`}<ul class="list takes-list">${mine.map(r => subjectRow(h, r.subjects, r.g_level)).join('')}</ul><p><button type="button" class="more" data-add-subject>Add a subject</button></p></section>${last}`;
  }
  return [title, `<h1>${esc(title)}</h1>${fresh ? '' : `<p class="sub">Code ${esc(id)}. Every change is kept in the log, with your name.</p>`}<form class="edit" data-edit="${esc(kind)}" data-id="${esc(id)}" novalidate>${body}${foot}</form>`];
}

const MADE = { name: 'name', email: 'address', login_email: 'sign in address', department: 'department', subjects: 'subjects', type: 'type of staff', post: 'designation', duties: 'admin role', ip_id: 'IP Head', ro_id: 'reporting officer', co_id: 'countersigning officer', active_to: 'last day', class_id: 'class', index_no: 'index number', ft1_id: 'form teacher', ft2_id: 'form teacher', g_level: 'subject level', timetable_name: 'timetable name' };
/* What was changed lately, in plain words */
const story = (h, c) => {
  const { db } = h, code = c.record.split('|')[0], who = db.staff.get(c.by)?.name ?? 'Someone', whom = db.staff.get(code)?.name ?? (db.students.has(code) ? db.nameOf(code) : code), what = [...new Set((c.after || '').split('; ').map(x => MADE[x.split(':')[0]]).filter(Boolean))].join(', ');
  if (c.table === 'events' && c.action !== 'load' && !/load was undone/.test(c.after)) return `${who} ${{ add: 'added', change: 'changed', cancel: 'removed' }[c.action]} a date: ${c.after || c.before}`;
  return c.action === 'load' ? `${who} loaded: ${c.record}` : c.action === 'cancel' ? `${who} undid a load` : c.action === 'add' ? `${who} added ${c.table === 'student_subjects' ? `a subject for ${whom}` : whom}` : `${who} changed ${whom}${what ? `: ${what}` : ''}`;
};
export function admins(h) {
  const { db, esc, to, role, dd } = h, all = here(h);
  if (!role.master) return ['Admin Roles', '<h1>Admin Roles</h1><p class="sub">Only the Principal and the Master Admins give admin roles.</p>'];
  const block = d => {
    const [name, does, also] = ADMIN[d], has = all.filter(s => d === 'master' ? isMaster(s) : list(s.duties).includes(d)), can = all.filter(s => !has.includes(s));
    return `<section class="admin"><h2>${name}</h2><p class="mute">${does} ${also}</p>${has.length ? `<ul class="list">${has.map(s => `<li class="act-row"><span><a href="${to('staff', s.staff_id)}">${esc(s.name)}</a>${s.post ? ` <span class="mute">${esc(s.post)}</span>` : ''}</span>${list(s.duties).includes(d) ? `<button type="button" class="btn" data-role-off="${d}" data-who="${esc(s.staff_id)}" aria-label="Take ${name} from ${esc(s.name)}">Remove</button>` : '<span class="mute">Always</span>'}</li>`).join('')}</ul>` : '<p>Nobody yet.</p>'}
    <form class="act-row" data-role-on="${d}"><label class="field"><span class="vh">Give ${name} to</span><select name="who">${opts(esc, [['', 'Choose a person'], ...can.map(s => [s.staff_id, s.name])])}</select></label><button class="btn">Add</button></form></section>`;
  };
  const log = [...db.T.changes].filter(c => c.action === 'load' || c.action === 'cancel' && /load was undone/.test(c.after) || ['staff', 'students', 'student_names', 'student_subjects', 'classes', 'events'].includes(c.table)).slice(-12).reverse();
  return ['Admin Roles', `<h1>Admin Roles</h1><p class="sub">A role works as soon as you add it. Everyone else can still read, as before.</p><p class="warn" role="alert" data-edit-said hidden></p><div class="cols even"><div>${block('master')}${block('data')}${block('emergency')}</div><div>${block('exam')}${block('relief')}${block('gate')}</div></div>${log.length ? `<section><h2>Latest Changes</h2><ul class="list names">${log.map(c => `<li><span>${esc(story(h, c))}</span><span class="mute">${dd(c.at.slice(0, 10))}</span></li>`).join('')}</ul></section>` : ''}`];
}

const say = (root, why) => { const el = root.querySelector('[data-edit-said]'); if (!el) return; el.textContent = why; el.hidden = !why; if (why) el.scrollIntoView({ block: 'center' }); };
/* Looks at the change here first, so that a person hears at once what is wrong. Then it is saved, and the server looks again */
async function save(h, c, root, words) {
  if (c.why) return say(root, c.why); const S = await structure(), x = c.ops[0].table === 'events' ? { tables: apply({ ...h.db.T }, c.ops, S), ...checkDate(h.db.T, c.ops, { role: h.role, was: c.was }) } : checkPerson(h.db.T, c.ops, S, { role: h.role, today: h.today, trial: h.trial, was: c.was }); if (x.why) return say(root, x.why);
  const log = { table: 'changes', put: x.log.map((r, i) => ({ change_id: 'C' + String(h.db.T.changes.length + i + 1).padStart(6, '0'), at: h.at, by: h.who, ...r })) }, tables = { ...x.tables, changes: [...h.db.T.changes, ...log.put] };
  root.querySelectorAll('button').forEach(b => { b.disabled = true; });
  try { await h.save({ ops: h.source.shared ? c.ops : [...c.ops, log], was: c.was, tables }, words, c.id); } catch (e) { if (!e.say) console.error(e); root.querySelectorAll('button').forEach(b => { b.disabled = false; }); say(root, e.say ?? 'This could not be saved. Nothing was changed.'); }
}
export function submit(form, h, by) {
  const f = Object.fromEntries(new FormData(form)), root = form.closest('.main'), { edit, id, roleOn } = form.dataset; say(root, '');
  if (roleOn) return f.who ? save(h, roleChange(h.db.T, f.who, roleOn, true), root, `${h.db.staff.get(f.who).name}: ${ADMIN[roleOn][0]}`) : say(root, 'Choose a person first.');
  if (edit === 'date') { if (by?.name) f[by.name] = by.value; const c = dateChange(h.db.T, id, f), day = f.start_date || h.today; return save(h, { ...c, id: ['dates', day.slice(0, 7)] }, root, f.remove ? 'The date is removed' : id === 'new' ? 'The date is added, for staff only' : 'Saved'); }
  if (edit === 'student') f.subjects = [...form.querySelectorAll('.takes-row')].map(r => ({ subjects: r.dataset.subject ?? r.querySelector('[data-new-subject]').value, g_level: r.querySelector('[data-level]').value })).filter(r => r.subjects).map(r => ({ ...r, on: r.g_level !== '-' }));
  const c = (edit === 'staff' ? staffChange : studentChange)(h.db.T, id, f, h.today); return save(h, { ...c, id: [edit, c.id] }, root, id === 'new' ? `${f.name.trim()} is added` : 'Saved');
}
export const take = (b, h) => save(h, roleChange(h.db.T, b.dataset.who, b.dataset.roleOff, false), b.closest('.main'), `${h.db.staff.get(b.dataset.who).name} is no longer ${ADMIN[b.dataset.roleOff][0]}`);
let n = 0;
export function click(b, h) { const ul = b.closest('section').querySelector('.takes-list'); ul.insertAdjacentHTML('beforeend', subjectRow(h, '', 'G3', ++n)); ul.lastElementChild.querySelector('select').focus(); }
/** The classmates to copy subjects from follow the class. */
export function change(el, h) { const like = el.form.elements.like; if (like) like.innerHTML = opts(h.esc, [['', el.value ? 'Choose a classmate' : 'Choose the class first'], ...classmates(h, el.value)]); }
