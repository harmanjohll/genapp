/*
 * A teacher's day, from Admin One-Stop. For Beatty only
 * =====================================================
 * Admin One-Stop keeps the school's records. This file asks it for what
 * belongs to the teacher who is signed in, and gives it to the rest of
 * Co-Cher in the shapes that Co-Cher has always used:
 *
 *   the timetable, with relief and changes of the day   utils/timetable.js
 *   odd and even weeks                                  utils/school.js, utils/calendar.js
 *   what matters today, this week, and the exams        v3/screens.js
 *   when colleagues teach                               utils/directory.js
 *   the subjects of a student, and who teaches them     components/student-profile.js
 *
 * It only reads. Every change is made in Admin One-Stop, by its own pages.
 *
 * Kept on this device: the teacher's own timetable, where Co-Cher has always
 * kept it, and the odd and even weeks. Everything with a name of a student or
 * a colleague stays in memory, and is gone when the page closes. Nothing at
 * all is kept from a practice.
 *
 * Another school, or no answer: every function gives back nothing, and
 * Co-Cher works as it did before.
 */
import { currentSchoolId, getCurrentUser } from '../components/login.js';
import { idbGet, idbPut } from './storage.js';
import { ADMIN_ONE_STOP } from './admin_one_stop_address.js';

/** An empty address means that Admin One-Stop is a page of this app, behind the same sign in. */
export const INSIDE = !ADMIN_ONE_STOP;
export const here = () => currentSchoolId() === 'bty';
/** The link to one of its pages. go is '#/relief', as it writes its own addresses. */
export const pageOf = (go = '#/') => INSIDE ? '#/admin' + go.slice(1).replace(/^\/$/, '') : `${ADMIN_ONE_STOP}/${go}`;
export const newTab = INSIDE ? '' : ' target="_blank" rel="noopener noreferrer"';

const YEAR = 'cocher_aos_year', DAY = 86400000, NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const monday = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();

/* ══════════ Asking ══════════ */

/** The owner of the app may see it as another member of staff, to try what a teacher gets. Chosen in Admin One-Stop, kept in this tab only, and decided by the server. */
const SEE = 'aos.see', eyes = () => { try { return INSIDE && sessionStorage.getItem(SEE) || undefined; } catch { return undefined; } }, stop = () => { try { sessionStorage.removeItem(SEE); } catch { /* private window */ } };

/** what: 'mine', 'students', 'staff' or 'classes'. Gives back the answer, or { fail: the status }. */
export async function ask(what) {
  const ended = new AbortController(), t = setTimeout(() => ended.abort(), 12000), lists = what === 'classes', see = eyes();
  try {
    const r = INSIDE
      ? await fetch('/api/desk', { method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: ended.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(lists ? { do: 'classes', see } : { do: 'teacher', what, see }) })
      : await fetch(`${ADMIN_ONE_STOP}/api/${lists ? 'classes' : `cocher?what=${what}`}`, { credentials: 'include', cache: 'no-store', signal: ended.signal });
    if (r.status === 410 && see) { stop(); return ask(what); } // that person left, or somebody else signed in here
    if (!r.ok) return { fail: r.status };
    const b = await r.json(), a = INSIDE ? b?.[lists ? 'classes' : 'answer'] : b;
    return a && typeof a === 'object' ? a : { fail: 0 };
  } catch { return { fail: 0 }; } finally { clearTimeout(t); }
}

/** The teacher looked at these lists here and said that they are right. So Admin One-Stop need not ask again. Only where both are one app. Gives back how many were not saved. */
export async function sayRight(lists) {
  if (!INSIDE) return 0; let bad = 0;
  for (const l of lists.filter(l => l.kind === 'teaching' && !l.checked && !l.id.startsWith('test-'))) {
    const r = await fetch('/api/desk', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: 'roster', group_id: l.id, students: l.students.map(s => s.id), checked: true, was: '' }) }).catch(() => null);
    if (r?.ok) l.checked = 'now'; else bad++;
  }
  return bad;
}

let got = null, whose = '', asked = 0, wait = null, why = null, people = null, pupils = null;
const user = () => String(getCurrentUser()?.email || '').toLowerCase(), whom = () => user() + (eyes() ? ` as ${eyes()}` : '');
/** The day as it was last read, or null. Never somebody else's: after a change of user it is empty. */
export const theDay = () => (here() && got && whose === whom() ? got : null);
/** Why there is nothing: 401 not signed in there, 403 not in the staff list, 404 or 0 no answer. */
export const trouble = () => (here() && !theDay() ? why : null);

/** Reads the day again, at most every 20 seconds unless now is true. Says 'cocher:day' to the page when something changed. */
export function readDay(now = false) {
  if (!here()) return Promise.resolve(null);
  if (wait) return wait; if (!now && whose === whom() && Date.now() - asked < 20000) return Promise.resolve(theDay());
  const me = whom();
  return wait = ask('mine').then(async a => {
    if (me !== whom()) { whose = ''; return null; } asked = Date.now(); // somebody else now: what was read before does not count, so that the page is drawn again
    const now = () => theDay() ? JSON.stringify({ ...got, time: '' }) : String(why), was = now(), tell = () => window.dispatchEvent(new CustomEvent('cocher:day'));
    if (a.fail !== undefined || !Array.isArray(a.days)) { why = a.fail ?? 0; if (whose !== me || why === 401 || why === 403) { got = null; people = pupils = null; } whose = me; } // no connection: what was read before stays on the page
    else { got = a; whose = me; why = null; }
    if (now() !== was) tell(); if (theDay() && a === got && !a.practice && await keep(a, me)) tell(); // the page first, then what stays on this device
    return theDay();
  }).finally(() => { wait = null; }).then(a => me === whom() ? a : readDay(true));
}

/* On coming back to the page, and every minute while it is open, so that a headcount shows soon */
export function keepReading() {
  if (!here()) return;
  const look = () => { if (!document.hidden && here()) readDay(); };
  document.addEventListener('click', e => { if (e.target.closest?.('[data-see-stop]')) { stop(); readDay(true); } });
  document.addEventListener('visibilitychange', look); window.addEventListener('focus', look); setInterval(look, 60000);
  // The General Office does not teach. When the app opens on its first page, they start in Admin. Every other page stays one tap away
  const first = () => /^#?\/?$/.test(location.hash), was = first();
  readDay().then(a => { if (INSIDE && was && first() && a?.me.office) location.replace('#/admin'); });
}

/* ══════════ Kept on this device ══════════ */

/** Gives back true when something here changed. */
async function keep(a, me) {
  let fresh = false; const weeks = JSON.stringify({ weeks: a.year.map(w => [w.start, w.cycle]), last: a.last });
  try { if (a.year.length && localStorage.getItem(YEAR) !== weeks) { localStorage.setItem(YEAR, weeks); fresh = true; } } catch { /* private window */ }
  const { loadPack } = await import('./school.js'); ourWeeks(await loadPack('bty').catch(() => null));
  if (!a.timetable?.entries?.length) return fresh; // the lists are not loaded yet, or this person does not teach: what is here stays
  const { getMyTimetable, saveMyTimetable, normaliseEntries } = await import('./timetable.js'), old = await getMyTimetable(me).catch(() => null), ours = old?.source?.file === 'Admin One-Stop';
  if (ours && JSON.stringify(old.entries) === JSON.stringify(normaliseEntries(a.timetable.entries))) return fresh;
  const id = 'tt_' + me.replace(/[^a-z0-9]/g, '_'); if (old && !ours && !await idbGet('media', id + '_before').catch(() => null)) await idbPut('media', id + '_before', JSON.stringify(old)); // the timetable that was here before is set aside once
  await saveMyTimetable({ teacher: { name: a.me.name, email: me }, source: { file: 'Admin One-Stop', note: a.timetable.name }, entries: a.timetable.entries }, me); return true;
}

/* ══════════ Odd and even weeks ══════════ */

const year = () => { try { const y = JSON.parse(localStorage.getItem(YEAR) || 'null'); return here() && Array.isArray(y?.weeks) ? y : null; } catch { return null; } };
/** Every Monday from the first week to the last, with nothing for a holiday: [Date, 'Odd' | 'Even' | null] */
function mondays() {
  const y = year(); if (!y?.weeks.length) return []; const by = new Map(y.weeks.map(([s, c]) => [iso(monday(at(s))), c])), out = [];
  for (let m = monday(at(y.weeks[0][0])), end = at(y.last || y.weeks.at(-1)[0]); m <= end; m = plus(m, 7)) out.push([m, by.get(iso(m)) ?? null]);
  return out;
}
/** Puts our weeks into the calendar of Beatty's pack. The same object goes back. From the first week on, the year before is left out, so that a term is never counted on from the last one. */
export function ourWeeks(pack) {
  const all = pack && here() ? mondays() : []; if (!all.length) return pack; const from = iso(all[0][0]), weeks = (pack.calendar ??= {}).weeks ??= [];
  const before = iso(new Date()) >= from ? [] : weeks.filter(w => w.start < from), next = plus(all.at(-1)[0], 7); for (let m = before.length && plus(at(before.at(-1).start), 7); m && iso(m) < from; m = plus(m, 7)) before.push({ start: iso(m), cycle: null }); weeks.splice(0, weeks.length, ...before, ...all.map(([m, cycle]) => ({ start: iso(m), cycle })), { start: iso(next), cycle: null }); pack.calendar.cycle ||= 'oddEven';
  return pack;
}
/** The same for the older list of Mondays, [{ monday, type }]. */
export function ourMondays(list) {
  const all = Array.isArray(list) ? mondays() : []; if (!all.length) return list; const have = new Set(all.map(([m]) => iso(m)));
  const old = list.filter(w => !have.has(iso(w.monday))); list.splice(0, list.length, ...old, ...all.map(([m, c]) => ({ monday: m, type: c || 'N.A.' }))); return list;
}

/* ══════════ The timetable of a date ══════════ */

/** What is on for this teacher on a date, with relief and without the lessons that somebody else takes. null when that date was not read. In a practice, today is the day of the practice. */
export function dated(date) {
  const a = theDay(); if (!a?.loaded) return null; const now = new Date(), same = iso(date) === iso(now);
  const day = a.practice ? (same ? a.today : iso(plus(monday(at(a.today)), Math.round((monday(date) - monday(now)) / DAY) + (date.getDay() + 6) % 7))) : iso(date), x = a.days.find(k => k.date === day);
  if (!x) return null; return x.rows.map(r => ({ ...r, day: NAMES[at(x.date).getDay()], cycle: null }));
}
/** In a practice, or while the owner sees the app as another teacher: that timetable, for every page that asks for the teacher's own. It is not kept. */
export function testTimetable() { const a = theDay(); return a?.practice && a.timetable?.entries?.length ? { teacher: { name: a.me.name, email: user() }, source: { file: 'Admin One-Stop', note: a.practice.says }, entries: a.timetable.entries } : null; }
/** The whole day: { school, why, covered, lines } */
export function dayOf(date) { const a = theDay(); if (!a?.loaded) return null; const now = iso(new Date()), other = a.practice && a.today !== now, day = !other ? iso(date) : iso(date) === now ? a.today : null; return a.days.find(k => k.date === day) ?? null; }

/* Older screens read a row with one column for each period. The teacher's own row is made from the timetable. */
const START = { 1: 475, 2: 510, 3: 545, 4: 580, 5: 615, 6: 650, 7: 685, 8: 720, 9: 755, 10: 790, 11: 825, 13: 895, 14: 930 }, LONG = 35, min = s => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
export function ownRow() {
  const a = theDay(); if (!a?.timetable?.entries?.length) return null; const all = a.timetable.entries, row = { "Teacher's Email": user(), NAME: a.me.name, DEPARTMENT: a.me.department, SUBJECT: '' };
  for (const c of ['Odd', 'Even']) for (const d of NAMES.slice(1, 6)) for (const [p, s] of Object.entries(START)) {
    const e = all.find(x => (x.cycle ?? c) === c && x.day === d && min(x.start) < s + LONG && min(x.end) > s), v = e ? `${e.class || e.title}${e.room ? ` / ${e.room}` : ''}` : '';
    if (v || p < 12) row[`${c}${d}P${String(p).padStart(2, '0')}`] = v;
  }
  return row;
}
/** The older list of rows, with the teacher's own row first. Any older row of the same teacher is left out. */
export const withOwn = list => { const r = here() && ownRow(); if (!r) return list; const me = user().split('@')[0]; return [r, ...(list || []).filter(x => String(x["Teacher's Email"] || '').toLowerCase().split('@')[0] !== me)]; };

/* ══════════ Colleagues and students ══════════ */

/** { teachers: [{ name, email, department, entries }] } or null. Admin One-Stop sends no email address: one is filled in only where Co-Cher's own staff file has it for the same name. */
export async function colleagues(file) {
  if (!here()) return null; await readDay(); if (!theDay()) return null; const mine = theDay().practice?.says ?? '';
  if (people?.mine !== mine) { const a = await ask('staff'); if (!Array.isArray(a.teachers) || !a.teachers.length) return null; people = { mine, teachers: a.teachers }; }
  const known = new Map((file?.teachers || []).map(t => [norm(t.name), t.email])); return { schoolId: 'bty', teachers: people.teachers.map(t => ({ ...t, email: known.get(norm(t.name)) || '' })) };
}
/** { subjects: [{ subject, stream, teacher }] } for a student in My Classes, or null when this teacher does not teach them. */
export async function subjectsFor(student) {
  if (!here()) return null; await readDay(); if (!theDay()) return null; const mine = theDay().practice?.says ?? '';
  if (pupils?.mine !== mine) { const a = await ask('students'); if (!Array.isArray(a.students)) return null; pupils = { mine, students: a.students }; }
  const s = pupils.students.find(x => student.sfKey && student.sfKey === `${x.class}#${x.no}`) || pupils.students.filter(x => norm(x.name) === norm(student.name)).find((x, i, all) => all.length === 1);
  return s ? { subjects: s.subjects.map(x => ({ subject: x.subject, stream: x.g, teacher: x.teachers.join(', ') })) } : null;
}
