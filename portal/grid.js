/* The teachers' timetable as aSc Timetables prints it: one teacher on a page, Odd and Even Week side by side. pages is what pdf.js read.
   The grid is measured from the lines on the page, so the size of the paper and the program that made the PDF do not matter.
     { rows, version, left }     rows are the lessons as a list, the same as a timetable file. left names each box that could not be read */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], WHOLE = /^(Assembly|FanTue|FCT|CCE)$/;
export const LIST = ['teacher', 'week', 'day', 'start', 'end', 'kind', 'subject_code', 'sec_level', 'tg', 'g_level', 'form_class', 'cohorts', 'group_code'];
/* What a box calls a subject, where it has no group code */
const NAMES = { MA: 'MA', EL: 'EL', PE: 'PE', 'PE(A)': 'PE', SCI: 'ST', SC: 'SC', SP: 'SP', SB: 'SB', SS: 'SS', GE: 'GE', GEO: 'GE', GEOG: 'GE', HE: 'HE', HU: 'HU', LIT: 'LI', ALP: 'AL', FCE: 'FC', DT: 'DT', ART: 'AR', MU: 'MU', CP: 'CB', AM: 'AM', POA: 'PO', NFS: 'NF', 'NFS (G2)': 'NF', 'NFS (G3)': 'NF', CHEM: 'PC', PP: 'PP', PHY: 'PP', PB: 'PB', BIO: 'PB', HMT: 'HMT' };
/* A group code such as 2ST1A1: Sec 2, Science, G1, TG A, group 1. Its letters are our subject codes, but for this one */
const CODE = /\b([1-5])([A-Z]{2})([0-3])([A-Z]\d{1,2}|\d{2})\b/g, LETTERS = { CP: 'CB' };
const apart = (a, gap = 3) => a.sort((x, y) => x - y).reduce((o, x) => { if (!o.length || x - o.at(-1) > gap) o.push(x); return o; }, []), once = a => [...new Set(a)];

function boxes(p) {
  const big = Math.max(...p.words.map(w => w.size)), name = p.words.filter(w => w.size > big - 1 && w.size > 20).map(w => w.text).join(' '), heads = p.words.filter(w => /^(Mo|Tu|We|Th|Fr)$/.test(w.text)).sort((a, b) => a.x0 - b.x0); if (heads.length !== 10 || !name) return null;
  const under = heads[0].y, down = apart(p.lines.filter(l => l.x1 - l.x0 < 1 && l.y1 - l.y0 > 30).map(l => l.x0)), across = p.lines.filter(l => l.y1 - l.y0 < 1 && l.x1 - l.x0 > 10 && l.y0 > under - 1), cols = heads.map(h => [Math.max(...down.filter(x => x <= h.x0 + 1)), Math.min(...down.filter(x => x >= h.x1 - 1))]), left = cols[0][0];
  const rows = apart(across.filter(l => l.x0 < left - 10).map(l => l.y0)), times = p.words.filter(w => w.x0 < left && /^\d{1,2}:\d\d ?- ?\d{1,2}:\d\d$/.test(w.text)).sort((a, b) => a.y - b.y).map(w => w.text.split('-').map(x => x.trim().padStart(5, '0'))); if (rows.length !== times.length + 1 || !cols.every(c => c.every(isFinite))) return null;
  const near = y => rows.reduce((b, r, i) => Math.abs(r - y) < Math.abs(rows[b] - y) ? i : b, 0), out = [];
  cols.forEach(([a, b], c) => { const ys = apart(across.filter(l => l.x0 < a + 3 && l.x1 > b - 3).map(l => l.y0)); ys.slice(1).forEach((y1, i) => {
    const y0 = ys[i], mid = w => w.y - w.size * .35, words = p.words.filter(w => w.x0 >= a - 1 && w.x0 < b - 1 && mid(w) > y0 - 1 && mid(w) < y1 + .5).sort((v, w) => v.y - w.y || v.x0 - w.x0).map(w => w.text); if (words.length) out.push({ week: c < 5 ? 'Odd' : 'Even', day: DAYS[c % 5], start: times[near(y0)][0], end: times[near(y1) - 1][1], words });
  }); });
  return { name, out };
}
/** One box: subjects, cohorts, G level, form class and group codes. null when it cannot be read. */
function read(words) {
  const sits = words.map((w, i) => /^S\d(TG[AB]|A1$|A1\/)/.test(w.replace(/ /g, '')) && !/^S[1-4]A1$/.test(w) ? i : -1).filter(i => i >= 0); if (!sits.length) return null;
  const where = sits.map(i => words[i]).join(' ').replace(/ /g, ''), cohorts = once([...where.matchAll(/S(\d)TG([AB])/g)].map(m => m[1] + m[2]).concat(/S5A1/.test(where) ? ['5A'] : [])).sort(), rest = words.filter((w, i) => i > sits[0] && !sits.includes(i)); let label = words.slice(0, sits[0]).join(' ');
  for (const part of ['SB / SCI', 'SCI']) if (rest.includes(part)) { rest.splice(rest.indexOf(part), 1); label += ' / ' + part; } label = label.replace(/\s*\/\s*/g, ' / ').replace(/^[ /]+|[ /]+$/g, '');
  const said = rest.join(' '), codes = [...said.matchAll(CODE)], printed = once([...(label + ' ' + said).matchAll(/\bG([123])\b/g)].map(m => 'G' + m[1])).sort().reverse(), form = said.replace(CODE, ' ').match(/(?:^|[ S])([1-5][AB]\d)\b/)?.[1] ?? '';
  if (codes.length) {
    const lv = printed.length ? printed : form ? [] : once(codes.map(m => m[3]).filter(x => x !== '0').map(x => 'G' + x)).sort().reverse();
    return { subjects: label === 'HU' ? ['HU'] : once(codes.map(m => LETTERS[m[2]] ?? m[2])), cohorts, level: lv.length > 2 || lv.length > 1 && lv.includes('G1') ? '' : lv.join('/'), form, codes: once(codes.map(m => m[0])) };
  }
  if (label.startsWith('MT') || label === 'HMT') return { subjects: [label === 'HMT' ? 'HMT' : 'MT'], cohorts, level: '', form: '', codes: [] };
  const subjects = once(label.split(' / ').flatMap(x => NAMES[x] || !x.split(' ').every(y => NAMES[y]) ? [x] : x.split(' ')).filter(Boolean).map(x => NAMES[x] ?? x)); return subjects.length ? { subjects, cohorts, level: printed.join('/'), form, codes: [] } : null;
}
export function timetableRows(pages) {
  const grids = pages.map(boxes), good = grids.filter(Boolean); if (!good.length) throw new Error('This PDF is not a timetable the app knows. It reads the teachers’ timetable from aSc Timetables, one teacher on each page.');
  if (good.every(g => /^S[1-5](TG[AB]|[AB]\d)$/.test(g.name.replace(/\s/g, '')))) throw new Error('This is the class timetable. The app needs only the teachers’ timetable, which says who teaches as well. This file was left out.');
  const rows = [LIST], left = grids.flatMap((g, i) => g ? [] : [`page ${i + 1}`]); let all = 0;
  for (const g of good) for (const b of g.out) {
    all++; const whole = b.words.find(w => WHOLE.test(w)), base = [g.name, b.week, b.day, b.start, b.end]; if (whole) { rows.push([...base, 'school', whole, '', '', '', '', '', '']); continue; }
    const x = read(b.words); if (!x) { left.push(`${g.name}, ${b.week} ${b.day} ${b.start}: ${b.words.join(' ')}`); continue; }
    rows.push([...base, 'lesson', x.subjects.join('/'), once(x.cohorts.map(c => c[0])).join('/'), once(x.cohorts.map(c => c[1])).join('/'), x.level, x.form, x.cohorts.join(';'), x.codes.join('/')]);
  }
  if (left.length > all / 20) throw new Error(`Too much of this PDF could not be read (${left.length} of ${all} boxes), so it was left out. It may be a new layout.`);
  const foot = pages[0].words.filter(w => w.y > pages[0].height * .9).map(w => w.text).find(t => /\bv\d/i.test(t)); return { rows, version: foot ?? '', left };
}
