/* Admin One-Stop: the pages, as one block that is placed inside another page.
   index.html places it for testing. Another app may place it at an address of its own. It touches nothing outside the box it is given.
     const stop = mount(box, { source, tables, user, base, routed, ai, test, clock, home });   stop() takes it away again */
import { open, mins, addDays, dayOf, dateKind } from './engine.js';
import { gist, action, told } from './brief.js';
import { about, short, dd, ap, many, hm, span, dueWord, what, dayBrief, examsOf, linesOf as lineRows, matters, fewest } from './matters.js';
import { deck, card, comb, comic, pace, film } from './play.js';
import { understand, answer, isQuestion, mask, fromAI, PROMPT } from './ask.js';
import * as lists from './upload.js';
import * as edit from './edit.js';
import { apply } from './load.js';
import * as exam from './exam/exam.js';
import { papers, satBy, heldBy } from './exam/kb.js';
import * as daily from './live/live.js';
import * as ahead from './ahead.js';
import { act as decide, LIVE, CHANGED, undoable, reverse, later, stands } from './live/rules.js';
import { TABLES as PLANS } from './live/plan.js';
import { saveRoster, progress } from './roster.js';
import { heading } from './mylists.js';

let C, host, main, box, db, first, held = {}, ui = {};
const $ = q => host.querySelector(q);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const keep = { get: k => { try { return JSON.parse(sessionStorage.getItem('portal.' + k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem('portal.' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '), LONG = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const cap = s => s[0].toUpperCase() + s.slice(1), and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');

const realNow = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Singapore' }).slice(0, 16).split(' ');
/* The real time. While trying the app, a chosen time instead. With a school's own lists, the real time as soon as a school term is on */
const live = () => !C.test || (keep.get('real') ?? (!!held.own && !held.test && !keep.get('clock') && !!db?.day(realNow()[0]).term));
const truly = () => live() ? realNow() : keep.get('clock') ?? C.clock;
/* In a practice the app acts as if it is another day, at the real time. What changes a list goes by the true day */
const onDay = () => held.practice?.in ? [held.practice.date, truly()[1]] : truly(); // the day that Daily Ops works on
const ahead1 = () => !held.practice?.in && ahead.at();
const clock = () => { const x = ahead1(); return x ? [x.date, x.time] : onDay(); };
/* Who is using the app. A signed in email settles it. Where nobody signs in, a person chooses their name once and this device remembers.
   On shared data nobody may choose: there only the sign in counts, because it decides what a person may read. */
const signed = () => C.user && db.T.staff.find(s => s.staff_id === C.user || [s.email, ...(s.login_email ?? '').split(';')].some(e => e && e.toLowerCase() === String(C.user).toLowerCase()));
const iam = {
  get: () => { const x = device.get('aos.me'); if (!x) return; const s = db.staff.get(x.id), only = k => { const a = db.T.staff.filter(s => x[k] && s[k] === x[k]); return a.length === 1 ? a[0] : undefined; }; return s?.name === x.name ? s : only('email') ?? only('name'); }, // a new list may give new codes
  set: s => device.set('aos.me', s && { id: s.staff_id, name: s.name, email: s.email }),
};
const mayChoose = () => !C.source.shared && !signed() && (!C.test || !!held.own) && db.T.staff.length > 0;
const me = () => C.source.shared ? db.staff.get(held.me) : (C.test && db.staff.get(keep.get('me'))) || signed() || (mayChoose() ? iam.get() : C.test ? db.staff.get(first) : undefined);

/* Links and names */
const top = () => C.base + (C.routed ? '' : '/');
const to = (...parts) => C.base + '/' + parts.map(encodeURIComponent).join('/');
const L = (kind, id, text) => `<a href="${to(kind, id)}">${esc(text)}</a>`;
const teacher = id => L('staff', id, db.staff.get(id)?.name ?? id), mail = s => s.email ? `<a href="mailto:${esc(s.email)}">${esc(s.email)}</a>` : '';
/* A short gap is a break. A longer one may be a lesson the data is missing, so it is not called one */
const gapName = (from, to, who) => who === 'staff' ? 'Free' : mins(to) - mins(from) <= 40 ? 'Break' : 'No lesson found';
const unsure = '<p class="warn">The group list is not loaded for some subjects here. Where more than one group is possible, it says so.</p>';
const left = (r, t) => many(mins(r.end) - mins(t), 'min') + ' left';

/* Where a person is, in one line. Plain text, for lists */
const inWords = (x, who) => {
  if (x.state === 'off') return 'No school: ' + x.why;
  if (x.state === 'absent') return 'Absent today';
  if (x.state === 'out') return `${x.activity.in_school ? 'At' : 'Out at'} ${x.activity.title}${x.until < '23' ? ` until ${ap(x.until)}` : ''}`;
  if (x.state === 'away') return `Away${x.until < '23' ? ` until ${ap(x.until)}` : ' today'}${x.cover ? `. ${db.staff.get(x.cover)?.name} takes the lesson now` : ''}`;
  if (x.state === 'left') return `Left school at ${ap(x.move.left_at)}`;
  if (x.state === 'leaving') return `Approved to leave at ${ap(x.move.time)}, not seen out yet`;
  if (x.state === 'none') return who === 'staff' ? 'No lessons today' : 'No lessons found';
  if (x.state === 'before') return `Starts at ${ap(x.next.start)}`;
  if (x.state === 'after') return `Lessons ended at ${ap(x.last)}`;
  if (x.state === 'gap') return `${gapName(x.from, x.next.start, who)} until ${ap(x.next.start)}`;
  const r = x.now[0], until = `until ${ap(r.end)}`; if (r.kind === 'school') return `${r.title} ${until}`;
  if (who === 'staff') return `${r.for ? 'Relief: ' : ''}${what(r)}, ${r.sitting}, ${until}`;
  return x.now.length > 1 || !r.sure ? `${x.now.map(what).join(' or ')}, ${x.now.length > 1 || r.staff.length > 1 ? 'one of ' + many(new Set(x.now.flatMap(n => n.staff)).size, 'group') : 'group not confirmed'}, ${until}` : `${what(r)} with ${and(r.staff.map(s => db.staff.get(s)?.name ?? s))}, ${until}`;
};
/* The same, as the large panel */
const panel = (x, who, t) => {
  const box = (top, head, more = '') => `<section class="here" aria-label="Now"><p class="top-line">${top}</p><h2>${head}</h2>${more}</section>`, next = x.next && `<p class="next">Next, at ${ap(x.next.start)}: ${x.next.for ? 'relief, ' : ''}${esc(what(x.next))}${x.next.sitting ? ', ' + esc(x.next.sitting) : ''}${who === 'student' && x.next.sure && x.next.staff.length ? ' with ' + and(x.next.staff.map(teacher)) : ''}</p>`;
  if (x.state === 'off') return box('No school', esc(x.why));
  if (x.state === 'absent') return box('Today', 'Absent');
  if (x.state === 'out') return box(x.until < '23' ? `Now, until ${ap(x.until)}` : 'Today', x.activity.in_school ? 'At an event in school' : 'Out of school', `<p>${L('events', x.activity.activity_id, x.activity.title)}${x.activity.venue ? ', ' + esc(x.activity.venue) : ''}</p>`);
  if (x.state === 'away') return box(x.until < '23' ? `Now, until ${ap(x.until)}` : 'Today', 'Away', x.cover ? `<p>${teacher(x.cover)} takes the lesson now: ${esc(what(x.now.find(r => r.cover)))}</p>` : '');
  if (x.state === 'left') return box('Now', `Left school at ${ap(x.move.left_at)}`, `<p>Approved by ${teacher(x.move.approved_by)}</p>`);
  if (x.state === 'leaving') return box('Now', 'Leaving early', `<p>Approved to leave at ${ap(x.move.time)} by ${teacher(x.move.approved_by)}. Not seen out at the gate yet.</p>`);
  if (x.state === 'none') return box('Today', who === 'staff' ? 'No lessons' : 'No lessons found');
  if (x.state === 'before') return box('Now', 'Not started', next);
  if (x.state === 'after') return x.taught === false ? box('Today', 'No lessons', '') : box('Now', 'Lessons are over', `<p>The last one ended at ${ap(x.last)}.</p>`);
  if (x.state === 'gap') return box(`Now, until ${ap(x.next.start)}`, gapName(x.from, x.next.start, who), next);
  const r = x.now[0], end = next || '<p class="next">Nothing after this today.</p>', top = `Now, until ${ap(r.end)}. ${left(r, t)}`;
  if (r.kind === 'school') return box(top, esc(r.title), end);
  if (who === 'staff') return box(top, `${r.for ? 'Relief: ' : ''}${esc(what(r))}`, `<p>${seat(r)}${r.for ? `, for ${teacher(r.for)}` : ''}</p>${r.note ? `<p>Work for the class: ${esc(r.note)}</p>` : ''}${end}`);
  const could = [...new Set(x.now.flatMap(n => n.staff))];
  return box(top, esc(x.now.map(what).join(' or ')), `<p>${x.now.length > 1 || !r.sure ? `Group not confirmed. ${could.length > 1 ? 'With one of' : 'Perhaps with'}: ${could.map(teacher).join(', ')}` : 'With ' + and(r.staff.map(teacher))}</p>${end}`);
};
const seat = r => { const n = new Set(r.groups.flatMap(g => (db.roll.get(g) ?? []).map(m => m.student_id))).size; return `${/^\d[AB]\d$/.test(r.sitting) ? L('class', r.sitting, r.sitting) : esc(r.sitting)}${n ? ', ' + many(n, 'student') : ''}`; };

/* A person's day as a list, with five days to choose from */
const week = d => { const out = []; for (let x = d; out.length < 5; x = addDays(x, 1)) if (!['Sat', 'Sun'].includes(dayOf(x))) out.push(x); return out; };
const lv = e => e.levels ? `Sec ${and(e.levels.split(';'))}` : '';
const note = (day, year) => {
  const mine = day.changed.filter(e => !year || !e.levels || e.levels.split(';').includes(year));
  return [day.home && 'Home Based Learning: students are at home and lessons are online.', ...mine.map(e => e.effect === 'swap' ? e.follows ? `Timetable swap: lessons follow the ${e.follows.split(' ')[0]} Week ${LONG[e.follows.split(' ')[1]]} timetable.` : 'Timetable swap. Which day it follows is not in the data yet, so these lessons may be wrong.' : `${e.title}${e.levels ? ` (${lv(e)})` : ''}. Lessons may not run as shown.`)].filter(Boolean).map(x => `<p class="warn">${esc(x)}</p>`).join('');
};
const dayBlock = (title, rowsOn, who, year, also) => {
  const [d, t] = clock(), days = week(d), on = days.includes(ui.day) ? ui.day : days[0], info = db.day(on), rows = rowsOn(on), out = [];
  rows.forEach((r, i) => {
    const gap = i && mins(r.start) - Math.max(...rows.slice(0, i).map(x => mins(x.end)));
    if (gap > 0) out.push(`<li class="free"><time>${ap(rows[i - 1].end)} to ${ap(r.start)}</time><span>${gapName(rows[i - 1].end, r.start, who)}, ${gap} min</span></li>`);
    const now = on === d && r.start <= t && t < r.end;
    out.push(`<li${now ? ' class="cur" aria-current="time"' : ''}><time>${ap(r.start)} to ${ap(r.end)}</time><span><b>${esc(what(r))}</b>${r.for ? ' <span class="tag">Relief</span>' : ''}${r.kind === 'school' ? '' : `<br><span class="mute">${who === 'staff' ? `${seat(r)}${r.for ? `, for ${teacher(r.for)}${r.note ? `. Work for the class: ${esc(r.note)}` : ''}` : r.cover ? `. ${teacher(r.cover)} takes it` : ''}` : r.sure ? and(r.staff.map(teacher)) : r.staff.length > 1 ? `One of ${r.staff.length} groups` : 'Group not confirmed'}</span>`}</span></li>`);
  });
  return `<section><h2>${title}</h2><div class="days" role="group" aria-label="Choose a day">${days.map(x => { const i = db.day(x), n = rowsOn(x).filter(r => r.kind === 'lesson').length; return `<button type="button" data-day="${x}" aria-pressed="${x === on}"><b>${dayOf(x)} <small>${short(x)}</small></b><span>${i.school ? i.home ? 'Home Based Learning' : who ? many(n, 'lesson') : '' : 'No school'}</span></button>`; }).join('')}</div>
  ${note(info, year)}${who === 'student' && rows.some(r => !r.sure) ? unsure : ''}${info.school ? '' : `<p class="mute">No school on ${dd(on)}: ${esc(info.why)}.</p>`}${also?.(on, who && info.school) ?? ''}${!info.school || !who ? '' : rows.length ? `<ol class="list day">${out.join('')}</ol>` : `<p class="mute">No lessons on ${LONG[info.dow]}.</p>`}</section>`;
};

/* Pieces of Today */
const seen = (from, end, all) => { const mine = db.dateFor(me()?.staff_id, all); return db.T.events.filter(e => mine(e) && (e.end_date || e.start_date) >= from && e.start_date <= end).sort((a, b) => a.start_date.localeCompare(b.start_date) || a.start.localeCompare(b.start)); };
/* Assessments: one line for each day, for everyone */
const tests = (from, end) => { const days = new Map(); for (const p of papers(db.T)) if (p.start_date >= from && p.start_date <= end) days.set(p.start_date, [...(days.get(p.start_date) ?? []), p]); return [...days].map(([start_date, p]) => ({ title: 'Assessments', start_date, start: '~', papers: [...new Set(p.map(x => `Sec ${x.cohort} ${x.short}`))] })); };
/* The ones that touch one person: held in their own lessons, or sat by their form class */
const mineOf = m => examsOf(db, m?.staff_id), briefOf = (m, d) => dayBrief(db, m?.staff_id, d);
const ahead6 = (rows, d) => { const next = rows.filter(p => (p.end_date || p.start_date) >= d); return next.length ? `<section><h2>Assessments</h2><ul class="list names">${some(next, 6).map(p => `<li><a href="${to('exam', 'plan')}">${esc(p.short)}</a><span class="mute">${p.start_date === d ? 'Today' : dd(p.start_date)}${p.start ? `, ${ap(p.start)}` : ''}</span></li>`).join('')}</ul>${rest(next, 6)}</section>` : ''; };
/* School and department dates, with the events that staff organise among them */
const planned = (from, end, all) => [...seen(from, end, all), ...db.T.activities.filter(a => a.status !== 'cancelled' && (a.end_date || a.start_date) >= from && a.start_date <= end)].sort((a, b) => a.start_date.localeCompare(b.start_date) || a.start.localeCompare(b.start));
/* Something that comes back often, such as enrichment every Wednesday and Thursday, takes one line and not ten */
const fold = rows => { const often = new Map(), k = e => [e.title, e.start, e.end, e.audience, e.department].join('|'), one = e => e.event_id && !e.end_date; for (const e of rows) if (one(e)) often.set(k(e), [...(often.get(k(e)) ?? []), e]); return rows.flatMap(e => { const all = one(e) ? often.get(k(e)) : []; return all.length < 3 ? [e] : all[0] === e ? [{ ...e, days: all.map(x => x.start_date) }] : []; }); };
const daysOf = days => and([...new Set(days.map(x => x.slice(0, 7)))].map(m => { const n = days.filter(x => x.startsWith(m)); return `${and(n.map(x => `${dayOf(x)} ${+x.slice(8)}`))} ${MON[m.slice(5) - 1]}`; }));
const linked = t => esc(t).replace(/https:\/\/[^\s<>"&]+(?:&amp;[^\s<>"&]+)*/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">Open the link<span class="vh">, in a new tab</span></a>`);
/* The name of a date. Its details open under it. What parents are told and what is for staff are kept apart */
const dateName = (e, change) => {
  const levels = e.levels ? ` <span class="mute">${lv(e)}</span>` : '', staff = e.audience === 'staff', told = e.note ?? '', ours = e.staff_note ?? '', may = change && staff && !e.days && mayEdit(), part = (h, t) => t ? `<p class="told">${h ? `<b>${h}</b>\n` : ''}${linked(t)}</p>` : '';
  return told || ours || may ? `<details><summary>${esc(e.title)}${levels}</summary>${part(staff || !ours ? '' : 'Parents are told', told)}${part('For staff only', ours)}${may ? `<p><a href="${to('edit', 'date', e.event_id)}">Change or remove</a></p>` : ''}</details>` : `${esc(e.title)}${levels}`;
};
const dateRow = (e, d, change) => e.papers ? `<li><b>${e.start_date === d ? 'Today' : dd(e.start_date)}</b> <span class="tag">Assessments</span><br><a href="${to('exam', 'plan')}">${esc(e.papers.slice(0, 4).join(', '))}${e.papers.length > 4 ? ` and ${e.papers.length - 4} more` : ''}</a></li>`
  : `<li><b>${e.days ? daysOf(e.days) : e.start_date <= d && e.end_date > d ? `Today to ${dd(e.end_date)}` : e.start_date === d || e.start_date < d && e.end_date === d ? 'Today' : e.end_date ? `${dd(e.start_date)} to ${dd(e.end_date)}` : dd(e.start_date)}</b>${e.start ? ', ' + (e.end && !e.activity_id ? hm(span(e)) : ap(e.start)) : ''}${e.audience === 'everyone' ? ' <span class="tag pub">Parents see this</span>' : e.department ? ` <span class="tag">${esc(e.department)}</span>` : ''}${e.activity_id ? ` <span class="tag">${e.status === 'planning' ? 'Event, not approved yet' : 'Event'}</span>` : ''}<br>${e.activity_id ? L('events', e.activity_id, e.title) + (e.levels ? ` <span class="mute">${lv(e)}</span>` : '') : dateName(e, change)}</li>`;
const seenBy = '<p class="sub">Dates marked Parents see this are also on Beatty for Parents. Everything else is for staff only. Please do not share it outside school.</p>';
/* The kinds of date a person can choose to see */
const SHOW = [['', 'Everything'], ['staff', 'Staff meetings and PD'], ['school', 'School and student events'], ['exam', 'Examinations'], ['off', 'Holidays and HBL'], ['smc', 'SMC'], ['parents', 'What parents see']];
/** From tomorrow, two weeks: the calendar, and what the staff brief says is ahead, in one list. */
const coming = (d, ahead = []) => { const own = mineOf(me()).filter(p => p.start_date > d && p.start_date <= addDays(d, 13)), all = ['office', 'leader'].includes(me()?.type), rows = [...own.map(p => [p.start_date, `<li><b>${dd(p.start_date)}</b>${p.start ? `, ${ap(p.start)}` : ''}<br><a href="${to('exam', 'plan')}">${esc(p.say)}</a></li>`]), ...all ? tests(addDays(d, 1), addDays(d, 13)).map(e => [e.start_date, dateRow(e, d)]) : [], ...ahead.map(i => [i.date || '9', `<li><b>${esc(hm(i.time_text))}</b><br>${said(i)}</li>`]), ...fold(planned(addDays(d, 1), addDays(d, 13)).filter(e => !told(e, ahead))).map(e => [e.start_date, dateRow(e, d)])].sort((a, b) => a[0].localeCompare(b[0])); return `<section><h2>Coming Up</h2>${rows.length ? `<ul class="list">${some(rows).map(r => r[1]).join('')}</ul>${rest(rows)}` : '<p class="mute">Nothing in the next two weeks.</p>'}<p class="sub"><a href="${to('dates')}">Open Calendar</a></p></section>`; };
const lateRow = (m, d) => { const n = db.late(m.student_id, d).length; return `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}<br><span class="mute">${ap(m.time)}, ${esc(m.reason === 'Others' ? m.other_reason : m.reason.toLowerCase())}</span></span><span class="mute">${nth(n)} time this term</span></li>`; };
const outState = m => m.left_at && m.left_at <= clock()[1] ? `Left at ${ap(m.left_at)}` : 'Not seen out yet';
/* Until there is a record of who came late, the app says so. No record is not the same as nobody late */
const recorded = () => C.source.shared ? !!held.recorded : db.T.movements.length > 0, noRecord = '<p class="mute">Nobody has been recorded as late or leaving early in the app yet.</p>';
const upTo = (type, d, t) => db.moves(d, type).filter(m => m.time <= t);
const myClass = (c, d, t, title = `My form class, ${L('class', c, c)}`) => {
  if (!recorded()) return `<section><h2>${title}</h2>${noRecord}</section>`;
  const late = upTo('LateArrival', d, t).filter(m => m.class_id === c), out = upTo('EarlyLeave', d, t).filter(m => m.class_id === c);
  return `<section><h2>${title}</h2>${late.length || out.length ? `<ul class="list names">${late.map(m => lateRow(m, d)).join('')}${out.map(m => `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}<br><span class="mute">Leaving early, ${esc(m.reason.toLowerCase())}</span></span><span class="mute">${outState(m)}</span></li>`).join('')}</ul>` : '<p class="mute">Nobody late and nobody leaving early so far today.</p>'}</section>`;
};
const school = (d, t) => {
  if (!recorded()) return `<section><h2>Late and Leaving Early</h2>${noRecord}</section>`;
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
  people: I('<circle cx="9" cy="8.5" r="3.3"/><path d="M2.8 19.5c.5-3.7 2.9-5.6 6.2-5.6s5.7 1.9 6.2 5.6M15.5 5.6a3.2 3.2 0 0 1 0 5.9M17.6 14.3c2 .7 3.3 2.4 3.6 5.2"/>'),
  links: I('<path d="M10 13.8a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.1l-1.2 1.2M14 10.2a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'),
  home: I('<path d="M4 11.5 12 5l8 6.5M6.5 10v9.5h11V10M10.3 19.5v-5h3.4v5"/>'),
  teams: I('<path d="M12 3.5 19.5 6v6c0 4.3-3 7-7.5 8.5C7.5 19 4.5 16.3 4.5 12V6z"/><path d="M9 12l2.2 2.2L15.2 10"/>'),
  students: I('<path d="M2.5 9 12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v5c3 2.6 8 2.6 11 0v-5M21.5 9v5.5"/>'),
  teachers: I('<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.6-4 3-6 6.5-6 1.2 0 2.3.2 3.2.7"/><circle cx="17" cy="17" r="3"/><path d="m19.2 19.2 2.3 2.3"/>'),
  free: I('<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>'),
  events: I('<path d="M5 21V4M5 5c4-2 7 2 14 0v9c-7 2-10-2-14 0"/>'),
  dates: I('<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8.5 3v4M15.5 3v4"/>'),
  out: I('<path d="M8 16 16.5 7.5M9.5 7.5h7v7"/>'),
  daily: I('<path d="M8.5 5H5.5v15.5h13V5h-3"/><rect x="8.5" y="3.5" width="7" height="3.5" rx="1"/><path d="M9 11.5h6M9 15.5h4"/>'),
  relief: I('<path d="M4 8.5h14l-3.5-3.5M20 15.5H6L9.5 19"/>'),
  movement: I('<path d="M13.5 4H19v16h-5.5M4 12h10M10.5 8.5 14 12l-3.5 3.5"/>'),
  emergency: I('<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 2H5zM10 21h4"/>'),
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
/* Five main tiles hold everything. The rest are shortcuts: one page or one form, for a person who uses it often */
const TILES = [['daily', 'Daily Ops', 'Relief, late coming, leaving early and emergencies', true], ['people', 'People', 'Students, teachers, teams and who reports to whom', true], ['dates', 'Calendar', 'School and department dates, and assessments', true], ['events', 'Events', 'Plan a learning journey, competition or camp', true], ['exam', 'Exam Admin', 'Plan, book and share weighted assessments', true], ['links', 'Forms and Links', 'Official forms, public apps and tools', true],
  ['students', 'Find a Student', 'Every class and student'], ['teachers', 'Find a Teacher', 'Who in a department is free'], ['free', 'Common Free Time', 'When you and your colleagues are all free'], ['teams', 'Teams', 'Emergency roles, CCA and committees'], ['org', 'Org Chart', 'Who reports to whom'], ['relief', 'Teacher Relief', 'Who is away, and who takes each lesson'], ['movement', 'Late and Early', 'Students who come late or leave early'], ['emergency', 'Emergency', 'The headcount, for a drill or a real one'], ['data', 'School Data', 'Load lists and the weekly brief']];
/* Pages that sit behind one tile share a heading and a row of tabs */
const TABS = { 'Daily Ops': [['relief', 'Relief'], ['movement', 'Late and Early'], ['emergency', 'Emergency']], People: [['students', 'Students'], ['teachers', 'Teachers'], ['teams', 'Teams'], ['free', 'Free Time'], ['org', 'Org Chart']], Calendar: [['dates', 'Dates'], ['events', 'Events']] };
const tabRow = (name, set, on) => `<h1>${name}</h1><nav class="tabs" aria-label="${name}">${set.map(([k, n, url]) => `<a href="${url ?? to(k)}"${k === on ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`;
const tabs = (page, id) => { const [name, set] = page === 'events' && id || daily.counting(hall(), page, id) ? [] : Object.entries(TABS).find(([, t]) => t.some(x => x[0] === page)) ?? []; return set ? tabRow(name, set, page) : ''; };
/* The bar on every page, so that any part is one tap from any other. here: the pages that belong to each part */
const PARTS = [['', 'Overview', 'home', ['home', 'today', 'play', 'find']], ['daily', 'Daily', 'daily', ['relief', 'movement', 'emergency', 'practice', 'ttx']], ['people', 'People', 'people', ['students', 'teachers', 'teams', 'free', 'org', 'student', 'class', 'staff', 'edit', 'lists']], ['dates', 'Calendar', 'dates', ['dates', 'events']], ['exam', 'Exams', 'exam', ['exam']], ['links', 'Forms', 'links', ['links']]];
const bar = page => PARTS.map(([id, name, icon, here]) => `<a href="${id ? to(id) : top()}"${here.includes(page) ? ' aria-current="page"' : ''}>${ICON[icon]}<span>${name}</span></a>`).join('');
/* What a module is given: the person, the data, the page and a way to save. Every module reads and writes the same tables */
const forModule = () => ({ db, me: me(), today: truly()[0], stamp: truly().join('T'), loads: loadHere(), can: !!C.source.write, esc, short, dd, to, dialog: $('dialog.box'), toast: $('.toast'),
  draw: move => route()[0] === 'exam' && (render(move), true), open: (part, quiet) => { history[quiet ? 'replaceState' : 'pushState'](null, '', to('exam', ...(part ? [part] : []))); if (!quiet) render(true); },
  read: async names => { for (const t of names) db.T[t] = await C.source.read(t); },
  write: async ops => { const tables = apply({ ...db.T }, ops, await lists.structure()), names = [...new Set(ops.map(o => o.table))]; await C.source.write({ tables, ops }); const got = C.source.shared ? await Promise.all(names.map(t => C.source.read(t))) : names.map(t => tables[t]); names.forEach((t, i) => { db.T[t] = got[i]; }); held = await C.source.state?.() ?? {}; } });
/* What the pages of Daily Ops and Events are given. live: one action. On shared data the server works it out, and here the same rules do */
let plans; // the version of the events on this page. The server says when it has another one, so they travel only then
const fresh = async () => { const now = await C.source.state?.() ?? {}, names = LIVE.filter(t => !PLANS.includes(t) || !now.plans || now.plans !== plans), got = await Promise.all(names.map(t => C.source.read(t))); names.forEach((t, i) => { db.T[t] = got[i]; }); held = await C.source.state?.() ?? held; plans = held.plans; };
let last1 = null; // one step back, where the rules run on this page
const everything = async () => { db = await fetchAll(); ready.set(C.source, db); };
/* See the app as another member of staff, or as yourself again. Only the owner of the app is offered this, and the server decides */
async function see(id) { const s = db.staff.get(id); try { await C.source.look(id); ui = {}; await everything(); history.pushState(null, '', top()); render(true); host.scrollIntoView(); tell(id ? `You see the app as ${s.name}` : 'You are yourself again'); } catch (e) { tell(e.say ?? 'That did not work. Please try again.'); } }
const hall = () => ({ db, me: me(), role: role(), today: onDay()[0], stamp: onDay().join('T'), real: truly()[0], practice: C.source.shared ? held.practice : null, step: C.source.shared ? held.step : last1?.by === me()?.staff_id ? last1?.act : '',
  join: async on => { try { await C.source.join(on); await everything(); tell(on ? 'You are in the practice' : 'Back on the real records'); } catch (e) { tell(e.say ?? 'That did not work. Please try again.'); } render(true); },
  rehearse: async (what, date, words) => { try { await C.source.rehearse(what, date); if (what !== 'reset') await C.source.join(what === 'open'); await everything(); tell(words); } catch (e) { tell(e.say ?? 'That did not work. Please try again.'); } render(); }, esc, short, dd, ap, many, to, L, grid, what, unsure, dialog: $('dialog.box'), tell,
  draw: () => { if (daily.names.includes(route()[0])) render(); else alarm(); }, go: (page, id) => { history.pushState(null, '', to(page, ...(id ? [id] : []))); render(true); }, focus: q => main.querySelector(q)?.focus(),
  live: async (name, q) => {
    if (name === 'roster') { // the list of a teaching group is one of the school's lists, not a record of the day
      const two = ['group_members', 'group_checks'], again = async rows => { rows.forEach((r, i) => { db.T[two[i]] = r; }); db = open({ ...db.T }); ready.set(C.source, db); held = await C.source.state?.() ?? {}; };
      if (C.source.shared) return C.source.roster(q).finally(async () => again(await Promise.all(two.map(t => C.source.read(t))))); if (!C.source.write) throw Object.assign(new Error(name), { say: 'Nothing can be saved here.' });
      const x = saveRoster(db, q, { me: me()?.staff_id, role: role(), today: onDay()[0], stamp: onDay().join('T') }); if (x.why) throw Object.assign(new Error(x.why), { say: x.why }); const tables = apply({ ...db.T }, x.ops, await lists.structure()); await C.source.person({ tables, ops: x.ops }); return again(two.map(t => tables[t]));
    }
    if (C.source.shared) return C.source.live({ act: name, q }).catch(async e => { if (e.status === 409) await fresh().catch(() => {}); throw e; }).then(fresh);
    if (!C.source.write) throw Object.assign(new Error(name), { say: 'Nothing can be saved here.', status: 400 }); const S = await lists.structure(); if (name === 'undo' && !(last1 && stands(db.T, last1.ops, S))) { last1 = null; throw Object.assign(new Error(name), { say: CHANGED, status: 409 }); }
    const x = name === 'undo' ? { ops: later(db.T, last1.back) } : decide(name, q, { db, me: me()?.staff_id, role: role(), stamp: onDay().join('T') }); if (x.why) throw Object.assign(new Error(x.why), { say: x.why, status: x.status });
    const tables = apply({ ...db.T }, x.ops, S), names = [...new Set(x.ops.map(o => o.table))], back = reverse(db.T, x.ops, S); await C.source.write({ tables, ops: x.ops }); for (const t of names) db.T[t] = tables[t]; held = await C.source.state?.() ?? {}; last1 = undoable(name) ? { by: me()?.staff_id, act: name, ops: x.ops, back } : name === 'undo' ? null : last1;
  },
  print: html => { $('.paper')?.remove(); const p = document.createElement('div'); p.className = 'paper'; p.innerHTML = html; host.append(p); window.print(); } });
/* The line at the top of every page while a headcount is on */
const alarm = () => { const x = db.T.staff.length ? daily.banner(hall()) : ''; if ($('.alarm').innerHTML !== x) $('.alarm').innerHTML = x; };
/* Has anybody saved anything since? A small question to the server. Only if so are the day's tables read again */
let looking = false;
let looked = 0;
async function look() {
  looked = Date.now();
  if (!db || looking || document.hidden || !me()) return; looking = true;
  try { await daily.again(hall()); if (C.source.check) { const was = held, spot = x => `${x.practice?.in} ${x.practice?.date}`; await C.source.check(); const now = await C.source.state(); if (was.see?.id !== now.see?.id) { await everything(); render(true); } else if (was.practice?.in && !now.practice?.in) { await C.source.join(false); await everything(); tell('The practice has ended. You are back on the real records'); render(true); } else if (now.day !== was.day || spot(now) !== spot(was)) { await fresh(); alarm(); if (idle()) render(); } } } catch { /* it asks again soon */ } finally { looking = false; }
}
const NEXT = [['Resource Inventory', 'Department equipment'], ['MOE Circulars', 'Links only, never the documents']];
const tiles = () => [...TILES.map(([id, name, note, usual]) => ({ id, name, note, usual: !!usual, icon: ICON[id], url: to(id) })), ...db.T.links.filter(l => /^https:\/\//.test(l.url)).sort((a, b) => a.position - b.position).map(l => ({ id: 'link.' + l.link_id, name: l.title, note: l.note, usual: l.tile === 'usual', icon: ICON[l.link_id] ?? ICON[l.kind] ?? ICON.form, url: l.url, out: true }))].sort((a, b) => !!a.out - !!b.out);
/* A person's own choice: only what differs from the usual set is kept, so a new usual tile reaches everyone */
const device = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
const mine = { key: () => 'aos.tiles.' + (me()?.staff_id ?? 'anyone'), get: () => (C.prefs ?? device).get(mine.key()) ?? {}, set: v => (C.prefs ?? device).set(mine.key(), v) };
const shown = x => mine.get()[x.id] ?? x.usual;
/* What a tile says today, when it has something to say */
const fact = {
  people: (d, t) => fact.teachers(d, t),
  teachers(d, t) { const m = me()?.department, all = db.day(d).school ? db.T.staff.filter(s => s.department === m && db.hasLessons(s.staff_id) && (!s.active_to || d <= s.active_to)) : []; return all.length ? `${all.filter(s => !['lesson', 'out', 'away'].includes(db.whereStaff(s.staff_id, d, t).state)).length} of ${all.length} free now in ${m}` : ''; },
  exam: () => exam.waiting(forModule()), daily: () => { const x = daily.waiting(hall()); return x.emergency || x.relief || x.movement; }, relief: () => daily.waiting(hall()).relief, movement: () => daily.waiting(hall()).movement, emergency: () => daily.waiting(hall()).emergency,
  links() { const n = db.T.links.filter(l => /^https:\/\//.test(l.url)).sort((a, b) => a.position - b.position).map(l => l.title); return n.length > 3 ? `${n.slice(0, 2).join(', ')} and ${n.length - 2} more` : n.join(', '); },
  events(d) { const n = db.T.activities.filter(a => a.status !== 'cancelled' && (a.end_date || a.start_date) >= d).sort((a, b) => a.start_date.localeCompare(b.start_date))[0]; return daily.waiting(hall()).events || (n ? `${dd(n.start_date)}: ${n.title}` : ''); },
  dates(d) { const n = fold(planned(d, addDays(d, 60))).find(e => e.start_date >= d && !e.days); return n ? `${n.start_date === d ? 'Today' : dd(n.start_date)}: ${n.title}` : ''; },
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
const freeMeans = '<p class="mute">Free means free of lessons, relief and events. Meetings and duties are not in the data.</p>';
const when = a => `${dd(a.start_date)}${a.end_date ? ` to ${dd(a.end_date)}` : ''}${a.start ? `, ${ap(a.start)}${a.end ? ` to ${ap(a.end)}` : ''}` : ''}`;
const person = (s, n = 0) => { const line = `${L('staff', s.staff_id, s.name)} <span class="mute">${esc(s.post || s.department || cap(s.type))}</span>`; return s.team.length ? `<li><details${n < 1 || ui.all ? ' open' : ''}><summary>${line} <span class="count">${s.team.length}</span></summary><ul>${s.team.map(x => person(x, n + 1)).join('')}</ul></details></li>` : `<li>${line}</li>`; };

/* The honeycomb over a list of things to do. Tasks of an event are ticked on the page of the event, so they are not in it */
const hive = (todo, done) => { const own = todo.filter(x => !x.activity_id); return own.length ? `<div class="hive">${comb(own.map(x => done.has(x.key)), own.findIndex(x => x.key === ui.last))}<span class="mute">${own.filter(x => done.has(x.key)).length} of ${own.length} from the brief done</span></div>` : ''; };
/* The brief: what this person needs to know, in a few lines */
const whole = h => h.start === '00:00' && h.end === '23:59' ? 'All day' : span(h);
const ticks = { key: () => 'aos.ticks.' + (me()?.staff_id ?? 'anyone'), get: () => ahead1() ? ahead1().ticks ?? [] : (C.prefs ?? device).get(ticks.key()) ?? [], set: v => { if (ahead1()) ahead.put({ ...ahead1(), ticks: v }); else (C.prefs ?? device).set(ticks.key(), v); } }; // what is ticked while looking ahead is not kept
/* What this person may do. On shared data the server says so. On a device with your own lists, the lists are yours to keep */
const role = () => { const r = db.roleOf(me()?.staff_id), all = !!held.master; return C.source.shared ? { ...r, master: all, data: r.data || all, relief: r.relief || all, move: r.move || all, emergency: r.emergency || all } : { ...r, data: r.data || !!held.own }; };
const loadHere = () => !!C.source.save && (!C.source.shared || held.first || role().data);
const mayEdit = () => !!C.source.person && db.T.staff.length > 0 && role().data;
/* A person who has left, or whose last day is known. A day still to come is shown only to those who keep the lists */
const leaving = s => db.left(s.staff_id ?? s.student_id) ? `<p class="warn">No longer at the school. The last day was ${dd(s.active_to)} ${s.active_to.slice(0, 4)}.</p>` : s.active_to && mayEdit() ? `<p class="warn">The last day will be ${dd(s.active_to)} ${s.active_to.slice(0, 4)}.</p>` : '';
const editBtn = (kind, id) => mayEdit() ? `<p class="act-row edit-row"><a class="btn" href="${to('edit', kind, id)}">${id === 'new' ? kind === 'staff' ? 'Add a Staff Member' : 'Add a Student' : 'Change or Remove'}</a></p>` : '';
/** The lines of one day, the ones that change a person's own day first. t: the time now, so that what is over is left out. */
const linesOf = (x, t, brisk) => lineRows(x, t, brisk).map(([k, w, page, far]) => [k, w, to(...page), far]);
/** The few that matter most, still in the order of the day. */
const most = (rows, n) => { const keep = new Set([...rows].sort((a, b) => (a[3] ?? 0) - (b[3] ?? 0)).slice(0, n)); return rows.filter(r => keep.has(r)); };
const briefCard = (m, d, t) => {
  const b = briefOf(m, d), on = (device.get('aos.brief') ?? 'today') === 'week', done = new Set(ticks.get()), row = ([k, t, u]) => `<li><a href="${u}"><span class="k">${esc(k)}</span><span class="t">${esc(t)}</span></a></li>`;
  const face = wk => {
  let rows, more = 0;
  if (wk) rows = b.days.map(x => { const all = linesOf(x), n = x.lessons.length; return `<li${x.date === d ? ' class="on"' : ''}><a href="${to('today')}"><span class="k">${dayOf(x.date)} ${+x.date.slice(8)}</span><span class="t">${x.day.school ? esc([n && many(n, 'lesson'), most(all, 1)[0]?.[1]].filter(Boolean).join('. ') || 'Nothing listed')   : esc(x.day.why)}</span>${x.day.school && all.length > 1 ? `<span class="plus">+${all.length - 1}<span class="vh"> more</span></span>` : ''}</a></li>`; });
  else {
    const due = b.todo.filter(x => x.mine && !done.has(x.key) && (x.due ? x.due <= addDays(d, 3) : x.important)).map(x => [dueWord(x.due, d), action(x.text), x.activity_id ? to('events', x.activity_id) : to('today')]), day = b.today ? linesOf(b.today, t) : [], first = due.slice(0, 4 - Math.min(2, day.length)), then = most(day, 4 - first.length);
    more = due.length + day.length - first.length - then.length; rows = [...first, ...then].map(row);
  }
  return `<div class="face"${wk === on ? '' : ' inert aria-hidden="true"'}>${rows.length ? `<ul class="lines${wk ? ' wk' : ''}">${rows.join('')}</ul>` : '<p class="mute">Nothing to act on today.</p>'}<p class="brief-end"><a class="btn go" href="${to('play', wk ? 'week' : 'today')}">${PLAY}${wk ? b.from > d ? 'Play Next Week' : 'Play This Week' : 'Play Today'}</a><a href="${to('today')}">Open My Day</a>${more ? `<span class="mute">${more} more</span>` : ''}${!b.loaded && loadHere() ? `<a href="${to('data')}">Load this week's staff brief</a><a href="${to('ahead')}">Try one</a>` : ''}</p></div>`;
  };
  const seg = [['today', 'Today'], ['week', b.from > d ? 'Next Week' : 'This Week']].map(([k, n]) => `<button type="button" data-span="${k}" aria-pressed="${(k === 'week') === on}">${n}</button>`).join('');
  /* Both faces are there, one hidden behind the other, so the tiles below stay where they are when it turns */
  return `<div class="brief"><div class="brief-top"><h2>Your Brief</h2><div class="seg" role="group" aria-label="Show">${seg}</div></div><div class="faces">${face(on)}${face(!on)}</div></div>`;
};
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
/* The brief as a walk through, one card at a time. play.js draws it. Here it gets the words, for today or for the week */
const playing = (span, on) => {
  const [now, t0] = clock(), d = okDate(on) ? on : now, t = d === now ? t0 : '', week = span === 'week', m = me(), b = briefOf(m, d), done = new Set(ticks.get()), day = db.day(d), own = m && db.hasLessons(m.staff_id), row = ([k, x, u]) => `<li><a href="${u}"><span class="k">${esc(k)}</span><span class="t">${esc(x)}</span></a></li>`, list = rows => rows.length ? `<ul class="lines">${rows.map(row).join('')}</ul>` : '';
  const all = b.todo.filter(x => x.mine && !x.activity_id && (week || !x.due || x.due <= addDays(d, 3) || x.important)).slice(0, 12).map(x => ({ key: x.key, short: action(x.text), when: dueWord(x.due, d) })), fresh = new Set([...done].filter(k => !ui.play?.seen?.has(k))); // what was ticked during this film keeps its place in it
  const every = matters(db, m?.staff_id, d, { t, week, done: fresh, b }), few = fewest(every, week ? 5 : 3, week), today = b.days.find(x => x.date === d), left = own && today && day.school ? today.lessons.filter(l => !t || l.end > t) : [], hour = +(t || '08:00').slice(0, 2), at = m => week ? m.task || /^All day$/.test(m.when) || m.when.startsWith(dayOf(m.date)) ? m.task ? m.when : `${dayOf(m.date)}, ${m.when.toLowerCase()}` : `${dayOf(m.date)}, ${m.when}` : m.when;
  /* The whole day on one path: lessons and everything else, by time. What has a picture is what the film showed, or is as important */
  const here = every.filter(m => m.date === d && !m.task), path = [...left.map(l => [l.start, hm(ap(l.start)), what(l), to('staff', m.staff_id), '']), ...here.map(m => [about(m) || '00', m.when, m.say, to(...m.go), m.kind])].sort((p, q) => p[0].localeCompare(q[0])).slice(0, 11).map(p => p.slice(1));
  const days = b.days.map(x => ({ name: dayOf(x.date), n: x.day.school ? +x.date.slice(8) : 'Off', title: dd(x.date), kinds: [...new Set(every.filter(m => m.date === x.date && m.weight > 45).map(m => m.kind))].slice(0, 2), rows: x.day.school ? `${own ? `<p class="mute">${x.lessons.length ? `${many(x.lessons.length, 'lesson')}, the first at ${ap(x.lessons[0].start)}` : 'No lessons'}</p>` : ''}${list(linesOf(x).slice(0, 5))}` : `<p>${esc(x.day.why)}</p>` }));
  const count = [[week ? b.days.reduce((n, y) => n + y.lessons.length, 0) : left.length, week ? 'lesson' : 'lesson to go', week ? 'lessons' : 'lessons to go'], [all.filter(k => !done.has(k.key)).length, 'thing to do', 'things to do']].filter(x => x[0]).map(x => many(...x)).join(', ');
  const x = { esc, many, week, done, all, top: few, at, path, days, less: less() ? lively.on() ? 'on' : 'off' : '', when: week ? `${b.from > now ? 'Next week' : 'This week'}, ${dd(b.from)} to ${dd(addDays(b.from, 4))}` : `${d === now ? 'Today, ' : ''}${dd(d)}`, hello: m ? week ? `Your Week, ${m.name}` : `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, ${m.name}` : week ? 'Your Week' : 'Your Day', lead: (l => l.length > 170 ? gist(l, 170) : l)(week ? b.lead : b.leadToday), sum: count,
    dayTitle: !day.school ? day.why : t && left.some(l => l.start <= t) ? 'The Rest of Your Day' : 'Your Whole Day', dayAt: Math.max(0, b.days.findIndex(y => y.date === d)), asks: [week ? 'What is due this week?' : 'What is due today?', week ? 'What is on this Friday?' : 'What is on tomorrow?', 'Who is free at 11am?'], answer: q => (quick(q, true, true)[1]).replace(/<(\/?)h1>/g, '<$1h2>'), comic: week ? b.comic : b.comicToday,
    links: { today: to('today'), home: top(), other: week ? ['Play Today', to('play', 'today')] : ['Play the Week', to('play', 'week')] } };
  return [x, deck(x)];
};
/* Some laptops ask every page for less motion, often without the person knowing. Then the pictures stand still until that person turns the animation on, once for this device */
const less = () => matchMedia('(prefers-reduced-motion: reduce)').matches, lively = { on: () => !!device.get('aos.lively'), set: v => { device.set('aos.lively', v); host.classList.toggle('lively', v); } };
/* The card that is on now, and how long it stays. The film moves only itself: the page around it is not drawn again */
const turn = () => { const [, span, on] = route(), s = ui.play, [x, cards] = playing(span, on); s.n = Math.min(s.n, cards.length - 1); const html = card(x, cards, s); return [html, { ...pace(x, cards[s.n], s, html), n: s.n, of: cards.length, run: s.run }]; };
const reel = film(() => main?.querySelector('.play'), does => act.play(does, true)), again = () => { ui.play.still = true; ui.play.last = ''; return reel.show(...turn(), true); };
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
  team: a => [a.teams.length === 1 ? a.teams[0].team : many(a.teams.length, 'team'), a.teams.map(x => `${a.teams.length > 1 ? `<h3>${esc(x.team)}</h3>` : ''}<ul class="list names">${x.people.map(p => `<li><span>${teacher(p.staff_id)}${p.area ? ` <span class="mute">${esc(p.area)}</span>` : ''}</span>${p.role === 'Member' ? '' : `<b>${p.role}</b>`}</li>`).join('')}</ul>`).join('') + `<p><a href="${to('teams', a.teams[0].kind)}">All ${ROLE[a.teams[0].kind][1]}</a></p>`, a.teams.length === 1 ? `${ROLE[a.teams[0].kind][0]}, ${many(a.teams[0].people.length, 'person', 'people')}` : ''],
  roles: a => { const own = a.who[1] === me()?.staff_id, w = db.roleOf(a.who[1]).words; return [w.join('. '), db.rolesOf(a.who[1]).length ? roleList(a.who[1]) : '<p class="mute">No committee, CCA or emergency role is in the data.</p>', own ? 'You' : L('staff', a.who[1], named(a.who))]; },
  boss: a => [a.ro ? db.staff.get(a.ro)?.name ?? 'Not in the staff list' : 'No reporting officer in the data', `${a.ro ? `<p>Reporting officer. ${L('staff', a.ro, 'Open page')}</p>` : ''}${a.co && db.staff.has(a.co) ? `<p>Countersigning officer: ${teacher(a.co)}</p>` : ''}<p><a href="${to('org')}">Org Chart</a></p>`, a.who[1] === me()?.staff_id ? 'You report to' : `${L('staff', a.who[1], named(a.who))} reports to`],
  takes: a => { const t = db.takesOn(a.who[1], clock()[0]); return [`${many(t.length, 'subject')}`, t.length ? `<dl class="takes">${t.map(k => `<dt>${esc(db.subject(k.subjects))}</dt><dd>${k.g_level}</dd>`).join('')}</dl>` : '<p class="mute">The subject combination is not loaded yet.</p>', L('student', a.who[1], named(a.who))]; },
  form: a => [and(a.staff.map(s => db.staff.get(s)?.name ?? s)) || 'No form teacher in the data', `<ul class="list">${a.staff.map(s => `<li>${teacher(s)}<br>${mail(db.staff.get(s) ?? {})}</li>`).join('')}</ul>`, `Form teachers of ${L('class', a.cls, a.cls)}`],
  teaches: a => { const t = new Set(a.rows.map(r => r.staff)); return [t.size === 1 ? db.staff.get([...t][0]).name : t.size ? many(t.size, 'teacher') : 'Not found in the timetable', a.rows.length ? grid(['Subject', 'Teacher', ...(a.cls ? ['Students'] : [])], a.rows.map(r => [esc(r.title), teacher(r.staff), ...(a.cls ? [`${r.n} of ${a.all}`] : [])]), a.cls ? 'Students' : '') : unsure, a.cls ? `${L('class', a.cls, a.cls)}, this fortnight` : L('student', a.who[1], named(a.who))]; },
  free: a => [`${a.rows.length} of ${many(a.all, 'teacher')} free`, `<ul class="list names">${some(a.rows, 12).map(r => `<li><span>${teacher(r.staff)} <span class="mute">${esc(db.staff.get(r.staff).department)}</span></span><span>${r.slot ? `until ${ap(r.slot.end)}` : r.slots.map(span).join('<br>')}</span></li>`).join('')}</ul>${rest(a.rows, 12)}${freeMeans}`, `${esc(a.dept ? a.dept + ', ' : '')}${at2(a.date, a.time)}`],
  meet: a => [a.slots.length ? a.slots.length === 1 ? span(a.slots[0]) : many(a.slots.length, 'time') : a.why ? `No school: ${a.why}` : 'No time in common', `${a.slots.length ? slots(a.slots) : ''}<p><a href="${to('free', a.ids.filter(i => i !== me()?.staff_id).join(','), a.date)}">Other days and people</a></p>${freeMeans}`, `${a.ids.length > 1 ? 'All free: ' : 'Free: '}${esc(and(a.ids.map(i => i === me()?.staff_id ? 'you' : db.staff.get(i).name)))}, ${dd(a.date)}`],
  moves: a => { if (!recorded()) return ['No record yet', noRecord, dd(a.date)]; const late = a.type === 'LateArrival'; const mine = !a.all && (!a.cls || a.cls === a.form) && a.form; if (!a.all && !mine) return ['Not open to you', '<p class="mute">Form teachers see their own class. General Office and leaders see every class.</p>', dd(a.date)]; return [`${a.rows.length} ${late ? 'late' : 'leaving early'}${mine ? ` in ${mine}` : ''}`, `${a.rows.length ? `<ul class="list names">${a.rows.map(m => `<li><span>${L('student', m.student_id, db.nameOf(m.student_id))}, ${esc(m.class_id)}</span><span class="mute">${ap(m.time)}</span></li>`).join('')}</ul>` : ''}${mine ? '<p class="mute">You see your own form class only.</p>' : ''}`, `${a.all && a.cls ? esc(a.cls) + ', ' : ''}${dd(a.date)}`]; },
  latecount: a => !recorded() ? ['No record yet', noRecord, L('student', a.who[1], named(a.who))] : [many(a.n, 'time') + ' late this term', '', L('student', a.who[1], named(a.who))],
  out: a => [a.rows.length ? `${many(a.rows.length, 'event')} ${a.rows.length === 1 ? 'takes' : 'take'} people out of lessons` : 'No events take people out', a.rows.length ? `<ul class="list">${a.rows.map(x => `<li><b>${L('events', x.activity_id, x.title)}</b>${x.status === 'planning' ? ' <span class="tag">Not approved yet</span>' : ''}<br><span class="mute">${when(x)}. ${many(x.students.length, 'student')}. Staff: ${and(x.staff.map(teacher))}</span></li>`).join('')}</ul><p class="mute">Staff who are on leave or at courses are not in the data yet.</p>` : '<p class="mute">Staff who are on leave or at courses are not in the data yet.</p>', dd(a.date)],
  todo: a => { const done = new Set(ticks.get()), rows = a.rows.filter(x => !done.has(x.key)), d = clock()[0]; return [rows.length ? many(rows.length, 'thing') + ' to do' : 'Nothing to do', `<ul class="list day">${rows.map(x => `<li><span class="mute">${dueWord(x.due, d)}</span><span>${x.activity_id ? L('events', x.activity_id, x.text) : esc(action(x.text))}</span></li>`).join('')}</ul><p><a href="${to('today')}">Open Brief</a></p>`, 'You']; },
  things: a => [a.the ? `${dd(a.the.date)}${a.the.end && a.the.end !== a.the.date ? ` to ${dd(a.the.end)}` : ''}` : a.rows.length ? many(a.rows.length, a.words?.length ? 'match' : 'thing', a.words?.length ? 'matches' : 'things') + (a.words?.length ? '' : ' on') : 'Nothing found', a.rows.length ? `<ul class="list day">${some(a.rows, 12).map(r => `<li><span class="mute">${r.date ? `${r.due ? 'Due ' : ''}${dd(r.date)}${r.end && r.end !== r.date ? ` to ${dd(r.end)}` : ''}` : 'Any time'}${r.time ? `<br>${ap(r.time)}` : r.said ? `<br>${esc(hm(r.said))}` : ''}</span><span>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.text)}</a><br><span class="mute">${esc(r.note)}</span>` : r.go ? `<a href="${to(...r.go)}">${esc(gist(r.text, 150))}</a>` : esc(r.text)}</span></li>`).join('')}</ul>${rest(a.rows, 12)}` : '', [a.the && esc(gist(a.the.text)), a.level && `Sec ${a.level}`, a.from && (a.to && a.to !== a.from ? `${dd(a.from)} to ${dd(a.to)}` : dd(a.from))].filter(Boolean).join(', ')],
};
const ctx = () => { const [d, t] = clock(); return { db, me: me()?.staff_id, d, t }; };
const askAI = q => { const k = mask(q, ctx()); return `<div class="ai"><button type="button" class="btn main-btn" data-ask-ai>Ask ${esc(C.ai.name)}</button><p class="mute">Only this is sent: “${esc(k.text)}”. ${esc(C.ai.name)} reads the question. The app finds the answer in its own data.</p></div>`; };
/** The page for a question, or nothing when it is not one the app can answer and there is something else to show. */
const quick = (q, must, inPlay) => {
  const c = ctx(), ai = ui.ai?.q === q && ui.ai, l = ai?.lookup ?? understand(q, c), can = C.ai?.ready();
  if (ai?.wait) return ['Asking', `<h1>Asking ${esc(C.ai.name)}</h1><p class="sub">“${esc(q)}”</p>`];
  if (l) { const [head, html, sub = ''] = replies[(l.a ??= answer(l, c)).kind](l.a); $('.say').textContent = head; return ['Quick Ask', `<p class="sub">${sub}</p><h1>${esc(head)}</h1><div class="cols"><div class="reply">${html}${can && !ai ? `<details class="not"><summary>Not what you meant?</summary>${askAI(q)}</details>` : ''}</div></div>`]; }
  if (!must) return null; $('.say').textContent = 'No answer';
  return ['Quick Ask', `<h1>The app cannot answer that yet</h1>${ai?.error ? `<p class="warn">${esc(ai.error)}</p>` : ''}<div class="reply gap-s">${inPlay ? '' : examples()}${ai && !ai.error ? '<p class="mute">Gemini read the question and found nothing in this app that answers it.</p>'.replace('Gemini', esc(C.ai.name)) : can ? askAI(q) : C.ai?.key ? `<p><a href="${to('settings')}">Connect ${esc(C.ai.name)} in Settings</a> to ask in your own words.</p>` : ''}</div>`];
};
async function sendAsk() {
  const q = route()[0] === 'play' ? ui.play.q : box.value.trim(), c = ctx(), k = mask(q, c), draw = () => { if (route()[0] === 'play') again(); else render(); }; ui.ai = { q, wait: true }; draw();
  try { const lookup = fromAI(await C.ai.ask(PROMPT(c.d, c.t, [...db.subjects.values()].map(s => `${s.subject_code} ${s.name}`).join(', ')), k.text, [c.d, c.t]), k.who, c); if (ui.ai?.q === q) ui.ai = { q, lookup }; } catch (e) { if (ui.ai?.q === q) ui.ai = { q, error: e.name === 'TimeoutError' ? `${C.ai.name} took too long. Try again.` : e.message === 'Failed to fetch' ? `${C.ai.name} could not be reached. Check the connection.` : e.message }; }
  if (['find', 'play'].includes(route()[0])) draw();
}

/* What each kind of role is called: for one person, and for a list of teams */
const ROLE = { emergency: ['Emergency', 'Emergency Teams'], cca: ['CCA', 'CCA'], committee: ['Committee', 'Committees'], event: ['School Event', 'School Events'], programme: ['Programme', 'Exchanges and Industry Programmes'], level: ['Attached To', 'Attached to a Level'] };
const roleText = r => `${esc(r.team)}${r.area && r.kind === 'committee' ? `, ${esc(r.area)}` : ''}${r.role === 'Member' ? '' : ` <span class="tag">${r.role}</span>`}`;
const roleList = id => { const all = db.rolesOf(id); return `<dl class="roles">${Object.keys(ROLE).filter(k => all.some(r => r.kind === k)).map(k => `<dt>${ROLE[k][0]}</dt><dd>${all.filter(r => r.kind === k).map(r => k === 'level' ? roleText(r) : `<a href="${to('teams', k)}">${roleText(r)}</a>`).join('<br>')}</dd>`).join('')}</dl>`; };
const rolesBox = (id, title = 'Roles') => db.rolesOf(id).length ? `<section><h2>${title}</h2>${roleList(id)}</section>` : '';

/* Pages */
/* A teacher's own groups, and how many lists are still to be checked */
const myLists = h => { const { all, left } = progress(db, me()?.staff_id, clock()[0]), a = `<a href="${to('lists')}">${left.length ? `Check your class lists: ${left.length} of ${all.length} to do` : 'Your class lists are checked'}</a>`; return !all.length || h && !left.length || held.practice?.in ? '' : h ? `<section><h2>${h}</h2><p>${a}</p></section>` : `<p class="my-lists">${a}</p>`; };
const pages = {
  me() {
    const m = me(); if (!mayChoose()) return ['Who Are You?', `<h1>${m ? `You are ${esc(m.name)}` : 'Who Are You?'}</h1><p class="sub">${signed() ? 'Your sign in says so.' : db.T.staff.length && C.test ? `These are made up people. ${loadHere() ? `<a href="${to('data')}">Load your own lists</a> to use real names.` : ''}` : C.source.shared ? 'Your sign in is not in the staff list. Ask the General Office to add it.' : `The staff list is not loaded yet. <a href="${to('data')}">Load it</a> first.`}</p>`];
    const said = (ui.q ?? '').trim(), words = said.toLowerCase().split(/\s+/).filter(Boolean), hits = said.length < 2 ? [] : db.T.staff.filter(s => (!s.active_to || s.active_to >= clock()[0]) && words.every(w => ` ${s.name} ${s.email}`.toLowerCase().includes(w))).sort((a, b) => a.name.localeCompare(b.name)), top = hits.slice(0, 8);
    return ['Who Are You?', `<h1>Who Are You?</h1><p class="sub">Choose your name once. This device remembers it, and the app opens on your own day.</p>${C.user ? `<p class="warn">${esc(C.user)} is not in the staff list, so please choose.</p>` : ''}<div class="cols"><div><form data-whoami><label class="find">Your name<input type="search" data-filter value="${esc(ui.q ?? '')}" autocomplete="off" spellcheck="false" enterkeyhint="done"></label></form>${top.length ? `<ul class="list whoami">${top.map(s => `<li><button type="button" data-iam="${esc(s.staff_id)}"><b>${esc(s.name)}</b><span class="mute">${esc([s.post || s.department, db.formClass(s.staff_id) && `Form teacher, ${db.formClass(s.staff_id)}`].filter(Boolean).join('. '))}</span></button></li>`).join('')}</ul>${hits.length > top.length ? `<p class="mute">and ${hits.length - top.length} more. Type more of your name.</p>` : ''}` : `<p class="mute">${said.length < 2 ? `Type part of your name. ${many(db.T.staff.length, 'person', 'people')} in the list.` : 'Nobody by that name is in the staff list.'}</p>`}${m ? `<p class="mute">Now set to ${esc(m.name)}. <button type="button" class="more" data-iam="">Forget Me</button></p>` : ''}</div></div>`];
  },
  links() {
    const all = db.T.links.filter(l => /^https:\/\//.test(l.url)).sort((a, b) => a.position - b.position), part = (h, k) => { const rows = all.filter(l => k.includes(l.kind)); return rows.length ? `<section><h2>${h}</h2><ul class="list away">${rows.map(l => `<li><a class="outside" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${ICON[l.link_id] ?? ICON[l.kind] ?? ICON.form}<span><b>${esc(l.title)}<span class="vh">, outside this app, opens in a new tab</span></b><br><span class="mute">${esc(l.note)}</span></span><i>${ICON.out}</i></a></li>`).join('')}</ul></section>` : ''; }, known = ['form', 'public'];
    return ['Forms and Links', `<h1>Forms and Links</h1><p class="sub">These open outside this app, in a new tab. Nothing about staff or students goes with them.</p><div class="cols even"><div>${part('Forms', ['form'])}</div><div>${part('Public Apps', ['public'])}${part('Tools', [...new Set(all.map(l => l.kind))].filter(k => !known.includes(k)))}</div></div><p class="mute gap-s">Use one often? <a href="${to('settings')}">Add it to Overview</a>.</p>`];
  },
  edit(kind, id) { return edit.view(hand(), kind, id) ?? pages.lost(); },
  admins() { return edit.admins(hand()); },
  data() { return ['School Data', loadHere() ? lists.view({ ...hand(), sure: ui.sure, one: mayEdit() ? [['edit', 'staff', 'new', 'Add a Staff Member'], ['edit', 'student', 'new', 'Add a Student'], ['edit', 'date', 'new', 'Add a Date']].filter(x => x[1] !== 'student' || db.T.classes.length).map(x => `<a class="btn" href="${to(...x.slice(0, 3))}">${x[3]}</a>`).join('') : '', left: mayEdit() ? [...db.T.staff.filter(s => db.left(s.staff_id)).map(s => ['staff', s.staff_id, s.name, s.active_to]), ...db.T.students.filter(s => db.left(s.student_id)).map(s => ['student', s.student_id, `${db.nameOf(s.student_id)}, ${s.class_id}`, s.active_to])].sort((a, b) => b[3].localeCompare(a[3])).slice(0, 30).map(([k, id, n, on]) => `<li><span>${L(k, id, n)}</span><span class="mute">${short(on)}</span></li>`).join('') : '' }) : `<h1>School Data</h1><p class="warn">${C.source.save ? 'Only leaders, the General Office and Data Admins load lists here.' : 'Lists cannot be loaded here.'}</p>`]; },
  home() {
    const [d, t] = clock(), day = db.day(d), m = me(), own = m && m.type !== 'office' && db.hasLessons(m.staff_id), all = m && ['office', 'leader'].includes(m.type), c = m && db.formClass(m.staff_id), rows = own && day.school ? db.staffDay(m.staff_id, d).filter(r => r.kind === 'lesson') : [], late = upTo('LateArrival', d, t);
    const plain = x => x.replace(/<\/?a\b[^>]*>/g, ''), hi = t < '12' ? 'morning' : t < '18' ? 'afternoon' : 'evening';
    const now = !day.school ? panel({ state: 'off', why: day.why }, 'staff', t) : own ? plain(panel(db.whereStaff(m.staff_id, d, t), 'staff', t)) : `<section class="here"><p class="top-line">Now, ${ap(t)}</p><h2>${all && recorded() ? `${late.length} late today` : 'My Day'}</h2><p>${all && recorded() ? `${upTo('EarlyLeave', d, t).length} leaving early` : esc(fact.dates(d, t) || 'Dates for the next two weeks')}</p></section>`;
    const extra = own && day.school ? db.staffDay(m.staff_id, d).filter(r => r.for).length : 0, facts = [own && day.school && many(rows.length, 'lesson') + ' today', extra && many(extra, 'relief lesson'), c && day.school && recorded() && `${late.filter(x => x.class_id === c).length} late in ${c}`, own && all && day.school && recorded() && `${late.length} late in school`].filter(Boolean);
    const card = !m && mayChoose() ? `<a class="big" href="${to('me')}"><section class="here"><p class="top-line">First time on this device</p><h2>Who are you?</h2><p>Choose your name once to see your own day and brief.</p></section><span class="open">Choose Your Name</span></a>` : `<a class="big" href="${to('today')}">${now}${rows.length ? line(rows, t) : ''}${facts.length ? `<span class="facts-line">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</span>` : ''}</a>`;
    const tile = x => `<li><a href="${esc(x.url)}"${x.out ? ' class="outside" target="_blank" rel="noopener noreferrer"' : ''}>${x.icon}<b>${esc(x.name)}${x.out ? '<span class="vh">, outside this app, opens in a new tab</span>' : ''}</b>${x.out ? `<i>${ICON.out}</i>` : ''}<span class="note">${esc(fact[x.id]?.(d, t) || x.note)}</span></a></li>`;
    return ['Overview', `<p class="eyebrow">${LONG[day.dow]}, ${short(d)}${day.term ? `. Term ${day.term}, Week ${day.week_no} (${day.week})` : ''}</p><h1>${C.routed ? 'Overview' : `Good ${hi}${m ? `, ${esc(m.name)}` : ''}`}</h1>${m ? `<p class="sub">${esc([...(C.routed ? [m.name] : []), ...db.roleOf(m.staff_id).words].join('. '))}</p>` : ''}${db.T.staff.length ? '' : `<ul class="tiles one"><li><a href="${to('data')}">${ICON.data}<b>Load your lists to begin</b><span class="note">Staff, students, subject combinations and the timetable</span></a></li></ul>`}<div class="fold"><section class="card" aria-label="My Day">${card}${briefCard(m, d, t)}</section><ul class="tiles">${tiles().filter(shown).map(tile).join('')}</ul></div>`];
  },
  settings() {
    const m = me(), all = tiles(), main4 = TILES.filter(x => x[3]).map(x => x[0]), own = mine.get(), row = x => `<li><label>${x.icon}<span><b>${esc(x.name)}</b><br><span class="mute">${esc(x.note)}${x.out ? '. Opens in a new tab' : ''}</span></span><input type="checkbox" role="switch" data-tile="${esc(x.id)}"${shown(x) ? ' checked' : ''}></label></li>`;
    return ['Settings', `<h1>Settings</h1><p class="sub">Your choices are kept ${C.prefs ? 'with your account' : 'on this device'}.</p><div class="cols even"><div><section><h2>Main Tiles</h2><ul class="list switches">${all.filter(x => main4.includes(x.id)).map(row).join('')}</ul></section><section><h2>Shortcuts</h2><p class="mute">Everything here is already behind a main tile. Turn on the few you use often.</p><ul class="list switches">${all.filter(x => !main4.includes(x.id)).map(row).join('')}</ul></section>${all.some(x => own[x.id] !== undefined && own[x.id] !== x.usual) ? '<p><button type="button" class="btn" data-usual>Back to the main tiles</button></p>' : ''}</div>
    <div>${m || mayChoose() ? `<section><h2>You</h2><p class="act-row"><span><b>${m ? esc(m.name) : 'Not chosen yet'}</b>${m ? `<br><span class="mute">${esc(db.roleOf(m.staff_id).words.join('. '))}</span>` : ''}</span>${mayChoose() ? `<a class="btn" href="${to('me')}">${m ? 'Not You?' : 'Choose Your Name'}</a>` : ''}</p>${m ? '<p class="mute">Your role comes from the staff list and from the admin roles the Principal gives.</p>' : ''}</section>` : ''}${role().master && mayEdit() ? `<section><h2>Admin Roles</h2><p class="mute">Choose who may load lists, run Exam Admin and arrange relief.</p><p><a class="btn" href="${to('admins')}">Open Admin Roles</a></p></section>` : ''}${held.see && !held.see.id ? `<section><h2>See the App as a Teacher</h2><p class="mute">For testing. Open the page of a member of staff, then tap See the App as.</p><p><a class="btn" href="${to('teachers')}">Choose a Teacher</a></p></section>` : ''}${held.practice && (role().master || held.practice.date) ? `<section><h2>Practice</h2><p class="mute">Try relief, late coming and headcounts, even before the term starts. No real record is touched.</p><p><a class="btn" href="${to('practice')}">Open the Practice Page</a></p></section>` : ''}${m ? `<section><h2>Fast Forward</h2><p class="mute">Play the Weekly Brief of a later week: the cards, your questions and the comic. Nothing is saved.</p><p><a class="btn" href="${to('ahead')}">Choose a Week</a></p></section>` : ''}${loadHere() ? `<section><h2>School Data</h2><p class="mute">Load staff, students, subject combinations, the timetable and the weekly brief.</p><p><a class="btn" href="${to('data')}">Open School Data</a></p></section>` : ''}${held.reach ? `<section><h2>Connection Check</h2><p class="mute">Which outside services can this app reach? Nothing about the school is sent.</p><p><button class="btn" data-reach>Check Connections</button></p><div role="status" data-reached></div></section>` : ''}${aiBox()}<section><h2>Still to Come</h2><dl class="takes soon">${NEXT.map(([n, m]) => `<dt>${n}</dt><dd>${m}</dd>`).join('')}</dl></section></div></div>`];
  },
  students() {
    const [d] = clock(), all = [...db.classes.keys()].sort(), n = c => db.classList(c, d).length;
    return ['Find a Student', `${myLists()}<p class="sub">Type a name or a class and index number, such as 2A1 5, in the box above. Or choose a class.</p>${all.length ? editBtn('student', 'new') : ''}${all.length ? '' : `<p class="warn">No student list is loaded yet.${loadHere() ? ` <a href="${to('data')}">Load it</a>` : ''}</p>`}${[...new Set(all.map(c => c[0]))].map(y => `<section class="gap-s"><h2>Sec ${y}</h2><ul class="classes">${all.filter(c => c[0] === y).map(c => `<li><a href="${to('class', c)}"><b>${esc(c)}</b><span class="mute">${many(n(c), 'student')}</span></a></li>`).join('')}</ul></section>`).join('')}`];
  },
  dates(id, kind = '') {
    const [d] = clock(), days = [...db.T.events.map(e => e.start_date), ...db.T.weeks.map(w => w.week_start)].sort(), last = days.at(-1) ?? d, y = d.slice(0, 4), months = []; for (let m = y + (days[0]?.startsWith(y) && +days[0].slice(5, 7) > 1 && days[0] <= d ? days[0].slice(4, 7) : '-01'); m <= (last > y + '-12' ? last.slice(0, 7) : y + '-12') && months.length < 26; m = addDays(m + '-28', 5).slice(0, 7)) months.push(m);
    const on = months.includes(id) ? id : months.includes(d.slice(0, 7)) ? d.slice(0, 7) : months[0], i = months.indexOf(on), show = SHOW.some(x => x[0] === kind) ? kind : '', name = m => `${MON[m.slice(5) - 1]}${m.startsWith(y) ? '' : ' ' + m.slice(0, 4)}`, fits = e => !show || (show === 'parents' ? e.audience === 'everyone' : e.papers ? show === 'exam' : e.activity_id ? show === 'school' : dateKind(e) === show);
    const rows = fold([...planned(on + '-01', on + '-31', true), ...tests(on + '-01', on + '-31')].filter(fits).sort((p, q) => p.start_date.localeCompare(q.start_date) || p.start.localeCompare(q.start))), staffOnly = db.T.events.some(e => e.audience === 'staff'), go = m => to('dates', m, ...(show ? [show] : []));
    return ['Calendar', `<div class="pick-row"><label>Month<select data-go="dates">${months.map(m => `<option value="${m}"${m === on ? ' selected' : ''}>${name(m)}${m.startsWith(y) ? ' ' + y : ''}</option>`).join('')}</select></label><label>Show<select data-show>${SHOW.map(([k, n]) => `<option value="${k}"${k === show ? ' selected' : ''}>${n}</option>`).join('')}</select></label></div>${mayEdit() ? `<p class="act-row edit-row"><a class="btn" href="${to('edit', 'date', 'new')}">Add a Date</a></p>` : ''}${staffOnly || C.source.shared && !loadHere() ? '' : `<p class="warn">The school calendar is not loaded yet, so most dates for staff are missing.${loadHere() ? ` <a href="${to('data')}">Load it</a>` : ''}</p>`}<section>${rows.length ? `<ul class="list">${rows.map(e => dateRow(e, d, true)).join('')}</ul>` : `<p class="mute">Nothing${show ? ' of this kind' : ''} this month.</p>`}<p class="pair">${i ? `<a href="${go(months[i - 1])}">${name(months[i - 1])}</a>` : ''}${i < months.length - 1 ? `<a href="${go(months[i + 1])}">${name(months[i + 1])}</a>` : ''}</p>${seenBy}</section>`];
  },
  ahead: () => ahead.page({ db, esc, to, today: truly()[0], inside: !!held.practice?.in }),
  play(span, on) {
    ui.play ??= { n: 0, seen: new Set(), still: false, run: true }; const [html, at] = turn(); ui.play.at = at; return [span === 'week' ? 'Your Week' : 'Your Day', html];
  },
  today() {
    const [d, t] = clock(), day = db.day(d), m = me(), b = briefOf(m, d), lens = ui.lens ?? '', whole = lens === 'all', is = x => !lens ? x.mine : whole || !x.levels || x.levels.split(';').some(l => lens.includes(l)), done = new Set(ticks.get()), lead = ['office', 'leader'].includes(m?.type), own = m && m.type !== 'office' && db.hasLessons(m.staff_id), c = m && db.formClass(m.staff_id), todo = b.todo.filter(is), row = (k, i) => `<li><span class="mute">${esc(k)}</span>${said(i)}</li>`;
    // what is on a day besides lessons: being out, students away, lines of the staff brief, dates
    const more = x => [...linesOf({ ...x, items: [], dates: [], relief: [] }).map(([k, t, u]) => `<li><span class="mute">${esc(k)}</span><a href="${u}">${esc(t)}</a></li>`), ...x.items.filter(is).map(i => row(hm(i.time_text), i)), ...x.dates.map(e => `<li><span class="mute">${e.start ? hm(ap(e.start)) : 'All day'}</span><div>${dateName(e)}</div></li>`)];
    const also = (on, lessons) => { const x = briefOf(m, on).days.find(x => x.date === on), rows = x ? more(x) : []; return `${rows.length ? `<ul class="list day also">${rows.join('')}</ul>` : lessons ? '' : '<p class="mute">Nothing else listed.</p>'}${lessons ? '<h3>Lessons</h3>' : ''}`; };
    const task = x => x.activity_id ? `<li class="do"><span class="box">${ICON.events}</span><span>${L('events', x.activity_id, x.text)}<br><span class="mute">${dueWord(x.due, d)}</span></span></li>` : `<li class="do${done.has(x.key) ? ' done' : ''}"><input type="checkbox" data-done="${esc(x.key)}" aria-label="Done: ${esc(gist(x.text))}"${done.has(x.key) ? ' checked' : ''}><div>${said({ do: true, text: x.text, important: x.important, link: x.link })}<span class="mute">${dueWord(x.due, d)}${x.audience && !/^all staff$/i.test(x.audience) ? `. ${esc(x.audience)}` : ''}</span></div></li>`;
    const early = b.days.filter(x => x.date < d).map(x => [x, more(x)]).filter(x => x[1].length), ongoing = b.ongoing.filter(is);
    return ['My Day', `<h1>${LONG[day.dow]}, ${short(d)}</h1><p class="sub">${[m && esc(m.name), day.term && `Term ${day.term}, Week ${day.week_no} (${day.week})`].filter(Boolean).join('. ')}</p>${m ? '' : `<p class="warn">${C.user ? 'Your address is not in the staff list, so there is no timetable to show.' : 'The app does not know who you are yet.'} ${mayChoose() ? `<a href="${to('me')}">Choose your name</a>` : 'Search still works.'}</p>`}
    ${b.loaded ? `<div class="seg wide" role="group" aria-label="Show">${[['', 'For You'], ['all', 'Whole School'], ['1', 'Sec 1'], ['2', 'Sec 2'], ['3', 'Sec 3'], ['45', 'Sec 4/5']].map(([k, n]) => `<button type="button" data-whole="${k}" aria-pressed="${k === lens}">${n}</button>`).join('')}</div>` : ''}<p class="act-row"><a class="btn go" href="${to('play', 'today')}">${PLAY}Play Today</a><a class="btn go" href="${to('play', 'week')}">${PLAY}Play ${b.from > d ? 'Next' : 'This'} Week</a></p>${whole && b.lead ? `<p class="lead">${esc(b.lead)}</p>` : ''}
    <div class="cols"><div>${own ? panel(db.whereStaff(m.staff_id, d, t), 'staff', t) : day.school ? '' : panel({ state: 'off', why: day.why }, 'staff', t)}
    ${todo.length ? `<section><h2>To Do: ${todo.filter(x => !done.has(x.key)).length}</h2>${hive(todo, done)}<ul class="list todo">${todo.map(task).join('')}</ul></section>` : ''}
    ${dayBlock('Day by Day', x => own ? db.staffDay(m.staff_id, x) : [], own ? 'staff' : '', '', also)}${lead ? school(d, t) : ''}</div>
    <div>${c ? myClass(c, d, t) : ''}${myLists('Your Class Lists')}${coming(d, b.ahead.filter(is))}${ongoing.length ? `<section><h2>All Week</h2><ul class="list">${ongoing.map(i => `<li>${said(i)}</li>`).join('')}</ul></section>` : ''}${early.length ? `<details class="over"><summary>Earlier This Week</summary>${early.map(([x, rows]) => `<section><h2>${dd(x.date)}</h2><ul class="list day">${rows.join('')}</ul></section>`).join('')}</details>` : ''}
    ${b.comic.length ? `<section class="still"><h2>A Lighter Note</h2>${comic(b.comic, 9, esc)}</section>` : ''}${m ? rolesBox(m.staff_id, 'Your Roles') : ''}<p class="mute">${b.loaded ? `The staff brief is for staff only. Please do not share it outside school.${lead ? ' You see every level.' : ''}` : `This week's staff brief is not loaded.${loadHere() ? ` <a href="${to('data')}">Load it</a>` : ''}`}</p></div></div>`];
  },
  student(id) {
    const s = db.students.get(id); if (!s) return pages.lost(); const [d, t] = clock(), name = db.nameOf(id), c = db.classes.get(s.class_id), x = db.whereStudent(id, d, t), may = db.mayRead(me()?.staff_id, s.class_id), late = db.late(id, d), took = db.takesOn(id, d);
    return [name, `<h1>${esc(name)}</h1><p class="sub">${L('class', s.class_id, s.class_id)}${s.index_no ? `, index ${esc(s.index_no)}` : ''}, code ${esc(id)}</p>${leaving(s)}${editBtn('student', id)}<div class="cols"><div>${panel(x, 'student', t)}${dayBlock('Lessons', y => db.studentDay(id, y), 'student', s.class_id[0])}<p class="mute">This follows the timetable. It does not know yet who is absent today.</p></div>
    <div><section><h2>Form teachers</h2><ul class="list">${db.formTeachers(s.class_id).map(f => `<li>${teacher(f)}<br>${mail(db.staff.get(f))}</li>`).join('')}</ul></section>
    <section><h2>Subjects</h2>${took.length ? `<dl class="takes">${took.map(k => [db.subject(k.subjects), k.g_level]).sort((a, b) => !a[1] - !b[1] || a[0].localeCompare(b[0])).map(([n, g]) => `<dt>${esc(n)}</dt><dd>${g}</dd>`).join('')}</dl>` : '<p class="mute">The subject combination is not loaded yet.</p>'}</section>
    ${ahead6(satBy(db, id, d), d)}${may && !recorded() ? `<section><h2>Late This Term</h2>${noRecord}</section>` : may ? `<section><h2>Late this term: ${late.length}</h2>${late.length ? `<ul class="list names">${[...late].reverse().map(m => `<li><span>${dd(m.date)}, ${ap(m.time)}</span><span class="mute">${esc(m.other_reason || m.reason)}</span></li>`).join('')}</ul>` : ''}</section>` : '<p class="mute">The late record is open to the form teachers, General Office and leaders.</p>'}</div></div>`];
  },
  staff(id) {
    const s = db.staff.get(id); if (!s) return pages.lost(); const [d, t] = clock(), c = db.formClass(id), own = db.T.lessons.some(l => l.staff_id === id);
    return [s.name, `<h1>${esc(s.name)}</h1><p class="sub">${s.post && !/^teacher$/i.test(s.post) ? esc(s.post) + '. ' : ''}${s.department ? L('teachers', s.department, s.department) : cap(s.type)}${c ? `. Form teacher of ${L('class', c, c)}` : ''}</p>${leaving(s)}${editBtn('staff', id)}<div class="cols"><div>${own ? panel(db.whereStaff(id, d, t), 'staff', t) + dayBlock('Lessons', x => db.staffDay(id, x), 'staff') : '<p class="mute">No lessons in the timetable.</p>'}</div><div><section><h2>Contact</h2><p>${mail(s) || '<span class="mute">No email in the data yet.</span>'}</p>${s.ro_id && db.staff.has(s.ro_id) ? `<p class="mute">Reports to ${teacher(s.ro_id)}${s.co_id && db.staff.has(s.co_id) ? `. Countersigned by ${teacher(s.co_id)}` : ''}</p>` : ''}</section>${rolesBox(id)}${C.source.shared && held.see && !held.see.id && id !== me()?.staff_id && !db.left(id) ? `<section><h2>For Testing</h2><p class="mute">See the app, and CoCher’s pages, as ${esc(s.name)} finds them. Nothing can be saved, except in a practice. It is written in the record.</p><p><button type="button" class="btn" data-see="${esc(id)}">See the App as ${esc(s.name)}</button></p></section>` : ''}${own && me() && id !== me().staff_id ? `<section><h2>To meet</h2><p><a href="${to('free', id)}">See when you are both free</a></p></section>` : ''}</div></div>`];
  },
  class(id) {
    const c = db.classes.get(id); if (!c) return pages.lost(); const [d, t] = clock(), all = db.classList(id, d).map(s => [s, inWords(db.whereStudent(s.student_id, d, t))]), at = new Map(); for (const [, w] of all) at.set(w, (at.get(w) ?? 0) + 1);
    return [id, `<h1>${esc(id)}</h1><p class="sub">Sec ${id[0]}, TG ${id[1]}. ${many(all.length, 'student')}</p><div class="cols"><div><section><h2>Now, at ${ap(t)}</h2>${note(db.day(d), id[0])}${all.some(([s]) => db.studentDay(s.student_id, d).some(r => !r.sure)) ? unsure : ''}<ul class="list names">${[...at].sort((a, b) => b[1] - a[1]).map(([w, n]) => `<li><span>${esc(w)}</span><b>${n}</b></li>`).join('')}</ul></section>
    <section><h2>Students</h2>${people(all.map(([s, w]) => ['student', s.student_id, db.nameOf(s.student_id), 'no. ' + s.index_no, w]))}</section></div>
    <div><section><h2>Form teachers</h2><ul class="list">${db.formTeachers(id).map(f => `<li>${teacher(f)}<br>${mail(db.staff.get(f))}</li>`).join('')}</ul></section>${db.mayRead(me()?.staff_id, id) ? myClass(id, d, t, 'Late or leaving today') : ''}${ahead6(papers(db.T).filter(p => p.cohort === +id[0] && (!p.tg || p.tg === id[1])), d)}</div></div>`];
  },
  find(q) {
    const [d, t] = clock(), asked = isQuestion(q), tm = asked || q.trim().length < 3 ? [] : db.teams().filter(x => x.kind !== 'level' && q.trim().toLowerCase().split(/\s+/).every(w => ` ${x.team}`.toLowerCase().includes(' ' + w))).slice(0, 6), f = asked ? null : db.search(q, d), total = f && tm.length + f.departments.length + f.classes.length + f.staff.length + f.students.length; if (asked || !total || f.close && !tm.length) { const a = quick(q, asked); if (a) return a; }
    const cut = ui.all ? 1e4 : 12;
    const part = (h, rows) => rows.length ? `<section><h2>${h}${rows.length > 1 ? `: ${rows.length}` : ''}</h2>${people(rows.slice(0, cut).map(r => r()))}${rows.length > cut ? `<button type="button" class="more" data-all>Show all ${rows.length}</button>` : ''}</section>` : '';
    const st = part('Students', f.students.map(s => () => ['student', s.student_id, db.nameOf(s.student_id), s.class_id, inWords(db.whereStudent(s.student_id, d, t))])), ad = part('Staff', f.staff.map(s => () => ['staff', s.staff_id, s.name, s.department || cap(s.type), db.T.lessons.some(l => l.staff_id === s.staff_id) ? inWords(db.whereStaff(s.staff_id, d, t), 'staff') : 'No lessons in the timetable'])), cl = part('Classes', f.classes.map(c => () => ['class', c, c, '', and([db.classes.get(c).ft1_id, db.classes.get(c).ft2_id].filter(Boolean).map(x => db.staff.get(x)?.name))]));
    const tp = part('Teams', tm.map(x => () => ['teams', x.kind, x.team, ROLE[x.kind][0], `${x.people[0].role === 'Member' ? '' : `${db.staff.get(x.people[0].staff_id).name}, ${x.people[0].role}. `}${many(x.people.length, 'person', 'people')}`]));
    const dp = part('Departments', f.departments.map(x => () => ['teachers', x, x, '', many(db.T.staff.filter(s => s.department === x).length, 'person', 'people')]));
    $('.say').textContent = total ? many(total, 'result') : 'No results';
    return ['Search', `<h1>${total ? f.close ? 'No exact match. Close names' : 'Where they are now' : 'No match'}</h1><p class="sub">${total ? `${dd(d)}, ${ap(t)}` : `Nothing found for “${esc(q)}”. Try part of a name, a class such as 2A1, or a class and index number such as 2A1 5. Rooms are not in the data yet.`}</p>${total ? '' : `<div class="gap-s">${examples()}</div>`}<div class="cols"><div>${dp}${cl}${tp}${f.staff.length <= f.students.length ? ad + st : st + ad}</div></div>`];
  },
  teachers(id, on) {
    const [d, t] = clock(), all = db.departments(d), dept = all.includes(id) ? id : all.includes(me()?.department) ? me().department : all[0], day = okDate(on) ?? d, info = db.day(day), now = day === d;
    const rows = db.T.staff.filter(s => s.department === dept && (!s.active_to || day <= s.active_to)).map(s => { const has = db.hasLessons(s.staff_id), x = has && db.whereStaff(s.staff_id, d, t), mine = has ? db.staffDay(s.staff_id, day).filter(r => r.kind === 'lesson') : []; return { s, has, x, n: mine.length, m: mine.reduce((a, r) => a + mins(r.end) - mins(r.start), 0), free: has && info.school ? db.free([s.staff_id], day) : [], at: !has ? 3 : now && ['lesson', 'out', 'away'].includes(x.state) ? 2 : 1 }; }).sort((a, b) => a.at - b.at || a.s.name.localeCompare(b.s.name));
    return ['Find a Teacher', `<div class="pick-row"><label>Department<select data-go="teachers">${all.map(x => `<option${x === dept ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label><label>Date<input type="date" data-on="teachers" value="${day}"></label></div>
    ${editBtn('staff', 'new')}<section>${dayNote(info)}${info.school ? grid(['Name', ...(now ? [`Now, ${ap(t)}`] : []), `Free on ${dd(day)}`, 'Teaching'], rows.map(r => [`${teacher(r.s.staff_id)}${r.s.post ? `<br><span class="mute">${esc(r.s.post)}</span>` : ''}`, ...(!r.has ? [...(now ? [''] : []), '', '<span class="mute">No timetable in the data</span>'] : [...(now ? [`${r.at === 1 ? '<b>Free.</b> ' : ''}${esc(inWords(r.x, 'staff').replace(/^Free (until)/, (_, u) => cap(u)))}`] : []), slots(r.free), r.n ? `${many(r.n, 'lesson')}<br><span class="mute">${Math.floor(r.m / 60) ? Math.floor(r.m / 60) + ' h ' : ''}${r.m % 60 ? r.m % 60 + ' min' : ''}</span>` : 'None'])])) + freeMeans : ''}</section>`];
  },
  free(id, on) {
    const [d] = clock(), m = me(), start = okDate(on) ?? d, self = m && db.hasLessons(m.staff_id) ? [m.staff_id] : [], ids = id.split(',').filter(x => db.staff.has(x) && x !== self[0]), q = (ui.q ?? '').trim().toLowerCase();
    const all = db.T.staff.filter(s => db.hasLessons(s.staff_id) && s.staff_id !== self[0] && (!q || `${s.name} ${s.department}`.toLowerCase().includes(q))).sort((a, b) => a.name.localeCompare(b.name));
    return ['Common Free Time', `<p class="sub">Choose colleagues to see when ${self.length ? 'you are all' : 'they are all'} free.</p><div class="cols even"><div><section><h2>${ids.length ? many(ids.length, 'colleague') + ' chosen' : 'Colleagues'}</h2>${ids.length ? `<ul class="chosen">${ids.map(x => `<li><button type="button" data-pick="${x}" aria-label="Remove ${esc(db.staff.get(x).name)}">${esc(db.staff.get(x).name)}<span aria-hidden="true"> ×</span></button></li>`).join('')}</ul>` : ''}
    <label class="find">Name or department<input type="search" data-filter value="${esc(ui.q ?? '')}" autocomplete="off"></label><ul class="list pick">${all.map(s => `<li><label><input type="checkbox" data-pick="${s.staff_id}"${ids.includes(s.staff_id) ? ' checked' : ''}><span>${esc(s.name)} <span class="mute">${esc(s.department)}</span></span></label></li>`).join('') || '<li class="mute">Nobody by that name.</li>'}</ul></section></div>
    <div><section><h2>${ids.length ? self.length ? 'When you are all free' : 'When they are all free' : 'Five school days'}</h2>${ids.length ? `<ul class="list">${week(start).map(x => { const i = db.day(x); return `<li><b>${dd(x)}</b>${i.school ? `${i.changed.length || i.home ? ' <span class="tag">Lessons may change</span>' : ''} ${slots(db.free([...self, ...ids], x))}` : ` <span class="mute">${esc(i.why)}</span>`}</li>`; }).join('')}</ul><p class="pair">${start > d ? `<a href="${to('free', ids.join(','), addDays(start, -7))}">Earlier</a>` : ''}<a href="${to('free', ids.join(','), addDays(start, 7))}">A week later</a></p>${freeMeans}` : '<p class="mute">Nobody chosen yet.</p>'}</section></div></div>`];
  },
  events: (id, on) => [id && id !== 'new' && db.event(id)?.title || (id === 'new' ? 'Plan an Event' : 'Events'), daily.view(hall(), 'events', id, on)],
  teams(id) {
    const all = db.teams(), kinds = Object.keys(ROLE).filter(k => all.some(x => x.kind === k)), on = kinds.includes(id) ? id : kinds[0], mineIn = new Set(db.rolesOf(me()?.staff_id).map(r => r.kind + '|' + r.team)); if (!on) return ['Teams', `<p class="warn">No committees, CCA or emergency teams are loaded yet. They come with the staff list.${loadHere() ? ` <a href="${to('data')}">Load it</a>` : ''}</p>`];
    // a group of emergency teams is named by its own row, such as Search and Rescue Group for SRG
    const set = all.filter(x => x.kind === on), long = a => set.find(x => x.area === a && x.team.split(' ').filter(w => !/^(and|of|the|for)$/i.test(w)).map(w => w[0]).join('').toUpperCase() === a)?.team ?? a, areas = [...new Set(set.map(x => x.area))].sort((a, b) => !a - !b || a.localeCompare(b));
    const box = x => `<section class="team${mineIn.has(on + '|' + x.team) ? ' own' : ''}"><h3>${x.area && x.team === long(x.area) ? 'Group Leads' : esc(x.team)}${mineIn.has(on + '|' + x.team) ? ' <span class="tag">You</span>' : ''}</h3><ul class="list names">${some(x.people, 6).map(p => `<li><span>${teacher(p.staff_id)}${p.area ? ` <span class="mute">${esc(p.area)}</span>` : ''}</span>${p.role === 'Member' ? '' : `<b>${p.role}</b>`}</li>`).join('')}</ul>${rest(x.people, 6)}</section>`;
    return ['Teams', `<div class="pick-row"><label>Show<select data-go="teams">${kinds.map(k => `<option value="${k}"${k === on ? ' selected' : ''}>${ROLE[k][1]}</option>`).join('')}</select></label></div>${areas.map(a => `${a ? `<h2 class="gap-s">${esc(long(a))}</h2>` : areas.length > 1 ? '<h2 class="gap-s">Other Groups</h2>' : ''}<div class="teams">${set.filter(x => x.area === a).sort((p, q) => (q.team === long(a)) - (p.team === long(a))).map(box).join('')}</div>`).join('')}`];
  },
  relief: id => ['Relief', daily.view(hall(), 'relief', id)], movement: id => ['Late and Early', daily.view(hall(), 'movement', id)], emergency: id => ['Emergency', daily.view(hall(), 'emergency', id)], practice: () => ['Practice', daily.view(hall(), 'practice')], ttx: id => ['Table Top Exercise', daily.view(hall(), 'ttx', id)],
  lists: id => [heading(hall(), id), `${id ? '' : '<h1>My Class Lists</h1>'}${daily.view(hall(), 'lists', id)}`],
  exam(part) { const h = forModule(), [on, html] = exam.view(h, part); return ['Exam Admin', tabRow('Exam Admin', exam.tabs(h).map(([k, n]) => [k, n, to('exam', k)]), on) + html]; },
  org() {
    const c = db.chart(clock()[0]), names = a => and(a.map(s => teacher(s.staff_id)));
    return ['Org Chart', `<p class="sub">Drawn from the staff list. To change it, change a person's reporting officer there.</p>${c.loop.length ? `<p class="warn">Each of these reports to another of them, so they and their teams cannot be placed: ${names(c.loop)}. Correct the staff list.</p>` : ''}<section class="gap-s"><ul class="tree">${c.tops.map(s => person(s)).join('')}</ul>${ui.all ? '' : '<button type="button" class="more" data-all>Open every team</button>'}</section>${c.alone.length ? `<section class="gap-s"><h2>No reporting officer in the data: ${c.alone.length}</h2><p>${names(c.alone)}</p></section>` : ''}`];
  },
  lost: () => ['Not found', '<h1>Not found</h1><p class="sub">Nobody in the data has that code. Search by name or class above.</p>'],
};
const people = rows => `<ul class="list people">${rows.map(([k, id, name, more, w]) => `<li><a href="${to(k, id)}"><span><b>${esc(name)}</b>${more ? ` <span class="mute">${esc(more)}</span>` : ''}</span><span>${esc(w)}</span></a></li>`).join('')}</ul>`;

/* The AI key, where the teacher brings their own */
const aiBox = () => {
  if (!C.ai || !C.ai.key && !C.ai.ready()) return ''; const n = esc(C.ai.name), on = C.ai.ready(), k = C.ai.key;
  return `<section><h2>Quick Ask</h2><p class="mute">Type a question in the box at the top. The app answers common ones by itself. ${n} helps with the rest: it reads the question with names taken out, never the data.</p>${!k ? `<p>${on ? `${n} is connected.` : `${n} is not connected.`}</p>` : on ? `<p class="act-row"><b>${n} is connected.</b><button type="button" class="btn" data-key-off>Remove the Key</button></p>` : `<form class="key" data-key><label>${n} key<input type="password" name="key" autocomplete="off" spellcheck="false" placeholder="Paste your own key"></label><button class="btn">Connect</button></form>`}<p class="mute" data-key-said>${esc(ui.key ?? (on ? '' : k ? 'It stays on this device.' : ''))}</p></section>`;
};
/* What the School Data page is given */
const hand = () => ({ db, source: C.source, state: held, esc, many, dd, today: truly()[0], who: me()?.staff_id ?? '', at: realNow().join('T'), draw: move => { if (route()[0] === 'data') render(move); },
  // for one person at a time
  to, role: role(), trial: C.source.shared ? !!held.test : !held.own, save: async (c, words, page) => { await C.source.person(c); db = await fetchAll(); ready.set(C.source, db); if (Array.isArray(page)) history.replaceState(null, '', to(...page)); render(Array.isArray(page)); tell(words); } });
let told1; const tell = words => { const el = $('.toast'); el.textContent = words; clearTimeout(told1); told1 = setTimeout(() => { el.textContent = ''; }, 5000); };

/* The strip for trying the app as someone else, on another day. It goes when test is false */
function strip() {
  const as = C.source.shared && held.see?.id && me(), stop = as ? '<button type="button" data-see="">Be Yourself Again</button>' : '';
  const inn = held.practice?.in ? `<p class="in-practice"><b>Practice${as ? `, as ${esc(as.name)}` : ''}</b><span>As if today is ${dd(held.practice.date)}.<span class="far"> Nothing in Daily Ops or Events is real.</span>${db.T.group_members.some(m => m.test) ? ' Teaching groups are filled at random.' : ''}</span>${stop}<a href="${to('practice')}">${as ? 'Leave the Practice' : 'Leave or Manage'}</a></p>` : as && `<p class="in-practice"><b>As ${esc(as.name)}</b><span>You see what they see. Nothing can be saved.</span>${stop}</p>`; $('.rehearsal').innerHTML = inn || ahead.line({ to, daily: daily.names.includes(route()[0]), made: db.T.brief_items.some(r => r.sample) });
  if (!C.test || !me()) { if (C.source.shared) $('.strip-box').innerHTML = ''; if (!C.test || C.source.shared) return; } const [d, t] = clock(), was = $('.strip')?.open, m = me() ?? { name: 'nobody yet' }, kinds = [['teacher', 'Teachers'], ['leader', 'Leaders'], ['office', 'General Office']], real = live();
  $('.strip-box').innerHTML = `<details class="strip"${was ? ' open' : ''}><summary>${held.own && !held.test ? 'Your lists, on this device only' : held.changed ? 'Made up people, with your files' : 'Made up people'}<span class="long">. Showing ${dd(d)} ${d.slice(0, 4)}, ${ap(t)}${real ? ' (real time)' : ''}, as ${esc(m.name)}${m.staff_id ? `, ${esc(db.roleOf(m.staff_id).words[0])}` : ''}</span>. <u>Change</u></summary><div class="set"><label>${held.own && !held.test ? 'Look as' : 'Use it as'}<select data-set="me">${m.staff_id ? '' : '<option value="">Choose</option>'}${kinds.map(([k, n]) => `<optgroup label="${n}">${db.T.staff.filter(s => s.type === k).sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.staff_id}"${s === m ? ' selected' : ''}>${esc(s.name)}${db.formClass(s.staff_id) ? `, form teacher ${db.formClass(s.staff_id)}` : ''}</option>`).join('')}</optgroup>`).join('')}</select></label><label>Date<input type="date" data-set="d" value="${d}" min="2027-01-01" max="2027-12-31"></label><label>Time<input type="time" data-set="t" value="${t}"></label><button type="button" data-real>${real ? 'Back to the test time' : 'Use the real time'}</button>${!held.own && loadHere() ? `<a class="btn" href="${to('data')}">Use Our Real Names</a>` : ''}</div></details>`;
}

/* Two addresses that lead to a page of another name */
const ALSO = { people: () => 'students', brief: () => 'today', daily: () => { const r = role(); return r.move && !r.relief ? 'movement' : 'relief'; } };
const route = () => {
  const h = location.hash, [said = '', ...rest] = (h.startsWith(C.base + '/') ? h.slice(C.base.length + 1) : '').split('/').map(x => { try { return decodeURIComponent(x); } catch { return x; } });
  const page = Object.hasOwn(ALSO, said) ? ALSO[said]() : said; return [Object.hasOwn(pages, page) && page !== 'lost' ? page : 'home', rest[0] ?? '', rest[1]];
};
/* The way up, on a page inside another. Everything else is one tap away on the bar */
const UP = { practice: ['daily', 'Daily Ops'], student: ['people', 'People'], class: ['people', 'People'], staff: ['teachers', 'Teachers'], data: ['settings', 'Settings'], admins: ['settings', 'Settings'], me: ['settings', 'Settings'], today: ['', 'Overview'], play: ['', 'Overview'], ahead: ['settings', 'Settings'], lists: ['people', 'People'] };
const up = (page, id, on) => { const p = page === 'edit' ? id === 'date' ? ['dates', 'Calendar'] : on === 'new' ? id === 'staff' ? ['teachers', 'Teachers'] : ['people', 'People'] : [[id, on], id === 'staff' ? db.staff.get(on)?.name : db.nameOf(on)] : page === 'events' ? daily.upFrom(db, id, on) : page === 'lists' && id ? ['lists', 'My Class Lists'] : UP[page]; return p ? `<nav class="up" aria-label="Back to"><a href="${p[0] ? to(...[p[0]].flat()) : top()}">${esc(p[1])}</a></nav>` : ''; };
/* Signed in, but not in the staff list. The server has sent nothing about anybody */
const closed = page => held.first && page === 'data' ? pages.data() : held.first ? ['Start Here', `<h1>Start Here</h1><p class="sub">The app is empty. Load the staff list first. Then everyone in it can sign in.</p><p><a class="btn main-btn" href="${to('data')}">Open School Data</a></p>`] : ['Not in the Staff List', `<h1>We Do Not Know You Yet</h1><p class="sub">You are signed in as ${esc(held.email)}, but this address is not in the staff list. Ask the General Office to add it.</p>`];
/* On a narrow screen the bar slides. The part that is open stays in sight */
const inSight = bar => { const x = bar.querySelector('[aria-current]'), a = bar.getBoundingClientRect(), b = x?.getBoundingClientRect(); if (x && bar.scrollWidth > bar.clientWidth) bar.scrollLeft += b.left - a.left - (a.width - b.width) / 2; };
function render(move) {
  db.today = clock()[0];
  ahead.fill(db, ahead1()?.date);
  const [page, id, on] = route(), was = document.activeElement, held = host.contains(was) && main.contains(was) && ['data-filter', 'data-pick', 'data-on', 'data-go', 'data-show', 'data-day', 'data-tile', 'data-span', 'data-whole', 'data-done', 'data-ask', 'data-start', 'data-files'].find(k => was.hasAttribute(k)), at = held && [held, was.getAttribute(held), was.tagName, held === 'data-filter' && was.selectionStart], deep = $('.pick')?.scrollTop, y = scrollY, ex = !move && main.contains(was) && was.closest('.ex,.lv') && Object.entries(was.dataset).map(([k, v]) => `[data-${k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())}="${CSS.escape(v)}"]`).join(''), caret = ex && was.type === 'search' ? was.selectionStart : null;
  const shut = C.source.shared && !me(), [title, html] = shut ? closed(page) : pages[page](id, on);
  if (!C.routed) document.title = page === 'home' ? 'Admin One-Stop' : `${title}, Admin One-Stop`;
  host.classList.toggle('shut', !!shut); alarm(); main.innerHTML = (shut ? '' : up(page, id, on) + tabs(page, id)) + html; strip(); $('.parts').innerHTML = bar(page === 'edit' && id === 'date' ? 'dates' : page); inSight($('.parts')); host.classList.toggle('front', page === 'home');
  if (deep) $('.pick')?.scrollTo(0, deep);
  if (at && !move) { const x = [...main.querySelectorAll(`[${at[0]}]`)].find(e => e.tagName === at[2] && (at[0] === 'data-filter' || at[0] === 'data-on' || at[0] === 'data-go' || at[0] === 'data-show' || e.getAttribute(at[0]) === at[1])); x?.focus({ preventScroll: true }); if (at[0] === 'data-filter') x?.setSelectionRange(at[3], at[3]); }
  if (ex) { const x = main.querySelector(ex); x?.focus({ preventScroll: true }); if (caret !== null) x?.setSelectionRange(caret, caret); if (!C.routed) scrollTo(0, y); }
  if (page !== 'find') { if (move) box.value = ''; } else if (document.activeElement !== box) box.value = id;
  if (move && document.activeElement !== box) { if (!C.routed) scrollTo(0, 0); main.focus({ preventScroll: true }); }
  if (page === 'play' && !shut) reel.start(ui.play.at);
}
/* Nobody is typing or choosing, so the page may be drawn again */
const idle = () => !['edit', 'admins', 'play'].includes(route()[0]) && !document.activeElement?.closest?.('.strip-box,.pick-row,.pick,.key,.ex input,.ex select,.ex textarea,.lv input,.lv select,.lv textarea') && !$('dialog.box').open && !lists.busy();
let swipe = null;
const tickIt = (key, yes) => ticks.set(yes ? [...new Set([...ticks.get(), key])].slice(-200) : ticks.get().filter(x => x !== key));
const go = (url, how = 'replaceState') => { history[how](null, '', url); render(); };

const act = {
  hashchange() { ui = {}; daily.leave(); $('dialog.box').close(); if (route()[0] !== 'data') lists.reset(); render(true); },
  input(e) {
    if (e.target.closest('.ex')) return exam.input(e.target, forModule()); if (e.target.closest('.lv')) return daily.input(e.target, hall(), route()[0]);
    if (e.target === box) { const q = box.value.trim(), was = route()[0]; ui = {}; go(q ? to('find', q) : top(), was === 'find' ? 'replaceState' : 'pushState'); }
    else if ('filter' in e.target.dataset) { ui.q = e.target.value; render(); }
  },
  submit(e) {
    e.preventDefault(); if ('askCard' in e.target.dataset) { const q = e.target.elements.q.value.trim(); ui.play.q = q; return again()?.querySelector('[data-ask-card] input')?.focus({ preventScroll: true }); } if ('key' in e.target.dataset) return connect(e.target.elements.key.value.trim());
    if ('edit' in e.target.dataset || e.target.dataset.roleOn) return void edit.submit(e.target, hand(), e.submitter); if (e.target.dataset.lvForm) return void daily.submit(e.target, hall(), route()[0]);
    if ('whoami' in e.target.dataset) { const only = main.querySelectorAll('.whoami [data-iam]'); if (only.length === 1) choose(db.staff.get(only[0].dataset.iam)); return; }
    const go1 = main.querySelector('.reply>.ai [data-ask-ai]'); if (route()[0] === 'find' && go1) { box.blur(); return sendAsk(); }
    const a = main.querySelectorAll('.people a'); if (route()[0] === 'find' && a.length) { box.blur(); location.hash = a[0].getAttribute('href'); }
  },
  click(e) {
    const x = e.target.closest('[data-ex]'); if (x) return void exam.click(x, forModule()); const v = e.target.closest('[data-lv]'); if (v) return void daily.click(v, hall(), route()[0]); if (e.target === $('dialog.box')) return $('dialog.box').close();
    const b = e.target.closest('[data-day],[data-all],[data-real],[data-reach],[data-skip],button[data-pick],[data-usual],[data-span],[data-whole],[data-play],[data-ask-ai],[data-key-off],[data-save],[data-cancel],[data-drop],[data-undo],[data-clear],[data-blank],[data-ahead],[data-iam],[data-role-off],[data-add-subject],[data-see]'); if (!b) return;
    if ('skip' in b.dataset) { e.preventDefault(); main.focus(); }
    else if ('see' in b.dataset) { b.disabled = true; see(b.dataset.see).finally(() => { b.disabled = false; }); }
    else if ('ahead' in b.dataset) lookAt(b.dataset.ahead);
    else if (b.dataset.span) { device.set('aos.brief', b.dataset.span); render(); }
    else if ('whole' in b.dataset) { ui.lens = b.dataset.whole; render(); }
    else if (b.dataset.play) act.play(b.dataset.play);
    else if ('reach' in b.dataset) { const say = t => { const at = main.querySelector('[data-reached]'); if (at) at.innerHTML = t; }; b.disabled = true; say('<p class="mute">Checking</p>'); C.source.reach().then(all => say(`<ul class="list">${all.map(x => `<li><b>${esc(new URL(x.place).hostname)}</b><br>${x.answer ? `Reached, answer ${esc(x.answer)}` : `Not reached: ${esc(x.why)}`}</li>`).join('')}</ul>`), x => say(`<p>${esc(x.say ?? 'The check did not work. Please try again.')}</p>`)).finally(() => { b.disabled = false; }); }
    else if ('askAi' in b.dataset) sendAsk();
    else if ('iam' in b.dataset) choose(db.staff.get(b.dataset.iam));
    else if ('keyOff' in b.dataset) { C.ai.key.set(''); ui.key = 'The key is removed from this device.'; render(); }
    else if (b.dataset.roleOff) edit.take(b, hand());
    else if ('addSubject' in b.dataset) edit.click(b, hand());
    else if (b.dataset.blank) lists.blank(b.dataset.blank);
    else if (b.dataset.drop) lists.drop(b.dataset.drop, hand());
    else if ('cancel' in b.dataset) { lists.reset(); render(true); }
    else if ('save' in b.dataset) { b.disabled = true; b.textContent = 'Saving'; settle(lists.save(hand()), 'Saved. The lists are in use'); }
    else if ('undo' in b.dataset) settle(C.source.undo(), 'The last load is undone');
    else if ('clear' in b.dataset) { if (ui.sure) { ui = {}; settle(C.source.clear(), C.source.shared ? 'The made up lists are gone' : 'This device is clear'); } else { ui.sure = true; render(); $('[data-clear]').focus(); } }
    else if (b.dataset.day) { ui.day = b.dataset.day; render(); }
    else if ('all' in b.dataset) { ui.all = true; render(); }
    else if (b.dataset.pick) act.pick(b.dataset.pick);
    else if ('usual' in b.dataset) { mine.set({}); render(); $('.say').textContent = 'The main tiles are back'; $('[data-tile]').focus(); }
    else { ahead.put(null); keep.set('real', !live()); ui.day = null; render(); $('[data-real]').focus(); }
  },
  /* One tap in the walk through of the brief. Only a new card slides in: what changes on the same card stays still */
  play(does, auto) {
    if (does === 'hold') { ui.play.run = !ui.play.run; return reel.hold(ui.play.run); }
    const s = ui.play, on_ = document.activeElement, inside = main.querySelector('.play-card')?.contains(on_), [, span, on] = route(), [x, cards] = playing(span, on), [what, i] = does.split('.'), at = s.n; s.back = what === 'back'; s.last = '';
    if (what === 'next') s.n = Math.min(at + 1, cards.length - 1); else if (what === 'back') s.n = Math.max(0, at - 1); else if (what === 'again') ui.play = { n: 0, seen: new Set(), run: true };
    else if (what === 'day') s.day = +i; else if (what === 'ask') s.q = x.asks[+i]; else if (what === 'panel') s.panel = (s.panel ?? 1) + 1; else if (what === 'lively') { lively.set(!lively.on()); ui.play = { n: 0, seen: new Set(), run: true }; return render(); }
    else if (what === 'turn') { const k = i ? +i : x.top.findIndex((_, k) => !s.open?.has(k)); s.open = new Set([...s.open ?? [], k]); s.turned = k; }
    else if (what === 'done' || what === 'undo') { const key = does.slice(5); s.seen.add(key); tickIt(key, what === 'done'); if (what === 'done') s.last = key; }
    if (s.n !== at) s.open = null;
    s.still = s.n === at && what !== 'again'; const el = reel.show(...turn(), s.still); if (!el) return render();
    /* By itself the film never takes the place of the keyboard, unless it stood on the card that left */
    if (auto) $('.say').textContent = el.querySelector(s.still ? '.fresh h2,.comic .new' : 'h1')?.textContent ?? ''; if (auto && !inside) return;
    const same = auto ? on_.dataset.play : ['day', 'ask'].includes(what) && does, to_ = s.still ? (same && el.querySelector(`[data-play="${same}"]:not(:disabled)`)) || el.querySelector('.act-row .main-btn') || el.querySelector('[data-play]') : el.querySelector('h1'); if (!s.still) to_?.setAttribute('tabindex', '-1'); to_?.focus({ preventScroll: true });
  },
  keydown(e) { if (route()[0] !== 'play' || !main.contains(e.target) || e.target.matches('input') || e.altKey || e.metaKey || e.ctrlKey) return; if (e.key === ' ' && !e.target.closest('button,a,summary')) { e.preventDefault(); return act.play('hold'); } const to_ = { ArrowRight: 'next', ArrowLeft: 'back' }[e.key]; if (to_) { e.preventDefault(); act.play(to_); } },
  touchstart(e) { swipe = route()[0] === 'play' && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; },
  touchend(e) { if (!swipe) return; const t = e.changedTouches[0], x = t.clientX - swipe[0], y = t.clientY - swipe[1]; swipe = null; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) act.play(x < 0 ? 'next' : 'back'); },
  dragover(e) { if (e.target.closest('.drop')) e.preventDefault(); },
  drop(e) { if (e.target.closest('.drop')) { e.preventDefault(); lists.take([...e.dataTransfer.files], hand()); } },
  pick(x) { const [, id, on] = route(), ids = id.split(',').filter(Boolean), now = ids.includes(x) ? ids.filter(i => i !== x) : [...ids, x]; go(now.length ? to('free', now.join(','), ...(on ? [on] : [])) : to('free')); },
  change(e) {
    if (e.target.closest('.ex')) return void exam.changed(e.target, forModule()); if (e.target.closest('.lv')) return void daily.changed(e.target, hall(), route()[0]);
    const k = e.target.dataset, v = e.target.value, [page, id, on] = route();
    if ('aheadOn' in k) return void (okDate(v) && lookAt(v)); if (k.pick) return act.pick(k.pick); if ('editClass' in k) return edit.change(e.target, hand());
    if ('files' in k) return void lists.take([...e.target.files], hand());
    if (k.ask) return lists.answer(k.ask, v, hand());
    if (k.start) return lists.choose(k.start, hand());
    if (k.done) { tickIt(k.done, e.target.checked); ui.last = e.target.checked ? k.done : ''; render(); ui.last = ''; return; }
    if (k.tile) { const v = mine.get(), x = tiles().find(y => y.id === k.tile); if (e.target.checked === x.usual) delete v[x.id]; else v[x.id] = e.target.checked; mine.set(v); $('.say').textContent = 'Saved'; return render(); }
    if ('show' in k) return go(to('dates', $('[data-go]').value, ...(v ? [v] : [])));
    if (k.go) return go(to(k.go, v, ...(on ? [on] : [])));
    if (k.on) return okDate(v) && go(to(k.on, id || $('[data-go]').value, v));
    if (!k.set || !v) return; const [d, t] = clock();
    if (k.set === 'me' && C.source.shared) { C.source.as(v); return settle(Promise.resolve(), 'Changed'); } if (k.set === 'me') keep.set('me', v); else { keep.set('real', false); keep.set('clock', k.set === 'd' ? [v, t] : [d, v]); ahead.put(null); }
    ui.day = null; render(); $(`[data-set="${k.set}"]`).focus();
  },
};

/* Look at a later day, or come back. A Monday plays the week at once */
function lookAt(d) { ahead.put(d ? { date: d, time: '07:45', ticks: [] } : null); ui = {}; history.pushState(null, '', d ? to('play', 'week') : top()); render(true); $('.say').textContent = d ? `Fast forward to ${dd(d)}` : 'Back to today'; }
async function connect(key) {
  if (key.length < 20) { ui.key = 'That does not look like a whole key.'; return render(); } C.ai.key.set(key); const tell = $('[data-key-said]'); tell.textContent = 'Checking the key'; try { await C.ai.check(); ui.key = 'The key works. It stays on this device.'; } catch (e) { C.ai.key.set(''); ui.key = e.message === 'Failed to fetch' ? 'Google could not be reached to check the key.' : e.message; } $('.say').textContent = ui.key; if (route()[0] === 'settings') render();
}
/* Start as a form teacher who is teaching and has a late student, so there is something to see */
const start = () => { if (!C.test || C.source.shared || first && db.staff.has(first)) return; const [d, t] = C.clock, late = new Set(db.moves(d, 'LateArrival').map(m => m.class_id)); first = db.T.classes.filter(c => late.has(c.class_id)).flatMap(c => [c.ft1_id, c.ft2_id]).find(s => s && db.whereStaff(s, d, t).now[0]?.kind === 'lesson') ?? (db.T.staff.find(s => db.formClass(s.staff_id) && db.hasLessons(s.staff_id)) ?? db.T.staff.find(s => db.hasLessons(s.staff_id)) ?? db.T.staff[0])?.staff_id; };
/* A person says who they are. Kept on this device, and never sent */
const choose = s => { iam.set(s ?? null); keep.set('me', null); ui = {}; if (s) history.replaceState(null, '', to()); render(true); $('.say').textContent = s ? `You are ${s.name}` : 'This device no longer knows who you are'; };
/* Read every table again after lists were loaded, undone or cleared */
const fetchAll = async () => { const got = await Promise.all(C.tables.map(async t => [t, await C.source.read(t)])); held = await C.source.state?.() ?? {}; plans = held.plans; if (C.source.shared) C.test = !!held.test; return open(Object.fromEntries(got)); };
const settle = (work, words) => work.then(async () => { db = await fetchAll(); ready.set(C.source, db); if (C.test && (held.own || !db.staff.has(keep.get('me')))) keep.set('me', null); start(); if (mayChoose() && !me() && route()[0] !== 'me') { ui = {}; history.replaceState(null, '', to('me')); } render(true); $('.say').textContent = words; }).catch(e => { console.error(e); const say = e.say ?? 'This browser could not keep the files, so nothing was changed. A private window may be the reason.'; if (lists.failed(say, e.detail)) { render(); return void main.querySelector('[role=alert]')?.scrollIntoView({ block: 'center' }); } main.insertAdjacentHTML('afterbegin', `<p class="warn" role="alert">${esc(say)}</p>${e.detail ? `<p class="mute">${esc(e.detail)}</p>` : ''}`); scrollTo(0, 0); });

const ready = new WeakMap();
/** source: { read(table) } gives the rows of one table. user: the signed in person's email or staff_id. base: where in the address it lives, '#' here and '#/admin' in CoCher. routed: the page around it follows the address. */
export function mount(el, opts) {
  C = { base: '#', ...opts }; host = el; ui = {}; let here = true; C.source.clock?.(() => C.test && db ? clock().join('T') : (keep.get('clock') ?? C.clock)?.join('T'));
  el.classList.add('aos'); el.classList.toggle('within', !!C.routed); el.classList.toggle('lively', lively.on());
  el.innerHTML = `<header class="bar"><a class="skip" href="#" data-skip>Skip to content</a>${C.brand ?? ''}<nav class="parts" aria-label="Main"></nav><form role="search"><label class="vh" for="aos-q">Find a person or class, or ask a question</label><input id="aos-q" type="search" placeholder="Search, or ask a question" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></form><a class="gear" href="${to('settings')}">${ICON.settings}<span>Settings</span></a></header><div class="alarm" role="status"></div><div class="rehearsal" role="status"></div><div class="strip-box"></div><div class="main" tabindex="-1"><p class="wait">Opening</p></div><div class="say vh" role="status"></div><dialog class="box"></dialog><div class="toast" role="status"></div>`;
  main = $('.main'); box = $('#aos-q');
  const on = ['input', 'submit', 'click', 'change', 'dragover', 'drop', 'keydown', 'touchstart', 'touchend'], seen = () => { if (!document.hidden) look(); }; let wide = innerWidth; const turned = () => { if (innerWidth !== wide) { wide = innerWidth; reel.size(); } }; let n = 0; const tick = setInterval(() => { if (!db) return; n++; if (n % 4 === 0 && live() && idle()) render(); if (n % 4 === 0 || $('.alarm').innerHTML) look(); }, 15e3); // every minute, and four times as often while a headcount is on
  const begin = move => {
    start();
    on.forEach(k => el.addEventListener(k, act[k], k.startsWith('touch') ? { passive: true } : undefined)); if (!C.routed) addEventListener('hashchange', act.hashchange); addEventListener('online', seen); addEventListener('resize', turned); document.addEventListener('visibilitychange', seen); render(move);
  };
  const had = !C.source.seen || C.source.seen() === (held?.see?.id ?? '') ? ready.get(C.source) : undefined; db = had; // seen as somebody else since: read again
  if (had) { begin(true); if (Date.now() - looked > 5000) look(); } /* inside another app every page is a new start: something may have changed since */ else fetchAll().then(made => { ready.set(C.source, made); if (here) { db = made; begin(); } }).catch(e => { if (here) main.innerHTML = `<h1>The data did not open</h1><p class="sub">${esc(e.say ?? 'Check the connection, then load the page again.')}</p>${e.detail ? `<p class="mute">${esc(e.detail)}</p>` : ''}`; console.error(e); });
  return () => { here = false; clearInterval(tick); on.forEach(k => el.removeEventListener(k, act[k])); removeEventListener('hashchange', act.hashchange); removeEventListener('online', seen); removeEventListener('resize', turned); document.removeEventListener('visibilitychange', seen); };
}
