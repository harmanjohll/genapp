// The PowerPoint copy of each deck, downloaded and opened part by part.
import { readFileSync } from 'node:fs';
import { join, dirname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail } from '../lib.mjs';
import { base, newContext, openScreen } from '../env.mjs';

// ---------- the PowerPoint copy: each deck downloaded, and opened part by part ----------

// The app stores every part uncompressed, so reading the zip needs no library.
function unzipStored(buf) {
  const parts = new Map();
  let at = 0;
  while (at + 30 <= buf.length && buf.readUInt32LE(at) === 0x04034b50) {
    const size = buf.readUInt32LE(at + 18);
    const nameLen = buf.readUInt16LE(at + 26);
    const extra = buf.readUInt16LE(at + 28);
    const name = buf.toString('utf8', at + 30, at + 30 + nameLen);
    const start = at + 30 + nameLen + extra;
    parts.set(name, { method: buf.readUInt16LE(at + 8), crc: buf.readUInt32LE(at + 14), data: buf.subarray(start, start + size) });
    at = start + size;
  }
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  return { parts, listed: end >= 0 ? buf.readUInt16LE(end + 10) : -1, first: parts.keys().next().value };
}

export async function pptxFlow() {
  const { inSentence } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  const problems = [];
  const { crc32 } = await import('node:zlib');
  const ctx = await newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const unescape = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const texts = (xml) => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unescape(m[1]));
  try {
    await openScreen(p, `#/slides`);
    await p.waitForSelector('#pptx-form');
    const codes = await p.$$eval('#pptx-deck option', (os) => os.map((o) => o.value));
    if (codes.length < 8) problems.push(`the PowerPoint list offers ${codes.length} decks, want all 8`);
    if (/still writing the slides/.test(await p.textContent('main'))) problems.push('the slides list still says the other decks are being written');
    for (const code of codes) {
      const src = readFileSync(join(APP, 'content/sessions', `${code}.md`), 'utf8').replace(/\r/g, '');
      const chunks = src.split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
      const titles = chunks.map((c) => (c.match(/^##\s+(.+)$/m) || [])[1]?.trim() || '');
      const asks = chunks.map((c) => /^Ask first:/m.test(c.split(/^Notes:/m)[0]));
      const want = chunks.length + asks.filter(Boolean).length + 1;   // a title slide, the deck, and an answer after each Ask first
      const say = (what) => problems.push(`${code}: ${what}`);
      await p.selectOption('#pptx-deck', code);
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pptx-form button[type=submit]')]);
      if (!/^AI and Leadership 201, (step \d|the opening|the showcase|build time)\.pptx$/.test(dl.suggestedFilename())) say(`the file is named "${dl.suggestedFilename()}"`);
      const { parts, listed, first } = unzipStored(readFileSync(await dl.path()));
      await p.waitForFunction(() => /in your downloads/.test(document.querySelector('#pptx-status')?.textContent || ''), null, { timeout: 5000 });
      if (!new RegExp(`Your copy of ${want} slides`).test(await p.textContent('#pptx-status'))) say('the message does not count the slides');
      if (first !== '[Content_Types].xml') say('the content types are not the first part');
      if (listed !== parts.size) say(`the zip lists ${listed} parts but holds ${parts.size}`);
      for (const [name, part] of parts) {
        if (part.method !== 0) say(`${name} is compressed`);
        if (crc32(part.data) !== part.crc) say(`${name} fails its checksum`);
      }
      const text = new Map([...parts].map(([n, v]) => [n, v.data.toString('utf8')]));
      const broken = await p.evaluate((list) => list.filter(([, t]) => new DOMParser().parseFromString(t, 'application/xml').querySelector('parsererror')).map(([n]) => n), [...text]);
      if (broken.length) say(`not well formed: ${broken.join(', ')}`);
      const types = text.get('[Content_Types].xml') || '';
      for (const name of text.keys()) {
        if (name.endsWith('.rels') || name === '[Content_Types].xml') continue;
        if (!types.includes(`PartName="/${name}"`)) say(`${name} has no content type`);
      }
      for (const [name, xml] of text) {
        if (!name.endsWith('.rels')) continue;
        const from = dirname(dirname(name));
        for (const m of xml.matchAll(/<Relationship [^>]*Target="([^"]+)"([^>]*)\/>/g)) {
          const target = unescape(m[1]);
          if (/TargetMode="External"/.test(m[2])) {
            if (!target.startsWith(`${base}/201/#/`) && !/^https:\/\//.test(target)) say(`${name} links to ${target}`);
            continue;
          }
          const want = join(from === '.' ? '' : from, target).split(sep).join('/');
          if (!parts.has(want)) say(`${name} points to ${want}, which is not in the file`);
        }
      }
      const slideCount = [...text.keys()].filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
      if (slideCount !== want) say(`${slideCount} slides, want ${want} (a title slide, the deck, and an answer after each Ask first)`);
      const opening = texts(text.get('ppt/slides/slide1.xml') || '').join(' ');
      if (/Status:\s*PROVISIONAL/i.test(src) && !/A draft, for review/.test(opening)) say('the title slide does not say it is a draft');
      chunks.forEach((c, i) => {
        const at = i + 2 + asks.slice(0, i).filter(Boolean).length;
        const xml = text.get(`ppt/slides/slide${at}.xml`) || '';
        const words = texts(xml);
        if (words[0] !== titles[i]) say(`slide ${i + 1} is titled "${words[0]}", want "${titles[i]}"`);
        if (words.some((w) => /\]\(|\*\*|^Notes:|^Time:|^Poll:|^Card:|^Ask first:|^Answer:|^Picture:/.test(w))) say(`slide ${i + 1} shows Markdown or a field line`);
        const pic = (c.split(/^Notes:/m)[0].match(/^Picture:\s*([a-z]+)/m) || [])[1];
        if (pic) {
          const all = [...words, ...(asks[i] ? texts(text.get(`ppt/slides/slide${at + 1}.xml`) || '') : [])].join(' ');
          if (!/A picture we can tap through/.test(all)) say(`slide ${i + 1}'s picture has no link in the PowerPoint copy`);
          if (/sit here|goal and judgement|Round again|AI needs from us:|one file to a live link:|by that name|line to suppliers/.test(all)) say(`slide ${i + 1}'s picture spills the words of its drawing into the PowerPoint copy`);
        }
        if (asks[i]) {
          if (!words.includes('Ask first, answered in the app')) say(`slide ${i + 1}'s question is missing`);
          const next = texts(text.get(`ppt/slides/slide${at + 1}.xml`) || '');
          const held = c.split(/^Notes:/m)[0].split(/^Ask first:/m)[1] || '';
          const heldTitle = (held.match(/^##\s+(.+)$/m) || [])[1]?.trim() || titles[i];
          if (next[0] !== heldTitle) say(`slide ${i + 1}'s answer slide is titled "${next[0]}", want "${heldTitle}"`);
          const n = Number((c.match(/^Answer:\s*(\d+)/m) || [])[1] || 0);
          const option = n ? held.split('\n').filter((l) => /^\s*[-*]\s+/.test(l))[n - 1].replace(/^\s*[-*]\s+/, '').trim() : '';
          const said = inSentence(option);
          if (n && !next.includes(`The answer is ${said}.`)) say(`slide ${i + 1}'s answer slide does not give the answer "${said}"`);
          if (heldTitle !== titles[i] && words.includes(heldTitle)) say(`slide ${i + 1}'s question slide gives away the answer's title`);
        }
        const notes = texts(text.get(`ppt/notesSlides/notesSlide${at}.xml`) || '').join(' ');
        const firstNote = (c.match(/^Notes:\s*(.{1,40})/m) || [])[1];
        if (firstNote && !notes.includes(firstNote.replace(/\[([^\]]+)\].*/, '$1').trim())) say(`slide ${i + 1}'s notes are missing`);
        if (/^Time:\s*\d+/m.test(c) && !/Timer on the console/.test(notes)) say(`slide ${i + 1}'s notes do not give its timer`);
        // What to open ahead travels with the notes, under its own words (v0.131).
        // Links become their words before the first 40 characters are taken, so a link may straddle them (v0.165).
        const firstBefore = ((c.match(/^Before:\s*(.+)$/m) || [])[1] || '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').slice(0, 40).trim();
        if (firstBefore && !notes.includes(`Before you present: ${firstBefore}`)) say(`slide ${i + 1}'s notes do not carry its Before line`);
        if (/^Poll:/m.test(c) && !words.includes('Poll, answered in the app')) say(`slide ${i + 1}'s poll is missing`);
        for (const row of c.split('\n').filter((l) => /^\|.*\|\s*$/.test(l) && !/^\|[\s:|-]+\|\s*$/.test(l))) {
          const cell = row.split('|')[1].trim();
          if (!words.some((w) => w.startsWith(`${cell} `) || w.startsWith(`${cell}: `))) say(`slide ${i + 1}'s table row "${cell}" does not stand on its own line`);
        }
      });
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     PowerPoint copy of every deck', problems); else pass('flow     PowerPoint copy of every deck');
}

// ---------- the slide bar keeps clear of the focus (v0.109, audit 108, F99) ----------
// Tab down every slide of steps 4 and 5 at phone size, until the focus reaches the bar of Back and Next. The bar
// must cover none of a focused control: before v0.109 it covered three quarters of one button, and over half of an
// answer box, leaving a reader with older eyes a sliver of the focus ring.
export async function focusBarFlow() {
  const problems = [];
  let tabs = 0;
  let slides = 0;
  // Each deck as written, then as approved: with its Draft tag gone, every box moves up the slide, and one sat mostly
  // in view with its foot under the bar, where the browser left it (v0.150, audit 148, F132).
  for (const form of ['as written', 'as approved']) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    if (form === 'as approved') {
      await ctx.route('**/201/content/sessions/*.md', async (route) => {
        const r = await route.fetch();
        await route.fulfill(r.ok() ? { response: r, body: (await r.text()).replace(/^Status:.*\n?/m, '') } : { response: r });
      });
    }
    const p = await ctx.newPage();
    try {
      for (const deck of ['move4', 'move5']) {
        await openScreen(p, `#/slides/${deck}/1`);
        const total = Number(((await p.textContent('.slide-nav')) || '').match(/\bof (\d+)/)?.[1]);
        if (!total) { problems.push(`${deck}: the slide bar does not say how many slides there are`); continue; }
        for (let i = 1; i <= total; i++) {
          await openScreen(p, `#/slides/${deck}/${i}`);
          slides++;
          await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
          for (let t = 0; t < 40; t++) {
            await p.keyboard.press('Tab');
            tabs++;
            const r = await p.evaluate(async () => {
              const el = document.activeElement;
              const nav = document.querySelector('.slide-nav');
              if (!el || el === document.body || !nav) return { done: true };
              if (nav.contains(el)) return { done: true };
              const under = () => { const a = el.getBoundingClientRect(); const n = nav.getBoundingClientRect(); return Math.max(0, Math.min(a.bottom, n.bottom) - Math.max(a.top, n.top)); };
              // The app scrolls a box clear on the next frame (v0.150), so a covered box gets two frames before we judge.
              if (under() > 0.5) await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
              return { covered: under(), h: el.getBoundingClientRect().height, what: (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40) };
            });
            if (r.done) break;
            if (r.covered > 0.5) problems.push(`${deck} ${form}, slide ${i}: "${r.what}" has ${Math.round(r.covered)} of its ${Math.round(r.h)}px under the bar`);
          }
        }
      }
    } catch (e) {
      problems.push(`${form}, stopped: ${e.message.split('\n')[0]}`);
    } finally {
      await ctx.close();
    }
  }
  const flowName = `flow     the slide bar covers none of a focused control: ${tabs} tabs down ${slides} slides, each deck as written and as approved`;
  if (problems.length) fail(flowName, [...new Set(problems)]);
  else pass(flowName);
}

// ---------- what the slides ask of table helpers (v0.159, audit 158, F137) ----------

// A sentence that speaks to helpers by name, as the decks write it: "Table helpers, please ...", "Helpers, pick ...".
const ASKS_HELPERS = /\bhelpers,\s/i;
// Every such sentence in a deck file, with its slide's number, read here without the app's parser: in the slide and in
// its notes, but not in a Before line, which is the facilitator's to set up. A sentence in brackets loses them.
function asksIn(src) {
  return src.replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim()).flatMap((chunk, i) => chunk.split('\n')
    .filter((l) => !/^(Before|Time|Answer|Picture):/.test(l) && !/^##\s/.test(l)).join(' ')
    .replace(/\b(Notes|Talk|Task):\s*/g, ' ')
    .split(/(?<=[.?!)])\s+/).map((s) => s.trim().replace(/^\((.*)\)$/, '$1'))
    .filter((s) => ASKS_HELPERS.test(s)).map((ask) => ({ n: i + 1, ask })));
}
const plain = (s) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

// What the screen lists, in order: each ask's words, and where its link goes.
async function listed(p) {
  return p.$$eval('main .asks li', (lis) => lis.map((li) => ({ ask: (li.querySelector('.ask')?.textContent || '').replace(/\s+/g, ' ').trim(), href: li.querySelector('a')?.getAttribute('href') || '' })));
}

// Decks of its own, so the rules are tried whatever the course's decks say today (decision 118): an ask in the notes,
// one in a Talk line, one in brackets on the slide, a Before line and a helper merely mentioned (both left out), and a
// deck with no asks (no heading). Then a course with no asks at all, which still says so and offers the way back.
const OWN_INDEX = '# Session slides\n\n- [Fixture one](one.md): Step 1, Root\n- [Fixture quiet](quiet.md): Opening\n- [Fixture two](two.md): Build time\n';
const OWN_DECKS = {
  one: '# Fixture one\n\n---\n\n## First slide\n\nEach table has a helper who has built before.\n\nNotes: Walk the room. Table helpers, please check the first thing.\nBefore: Helpers, set out the cards before anyone arrives.\n\n---\n\n## Second slide\n\nTalk: Say one thing you saw. Helpers, please gather them.\n',
  quiet: '# Fixture quiet\n\n---\n\n## Nothing for helpers\n\nA slide with no ask.\n',
  two: '# Fixture two\n\n---\n\n## Third slide\n\nBuild for ten minutes. (Helpers, please go round once.)\n',
};

export async function helpersFlow() {
  const problems = [];
  const index = readFileSync(join(APP, 'content/sessions/index.md'), 'utf8');
  const codes = [...index.matchAll(/^\s*[-*]\s+\[[^\]]+\]\(([a-z0-9_]+)\.md\)/gm)].map((m) => m[1]);
  if (codes.includes('helpers')) problems.push('a deck is named helpers, which is the address of the screen for table helpers');
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  let asks = 0;
  try {
    // The course's own decks: every ask, in the order of the decks, each linked to its slide.
    const want = codes.flatMap((code) => asksIn(readFileSync(join(APP, `content/sessions/${code}.md`), 'utf8')).map((a) => ({ ask: plain(a.ask), href: `#/slides/${code}/${a.n}` })));
    asks = want.length;
    await openScreen(p, '#/slides/helpers');
    const got = await listed(p);
    if (JSON.stringify(got) !== JSON.stringify(want)) {
      problems.push(`the screen lists ${got.length} asks, and the decks hold ${want.length}`);
      for (const w of want) if (!got.some((g) => g.ask === w.ask && g.href === w.href)) problems.push(`missing: "${w.ask.slice(0, 60)}" (${w.href})`);
      for (const g of got) if (!want.some((w) => w.ask === g.ask && w.href === g.href)) problems.push(`not in a deck: "${g.ask.slice(0, 60)}" (${g.href})`);
    }
    for (const [from, name] of [['#/slides', 'the list of slides'], ['#/read/course/overview', 'the course overview']]) {
      await openScreen(p, from);
      if (!await p.$('main a[href="#/slides/helpers"]')) problems.push(`${name} does not link to the screen for table helpers`);
    }
  } catch (e) {
    problems.push(`the course's decks, stopped: ${e.message.split('\n')[0]}`);
  } finally {
    await ctx.close();
  }
  for (const [label, decks] of [['decks of its own', OWN_DECKS], ['no asks anywhere', { one: OWN_DECKS.quiet, quiet: OWN_DECKS.quiet, two: OWN_DECKS.quiet }]]) {
    const c = await newContext({ viewport: { width: 390, height: 844 } });
    await c.route('**/201/content/sessions/*.md', (r) => {
      const code = new URL(r.request().url()).pathname.split('/').pop().replace(/\.md$/, '');
      const body = code === 'index' ? OWN_INDEX : decks[code];
      return body ? r.fulfill({ status: 200, contentType: 'text/markdown', body }) : r.fulfill({ status: 404, body: '' });
    });
    const q = await c.newPage();
    try {
      await openScreen(q, '#/slides/helpers');
      const got = await listed(q);
      const heads = await q.$$eval('main h2', (hs) => hs.map((h) => h.textContent.trim()));
      if (label === 'decks of its own') {
        const want = [
          { ask: 'Table helpers, please check the first thing.', href: '#/slides/one/1' },
          { ask: 'Helpers, please gather them.', href: '#/slides/one/2' },
          { ask: 'Helpers, please go round once.', href: '#/slides/two/1' },
        ];
        if (JSON.stringify(got) !== JSON.stringify(want)) problems.push(`${label}: listed ${JSON.stringify(got)}`);
        if (JSON.stringify(heads) !== JSON.stringify(['Step 1, Root', 'Build time'])) problems.push(`${label}: headings ${JSON.stringify(heads)}, not one for each deck with an ask`);
      } else {
        if (got.length || heads.length) problems.push(`${label}: still lists ${got.length} asks under ${heads.length} headings`);
        if (!/no slide asks/i.test(await q.textContent('main'))) problems.push(`${label}: the screen does not say that no slide asks anything of helpers`);
      }
      if (!await q.$('main a[href="#/slides"]')) problems.push(`${label}: no way back to the list of slides`);
    } catch (e) {
      problems.push(`${label}, stopped: ${e.message.split('\n')[0]}`);
    } finally {
      await c.close();
    }
  }
  const flowName = `flow     one screen gathers what the slides ask of table helpers: the ${asks} asks in the decks, in their order, each linked to its slide, and decks of its own`;
  if (problems.length) fail(flowName, [...new Set(problems)]);
  else pass(flowName);
}

// ---------- the last slide carries on (v0.160, audit 158, F138) ----------

// Read alone, the last slide of a deck offers the next deck in the list's order, as the console does, and for a step,
// its practice task with its time until this phone has tried it, then its knowledge check until it is passed
// (v0.163). Build time ends a session, so it offers neither, and nor does the last deck. Any other slide offers
// nothing, since Next is already there.
export async function carryOnFlow() {
  const problems = [];
  const index = readFileSync(join(APP, 'content/sessions/index.md'), 'utf8');
  const decks = [...index.matchAll(/^\s*[-*]\s+\[([^\]]+)\]\(([a-z0-9_]+)\.md\)(?:\s*[:,]\s*(.*))?$/gm)].map(([, title, code, meta]) => ({ title, code, meta: (meta || '').trim() }));
  const count = (code) => readFileSync(join(APP, `content/sessions/${code}.md`), 'utf8').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim()).length;
  const practice = readFileSync(join(APP, 'content/practice.md'), 'utf8');
  const timeOf = (n) => (practice.match(new RegExp(`^Step:\\s*${n}\\s*\\nTime:\\s*(.+)$`, 'm')) || [])[1]?.trim().toLowerCase() || '';
  const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const asked = Object.fromEntries(readFileSync(join(APP, 'content/checks.md'), 'utf8').split(/^## /m).slice(1)
    .map((x) => [(x.match(/^Step (\d+)/) || [])[1], (x.match(/^### /gm) || []).length]));
  const of = (n) => `${WORDS[asked[n]] || asked[n]} questions`;
  let seen = 0;
  for (const [tried, passed] of [[false, false], [true, false], [true, true]]) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    if (tried) await ctx.addInitScript(() => localStorage.setItem('201:practice', JSON.stringify({ 1: '2027-01-10', 2: '2027-01-11', 3: '2027-01-12', 4: '2027-01-13', 5: '2027-01-14' }))); // not a session date
    if (passed) await ctx.addInitScript((qs) => localStorage.setItem('201:checks', JSON.stringify(Object.fromEntries([1, 2, 3, 4, 5].map((n) => [`move${n}`, [{ at: '2027-01-20T02:00:00.000Z', score: qs[n], of: qs[n], picks: [], v: 'x' }]])))), asked); // not a session date
    const p = await ctx.newPage();
    try {
      for (const [i, d] of decks.entries()) {
        const total = count(d.code);
        const next = d.code === 'build' ? null : decks[i + 1] || null;
        const step = (d.code.match(/^move(\d+)$/) || [])[1];
        await openScreen(p, `#/slides/${d.code}/${total}`);
        seen++;
        const got = await p.evaluate(() => {
          const line = document.querySelector('main .carry-on');
          return line ? { text: line.textContent.replace(/\s+/g, ' ').trim(), hrefs: [...line.querySelectorAll('a')].map((a) => a.getAttribute('href')) } : null;
        });
        const want = [...(next ? [`#/slides/${next.code}/1`] : []), ...(step && !tried ? [`#/practice/move${step}`] : []), ...(step && tried && !passed ? [`#/checks/move${step}`] : [])];
        const label = `${d.code}, last slide${tried ? ', every task tried' : ''}${passed ? ' and every check passed' : ''}`;
        if (!want.length) { if (got) problems.push(`${label}: offers "${got.text}", where nothing should follow`); continue; }
        if (!got) { problems.push(`${label}: offers nothing to carry on to`); continue; }
        if (JSON.stringify(got.hrefs) !== JSON.stringify(want)) problems.push(`${label}: links ${JSON.stringify(got.hrefs)}, not ${JSON.stringify(want)}`);
        if (next && !got.text.includes(next.meta || next.title)) problems.push(`${label}: does not name the next deck, ${next.meta || next.title}`);
        if (step && !tried && !got.text.includes(timeOf(step))) problems.push(`${label}: does not give the practice task's time, ${timeOf(step)}`);
        if (step && tried && !passed && !got.text.includes(of(step))) problems.push(`${label}: does not give the knowledge check's length, ${of(step)}`);
        if (total > 1 && !tried) {
          await openScreen(p, `#/slides/${d.code}/1`);
          if (await p.$('main .carry-on')) problems.push(`${d.code}, slide 1: offers to carry on before the last slide`);
        }
      }
    } catch (e) {
      problems.push(`stopped: ${e.message.split('\n')[0]}`);
    } finally {
      await ctx.close();
    }
  }
  const flowName = `flow     the last slide of each deck, read alone, offers the next deck, and the step's practice task until it is tried, then its knowledge check until it is passed: ${seen} last slides`;
  if (problems.length) fail(flowName, [...new Set(problems)]);
  else pass(flowName);
}
