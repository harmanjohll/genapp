/* My Class Lists: a teacher checks who sits in each of their teaching groups, once. The rules are in roster.js.
   Ticks are kept on the page until they are saved, so drawing it again never loses one. */
import { progress, roster, title, checkOf } from './roster.js';
import { btn, text } from './live/words.js';

const START = () => ({ id: '', on: null, q: '', paste: '', open: false, more: false, lost: [], undo: null });
let ui = START(); export const leave = () => { const undo = ui.undo; ui = START(); ui.undo = undo; };
const plain = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim(), size = (h, g) => (h.db.roll.get(g) ?? []).filter(m => !h.db.left(m.student_id)).length, by = (h, c) => c.checked_by === h.me?.staff_id ? 'you' : h.esc(h.db.staff.get(c.checked_by)?.name ?? 'someone');
const DUE = 'Checked: this list is right';

function all(h) {
  const { all, left } = progress(h.db, h.me?.staff_id, h.today); if (!all.length) return '<p class="mute">The timetable has no teaching groups for you.</p>';
  const row = g => { const c = checkOf(h.db, g.group_id), n = size(h, g.group_id); return `<li><a href="${h.to('lists', g.group_id)}"><span class="wide"><b>${h.esc(title(h.db, g))}</b><br><span class="mute">${c ? `${h.many(n, 'student')}. Checked by ${by(h, c)}, ${h.dd(c.checked_at.slice(0, 10))}` : h.db.testList(g.group_id) ? `${h.many(n, 'student')}, picked at random` : n ? `${h.many(n, 'student')} in the school’s list` : 'No list yet'}</span></span><span class="state${c || h.practice?.in ? '' : ' todo'}">${c ? 'Checked' : h.db.testList(g.group_id) ? 'Test list' : 'To check'}</span></a></li>`; };
  return `<p class="sub">The timetable says which groups you teach. It does not say who sits in them. Check each list once, and everyone can use it: timetables, relief, events and CoCher.</p>${h.practice?.in ? '' : undoLine(h)}<section><h2>${h.practice?.in ? 'Your Groups' : left.length ? `To Check: ${left.length} of ${all.length}` : `All ${all.length} Are Checked`}</h2><ul class="list jobs">${[...left, ...all.filter(g => !left.includes(g))].map(row).join('')}</ul></section>${h.db.formClass(h.me?.staff_id) ? `<p class="mute">Your form class, ${h.L('class', h.db.formClass(h.me.staff_id), h.db.formClass(h.me.staff_id))}, comes from the school’s class list. There is nothing to check.</p>` : ''}`;
}
const undoLine = h => ui.undo ? `<p class="last" role="group" aria-label="Your last change"><span>${h.esc(ui.undo.title)} is saved.</span>${btn('back', 'Undo')}</p>` : '';

const ticks = (h, r) => { if (ui.id !== r.g.group_id) { const undo = ui.undo; ui = START(); Object.assign(ui, { id: r.g.group_id, undo }); } return ui.on ??= new Set(r.start); };
function one(h, id) {
  const { db } = h; if (!db.groups.has(id) || !db.groupsNow(h.today).meets.has(id)) return '<p class="warn">This group is not in the timetable now.</p>';
  const r = roster(db, id, h.today), on = ticks(h, r), trial = !!h.practice?.in, may = !trial && (h.role.data || r.teachers.includes(h.me?.staff_id)), pool = [...r.rows, ...[...on].filter(s => !r.rows.some(x => x.s.student_id === s)).map(s => ({ s: db.students.get(s) }))], free = pool.filter(x => !x.other), kept = pool.filter(x => x.other), classes = [...new Set(free.map(x => x.s.class_id))].sort();
  const box = ({ s }) => `<li><label><input type="checkbox" data-lv-keep="s.${h.esc(s.student_id)}"${on.has(s.student_id) ? ' checked' : ''}${may ? '' : ' disabled'}><span>${s.index_no}. ${h.esc(db.nameOf(s.student_id))}</span></label></li>`, who = g => h.esc(db.staff.get(db.groupsNow(h.today).meets.get(g)?.[0]?.staff_id)?.name ?? 'another teacher');
  const q = ui.q.trim().toLowerCase(), short = r.held.size > 0, shown = short ? free.filter(x => r.held.has(x.s.student_id) || on.has(x.s.student_id) && !r.rows.some(y => y.s === x.s)) : free, rest = free.filter(x => !shown.includes(x)), found = q.length > 1 ? db.T.students.filter(s => !db.left(s.student_id) && r.levels.has(s.class_id[0]) && !pool.some(x => x.s === s) && db.nameOf(s.student_id).toLowerCase().includes(q)).slice(0, 6) : [], same = on.size === r.held.size && [...on].every(s => r.held.has(s));
  return `<h1>${h.esc(r.title)}</h1><p class="sub">${db.testList(id) ? 'A test list, picked at random for the practice. It is not real.' : r.check ? `Checked by ${by(h, r.check)}, ${h.dd(r.check.checked_at.slice(0, 10))}.` : r.held.size ? 'This list came from the school. Look through the names. Untick anyone who is not in your group.' : r.start.size ? 'Ticked: those who can be in no other group. Tick the rest of your class.' : 'These students take this subject and could be in your group. Tick the ones who are.'}</p>
  ${may && !r.check && !short && free.length > on.size ? `<details class="paste"${ui.open ? ' open' : ''}><summary data-lv="paste">Paste your class list instead</summary><form data-lv-form="paste"><label class="field"><span>One name on each line, from Excel, Word or an email</span><textarea name="paste" data-lv-keep="paste" rows="5">${h.esc(ui.paste)}</textarea></label><p class="act-row"><button class="btn">Tick These Names</button></p></form></details>` : ''}${ui.lost.length ? `<p class="warn" role="status">Not found at this level: ${ui.lost.map(h.esc).join(', ')}. Look for them by name below.</p>` : ''}
  ${classes.map(k => { const rows = shown.filter(x => x.s.class_id === k), full = rows.every(x => on.has(x.s.student_id)); if (!rows.length) return ''; return `<section><div class="act-row"><h2>${h.esc(k)}: ${rows.filter(x => on.has(x.s.student_id)).length} of ${rows.length}</h2>${may && !short ? text('class', `${full ? 'Clear' : 'Tick'} all<span class="vh"> of ${h.esc(k)}</span>`, `data-k="${h.esc(k)}"`) : ''}</div><ul class="list pick tall">${rows.map(box).join('')}</ul></section>`; }).join('') || '<p class="mute">No student at this level takes this subject in the data.</p>'}
  ${short && rest.length && may ? `<details class="paste"${ui.more ? ' open' : ''}><summary data-lv="more">Somebody is missing? ${h.many(rest.length, 'other student')} could be in this group${rest.some(x => on.has(x.s.student_id)) ? `, ${rest.filter(x => on.has(x.s.student_id)).length} ticked` : ''}</summary><ul class="list pick tall">${rest.map(x => box(x).replace('</span></label>', ` <span class="mute">${h.esc(x.s.class_id)}</span></span></label>`)).join('')}</ul></details>` : ''}
  ${kept.length ? `<details><summary>In another checked list at the same time: ${kept.length}</summary><ul class="list">${kept.map(x => `<li>${h.esc(db.nameOf(x.s.student_id))} <span class="mute">${h.esc(x.s.class_id)}, with ${who(x.other)}</span></li>`).join('')}</ul></details>` : ''}
  ${may ? `<section><label class="find">${short ? 'Or find' : 'Somebody is missing? Find'} them by name<input type="search" data-lv-keep="q" value="${h.esc(ui.q)}" autocomplete="off"></label>${q.length > 1 ? found.length ? `<ul class="list pick">${found.map(s => `<li><label><input type="checkbox" data-lv-keep="s.${h.esc(s.student_id)}"><span>${h.esc(db.nameOf(s.student_id))} <span class="mute">${h.esc(s.class_id)}</span></span></label></li>`).join('')}</ul>` : '<p class="mute">Nobody else by that name at this level.</p>' : ''}</section>
  <div class="send"><p class="mute">${r.check ? 'Change it here when a student joins or leaves your group.' : 'I have checked this list against my class.'}</p>${btn('save', !on.size ? 'Tick Your Students' : r.check && same ? `${h.many(on.size, 'student')}, checked` : `This List Is Right: ${h.many(on.size, 'Student')}`, on.size && !(r.check && same) ? '' : 'disabled', 'main-btn')}</div>` : `<p class="mute">${trial ? 'Class lists are always real, so they cannot be changed in a practice. Leave the practice first, then check yours.' : 'Only the teacher of this group, or the General Office, can change this list.'}</p>`}`;
}
export const view = (h, id) => id ? one(h, id) : all(h);
export const heading = (h, id) => id && h.db.groups.has(id) ? title(h.db, h.db.groups.get(id)) : 'My Class Lists';

const save = async (h, id, students, checked, words) => { const r = roster(h.db, id, h.today), before = { id, title: r.title, students: [...r.held], checked: !!r.check }; if (!await h.run('roster', { group_id: id, students, checked, was: r.check?.checked_at ?? '' }, words)) return; ui = START(); return before; };
export const ACT = {
  paste: () => { ui.open = !ui.open; },
  more: () => { ui.more = !ui.more; },
  class: (h, { k }) => { const r = roster(h.db, ui.id, h.today), rows = r.rows.filter(x => x.s.class_id === k && !x.other).map(x => x.s.student_id), full = rows.every(s => ui.on.has(s)); for (const s of rows) if (full) ui.on.delete(s); else ui.on.add(s); h.draw(); },
  save: async h => { const was = await save(h, ui.id, [...ui.on], true, DUE); if (was) { ui.undo = was; h.go('lists'); } },
  back: async h => { const u = ui.undo; if (u && await save(h, u.id, u.students, u.checked, 'Undone')) { ui.undo = null; h.draw(); } },
};
export const SEND = {
  /* Names come with numbers, classes and commas around them. A line counts when all the words of one student's name are in it, and of no other student's */
  paste: (h, f) => {
    ui.paste = f.paste.value; const r = roster(h.db, ui.id, h.today), at = h.db.T.students.filter(s => !h.db.left(s.student_id) && r.levels.has(s.class_id[0])).map(s => [s, plain(h.db.nameOf(s.student_id)).split(' ')]), busy = new Set(r.rows.filter(x => x.other).map(x => x.s.student_id)), lost = []; let n = 0;
    for (const line of ui.paste.split(/\n/).map(x => x.trim()).filter(x => /[a-z]{2}/i.test(x))) {
      const said = ` ${plain(line)} `, has = new Set(said.trim().split(' ')), room = line.toUpperCase().match(/\b[1-5][A-Z]\d\b/)?.[0]; let fit = at.filter(([, w]) => w.every(x => has.has(x)));
      // more than one: the longest name, then the one with its words in this order, then the one in the class on the same line
      for (const keep of [([, w]) => w.length === Math.max(...fit.map(x => x[1].length)), ([, w]) => said.includes(` ${w.join(' ')} `), ([s]) => s.class_id === room]) if (fit.length > 1) { const less = fit.filter(keep); if (less.length) fit = less; }
      if (fit.length === 1 && !busy.has(fit[0][0].student_id)) { n += !ui.on.has(fit[0][0].student_id); ui.on.add(fit[0][0].student_id); } else lost.push(line.slice(0, 60));
    }
    ui.lost = lost; if (n) { ui.paste = ''; ui.open = false; } h.tell(`${h.many(n, 'student')} ticked`); h.draw();
  },
};
export const input = (h, el) => { const k = el.dataset.lvKeep; if (k === 'q') { ui.q = el.value; h.draw(); } else if (k === 'paste') ui.paste = el.value; };
export const changed = (h, el) => { const s = el.dataset.lvKeep?.match(/^s\.(.+)$/)?.[1]; if (!s) return; if (el.checked) ui.on.add(s); else ui.on.delete(s); h.draw(); };
