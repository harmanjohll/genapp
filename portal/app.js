import C from './config.js';
import { open, table, mins, addDays, dayOf } from './engine.js';

const $ = q => document.querySelector(q), main = $('#main'), box = $('#q');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const keep = { get: k => { try { return JSON.parse(sessionStorage.getItem('portal.' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('portal.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const short = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`, dd = d => `${dayOf(d)} ${short(d)}`;
const ap = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}.${t.slice(3)}${h < 12 ? 'am' : 'pm'}`; };
const many = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`, cap = s => s[0].toUpperCase() + s.slice(1), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

let db, ui = { day: null, all: false };
const realNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' }).slice(0, 16).split(' ');
const clock = () => !C.test || keep.get('real') ? realNow() : keep.get('clock') ?? C.clock;
const me = () => db.staff.get(keep.get('me')) ?? db.staff.get(first);
let first;

/* Links and names */
const L = (kind, id, text) => `<a href="#/${kind}/${encodeURIComponent(id)}">${esc(text)}</a>`;
const teacher = id => L('staff', id, db.staff.get(id)?.name ?? id), mail = s => s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : '';
const what = r => [r.title, r.level && r.level.replace(';', ', ')].filter(Boolean).join(' ');
/* A short gap is a break. A longer one may be a lesson the data is missing, so it is not called one */
const gapName = (from, to, who) => who === 'staff' ? 'Free' : mins(to) - mins(from) <= 40 ? 'Break' : 'No lesson found';
const unsure = '<p class="warn">The group list is not loaded for some subjects here. Where more than one group is possible, it says so.</p>';
const left = (r, t) => many(mins(r.end) - mins(t), 'min') + ' left';

/* Where a person is, in one line. Plain text, for lists */
const inWords = (x, who) => {
  if (x.state === 'off') return 'No school: ' + x.why;
  if (x.state === 'absent') return 'Absent today';
  if (x.state === 'left') return `Left school at ${ap(x.move.left_at)}`;
  if (x.state === 'leaving') return `Approved to leave at ${ap(x.move.time)}, not seen out yet`;
  if (x.state === 'none') return who === 'staff' ? 'No lessons today' : 'No lessons found';
  if (x.state === 'before') return `Starts at ${ap(x.next.start)}`;
  if (x.state === 'after') return `Lessons ended at ${ap(x.last)}`;
  if (x.state === 'gap') return `${gapName(x.from, x.next.start, who)} until ${ap(x.next.start)}`;
  const r = x.now[0], until = `until ${ap(r.end)}`; if (r.kind === 'school') return `${r.title} ${until}`;
  if (who === 'staff') return `${what(r)}, ${r.sitting}, ${until}`;
  return x.now.length > 1 || !r.sure ? `${x.now.map(what).join(' or ')}, ${x.now.length > 1 || r.staff.length > 1 ? 'one of ' + many(new Set(x.now.flatMap(n => n.staff)).size, 'group') : 'group not confirmed'}, ${until}` : `${what(r)} with ${and(r.staff.map(s => db.staff.get(s)?.name ?? s))}, ${until}`;
};
/* The same, as the large panel */
const panel = (x, who, t) => {
  const box = (top, head, more = '') => `<section class="now" aria-label="Now"><p class="t">${top}</p><h2>${head}</h2>${more}</section>`, next = x.next && `<p class="next">Next, at ${ap(x.next.start)}: ${esc(what(x.next))}${x.next.sitting ? ', ' + esc(x.next.sitting) : ''}${who === 'student' && x.next.sure && x.next.staff.length ? ' with ' + and(x.next.staff.map(teacher)) : ''}</p>`;
  if (x.state === 'off') return box('No school', esc(x.why));
  if (x.state === 'absent') return box('Today', 'Absent');
  if (x.state === 'left') return box('Now', `Left school at ${ap(x.move.left_at)}`, `<p>Approved by ${teacher(x.move.approved_by)}</p>`);
  if (x.state === 'leaving') return box('Now', 'Leaving early', `<p>Approved to leave at ${ap(x.move.time)} by ${teacher(x.move.approved_by)}. Not seen out at the gate yet.</p>`);
  if (x.state === 'none') return box('Today', who === 'staff' ? 'No lessons' : 'No lessons found');
  if (x.state === 'before') return box('Now', 'Not started', next);
  if (x.state === 'after') return box('Now', 'Lessons are over', `<p>The last one ended at ${ap(x.last)}.</p>`);
  if (x.state === 'gap') return box(`Now, until ${ap(x.next.start)}`, gapName(x.from, x.next.start, who), next);
  const r = x.now[0], end = next || '<p class="next">Nothing after this today.</p>', top = `Now, until ${ap(r.end)}. ${left(r, t)}`;
  if (r.kind === 'school') return box(top, esc(r.title), end);
  if (who === 'staff') return box(top, esc(what(r)), `<p>${seat(r)}</p>${end}`);
  const could = [...new Set(x.now.flatMap(n => n.staff))];
  return box(top, esc(x.now.map(what).join(' or ')), `<p>${x.now.length > 1 || !r.sure ? `Group not confirmed. ${could.length > 1 ? 'With one of' : 'Perhaps with'}: ${could.map(teacher).join(', ')}` : 'With ' + and(r.staff.map(teacher))}</p>${end}`);
};
const seat = r => { const n = new Set(r.groups.flatMap(g => (db.roll.get(g) ?? []).map(m => m.student_id))).size; return `${/^\d[AB]\d$/.test(r.sitting) ? L('class', r.sitting, r.sitting) : esc(r.sitting)}${n ? ', ' + many(n, 'student') : ''}`; };

/* A person's day as a list, with five days to choose from */
const week = d => { const out = []; for (let x = d; out.length < 5; x = addDays(x, 1)) if (!['Sat', 'Sun'].includes(dayOf(x))) out.push(x); return out; };
const lv = e => e.levels ? `Sec ${and(e.levels.split(';'))}` : '';
const note = (day, year) => {
  const mine = day.changed.filter(e => !year || !e.levels || e.levels.split(';').includes(year));
  return [day.home && 'Home Based Learning: students are at home and lessons are online.', ...mine.map(e => e.effect === 'swap' ? 'Timetable swap. Which day it follows is not in the data yet, so these lessons may be wrong.' : `${e.title}${e.levels ? ` (${lv(e)})` : ''}. Lessons may not run as shown.`)].filter(Boolean).map(x => `<p class="warn">${esc(x)}</p>`).join('');
};
const dayBlock = (title, rowsOn, who, year) => {
  const [d, t] = clock(), days = week(d), on = days.includes(ui.day) ? ui.day : days[0], info = db.day(on), rows = rowsOn(on), out = [];
  rows.forEach((r, i) => {
    const gap = i && mins(r.start) - Math.max(...rows.slice(0, i).map(x => mins(x.end)));
    if (gap > 0) out.push(`<li class="free"><time>${ap(rows[i - 1].end)} to ${ap(r.start)}</time><span>${gapName(rows[i - 1].end, r.start, who)}, ${gap} min</span></li>`);
    const now = on === d && r.start <= t && t < r.end;
    out.push(`<li${now ? ' class="on" aria-current="time"' : ''}><time>${ap(r.start)} to ${ap(r.end)}</time><span><b>${esc(what(r))}</b>${r.kind === 'school' ? '' : `<br><span class="mute">${who === 'staff' ? seat(r) : r.sure ? and(r.staff.map(teacher)) : r.staff.length > 1 ? `One of ${r.staff.length} groups` : 'Group not confirmed'}</span>`}</span></li>`);
  });
  return `<section><h2>${title}</h2><div class="days" role="group" aria-label="Choose a day">${days.map(x => { const i = db.day(x), n = rowsOn(x).filter(r => r.kind === 'lesson').length; return `<button type="button" data-day="${x}" aria-pressed="${x === on}"><b>${dayOf(x)} <small>${short(x)}</small></b><span>${i.school ? i.home ? 'Home Based Learning' : many(n, 'lesson') : 'No school'}</span></button>`; }).join('')}</div>
  ${note(info, year)}${who === 'student' && rows.some(r => !r.sure) ? unsure : ''}${info.school ? rows.length ? `<ol class="list day">${out.join('')}</ol>` : `<p class="mute">No lessons on ${LONG[info.dow]}.</p>` : `<p class="mute">No school on ${dd(on)}: ${esc(info.why)}.</p>`}</section>`;
};

/* Pieces of Today */
const dates = d => {
  const end = addDays(d, 13), rows = db.T.events.filter(e => (e.end_date || e.start_date) >= d && e.start_date <= end).sort((a, b) => a.start_date.localeCompare(b.start_date) || a.start.localeCompare(b.start));
  return `<section><h2>Dates, next two weeks</h2>${rows.length ? `<ul class="list">${rows.map(e => `<li><b>${e.start_date <= d && e.end_date > d ? `Today to ${dd(e.end_date)}` : e.start_date <= d ? 'Today' : e.end_date ? `${dd(e.start_date)} to ${dd(e.end_date)}` : dd(e.start_date)}</b>${e.start ? ', ' + ap(e.start) : ''}${e.audience === 'staff' ? ' <span class="tag">Staff only</span>' : ''}<br>${esc(e.title)}${e.levels ? ` <span class="mute">${lv(e)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="mute">Nothing in the next two weeks.</p>'}<p class="sub">Parents see these too, unless marked Staff only.</p></section>`;
};
const lateRow = (m, d) => { const n = db.late(m.student_id, d).length; return `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}<br><span class="mute">${ap(m.time)}, ${esc(m.reason === 'Others' ? m.other_reason : m.reason.toLowerCase())}</span></span><span class="mute">${nth(n)} time this term</span></li>`; };
const outState = m => m.left_at && m.left_at <= clock()[1] ? `Left at ${ap(m.left_at)}` : 'Not seen out yet';
const upTo = (type, d, t) => db.moves(d, type).filter(m => m.time <= t);
const myClass = (c, d, t, title = `My form class, ${L('class', c, c)}`) => {
  const late = upTo('LateArrival', d, t).filter(m => m.class_id === c), out = upTo('EarlyLeave', d, t).filter(m => m.class_id === c);
  return `<section><h2>${title}</h2>${late.length || out.length ? `<ul class="list names">${late.map(m => lateRow(m, d)).join('')}${out.map(m => `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}<br><span class="mute">Leaving early, ${esc(m.reason.toLowerCase())}</span></span><span class="mute">${outState(m)}</span></li>`).join('')}</ul>` : '<p class="mute">Nobody late and nobody leaving early so far today.</p>'}</section>`;
};
const school = (d, t) => {
  const late = upTo('LateArrival', d, t), out = upTo('EarlyLeave', d, t), who = m => `<td>${L('student', m.student_id, db.nameOf(m.student_id))}</td><td>${L('class', m.class_id, m.class_id)}</td>`;
  const often = db.T.students.map(s => [db.late(s.student_id, d).length, s]).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0]).slice(0, 8);
  return `<section><h2>Late today: ${late.length}</h2>${late.length ? `<div class="scroll"><table><thead><tr><th>Time</th><th>Student</th><th>Class</th><th>Reason</th><th>This term</th></tr></thead><tbody>${late.map(m => { const n = db.late(m.student_id, d).length; return `<tr><td>${ap(m.time)}</td>${who(m)}<td>${esc(m.other_reason || m.reason)}</td><td>${n}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="mute">Nobody so far.</p>'}</section>
  <section><h2>Leaving early today: ${out.length}</h2>${out.length ? `<div class="scroll"><table><thead><tr><th>Approved for</th><th>Student</th><th>Class</th><th>Approved by</th><th>Gate</th></tr></thead><tbody>${out.map(m => `<tr><td>${ap(m.time)}</td>${who(m)}<td>${teacher(m.approved_by)}</td><td>${outState(m)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">Nobody so far.</p>'}</section>
  ${often.length ? `<section><h2>Late most often this term</h2><ul class="list names">${often.map(([n, s]) => `<li><span>${L('student', s.student_id, db.nameOf(s.student_id))}, ${esc(s.class_id)}</span><b>${n}</b></li>`).join('')}</ul></section>` : ''}`;
};
const modules = `<section class="gap"><h2>Modules</h2><ul class="mods"><li><a href="../exadmin/"><b>Exam Admin</b>Plan and share weighted assessments</a></li><li><a href="../parents/"><b>Beatty for Parents</b>What parents see: dates, letters, guides</a></li><li><a href="../pathways.html"><b>Paths</b>Where students plan subjects and courses</a></li></ul><p class="mute">Still to come: Teacher Relief, Student Movement and Emergency Ops. To find a student, use the search box above.</p></section>`;

/* Pages */
const pages = {
  today() {
    const [d, t] = clock(), day = db.day(d), m = me(), c = db.formClass(m.staff_id), own = m.type !== 'office' && db.T.lessons.some(l => l.staff_id === m.staff_id), all = ['office', 'leader'].includes(m.type);
    return ['Today', `<h1>${LONG[day.dow]}, ${short(d)}</h1><p class="sub">${esc(m.name)}${day.term ? `. Term ${day.term}, Week ${day.week_no} (${day.week})` : ''}</p><div class="cols"><div>${own ? panel(db.whereStaff(m.staff_id, d, t), 'staff', t) + dayBlock('My lessons', x => db.staffDay(m.staff_id, x), 'staff') : day.school ? '' : panel({ state: 'off', why: day.why }, 'staff', t)}${all ? school(d, t) : ''}</div><div>${c ? myClass(c, d, t) : ''}${dates(d)}</div></div>${modules}`];
  },
  student(id) {
    const s = db.students.get(id); if (!s) return pages.lost(); const [d, t] = clock(), name = db.nameOf(id), c = db.classes.get(s.class_id), x = db.whereStudent(id, d, t), may = db.mayRead(me().staff_id, s.class_id), late = db.late(id, d), took = db.takes.get(id) ?? [];
    return [name, `<h1>${esc(name)}</h1><p class="sub">${L('class', s.class_id, s.class_id)}, index ${esc(s.index_no)}, code ${esc(id)}</p><div class="cols"><div>${panel(x, 'student', t)}${dayBlock('Lessons', y => db.studentDay(id, y), 'student', s.class_id[0])}<p class="mute">This follows the timetable. It does not know yet who is absent today.</p></div>
    <div><section><h2>Form teachers</h2><ul class="list">${[c?.ft1_id, c?.ft2_id].filter(Boolean).map(f => `<li>${teacher(f)}<br>${mail(db.staff.get(f))}</li>`).join('')}</ul></section>
    <section><h2>Subjects</h2>${took.length ? `<dl class="facts">${took.map(k => [db.subject(k.subjects), k.g_level]).sort((a, b) => !a[1] - !b[1] || a[0].localeCompare(b[0])).map(([n, g]) => `<dt>${esc(n)}</dt><dd>${g}</dd>`).join('')}</dl>` : '<p class="mute">The subject combination is not loaded yet.</p>'}</section>
    ${may ? `<section><h2>Late this term: ${late.length}</h2>${late.length ? `<ul class="list names">${[...late].reverse().map(m => `<li><span>${dd(m.date)}, ${ap(m.time)}</span><span class="mute">${esc(m.other_reason || m.reason)}</span></li>`).join('')}</ul>` : ''}</section>` : '<p class="mute">The late record is open to the form teachers, General Office and leaders.</p>'}</div></div>`];
  },
  staff(id) {
    const s = db.staff.get(id); if (!s) return pages.lost(); const [d, t] = clock(), c = db.formClass(id), own = db.T.lessons.some(l => l.staff_id === id);
    return [s.name, `<h1>${esc(s.name)}</h1><p class="sub">${esc(s.department || cap(s.type))}${c ? `. Form teacher of ${L('class', c, c)}` : ''}</p><div class="cols"><div>${own ? panel(db.whereStaff(id, d, t), 'staff', t) + dayBlock('Lessons', x => db.staffDay(id, x), 'staff') : '<p class="mute">No lessons in the timetable.</p>'}</div><div><section><h2>Contact</h2><p>${mail(s) || '<span class="mute">No email in the data yet.</span>'}</p></section></div></div>`];
  },
  class(id) {
    const c = db.classes.get(id); if (!c) return pages.lost(); const [d, t] = clock(), all = db.classList(id, d).map(s => [s, inWords(db.whereStudent(s.student_id, d, t))]), at = new Map(); for (const [, w] of all) at.set(w, (at.get(w) ?? 0) + 1);
    return [id, `<h1>${esc(id)}</h1><p class="sub">Sec ${id[0]}, TG${id[1]}. ${many(all.length, 'student')}</p><div class="cols"><div><section><h2>Now, at ${ap(t)}</h2>${note(db.day(d), id[0])}${all.some(([s]) => db.studentDay(s.student_id, d).some(r => !r.sure)) ? unsure : ''}<ul class="list names">${[...at].sort((a, b) => b[1] - a[1]).map(([w, n]) => `<li><span>${esc(w)}</span><b>${n}</b></li>`).join('')}</ul></section>
    <section><h2>Students</h2>${people(all.map(([s, w]) => ['student', s.student_id, db.nameOf(s.student_id), 'no. ' + s.index_no, w]))}</section></div>
    <div><section><h2>Form teachers</h2><ul class="list">${[c.ft1_id, c.ft2_id].filter(Boolean).map(f => `<li>${teacher(f)}<br>${mail(db.staff.get(f))}</li>`).join('')}</ul></section>${db.mayRead(me().staff_id, id) ? myClass(id, d, t, 'Late or leaving today') : ''}</div></div>`];
  },
  find(q) {
    const [d, t] = clock(), f = db.search(q, d), total = f.classes.length + f.staff.length + f.students.length, cut = ui.all ? 1e4 : 12;
    const part = (h, rows) => rows.length ? `<section><h2>${h}${rows.length > 1 ? `: ${rows.length}` : ''}</h2>${people(rows.slice(0, cut).map(r => r()))}${rows.length > cut ? `<button type="button" class="more" data-all>Show all ${rows.length}</button>` : ''}</section>` : '';
    const st = part('Students', f.students.map(s => () => ['student', s.student_id, db.nameOf(s.student_id), s.class_id, inWords(db.whereStudent(s.student_id, d, t))])), ad = part('Staff', f.staff.map(s => () => ['staff', s.staff_id, s.name, s.department || cap(s.type), db.T.lessons.some(l => l.staff_id === s.staff_id) ? inWords(db.whereStaff(s.staff_id, d, t), 'staff') : 'No lessons in the timetable'])), cl = part('Classes', f.classes.map(c => () => ['class', c, c, '', and([db.classes.get(c).ft1_id, db.classes.get(c).ft2_id].filter(Boolean).map(x => db.staff.get(x)?.name))]));
    $('#say').textContent = total ? many(total, 'result') : 'No results';
    return ['Search', `<h1>${total ? f.close ? 'No exact match. Close names' : 'Where they are now' : 'No match'}</h1><p class="sub">${total ? `${dd(d)}, ${ap(t)}` : `Nothing found for “${esc(q)}”. Try part of a name, a class such as 2A1, or a class and index number such as 2A1 5. Rooms are not in the data yet.`}</p><div class="cols"><div>${cl}${f.staff.length <= f.students.length ? ad + st : st + ad}</div></div>`];
  },
  lost: () => ['Not found', '<h1>Not found</h1><p class="sub">Nobody in the data has that code. Search by name or class above.</p>'],
};
const people = rows => `<ul class="list people">${rows.map(([k, id, name, more, w]) => `<li><a href="#/${k}/${encodeURIComponent(id)}"><span><b>${esc(name)}</b>${more ? ` <span class="mute">${esc(more)}</span>` : ''}</span><span>${esc(w)}</span></a></li>`).join('')}</ul>`;

/* The strip for trying the app as someone else, on another day. It goes when test is false */
function strip() {
  if (!C.test) return; const [d, t] = clock(), was = $('#strip details')?.open, m = me(), kinds = [['teacher', 'Teachers'], ['leader', 'Leaders'], ['office', 'General Office']], real = keep.get('real');
  $('#strip').innerHTML = `<details class="strip"${was ? ' open' : ''}><summary>Made up data. Showing ${dd(d)} ${d.slice(0, 4)}, ${ap(t)}${real ? ' (real time)' : ''}, as ${esc(m.name)}, ${m.type === 'office' ? 'General Office' : db.formClass(m.staff_id) ? 'form teacher' : m.type}. <u>Change</u></summary><div class="set"><label>Use it as<select data-set="me">${kinds.map(([k, n]) => `<optgroup label="${n}">${db.T.staff.filter(s => s.type === k).sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.staff_id}"${s === m ? ' selected' : ''}>${esc(s.name)}${db.formClass(s.staff_id) ? `, form teacher ${db.formClass(s.staff_id)}` : ''}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Date<input type="date" data-set="d" value="${d}" min="2027-01-01" max="2027-12-31"></label><label>Time<input type="time" data-set="t" value="${t}"></label><button type="button" data-real>${real ? 'Back to the test time' : 'Use the real time'}</button></div></details>`;
}

const route = () => { const [, page = '', id = ''] = location.hash.split('/'); let x = id; try { x = decodeURIComponent(id); } catch { /* keep as typed */ } return [pages[page] && page !== 'lost' ? page : 'today', x]; };
function render(move) {
  const [page, id] = route(), [title, html] = pages[page](id);
  document.title = page === 'today' ? 'Admin Portal' : `${title}, Admin Portal`; main.innerHTML = html; strip();
  if (page !== 'find') { if (move) box.value = ''; } else if (document.activeElement !== box) box.value = id;
  if (move && document.activeElement !== box) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => { ui = { day: null, all: false }; render(true); });
box.addEventListener('input', () => { const q = box.value.trim(), was = route()[0]; ui.all = false; const to = q ? '#/find/' + encodeURIComponent(q) : '#/'; if (was === 'find') history.replaceState(null, '', to); else history.pushState(null, '', to); render(); });
$('#find').addEventListener('submit', e => { e.preventDefault(); const a = main.querySelectorAll('.people a'); if (route()[0] === 'find' && a.length) { box.blur(); location.hash = a[0].getAttribute('href'); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-day],[data-all],[data-real]'); if (!b) return;
  if (b.dataset.day) { ui.day = b.dataset.day; render(); $(`[data-day="${ui.day}"]`)?.focus(); } else if ('all' in b.dataset) { ui.all = true; render(); } else { keep.set('real', !keep.get('real')); ui.day = null; render(); $('[data-real]').focus(); }
});
document.addEventListener('change', e => {
  const k = e.target.dataset.set; if (!k || !e.target.value) return; const [d, t] = clock();
  if (k === 'me') keep.set('me', e.target.value); else { keep.set('real', false); keep.set('clock', k === 'd' ? [e.target.value, t] : [d, e.target.value]); }
  ui.day = null; render(); $(`[data-set="${k}"]`).focus();
});

try {
  const got = await Promise.all(C.tables.map(async t => { const r = await fetch(`${C.data}${t}.csv`); if (!r.ok) throw new Error(t); return [t, table(await r.text())]; }));
  db = open(Object.fromEntries(got));
  // start as a form teacher who is teaching and has a late student, so there is something to see
  const [d, t] = C.clock, late = new Set(db.moves(d, 'LateArrival').map(m => m.class_id));
  first = (db.T.classes.filter(c => late.has(c.class_id)).flatMap(c => [c.ft1_id, c.ft2_id]).find(s => db.whereStaff(s, d, t).now[0]?.kind === 'lesson')) ?? db.T.staff[0].staff_id;
  render(); setInterval(() => { if (!C.test || keep.get('real')) { const open = document.activeElement; if (!open?.closest?.('#strip')) render(); } }, 6e4);
} catch (e) {
  main.innerHTML = '<h1>The data did not open</h1><p class="sub">Check the connection, then load the page again.</p>'; console.error(e);
}
