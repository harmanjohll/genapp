// How long the screens a leader opens most take on slow wifi, from a cold start (v0.146, audit 143, F129).
// Each audit's table of times comes from here, so the next audit can repeat it with the same settings.
//
//   node 201/tools/slow.mjs                  the live site
//   node 201/tools/slow.mjs http://localhost:8765/201/   any copy of the site, such as an older version served here
//
// The settings never change between audits: a phone 390 pixels wide, 400 kilobits a second each way, 400 ms of
// delay, nothing cached, three cold starts a screen. It prints the median, the three runs and the files asked for,
// as a Markdown table to paste. A screen counts as open once it has drawn and stopped saying it is busy.
// A copy served here goes uncompressed, so it runs slower than the live site; compare like with like.
import { require } from './check/lib.mjs';

const { chromium } = require('playwright');
const SITE = process.argv[2] || 'https://harmanjohll.github.io/genapp/201/';
const KBPS = 400;
const DELAY_MS = 400;
const RUNS = 3;
const SCREENS = [
  ['Today', '#/today'],
  ['A toy problem', '#/toys/data'],
  ['A slide', '#/slides/move3/2'],
  ['A mind map', '#/minds/move3'],
  ['The course at a glance', '#/map'],
];

const browser = await chromium.launch();
console.log(`${SITE}, ${KBPS} kilobits a second, ${DELAY_MS} ms of delay, the median of ${RUNS} cold starts\n`);
console.log('| Screen | Median | Runs | Files |');
console.log('|---|---|---|---|');
for (const [name, at] of SCREENS) {
  const times = [];
  let files = 0;
  for (let i = 0; i < RUNS; i++) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: DELAY_MS, downloadThroughput: KBPS * 1024 / 8, uploadThroughput: KBPS * 1024 / 8 });
    let asked = 0;
    page.on('request', () => { asked++; });
    const start = Date.now();
    await page.goto(SITE + at);
    await page.waitForFunction(() => document.querySelector('main h1') && document.querySelector('main[data-drawn]') && !document.querySelector('main[aria-busy]'), null, { timeout: 90000 });
    times.push((Date.now() - start) / 1000);
    files = asked;
    await ctx.close();
  }
  times.sort((a, b) => a - b);
  console.log(`| ${name} | ${times[Math.floor(RUNS / 2)].toFixed(1)} s | ${times.map((t) => t.toFixed(1)).join(', ')} | ${files} |`);
}
await browser.close();
