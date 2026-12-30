/* The staff brief, for a week or for one day. First it is read from its page into rows. Then each person is shown only their part of it,
   next to their own lessons and tasks. No screens and no storage here. */
import { addDays, dayOf, monday } from './engine.js';
import { asks, turn } from './live/plan.js';

const MON = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' '), un = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·' };
const text = h => h.replace(/<span class="imp"[\s\S]*?<\/span>|<a class="cal"[\s\S]*?<\/a>/g, '').replace(/<[^>]+>/g, '').replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : un[e] ?? m).replace(/\s+/g, ' ').trim();
const flat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** The page has a day heading, then rows marked with the levels they are for. The year is not written, so it is the one in which the first day is a Monday. */
export function readBrief(html, today) {
  const head = text(html.match(/class="wk"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? ''), w = head.match(/(\d{1,2})(?: ([A-Z][a-z]{2})\w*)? to (\d{1,2}) ([A-Z][a-z]{2})/);
  const on = (y, d, m) => { const i = MON.indexOf(String(m).toUpperCase()); return i < 0 ? '' : `${y}-${String(i + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
  const start = w && [0, -1, 1].map(n => on(+today.slice(0, 4) + n, w[1], w[2] ?? w[4])).filter(x => x && dayOf(x) === 'Mon').sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)))[0];
  // a brief for one day has one date at the top, such as Thu 14 Jan
  const one = !w && [head, text(html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? '')].map(h => h.match(/(?:\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*,? )?(\d{1,2}) ([A-Z][a-z]{2})/)).find(Boolean), of_day = one ? [0, -1, 1].map(n => on(+today.slice(0, 4) + n, one[2], one[3])).filter(x => x && (!one[1] || dayOf(x) === one[1])).sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)))[0] ?? '' : '';
  if (!start && !of_day) throw new Error('The date was not found at the top of this brief. It should say the week, such as 18 to 24 Jan, or the day, such as Thu 21 Jan.');
  // a date in the brief belongs to the year that puts it nearest to the week
  const dated = (d, m) => [0, 1, -1].map(n => on(+(start || of_day).slice(0, 4) + n, d, m)).filter(Boolean).sort((a, b) => Math.abs(Date.parse(a) - Date.parse(start || of_day)) - Math.abs(Date.parse(b) - Date.parse(start || of_day)))[0] ?? '';
  const week_start = start || monday(of_day);
  const span = raw => { const s = raw.replace(/\d{1,2}[:.]\d\d(?: ?[ap]m)?|\d{1,2} ?[ap]m/g, ''), all = [...s.matchAll(/(\d{1,2})(?= (?:to|and)\b|,|$| ([A-Z][a-z]{2}))/g)], m = s.match(/\d ([A-Z][a-z]{2})/)?.[1]; return m && all.length ? [dated(all[0][1], all[0][2] ?? all[1]?.[2] ?? m), all[1] ? dated(all[1][1], all[1][2] ?? m) : ''] : ['', '']; };
  const items = [], find = /<div class="sh">([\s\S]*?)<\/div>|<div class="day">([\s\S]*?)<\/div>|<div class="overview">([\s\S]*?)<\/div>|<div class="act\b[^"]*" data-lv="([^"]*)">([\s\S]*?)<\/label>|<div class="wkrow\b[^"]*" data-lv="([^"]*)">\s*<div class="tm">([\s\S]*?)<\/div>\s*<div class="ev">([\s\S]*?)<\/div>|<div class="oi">([\s\S]*?)<\/div>/g;
  const add = (kind, h, lv, more = {}) => { const t = text(h); if (t) items.push({ item_id: of_day ? `${of_day}-d${items.length + 1}` : `${start}-${items.length + 1}`, week_start, of_day, pose: '', kind, date: '', end_date: '', time_text: '', audience: '', levels: /all/.test(lv ?? 'all') ? '' : [...new Set(lv.match(/[1-5]/g))].join(';'), important: /class="imp"/.test(h) ? 'yes' : '', text: t, link: h.replace(/<a class="cal"[\s\S]*?<\/a>/g, '').match(/href="(https:\/\/[^"]+)"/)?.[1].replace(/&amp;/g, '&') ?? '', ...more }); };
  let day = of_day, ahead = false;
  for (const m of html.matchAll(find)) {
    if (m[1] !== undefined) { ahead = /ahead/i.test(m[1]); if (!/week/i.test(m[1])) day = of_day; }
    else if (m[2] !== undefined) { const x = text(m[2]).match(/(\d{1,2}) ([A-Z][a-z]{2})/); day = x ? dated(x[1], x[2]) : of_day; }
    else if (m[3] !== undefined) add('lead', m[3].replace(/^\s*(?:<[^>]+>\s*)*TL;DR(?:\s*<\/[^>]+>)*[\s,:.]*/i, ''));
    else if (m[5] !== undefined) {
      const label = m[5].match(/<span class="lbl[^"]*">([\s\S]*?)<\/span>/), body = m[5].replace(label?.[0] ?? '', ''), due = text(body).match(/\bby (?:\w{3} )?(\d{1,2}) ([A-Z][a-z]{2})/i);
      add('do', body, m[4], { audience: label ? text(label[1]) : '', end_date: due ? dated(due[1], due[2]) : '' });
    }
    else if (m[8] !== undefined) { const t = text(m[7]), [a, b] = ahead ? span(t) : [day, '']; add(ahead ? 'ahead' : 'day', m[8], m[6], { time_text: t, date: a, end_date: b }); }
    else if (m[9] !== undefined) add('ongoing', m[9]);
  }
  // the comic at the end: what is said in each panel, and which figures stand there. The pun keeps its stars
  const strip = html.replace(/<!--[\s\S]*?-->/g, '').split(/<div class="btycomic"[^>]*>/)[1] ?? ''; for (const p of strip.split(/<div class="panel">/).slice(1, 5)) { const b = p.match(/class="bubble[^"]*">([\s\S]*?)<\/div>/)?.[1]; if (b) add('comic', b.replace(/<span class="pun">([\s\S]*?)<\/span>/g, '*$1*'), 'all', { pose: [...p.matchAll(/href="#([ab]-[a-z]+)"/g)].map(x => x[1]).join(' ') }); }
  const hook = strip.match(/class="hook">([\s\S]*?)<\/div>/)?.[1]; if (hook && items.some(i => i.kind === 'comic')) add('comic', hook, 'all', { pose: 'hook' });
  if (!items.length) throw new Error('This page is not a staff brief that the app can read.');
  return { week_start, of_day, items };
}

/** One line of an item: its first sentence, without the source in brackets at the end. */
export const gist = (t, most = 110) => {
  const s = t.split(/(?<=[a-z0-9)][.!?])\s+(?=[A-Z0-9])/)[0].replace(/\s*\([^()]*\)\.?$/, '').replace(/[.;,]$/, ''); if (s.length <= most) return s;
  const cut = s.slice(0, most), stop = Math.max(...['; ', ': ', ' ('].map(x => cut.lastIndexOf(x))); return stop > 34 ? cut.slice(0, stop) : cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:]$/, '') + ' …';
};

/** A thing to do in one line: what it is about, then the action. 'Class photographs, Thu 14 Jan. By Wed 13 Jan, remind your class' is 'Class photographs: remind your class'. */
export const action = t => {
  const m = t.match(/(?:^|[.;] )By (?:\w{3} )?\d{1,2} [A-Z][a-z]{2}\w*,? ([\s\S]+)/), head = t.split(/[.,(:]/)[0].trim(); if (!m || !m.index) { const g = gist(t), more = t.slice(t.indexOf(g) + g.length).replace(/^(?: \([^)]*\))?[.\s]+/, ''); return g.length < 32 && more ? gist(`${g}: ${more[0].toLowerCase()}${more.slice(1)}`) : g; }
  return gist(`${head}: ${m[1]}`);
};
/** Only the start of '7:30 to 7:55 am', as '7:30 am', for where room is short. Words such as 'Recess' stay as they are. */
export const startOf = s => { const m = s.match(/^(\d{1,2})([:.]\d\d)?(?: ?(am|pm))?(?: (?:to|and) (\d{1,2})(?:[:.]\d\d)? ?(am|pm))?/); if (!m) return s; const half = m[3] ?? (m[5] === 'pm' && +m[1] !== 12 && +m[1] > +m[4] % 12 && +m[1] >= 7 ? 'am' : m[5]); return half ? `${m[1]}${m[2] ?? ''} ${half}` : s; };
/** When something written as '7:30 to 7:55 am' is over, as 24 hour time. Nothing when it does not say. */
export const endOf = s => {
  const all = [...s.matchAll(/(\d{1,2})(?:[:.](\d\d))? ?(am|pm)?/g)], last = all.at(-1); if (!last || !/[ap]m/.test(s) || !last[3]) return ''; const h = +last[1] % 12 + (last[3] === 'pm' ? 12 : 0), end = `${String(h).padStart(2, '0')}:${last[2] ?? '00'}`;
  return /^from/i.test(s) ? '' : all.length > 1 && !/ and /.test(s) ? end : `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${last[2] ?? '00'}`;
};

/** The levels a person teaches or looks after. Leaders and the office look after all. */
export function levelsOf(db, id, d) {
  const s = db.staff.get(id), all = ['1', '2', '3', '4', '5']; if (!s || ['leader', 'office'].includes(s.type)) return new Set(all);
  const tt = db.T.timetables.find(x => x.valid_from <= d && (!x.valid_to || d <= x.valid_to))?.timetable_id ?? db.T.timetables[0]?.timetable_id, out = new Set(db.formClass(id)?.[0] ?? []);
  for (const l of db.T.lessons) if (l.staff_id === id && l.timetable_id === tt) for (const c of (db.groups.get(l.group_id)?.cohorts ?? '').split(';')) if (c) out.add(c[0]);
  return out.size ? out : new Set(all);
}
/** Is this line for this person? A label that is not understood is shown, so that nothing is hidden by mistake. */
export function isFor(db, id, d, levels = levelsOf(db, id, d)) {
  const s = db.staff.get(id), form = db.formClass(id), depts = new Set(db.departments(d).map(flat)), name = flat((s?.name ?? '').replace(/^(mr|mrs|ms|mdm|miss|dr)\.? /i, ''));
  return x => {
    if (name.includes(' ') && ` ${flat(x.text)} `.includes(` ${name} `)) return true;
    if (x.levels && !x.levels.split(';').some(l => levels.has(l))) return false; const who = flat(x.audience);
    if (/form teacher/.test(who)) return !!form && (!x.levels || x.levels.split(';').includes(form[0]));
    if (/^(hod|kp|key personnel|heads? of department|middle leaders?)s?$/.test(who)) return s?.type === 'leader' || /head/i.test(s?.post ?? '');
    return !depts.has(who) || flat(s?.department ?? '') === who;
  };
}

/** A date that the weekly brief already tells of is not said twice. */
export const told = (e, items) => { const w = flat(e.title.replace(/\(.*?\)/g, '')).split(' ').filter(x => x.length > 3); return w.length && items.some(i => { const t = flat(i.text); return w.every(x => t.includes(x)); }); };

/* A brief for one day comes later than the weekly one. What both say is shown once, as the later one says it */
const once = rows => { const late = rows.filter(x => x.of_day), says = late.map(x => [x.kind, x.date, flat(x.text)]); return [...late, ...rows.filter(x => !x.of_day && !says.some(([k, d, t]) => k === x.kind && d === x.date && (t.includes(flat(x.text)) || flat(x.text).includes(t))))]; };

/** What one person needs to know: today, this week, and what is due. From Saturday the week is the one ahead. */
export function briefFor(db, id, d) {
  const s = db.staff.get(id), from = ['Sat', 'Sun'].includes(dayOf(d)) ? addDays(monday(d), 7) : monday(d), mine = isFor(db, id, d), all = once(db.T.brief_items.filter(x => x.week_start === from)).map(x => ({ ...x, mine: mine(x) })), own = !!s && db.hasLessons(id), forMe = db.dateFor(id);
  const days = [0, 1, 2, 3, 4].map(n => {
    const date = addDays(from, n), day = db.day(date), lessons = own && day.school ? db.staffDay(id, date).filter(r => r.kind === 'lesson') : [], items = all.filter(x => x.kind === 'day' && x.date === date);
    const trips = db.T.activities.filter(a => ['approved', 'done'].includes(a.status) && a.start_date <= date && date <= (a.end_date || a.start_date)).map(a => db.activity(a.activity_id));
    const out = trips.filter(a => a.staff.includes(id)), away = lessons.flatMap(l => trips.flatMap(a => a.missed.filter(m => m.date === date && m.staff_id === id && m.start === l.start && !a.staff.includes(id)).map(m => ({ start: l.start, title: l.title, n: m.students.size, activity: a }))));
    const dates = db.T.events.filter(e => e.start_date <= date && date <= (e.end_date || e.start_date) && forMe(e) && (!e.levels || e.levels.split(';').some(l => levelsOf(db, id, d).has(l))) && !told(e, items));
    return { date, day, lessons, out, away, items, dates };
  });
  const open = db.T.activity_tasks.filter(k => k.owner_id === id && !['approved', 'completed'].includes(k.status)).map(k => ({ ...k, activity: db.T.activities.find(a => a.activity_id === k.activity_id) })).filter(k => k.activity && k.activity.status !== 'cancelled');
  // events that wait for this person come first, two at most. The rest are on the Events page
  const wait = asks(db, id, db.roleOf(id)).slice(0, 2).map(a => ({ key: `${a.activity_id}.ask`, text: `${turn(db, a) === 'check' ? 'Check' : 'Approve'} the event: ${a.title}`, due: '', important: true, audience: '', levels: '', activity_id: a.activity_id, mine: true }));
  const todo = [...wait, ...[...all.filter(x => x.kind === 'do').map(x => ({ key: x.item_id, text: x.text, due: x.end_date, important: !!x.important, audience: x.audience, levels: x.levels, link: x.link, mine: x.mine })), ...open.map(k => ({ key: `${k.activity_id}.${k.task}`, text: `${k.task}: ${k.activity.title}`, due: k.due_date, important: false, audience: '', levels: '', activity_id: k.activity_id, mine: true }))].sort((a, b) => (a.due || '9').localeCompare(b.due || '9') || b.important - a.important)];
  return { from, loaded: all.length > 0, lead: all.find(x => x.kind === 'lead' && !x.of_day)?.text ?? '', leadToday: all.find(x => x.kind === 'lead' && x.of_day === d)?.text ?? '', comic: all.filter(x => x.kind === 'comic' && !x.of_day), comicToday: all.filter(x => x.kind === 'comic' && x.of_day === d), days, today: days.find(x => x.date === d), todo, ongoing: all.filter(x => x.kind === 'ongoing'), ahead: all.filter(x => x.kind === 'ahead') };
}

/* Quick checks, made from the brief itself: on which day, or at what time. Only from lines with a date or a time of their own, and never from one that gives the answer away */
const GIVES = /\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\b(today|tomorrow|week)\b|\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i, NUM = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const clockAt = s => { const m = startOf(s).match(/^(\d{1,2})(?:[:.](\d\d))? (am|pm)$/); return m ? `${String(+m[1] % 12 + (m[3] === 'pm' ? 12 : 0)).padStart(2, '0')}:${m[2] ?? '00'}` : ''; };
/** b: what briefFor() gave. week: true for the week. most: how many. who: so that two people side by side get different ones. */
export function quizOf(b, d, { week, most = 1, who = '' }) {
  const days = week ? b.days : b.days.filter(x => x.date === d), all = days.flatMap(x => [...x.items.filter(i => i.mine).map(i => ({ text: gist(i.text), date: x.date, time: clockAt(i.time_text) })), ...x.dates.filter(e => !e.end_date && e.effect !== 'swap').map(e => ({ text: e.title.replace(/ \(made up\)$/, ''), date: x.date, time: e.start }))]);
  const open = b.days.filter(x => x.day.school).map(x => x.date), good = all.filter(x => !GIVES.test(x.text) && (week ? open.length > 2 && open.includes(x.date) : x.time) && !all.some(y => y !== x && flat(y.text) === flat(x.text))), pick = good.sort((x, y) => NUM(x.text + who + b.from) - NUM(y.text + who + b.from)).slice(0, most);
  const shift = (t, n) => { const m = +t.slice(0, 2) * 60 + +t.slice(3) + n; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  return pick.map(x => { const times = [...new Set([...all.map(y => y.time).filter(t => t && t !== x.time && t >= '07:00'), shift(x.time || '10:00', 60), shift(x.time || '10:00', -30), shift(x.time || '10:00', 90)])].filter(t => t !== x.time).slice(0, 2); return { key: x.text, text: x.text, week: !!week, answer: week ? x.date : x.time, options: week ? open : [x.time, ...times].sort(), ask: week ? 'Which Day Is It?' : 'What Time Does It Start?' }; });
}
