/* The school calendar: reads it as Outlook exports it, and puts it together with the dates that parents already see.
   Staff see everything. Parents see only what is on Beatty for Parents, and that page is not made here: this app never sends a date to it.
   So every date that comes in is for staff only. The one way a date is marked as seen by parents is that it was copied from Beatty for Parents. */
import { addDays } from './engine.js';
import { fits, date as isDate } from './rules.js';

const pad = n => String(n).padStart(2, '0'), MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** Text as it was written, line by line, without what Outlook adds around it. */
export const lines = s => String(s ?? '').replace(/[\u200b-\u200d\ufeff]/g, '').replace(/<(https?:\/\/[^\s>]+)>/g, ' $1 ').split(/\r?\n/).map(x => x.replace(/^\s*[*•]\s*/, '').replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');

/* An .ics file, as rows with the headings Outlook gives its .csv file. A repeated entry becomes one row for each time it takes place */
export function readIcs(text) {
  const un = v => v.replace(/\\([\\;,nN])/g, (_, c) => /n/i.test(c) ? '\n' : c), out = [['Subject', 'Start Date', 'Start Time', 'End Date', 'End Time', 'All day event', 'Description', 'Location', 'Categories', 'Private']], odd = [];
  const at = v => { const m = v?.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d\d(Z)?)?/); if (!m) return null; if (!m[4]) return { d: `${m[1]}-${m[2]}-${m[3]}`, t: '' }; const x = new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4] + (m[6] ? 8 : 0), +m[5])).toISOString(); return { d: x.slice(0, 10), t: x.slice(11, 16) }; };
  for (const block of text.replace(/\r?\n[ \t]/g, '').split(/^BEGIN:VEVENT\s*$/m).slice(1)) {
    const f = {}, gone = new Set(); for (const l of block.split(/^END:VEVENT/m)[0].split(/\r?\n/)) { const m = l.match(/^([A-Z-]+)(?:;[^:]*?(?:"[^"]*"[^:]*?)*)?:(.*)$/); if (!m) continue; if (m[1] === 'EXDATE') m[2].split(',').forEach(v => gone.add(at(v)?.d)); else f[m[1]] ??= m[2]; }
    const a = at(f.DTSTART), z = at(f.DTEND) ?? (a && !a.t ? { d: addDays(a.d, 1), t: '' } : a); if (!a || f.STATUS === 'CANCELLED') continue; const long = (Date.parse(z.d) - Date.parse(a.d)) / 864e5, rule = Object.fromEntries((f.RRULE ?? '').split(';').filter(Boolean).map(x => x.split('=')));
    let days = [a.d]; if (f.RRULE) {
      const step = +(rule.INTERVAL ?? 1), until = at(rule.UNTIL)?.d ?? addDays(a.d, 400), most = +(rule.COUNT ?? 400), NAMES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'], on = rule.BYDAY?.split(',') ?? [NAMES[new Date(a.d).getUTCDay()]], first = addDays(a.d, -((new Date(a.d).getUTCDay() + 6) % 7));
      if (rule.FREQ === 'DAILY' && !rule.BYDAY) { days = []; for (let d = a.d; d <= until && days.length < most; d = addDays(d, step)) days.push(d); }
      else if (rule.FREQ === 'WEEKLY' && on.every(x => NAMES.includes(x))) { days = []; for (let d = a.d; d <= until && days.length < most; d = addDays(d, 1)) if (on.includes(NAMES[new Date(d).getUTCDay()]) && Math.floor((Date.parse(d) - Date.parse(first)) / 6048e5) % step === 0) days.push(d); }
      else odd.push(un(f.SUMMARY ?? ''));
    }
    for (const d of days) if (!gone.has(d)) out.push([un(f.SUMMARY ?? ''), d, a.t || '00:00', addDays(d, long), z.t || '00:00', a.t ? 'False' : 'True', un(f.DESCRIPTION ?? ''), un(f.LOCATION ?? ''), un(f.CATEGORIES ?? ''), /^(PRIVATE|CONFIDENTIAL)$/.test(f.CLASS) ? 'True' : 'False']);
  }
  return Object.assign(out, { odd });
}

/* A date as people and programs write it. dayFirst: 3/4/2027 is 3 April */
const dayOf = (v, dayFirst) => {
  const s = String(v ?? '').trim(); let y, m, d, x; if (/^\d{5}(\.\d+)?$/.test(s)) return addDays('1899-12-30', Math.floor(+s)); // a date cell of Excel
  if ((x = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/))) [, y, m, d] = x; else if ((x = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d\d)\b/))) [, d, m, y] = dayFirst ? x : [x[0], x[2], x[1], x[3]];
  else if ((x = s.match(/(\d{1,2})(?:st|nd|rd|th)?[ -]([a-z]{3})[a-z]*[ ,-]+(\d{4})/i))) [, d, m, y] = [x[0], x[1], MONTHS.indexOf(x[2].toLowerCase()) + 1, x[3]]; else if ((x = s.match(/([a-z]{3})[a-z]* (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})/i))) [, d, m, y] = [x[0], x[2], MONTHS.indexOf(x[1].toLowerCase()) + 1, x[3]]; else return '';
  const out = `${String(y).length === 2 ? '20' + y : y}-${pad(m)}-${pad(d)}`; return isDate(out) ? out : '';
};
const timeOf = v => {
  const s = String(v ?? '').trim(); if (/^(0|0?\.\d+|\d{5}\.\d+)$/.test(s)) { const n = Math.round((+s % 1) * 1440); return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; }
  const m = s.match(/(\d{1,2})[:.]?(\d\d)?(?::\d\d)?\s*([ap])\.?m/i) ?? s.match(/^(\d{1,2})[:.]?(\d\d)(?::\d\d)?$/); if (!m) return ''; const h = m[3] ? +m[1] % 12 + (/p/i.test(m[3]) ? 12 : 0) : +m[1], t = `${pad(h)}:${m[2] ?? '00'}`; return fits('time', t) ? t : '';
};
/** Which way round the dates of a file are. 13/1 can only be day first, 1/13 only month first. */
const order = all => { let day = 0, month = 0; for (const v of all) { const m = String(v ?? '').match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d/); if (m) { if (+m[1] > 12) day++; if (+m[2] > 12) month++; } } return month > day ? false : true; };

/* Names of weeks and holidays that only label the calendar. The app has its own school weeks */
const LABEL = /^(term \d+,? week \d+|(march|june|september|december|year end)( school)? holidays?( ?\(?week \d+\)?)?)$/i;
/** The levels a title names: S1S2, Sec 4/5, Sec 1 to 3, S1/S2/S3. The SEC examination is for Sec 4 and 5. */
export function levelsIn(title) {
  const out = new Set(); for (const m of title.matchAll(/\bS(?:ec(?:ondary)?)?\.? ?([1-5])(?![\d#])((?:s?(?: ?(?:[-/&,]|to|and) ?| ?(?=S\d))(?:S(?:ec)? ?)?[1-5](?!\d))*)/gi)) { const n = [m[1], ...m[2].matchAll(/[1-5]/g)].map(x => +(x[0] ?? x)); if (/ to |-/.test(m[2]) && n.length === 2 && n[0] < n[1]) for (let i = n[0]; i <= n[1]; i++) out.add(i); else n.forEach(x => out.add(x)); }
  if (!out.size && /\bSEC\b/.test(title)) return '4;5'; return [...out].sort().join(';');
}
/* What a date does to lessons, when the words leave no doubt */
const SWAP = /\b(odd|even)[ -]?(mon|tue|wed|thu|fri)[a-z]*\b.*(timetable|\bTT\b)/i;
const effectOf = t => { const m = t.match(SWAP), cap = s => s[0].toUpperCase() + s.slice(1).toLowerCase(); return m ? { effect: 'swap', follows: `${cap(m[1])} ${cap(m[2])}` } : { effect: /\bPH$|public holiday/i.test(t) ? 'ph' : /school holiday|off[- ]in[- ]lieu/i.test(t) ? 'holiday' : /^HBL Day\b/i.test(t) ? 'hbl' : /\b(optimi[sz]ed|modified|special|shortened) (TT|timetable)\b/i.test(t) ? 'closed' : 'info', follows: '' }; };
const code = s => { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36).padStart(4, '0').slice(-4); };

/** Rows of a file to dates for staff. cell(row, name) reads one box. Answers { dates, left: { labels, private }, problems }. */
export function datesFrom(body, cell) {
  const dayFirst = order(body.flatMap(([r]) => [cell(r, 'start_date'), cell(r, 'end_date')])), dates = [], left = { labels: 0, private: 0 }, problems = [], seen = new Set(), yes = v => /^(true|yes|y|1)$/i.test(v);
  const read = body.map(([r, line]) => { const from = cell(r, 'start_date'), start = timeOf(cell(r, 'start')) || (/^\d{5}\.\d+$/.test(from) ? timeOf(from) : ''), a = dayOf(from, dayFirst), z = dayOf(cell(r, 'end_date'), dayFirst) || a, end = timeOf(cell(r, 'end')); return { r, line, a, z, start, end, whole: yes(cell(r, 'allday')) || !start && !end || start === '00:00' && end === '00:00' }; });
  // an all day entry ends at midnight, which some exports write as the day after. The one day entries of the file show which way it is
  const one = read.filter(x => x.whole && x.end === '00:00' && x.a), next = !one.some(x => x.z === x.a);
  for (const { r, line, a, z, start, end, whole } of read) {
    const said = lines(cell(r, 'subject')).replace(/\n/g, ' '), body = lines(cell(r, 'note')); if (!said && !a) continue; if (!said) { problems.push({ line, why: 'the date has no name' }); continue; } if (yes(cell(r, 'private'))) { left.private++; continue; } if (LABEL.test(said)) { left.labels++; continue; }
    const last = whole && end === '00:00' && next && z > a ? addDays(z, -1) : z; if (!a) { problems.push({ line, why: `the date of “${said.slice(0, 60)}” cannot be read` }); continue; } if (last < a) { problems.push({ line, why: `“${said.slice(0, 60)}” ends before it starts` }); continue; }
    const cut = said.length > 60 && body ? said.indexOf(' (') : -1, where = lines(cell(r, 'where')).replace(/\n/g, ' '), title = (cut > 15 ? said.slice(0, cut) : said).replace(/\*+$/, '').trim().slice(0, 200), row = { start_date: a, end_date: last > a ? last : '', start: whole ? '' : start, end: whole || end === start ? '' : end, title, ...effectOf(title), levels: levelsIn(title), subjects: '', g_level: '', audience: 'staff', department: cell(r, 'department'), note: [body, where && `Where: ${where}`].filter(Boolean).join('\n').slice(0, 2000), staff_note: '', source: 'calendar' };
    const k = [row.start_date, row.end_date, row.start, row.end, row.title, row.department].join('|'); if (seen.has(k)) continue; seen.add(k); let id = `S${a.slice(2).replace(/-/g, '')}-${code(title + row.start + row.department)}`; while (dates.some(x => x.event_id === id)) id += 'x'; dates.push({ event_id: id, ...row });
  }
  return { dates, left, problems };
}

/* The same day has two names: "PTM" in Outlook is a "Parent Engagement Session" in Term 1 and a "Parent Teacher Meeting" at the end of a semester. All are turned into the same plain words */
const SAME = [[/\((CNY|LD|YD|TD|CD|ND)\)/g, (_, x) => ` ${{ CNY: 'chinese new year', LD: 'labour day', YD: 'youth day', TD: 'teachers day', CD: 'christmas day', ND: 'national day' }[x]} `], [/\bCNY\b/g, 'chinese new year'], [/\bPH\b/g, 'public holiday'], [/\b(day )?off[- ]in[- ]lieu\b/gi, 'school holiday'], [/\bHBL\b/g, 'home based learning'], [/\bPES\b|\bPTM\b|\bparent (engagement session|teacher meeting)s?\b/gi, 'parent session'], [/\bH?MTL?\b(\/HMTL?\b)?/g, 'mother tongue'], [/\bEL\b/g, 'english'], [/\bEOY\b/g, 'end of year'], [/\bprelims?\b/gi, 'preliminary examination'], [/\bprac\b/gi, 'practical'], [/\bcompre\b/gi, 'comprehension'], [/\bpromo\b/gi, 'promotion'], [/\blvl\b/gi, 'level'], [/\bsch\b/gi, 'school'], [/\bPLD\b|\bICT(?= training)/g, 'learning device'], [/\bNX\d+\b/g, 'nexus'], [/\bNEXUS@BTY\b/g, 'nexus'], [/\boutbound\b/gi, 'trip'], [/\bstanddown\b/gi, 'stand down'], [/\bexams?\b|\bpapers?\b/gi, 'examination'], [/\bsci\b/gi, 'science'], [/\bO[- ]level/gi, 'olevel'], [/[’‘]/g, "'"], [SWAP, 'timetable swap']];
const SMALL = new Set('a the for of and to at in on by with bty beatty annual students student programme celebration reach rollout release tbc tentative pm am wd person full sbb fsbb ntil various subject stay home'.split(' '));
const words = t => { let s = t; for (const [a, b] of SAME) s = s.replace(a, b); s = s.replace(/\bT\d ?W\d+(-\d+)?\b|\bG[123]\b|\b(S(ec(ondary)?)?\.? ?[1-5]s?)+\b|\b20\d\d\b|\bnx\d*\b/gi, ' ').toLowerCase().replace(/'s?\b/g, '').replace(/#0*/g, ' ').replace(/(\d)[.](\d\d)/g, '$1$2').replace(/[^a-z0-9]+/g, ' '); return new Set(s.split(' ').filter(w => w && !SMALL.has(w)).map(w => w.length > 3 ? w.replace(/(?<=[a-z]{3})s$/, '') : w).filter(w => !SMALL.has(w) && !/^[1-5]$/.test(w) || /^\d+$/.test(w) && /home based|staff learning/i.test(s))); };
const STAFF = /^(staff|smc|sct|wfh)\b|\bstaff (pd|meeting|learning|white)|protected leave|rehears|marking window/i;
/** Which date for parents is this? Most of its words, on the same days. A paper within an examination period stays a date of its own. */
function twin(x, parents) {
  const meet = p => x.start_date <= (p.end_date || p.start_date) && p.start_date <= (x.end_date || x.start_date), days = r => (Date.parse(r.end_date || r.start_date) - Date.parse(r.start_date)) / 864e5; if (STAFF.test(x.title)) return {};
  const lv = p => !x.levels || !p.levels || p.levels.split(';').some(l => x.levels.split(';').includes(l)), score = (mine, p) => { const his = words(p.title), both = [...his].filter(w => mine.has(w)).length; return both / Math.max(1, Math.min(his.size, mine.size)) + both / 100; };
  const mine = words(x.title), near = parents.filter(p => meet(p) && lv(p)).map(p => [score(mine, p), p]).sort((a, b) => b[0] - a[0] || (a[1].start_date === x.start_date ? -1 : 1))[0];
  if (near?.[0] > .66) { const his = words(near[1].title); return days(near[1]) > days(x) && [...mine].some(w => !his.has(w)) ? { within: near[1] } : { same: near[1] }; }
  const told = words(x.note), by = !x.end_date && parents.find(p => p.start_date === x.start_date && !p.end_date && words(p.title).size > 2 && lv({ levels: p.levels }) && [...words(p.title)].every(w => told.has(w))); if (by) return { same: by };
  const once = p => parents.filter(q => q.title === p.title).length === 1, else_ = mine.size > 1 && parents.find(p => !meet(p) && once(p) && lv(p) && [...mine].every(w => words(p.title).has(w)) && mine.size / words(p.title).size > .6); return else_ ? { other: else_ } : {};
}
const ap = t => { const [h, m] = t.split(':'); return `${h % 12 || 12}${m === '00' ? '' : `.${m}`}${h < 12 ? 'am' : 'pm'}`; };
/** The dates for staff, next to the dates parents see. One that is on both lists is shown once, with what parents are told and what staff need to know kept apart. */
export function putTogether(dates, parents, say) {
  const told = new Map(parents.map(p => [p.event_id, { ...p, staff_note: '' }])), staff = [], pairs = [], differ = [], alone = [], on = e => `${say(e.start_date)}${e.end_date ? ` to ${say(e.end_date)}` : ''}`;
  for (const x of dates) {
    const t = x.department ? {} : twin(x, parents); if (t.other && !differ.some(m => m.includes(`Parents see “${t.other.title}”`))) differ.push(`“${x.title}” is on ${on(x)} here. Parents see “${t.other.title}” on ${on(t.other)}.`);
    if (!t.same) { staff.push(x); if (!t.other && (['ph', 'holiday', 'hbl', 'swap'].includes(x.effect) || /\bPTM\b|\bPES\b|parent/i.test(x.title))) alone.push(`${x.title}, ${on(x)}`); continue; }
    const p = told.get(t.same.event_id); pairs.push([x, p]); if (x.note && !p.staff_note.includes(x.note)) p.staff_note = [p.staff_note, x.note].filter(Boolean).join('\n').slice(0, 3000);
    // a time that parents are not told is kept for staff
    if (x.start && !p.start) p.staff_note = [p.staff_note, `${say(x.start_date)}: ${ap(x.start)}${x.end ? ` to ${ap(x.end)}` : ''}`].filter(Boolean).join('\n').slice(0, 3000);
    if (x.follows && !p.follows) p.follows = x.follows;
    if (x.follows && x.follows !== p.follows) differ.push(`${on(x)}: “${x.title}”, but parents are told it follows ${p.follows}.`); if (x.start_date < p.start_date || (x.end_date || x.start_date) > (p.end_date || p.start_date)) differ.push(`“${x.title}” is on ${on(x)} here. Parents see “${p.title}” on ${on(p)}.`); else if (x.start && p.start && !p.end_date && (x.start !== p.start || (x.end || p.end) !== p.end)) differ.push(`“${x.title}” is at ${x.start} to ${x.end} here. Parents see ${p.start} to ${p.end}.`);
  }
  return { rows: [...told.values(), ...staff], staff, pairs, differ, alone };
}

/* One date at a time, from the page */
const clean = v => String(v ?? '').replace(/\s+/g, ' ').trim(), NRIC = /\b[STFGM]\d{7}[A-Z]\b/i, NEW = 'D';
/** What a date can do to lessons, in the words of the page. */
export const LESSONS = [['', 'Run as usual'], ['closed', 'May not run as shown'], ...['Odd', 'Even'].flatMap(w => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(d => [`${w} ${d}`, `Follow ${w} ${d}`]))];
/** From the boxes on the page to a change: { id, was, ops } or { why }. */
export function dateChange(T, id, f) {
  const old = T.events.find(e => e.event_id === id); if (id !== 'new' && !old) return { why: 'This date is no longer there.' }; const used = new Set(T.events.map(e => e.event_id)); let event_id = old?.event_id; while (!event_id || !old && used.has(event_id)) event_id = NEW + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000 + 10000);
  if (f.remove) return { id: event_id, was: old, ops: [{ table: 'events', where: { event_id }, put: [] }] };
  const title = clean(f.title), run = f.lessons ?? '', effect = run === 'closed' ? 'closed' : run ? 'swap' : old && !['closed', 'swap'].includes(old.effect) ? old.effect : 'info';
  return { id: event_id, was: old ?? null, ops: [{ table: 'events', put: [{ subjects: '', g_level: '', staff_note: '', source: 'page', ...old, event_id, title, start_date: f.start_date ?? '', end_date: f.end_date && f.end_date !== f.start_date ? f.end_date : '', start: f.start ?? '', end: f.end ?? '', effect, follows: effect === 'swap' ? run : '', levels: levelsIn(title), audience: 'staff', department: f.department ?? '', note: lines(f.note) }] }] };
}
/** The rules for one date. The page asks first; the server's desk asks again. Answers { why, status }, or { log }. */
export function checkDate(T, ops, { role, was }) {
  const no = (why, status = 400) => ({ why, status }), o = ops[0], id = o?.where?.event_id ?? o?.put?.[0]?.event_id, row = o?.where ? null : o?.put?.[0], old = T.events.find(e => e.event_id === id);
  if (!role.data) return no('Only leaders, the General Office and Data Admins change dates.', 403);
  if (ops.length !== 1 || o.table !== 'events' || !id || (o.where ? Object.keys(o.where).length !== 1 || o.put.length : o.put.length !== 1)) return no('This change could not be read.');
  if (old?.audience === 'everyone') return no('Parents see this date too. It is changed on Beatty for Parents first, and then comes here.', 403);
  if (!!old !== !!was || old && Object.keys({ ...old, ...was }).some(c => (old[c] ?? '') !== (was[c] ?? ''))) return no('Someone else changed this date a moment ago. Open the page again, then make your change.', 409);
  const say = e => `${e.title}, ${e.start_date}${e.end_date ? ` to ${e.end_date}` : ''}${e.start ? `, ${e.start}` : ''}`; if (!row) return old ? { log: [{ action: 'cancel', table: 'events', record: id, before: say(old), after: '' }] } : no('This date is no longer there.', 409);
  if (row.audience !== 'staff') return no('A date added here is for staff only. What parents see is changed on Beatty for Parents.', 403);
  if (clean(row.title).length < 3) return no('Please say what it is.'); if (row.title.length > 200 || (row.note ?? '').length > 2000) return no('That is too long.'); if (!isDate(row.start_date)) return no('Please give the date.'); if (row.end_date && row.end_date < row.start_date) return no('The last day is before the first day.');
  if (row.end && !row.start) return no('Please give the time it starts too.'); if (row.end && !row.end_date && row.end <= row.start) return no('It ends before it starts.'); if ((row.effect === 'swap') !== !!row.follows) return no('Please choose which day the lessons follow.');
  if (Object.values(row).some(v => NRIC.test(v))) return no('Please leave out NRIC numbers. The app does not keep them.');
  if (old && say(old) === say(row) && Object.keys(row).every(c => (old[c] ?? '') === (row[c] ?? ''))) return no('Nothing was changed.');
  return { log: [{ action: old ? 'change' : 'add', table: 'events', record: id, before: old ? say(old) : '', after: say(row) }] };
}
