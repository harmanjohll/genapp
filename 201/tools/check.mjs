// Checks for the 201 course app. Run before every push:
//   node 201/tools/check.mjs        (first time: npm install in 201/tools)
// Every line must say PASS. Exits 1 on any FAIL.
//
// 1. Writing rules in every Markdown file (HANDOFF.md excepted: it is Harman's brief, kept as written).
// 2. Every page, opened in a real browser at phone and desktop sizes:
//    writing rules on the text a person sees, structure, local links, the version in the footer,
//    tap target size, reflow at 320px, console errors, and an axe scan for WCAG 2.1 A and AA.
// 3. Flows, end to end: the journal, the slides, plans, and a live room with 100 simulated phones on a local relay.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, relative, extname, dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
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

// A local relay, so live screens connect here and never to the public one.
// The app reads the relay from saved state only on localhost; every context below sets it.
const { Aedes } = await import('aedes');
const { WebSocketServer, createWebSocketStream } = require('ws');
const broker = await Aedes.createBroker();
const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 });
wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)));
await new Promise((r) => wss.on('listening', r));
const relay = `ws://127.0.0.1:${wss.address().port}/mqtt`;
async function newContext(opts) {
  const c = await browser.newContext(opts);
  await c.addInitScript((url) => localStorage.setItem('201:relay', JSON.stringify(url)), relay);
  return c;
}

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
    const item = queue.shift();
    // A visit is a path, or { "url": path, "store": { key: value } } to start with saved state.
    const page = typeof item === 'string' ? item : item.url;
    const seed = typeof item === 'string' ? null : item.store;
    const key = page + (seed ? ' ' + JSON.stringify(seed) : '');
    if (seen.has(key)) continue;
    if (seen.size >= 150) { fail('visits   cap', [`stopped at 150 visits; ${queue.length + 1} left unchecked. Raise the cap or trim visits.json`]); break; }
    seen.add(key);
    const url = `${base}/${page}`;
    const name = (page.replace(/^201\//, '') || 'index') + (seed ? ' (saved state)' : '');

    for (const size of SIZES) {
      const ctx = await newContext({ viewport: { width: size.width, height: size.height } });
      if (seed) {
        await ctx.addInitScript((pairs) => {
          if (sessionStorage.getItem('seeded')) return;
          sessionStorage.setItem('seeded', '1');
          for (const [k, v] of Object.entries(pairs)) localStorage.setItem('201:' + k, JSON.stringify(v));
        }, seed);
      }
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
          if (el.classList.contains('skip') || el.classList.contains('visually-hidden')) continue;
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
          if (u.hash.startsWith('#/')) {
            // Follow the screen, not the date preview: visits.json covers the dated states.
            const keep = new URLSearchParams(u.search); keep.delete('on');
            const q = keep.toString();
            const next = u.pathname.slice(1).replace(/index\.html$/, '') + (q ? `?${q}` : '') + u.hash;
            // Saved state matters on the screens visits.json names; links from them are followed fresh.
            queue.push(next);
          }
        }
        if (broken.length) fail(`links    ${name}`, broken); else pass(`links    ${name}`);

        await p.setViewportSize({ width: 320, height: 640 });
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) fail(`reflow   ${name}`, [`${overflow}px sideways scroll at 320px wide`]); else pass(`reflow   ${name}`);
      }
      await ctx.close();
    }
  }
  await flows();
  await liveFlow();
} finally {
  await browser.close();
  server.close();
  for (const c of wss.clients) c.terminate();
  wss.close();
  broker.close();
}

// ---------- flows: what a leader does, end to end ----------

async function flows() {
  // Journal: write, read back, edit, back up, delete, restore, survive a reload.
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const go = async (hash) => { await p.goto(`${base}/201/?on=2027-02-23${hash}`, { waitUntil: 'networkidle' }); };
  const count = () => p.locator('.entry').count();
  try {
    await p.goto(`${base}/201/?group=days&on=2027-02-23#/journal/log`, { waitUntil: 'networkidle' });
    await p.click('button[type=submit]');
    if (!(await p.textContent('#journal-error')).trim()) problems.push('an empty entry saved without a message');
    const boxes = p.locator('textarea');
    await boxes.nth(0).fill('Built a parent reply skill.');
    await boxes.nth(1).fill('It drafted well; it missed one urgent request.');
    await boxes.nth(2).fill('Add an urgency check. Try it with my VP.');
    const session = await p.locator('#j-session').inputValue();
    if (session !== 'Day 1') problems.push(`session picker chose "${session}", want "Day 1"`);
    await p.click('button[type=submit]');
    await p.waitForSelector('.entry');
    if ((await count()) !== 1) problems.push('the new entry is not in the list');

    await p.click('.entry a');
    await p.waitForSelector('#journal-form');
    await p.locator('textarea').nth(0).fill('Built a parent reply skill, version 2.');
    await p.click('button[type=submit]');
    await p.waitForSelector('.entry');
    if (!(await p.textContent('.entry-text')).includes('version 2')) problems.push('an edit did not save');

    await go('#/journal');
    if ((await count()) !== 1) problems.push('the entry did not survive a reload');

    await p.click('summary:has-text("Keep or move")');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=backup]')]);
    const backupPath = await dl.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    if (backup.entries?.length !== 1) problems.push('the backup does not hold the entry');
    const [dlText] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=text]')]);
    if (!readFileSync(await dlText.path(), 'utf8').includes('urgency check')) problems.push('the text download is missing the entry');

    await p.click('.entry a');
    await p.waitForSelector('[data-delete]');
    p.once('dialog', (d) => d.accept());
    await p.click('[data-delete]');
    await p.waitForSelector('h1:has-text("Your journal")');
    if ((await count()) !== 0) problems.push('delete did not remove the entry');

    await p.click('summary:has-text("Keep or move")');
    await p.setInputFiles('[data-restore]', backupPath);
    await p.waitForSelector('.entry');
    if ((await count()) !== 1) problems.push('restore did not bring the entry back');
    if (!/Restored 1 entry/.test(await p.textContent('[role=status]'))) problems.push('restore gave no message');

    await p.setInputFiles('[data-restore]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') });
    await p.waitForFunction(() => /not a journal backup/.test(document.querySelector('[role=status]').textContent));
    if ((await count()) !== 1) problems.push('a bad file changed the journal');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  await ctx.close();
  if (problems.length) fail('flow     journal', problems); else pass('flow     journal');

  // Slides: open from Today on a session day, answer a poll, move with the keyboard, keep the card.
  const sp = [];
  const c2 = await newContext({ viewport: { width: 390, height: 844 } });
  const q = await c2.newPage();
  const qerr = [];
  q.on('pageerror', (e) => qerr.push(e.message));
  try {
    await q.goto(`${base}/201/?group=days&on=2027-02-23`, { waitUntil: 'networkidle' });
    await q.click('a:has-text("Open the slides")');
    await q.waitForSelector('.slide-count');
    if ((await q.textContent('.slide-count')).trim() !== '1 of 10') sp.push(`first slide count reads "${await q.textContent('.slide-count')}"`);
    await q.keyboard.press('ArrowRight');
    await q.waitForSelector('[data-poll]');
    await q.click('.poll .choice >> nth=1');
    await q.reload({ waitUntil: 'networkidle' });
    if (!(await q.isChecked('.poll input >> nth=1'))) sp.push('a poll answer did not survive a reload');
    await q.goto(`${base}/201/?on=2027-02-23#/slides/move1/10`, { waitUntil: 'networkidle' });
    await q.click('#card-form button[type=submit]');
    if (!/at least one line/.test(await q.textContent('#card-form [role=status]'))) sp.push('an empty card saved without a message');
    await q.fill('#c-0', 'Drafting a newsletter from public dates');
    await q.fill('#c-2', 'Telling a parent about a sanction');
    await q.click('#card-form button[type=submit]');
    await q.waitForSelector('#card-form [role=status] a');
    await q.click('#card-form [role=status] a');
    await q.waitForSelector('.entry');
    if (!/Take home card/.test(await q.textContent('.entry-meta'))) sp.push('the card is not in the journal');
    await q.click('.entry a');
    await q.waitForSelector('#journal-form');
    if ((await q.inputValue('textarea >> nth=2')) !== 'Telling a parent about a sanction') sp.push('the card opens in the journal without its answers');
    await q.goto(`${base}/201/#/slides/nothere/1`, { waitUntil: 'networkidle' });
    if (!/not here/.test(await q.textContent('h1'))) sp.push('a missing deck does not say so');
  } catch (e) {
    sp.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (qerr.length) sp.push(...qerr.map((e) => `page error: ${e}`));
  await c2.close();
  if (sp.length) fail('flow     slides', sp); else pass('flow     slides');

  // Plans: set a goal and steps, tick a step, survive a reload, travel in a backup, clear a plan.
  const pl = [];
  const c3 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const r = await c3.newPage();
  const rerr = [];
  r.on('pageerror', (e) => rerr.push(e.message));
  try {
    await r.goto(`${base}/201/?group=days#/plans`, { waitUntil: 'networkidle' });
    if ((await r.locator('.plan').count()) !== 3) pl.push('the plans screen does not show three stages');
    await r.click('a[href="#/plans/30"]');
    await r.waitForSelector('#plan-form');
    await r.click('#plan-form button[type=submit]');
    if (!(await r.textContent('#plan-error')).trim()) pl.push('an empty plan saved without a message');
    await r.fill('#p-goal', 'An agent that drafts my weekly staff update');
    await r.fill('#p-s0', 'Pick the task');
    await r.fill('#p-s1', 'Write the skill');
    await r.click('#plan-form .choice:has-text("Under way")');
    await r.click('#plan-form button[type=submit]');
    await r.waitForSelector('[data-step]');
    if (!/Under way/.test(await r.textContent('.plan >> nth=0'))) pl.push('the plan does not show it is under way');
    await r.click('.steps .choice >> nth=0');
    if (!/1 of 2 done/.test(await r.textContent('[data-count="30"]'))) pl.push('ticking a step did not update the count');
    if (!/Saved/.test(await r.textContent('#plans-status'))) pl.push('ticking a step gave no message');
    await r.reload({ waitUntil: 'networkidle' });
    if (!(await r.isChecked('[data-step="30/0"]'))) pl.push('a ticked step did not survive a reload');

    await r.goto(`${base}/201/#/journal`, { waitUntil: 'networkidle' });
    await r.click('summary:has-text("Keep or move")');
    const [dl] = await Promise.all([r.waitForEvent('download'), r.click('[data-export=backup]')]);
    const backupPath = await dl.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    if (backup.plans?.['30']?.steps?.[0]?.done !== true) pl.push('the backup does not hold the plan');
    await r.evaluate(() => localStorage.removeItem('201:plans'));
    await r.reload({ waitUntil: 'networkidle' });
    await r.click('summary:has-text("Keep or move")');
    await r.setInputFiles('[data-restore]', backupPath);
    await r.waitForFunction(() => /and 1 plan/.test(document.querySelector('[role=status]').textContent));
    await r.goto(`${base}/201/#/plans/30`, { waitUntil: 'networkidle' });
    if ((await r.inputValue('#p-s1')) !== 'Write the skill') pl.push('the restored plan lost its steps');

    for (const id of ['#p-goal', '#p-s0', '#p-s1']) await r.fill(id, '');
    await r.click('#plan-form button[type=submit]');
    await r.waitForSelector('.plan');
    if (await r.locator('[data-step]').count()) pl.push('clearing a plan left its steps');
  } catch (e) {
    pl.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (rerr.length) pl.push(...rerr.map((e) => `page error: ${e}`));
  await c3.close();
  if (pl.length) fail('flow     plans', pl); else pass('flow     plans');
}

// ---------- live: a facilitator, one real phone, and 100 simulated phones ----------

async function liveFlow() {
  const problems = [];
  const errs = [];
  const watch = (page, who) => {
    page.on('pageerror', (e) => errs.push(`${who} page error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(`${who} console: ${m.text()}`); });
  };
  const hostCtx = await newContext({ viewport: { width: 1280, height: 800 } });
  const hp = await hostCtx.newPage();
  watch(hp, 'console');
  const phoneCtx = await newContext({ viewport: { width: 390, height: 844 } });
  const pp = await phoneCtx.newPage();
  watch(pp, 'phone');
  const { joinRoom, newId } = await import(pathToFileURL(join(APP, 'assets/sync.js')).href);
  const sims = [];
  const SIMS = 100;
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await test()) return true; await new Promise((r) => setTimeout(r, 50)); }
    problems.push(`timed out: ${what}`);
    return false;
  };
  const pct = (list, p) => { const a = [...list].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.ceil((p / 100) * a.length) - 1)] : NaN; };
  const hostStatus = () => hp.textContent('#host-status');
  const phoneStatus = () => pp.textContent('#live-status');
  let load = null;

  try {
    // The facilitator opens a room.
    await hp.goto(`${base}/201/#/host`, { waitUntil: 'networkidle' });
    await hp.click('#host-form button[type=submit]');
    await hp.waitForSelector('[data-go]');
    const code = (await hp.textContent('.room-code')).trim();
    await until(async () => /Connected/.test(await hostStatus()), 5000, 'the console never connected');

    // A leader types the code, in lower case, and follows.
    await pp.goto(`${base}/201/#/live`, { waitUntil: 'networkidle' });
    await pp.click('#join-form button[type=submit]');
    if (!/four letters/.test(await pp.textContent('#join-error'))) problems.push('an empty code gave no message');
    await pp.fill('#room-code', code.toLowerCase());
    await pp.click('#join-form button[type=submit]');
    await until(async () => /Slide 1 of/.test(await phoneStatus()), 5000, 'the phone did not reach slide 1');
    await until(async () => /1 phone in the room/.test(await hostStatus()), 5000, 'the console did not count the phone');

    // Next on the console: the phone follows to the poll, and answers it.
    await hp.click('[data-go="1"]');
    await pp.waitForSelector('[data-poll]', { timeout: 5000 });
    await pp.click('.poll .choice >> nth=1');
    if (!/Your answer is in/.test(await pp.textContent('.poll [role=status]'))) problems.push('a live answer gave no message');

    // 100 more phones join and answer.
    const expected = [0, 1, 0];
    for (let i = 0; i < SIMS; i++) {
      const v = newId();
      const sim = { v, states: [] };
      sim.conn = joinRoom({
        code, role: 'phone', url: relay,
        onStatus(st) { if (st === 'open') sim.conn.send({ t: 'hi', v }); },
        onMessage(m) { sim.states.push({ at: Date.now(), m }); if (m.roll) sim.conn.send({ t: 'hi', v }); },
      });
      sims.push(sim);
    }
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 2)), 10000, 'not every simulated phone reached slide 2');
    for (const [i, sim] of sims.entries()) {
      const c = i % 3;
      expected[c]++;
      sim.conn.send({ t: 'vote', v: sim.v, deck: 'move1', n: 2, c });
    }
    const total = SIMS + 1;
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, `the console did not count ${total} phones`);
    await until(async () => new RegExp(`^${total} answers`).test((await hp.textContent('.result-total')).trim()), 10000, `the console did not count ${total} answers`);
    const counts = await hp.$$eval('.result-count', (els) => els.map((e) => Number(e.textContent.split(',')[0])));
    if (counts.join() !== expected.join()) problems.push(`the console counts ${counts.join()}, want ${expected.join()}`);

    // Show results: every phone sees the room.
    let t0 = Date.now();
    await hp.click('[data-show]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.show && s.m.tally?.join() === expected.join())), 10000, 'not every phone got the results');
    const showLag = sims.map((x) => (x.states.find((s) => s.m.show && s.m.tally?.join() === expected.join())?.at || Infinity) - t0);
    await pp.waitForSelector('.results', { timeout: 5000 });
    if (!new RegExp(`${total} answers`).test(await pp.textContent('.results'))) problems.push('the phone shows the wrong total');
    if (!/Yours/.test(await pp.textContent('.results'))) problems.push('the phone does not mark its own answer');

    // Next: everyone moves.
    t0 = Date.now();
    await hp.click('[data-go="1"]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 3 && s.at >= t0)), 10000, 'not every phone reached slide 3');
    const moveLag = sims.map((x) => (x.states.find((s) => s.m.n === 3 && s.at >= t0)?.at || Infinity) - t0);
    await until(async () => /Slide 3 of/.test(await phoneStatus()), 5000, 'the phone did not reach slide 3');
    if (!/#\/slides\/move1\/3$/.test(await pp.getAttribute('#own-pace', 'href'))) problems.push('"Go at my own pace" does not keep the slide');

    // A stray sender with its own id is ignored. One that copies the console's id gets only checked slides.
    const hostId = await hp.evaluate(() => JSON.parse(localStorage.getItem('201:host')).id);
    const stray = joinRoom({ code, role: 'host', url: relay });
    await until(() => stray.ready, 5000, 'the stray sender never connected');
    stray.send({ t: 'state', h: 'strangerid1', deck: 'move1', n: 5, show: false, tally: null });
    stray.send({ t: 'state', h: hostId, deck: '../../secret', n: 1 });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 999 });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 3, show: true, tally: ['<b>x</b>', 1, 2] });
    stray.send({ text: '<img src=x onerror=alert(1)>' });
    await new Promise((r) => setTimeout(r, 800));
    if (!/Slide 3 of/.test(await phoneStatus())) problems.push('a stray message moved the phone');
    if (await pp.locator('.results').count()) problems.push('a stray message showed results');
    stray.close();

    // The relay drops everyone: all reconnect, and the room carries on.
    for (const c of wss.clients) c.terminate();
    await until(async () => /Connected/.test(await hostStatus()), 10000, 'the console did not reconnect');
    await until(async () => /Following room/.test(await phoneStatus()), 10000, 'the phone did not reconnect');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'the count did not recover after the drop');
    t0 = Date.now();
    await hp.click('[data-go="1"]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 4 && s.at >= t0)), 10000, 'after the drop, not every phone reached slide 4');
    const dropLag = sims.map((x) => (x.states.find((s) => s.m.n === 4 && s.at >= t0)?.at || Infinity) - t0);

    // The facilitator reloads: same room, same slide, answers kept, phones counted again.
    await hp.reload({ waitUntil: 'networkidle' });
    await hp.waitForSelector('[data-go]');
    if ((await hp.textContent('.slide-count')).trim() !== '4 of 10') problems.push('a reload lost the console\'s place');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'after a reload, the console did not count the phones again');
    const kept = await hp.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('201:host')).votes['move1/2'] || {}).length);
    if (kept !== total) problems.push(`after a reload the console holds ${kept} answers, want ${total}`);

    // Close the room: phones say so.
    hp.once('dialog', (d) => d.accept());
    await hp.click('[data-close]');
    await hp.waitForSelector('h1:has-text("Open a live room")');
    await until(async () => /has ended/.test(await pp.textContent('h1')), 5000, 'the phone did not hear the room close');
    await until(() => sims.every((x) => x.states.some((s) => s.m.end === true)), 5000, 'not every simulated phone heard the room close');

    load = { showLag, moveLag, dropLag };
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  for (const x of sims) x.conn.close();
  await hostCtx.close();
  await phoneCtx.close();
  if (errs.length) problems.push(...errs);
  if (problems.length) fail('flow     live room', problems); else pass('flow     live room');

  if (load) {
    const line = (label, lag) => `${label} p95 ${pct(lag, 95)}ms, slowest ${Math.max(...lag)}ms`;
    const name = `load     ${SIMS + 1} phones: ${line('results', load.showLag)}; ${line('next slide', load.moveLag)}; ${line('after a drop', load.dropLag)}`;
    const slow = [load.showLag, load.moveLag, load.dropLag].some((lag) => pct(lag, 95) > 2000 || !Number.isFinite(Math.max(...lag)));
    if (slow) fail(name, ['want every phone within 2 seconds at p95']); else pass(name);
  } else fail('load     live room', ['the live flow stopped before the load test']);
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
