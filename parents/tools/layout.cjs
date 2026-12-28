// Opens every page as a parent would and looks for faults of layout: a page out of its place, things on top of one another,
// (An iPhone has no Calibri and uses a wider lettering; 'phone lettering' stands in for it.)
// text cut off, a page wider than the screen, and buttons that something else covers. Then it walks the step by step guides.
// Run: node parents/tools/layout.cjs            (every page, five sizes, larger text and dark)
//      node parents/tools/layout.cjs 390        (one size only; or several, as 320,360)
// Needs Playwright with Chromium. It serves the site itself.
const { createServer } = require('http'), { readFileSync, existsSync, statSync } = require('fs'), { join, extname, normalize } = require('path');
const { chromium } = require('playwright');
const site = join(__dirname, '..', '..'), here = join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const server = createServer((q, r) => { const p = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/^([/\\])+/, ''), f = join(site, p.endsWith('/') || !p ? p + 'index.html' : p);
  if (!f.startsWith(site) || !existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); });
const year = JSON.parse(readFileSync(join(here, 'content/2027.json'), 'utf8'));
const PAGES = ['term', 'year', 'letters', 'howto', 'find', 'heart', ...year.guides.map(g => 'guide/' + g.id)];
const SIZES = [['320', 320, 640], ['360', 360, 740], ['390', 390, 844], ['390 larger text', 390, 844, 'big'], ['390 dark', 390, 844, 'dark'], ['320 phone lettering', 320, 640, 'ios'], ['375 phone lettering', 375, 740, 'ios'], ['430 phone lettering, larger', 430, 860, 'ios big'], ['768', 768, 1024], ['1280', 1280, 800]];

const IOS = `:root{--sans:'Liberation Sans',Arial,sans-serif!important}body,button,input{font-family:'Liberation Sans',Arial,sans-serif}`;

// Runs in the page. Films and drawings place things on top of one another on purpose, so what is inside them is left out.
const look = async () => {
  const out = [], W = document.documentElement.clientWidth, art = '.wplayer,.wscreen,.wfilm,.gart,.wstagebox,svg,.nexus,canvas,.wwheel,.globe', name = e => `${e.tagName.toLowerCase()}${e.className && e.className.baseVal === undefined && e.className ? '.' + String(e.className).trim().split(/\s+/).slice(0, 2).join('.') : ''} "${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 32)}"`;
  const main = document.querySelector('main'), seen = e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && +c.opacity > .05 && (!e.checkVisibility || e.checkVisibility()); };
  main.querySelectorAll('details').forEach(d => d.open = true); await new Promise(r => setTimeout(r, 350));
  if (document.documentElement.scrollWidth > W + 1) { const w = [...main.querySelectorAll('*')].filter(e => seen(e) && !e.closest('svg') && e.getBoundingClientRect().right > W + 1).slice(-1)[0]; out.push(`wider than the screen by ${document.documentElement.scrollWidth - W}: ${w ? name(w) : ''}`); }
  for (const e of main.children) if (/fixed|absolute/.test(getComputedStyle(e).position)) out.push('page out of its place: ' + name(e));
  for (const e of main.querySelectorAll('*')) if (seen(e) && getComputedStyle(e).position === 'absolute' && e.offsetParent === document.body && (e.innerText || '').trim() && !e.closest('[class*=sr]')) out.push('floating loose on the page: ' + name(e));
  const foot = document.querySelector('footer'); if (foot && main.lastElementChild && main.lastElementChild.getBoundingClientRect().bottom > foot.getBoundingClientRect().top + 2) out.push('page runs over the footer');
  // words cut off, and words outside the screen
  for (const e of main.querySelectorAll('*')) { if (e.closest(art) || !seen(e)) continue; if (getComputedStyle(e).webkitLineClamp !== 'none') continue; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()); if (!own) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (/hidden|clip/.test(c.overflowX + c.overflowY) && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 3) && !/sr|vh/.test(e.className)) out.push('words cut off: ' + name(e)); }
  // anything that sticks out of a card or a film that then cuts it off
  for (const e of main.querySelectorAll('a.btn,button,h1,h2,h3,p,li,b,img,.fchip,.fpill,.fcard,.wpin')) { if (e.closest('svg') || !seen(e) || e.closest('.wsnav,.fi,.fcard:not(.on)')) continue; const r = e.getBoundingClientRect(); let p = e.parentElement; while (p !== main && !/hidden|clip/.test(getComputedStyle(p).overflowX)) p = p.parentElement; if (p === main) { if (r.right > W + 1 || r.left < -1) out.push('off the screen: ' + name(e)); continue; } const q = p.getBoundingClientRect(); if (r.right > q.right + 2 || r.left < q.left - 2) out.push('cut off at the side: ' + name(e)); }
  for (const e of main.querySelectorAll('.fchip,.fpill,.gtile b,.kinds .chip,.term b,.gstat b,.fcard b')) if (seen(e) && !e.closest('.fcard:not(.on)')) { const R = document.createRange(); R.selectNodeContents(e); const r = R.getBoundingClientRect(), q = e.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) out.push('words wider than their box: ' + name(e)); }
  // the names on a map
  const pins = [...main.querySelectorAll('.wpin,.whome')].filter(seen).map(e => [e, e.getBoundingClientRect()]); pins.forEach(([a, r], i) => pins.slice(i + 1).forEach(([b, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(`names on a map collide: ${name(a)} and ${name(b)}`); }));
  // parts that should have appeared and did not
  for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .8) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 20)))); }
  await new Promise(r => setTimeout(r, 400)); for (const e of main.querySelectorAll('[data-study]')) if (e.checkVisibility() && !e.classList.contains('in')) out.push('never appears: ' + name(e));
  // words on top of words
  const T = []; const tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const n = tw.currentNode, e = n.parentElement; if (!n.data.trim() || e.closest(art + ',select,option') || !seen(e)) continue; const R = document.createRange(); R.selectNodeContents(n); const cl = e.closest('.two') || [e, e.parentElement].find(x => getComputedStyle(x).webkitLineClamp !== 'none'), lim = cl ? cl.getBoundingClientRect().bottom : 1e9; for (const r of R.getClientRects()) if (r.bottom <= lim + 3 && r.width > 3 && r.height > 3) T.push({ e, l: r.left, r: r.right, t: r.top + r.height * .2, b: r.bottom - r.height * .2 }); }
  T.sort((a, b) => a.t - b.t); const said = new Set();
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length && T[j].t < T[i].b; j++) { const a = T[i], b = T[j]; if (a.e !== b.e && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2) { const k = `words on words: ${name(a.e)} and ${name(b.e)}`; if (!said.has(k)) { said.add(k); out.push(k); } } }
  // buttons that cannot be reached
  for (const e of main.querySelectorAll('button,a[href],summary,input')) { if (!seen(e) || e.disabled || e.closest('svg')) continue; e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' }); const r = e.getClientRects()[0]; if (!r) continue; const x = Math.min(W - 2, Math.max(1, r.left + r.width / 2)), y = r.top + r.height / 2, h = document.elementFromPoint(x, y); if (!h || !(e.contains(h) || h.contains(e) && !h.matches('section,div.card') || h.closest('a,button,summary') === e)) out.push(`cannot be tapped: ${name(e)}, covered by ${h ? name(h) : 'nothing on screen'}`); }
  window.scrollTo({ top: 0, behavior: 'instant' }); return out;
};

(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${server.address().port}/parents/index.html?on=2027-01-05`;
  const only = process.argv[2], sizes = SIZES.filter(s => !only || only.split(',').some(o => s[0].startsWith(o))), browser = await chromium.launch(), faults = new Map(); let n = 0;
  const note = (what, where) => faults.set(what, [...(faults.get(what) || []), where]);
  const jobs = sizes.flatMap(s => PAGES.map(p => [s, p]));
  const ctxs = new Map(); for (const s of sizes) { const c = await browser.newContext({ viewport: { width: s[1], height: s[2] }, reducedMotion: 'reduce' }); await c.addInitScript(m => { try { localStorage['bps.walked'] = 'true'; if (/big/.test(m)) localStorage['bps.big'] = 'true'; if (m === 'dark') localStorage['bps.look'] = '"dark"'; } catch {} }, s[3] || ''); ctxs.set(s[0], c); }
  const work = async () => { for (let j; (j = jobs.shift());) { const [s, route] = j, page = await ctxs.get(s[0]).newPage(); page.on('pageerror', e => note('script error: ' + e.message, `${route} at ${s[0]}`)); await page.goto(base + '#' + route); if (/ios/.test(s[3])) await page.addStyleTag({ content: IOS }); await page.waitForSelector('main h1, main h2'); await page.waitForTimeout(250); for (const f of await page.evaluate(look)) note(`${route}: ${f}`, s[0]); n++; await page.close(); } };
  // every step of every step by step guide, by its own buttons
  const steps = async () => { for (const g of year.guides.filter(g => g.walk)) for (const s of sizes.filter(s => !s[3] || /ios/.test(s[3]))) { const page = await ctxs.get(s[0]).newPage(); await page.goto(base + '#guide/' + g.id); if (/ios/.test(s[3])) await page.addStyleTag({ content: IOS }); await page.waitForSelector('.gnav'); const all = await page.locator('.gbar button').count(); for (let k = 1; k <= all; k++) { const at = await page.locator('.gnum b').innerText(); if (+at !== k) { note(`guide/${g.id}: Next does not reach step ${k}`, s[0]); break; } for (const f of await page.evaluate(look)) note(`guide/${g.id} step ${k}: ${f}`, s[0]); await page.locator('.gnav .solid').click({ timeout: 3000 }).catch(() => note(`guide/${g.id}: Next cannot be tapped at step ${k}`, s[0])); await page.waitForTimeout(120); } if (!/#term/.test(page.url())) note(`guide/${g.id}: the last step does not lead home`, s[0]); await page.close(); } };
  await Promise.all([work(), work(), work(), steps()]);
  for (const [f, w] of faults) console.log(`FAULT ${f}  [${[...new Set(w)].join(', ')}]`);
  console.log(faults.size ? `FAIL layout: ${faults.size} faults` : `PASS layout: ${n} pages at ${sizes.length} sizes, and every step of the step by step guides`);
  await browser.close(); server.close(); process.exit(faults.size ? 1 : 0);
})();
