// Every page in a browser: every HTML file, the screens and states in tools/visits.json, and every #/ route
// linked from a screen the crawl opens.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { HERE, APP, REPO, results, pass, fail, writingProblems, moveWords, otherSteps, walk, AT_ONCE } from './lib.mjs';
import { topVersion } from './content.mjs';
import { base, newContext, axeUrl, arrive } from './env.mjs';

export const VISITS = JSON.parse(readFileSync(join(HERE, 'visits.json'), 'utf8'));
// A visit names its saved state once, under "states" (audit 14, F14).
export const visits = VISITS.visit.map((v) => {
  if (typeof v === 'string' || !v.state) return v;
  if (!VISITS.states || !VISITS.states[v.state]) { fail('visits   states', [`${v.url} names a state that is not under states: "${v.state}"`]); return v.url; }
  return { url: v.url, store: VISITS.states[v.state] };
});
export const queue = [...walk(APP, '.html').map((f) => relative(REPO, f).split(sep).join('/')), ...visits];
export const seen = new Set();
// A guard against a crawl that never ends. It grows with the app (every slide, every visit, every page,
// and room to spare), so a new deck or screen never needs it raised by hand (audit 21, F37).
// Each deck, by its address, and its number of slides.
export const DECKS = readdirSync(join(APP, 'content/sessions')).filter((f) => /\.md$/.test(f) && f !== 'index.md')
  .map((f) => [f.replace(/\.md$/, ''), readFileSync(join(APP, 'content/sessions', f), 'utf8').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim()).length]);
export const SLIDES = DECKS.reduce((n, [, c]) => n + c, 0);
export const MOST_VISITS = 100 + SLIDES + visits.length + walk(join(APP, 'content'), '.md').length + walk(APP, '.html').length;

export const SIZES = [
  { label: 'phone', width: 390, height: 844 },
  { label: 'desktop', width: 1280, height: 800 },
];

// Every page, opened at phone and desktop sizes: errors, axe, tap targets, the writing rules, structure, links and reflow.
// Four pages open at a time (v0.80, audit 78, F75). Each page's results, and the links it finds, wait until every page
// taken before it is done, then join in turn. So the results, the queue and the cap come out as they did one at a time.
export async function pages() {
  const open = [];   // the pages opening now, oldest first
  let at = 0;        // the next place in the queue
  let cap = -1;      // where the cap stopped the crawl, if it did
  for (;;) {
    while (cap < 0 && open.length < AT_ONCE && at < queue.length) {
      const item = queue[at++];
      // A visit is a path, or { "url": path, "store": { key: value } } to start with saved state.
      const page = typeof item === 'string' ? item : item.url;
      const seed = typeof item === 'string' ? null : item.store;
      const key = page + (seed ? ' ' + JSON.stringify(seed) : '');
      if (seen.has(key)) continue;
      if (seen.size >= MOST_VISITS) { cap = at - 1; break; }
      seen.add(key);
      const name = (page.replace(/^201\//, '') || 'index') + (seed ? ' (saved state)' : '');
      // A page that throws fails on its own line, and the rest go on.
      open.push(visit(page, seed, name).catch((e) => ({ out: [{ ok: false, name: `errors   ${name}`, detail: [e.message.split('\n')[0]] }], found: [] })));
    }
    if (!open.length) break;
    const { out, found } = await open.shift();
    results.push(...out);
    queue.push(...found);
  }
  // A crawl that stops following links still passes every screen it opens, as a first draft of v0.80 did. A slide is
  // reached only from the slide before it, so every slide opened shows the crawl followed every link.
  const opened = new Set([...seen].flatMap((k) => { const m = k.match(/#\/slides\/(\w+\/\d+)(?= |$)/); return m ? [m[1]] : []; }));
  const missed = DECKS.flatMap(([d, n]) => Array.from({ length: n }, (_, i) => `${d}/${i + 1}`)).filter((x) => !opened.has(x));
  if (missed.length) fail('visits   every slide opened', [`${missed.length} of ${SLIDES} slides never opened, such as #/slides/${missed[0]}. The crawl may have stopped following links`]);
  else pass(`visits   every slide opened: ${SLIDES}`);
  if (cap >= 0) fail('visits   cap', [`stopped at ${MOST_VISITS} visits; ${queue.length - cap} left unchecked. Something may link to a new address on every visit; look for a link that keeps changing`]);
}

// One page at both sizes. Its results, and the #/ addresses found on it, come back for pages() to add in turn.
async function visit(page, seed, name) {
  const out = [];
  const pass = (n) => out.push({ ok: true, name: n });
  const fail = (n, detail) => out.push({ ok: false, name: n, detail });
  const found = [];
  {
    const url = `${base}/${page}`;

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
      await arrive(p, url);
      await p.waitForFunction(() => !document.querySelector('main[aria-busy]'), null, { timeout: 5000 }).catch(() => {});

      const tag = `${size.label.padEnd(7)} ${name}`;

      await p.addScriptTag({ url: base + axeUrl });
      const axe = await p.evaluate(async () => {
        // Open every disclosure so the scan sees what a reader can open.
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join('; ')})`);
      });
      if (axe.length) fail(`axe      ${tag}`, axe); else pass(`axe      ${tag}`);

      const taps = await p.evaluate(() => {
        const small = [];
        const els = new Set(document.querySelectorAll('button, .button, input:not([type=hidden]), select, textarea, [role=button], nav a, summary, .tap, .bar a, .choice, .flag-line'));
        // Every link that stands alone too, drawn ones included (v0.76, audit 73, F70). A link inside a sentence is
        // exempt, as WCAG exempts it: its holder has words of its own. app.js marks the rest .solo for app.css.
        for (const a of document.querySelectorAll('main a[href]')) {
          const h = a.closest('p, li, td, th, dd, dt, figcaption, h1, h2, h3, h4, label, blockquote');
          if (a instanceof SVGElement || !h || h.textContent.trim() === a.textContent.trim()) els.add(a);
        }
        for (const el of els) {
          if (el.classList.contains('skip') || el.classList.contains('visually-hidden')) continue;
          if (el.matches('.choice input, .flag-line input')) continue;  // the whole card, or the whole line, is the target
          if (el.matches('.term')) continue;  // a word in a sentence that shows its meaning (v0.83), which WCAG exempts as a link in a sentence
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (r.height < 48 || r.width < 48) small.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" is ${Math.round(r.width)}x${Math.round(r.height)}${el.tagName === 'A' && !(el instanceof SVGElement) ? '; a link alone on its line belongs in a p, li, h2, h3, th or figcaption of its own, which app.js marks .solo' : ''}`);
        }
        return small;
      });
      if (taps.length) fail(`taps     ${tag}`, taps); else pass(`taps     ${tag}`);

      if (size.label === 'phone') {
        // Everything a person reads: rendered text plus the labels screen readers speak.
        const text = await p.evaluate(() => {
          const bits = [document.title, document.body.innerText];
          for (const el of document.querySelectorAll('svg title, svg desc')) bits.push(el.textContent);
          for (const el of document.querySelectorAll('[alt], [aria-label], [title], [placeholder], meta[name=description]')) {
            for (const a of ['alt', 'aria-label', 'title', 'placeholder', 'content']) if (el.getAttribute(a)) bits.push(el.getAttribute(a));
          }
          return bits.join('\n');
        });
        const words = [...writingProblems(text), ...moveWords(text), ...otherSteps(text)];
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
            // A link in a drawing holds its address as an SVG value, so it is read from the attribute (v0.66).
            .map((el) => { const u = el.href || el.src; return typeof u === 'string' ? u : new URL(el.getAttribute('href'), location.href).href; })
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
            found.push(next);
          }
        }
        if (broken.length) fail(`links    ${name}`, broken); else pass(`links    ${name}`);

        await p.setViewportSize({ width: 320, height: 640 });
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) fail(`reflow   ${name}`, [`${overflow}px sideways scroll at 320px wide`]); else pass(`reflow   ${name}`);
      }
      // Errors are judged last, so one that comes a moment after the page settles is still caught (v0.127).
      if (errors.length) fail(`errors   ${tag}`, errors); else pass(`errors   ${tag}`);
      await ctx.close();
    }
  }
  return { out, found };
}
