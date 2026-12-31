#!/usr/bin/env node
/* Brings Admin One-Stop into Co-Cher's app on Spaceship. All of it, or nothing.
     node move.mjs <address of the folder portal, at one commit> <the folder of the app>             looks, and says what it would do. It writes nothing
     node move.mjs <address of the folder portal, at one commit> <the folder of the app> --write     does it, but only if every file and every change is right
   It writes in public/cocher3/, src/portal/, src/server/, src/models/DeskRecord.ts and src/routes/api/desk.ts, and nowhere else. It deletes nothing. A second run changes nothing more.
   For our own test: a path instead of the address, and VENDOR=<a folder that holds the libraries>. */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';

const [base, app, flag] = process.argv.slice(2), write = flag === '--write', sha = b => createHash('sha256').update(b).digest('hex'), at = f => path.join(app, f), CC = 'public/cocher3/';
if (!base || !app || (flag && !write)) { console.log('Give the address of the folder portal and the folder of the app.'); process.exit(1); }
for (const f of [`${CC}js/app.js`, 'src/models/index.ts', 'src/server/db.ts', 'src/server/auth/session.ts']) if (!fs.existsSync(at(f))) { console.log(`This does not look like the app: ${f} is not there. Nothing was written.`); process.exit(1); }

const bad = [], notes = [], out = new Map(), curl = url => new Promise((yes, no) => execFile('curl', ['-fsSL', '--max-time', '60', url], { encoding: 'buffer', maxBuffer: 64e6 }, (e, b) => e ? no(e) : yes(b)));
const get = async url => { if (!/^https:/.test(url)) return fs.readFileSync(url); for (let n = 0; ; n++) try { return await curl(url); } catch (e) { if (n === 2) throw new Error(`could not be read: ${url}`, { cause: e }); } }, json = async f => JSON.parse(String(await get(`${base}/${f}`)));
const each = async (list, go) => { const todo = [...list]; await Promise.all(Array.from({ length: 8 }, async () => { for (let x; (x = todo.shift());) try { await go(x); } catch (e) { bad.push(e.message); } })); };
const same = (f, b) => fs.existsSync(at(f)) && fs.readFileSync(at(f)).equals(b), put = (f, b) => { if (!same(f, b)) out.set(f, b); };

const C = 'spaceship/cocher/', [files, changes, vendor, own] = await Promise.all([json(`${C}adminone.json`), json(`${C}changes.json`), json(`${C}vendor.json`), json(`${C}files.json`)]);
// A. the files of Admin One-Stop
await each(files, async x => { const b = await get(`${base}/${x.file}`); if (sha(b) !== x.sha256) return bad.push(`${x.file}: another SHA-256`); if (x.page) put(`${CC}adminone/${x.file}`, b); if (x.server || x.test) put(`src/portal/${x.file}`, b); });
// B. files of ours, for Co-Cher's pages and for its server. A server file that is there already is left alone, because one of them is filled in by hand
await each(own, async x => { const b = await get(`${base}/${C}${x.file}`); if (sha(b) !== x.sha256) return bad.push(`${x.file}: another SHA-256`); if (x.once && fs.existsSync(at(x.put))) return same(x.put, b) || notes.push(`${x.put} is there already and differs. It was left alone`); put(x.put, b); });
put(`${CC}js/utils/admin_one_stop_address.js`, Buffer.from("export const ADMIN_ONE_STOP = '';\n"));
// C. the changes in Co-Cher's own files
// This file is written last of all, so it shows that an earlier run was complete, and the changes are in
const LAST = `${CC}adminone/within.js`, before = fs.existsSync(at(LAST)); let made = 0; const by = new Map(); for (const x of before ? [] : changes.filter(x => x.step === 3)) by.set(x.file, [...(by.get(x.file) ?? []), ...x.edits.map(e => ({ ...e, what: x.what }))]);
for (const [f, edits] of by) {
  if (!fs.existsSync(at(CC + f))) { bad.push(`${f} is not there`); continue; } let s = fs.readFileSync(at(CC + f), 'utf8'); const was = s;
  for (const e of edits) { if (/^(const CACHE =|export const VERSION =)/.test(e.find)) continue; const n = s.split(e.find).length - 1; if (n === 1) { s = s.replace(e.find, () => e.put); made++; } else bad.push(`${f}: found ${n} times, must be once (${e.what}): ${e.find.slice(0, 160)}`); }
  if (f === 'sw.js') s = s.replace(/(const CACHE = 'cocher3-v)(\d+)'/, (_, a, n) => { notes.push(`CACHE goes from v${n} to v${+n + 1}`); return `${a}${+n + 1}'`; });
  if (f === 'js/v3/version.js') s = s.replace(/(export const VERSION = ')(\d+)\.(\d+)\.\d+'/, (_, a, x, y) => { notes.push(`VERSION goes to ${x}.${+y + 1}.0`); return `${a}${x}.${+y + 1}.0'`; });
  if (s !== was) out.set(CC + f, Buffer.from(s));
}
// D. the libraries
await each(vendor, async x => { const f = CC + x.put; if (x.sha256 && fs.existsSync(at(f)) && sha(fs.readFileSync(at(f))) === x.sha256) return; const b = await get(process.env.VENDOR ? path.join(process.env.VENDOR, x.put) : x.link); if (x.sha256 ? sha(b) !== x.sha256 : !b.includes('0.20.3')) return bad.push(`${x.put}: not the file we expect`); if (!x.sha256) notes.push(`${x.put} has SHA-256 ${sha(b)} (${b.length} bytes). Please report it`); put(f, b); });

const count = p => [...out.keys()].filter(f => f.startsWith(p)).length;
console.log(`Files to write: ${out.size} (${CC}adminone ${count(`${CC}adminone/`)}, ${CC}vendor ${count(`${CC}vendor/`)}, src/portal ${count('src/portal/')}, other ${out.size - count(`${CC}adminone/`) - count(`${CC}vendor/`) - count('src/portal/')})`); console.log(`Changes in Co-Cher's own files: ${before ? 'made by an earlier run' : `${made} to make`}`); for (const n of notes.sort()) console.log('Note: ' + n);
if (bad.length) { console.log(`\n${bad.length} NOT RIGHT:\n  ${bad.sort().join('\n  ')}\nNothing was written.`); process.exit(1); }
if (!write) { console.log('\nEverything fits. Nothing was written. Run it again with --write.'); process.exit(0); }
if (out.has(LAST)) { const b = out.get(LAST); out.delete(LAST); out.set(LAST, b); }
for (const [f, b] of out) { fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), b); }
const wrong = [...out].filter(([f, b]) => !same(f, b)); console.log(wrong.length ? `\n${wrong.length} files were not written as they should be: ${wrong.map(x => x[0]).join(', ')}` : `\nDone. ${out.size} files were written and read back.`); process.exit(wrong.length ? 1 : 0);
