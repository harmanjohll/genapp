// The libraries that CoCher keeps as its own copies once it holds the school's records: node portal/tools/vendor.mjs <a folder where each npm package is unpacked as name_version/package>
// Writes spaceship/cocher/vendor.json: where each file goes in cocher3/, where to get it, and its SHA-256. The npm registry and jsdelivr hold the same bytes.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const from = process.argv[2], out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../spaceship/cocher/vendor.json'), K = 'katex@0.16.11';
const want = [['chart.umd.js', 'chart.js@4.4.6', 'dist/chart.umd.js'], ['katex/katex.min.css', K, 'dist/katex.min.css'], ['katex/katex.min.js', K, 'dist/katex.min.js'], ['katex/auto-render.min.js', K, 'dist/contrib/auto-render.min.js'],
  ...fs.readdirSync(path.join(from, K.replace('@', '_'), 'package/dist/fonts')).filter(f => f.endsWith('.woff2')).sort().map(f => [`katex/fonts/${f}`, K, `dist/fonts/${f}`]),
  ['pdf.min.mjs', 'pdfjs-dist@4.10.38', 'build/pdf.min.mjs'], ['pdf.worker.min.mjs', 'pdfjs-dist@4.10.38', 'build/pdf.worker.min.mjs'], ['jszip.min.js', 'jszip@3.10.1', 'dist/jszip.min.js'], ['pptxgen.bundle.js', 'pptxgenjs@3.12.0', 'dist/pptxgen.bundle.js']];
const rows = want.map(([to, pack, f]) => ({ put: 'vendor/' + to, link: `https://cdn.jsdelivr.net/npm/${pack}/${f}`, sha256: createHash('sha256').update(fs.readFileSync(path.join(from, pack.replace('@', '_'), 'package', f))).digest('hex') }));
rows.push({ put: 'vendor/xlsx.full.min.js', link: 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js', sha256: '' }); // not on npm. Whoever gets it writes the value in the reply
fs.writeFileSync(out, `[\n${rows.map(r => ' ' + JSON.stringify(r)).join(',\n')}\n]\n`); console.log(rows.length, 'files');
