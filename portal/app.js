/* Admin One-Stop: the pages, as one block that is placed inside another page.
   index.html places it for testing. CoCher will place it at its own Admin address. It touches nothing outside the box it is given.
     const stop = mount(box, { source, user, base, routed, test, clock, home });   stop() takes it away again */
import { open, mins, addDays, dayOf } from './engine.js';

let C, host, main, box, db, first, ui = {};
const $ = q => host.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const keep = { get: k => { try { return JSON.parse(sessionStorage.getItem('portal.' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('portal.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const short = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`, dd = d => `${dayOf(d)} ${short(d)}`;
const ap = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}.${t.slice(3)}${h < 12 ? 'am' : 'pm'}`; };
const many = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`, cap = s => s[0].toUpperCase() + s.slice(1), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

const realNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' }).slice(0, 16).split(' ');
const clock = () => !C.test || keep.get('real') ? realNow() : keep.get('clock') ?? C.clock;
const me = () => db.staff.get(C.test ? keep.get('me') ?? first : C.user) ?? db.T.staff.find(s => s.email && s.email.toLowerCase() === String(C.user ?? '').toLowerCase());

/* Links and names */
const to = (...parts) => C.base + '/' + parts.map(encodeURIComponent).join('/');
const L = (kind, id, text) => `<a href="${to(kind, id)}">${esc(text)}</a>`;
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
  if (x.state === 'out') return `Out at ${x.activity.title}${x.until < '23' ? ` until ${ap(x.until)}` : ''}`;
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
  const box = (top, head, more = '') => `<section class="here" aria-label="Now"><p class="top-line">${top}</p><h2>${head}</h2>${more}</section>`, next = x.next && `<p class="next">Next, at ${ap(x.next.start)}: ${esc(what(x.next))}${x.next.sitting ? ', ' + esc(x.next.sitting) : ''}${who === 'student' && x.next.sure && x.next.staff.length ? ' with ' + and(x.next.staff.map(teacher)) : ''}</p>`;
  if (x.state === 'off') return box('No school', esc(x.why));
  if (x.state === 'absent') return box('Today', 'Absent');
  if (x.state === 'out') return box(x.until < '23' ? `Now, until ${ap(x.until)}` : 'Today', 'Out of school', `<p>${L('events', x.activity.activity_id, x.activity.title)}${x.activity.venue ? ', ' + esc(x.activity.venue) : ''}</p>`);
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
    out.push(`<li${now ? ' class="cur" aria-current="time"' : ''}><time>${ap(r.start)} to ${ap(r.end)}</time><span><b>${esc(what(r))}</b>${r.kind === 'school' ? '' : `<br><span class="mute">${who === 'staff' ? seat(r) : r.sure ? and(r.staff.map(teacher)) : r.staff.length > 1 ? `One of ${r.staff.length} groups` : 'Group not confirmed'}</span>`}</span></li>`);
  });
  return `<section><h2>${title}</h2><div class="days" role="group" aria-label="Choose a day">${days.map(x => { const i = db.day(x), n = rowsOn(x).filter(r => r.kind === 'lesson').length; return `<button type="button" data-day="${x}" aria-pressed="${x === on}"><b>${dayOf(x)} <small>${short(x)}</small></b><span>${i.school ? i.home ? 'Home Based Learning' : many(n, 'lesson') : 'No school'}</span></button>`; }).join('')}</div>
  ${note(info, year)}${who === 'student' && rows.some(r => !r.sure) ? unsure : ''}${info.school ? rows.length ? `<ol class="list day">${out.join('')}</ol>` : `<p class="mute">No lessons on ${LONG[info.dow]}.</p>` : `<p class="mute">No school on ${dd(on)}: ${esc(info.why)}.</p>`}</section>`;
};

/* Pieces of Today */
const dates = d => {
  const end = addDays(d, 13), w = me(), rows = db.T.events.filter(e => (!e.department || e.department === w?.department || w?.type === 'leader') && (e.end_date || e.start_date) >= d && e.start_date <= end).sort((a, b) => a.start_date.localeCompare(b.start_date) || a.start.localeCompare(b.start));
  return `<section><h2>Dates, next two weeks</h2>${rows.length ? `<ul class="list">${rows.map(e => `<li><b>${e.start_date <= d && e.end_date > d ? `Today to ${dd(e.end_date)}` : e.start_date <= d ? 'Today' : e.end_date ? `${dd(e.start_date)} to ${dd(e.end_date)}` : dd(e.start_date)}</b>${e.start ? ', ' + ap(e.start) : ''}${e.audience === 'staff' ? ` <span class="tag">${esc(e.department || 'Staff only')}</span>` : ''}<br>${esc(e.title)}${e.levels ? ` <span class="mute">${lv(e)}</span>` : ''}</li>`).join('')}</ul>` : '<p class="mute">Nothing in the next two weeks.</p>'}<p class="sub">Parents see these too, unless marked Staff only or with a department.</p></section>`;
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

/* What there is, and what is still to come. The addresses of official forms and tools are data, in links.csv */
const HERE = [['teachers', 'Find a Teacher', 'Who in a department is free, now or on any date'], ['free', 'Common Free Time', 'When you and your colleagues are all free'], ['events', 'Events', 'Learning journeys, competitions and camps: tasks, who goes, lessons affected'], ['org', 'Org Chart', 'Who reports to whom']];
const APPS = [['../exadmin/', 'Exam Admin', 'Plan and share weighted assessments'], ['../parents/', 'Beatty for Parents', 'What parents see: dates, letters, guides'], ['../pathways.html', 'Paths', 'Where students plan subjects and courses']];
const NEXT = [['Teacher Relief', 'Cover lessons when staff are away'], ['Student Movement', 'Record who comes late and who leaves early'], ['Emergency Ops', 'Support the headcount'], ['Resource Inventory', 'Department equipment. An empty card in CoCher today'], ['MOE Circulars', 'Links only. An empty card in CoCher today']];
const card = (url, name, note, out) => `<li><a href="${esc(url)}"${out ? ' target="_blank" rel="noopener"' : ''}><b>${esc(name)}</b>${esc(note)}</a></li>`;
const links = kind => db.T.links.filter(l => l.kind === kind && /^https:\/\//.test(l.url)).sort((a, b) => a.position - b.position).map(l => card(l.url, l.title, l.note, true)).join('');
const mailAll = (ids, subject) => { const to = [...new Set(ids)].map(i => db.staff.get(i)?.email).filter(Boolean); return to.length ? `<p><a class="btn" href="mailto:?bcc=${to.map(encodeURIComponent).join(',')}&subject=${encodeURIComponent(subject)}">Email ${many(to.length, 'teacher')}</a></p>` : ''; };
const slots = a => a.length ? `<ul class="slots">${a.map(f => `<li>${ap(f.start)} to ${ap(f.end)}</li>`).join('')}</ul>` : '<span class="mute">None of 30 minutes or more</span>';
const okDate = x => /^\d{4}-\d\d-\d\d$/.test(x ?? '') && !isNaN(Date.parse(x)) ? x : null;
const dayNote = i => i.school ? note(i) : `<p class="warn">No school on ${dd(i.date)}: ${esc(i.why)}.</p>`;
const freeMeans = '<p class="mute">Free means free of lessons and events. Meetings, duties and relief are not in the data.</p>';
const when = a => `${dd(a.start_date)}${a.end_date ? ` to ${dd(a.end_date)}` : ''}${a.start ? `, ${ap(a.start)}${a.end ? ` to ${ap(a.end)}` : ''}` : ''}`;
const person = (s, n = 0) => { const line = `${L('staff', s.staff_id, s.name)} <span class="mute">${esc(s.post || s.department || cap(s.type))}</span>`; return s.team.length ? `<li><details${n < 1 || ui.all ? ' open' : ''}><summary>${line} <span class="count">${s.team.length}</span></summary><ul>${s.team.map(x => person(x, n + 1)).join('')}</ul></details></li>` : `<li>${line}</li>`; };

/* Pages */
const pages = {
  today() {
    const [d, t] = clock(), day = db.day(d), m = me(); if (!m) return ['Today', `<h1>${LONG[day.dow]}, ${short(d)}</h1><p class="warn">Your address is not in the staff list, so there is no timetable to show. Search still works.</p><div class="cols"><div>${dates(d)}</div></div>`];
    const c = db.formClass(m.staff_id), own = m.type !== 'office' && db.T.lessons.some(l => l.staff_id === m.staff_id), all = ['office', 'leader'].includes(m.type);
    return ['Today', `<h1>${LONG[day.dow]}, ${short(d)}</h1><p class="sub">${esc(m.name)}${day.term ? `. Term ${day.term}, Week ${day.week_no} (${day.week})` : ''}</p><div class="cols"><div>${own ? panel(db.whereStaff(m.staff_id, d, t), 'staff', t) + dayBlock('My lessons', x => db.staffDay(m.staff_id, x), 'staff') : day.school ? '' : panel({ state: 'off', why: day.why }, 'staff', t)}${all ? school(d, t) : ''}</div><div>${c ? myClass(c, d, t) : ''}${dates(d)}</div></div>`];
  },
  student(id) {
    const s = db.students.get(id); if (!s) return pages.lost(); const [d, t] = clock(), name = db.nameOf(id), c = db.classes.get(s.class_id), x = db.whereStudent(id, d, t), may = db.mayRead(me()?.staff_id, s.class_id), late = db.late(id, d), took = db.takes.get(id) ?? [];
    return [name, `<h1>${esc(name)}</h1><p class="sub">${L('class', s.class_id, s.class_id)}, index ${esc(s.index_no)}, code ${esc(id)}</p><div class="cols"><div>${panel(x, 'student', t)}${dayBlock('Lessons', y => db.studentDay(id, y), 'student', s.class_id[0])}<p class="mute">This follows the timetable. It does not know yet who is absent today.</p></div>
    <div><section><h2>Form teachers</h2><ul class="list">${[c?.ft1_id, c?.ft2_id].filter(Boolean).map(f => `<li>${teacher(f)}<br>${mail(db.staff.get(f))}</li>`).join('')}</ul></section>
    <section><h2>Subjects</h2>${took.length ? `<dl class="takes">${took.map(k => [db.subject(k.subjects), k.g_level]).sort((a, b) => !a[1] - !b[1] || a[0].localeCompare(b[0])).map(([n, g]) => `<dt>${esc(n)}</dt><dd>${g}</dd>`).join('')}</dl>` : '<p class="mute">The subject combination is not loaded yet.</p>'}</section>
    ${may ? `<section><h2>Late this term: ${late.length}</h2>${late.length ? `<ul class="list names">${[...late].reverse().map(m => `<li><span>${dd(m.date)}, ${ap(m.time)}</span><span class="mute">${esc(m.other_reason || m.reason)}</span></li>`).join('')}</ul>` : ''}</section>` : '<p class="mute">The late record is open to the form teachers, General Office and leaders.</p>'}</div></div>`];
  },
  staff(id) {
    const s = db.staff.get(id); if (!s) return pages.lost(); const [d, t] = clock(), c = db.formClass(id), own = db.T.lessons.some(l => l.staff_id === id);
    return [s.name, `<h1>${esc(s.name)}</h1><p class="sub">${s.post ? esc(s.post) + '. ' : ''}${s.department ? L('teachers', s.department, s.department) : cap(s.type)}${c ? `. Form teacher of ${L('class', c, c)}` : ''}</p><div class="cols"><div>${own ? panel(db.whereStaff(id, d, t), 'staff', t) + dayBlock('Lessons', x => db.staffDay(id, x), 'staff') : '<p class="mute">No lessons in the timetable.</p>'}</div><div><section><h2>Contact</h2><p>${mail(s) || '<span class="mute">No email in the data yet.</span>'}</p>${s.ro_id && db.staff.has(s.ro_id) ? `<p class="mute">Reports to ${teacher(s.ro_id)}</p>` : ''}</section>${own && me() && id !== me().staff_id ? `<section><h2>To meet</h2><p><a href="${to('free', id)}">See when you are both free</a></p></section>` : ''}</div></div>`];
  },
  class(id) {
    const c = db.classes.get(id); if (!c) return pages.lost(); const [d, t] = clock(), all = db.classList(id, d).map(s => [s, inWords(db.whereStudent(s.student_id, d, t))]), at = new Map(); for (const [, w] of all) at.set(w, (at.get(w) ?? 0) + 1);
    return [id, `<h1>${esc(id)}</h1><p class="sub">Sec ${id[0]}, TG${id[1]}. ${many(all.length, 'student')}</p><div class="cols"><div><section><h2>Now, at ${ap(t)}</h2>${note(db.day(d), id[0])}${all.some(([s]) => db.studentDay(s.student_id, d).some(r => !r.sure)) ? unsure : ''}<ul class="list names">${[...at].sort((a, b) => b[1] - a[1]).map(([w, n]) => `<li><span>${esc(w)}</span><b>${n}</b></li>`).join('')}</ul></section>
    <section><h2>Students</h2>${people(all.map(([s, w]) => ['student', s.student_id, db.nameOf(s.student_id), 'no. ' + s.index_no, w]))}</section></div>
    <div><section><h2>Form teachers</h2><ul class="list">${[c.ft1_id, c.ft2_id].filter(Boolean).map(f => `<li>${teacher(f)}<br>${mail(db.staff.get(f))}</li>`).join('')}</ul></section>${db.mayRead(me()?.staff_id, id) ? myClass(id, d, t, 'Late or leaving today') : ''}</div></div>`];
  },
  find(q) {
    const [d, t] = clock(), f = db.search(q, d), total = f.departments.length + f.classes.length + f.staff.length + f.students.length, cut = ui.all ? 1e4 : 12;
    const part = (h, rows) => rows.length ? `<section><h2>${h}${rows.length > 1 ? `: ${rows.length}` : ''}</h2>${people(rows.slice(0, cut).map(r => r()))}${rows.length > cut ? `<button type="button" class="more" data-all>Show all ${rows.length}</button>` : ''}</section>` : '';
    const st = part('Students', f.students.map(s => () => ['student', s.student_id, db.nameOf(s.student_id), s.class_id, inWords(db.whereStudent(s.student_id, d, t))])), ad = part('Staff', f.staff.map(s => () => ['staff', s.staff_id, s.name, s.department || cap(s.type), db.T.lessons.some(l => l.staff_id === s.staff_id) ? inWords(db.whereStaff(s.staff_id, d, t), 'staff') : 'No lessons in the timetable'])), cl = part('Classes', f.classes.map(c => () => ['class', c, c, '', and([db.classes.get(c).ft1_id, db.classes.get(c).ft2_id].filter(Boolean).map(x => db.staff.get(x)?.name))]));
    const dp = part('Departments', f.departments.map(x => () => ['teachers', x, x, '', many(db.T.staff.filter(s => s.department === x).length, 'person', 'people')]));
    $('.say').textContent = total ? many(total, 'result') : 'No results';
    return ['Search', `<h1>${total ? f.close ? 'No exact match. Close names' : 'Where they are now' : 'No match'}</h1><p class="sub">${total ? `${dd(d)}, ${ap(t)}` : `Nothing found for “${esc(q)}”. Try part of a name, a class such as 2A1, or a class and index number such as 2A1 5. Rooms are not in the data yet.`}</p><div class="cols"><div>${dp}${cl}${f.staff.length <= f.students.length ? ad + st : st + ad}</div></div>`];
  },
  teachers(id, on) {
    const [d, t] = clock(), all = db.departments(d), dept = all.includes(id) ? id : all.includes(me()?.department) ? me().department : all[0], day = okDate(on) ?? d, info = db.day(day), now = day === d;
    const rows = db.T.staff.filter(s => s.department === dept && (!s.active_to || day <= s.active_to)).map(s => { const has = db.hasLessons(s.staff_id), x = has && db.whereStaff(s.staff_id, d, t), mine = has ? db.staffDay(s.staff_id, day).filter(r => r.kind === 'lesson') : []; return { s, has, x, n: mine.length, m: mine.reduce((a, r) => a + mins(r.end) - mins(r.start), 0), free: has && info.school ? db.free([s.staff_id], day) : [], at: !has ? 3 : now && ['lesson', 'out'].includes(x.state) ? 2 : 1 }; }).sort((a, b) => a.at - b.at || a.s.name.localeCompare(b.s.name));
    return ['Find a Teacher', `<h1>Find a Teacher</h1><div class="pick-row"><label>Department<select data-go="teachers">${all.map(x => `<option${x === dept ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label>Date<input type="date" data-on="teachers" value="${day}"></label></div>
    <section>${dayNote(info)}${info.school ? `<div class="scroll"><table class="wide"><thead><tr><th>Name</th>${now ? `<th>Now, ${ap(t)}</th>` : ''}<th>Free on ${dd(day)}</th><th>Teaching</th></tr></thead><tbody>${rows.map(r => `<tr><td>${teacher(r.s.staff_id)}${r.s.post ? `<br><span class="mute">${esc(r.s.post)}</span>` : ''}</td>${!r.has ? `<td colspan="${now ? 3 : 2}" class="mute">No timetable in the data</td>` : `${now ? `<td>${r.at === 1 ? '<b>Free.</b> ' : ''}${esc(inWords(r.x, 'staff').replace(/^Free (until)/, (_, u) => cap(u)))}</td>` : ''}<td>${slots(r.free)}</td><td>${r.n ? `${many(r.n, 'lesson')}<br><span class="mute">${Math.floor(r.m / 60) ? Math.floor(r.m / 60) + ' h ' : ''}${r.m % 60 ? r.m % 60 + ' min' : ''}</span>` : 'None'}</td>`}</tr>`).join('')}</tbody></table></div>${freeMeans}` : ''}</section>`];
  },
  free(id, on) {
    const [d] = clock(), m = me(), start = okDate(on) ?? d, self = m && db.hasLessons(m.staff_id) ? [m.staff_id] : [], ids = id.split(',').filter(x => db.staff.has(x) && x !== self[0]), q = (ui.q ?? '').trim().toLowerCase();
    const all = db.T.staff.filter(s => db.hasLessons(s.staff_id) && s.staff_id !== self[0] && (!q || `${s.name} ${s.department}`.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
    return ['Common Free Time', `<h1>Common Free Time</h1><p class="sub">Choose colleagues to see when ${self.length ? 'you are all' : 'they are all'} free.</p><div class="cols even"><div><section><h2>${ids.length ? many(ids.length, 'colleague') + ' chosen' : 'Colleagues'}</h2>${ids.length ? `<ul class="chosen">${ids.map(x => `<li><button type="button" data-pick="${x}" aria-label="Remove ${esc(db.staff.get(x).name)}">${esc(db.staff.get(x).name)}<span aria-hidden="true"> ×</span></button></li>`).join('')}</ul>` : ''}
    <label class="find">Name or department<input type="search" data-filter value="${esc(ui.q ?? '')}" autocomplete="off"></label><ul class="list pick">${all.map(s => `<li><label><input type="checkbox" data-pick="${s.staff_id}"${ids.includes(s.staff_id) ? ' checked' : ''}><span>${esc(s.name)} <span class="mute">${esc(s.department)}</span></span></label></li>`).join('') || '<li class="mute">Nobody by that name.</li>'}</ul></section></div>
    <div><section><h2>${ids.length ? self.length ? 'When you are all free' : 'When they are all free' : 'Five school days'}</h2>${ids.length ? `<ul class="list">${week(start).map(x => { const i = db.day(x); return `<li><b>${dd(x)}</b>${i.school ? `${i.changed.length || i.home ? ' <span class="tag">Lessons may change</span>' : ''} ${slots(db.free([...self, ...ids], x))}` : ` <span class="mute">${esc(i.why)}</span>`}</li>`; }).join('')}</ul><p class="pair">${start > d ? `<a href="${to('free', ids.join(','), addDays(start, -7))}">Earlier</a>` : ''}<a href="${to('free', ids.join(','), addDays(start, 7))}">A week later</a></p>${freeMeans}` : '<p class="mute">Nobody chosen yet.</p>'}</section></div></div>`];
  },
  events(id) {
    const [d] = clock(), a = id && db.activity(id); if (id && !a) return pages.lost();
    if (!a) { const rows = [...db.T.activities].sort((x, y) => x.start_date.localeCompare(y.start_date)), left = x => db.T.activity_tasks.filter(k => k.activity_id === x.activity_id && !['approved', 'completed'].includes(k.status)).length;
      return ['Events', `<h1>Events</h1><p class="sub">Learning journeys, competitions, camps and other events that staff organise. Adding and changing one comes next; these two are made up.</p><section class="gap-s"><ul class="list people">${rows.map(x => `<li><a href="${to('events', x.activity_id)}"><span><b>${esc(x.title)}</b><br><span class="mute">${when(x)}</span></span><span>${cap(x.status)}. ${left(x) ? many(left(x), 'task') + ' to finish' : 'All tasks finished'}</span></a></li>`).join('')}</ul></section>`]; }
    const cover = a.cover.filter(c => !c.known || c.left), sign = a.status === 'planning' ? '<p class="warn">Still being planned. Until it is approved, search shows everyone in their lessons.</p>' : '', table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`, at = r => `<td class="keep">${a.end_date ? dd(r.date) + ', ' : ''}${ap(r.start)} to ${ap(r.end)}</td>`;
    return [a.title, `<h1>${esc(a.title)}</h1><p class="sub">${cap(a.status)}. ${esc(a.kind)}. ${when(a)}${a.venue ? '. ' + esc(a.venue) : ''}. In charge: ${teacher(a.owner_id)}</p>${sign}<div class="cols"><div>
    <section><h2>Lessons that need relief: ${cover.length}</h2>${cover.length ? table(['Time', 'Teacher', 'Lesson', 'Students left'], cover.map(c => `<tr>${at(c)}<td class="keep">${teacher(c.staff_id)}</td><td>${esc(what(c))}, ${esc(c.sitting)}</td><td>${c.known ? c.left : 'Group list not loaded'}</td></tr>`)) : '<p class="mute">None.</p>'}</section>
    <section><h2>Lessons these students miss: ${a.missed.length}</h2>${a.guess ? unsure : ''}${a.missed.length ? mailAll(a.missed.map(r => r.staff_id), `${a.title}, ${when(a)}`) + table(['Time', 'Teacher', 'Lesson', 'Students away'], a.missed.map(r => `<tr>${at(r)}<td class="keep">${teacher(r.staff_id)}</td><td>${esc(r.title)}</td><td>${r.students.size}</td></tr>`)) : '<p class="mute">None.</p>'}</section>
    ${a.risks.length ? `<section><h2>Risk assessment</h2>${table(['Activity and hazard', 'Controls', 'Risk', 'Officer'], a.risks.map(r => `<tr><td>${esc(r.step)}<br><span class="mute">${esc(r.hazard)}</span></td><td>${esc(r.controls)}</td><td class="keep">${db.risk(r)}</td><td class="keep">${r.officer_id ? teacher(r.officer_id) : ''}</td></tr>`))}</section>` : ''}</div>
    <div><section><h2>Tasks</h2><dl class="takes">${a.tasks.map(k => `<dt>${esc(k.task)}</dt><dd${['approved', 'completed'].includes(k.status) ? '' : ' class="todo"'}>${cap(k.status)}</dd>`).join('')}</dl></section>
    <section><h2>Staff going: ${a.staff.length}</h2><ul class="list">${a.staff.map(x => `<li>${teacher(x)}</li>`).join('')}</ul></section>
    <section><h2>Students going: ${a.students.length}</h2><ul class="list names">${a.students.map(x => `<li><span>${L('student', x, db.nameOf(x))}</span><span class="mute">${esc(db.students.get(x)?.class_id)}</span></li>`).join('')}</ul></section></div></div>`];
  },
  org() {
    const c = db.chart(clock()[0]), names = a => and(a.map(s => teacher(s.staff_id)));
    return ['Org Chart', `<h1>Org Chart</h1><p class="sub">Drawn from the staff list. To change it, change a person's reporting officer there.</p>${c.loop.length ? `<p class="warn">Each of these reports to another of them, so they and their teams cannot be placed: ${names(c.loop)}. Correct the staff list.</p>` : ''}<section class="gap-s"><ul class="tree">${c.tops.map(s => person(s)).join('')}</ul>${ui.all ? '' : '<button type="button" class="more" data-all>Open every team</button>'}</section>${c.alone.length ? `<section class="gap-s"><h2>No reporting officer in the data: ${c.alone.length}</h2><p>${names(c.alone)}</p></section>` : ''}`];
  },
  modules: () => ['All Modules', `<h1>All Modules</h1><section class="gap-s"><h2>In this app</h2><ul class="mods">${HERE.map(([p, n, m]) => card(to(p), n, m)).join('')}</ul></section><section class="gap-s"><h2>Other school apps</h2><ul class="mods">${APPS.map(([u, n, m]) => card((C.home ?? '') + u, n, m)).join('')}</ul></section><section class="gap-s"><h2>Forms and tools</h2><ul class="mods">${links('form')}${links('tool')}${links('circular')}</ul></section><section class="gap-s"><h2>Still to come</h2><dl class="takes soon">${NEXT.map(([n, m]) => `<dt>${n}</dt><dd>${m}</dd>`).join('')}</dl></section>`],
  lost: () => ['Not found', '<h1>Not found</h1><p class="sub">Nobody in the data has that code. Search by name or class above.</p>'],
};
const people = rows => `<ul class="list people">${rows.map(([k, id, name, more, w]) => `<li><a href="${to(k, id)}"><span><b>${esc(name)}</b>${more ? ` <span class="mute">${esc(more)}</span>` : ''}</span><span>${esc(w)}</span></a></li>`).join('')}</ul>`;

/* The strip for trying the app as someone else, on another day. It goes when test is false */
function strip() {
  if (!C.test) return; const [d, t] = clock(), was = $('.strip')?.open, m = me(), kinds = [['teacher', 'Teachers'], ['leader', 'Leaders'], ['office', 'General Office']], real = keep.get('real');
  $('.strip-box').innerHTML = `<details class="strip"${was ? ' open' : ''}><summary>Made up data. Showing ${dd(d)} ${d.slice(0, 4)}, ${ap(t)}${real ? ' (real time)' : ''}, as ${esc(m.name)}, ${m.type === 'office' ? 'General Office' : db.formClass(m.staff_id) ? 'form teacher' : m.type}. <u>Change</u></summary><div class="set"><label>Use it as<select data-set="me">${kinds.map(([k, n]) => `<optgroup label="${n}">${db.T.staff.filter(s => s.type === k).sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.staff_id}"${s === m ? ' selected' : ''}>${esc(s.name)}${db.formClass(s.staff_id) ? `, form teacher ${db.formClass(s.staff_id)}` : ''}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Date<input type="date" data-set="d" value="${d}" min="2027-01-01" max="2027-12-31"></label><label>Time<input type="time" data-set="t" value="${t}"></label><button type="button" data-real>${real ? 'Back to the test time' : 'Use the real time'}</button></div></details>`;
}

const route = () => {
  const h = location.hash, [page = '', ...rest] = (h.startsWith(C.base + '/') ? h.slice(C.base.length + 1) : '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  return [Object.hasOwn(pages, page) && page !== 'lost' ? page : 'today', rest[0] ?? '', rest[1]];
};
function render(move) {
  const [page, id, on] = route(), was = document.activeElement, held = host.contains(was) && main.contains(was) && ['data-filter', 'data-pick', 'data-on', 'data-go', 'data-day'].find(k => was.hasAttribute(k)), at = held && [held, was.getAttribute(held), was.tagName, held === 'data-filter' && was.selectionStart], deep = $('.pick')?.scrollTop;
  const [title, html] = pages[page](id, on);
  if (!C.routed) document.title = page === 'today' ? 'Admin One-Stop' : `${title}, Admin One-Stop`;
  main.innerHTML = html; strip();
  host.querySelectorAll('.tabs a').forEach(a => { const [mine] = a.dataset.page.split(' '), cur = a.dataset.page.split(' ').includes(page); a.toggleAttribute('aria-current', cur); if (cur) a.setAttribute('aria-current', mine === page ? 'page' : 'true'); });
  if (deep) $('.pick')?.scrollTo(0, deep);
  if (at && !move) { const x = [...main.querySelectorAll(`[${at[0]}]`)].find(e => e.tagName === at[2] && (at[0] === 'data-filter' || at[0] === 'data-on' || at[0] === 'data-go' || e.getAttribute(at[0]) === at[1])); x?.focus({ preventScroll: true }); if (at[0] === 'data-filter') x?.setSelectionRange(at[3], at[3]); }
  if (page !== 'find') { if (move) box.value = ''; } else if (document.activeElement !== box) box.value = id;
  if (move && document.activeElement !== box) { if (!C.routed) scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
const go = (url, how = 'replaceState') => { history[how](null, '', url); render(); };

const act = {
  hashchange() { ui = {}; render(true); },
  input(e) {
    if (e.target === box) { const q = box.value.trim(), was = route()[0]; ui = {}; go(q ? to('find', q) : C.base + (C.routed ? '' : '/'), was === 'find' ? 'replaceState' : 'pushState'); }
    else if ('filter' in e.target.dataset) { ui.q = e.target.value; render(); }
  },
  submit(e) { e.preventDefault(); const a = main.querySelectorAll('.people a'); if (route()[0] === 'find' && a.length) { box.blur(); location.hash = a[0].getAttribute('href'); } },
  click(e) {
    const b = e.target.closest('[data-day],[data-all],[data-real],[data-skip],button[data-pick]'); if (!b) return;
    if ('skip' in b.dataset) { e.preventDefault(); main.focus(); }
    else if (b.dataset.day) { ui.day = b.dataset.day; render(); }
    else if ('all' in b.dataset) { ui.all = true; render(); }
    else if (b.dataset.pick) act.pick(b.dataset.pick);
    else { keep.set('real', !keep.get('real')); ui.day = null; render(); $('[data-real]').focus(); }
  },
  pick(x) { const [, id, on] = route(), ids = id.split(',').filter(Boolean), now = ids.includes(x) ? ids.filter(i => i !== x) : [...ids, x]; go(now.length ? to('free', now.join(','), ...(on ? [on] : [])) : to('free')); },
  change(e) {
    const k = e.target.dataset, v = e.target.value, [page, id, on] = route();
    if (k.pick) return act.pick(k.pick);
    if (k.go) return go(to(k.go, v, ...(on ? [on] : [])));
    if (k.on) return okDate(v) && go(to(k.on, id || $('[data-go]').value, v));
    if (!k.set || !v) return; const [d, t] = clock();
    if (k.set === 'me') keep.set('me', v); else { keep.set('real', false); keep.set('clock', k.set === 'd' ? [v, t] : [d, v]); }
    ui.day = null; render(); $(`[data-set="${k.set}"]`).focus();
  },
};

const TABS = [['today', 'Today'], ['teachers', 'Find a Teacher'], ['free', 'Common Free Time'], ['events', 'Events'], ['org', 'Org Chart'], ['modules', 'All Modules']], ready = new WeakMap();
/** source: { read(table) } gives the rows of one table. user: the signed in person's email or staff_id. base: where in the address it lives, '#' here and '#/admin' in CoCher. routed: the page around it follows the address. */
export function mount(el, opts) {
  C = { base: '#', ...opts }; host = el; ui = {}; let live = true;
  el.classList.add('aos');
  el.innerHTML = `<header class="bar"><a class="skip" href="#" data-skip>Skip to content</a>${C.brand ?? ''}<form role="search"><label class="vh" for="aos-q">Find a student, teacher, class or department</label><input id="aos-q" type="search" placeholder="Student, teacher or class" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></form></header><nav class="tabs" aria-label="Admin One-Stop">${TABS.map(([p, n]) => `<a href="${p === 'today' ? C.base + (C.routed ? '' : '/') : to(p)}" data-page="${p}">${n}</a>`).join('')}</nav><div class="strip-box"></div><div class="main" tabindex="-1"><p class="wait">Opening</p></div><div class="say vh" role="status"></div>`;
  main = $('.main'); box = $('#aos-q');
  const on = ['input', 'submit', 'click', 'change'], tick = setInterval(() => { if (db && (!C.test || keep.get('real')) && !document.activeElement?.closest?.('.strip-box,.pick-row,.pick')) render(); }, 6e4);
  const begin = move => {
    // start as a form teacher who is teaching and has a late student, so there is something to see
    if (C.test && !first) { const [d, t] = C.clock, late = new Set(db.moves(d, 'LateArrival').map(m => m.class_id)); first = db.T.classes.filter(c => late.has(c.class_id)).flatMap(c => [c.ft1_id, c.ft2_id]).find(s => db.whereStaff(s, d, t).now[0]?.kind === 'lesson') ?? db.T.staff[0].staff_id; }
    on.forEach(k => el.addEventListener(k, act[k])); if (!C.routed) addEventListener('hashchange', act.hashchange); render(move);
  };
  const had = ready.get(C.source); db = had;
  if (had) begin(true); else Promise.all(C.tables.map(async t => [t, await C.source.read(t)])).then(got => { const made = open(Object.fromEntries(got)); ready.set(C.source, made); if (live) { db = made; begin(); } }).catch(e => { if (live) main.innerHTML = '<h1>The data did not open</h1><p class="sub">Check the connection, then load the page again.</p>'; console.error(e); });
  return () => { live = false; clearInterval(tick); on.forEach(k => el.removeEventListener(k, act[k])); removeEventListener('hashchange', act.hashchange); };
}
