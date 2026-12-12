// Checks for the 201 course app. Run before every push:
//   node 201/tools/check.mjs        (first time: npm install in 201/tools)
// Every line must say PASS. Exits 1 on any FAIL.
//
// 1. Writing rules in every Markdown file (HANDOFF.md excepted: it is Harman's brief, kept as written).
// 2. Every page, opened in a real browser at phone and desktop sizes:
//    writing rules on the text a person sees, structure, local links, the version in the footer,
//    tap target size, reflow at 320px, console errors, and an axe scan for WCAG 2.1 A and AA.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, relative, extname, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const APP = resolve(HERE, '..');          // 201/
const REPO = resolve(APP, '..');          // genapp/
const SKIP_DIRS = new Set(['node_modules', 'out', '.git']);
const EXEMPT_MD = new Set(['HANDOFF.md']);

const results = [];
const pass = (name) => results.push({ ok: true, name });
const fail = (name, detail) => results.push({ ok: false, name, detail });

// ---------- writing rules ----------

const DASHES = /[-‐‑‒–—―−]/;
const BANNED = [
  /\bdelv(e|es|ed|ing)\b/i, /\btapestr(y|ies)\b/i, /\bjourney(s|ed|ing)?\b/i, /\bunlock(s|ed|ing)?\b/i,
  /\bembark(s|ed|ing)?\b/i, /\bfork(s|ed|ing)?\b/i, /\bflap(s|ped|ping)?\b/i, /\bhonestly\b/i,
  /\bactually\b/i, /\bdiv(e|es|ed|ing)\b/i, /\bdove\b/i, /\blaunch(es|ed|ing)?\b/i, /\bgenuinely\b/i,
  /\bI hope this helps\b/i,
];
// A Markdown line that quotes the rules themselves ends with this marker.
const QUOTED = '<!-- rules: quoted -->';

function writingProblems(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (DASHES.test(line)) out.push(`dash or hyphen: "${clip(line)}"`);
    for (const re of BANNED) {
      const m = line.match(re);
      if (m) out.push(`banned word "${m[0]}": "${clip(line)}"`);
    }
  }
  return out;
}
const clip = (s) => (s.trim().length > 90 ? s.trim().slice(0, 87) + '...' : s.trim());

// Markdown to the words a reader sees: drop code, link targets, syntax.
function markdownText(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let fence = false;
  let front = lines[0] === '---';
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (front) { if (i > 0 && line === '---') front = false; else if (i > 0) out.push(line.replace(/^[\w ]+:\s*/, '')); continue; }
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    if (line.includes(QUOTED)) continue;
    if (/^\s*([-*_]\s*){3,}$/.test(line)) continue;            // rule or slide break
    if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)) continue; // table rule
    line = line
      .replace(/<!--.*?-->/g, '')
      .replace(/`[^`]*`/g, '')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/<https?:[^>]+>/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/^\s*#{1,6}\s+/, '')
      .replace(/^\s*>\s?/, '')
      .replace(/^\s*([-*+]|\d+\.)\s+/, '');
    out.push(line);
  }
  return out.join('\n');
}

function walk(dir, ext, list = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, ext, list);
    else if (extname(name) === ext) list.push(p);
  }
  return list;
}

for (const file of walk(APP, '.md')) {
  const rel = relative(APP, file);
  if (EXEMPT_MD.has(rel)) continue;
  const problems = writingProblems(markdownText(readFileSync(file, 'utf8')));
  if (problems.length) fail(`writing  ${rel}`, problems);
  else pass(`writing  ${rel}`);
}

// ---------- version ----------

const versionsMd = readFileSync(join(APP, 'VERSIONS.md'), 'utf8');
const topVersion = (versionsMd.match(/^##\s+v(\d+\.\d+(?:\.\d+)?)/m) || [])[1];
if (!topVersion) fail('version  VERSIONS.md', ['no "## vN.N" heading found']);

// ---------- pages in a browser ----------

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.md': 'text/markdown; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// Serve the repo root, as GitHub Pages does, so /201/ behaves like /genapp/201/.
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = resolve(REPO, '.' + path);
  if (!file.startsWith(REPO)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// Every HTML file, plus the screens and states listed in tools/visits.json,
// plus every #/ route linked from a visited screen.
const visits = JSON.parse(readFileSync(join(HERE, 'visits.json'), 'utf8')).visit;
const queue = [...walk(APP, '.html').map((f) => relative(REPO, f).split(sep).join('/')), ...visits];
const seen = new Set();
const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const browser = await chromium.launch();

const SIZES = [
  { label: 'phone', width: 390, height: 844 },
  { label: 'desktop', width: 1280, height: 800 },
];

try {
  while (queue.length) {
    const page = queue.shift();
    if (seen.has(page) || seen.size >= 60) continue;
    seen.add(page);
    const url = `${base}/${page}`;
    const name = page.replace(/^201\//, '') || 'index';

    for (const size of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
      const p = await ctx.newPage();
      const errors = [];
      p.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
      p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
      p.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
      p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`); });
      await p.goto(url, { waitUntil: 'networkidle' });
      await p.waitForFunction(() => !document.querySelector('main[aria-busy]'), null, { timeout: 5000 }).catch(() => {});

      const tag = `${size.label.padEnd(7)} ${name}`;

      if (errors.length) fail(`errors   ${tag}`, errors); else pass(`errors   ${tag}`);

      await p.addScriptTag({ path: axePath });
      const axe = await p.evaluate(async () => {
        // Open every disclosure so the scan sees what a reader can open.
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join('; ')})`);
      });
      if (axe.length) fail(`axe      ${tag}`, axe); else pass(`axe      ${tag}`);

      const taps = await p.evaluate(() => {
        const small = [];
        const els = document.querySelectorAll('button, .button, input:not([type=hidden]), select, textarea, [role=button], nav a, summary, .tap, .bar a, .choice');
        for (const el of els) {
          if (el.classList.contains('skip')) continue;
          if (el.matches('.choice input')) continue;  // the whole card is the target
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (r.height < 48 || r.width < 48) small.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" is ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        return small;
      });
      if (taps.length) fail(`taps     ${tag}`, taps); else pass(`taps     ${tag}`);

      if (size.label === 'phone') {
        // Everything a person reads: rendered text plus the labels screen readers speak.
        const text = await p.evaluate(() => {
          const bits = [document.title, document.body.innerText];
          for (const el of document.querySelectorAll('[alt], [aria-label], [title], [placeholder], meta[name=description]')) {
            for (const a of ['alt', 'aria-label', 'title', 'placeholder', 'content']) if (el.getAttribute(a)) bits.push(el.getAttribute(a));
          }
          return bits.join('\n');
        });
        const words = writingProblems(text);
        if (words.length) fail(`writing  ${name}`, words); else pass(`writing  ${name}`);

        const structure = await p.evaluate(() => {
          const out = [];
          if (!document.documentElement.lang) out.push('no lang on <html>');
          if (!document.querySelector('meta[name=viewport]')) out.push('no viewport meta');
          if (!document.title.trim()) out.push('no <title>');
          const h1 = document.querySelectorAll('h1').length;
          if (h1 !== 1) out.push(`${h1} h1 elements, want 1`);
          if (!document.querySelector('main')) out.push('no <main>');
          if (/^Loading/.test(document.querySelector('h1')?.textContent || '')) out.push('still loading after 5 seconds');
          return out;
        });
        const v = await p.evaluate(() => document.querySelector('[data-version]')?.textContent.trim() || '');
        if (v !== topVersion) structure.push(`footer says version "${v}", VERSIONS.md says "${topVersion}"`);
        if (structure.length) fail(`structure ${name}`, structure); else pass(`structure ${name}`);

        const links = await p.evaluate(() =>
          [...document.querySelectorAll('a[href], link[href], script[src], img[src], source[src]')]
            .map((el) => el.href || el.src)
            .filter((u) => u.startsWith(location.origin)));
        const broken = [];
        for (const link of new Set(links)) {
          const u = new URL(link);
          let file = resolve(REPO, '.' + decodeURIComponent(u.pathname));
          if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
          if (!existsSync(file)) broken.push(u.pathname);
          if (u.hash.startsWith('#/')) queue.push(u.pathname.slice(1) + u.search + u.hash);
        }
        if (broken.length) fail(`links    ${name}`, broken); else pass(`links    ${name}`);

        await p.setViewportSize({ width: 320, height: 640 });
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) fail(`reflow   ${name}`, [`${overflow}px sideways scroll at 320px wide`]); else pass(`reflow   ${name}`);
      }
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}

// ---------- report ----------

let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`PASS  ${r.name}`);
  else {
    failed++;
    console.log(`FAIL  ${r.name}`);
    for (const d of r.detail) console.log(`        ${d}`);
  }
}
console.log(failed ? `\n${failed} FAIL of ${results.length}` : `\nAll ${results.length} PASS`);
process.exit(failed ? 1 : 0);
