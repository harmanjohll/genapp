/* Reads the words and the straight lines of a PDF on this device, with no outside library. It does only what a printed timetable needs: no pictures, no forms.
     const pages = await readPdf(buffer)      [{ width, height, words: [{ text, x0, x1, y, size }], lines: [{ x0, y0, x1, y1 }] }]
   Everything is in points from the top left corner. y of a word is the line it stands on. */
const chars = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return s; };
const SPACE = '\0\t\n\f\r ', STOP = SPACE + '()<>[]{}/%';

/** Reads one value after another: numbers, /names, (text), <hex>, [lists], << dictionaries >>, references and operators. */
function reader(s, pos = 0) {
  const skip = () => { for (;;) { while (pos < s.length && SPACE.includes(s[pos])) pos++; if (s[pos] !== '%') return; while (pos < s.length && s[pos] !== '\n' && s[pos] !== '\r') pos++; } };
  const word = () => { const a = pos; while (pos < s.length && !STOP.includes(s[pos])) pos++; return s.slice(a, pos); };
  const next = () => {
    skip(); if (pos >= s.length) return undefined; const c = s[pos];
    if (c === '/') { pos++; return '/' + word().replace(/#([\da-f]{2})/gi, (m, h) => String.fromCharCode(parseInt(h, 16))); }
    if (c === '(') { let out = '', deep = 1; pos++; for (; pos < s.length; pos++) { const d = s[pos]; if (d === '\\') { const e = s[++pos], o = /^[0-7]{1,3}/.exec(s.slice(pos, pos + 3)); if (o) { out += String.fromCharCode(parseInt(o[0], 8) & 255); pos += o[0].length - 1; } else if (e === '\r') { if (s[pos + 1] === '\n') pos++; } else if (e !== '\n') out += { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[e] ?? e; } else if (d === '(') { deep++; out += d; } else if (d === ')') { if (!--deep) { pos++; break; } out += d; } else out += d; } return { str: out }; }
    if (c === '<' && s[pos + 1] === '<') { pos += 2; const d = {}; for (;;) { skip(); if (pos >= s.length) return d; if (s[pos] === '>') { pos += 2; return d; } const k = next(), v = value(); if (typeof k === 'string') d[k.slice(1)] = v; } }
    if (c === '<') { const e = s.indexOf('>', pos), h = s.slice(pos + 1, e).replace(/\s/g, ''); pos = e + 1; return { str: (h.length % 2 ? h + '0' : h).replace(/../g, x => String.fromCharCode(parseInt(x, 16))) }; }
    if (c === '[') { pos++; const a = []; for (;;) { skip(); if (pos >= s.length) return a; if (s[pos] === ']') { pos++; return a; } a.push(value()); } }
    if (')>]{}'.includes(c)) { pos++; return { op: c }; }
    const w = word(); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(w) ? +w : w === 'true' ? true : w === 'false' ? false : w === 'null' ? null : { op: w };
  };
  /* 12 0 R is one value */
  const value = () => { const v = next(); if (Number.isInteger(v) && v >= 0) { const m = /^\s+\d+\s+R(?![A-Za-z])/.exec(s.slice(pos, pos + 24)); if (m) { pos += m[0].length; return { ref: v }; } } return v; };
  return { value, next, get pos() { return pos; } };
}
async function inflate(raw) {
  const out = [], r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  try { for (;;) { const { done, value } = await r.read(); if (done) break; out.push(value); } } catch (e) { if (!out.length) throw e; } // a stray byte after the end does no harm
  return new Uint8Array(await new Blob(out).arrayBuffer());
}
const times = (a, b) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];

export async function readPdf(buffer) {
  const u = new Uint8Array(buffer), s = chars(u), all = new Map(), re = /(\d+)\s+\d+\s+obj\b/g; if (!s.slice(0, 1024).includes('%PDF')) throw new Error('This is not a PDF.');
  for (let m; (m = re.exec(s));) {
    const r = reader(s, re.lastIndex), v = r.value(), o = { v }, st = /^\s*stream(\r\n|\n|\r)/.exec(s.slice(r.pos, r.pos + 40)); re.lastIndex = r.pos;
    if (st) { const from = r.pos + st[0].length; let n = v.Length; if (typeof n !== 'number' || !/^\s*endstream/.test(s.slice(from + n, from + n + 20))) n = s.indexOf('endstream', from) - from; if (n < 0) n = u.length - from; o.raw = u.subarray(from, from + n); re.lastIndex = from + n; }
    if (v && typeof v === 'object' && v.Encrypt) throw new Error('This PDF is locked. Save or print it again without protection.'); all.set(+m[1], o);
  }
  if (/trailer\s*<<[^]{0,2000}?\/Encrypt/.test(s)) throw new Error('This PDF is locked. Save or print it again without protection.');
  const get = v => v?.ref !== undefined ? all.get(v.ref)?.v : v, data = async o => { const f = [get(o.v.Filter)].flat().filter(Boolean).map(get); if (f.some(x => x !== '/FlateDecode')) throw new Error('This PDF is packed in a way the app cannot read.'); return f.length ? inflate(o.raw) : o.raw; };
  for (const o of [...all.values()]) if (o.v?.Type === '/ObjStm') { const t = chars(await data(o)), r = reader(t), at = []; for (let i = 0; i < get(o.v.N); i++) at.push([r.next(), r.next()]); for (const [n, p] of at) if (!all.has(n)) all.set(n, { v: reader(t, get(o.v.First) + p).value() }); }

  const fonts = new Map();
  async function font(ref) {
    if (fonts.has(ref?.ref)) return fonts.get(ref.ref); const f = get(ref) ?? {}, wide = f.Subtype === '/Type0', d = wide ? get(get(f.DescendantFonts)?.[0]) ?? {} : f, map = new Map(), w = new Map(), code = x => [...x].reduce((n, c) => n * 256 + c.charCodeAt(0), 0), uni = x => { let t = ''; for (let i = 0; i + 1 < x.length; i += 2) t += String.fromCharCode(x.charCodeAt(i) * 256 + x.charCodeAt(i + 1)); return t; };
    const tu = all.get(f.ToUnicode?.ref); if (tu?.raw) { const r = reader(chars(await data(tu))); let run = []; for (let v; (v = r.next()) !== undefined;) { if (!v?.op) { run.push(v); continue; }
      if (v.op === 'endbfchar') for (let i = 0; i + 1 < run.length; i += 2) map.set(code(run[i].str), uni(run[i + 1].str));
      if (v.op === 'endbfrange') for (let i = 0; i + 2 < run.length; i += 3) { const a = code(run[i].str), b = code(run[i + 1].str), to = run[i + 2]; for (let c = a; c <= b && c - a < 65536; c++) map.set(c, Array.isArray(to) ? uni(to[c - a]?.str ?? '') : uni(to.str).slice(0, -1) + String.fromCharCode(uni(to.str).charCodeAt(uni(to.str).length - 1) + c - a)); }
      run = []; } }
    if (wide) { const W = get(d.W) ?? []; for (let i = 0; i < W.length;) { const a = get(W[i]), b = get(W[i + 1]); if (Array.isArray(b)) { b.forEach((x, j) => w.set(a + j, get(x))); i += 2; } else { for (let c = a; c <= b; c++) w.set(c, get(W[i + 2])); i += 3; } } } else (get(f.Widths) ?? []).forEach((x, i) => w.set(get(f.FirstChar) + i, get(x)));
    const out = { wide, text: c => map.get(c) ?? (wide ? '' : String.fromCharCode(c)), width: c => (w.get(c) ?? (wide ? get(d.DW) ?? 1000 : 500)) / 1000 }; if (ref?.ref !== undefined) fonts.set(ref.ref, out); return out;
  }

  const pages = [], walk = async (ref, from = {}, deep = 0) => {
    const p = get(ref); if (!p || deep > 40) return; const has = { Resources: p.Resources ?? from.Resources, MediaBox: p.MediaBox ?? from.MediaBox }; if (p.Kids) { for (const k of get(p.Kids)) await walk(k, has, deep + 1); return; }
    const [l, b, r, t] = get(has.MediaBox).map(get), height = t - b, words = [], lines = []; let now;
    const letter = (text, x0, x1, y, size) => { if (now && Math.abs(now.y - y) < 1 && Math.abs(now.size - size) < .1 && x0 - now.x1 < Math.max(1.5, size * .3) && x0 - now.x1 > -size) { now.text += text; now.x1 = Math.max(x1, now.x1); } else words.push(now = { text, x0, x1, y, size }); };
    const draw = async (body, res, base, depth) => {
      const F = get(res?.Font) ?? {}, X = get(res?.XObject) ?? {}, rd = reader(body), stack = []; let a = [], g = { m: base, f: null, z: 1, c: 0, w: 0, h: 1, l: 0, r: 0 }, tm = [1, 0, 0, 1, 0, 0], tl = tm, path = [], pen;
      const at = (x, y) => [x * g.m[0] + y * g.m[2] + g.m[4], x * g.m[1] + y * g.m[3] + g.m[5]], seg = (p, q) => path.push([...p, ...q]), shift = (x, y) => { tl = times([1, 0, 0, 1, x, y], tl); tm = tl; };
      const show = str => { if (!g.f) return; const step = g.f.wide ? 2 : 1; for (let i = 0; i + step <= str.length; i += step) { const c = step === 2 ? str.charCodeAt(i) * 256 + str.charCodeAt(i + 1) : str.charCodeAt(i), M = times(tm, g.m), w = g.f.width(c) * g.z * g.h, x = M[4] + g.r * M[2], y = M[5] + g.r * M[3], t = g.f.text(c); if (t && Math.abs(M[1]) < 1e-3) letter(t, x - l, x - l + w * M[0], height - (y - b), Math.abs(g.z * M[3])); tm = times([1, 0, 0, 1, w + (g.c + (c === 32 && step === 1 ? g.w : 0)) * g.h, 0], tm); } };
      const paint = fill => { for (const [x0, y0, x1, y1] of path) lines.push({ x0: Math.min(x0, x1) - l, x1: Math.max(x0, x1) - l, y0: height - (Math.max(y0, y1) - b), y1: height - (Math.min(y0, y1) - b), fill }); path = []; };
      for (let v; (v = rd.value()) !== undefined;) {
        if (!v?.op) { a.push(v); continue; }
        switch (v.op) {
          case 'q': stack.push({ ...g }); break; case 'Q': g = stack.pop() ?? g; break; case 'cm': g.m = times(a, g.m); break;
          case 'BT': tm = tl = [1, 0, 0, 1, 0, 0]; now = undefined; break; case 'Tf': g.f = await font(F[a[0].slice(1)]); g.z = a[1]; break; case 'Tm': tm = tl = a.slice(0, 6); break;
          case 'Td': shift(a[0], a[1]); break; case 'TD': g.l = -a[1]; shift(a[0], a[1]); break; case 'T*': shift(0, -g.l); break; case 'Tc': g.c = a[0]; break; case 'Tw': g.w = a[0]; break; case 'Tz': g.h = a[0] / 100; break; case 'TL': g.l = a[0]; break; case 'Ts': g.r = a[0]; break;
          case 'Tj': show(a[0].str); break; case "'": shift(0, -g.l); show(a[0].str); break; case '"': g.w = a[0]; g.c = a[1]; shift(0, -g.l); show(a[2].str); break; case 'TJ': for (const x of a[0]) if (typeof x === 'number') tm = times([1, 0, 0, 1, -x / 1000 * g.z * g.h, 0], tm); else show(x.str); break;
          case 'm': pen = at(a[0], a[1]); break; case 'l': { const q = at(a[0], a[1]); if (pen) seg(pen, q); pen = q; break; } case 're': { const [x, y, w, h] = a, c = [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)]; c.forEach((p, i) => seg(p, c[(i + 1) % 4])); break; }
          case 'S': case 's': case 'B': case 'b': case 'B*': case 'b*': paint(false); break; case 'f': case 'F': case 'f*': paint(true); break; case 'n': path = []; break;
          case 'Do': { const o = all.get(X[a[0]?.slice?.(1)]?.ref); if (o?.v.Subtype === '/Form' && depth < 5) await draw(chars(await data(o)), get(o.v.Resources) ?? res, times((get(o.v.Matrix) ?? [1, 0, 0, 1, 0, 0]).map(get), g.m), depth + 1); break; }
          case 'BI': { const e = body.slice(rd.pos).search(/\sEI\s/); if (e < 0) return; for (const end = rd.pos + e + 3; rd.pos < end && rd.next() !== undefined;); break; }
        }
        a = [];
      }
    };
    let body = ''; for (const c of [p.Contents].flatMap(c => { const v = get(c); return Array.isArray(v) ? v : [c]; })) { const o = all.get(c?.ref); if (o?.raw) body += chars(await data(o)) + '\n'; }
    await draw(body, get(has.Resources), [1, 0, 0, 1, 0, 0], 0); pages.push({ width: r - l, height, words: words.map(w => ({ ...w, text: w.text.replace(/\s+/g, ' ').trim() })).filter(w => w.text), lines });
  };
  const top = [...all.values()].map(o => o.v).filter(v => v?.Type === '/Catalog').at(-1); if (!top) throw new Error('This PDF cannot be read.'); await walk(top.Pages); if (!pages.some(p => p.words.length)) throw new Error('This PDF holds a picture, not words. Export it from the timetable program, not from a scanner.'); return pages;
}
