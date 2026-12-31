// Lists what goes into CoCher's app when Admin One-Stop runs inside it: node portal/tools/oneapp.mjs
// Writes spaceship/cocher/adminone.json. page: the browser loads it, at /cocher3/adminone/. server: the desk needs it. test: only for tools/desk.mjs, never served.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), read = f => fs.readFileSync(path.join(root, f));
/** Every file that these files load, by import or by address, and the files those load. */
export function reach(starts) {
  const seen = new Set(), go = f => {
    if (seen.has(f)) return; seen.add(f); if (!/\.m?js$|\.css$/.test(f)) return; const s = read(f).toString(), at = p => path.posix.normalize(path.posix.join(path.posix.dirname(f), p));
    for (const m of s.matchAll(f.endsWith('.css') ? /url\(["']?([^"')]+)["']?\)/g : /(?:from|import)\s*\(?\s*'(\.[^']+)'|new URL\('([^']+)', import\.meta\.url\)/g)) { const p = m[1] ?? m[2]; if (p && !/^(data:|https?:|#)/.test(p) && fs.existsSync(path.join(root, at(p))) && fs.statSync(path.join(root, at(p))).isFile()) go(at(p)); }
  };
  starts.forEach(go); return seen;
}
export function list() {
  const page = reach(['within.js']), server = reach(['server/desk.js', 'server/memory.js', 'server/reach.js', 'data/structure.json', ...['subjects', 'weeks', 'events', 'choices', 'links'].map(f => `data/sample/${f}.csv`)]), test = new Set([...reach(['tools/desk.mjs']), ...fs.readdirSync(path.join(root, 'data/sample')).map(f => 'data/sample/' + f)]);
  return [...new Set([...page, ...server, ...test])].sort().map(f => ({ file: f, sha256: createHash('sha256').update(read(f)).digest('hex'), ...(page.has(f) && { page: true }), ...(server.has(f) && { server: true }), ...(!page.has(f) && !server.has(f) && { test: true }) }));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { const all = list(); fs.writeFileSync(path.join(root, 'spaceship/cocher/adminone.json'), `[\n${all.map(x => ' ' + JSON.stringify(x)).join(',\n')}\n]\n`); console.log(all.length, 'files:', all.filter(x => x.page).length, 'for the page,', all.filter(x => x.server).length, 'for the server,', all.filter(x => x.test).length, 'for the tests'); }
