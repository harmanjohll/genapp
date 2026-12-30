/* Reads the lists staff already have and works out what would change. Files and tables go in, a plan comes out.
   Nothing is saved here and nothing is guessed: what is not understood is asked, and the answer is kept for next time.
   Nothing is deleted either: a person or subject that is no longer in a list gets an end date. */
import { addDays, open } from './engine.js';
import { readCombi, readHeadings, KNOWN, className } from './combi.js';
import { fits, date as isDate } from './rules.js';
import { readBrief } from './brief.js';
import { WORDS as GROUPS, enough, blocks, match, codesOf } from './grouplists.js';
import { title as groupTitle, checkOf } from './roster.js';
import { datesFrom, putTogether, lines } from './calendar.js';

const key = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const flat = s => tidy(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), bare = s => flat(s).replace(/^(mr|mrs|ms|mdm|miss|dr) /, '');
/** 'MS CLOVER TAN' is Ms Tan Hui Min, Clover: every word of the shorter name is in the longer one, or in the address. Two words at least. */
const wordsOf = (...v) => new Set(v.flatMap(x => bare(String(x ?? '').split('@')[0].replace(/[_.]/g, ' ')).split(' ')).filter(Boolean)), within = (a, b) => a.size > 0 && [...a].every(x => b.has(x));
const by = (rows, f) => rows.reduce((m, r) => { const k = f(r); if (k) m.set(k, [...(m.get(k) ?? []), r]); return m; }, new Map());
const NRIC = /^[STFGM]\d{7}[A-Z]$/i, PRIVATE = /\bNRIC\b|\bFIN\b|\bUIN\b|BIRTH CERT|\bBC NO/i;
/* The staff deployment list. Its headings Role and Area of Work come more than once, so each is read by what stands next to it */
const LEFT_OUT = /^(N\.?A\.?|NIL|NONE|-+|PTES)?$/i;
const roleColumns = head => head.map(key).flatMap((k, i, all) => /COMMITTEE$/.test(k) ? [{ kind: 'committee', col: i, area: /^AREAOFWORK/.test(all[i + 1]) ? i + 1 : -1, role: -1 }] : k === 'CCA' ? [{ kind: 'cca', col: i, area: -1, role: all[i - 1] === 'ROLE' ? i - 1 : -1 }] : /^SES(GROUP|TEAM)/.test(k) ? [{ kind: 'emergency', col: i, area: -1, role: all.indexOf('SESROLE') }] : /^NX\d*/.test(k) ? [{ kind: 'programme', col: i, area: -1, role: -1 }] : /RECOGDAY|^SCHOOLEVENTS?$/.test(k) ? [{ kind: 'event', col: i, area: -1, role: -1 }] : []);
/** One cell of the list as roles: 'Choir (IC)', '[ASG] Headcount Team', or two events with ; between them. */
const rolesIn = (c, r) => tidy(r[c.col]).split(/;|,\s*(?=NX\d)/).map(tidy).filter(v => !LEFT_OUT.test(v)).map(v => {
  const said = v.match(/\((2IC|3IC|IC)\)/i)?.[1] ?? tidy(r[c.role]), group = v.match(/^\[(\w+)\]\s*(.+)$/) ?? v.match(/^(.+?)\s*\((\w{3})\)$/)?.map((x, i, m) => [m[0], m[2], m[1]][i]); let team = c.kind === 'emergency' && group ? group[2] : tidy(v.replace(/\((2IC|3IC|IC)\)/i, ''));
  return { kind: c.kind, team, area: c.kind === 'emergency' ? group?.[1] ?? '' : LEFT_OUT.test(tidy(r[c.area])) ? '' : tidy(r[c.area]), role: /^(IC|2IC|3IC)$/i.test(said) ? said.toUpperCase() : 'Member' };
});
/* A reporting officer may be written as a post, such as HOD/Math, P or VP Tan */
const postKey = s => key(String(s).replace(/\(Ag\)/ig, '').replace(/\bSM\b/g, 'Student Management').replace(/^SSD$/, 'School Staff Developer').replace(/^P$/, 'Principal'));
export const GOV = /@([\w-]+\.)*(gov\.sg|moe\.edu\.sg)$/;
const SUPPORT = /\b(SENO|SWO|SC|SSC|ECGC)\b|counsellor|allied educator|social worker/i;
const OFFICE = /\boffice\b|\bclerk|\boperations\b|(corporate|management) support|^admin(istration)?$|\badmin(istrat\w+)? (officer|executive|manager|assistant)/i;
const TONGUE = new Set(['CL', 'ML', 'TL', 'HC', 'HM', 'HT']);

export const KINDS = { staff: 'Staff list', students: 'Student list', combi: 'Subject combinations', groups: 'Teaching groups', timetable: 'Timetable', calendar: 'School calendar', brief: 'Staff brief' };
/** Headings each list needs, for the page and for blank templates. */
export const HEADS = {
  staff: ['Name', 'Email', 'Department', 'Designation', 'Duties', 'Form Class', "RO's Email", "IP Head's Email", 'TT Name'], students: ['StudentName', 'Class', 'Index No', 'FT1Name', 'FT1Email', 'FT2Name', 'FT2Email'],
  combi: ['Name', 'Class', ...['EL', 'Maths', 'Sci'].flatMap(x => ['G3', 'G2', 'G1'].map(g => `${x} - ${g}-NIL(-)`)), 'Total Subjects'], groups: ['Name', 'Class', 'Teaching Group', 'Subject', 'Teacher'], timetable: ['teacher', 'teacher_email', 'week', 'day', 'start', 'end', 'kind', 'subject_code', 'sec_level', 'tg', 'g_level', 'form_class'],
  calendar: ['Subject', 'Start Date', 'Start Time', 'End Date', 'End Time', 'Location', 'Description', 'Department'],
};
/* What each heading may be called. Column order never matters. */
export const COLS = Object.fromEntries(Object.entries({
  staff: { staff_id: 'STAFFID STAFFCODE', name: 'NAME STAFFNAME TEACHER TEACHERNAME FULLNAME NAMEOFSTAFF NAMEOFTEACHER', timetable_name: 'TTNAME TIMETABLENAME', email: 'EMAIL TEACHERSEMAIL TEACHEREMAIL STAFFEMAIL EMAILADDRESS WORKEMAIL BTYSS', department: 'DEPARTMENT DEPT', post: 'DESIGNATION POST APPOINTMENT', role: 'ROLE', type: 'TYPE STAFFTYPE', s1: 'SUBJECT SUBJECTS SUBJECT1', s2: 'SUBJECT2', ro: 'ROSEMAIL ROEMAIL RO REPORTINGOFFICER RONAME', co: 'COSEMAIL COEMAIL CO COUNTERSIGNINGOFFICER', login: 'LOGINEMAIL SIGNINEMAIL GOVEMAIL GOVSGEMAIL CES', login2: 'ICON', ip: 'IPHEADSEMAIL IPHEADEMAIL IPHEAD IP', duties: 'DUTIES DUTY', form: 'FORMCLASS FORMTEACHEROF' },
  students: { student_id: 'STUDENTID STUDENTCODE', name: 'STUDENTNAME NAME FULLNAME NAMEOFSTUDENT', class: 'CLASS FORMCLASS REGCLASS REGISTRATIONCLASS', index: 'INDEX INDEXNO INDEXNUMBER REGISTERNO REGNO CLASSINDEX', ft1: 'FT1NAME FT1 FORMTEACHER FORMTEACHER1', ft1_email: 'FT1EMAIL', ft2: 'FT2NAME FT2 FORMTEACHER2 COFORMTEACHER', ft2_email: 'FT2EMAIL' },
  calendar: { subject: 'SUBJECT TITLE SUMMARY EVENT', start_date: 'STARTDATE DATE', start: 'STARTTIME', end_date: 'ENDDATE', end: 'ENDTIME', allday: 'ALLDAYEVENT ALLDAY', note: 'DESCRIPTION DETAILS NOTES', where: 'LOCATION VENUE', private: 'PRIVATE', department: 'DEPARTMENT' },
  timetable: { name: 'TEACHER TEACHERNAME NAME', email: 'TEACHEREMAIL EMAIL', week: 'WEEK', day: 'DAY', start: 'START STARTTIME', end: 'END ENDTIME', kind: 'KIND', code: 'SUBJECTCODE', sec: 'SECLEVEL LEVEL', tg: 'TG TEACHINGGROUPAB', g: 'GLEVEL', form: 'FORMCLASS', cohorts: 'COHORTS', group: 'GROUPCODE TEACHINGGROUP' },
  groups: GROUPS,
}).map(([k, cols]) => [k, new Map(Object.entries(cols).flatMap(([c, words]) => words.split(' ').map(w => [w, c])))]));
export const MUST = { calendar: ['subject', 'start_date'], staff: ['name'], students: ['name', 'class'], timetable: ['name', 'week', 'day', 'start', 'end', 'code', 'sec', 'tg'] };

const columnsOf = (kind, row, saved = {}) => { const out = {}; row.forEach((h, i) => { const c = saved[`${kind}|${key(h)}`] ?? COLS[kind].get(key(h)); if (c && out[c] === undefined) out[c] = i; }); return out; };
/** What kind of list a sheet is, and which row holds its headings. */
export function recognise(rows, S, answers = {}) {
  const top = rows.slice(0, 20), best = f => top.reduce((b, r, i) => { const n = f(r); return n > b[0] ? [n, i] : b; }, [0, -1]);
  const own = Object.entries(S).find(([, T]) => T.columns.every(c => !c.need || rows[0]?.includes(c.name)) && rows[0].filter(Boolean).every(h => T.columns.some(c => c.name === h))); if (own) return { kind: 'own', table: own[0], at: 0 };
  const at = kind => best(r => { const c = columnsOf(kind, r, answers.columns); return MUST[kind].every(m => c[m] !== undefined) ? Object.keys(c).length : 0; });
  const cal = at('calendar'); if (cal[0]) return { kind: 'calendar', at: cal[1] };
  const t = at('timetable'); if (t[0]) return { kind: 'timetable', at: t[1] };
  const g = best(r => { const c = columnsOf('groups', r, answers.columns); return enough(c) ? Object.keys(c).length : 0; }); if (g[0]) return { kind: 'groups', at: g[1] };
  const b = blocks(rows, r => columnsOf('groups', r, answers.columns)); if (b) return { kind: 'groups', at: 0, ...b };
  try { const { at, columns } = readHeadings(rows, answers.headings); if (columns.filter(c => c.as === 'subject').length > 1) return { kind: 'combi', at }; } catch { /* no class and name together */ }
  const p = at('students'), s = at('staff'); if (p[0] && p[0] >= s[0]) return { kind: 'students', at: p[1] };
  return s[0] > 1 ? { kind: 'staff', at: s[1] } : { kind: '', at: Math.max(0, top.findIndex(r => r.filter(Boolean).length > 1)) };
}

/** Identity numbers are taken out before anything else looks at the sheet. */
function scrub(rows) {
  const gone = new Set(), dates = rows.slice(0, 20).some(r => { const k = r.map(key); return k.includes('SUBJECT') && k.includes('STARTDATE'); }); // “Sec 3 NRIC registration” in a calendar is the name of a day, not a number
  rows.forEach((r, i) => r.forEach((c, j) => { if (NRIC.test(tidy(c)) || !dates && i < 20 && PRIVATE.test(c) && c.length < 40) gone.add(j); }));
  return { rows: gone.size ? rows.map(r => r.map((c, j) => gone.has(j) ? '' : c)) : rows, gone: gone.size };
}
const newCode = (letter, used) => { let c; do c = letter + String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000 + 10000); while (used.has(c)); used.add(c); return c; };

/** The first timetable starts with the half year: Term 1 or Term 3, now on or next to come. */
const halfYear = (weeks, today) => { const now = weeks.filter(w => w.week_start <= today).at(-1), next = weeks.find(w => w.week_start > today), w = now && dayGap(now.week_start, today) < 7 ? now : next ?? now; if (!w) return today; const half = x => `${x.week_start.slice(0, 4)}${+x.term <= 2 ? 1 : 2}`; return weeks.find(x => half(x) === half(w)).week_start; };
const dayGap = (a, b) => (new Date(b) - new Date(a)) / 864e5;

/** One sheet against the tables. ready is false until every question has an answer and no line is in doubt. */
export function planSheet(sheet, tables, S, answers = {}, today, first = {}) {
  const T = new Proxy(tables, { get: (o, k) => o[k] ?? [] }), out = { name: sheet.name, kind: '', title: '', ops: [], sum: {}, ask: [], problems: [], notes: [], log: [] };
  const ask = (group, text, label, options, value) => { const had = answers[group]?.[text]; if (!out.ask.some(a => a.group === group && a.text === text)) out.ask.push({ group, text, label, options, value: had ?? value ?? '' }); return had ?? value; };
  const count = (what, n = 1) => { if (n) out.sum[what] = (out.sum[what] ?? 0) + n; }, done = () => { out.ready = !out.problems.length && out.ask.every(a => a.value !== '') && out.ops.length > 0; return out; };
  /** Compares by key: a new row is added, a different one changed, the rest left alone. */
  const put = (table, rows, what) => {
    const id = r => S[table].key.map(k => r[k]).join('|'), had = new Map(T[table].map(r => [id(r), r])), cols = S[table].columns.map(c => c.name), change = [];
    for (const r of rows) {
      const old = had.get(id(r)), full = Object.fromEntries(cols.map(c => [c, String(r[c] ?? old?.[c] ?? '')])), diff = old && cols.filter(c => (old[c] ?? '') !== full[c]); if (old && !diff.length) { if (what) count('same'); continue; }
      if (what) count(old ? r.active_to && !old.active_to ? 'ended' : 'changed' : 'added'); change.push(full);
      if (old) out.log.push({ action: 'change', table, record: id(r), before: diff.map(c => `${c}: ${old[c] ?? ''}`).join('; '), after: diff.map(c => `${c}: ${full[c]}`).join('; ') });
    }
    if (change.length) out.ops.push({ table, put: change });
  };
  const active = rows => rows.filter(r => !r.active_to || r.active_to >= today), yesterday = addDays(today, -1), LEFT = 'left', ends = old => old?.active_to >= today ? old.active_to : ''; // a last day still to come stays
  /* Someone marked as left who is in a new list: perhaps they are back, perhaps the list is older than the change. So it is asked */
  const returning = (rows, kind) => { const k = kind === 'staff' ? 'staff_id' : 'student_id', was = rows.filter(r => r.active_to && r.active_to < today), names = by(was, r => flat(r.name)); return (id, email, name, cls) => {
    const p = was.find(r => r[k] === id) ?? (email && was.find(r => [r.email, ...(r.login_email ?? '').split(';')].includes(email))) ?? (x => x?.length === 1 && !(email && x[0].email) && !(cls && x[0].class_id !== cls) ? x[0] : undefined)(names.get(flat(name))); if (!p) return undefined;
    return ask('back', p[k], `${p.name} left on ${p.active_to.split('-').reverse().map(Number).join('/')}, but is in this list. Are they back?`, [['no', 'No, they have left'], ['yes', 'Yes, they are back']], 'no') === 'yes' ? p : LEFT; }; };
  const missing = (rows, noun, name) => { // people who were here, and are not in the new list
    if (!rows.length) return []; const v = ask('missing', noun, `${rows.length} ${noun}${rows.length > 1 ? 's' : ''} already here ${rows.length > 1 ? 'are' : 'is'} not in this list: ${rows.slice(0, 6).map(name).join(', ')}${rows.length > 6 ? ` and ${rows.length - 6} more` : ''}`, [['keep', 'Keep them'], ['end', 'They have left']]);
    return v === 'end' ? rows.map(r => ({ ...r, active_to: r.active_from > yesterday ? r.active_from : yesterday })) : [];
  };

  if (sheet.html !== undefined) {
    out.kind = 'brief'; out.title = KINDS.brief;
    try { const b = readBrief(sheet.html, today); const old = T.brief_items.filter(x => x.week_start === b.week_start && (x.of_day ?? '') === b.of_day), rest = T.brief_items.filter(x => x.week_start === b.week_start && (x.of_day ?? '') !== b.of_day).map(x => ({ of_day: '', pose: '', ...x })); // a brief for one day sits next to the weekly one
      out.ops.push({ table: 'brief_items', where: { week_start: b.week_start }, put: [...rest, ...b.items] }); count(old.length ? 'lines replaced' : 'lines added', b.items.filter(i => i.kind !== 'comic').length); out.week = b.week_start; out.day = b.of_day; if (b.items.some(i => i.kind === 'comic')) out.notes.push('The comic is in it too.'); if (b.items.some(i => i.kind === 'do' && !i.end_date)) out.notes.push('Where a task has no date written as “by Mon 19 Oct”, it is shown with no due date.'); } catch (e) { out.problems.push({ why: e.message }); }
    return done();
  }
  if (sheet.left?.length) out.notes.push(`${sheet.left.length} box${sheet.left.length > 1 ? 'es' : ''} could not be read and ${sheet.left.length > 1 ? 'were' : 'was'} left out: ${sheet.left.slice(0, 3).join('; ')}.`);
  let { rows, gone } = scrub(sheet.rows); if (gone) out.notes.push(`${gone} column${gone > 1 ? 's hold' : ' holds'} NRIC or similar numbers. ${gone > 1 ? 'They were' : 'It was'} not read. Please remove ${gone > 1 ? 'them' : 'it'} from the file.`);
  const r0 = recognise(rows, S, answers); rows = r0.rows ?? rows; const kind = r0.kind || answers.kind?.[sheet.name] || '', at = r0.at; out.kind = kind; out.title = kind === 'own' ? cap(r0.table.replace(/_/g, ' ')) : KINDS[kind] ?? '';
  if (!r0.kind) {
    const v = ask('kind', sheet.name, 'What is this list?', [['staff', KINDS.staff], ['students', KINDS.students], ['none', 'Something else: leave it out']]);
    if (v === 'none') { out.kind = 'none'; out.title = 'Left out'; return { ...out, ready: true }; } if (!v) return done();
    for (const m of MUST[v]) if (columnsOf(v, rows[at], answers.columns)[m] === undefined) { // which column holds it
      const v2 = ask('column', `${sheet.name}|${m}`, `Which column holds the ${v === 'staff' ? 'staff' : 'student'} ${m}?`, rows[at].map((h, i) => [String(i), tidy(h) || `Column ${i + 1}`]).filter(([i]) => rows.slice(at + 1).some(r => tidy(r[i])))); if (!v2) return done();
    }
  }
  const cols = MUST[kind] || kind === 'groups' ? columnsOf(kind, rows[at], answers.columns) : {}; for (const [k, i] of Object.entries(answers.column ?? {})) { const [n, m] = k.split('|'); if (n === sheet.name && cols[m] === undefined) cols[m] = +i; }
  const cell = (r, c) => cols[c] === undefined ? '' : tidy(r[cols[c]]), body = rows.slice(at + 1).map((r, i) => [[...r], r0.line?.[i + 1] ?? at + i + 2]).filter(([r]) => r.some(c => tidy(c)));

  /* Finding a person in the staff list: by email first, then by name, with or without the title */
  const finder = list => { const e = new Map(list.filter(s => s.email).map(s => [s.email.toLowerCase(), s])), n = by(list, s => flat(s.name)), t = by(list, s => flat(s.timetable_name)), b = by(list, s => bare(s.name)); return (...v) => { for (const x of v.filter(Boolean)) { const hit = e.get(x.toLowerCase()); if (hit) return hit; for (const m of [n.get(flat(x)), t.get(flat(x)), b.get(bare(x))]) if (m?.length === 1) return m[0]; } }; };
  /** '1-3' does not say TG A or TG B, so a person says which class it is, once. */
  const classFor = raw => {
    const c = className(raw); if (c) return c; const lv = key(raw).match(/[1-5]/)?.[0], no = key(raw).match(/(\d)$/)?.[1], known = T.classes.map(x => x.class_id).filter(x => x[0] === lv).sort(), guess = lv && no ? [`${lv}A${no}`, `${lv}B${no}`] : [], plainNo = tidy(raw).match(/^(?:S(?:EC)?\s*)?([1-5])\s*-\s*(\d)$/i);
    // School Cockpit may write 1-1 to 1-9. One answer settles every class in the file, and is kept for next time
    if (plainNo && known.length > 1 && !answers.classes?.[tidy(raw)] && known.some(x => x[1] === 'B')) { const b = known.findIndex(x => x[1] === 'B') + 1, how = ask('classes', '*', `This file writes classes as “${tidy(raw)}”. Do the numbers follow the order of our classes?`, [['order', `Yes: ${lv}-1 is ${known[0]}, ${lv}-${b} is ${known[b - 1]}, and so on`], ['each', 'No: ask me about each class']]); if (!how) return undefined; if (how === 'order' && known[plainNo[2] - 1]) return known[plainNo[2] - 1]; }
    return ask('classes', tidy(raw), `Which class is “${tidy(raw)}”?`, [...new Set([...guess, ...known])].map(x => [x, x]).concat([['-', 'Leave this class out']]));
  };

  /* Who sits in each group, from a file: next is group_id to a set of student codes. Used for a file of groups and for a subject sheet with group codes in it */
  const seat = (db, next, first) => {
    const sits = g => new Set((db.roll.get(g) ?? []).map(m => m.student_id).filter(s => !db.left(s))), like = (g, x) => { const h = sits(g); return h.size === x.size && [...x].every(s => h.has(s)); }, checked = [...next].filter(([g, x]) => x.size && checkOf(db, g) && !like(g, x));
    const over = checked.length ? ask('lists', '*', `${checked.length} of these lists ${checked.length > 1 ? 'are' : 'is'} different from what the teacher has checked: ${checked.slice(0, 4).map(([g]) => groupTitle(db, db.groups.get(g))).join('; ')}${checked.length > 4 ? ` and ${checked.length - 4} more` : ''}`, [['keep', 'Keep what the teacher checked'], ['new', 'Use this file, and ask the teacher to check again']], 'keep') : 'keep'; if (over === 'keep') for (const [g] of checked) next.delete(g);
    /* A list that its teacher has checked stays as it is, so its students are left out of any other list at the same time. Two teachers of one group in the file teach it together */
    let gave = 0; for (const [g, x] of next) for (const s of x) if ((db.memberOf.get(s) ?? []).some(m => m.group_id !== g && !next.has(m.group_id) && checkOf(db, m.group_id) && db.meetTogether(g, m.group_id, today))) { x.delete(s); gave++; }
    first?.();
    for (const [g, x] of next) { if (!x.size) continue; if (like(g, x)) { count('same'); continue; } const had = db.roll.get(g) ?? []; out.ops.push({ table: 'group_members', where: { group_id: g }, put: [...x].map(s => had.find(m => m.student_id === s) ?? { group_id: g, student_id: s, active_from: '', active_to: '' }) }); if (checkOf(db, g)) out.ops.push({ table: 'group_checks', where: { group_id: g }, put: [] }); count('lists new or different'); }
    if (gave) out.notes.push(`${gave} name${gave > 1 ? 's were' : ' was'} left out of a list, because a teacher has checked them into another group at the same time.`);
  };

  if (kind === 'staff') {
    const list = active(T.staff), look = finder(list), mails = new Set(body.map(([r]) => cell(r, 'email').toLowerCase()).filter(Boolean)), used = new Set(T.staff.map(s => s.staff_id)), names = new Map(T.subjects.flatMap(s => [[key(s.subject_code), s.subject_code], [key(s.name), s.subject_code]])), code = v => names.get(key(v)) ?? KNOWN.get(key(v)), // a name alone is not enough when that person is in the file under their own address
      find = (email, name) => { const p = look(email, name), own = p?.email.toLowerCase(); if (p) return email && own && own !== email && mails.has(own) ? undefined : p; const w = wordsOf(name, email), near = list.filter(s => !s.email && !s.login_email && s.type !== 'leader' && wordsOf(s.name).size > 1 && within(wordsOf(s.name), w)); return near.length === 1 ? near[0] : undefined; /* someone first met in the timetable, by a short name */ }, seen = new Set(), next = [], first = !T.staff.some(s => s.email || s.login_email), back = returning(T.staff, 'staff'), noType = [], odd = new Set(), form = new Map(), mine = [], deploy = roleColumns(rows[at]), badMail = [];
    // an address on two lines belongs to the person whose name it holds. The other line keeps its person and loses the address
    const holders = new Map(), notTheirs = []; for (const [r, line] of body) for (const c of ['email', 'login', 'login2']) { const m = cell(r, c).toLowerCase(); if (m && cell(r, 'name')) holders.set(m, [...(holders.get(m) ?? []).filter(x => x.line !== line), { r, line, fit: [...wordsOf(cell(r, 'name'))].filter(x => wordsOf(m).has(x)).length }]); }
    for (const [m, who] of holders) if (who.length > 1) { const best = Math.max(...who.map(x => x.fit)), right = who.filter(x => x.fit === best); if (right.length > 1) continue; for (const x of who) if (x !== right[0]) { for (const c of ['email', 'login', 'login2']) if (cell(x.r, c).toLowerCase() === m) x.r[cols[c]] = ''; if (!notTheirs.some(n => n.line === x.line)) notTheirs.push({ line: x.line, name: cell(x.r, 'name'), of: cell(right[0].r, 'name') }); } }
    for (const x of notTheirs) out.notes.push(`Line ${x.line}: the address of ${x.name} belongs to ${x.of}, so it was left out. Please correct it in the file.`);
    for (const [r, line] of body) {
      const name = cell(r, 'name'); if (!name) continue; const email = cell(r, 'email').toLowerCase(), id = cell(r, 'staff_id').toUpperCase(), old = list.find(s => s.staff_id === id) ?? find(email, name) ?? back(id, email, name); if (old === LEFT) continue;
      if (email && !fits('email', email)) { out.problems.push({ line, why: `“${email}” is not an email address` }); continue; }
      const staff_id = old?.staff_id ?? (fits('id', id) && !used.has(id) ? (used.add(id), id) : newCode('S', used)); if (seen.has(staff_id)) { out.problems.push({ line, why: `${name} is in the list twice` }); continue; } seen.add(staff_id);
      const post = cell(r, 'post') || cell(r, 'role') || old?.post || '', t = cell(r, 'type').toLowerCase(), type = fits('one of teacher, leader, office, support, relief', t) ? t : /principal/i.test(post) ? 'leader' : OFFICE.test(post) ? 'office' : SUPPORT.test(post) && !/^(HOD|SH)\b/.test(post) ? 'support' : /relief/i.test(cell(r, 'department')) ? 'relief' : old?.type || (noType.push(name), 'teacher');
      const subjects = [...new Set([cell(r, 's1'), cell(r, 's2')].flatMap(v => v.split(/[;,]/)).map(v => code(v)).filter(Boolean))].join(';');
      const said = first ? cell(r, 'duties') : '', duties = ['master', 'data', 'exam', 'relief', 'gate', 'emergency'].filter(d => new RegExp(d, 'i').test(said)).join(';'); if (said && !duties) odd.add(said);
      const where = cell(r, 'form'), part = where.match(/^S(?:EC)?\s*([1-5])\s*(AB|A|B)$/i); if (part) mine.push({ staff_id, kind: 'level', team: `Sec ${part[1]}${part[2].length > 1 ? '' : ` TG ${part[2].toUpperCase()}`}`, area: '', role: 'Member' });
      else if (!LEFT_OUT.test(where)) { const c = classFor(where); if (c && c !== '-') form.set(c, [...(form.get(c) ?? []), staff_id]); }
      for (const c of deploy) for (const x of rolesIn(c, r)) if (!mine.some(m => m.staff_id === staff_id && m.kind === x.kind && m.team === x.team)) mine.push({ staff_id, ...x });
      const others = [cell(r, 'login'), cell(r, 'login2')].map(x => x.toLowerCase()).filter(Boolean), good = others.filter(x => fits('email', x) && GOV.test(x) && x !== email); others.filter(x => !(fits('email', x) && GOV.test(x))).forEach(() => badMail.push(line));
      next.push({ r, line, row: { staff_id, name, duties: first && cols.duties !== undefined ? duties : old?.duties || '', email: email || old?.email || '', login_email: [...new Set(good)].join(';') || old?.login_email || '', department: cell(r, 'department') || old?.department || '', post, type, subjects: subjects || old?.subjects || '', timetable_name: cell(r, 'timetable_name') || old?.timetable_name || name, active_from: old ? old.active_from : today, active_to: ends(old) } });
    }
    if (cols.duties !== undefined && !first && body.some(([r]) => cell(r, 'duties'))) out.notes.push('Admin roles are given on the Admin Roles page now, so the Duties column was not read.');
    if (first && cols.duties === undefined) { // the first list, with no Duties column: the committee for assessment runs Exam Admin. After that, the Admin Roles page decides
      const team = mine.filter(m => m.kind === 'committee' && /academic administration|assessment/i.test(m.team)), ids = new Set(team.map(m => m.staff_id)); let n = 0; for (const { row } of next) if (ids.has(row.staff_id) && !row.duties.includes('exam')) { row.duties = [row.duties, 'exam'].filter(Boolean).join(';'); n++; }
      if (n) out.notes.push(`${n} people in ${team[0].team} may now run Exam Admin. The Principal can change this on the Admin Roles page.`);
    }
    const here = [...next.map(n => n.row), ...list.filter(s => !seen.has(s.staff_id))], all = finder(here), posts = by(here, s => postKey(s.post)), lost = new Set(), open = new Set(), newcomers = new Map();
    /* The deployment list leaves out the Principal and Vice Principals. They are added here once, and stay */
    const addLeader = v => { if (newcomers.has(v)) return newcomers.get(v); const name = tidy(ask('add', `${v}|name`, `Name of “${v}”`, 'text')), mail = tidy(ask('add', `${v}|email`, `Address that “${v}” signs in with`, 'text')).toLowerCase(); if (!name || !mail) return undefined; if (!fits('email', mail) || !GOV.test(mail)) { out.problems.push({ why: `“${mail}” is not a school or government address` }); return undefined; }
      const staff_id = newCode('S', used), school = mail.endsWith('@btyss.moe.edu.sg'), p = { staff_id, name, duties: '', email: school ? mail : '', login_email: school ? '' : mail, department: '', post: /^P$/i.test(v) ? 'Principal' : /^VP/i.test(v) ? 'Vice Principal' : v, type: /^V?P\b/i.test(v) ? 'leader' : 'teacher', subjects: '', timetable_name: name, active_from: today, active_to: '' }; next.push({ r: [], line: 0, row: p }); here.push(p); newcomers.set(v, p); (out.made ??= {})[`posts|${v}`] = staff_id; return p; };
    // by email or name, then by post. A post nobody holds is asked about once
    const officer = v => { const hit = all(v); if (hit) return hit; const k = postKey(v), p = posts.get(k); if (p?.length === 1) return p[0]; const vp = v.match(/^VP\s+(.+)$/i), v2 = vp && here.filter(s => (s.type === 'leader' || /^VP/i.test(s.post)) && flat(s.name).split(' ').includes(flat(vp[1]))); if (v2?.length === 1) return v2[0]; if (k === 'PRINCIPAL') { const p1 = here.filter(s => /^principal$/i.test(s.post)); if (p1.length === 1) return p1[0]; } if (v.includes('@') || !/^(P|VP|HOD|SH|LH|YH|AYH|SSD)\b/i.test(v)) return undefined; open.add(tidy(v)); const a = ask('posts', tidy(v), `Who is “${tidy(v)}”? ${body.filter(([r]) => cell(r, 'ro') === v).length} report to this post.`, [['new', 'Not in this list: add them'], ...[...here].sort((a, b) => a.name.localeCompare(b.name)).map(s => [s.staff_id, s.name]), ['-', 'Leave it blank for now']], /^V?P\b/i.test(v) ? 'new' : undefined); return a === 'new' ? addLeader(tidy(v)) : here.find(s => s.staff_id === a); };
    for (const { r, row } of [...next]) for (const [c, to] of [['ro', 'ro_id'], ['co', 'co_id'], ['ip', 'ip_id']]) if (cell(r, c)) { const p = officer(cell(r, c)); if (p) row[to] = p.staff_id === row.staff_id && to !== 'ip_id' ? '' : p.staff_id; else if (!open.has(tidy(cell(r, c)))) lost.add(cell(r, c)); }
    if (cols.ip === undefined) { // no IP Head column: the Head of Department whose post names the department
      const words = d => String(d).replace(/&/g, ' ').split(/\s+/).filter(Boolean), short = d => words(d).map(w => w[0]).join('').toUpperCase(), heads = here.filter(s => /^HOD\//i.test(s.post)).map(s => [s, key(s.post.slice(4))]), headOf = d => heads.find(([, k]) => k === key(d) || k === short(d) || k.length > 3 && key(d).startsWith(k))?.[0]; let n = 0;
      for (const { row } of next) { const had = T.staff.find(s => s.staff_id === row.staff_id)?.ip_id, h = !had && row.type === 'teacher' && headOf(row.department); if (h) { row.ip_id = h.staff_id; n++; } }
      if (n) out.notes.push(`This list has no IP Head column, so ${n} teachers take the Head of Department of their department.`);
    }
    const bosses = next.some(n => n.row.type === 'leader' && n.r.length) ? [] : list.filter(s => s.type === 'leader' && !seen.has(s.staff_id)); if (bosses.length) out.notes.push(`This list has no Principal or Vice Principals, so ${bosses.map(s => s.name).join(', ')} stay as they are.`);
    const met = list.filter(s => !seen.has(s.staff_id) && !bosses.includes(s) && s.timetable_name && !s.email && !s.login_email); if (met.length) out.notes.push(`${met.slice(0, 6).map(s => s.name).join(', ')}${met.length > 6 ? ` and ${met.length - 6} more` : ''}: in the timetable, but not in this list. Kept as they are.`);
    const left = missing(list.filter(s => !seen.has(s.staff_id) && !bosses.includes(s) && !met.includes(s)), 'staff member', s => s.name); put('staff', [...next.map(n => n.row), ...left], true);
    if (form.size) put('classes', [...form].map(([class_id, who]) => { const c = T.classes.find(x => x.class_id === class_id), had = [c?.ft1_id, c?.ft2_id].filter(x => who.includes(x)), [ft1_id = '', ft2_id = ''] = [...new Set([...had, ...who])]; return { class_id, ft1_id, ft2_id }; }));
    if (deploy.length) { const known = new Set(next.map(n => n.row.staff_id)), all2 = [...mine, ...T.roles.filter(r => !known.has(r.staff_id))]; out.ops.push({ table: 'roles', where: {}, put: all2 }); count('roles', mine.length); if (JSON.stringify(all2.map(r => Object.values(r).sort()).sort()) === JSON.stringify(T.roles.map(r => Object.values(r).sort()).sort())) { out.ops.pop(); delete out.sum.roles; } }
    if (badMail.length) out.notes.push(`${badMail.length} address${badMail.length > 1 ? 'es are' : ' is'} not a school or government address, so ${badMail.length > 1 ? 'they were' : 'it was'} left out: line ${badMail.slice(0, 8).join(', ')}.`);
    if (odd.size) out.notes.push(`Duties not understood: ${[...odd].slice(0, 4).join(', ')}. Use Master, Data, Exam or Relief.`);
    const ro = new Map(next.map(n => [n.row.staff_id, n.row.ro_id])), loop = next.filter(n => n.row.ro_id && ro.get(n.row.ro_id) === n.row.staff_id).map(n => n.row.name);
    if (loop.length) out.notes.push(`${loop.join(' and ')} report to each other, so the Org Chart cannot place them.`); if (lost.size) out.notes.push(`${lost.size} officer${lost.size > 1 ? 's are' : ' is'} not in the list: ${[...lost].slice(0, 5).join(', ')}.`);
    const blank = next.filter(n => !n.row.email).length; if (blank) out.notes.push(`${blank} ${blank > 1 ? 'have' : 'has'} no email.`); if (noType.length === next.length) out.notes.push('The list does not say who is a leader or in the General Office, so everyone is read as a teacher. A Designation column fixes this.');
    if (rows[at].some(h => /^(Odd|Even)(Mon|Tue|Wed|Thu|Fri)/i.test(h))) out.notes.push('The period columns have no start and end times, so the lessons were not read from this file. Load the lessons list for those.');
  }

  if (kind === 'students') {
    const list = active(T.students), name = new Map(T.student_names.map(n => [n.student_id, n.name])), ids = new Map(list.map(s => [s.student_id, s])), inClass = by(list, s => `${flat(name.get(s.student_id))}|${s.class_id}`), anywhere = by(list, s => flat(name.get(s.student_id))), used = new Set(T.students.map(s => s.student_id));
    const find = finder(active(T.staff)), back = returning(T.students.map(s => ({ ...s, name: name.get(s.student_id) })), 'student'), put1 = [], names = [], seen = new Set(), classes = new Map(), noFt = new Set(), lines = [];
    for (const [r, line] of body) { const n = cell(r, 'name'), c = cell(r, 'class'); if (!n) continue; if (!c) { out.problems.push({ line, why: 'this student has no class' }); continue; } const cls = classFor(c); if (!cls || cls === '-') continue; lines.push({ r, line, n, cls, ix: cell(r, 'index').replace(/\D/g, ''), id: cell(r, 'student_id') }); }
    const inFile = by(lines, x => flat(x.n)), twins = by(lines, x => `${flat(x.n)}|${x.cls}`);
    for (const x of lines) {
      const same = twins.get(`${flat(x.n)}|${x.cls}`).length > 1; if (same && !x.id && (!x.ix || twins.get(`${flat(x.n)}|${x.cls}`).filter(y => y.ix === x.ix).length > 1)) { out.problems.push({ line: x.line, why: `two students are called ${x.n} in ${x.cls}. Add their index numbers` }); continue; }
      let old = ids.get(x.id); if (!old) { const here = inClass.get(`${flat(x.n)}|${x.cls}`) ?? [], moved = anywhere.get(flat(x.n)) ?? []; old = here.length === 1 && !same ? here[0] : here.length ? here.find(s => s.index_no === x.ix) : moved.length === 1 && inFile.get(flat(x.n)).length === 1 ? moved[0] : undefined; }
      old ??= back(x.id, '', x.n, inFile.get(flat(x.n)).length === 1 ? undefined : x.cls); if (old === LEFT) continue;
      const student_id = old?.student_id ?? (fits('id', x.id) && !used.has(x.id) ? (used.add(x.id), x.id) : newCode('B', used)); if (seen.has(student_id)) { out.problems.push({ line: x.line, why: `${x.n} is in the list twice` }); continue; } seen.add(student_id);
      if (old && old.class_id !== x.cls) count('in a new class'); put1.push({ student_id, class_id: x.cls, index_no: x.ix || (old?.class_id === x.cls ? old.index_no : ''), active_from: old ? old.active_from : today, active_to: ends(old) }); names.push({ student_id, name: x.n });
      const k = classes.get(x.cls) ?? { class_id: x.cls }; for (const f of ['ft1', 'ft2']) if (!k[f + '_id'] && (cell(x.r, f) || cell(x.r, f + '_email'))) { const p = find(cell(x.r, f + '_email'), cell(x.r, f)); if (p) k[f + '_id'] = p.staff_id; else noFt.add(cell(x.r, f) || cell(x.r, f + '_email')); } classes.set(x.cls, k);
    }
    const left = missing(list.filter(s => classes.has(s.class_id) && !seen.has(s.student_id)), 'student', s => name.get(s.student_id) ?? s.student_id);
    put('classes', [...classes.values()]); put('students', [...put1, ...left], true); put('student_names', names);
    if (noFt.size) out.notes.push(T.staff.length ? `Form teachers not in the staff list: ${[...noFt].slice(0, 5).join(', ')}${noFt.size > 5 ? ` and ${noFt.size - 5} more` : ''}.` : 'Load the staff list first, so that form teachers can be matched.');
    if (rows[at].some(h => key(h) === 'INSTANCE')) out.notes.push('The Instance column was not read. The app counts late arrivals itself.');
  }

  /* This file has names and classes, so a class with no students yet is started from it. A class that has its list is only matched, so that a name spelt another way does not become a second student. */
  const newClasses = (list, names) => {
    const { columns } = readHeadings(rows, answers.headings), at1 = as => columns.find(c => c.as === as)?.i ?? -1, n = at1('name'), k = at1('class'), id = at1('id'), has = new Set(list.map(s => s.class_id)), used = new Set(T.students.map(s => s.student_id)), made = [], twice = new Set(); if (n < 0) return;
    for (const r of rows.slice(at + 1)) { const name = tidy(r[n]), cls = name && tidy(r[k]) ? classFor(tidy(r[k])) : ''; if (!cls || cls === '-' || has.has(cls)) continue; const who = `${flat(name)}|${cls}`; if (twice.has(who)) continue; twice.add(who); const code = tidy(r[id]), student_id = fits('id', code) && !used.has(code) ? (used.add(code), code) : newCode('B', used); made.push({ student_id, class_id: cls, index_no: '', active_from: today, active_to: '' }); names.set(student_id, name); }
    if (!made.length) return; const classes = [...new Set(made.map(s => s.class_id))].sort(); list.push(...made); put('classes', classes.map(class_id => ({ class_id }))); put('students', made); put('student_names', made.map(s => ({ student_id: s.student_id, name: names.get(s.student_id) })));
    out.notes.push(`No student list is here yet for ${classes.length > 6 ? `${classes.length} classes` : classes.join(', ')}, so ${made.length} student${made.length > 1 ? 's were' : ' was'} taken from this file. Load the student list later for index numbers and form teachers.`);
  };

  if (kind === 'combi') {
    const list = active(T.students), names = new Map(T.student_names.map(n => [n.student_id, n.name]));
    newClasses(list, names); const heads = readHeadings(rows, answers.headings).columns, at1 = as => heads.find(x => x.as === as)?.i ?? -1, rooms = {}; for (const [r] of body) { const raw = tidy(r[at1('class')]); if (raw && tidy(r[at1('name')]) && !className(raw) && rooms[raw] === undefined) { const v = classFor(raw); if (v) rooms[raw] = v === '-' ? '' : v; } }
    const goneBy = new Set(T.students.filter(s => s.active_to && s.active_to < today).map(s => `${flat(names.get(s.student_id))}|${s.class_id}`)), hereBy = new Set(list.map(s => `${flat(names.get(s.student_id))}|${s.class_id}`)), passed = new Set(), roomOf = v => rooms[tidy(v)] ?? className(v);
    for (const [r, line] of body) { const who = `${flat(r[at1('name')])}|${roomOf(r[at1('class')])}`; if (goneBy.has(who) && !hereBy.has(who)) passed.add(line - 1); } if (passed.size) out.notes.push(`${passed.size} student${passed.size > 1 ? 's' : ''} in this file ${passed.size > 1 ? 'have' : 'has'} left the school, so ${passed.size > 1 ? 'they were' : 'the line was'} passed over.`);
    const c = readCombi(rows.map((r, i) => passed.has(i) ? [] : r), list.map(s => ({ ...s, name: names.get(s.student_id) })), { headings: answers.headings, classes: rooms });
    for (const h of c.ask) ask('headings', h, `Which subject is “${h}”?`, [...T.subjects.map(s => [s.subject_code, s.name]), ['', '']].filter(x => x[0]).concat([['-', 'Not a subject: leave it out']]));
    const out1 = (answers.classes && Object.entries(answers.classes).filter(([, v]) => v === '-').map(([k]) => k)) || [];
    out.problems.push(...c.problems.filter(p => !out1.length || !out1.includes(tidy(rows[p.line - 1]?.[readHeadings(rows, answers.headings).columns.find(x => x.as === 'class')?.i]))));
    const mine = by(T.student_subjects.filter(r => !r.active_to || r.active_to >= today), r => r.student_id), now = by(c.rows, r => r.student_id), next = [];
    for (const [id, got] of now) { const had = mine.get(id) ?? []; for (const r of got) next.push({ ...r, active_from: had.find(h => h.subjects === r.subjects)?.active_from ?? (had.length ? today : ''), active_to: '' }); for (const h of had) if (!got.some(r => r.subjects === h.subjects)) { const other = c.marksOnly.length > 0; if (!other) next.push({ ...h, active_to: yesterday }); } }
    put('student_subjects', next, true); out.students = c.students; if (c.marksOnly.length) out.notes.push(`These subjects have marks in the file but no column to say who takes them: ${c.marksOnly.join(', ')}. What is already here for them is kept.`);
    if (c.seats.length) {
      const db = open(Object.fromEntries(Object.keys(S).map(t => [t, T[t]]))), next = new Map(), odd = new Set(), of = new Map(); db.today = today; for (const g of db.groupsNow(today).meets.keys()) for (const x of codesOf(db.groups.get(g))) of.set(x, [...(of.get(x) ?? []), g]);
      if (!T.lessons.length) out.notes.push('The group codes in this file were not used. Load the timetable first, then this file again.');
      else { for (const { student_id, code } of c.seats) { const gs = of.get(code); if (!gs) odd.add(code); for (const g of gs ?? []) next.set(g, (next.get(g) ?? new Set()).add(student_id)); } seat(db, next); if (odd.size) out.notes.push(`${odd.size} group code${odd.size > 1 ? 's are' : ' is'} not in the timetable: ${[...odd].slice(0, 6).join(', ')}${odd.size > 6 ? ` and ${odd.size - 6} more` : ''}.`); if (next.size) out.notes.push('Each teacher is then asked to look through their lists and say that they are right.'); }
    }
    if (c.leftOut) out.notes.push(`${c.leftOut} other column${c.leftOut > 1 ? 's' : ''}, marks included, ${c.leftOut > 1 ? 'were' : 'was'} not read.`);
  }

  if (kind === 'timetable') {
    if (!T.staff.length) { out.problems.push({ why: 'Load the staff list first, so that teachers can be matched.' }); return done(); }
    const find = finder(active(T.staff)), current = T.timetables.find(x => x.valid_from <= today && (!x.valid_to || today <= x.valid_to)) ?? T.timetables.at(-1), from = ask('from', sheet.name, 'From which date does this timetable apply?', 'date', !T.timetables.length ? halfYear(T.weeks, today) : current && (current.valid_from > today || !T.lessons.some(l => l.timetable_id === current.timetable_id)) ? current.valid_from : T.weeks.find(w => w.week_start >= today)?.week_start ?? today); if (!from) return done(); // a timetable that has not started yet is corrected; one in use changes on the next school Monday
    const same = T.timetables.find(x => x.valid_from === from), id = same?.timetable_id ?? `TT-${from}`, codes = new Set(T.subjects.map(s => s.subject_code)), groups = new Map(), lessons = [], seen = new Set(), met = new Map(), learnt = new Map(), alike = [], staff = active(T.staff), taken = new Set(body.map(([r]) => find(cell(r, 'email'), cell(r, 'name'))?.staff_id).filter(Boolean)), usedId = new Set(T.staff.map(s => s.staff_id)), taught = new Map();
    /* Who a name in the timetable is. A short name is matched by its words. A name nobody has is a new person */
    const person = (who, email) => {
      const p = find(email, who); if (p) return p; const w = wordsOf(who), all = s => wordsOf(s.name, s.email, s.login_email), free = staff.filter(s => !taken.has(s.staff_id)), first = [...w].find(x => x.length > 3), had = answers.people?.[who || email];
      // the same name spaced another way; every word of one in the other; or a single name that only one person in the school has
      const alike1 = [free.filter(s => key(bare(s.name)) === key(bare(who))), w.size > 1 ? free.filter(s => within(w, all(s))) : staff.filter(s => within(w, all(s))), free.filter(s => wordsOf(s.name).size > 1 && within(wordsOf(s.name), w))].find(x => x.length) ?? [], sure = alike1.length === 1 && !taken.has(alike1[0].staff_id);
      const near = alike1.length ? alike1 : first ? free.filter(s => s.type === 'teacher' && [...all(s)].some(x => x === first || w.size === 1 && x.includes(first))) : []; // only a guess: it is asked
      if (sure && !had) { alike.push(`${who} is ${near[0].name}`); taken.add(near[0].staff_id); learnt.set(near[0].staff_id, who); return near[0]; }
      const v = ask('people', who || email, `Who is “${who || email}” in the timetable?`, [['new', 'Someone new: add them'], ...[...staff].sort((a, b) => a.name.localeCompare(b.name)).map(s => [s.staff_id, s.name]), ['-', 'Leave these lessons out']], near.length === 1 ? near[0].staff_id : undefined); if (!v || v === '-') return undefined;
      if (v !== 'new') { const q = staff.find(s => s.staff_id === v); if (q && who) learnt.set(q.staff_id, who); return q; }
      const name = /[a-z]/.test(who) ? who : who.toLowerCase().replace(/(^|[ '-])([a-z])/g, (m, a, b) => a + b.toUpperCase()), staff_id = newCode('S', usedId), q = { staff_id, name: name || email, email: fits('email', email) ? email.toLowerCase() : '', post: 'Teacher', type: 'teacher', timetable_name: who, active_from: today, active_to: '' }; put('staff', [q]); staff.push(q); (out.made ??= {})[`people|${who || email}`] = staff_id; out.notes.push(`${q.name} is new, so they were added to the staff list from the timetable. Their address comes with the next staff list.`); return q;
    };
    for (const [r, line] of body) {
      const who = cell(r, 'name'), email = cell(r, 'email'); if (!who && !email) continue; const k0 = `${who}|${email}`; if (!met.has(k0)) met.set(k0, person(who, email)); const p = met.get(k0); if (!p) continue;
      const start = clock(cell(r, 'start')), end = clock(cell(r, 'end')), week = /^e/i.test(cell(r, 'week')) ? 'Even' : /^o/i.test(cell(r, 'week')) ? 'Odd' : '', day = cap(cell(r, 'day').slice(0, 3).toLowerCase()); if (!start || !end || start >= end || !week || !fits('one of Mon, Tue, Wed, Thu, Fri', day)) { out.problems.push({ line, why: 'the week, day or time cannot be read' }); continue; }
      const row = { timetable_id: id, week, day, start, end, kind: 'lesson', group_id: '', staff_id: p.staff_id, room_id: '', title: '' }, k = [week, day, start, p.staff_id].join(); if (seen.has(k)) { out.problems.push({ line, why: `${who} has two lessons at this time` }); continue; } seen.add(k);
      if (/^school$/i.test(cell(r, 'kind'))) Object.assign(row, { kind: 'school', title: cell(r, 'code') });
      else {
        const own = (p.subjects ?? '').split(';').find(x => ['CL', 'ML', 'TL'].includes(x)), tongue = { MT: own, HMT: own && { CL: 'HC', ML: 'HM', TL: 'HT' }[own] }, subjects = [...new Set(cell(r, 'code').split(/[/;]/).map(x => x.trim()).filter(Boolean).map(x => tongue[x] ?? (codes.has(x) ? x : ask('headings', x, `Which subject is “${x}”?`, T.subjects.map(s => [s.subject_code, s.name]).concat([['-', 'Leave these lessons out']])))))]; if (subjects.some(x => !x || x === '-')) continue;
        const school = cell(r, 'group').replace(/;/g, '/'), whole = cell(r, 'cohorts'), cohorts = whole ? whole.split(';') : [...new Set(cell(r, 'sec').split(/[/;]/).flatMap(l => l.trim() === '5' ? ['5A'] : (cell(r, 'tg') || 'A/B').split(/[/;]/).map(t => l.trim() + t.trim())))].sort(), g_level = subjects.every(x => TONGUE.has(x)) ? '' : cell(r, 'g').replace(/\//g, ';'), form = className(cell(r, 'form'));
        if (!cohorts.every(c => fits('cohorts', c)) || g_level && !fits('one of G1, G2, G3, G3;G2', g_level)) { out.problems.push({ line, why: 'the level or TG cannot be read' }); continue; }
        for (const x of subjects) taught.set(p.staff_id, (taught.get(p.staff_id) ?? new Map()).set(x, (taught.get(p.staff_id)?.get(x) ?? 0) + 1));
        row.group_id = school ? school.replace(/\//g, '.') : form ? `${subjects.join('.')}-${form}` : [subjects.join('.'), cohorts.join('.'), g_level.replace(/;/g, '.'), p.staff_id].filter(Boolean).join('-'); groups.set(row.group_id, { group_id: row.group_id, school_code: school || undefined, subjects: subjects.join(';'), g_level, cohorts: cohorts.join(';'), class_id: form });
      }
      lessons.push(row);
    }
    // the lessons it would replace. A file that holds the same lessons as the timetable in use changes nothing
    const line1 = l => [l.week, l.day, l.start, l.end, l.staff_id, l.title || l.group_id].join('|'), was = T.lessons.filter(l => l.timetable_id === (same ?? current)?.timetable_id), before = new Set(was.map(line1)), fresh = lessons.filter(l => !before.has(line1(l))).length, equal = !fresh && was.length === lessons.length;
    if (lessons.length && !equal) {
      if (!same) { put('timetables', [...T.timetables.filter(x => x.valid_from < from && (!x.valid_to || x.valid_to >= from)).map(x => ({ ...x, valid_to: addDays(from, -1) })), { timetable_id: id, name: sheet.version || `From ${from}`, valid_from: from, valid_to: T.timetables.filter(x => x.valid_from > from).map(x => addDays(x.valid_from, -1)).sort()[0] ?? '' }]); }
      else if (sheet.version) put('timetables', [{ ...same, name: sheet.version }]);
      const cl = [...groups.values()].map(g => g.class_id).filter(c => c && !T.classes.some(x => x.class_id === c)); put('classes', [...new Set(cl)].map(class_id => ({ class_id })));
      // what each person teaches, and the name the timetable uses for them, for those who have neither yet
      put('staff', staff.filter(s => learnt.has(s.staff_id) || !s.subjects && taught.has(s.staff_id)).map(s => ({ ...s, timetable_name: learnt.get(s.staff_id) ?? s.timetable_name, subjects: s.subjects || [...taught.get(s.staff_id) ?? []].sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]).join(';') }))); out.log = out.log.filter(l => l.table !== 'staff'); // filled in, not changed by anyone
      put('groups', [...groups.values()]); out.ops.push({ table: 'lessons', where: { timetable_id: id }, put: lessons }); count('lessons', lessons.length); if (was.length) count('of them new or different', fresh); out.teachers = new Set(lessons.map(l => l.staff_id)).size;
      const members = new Set(T.group_members.map(m => m.group_id)), none = [...groups.keys()].filter(g => !members.has(g)).length; if (alike.length) out.notes.push(`${alike.length} teacher${alike.length > 1 ? 's were' : ' was'} matched by the words of their name: ${alike.slice(0, 6).join('; ')}${alike.length > 6 ? ` and ${alike.length - 6} more` : ''}.`); if (none) out.notes.push(`${none} of ${groups.size} teaching groups have no student list yet. Until then, the app names every group a student could be in.`);
    }
  }

  if (kind === 'groups') {
    if (!T.lessons.length || !T.students.length) { out.problems.push({ why: 'Load the student list and the timetable first, so that the groups can be matched.' }); return done(); }
    const db = open(Object.fromEntries(Object.keys(S).map(t => [t, T[t]]))), here = active(T.students), staff = active(T.staff), find = finder(staff), names = by(here, s => flat(db.nameOf(s.student_id))), units = new Map(), lost = [], nobody = new Set(), met = new Map(); db.today = today;
    const who = v => { if (!met.has(v)) met.set(v, find(v) ?? (w => { const x = w.size > 1 ? staff.filter(s => within(w, wordsOf(s.name, s.email, s.login_email))) : []; return x.length === 1 ? x[0] : undefined; })(wordsOf(v))); return met.get(v); };
    const teachers = (v, email) => { const whole = email && find(email) || v && who(v); if (whole) return [whole.staff_id]; const some = v.split(/[;/&\n]| and /).map(tidy).filter(Boolean).map(x => [x, who(x)]); for (const [x, p] of some) if (!p) nobody.add(x); return [...new Set(some.filter(x => x[1]).map(x => x[1].staff_id))]; };
    for (const [r, line] of body) {
      const n = cell(r, 'name'), group = cell(r, 'group') || cell(r, 'grp'), subject = cell(r, 'subject'), teacher = cell(r, 'teacher'); if (!n || !group && !subject) { if (!n || !teacher) continue; } const cls = cell(r, 'class') && classFor(cell(r, 'class')); if (cls === '-' || cell(r, 'class') && !cls) continue;
      const same = names.get(flat(n)) ?? [], in1 = same.filter(s => s.class_id === cls), ix = cell(r, 'index').replace(/\D/g, ''), s = here.find(x => x.student_id === cell(r, 'student_id')) ?? (in1.length > 1 ? in1.find(x => ix && +x.index_no === +ix) : in1[0] ?? (same.length === 1 ? same[0] : undefined)); if (!s) { lost.push(`${n}${cls ? `, ${cls}` : ''} (line ${line})`); continue; }
      const id = [group, subject, teacher || cell(r, 'email')].filter(Boolean).join(', '), u = units.get(id) ?? { id, group, subject, g: cell(r, 'g'), teachers: teachers(teacher, cell(r, 'email')), students: [] }; if (!u.students.includes(s)) u.students.push(s); units.set(id, u);
    }
    const { found, ask: open1 } = match([...units.values()], db, today, KNOWN, answers.groups);
    if (open1.length > 30) out.problems.push({ why: `${open1.length} of ${units.size} groups in this file could not be matched to the timetable. ${[...units.values()].some(u => u.teachers.length) ? '' : 'The file does not say who teaches each group, or no name in it is in the staff list. '}The first is “${open1[0].unit.id}”.` });
    else for (const a of open1) { if (a.old) delete answers.groups[a.unit.id]; const v = ask('groups', a.unit.id, `Which group is “${a.unit.id}”, with ${a.unit.students.length} student${a.unit.students.length > 1 ? 's' : ''}?`, [...a.options.slice(0, 60).map(g => [g.group_id, `${groupTitle(db, g)}, ${[...new Set(db.groupsNow(today).meets.get(g.group_id).map(l => staff.find(s => s.staff_id === l.staff_id)?.name))].filter(Boolean).join(' and ')}`]), ['-', 'Leave this group out']]); if (v && v !== '-') found.set(a.unit.id, [[v, a.unit.students]]); }
    const next = new Map(), code = new Map(); for (const [id, gs] of found) for (const [g, ss] of gs) { const x = next.get(g) ?? new Set(); for (const s of ss) x.add(s.student_id); next.set(g, x); if (units.get(id).group) code.set(g, code.has(g) && code.get(g) !== units.get(id).group ? '' : units.get(id).group); }
    seat(db, next, () => { const put1 = [...code].filter(([g, c]) => next.has(g) && c && !db.groups.get(g).school_code).map(([g, c]) => ({ ...db.groups.get(g), school_code: c })); if (put1.length) put('groups', put1); });
    const all = db.groupsNow(today).meets.size, none = [...db.groupsNow(today).meets.keys()].filter(g => db.groups.has(g) && !next.has(g) && !(db.roll.get(g) ?? []).length).length, few = (a, n = 4) => `${a.slice(0, n).join('; ')}${a.length > n ? ` and ${a.length - n} more` : ''}`;
    if (lost.length) out.notes.push(`${lost.length} line${lost.length > 1 ? 's' : ''} left out, because no student by that name is in that class: ${few(lost)}.`); if (nobody.size) out.notes.push(`Not in the staff list: ${few([...nobody])}.`);
    if (none) out.notes.push(`${none} of ${all} groups in the timetable have no list in this file.`); if (out.ops.length) out.notes.push('Each teacher is then asked to look through their lists and say that they are right.');
  }

  if (kind === 'calendar') {
    // Dates parents see come from Beatty for Parents, as the app holds them. Everything in this file is for staff
    const parents = (first.events?.length ? first.events : T.events).filter(e => e.audience === 'everyone'), told = d => `${+d.slice(8)} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.slice(5, 7) - 1]}${d.slice(0, 4) === today.slice(0, 4) ? '' : ' ' + d.slice(0, 4)}`, got = datesFrom(body, (r, c) => cols[c] === undefined ? '' : String(r[cols[c]] ?? '').trim()); out.problems.push(...got.problems); for (const x of sheet.rows.odd ?? []) out.notes.push(`“${x}” repeats in a way the app cannot follow, so only the first day is here. Add the others by hand.`);
    const depts = new Set(T.staff.map(s => s.department).filter(Boolean)); for (const x of got.dates) if (x.department && depts.size && !depts.has(x.department)) { x.department = ask('departments', x.department, `Which department is “${x.department}”?`, [...depts].sort().map(d => [d, d]).concat([['*', 'The whole school']])) ?? ''; if (x.department === '*') x.department = ''; }
    const y = putTogether(got.dates, parents, told), from = got.dates.reduce((m, r) => r.start_date < m ? r.start_date : m, '9999'), to = got.dates.reduce((m, r) => r.start_date > m ? r.start_date : m, ''), whose = new Set(got.dates.map(r => r.department)), now = new Map(y.staff.map(r => [r.event_id, r]));
    // the file replaces what an earlier school calendar said for the same months. Dates added on the page stay
    const others = T.events.filter(e => e.audience !== 'everyone'), old = others.filter(e => e.source === 'calendar' && e.start_date >= from && e.start_date <= to && whose.has(e.department ?? '')), gone = old.filter(e => !now.has(e.event_id));
    const lost = gone.length > 10 ? ask('dates', sheet.name, `${gone.length} dates loaded earlier are not in this file. What should happen to them?`, [['keep', 'Keep them. This file only adds dates'], ['drop', 'Take them out. This file is the whole calendar']]) : 'drop', keep = new Set(lost === 'drop' ? gone : []);
    const next = [...y.rows.filter(r => !(others.some(e => e.event_id === r.event_id && e.source !== 'calendar'))), ...others.filter(e => !keep.has(e) && !now.has(e.event_id))], line = r => JSON.stringify(S.events.columns.map(c => r[c.name] ?? '')), had = new Map(T.events.map(e => [e.event_id, line(e)])), same = next.length === T.events.length && next.every(r => had.get(r.event_id) === line(r));
    count(y.staff.length === 1 ? 'date for staff' : 'dates for staff', y.staff.length); const fresh = y.staff.filter(r => !had.has(r.event_id)).length, moved = y.staff.filter(r => had.has(r.event_id) && had.get(r.event_id) !== line(r)).length; if (old.length) { count('of them new', fresh); count('changed', moved); } if (keep.size) count('taken out', keep.size);
    if (y.pairs.length) out.notes.push(`${y.pairs.length} of the dates in this file ${y.pairs.length > 1 ? 'are ones' : 'is one'} parents see too. Each is shown once.`); if (got.dates.length) out.notes.push('Parents see exactly what they saw before. Nothing in this file reaches them.'); if (y.differ.length) out.notes.push(...y.differ.map(x => `Please check: ${x}`)); if (y.alone.length) out.notes.push(`In this file but not on Beatty for Parents: ${y.alone.slice(0, 6).join('; ')}${y.alone.length > 6 ? ` and ${y.alone.length - 6} more` : ''}.`);
    if (keep.size && old.length) out.notes.push(`No longer in the calendar: ${[...keep].slice(0, 6).map(e => `${e.title}, ${told(e.start_date)}`).join('; ')}${keep.size > 6 ? ` and ${keep.size - 6} more` : ''}.`); const left = [got.left.labels && `${got.left.labels} names of weeks and holidays`, got.left.private && `${got.left.private} private entries`].filter(Boolean); if (left.length) out.notes.push(`Left out: ${left.join(' and ')}.`);
    if (!same && next.length) out.ops.push({ table: 'events', where: {}, put: next }); if (!got.dates.length && !out.problems.length) out.problems.push({ line: 0, why: 'there are no dates in this file' });
  }

  if (kind === 'own') {
    const t = r0.table, head = rows[0], cs = S[t].columns, list = body.map(([r, line]) => [Object.fromEntries(cs.map(c => [c.name, head.includes(c.name) ? /note$/.test(c.name) ? lines(r[head.indexOf(c.name)]) : tidy(r[head.indexOf(c.name)]) : ''])), line]), seen = new Set();
    for (const [r, line] of list) {
      for (const c of cs) if (!r[c.name] ? c.need : !fits(c.type, r[c.name])) out.problems.push({ line, why: r[c.name] ? `${c.name} “${r[c.name]}” is not ${c.type}` : `${c.name} is empty` });
      for (const c of cs) if (c.link && r[c.name] && !c.link.startsWith('choices:')) { const [a, b] = c.link.split('.'); if (a !== t && T[a].length && !r[c.name].split(';').every(v => T[a].some(x => x[b] === v))) out.problems.push({ line, why: `${c.name} “${r[c.name]}” is not in the ${a} list` }); }
      const k = S[t].key.map(x => r[x]).join('|'); if (seen.has(k)) out.problems.push({ line, why: `${k.replace(/\|/g, ', ')} is there twice` }); seen.add(k);
    }
    if (t === 'lessons' || t === 'brief_items') { const c = t === 'lessons' ? 'timetable_id' : 'week_start'; for (const [v, x] of by(list.map(l => l[0]), r => r[c])) out.ops.push({ table: t, where: { [c]: v }, put: x }); count('replaced', list.length); }
    else { put(t, list.map(l => l[0]), true); const kept = T[t].filter(r => !seen.has(S[t].key.map(x => r[x]).join('|'))).length; if (kept) out.notes.push(`${kept} row${kept > 1 ? 's' : ''} already here ${kept > 1 ? 'are' : 'is'} not in this file. ${kept > 1 ? 'They are' : 'It is'} kept.`); }
  }
  if (out.kind && !out.ops.length && !out.ask.some(a => a.value === '') && !out.problems.length) { out.notes.unshift('Nothing in this list is new.'); return { ...out, ready: true }; }
  return done();
}
const cap = s => s && s[0].toUpperCase() + s.slice(1);
/** 7:30, 07:30 and 0730 are the same time. */
const clock = v => { const m = tidy(v).match(/^(\d{1,2}):?(\d\d)$/), t = m && `${m[1].padStart(2, '0')}:${m[2]}`; return t && fits('time', t) ? t : ''; };

/** Tables with the changes made. The tables given are not touched. */
export function apply(tables, ops, S) {
  const out = { ...tables };
  for (const { table, put, where } of ops) {
    const id = r => S[table].key.map(k => r[k]).join('|'), rows = where ? (out[table] ?? []).filter(r => !Object.entries(where).every(([k, v]) => r[k] === v)) : [...(out[table] ?? [])], at = new Map(rows.map((r, i) => [id(r), i]));
    for (const r of put) { const i = at.get(id(r)); if (i === undefined) { at.set(id(r), rows.length); rows.push(r); } else rows[i] = r; } out[table] = rows;
  }
  return out;
}

const ORDER = ['own', 'staff', 'students', 'timetable', 'combi', 'groups', 'calendar', 'brief', 'none', ''], KEEP = { headings: 'heading', classes: 'class', people: 'teacher', posts: 'post', groups: 'group' };
/** Several files at once. Each is planned on top of the ones before it: staff, then students, then the timetable, because the other two may name its groups. */
export function planAll(sheets, tables, S, answers, today, first) {
  const saved = { ...answers }; for (const r of tables.answers ?? []) for (const [g, k] of Object.entries(KEEP)) if (r.kind === k) saved[g] = { [r.text]: r.value, ...saved[g] };
  if (saved.headings) saved.headings = Object.fromEntries(Object.entries(saved.headings).map(([k, v]) => [k, v === '-' ? '' : v]));
  // a workbook with one list in it often has a sheet of notes too. Those sheets are left out unless a person says what they are
  const files = by(sheets.filter(s => s.rows), s => s.file ?? s.name); for (const f of files.values()) if (f.length > 1) { const plain = f.filter(s => !recognise(scrub(s.rows).rows, S, saved).kind); if (plain.length < f.length) saved.kind = { ...Object.fromEntries(plain.map(s => [s.name, 'none'])), ...saved.kind }; }
  const kindOf = s => s.html !== undefined ? 'brief' : recognise(scrub(s.rows).rows, S, saved).kind || answers.kind?.[s.name] || '', order = sheets.map((s, i) => [ORDER.indexOf(kindOf(s)), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let now = tables;
  const plans = order.map(([, , s]) => { const p = planSheet(s, now, S, saved, today, first); if (p.ops.length) now = apply(now, p.ops, S); return { ...p, file: s.file ?? s.name }; });
  return { plans, tables: now, ready: plans.length > 0 && plans.every(p => p.ready) && plans.some(p => p.ops.length) };
}
/** The rows for the log and for the saved answers, added when a load is saved. */
export function record(plans, answers, who, at, S, tables) {
  const n = (tables.changes ?? []).length, log = plans.filter(p => p.ops.length).flatMap(p => [{ action: 'load', table: p.ops.at(-1).table, record: p.title, before: '', after: Object.entries(p.sum).map(([k, v]) => `${v} ${k}`).join(', ') }, ...p.log]).map((r, i) => ({ change_id: `C${String(n + i + 1).padStart(6, '0')}`, at, by: who, ...r }));
  const made = Object.assign({}, ...plans.map(p => p.made ?? {})), kept = Object.entries(KEEP).flatMap(([g, kind]) => Object.entries(answers[g] ?? {}).map(([text, v]) => [text, v === 'new' ? made[`${g}|${text}`] ?? '' : v]).filter(([, v]) => v !== '').map(([text, value]) => ({ kind, text, value, answered_by: who, answered_at: at })));
  return [...(log.length ? [{ table: 'changes', put: log }] : []), ...(kept.length ? [{ table: 'answers', put: kept }] : [])];
}
export { isDate };
