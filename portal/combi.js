/* Reads School Cockpit's subject combination list. It keeps who takes which subject at which level, and nothing else.
   The same file also holds marks, grades and percentages. Those columns are never read. */
export const LEVELS = { 'O': 'G3', 'N(A)': 'G2', 'N(T)': 'G1', 'G3': 'G3', 'G2': 'G2', 'G1': 'G1' };
export const LABELS = {
  'EL': 'EL', 'CL': 'CL', 'ML': 'ML', 'TL': 'TL', 'HCL': 'HC', 'HML': 'HM', 'HTL': 'HT', 'HINDI': 'HI', 'PUNJABI': 'PU', 'BURMESE': 'BU', 'THAI': 'TH', 'JAPANESE': 'JP', 'ARABIC (L3)': 'AB',
  'MATHS': 'MA', 'A MATHS': 'AM', 'BIO': 'PB', 'CHEM': 'PC', 'PHY': 'PP', 'SCI': 'ST', 'SCI (P,C)': 'SP;SC', 'SCI (C,B)': 'SC;SB', 'SCI (P,B)': 'SP;SB',
  'GEOG': 'GE', 'HIST': 'HE', 'LIT (EL)': 'LI', 'LIT (TL)': 'LT', 'HUM(SS, GEOG)': 'SS;GE', 'HUM(SS, HIST)': 'SS;HE', 'HUM(SS, LIT (EL))': 'SS;LI', 'SS, HEMS': 'HU',
  'ART': 'AR', 'HIGHER ART': 'AR', 'MUSIC': 'MU', 'COMPUTING': 'CB', 'COMP': 'CA', 'NFS': 'NF', 'POA': 'PO', 'D&T': 'DT', 'PE': 'PE',
};
const tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const plain = s => tidy(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '');

/** 'EL - N(A)-NIL(01190)' is English at G2, code 01190. A heading with no code in brackets at its end is not a subject. */
export function heading(h) {
  const m = tidy(h).match(/^(.*?)\s*-\s*(?:(O|N\(A\)|N\(T\)|G[123])\s*-\s*)?NIL\s*\(([^()]*)\)$/i);
  if (!m) return null;
  return { label: m[1], subjects: LABELS[m[1].toUpperCase()] ?? null, g_level: LEVELS[(m[2] || '').toUpperCase()] ?? '', exam_code: m[3] === '-' ? '' : m[3] };
}
/** '4A1', 'S4A1' and 'Sec 4A1' are the same class. */
export const className = c => plain(c).replace(/ /g, '').match(/[1-5][AB]\d$/)?.[0] ?? '';

/** rows: the sheet as rows of cells. people: [{ student_id, name, class_id }], so that names can be swapped for codes.
    Whatever cannot be placed is reported, never guessed. */
export function readCombi(rows, people) {
  const at = rows.findIndex(r => r.some(h => tidy(h).toUpperCase() === 'NAME') && r.some(h => tidy(h).toUpperCase() === 'CLASS'));
  if (at < 0) throw new Error('No row with the headings Name and Class.');
  const head = rows[at].map(tidy), col = n => head.findIndex(h => h.toUpperCase() === n), name = col('NAME'), cls = col('CLASS');
  const cols = head.map((h, i) => ({ i, ...heading(h) })).filter(c => c.label), unknown = cols.filter(c => !c.subjects).map(c => c.label);
  // Some subjects have a column for marks but none to say who takes them. Only the heading is looked at, to name them.
  const marksOnly = head.map(h => h.match(/^(.+?) - (G[123])$/)).filter(m => m && !cols.some(c => c.g_level === m[2] && (c.subjects ?? c.label) === (LABELS[m[1].toUpperCase()] ?? m[1]))).map(m => `${m[1]} ${m[2]}`);
  const who = new Map();
  for (const p of people) { const k = `${plain(p.name)}|${p.class_id}`; who.set(k, [...(who.get(k) ?? []), p.student_id]); }
  const out = [], unplaced = [], seen = new Set();
  rows.slice(at + 1).forEach((r, n) => {
    if (!tidy(r[name])) return;
    const line = at + n + 2, ids = who.get(`${plain(r[name])}|${className(r[cls])}`) ?? [];
    if (ids.length !== 1) { unplaced.push({ line, why: ids.length ? 'two students have this name in this class' : 'no student with this name in this class' }); return; }
    if (seen.has(ids[0])) { unplaced.push({ line, why: 'this student is in the file twice' }); return; }
    seen.add(ids[0]);
    const mine = new Map();
    for (const c of cols) {
      const v = tidy(r[c.i]).toUpperCase();
      if (!c.subjects || !v || ['0', '-', 'N', 'NO', 'NIL', 'NA', 'N.A.', 'N/A'].includes(v)) continue;
      const had = mine.get(c.subjects);
      if (had && had.g_level !== c.g_level) unplaced.push({ line, why: `${c.label} is marked at two levels` });
      else if (!had) mine.set(c.subjects, { student_id: ids[0], subjects: c.subjects, g_level: c.g_level, exam_code: c.exam_code });
    }
    out.push(...mine.values());
  });
  return { rows: out, unplaced, unknown, marksOnly, students: seen.size, columns: cols.length, notRead: head.filter((h, i) => h && i !== name && i !== cls && !cols.some(c => c.i === i)).length };
}
