/* Makes a teachers' timetable PDF from the made up lessons, in the two ways aSc Timetables has printed it, so that the PDF reader can be tested without a real timetable.
   node portal/tools/ttpdf.mjs out.pdf [codes]     with "codes", each box has its group code (1ST3A1); without, only the cohort and the G level */
import { deflateSync } from 'node:zlib';
import { writeFileSync, readFileSync } from 'node:fs';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], SHOWN = { ST: 'SCI', LI: 'LIT', AL: 'ALP', FC: 'FCE', AR: 'ART', CB: 'CP', PO: 'POA', NF: 'NFS', PC: 'CHEM', PB: 'BIO', PP: 'PHY', CL: 'MT', ML: 'MT', TL: 'MT', HC: 'HMT', HM: 'HMT', HT: 'HMT' }, LETTERS = { CB: 'CP' };
/** pages: { name, lessons: [{ week, day, start, end, kind, title, subjects: [], cohorts: [], g: [], form, code }] } */
export function timetablePdf(pages, { width = 842, height = 595, foot = 'Semester 1 · v9.9' } = {}) {
  const times = ['07:30', '07:55', '08:30', '09:05', '09:40', '10:15', '10:50', '11:25', '12:00', '12:35', '13:10', '13:45', '14:20'], sx = width / 842, sy = height / 595, X = i => (100 + i * 72) * sx, Y = i => (120 + i * 36) * sy;
  const objects = [], add = o => objects.push(o), esc = s => s.replace(/·/g, '\xb7').replace(/[()\\]/g, '\\$&'), wide = (s, z) => s.length * z * .5;
  add('<< /Type /Catalog /Pages 2 0 R >>'); add(''); add(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 255 /Widths [${Array(224).fill(500).join(' ')}] >>`); const kids = [];
  for (const p of pages) {
    let s = ''; const text = (t, x, y, z) => { s += `BT /F1 ${z} Tf 1 0 0 1 ${(x - wide(t, z) / 2).toFixed(2)} ${(height - y).toFixed(2)} Tm (${esc(t)}) Tj ET\n`; }, line = (a, b, c, d) => { s += `${a.toFixed(2)} ${(height - b).toFixed(2)} m ${c.toFixed(2)} ${(height - d).toFixed(2)} l S\n`; };
    text(p.name, width / 2, 50 * sy, 28); text(foot, X(9), height - 15, 8); line(X(0) - 70 * sx, Y(0) - 25 * sy, X(0) - 70 * sx, Y(12)); for (let i = 0; i <= 10; i++) line(X(i), Y(0) - 25 * sy, X(i), Y(12)); for (let i = 0; i < 10; i++) text(['Mo', 'Tu', 'We', 'Th', 'Fr'][i % 5], X(i + .5), Y(0) - 8 * sy, 14);
    for (let i = 0; i <= 12; i++) { line(X(0) - 70 * sx, Y(i), X(0), Y(i)); if (i < 12) text(`${times[i].replace(/^0/, '')} - ${times[i + 1].replace(/^0/, '')}`, X(0) - 35 * sx, Y(i + .6), 7); }
    for (let c = 0; c < 10; c++) {
      const mine = p.lessons.filter(l => (l.week === 'Odd' ? 0 : 5) + DAYS.indexOf(l.day) === c), inside = new Set(); for (const l of mine) for (let i = times.indexOf(l.start) + 1; i < times.indexOf(l.end); i++) inside.add(i); for (let i = 0; i <= 12; i++) if (!inside.has(i)) line(X(c), Y(i), X(c + 1), Y(i));
      for (const l of mine) {
        const a = times.indexOf(l.start), b = times.indexOf(l.end), top = Y(a), mid = X(c + .5), all = l.kind === 'school' ? [[l.title, 9]] : [[l.label ?? [...new Set(l.subjects.map(x => SHOWN[x] ?? x))].join(' / '), 9], [l.cohorts.map(k => k === '5A' ? 'S5A1' : `S${k[0]}TG${k[1]}`).join(', '), 6], [[l.form || l.g.join(', '), l.code].filter(Boolean).join(' · '), 6]].filter(x => x[0]); let y = top + (Y(b) - top) / 2 - all.length * 4 + 7; for (const [t, z] of all) { text(t, mid, y, Math.min(z, 66 * sx / t.length / .5)); y += 9; }
      }
    }
    const z = deflateSync(Buffer.from(s, 'latin1')); add({ head: `<< /Length ${z.length} /Filter /FlateDecode >>`, data: z }); add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${objects.length} 0 R >>`); kids.push(`${objects.length} 0 R`);
  }
  objects[1] = `<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`; const parts = [Buffer.from('%PDF-1.4\n')], at = []; let n = parts[0].length; const push = b => { parts.push(b); n += b.length; };
  objects.forEach((o, i) => { at.push(n); push(Buffer.from(`${i + 1} 0 obj\n${o.head ?? o}\n`, 'latin1')); if (o.data) { push(Buffer.from('stream\n')); push(o.data); push(Buffer.from('\nendstream\n')); } push(Buffer.from('endobj\n')); });
  const xref = n; push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${at.map(x => String(x).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)); return Buffer.concat(parts);
}
/** The made up lessons as pages. codes: give every group a code, as newer timetables print. */
export function madeUpPages(D, codes) {
  const group = new Map(D.groups.map(g => [g.group_id, g])), staff = new Map(D.staff.map(s => [s.staff_id, s])), by = new Map(), code = new Map(), count = {};
  for (const l of D.lessons) by.set(l.staff_id, [...(by.get(l.staff_id) ?? []), l]);
  const codeOf = g => { if (!code.has(g.group_id)) { const c = g.cohorts.split(';'), lv = c[0][0], digit = g.class_id ? '1' : g.g_level && !g.g_level.includes(';') ? g.g_level[1] : '0', where = c.length > 1 ? 'E' : c[0] === '5A' ? 'C' : c[0][1]; code.set(g.group_id, g.subjects.split(';').map(x => { const k = `${lv}${LETTERS[x] ?? x}${digit}${where}`; return k + (count[k] = (count[k] ?? 0) + 1); }).join(' / ')); } return code.get(g.group_id); };
  return [...by].map(([id, rows]) => ({ name: staff.get(id).timetable_name, id, lessons: rows.map(l => { const g = group.get(l.group_id); return { ...l, subjects: g?.subjects.split(';') ?? [], cohorts: g?.cohorts.split(';') ?? [], g: g?.g_level ? g.g_level.split(';') : [], form: g?.class_id ?? '', code: g && codes ? codeOf(g) : '' }; }) }));
}
if (process.argv[1]?.endsWith('ttpdf.mjs')) { const { csv } = await import('../engine.js'); const read = t => { const r = csv(readFileSync(new URL(`../data/sample/${t}.csv`, import.meta.url), 'utf8')); return r.slice(1).filter(x => x.length > 1).map(x => Object.fromEntries(r[0].map((k, i) => [k, x[i] ?? '']))); }; writeFileSync(process.argv[2], timetablePdf(madeUpPages({ staff: read('staff'), groups: read('groups'), lessons: read('lessons') }, process.argv[3] === 'codes'))); }
