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
        const firstBefore = (c.match(/^Before:\s*(.{1,40})/m) || [])[1];
        if (firstBefore && !notes.includes(`Before you present: ${firstBefore.replace(/\[([^\]]+)\].*/, '$1').trim()}`)) say(`slide ${i + 1}'s notes do not carry its Before line`);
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
