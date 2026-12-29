/* Exam Admin, a module of Admin One-Stop. It draws inside the app's own page, for the person the app already knows, on the app's own tables.
   The rules are in rules.js. What it reads and writes is in kb.js. h is what the app hands it: db, me, dates, links, and how to save. */
import * as E from './rules.js';
import { load, rowsOf, leads, papers } from './kb.js';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1), copy = x => structuredClone(x);
const START = () => ({ term: 0, c: 1, s: '', part: '', type: 'written', week: null, sel: {}, picked: false, lost: '', force: null, det: {}, edit: null, dates: {}, title: '', oralLv: '', share: { c: 1, tg: 'A', lv: 'G3' } });
let h, X, W, ui = START(), who, undo, timer, now = {}, block;
const seen = new WeakMap();

/* Who the person is comes from the staff list. run: the exam admin and leaders. mine: the subjects an IP Head leads. */
const role = () => { const r = h.db.roleOf(h.me?.staff_id), own = seen.get(h.db).leads; return { run: r.exam && h.can, mine: r.head && h.can ? Object.keys(E.SUBJECTS).filter(s => own.get(s) === h.me.staff_id) : [] }; };
const may = s => { const r = role(); return r.run || r.mine.includes(s); };
function ready(app) {
  h = app; if (!seen.has(h.db)) seen.set(h.db, { leads: leads(h.db) }); const at = seen.get(h.db); if (!at.x || at.day !== h.today) { at.x = load(h.db, h.today); at.day = h.today; } X = at.x; W = X.W;
  if (who !== h.me?.staff_id) { who = h.me?.staff_id; ui = START(); } if (!ui.term) ui.term = W.cal.terms.find(t => t.id < 4 && h.today <= t.end)?.id || 1;
}
const parts = () => { const r = role(), t = [['plan', 'Plan']]; if (r.mine.length) t.unshift(['mine', 'My Subjects']); if (r.run || r.mine.length) t.push(['book', 'Book']); if (r.run) t.push(['engage', 'To Engage']); t.push(['share', 'Share']); if (r.run) t.push(['rules', 'Rules']); return t; };

/* Words */
const esc = s => h.esc(s), dShort = d => h.short(d), dLong = d => h.dd(d), clock = m => E.clock(m).replace(':', '.').replace(' ', '');
const tagName = (t, c, lv) => { const [s, o] = t.split(' '); return E.subjectName(s, c, lv?.[s]) + (o ? ' oral' : ''); };
const waName = (term, type) => type === 'oral' ? 'Oral' : type === 'task' ? 'Performance Task' : 'WA' + term;
const longest = det => Math.max(0, ...Object.values(det || {}).map(x => +x.dur || 0));
const when = (x, dur) => x.a == null ? '' : `${clock(W.start(x.a))} to ${clock(dur ? Math.min(W.end(x.b), W.start(x.a) + dur) : W.end(x.b))}`;
const group = x => (x.tg ? 'TG ' + x.tg : 'Both TGs') + (x.lv ? ', ' + x.lv.join(' and ') : '');
const gapText = g => g.days ? plural(g.days, 'day') + ' apart' : g.mins ? 'Same day' : 'Same time';
const levelsFor = (s, c) => (E.SUBJECTS[s].lv || E.LEVELS).filter(l => c !== 5 || l === 'G3');
const judge = b => E.judge(W, X.sets, X.all, b), verdictOf = b => b.type === 'task' ? 'clear' : judge(b).verdict;
const name = b => `Sec ${b.c} ${E.subjectName(b.s, b.c)}, ${waName(b.term, b.type)}`, person = id => h.db.staff.get(id)?.name ?? '', find = id => X.bookings.find(b => b.id === id);
const seg = (key, val, opts) => `<div class="seg" role="group">${opts.map(([v, t, off]) => `<button type="button" data-ex="pick" data-k="${key}" data-v="${v}" aria-pressed="${String(v) === String(val)}"${off ? ' disabled' : ''}>${t}</button>`).join('')}</div>`;
const terms = () => seg('term', ui.term, [1, 2, 3].map(t => [t, 'Term ' + t])), btn = (act, text, more = '', cls = '') => `<button type="button" class="btn ${cls}" data-ex="${act}" ${more}>${text}</button>`, link = (act, text, more = '') => `<button type="button" class="linky" data-ex="${act}" ${more}>${text}</button>`;
const note = (html, bad) => `<div class="warn${bad ? ' bad' : ''}">${html}</div>`;
const plain = 'Checked against common subject combinations, because our students are not loaded for ';
const notice = () => X.bare.length ? note(`${plain}${X.bare.length === 5 ? 'any level' : `Sec ${and(X.bare)}`} yet. ${h.loads ? `<a href="${h.to('data')}">Load the subject combinations</a>` : ''}`) : '';

/* My Subjects */
function mineCell(s, c, t) {
  if (t === 3 && W.S.noWA3.includes(c)) return '<span class="mute">Prelim instead</span>';
  const bs = X.bookings.filter(b => b.type === 'written' && b.s === s && b.c === c && b.term === t), go = text => link('go', `${text}<span class="vh"> for Sec ${c} ${esc(E.SUBJECTS[s].n)}, Term ${t}</span>`, `data-c="${c}" data-s="${s}" data-t="${t}"`);
  return bs.map(b => { const j = judge(b), v = b.ex ? 'flagged' : j.verdict, say = b.draft ? 'A draft: confirm or change it' : b.ex ? 'Booked as an exception' : v === 'blocked' ? 'Over the limit, needs to move' : v === 'flagged' ? `${plural(j.over || j.exempt, 'student')} to engage` : '';
    return `<button type="button" class="mycell ${b.draft ? 'draft' : ''} ${v}" data-ex="open" data-id="${b.id}"><b>Week ${E.place(W, b.sittings[0].date)?.week}${b.part ? ', ' + esc(b.part) : ''}</b>${b.sittings.map(x => `<span>${x.tg ? 'TG ' + x.tg : ''}${x.lv ? ' ' + x.lv.join(' ') : ''}: ${dLong(x.date)}, ${clock(W.start(x.a))}</span>`).join('')}${say ? `<em>${say}</em>` : ''}</button>`; }).join('') + (!bs.length ? go('Choose a slot') : bs.every(b => b.part) ? go('Add another paper') : '');
}
function pageMine() {
  const { mine } = role(), asks = X.asked.filter(r => mine.includes(r.s) && (r.state === 'asked' || r.by === who)), two = E.twice(X.bookings).filter(([a]) => mine.includes(a.s));
  return `<p class="sub">The subjects your team teaches. No student sits more than ${W.S.capDay} assessments in a day or ${W.S.capWeek} in a week; the app checks this as you choose.</p>${notice()}${two.length ? twiceNote(two) : ''}
  ${asks.map(r => note(`<p><b>${esc(name(r))}:</b> ${r.state === 'asked' ? 'your request for an exception is waiting for the exam admin.' : `your request was turned down.${r.reply ? ` ${esc(r.reply)}` : ''}`}</p>${r.state === 'declined' ? `<p class="act-row">${btn('go', 'Choose Another Slot', `data-c="${r.c}" data-s="${r.s}" data-t="${r.term}"`)}${link('drop', 'Dismiss', `data-id="${r.id}"`)}</p>` : ''}`, r.state === 'declined')).join('')}
  ${mine.map(s => { const cs = E.COHORTS.filter(c => E.subjectsOf(W, c).includes(s)), other = X.bookings.filter(b => b.s === s && b.type !== 'written');
    return cs.length ? `<section class="gap-s"><h2>${esc(E.SUBJECTS[s].n)}</h2><table class="mine blocky"><thead><tr><th class="lvl">Level</th>${[1, 2, 3].map(t => `<th>Term ${t}</th>`).join('')}</tr></thead><tbody>${cs.map(c => `<tr><th class="lvl">Sec ${c}</th>${[1, 2, 3].map(t => `<td data-w="Term ${t}">${mineCell(s, c, t)}</td>`).join('')}</tr>`).join('')}</tbody></table>${other.length ? `<div class="chips">${other.map(b => `<button type="button" class="chip" data-ex="open" data-id="${b.id}">Sec ${b.c} ${b.type === 'oral' ? 'oral' : 'task'}, ${dLong(b.sittings[0].date)}</button>`).join('')}</div>` : ''}</section>` : ''; }).join('')}
  <p class="mute gap-s">For an oral or a performance task, open <a href="${h.to('exam', 'book')}">Book</a> and change the kind. Term 3 uses the Semester 1 timetable for now, so those slots may move.</p>`;
}
const twiceNote = two => note(`<p><b>Booked twice.</b> Keep one of each pair and cancel the other: ${two.flat().map(b => link('open', `Sec ${b.c} ${esc(E.subjectName(b.s, b.c))}, ${dLong(b.sittings[0].date)}`, `data-id="${b.id}"`)).join(', ')}.</p>`, true);

/* Plan */
const missing = (c, t) => { const have = new Set(X.bookings.filter(b => b.c === c && b.term === t && b.type === 'written').map(b => b.s)), own = X.sets.filter(x => x.c === c); return E.subjectsOf(W, c).filter(s => !have.has(s) && own.some(x => s in x.s)); };
const chip = b => b.fixed ? `<span class="chip" title="${esc(b.title)}">${E.SUBJECTS[b.s].k} oral</span>` : `<button type="button" class="chip ${b.draft ? 'draft' : ''} ${verdictOf(b)}" data-ex="open" data-id="${b.id}">${E.SUBJECTS[b.s].k}${b.type === 'oral' ? ' oral' : b.type === 'task' ? ' task' : ''}</button>`;
function pagePlan() {
  const t = ui.term, { run } = role(), weeks = E.weeksOf(W, t), list = X.bookings.filter(b => b.term === t), over = run ? overList().filter(x => x.term === t) : [], two = run ? E.twice(X.bookings) : [], open = run ? X.asked.filter(r => r.state === 'asked') : [];
  return `<div class="act-row apart"><p class="sub">The number in a cell is the most any one student sits that week. The most allowed is ${W.S.capWeek}.</p>${terms()}</div>${notice()}
  ${open.length ? note(`<p><b>${plural(open.length, 'exception')} to decide.</b> ${open.map(r => link('request', `Sec ${r.c} ${esc(E.subjectName(r.s, r.c))}`, `data-id="${r.id}"`)).join(' ')}</p>`, true) : ''}${two.length ? twiceNote(two) : ''}${over.length ? note(`<p><b>Some students go over</b> in Term ${t}. <a href="${h.to('exam', 'engage')}">See who to engage</a></p>`) : ''}
  <div class="scroll gap-s"><table class="board blocky"><thead><tr><th class="lvl">Level</th>${weeks.map(w => { const d = E.weekDates(W, t, w); return `<th>Week ${w}<small>${dShort(d[0])}, ${w % 2 ? 'odd' : 'even'}</small></th>`; }).join('')}<th class="left">Not booked yet</th></tr></thead><tbody>
  ${E.COHORTS.map(c => {
    if (t === 3 && W.S.noWA3.includes(c)) return `<tr><th class="lvl">Sec ${c}</th><td colspan="${weeks.length + 1}" class="mute">Preliminary examination in place of a weighted assessment.</td></tr>`;
    const own = list.filter(b => b.c === c), left = missing(c, t), drafts = own.filter(b => b.draft).length;
    return `<tr><th class="lvl">Sec ${c}</th>${weeks.map(w => {
      const dates = E.weekDates(W, t, w), shut = dates.every(d => !E.day(W, d, c).open), here = b => b.sittings.some(x => x.date <= dates[4] && (x.end || x.date) >= dates[0]), chips = [...own, ...X.all.filter(b => b.fixed && b.c === c)].filter(here), n = E.heaviest(W, X.sets, X.all, c, t, w);
      return `<td class="${shut ? 'none' : ''}" data-w="Week ${w}">${chips.length ? `<button type="button" class="load ${n > W.S.capWeek ? 'over' : n === W.S.capWeek ? 'full' : ''}" data-ex="week" data-c="${c}" data-w="${w}" aria-label="Sec ${c} Week ${w}, day by day: ${n} of ${W.S.capWeek}">${n} of ${W.S.capWeek}</button><div class="chips">${chips.map(chip).join('')}</div>` : shut ? '<span class="load">No open days</span>' : ''}</td>`;
    }).join('')}<td class="left" data-w="Not booked yet">${left.length ? link('left', `${left.length} to book<span class="vh"> for Sec ${c}</span>`, `data-c="${c}"`) : '<span class="mute">All booked</span>'}
    ${run && (left.length || drafts) ? `<div>${left.length ? link('draft', 'Draft them', `data-c="${c}"`) : ''}${drafts ? `${link('confirm', `Confirm ${plural(drafts, 'draft')}`, `data-c="${c}"`)}${link('undraft', 'Clear drafts', `data-c="${c}"`)}` : ''}</div>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>
  <p class="key-row"><span><i></i>Booked</span><span><i class="draft"></i>Draft, not agreed yet</span><span><i class="flagged"></i>Booked, with students to engage</span><span><i class="blocked"></i>Over the limit</span></p>
  ${t === 3 ? '<p class="mute">Term 3 uses the Semester 1 timetable until the Semester 2 one is loaded, so treat these as provisional.</p>' : ''}`;
}

/* Book */
const need = () => longest(ui.det) || W.S.duration, bookable = c => E.subjectsOf(W, c).filter(s => may(s) || (ui.edit && s === ui.s)), fresh = () => Object.assign(ui, { sel: {}, picked: false, lost: '' });
function setSubject() { if (!bookable(ui.c).length) ui.c = E.COHORTS.find(c => bookable(c).length) || ui.c; const list = bookable(ui.c); if (!list.includes(ui.s)) ui.s = list.find(s => missing(ui.c, ui.term).includes(s)) || list[0] || 'EL'; if (!E.partsOf(W, ui.c, ui.s).includes(ui.part)) ui.part = ''; if (ui.term === 3 && W.S.noWA3.includes(ui.c) && ui.type === 'written') ui.term = 1; fresh(); ui.week = null; }
const opt = week => E.options(W, X.sets, X.all, { id: ui.edit, c: ui.c, s: ui.s, part: ui.part || null, term: ui.term, week, need: need() });
const paper = () => ({ id: ui.edit, c: ui.c, s: ui.s, part: ui.part || null, type: ui.type, term: ui.term }), booked = cand => X.bookings.find(b => b.id !== cand.id && E.samePaper(b, cand));
const sitList = (xs, dur) => `<ul>${xs.map(x => `<li>${group(x)}: ${dLong(x.date)}${x.end ? ' to ' + dLong(x.end) : x.a == null ? '' : ', ' + when(x, dur)}</li>`).join('')}</ul>`;
function pageBook() {
  if (!bookable(ui.c).includes(ui.s)) setSubject(); if (!bookable(ui.c).length) return note('There is no timetable for your subjects yet.');
  const parts = E.partsOf(W, ui.c, ui.s), old = find(ui.edit), dup = !old && booked(paper());
  const part = parts.length && ui.type === 'written' ? `<label class="f">Lessons to use<select data-ex-ui="part"><option value="">Any lesson of this subject</option>${parts.map(p => `<option${p === ui.part ? ' selected' : ''}>${esc(p)}</option>`).join('')}</select></label>` : '';
  const head = old ? `<h2>Move or edit</h2><p class="sub">${esc(name(old))}. It stays where it is until you press Save.</p>${part ? `<div class="act-row end">${part}</div>` : ''}`
    : `<p class="sub">Each slot is a real lesson from the timetable, already checked against every booking.</p>${notice()}<section class="gap-s"><h2>1. What</h2><div class="act-row end">${seg('c', ui.c, E.COHORTS.map(c => [c, 'Sec ' + c, !bookable(c).length]))}<label class="f">Subject<select data-ex-ui="s">${bookable(ui.c).map(s => `<option value="${s}"${s === ui.s ? ' selected' : ''}>${esc(E.subjectName(s, ui.c))}</option>`).join('')}</select></label>${seg('term', ui.term, [1, 2, 3].map(t => [t, 'Term ' + t, t === 3 && W.S.noWA3.includes(ui.c) && ui.type === 'written']))}<label class="f">Kind<select data-ex-ui="type"><option value="written">Weighted assessment</option><option value="oral"${ui.type === 'oral' ? ' selected' : ''}>Oral examination</option><option value="task"${ui.type === 'task' ? ' selected' : ''}>Performance task</option></select></label>${part}</div></section>`;
  if (dup) return `${head}<section class="sum"><div><h3>WA${ui.term} is already ${dup.draft ? 'drafted' : 'booked'}</h3>${sitList(dup.sittings, longest(dup.det))}${parts.length ? '<p class="mute">For a second paper, choose its own lessons under Lessons to use, on both bookings.</p>' : ''}</div><div class="act-row">${dup.draft ? btn('agree', 'Confirm the Draft', `data-id="${dup.id}"`, 'main-btn') : ''}${btn('edit', 'Move or Edit It', `data-id="${dup.id}"`, dup.draft ? '' : 'main-btn')}</div></section>`;
  return head + (ui.type === 'written' ? written() : byDate());
}
const same = (x, y) => x.date === y.date && x.a === y.a, stop = () => ui.edit ? btn('stopedit', 'Leave It as It Was') : '';
function written() {
  const old = find(ui.edit), n0 = old ? 0 : 1, opts = E.weeksOf(W, ui.term).map(opt);
  const rank = o => o.best[0] ? { clear: 0, flagged: 1, blocked: 2 }[o.best[0].verdict] * 1000 + o.best[0].gap.days * 10 + (o.best[0].avoid ? 5 : 0) + o.best[0].peak : 9999;
  if (!ui.week || !opts.some(o => o.week === ui.week)) ui.week = [...opts].sort((a, b) => rank(a) - rank(b))[0].week;
  const o = opts.find(x => x.week === ui.week), best = o.best[0], fits = x => !x.shut && E.minutes(W, x) >= need();
  // A slot chosen by hand is never swapped for another. If it stops fitting it is let go, and the page says so
  if (ui.picked) for (const r of o.rows) { const x = ui.sel[r.key], hit = x && r.slots.find(y => same(y, x)); if (x && !(hit && fits(hit))) { ui.lost = `${group(r)}: the lesson on ${dLong(x.date)} ${hit && !hit.shut ? `is ${E.minutes(W, hit)} minutes, too short for ${need()}` : 'is not open any more'}.`; delete ui.sel[r.key]; } }
  else ui.sel = best ? Object.fromEntries(best.sittings.map((x, i) => [o.rows[i].key, x])) : {};
  const chosen = o.rows.map(r => ui.sel[r.key] && { tg: r.tg, lv: r.lv, date: ui.sel[r.key].date, a: ui.sel[r.key].a, b: ui.sel[r.key].b }).filter(Boolean), todo = o.rows.filter(r => !ui.sel[r.key]), done = o.rows.length && !todo.length, cand = { ...paper(), sittings: chosen }, j = done && judge(cand); now = { o, cand, j, opts };
  return `<section class="gap-s"><h2>${1 + n0}. How many minutes</h2><div class="act-row end">${levelsFor(ui.s, ui.c).map(l => `<label class="f">${l}<input type="number" inputmode="numeric" min="0" data-ex-det="${l}.dur" value="${esc(ui.det[l]?.dur || '')}" placeholder="${W.S.duration}"></label>`).join('')}<p class="mute wide">All levels sit together, so the longest paper decides which lessons fit. Left blank, ${W.S.duration} is assumed.</p></div></section>
  <section class="gap-s"><h2>${2 + n0}. Which week</h2><div class="weeks">${opts.map(x => { const b = x.best[0], st = b?.verdict || 'closed'; return `<button type="button" class="wk-btn ${st}" data-ex="wk" data-w="${x.week}" aria-pressed="${x.week === ui.week}"><b>Week ${x.week}</b><span class="mute">${dShort(x.dates[0])} to ${dShort(x.dates[4])}</span><span>${b ? (st === 'blocked' ? 'Over the limit' : st === 'flagged' ? 'Some to engage' : gapText(b.gap)) : 'No slot'}</span></button>`; }).join('')}</div></section>
  <section class="gap-s"><h2>${3 + n0}. Which lesson in Week ${ui.week}, ${ui.week % 2 ? 'odd' : 'even'}</h2><div class="scroll"><div class="slots-grid"><div></div>${o.dates.map(d => `<div class="hd dayhd">${dLong(d).slice(0, 3)}<small>${dShort(d)}</small></div>`).join('')}
  ${o.rows.map(r => `<div class="hd">TG ${r.tg}${r.lv ? `<small>${r.lv.join()}</small>` : ''}</div>${o.dates.map(d => { const i = E.day(W, d, ui.c), xs = r.slots.filter(x => x.date === d); return !i.open ? `<div class="shut" data-day="${dLong(d)}"><span>${esc(i.why)}</span></div>` : `<div data-day="${dLong(d)}">${xs.map(x => slot(r, x, cand)).join('')}${xs.length && i.avoid.length ? `<small>Best avoided: ${esc(i.avoid.join(', '))}</small>` : ''}</div>`; }).join('')}`).join('')}</div></div>
  <p class="key-row"><span><i></i>Open</span><span><i class="flagged"></i>Open, a few students to engage</span><span><i class="blocked"></i>Over the limit, tap to see why</span></p>${o.rows.some(r => r.lv) ? '<p class="mute">In this week the timetable never puts all levels of this subject in class at the same time, so each level sits it in its own lesson.</p>' : ''}</section>
  ${details(4 + n0)}
  ${done ? `<section class="sum stick ${j.verdict}"><div><h3>${j.verdict === 'clear' ? 'No student goes over' : j.verdict === 'flagged' ? (j.over ? `${plural(j.over, 'student')} would go over` : `${plural(j.exempt, 'student')} would sit two papers on an oral day`) : 'This cannot be booked as it stands'}</h3>${sitList(chosen, need())}<p class="mute">${ui.picked ? 'Your choice' : 'Suggested; tap a lesson to change it'}${chosen.length > 1 ? `. ${gapText(E.gap(W, chosen))}${best && E.gap(W, chosen).days > best.gap.days && j.verdict !== 'blocked' && best.verdict !== 'blocked' ? `; the closest pair this week is ${gapText(best.gap).toLowerCase()}. ${link('closest', 'Use it')}` : ''}` : ''}</p></div><div class="act-row">${j.verdict === 'blocked' ? btn('why', 'See Why, and What Would Work') : btn('book', old ? 'Save' : 'Book It', '', 'main-btn')}${stop()}</div></section>`
    : `<section class="sum stick blocked"><div>${best ? `<h3>Choose a lesson for ${esc(and(todo.map(group)))}</h3>${ui.lost ? `<p>${esc(ui.lost)}</p>` : ''}` : `<h3>Nothing to book in Week ${ui.week}</h3><p>${o.rows.some(r => r.slots.some(x => !x.shut)) ? `No open lesson this week holds a paper of ${need()} minutes for every group.` : 'Every lesson this week falls on a closed day.'} Choose another week.</p>`}</div><div class="act-row">${best ? btn('closest', 'Suggest One') : ''}${stop()}</div></section>`}`;
}
function slot(r, x, cand) {
  const m = E.minutes(W, x), t = clock(W.start(x.a)); if (m < need()) return `<div class="slot short"><b>${t}</b><span>${m} min, too short</span></div>`;
  const v = judge({ ...cand, sittings: [{ tg: r.tg, lv: r.lv, date: x.date, a: x.a, b: x.b }] }), on = ui.sel[r.key] && same(ui.sel[r.key], x);
  return `<button type="button" class="slot ${v.verdict}" data-ex="slot" data-r="${r.key}" data-d="${x.date}" data-a="${x.a}" data-b="${x.b}" aria-pressed="${!!on}"><b>${t}</b><span>${m} min${v.verdict === 'blocked' ? ', over the limit' : v.verdict === 'flagged' ? `, ${v.over || v.exempt} to engage` : ''}</span></button>`;
}
const details = n => `<details class="gap-s over"${ui.edit || Object.values(ui.det).some(d => d.marks || d.topics) ? ' open' : ''}><summary>${n}. Marks and topics, now or later</summary>${levelsFor(ui.s, ui.c).map(l => { const d = ui.det[l] || {}; return `<div class="paper"><label class="f">${l} marks<input type="number" inputmode="numeric" min="0" data-ex-det="${l}.marks" value="${esc(d.marks || '')}"></label><label class="f">${l} topics<input type="text" data-ex-det="${l}.topics" value="${esc(d.topics || '')}"></label></div>`; }).join('')}<div class="paper"><label class="f">Weight, %<input type="number" inputmode="numeric" min="0" max="100" data-ex-det="weight" value="${esc(ui.det.weight || '')}"></label></div></details>`;
function byDate() {
  const task = ui.type === 'task', tgs = E.groupsOf(W, ui.c, ui.s), rows = task ? [['start', 'Starts'], ['end', 'Ends']] : tgs.map(g => [g, 'TG ' + g]), full = rows.every(([k]) => ui.dates[k]);
  const sittings = !full ? [] : task ? [{ tg: null, lv: null, date: ui.dates.start, end: ui.dates.end }] : tgs.map(tg => ({ tg, lv: ui.oralLv ? [ui.oralLv] : null, date: ui.dates[tg] })), old = find(ui.edit), cand = { ...paper(), part: null, title: ui.title, sittings };
  const bad = full && (task && ui.dates.end < ui.dates.start ? 'It ends before it starts' : sittings.map(x => { const p = E.place(W, x.date); return !p ? 'Outside term time' : p.term !== ui.term ? `That date is in Term ${p.term}` : !task && !E.day(W, x.date, ui.c).open && W.noSchool(x.date) ? 'There is no school that day' : ''; }).find(Boolean)), j = full && !bad && !task && judge(cand); now = { cand, j, opts: [] };
  const span = W.cal.terms[ui.term - 1];
  return `<section class="gap-s"><h2>${old ? '' : '2. '}${task ? 'When the task runs' : 'The oral day for each TG'}</h2><p class="mute">${task ? 'Tasks and projects are shown on the plan and never count towards the limits.' : 'An oral counts as one assessment on its day and in its week.'}</p><div class="act-row end">${rows.map(([k, l]) => `<label class="f">${l}<input type="date" data-ex-date="${k}" value="${ui.dates[k] || ''}" min="${span.start}" max="${span.end}"></label>`).join('')}${task ? `<label class="f">Title<input type="text" data-ex-title value="${esc(ui.title)}"></label>` : `<label class="f">Levels<select data-ex-ui="oralLv"><option value="">All levels</option>${levelsFor(ui.s, ui.c).map(l => `<option${ui.oralLv === l ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`}</div></section>
  ${bad ? `<section class="sum blocked"><h3>${bad}</h3></section>` : full ? `<section class="sum ${j?.verdict || 'clear'}"><h3>${!j ? 'Ready to add' : j.verdict === 'clear' ? 'No student goes over' : j.verdict === 'flagged' ? plural(j.over || j.exempt, 'student') + ' to engage' : 'This cannot be booked as it stands'}</h3><div class="act-row">${j?.verdict === 'blocked' ? btn('why', 'See Why') : btn('book', old ? 'Save' : task ? 'Add the Task' : 'Book It', '', 'main-btn')}${stop()}</div></section>` : ''}`;
}

/* The pop up for a slot that cannot be taken: the rule, the number, the cause, what would work, and one way to ask */
const close = (t = 'Close') => btn('close', t), dialog = (html, cls = '') => { const d = h.dialog; d.className = `box ${cls}`; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; };
function whyBlocked(cand, j) {
  const c = cand.c, S = W.S, rules = [], { run } = role(); if (j.dayOver) rules.push(`more than ${S.capDay} assessments in a day`); if (j.weekOver) rules.push(`more than ${S.capWeek} assessments in a week`);
  const others = j.clash.slice(0, 5).map(x => `<li>${esc(tagName(x.t, c))}${j.typical ? '' : `, ${plural(x.n, 'student')}`}</li>`).join(''), alts = (now.opts || []).flatMap(o => o.best.filter(b => b.verdict !== 'blocked').slice(0, 1).map(b => ({ week: o.week, b }))).sort((x, y) => (x.b.verdict > y.b.verdict) - (x.b.verdict < y.b.verdict) || Math.abs(x.week - ui.week) - Math.abs(y.week - ui.week)).slice(0, 3); block = { cand, alts };
  dialog(`<h2>This slot cannot be booked</h2><p>${j.typical ? `Students with common subject combinations would sit ${and(rules)}.` : `${plural(j.over, 'student')} would sit ${and(rules)}. Sec ${c} allows this for up to ${plural(j.limit, 'student')}.`}${j.ceiling ? ` ${j.typical ? 'Some' : plural(j.ceiling, 'student')} would pass ${S.ceilDay} in a day or ${S.ceilWeek} in a week, which is never allowed.` : ''}</p>${others ? `<h3>What it clashes with</h3><ul>${others}</ul>` : ''}
  <h3>What would work</h3>${alts.length ? `<div class="act-row">${alts.map((a, i) => btn('alt', `Week ${a.week}: ${esc([...new Set(a.b.sittings.map(x => dLong(x.date)))].join(' and '))}`, `data-i="${i}"`)).join('')}</div>` : '<p>No other week in this term is open for this subject.</p>'}
  ${j.ceiling ? `<p class="act-row">${close()}</p>` : `<h3>${run ? 'Allow it as an exception' : 'Ask the exam admin for an exception'}</h3><textarea data-reason aria-label="Reason" placeholder="Why no other slot will do"></textarea><p class="act-row">${btn(run ? 'exception' : 'ask', run ? 'Book With This Reason' : 'Send the Request', '', 'main-btn')}${close()}</p>`}`, 'blocked');
}
function detail(b) {
  const j = b.type !== 'task' && judge(b), own = may(b.s), by = person(b.by);
  dialog(`<h2>${esc(name(b))}</h2>${b.title ? `<p>${esc(b.title)}</p>` : ''}${b.draft ? '<p>A draft, not agreed with the IP Head yet.</p>' : ''}${sitList(b.sittings, longest(b.det))}${Object.entries(b.det || {}).filter(([k, d]) => k !== 'weight' && (d.dur || d.marks || d.topics)).map(([l, d]) => `<p>${l}: ${[d.dur && d.dur + ' minutes', d.marks && d.marks + ' marks', d.topics].filter(Boolean).map(esc).join(', ')}</p>`).join('')}
  ${j && j.verdict !== 'clear' ? `<p><b>${j.typical ? 'Some subject combinations go over' : plural(j.over || j.exempt, 'student') + ' to engage'}</b>, because of ${esc(and(j.clash.slice(0, 4).map(x => tagName(x.t, b.c))))}.</p>` : j ? '<p>No student goes over because of this.</p>' : ''}${b.ex ? `<p>Booked as an exception: ${esc(b.ex)}</p>` : ''}${by ? `<p class="mute">Booked by ${esc(by)}</p>` : ''}
  <p class="act-row">${own ? `${b.draft ? btn('agree', 'Confirm', `data-id="${b.id}"`, 'main-btn') : ''}${btn('edit', 'Move or Edit', `data-id="${b.id}"`, b.draft ? '' : 'main-btn')}${btn('cancel', 'Cancel It', `data-id="${b.id}"`)}` : ''}${close()}</p>${own ? '' : `<p class="mute">To change it, speak to ${esc(by || 'its IP Head')} or the exam admin.</p>`}`);
}
function weekView(c, w) {
  const list = X.all.filter(b => b.c === c);
  dialog(`<h2>Sec ${c}, Term ${ui.term} Week ${w}</h2><ul class="list day">${E.weekDates(W, ui.term, w).map(d => { const i = E.day(W, d, c), xs = list.flatMap(b => b.sittings.filter(x => x.date <= d && (x.end || x.date) >= d).map(x => ({ b, x }))).sort((p, q) => (p.x.a ?? 99) - (q.x.a ?? 99)); return `<li><b>${dLong(d)}</b><span>${xs.map(({ b, x }) => `${x.a == null ? '' : when(x, longest(b.det)) + ', '}${esc(E.subjectName(b.s, c))}${b.type === 'oral' ? ' oral' : b.type === 'task' ? ' task' : ''}, ${group(x)}`).join('<br>') || `<span class="mute">${i.open ? 'Free' : esc(i.why)}</span>`}</span></li>`; }).join('')}</ul><p class="act-row">${close()}</p>`);
}

/* To Engage: everyone over a limit, across all subjects, by name */
const overList = () => E.breaches(W, X.sets, X.all).map(b => ({ ...b, n: b.set.n, term: b.term || E.place(W, b.date)?.term }));
const byRef = (a, b) => a.cls.localeCompare(b.cls) || a.id - b.id;
function engage() {
  const row = (b, x) => ({ ...x, what: b.kind === 'day' ? `${b.tags.length} on ${dLong(b.date)}` : `${b.tags.length} in Term ${b.term} Week ${b.week}`, tags: b.tags.map(t => tagName(t, b.set.c, b.set.s)) });
  return [...overList().filter(b => X.bare.includes(b.set.c)).map(b => row(b, { cls: `Sec ${b.set.c} TG ${b.set.tg}`, id: '', name: 'A common combination' })), ...E.breaches(W, X.people.map(x => ({ ...x, n: 1 })), X.all).map(b => row(b, { cls: b.set.cls, id: b.set.id, student: b.set.student, name: h.db.nameOf(b.set.student) }))].sort(byRef);
}
function pageEngage() {
  const list = engage();
  return `<p class="sub">Everyone over ${W.S.capDay} in a day or ${W.S.capWeek} in a week, across all subjects, so that a family hears once and not from each department.</p>${notice()}${list.length ? `<p class="act-row">${btn('engagecsv', 'Save as a List')}</p><div class="scroll"><table class="stack"><thead><tr><th>Student</th><th>Class</th><th>What they sit</th><th>Over</th></tr></thead><tbody>${list.slice(0, 300).map(x => `<tr><td>${x.student ? `<a href="${h.to('student', x.student)}">${esc(x.name)}</a>` : esc(x.name)}</td><td>${esc(x.cls)}${x.id ? `, ${esc(x.id)}` : ''}</td><td>${esc(x.tags.join(', '))}</td><td>${esc(x.what)}</td></tr>`).join('')}</tbody></table></div>` : `<p class="lead">No one is over a limit${X.bare.length === 5 ? ', going by common subject combinations' : ''}.</p>`}`;
}

/* Share: only confirmed bookings go out */
const agreed = () => X.bookings.filter(b => b.term === ui.term && !b.draft);
const sheet = pick => [...agreed(), ...X.all.filter(b => b.fixed && E.place(W, b.sittings[0].date)?.term === ui.term)].flatMap(b => b.sittings.filter(x => pick(b, x)).map(x => ({ b, x }))).sort((p, q) => (p.x.date + String(p.x.a ?? 99).padStart(2, '0')).localeCompare(q.x.date + String(q.x.a ?? 99).padStart(2, '0')));
const lineOf = ({ b, x }, lv) => { const p = b.det?.[lv] || {}; return { d: x.end ? `${dLong(x.date)} to ${dLong(x.end)}` : dLong(x.date), t: x.a == null ? '' : when(x, +p.dur || longest(b.det)), s: E.subjectName(b.s, b.c, lv) + (b.type === 'oral' ? ' oral' : b.type === 'task' ? ` task${b.title ? ': ' + b.title : ''}` : ''), x: [p.topics, p.dur && p.dur + ' minutes', p.marks && p.marks + ' marks', b.det?.weight && b.det.weight + '% weight'].filter(Boolean).join(', ') }; };
const card = (title, sub, rows, lvOf) => `<article class="sheet"><header><h3>${esc(title)}</h3><p>${esc(sub)}</p></header><table><tbody>${rows.map(r => { const l = lineOf(r, lvOf(r.b.s)); return `<tr><th>${l.d}</th><td>${l.t}</td><td><b>${esc(l.s)}</b>${l.x ? `<br>${esc(l.x)}` : ''}</td></tr>`; }).join('') || '<tr><td>Nothing booked yet.</td></tr>'}</tbody></table><footer>During the usual lesson, unless your teacher says otherwise. Correct on ${dShort(h.today)}; dates may still change.</footer></article>`;
const mineOf = st => sheet((b, x) => b.type !== 'task' ? E.readsSitting(st, b, x) : b.c === st.c && b.s in st.s), groupRows = () => { const { c, tg, lv } = ui.share; return sheet((b, x) => b.c === c && (!x.tg || x.tg === tg) && (!x.lv || x.lv.includes(lv)) && (E.SUBJECTS[b.s].lv || E.LEVELS).includes(lv)); };
const setTitle = () => ui.term === 3 && W.S.noWA3.includes(ui.share.c) ? 'Term 3 Assessments' : `Weighted Assessment ${ui.term}`, groupCard = () => card(setTitle(), `Sec ${ui.share.c} TG ${ui.share.tg}, ${ui.share.lv}`, groupRows(), () => ui.share.lv), cohort = () => X.people.filter(x => x.c === ui.share.c).sort(byRef);
function pageShare() {
  const { c, tg, lv } = ui.share, tgs = E.groupsOf(W, c, 'EL'), lvs = levelsFor('EL', c), { run } = role(), drafts = X.bookings.filter(b => b.term === ui.term && b.c === c && b.draft).length; if (!tgs.includes(tg)) ui.share.tg = tgs[0] ?? 'A'; if (!lvs.includes(lv)) ui.share.lv = lvs.at(-1);
  const none = groupRows().length ? '' : 'disabled', n = run ? cohort().length : 0;
  return `<div class="act-row apart"><p class="sub">Cards and files for students, parents and teachers. Only confirmed bookings go out.</p>${terms()}</div><div class="act-row">${seg('share.c', c, E.COHORTS.map(x => [x, 'Sec ' + x]))}${tgs.length > 1 ? seg('share.tg', ui.share.tg, tgs.map(x => [x, 'TG ' + x])) : ''}${lvs.length > 1 ? seg('share.lv', ui.share.lv, lvs.map(x => [x, x])) : ''}</div>${drafts ? note(`${plural(drafts, 'draft')} for Sec ${c} ${drafts === 1 ? 'is' : 'are'} not shown here until confirmed on the plan.`) : ''}
  <div class="cols even"><div>${groupCard()}</div><div><section><h2>For a Group</h2><p class="mute">One card for everyone in this group at this level.</p><p class="act-row">${btn('printgroup', 'Print or Save as PDF', none, 'main-btn')}${btn('ics', 'Calendar File', none)}${btn('copy', 'Copy a Message for Parents', none)}</p></section>
  ${run ? `<section><h2>For Each Student</h2>${n ? `<p class="mute">${plural(n, 'student')} in Sec ${c}, each with only their own subjects.</p><p class="act-row">${btn('printall', 'Print Every Card')}${btn('merge', 'Mail Merge File')}</p><p class="mute">The mail merge file names students. Keep it in the school's own space.</p>` : `<p class="mute">Load the subject combinations for Sec ${c} first.</p>`}</section>` : ''}</div></div>`;
}
const message = () => `${setTitle()}, Sec ${ui.share.c} TG ${ui.share.tg} (${ui.share.lv})\n\nDear parents, here are our students' assessments this term.\n\n${groupRows().map(r => { const l = lineOf(r, ui.share.lv); return `${l.d}${l.t ? ', ' + l.t : ''}: ${l.s}${l.x ? ' (' + l.x + ')' : ''}`; }).join('\n')}\n\nThe list covers every subject offered to the group; your child sits only the subjects they read. We will write again if a date changes.`;
function ics() {
  const { tg, lv } = ui.share, z = (d, m) => new Date(Date.parse(d + 'T00:00:00+08:00') + m * 6e4).toISOString().replace(/[-:]|\.\d+/g, ''), t = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Beatty Secondary School//Admin One-Stop//EN', ...groupRows().flatMap(({ b, x }) => { const l = lineOf({ b, x }, lv), dur = +b.det?.[lv]?.dur || longest(b.det); return ['BEGIN:VEVENT', `UID:${t(b.id)}.${tg}${lv}@adminonestop`, `DTSTAMP:${z(h.today, 0)}`, ...(x.a == null ? [`DTSTART;VALUE=DATE:${x.date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${E.addDays(x.end || x.date, 1).replaceAll('-', '')}`] : [`DTSTART:${z(x.date, W.start(x.a))}`, `DTEND:${z(x.date, dur ? Math.min(W.end(x.b), W.start(x.a) + dur) : W.end(x.b))}`]), `SUMMARY:${t(l.s + (b.type === 'written' ? ' WA' + b.term : ''))}`, ...(l.x ? [`DESCRIPTION:${t(l.x)}`] : []), 'END:VEVENT']; }), 'END:VCALENDAR', ''].join('\r\n');
}
/* A cell that opens with = + - or @ would run as a formula in Excel, so it is given a quote first */
const toCSV = rows => '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`).join(',')).join('\r\n');
const put = (file, body, type = 'text/plain') => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); };
const printCards = html => { const p = document.createElement('div'); p.className = 'aos aos-print'; p.innerHTML = html; document.body.append(p); document.body.classList.add('printing'); addEventListener('afterprint', () => { p.remove(); document.body.classList.remove('printing'); }, { once: true }); print(); };

/* Rules */
const FX = { ph: 'Public holiday', holiday: 'No school', hbl: 'HBL, closed', closed: 'Closed', avoid: 'Avoid if possible', oral: 'Oral, counts', swap: 'Timetable swap', info: 'No effect' };
function pageRules() {
  const S = W.S, n = (k, v, l) => `<label class="f">${l}<input type="number" min="0" data-ex-set="${k}" value="${v}"></label>`, dated = W.cal.events.filter(e => { const t = E.place(W, e.d)?.term || E.place(W, e.e || e.d)?.term; return t && t < 4; }), swaps = dated.filter(e => (S.effects[e.id] || e.fx) === 'swap');
  return `<p class="sub">These apply to the whole plan, for everyone.</p><div class="cols even"><div><section><h2>Most for Each Student</h2><div class="act-row end">${n('capDay', S.capDay, 'In a day')}${n('capWeek', S.capWeek, 'In a week')}${n('ceilDay', S.ceilDay, 'Never more in a day')}${n('ceilWeek', S.ceilWeek, 'Never more in a week')}</div></section>
  <section><h2>Students Over Before a Booking Is Refused</h2><p class="mute">At or below this number, the booking goes through with a flag.</p><div class="act-row end">${E.COHORTS.map(c => n('limit.' + c, S.limit[c], 'Sec ' + c)).join('')}</div></section><section><h2>Paper Length Until One Is Keyed In</h2><div class="act-row end">${n('duration', S.duration, 'Minutes')}</div></section></div>
  <div><section><h2>Weeks Open for Weighted Assessments</h2>${[1, 2, 3].map(t => `<div class="act-row end">${n(`windows.${t}.0`, S.windows[t][0], `Term ${t}, from`)}${n(`windows.${t}.1`, S.windows[t][1], 'to week')}</div>`).join('')}</section><section><h2>Next to a Public Holiday</h2><label class="f">Closed on<select data-ex-set="beside"><option value="school">the school day before and after</option><option value="calendar"${S.beside === 'calendar' ? ' selected' : ''}>the calendar day before and after</option></select></label></section></div></div>
  ${swaps.length ? `<section class="gap-s"><h2>Timetable Swaps</h2><p class="mute">Which day each one follows comes from Calendar. Change it here only if that is wrong.</p><div class="act-row end">${swaps.map(e => `<label class="f">${dLong(e.d)} follows<select data-ex-set="swap.${e.d}"><option value="">Not said yet</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<option value="${i}"${S.swaps[e.d] === i ? ' selected' : ''}>${i < 5 ? 'Odd' : 'Even'} ${E.DAYS[i % 5]}</option>`).join('')}</select></label>`).join('')}</div></section>` : ''}
  <section class="gap-s"><h2>What Each School Date Does</h2><p class="mute">The dates come from Calendar. This changes only their effect on assessments.</p><ul class="list fx">${dated.map(e => `<li><label><span><b>${dLong(e.d)}${e.e ? ' to ' + dLong(e.e) : ''}</b><br>${esc(e.t)}${e.lv ? ` <span class="mute">Sec ${e.lv.join(', ')}</span>` : ''}</span><select data-ex-set="effect.${esc(e.id)}">${Object.entries(FX).filter(([k]) => k !== 'oral' || e.fx === 'oral').map(([k, l]) => `<option value="${k}"${k === (S.effects[e.id] || e.fx) ? ' selected' : ''}>${l}</option>`).join('')}</select></label></li>`).join('')}</ul></section>`;
}

/* Saving. The tables are read again first, so a slot someone else took a moment ago is not taken twice */
const MINE = ['assessments', 'assessment_sittings', 'assessment_papers', 'settings'], stampNow = () => h.stamp;
async function reload() { await h.read(MINE); seen.get(h.db).x = undefined; ready(h); }
async function keep(list, said, back) {
  const was = list.map(b => copy([...X.bookings, ...X.asked].find(x => x.id === b.id) ?? { ...b, state: 'cancelled' }));
  try { await h.write(list.flatMap(b => rowsOf(b, W.tt.times))); } catch (e) { if (!e.say) console.error(e); await reload().catch(() => {}); h.draw(true); return toast(e.say ?? 'This could not be saved. Nothing was changed.'); }
  seen.get(h.db).x = undefined; h.dialog.close(); undo = back ? null : () => keep(was, 'Undone', true); if (!h.draw(true)) ready(h); toast(said, !back);
}
function toast(t, can) { const el = h.toast; el.innerHTML = `${esc(t)}${can ? '<button type="button" data-ex="undo">Undo</button>' : ''}`; clearTimeout(timer); timer = setTimeout(() => { el.textContent = ''; undo = null; }, can ? 12000 : 5000); }
const newId = () => 'A' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
async function commit(cand, extra = {}, said) {
  if (!may(cand.s)) return toast('Only the IP Head of this subject or an exam admin can book it.');
  await reload(); const twin = booked(cand);
  if (twin && !twin.draft) return dialog(`<h2>Already booked</h2><p>${esc(name(twin))} is booked for ${dLong(twin.sittings[0].date)}. Move that booking instead of adding another.</p><p class="act-row">${btn('edit', 'Move or Edit It', `data-id="${twin.id}"`, 'main-btn')}${close()}</p>`);
  if (cand.type !== 'task' && !extra.ex) { const j = judge(cand); if (j.verdict === 'blocked') { h.draw(); return whyBlocked(cand, j); } }
  const old = find(cand.id), moved = old && JSON.stringify(old.sittings.map(x => [x.date, x.a])) !== JSON.stringify(cand.sittings.map(x => [x.date, x.a]));
  const b = { ...old, ...cand, id: extra.id || old?.id || twin?.id || newId(), det: copy(extra.det ?? ui.det), state: 'booked', by: extra.by || who, at: stampNow(), reason: '', reply: '', ...(extra.ex ? { ex: extra.ex } : moved ? { ex: '' } : {}) }; delete b.draft;
  Object.assign(ui, { edit: null, det: {}, dates: {}, title: '', force: null, term: b.term }); fresh(); h.open(role().mine.length && !role().run ? 'mine' : 'plan', true);
  await keep([b], said || `${!old ? 'Booked' : moved ? 'Moved' : 'Saved'}: Sec ${b.c} ${E.SUBJECTS[b.s].k}, ${[...new Set(b.sittings.map(x => dLong(x.date)))].join(' and ')}`);
}
const change = (b, more, said) => keep([{ ...copy(b), at: stampNow(), ...more }], said), reason = () => { const r = h.dialog.querySelector('[data-reason]'); if (r && !r.value.trim()) { r.focus(); toast('Please give a reason'); return null; } return r?.value.trim() ?? ''; };
const draftsOf = c => X.bookings.filter(b => b.draft && b.c === +c && b.term === ui.term), agree = b => ({ ...copy(b), draft: undefined, state: 'booked', by: b.by || who, at: stampNow() }), setPath = (o, path, v) => { const k = path.split('.'); let x = o; k.slice(0, -1).forEach(p => x = x[p]); x[k.at(-1)] = v; };
const ACT = {
  undo: () => { const f = undo; undo = null; f?.(); }, close: () => h.dialog.close(),
  pick: d => { const v = /c$|term/.test(d.k) ? +d.v : d.v; setPath(ui, d.k, v); if (d.k === 'c' || (d.k === 'term' && h.part === 'book')) { setSubject(); ui.dates = {}; } h.draw(); },
  go: d => { h.dialog.close(); Object.assign(ui, { c: +d.c, s: d.s, term: +d.t || ui.term, type: 'written', part: '', edit: null, det: {} }); setSubject(); h.open('book'); },
  left: d => { const c = +d.c, l = missing(c, ui.term); dialog(`<h2>Sec ${c}, not booked for Term ${ui.term}</h2><div class="act-row">${l.map(s => may(s) ? btn('go', esc(E.subjectName(s, c)), `data-c="${c}" data-s="${s}"`) : `<span class="chip">${esc(E.subjectName(s, c))}</span>`).join('')}</div><p class="act-row">${close()}</p>`); },
  open: d => detail(find(d.id)), week: d => weekView(+d.c, +d.w), wk: d => { ui.week = +d.w; fresh(); h.draw(); }, closest: () => { fresh(); h.draw(); }, why: () => whyBlocked(now.cand, now.j),
  slot: d => { ui.picked = true; ui.lost = ''; ui.sel = { ...ui.sel, [d.r]: { date: d.d, a: +d.a, b: +d.b } }; h.draw(); const r = now.o.rows.find(r => r.key === d.r), j = judge({ ...now.cand, sittings: [{ tg: r.tg, lv: r.lv, date: d.d, a: +d.a, b: +d.b }] }); if (j.verdict === 'blocked') whyBlocked(now.cand, now.j || j); },
  alt: d => { const a = block.alts[d.i], o = now.opts.find(x => x.week === a.week); ui.week = a.week; ui.picked = true; ui.lost = ''; ui.sel = Object.fromEntries(a.b.sittings.map((x, i) => [o.rows[i].key, x])); h.dialog.close(); h.draw(); },
  book: () => {
    const { cand, j } = now; if (!j || j.verdict === 'clear') return commit(cand); const names = role().run ? X.people.filter(st => cand.sittings.some(x => E.readsSitting(st, cand, x)) && E.judge(W, [{ ...st, n: 1 }], X.all, cand).verdict !== 'clear') : [];
    dialog(`<h2>${plural(j.over || j.exempt, 'student')} to engage</h2><p>${j.over ? `They would sit more than ${W.S.capDay} assessments in a day or ${W.S.capWeek} in a week, because of ${esc(and(j.clash.slice(0, 4).map(x => tagName(x.t, cand.c))))}. Sec ${cand.c} allows up to ${j.limit}, so you may book; these students, and their parents, need a word.` : 'They would sit an oral and two written papers on one day. This is a last resort, so please say why.'}</p>${names.length ? `<ul>${names.sort(byRef).map(s => `<li>${esc(h.db.nameOf(s.student))}, ${esc(s.cls)}</li>`).join('')}</ul>` : '<p>The exam admin sees who they are, and arranges one message to each family.</p>'}${j.exempt ? '<textarea data-reason aria-label="Reason" placeholder="Why no other day will do"></textarea>' : ''}<p class="act-row">${btn('bookflag', 'Book, and Engage Them', '', 'main-btn')}${close('Choose Another Slot')}</p>`, 'flagged');
  },
  bookflag: () => { const r = reason(); if (r !== null) commit(now.cand, r ? { ex: r } : {}); }, exception: () => { const r = reason(); if (r) commit(block.cand, { ex: r }); },
  ask: async () => { const r = reason(); if (!r) return; await keep([{ ...copy(block.cand), id: newId(), det: copy(ui.det), state: 'asked', reason: r, reply: '', by: who, at: stampNow() }], 'Sent to the exam admin'); h.open('mine'); },
  request: d => { const r = X.asked.find(x => x.id === d.id), j = judge(r), twin = booked({ ...r, type: r.type }); dialog(`<h2>${esc(name(r))}</h2>${sitList(r.sittings, longest(r.det))}<p>${j.typical ? '' : `${plural(j.over, 'student')} would go over; up to ${j.limit} are allowed. `}Asked by ${esc(person(r.by) || 'an IP Head')}: ${esc(r.reason)}</p>${j.ceiling ? `<p>With what has been booked since, some students would pass ${W.S.ceilDay} in a day or ${W.S.ceilWeek} in a week, so this can no longer be allowed.</p>` : ''}${twin ? '<p>If allowed, this takes the place of the booking there now.</p>' : ''}<label class="f">A word to the IP Head, if you turn it down<textarea data-note></textarea></label><p class="act-row">${j.ceiling ? '' : btn('allow', 'Allow It', `data-id="${r.id}"`, 'main-btn')}${btn('decline', 'Turn It Down', `data-id="${r.id}"`)}${close()}</p>`); },
  allow: async d => { await reload(); const r = X.asked.find(x => x.id === d.id); if (!r || judge(r).ceiling) return toast('This can no longer be allowed.'); const twin = booked(r); await keep([{ ...copy(r), state: 'booked', ex: r.reason, at: stampNow() }, ...(twin ? [{ ...copy(twin), state: 'cancelled', at: stampNow() }] : [])], 'Allowed, and booked'); },
  decline: d => change(X.asked.find(x => x.id === d.id), { state: 'declined', reply: h.dialog.querySelector('[data-note]')?.value.trim() ?? '' }, 'Turned down'), drop: d => change(X.asked.find(x => x.id === d.id), { state: 'cancelled' }, 'Dismissed'),
  edit: d => { const b = find(d.id); Object.assign(ui, { picked: true, lost: '', c: b.c, s: b.s, part: b.part || '', type: b.type, term: b.term, edit: b.id, det: copy(b.det || {}), title: b.title || '', week: E.place(W, b.sittings[0].date)?.week, sel: Object.fromEntries(b.sittings.map(x => [(x.tg || '') + (x.lv ? x.lv.join('') : ''), x])), dates: b.type === 'task' ? { start: b.sittings[0].date, end: b.sittings[0].end } : Object.fromEntries(b.sittings.map(x => [x.tg, x.date])) }); h.dialog.close(); h.open('book'); },
  stopedit: () => { Object.assign(ui, { edit: null, det: {} }); fresh(); h.open(''); },
  cancel: d => { const b = find(d.id); dialog(`<h2>Cancel ${esc(name(b))}?</h2><p>${b.sittings.map(x => `${group(x)}: ${dLong(x.date)}`).join('; ')}. The slot opens up for others. You can undo this straight after.</p><p class="act-row">${btn('cancelyes', 'Cancel the Booking', `data-id="${b.id}"`, 'main-btn')}${close('Keep It')}</p>`, 'blocked'); },
  cancelyes: d => { const b = find(d.id); if (ui.edit === b.id) ui.edit = null; change(b, { state: 'cancelled' }, `Cancelled: Sec ${b.c} ${E.SUBJECTS[b.s].k}`); }, agree: d => keep([agree(find(d.id))], 'Confirmed'),
  draft: d => { toast('Working out a plan'); setTimeout(() => { const own = leads(h.db), r = E.draft(W, X.sets, X.all, +d.c, ui.term); if (!r.made.length) return toast('No slot was found'); keep(r.made.map((b, i) => ({ ...b, id: newId() + i, state: 'draft', det: {}, by: own.get(b.s) ?? '', at: stampNow() })), r.missed.length ? `No slot found for ${and(r.missed.map(s => E.subjectName(s, +d.c)))}` : `${plural(r.made.length, 'draft')} placed for Sec ${d.c}`); }, 40); },
  confirm: d => { const l = draftsOf(d.c); keep(l.map(agree), `${plural(l.length, 'draft')} confirmed`); }, undraft: d => { const l = draftsOf(d.c); keep(l.map(b => ({ ...copy(b), state: 'cancelled' })), `${plural(l.length, 'draft')} cleared`); },
  engagecsv: () => put('Students to engage.csv', toCSV([['Class', 'Index', 'Student', 'Over', 'What they sit'], ...engage().map(x => [x.cls, x.id, x.name, x.what, x.tags.join(', ')])]), 'text/csv'), printgroup: () => printCards(groupCard()), printall: () => printCards(cohort().map(st => card(setTitle(), `${h.db.nameOf(st.student)}, ${st.cls}, index ${st.id}`, mineOf(st), s => st.s[s])).join('')),
  merge: () => { const list = cohort().map(st => ({ st, l: mineOf(st).map(r => { const l = lineOf(r, st.s[r.b.s]); return `${l.d}${l.t ? ', ' + l.t : ''}: ${l.s}${st.s[r.b.s] ? ' ' + st.s[r.b.s] : ''}${l.x ? ' (' + l.x + ')' : ''}`; }) })); put(`Mail merge Sec ${ui.share.c} Term ${ui.term}.csv`, toCSV([['Class', 'Index', 'Name', 'Message'], ...list.map(({ st, l }) => [st.cls, st.id, h.db.nameOf(st.student), `${setTitle()}\n${l.join('\n')}`])]), 'text/csv'); },
  ics: () => put(`Sec ${ui.share.c} TG ${ui.share.tg} ${ui.share.lv} Term ${ui.term}.ics`, ics(), 'text/calendar'), copy: () => navigator.clipboard.writeText(message()).then(() => toast('Copied, ready to paste'), () => dialog(`<h2>Message for Parents</h2><textarea class="tall">${esc(message())}</textarea><p class="act-row">${close()}</p>`)),
};

/* What the app calls */
export const tabs = app => { ready(app); return parts(); };
export function view(app, part) { ready(app); const all = parts().map(x => x[0]), on = all.includes(part) ? part : all[0]; h.part = on; return [on, `<div class="ex">${{ mine: pageMine, plan: pagePlan, book: pageBook, engage: pageEngage, share: pageShare, rules: pageRules }[on]()}</div>`]; }
export const click = (el, app) => { ready(app); if (!el.disabled) return ACT[el.dataset.ex]?.(el.dataset); };
export const input = (el, app) => { ready(app); const d = el.dataset, v = el.value; if (d.exDet) { const [l, k] = d.exDet.split('.'); if (k) (ui.det[l] ||= {})[k] = v; else ui.det[l] = v; } if ('exTitle' in d) ui.title = v; };
export async function changed(el, app) {
  ready(app); const d = el.dataset, v = el.value;
  if (d.exUi) { ui[d.exUi] = v; if (d.exUi === 's' || d.exUi === 'type') { if (d.exUi === 's') { ui.det = {}; ui.part = ''; } setSubject(); } fresh(); h.draw(); }
  else if (d.exDet?.endsWith('.dur')) h.draw(); else if (d.exDate) { ui.dates[d.exDate] = v; h.draw(); }
  else if (d.exSet && role().run) { try { await h.write([{ table: 'settings', put: [{ key: `exam.${d.exSet}`, value: /^(beside|effect|swap)/.test(d.exSet) ? v : String(Math.max(0, +v || 0)), set_by: who, set_at: stampNow() }] }]); } catch (e) { h.draw(); return toast(e.say ?? 'This could not be saved.'); } seen.get(h.db).x = undefined; h.draw(); toast('Saved'); }
}
/** One line for the tile and for My Day: what waits for this person. */
export function waiting(app) {
  ready(app); const r = role(), t = ui.term, ask = X.asked.filter(x => x.state === 'asked').length; if (r.run && ask) return `${plural(ask, 'exception')} to decide`;
  const drafts = X.bookings.filter(b => b.draft && (r.run || r.mine.includes(b.s))).length, left = r.run || r.mine.length ? E.COHORTS.filter(c => t < 3 || !W.S.noWA3.includes(c)).reduce((n, c) => n + missing(c, t).filter(s => r.run || r.mine.includes(s)).length, 0) : 0;
  return left ? `WA${t}: ${left} to book` : drafts ? `${plural(drafts, 'draft')} to confirm` : (() => { const n = papers(h.db.T).find(p => p.start_date >= h.today); return n ? `Next: ${n.title}, ${dLong(n.start_date)}` : ''; })();
}
