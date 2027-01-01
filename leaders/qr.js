/* A small QR code, so that a phone can open the room from the big screen. Written here after the published standard (ISO/IEC 18004), so nothing comes from outside.
   Byte mode, the lowest level of repair, versions 1 to 5: up to 106 characters, which is plenty for a link to a room. Brought over from the course on AI for a group. */
import { s } from './ui.js';
const REPAIR = [0, 7, 10, 15, 20, 26], DATA = [0, 19, 34, 55, 80, 108], LEVEL = 1, Q = 4;
const times = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function divisor(n) { const r = Array(n).fill(0); r[n - 1] = 1; let root = 1; for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = times(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = times(root, 2); } return r; }
function rest(data, div) { const r = Array(div.length).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= times(c, f); }); } return r; }
function encode(bytes) {
  let v = 1; while (v <= 5 && 12 + bytes.length * 8 > DATA[v] * 8) v++; if (v > 5) throw new Error('too long for a QR code here');
  const most = DATA[v] * 8, bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }; put(4, 4); put(bytes.length, 8); for (const b of bytes) put(b, 8); put(0, Math.min(4, most - bits.length)); put(0, (8 - (bits.length % 8)) % 8);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0)); for (let p = 0xec; data.length < DATA[v]; p ^= 0xfd) data.push(p); return { v, words: [...data, ...rest(data, divisor(REPAIR[v]))] };
}
const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0, (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0];
/** The squares of the code: true is dark. */
export function squares(text) {
  const { v, words } = encode([...new TextEncoder().encode(text)]), n = v * 4 + 17, dark = Array.from({ length: n }, () => Array(n).fill(false)), fixed = Array.from({ length: n }, () => Array(n).fill(false)), set = (x, y, on) => { dark[y][x] = on; fixed[y][x] = true; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy, d = Math.max(Math.abs(dx), Math.abs(dy)); if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); }
  if (v > 1) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(n - 7 + dx, n - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  const format = m => { const val = (LEVEL << 3) | m; let r = val; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const bits = ((val << 10) | r) ^ 0x5412, bit = i => ((bits >>> i) & 1) === 1; for (let i = 0; i <= 5; i++) set(8, i, bit(i)); set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i)); set(8, n - 8, true); };
  format(0); let i = 0; for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - k : k; if (!fixed[y][x] && i < words.length * 8) { dark[y][x] = ((words[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; } } }
  const flip = m => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[m](x, y)) dark[y][x] = !dark[y][x]; }; let best = 0, low = Infinity; for (let m = 0; m < 8; m++) { flip(m); format(m); const c = cost(dark, n); if (c < low) { best = m; low = c; } flip(m); } flip(best); format(best); return dark;
}
/** The standard's four rules for choosing the pattern that a phone reads best. */
function cost(dark, n) {
  let c = 0, on = 0; const lines = [...dark.map(r => r.map(d => (d ? 1 : 0)).join('')), ...dark.map((_, x) => dark.map(r => (r[x] ? 1 : 0)).join(''))];
  for (const l of lines) { for (const run of l.match(/0{5,}|1{5,}/g) ?? []) c += run.length - 2; for (const re of [/(?=10111010000)/g, /(?=00001011101)/g]) c += (l.match(re) ?? []).length * 40; }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (dark[y][x]) on++; if (x < n - 1 && y < n - 1 && dark[y][x + 1] === dark[y][x] && dark[y + 1][x] === dark[y][x] && dark[y + 1][x + 1] === dark[y][x]) c += 3; } return c + Math.floor(Math.abs(on * 20 - n * n * 10) / (n * n)) * 10;
}
export const qr = (text, label) => { const d = squares(text), n = d.length + Q * 2; return s('svg', { class: 'qr', viewBox: `0 0 ${n} ${n}`, role: 'img', 'aria-label': label, 'shape-rendering': 'crispEdges' }, s('rect', { width: n, height: n, fill: '#fff' }), s('path', { fill: '#000', d: d.flatMap((r, y) => r.map((on, x) => (on ? `M${x + Q} ${y + Q}h1v1h-1z` : ''))).join('') })); };
