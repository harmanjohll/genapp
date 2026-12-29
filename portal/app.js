/* Admin One-Stop: the pages, as one block that is placed inside another page.
   index.html places it for testing. CoCher will place it at its own Admin address. It touches nothing outside the box it is given.
     const stop = mount(box, { source, tables, user, base, routed, ai, test, clock, home });   stop() takes it away again */
import { open, mins, addDays, dayOf } from './engine.js';
import { briefFor, gist, action, startOf, endOf } from './brief.js';
import { understand, answer, isQuestion, mask, fromAI, PROMPT } from './ask.js';
import * as lists from './upload.js';

let C, host, main, box, db, first, held = {}, ui = {};
const $ = q => host.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const keep = { get: k => { try { return JSON.parse(sessionStorage.getItem('portal.' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('portal.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const short = d => `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`, dd = d => `${dayOf(d)} ${short(d)}`;
const ap = t => { const h = +t.slice(0, 2); return `${h % 12 || 12}.${t.slice(3)}${h < 12 ? 'am' : 'pm'}`; };
const many = (n, w, p = w + 's') => `${n} ${n === 1 ? w : p}`, cap = s => s[0].toUpperCase() + s.slice(1), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

const realNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' }).slice(0, 16).split(' ');
/* The real time. While trying the app, a chosen time instead. With a school's own lists, the real time as soon as a school term is on */
const live = () => !C.test || (keep.get('real') ?? (!!held.own && !keep.get('clock') && !!db?.day(realNow()[0]).term));
const clock = () => live() ? realNow() : keep.get('clock') ?? C.clock;
/* Who is using the app. A signed in email settles it. Where nobody signs in, a person chooses their name once and this device remembers.
   On shared data nobody may choose: there only the sign in counts, because it decides what a person may read. */
const signed = () => C.user && db.T.staff.find(s => s.staff_id === C.user || [s.email, s.login_email].some(e => e && e.toLowerCase() === String(C.user).toLowerCase()));
const iam = {
  get: () => { const x = device.get('aos.me'); if (!x) return; const s = db.staff.get(x.id), only = k => { const a = db.T.staff.filter(s => x[k] && s[k] === x[k]); return a.length === 1 ? a[0] : undefined; }; return s?.name === x.name ? s : only('email') ?? only('name'); }, // a new list may give new codes
  set: s => device.set('aos.me', s && { id: s.staff_id, name: s.name, email: s.email }),
};
const mayChoose = () => !C.source.shared && !signed() && (!C.test || !!held.own) && db.T.staff.length > 0;
const me = () => (C.test && db.staff.get(keep.get('me'))) || signed() || (mayChoose() ? iam.get() : C.test ? db.staff.get(first) : undefined);

/* Links and names */
const top = () => C.base + (C.routed ? '' : '/');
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
  if (x.state === 'after') return x.taught === false ? box('Today', 'No lessons', '') : box('Now', 'Lessons are over', `<p>The last one ended at ${ap(x.last)}.</p>`);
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
const seen = (from, end) => { const w = me(); return db.T.events.filter(e => (!e.department || e.department === w?.department || w?.type === 'leader') && (e.end_date || e.start_date) >= from && e.start_date <= end).sort((a, b) => a.start_date.localeCompare(b.start_date) || a.start.localeCompare(b.start)); };
const dateRow = (e, d) => `<li><b>${e.start_date <= d && e.end_date > d ? `Today to ${dd(e.end_date)}` : e.start_date === d || e.start_date < d && e.end_date === d ? 'Today' : e.end_date ? `${dd(e.start_date)} to ${dd(e.end_date)}` : dd(e.start_date)}</b>${e.start ? ', ' + ap(e.start) : ''}${e.audience === 'staff' ? ` <span class="tag">${esc(e.department || 'Staff only')}</span>` : ''}<br>${esc(e.title)}${e.levels ? ` <span class="mute">${lv(e)}</span>` : ''}</li>`;
const seenBy = '<p class="sub">Parents see these too, unless marked Staff only or with a department.</p>';
const dates = d => { const rows = seen(d, addDays(d, 13)); return `<section><h2>Dates, next two weeks</h2>${rows.length ? `<ul class="list">${rows.map(e => dateRow(e, d)).join('')}</ul>` : '<p class="mute">Nothing in the next two weeks.</p>'}${seenBy}</section>`; };
const lateRow = (m, d) => { const n = db.late(m.student_id, d).length; return `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}<br><span class="mute">${ap(m.time)}, ${esc(m.reason === 'Others' ? m.other_reason : m.reason.toLowerCase())}</span></span><span class="mute">${nth(n)} time this term</span></li>`; };
const outState = m => m.left_at && m.left_at <= clock()[1] ? `Left at ${ap(m.left_at)}` : 'Not seen out yet';
const upTo = (type, d, t) => db.moves(d, type).filter(m => m.time <= t);
const myClass = (c, d, t, title = `My form class, ${L('class', c, c)}`) => {
  const late = upTo('LateArrival', d, t).filter(m => m.class_id === c), out = upTo('EarlyLeave', d, t).filter(m => m.class_id === c);
  return `<section><h2>${title}</h2>${late.length || out.length ? `<ul class="list names">${late.map(m => lateRow(m, d)).join('')}${out.map(m => `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}<br><span class="mute">Leaving early, ${esc(m.reason.toLowerCase())}</span></span><span class="mute">${outState(m)}</span></li>`).join('')}</ul>` : '<p class="mute">Nobody late and nobody leaving early so far today.</p>'}</section>`;
};
const school = (d, t) => {
  const late = upTo('LateArrival', d, t), out = upTo('EarlyLeave', d, t), who = m => [L('student', m.student_id, db.nameOf(m.student_id)), L('class', m.class_id, m.class_id)];
  const often = db.T.students.map(s => [db.late(s.student_id, d).length, s]).filter(x => x[0] > 1).sort((a, b) => b[0] - a[0]).slice(0, 8);
  return `<section><h2>Late today: ${late.length}</h2>${late.length ? grid(['Time', 'Student', 'Class', 'Reason', 'This term'], late.map(m => [ap(m.time), ...who(m), esc(m.other_reason || m.reason), db.late(m.student_id, d).length]), 'This term') : '<p class="mute">Nobody so far.</p>'}</section>
  <section><h2>Leaving early today: ${out.length}</h2>${out.length ? grid(['Approved for', 'Student', 'Class', 'Approved by', 'Gate'], out.map(m => [ap(m.time), ...who(m), teacher(m.approved_by), outState(m)])) : '<p class="mute">Nobody so far.</p>'}</section>
  ${often.length ? `<section><h2>Late most often this term</h2><ul class="list names">${often.map(([n, s]) => `<li><span>${L('student', s.student_id, db.nameOf(s.student_id))}, ${esc(s.class_id)}</span><b>${n}</b></li>`).join('')}</ul></section>` : ''}`;
};

/* The tiles. Inside: TILES, which use the school's data. Outside: links.csv, which look out to public apps and official forms.
   An outside tile is a plain address. It opens in a new tab, and nothing about staff or students goes with it.
   Those marked usual are there from the start; the rest are added in Settings */
const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  students: I('<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v5c3 2.6 8 2.6 11 0v-5M21.5 9v5.5"/>'),
  teachers: I('<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-4 3-6 6.5-6 1.2 0 2.3.2 3.2.7"/><circle cx="17" cy="17" r="3"/><path d="m19.2 19.2 2.3 2.3"/>'),
  free: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
  events: I('<path d="M5 21V4M5 5c4-2 7 2 14 0v9c-7 2-10-2-14 0"/>'),
  dates: I('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>'),
  out: I('<path d="M8 16 16.5 7.5M9.5 7.5h7v7"/>'),
  exam: I('<path d="M6 3.5h9l3.5 3.5v13.5H6zM9.5 13l2 2 3.5-4"/>'),
  form: I('<path d="M6 3.5h12v17H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>'),
  bus: I('<rect x="4" y="4.5" width="16" height="13" rx="2"/><path d="M4 11.5h16M7 17.5v2M17 17.5v2M7.5 14.5h.01M16.5 14.5h.01"/>'),
  org: I('<rect x="9" y="3.5" width="6" height="5" rx="1"/><rect x="3" y="15.5" width="6" height="5" rx="1"/><rect x="15" y="15.5" width="6" height="5" rx="1"/><path d="M12 8.5V12M6 15.5V12h12v3.5"/>'),
  parents: I('<path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5"/><path d="M12 16.5c-3-2-2.5-4.5-1-4.5.6 0 1 .6 1 .6s.4-.6 1-.6c1.5 0 2 2.5-1 4.5z"/>'),
  paths: I('<path d="M12 21V3.5M12 5h6l2 2-2 2h-6M12 11H6l-2 2 2 2h6"/>'),
  tool: I('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M17.5 3v4h-4"/>'),
  me: I('<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20c.7-3.9 3.6-5.9 7.2-5.9s6.5 2 7.2 5.9"/>'),
  data: I('<ellipse cx="12" cy="6" rx="7.5" ry="2.8"/><path d="M4.5 6v12c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8V6M4.5 12c0 1.6 3.4 2.8 7.5 2.8s7.5-1.2 7.5-2.8"/>'),
  settings: I('<path d="M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9"/><circle cx="15" cy="7.5" r="2"/><circle cx="9" cy="16.5" r="2"/>'),
};
const TILES = [['students', 'Find a Student', 'Choose a class, or search by name', true], ['teachers', 'Find a Teacher', 'Who in a department is free', true], ['free', 'Common Free Time', 'When you and your colleagues are all free', true], ['events', 'Events', 'Learning journeys, competitions and camps', true], ['dates', 'Calendar', 'School and department dates', true], ['exam', 'Exam Admin', 'Plan and share weighted assessments', true, '../exadmin/'], ['org', 'Org Chart', 'Who reports to whom', false], ['data', 'School Data', 'Load lists and the weekly brief', false]];
const NEXT = [['Teacher Relief', 'Cover lessons when staff are away'], ['Student Movement', 'Record who comes late and who leaves early'], ['Emergency Ops', 'Support the headcount'], ['Resource Inventory', 'Department equipment'], ['MOE Circulars', 'Links only, never the documents']];
const tiles = () => [...TILES.map(([id, name, note, usual, url]) => ({ id, name, note, usual, icon: ICON[id], url: url ? (C.home ?? '') + url : to(id) })), ...db.T.links.filter(l => /^https:\/\//.test(l.url)).sort((a, b) => a.position - b.position).map(l => ({ id: 'link.' + l.link_id, name: l.title, note: l.note, usual: l.tile === 'usual', icon: ICON[l.link_id] ?? ICON[l.kind] ?? ICON.form, url: l.url, out: true }))].sort((a, b) => !!a.out - !!b.out);
/* A person's own choice: only what differs from the usual set is kept, so a new usual tile reaches everyone */
const device = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
const mine = { key: () => 'aos.tiles.' + (me()?.staff_id ?? 'anyone'), get: () => (C.prefs ?? device).get(mine.key()) ?? {}, set: v => (C.prefs ?? device).set(mine.key(), v) };
const shown = x => mine.get()[x.id] ?? x.usual;
/* What a tile says today, when it has something to say */
const fact = {
  teachers(d, t) { const m = me()?.department, all = db.day(d).school ? db.T.staff.filter(s => s.department === m && db.hasLessons(s.staff_id) && (!s.active_to || d <= s.active_to)) : []; return all.length ? `${all.filter(s => !['lesson', 'out'].includes(db.whereStaff(s.staff_id, d, t).state)).length} of ${all.length} free now in ${m}` : ''; },
  events(d) { const n = db.T.activities.filter(a => (a.end_date || a.start_date) >= d).sort((a, b) => a.start_date.localeCompare(b.start_date))[0]; return n ? `${dd(n.start_date)}: ${n.title}` : ''; },
  dates(d) { const n = seen(d, addDays(d, 60)).find(e => e.start_date >= d); return n ? `${n.start_date === d ? 'Today' : dd(n.start_date)}: ${n.title}` : ''; },
};
/* The day as a thin line: a block for each lesson, and a mark for now */
const line = (rows, t) => { const a = 450, z = Math.max(860, ...rows.map(r => mins(r.end))), x = m => ((m - a) / (z - a) * 100).toFixed(2), n = mins(t); return `<span class="line"><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect class="l0" y="3" width="100" height="4"/>${rows.map(r => `<rect class="l1" x="${x(mins(r.start))}" y="1" width="${((mins(r.end) - mins(r.start)) / (z - a) * 100 - .5).toFixed(2)}" height="8"/>`).join('')}${n >= a && n <= z ? `<rect class="l2" x="${x(n)}" width=".9" height="10"/>` : ''}</svg><small>7.30am</small><small>${ap(`${String(Math.floor(z / 60)).padStart(2, '0')}:${String(z % 60).padStart(2, '0')}`)}</small></span>`; };
/* A table. On a phone each row becomes a short block: first and last cell on one line, the rest under it */
const grid = (head, rows, unit = '') => `<div class="scroll"><table class="stack" role="table"><thead role="rowgroup"><tr role="row">${head.map(h => `<th role="columnheader">${h}</th>`).join('')}</tr></thead><tbody role="rowgroup">${rows.map(r => `<tr role="row">${r.map((c, i) => `<td role="cell"${unit && i === r.length - 1 ? ` data-h="${unit}"` : ''}>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const some = (rows, n = 8) => ui.all || rows.length <= n + 2 ? rows : rows.slice(0, n), rest = (rows, n = 8) => some(rows, n).length < rows.length ? `<button type="button" class="more" data-all>Show all ${rows.length}</button>` : '';
const mailAll = (ids, subject) => { const to = [...new Set(ids)].map(i => db.staff.get(i)?.email).filter(Boolean); return to.length ? `<p><a class="btn" href="mailto:?bcc=${to.map(encodeURIComponent).join(',')}&subject=${encodeURIComponent(subject)}">Email ${many(to.length, 'teacher')}</a></p>` : ''; };
const slots = a => a.length ? `<ul class="slots">${a.map(f => `<li>${ap(f.start)} to ${ap(f.end)}</li>`).join('')}</ul>` : '<span class="mute">None of 30 minutes or more</span>';
const okDate = x => /^\d{4}-\d\d-\d\d$/.test(x ?? '') && !isNaN(Date.parse(x)) ? x : null;
const dayNote = i => i.school ? note(i) : `<p class="warn">No school on ${dd(i.date)}: ${esc(i.why)}.</p>`;
const freeMeans = '<p class="mute">Free means free of lessons and events. Meetings, duties and relief are not in the data.</p>';
const when = a => `${dd(a.start_date)}${a.end_date ? ` to ${dd(a.end_date)}` : ''}${a.start ? `, ${ap(a.start)}${a.end ? ` to ${ap(a.end)}` : ''}` : ''}`;
const person = (s, n = 0) => { const line = `${L('staff', s.staff_id, s.name)} <span class="mute">${esc(s.post || s.department || cap(s.type))}</span>`; return s.team.length ? `<li><details${n < 1 || ui.all ? ' open' : ''}><summary>${line} <span class="count">${s.team.length}</span></summary><ul>${s.team.map(x => person(x, n + 1)).join('')}</ul></details></li>` : `<li>${line}</li>`; };

/* The brief: what this person needs to know, in a few lines */
const hm = t => t.replace(/\b(\d{1,2})[:.]00(?!\d)/g, '$1').replace(/\b(\d{1,2}):(\d\d)/g, '$1.$2').replace(/ (?=[ap]m\b)/g, '');
const span = r => `${ap(r.start)} to ${ap(r.end)}`, whole = h => h.start === '00:00' && h.end === '23:59' ? 'All day' : span(h);
const ticks = { key: () => 'aos.ticks.' + (me()?.staff_id ?? 'anyone'), get: () => (C.prefs ?? device).get(ticks.key()) ?? [], set: v => (C.prefs ?? device).set(ticks.key(), v) };
const dueWord = (x, d) => !x ? 'To do' : x < d ? 'Overdue' : x === d ? 'Due today' : `Due ${dayOf(x)}${x > addDays(d, 6) ? ' ' + short(x) : ''}`;
const loadHere = () => !!C.source.save && (!C.source.shared || ['office', 'leader'].includes(me()?.type));
/** The lines of one day, the ones that change a person's own day first. t: the time now, so that what is over is left out. */
const linesOf = (x, t = '', brisk = !!t) => [
  ...x.out.map(a => [a.start && a.end ? brisk ? hm(ap(a.start)) : hm(span(a)) : 'Today', `You are out: ${a.title}`, to('events', a.activity_id)]),
  ...x.away.filter(a => a.start >= t).map(a => [ap(a.start), `${many(a.n, 'student')} away from your ${a.title}: ${a.activity.title}`, to('events', a.activity.activity_id)]),
  ...x.items.filter(i => i.mine && !(t && endOf(i.time_text) && endOf(i.time_text) <= t)).map(i => [hm(brisk ? startOf(i.time_text) : i.time_text), gist(i.text), to('brief'), i.important ? 1 : 2]),
  ...x.dates.filter(e => !e.end || e.end > t).map(e => [e.start ? hm(ap(e.start)) : 'Today', e.title, to('dates'), 3]),
];
/** The few that matter most, still in the order of the day. */
const most = (rows, n) => { const keep = new Set([...rows].sort((a, b) => (a[3] ?? 0) - (b[3] ?? 0)).slice(0, n)); return rows.filter(r => keep.has(r)); };
const briefCard = (m, d, t) => {
  const b = briefFor(db, m?.staff_id, d), wk = (device.get('aos.brief') ?? 'today') === 'week', done = new Set(ticks.get()), row = ([k, t, u]) => `<li><a href="${u}"><span class="k">${esc(k)}</span><span class="t">${esc(t)}</span></a></li>`; let rows, more = 0;
  if (wk) rows = b.days.map(x => { const all = linesOf(x), n = x.lessons.length; return `<li${x.date === d ? ' class="on"' : ''}><a href="${to('brief')}"><span class="k">${dayOf(x.date)} ${+x.date.slice(8)}</span><span class="t">${x.day.school ? esc([n && many(n, 'lesson'), most(all, 1)[0]?.[1]].filter(Boolean).join('. ') || 'Nothing listed')   : esc(x.day.why)}</span>${x.day.school && all.length > 1 ? `<span class="plus">+${all.length - 1}<span class="vh"> more</span></span>` : ''}</a></li>`; });
  else {
    const due = b.todo.filter(x => x.mine && !done.has(x.key) && (x.due ? x.due <= addDays(d, 3) : x.important)).map(x => [dueWord(x.due, d), action(x.text), x.activity_id ? to('events', x.activity_id) : to('brief')]), day = b.today ? linesOf(b.today, t) : [], first = due.slice(0, 4 - Math.min(2, day.length)), then = most(day, 4 - first.length);
    more = due.length + day.length - first.length - then.length; rows = [...first, ...then].map(row);
  }
  const seg = [['today', 'Today'], ['week', b.from > d ? 'Next Week' : 'This Week']].map(([k, n]) => `<button type="button" data-span="${k}" aria-pressed="${(k === 'week') === wk}">${n}</button>`).join('');
  return `<li class="brief"><section aria-label="Your brief"><div class="brief-top"><h2>Your Brief</h2><div class="seg" role="group" aria-label="Show">${seg}</div></div>${rows.length ? `<ul class="lines${wk ? ' wk' : ''}">${rows.join('')}</ul>` : '<p class="mute">Nothing to act on today.</p>'}<p class="brief-end"><a href="${to('brief')}">Open Brief</a>${more ? `<span class="mute">${more} more</span>` : ''}${!b.loaded && loadHere() ? `<a href="${to('data')}">Load this week's staff brief</a>` : ''}</p></section></li>`;
};
/* One line of the weekly brief. The rest of it opens in place */
const said = i => { const g = i.do ? action(i.text) : gist(i.text), full = i.text.length > g.length + 12, tag = i.important ? ' <span class="tag">Important</span>' : '', link = i.link ? ` <a href="${esc(i.link)}" target="_blank" rel="noopener noreferrer">Open link</a>` : ''; return full ? `<details><summary>${esc(g)}${tag}</summary><p>${esc(i.text)}${link}</p></details>` : `<span>${esc(i.text)}${tag}${link}</span>`; };

/* The answer to a question, as a page: the answer itself is the heading */
const examples = () => { const m = me(), who = db.T.staff.find(s => s.staff_id !== m?.staff_id && s.department === m?.department && db.hasLessons(s.staff_id)), cls = db.formClass(m?.staff_id) ?? db.T.classes[0]?.class_id; return `<div><p class="mute">Questions the app answers by itself:</p><ul class="chosen">${['Who is free at 11am?', who && `Where is ${who.name}?`, cls && `Who teaches ${cls} English?`, 'What is due this week?', 'What is on this Friday?'].filter(Boolean).map(q => `<li><a class="btn" href="${to('find', q)}">${esc(q)}</a></li>`).join('')}</ul></div>`; };
const at2 = (d, t) => `${dd(d)}${t ? `, ${ap(t)}` : ''}`, named = w => w[0] === 'staff' ? db.staff.get(w[1])?.name : db.nameOf(w[1]);
const place = (w, d, t) => w[0] === 'staff' ? db.hasLessons(w[1]) ? inWords(db.whereStaff(w[1], d, t), 'staff') : 'No lessons in the timetable' : inWords(db.whereStudent(w[1], d, t));
const lineList = rows => rows.length ? `<ol class="list day">${rows.map(r => `<li><time>${ap(r.start)} to ${ap(r.end)}</time><span><b>${esc(what(r))}</b>${r.kind === 'school' ? '' : `<br><span class="mute">${r.sitting !== undefined ? seat(r) : r.sure ? and(r.staff.map(teacher)) : 'Group not confirmed'}</span>`}</span></li>`).join('')}</ol>` : '';
const replies = {
  say: a => [a.text, ''],
  where: a => { const w = a.who, own = w[1] === me()?.staff_id; return [own ? 'You' : named(w), `<p class="lead">${esc(place(w, a.date, a.time))}</p><p>${L(w[0], w[1], own ? 'Your page' : `Open ${named(w)}`)}</p>`, at2(a.date, a.time)]; },
  which: a => [`Which “${a.said}”?`, people(a.who.map(w => [w[0], w[1], named(w), w[0] === 'staff' ? db.staff.get(w[1]).department : db.students.get(w[1]).class_id, a.time ? place(w, a.date, a.time) : ''])) + (a.more > 0 ? `<p class="mute">and ${a.more} more. Add a class or another name.</p>` : ''), a.date && at2(a.date, a.time)],
  class: a => { const all = db.classList(a.cls, a.date), n = new Map(); for (const s of all) { const w = inWords(db.whereStudent(s.student_id, a.date, a.time)); n.set(w, (n.get(w) ?? 0) + 1); } return [a.cls, `<ul class="list names">${[...n].sort((x, y) => y[1] - x[1]).map(([w, k]) => `<li><span>${esc(w)}</span><b>${k}</b></li>`).join('')}</ul><p>${L('class', a.cls, `Open ${a.cls}`)}</p>`, at2(a.date, a.time)]; },
  day: a => { const day = db.day(a.date), rows = !day.school ? [] : a.who[0] === 'staff' ? db.staffDay(a.who[1], a.date) : db.studentDay(a.who[1], a.date), n = rows.filter(r => r.kind === 'lesson').length, own = a.who[1] === me()?.staff_id; return [day.school ? many(n, 'lesson') : `No school: ${day.why}`, `${day.school ? note(day) : ''}${lineList(rows)}<p>${L(a.who[0], a.who[1], own ? 'Your page' : `Open ${named(a.who)}`)}</p>`, `${own ? 'You' : esc(named(a.who))}, ${dd(a.date)}`]; },
  takes: a => { const t = db.takesOn(a.who[1], clock()[0]); return [`${many(t.length, 'subject')}`, t.length ? `<dl class="takes">${t.map(k => `<dt>${esc(db.subject(k.subjects))}</dt><dd>${k.g_level}</dd>`).join('')}</dl>` : '<p class="mute">The subject combination is not loaded yet.</p>', L('student', a.who[1], named(a.who))]; },
  form: a => [and(a.staff.map(s => db.staff.get(s)?.name ?? s)) || 'No form teacher in the data', `<ul class="list">${a.staff.map(s => `<li>${teacher(s)}<br>${mail(db.staff.get(s) ?? {})}</li>`).join('')}</ul>`, `Form teachers of ${L('class', a.cls, a.cls)}`],
  teaches: a => { const t = new Set(a.rows.map(r => r.staff)); return [t.size === 1 ? db.staff.get([...t][0]).name : t.size ? many(t.size, 'teacher') : 'Not found in the timetable', a.rows.length ? grid(['Subject', 'Teacher', ...(a.cls ? ['Students'] : [])], a.rows.map(r => [esc(r.title), teacher(r.staff), ...(a.cls ? [`${r.n} of ${a.all}`] : [])]), a.cls ? 'Students' : '') : unsure, a.cls ? `${L('class', a.cls, a.cls)}, this fortnight` : L('student', a.who[1], named(a.who))]; },
  free: a => [`${a.rows.length} of ${many(a.all, 'teacher')} free`, `<ul class="list names">${some(a.rows, 12).map(r => `<li><span>${teacher(r.staff)} <span class="mute">${esc(db.staff.get(r.staff).department)}</span></span><span>${r.slot ? `until ${ap(r.slot.end)}` : r.slots.map(span).join('<br>')}</span></li>`).join('')}</ul>${rest(a.rows, 12)}${freeMeans}`, `${esc(a.dept ? a.dept + ', ' : '')}${at2(a.date, a.time)}`],
  meet: a => [a.slots.length ? a.slots.length === 1 ? span(a.slots[0]) : many(a.slots.length, 'time') : a.why ? `No school: ${a.why}` : 'No time in common', `${a.slots.length ? slots(a.slots) : ''}<p><a href="${to('free', a.ids.filter(i => i !== me()?.staff_id).join(','), a.date)}">Other days and people</a></p>${freeMeans}`, `${a.ids.length > 1 ? 'All free: ' : 'Free: '}${esc(and(a.ids.map(i => i === me()?.staff_id ? 'you' : db.staff.get(i).name)))}, ${dd(a.date)}`],
  moves: a => { const late = a.type === 'LateArrival'; const mine = !a.all && (!a.cls || a.cls === a.form) && a.form; if (!a.all && !mine) return ['Not open to you', '<p class="mute">Form teachers see their own class. General Office and leaders see every class.</p>', dd(a.date)]; return [`${a.rows.length} ${late ? 'late' : 'leaving early'}${mine ? ` in ${mine}` : ''}`, `${a.rows.length ? `<ul class="list names">${a.rows.map(m => `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}, ${esc(m.class_id)}</span><span class="mute">${ap(m.time)}</span></li>`).join('')}</ul>` : ''}${mine ? '<p class="mute">You see your own form class only.</p>' : ''}`, `${a.all && a.cls ? esc(a.cls) + ', ' : ''}${dd(a.date)}`]; },
  latecount: a => [many(a.n, 'time') + ' late this term', '', L('student', a.who[1], named(a.who))],
  out: a => [a.rows.length ? `${many(a.rows.length, 'event')} out of school` : 'No events take people out', a.rows.length ? `<ul class="list">${a.rows.map(x => `<li><b>${L('events', x.activity_id, x.title)}</b>${x.status === 'planning' ? ' <span class="tag">Not approved yet</span>' : ''}<br><span class="mute">${when(x)}. ${many(x.students.length, 'student')}. Staff: ${and(x.staff.map(teacher))}</span></li>`).join('')}</ul><p class="mute">Staff who are on leave or at courses are not in the data yet.</p>` : '<p class="mute">Staff who are on leave or at courses are not in the data yet.</p>', dd(a.date)],
  todo: a => { const done = new Set(ticks.get()), rows = a.rows.filter(x => !done.has(x.key)), d = clock()[0]; return [rows.length ? many(rows.length, 'thing') + ' to do' : 'Nothing to do', `<ul class="list day">${rows.map(x => `<li><span class="mute">${dueWord(x.due, d)}</span><span>${x.activity_id ? L('events', x.activity_id, x.text) : esc(action(x.text))}</span></li>`).join('')}</ul><p><a href="${to('brief')}">Open Brief</a></p>`, 'You']; },
  things: a => [a.the ? `${dd(a.the.date)}${a.the.end && a.the.end !== a.the.date ? ` to ${dd(a.the.end)}` : ''}` : a.rows.length ? many(a.rows.length, a.words?.length ? 'match' : 'thing', a.words?.length ? 'matches' : 'things') + (a.words?.length ? '' : ' on') : 'Nothing found', a.rows.length ? `<ul class="list day">${some(a.rows, 12).map(r => `<li><span class="mute">${r.date ? `${r.due ? 'Due ' : ''}${dd(r.date)}${r.end && r.end !== r.date ? ` to ${dd(r.end)}` : ''}` : 'Any time'}${r.time ? `<br>${ap(r.time)}` : r.said ? `<br>${esc(hm(r.said))}` : ''}</span><span>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.text)}</a><br><span class="mute">${esc(r.note)}</span>` : r.go ? `<a href="${to(...r.go)}">${esc(gist(r.text, 150))}</a>` : esc(r.text)}</span></li>`).join('')}</ul>${rest(a.rows, 12)}` : '', [a.the && esc(gist(a.the.text)), a.level && `Sec ${a.level}`, a.from && (a.to && a.to !== a.from ? `${dd(a.from)} to ${dd(a.to)}` : dd(a.from))].filter(Boolean).join(', ')],
};
const ctx = () => { const [d, t] = clock(); return { db, me: me()?.staff_id, d, t }; };
const askAI = q => { const k = mask(q, ctx()); return `<div class="ai"><button type="button" class="btn main-btn" data-ask-ai>Ask ${esc(C.ai.name)}</button><p class="mute">Only this is sent: “${esc(k.text)}”. ${esc(C.ai.name)} reads the question. The app finds the answer in its own data.</p></div>`; };
/** The page for a question, or nothing when it is not one the app can answer and there is something else to show. */
const quick = (q, must) => {
  const c = ctx(), ai = ui.ai?.q === q && ui.ai, l = ai?.lookup ?? understand(q, c), can = C.ai?.ready();
  if (ai?.wait) return ['Asking', `<h1>Asking ${esc(C.ai.name)}</h1><p class="sub">“${esc(q)}”</p>`];
  if (l) { const [head, html, sub = ''] = replies[(l.a ??= answer(l, c)).kind](l.a); $('.say').textContent = head; return ['Quick Ask', `<p class="sub">${sub}</p><h1>${esc(head)}</h1><div class="cols"><div class="reply">${html}${can && !ai ? `<details class="not"><summary>Not what you meant?</summary>${askAI(q)}</details>` : ''}</div></div>`]; }
  if (!must) return null; $('.say').textContent = 'No answer';
  return ['Quick Ask', `<h1>The app cannot answer that yet</h1>${ai?.error ? `<p class="warn">${esc(ai.error)}</p>` : ''}<div class="reply gap-s">${examples()}${ai && !ai.error ? '<p class="mute">Gemini read the question and found nothing in this app that answers it.</p>'.replace('Gemini', esc(C.ai.name)) : can ? askAI(q) : C.ai ? `<p><a href="${to('settings')}">Connect ${esc(C.ai.name)} in Settings</a> to ask in your own words.</p>` : ''}</div>`];
};
async function sendAsk() {
  const q = box.value.trim(), c = ctx(), k = mask(q, c); ui.ai = { q, wait: true }; render();
  try { const lookup = fromAI(await C.ai.ask(PROMPT(c.d, c.t, [...db.subjects.values()].map(s => `${s.subject_code} ${s.name}`).join(', ')), k.text), k.who, c); if (ui.ai?.q === q) ui.ai = { q, lookup }; } catch (e) { if (ui.ai?.q === q) ui.ai = { q, error: e.name === 'TimeoutError' ? `${C.ai.name} took too long. Try again.` : e.message === 'Failed to fetch' ? `${C.ai.name} could not be reached. Check the connection.` : e.message }; }
  if (route()[0] === 'find') render();
}

/* Pages */
const pages = {
  brief() {
    const [d] = clock(), m = me(), b = briefFor(db, m?.staff_id, d), day = db.day(b.from), all = !!ui.whole, done = new Set(ticks.get()), is = x => all || x.mine, todo = b.todo.filter(is), row = (k, i) => `<li><span class="mute">${esc(k)}</span>${said(i)}</li>`;
    const mineOnly = m?.type === 'leader' || m?.type === 'office' ? 'As a leader or in the General Office, you see every level.' : '', part = (h, rows, k) => rows.length ? `<section><h2>${h}</h2><ul class="list ${k}">${rows.join('')}</ul></section>` : '';
    const oneDay = x => { const n = x.lessons, own = linesOf({ ...x, items: [], dates: [] }), rows = [...own.map(([k, t, u]) => `<li><span class="mute">${esc(k)}</span><a href="${u}">${esc(t)}</a></li>`), ...x.items.filter(is).map(i => row(hm(i.time_text), i)), ...x.dates.map(e => `<li><span class="mute">${e.start ? hm(ap(e.start)) : 'All day'}</span><span>${esc(e.title)}${e.levels ? ` <span class="mute">${lv(e)}</span>` : ''}</span></li>`)]; return `<section${x.date === d ? ' class="is-today"' : ''}><h2>${dd(x.date)}${x.date === d ? ' <span class="tag">Today</span>' : ''}</h2>${x.day.school ? n.length ? `<p class="mute">${many(n.length, 'lesson')}, ${hm(ap(n[0].start))} to ${hm(ap(n.reduce((m, r) => r.end > m ? r.end : m, '')))}</p>` : '' : `<p class="mute">No school: ${esc(x.day.why)}</p>`}${rows.length ? `<ul class="list day">${rows.join('')}</ul>` : x.day.school ? '<p class="mute">Nothing listed for you.</p>' : ''}</section>`; };
    const dayPart = (days, over) => !days.length ? '' : over ? `<details class="over"><summary>${over}</summary>${days.map(oneDay).join('')}</details>` : days.map(oneDay).join('');
    return ['Your Brief', `<h1>Your Brief</h1><p class="sub">Week of ${dd(b.from)}${day.term ? `. Term ${day.term}, Week ${day.week_no} (${day.week})` : ''}</p>${b.loaded ? `<div class="seg wide" role="group" aria-label="Show">${[[0, 'For You'], [1, 'Whole School']].map(([k, n]) => `<button type="button" data-whole="${k}" aria-pressed="${!!k === all}">${n}</button>`).join('')}</div>` : `<p class="warn">This week's staff brief is not loaded${loadHere() ? `. <a href="${to('data')}">Load it</a>` : ''}. Below is what the app knows by itself.</p>`}${all && b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}
    <div class="cols"><div>${part(`To Do${todo.length ? `: ${todo.filter(x => !done.has(x.key)).length}` : ''}`, todo.map(x => x.activity_id ? `<li class="do"><span class="box">${ICON.events}</span><span>${L('events', x.activity_id, x.text)}<br><span class="mute">${dueWord(x.due, d)}</span></span></li>` : `<li class="do${done.has(x.key) ? ' done' : ''}"><input type="checkbox" data-done="${esc(x.key)}" aria-label="Done: ${esc(gist(x.text))}"${done.has(x.key) ? ' checked' : ''}><div>${said({ do: true, text: x.text, important: x.important, link: x.link })}<span class="mute">${dueWord(x.due, d)}${x.audience && !/^all staff$/i.test(x.audience) ? `. ${esc(x.audience)}` : ''}</span></div></li>`), 'todo')}
    ${dayPart(b.days.filter(x => x.date >= d))}${dayPart(b.days.filter(x => x.date < d), 'Earlier This Week')}</div>
    <div>${part('Looking Ahead', b.ahead.filter(is).map(i => row(hm(i.time_text), i)), 'day')}${part('All Week', b.ongoing.filter(is).map(i => `<li>${said(i)}</li>`), '')}${mineOnly && b.loaded ? `<p class="mute">${mineOnly}</p>` : ''}${b.loaded ? '<p class="mute">For staff only. Please do not share it outside school.</p>' : ''}</div></div>`];
  },
  me() {
    const m = me(); if (!mayChoose()) return ['Who Are You?', `<h1>${m ? `You are ${esc(m.name)}` : 'Who Are You?'}</h1><p class="sub">${signed() ? 'Your sign in says so.' : db.T.staff.length && C.test ? `These are made up people. ${loadHere() ? `<a href="${to('data')}">Load your own lists</a> to use real names.` : ''}` : C.source.shared ? 'Your sign in is not in the staff list. Ask the General Office to add it.' : `The staff list is not loaded yet. <a href="${to('data')}">Load it</a> first.`}</p>`];
    const said = (ui.q ?? '').trim(), words = said.toLowerCase().split(/\s+/).filter(Boolean), hits = said.length < 2 ? [] : db.T.staff.filter(s => (!s.active_to || s.active_to >= clock()[0]) && words.every(w => ` ${s.name} ${s.email}`.toLowerCase().includes(w))).sort((a, b) => a.name.localeCompare(b.name)), top = hits.slice(0, 8);
    return ['Who Are You?', `<h1>Who Are You?</h1><p class="sub">Choose your name once. This device remembers it, and the app opens on your own day.</p>${C.user ? `<p class="warn">${esc(C.user)} is not in the staff list, so please choose.</p>` : ''}<div class="cols"><div><form data-whoami><label class="find">Your name<input type="search" data-filter value="${esc(ui.q ?? '')}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></form>${top.length ? `<ul class="list whoami">${top.map(s => `<li><button type="button" data-iam="${esc(s.staff_id)}"><b>${esc(s.name)}</b><span class="mute">${esc([s.post || s.department, db.formClass(s.staff_id) && `Form teacher, ${db.formClass(s.staff_id)}`].filter(Boolean).join('. '))}</span></button></li>`).join('')}</ul>${hits.length > top.length ? `<p class="mute">and ${hits.length - top.length} more. Type more of your name.</p>` : ''}` : `<p class="mute">${said.length < 2 ? `Type part of your name. ${many(db.T.staff.length, 'person', 'people')} in the list.` : 'Nobody by that name is in the staff list.'}</p>`}${m ? `<p class="mute">Now set to ${esc(m.name)}. <button type="button" class="more" data-iam="">Forget Me</button></p>` : ''}</div></div>`];
  },
  data() { return ['School Data', loadHere() ? lists.view({ ...hand(), sure: ui.sure }) : `<h1>School Data</h1><p class="warn">${C.source.save ? 'Only leaders and the General Office load lists here.' : 'Lists cannot be loaded here.'}</p>`]; },
  home() {
    const [d, t] = clock(), day = db.day(d), m = me(), own = m && m.type !== 'office' && db.hasLessons(m.staff_id), all = m && ['office', 'leader'].includes(m.type), c = m && db.formClass(m.staff_id), rows = own && day.school ? db.staffDay(m.staff_id, d).filter(r => r.kind === 'lesson') : [], late = upTo('LateArrival', d, t);
    const plain = x => x.replace(/<\/?a\b[^>]*>/g, ''), hi = t < '12' ? 'morning' : t < '18' ? 'afternoon' : 'evening';
    const now = !day.school ? panel({ state: 'off', why: day.why }, 'staff', t) : own ? plain(panel(db.whereStaff(m.staff_id, d, t), 'staff', t)) : `<section class="here"><p class="top-line">Now, ${ap(t)}</p><h2>${all ? `${late.length} late today` : 'My Day'}</h2><p>${all ? `${upTo('EarlyLeave', d, t).length} leaving early` : 'Dates for the next two weeks'}</p></section>`;
    const facts = [own && day.school && many(rows.length, 'lesson') + ' today', c && day.school && `${late.filter(x => x.class_id === c).length} late in ${c}`, own && all && day.school && `${late.length} late in school`].filter(Boolean);
    return ['Home', `<p class="eyebrow">${LONG[day.dow]}, ${short(d)}${day.term ? `. Term ${day.term}, Week ${day.week_no} (${day.week})` : ''}</p><h1>Good ${hi}${m ? `, ${esc(m.name)}` : ''}</h1><ul class="tiles">${db.T.staff.length ? '' : `<li class="wide"><a href="${to('data')}">${ICON.data}<b>Load your lists to begin</b><span class="note">Staff, students, subject combinations and the timetable</span></a></li>`}${!m && mayChoose() ? `<li class="big"><a href="${to('me')}"><section class="here"><p class="top-line">First time on this device</p><h2>Who are you?</h2><p>Choose your name once to see your own day and brief.</p></section><span class="open">Choose Your Name</span></a></li>` : `<li class="big"><a href="${to('today')}">${now}${rows.length ? line(rows, t) : ''}${facts.length ? `<span class="facts-line">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</span>` : ''}<span class="open">Open My Day</span></a></li>`}${briefCard(m, d, t)}${tiles().filter(shown).map(x => `<li><a href="${esc(x.url)}"${x.out ? ' class="outside" target="_blank" rel="noopener noreferrer"' : ''}>${x.icon}<b>${esc(x.name)}${x.out ? '<span class="vh">, outside this app, opens in a new tab</span>' : ''}</b>${x.out ? `<i>${ICON.out}</i>` : ''}<span class="note">${esc(fact[x.id]?.(d, t) || x.note)}</span></a></li>`).join('')}</ul><p class="choose"><a href="${to('settings')}">Choose Tiles</a></p>`];
  },
  settings() {
    const m = me(), all = tiles(), row = x => `<li><label>${x.icon}<span><b>${esc(x.name)}</b><br><span class="mute">${esc(x.note)}</span></span><input type="checkbox" role="switch" data-tile="${esc(x.id)}"${shown(x) ? ' checked' : ''}></label></li>`;
    return ['Settings', `<h1>Settings</h1><p class="sub">Choose the tiles on your home page. Your choice is kept ${C.prefs ? 'with your account' : 'on this device'}.</p><div class="cols even"><div><section><h2>In This App</h2><ul class="list switches">${all.filter(x => !x.out).map(row).join('')}</ul></section></div><div><section><h2>Outside This App</h2><p class="mute">Public apps and official forms. They open in a new tab, and nothing about staff or students goes with them.</p><ul class="list switches">${all.filter(x => x.out).map(row).join('')}</ul></section>${Object.keys(mine.get()).length ? '<p><button type="button" class="btn" data-usual>Back to the usual tiles</button></p>' : ''}${mayChoose() ? `<section><h2>You</h2><p class="act-row"><b>${m ? esc(m.name) : 'Not chosen yet'}</b><a class="btn" href="${to('me')}">${m ? 'Not You?' : 'Choose Your Name'}</a></p></section>` : ''}${aiBox()}${loadHere() ? `<section><h2>School Data</h2><p class="mute">Load staff, students, subject combinations, the timetable and the weekly brief.</p><p><a class="btn" href="${to('data')}">Open School Data</a></p></section>` : ''}<section><h2>Still to Come</h2><dl class="takes soon">${NEXT.map(([n, m]) => `<dt>${n}</dt><dd>${m}</dd>`).join('')}</dl></section></div></div>`];
  },
  students() {
    const [d] = clock(), all = [...db.classes.keys()].sort(), n = c => db.classList(c, d).length;
    return ['Find a Student', `<h1>Find a Student</h1><p class="sub">Type a name or a class and index number, such as 2A1 5, in the box above. Or choose a class.</p>${all.length ? '' : `<p class="warn">No student list is loaded yet.${loadHere() ? ` <a href="${to('data')}">Load it</a>` : ''}</p>`}${[...new Set(all.map(c => c[0]))].map(y => `<section class="gap-s"><h2>Sec ${y}</h2><ul class="classes">${all.filter(c => c[0] === y).map(c => `<li><a href="${to('class', c)}"><b>${esc(c)}</b><span class="mute">${many(n(c), 'student')}</span></a></li>`).join('')}</ul></section>`).join('')}`];
  },
  dates(id) {
    const [d] = clock(), y = d.slice(0, 4), months = MON.map((m, i) => `${y}-${String(i + 1).padStart(2, '0')}`), on = months.includes(id) ? id : d.slice(0, 7), i = months.indexOf(on), rows = seen(on + '-01', on + '-31');
    return ['Calendar', `<h1>Calendar</h1><div class="pick-row"><label>Month<select data-go="dates">${months.map((m, k) => `<option value="${m}"${m === on ? ' selected' : ''}>${MON[k]} ${y}</option>`).join('')}</select></label></div><section>${rows.length ? `<ul class="list">${rows.map(e => dateRow(e, d)).join('')}</ul>` : '<p class="mute">Nothing this month.</p>'}<p class="pair">${i ? `<a href="${to('dates', months[i - 1])}">${MON[i - 1]}</a>` : ''}${i < 11 ? `<a href="${to('dates', months[i + 1])}">${MON[i + 1]}</a>` : ''}</p>${seenBy}</section>`];
  },
  today() {
    const [d, t] = clock(), day = db.day(d), m = me(); if (!m) return ['My Day', `<h1>${LONG[day.dow]}, ${short(d)}</h1><p class="warn">${C.user ? 'Your address is not in the staff list, so there is no timetable to show.' : 'The app does not know who you are yet.'} ${mayChoose() ? `<a href="${to('me')}">Choose your name</a>` : 'Search still works.'}</p><div class="cols"><div>${dates(d)}</div></div>`];
    const c = db.formClass(m.staff_id), own = m.type !== 'office' && db.T.lessons.some(l => l.staff_id === m.staff_id), all = ['office', 'leader'].includes(m.type);
    return ['My Day', `<h1>${LONG[day.dow]}, ${short(d)}</h1><p class="sub">${esc(m.name)}${day.term ? `. Term ${day.term}, Week ${day.week_no} (${day.week})` : ''}</p><div class="cols"><div>${own ? panel(db.whereStaff(m.staff_id, d, t), 'staff', t) + dayBlock('My lessons', x => db.staffDay(m.staff_id, x), 'staff') : day.school ? '' : panel({ state: 'off', why: day.why }, 'staff', t)}${all ? school(d, t) : ''}</div><div>${c ? myClass(c, d, t) : ''}${dates(d)}</div></div>`];
  },
  student(id) {
    const s = db.students.get(id); if (!s) return pages.lost(); const [d, t] = clock(), name = db.nameOf(id), c = db.classes.get(s.class_id), x = db.whereStudent(id, d, t), may = db.mayRead(me()?.staff_id, s.class_id), late = db.late(id, d), took = db.takesOn(id, d);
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
    const [d, t] = clock(), asked = isQuestion(q), f = asked ? null : db.search(q, d), total = f && f.departments.length + f.classes.length + f.staff.length + f.students.length; if (asked || !total || f.close) { const a = quick(q, asked); if (a) return a; }
    const cut = ui.all ? 1e4 : 12;
    const part = (h, rows) => rows.length ? `<section><h2>${h}${rows.length > 1 ? `: ${rows.length}` : ''}</h2>${people(rows.slice(0, cut).map(r => r()))}${rows.length > cut ? `<button type="button" class="more" data-all>Show all ${rows.length}</button>` : ''}</section>` : '';
    const st = part('Students', f.students.map(s => () => ['student', s.student_id, db.nameOf(s.student_id), s.class_id, inWords(db.whereStudent(s.student_id, d, t))])), ad = part('Staff', f.staff.map(s => () => ['staff', s.staff_id, s.name, s.department || cap(s.type), db.T.lessons.some(l => l.staff_id === s.staff_id) ? inWords(db.whereStaff(s.staff_id, d, t), 'staff') : 'No lessons in the timetable'])), cl = part('Classes', f.classes.map(c => () => ['class', c, c, '', and([db.classes.get(c).ft1_id, db.classes.get(c).ft2_id].filter(Boolean).map(x => db.staff.get(x)?.name))]));
    const dp = part('Departments', f.departments.map(x => () => ['teachers', x, x, '', many(db.T.staff.filter(s => s.department === x).length, 'person', 'people')]));
    $('.say').textContent = total ? many(total, 'result') : 'No results';
    return ['Search', `<h1>${total ? f.close ? 'No exact match. Close names' : 'Where they are now' : 'No match'}</h1><p class="sub">${total ? `${dd(d)}, ${ap(t)}` : `Nothing found for “${esc(q)}”. Try part of a name, a class such as 2A1, or a class and index number such as 2A1 5. Rooms are not in the data yet.`}</p>${total ? '' : `<div class="gap-s">${examples()}</div>`}<div class="cols"><div>${dp}${cl}${f.staff.length <= f.students.length ? ad + st : st + ad}</div></div>`];
  },
  teachers(id, on) {
    const [d, t] = clock(), all = db.departments(d), dept = all.includes(id) ? id : all.includes(me()?.department) ? me().department : all[0], day = okDate(on) ?? d, info = db.day(day), now = day === d;
    const rows = db.T.staff.filter(s => s.department === dept && (!s.active_to || day <= s.active_to)).map(s => { const has = db.hasLessons(s.staff_id), x = has && db.whereStaff(s.staff_id, d, t), mine = has ? db.staffDay(s.staff_id, day).filter(r => r.kind === 'lesson') : []; return { s, has, x, n: mine.length, m: mine.reduce((a, r) => a + mins(r.end) - mins(r.start), 0), free: has && info.school ? db.free([s.staff_id], day) : [], at: !has ? 3 : now && ['lesson', 'out'].includes(x.state) ? 2 : 1 }; }).sort((a, b) => a.at - b.at || a.s.name.localeCompare(b.s.name));
    return ['Find a Teacher', `<h1>Find a Teacher</h1><div class="pick-row"><label>Department<select data-go="teachers">${all.map(x => `<option${x === dept ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label>Date<input type="date" data-on="teachers" value="${day}"></label></div>
    <section>${dayNote(info)}${info.school ? grid(['Name', ...(now ? [`Now, ${ap(t)}`] : []), `Free on ${dd(day)}`, 'Teaching'], rows.map(r => [`${teacher(r.s.staff_id)}${r.s.post ? `<br><span class="mute">${esc(r.s.post)}</span>` : ''}`, ...(!r.has ? [...(now ? [''] : []), '', '<span class="mute">No timetable in the data</span>'] : [...(now ? [`${r.at === 1 ? '<b>Free.</b> ' : ''}${esc(inWords(r.x, 'staff').replace(/^Free (until)/, (_, u) => cap(u)))}`] : []), slots(r.free), r.n ? `${many(r.n, 'lesson')}<br><span class="mute">${Math.floor(r.m / 60) ? Math.floor(r.m / 60) + ' h ' : ''}${r.m % 60 ? r.m % 60 + ' min' : ''}</span>` : 'None'])])) + freeMeans : ''}</section>`];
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
    const cover = a.cover.filter(c => !c.known || c.left), sign = a.status === 'planning' ? '<p class="warn">Still being planned. Until it is approved, search shows everyone in their lessons.</p>' : '', at = r => `<span class="keep">${a.end_date ? dd(r.date) + ', ' : ''}${ap(r.start)} to ${ap(r.end)}</span>`, who = x => `<span class="keep">${teacher(x)}</span>`;
    return [a.title, `<h1>${esc(a.title)}</h1><p class="sub">${cap(a.status)}. ${esc(a.kind)}. ${when(a)}${a.venue ? '. ' + esc(a.venue) : ''}. In charge: ${teacher(a.owner_id)}</p>${sign}<div class="cols"><div>
    <section><h2>Lessons that need relief: ${cover.length}</h2>${cover.length ? grid(['Time', 'Teacher', 'Lesson', 'Students left'], cover.map(c => [at(c), who(c.staff_id), `${esc(what(c))}, ${esc(c.sitting)}`, c.known ? c.left : 'Not known']), 'Students left') : '<p class="mute">None.</p>'}</section>
    <section><h2>Lessons these students miss: ${a.missed.length}</h2>${a.guess ? unsure : ''}${a.missed.length ? mailAll(a.missed.map(r => r.staff_id), `${a.title}, ${when(a)}`) + grid(['Time', 'Teacher', 'Lesson', 'Students away'], some(a.missed).map(r => [at(r), who(r.staff_id), esc(r.title), r.students.size]), 'Away') + rest(a.missed) : '<p class="mute">None.</p>'}</section>
    ${a.risks.length ? `<section><h2>Risk assessment</h2>${grid(['Activity and hazard', 'Controls', 'Officer', 'Risk'], a.risks.map(r => [`${esc(r.step)}<br><span class="mute">${esc(r.hazard)}</span>`, esc(r.controls), r.officer_id ? who(r.officer_id) : '', `<span class="keep">${cap(db.risk(r))}</span>`]), 'Risk')}</section>` : ''}</div>
    <div><section><h2>Tasks</h2><dl class="takes">${a.tasks.map(k => `<dt>${esc(k.task)}</dt><dd${['approved', 'completed'].includes(k.status) ? '' : ' class="todo"'}>${cap(k.status)}</dd>`).join('')}</dl></section>
    <section><h2>Staff going: ${a.staff.length}</h2><ul class="list">${a.staff.map(x => `<li>${teacher(x)}</li>`).join('')}</ul></section>
    <section><h2>Students going: ${a.students.length}</h2><ul class="list names">${some(a.students).map(x => `<li><span>${L('student', x, db.nameOf(x))}</span><span class="mute">${esc(db.students.get(x)?.class_id)}</span></li>`).join('')}</ul>${rest(a.students)}</section></div></div>`];
  },
  org() {
    const c = db.chart(clock()[0]), names = a => and(a.map(s => teacher(s.staff_id)));
    return ['Org Chart', `<h1>Org Chart</h1><p class="sub">Drawn from the staff list. To change it, change a person's reporting officer there.</p>${c.loop.length ? `<p class="warn">Each of these reports to another of them, so they and their teams cannot be placed: ${names(c.loop)}. Correct the staff list.</p>` : ''}<section class="gap-s"><ul class="tree">${c.tops.map(s => person(s)).join('')}</ul>${ui.all ? '' : '<button type="button" class="more" data-all>Open every team</button>'}</section>${c.alone.length ? `<section class="gap-s"><h2>No reporting officer in the data: ${c.alone.length}</h2><p>${names(c.alone)}</p></section>` : ''}`];
  },
  lost: () => ['Not found', '<h1>Not found</h1><p class="sub">Nobody in the data has that code. Search by name or class above.</p>'],
};
const people = rows => `<ul class="list people">${rows.map(([k, id, name, more, w]) => `<li><a href="${to(k, id)}"><span><b>${esc(name)}</b>${more ? ` <span class="mute">${esc(more)}</span>` : ''}</span><span>${esc(w)}</span></a></li>`).join('')}</ul>`;

/* The AI key, where the teacher brings their own */
const aiBox = () => {
  if (!C.ai) return ''; const n = esc(C.ai.name), on = C.ai.ready(), k = C.ai.key;
  return `<section><h2>Quick Ask</h2><p class="mute">Type a question in the box at the top. The app answers common ones by itself. ${n} helps with the rest: it reads the question with names taken out, never the data.</p>${!k ? `<p>${on ? `${n} is connected.` : `${n} is not connected.`}</p>` : on ? `<p class="act-row"><b>${n} is connected.</b><button type="button" class="btn" data-key-off>Remove the Key</button></p>` : `<form class="key" data-key><label>${n} key<input type="password" name="key" autocomplete="off" spellcheck="false" placeholder="Paste your own key"></label><button class="btn">Connect</button></form>`}<p class="mute" data-key-said>${esc(ui.key ?? (on ? '' : k ? 'It stays on this device.' : ''))}</p></section>`;
};
/* What the School Data page is given */
const hand = () => ({ db, source: C.source, state: held, esc, many, dd, today: clock()[0], who: me()?.staff_id ?? '', at: realNow().join('T'), draw: move => { if (route()[0] === 'data') render(move); } });

/* The strip for trying the app as someone else, on another day. It goes when test is false */
function strip() {
  if (!C.test) return; const [d, t] = clock(), was = $('.strip')?.open, m = me() ?? { name: 'nobody yet' }, kinds = [['teacher', 'Teachers'], ['leader', 'Leaders'], ['office', 'General Office']], real = live();
  $('.strip-box').innerHTML = `<details class="strip"${was ? ' open' : ''}><summary>${held.own ? 'Your lists, on this device only' : held.changed ? 'Made up people, with your files' : 'Made up people'}<span class="long">. Showing ${dd(d)} ${d.slice(0, 4)}, ${ap(t)}${real ? ' (real time)' : ''}, as ${esc(m.name)}${m.type ? `, ${m.type === 'office' ? 'General Office' : db.formClass(m.staff_id) ? 'form teacher' : m.type}` : ''}</span>. <u>Change</u></summary><div class="set"><label>${held.own ? 'Look as' : 'Use it as'}<select data-set="me">${m.staff_id ? '' : '<option value="">Choose</option>'}${kinds.map(([k, n]) => `<optgroup label="${n}">${db.T.staff.filter(s => s.type === k).sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.staff_id}"${s === m ? ' selected' : ''}>${esc(s.name)}${db.formClass(s.staff_id) ? `, form teacher ${db.formClass(s.staff_id)}` : ''}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Date<input type="date" data-set="d" value="${d}" min="2027-01-01" max="2027-12-31"></label><label>Time<input type="time" data-set="t" value="${t}"></label><button type="button" data-real>${real ? 'Back to the test time' : 'Use the real time'}</button>${!held.own && loadHere() ? `<a class="btn" href="${to('data')}">Use Our Real Names</a>` : ''}</div></details>`;
}

const route = () => {
  const h = location.hash, [page = '', ...rest] = (h.startsWith(C.base + '/') ? h.slice(C.base.length + 1) : '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  return [Object.hasOwn(pages, page) && page !== 'lost' ? page : 'home', rest[0] ?? '', rest[1]];
};
/* The way back. The tiles are the menu, so every other page leads to them */
const UP = { student: ['students', 'Find a Student'], class: ['students', 'Find a Student'], staff: ['teachers', 'Find a Teacher'] };
const up = (page, id) => { const p = UP[page] ?? (page === 'events' && id && ['events', 'Events']); return page === 'home' ? '' : `<nav class="up" aria-label="Back to"><a href="${top()}">Home</a>${p ? `<a href="${to(p[0])}">${p[1]}</a>` : ''}</nav>`; };
function render(move) {
  const [page, id, on] = route(), was = document.activeElement, held = host.contains(was) && main.contains(was) && ['data-filter', 'data-pick', 'data-on', 'data-go', 'data-day', 'data-tile', 'data-span', 'data-whole', 'data-done', 'data-ask', 'data-start', 'data-files'].find(k => was.hasAttribute(k)), at = held && [held, was.getAttribute(held), was.tagName, held === 'data-filter' && was.selectionStart], deep = $('.pick')?.scrollTop;
  const [title, html] = pages[page](id, on);
  if (!C.routed) document.title = page === 'home' ? 'Admin One-Stop' : `${title}, Admin One-Stop`;
  main.innerHTML = up(page, id) + html; strip(); host.classList.toggle('front', page === 'home');
  if (deep) $('.pick')?.scrollTo(0, deep);
  if (at && !move) { const x = [...main.querySelectorAll(`[${at[0]}]`)].find(e => e.tagName === at[2] && (at[0] === 'data-filter' || at[0] === 'data-on' || at[0] === 'data-go' || e.getAttribute(at[0]) === at[1])); x?.focus({ preventScroll: true }); if (at[0] === 'data-filter') x?.setSelectionRange(at[3], at[3]); }
  if (page !== 'find') { if (move) box.value = ''; } else if (document.activeElement !== box) box.value = id;
  if (move && document.activeElement !== box) { if (!C.routed) scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
const go = (url, how = 'replaceState') => { history[how](null, '', url); render(); };

const act = {
  hashchange() { ui = {}; if (route()[0] !== 'data') lists.reset(); render(true); },
  input(e) {
    if (e.target === box) { const q = box.value.trim(), was = route()[0]; ui = {}; go(q ? to('find', q) : top(), was === 'find' ? 'replaceState' : 'pushState'); }
    else if ('filter' in e.target.dataset) { ui.q = e.target.value; render(); }
  },
  submit(e) {
    e.preventDefault(); if ('key' in e.target.dataset) return connect(e.target.elements.key.value.trim());
    if ('whoami' in e.target.dataset) { const only = main.querySelectorAll('.whoami [data-iam]'); if (only.length === 1) choose(db.staff.get(only[0].dataset.iam)); return; }
    const go1 = main.querySelector('.reply>.ai [data-ask-ai]'); if (route()[0] === 'find' && go1) { box.blur(); return sendAsk(); }
    const a = main.querySelectorAll('.people a'); if (route()[0] === 'find' && a.length) { box.blur(); location.hash = a[0].getAttribute('href'); }
  },
  click(e) {
    const b = e.target.closest('[data-day],[data-all],[data-real],[data-skip],button[data-pick],[data-usual],[data-span],[data-whole],[data-ask-ai],[data-key-off],[data-save],[data-cancel],[data-drop],[data-undo],[data-clear],[data-blank],[data-iam]'); if (!b) return;
    if ('skip' in b.dataset) { e.preventDefault(); main.focus(); }
    else if (b.dataset.span) { device.set('aos.brief', b.dataset.span); render(); }
    else if (b.dataset.whole) { ui.whole = b.dataset.whole === '1'; render(); }
    else if ('askAi' in b.dataset) sendAsk();
    else if ('iam' in b.dataset) choose(db.staff.get(b.dataset.iam));
    else if ('keyOff' in b.dataset) { C.ai.key.set(''); ui.key = 'The key is removed from this device.'; render(); }
    else if (b.dataset.blank) lists.blank(b.dataset.blank);
    else if (b.dataset.drop) lists.drop(b.dataset.drop, hand());
    else if ('cancel' in b.dataset) { lists.reset(); render(true); }
    else if ('save' in b.dataset) { b.disabled = true; settle(lists.save(hand()), 'Saved. The lists are in use'); }
    else if ('undo' in b.dataset) settle(C.source.undo(), 'The last load is undone');
    else if ('clear' in b.dataset) { if (ui.sure) { ui = {}; settle(C.source.clear(), 'This device is clear'); } else { ui.sure = true; render(); $('[data-clear]').focus(); } }
    else if (b.dataset.day) { ui.day = b.dataset.day; render(); }
    else if ('all' in b.dataset) { ui.all = true; render(); }
    else if (b.dataset.pick) act.pick(b.dataset.pick);
    else if ('usual' in b.dataset) { mine.set({}); render(); $('.say').textContent = 'The usual tiles are back'; $('[data-tile]').focus(); }
    else { keep.set('real', !live()); ui.day = null; render(); $('[data-real]').focus(); }
  },
  dragover(e) { if (e.target.closest('.drop')) e.preventDefault(); },
  drop(e) { if (e.target.closest('.drop')) { e.preventDefault(); lists.take([...e.dataTransfer.files], hand()); } },
  pick(x) { const [, id, on] = route(), ids = id.split(',').filter(Boolean), now = ids.includes(x) ? ids.filter(i => i !== x) : [...ids, x]; go(now.length ? to('free', now.join(','), ...(on ? [on] : [])) : to('free')); },
  change(e) {
    const k = e.target.dataset, v = e.target.value, [page, id, on] = route();
    if (k.pick) return act.pick(k.pick);
    if ('files' in k) return void lists.take([...e.target.files], hand());
    if (k.ask) return lists.answer(k.ask, v, hand());
    if (k.start) return lists.choose(k.start, hand());
    if (k.done) { ticks.set(e.target.checked ? [...ticks.get(), k.done].slice(-200) : ticks.get().filter(x => x !== k.done)); return render(); }
    if (k.tile) { const v = mine.get(), x = tiles().find(y => y.id === k.tile); if (e.target.checked === x.usual) delete v[x.id]; else v[x.id] = e.target.checked; mine.set(v); $('.say').textContent = 'Saved'; return render(); }
    if (k.go) return go(to(k.go, v, ...(on ? [on] : [])));
    if (k.on) return okDate(v) && go(to(k.on, id || $('[data-go]').value, v));
    if (!k.set || !v) return; const [d, t] = clock();
    if (k.set === 'me') keep.set('me', v); else { keep.set('real', false); keep.set('clock', k.set === 'd' ? [v, t] : [d, v]); }
    ui.day = null; render(); $(`[data-set="${k.set}"]`).focus();
  },
};

async function connect(key) {
  if (key.length < 20) { ui.key = 'That does not look like a whole key.'; return render(); } C.ai.key.set(key); const tell = $('[data-key-said]'); tell.textContent = 'Checking the key'; try { await C.ai.check(); ui.key = 'The key works. It stays on this device.'; } catch (e) { C.ai.key.set(''); ui.key = e.message === 'Failed to fetch' ? 'Google could not be reached to check the key.' : e.message; } $('.say').textContent = ui.key; if (route()[0] === 'settings') render();
}
/* Start as a form teacher who is teaching and has a late student, so there is something to see */
const start = () => { if (!C.test || first && db.staff.has(first)) return; const [d, t] = C.clock, late = new Set(db.moves(d, 'LateArrival').map(m => m.class_id)); first = db.T.classes.filter(c => late.has(c.class_id)).flatMap(c => [c.ft1_id, c.ft2_id]).find(s => s && db.whereStaff(s, d, t).now[0]?.kind === 'lesson') ?? (db.T.staff.find(s => db.formClass(s.staff_id) && db.hasLessons(s.staff_id)) ?? db.T.staff.find(s => db.hasLessons(s.staff_id)) ?? db.T.staff[0])?.staff_id; };
/* A person says who they are. Kept on this device, and never sent */
const choose = s => { iam.set(s ?? null); keep.set('me', null); ui = {}; if (s) history.replaceState(null, '', to()); render(true); $('.say').textContent = s ? `You are ${s.name}` : 'This device no longer knows who you are'; };
/* Read every table again after lists were loaded, undone or cleared */
const fetchAll = async () => { const got = await Promise.all(C.tables.map(async t => [t, await C.source.read(t)])); held = await C.source.state?.() ?? {}; return open(Object.fromEntries(got)); };
const settle = (work, words) => work.then(async () => { db = await fetchAll(); ready.set(C.source, db); if (C.test && (held.own || !db.staff.has(keep.get('me')))) keep.set('me', null); start(); if (mayChoose() && !me() && route()[0] !== 'me') { ui = {}; history.replaceState(null, '', to('me')); } render(true); $('.say').textContent = words; }).catch(e => { console.error(e); lists.reset(); main.insertAdjacentHTML('afterbegin', '<p class="warn">This browser could not keep the files, so nothing was changed. A private window may be the reason.</p>'); });

const ready = new WeakMap();
/** source: { read(table) } gives the rows of one table. user: the signed in person's email or staff_id. base: where in the address it lives, '#' here and '#/admin' in CoCher. routed: the page around it follows the address. */
export function mount(el, opts) {
  C = { base: '#', ...opts }; host = el; ui = {}; let live = true;
  el.classList.add('aos'); el.classList.toggle('within', !!C.routed);
  el.innerHTML = `<header class="bar"><a class="skip" href="#" data-skip>Skip to content</a>${C.brand ?? ''}<form role="search"><label class="vh" for="aos-q">Find a person or class, or ask a question</label><input id="aos-q" type="search" placeholder="Search, or ask a question" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></form><a class="gear" href="${to('settings')}">${ICON.settings}<span>Settings</span></a></header><div class="strip-box"></div><div class="main" tabindex="-1"><p class="wait">Opening</p></div><div class="say vh" role="status"></div>`;
  main = $('.main'); box = $('#aos-q');
  const on = ['input', 'submit', 'click', 'change', 'dragover', 'drop'], tick = setInterval(() => { if (db && live() && !document.activeElement?.closest?.('.strip-box,.pick-row,.pick,.key') && !lists.busy()) render(); }, 6e4);
  const begin = move => {
    start();
    on.forEach(k => el.addEventListener(k, act[k])); if (!C.routed) addEventListener('hashchange', act.hashchange); render(move);
  };
  const had = ready.get(C.source); db = had;
  if (had) begin(true); else fetchAll().then(made => { ready.set(C.source, made); if (live) { db = made; begin(); } }).catch(e => { if (live) main.innerHTML = '<h1>The data did not open</h1><p class="sub">Check the connection, then load the page again.</p>'; console.error(e); });
  return () => { live = false; clearInterval(tick); on.forEach(k => el.removeEventListener(k, act[k])); removeEventListener('hashchange', act.hashchange); };
}
