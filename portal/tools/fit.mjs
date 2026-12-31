#!/usr/bin/env node
/* Do the prepared changes fit this copy of Co-Cher? It only reads, and says so in words. It writes nothing.
     node fit.mjs <changes.json> <github.json> <the folder cocher3> [another folder with files of cocher3, such as src/data/cocher3]
   Made for Co-Cher's Spaceship chat, whose copy may differ from the one on GitHub.
   To make github.json again, from a copy of Co-Cher 3 as it is on GitHub:
     node portal/tools/fit.mjs --list <the folder cocher3> */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const CODE = /\.(js|mjs|html|css)$/, short = text => createHash('sha256').update(text.replace(/\r\n/g, '\n')).digest('hex').slice(0, 16);
const walk = (dir, at = '') => fs.readdirSync(path.join(dir, at), { withFileTypes: true }).flatMap(e => { const f = path.posix.join(at, e.name); return e.isDirectory() ? (['node_modules', 'adminone', 'vendor'].includes(e.name) ? [] : walk(dir, f)) : CODE.test(f) ? [f] : []; });
/** Makes the edits on a text, one after the other. Those that do not fit are given back, and left out. */
export const make = (text, edits) => { const bad = []; for (const e of edits) { const n = text.split(e.find).length - 1; if (n === 1) text = text.replace(e.find, () => e.put); else bad.push({ ...e, n, done: text.includes(e.put) }); } return { text, bad }; };
/** The lines of a text that look most like what was looked for. */
export const near = (text, find) => { const words = s => new Set(s.match(/[A-Za-z_]\w{2,}/g) ?? []), lines = text.split('\n'), want = find.split('\n').reduce((a, b) => words(b).size > words(a).size ? b : a), w = words(want); let best = 0, at = -1; lines.forEach((l, i) => { const h = words(l); let n = 0; for (const x of w) if (h.has(x)) n++; const score = n / (w.size + h.size - n || 1); if (score > best) { best = score; at = i; } }); return best < 0.3 ? null : { line: at + 1, text: lines.slice(Math.max(0, at - 2), at + 4).map(l => l.slice(0, 400)).join('\n') }; };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [a, b, ...dirs] = process.argv.slice(2), read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
  if (a === '--list') { // the copy on GitHub, with step 2 made on it, as it should stand on Spaceship
    const put = path.join(path.dirname(fileURLToPath(import.meta.url)), '../spaceship/cocher'), done = read(path.join(put, 'changes.json')).filter(x => x.step === 2), out = {};
    for (const f of walk(b)) out[f] = short(make(fs.readFileSync(path.join(b, f), 'utf8'), done.filter(x => x.file === f).flatMap(x => x.edits)).text);
    fs.writeFileSync(path.join(put, 'github.json'), JSON.stringify(out, null, 1) + '\n'); console.log(`${Object.keys(out).length} files`);
  } else if (!dirs.length) { console.log('Give changes.json, github.json and the folder cocher3.'); process.exit(1); } else {
    const here = new Map(); for (const d of dirs) for (const f of walk(d)) if (!here.has(f)) here.set(f, path.join(d, f)); // the first folder wins
    const text = f => fs.readFileSync(here.get(f), 'utf8'), git = read(b), todo = new Map(); for (const x of read(a).filter(x => x.step === 3)) todo.set(x.file, [...(todo.get(x.file) ?? []), ...x.edits.map(e => ({ ...e, what: x.what }))]);
    const list = (name, l) => console.log(`${name}: ${l.length}${l.length ? '\n  ' + l.join('\n  ') : ''}`), names = Object.keys(git);
    console.log('PART 1. This copy beside the one on GitHub'); console.log(`The same: ${names.filter(f => here.has(f) && short(text(f)) === git[f]).length} of ${names.length}`);
    list('Different', names.filter(f => here.has(f) && short(text(f)) !== git[f]).map(f => f + (todo.has(f) ? '   (we change this one)' : ''))); list('Not here', names.filter(f => !here.has(f))); list('Only here', [...here.keys()].filter(f => !(f in git)));
    console.log('\nPART 2. The changes'); let fit = 0, all = 0; const say = [];
    for (const [f, edits] of todo) { all += edits.length; if (!here.has(f)) { say.push(`${f}: THE FILE IS NOT HERE (${edits.length} changes)`); continue; } const s = text(f), { bad } = make(s, edits); fit += edits.length - bad.length;
      for (const e of bad) { const c = near(s, e.find); say.push(`${f}: ${e.done ? 'ALREADY DONE' : e.n ? `THERE ${e.n} TIMES` : 'NOT THERE'} (${e.what})\n  We look for:\n${e.find.split('\n').slice(0, 6).map(l => '    ' + l.slice(0, 400)).join('\n')}${c ? `\n  Closest, at line ${c.line}:\n${c.text.split('\n').map(l => '    ' + l).join('\n')}` : '\n  Nothing like it was found.'}`); } }
    console.log(`They fit: ${fit} of ${all}`); if (say.length) console.log('\n' + say.join('\n\n')); console.log('\nNothing was changed.');
  }
}
