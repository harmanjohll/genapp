// Records every film into a video a parent can save, or the school can attach to a Parents Gateway post.
// Run: node parents/tools/films.mjs            (all films)
//      node parents/tools/films.mjs day calendar   (only these)
// Needs Playwright with Chromium, and ffmpeg. Writes media/films/<name>.mp4, a poster <name>.jpg, and films.json.
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = fileURLToPath(new URL('../', import.meta.url)), site = fileURLToPath(new URL('../../', import.meta.url)), out = here + 'media/films/';
mkdirSync(out, { recursive: true });

// A small server for the site, so the pages load as they do for a parent.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.ics': 'text/calendar', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const server = createServer((q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^([/\\])+/, ''), f = join(site, p.endsWith('/') || !p ? p + 'index.html' : p);
  if (!f.startsWith(site) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}/parents/`;

// Frames come from the browser as it paints; each keeps its own time, so the video plays at the real pace.
async function capture(page, size, run) {
  const cdp = await page.context().newCDPSession(page), frames = [];
  cdp.on('Page.screencastFrame', f => { frames.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: size[0], maxHeight: size[1], everyNthFrame: 1 });
  const t0 = Date.now() / 1000; await run(); const t1 = Date.now() / 1000;
  await cdp.send('Page.stopScreencast'); await new Promise(r => setTimeout(r, 200));
  return { frames: frames.filter(f => f.t >= t0 - .5), t1 };
}
function encode(name, { frames, t1 }, posterAt) {
  if (frames.length < 10) throw new Error(name + ': too few frames');
  const dir = mkdtempSync(join(tmpdir(), 'film-')); let list = 'ffconcat version 1.0\n';
  frames.forEach((f, i) => { const file = `f${String(i).padStart(5, '0')}.jpg`; writeFileSync(join(dir, file), Buffer.from(f.data, 'base64'));
    const d = Math.max(.001, ((frames[i + 1] ? frames[i + 1].t : t1) - f.t)); list += `file ${file}\nduration ${d.toFixed(4)}\n`; });
  list += `file f${String(frames.length - 1).padStart(5, '0')}.jpg\n`; writeFileSync(join(dir, 'list.txt'), list);
  const mp4 = out + name + '.mp4', jpg = out + name + '.jpg';
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4]);
  const secs = frames.length ? t1 - frames[0].t : 0;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(0, secs * posterAt).toFixed(2)), '-i', mp4, '-frames:v', '1', '-q:v', '4', jpg]);
  rmSync(dir, { recursive: true, force: true });
  return Math.round(secs);
}

// The films are listed by the page itself: the five in widgets.js, and a how to film for each quick answer with steps.
const browser = await chromium.launch();
const listPage = await browser.newPage(); await listPage.goto(base + 'film.html?f=day'); await listPage.waitForFunction(() => window.FILM_READY);
const C = await listPage.evaluate(() => BPS.content()), WJS = readFileSync(here + 'widgets.js', 'utf8');
await listPage.close();
const FILMS = [...WJS.slice(WJS.indexOf('const FILMS = {')).matchAll(/^    ([a-z]+): \{ title:/gm)].map(x => x[1]);
const howtos = C.tasks.filter(t => (t.steps || []).length).map(t => 'howto:' + t.id);
const want = process.argv.slice(2), all = [...FILMS, ...howtos, 'calendar'].filter(k => !want.length || want.includes(k) || want.includes(k.replace('howto:', '')));
const index = existsSync(out + 'films.json') ? JSON.parse(readFileSync(out + 'films.json', 'utf8')) : {};

for (const key of all) {
  const name = key.replace(':', '-');
  let secs;
  if (key === 'calendar') secs = await calendar(name);
  else {
    const page = await browser.newPage({ viewport: { width: 480, height: 640 }, deviceScaleFactor: 1.5 });
    await page.goto(base + 'film.html?rec=1&f=' + encodeURIComponent(key)); await page.waitForFunction(() => window.FILM_READY && window.FILM_START);
    await page.evaluate(() => document.fonts.ready);
    const h = await page.evaluate(() => Math.ceil(document.querySelector('main').getBoundingClientRect().bottom + 6));
    await page.setViewportSize({ width: 480, height: h + (h % 2) }); await page.waitForTimeout(600);
    const shot = await capture(page, [720, 2000], async () => { await page.waitForTimeout(500); await page.evaluate(() => window.FILM_START()); await page.waitForFunction(() => window.FILM_DONE, null, { timeout: 120000, polling: 100 }); });
    secs = encode(name, shot, .45); await page.close();
  }
  index[name] = { src: `media/films/${name}.mp4`, s: secs };
  console.log(`Recorded ${name}.mp4, ${secs} seconds`);
}
writeFileSync(out + 'films.json', JSON.stringify(index, null, 1) + '\n');
await browser.close(); server.close();

// A real recording of our own screens: subscribing to the school's dates. Taps are shown as rings; the last tap is not made.
async function calendar(name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), page = await ctx.newPage();
  await page.goto(base + 'index.html#term'); await page.waitForSelector('.mast'); await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: `.recsub{position:fixed;left:0;right:0;top:54px;z-index:999;background:#000C53;color:#fff;font:700 17px/1.35 Calibri,Carlito,system-ui,sans-serif;text-align:center;padding:12px 16px;transition:opacity .3s}
    .recring{position:fixed;z-index:998;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;border:4px solid #FFE200;background:rgba(255,226,0,.25);pointer-events:none;animation:recring 1s ease-out both}
    @keyframes recring{0%{transform:scale(.4);opacity:0}30%{transform:scale(1);opacity:1}100%{transform:scale(1.25);opacity:.85}}` });
  const say = t => page.evaluate(t => { let b = document.querySelector('.recsub'); if (!b) { b = document.createElement('div'); b.className = 'recsub'; document.body.append(b); } b.textContent = t; }, t);
  const ring = async sel => { const el = page.locator(sel).first(); if (sel.startsWith('.calsub')) { await el.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'smooth' })); await page.waitForTimeout(900); } else await el.scrollIntoViewIfNeeded(); const b = await el.boundingBox();
    await page.evaluate(([x, y]) => { document.querySelectorAll('.recring').forEach(r => r.remove()); const r = document.createElement('div'); r.className = 'recring'; r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.append(r); }, [b.x + b.width / 2, b.y + b.height / 2]); };
  const clear = () => page.evaluate(() => document.querySelectorAll('.recring').forEach(r => r.remove()));
  const shot = await capture(page, [540, 1080], async () => {
    await say('Put the school\'s dates in your phone\'s calendar.'); await page.waitForTimeout(2600);
    await say('1. Open Calendar on this site.'); await page.waitForTimeout(900); await ring('.tabs [data-tab=year]'); await page.waitForTimeout(1100);
    await page.locator('.tabs [data-tab=year]').click(); await clear(); await page.waitForTimeout(1500);
    await say('2. Choose your child\'s level.'); await page.waitForTimeout(900); await ring('.levels [data-v="1"]'); await page.waitForTimeout(1100);
    await page.locator('.levels [data-v="1"]').click(); await clear(); await page.waitForTimeout(1500);
    await say('3. Tap Add to my phone\'s calendar.'); await page.waitForTimeout(800); await ring('.calsub a.btn'); await page.waitForTimeout(2600);
    await say('4. Your phone asks to add the calendar. Agree. Later changes usually follow within a day or so.'); await page.waitForTimeout(3800);
  });
  await ctx.close(); return encode(name, shot, .7);
}
