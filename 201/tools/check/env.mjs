// What the browser checks run on: the repo served as GitHub Pages serves it, a local relay, the browser, axe,
// and the one way the suite moves between screens.
import { readFileSync, statSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, relative, extname, resolve, sep } from 'node:path';
import { require, REPO } from './lib.mjs';

// ---------- pages in a browser ----------

export const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// Serve the repo root, as GitHub Pages does, so /201/ behaves like /genapp/201/.
export const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = resolve(REPO, '.' + path);
  if (!file.startsWith(REPO)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
export const base = `http://127.0.0.1:${server.address().port}`;

// A local relay, so live screens connect here and never to the public one.
// The app reads the relay from saved state only on localhost; every context below sets it.
export const { Aedes } = await import('aedes');
export const { WebSocketServer, createWebSocketStream } = require('ws');
export const broker = await Aedes.createBroker();
export const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 });
wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)));
await new Promise((r) => wss.on('listening', r));
export const relay = `ws://127.0.0.1:${wss.address().port}/mqtt`;
export async function newContext(opts) {
  const c = await browser.newContext(opts);
  await c.addInitScript((url) => localStorage.setItem('201:relay', JSON.stringify(url)), relay);
  return c;
}


export const { chromium } = require('playwright');
// axe loads from this site, as any script must under the page's security policy.
export const axeUrl = '/' + relative(REPO, require.resolve('axe-core/axe.min.js')).split(sep).join('/');
export const browser = await chromium.launch();

// axe on a page as it stands, for screens that show only part way through a flow (audit 21, F38).
export async function axeScan(p) {
  // Let any motion settle first: contrast is judged on what stays on the screen, not on a fade half way through.
  await p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, { timeout: 5000 }).catch(() => {});
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ url: base + axeUrl });
  return p.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join('; ')})`);
  });
}

// ---------- moving between screens ----------

// Opens an address, or reloads, and waits until the page has loaded and no request has been open for QUIET ms
// (v0.127, audit 123). Playwright's networkidle waits the same way for 500 ms; over 532 loads in the page sweep that
// was a third of the suite's time. Every request the page makes must still finish, or fail on its own line.
const QUIET = 150;
export async function arrive(pg, url) {
  // A move within the page, where the hash alone changes, loads nothing: the app redraws, and openScreen waits for that.
  const within = url !== null && pg.url().split('#')[0] === url.split('#')[0];
  let open = 0;
  let last = performance.now();
  const up = () => { open++; };
  const down = () => { open = Math.max(0, open - 1); last = performance.now(); };
  pg.on('request', up); pg.on('requestfinished', down); pg.on('requestfailed', down);
  try {
    if (url === null) await pg.reload({ waitUntil: 'load' });
    else await pg.goto(url, { waitUntil: 'load' });
    const end = performance.now() + 10000;
    while (!within && performance.now() < end && (open > 0 || performance.now() - last < QUIET)) await new Promise((r) => setTimeout(r, 25));
  } finally {
    pg.off('request', up); pg.off('requestfinished', down); pg.off('requestfailed', down);
  }
}

// Opens a screen of the app and waits until the app has drawn and wired it (v0.52, audit 49, F53). An address that
// differs only in its hash does not reload the page, so waiting for the network proves nothing: the old screen may
// still be showing. The app marks main with the hash it last drew, so we clear the mark, move, and wait for it.
// The same address twice would not redraw at all, so that reloads instead.
export async function openScreen(pg, path) {
  const url = `${base}/201/${path}`;
  await pg.evaluate(() => document.querySelector('main')?.removeAttribute('data-drawn')).catch(() => {});
  await arrive(pg, pg.url() === url ? null : url);
  const ok = await pg.waitForFunction(() => {
    const m = document.querySelector('main');
    return m && m.hasAttribute('data-drawn') && m.dataset.drawn === location.hash;
  }, null, { timeout: 10000 }).catch(() => null);
  if (!ok) throw new Error(`${path || 'the start page'} did not finish drawing within 10 seconds`);
}

// Close everything the suite opened.
export async function close() {
  await browser.close();
  server.close();
  for (const c of wss.clients) c.terminate();
  wss.close();
  broker.close();
}
