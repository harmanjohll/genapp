// Lists what goes into CoCher's app when Admin One-Stop runs inside it: node portal/tools/oneapp.mjs
// Writes spaceship/cocher/files.json (our files for CoCher itself) and spaceship/cocher/adminone.json. page: the browser loads it, at /cocher3/adminone/. server: the desk needs it. test: only for tools/desk.mjs, never served.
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
/** Our own files for Co-Cher's app, and where each goes there. once: not written over when it is there, because Spaceship may have filled in a line. */
const OWN = { 'admin_one_stop.js': 'public/cocher3/js/utils/', 'admin_one_stop_day.js': 'public/cocher3/js/utils/', 'hide_names.js': 'public/cocher3/js/utils/', 'admin_day.js': 'public/cocher3/js/v3/', 'moved.html': ['public/cocher3/btyrelief/relief.html', 'public/cocher3/btyrelief/orgstruc.html'], 'server/desk.ts': 'src/server/', 'server/desk-store.ts': 'src/server/', 'server/desk-db.ts': 'src/server/', 'server/desk-holds.ts': 'src/server/', 'server/desk-request.ts': 'src/server/', 'server/desk-owners.ts': 'src/server/', 'server/desk-store.test.ts': 'src/server/__tests__/', 'server/DeskRecord.ts': 'src/models/', 'server/api-desk.ts': 'src/routes/api/desk.ts' };
export const own = () => Object.entries(OWN).flatMap(([file, to]) => [to].flat().map(t => [file, t])).map(([file, to]) => ({ file, put: to.endsWith('/') ? to + path.basename(file) : to, sha256: createHash('sha256').update(read('spaceship/cocher/' + file)).digest('hex'), ...(file.startsWith('server/') && { once: true }) }));
const lines = l => `[\n${l.map(x => ' ' + JSON.stringify(x)).join(',\n')}\n]\n`;
if (process.argv[1] === fileURLToPath(import.meta.url)) { fs.writeFileSync(path.join(root, 'spaceship/cocher/files.json'), lines(own())); const all = list(); fs.writeFileSync(path.join(root, 'spaceship/cocher/adminone.json'), lines(all)); console.log(all.length, 'files:', all.filter(x => x.page).length, 'for the page,', all.filter(x => x.server).length, 'for the server,', all.filter(x => x.test).length, 'for the tests'); }
