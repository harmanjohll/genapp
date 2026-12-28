// Exam Admin: the rules. No page code here, so the checks in tools/check.mjs run the same file.
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
export const COHORTS = [1, 2, 3, 4, 5];
export const SUBJECTS = {
  EL: { n: 'English Language', k: 'EL' }, MT: { n: 'Mother Tongue', k: 'MT' }, HMT: { n: 'Higher Mother Tongue', k: 'HMT', lv: ['G3'] },
  MA: { n: 'Mathematics', k: 'Math' }, AM: { n: 'Additional Mathematics', k: 'A Math', lv: ['G3'] },
  SCI: { n: 'Science', k: 'Sci', upper: 'Combined Science and G1 Science' }, CHEM: { n: 'Chemistry', k: 'Chem', lv: ['G3'] }, PHY: { n: 'Physics', k: 'Phy', lv: ['G3'] }, BIO: { n: 'Biology', k: 'Bio', lv: ['G3'] },
  HUM: { n: 'Combined Humanities', k: 'Hum', lv: ['G2', 'G3'] }, GEO: { n: 'Geography', k: 'Geog', lv: ['G2', 'G3'] }, HIST: { n: 'History', k: 'Hist', lv: ['G2', 'G3'] }, LIT: { n: 'Literature', k: 'Lit', lv: ['G2', 'G3'] }, HU: { n: 'Humanities (G1)', k: 'Hum G1', lv: ['G1'] },
  ART: { n: 'Art', k: 'Art', lv: ['G2', 'G3'] }, DT: { n: 'Design and Technology', k: 'D&T', lv: ['G2'] }, NFS: { n: 'Nutrition and Food Science', k: 'NFS', lv: ['G2', 'G3'] }, POA: { n: 'Principles of Accounts', k: 'POA', lv: ['G3'] }, CP: { n: 'Computing', k: 'Comp', lv: ['G1'] },
};
export const LEVELS = ['G1', 'G2', 'G3'];
export const subjectName = (s, c, lv) => s === 'SCI' && c >= 3 && lv ? (lv === 'G1' ? 'Science' : 'Combined Science') : (c >= 3 && SUBJECTS[s]?.upper) || SUBJECTS[s]?.n || s;
export const DEFAULTS = {
  capDay: 2, capWeek: 4, ceilDay: 3, ceilWeek: 5, limit: { 1: 5, 2: 5, 3: 5, 4: 5, 5: 5 }, duration: 60, beside: 'school',
  windows: { 1: [4, 9], 2: [2, 9], 3: [1, 9] }, noWA3: [4, 5], effects: {}, swaps: {},
};

/* dates */
const DAY = 864e5, ms = d => Date.parse(d + 'T00:00:00Z');
export const addDays = (d, n) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
export const dow = d => (new Date(ms(d)).getUTCDay() + 6) % 7; // Monday is 0
export const daysBetween = (a, b) => Math.round((ms(b) - ms(a)) / DAY);

/** Everything the rules read: timetable, calendar, settings. */
export function world(tt, cal, settings = {}) {
  const S = { ...DEFAULTS, ...settings };
  const byDate = new Map();
  for (const e of cal.events) {
    const fx = S.effects[e.id] || e.fx;
    for (let d = e.d; d <= (e.e || e.d); d = addDays(d, 1)) byDate.set(d, [...(byDate.get(d) || []), { ...e, fx }]);
  }
  const on = (d, c) => (byDate.get(d) || []).filter(e => !e.lv || !c || e.lv.includes(c));
  const noSchool = d => dow(d) > 4 || on(d).some(e => !e.lv && (e.fx === 'ph' || e.fx === 'holiday'));
  const isPH = d => on(d).some(e => e.fx === 'ph');
  // Beside a public holiday: the school day either side of the break it falls in, weekends and school holidays included.
  const besidePH = d => [1, -1].map(step => {
    if (S.beside === 'calendar') return isPH(addDays(d, step)) && on(addDays(d, step)).find(e => e.fx === 'ph');
    for (let x = addDays(d, step), n = 0; noSchool(x) && n < 14; x = addDays(x, step), n++) if (isPH(x)) return on(x).find(e => e.fx === 'ph');
  }).find(Boolean);
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  return { tt, cal, S, on, noSchool, besidePH, start: p => mins(tt.times[p][0]), end: p => mins(tt.times[p][1]) };
}
export const clock = m => `${(Math.floor(m / 60) + 11) % 12 + 1}.${String(m % 60).padStart(2, '0')}${m >= 720 ? 'pm' : 'am'}`;

/** Term, week and parity of a date. Every term opens on an odd week. */
export function place(W, d) {
  const t = W.cal.terms.find(t => d >= t.start && d <= t.end);
  if (!t) return null;
  const w = Math.floor(daysBetween(addDays(t.start, -dow(t.start)), d) / 7) + 1;
  return { term: t.id, week: w, odd: w % 2 === 1 };
}
export const weekDates = (W, term, week) => { const t = W.cal.terms.find(t => t.id === term); const m = addDays(t.start, -dow(t.start) + (week - 1) * 7); return [0, 1, 2, 3, 4].map(i => addDays(m, i)); };
export const weeksOf = (W, term) => { const [a, b] = W.S.windows[term]; return Array.from({ length: b - a + 1 }, (_, i) => a + i); };

/** Can cohort c be assessed on this date? tt is the timetable day it runs on, 0 to 9 (odd Monday to even Friday). */
export function day(W, d, c) {
  const p = place(W, d), ev = W.on(d, c), shut = why => ({ open: false, why, ...p }), named = fx => ev.find(e => e.fx === fx);
  if (!p) return shut('Outside term time');
  const win = W.S.windows[p.term];
  if (!win) return shut('No weighted assessments in Term 4');
  if (p.term === 3 && W.S.noWA3.includes(c)) return shut('Sec 4 and 5 sit the preliminary examination in Term 3, not a weighted assessment');
  if (W.noSchool(d)) return shut(ev.find(e => e.fx === 'ph' || e.fx === 'holiday')?.t || 'Weekend');
  if (p.week < win[0] || p.week > win[1]) return shut(`Term ${p.term} assessments run from Week ${win[0]} to Week ${win[1]}`);
  const ph = W.besidePH(d);
  if (ph) return shut(`Next to ${ph.t.replace(' (public holiday)', '')}, a public holiday`);
  if (named('hbl')) return shut(named('hbl').t);
  if (named('closed')) return shut(named('closed').t);
  let tt = dow(d) + (p.odd ? 0 : 5);
  if (named('swap')) { tt = W.S.swaps[d]; if (tt == null) return shut('Timetable swap: the exam admin has yet to say which day it follows'); }
  return { open: true, tt, avoid: ev.filter(e => e.fx === 'avoid').map(e => e.t), ...p };
}

/* lessons */
export const groupsOf = (W, c, s) => Object.keys(W.tt.blocks[s] || {}).filter(g => +g[0] === c).map(g => g[1]);
export const subjectsOf = (W, c) => Object.keys(SUBJECTS).filter(s => groupsOf(W, c, s).length);
export const partsOf = (W, c, s) => [...new Set(groupsOf(W, c, s).flatMap(g => W.tt.blocks[s][c + g].map(b => b.part)).filter(Boolean))];
/** Lesson blocks of a teaching group, with the levels in each room merged. lv null means everyone. */
function blocks(W, c, tg, s, part) {
  const m = new Map();
  for (const b of W.tt.blocks[s]?.[c + tg] || []) {
    if (part && b.part && b.part !== part) continue;
    const k = [b.d, b.a, b.b].join(), o = m.get(k);
    if (!o) m.set(k, { d: b.d, a: b.a, b: b.b, lv: b.lv ? [...b.lv] : null });
    else if (o.lv) o.lv = b.lv ? [...new Set([...o.lv, ...b.lv])].sort() : null;
  }
  return [...m.values()];
}
/**
 * The sittings a teaching group needs in a week. One when some block that week holds every level;
 * otherwise one for each level, because the timetable never puts them in class together (rule 6 cannot be met).
 */
export function lines(W, c, tg, s, part, dates) {
  const all = blocks(W, c, tg, s, part), levels = [...new Set(all.flatMap(b => b.lv || []))].sort();
  const run = dates.map(d => ({ d, i: day(W, d, c) }));
  const odd = place(W, dates[0])?.odd, inWeek = all.filter(b => run.some(r => (r.i.open ? r.i.tt : dow(r.d) + (odd ? 0 : 5)) === b.d));
  const full = b => !b.lv || levels.every(l => b.lv.includes(l));
  const make = (lv, list) => ({ tg, lv, key: tg + (lv ? lv.join('') : ''), slots: run.flatMap(r => list.filter(b => b.d === (r.i.open ? r.i.tt : dow(r.d) + (odd ? 0 : 5))).map(b => ({ date: r.d, a: b.a, b: b.b, shut: r.i.open ? null : r.i.why, avoid: r.i.avoid || [] }))) });
  if (levels.length < 2 || inWeek.some(b => full(b) && run.some(r => r.i.open && r.i.tt === b.d))) return [make(null, inWeek.filter(full))];
  return levels.map(l => make([l], inWeek.filter(b => !b.lv || b.lv.includes(l))));
}
export const minutes = (W, x) => W.end(x.b) - W.start(x.a);

/* students. A set is { c, tg, s: { EL: 'G3', … }, n }: a combination of subjects and how many read it, never a name. */
const reads = (b, s, lv) => s in b.s && (!lv || !b.s[s] || lv.includes(b.s[s]));
export function setsFrom(students) {
  const m = new Map();
  for (const x of students) { const s = Object.fromEntries(Object.entries(x.s).sort()), k = x.c + x.tg + JSON.stringify(s); m.has(k) ? m.get(k).n++ : m.set(k, { c: x.c, tg: x.tg, s, n: 1 }); }
  return [...m.values()];
}
/** Before the candidature is loaded: the combinations the timetable allows. Counts are unknown, so any breach blocks. */
export function typicalSets(W) {
  const out = [], pick = (o, lv) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v || lv]));
  for (const c of COHORTS) for (const tg of groupsOf(W, c, 'EL')) {
    const has = s => groupsOf(W, c, s).includes(tg), add = s => out.push({ c, tg, s, n: 1, typical: true });
    if (c < 3) {
      for (const lv of ['G3', 'G2']) add(pick({ EL: 0, MA: 0, SCI: 0, MT: 0, GEO: 0, HIST: 0, LIT: 0 }, lv));
      add(pick({ EL: 0, MA: 0, SCI: 0, MT: 0, HU: 0 }, 'G1'));
      add({ ...pick({ EL: 0, MA: 0, SCI: 0, MT: 0, GEO: 0, HIST: 0, LIT: 0 }, 'G3'), HMT: 'G3' });
      continue;
    }
    const extra = ['', 'AM', 'POA', 'CP'].filter(s => !s || has(s));
    const science = has('CHEM') ? [['CHEM', 'PHY'], ['CHEM', 'BIO']] : [];
    for (const lv of ['G3', 'G2']) for (const x of extra) {
      for (const e of ['ART', 'DT', 'NFS', 'GEO', 'LIT'].filter(has)) add(pick({ EL: 0, MA: 0, MT: 0, SCI: 0, HUM: 0, [e]: 0, ...(x && { [x]: 0 }) }, lv));
      if (lv === 'G3') for (const p of science) add(pick({ EL: 0, MA: 0, MT: 0, HUM: 0, [p[0]]: 0, [p[1]]: 0, ...(x && { [x]: 0 }) }, lv));
    }
  }
  return out;
}

/* load */
/** Assessments that count: written ones and orals. Performance tasks never do. A combined subject is one, however many papers. */
const counted = b => b.type !== 'task';
const tag = b => b.s + (b.type === 'oral' ? ' oral' : '');
export function fixedOrals(W) {
  return W.cal.events.filter(e => (W.S.effects[e.id] || e.fx) === 'oral' && e.s).flatMap(e => (e.lv || COHORTS).map(c => ({ id: 'cal ' + e.id + c, c, s: e.s, type: 'oral', fixed: true, title: e.t, sittings: [{ tg: null, lv: e.lvl || null, date: e.d }] })));
}
/** Index of what each set of students sits, by day and by week. */
function sat(W, set, list) {
  const days = new Map(), weeks = new Map(), put = (m, k, t) => { if (!m.has(k)) m.set(k, new Set()); m.get(k).add(t); };
  for (const b of list) if (b.c === set.c && counted(b)) for (const x of b.sittings) {
    if ((x.tg && x.tg !== set.tg) || !reads(set, b.s, x.lv)) continue;
    const p = place(W, x.date); put(days, x.date, tag(b)); if (p) put(weeks, p.term + '.' + p.week, tag(b));
  }
  return { days, weeks };
}
const others = (tags, own) => [...tags].filter(t => t !== own);
/**
 * Judge a booking against everything already there.
 * verdict: clear, flagged (book, and engage the students), blocked (over the limit, or past the ceiling).
 */
export function judge(W, sets, bookings, cand) {
  const base = bookings.filter(b => b.id !== cand.id && b.c === cand.c), own = tag(cand), S = W.S, clash = new Map();
  let over = 0, exempt = 0, ceiling = 0, readers = 0, peak = 0, dayOver = 0, weekOver = 0, typical = false;
  for (const set of sets) if (set.c === cand.c) {
    const mine = cand.sittings.filter(x => (!x.tg || x.tg === set.tg) && reads(set, cand.s, x.lv));
    if (!mine.length) continue;
    readers += set.n; typical ||= !!set.typical;
    if (!counted(cand)) continue;
    const { days, weeks } = sat(W, set, [...base, cand]);
    let d = false, w = false, ex = false, hit = false; const cause = new Set();
    for (const x of mine) {
      const D = days.get(x.date), p = place(W, x.date), K = weeks.get(p.term + '.' + p.week) || new Set();
      peak = Math.max(peak, K.size);
      if (D.size > S.capDay) {
        if (D.size > S.ceilDay) hit = true;
        else if (D.size === 3 && [...D].some(t => t.endsWith(' oral'))) ex = true; else d = true;
        others(D, own).forEach(t => cause.add(t));
      }
      if (K.size > S.capWeek) { w = true; if (K.size > S.ceilWeek) hit = true; others(K, own).forEach(t => cause.add(t)); }
    }
    cause.forEach(t => clash.set(t, (clash.get(t) || 0) + set.n));
    if (hit) ceiling += set.n;
    if (d || w || hit) over += set.n; else if (ex) exempt += set.n;
    if (d || hit) dayOver += set.n; if (w) weekOver += set.n;
  }
  const limit = typical ? 0 : S.limit[cand.c];
  const verdict = ceiling || over > limit ? 'blocked' : over || exempt ? 'flagged' : 'clear';
  return { verdict, over, exempt, ceiling, dayOver, weekOver, readers, peak, limit, typical, clash: [...clash].sort((a, b) => b[1] - a[1]).map(([t, n]) => ({ t, n })) };
}
export const gap = (W, xs) => { const t = xs.map(x => daysBetween('2027-01-01', x.date)), m = xs.map(x => t[xs.indexOf(x)] * 1440 + W.start(x.a)); return { days: Math.max(...t) - Math.min(...t), mins: Math.max(...m) - Math.min(...m) }; };

/** Every way to seat a subject in one week, best first. */
export function options(W, sets, bookings, { id, c, s, part, type = 'written', term, week, need }) {
  const dates = weekDates(W, term, week), tgs = groupsOf(W, c, s);
  const rows = tgs.flatMap(tg => lines(W, c, tg, s, part, dates));
  const fits = x => !x.shut && minutes(W, x) >= need;
  let combos = [[]];
  for (const r of rows) combos = combos.flatMap(k => r.slots.filter(fits).map(x => [...k, { tg: r.tg, lv: r.lv, date: x.date, a: x.a, b: x.b, avoid: x.avoid.length }]));
  if (!rows.length) combos = [];
  const cost = { clear: 0, flagged: 1, blocked: 2 };
  const best = combos.map(sittings => { const j = judge(W, sets, bookings, { id, c, s, part, type, sittings }), g = gap(W, sittings); return { sittings, ...j, gap: g, avoid: sittings.reduce((n, x) => n + x.avoid, 0) }; })
    .sort((x, y) => cost[x.verdict] - cost[y.verdict] || (x.avoid > 0) - (y.avoid > 0) || x.gap.days - y.gap.days || x.over - y.over || x.gap.mins - y.gap.mins || x.peak - y.peak);
  return { week, dates, rows, best };
}

/** Book everything still missing for a cohort in one go, hardest to place first. Repeats with small shuffles and keeps the best. */
export function draft(W, sets, bookings, c, term, { tries = 24, budget = 1500, rnd = Math.random } = {}) {
  const began = Date.now();
  const have = new Set(bookings.filter(b => b.c === c && b.term === term && b.type === 'written').map(b => b.s));
  const mine = sets.filter(x => x.c === c), todo = subjectsOf(W, c).filter(s => !have.has(s) && mine.some(x => s in x.s));
  const weeks = weeksOf(W, term);
  const room = new Map(todo.map(s => [s, weeks.reduce((n, week) => n + options(W, [], [], { c, s, term, week, need: W.S.duration }).best.length, 0)]));
  let win = null;
  for (let t = 0; t < tries && (!t || Date.now() - began < budget); t++) {
    const order = [...todo].sort((x, y) => room.get(x) * (t ? .5 + rnd() : 1) - room.get(y) * (t ? .5 + rnd() : 1));
    const made = [], missed = []; let total = 0;
    for (const s of order) {
      let pick = null;
      for (const week of weeks) for (const o of options(W, mine, [...bookings, ...made], { c, s, term, week, need: W.S.duration }).best.slice(0, 6)) {
        if (o.verdict === 'blocked') continue;
        const v = o.over * 400 + o.exempt * 200 + o.gap.days * 40 + (o.avoid ? 25 : 0) + o.peak ** 2 * 6 + (o.gap.mins % 1440) / 200;
        if (!pick || v < pick.v) pick = { v, o };
      }
      if (!pick) { missed.push(s); total += 1e5; continue; }
      total += pick.v; made.push({ id: `d${c}${term}${s}`, c, s, part: null, type: 'written', term, sittings: pick.o.sittings.map(({ avoid, ...x }) => x) });
    }
    if (!win || total < win.total) win = { total, made, missed };
  }
  return win || { made: [], missed: [] };
}

/** Two bookings for one paper: the same cohort, subject and term, unless each names its own lessons (Social Studies and an elective, say). */
export const samePaper = (a, b) => a.type === 'written' && b.type === 'written' && a.c === b.c && a.s === b.s && a.term === b.term && (!a.part || !b.part || a.part === b.part);
/** Papers booked more than once, as happens when two people's files are put together. */
export const twice = bookings => bookings.flatMap((a, i) => bookings.slice(i + 1).filter(b => samePaper(a, b)).map(b => [a, b]));

/** After any change: each set of students over a cap, with the day or week and what they sit. */
export function breaches(W, sets, bookings) {
  const out = [];
  for (const set of sets) {
    const { days, weeks } = sat(W, set, bookings);
    for (const [d, t] of days) if (t.size > W.S.capDay) out.push({ set, kind: 'day', date: d, tags: [...t] });
    for (const [w, t] of weeks) if (t.size > W.S.capWeek) out.push({ set, kind: 'week', term: +w.split('.')[0], week: +w.split('.')[1], tags: [...t] });
  }
  return out;
}
export const heaviest = (W, sets, bookings, c, term, week) => sets.filter(s => s.c === c).reduce((n, s) => Math.max(n, sat(W, s, bookings).weeks.get(term + '.' + week)?.size || 0), 0);
export const readsSitting = (student, b, x) => b.c === student.c && (!x.tg || x.tg === student.tg) && reads(student, b.s, x.lv);
