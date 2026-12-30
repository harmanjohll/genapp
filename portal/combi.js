/* Reads a list of who takes which subject at which level, such as School Cockpit's subject combination list.
   Columns may come in any order, with or without rows above the headings. Each heading is read for its meaning, not its place.
   Three rules: a heading that is not understood is asked about, never guessed; marks and grades are never kept;
   and the file's own totals must agree with what was read. */
const key = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const plain = s => tidy(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '');
const LEVEL = { O: 'G3', NA: 'G2', NT: 'G1' };
/* What each heading means. A new one is answered once by a person, then kept in the data as a saved answer, not here */
const WORDS = {
  EL: 'EL ENGLISH ENGLISHLANGUAGE', CL: 'CL CHINESE CHINESELANGUAGE', ML: 'ML MALAY MALAYLANGUAGE', TL: 'TL TAMIL TAMILLANGUAGE', HC: 'HCL HIGHERCHINESE HIGHERCHINESELANGUAGE', HM: 'HML HIGHERMALAY HIGHERMALAYLANGUAGE', HT: 'HTL HIGHERTAMIL HIGHERTAMILLANGUAGE',
  HI: 'HINDI', PU: 'PUNJABI', BU: 'BURMESE', TH: 'THAI', JP: 'JAPANESE', AB: 'ARABIC ARABICL3', FR: 'FRENCH', MA: 'MATHS MATH MATHEMATICS', AM: 'AMATHS AMATH ADDITIONALMATHEMATICS', PB: 'BIO BIOLOGY', PC: 'CHEM CHEMISTRY', PP: 'PHY PHYSICS',
  ST: 'SCI SCIENCE', 'SP;SC': 'SCIPC', 'SC;SB': 'SCICB', 'SP;SB': 'SCIPB', GE: 'GEOG GEOGRAPHY HUMGEOG', HE: 'HIST HISTORY HUMHIST', LI: 'LIT LITERATURE LITEL HUMLITE', LT: 'LITTL', 'SS;GE': 'HUMSSGEOG', 'SS;HE': 'HUMSSHIST', 'SS;LI': 'HUMSSLIT HUMSSLITEL', HU: 'SSHEMS',
  AR: 'ART CMNART HIGHERART', MU: 'MUSIC CMNMUSIC', CB: 'COMPUTING', CA: 'COMP', NF: 'NFS', FC: 'FCE CMNFCE', PO: 'POA', DT: 'DT CMNDT', PE: 'PE',
};
export const KNOWN = new Map(Object.entries(WORDS).flatMap(([code, words]) => words.split(' ').map(w => [w, code])));

/** 'EL - N(A)-NIL(01190)' and 'G2 English' both mean English at G2. Label and level, whichever way round they are written. */
export function heading(h) {
  let t = tidy(h).toUpperCase(), exam_code = '', g_level = ''; const code = t.match(/\(\s*(-|\d{4,5}|[A-Z]\d{3,4})\s*\)$/);
  if (code) { exam_code = code[1] === '-' ? '' : code[1]; t = t.slice(0, code.index); }
  const nil = /-\s*NIL\s*$/.test(t); t = t.replace(/-\s*NIL\s*$/, '').trim();
  const g = t.match(/\bG\s?([123])\b/), old = t.match(/-\s*(O|N\s?\(?A\)?|N\s?\(?T\)?)(?:\s*LEVEL)?$/);
  if (g) { g_level = 'G' + g[1]; t = t.replace(g[0], ' '); } else if (old) { g_level = LEVEL[key(old[1])]; t = t.slice(0, old.index); }
  return { label: tidy(t.replace(/\(\s*\)/g, ' ').replace(/^[\s\-:]+|[\s\-:]+$/g, '')), g_level, exam_code, nil };
}
/* In place of an X, a cell may hold the code of the group that the student sits in, as the timetable writes it: 3MA3A2. Then one sheet gives the subjects and the class lists */
const CODES = /^[1-5][A-Z]{2}[0-3]([A-Z]\d{1,2}|\d{2})([ ,;/&+]+[1-5][A-Z]{2}[0-3]([A-Z]\d{1,2}|\d{2}))*$/, codesIn = v => CODES.test(v) ? v.split(/[ ,;/&+]+/) : [];
const TICK = new Set(['X', '✓', '✔', '×']), NOT = new Set(['', '-', '0', 'NIL', 'N/A', 'NA']), isLevel = v => /^G[123]$/.test(v), WHO = { name: ['NAME', 'STUDENTNAME', 'FULLNAME', 'NAMEOFSTUDENT'], class: ['CLASS', 'FORMCLASS', 'REGCLASS', 'REGISTRATIONCLASS'], id: ['STUDENTCODE', 'STUDENTID', 'INDEXCODE'] };
const whoIs = h => Object.keys(WHO).find(k => WHO[k].includes(key(h)));
/** '4A1', 'S4A1' and 'Sec 4A1' are the same class. */
export const className = c => key(c).match(/[1-5][AB]\d$/)?.[0] ?? '';

/** What each column of a sheet is. saved: answers given before, { 'NEW HEADING': 'subject code' or '' to leave it out }.
    as: name, class, id, total, subject, ask (a person must say), marks or other (never read). */
export function readHeadings(rows, saved = {}) {
  const score = r => { const w = r.map(whoIs); return w.includes('class') && (w.includes('name') || w.includes('id')) ? r.filter(h => whoIs(h) || KNOWN.has(key(heading(h).label))).length : 0; };
  const at = rows.slice(0, 20).reduce((best, r, i) => score(r) > (best < 0 ? 0 : score(rows[best])) ? i : best, -1);
  if (at < 0) throw new Error('No row has headings for the class and for the name or student code.');
  const head = rows[at].map(tidy), body = rows.slice(at + 1), parsed = head.map(heading), anyNil = parsed.some(p => p.nil), answers = new Map(Object.entries(saved).map(([k, v]) => [key(k), v]));
  const columns = head.map((h, i) => {
    const p = parsed[i], c = { i, heading: h, ...p }, who = whoIs(h); if (!h) return { ...c, as: 'other' };
    if (who) return { ...c, as: who };
    if (/^TOTAL SUBJECTS/i.test(h)) return { ...c, as: 'total' };
    const cells = body.map(r => tidy(r[i]).toUpperCase()).filter(v => !NOT.has(v)), marked = cells.filter(v => TICK.has(v) || isLevel(v) || codesIn(v).length).length;
    // School Cockpit writes NIL in the headings that say who takes a subject. Without that, the cells must be crosses or levels, not numbers.
    if (anyNil ? !p.nil : !marked || marked < cells.length) return { ...c, as: KNOWN.has(key(p.label)) ? 'marks' : 'other' };
    const subjects = answers.get(key(p.label)) ?? KNOWN.get(key(p.label));
    return subjects === undefined ? { ...c, as: 'ask' } : subjects ? { ...c, as: 'subject', subjects } : { ...c, as: 'other' };
  });
  return { at, columns, ask: [...new Set(columns.filter(c => c.as === 'ask').map(c => c.label))] };
}

/** rows: the sheet as rows of cells. people: [{ student_id, name, class_id }], so that names can be swapped for codes.
    saved: { headings, classes }, the answers given before. ready is false until every heading and class is understood and every row has a place. */
export function readCombi(rows, people, saved = {}) {
  const { at, columns, ask } = readHeadings(rows, saved.headings), one = as => columns.find(c => c.as === as)?.i ?? -1, name = one('name'), cls = one('class'), id = one('id'), total = one('total'), cols = columns.filter(c => c.as === 'subject');
  const who = new Map(), codes = new Set(people.map(p => p.student_id)); for (const p of people) { const k = `${plain(p.name)}|${p.class_id}`; who.set(k, [...(who.get(k) ?? []), p.student_id]); }
  const out = [], seats = [], problems = [], seen = new Set(), askClass = new Set(), classes = new Map(Object.entries(saved.classes ?? {}));
  rows.slice(at + 1).forEach((r, n) => {
    const line = at + n + 2, say = why => problems.push({ line, why }); if (!tidy(r[name]) && !tidy(r[id])) return;
    // a class written another way, such as 1-1, does not say which of our classes it is, so a person answers once
    const room = classes.get(tidy(r[cls])) ?? className(r[cls]), coded = id >= 0 && codes.has(tidy(r[id])); if (!coded && !room) { askClass.add(tidy(r[cls])); return; }
    const ids = coded ? [tidy(r[id])] : who.get(`${plain(r[name])}|${room}`) ?? [];
    if (ids.length !== 1) return say(ids.length ? 'two students have this name in this class' : 'no student with this name in this class. If they are new, add them under People first');
    if (seen.has(ids[0])) return say('this student is in the file twice'); seen.add(ids[0]);
    const mine = new Map(); let crosses = 0;
    for (const c of cols) {
      const v = tidy(r[c.i]).toUpperCase(); if (NOT.has(v)) continue;
      const codes = codesIn(v); if (!TICK.has(v) && !isLevel(v) && !codes.length) { say(`${c.heading} has something other than X or a group code`); continue; }
      crosses++; for (const code of codes) seats.push({ student_id: ids[0], code }); const g_level = isLevel(v) ? v : c.g_level || (/[1-3]/.test(codes[0]?.[3]) ? `G${codes[0][3]}` : ''), had = mine.get(c.subjects);
      if (had && had.g_level !== g_level) say(`${c.label} is marked at two levels`); else mine.set(c.subjects, { student_id: ids[0], subjects: c.subjects, g_level, exam_code: c.exam_code });
    }
    if (total >= 0 && /^\d+$/.test(tidy(r[total])) && +r[total] !== crosses) say(`the file says ${+r[total]} subjects, but ${crosses} were read`);
    out.push(...mine.values());
  });
  // Some subjects have a column for marks but none to say who takes them. Only the heading is looked at, to name them.
  const marksOnly = columns.filter(c => c.as === 'marks' && !cols.some(x => x.subjects === KNOWN.get(key(c.label)) && x.g_level === c.g_level)).map(c => tidy(`${c.label} ${c.g_level}`));
  return { rows: out, seats, ready: !ask.length && !askClass.size && !problems.length, ask, askClass: [...askClass], problems, marksOnly: [...new Set(marksOnly)], students: seen.size, columns: cols.length, leftOut: columns.filter(c => ['marks', 'other'].includes(c.as)).length };
}
