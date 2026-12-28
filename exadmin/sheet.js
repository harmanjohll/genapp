// Reads .xlsx and .csv on this device, with no outside library. Also works out what each column of a candidature list means.
const text = b => new TextDecoder().decode(b);
async function unzip(buf) {
  const v = new DataView(buf), u = new Uint8Array(buf), files = {};
  let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This is not an Excel .xlsx file. An older .xls file needs to be saved as .xlsx first.');
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n--;) {
    const how = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = text(u.subarray(p + 46, p + 46 + nl));
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = u.subarray(from, from + size);
    files[name] = async () => how === 0 ? text(raw) : new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return files;
}
const un = s => s.replace(/&(#x?[\da-f]+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e] ?? m);
const runs = x => [...x.replace(/<rPh[\s\S]*?<\/rPh>/g, '').matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => un(m[1])).join('');
const col = r => [...r.replace(/\d+/g, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
/** [{ name, rows: [[cell, …], …] }] */
export async function readBook(buf, filename = '') {
  if (/\.csv$/i.test(filename)) return [{ name: filename, rows: csv(text(new Uint8Array(buf)).replace(/^\ufeff/, '')) }];
  const f = await unzip(buf), get = async n => f[n] ? f[n]() : '';
  const strings = [...(await get('xl/sharedStrings.xml')).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => runs(m[1]));
  const rels = Object.fromEntries([...(await get('xl/_rels/workbook.xml.rels')).matchAll(/<Relationship\s[^>]*>/g)].map(m => [m[0].match(/Id="([^"]+)"/)[1], m[0].match(/Target="([^"]+)"/)[1]]));
  const out = [];
  for (const m of (await get('xl/workbook.xml')).matchAll(/<sheet\s[^>]*>/g)) {
    const target = rels[m[0].match(/r:id="([^"]+)"/)?.[1]] || '', xml = await get(target[0] === '/' ? target.slice(1) : 'xl/' + target), rows = [];
    for (const r of xml.matchAll(/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const cells = []; let next = 0;
      for (const c of (r[2] || '').matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const at = c[1].match(/\br="([A-Z]+)\d+"/), i = at ? col(at[1]) : next, t = c[1].match(/\bt="(\w+)"/)?.[1], val = c[2]?.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1];
        cells[i] = (t === 's' ? strings[+val] : t === 'inlineStr' ? runs(c[2] || '') : un(val || '')) || ''; next = i + 1;
      }
      rows[(+r[1].match(/\br="(\d+)"/)?.[1] || rows.length + 1) - 1] = Array.from(cells, x => (x || '').trim());
    }
    out.push({ name: un(m[0].match(/name="([^"]*)"/)?.[1] || ''), rows: Array.from(rows, r => r || []) });
  }
  return out;
}
export function csv(s) {
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { rows.at(-1).push(cell.trim()); cell = ''; }
    else if (ch === '\n') { rows.at(-1).push(cell.trim()); cell = ''; rows.push([]); }
    else if (ch !== '\r') cell += ch;
  }
  rows.at(-1).push(cell.trim());
  return rows.filter(r => r.some(Boolean));
}

/** What a heading means: name, class, group, cohort, id, or a subject with its level. c is the cohort if known. */
export function readHeading(h, c) {
  const full = h.toUpperCase().replace(/[._\-\u2013\u2014]/g, ' ').replace(/\s+/g, ' ').trim(), t = full.replace(/^(\(?G ?[123]\)?|PURE) /, ''), is = r => r.test(t);
  if (!t) return null;
  const lv = full.match(/\bG\s?([123])\b/)?.[1], sub = s => ({ s, lv: lv ? 'G' + lv : null });
  if (is(/^(FULL |STUDENT'?S? |CANDIDATE'?S? )?NAME\b/)) return { is: 'name' };
  if (is(/^(FORM |REG(ISTRATION)? )?CLASS\b/)) return { is: 'class' };
  if (is(/^(TG|TEACHING GROUP|TEACHING GRP)\b/)) return { is: 'tg' };
  if (is(/^(LEVEL|COHORT|SEC|SECONDARY)$/)) return { is: 'cohort' };
  if (is(/^(S ?\/ ?N|NO|INDEX( NO| NUMBER)?|REG(ISTER)? NO|REG(ISTER)? NUMBER|ID|STUDENT ID)\b/)) return { is: 'id' };
  if (is(/E ?MAIL|\bUPN\b/)) return { is: 'email' };
  if (is(/^(HCL|HML|HTL|HMT(L)?|HIGHER)\b/)) return sub('HMT');
  if (is(/^(CL|ML|TL|MT(L)?|CHINESE|MALAY|TAMIL|MOTHER TONGUE|HINDI|BENGALI|PUNJABI|GUJARATI|URDU|NON TAMIL|FRENCH|GERMAN|JAPANESE|B (CHINESE|MALAY|TAMIL))\b/)) return sub('MT');
  if (is(/^(EL|ENG|ENGLISH( LANGUAGE| LANG)?)\b(?!.*LIT)/)) return sub('EL');
  if (is(/^(AM|A ?MATHS?|AMATHS?|ADD(ITIONAL)? ?MATH(EMATICS|S)?)\b/)) return sub('AM');
  if (is(/^(MA|EM|MATHS?|E ?MATHS?|EMATHS?|MATHEMATICS|ELEMENTARY MATH\w*)\b/)) return sub('MA');
  if (is(/HUM|SOCIAL STUDIES|^SS\b|^GE\b|^HE\b/)) return sub(c && c < 3 ? 'HU' : 'HUM');
  if (is(/SCIENCE|\bSCI\b|^SC\b|^SP\b|^SB\b/) && !is(/FOOD|SPORT|COMPUT/)) return sub('SCI');
  if (is(/^(CHEM|CHEMISTRY|PC)\b/)) return sub('CHEM');
  if (is(/^(PHY|PHYSICS|PP)\b/)) return sub('PHY');
  if (is(/^(BIO|BIOLOGY|PB)\b/)) return sub('BIO');
  if (is(/^GEOG?(RAPHY)?\b/)) return sub('GEO');
  if (is(/^HIST(ORY)?\b/)) return sub(c && c >= 3 ? 'HUM' : 'HIST');
  if (is(/^LI?T(ERATURE)?\b|LITERATURE/)) return sub('LIT');
  if (is(/^ART\b/)) return sub('ART');
  if (is(/^(D ?& ?T|DT|DESIGN)\b/)) return sub('DT');
  if (is(/^(NFS|FN|NUTRITION|FOOD)\b/)) return sub('NFS');
  if (is(/^(POA|PO|PRINCIPLES|ACCOUNTS)\b/)) return sub('POA');
  if (is(/^(CP|CPA|COMP|COMPUTING|COMPUTER)\b/)) return sub('CP');
  return null;
}
/** Cohort and group from a class such as 3A2, S3TGA, Sec 3 TG B or 5A1. A class such as 3-4 gives the cohort only. */
export function readClass(x) {
  const t = String(x || '').toUpperCase(), m = t.match(/([1-5])\s*[-/]?\s*(?:TG)?\s*[-/]?\s*([AB])(?![A-Z])/);
  const c = +(m?.[1] || t.match(/[1-5]/)?.[0] || 0);
  return { c, tg: m ? m[2] : c === 5 ? 'A' : null };
}
/** The row that looks most like headings, among the first fifteen. */
export const headingRow = rows => rows.slice(0, 15).map((r, i) => [r.filter(h => readHeading(h)).length, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0]?.[1] ?? 0;
export function guessColumns(row, above, c) {
  const cols = row.map((h, i) => readHeading(h, c) || readHeading([above?.[i], h].filter(Boolean).join(' '), c));
  // a running number down the sheet is not a class index, so S/N is left out for a person to choose
  return cols.map((x, i) => x?.is === 'id' && /^(S\W*N\W*O?|SERIAL.*|NO\.?|#)$/i.test(row[i].trim()) ? null : x);
}
/** How a student is named on a page: class and index, with the name when the list has one. */
export const ref = st => [st.name, [st.cls, st.id && `no. ${st.id}`].filter(Boolean).join(' ')].filter(Boolean).join(', ');
export const byRef = (a, b) => `${a.cls} ${a.id || ''} ${a.name || ''}`.localeCompare(`${b.cls} ${b.id || ''} ${b.name || ''}`, 'en', { numeric: true });
/** Class and index numbers that two rows share. */
export const repeated = list => { const n = new Map(); for (const x of list) if (x.id) { const k = `${x.cls} no. ${x.id}`; n.set(k, (n.get(k) || 0) + 1); } return [...n].filter(([, v]) => v > 1).map(([k]) => k); };
/** Students from a sheet, given what each column means. Marks other than a cross or a level are read as a cross. */
export function readStudents(rows, head, cols, { cohort, groups = {} } = {}) {
  const at = k => cols.findIndex(c => c?.is === k), out = [], unplaced = {}, val = (r, k) => at(k) < 0 ? '' : r[at(k)] || '';
  for (const r of rows.slice(head + 1)) {
    const s = {};
    cols.forEach((c, i) => { if (!c?.s) return; const v = (r[i] || '').trim().toUpperCase(); if (!v || /^(0|N|NO|NIL|N\.?A\.?|-+)$/.test(v)) return; s[c.s] = v.match(/G\s?([123])/) ? 'G' + v.match(/G\s?([123])/)[1] : c.lv || s[c.s] || null; });
    if (!Object.keys(s).length) continue;
    const k = val(r, 'class'), from = readClass(k), c = readClass(val(r, 'cohort')).c || from.c || cohort, tg = val(r, 'tg').toUpperCase().match(/[AB]\b/)?.[0] || from.tg || groups[k] || (c === 5 ? 'A' : null);
    if (!c || !tg) { unplaced[k || 'No class'] = (unplaced[k || 'No class'] || 0) + 1; continue; }
    out.push({ name: val(r, 'name'), id: val(r, 'id'), email: val(r, 'email'), cls: k, c, tg, s });
  }
  return { students: out, unplaced };
}
