/* Fast forward: see the Weekly Brief, Home and My Day as they will be on a later day. For one person, in one tab. Nothing is saved, and Daily Ops stays on the real day.
   When the week has no brief yet, a made up one takes its place, so that the cards, the comic and the questions can be tried. It is never written to the lists. */
import { addDays, dayOf, monday } from './engine.js';

const KEY = 'aos.ahead', MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], day = d => `${dayOf(d)} ${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]}`;
let kept; const store = () => { try { return sessionStorage; } catch { return null; } };
/** Where this tab is: { date, time, ticks }, or null on the real day. */
export const at = () => { if (kept === undefined) try { kept = JSON.parse(store()?.getItem(KEY) ?? 'null'); } catch { kept = null; } return kept; };
export const put = x => { kept = x; try { if (x) store()?.setItem(KEY, JSON.stringify(x)); else store()?.removeItem(KEY); } catch { /* private window */ } };

/** The made up brief for the week of a Monday. open: is there school on that date? */
export function sample(mon, open = () => true) {
  const d = n => addDays(mon, n), s = n => day(d(n)), due = n => ({ end_date: d(n) });
  const rows = [
    { kind: 'lead', text: 'A made up brief, to show how one plays. Class photographs are on Thursday, and the parents’ evening is on Friday.' },
    { kind: 'do', ...due(1), audience: 'All staff', text: `Fire drill. By ${s(1)}, walk the way from your classroom to the assembly area once.` },
    { kind: 'do', ...due(2), audience: 'Form Teachers', important: 'yes', text: `Class photographs. By ${s(2)}, remind your class to come in full uniform. The order of classes is in the shared folder.` },
    { kind: 'do', ...due(4), audience: 'All staff', important: 'yes', text: `Common test papers. By ${s(4)}, send your paper to your Head of Department for checking.` },
    { kind: 'day', date: d(0), time_text: '7.30am', text: 'Assembly in the hall for all levels' }, { kind: 'day', date: d(1), time_text: '10.30am', text: 'Fire drill after recess' }, { kind: 'day', date: d(2), time_text: '3.00pm', text: 'Staff meeting in the lecture theatre' },
    { kind: 'day', date: d(3), time_text: '8.00am', text: 'Class photographs in the hall' }, { kind: 'day', date: d(4), time_text: '6.00pm', text: 'Parents’ evening in the hall' },
    { kind: 'ongoing', text: 'The library stays open until 5.00pm on school days.' }, { kind: 'ahead', text: 'Cross country is two weeks away. Volunteers for the water points can write to the PE department.' },
    { kind: 'comic', pose: 'b-neutral', text: 'Why does the calendar look so worried?' }, { kind: 'comic', pose: 'a-talk', text: 'It just read its own brief.' }, { kind: 'comic', pose: 'a-grin b-deadpan', text: 'Its days are *numbered*.' }, { kind: 'comic', pose: 'hook', text: 'This week: a joke for people who are ahead of their time.' },
  ];
  return rows.filter(r => r.kind !== 'day' || open(r.date)).map((r, i) => ({ item_id: `sample-${i + 1}`, week_start: mon, date: '', end_date: '', time_text: '', audience: '', levels: '', important: '', link: '', of_day: '', pose: '', ...r, sample: true }));
}
/** Puts the made up brief in the place of a missing one while looking ahead, and takes it out again afterwards. */
export function fill(db, on) {
  const T = db.T.brief_items, mon = on && weekOf(on), has = T.some(r => r.sample), ours = has && T.some(r => r.sample && r.week_start === mon), real = mon && T.some(r => !r.sample && r.week_start === mon);
  if (mon && !real ? ours : !has) return !!ours; db.T.brief_items = T.filter(r => !r.sample); if (mon && !real) db.T.brief_items.push(...sample(mon, d => db.day(d).school)); return !!(mon && !real);
}
const weekOf = d => ['Sat', 'Sun'].includes(dayOf(d)) ? addDays(monday(d), 7) : monday(d);

/** The page where a week is chosen. h: what app.js gives. today: the real day. */
export function page({ db, esc, today, to, inside }) {
  const x = at(), real = new Set(db.T.brief_items.filter(r => !r.sample).map(r => r.week_start)), next = db.T.weeks.filter(w => w.week_start >= monday(today)).map(w => w.week_start).slice(0, 4), all = [...new Set([...real, ...next])].sort(), w = new Map(db.T.weeks.map(w => [w.week_start, w]));
  if (inside) return ['Fast Forward', `<h1>Fast Forward</h1><p>You are in the practice, which has its own day.</p><p><a class="btn main-btn" href="${to('practice')}">Leave the Practice First</a></p>`];
  return ['Fast Forward', `<h1>Fast Forward</h1><p class="sub">Play the Weekly Brief as if that week were here: what to remember in moving pictures, your questions and the comic. Only you see it, and nothing is saved.</p>
  <section class="gap-s"><h2>Choose a Week</h2>${all.length ? `<ul class="list ranks">${all.map(m => `<li><button type="button" data-ahead="${m}"${x?.date === m ? ' aria-current="true"' : ''}><b>${day(m)} to ${day(addDays(m, 4))}</b><span class="mute">${w.has(m) ? `Term ${esc(w.get(m).term)} Week ${esc(w.get(m).week_no)}. ` : ''}${real.has(m) ? 'The staff brief is loaded' : 'No brief yet, so a made up one plays'}</span></button></li>`).join('')}</ul>` : '<p class="mute">The school weeks are not loaded yet. Choose a day instead.</p>'}</section>
  <section class="gap-s"><h2>Or Any Day</h2><div class="pick-row"><label>Date<input type="date" data-ahead-on value="${x?.date ?? ''}"></label></div></section>${x ? '<p><button type="button" class="btn" data-ahead="">Back to Today</button></p>' : ''}`];
}
/** The line at the top of every page while looking ahead. daily: is this a Daily Ops page? made: is the brief made up? */
export const line = ({ to, daily, made }) => { const x = at(); return x ? `<p class="in-practice"><b>Fast Forward</b><span>${daily ? 'Daily Ops stays on the real day.' : `As if today is ${day(x.date)}.${made ? ' The brief is made up.' : ''}`}</span><a href="${to('ahead')}">Another Week</a><button type="button" data-ahead="">Back to Today</button></p>` : ''; };
