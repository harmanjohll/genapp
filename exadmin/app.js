import * as E from './engine.js';
import * as X from './sheet.js';

const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const KEY = 'exadmin.plan', ME = 'exadmin.me';
const load = (k, d) => { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch { return d; } };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

/* The plan is shared and holds no names. Me is this person on this device. The student list lives in memory only, until the page closes. */
const BLANK = { v: 1, settings: {}, settingsAt: 0, bookings: [], gone: {}, requests: [], log: [], sets: null, setsAt: 0, setsFrom: '' };
let plan = load(KEY, BLANK), me = load(ME, { role: null, name: '', subs: [], got: 0, unsent: 0 }), roster = null, undo = null, W, tt, cal, sets, all, bare;
const ui = { term: 1, c: 1, s: 'EL', part: '', type: 'written', week: null, sel: {}, picked: false, lost: '', force: null, det: {}, edit: null, dates: {}, title: '', share: { c: 1, tg: 'A', lv: 'G3' }, file: null };

function refresh() { W = E.world(tt, cal, plan.settings); const has = new Set((plan.sets || []).map(x => x.c)); sets = [...(plan.sets || []), ...E.typicalSets(W).filter(x => !has.has(x.c))]; bare = E.COHORTS.filter(c => !has.has(c)); all = [...E.fixedOrals(W), ...plan.bookings]; }
const saveMe = () => { try { localStorage.setItem(ME, JSON.stringify(me)); } catch { /* the page still works, for this visit */ } };
const isHead = () => me.role === 'head';
const mineSub = s => !isHead() || me.subs.includes(s);
function save(line, mine = true) {
  if (line && mine) { me.unsent = (me.unsent || 0) + 1; saveMe(); }
  if (line) plan.log = [{ at: Date.now(), by: me.name || (me.role === 'admin' ? 'Exam admin' : 'IP Head'), t: line }, ...plan.log].slice(0, 400);
  try { localStorage.setItem(KEY, JSON.stringify(plan)); } catch { toast('This device could not save the plan. Save the plan file in Settings.'); }
  refresh();
}
addEventListener('storage', e => { if (e.key === KEY) { plan = load(KEY, BLANK); refresh(); render(); toast('The plan changed in another tab'); } });
let tm;
function toast(t, undoable) { $('#toast').innerHTML = `${esc(t)}${undoable ? '<button data-act="undo">Undo</button>' : ''}`; if (!undoable) undo = null; clearTimeout(tm); tm = setTimeout(() => { $('#toast').textContent = ''; undo = null; }, undoable ? 12000 : 4500); }
/** Change bookings, and keep what is needed to put exactly those bookings back. */
function change(line, said, fn) {
  const snap = () => new Map(plan.bookings.map(b => [b.id, JSON.stringify(b)])), was = snap(); fn(); const now = snap(), ids = [...new Set([...was.keys(), ...now.keys()])].filter(i => was.get(i) !== now.get(i));
  save(line); $('#dlg').close(); render();
  undo = () => { const at = Date.now(); for (const i of ids) { plan.bookings = plan.bookings.filter(b => b.id !== i); if (was.has(i)) { delete plan.gone[i]; plan.bookings.push({ ...JSON.parse(was.get(i)), at }); } else plan.gone[i] = at; } save(`Undid: ${line}`); render(); toast('Undone'); };
  toast(said, true);
}

/* words */
const dShort = d => new Date(d + 'T00:00Z').toLocaleDateString('en-SG', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const dLong = d => `${E.DAYS[E.dow(d)] || (E.dow(d) === 5 ? 'Sat' : 'Sun')} ${dShort(d)}`;
const tagName = (t, c, lv) => { const [s, o] = t.split(' '); return E.subjectName(s, c, lv?.[s]) + (o ? ' oral' : ''); };
const waName = (term, type) => type === 'oral' ? 'Oral examination' : type === 'task' ? 'Performance task' : 'WA' + term;
const longest = det => Math.max(0, ...Object.values(det || {}).map(x => +x.dur || 0));
const when = (x, dur) => x.a == null ? '' : `${E.clock(W.start(x.a))} to ${E.clock(dur ? Math.min(W.end(x.b), W.start(x.a) + dur) : W.end(x.b))}`;
const who = x => (x.tg ? 'TG ' + x.tg : 'Both TGs') + (x.lv ? ', ' + x.lv.join(' and ') : '');
const gapText = g => g.days ? plural(g.days, 'day') + ' apart' : g.mins ? 'Same day' : 'Same time';
const levelsFor = (s, c) => (E.SUBJECTS[s].lv || E.LEVELS).filter(l => c !== 5 || l === 'G3');
const verdictOf = b => b.type === 'task' ? 'clear' : E.judge(W, sets, all, b).verdict;
const seg = (key, val, opts) => `<div class="seg" role="group">${opts.map(([v, t, off]) => `<button data-act="pick" data-k="${key}" data-v="${v}" aria-pressed="${String(v) === String(val)}" ${off ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
const stamp = t => new Date(t).toLocaleString('en-SG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const fileBtn = (text, cls = 'plain') => `<label class="btn ${cls} file">${text}<input type="file" accept=".json" data-file="plan"></label>`;
const title = b => `Sec ${b.c} ${E.subjectName(b.s, b.c)}, ${waName(b.term, b.type)}`;
const terms = () => [1, 2, 3].map(t => [t, 'Term ' + t]);

/* ---------- Who is here ---------- */
const pageWho = () => `<div class="who2"><h1>Who is using this?</h1><p class="lead">This sets what you see. You can change it at the top at any time.</p>
  <div class="two"><button class="pickrole" data-act="iam" data-r="admin"><b>Exam admin</b><span>See every cohort, load the student list, draft a term, and send out the dates.</span></button>
  <button class="pickrole" data-act="iam" data-r="head"><b>IP Head</b><span>Book the assessments for your own subjects, and see clashes as you choose.</span></button></div></div>`;

/* ---------- My subjects, for an IP Head ---------- */
function pageMine() {
  if (!me.subs.length || !me.name.trim() || ui.setup) return setup();
  const S = W.S, asks = plan.requests.filter(r => (me.subs.includes(r.booking.s)) && !(me.seen || []).includes(r.id)), two = E.twice(plan.bookings).filter(([a]) => me.subs.includes(a.s));
  return `<div class="row apart"><h1>My subjects</h1><button class="link" data-act="setup">Change my name or subjects</button></div>
  <p class="lead">No student sits more than ${S.capDay} assessments in a day or ${S.capWeek} in a week. The app checks this as you choose.</p>
  <section class="note"><p>${me.got ? `Everyone's bookings as of <b>${stamp(me.got)}</b>.` : `<b>Start here:</b> add the plan file the exam admin sent you. Until then, you cannot see what others have booked.`}</p>${fileBtn(me.got ? 'Add a newer plan file' : 'Add the plan file', me.got ? 'small plain' : 'small')}</section>
  ${me.unsent ? `<section class="note"><p><b>${plural(me.unsent, 'change')} on this device only.</b> Send your file to the exam admin, so that others can see ${me.unsent === 1 ? 'it' : 'them'}.</p><button class="btn small" data-act="export">Save my file to send</button></section>` : ''}
  ${two.length ? twiceNote(two) : ''}
  ${asks.map(r => `<section class="note ${r.state === 'declined' ? 'bad' : ''}"><p><b>${esc(title(r.booking))}:</b> ${r.state === 'open' ? 'your request for an exception is waiting for the exam admin.' : r.state === 'allowed' ? 'your exception was allowed, and it is booked.' : `your request was turned down.${r.note ? ` ${esc(r.note)}` : ''}`}</p>${r.state === 'declined' ? `<button class="btn small" data-act="go" data-c="${r.booking.c}" data-s="${r.booking.s}" data-t="${r.booking.term}">Choose another slot</button>` : ''}${r.state === 'open' ? '' : `<button class="link" data-act="seen" data-id="${r.id}">Dismiss</button>`}</section>`).join('')}
  ${me.subs.map(s => { const cs = E.COHORTS.filter(c => E.subjectsOf(W, c).includes(s)), other = plan.bookings.filter(b => b.s === s && b.type !== 'written');
    return `<section class="gap"><h2>${esc(E.SUBJECTS[s].n)}</h2>${cs.length ? `<table class="mine stack"><thead><tr><th class="who">Cohort</th>${[1, 2, 3].map(t => `<th>Term ${t}</th>`).join('')}</tr></thead><tbody>${cs.map(c => `<tr><th class="who">Sec ${c}</th>${[1, 2, 3].map(t => `<td data-w="Term ${t}">${mineCell(s, c, t)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="mute">Not on this timetable.</p>'}
    ${other.length ? `<div class="chips" style="margin-top:12px">${other.map(b => `<button class="chip" data-act="open" data-id="${b.id}">Sec ${b.c} ${b.type === 'oral' ? 'oral' : 'task'}, ${dLong(b.sittings[0].date)}</button>`).join('')}</div>` : ''}</section>`; }).join('')}
  <p class="mute" style="margin-top:20px">For an oral or a performance task, open <a href="#book">Book</a> and change the kind. Term 3 uses the Semester 1 timetable for now, so those slots may move.</p>`;
}
function setup() {
  return `<h1>Set up, once</h1><p class="lead">Kept on this device.</p>
  <section><label class="f">Your name<input type="text" data-me="name" value="${esc(me.name)}" autocomplete="name" style="max-width:340px"></label></section>
  <section class="gap"><h2>Your subjects</h2><div class="ticks">${Object.entries(E.SUBJECTS).map(([k, x]) => `<label><input type="checkbox" data-sub="${k}" ${me.subs.includes(k) ? 'checked' : ''}>${esc(x.n)}</label>`).join('')}</div></section>
  <div class="row gap"><button class="btn" data-act="setupdone">Show my subjects</button></div>`;
}
function mineCell(s, c, t) {
  if (t === 3 && W.S.noWA3.includes(c)) return '<span class="mute">Prelim instead</span>';
  const bs = plan.bookings.filter(b => b.type === 'written' && b.s === s && b.c === c && b.term === t), go = text => `<button class="link" data-act="go" data-c="${c}" data-s="${s}" data-t="${t}">${text}<span class="vh"> for Sec ${c} ${esc(E.SUBJECTS[s].n)}, Term ${t}</span></button>`;
  return bs.map(b => { const j = E.judge(W, sets, all, b), v = b.ex ? 'flagged' : j.verdict, say = b.draft ? 'A draft: confirm or change it' : b.ex ? 'Booked as an exception' : v === 'blocked' ? 'Over the limit, needs to move' : v === 'flagged' ? `${plural(j.over || j.exempt, 'student')} to engage` : '';
    return `<button class="mycell ${b.draft ? 'draft' : ''} ${v}" data-act="open" data-id="${b.id}"><b>Week ${E.place(W, b.sittings[0].date)?.week}${b.part ? ', ' + esc(b.part) : ''}</b>${b.sittings.map(x => `<span>${x.tg ? 'TG ' + x.tg : ''}${x.lv ? ' ' + x.lv.join(' ') : ''}: ${dLong(x.date)}, ${E.clock(W.start(x.a))}</span>`).join('')}${say ? `<em>${say}</em>` : ''}</button>`; }).join('') + (!bs.length ? go('Choose a slot') : bs.every(b => b.part) ? go('Add another paper') : '');
}
const twiceNote = two => `<section class="note bad"><p><b>Booked twice.</b> Keep one of each pair and cancel the other: ${two.flat().map(b => `<button class="link" data-act="open" data-id="${b.id}">Sec ${b.c} ${esc(E.subjectName(b.s, b.c))}, ${dLong(b.sittings[0].date)}</button>`).join(', ')}.</p></section>`;

/* ---------- Plan ---------- */
function pagePlan() {
  const t = ui.term, admin = !isHead(), weeks = E.weeksOf(W, t), mine = plan.bookings.filter(b => b.term === t), over = overList().filter(x => x.term === t), two = E.twice(plan.bookings);
  const open = plan.requests.filter(r => r.state === 'open');
  return `<div class="row apart"><h1>Assessment plan</h1><div class="row">${admin ? `${fileBtn('Add a plan file', 'small plain')}<button class="btn small plain" data-act="export">Save the plan file</button>` : ''}${seg('term', t, terms())}</div></div>
  <p class="lead">The number in a cell is the most any one student sits that week. The cap is ${W.S.capWeek}.</p>
  ${admin && open.length ? `<section class="note bad"><p><b>${plural(open.length, 'exception')} to decide.</b> ${open.map(r => `<button class="link" data-act="request" data-id="${r.id}">Sec ${r.booking.c} ${esc(E.subjectName(r.booking.s, r.booking.c))}</button>`).join(' ')}</p></section>` : ''}
  ${admin && two.length ? twiceNote(two) : ''}
  ${admin && over.length ? `<section class="note"><p><b>Some students go over a cap</b> in Term ${t}.</p><a class="btn small plain" href="#students">See who to engage</a></section>` : ''}
  <div class="scroll"><table class="board stack"><thead><tr><th class="who">Cohort</th>${weeks.map(w => { const d = E.weekDates(W, t, w); return `<th>Week ${w}<small>${dShort(d[0])}, ${w % 2 ? 'odd' : 'even'}</small></th>`; }).join('')}<th class="left">Not booked yet</th></tr></thead><tbody>
  ${E.COHORTS.map(c => {
    if (t === 3 && W.S.noWA3.includes(c)) return `<tr><th class="who">Sec ${c}</th><td colspan="${weeks.length + 1}" class="mute">Preliminary examination in place of a weighted assessment.</td></tr>`;
    const list = mine.filter(b => b.c === c), left = missing(c, t), drafts = list.filter(b => b.draft).length;
    return `<tr><th class="who">Sec ${c}</th>${weeks.map(w => {
      const dates = E.weekDates(W, t, w), shut = dates.every(d => !E.day(W, d, c).open), here = b => b.sittings.some(x => x.date <= dates[4] && (x.end || x.date) >= dates[0]);
      const chips = [...list, ...all.filter(b => b.fixed && b.c === c)].filter(here), n = E.heaviest(W, sets, all, c, t, w);
      return `<td class="${shut ? 'none' : ''}" data-w="Week ${w}">${chips.length ? `<button class="load ${n > W.S.capWeek ? 'over' : n === W.S.capWeek ? 'full' : ''}" data-act="week" data-c="${c}" data-w="${w}" aria-label="Sec ${c} Week ${w}, day by day: ${n} of ${W.S.capWeek}">${n} of ${W.S.capWeek}</button><div class="chips">${chips.map(chip).join('')}</div>` : shut ? '<span class="load">No open days</span>' : ''}</td>`;
    }).join('')}<td class="left" data-w="Not booked yet">${left.length ? `<button class="link" data-act="left" data-c="${c}">${left.length} to book<span class="vh"> for Sec ${c}</span></button>` : '<span class="mute">All booked</span>'}
    ${admin && (left.length || drafts) ? `<div class="row" style="gap:0 14px">${left.length ? `<button class="link" data-act="draft" data-c="${c}">Draft them</button>` : ''}${drafts ? `<button class="link" data-act="confirm" data-c="${c}">Confirm ${plural(drafts, 'draft')}</button><button class="link" data-act="undraft" data-c="${c}">Clear drafts</button>` : ''}</div>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div>
  <p class="key"><span><i></i>Booked</span><span><i style="border-style:dashed"></i>Draft, not agreed yet</span><span><i class="flagged"></i>Booked, with students to engage</span><span><i class="blocked"></i>Over the limit</span></p>
  ${t === 3 ? '<p class="mute">Term 3 uses the Semester 1 timetable until the Semester 2 one is loaded, so treat these bookings as provisional.</p>' : ''}`;
}
const missing = (c, t) => { const have = new Set(plan.bookings.filter(b => b.c === c && b.term === t && b.type === 'written').map(b => b.s)), mine = sets.filter(x => x.c === c); return E.subjectsOf(W, c).filter(s => !have.has(s) && mine.some(x => s in x.s)); };
const chip = b => b.fixed ? `<span class="chip" title="${esc(b.title)}">${E.SUBJECTS[b.s].k} oral</span>` : `<button class="chip ${b.draft ? 'draft' : ''} ${verdictOf(b)}" data-act="open" data-id="${b.id}">${E.SUBJECTS[b.s].k}${b.type === 'oral' ? ' oral' : b.type === 'task' ? ' task' : ''}</button>`;

/* ---------- Book ---------- */
const need = () => longest(ui.det) || W.S.duration;
const bookable = c => E.subjectsOf(W, c).filter(s => mineSub(s) || (ui.edit && s === ui.s));
const fresh = () => Object.assign(ui, { sel: {}, picked: false, lost: '' });
function setSubject() { if (!bookable(ui.c).length) ui.c = E.COHORTS.find(c => bookable(c).length) || ui.c; const list = bookable(ui.c); if (!list.includes(ui.s)) ui.s = list[0] || ui.s; if (!E.partsOf(W, ui.c, ui.s).includes(ui.part)) ui.part = ''; if (ui.term === 3 && W.S.noWA3.includes(ui.c) && ui.type === 'written') ui.term = 1; fresh(); ui.week = null; }
const opt = week => E.options(W, sets, all, { id: ui.edit, c: ui.c, s: ui.s, part: ui.part || null, term: ui.term, week, need: need() });
const paperNow = () => ({ id: ui.edit, c: ui.c, s: ui.s, part: ui.part || null, type: ui.type, term: ui.term });
const booked = cand => plan.bookings.find(b => b.id !== cand.id && E.samePaper(b, cand));
function pageBook() {
  if (!bookable(ui.c).includes(ui.s)) setSubject();
  const parts = E.partsOf(W, ui.c, ui.s), old = find(ui.edit), dup = !old && booked(paperNow());
  const part = parts.length && ui.type === 'written' ? `<label class="f">Lessons to use<select data-ui="part"><option value="">Any lesson of this subject</option>${parts.map(p => `<option ${p === ui.part ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>` : '';
  const head = old ? `<h1>Move or edit</h1><p class="lead">${esc(title(old))}. It stays where it is until you press Save.</p>${part ? `<div class="row end">${part}</div>` : ''}`
    : `<h1>Book an assessment</h1><p class="lead">Each slot is a real lesson, already checked against ${isHead() && me.got ? `every booking as of ${stamp(me.got)}` : 'every booking in this plan'}.</p>
  <section class="gap"><h2>1. What</h2><div class="row end">${seg('c', ui.c, E.COHORTS.map(c => [c, 'Sec ' + c, !bookable(c).length]))}
  <label class="f">Subject<select data-ui="s">${bookable(ui.c).map(s => `<option value="${s}" ${s === ui.s ? 'selected' : ''}>${esc(E.subjectName(s, ui.c))}</option>`).join('')}</select></label>
  ${seg('term', ui.term, [1, 2, 3].map(t => [t, 'Term ' + t, t === 3 && W.S.noWA3.includes(ui.c) && ui.type === 'written']))}
  <label class="f">Kind<select data-ui="type"><option value="written">Weighted assessment</option><option value="oral" ${ui.type === 'oral' ? 'selected' : ''}>Oral examination</option><option value="task" ${ui.type === 'task' ? 'selected' : ''}>Performance task</option></select></label>${part}</div></section>`;
  if (dup) return `${head}<section class="sum"><div><h3>WA${ui.term} is already ${dup.draft ? 'drafted' : 'booked'}</h3><ul>${dup.sittings.map(x => `<li>${who(x)}: ${dLong(x.date)}, ${when(x, longest(dup.det))}</li>`).join('')}</ul>${parts.length ? '<p class="mute">For a second paper, choose its own lessons under Lessons to use, on both bookings.</p>' : ''}</div><div class="row">${dup.draft ? `<button class="btn" data-act="agree" data-id="${dup.id}">Confirm the draft</button>` : ''}<button class="btn ${dup.draft ? 'plain' : ''}" data-act="edit" data-id="${dup.id}">Move or edit it</button></div></section>`;
  return head + (ui.type === 'written' ? written() : byDate());
}
function written() {
  const old = find(ui.edit), n0 = old ? 0 : 1, opts = E.weeksOf(W, ui.term).map(opt);
  const rank = o => o.best[0] ? { clear: 0, flagged: 1, blocked: 2 }[o.best[0].verdict] * 1000 + o.best[0].gap.days * 10 + (o.best[0].avoid ? 5 : 0) + o.best[0].peak : 9999;
  if (!ui.week || !opts.some(o => o.week === ui.week)) ui.week = [...opts].sort((a, b) => rank(a) - rank(b))[0].week;
  const o = opts.find(x => x.week === ui.week), best = o.best[0], fits = x => !x.shut && E.minutes(W, x) >= need();
  /* A slot chosen by hand is never swapped for another. If it stops fitting it is let go, and the page says so. */
  if (ui.picked) for (const r of o.rows) { const x = ui.sel[r.key], hit = x && r.slots.find(y => same(y, x)); if (x && !(hit && fits(hit))) { ui.lost = `${who(r)}: the lesson on ${dLong(x.date)} ${hit && !hit.shut ? `is ${E.minutes(W, hit)} minutes, too short for ${need()}` : 'is not open any more'}.`; delete ui.sel[r.key]; } }
  else ui.sel = best ? Object.fromEntries(best.sittings.map((x, i) => [o.rows[i].key, x])) : {};
  const chosen = o.rows.map(r => ui.sel[r.key] && { tg: r.tg, lv: r.lv, date: ui.sel[r.key].date, a: ui.sel[r.key].a, b: ui.sel[r.key].b }).filter(Boolean), todo = o.rows.filter(r => !ui.sel[r.key]);
  const done = o.rows.length && !todo.length;
  const cand = { ...paperNow(), sittings: chosen };
  const j = done && E.judge(W, sets, all, cand), split = o.rows.some(r => r.lv);
  ui.now = { o, cand, j, opts };
  return `<section class="gap"><h2>${1 + n0}. How many minutes</h2><div class="row end">${levelsFor(ui.s, ui.c).map(l => `<label class="f">${l}<input type="number" inputmode="numeric" min="0" data-det="${l}.dur" value="${esc(ui.det[l]?.dur || '')}" placeholder="${W.S.duration}"></label>`).join('')}<small style="flex:1 1 24ch">All levels sit together, so the longest paper decides which lessons fit. Left blank, ${W.S.duration} is assumed.</small></div></section>
  <section class="gap"><h2>${2 + n0}. Which week</h2><div class="weeks">${opts.map(x => {
    const b = x.best[0], st = b?.verdict || 'closed';
    return `<button class="wk ${st}" data-act="wk" data-w="${x.week}" aria-pressed="${x.week === ui.week}"><b>Week ${x.week}</b><span class="mute">${dShort(x.dates[0])} to ${dShort(x.dates[4])}</span><span>${b ? (st === 'blocked' ? 'Over the limit' : st === 'flagged' ? 'Some to engage' : gapText(b.gap)) : 'No slot'}</span></button>`;
  }).join('')}</div></section>
  <section class="gap"><h2>${3 + n0}. Which lesson in Week ${ui.week}, ${ui.week % 2 ? 'odd' : 'even'}</h2>
  <div class="scroll"><div class="grid"><div></div>${o.dates.map((d, i) => `<div class="h day">${E.DAYS[i]}<small>${dShort(d)}</small></div>`).join('')}
  ${o.rows.map(r => `<div class="h">TG ${r.tg}${r.lv ? `<small>${r.lv.join()}</small>` : ''}</div>${o.dates.map(d => {
    const i = E.day(W, d, ui.c), xs = r.slots.filter(x => x.date === d);
    if (!i.open) return `<div class="shut" data-day="${dLong(d)}"><span class="why">${esc(i.why)}</span></div>`;
    return `<div data-day="${dLong(d)}">${xs.map(x => slot(r, x, cand)).join('')}${xs.length && i.avoid.length ? `<small>Best avoided: ${esc(i.avoid.join(', '))}</small>` : ''}</div>`;
  }).join('')}`).join('')}</div></div>
  <p class="key"><span><i></i>Open</span><span><i class="flagged"></i>Open, a few students to engage</span><span><i class="blocked"></i>Over the limit, tap to see why</span><span><i class="closed"></i>Closed</span></p>
  ${split ? `<p class="mute" style="margin-top:10px">In this week the timetable never puts all levels of this subject in class at the same time, so each level sits it in its own lesson.</p>` : ''}</section>
  ${details(4 + n0)}
  ${done ? `<section class="sum bar ${j.verdict}"><div><h3>${j.verdict === 'clear' ? 'No student goes over a cap' : j.verdict === 'flagged' ? (j.over ? `${plural(j.over, 'student')} would go over a cap` : `${plural(j.exempt, 'student')} would sit two papers on an oral day`) : 'This cannot be booked as it stands'}</h3>
    <ul>${chosen.map(x => `<li>${who(x)}: ${dLong(x.date)}, ${when(x, need())}</li>`).join('')}</ul>
    <p class="mute">${ui.picked ? 'Your choice' : 'Suggested; tap a lesson to change it'}${chosen.length > 1 ? `. ${gapText(E.gap(W, chosen))}${best && E.gap(W, chosen).days > best.gap.days && j.verdict !== 'blocked' && best.verdict !== 'blocked' ? `; the closest pair this week is ${gapText(best.gap).toLowerCase()}. <button class="link" data-act="closest">Use it</button>` : ''}` : ''}</p></div>
    <div class="row">${j.verdict === 'blocked' ? `<button class="btn danger" data-act="why">See why, and what would work</button>` : `<button class="btn" data-act="book">${old ? 'Save' : 'Book it'}</button>`}${old ? '<button class="btn plain" data-act="stopedit">Leave it as it was</button>' : ''}</div></section>`
    : `<section class="sum bar blocked"><div>${best ? `<h3>Choose a lesson for ${esc(and(todo.map(who)))}</h3>${ui.lost ? `<p>${esc(ui.lost)}</p>` : ''}` : `<h3>Nothing to book in Week ${ui.week}</h3><p>${o.rows.some(r => r.slots.some(x => !x.shut)) ? `No open lesson this week holds a paper of ${need()} minutes for every group.` : 'Every lesson this week falls on a closed day.'} Choose another week.</p>`}</div><div class="row">${best ? '<button class="btn plain" data-act="closest">Suggest one</button>' : ''}${old ? '<button class="btn plain" data-act="stopedit">Leave it as it was</button>' : ''}</div></section>`}`;
}
const same = (x, y) => x.date === y.date && x.a === y.a;
function slot(r, x, cand) {
  const m = E.minutes(W, x), short = m < need(), t = `${E.clock(W.start(x.a))}`, v = short ? null : E.judge(W, sets, all, { ...cand, sittings: [{ tg: r.tg, lv: r.lv, date: x.date, a: x.a, b: x.b }] }), on = ui.sel[r.key] && same(ui.sel[r.key], x);
  if (short) return `<div class="slot short"><b>${t}</b><span>${m} min, too short</span></div>`;
  return `<button class="slot ${v.verdict}" data-act="slot" data-r="${r.key}" data-d="${x.date}" data-a="${x.a}" data-b="${x.b}" aria-pressed="${!!on}"><b>${t}</b><span>${m} min${v.verdict === 'blocked' ? ', over the limit' : v.verdict === 'flagged' ? `, ${v.over || v.exempt} to engage` : ''}</span></button>`;
}
function details(n) {
  return `<section class="gap"><h2>${n}. The paper <small>These can wait. Add them later with Move or edit.</small></h2>${levelsFor(ui.s, ui.c).map(l => { const d = ui.det[l] || {}; return `<div class="lvl"><label class="f">${l} marks<input type="number" inputmode="numeric" min="0" data-det="${l}.marks" value="${esc(d.marks || '')}"></label><label class="f">${l} topics<input type="text" data-det="${l}.topics" value="${esc(d.topics || '')}"></label></div>`; }).join('')}
  <div class="row end" style="margin-top:8px"><label class="f">Weight, %<input type="number" inputmode="numeric" min="0" max="100" data-det="weight" value="${esc(ui.det.weight || '')}"></label>${isHead() ? '' : `<label class="f">Booked by<input type="text" data-me="name" value="${esc(me.name)}" placeholder="Your name"></label>`}</div></section>`;
}
function byDate() {
  const task = ui.type === 'task', tgs = E.groupsOf(W, ui.c, ui.s), rows = task ? [['start', 'Starts'], ['end', 'Ends']] : tgs.map(g => [g, 'TG ' + g]), full = rows.every(([k]) => ui.dates[k]);
  const sittings = !full ? [] : task ? [{ tg: null, lv: null, date: ui.dates.start, end: ui.dates.end }] : tgs.map(tg => ({ tg, lv: ui.oralLv ? [ui.oralLv] : null, date: ui.dates[tg] }));
  const old = find(ui.edit), cand = { ...paperNow(), part: null, title: ui.title, sittings }, bad = full && (task && ui.dates.end < ui.dates.start ? 'It ends before it starts' : sittings.map(x => { const p = E.place(W, x.date); return !p ? 'Outside term time' : p.term !== ui.term ? `That date is in Term ${p.term}` : !task && !E.day(W, x.date, ui.c).open && W.noSchool(x.date) ? 'There is no school that day' : ''; }).find(Boolean));
  const j = full && !bad && !task && E.judge(W, sets, all, cand); ui.now = { cand, j, opts: [] };
  return `<section class="gap"><h2>${old ? '' : '2. '}${task ? 'When the task runs' : 'The oral day for each teaching group'}</h2><p class="mute">${task ? 'Tasks and projects are shown on the plan and never count towards the caps.' : 'An oral counts as one assessment on its day and in its week.'}</p>
  <div class="row end">${rows.map(([k, l]) => `<label class="f">${l}<input type="date" data-date="${k}" value="${ui.dates[k] || ''}" min="${W.cal.terms[ui.term - 1].start}" max="${W.cal.terms[ui.term - 1].end}"></label>`).join('')}
  ${task ? `<label class="f">Title<input type="text" data-title value="${esc(ui.title)}"></label>` : `<label class="f">Levels<select data-ui="oralLv"><option value="">All levels</option>${levelsFor(ui.s, ui.c).map(l => `<option ${ui.oralLv === l ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`}</div></section>
  ${bad ? `<section class="sum blocked"><h3>${bad}</h3></section>` : full ? `<section class="sum bar ${j?.verdict || 'clear'}"><h3>${!j ? 'Ready to add' : j.verdict === 'clear' ? 'No student goes over a cap' : j.verdict === 'flagged' ? plural(j.over || j.exempt, 'student') + ' to engage' : 'This cannot be booked as it stands'}</h3><div class="row">${j?.verdict === 'blocked' ? '<button class="btn danger" data-act="why">See why</button>' : `<button class="btn" data-act="book">${old ? 'Save' : task ? 'Add the task' : 'Book it'}</button>`}${old ? '<button class="btn plain" data-act="stopedit">Leave it as it was</button>' : ''}</div></section>` : ''}`;
}

/* The pop up for a slot that cannot be taken: the rule, the number, the cause, what would work, and one way to ask. */
function whyBlocked(cand, j) {
  const c = cand.c, S = W.S, rules = [];
  if (j.dayOver) rules.push(`more than ${S.capDay} assessments in a day`); if (j.weekOver) rules.push(`more than ${S.capWeek} assessments in a week`);
  const others = j.clash.slice(0, 5).map(x => `<li>${esc(tagName(x.t, c))}${j.typical ? '' : `, ${plural(x.n, 'student')}`}</li>`).join('');
  const alts = (ui.now.opts || []).flatMap(o => o.best.filter(b => b.verdict !== 'blocked').slice(0, 1).map(b => ({ week: o.week, b }))).sort((x, y) => (x.b.verdict > y.b.verdict) - (x.b.verdict < y.b.verdict) || Math.abs(x.week - ui.week) - Math.abs(y.week - ui.week)).slice(0, 3);
  ui.block = { cand, j }; ui.alts = alts;
  dialog(`<h2>This slot cannot be booked</h2>
  <p>${j.typical ? `Students with common subject combinations would sit ${and(rules)}.` : `${plural(j.over, 'student')} would sit ${and(rules)}. The limit for Sec ${c} is ${j.limit}.`}${j.ceiling ? ` ${j.typical ? 'Some' : plural(j.ceiling, 'student')} would pass the ceiling of ${S.ceilDay} in a day or ${S.ceilWeek} in a week, which is never allowed.` : ''}</p>
  ${others ? `<h3>What it clashes with</h3><ul>${others}</ul>` : ''}
  <h3>What would work</h3>${alts.length ? `<div class="chips">${alts.map((a, i) => `<button class="btn small plain" data-act="alt" data-i="${i}">Week ${a.week}: ${esc([...new Set(a.b.sittings.map(x => dLong(x.date)))].join(' and '))}</button>`).join('')}</div>` : '<p>No other week in this term is open for this subject.</p>'}
  ${j.ceiling ? '<div class="row"><button class="btn plain" data-act="close">Close</button></div>' : `<h3>${!isHead() ? 'Allow it as an exception' : 'Ask the exam admin for an exception'}</h3>
  <textarea id="reason" aria-label="Reason" placeholder="Why no other slot will do"></textarea>
  <div class="row"><button class="btn plain" data-act="close">Close</button><button class="btn ${isHead() ? '' : 'danger'}" data-act="${isHead() ? 'ask' : 'exception'}">${!isHead() ? 'Book with this reason' : 'Send the request'}</button></div>`}`, 'blocked');
}
function commit(cand, extra = {}, said) {
  const twin = booked(cand); if (twin && !twin.draft) { dialog(`<h2>Already booked</h2><p>${esc(title(twin))} is booked for ${dLong(twin.sittings[0].date)}. Move that booking instead of adding another.</p><div class="row"><button class="btn" data-act="edit" data-id="${twin.id}">Move or edit it</button><button class="btn plain" data-act="close">Close</button></div>`); return false; }
  const old = find(cand.id), id = old?.id || twin?.id || 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), moved = old && JSON.stringify(old.sittings.map(x => [x.date, x.a])) !== JSON.stringify(cand.sittings.map(x => [x.date, x.a]));
  const b = { ...old, ...cand, id, det: structuredClone(ui.det), by: me.name || old?.by || '', at: Date.now(), ...extra }; delete b.draft; if (moved && !extra.ex) delete b.ex;
  const word = !old ? 'Booked' : moved ? 'Moved' : 'Edited';
  Object.assign(ui, { edit: null, det: {}, dates: {}, title: '', force: null }); fresh(); history.replaceState(null, '', isHead() ? '#mine' : '#plan'); ui.term = b.term;
  change(`${word} ${title(b)}: ${b.sittings.map(x => `${who(x)} ${dLong(x.date)}`).join('; ')}${extra.ex ? `. Exception: ${extra.ex}` : ''}`, said || `${word}: Sec ${b.c} ${E.SUBJECTS[b.s].k}, ${[...new Set(b.sittings.map(x => dLong(x.date)))].join(' and ')}`, () => { plan.bookings = [...plan.bookings.filter(x => x.id !== id), b]; });
  scrollTo(0, 0); $('#main').focus({ preventScroll: true }); return true;
}
function detail(b) {
  const j = b.type !== 'task' && E.judge(W, sets, all, b), dur = longest(b.det), own = mineSub(b.s) || ui.force === b.id;
  dialog(`<h2>${esc(title(b))}</h2>${b.title ? `<p>${esc(b.title)}</p>` : ''}${b.draft ? '<p>A draft, not agreed with the IP Head yet.</p>' : ''}
  <ul>${b.sittings.map(x => `<li>${who(x)}: ${dLong(x.date)}${x.end ? ' to ' + dLong(x.end) : x.a == null ? '' : ', ' + when(x, dur)}</li>`).join('')}</ul>
  ${Object.entries(b.det || {}).filter(([k, d]) => k !== 'weight' && (d.dur || d.marks || d.topics)).map(([l, d]) => `<p>${l}: ${[d.dur && d.dur + ' minutes', d.marks && d.marks + ' marks', d.topics].filter(Boolean).map(esc).join(', ')}</p>`).join('')}
  ${j && j.verdict !== 'clear' ? `<p><b>${j.typical ? 'Some subject combinations go over a cap' : plural(j.over || j.exempt, 'student') + ' to engage'}</b>, because of ${esc(and(j.clash.slice(0, 4).map(x => tagName(x.t, b.c))))}.</p>` : j ? '<p>No student goes over a cap because of this.</p>' : ''}
  ${b.ex ? `<p>Booked as an exception: ${esc(b.ex)}</p>` : ''}${b.by ? `<p><small>Booked by ${esc(b.by)}</small></p>` : ''}
  ${own ? `${mineSub(b.s) ? '' : '<p><b>This is not one of your subjects.</b> Agree the change with its IP Head first.</p>'}<div class="row">${b.draft ? `<button class="btn" data-act="agree" data-id="${b.id}">Confirm</button>` : ''}<button class="btn ${b.draft ? 'plain' : ''}" data-act="edit" data-id="${b.id}">Move or edit</button><button class="btn danger" data-act="cancel" data-id="${b.id}">Cancel it</button><button class="btn plain" data-act="close">Close</button></div>`
    : `<p>This belongs to another subject. To change it, speak to ${esc(b.by || 'its IP Head')} or the exam admin.</p><div class="row"><button class="btn" data-act="close">Close</button><button class="link" data-act="force" data-id="${b.id}">Change it anyway</button></div>`}`);
}
function weekView(c, w) {
  const dates = E.weekDates(W, ui.term, w), list = all.filter(b => b.c === c);
  dialog(`<h2>Sec ${c}, Term ${ui.term} Week ${w}</h2><table class="list">${dates.map(d => { const i = E.day(W, d, c), xs = list.flatMap(b => b.sittings.filter(x => x.date <= d && (x.end || x.date) >= d).map(x => ({ b, x }))).sort((p, q) => (p.x.a ?? 99) - (q.x.a ?? 99));
    return `<tr><th style="white-space:nowrap">${dLong(d)}</th><td>${xs.map(({ b, x }) => `${x.a == null ? '' : when(x, longest(b.det)) + ', '}${esc(E.subjectName(b.s, c))}${b.type === 'oral' ? ' oral' : b.type === 'task' ? ' task' : ''}, ${who(x)}`).join('<br>') || `<span class="mute">${i.open ? 'Free' : esc(i.why)}</span>`}</td></tr>`; }).join('')}</table><div class="row"><button class="btn plain" data-act="close">Close</button></div>`);
}

/* ---------- Students ---------- */
const overList = () => E.breaches(W, sets, all).map(b => ({ ...b, n: b.set.n, term: b.term || E.place(W, b.date)?.term }));
const overText = b => b.kind === 'day' ? `${b.tags.length} on ${dLong(b.date)}` : `${b.tags.length} in Term ${b.term} Week ${b.week}`;
function engage() {
  const named = new Set((roster || []).map(x => x.c)), row = (b, x) => ({ ...x, what: overText(b), tags: b.tags.map(t => tagName(t, b.set.c, b.set.s)) });
  return [...overList().filter(b => !named.has(b.set.c)).map(b => row(b, { cls: `Sec ${b.set.c} TG ${b.set.tg}`, id: '', name: !b.set.typical ? plural(b.n, 'student') : 'A common combination' })),
    ...E.breaches(W, (roster || []).map(x => ({ ...x, n: 1 })), all).map(b => row(b, { cls: b.set.cls || `Sec ${b.set.c} TG ${b.set.tg}`, id: b.set.id, name: b.set.name || (b.set.id ? '' : 'No name or index in the list') }))].sort(X.byRef);
}
function pageStudents() {
  const f = ui.file, list = engage();
  return `<h1>Students</h1><p class="lead">The candidature list is read on this device and goes nowhere. The plan keeps only how many students read each combination of subjects. Class, index and any names stay in this window until you close it.</p>
  ${f ? mapping(f) : `<label class="drop" id="drop"><b>Candidature list, .xlsx or .csv</b><span class="mute">A row for each student: class, index, then a column for each subject with X where it is read. Names are not needed. If a class is written like 3-4, add a TG column.</span><input type="file" accept=".xlsx,.csv" data-file="cand"></label>
  <div class="row" style="margin-top:12px"><button class="link" data-act="template">Get a blank list</button><button class="link" data-act="madeup">Try it with made up students</button>${plan.sets ? '<button class="link" data-act="forget">Remove the student data</button>' : ''}</div>`}
  ${plan.sets ? `<section class="gap"><h2>Loaded</h2><p>${esc(plan.setsFrom)}. ${roster ? 'The list is open in this window.' : 'Only the numbers are kept. Load the list again to see which students.'}</p><div class="scroll"><table class="list" style="max-width:640px"><thead><tr><th>Group</th><th>Students</th><th>Combinations</th><th>Most subjects</th></tr></thead><tbody>${E.COHORTS.flatMap(c => ['A', 'B'].map(tg => plan.sets.filter(x => x.c === c && x.tg === tg)).filter(a => a.length)).map(a => `<tr class="num"><td>Sec ${a[0].c} TG ${a[0].tg}</td><td>${a.reduce((n, x) => n + x.n, 0)}</td><td>${a.length}</td><td>${Math.max(...a.map(x => Object.keys(x.s).length))}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
  <section class="gap"><div class="row" style="justify-content:space-between"><h2>To engage</h2>${list.length ? '<button class="btn small plain" data-act="engagecsv">Save as a list</button>' : ''}</div>
  ${list.length ? `<p class="mute">Everyone over ${W.S.capDay} in a day or ${W.S.capWeek} in a week, across all subjects, so that a family hears once and not from each department.</p><div class="scroll"><table class="list"><thead><tr><th>Class</th><th>Index</th>${list.some(x => x.name) ? '<th>Student</th>' : ''}<th>Over the cap</th><th>What they sit</th></tr></thead><tbody>${list.slice(0, 300).map(x => `<tr><td>${esc(x.cls)}</td><td>${esc(x.id)}</td>${list.some(x => x.name) ? `<td>${esc(x.name)}</td>` : ''}<td>${esc(x.what)}</td><td>${esc(x.tags.join(', '))}</td></tr>`).join('')}</tbody></table></div>` : `<p>No one is over a cap${bare.length === 5 ? ', going by common subject combinations' : ''}.</p>`}</section>`;
}
function mapping(f) {
  const sheet = f.book[f.i], row = sheet.rows[f.head] || [], res = X.readStudents(sheet.rows, f.head, f.cols, f), kinds = [['', 'Leave out'], ['name', 'Name'], ['class', 'Class'], ['tg', 'Teaching group'], ['cohort', 'Cohort'], ['id', 'Index number'], ['email', 'Email']];
  const by = {}; res.students.forEach(s => { const k = `Sec ${s.c} TG ${s.tg}`; by[k] = (by[k] || 0) + 1; });
  return `<section><h2>Check the columns</h2><div class="row end" style="margin:10px 0">
  ${f.book.length > 1 ? `<label class="f">Sheet<select data-map="i">${f.book.map((b, i) => `<option value="${i}" ${i === f.i ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>` : ''}
  <label class="f">Headings are on row<input type="number" min="1" data-map="head" value="${f.head + 1}"></label>
  <label class="f">Cohort, if no column says<select data-map="cohort"><option value="">From the class</option>${E.COHORTS.map(c => `<option value="${c}" ${f.cohort === c ? 'selected' : ''}>Sec ${c}</option>`).join('')}</select></label></div>
  <div class="scroll"><table class="list"><thead><tr><th>Heading in the file</th><th>Read as</th><th>Level</th><th>Marked</th></tr></thead><tbody>${row.map((h, i) => { const c = f.cols[i], v = c?.is || c?.s || ''; return h || c ? `<tr><td>${esc(h) || '<span class="mute">No heading</span>'}</td><td><select data-col="${i}">${kinds.map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n}</option>`).join('')}${Object.entries(E.SUBJECTS).map(([k, s]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${s.n}</option>`).join('')}</select></td><td>${c?.s ? `<select data-lvl="${i}"><option value="">Not said</option>${E.LEVELS.map(l => `<option ${c.lv === l ? 'selected' : ''}>${l}</option>`).join('')}</select>` : ''}</td><td class="num">${sheet.rows.slice(f.head + 1).filter(r => r[i]).length}</td></tr>` : ''; }).join('')}</tbody></table></div>
  ${Object.keys(res.unplaced).length ? `<h3 style="margin:18px 0 8px">Which teaching group are these classes in?</h3><div class="row">${Object.entries(res.unplaced).map(([k, n]) => `<label class="f">${esc(k)}, ${plural(n, 'student')}<select data-group="${esc(k)}"><option value="">Leave out</option><option>A</option><option>B</option></select></label>`).join('')}</div>` : ''}${Object.entries(f.groups).length ? `<p class="mute">Placed by you: ${Object.entries(f.groups).map(([k, g]) => `${esc(k)} in TG ${g}`).join(', ')}.</p>` : ''}
  <section class="sum ${res.students.length ? '' : 'blocked'}"><h3>${plural(res.students.length, 'student')} read</h3><p style="margin:6px 0 0">${Object.entries(by).sort().map(([k, n]) => `${k}: ${n}`).join(', ') || 'Set the class and at least one subject above.'}</p>
  ${res.students.length && !f.cols.some(c => c?.is === 'id') ? `<p style="margin:8px 0 0"><b>No index number column.</b> ${f.cols.some(c => c?.is === 'name') ? 'Students will be listed by name.' : 'Without one, the app can count the students to engage but not say which.'}</p>` : ''}${X.repeated(res.students).length ? `<p style="margin:8px 0 0"><b>Listed twice:</b> ${esc(and(X.repeated(res.students).slice(0, 5)))}. Check these rows.</p>` : ''}
  <div class="row" style="margin-top:12px"><button class="btn" data-act="usefile" ${res.students.length ? '' : 'disabled'}>Use this list</button><button class="btn plain" data-act="dropfile">Cancel</button></div></section></section>`;
}
function useStudents(list, from) {
  const cs = new Set(list.map(x => x.c)), keep = plan.sets && !/made up/i.test(plan.setsFrom) && !/made up/i.test(from);
  roster = [...(keep && roster ? roster.filter(x => !cs.has(x.c)) : []), ...list];
  plan.sets = [...(keep ? plan.sets.filter(x => !cs.has(x.c)) : []), ...E.setsFrom(list)]; plan.setsAt = Date.now(); plan.setsFrom = keep && plan.setsFrom !== from ? `${plan.setsFrom}; ${from}` : from;
  ui.file = null; save(`Loaded ${plural(list.length, 'student')}`); render(); toast(plural(list.length, 'student') + ' loaded');
}
/* Made up students: the common combinations, repeated in varying numbers. Nobody real. */
function madeUp() {
  const out = [], at = {}, made = E.typicalSets(W); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const t of made) { const k = made.filter(x => x.c === t.c && x.tg === t.tg).length, total = t.c === 5 ? 28 : 130, n = Math.max(1, Math.round(total / k * (.4 + rnd() * 1.2))); for (let i = 0; i < n; i++) out.push({ name: '', id: String(at[`${t.c}${t.tg}${1 + i % (t.c === 5 ? 1 : 4)}`] = (at[`${t.c}${t.tg}${1 + i % (t.c === 5 ? 1 : 4)}`] || 0) + 1), email: '', cls: `${t.c}${t.tg}${1 + i % (t.c === 5 ? 1 : 4)}`, c: t.c, tg: t.tg, s: { ...t.s } }); }
  useStudents(out, 'Made up students, to try the app');
}

/* ---------- Share ---------- */
const agreed = () => plan.bookings.filter(b => b.term === ui.term && !b.draft);
const sheetRows = pick => [...agreed(), ...all.filter(b => b.fixed && E.place(W, b.sittings[0].date)?.term === ui.term)].flatMap(b => b.sittings.filter(x => pick(b, x)).map(x => ({ b, x }))).sort((p, q) => (p.x.date + String(p.x.a ?? 99).padStart(2, '0')).localeCompare(q.x.date + String(q.x.a ?? 99).padStart(2, '0')));
const paper = (b, lv) => b.det?.[lv] || {};
const lineOf = ({ b, x }, lv) => { const p = paper(b, lv); return { d: x.end ? `${dLong(x.date)} to ${dLong(x.end)}` : dLong(x.date), t: x.a == null ? '' : when(x, +p.dur || longest(b.det)), s: E.subjectName(b.s, b.c, lv) + (b.type === 'oral' ? ' oral' : b.type === 'task' ? ` task${b.title ? ': ' + b.title : ''}` : ''), x: [p.topics, p.dur && p.dur + ' minutes', p.marks && p.marks + ' marks', b.det?.weight && b.det.weight + '% weight'].filter(Boolean).join(', ') }; };
const card = (title, sub, rows, lvOf) => `<article class="card"><header><h3>${esc(title)}</h3><p>${esc(sub)}</p></header><table><tbody>${rows.map(r => { const l = lineOf(r, lvOf(r.b.s)); return `<tr><th style="white-space:nowrap">${l.d}</th><td style="white-space:nowrap">${l.t}</td><td><b>${esc(l.s)}</b>${l.x ? `<br>${esc(l.x)}` : ''}</td></tr>`; }).join('') || '<tr><td>Nothing booked yet.</td></tr>'}</tbody></table><footer>During the usual lesson, unless your teacher says otherwise. Correct on ${dShort(today())}; dates may still change.</footer></article>`;
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const mineOf = st => sheetRows((b, x) => b.type !== 'task' ? E.readsSitting(st, b, x) : b.c === st.c && b.s in st.s);
const groupRows = () => { const { c, tg, lv } = ui.share; return sheetRows((b, x) => b.c === c && (!x.tg || x.tg === tg) && (!x.lv || x.lv.includes(lv)) && (E.SUBJECTS[b.s].lv || E.LEVELS).includes(lv)); };
const setTitle = () => ui.term === 3 && W.S.noWA3.includes(ui.share.c) ? 'Term 3 assessments' : `Weighted Assessment ${ui.term}`;
function pageShare() {
  const { c, tg, lv } = ui.share, tgs = E.groupsOf(W, c, 'EL'), drafts = plan.bookings.filter(b => b.term === ui.term && b.c === c && b.draft).length, lvs = levelsFor('EL', c);
  if (!tgs.includes(tg)) ui.share.tg = tgs[0]; if (!lvs.includes(lv)) ui.share.lv = lvs.at(-1);
  const names = roster?.filter(x => x.c === c), none = groupRows().length ? '' : 'disabled';
  return `<div class="row" style="justify-content:space-between"><h1>Share</h1>${seg('term', ui.term, terms())}</div><p class="lead">Cards and files for students, parents and teachers. Only confirmed bookings go out.</p>
  <div class="row">${seg('share.c', c, E.COHORTS.map(x => [x, 'Sec ' + x]))}${tgs.length > 1 ? seg('share.tg', ui.share.tg, tgs.map(x => [x, 'TG ' + x])) : ''}${lvs.length > 1 ? seg('share.lv', ui.share.lv, lvs.map(x => [x, x])) : ''}</div>
  ${drafts ? `<section class="note" style="margin-top:18px"><p>${plural(drafts, 'draft')} for Sec ${c} ${drafts === 1 ? 'is' : 'are'} not shown here until confirmed on the plan.</p></section>` : ''}
  <div class="two gap"><div>${card(setTitle(), `Sec ${c} TG ${ui.share.tg}, ${ui.share.lv}`, groupRows(), () => ui.share.lv)}</div>
  <div><h2>For a group</h2><p>One card for everyone in this group at this level.</p><div class="row"><button class="btn" data-act="printgroup" ${none}>Print or save as PDF</button><button class="btn plain" data-act="ics" ${none}>Calendar file</button><button class="btn plain" data-act="copy" ${none}>Copy a message for parents</button></div>
  ${isHead() ? '' : `<h2 style="margin-top:28px">For each student</h2>${names?.length ? `<p>${plural(names.length, 'student')} in Sec ${c}, each with only their own subjects.</p><div class="row"><button class="btn" data-act="printall">Print every card</button><button class="btn plain" data-act="merge">Mail merge file</button></div><p style="margin-top:10px"><small>The mail merge file has a row for each student and a ready message, for Teams through Power Automate or Word. It identifies students: keep it in the school's Microsoft space.</small></p>` : `<p>Load the candidature list under <a href="#students">Students</a> first. It is not kept between visits.</p>`}`}</div></div>`;
}
const message = () => `${setTitle()}, Sec ${ui.share.c} TG ${ui.share.tg} (${ui.share.lv})\n\nDear parents, here are our students' assessments this term.\n\n${groupRows().map(r => { const l = lineOf(r, ui.share.lv); return `${l.d}${l.t ? ', ' + l.t : ''}: ${l.s}${l.x ? ' (' + l.x + ')' : ''}`; }).join('\n')}\n\nThe list covers every subject offered to the group; your child sits only the subjects they read. We will write again if a date changes.`;
function ics() {
  const { c, tg, lv } = ui.share, z = (d, m) => new Date(Date.parse(d + 'T00:00:00+08:00') + m * 6e4).toISOString().replace(/[-:]|\.\d+/g, ''), t = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Beatty Secondary School//Exam Admin//EN', ...groupRows().flatMap(({ b, x }) => { const l = lineOf({ b, x }, lv), dur = +paper(b, lv).dur || longest(b.det); return ['BEGIN:VEVENT', `UID:${t(b.id)}.${tg}${lv}@exadmin`, `DTSTAMP:${z(today(), 0)}`, ...(x.a == null ? [`DTSTART;VALUE=DATE:${x.date.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${E.addDays(x.end || x.date, 1).replaceAll('-', '')}`] : [`DTSTART:${z(x.date, W.start(x.a))}`, `DTEND:${z(x.date, dur ? Math.min(W.end(x.b), W.start(x.a) + dur) : W.end(x.b))}`]), `SUMMARY:${t(l.s + (b.type === 'written' ? ' WA' + b.term : ''))}`, ...(l.x ? [`DESCRIPTION:${t(l.x)}`] : []), 'END:VEVENT']; }), 'END:VCALENDAR', ''].join('\r\n');
}
/* A cell that opens with = + - or @ would run as a formula in Excel, so it is given a quote first. */
const toCSV = rows => '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replace(/^([=+\-@\t])/, "'$1").replace(/"/g, '""')}"`).join(',')).join('\r\n');
function put(name, body, type = 'text/plain') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); }
function printCards(html) { $('#print').innerHTML = html; print(); }

/* ---------- Settings ---------- */
const FX = { ph: 'Public holiday', holiday: 'No school', hbl: 'HBL, closed', closed: 'Closed', avoid: 'Avoid if possible', oral: 'Oral, counts', swap: 'Timetable swap', info: 'No effect' };
function pageSettings() {
  const S = W.S, a = '', n = (k, v, l) => `<label class="f">${l}<input type="number" min="0" data-cfg="${k}" value="${v}" ${a}></label>`;
  const dated = cal.events.filter(e => { const t = E.place(W, e.d)?.term || E.place(W, e.e || e.d)?.term; return t && t < 4; }), swaps = dated.filter(e => (S.effects[e.id] || e.fx) === 'swap');
  return `<h1>Settings</h1><p class="lead">These apply to the whole plan, and travel with the plan file.</p>
  <div class="two"><section><h2>Sharing the plan</h2><p>Bookings are kept on this device. Until there is a live shared store, pass the plan around as a file: send it to the IP Heads, they book, and you add their files back here. It holds counts only, with no names or index numbers.</p><div class="row"><button class="btn" data-act="export">Save the plan file</button>${fileBtn('Add a plan file')}</div></section>
  <section><h2>Caps for each student</h2><div class="row end">${n('capDay', S.capDay, 'In a day')}${n('capWeek', S.capWeek, 'In a week')}${n('ceilDay', S.ceilDay, 'Never more in a day')}${n('ceilWeek', S.ceilWeek, 'Never more in a week')}</div></section>
  <section><h2>Students over a cap before a booking is refused</h2><p>At or below this number, the booking goes through with a flag.</p><div class="row end">${E.COHORTS.map(c => n('limit.' + c, S.limit[c], 'Sec ' + c)).join('')}</div></section>
  <section><h2>Weeks open for weighted assessments</h2><div class="row end">${[1, 2, 3].map(t => `<div class="row end" style="flex-wrap:nowrap;margin-right:14px">${n(`windows.${t}.0`, S.windows[t][0], `Term ${t}, from`)}${n(`windows.${t}.1`, S.windows[t][1], 'to week')}</div>`).join('')}</div></section>
  <section><h2>Paper length until one is keyed in</h2><div class="row end">${n('duration', S.duration, 'Minutes')}</div></section>
  <section><h2>Next to a public holiday</h2><label class="f">Closed on<select data-cfg="beside" ${a}><option value="school">the school day before and after</option><option value="calendar" ${S.beside === 'calendar' ? 'selected' : ''}>the calendar day before and after</option></select></label></section></div>
  <section class="gap"><h2>Timetable swaps</h2><p>Closed until we know which day each one follows.</p><div class="row">${swaps.map(e => `<label class="f">${dLong(e.d)} follows<select data-swap="${e.d}" ${a}><option value="">Not said yet</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<option value="${i}" ${S.swaps[e.d] === i ? 'selected' : ''}>${i < 5 ? 'Odd' : 'Even'} ${E.DAYS[i % 5]}</option>`).join('')}</select></label>`).join('')}</div></section>
  <section class="gap"><h2>Dates in the school calendar</h2><p>What each date does to assessments in Terms 1 to 3.</p><div class="scroll" style="max-height:460px;overflow:auto"><table class="list"><thead><tr><th>Date</th><th>What</th><th>Who</th><th>Effect</th></tr></thead><tbody>${dated.map(e => `<tr><td style="white-space:nowrap">${dLong(e.d)}${e.e ? ' to ' + dLong(e.e) : ''}</td><td>${esc(e.t)}${e.tbc ? ' (to be confirmed)' : ''}</td><td>${e.lv ? 'Sec ' + e.lv.join(', ') : 'Everyone'}</td><td><select data-fx="${esc(e.id)}" aria-label="Effect of ${esc(e.t)}" ${a}>${Object.entries(FX).filter(([k]) => k !== 'oral' || e.fx === 'oral').map(([k, l]) => `<option value="${k}" ${k === (S.effects[e.id] || e.fx) ? 'selected' : ''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></section>
  <section class="gap"><h2>Changes</h2>${plan.log.length ? `<div class="scroll" style="max-height:320px;overflow:auto"><table class="list"><tbody>${plan.log.map(l => `<tr><td style="white-space:nowrap">${new Date(l.at).toLocaleString('en-SG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td><td>${esc(l.by)}</td><td>${esc(l.t)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mute">Nothing yet.</p>'}</section>
  <section class="gap"><h2>Start again</h2><button class="btn danger" data-act="reset">Clear the plan on this device</button></section>`;
}
/** Two plans into one: the newer copy of each booking wins, and a cancelled booking stays cancelled. */
function merge(o) {
  if (o?.v !== 1 || !Array.isArray(o.bookings)) throw new Error('That is not an Exam Admin plan file.');
  const ok = b => b && typeof b.id === 'string' && E.SUBJECTS[b.s] && E.COHORTS.includes(b.c) && ['written', 'oral', 'task'].includes(b.type) && Array.isArray(b.sittings) && b.sittings.every(x => /^\d{4}-\d\d-\d\d$/.test(x.date) && (!x.lv || Array.isArray(x.lv)) && (x.a == null || (tt.times[x.a] && tt.times[x.b])));
  const m = new Map(plan.bookings.map(b => [b.id, b])); let added = 0;
  const gone = { ...plan.gone }; for (const [k, v] of Object.entries(o.gone || {})) gone[k] = Math.max(gone[k] || 0, +v || 0);
  for (const b of o.bookings.filter(ok)) if (!m.has(b.id) || (b.at || 0) > (m.get(b.id).at || 0)) { m.set(b.id, b); added++; }
  plan.gone = gone; plan.bookings = [...m.values()].filter(b => !(gone[b.id] > (b.at || 0)));
  const rq = new Map(plan.requests.map(r => [r.id, r])); for (const r of o.requests || []) if (ok({ id: 'x', ...r.booking, ...(r.booking?.id ? {} : { id: 'x' }) }) && (!rq.has(r.id) || r.state !== 'open')) rq.set(r.id, r); plan.requests = [...rq.values()];
  if ((o.settingsAt || 0) > plan.settingsAt) { plan.settings = o.settings; plan.settingsAt = o.settingsAt; }
  if ((o.setsAt || 0) > plan.setsAt && Array.isArray(o.sets)) { plan.sets = o.sets; plan.setsAt = o.setsAt; plan.setsFrom = o.setsFrom; }
  plan.log = [...new Map([...plan.log, ...(o.log || [])].map(l => [l.at + l.t, l])).values()].sort((a, b) => b.at - a.at).slice(0, 400);
  return added;
}

/* ---------- wiring ---------- */
const PAGES = { mine: pageMine, plan: pagePlan, book: pageBook, students: pageStudents, share: pageShare, settings: pageSettings };
const NAV = { admin: [['plan', 'Plan'], ['book', 'Book'], ['students', 'Students'], ['share', 'Share'], ['settings', 'Settings']], head: [['mine', 'My subjects'], ['plan', 'Whole plan'], ['book', 'Book'], ['share', 'Share']] };
const here = () => { const h = location.hash.slice(1), nav = NAV[me.role]; return !nav ? 'who' : isHead() && h === 'book' && !me.subs.length ? 'mine' : nav.some(([k]) => k === h) ? h : nav[0][0]; };
function notice(p) {
  if (!me.role) return '';
  if (/made up/i.test(plan.setsFrom)) return `<div class="note"><p>These are made up students, for trying the app.</p>${isHead() ? '' : '<button class="btn small plain" data-act="forget">Remove them</button>'}</div>`;
  if (!bare.length || !['plan', 'book'].includes(p)) return '';
  const whom = bare.length === 5 ? 'Checked' : `Sec ${and(bare)} ${bare.length === 1 ? 'is' : 'are'} checked`;
  return `<div class="note"><p>${whom} against common subject combinations, not our students yet, so slots are refused more strictly.</p>${isHead() ? (me.got ? '' : fileBtn('Add the plan file', 'small plain')) : '<a class="btn small plain" href="#students">Load the student list</a>'}</div>`;
}
let navFor;
function render() {
  const p = here(), y = scrollY, keep = document.activeElement?.dataset, sel = keep && Object.entries(keep).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
  if (navFor !== me.role) { navFor = me.role; $('.top nav').innerHTML = (NAV[me.role] || []).map(([k, t]) => `<a href="#${k}">${t}</a>`).join(''); $('.role').hidden = !me.role; if (me.role) $('[data-set=role]').value = me.role; }
  $('#main').innerHTML = p === 'who' ? pageWho() : PAGES[p](); $$('.top nav a').forEach(a => a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $('#notice').innerHTML = notice(p);
  if (sel) $('#main ' + sel)?.focus({ preventScroll: true }); scrollTo(0, y);
}
function dialog(html, cls = '') { const d = $('#dlg'); d.className = cls; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const find = id => plan.bookings.find(b => b.id === id);
const setPath = (o, path, v) => { const k = path.split('.'); let x = o; k.slice(0, -1).forEach(p => x = x[p]); x[k.at(-1)] = v; };

const draftsOf = d => plan.bookings.filter(b => b.draft && b.c === +d.c && b.term === ui.term);
/* An exception may be allowed after the paper was booked elsewhere: it then takes that booking's place. */
const inPlace = b => ({ ...b, id: (find(b.id) || booked({ ...b, id: null }))?.id || null });
const beRole = v => { me.role = v; saveMe(); ui.edit = null; ui.setup = false; location.hash = '#' + NAV[v][0][0]; render(); scrollTo(0, 0); };
const ACT = {
  undo: () => undo?.(), iam: d => beRole(d.r),
  setup: () => { ui.setup = true; render(); }, setupdone: () => { if (!me.name.trim()) { $('[data-me=name]').focus(); return toast('Please give your name'); } if (!me.subs.length) return toast('Please tick at least one subject'); ui.setup = false; Object.assign(ui, { s: me.subs[0], edit: null, det: {} }); setSubject(); render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); },
  seen: d => { me.seen = [...(me.seen || []), d.id].slice(-200); saveMe(); render(); },
  force: d => { ui.force = d.id; detail(find(d.id)); },
  left: d => { const c = +d.c, l = missing(c, ui.term); dialog(`<h2>Sec ${c}, not booked for Term ${ui.term}</h2><div class="chips">${l.map(s => mineSub(s) ? `<button class="btn small plain" data-act="go" data-c="${c}" data-s="${s}">${esc(E.subjectName(s, c))}</button>` : `<span class="chip add">${esc(E.subjectName(s, c))}</span>`).join('')}</div><div class="row"><button class="btn plain" data-act="close">Close</button></div>`); },
  pick: d => { const v = /c$|term/.test(d.k) ? +d.v : d.v; setPath(ui, d.k, v); if (d.k === 'c' || (d.k === 'term' && here() === 'book')) { setSubject(); ui.dates = {}; } render(); },
  go: d => { $('#dlg').close(); Object.assign(ui, { c: +d.c, s: d.s, term: +d.t || ui.term, type: 'written', part: '', edit: null, det: {} }); setSubject(); location.hash = '#book'; scrollTo(0, 0); },
  open: d => detail(find(d.id)), week: d => weekView(+d.c, +d.w), close: () => $('#dlg').close(),
  wk: d => { ui.week = +d.w; fresh(); render(); },
  slot: d => { ui.picked = true; ui.lost = ''; ui.sel = { ...ui.sel, [d.r]: { date: d.d, a: +d.a, b: +d.b } }; render(); const r = ui.now.o.rows.find(r => r.key === d.r), one = { ...ui.now.cand, sittings: [{ tg: r.tg, lv: r.lv, date: d.d, a: +d.a, b: +d.b }] }, j = E.judge(W, sets, all, one); if (j.verdict === 'blocked') whyBlocked(ui.now.cand, ui.now.j || j); },
  closest: () => { fresh(); render(); }, why: () => whyBlocked(ui.now.cand, ui.now.j),
  alt: d => { const a = ui.alts[d.i], o = ui.now.opts.find(x => x.week === a.week); ui.week = a.week; ui.picked = true; ui.lost = ''; ui.sel = Object.fromEntries(a.b.sittings.map((x, i) => [o.rows[i].key, x])); $('#dlg').close(); render(); },
  book: () => {
    const { cand, j } = ui.now; if (!j || j.verdict === 'clear') return commit(cand);
    const names = roster && !isHead() ? roster.filter(st => E.judge(W, [{ ...st, n: 1 }], all, cand).verdict !== 'clear' && cand.sittings.some(x => E.readsSitting(st, cand, x))) : [];
    dialog(`<h2>${plural(j.over || j.exempt, 'student')} to engage</h2><p>${j.over ? `They would sit more than ${W.S.capDay} assessments in a day or ${W.S.capWeek} in a week, because of ${esc(and(j.clash.slice(0, 4).map(x => tagName(x.t, cand.c))))}. Sec ${cand.c} allows up to ${j.limit}, so you may book; these students, and their parents, need a word.` : 'They would sit an oral and two written papers on one day. This is a last resort, so please say why.'}</p>
    ${names.length ? `<ul>${names.sort(X.byRef).map(s => `<li>${esc(X.ref(s))}</li>`).join('')}</ul>` : `<p>${isHead() ? 'The exam admin holds the list of who they are, and arranges one message to each family.' : 'Load the student list under Students to see which students.'}</p>`}
    ${j.exempt ? '<textarea id="reason" aria-label="Reason" placeholder="Why no other day will do"></textarea>' : ''}
    <div class="row"><button class="btn" data-act="bookflag">Book, and engage them</button><button class="btn plain" data-act="close">Choose another slot</button></div>`, 'flagged');
  },
  bookflag: () => { const r = $('#reason'); if (r && !r.value.trim()) { r.focus(); return toast('Please give a reason'); } commit(ui.now.cand, r ? { ex: r.value.trim() } : {}); },
  exception: () => { const r = $('#reason').value.trim(); if (!r) { $('#reason').focus(); return toast('Please give a reason'); } commit(ui.block.cand, { ex: r }); },
  ask: () => { const r = $('#reason').value.trim(); if (!r) { $('#reason').focus(); return toast('Please give a reason'); } plan.requests.push({ id: 'r' + Date.now().toString(36), booking: { ...ui.block.cand, det: structuredClone(ui.det) }, reason: r, by: me.name, at: Date.now(), state: 'open' }); save(`Asked for an exception: ${title(ui.block.cand)}`); $('#dlg').close(); location.hash = '#mine'; render(); toast('Request added. Send your file to the exam admin.'); },
  request: d => { const r = plan.requests.find(x => x.id === d.id), b = inPlace(r.booking), j = E.judge(W, sets, all, b); dialog(`<h2>Sec ${b.c} ${esc(E.subjectName(b.s, b.c))}</h2><ul>${b.sittings.map(x => `<li>${who(x)}: ${dLong(x.date)}, ${when(x, longest(b.det))}</li>`).join('')}</ul><p>${j.typical ? '' : `${plural(j.over, 'student')} over a cap; the limit is ${j.limit}. `}Asked by ${esc(r.by || 'an IP Head')}: ${esc(r.reason)}</p>${j.ceiling ? `<p>With what has been booked since, some students would pass the ceiling of ${W.S.ceilDay} in a day or ${W.S.ceilWeek} in a week, so this can no longer be allowed.</p>` : ''}${booked(b) || find(b.id) ? '<p>If allowed, this takes the place of the booking there now.</p>' : ''}<label class="f">A word to the IP Head, if you turn it down<textarea id="note"></textarea></label><div class="row">${`${j.ceiling ? '' : `<button class="btn" data-act="decide" data-id="${r.id}" data-yes="1">Allow it</button>`}<button class="btn danger" data-act="decide" data-id="${r.id}">Turn it down</button>`}<button class="btn plain" data-act="close">Close</button></div>`); },
  decide: d => {
    const r = plan.requests.find(x => x.id === d.id), note = $('#note')?.value.trim();
    if (d.yes) { ui.det = structuredClone(r.booking.det || {}); if (!commit(inPlace(r.booking), { ex: r.reason, by: r.by }, 'Allowed, and booked')) return; r.state = 'allowed'; save(); render(); toast('Allowed, and booked'); }
    else { r.state = 'declined'; r.note = note; save(`Turned down an exception: ${title(r.booking)}`); $('#dlg').close(); render(); toast('Turned down. Send the plan file so that they see it.'); }
  },
  edit: d => { const b = find(d.id); Object.assign(ui, { picked: true, lost: '', c: b.c, s: b.s, part: b.part || '', type: b.type, term: b.term, edit: b.id, det: structuredClone(b.det || {}), title: b.title || '', week: E.place(W, b.sittings[0].date)?.week, sel: Object.fromEntries(b.sittings.map(x => [(x.tg || '') + (x.lv ? x.lv.join('') : ''), x])), dates: b.type === 'task' ? { start: b.sittings[0].date, end: b.sittings[0].end } : Object.fromEntries(b.sittings.map(x => [x.tg, x.date])) }); $('#dlg').close(); location.hash = '#book'; render(); scrollTo(0, 0); },
  stopedit: () => { Object.assign(ui, { edit: null, det: {}, force: null }); fresh(); location.hash = '#' + NAV[me.role][0][0]; },
  cancel: d => { const b = find(d.id); dialog(`<h2>Cancel ${esc(title(b))}?</h2><p>${b.sittings.map(x => `${who(x)}: ${dLong(x.date)}`).join('; ')}. ${mineSub(b.s) ? '' : `<b>This is not one of your subjects.</b> `}The slot opens up for others. You can undo this straight after.</p><div class="row"><button class="btn danger" data-act="cancelyes" data-id="${b.id}">Cancel the booking</button><button class="btn plain" data-act="close">Keep it</button></div>`, 'blocked'); },
  cancelyes: d => { const b = find(d.id); if (ui.edit === b.id) ui.edit = null; ui.force = null; change(`Cancelled ${title(b)}`, `Cancelled: Sec ${b.c} ${E.SUBJECTS[b.s].k}`, () => { plan.gone[b.id] = Date.now(); plan.bookings = plan.bookings.filter(x => x !== b); }); },
  agree: d => { const b = find(d.id); change(`Confirmed ${title(b)}`, 'Confirmed', () => { delete b.draft; b.at = Date.now(); b.by = me.name; }); },
  draft: d => { toast('Working out a plan'); setTimeout(() => { const r = E.draft(W, sets, all, +d.c, ui.term), at = Date.now(); r.made.forEach(b => { b.draft = true; b.at = at; b.det = {}; b.id += at.toString(36); }); change(`Drafted ${plural(r.made.length, 'assessment')} for Sec ${d.c}, Term ${ui.term}`, r.missed.length ? `No slot found for ${and(r.missed.map(s => E.subjectName(s, +d.c)))}` : `${plural(r.made.length, 'draft')} placed for Sec ${d.c}`, () => plan.bookings.push(...r.made)); }, 40); },
  confirm: d => { const l = draftsOf(d); change(`Confirmed ${plural(l.length, 'draft')} for Sec ${d.c}`, `${plural(l.length, 'draft')} confirmed`, () => l.forEach(b => { delete b.draft; b.at = Date.now(); })); },
  undraft: d => { const l = draftsOf(d); change(`Cleared ${plural(l.length, 'draft')} for Sec ${d.c}`, `${plural(l.length, 'draft')} cleared`, () => { l.forEach(b => plan.gone[b.id] = Date.now()); plan.bookings = plan.bookings.filter(b => !l.includes(b)); }); },
  usefile: () => { const f = ui.file; useStudents(X.readStudents(f.book[f.i].rows, f.head, f.cols, f).students, `${f.name}, ${dShort(today())}`); }, dropfile: () => { ui.file = null; render(); }, madeup: madeUp,
  forget: () => { Object.assign(plan, { sets: null, setsAt: Date.now(), setsFrom: '' }); roster = null; save('Removed the student data'); render(); },
  template: () => put('candidature blank.csv', toCSV([['Class', 'Index', 'TG', ...['EL', 'MA'].flatMap(s => E.LEVELS.map(l => `${s} ${l}`)), 'MT G1', 'MT G2', 'MT G3', 'HMT', 'A Math', 'Science G1', 'Comb Science G2', 'Comb Science G3', 'Chemistry', 'Physics', 'Biology', 'Comb Hum G2', 'Comb Hum G3', 'Geography G2', 'Geography G3', 'History G2', 'History G3', 'Literature G2', 'Literature G3', 'Art', 'D&T', 'NFS', 'POA', 'Computing']]), 'text/csv'),
  engagecsv: () => put('students to engage.csv', toCSV([['Class', 'Index', 'Student', 'Over the cap', 'What they sit'], ...engage().map(x => [x.cls, x.id, x.name, x.what, x.tags.join(', ')])]), 'text/csv'),
  printgroup: () => printCards(card(setTitle(), `Sec ${ui.share.c} TG ${ui.share.tg}, ${ui.share.lv}`, groupRows(), () => ui.share.lv)),
  printall: () => printCards(roster.filter(x => x.c === ui.share.c).sort(X.byRef).map(st => card(setTitle(), X.ref(st), mineOf(st), s => st.s[s])).join('')),
  merge: () => { const list = roster.filter(x => x.c === ui.share.c).sort(X.byRef).map(st => ({ st, l: mineOf(st).map(r => { const l = lineOf(r, st.s[r.b.s]); return `${l.d}${l.t ? ', ' + l.t : ''}: ${l.s}${st.s[r.b.s] ? ' ' + st.s[r.b.s] : ''}${l.x ? ' (' + l.x + ')' : ''}`; }) })), max = Math.max(0, ...list.map(x => x.l.length)); put(`mail merge Sec ${ui.share.c} Term ${ui.term}.csv`, toCSV([['Class', 'Index', 'Name', 'Email', 'Message', ...Array.from({ length: max }, (_, i) => `Assessment ${i + 1}`)], ...list.map(({ st, l }) => [st.cls, st.id, st.name, st.email, `${setTitle()}\n${l.join('\n')}`, ...Array.from({ length: max }, (_, i) => l[i] || '')])]), 'text/csv'); },
  ics: () => put(`Sec ${ui.share.c} TG ${ui.share.tg} ${ui.share.lv} Term ${ui.term}.ics`, ics(), 'text/calendar'),
  copy: () => navigator.clipboard.writeText(message()).then(() => toast('Copied, ready to paste'), () => dialog(`<h2>Message for parents</h2><textarea style="min-height:300px">${esc(message())}</textarea><div class="row"><button class="btn plain" data-act="close">Close</button></div>`)),
  export: () => { put(`exam plan ${isHead() ? me.name.replace(/[^\p{L}\p{N} ]/gu, '') + ' ' : ''}${today()}.json`, JSON.stringify({ ...plan, savedAt: Date.now() }), 'application/json'); me.unsent = 0; saveMe(); render(); },
  reset: () => dialog('<h2>Clear the plan on this device?</h2><p>Bookings, settings and student numbers go. Save the plan file first if you may want them back.</p><div class="row"><button class="btn danger" data-act="resetyes">Clear it</button><button class="btn plain" data-act="close">Keep it</button></div>'),
  resetyes: () => { plan = structuredClone(BLANK); roster = null; save(); $('#dlg').close(); render(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled) ACT[b.dataset.act]?.(b.dataset); });
document.addEventListener('input', e => { const d = e.target.dataset, v = e.target.value; if (d.det) { const [l, k] = d.det.split('.'); if (k) (ui.det[l] ||= {})[k] = v; else ui.det[l] = v; } if (d.me) { me[d.me] = v; saveMe(); } if ('title' in d) ui.title = v; });
const cfg = f => { f(); plan.settingsAt = Date.now(); };
document.addEventListener('change', async e => {
  const el = e.target, d = el.dataset, v = el.value, f = ui.file;
  if (d.set) beRole(v);
  else if (d.sub) { me.subs = Object.keys(E.SUBJECTS).filter(k => k === d.sub ? el.checked : me.subs.includes(k)); saveMe(); }
  else if (d.ui) { ui[d.ui] = v; if (d.ui === 's' || d.ui === 'type') { if (d.ui === 's') { ui.det = {}; ui.part = ''; } setSubject(); } fresh(); render(); }
  else if (d.det?.endsWith('.dur')) render();
  else if (d.date) { ui.dates[d.date] = v; render(); }
  else if (d.cfg) { cfg(() => { const s = structuredClone(W.S); setPath(s, d.cfg, d.cfg === 'beside' ? v : Math.max(0, +v || 0)); plan.settings = s; }); save(`Changed a setting: ${el.labels[0].firstChild.textContent.trim()}, now ${el.selectedOptions?.[0].text || v}`); render(); }
  else if (d.fx) { cfg(() => plan.settings = { ...W.S, effects: { ...W.S.effects, [d.fx]: v } }); save(`${d.fx.slice(11)}: ${FX[v]}`); render(); }
  else if (d.swap) { cfg(() => { const s = { ...W.S.swaps }; if (v === '') delete s[d.swap]; else s[d.swap] = +v; plan.settings = { ...W.S, swaps: s }; }); save(`${dLong(d.swap)} timetable set`); render(); }
  else if (d.map) { f[d.map] = d.map === 'cohort' ? +v || null : d.map === 'head' ? Math.max(0, v - 1) : +v; if (d.map === 'i') f.head = X.headingRow(f.book[f.i].rows); const r = f.book[f.i].rows; f.cols = X.guessColumns(r[f.head] || [], r[f.head - 1], cohortHint(f)); render(); }
  else if (d.col) { f.cols[d.col] = !v ? null : E.SUBJECTS[v] ? { s: v, lv: f.cols[d.col]?.lv || null } : { is: v }; render(); }
  else if (d.lvl) { f.cols[d.lvl].lv = v || null; render(); }
  else if (d.group) { f.groups[d.group] = v; render(); }
  else if (d.file && el.files[0]) { const file = el.files[0]; el.value = ''; d.file === 'plan' ? addPlan(file) : openList(file); }
});
const cohortHint = f => f.cohort || (() => { const r = f.book[f.i].rows, k = (r[f.head] || []).findIndex(h => ['class', 'cohort'].includes(X.readHeading(h)?.is)), cs = new Set(r.slice(f.head + 1).map(x => X.readClass(x[k]).c).filter(Boolean)); return cs.size && [...cs].every(c => c < 3) ? 1 : cs.size && [...cs].every(c => c > 2) ? 3 : null; })();
async function openList(file) { try { const book = (await X.readBook(await file.arrayBuffer(), file.name)).filter(b => b.rows.length); if (!book.length) throw new Error('That file has no rows.'); const f = { name: file.name, book, i: 0, head: X.headingRow(book[0].rows), groups: {}, cohort: null }; f.cols = X.guessColumns(book[0].rows[f.head] || [], book[0].rows[f.head - 1], cohortHint(f)); ui.file = f; render(); } catch (x) { dialog(`<h2>That file could not be read</h2><p>${esc(x.message)}</p><div class="row"><button class="btn plain" data-act="close">Close</button></div>`, 'blocked'); } }
async function addPlan(file) { try { const o = JSON.parse(await file.text()), n = merge(o); me.got = +o.savedAt || Date.now(); saveMe(); save(`Added a plan file: ${file.name}`, false); render(); const two = E.twice(plan.bookings), bad = plan.bookings.filter(b => !b.ex && verdictOf(b) === 'blocked'); dialog(`<h2>${plural(n, 'booking')} added or updated</h2>${bad.length ? `<p>Put together, these go over the limit and need to move:</p><ul>${bad.map(b => `<li><button class="link" data-act="open" data-id="${b.id}">Sec ${b.c} ${esc(E.subjectName(b.s, b.c))}</button></li>`).join('')}</ul>` : '<p>Put together, nothing goes over the limit.</p>'}${two.length ? `<p><b>Booked twice.</b> Keep one of each pair and cancel the other:</p><ul>${two.flat().map(b => `<li><button class="link" data-act="open" data-id="${b.id}">Sec ${b.c} ${esc(E.subjectName(b.s, b.c))}, ${dLong(b.sittings[0].date)}</button></li>`).join('')}</ul>` : ''}<div class="row"><button class="btn plain" data-act="close">Close</button></div>`, bad.length || two.length ? 'blocked' : ''); } catch (x) { dialog(`<h2>That file could not be added</h2><p>${esc(x instanceof SyntaxError ? 'It is not a plan file.' : x.message)}</p><div class="row"><button class="btn plain" data-act="close">Close</button></div>`, 'blocked'); } }
document.addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) { e.preventDefault(); $('#drop')?.classList.add('over'); } });
document.addEventListener('dragleave', () => $('#drop')?.classList.remove('over'));
document.addEventListener('drop', e => { if (e.dataTransfer?.files[0]) { e.preventDefault(); const file = e.dataTransfer.files[0]; if (/\.json$/i.test(file.name)) addPlan(file); else if (here() === 'students') openList(file); } });
addEventListener('hashchange', () => { render(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); });

const get = f => fetch('data/' + f).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
try {
  [tt, cal] = await Promise.all([get('timetable-2027-s1.json'), get('calendar-2027.json')]);
  const now = today(); ui.term = cal.terms.find(t => t.id < 4 && now <= t.end)?.id || 1;
  refresh(); render();
} catch (x) { console.error(x); $('#main').innerHTML = '<p class="wait">The timetable could not be opened. Check the connection and load the page again.</p>'; }
