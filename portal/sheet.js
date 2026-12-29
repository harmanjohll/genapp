/* Reads .xlsx and .csv on this device, with no outside library. The same reader as Exam Admin's; the two apps do not share files. */
import { csv } from './engine.js';

const text = b => new TextDecoder().decode(b);
/* Outlook and older Excel save a .csv in the letters of Windows, where ’ is one byte that is not UTF-8 */
const plain = b => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } };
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
  if (/\.csv$/i.test(filename)) return [{ name: filename, rows: csv(plain(new Uint8Array(buf)).replace(/^\ufeff/, '')).map(r => r.map(c => c.trim())) }];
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
