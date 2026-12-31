// A copy of Co-Cher 3 with every change of spaceship/cocher/changes.json made on it, for the tests. The folder given is only read.
const fs = require('fs'), path = require('path'), os = require('os'), root = path.join(__dirname, '..'), put = path.join(root, 'spaceship/cocher');
exports.FILES = [['admin_one_stop.js', 'js/utils'], ['admin_one_stop_day.js', 'js/utils'], ['hide_names.js', 'js/utils'], ['admin_day.js', 'js/v3'], ['moved.html', 'btyrelief/relief.html'], ['moved.html', 'btyrelief/orgstruc.html'], ['../cocher_card.svg', 'assets/admin_one_stop.svg']];
/** address: where Admin One-Stop is, or '' when it is inside Co-Cher. Gives back the folder, how many changes were made, and those that did not fit. */
exports.copy = from => {
  const cc = fs.mkdtempSync(path.join(os.tmpdir(), 'cocher-')), bad = []; let n = 0; fs.cpSync(from, cc, { recursive: true, filter: f => !/\.(mp4|webm)$/.test(f) });
  for (const { file, edits } of JSON.parse(fs.readFileSync(path.join(put, 'changes.json'), 'utf8'))) for (const e of edits) { const f = path.join(cc, file), s = fs.readFileSync(f, 'utf8'); if (s.split(e.find).length !== 2) bad.push([file, s.split(e.find).length - 1, e.find.slice(0, 120)]); else { fs.writeFileSync(f, s.replace(e.find, () => e.put)); n++; } }
  fs.mkdirSync(path.join(cc, 'assets'), { recursive: true }); for (const [a, b] of exports.FILES) fs.copyFileSync(path.join(put, a), path.join(cc, b, /\.(svg|html)$/.test(b) ? '' : a)); return { cc, n, bad, at: address => fs.writeFileSync(path.join(cc, 'js/utils/admin_one_stop_address.js'), `export const ADMIN_ONE_STOP = '${address}';\n`) };
};
exports.TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json' };
