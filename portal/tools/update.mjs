#!/usr/bin/env node
/* Brings a newer Admin One-Stop into Co-Cher's app on Spaceship, after tools/move.mjs put it there once. All of it, or nothing.
     node update.mjs <new: address of the folder portal, at one commit> <old: the same, at the commit that is there now> <the folder of the app>             looks, and names every file. It writes nothing
     node update.mjs <new> <old> <the folder of the app> --write     does it, but only if every file and every change is right
   A file that is neither the old one nor the new one was changed on Spaceship. Then it stops and says which. It deletes nothing. A second run changes nothing more.
   For our own test: a path instead of an address. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';

const [base, old, app, flag] = process.argv.slice(2), write = flag === '--write', sha = b => createHash('sha256').update(b).digest('hex'), at = f => path.join(app, f), CC = 'public/cocher3/', C = 'spaceship/cocher/';
if (!base || !old || !app || (flag && !write)) { console.log('Give the new address, the old address, and the folder of the app.'); process.exit(1); }
for (const f of [`${CC}js/app.js`, `${CC}adminone/within.js`, 'src/portal/server/desk.js']) if (!fs.existsSync(at(f))) { console.log(`This does not look like the app with Admin One-Stop inside: ${f} is not there. Nothing was written.`); process.exit(1); }

const bad = [], notes = [], out = new Map(), curl = url => new Promise((yes, no) => execFile('curl', ['-fsSL', '--max-time', '60', url], { encoding: 'buffer', maxBuffer: 64e6 }, (e, b) => e ? no(e) : yes(b)));
const get = async url => { if (!/^https:/.test(url)) return fs.readFileSync(url); for (let n = 0; ; n++) try { return await curl(url); } catch (e) { if (n === 2) throw new Error(`could not be read: ${url}`, { cause: e }); } }, json = async (b, f) => JSON.parse(String(await get(`${b}/${C}${f}`)));
/** Every place in the app, with the file that belongs there. */
const places = (files, own) => new Map([...files.flatMap(x => [...(x.page ? [`${CC}adminone/${x.file}`] : []), ...(x.server || x.test ? [`src/portal/${x.file}`] : [])].map(put => [put, x])), ...own.map(x => [x.put, { ...x, file: C + x.file }])]);
const [files, own, changes, files0, own0, changes0] = await Promise.all([...['adminone.json', 'files.json', 'changes.json'].map(f => json(base, f)), ...['adminone.json', 'files.json', 'changes.json'].map(f => json(old, f))]), now = places(files, own), was = places(files0, own0);

// A. the files that are new, or not the same as before
const todo = [...now].filter(([put, x]) => { const here = fs.existsSync(at(put)) ? sha(fs.readFileSync(at(put))) : '', o = was.get(put)?.sha256 ?? ''; if (here === x.sha256) return false; if (x.once) { if (x.sha256 !== o) (/\.test\.ts$/.test(put) ? notes : bad).push(/\.test\.ts$/.test(put) ? `${put} is Spaceship's own test and was left alone` : `${put}: this one is filled in by hand, so it must be changed by hand`); return false; } if (here !== o) { bad.push(`${put}: ${here ? 'was changed on Spaceship' : 'is not there'}. It was left alone`); return false; } return true; });
await Promise.all(Array.from({ length: 8 }, async () => { for (let t; (t = todo.shift());) try { const b = await get(`${base}/${t[1].file}`); if (sha(b) !== t[1].sha256) bad.push(`${t[1].file}: another SHA-256`); else out.set(t[0], b); } catch (e) { bad.push(e.message); } }));
for (const put of was.keys()) if (!now.has(put)) notes.push(`${put} is no longer used. It was left there`);
// B. the changes in Co-Cher's own files that are new
const key = (f, e) => JSON.stringify([f, e.find, e.put]), had = new Set(changes0.flatMap(x => x.edits.map(e => key(x.file, e)))); let made = 0;
for (const x of changes) for (const e of x.edits) {
  if (had.has(key(x.file, e))) continue; const f = CC + x.file; if (!fs.existsSync(at(f))) { bad.push(`${f} is not there`); continue; } const s = String(out.get(f) ?? fs.readFileSync(at(f))); if (s.includes(e.put)) continue;
  const n = s.split(e.find).length - 1; if (n !== 1) { bad.push(`${x.file}: found ${n} times, must be once (${x.what}): ${e.find.slice(0, 160)}`); continue; } out.set(f, Buffer.from(s.replace(e.find, () => e.put))); made++;
}
// C. browsers take the new files only when these two numbers change. They are written last, so they show that the rest is in
if ([...out.keys()].some(f => f.startsWith(CC))) for (const [f, re, say] of [['js/v3/version.js', /(export const VERSION = '\d+\.\d+\.)(\d+)'/, 'VERSION'], ['sw.js', /(const CACHE = 'cocher3-v)(\d+)'/, 'CACHE']]) { const s = fs.readFileSync(at(CC + f), 'utf8'); if (!re.test(s)) { bad.push(`${f}: ${say} was not found`); continue; } out.set(CC + f, Buffer.from(s.replace(re, (_, a, n) => { notes.push(`${say} goes to ${a.replace(/.*'/, '')}${+n + 1}`); return `${a}${+n + 1}'`; }))); }

console.log(`Files to write: ${out.size}. New changes in Co-Cher's own files: ${made}`); for (const f of [...out.keys()].sort()) console.log('  ' + f); for (const n of notes.sort()) console.log('Note: ' + n);
if (bad.length) { console.log(`\n${bad.length} NOT RIGHT:\n  ${bad.sort().join('\n  ')}\nNothing was written.`); process.exit(1); }
if (!out.size) { console.log('\nEverything is there already.'); process.exit(0); }
if (!write) { console.log('\nEverything fits. Nothing was written. Run it again with --write.'); process.exit(0); }
for (const [f, b] of out) { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), b); }
const wrong = [...out].filter(([f, b]) => !fs.readFileSync(at(f)).equals(b)); console.log(wrong.length ? `\n${wrong.length} files were not written as they should be: ${wrong.map(x => x[0]).join(', ')}` : `\nDone. ${out.size} files were written and read back.`); process.exit(wrong.length ? 1 : 0);
