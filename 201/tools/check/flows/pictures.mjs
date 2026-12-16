// The pictures, the course at a glance and the mind maps: drawn, read, and quick on slow wifi.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail, DATES, dayAfter } from '../lib.mjs';
import { newContext, axeScan, openScreen, arrive, base } from '../env.mjs';

// Pictures: each builds a step at a time, back and forward, and the schema counts what this phone holds (v0.42).
export async function diagramsFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const heading = (want) => p.waitForFunction((w) => document.querySelector('main h1')?.textContent.trim() === w, want, { timeout: 5000 }).then(() => true, () => false);
  const at = () => p.evaluate(() => ({ count: document.querySelector('.dg-count')?.textContent.trim(), on: document.querySelectorAll('#dg .dg-on').length, later: document.querySelectorAll('#dg .dg-later').length, back: document.querySelector('[data-dg-back]')?.disabled, next: document.querySelector('[data-dg-next]')?.textContent.trim() }));
  try {
    // Every drawing in diagrams.js, and the schema, read from the code and the content (v0.56).
    const { SHAPES, parseDiagrams } = await import(pathToFileURL(join(APP, 'assets/diagrams.js')).href);
    const pictures = parseDiagrams(readFileSync(join(APP, 'content/diagrams.md'), 'utf8').replace(/\r/g, '')).list;
    const drawn = Object.keys(SHAPES).length;
    await openScreen(p, `#/diagrams`);
    await p.waitForSelector('.dg-item');
    if ((await p.$$('.dg-item')).length !== drawn + 1 || (await p.$$('.dg-thumb svg')).length !== drawn) problems.push(`the list does not show ${drawn + 1} pictures, ${drawn} of them drawn small`);
    if ((await p.$$('.dg-thumb .dg-later')).length) problems.push('a small drawing on the list is not drawn whole');
    const v0 = await axeScan(p);
    if (v0.length) problems.push(...v0.map((v) => `axe on the pictures: ${v}`));
    for (const [id, n] of Object.entries(SHAPES)) {
      await openScreen(p, `#/diagrams/${id}`);
      await p.waitForSelector('#dg');
      let a = await at();
      if (a.count !== `Part 1 of ${n}` || !a.back || a.on < 1 || a.later < 1) problems.push(`${id} does not open at step 1 with the rest faint: ${JSON.stringify(a)}`);
      await p.click('[data-dg-next]');
      a = await at();
      if (a.count !== `Part 2 of ${n}` || a.back) problems.push(`${id}: Next part does not move to part 2: ${JSON.stringify(a)}`);
      await p.click('[data-dg-back]');
      if ((await at()).count !== `Part 1 of ${n}`) problems.push(`${id}: Back does not return to part 1`);
      for (let k = 1; k < n; k++) await p.click('[data-dg-next]');
      a = await at();
      if (a.count !== `Part ${n} of ${n}` || a.later !== 0 || a.next !== 'Start again') problems.push(`${id}: the last step does not show the whole picture with Start again: ${JSON.stringify(a)}`);
      await p.click('[data-dg-next]');
      if ((await at()).count !== `Part 1 of ${n}`) problems.push(`${id}: Start again does not go back to part 1`);
      if ((await p.$$('.dg-words li')).length !== n) problems.push(`${id}: Every part in words does not list each part`);
      if (!(await p.$('svg.dg-svg[role=img] title'))) problems.push(`${id}: the drawing has no words for a screen reader`);
      const v = await axeScan(p);
      if (v.length) problems.push(...v.map((x) => `axe on ${id}: ${x}`));
    }

    // The schema reads this phone: a count for each key held, and a word for any key it does not describe.
    await p.evaluate(() => {
      localStorage.setItem('201:group', JSON.stringify('days'));
      localStorage.setItem('201:checks', JSON.stringify({ move1: [{ at: '2027-01-01T00:00:00.000Z', score: 4, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }, { at: '2027-01-02T00:00:00.000Z', score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] }));   // not a session date
      localStorage.setItem('201:mystery', '1');
    });
    await openScreen(p, `#/diagrams/keeps`);
    await heading('What does this app keep on our phone?');
    await p.waitForSelector('.keeps-list');
    const held = await p.evaluate(() => document.querySelectorAll('.keeps-item.is-held').length);
    if (held < 2 || !new RegExp(`This phone holds ${held} of these ${await p.evaluate(() => document.querySelectorAll('.keeps-item').length)},`).test(await p.textContent('.dg-total'))) problems.push(`the schema says "${(await p.textContent('.dg-total')).trim()}", with ${held} keys marked as held`);
    if ((await p.textContent('.keeps-item[data-key="checks"] .pill')).trim() !== '2 items' || (await p.textContent('.keeps-item[data-key="journal"] .pill')).trim() !== 'Nothing here yet') problems.push('the schema does not count what each key holds');
    if (!/201:mystery/.test((await p.textContent('.dg-unnamed').catch(() => '')) || '')) problems.push('the schema does not name a key it does not describe');
    const vk = await axeScan(p);
    if (vk.length) problems.push(...vk.map((x) => `axe on the schema: ${x}`));
    await openScreen(p, `#/diagrams/nope`);
    if (!(await heading('That picture is not here'))) problems.push('a picture that is not there does not say so');

    // A Picture line draws the picture on its slide; below an Ask first question, it waits for the answer (v0.44).
    await openScreen(p, `#/slides/move3/5`);
    await p.waitForSelector('.slide');
    if (!(await p.$('.slide-picture[data-picture="layers"] svg[role=img] title')) || !(await p.$('.slide-picture a[href="#/diagrams/layers"]'))) problems.push('move 3, slide 5 does not draw the layers, with a link to step through them');
    if (await p.$('.slide-picture .dg-later')) problems.push('a picture on a slide is not drawn whole');
    for (const [deck, n, id] of [['move4', 4, 'needs'], ['move5', 4, 'ship']]) {
      await openScreen(p, `#/slides/${deck}/${n}`);
      await p.waitForSelector(`.slide-picture[data-picture="${id}"]`, { timeout: 5000 }).catch(() => {});
      if (!(await p.$(`.slide-picture[data-picture="${id}"] svg[role=img] title`)) || !(await p.$(`.slide-picture a[href="#/diagrams/${id}"]`))) problems.push(`${deck}, slide ${n} does not draw the ${id} picture, with a link to step through it`);
    }
    await openScreen(p, `#/slides/move3/5`);
    await p.waitForSelector('.slide-picture[data-picture="layers"]', { timeout: 5000 }).catch(() => {});
    const vs = await axeScan(p);
    if (vs.length) problems.push(...vs.map((x) => `axe on a slide with a picture: ${x}`));
    await openScreen(p, `#/slides/move3/4`);
    await p.waitForSelector('.slide-picture[data-picture="loop"]', { state: 'attached', timeout: 5000 }).catch(() => {});
    if (!(await p.$('#ask-answer[hidden] .slide-picture[data-picture="loop"]'))) problems.push('move 3, slide 4 shows the loop before the answer, or not at all');
    await p.check('input[name=poll][value="2"]');
    await p.click('[data-reveal]');
    await p.waitForSelector('#ask-answer:not([hidden]) .slide-picture[data-picture="loop"]', { timeout: 5000 }).catch(() => problems.push('the loop does not show with the answer'));

    // Each move links to its pictures, and the keep screen to the schema. A picture for no move, such as how a try is
    // traced, is linked from the course at a glance instead (v0.66).
    await openScreen(p, `#/moves`);
    await p.waitForSelector('.move-card');
    for (const [n, id] of pictures.filter((d) => SHAPES[d.id] && d.move).map((d) => [Number(d.move), d.id])) if (!(await p.$(`.move-card:nth-child(${n}) a[href="#/diagrams/${id}"]`))) problems.push(`move ${n} does not link to the ${id} picture`);
    await openScreen(p, `#/keep`);
    await p.waitForSelector('[data-keep-backup]');
    if (!(await p.$('main a[href="#/diagrams/keeps"]'))) problems.push('the keep screen does not link to what the app keeps');
    if (await p.$('[data-keep-backup]:disabled')) problems.push('with only check tries on the phone, the backup cannot be made');

    // On a phone that asks for less motion, only fades.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await openScreen(p, `#/diagrams/loop`);
    await p.waitForSelector('#dg');
    await p.click('[data-dg-next]');
    const moving = await p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    if (moving.some((k) => k !== 'opacity')) problems.push(`with less motion asked for, a picture animates ${moving.join(', ')}`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     pictures: each builds a step at a time, and the schema counts what this phone holds', problems); else pass('flow     pictures: each builds a step at a time, and the schema counts what this phone holds');
}

// The course at a glance (v0.66): every drawing is held to the files it is drawn from, counted here on their own, so a
// drawing cannot drift from the course. Nothing spills out of its box, every part opens a screen, and each drawing has
// its parts in words.
export async function mapFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const read = (f) => readFileSync(join(APP, 'content', f), 'utf8').replace(/\r/g, '');
  const rowsOf = (sec) => sec.split('\n').filter((l) => /^\|/.test(l)).slice(2).map((l) => l.split('|').map((c) => c.trim()));
  try {
    const ids = [...read('map.md').matchAll(/^Id:\s*([a-z]+)\s*$/gm)].map((m) => m[1]);
    await openScreen(p, '#/map');
    await p.waitForSelector('.cm-part');
    const parts = await p.$$eval('.cm-part', (els) => els.map((e) => e.dataset.map));
    if (JSON.stringify(parts) !== JSON.stringify(ids)) problems.push(`the drawings are ${parts.join(', ')}, where map.md names ${ids.join(', ')}`);

    // The ninety days: one box for each session that has moves, an opening or a showcase, and its name in the box.
    const sessions = read('schedule.md').split(/^## /m).slice(1).flatMap((sec) => rowsOf(sec).map((c) => ({ name: c[1], moves: c[5] })));
    const drawn = sessions.filter((x) => x.moves || /opening|showcase/i.test(x.name));
    const lanes = await p.$$eval('a.cm-lane', (els) => els.map((e) => e.getAttribute('aria-label')));
    if (lanes.length !== drawn.length) problems.push(`the ninety days draw ${lanes.length} sessions, where the schedule has ${drawn.length} with a move, an opening or a showcase`);
    for (const x of drawn) if (!lanes.some((l) => l.includes(`. ${x.name}, `))) problems.push(`${x.name} is not drawn in the ninety days`);
    const stages = new Set(sessions.map((x) => (x.name.match(/showcase.*\bday (30|60|90)\b/i) || [])[1]).filter(Boolean));
    const rows = await p.$$eval('a.cm-row', (els) => els.map((e) => e.getAttribute('href')));
    if (rows.length !== 1 + 5 + stages.size) problems.push(`the middle of the ninety days has ${rows.length} rows, where it needs the opening, five moves and ${stages.size} showcases`);
    for (let n = 1; n <= 5; n++) if (!rows.includes(`#/slides/move${n}`)) problems.push(`move ${n} in the ninety days does not open its slides`);
    const overlap = await p.evaluate(() => {
      const out = [];
      const boxes = [...document.querySelectorAll('a.cm-lane rect')].map((r) => ({ b: r.getBBox(), n: r.parentNode.getAttribute('aria-label') }));
      for (const a of boxes) for (const b of boxes) if (a !== b && a.b.x === b.b.x && a.b.y < b.b.y + b.b.height && b.b.y < a.b.y + a.b.height) out.push(`${a.n} overlaps ${b.n}`);
      return out;
    });
    problems.push(...overlap);

    // A day: one column for each format on the run sheet with a table, one block for each of its rows that takes time.
    const sheet = read('runsheet.md').split(/^## /m).slice(1).map((sec) => {
      const r = rowsOf(sec);
      return { title: sec.split('\n')[0].trim(), n: r.length, blocks: r.length - (r.length && /^close$/i.test(r[r.length - 1][2]) ? 1 : 0) };
    }).filter((x) => x.n >= 2);
    const days = await p.$$eval('g.cm-day', (els) => els.map((e) => ({ label: e.dataset.title, blocks: e.querySelectorAll('rect.cm-b').length, head: e.querySelector('a.cm-day-head')?.getAttribute('href') || '' })));
    if (days.length !== sheet.length) problems.push(`a day draws ${days.length} formats, where the run sheet has ${sheet.length} with a table`);
    for (const [i, x] of sheet.entries()) {
      const d = days[i];
      if (!d || d.label !== x.title) problems.push(`${x.title} is not drawn in a day`);
      else if (!/^#\/read\/runsheet\/[a-z0-9]+$/.test(d.head)) problems.push(`${x.title}'s heading in a day does not open its run sheet`);
      else if (d.blocks !== x.blocks) problems.push(`${x.title} draws ${d.blocks} blocks, where the run sheet has ${x.blocks}`);
    }
    if ((await p.$$('.cm-key li')).length !== 3) problems.push('a day has no key to its three kinds of block');

    // Each move: its slides, pictures, toy problems, practice tasks and check questions, counted from the content.
    const { parseToys } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
    const { parseDiagrams } = await import(pathToFileURL(join(APP, 'assets/diagrams.js')).href);
    const { parseChecks } = await import(pathToFileURL(join(APP, 'assets/checks.js')).href);
    const toyList = parseToys(read('toys.md')).toys;
    const picList = parseDiagrams(read('diagrams.md')).list;
    const checkList = parseChecks(read('checks.md')).checks;
    const tasks = read('practice.md').split(/^## /m).slice(1).map((t) => Number((t.match(/^Step:\s*(\d)/m) || [])[1]));
    const cells = await p.$$eval('.cm-cell', (els) => els.map((e) => ({ n: Number(e.querySelector('text').textContent), href: e.getAttribute('href') || '' })));
    const names = ['slides', 'pictures', 'toy problems', 'practice tasks', 'check questions'];
    for (let n = 1; n <= 5; n++) {
      const want = [
        read(`sessions/move${n}.md`).split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).length,
        picList.filter((d) => d.move === n).length,
        toyList.filter((t) => t.move === n).length,
        tasks.filter((m) => m === n).length,
        (checkList.find((c) => c.move === n) || { questions: [] }).questions.length,
      ];
      const got = cells.slice((n - 1) * 5, n * 5);
      want.forEach((w, i) => {
        if (!got[i] || got[i].n !== w) problems.push(`move ${n} counts ${got[i] ? got[i].n : 'no'} ${names[i]}, where the content has ${w}`);
        else if (w && !/^#\/[a-z]+\/[a-z0-9]+$/.test(got[i].href)) problems.push(`move ${n}'s ${names[i]} do not open a screen`);
      });
    }

    // How a try is traced: the picture, drawn whole, with a link to step through it.
    if (!(await p.$('.cm-part[data-map=trace] .slide-picture[data-picture=trace] svg[role=img] title')) || !(await p.$('.cm-part[data-map=trace] a[href="#/diagrams/trace"]'))) problems.push('how a try is traced is not drawn whole, with a link to step through it');

    // Nothing spills: every word sits inside its drawing, and inside the box it labels.
    const spill = await p.evaluate(() => {
      const out = [];
      for (const svg of document.querySelectorAll('.cm-svg, .cm-part .slide-picture svg')) {
        const vb = svg.viewBox.baseVal;
        for (const t of svg.querySelectorAll('text')) {
          const bb = t.getBBox();
          if (bb.x < vb.x - 0.5 || bb.y < vb.y - 0.5 || bb.x + bb.width > vb.x + vb.width + 0.5 || bb.y + bb.height > vb.y + vb.height + 0.5) out.push(`"${t.textContent}" spills out of its drawing`);
          let box = t.previousElementSibling;
          while (box && box.tagName.toLowerCase() !== 'rect') box = box.previousElementSibling;
          if (box && !box.classList.contains('cm-b')) {
            const r = box.getBBox();
            if (bb.x < r.x - 0.5 || bb.x + bb.width > r.x + r.width + 0.5) out.push(`"${t.textContent}" is wider than its box`);
          }
        }
      }
      return out;
    });
    problems.push(...spill);

    // In words, and the screen sits among the course pages.
    if ((await p.$$('.cm-part[data-map=moves] .cm-words li')).length !== 5) problems.push('what each move holds does not say each move in words');
    const hub = [...read('course/index.md').matchAll(/^\s*[-*]\s+\[[^\]]+\]\(([^)\s]+)\)/gm)].map((m) => m[1]);
    const after = hub[hub.indexOf('#/map') + 1];
    if (!hub.includes('#/map') || !after || !(await p.$(`main a.button[href="${after}"]`))) problems.push(`the course at a glance is not on the course pages, or does not lead on to ${after}`);
    await openScreen(p, '#/menu');
    if (!(await p.$('nav a[href="#/map"]'))) problems.push('the menu does not link to the course at a glance');
    await openScreen(p, '#/map');
    await p.waitForSelector('.cm-part');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on the course at a glance: ${x}`));
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     the course at a glance: every drawing held to the files it comes from', problems); else pass('flow     the course at a glance: every drawing held to the files it comes from');
}

// Mind maps (v0.67): each move's map holds every idea slide of its deck, in order, and every toy problem, picture and
// check question that points to one of them, counted here from the content on their own. Nothing points to a slide
// the map leaves out, nothing spills, and no two branches on a side overlap.
export async function mindsFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const read = (f) => readFileSync(join(APP, 'content', f), 'utf8').replace(/\r/g, '');
  const taughtIn = (file) => [...read(file).matchAll(/^Taught in:\s*#\/slides\/(move\d)\/(\d+)\s*$/gm)].map((m) => `${m[1]}/${m[2]}`);
  const pointers = { toys: taughtIn('toys.md'), pictures: taughtIn('diagrams.md'), questions: taughtIn('checks.md') };
  try {
    await openScreen(p, '#/minds');
    await p.waitForSelector('.mm-fig');
    const centre = (read('minds.md').match(/^Centre:\s*(.+)$/m) || [])[1] || '';
    const hub = await p.$eval('.mm-hub', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
    if (!centre || hub !== centre) problems.push(`the course's map has "${hub}" in the middle, where minds.md says "${centre}"`);
    const movesOn = await p.$$eval('a.mm-move', (els) => els.map((e) => e.getAttribute('href')));
    if (JSON.stringify(movesOn) !== JSON.stringify([1, 2, 3, 4, 5].map((n) => `#/minds/move${n}`))) problems.push(`the course's map opens ${movesOn.join(', ')}, where it needs the five moves in turn`);

    for (let n = 1; n <= 5; n++) {
      // The deck's slides, read here on their own: a frame opens or closes every session, and slide 1 is the centre.
      const slides = read(`sessions/move${n}.md`).split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).map((x, i) => ({
        k: i + 1,
        title: ((x.split(/^Notes:/m)[0].match(/^##\s+(.+)$/m) || [])[1] || '').trim(),
        frame: /^Card:\s*$/m.test(x.split(/^Notes:/m)[0]),
      })).map((s) => ({ ...s, frame: s.frame || /^walking (in|out)\b/i.test(s.title) || /tried it at school/i.test(s.title) }));
      const ideas = slides.filter((s) => s.k > 1 && s.title && !s.frame);
      const shown = new Set(ideas.map((s) => `move${n}/${s.k}`));
      for (const [kind, list] of Object.entries(pointers)) {
        for (const at of list.filter((x) => x.startsWith(`move${n}/`))) if (!shown.has(at)) problems.push(`a ${kind.replace(/s$/, '')} points to slide ${at}, which move ${n}'s map leaves out`);
      }
      await openScreen(p, `#/minds/move${n}`);
      await p.waitForSelector('.mm-fig');
      const got = await p.$$eval('g.mm-branch', (els) => els.map((g) => ({ idea: g.querySelector('a.mm-idea')?.getAttribute('aria-label') || '', twigs: g.querySelectorAll('a.mm-twig').length })));
      if (got.length !== ideas.length) problems.push(`move ${n}'s map has ${got.length} ideas, where its slides have ${ideas.length}`);
      ideas.forEach((s, i) => {
        const at = `move${n}/${s.k}`;
        const want = pointers.toys.filter((x) => x === at).length + pointers.pictures.filter((x) => x === at).length + (pointers.questions.includes(at) ? 1 : 0);
        if (!got[i] || got[i].idea !== `Slide ${s.k}: ${s.title}`) problems.push(`move ${n}'s idea ${i + 1} should be slide ${s.k}, ${s.title}`);
        else if (got[i].twigs !== want) problems.push(`move ${n}, slide ${s.k} has ${got[i].twigs} tags to practise it, where the content points ${want} its way`);
      });
      if ((await p.$$('.mm-fig + details li')).length !== ideas.length) problems.push(`move ${n}'s map does not say each idea in words`);
      const drawn = await p.evaluate(() => {
        const out = [];
        const svg = document.querySelector('.mm-svg');
        const vb = svg.viewBox.baseVal;
        for (const t of svg.querySelectorAll('text')) {
          const bb = t.getBBox();
          if (bb.x < vb.x - 0.5 || bb.y < vb.y - 0.5 || bb.x + bb.width > vb.x + vb.width + 0.5 || bb.y + bb.height > vb.y + vb.height + 0.5) out.push(`"${t.textContent}" spills out of the map`);
          let box = t.previousElementSibling;
          while (box && box.tagName.toLowerCase() !== 'rect') box = box.previousElementSibling;
          if (box) {
            const r = box.getBBox();
            if (bb.x < r.x - 0.5 || bb.x + bb.width > r.x + r.width + 0.5) out.push(`"${t.textContent}" is wider than its box`);
          }
        }
        // Each branch's words and tags, without its link to the trunk, must not meet another branch's.
        const blocks = [...svg.querySelectorAll('g.mm-branch')].map((g) => {
          const rs = [...g.querySelectorAll('rect')].map((r) => r.getBBox());
          const x = Math.min(...rs.map((r) => r.x));
          const y = Math.min(...rs.map((r) => r.y));
          return { x, y, r: Math.max(...rs.map((r) => r.x + r.width)), b: Math.max(...rs.map((r) => r.y + r.height)), n: g.dataset.branch };
        });
        for (const a of blocks) for (const c of blocks) if (a.n < c.n && a.x < c.r && c.x < a.r && a.y < c.b && c.y < a.b) out.push(`branches ${a.n} and ${c.n} overlap`);
        return out;
      });
      problems.push(...drawn.map((x) => `move ${n}: ${x}`));
    }

    // The course's map draws whole as well, and the moves, the menu and the course at a glance lead to the maps.
    await openScreen(p, '#/minds');
    await p.waitForSelector('.mm-fig');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on the mind maps: ${x}`));
    await openScreen(p, '#/minds/move3');
    await p.waitForSelector('.mm-fig');
    const v3 = await axeScan(p);
    if (v3.length) problems.push(...v3.map((x) => `axe on move 3's mind map: ${x}`));
    await openScreen(p, '#/moves');
    await p.waitForSelector('.move-card');
    for (let n = 1; n <= 5; n++) if (!(await p.$(`.move-card a[href="#/minds/move${n}"]`))) problems.push(`move ${n}'s card does not open its mind map`);
    await openScreen(p, '#/menu');
    if (!(await p.$('nav a[href="#/minds"]'))) problems.push('the menu does not link to the mind maps');
    await openScreen(p, '#/map');
    await p.waitForSelector('.cm-part');
    if (!(await p.$('.cm-part[data-map=minds] a.mm-move[href="#/minds/move1"]'))) problems.push('the course at a glance does not draw the course as a mind map');
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     mind maps: every idea slide and everything that points to it, on its move\'s map', problems); else pass('flow     mind maps: every idea slide and everything that points to it, on its move\'s map');
}

// Your record: what was done and when, from what the phone keeps, in a file with none of what was written;
// and the backup carries the check tries to a new phone (v0.40).
// Drawn words no smaller than 12 pixels on a 390 pixel phone (audit 68, F68): every picture, its thumbnail on the
// list, a picture on a slide, the course at a glance and the mind maps, measured as the phone draws them.
export async function drawnTextFlow() {
  const problems = [];
  const ids = [...readFileSync(join(APP, 'content/diagrams.md'), 'utf8').matchAll(/^Id: (\w+)$/gm)].map((m) => m[1]);
  const screens = ['#/diagrams', ...ids.map((id) => `#/diagrams/${id}`), '#/slides/move3/5', '#/map', '#/minds', ...[1, 2, 3, 4, 5].map((n) => `#/minds/move${n}`)];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  let measured = 0;
  for (const at of screens) {
    try {
      await openScreen(p, at);
      await p.waitForSelector('main h1');   // openScreen waits for the drawing; what this phone holds is a list, with none
      const r = await p.evaluate(() => {
        const small = [];
        let n = 0;
        for (const svg of document.querySelectorAll('main svg')) {
          const vb = svg.viewBox.baseVal;
          const box = svg.getBoundingClientRect();
          if (!vb || !vb.width || !box.width) continue;
          const k = Math.min(box.width / vb.width, box.height / vb.height);
          for (const t of svg.querySelectorAll('text')) {
            if (!t.textContent.trim() || !t.getClientRects().length) continue;
            n++;
            const px = parseFloat(getComputedStyle(t).fontSize) * k;
            if (px < 11.95) small.push(`"${t.textContent.trim().slice(0, 24)}" at ${px.toFixed(1)}px`);
          }
        }
        return { n, small: [...new Set(small)] };
      });
      measured += r.n;
      if (r.small.length) problems.push(`${at} draws words under 12px: ${r.small.slice(0, 3).join(', ')}${r.small.length > 3 ? `, and ${r.small.length - 3} more` : ''}`);
    } catch (e) {
      problems.push(`${at}: ${e.message.split('\n')[0]}`);
    }
  }
  if (measured < 200) problems.push(`only ${measured} drawn words were measured; the screens may not have drawn`);
  await ctx.close();
  if (problems.length) fail('flow     drawn words: 12px at the least on a phone, in every picture, map and mind map', problems);
  else pass(`flow     drawn words: 12px at the least on a phone, in every picture, map and mind map (${measured} measured)`);
}

// A slow screen says it is opening, in a line a screen reader reads out, and a quick one says nothing (audit 73, F71).
export async function openingFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  try {
    await openScreen(p, '#/menu');
    const line = () => p.evaluate(() => { const o = document.getElementById('opening'); return { text: o.textContent, shown: !!o.getClientRects().length, role: o.getAttribute('role'), outside: !o.closest('main') }; });
    let o = await line();
    if (o.role !== 'status' || !o.outside) problems.push(`the opening line is not a status outside the screen: ${JSON.stringify(o)}`);
    if (o.text || o.shown) problems.push(`a quick screen shows the opening line: ${JSON.stringify(o)}`);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 200 * 1024, uploadThroughput: 200 * 1024 });
    await p.evaluate(() => { location.hash = '#/map'; });
    await p.waitForTimeout(1200);
    o = await line();
    if (!/^Opening the course at a glance\. On slow wifi, this can take a few seconds\.$/.test(o.text) || !o.shown) problems.push(`a slow screen does not say it is opening: ${JSON.stringify(o)}`);
    await p.waitForSelector('main[data-drawn="#/map"]', { timeout: 60000 });
    o = await line();
    if (o.text || o.shown) problems.push(`the opening line stays once the screen is drawn: ${JSON.stringify(o)}`);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await openScreen(p, '#/diagrams/voice');
    const hs = await p.$$eval('main h1, main h2, main h3', (l) => l.map((h) => h.tagName));
    if (hs[0] !== 'H1' || hs.includes('H3') && !hs.includes('H2')) problems.push(`a picture's headings skip a level: ${hs.join(' ')}`);
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     a slow screen says it is opening, read out; a quick one says nothing', problems);
  else pass('flow     a slow screen says it is opening, read out; a quick one says nothing');
}

// The map and the mind maps on slow wifi (audit 73, F72): from Today, on a line of 400 kilobits a second with a
// 0.3 second round trip and nothing cached, each draws within 8 seconds and asks for no file twice. It took 9.8 before v0.75.
export async function slowLineFlow() {
  const problems = [];
  for (const at of ['#/map', '#/minds/move3']) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${at}, page error: ${e.message}`));
    try {
      await openScreen(p, '#/today');
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
      const asked = [];
      cdp.on('Network.requestWillBeSent', (e) => asked.push(new URL(e.request.url).pathname));
      const t0 = Date.now();
      await p.evaluate((h) => { location.hash = h; }, at);
      await p.waitForSelector(`main[data-drawn="${at}"] svg`, { timeout: 30000 });
      const took = Date.now() - t0;
      const twice = [...new Set(asked.filter((u, i) => asked.indexOf(u) !== i))];
      if (twice.length) problems.push(`${at} asks for ${twice.map((u) => u.split('/').pop()).join(', ')} more than once`);
      if (took > 8000) problems.push(`${at} took ${(took / 1000).toFixed(1)} s on a slow line, want 8 at most`);
      if (!problems.length) pass(`flow     ${at} on slow wifi: ${(took / 1000).toFixed(1)} s, ${asked.length} files, none twice`);
    } catch (e) {
      problems.push(`${at}: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  if (problems.length) fail('flow     the map and the mind maps on slow wifi', problems);
}

// A toy problem or a slide opened on slow wifi (v0.146, audit 143, F128): it waited on four or five rounds of files,
// one after another. Now it asks for its pages, and the words module and file, beside its own module, and a slide
// asks for its picture's file beside the picture's module. On a slow line from Today, each named file must be asked
// for before the module it once waited on has arrived, and no file is asked for twice. Each opens cold, from its
// address, as a link shared by a colleague would.
export async function aheadFlow() {
  const problems = [];
  const cases = [
    ['#/toys/data', 'assets/toys.js', ['content/toys.md', 'content/moves.md', 'assets/terms.js', 'content/words.md']],
    ['#/slides/move3/2', 'assets/slides.js', ['content/sessions/index.md', 'content/sessions/move3.md']],
    ['#/slides/move3/2', 'assets/diagrams.js', ['content/diagrams.md']],
    // The mind map and the course at a glance ask for their pages beside their own module, and the step decks beside
    // the slides module (v0.157, audit 153's round): they waited a round for each.
    ['#/minds/move3', 'assets/minds.js', ['content/minds.md', 'content/moves.md', 'content/schedule.md', 'content/toys.md', 'content/checks.md', 'content/diagrams.md']],
    ['#/minds/move3', 'assets/slides.js', ['content/sessions/move1.md', 'content/sessions/move3.md']],
    ['#/map', 'assets/map.js', ['content/map.md', 'content/schedule.md', 'content/moves.md', 'content/runsheet.md', 'content/sessions/index.md', 'content/toys.md', 'content/checks.md', 'content/practice.md', 'content/minds.md', 'content/diagrams.md']],
    ['#/map', 'assets/slides.js', ['content/sessions/move1.md', 'content/sessions/move5.md']],
    // Today between sessions offers the slides just held (v0.155): it asks for the deck list beside the schedule.
    [`?on=${dayAfter(DATES.chats[1])}#/today`, 'content/schedule.md', ['content/sessions/index.md']],
  ];
  const seen = new Map();
  for (const at of [...new Set(cases.map((c) => c[0]))]) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${at}, page error: ${e.message}`));
    try {
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
      const asked = new Map(); const done = new Map(); const ids = new Map(); const all = [];
      cdp.on('Network.requestWillBeSent', (e) => {
        const path = new URL(e.request.url).pathname.replace(/^.*\/201\//, '');
        all.push(path); ids.set(e.requestId, path);
        if (!asked.has(path)) asked.set(path, e.timestamp);
      });
      cdp.on('Network.loadingFinished', (e) => { const path = ids.get(e.requestId); if (path && !done.has(path)) done.set(path, e.timestamp); });
      await arrive(p, `${base}/201/${at}`);
      await p.waitForSelector(`main[data-drawn="${at.slice(at.indexOf('#'))}"]`, { timeout: 30000 });
      await p.waitForTimeout(300);
      const twice = [...new Set(all.filter((u, i) => all.indexOf(u) !== i))];
      if (twice.length) problems.push(`${at} asks for ${twice.join(', ')} more than once`);
      seen.set(at, { asked, done });
    } catch (e) {
      problems.push(`${at}: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  let held = 0;
  for (const [at, module, files] of cases) {
    const got = seen.get(at);
    if (!got) continue;
    const end = got.done.get(module);
    if (end == null) { problems.push(`${at} never loaded ${module}`); continue; }
    for (const f of files) {
      const start = got.asked.get(f);
      if (start == null) problems.push(`${at} never asked for ${f}`);
      else if (start > end) problems.push(`${at} asked for ${f} ${((start - end) * 1000).toFixed(0)} ms after ${module} arrived; want it asked for beside the module`);
      else held++;
    }
  }
  const name = `flow     a toy problem, a slide, a mind map, the course at a glance and Today ask for their files beside their module on slow wifi: ${held} files, none twice`;
  if (problems.length) fail(name, problems);
  else pass(name);
}

// ---------- wider text spacing cuts nothing off (v0.111, audit 108, F100) ----------
// WCAG 1.4.12 lets a reader set line height to 1.5, paragraphs two text sizes apart, letters 0.12 and words 0.16 of
// the text size. With those on, no text on these screens may be cut off or scroll sideways, and no drawn word may run
// past what shows of its drawing. Under such spacing some drawn words on the map run into each other; each drawing
// has its parts in words below it, which reflow, so that is where such a reader reads them.
export async function spacingFlow() {
  const problems = [];
  const SPACING = '* { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; } p { margin-bottom: 2em !important; }';
  const ids = [...readFileSync(join(APP, 'content/diagrams.md'), 'utf8').matchAll(/^Id: (\w+)$/gm)].map((m) => m[1]);
  const screens = ['#/today', '#/slides/move5/9', '#/slides/build/4', '#/practice/move5', '#/toys/data', '#/checks/move1', '#/review', '#/host', '#/plans', '#/journal', '#/showcase', '#/keep', '#/schedule', '#/course',
    '#/map', '#/minds', ...[1, 2, 3, 4, 5].map((n) => `#/minds/move${n}`), '#/diagrams', ...ids.map((id) => `#/diagrams/${id}`)];
  // The test's own style is inline, which the page's policy blocks, as it should; this context alone lets it through.
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, bypassCSP: true });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  let words = 0;
  for (const at of screens) {
    try {
      await openScreen(p, at);
      await p.addStyleTag({ content: SPACING });
      await p.waitForTimeout(100);
      const r = await p.evaluate(() => {
        const cut = [];
        const hid = (v) => v === 'hidden' || v === 'clip';
        for (const el of document.querySelectorAll('main *, header *')) {
          if (el.closest('svg') || el.closest('.visually-hidden')) continue;
          const cs = getComputedStyle(el);
          if ((hid(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) || (hid(cs.overflowY) && el.scrollHeight > el.clientHeight + 1)) cut.push(`"${(el.textContent || '').trim().slice(0, 24)}" is cut off`);
        }
        let n = 0;
        for (const svg of document.querySelectorAll('main svg')) {
          if (!svg.getClientRects().length) continue;
          const shows = (getComputedStyle(svg).overflow === 'visible' ? svg.closest('.card, section, figure, main') : svg).getBoundingClientRect();
          for (const t of svg.querySelectorAll('text')) {
            const a = t.getBoundingClientRect();
            if (!a.width || !t.textContent.trim()) continue;
            n++;
            const past = Math.max(shows.left - a.left, a.right - shows.right);
            if (past > 0.5) cut.push(`drawn "${t.textContent.trim().slice(0, 24)}" runs ${Math.round(past)}px past what shows`);
          }
        }
        return { cut, n, sideways: document.documentElement.scrollWidth - innerWidth };
      });
      words += r.n;
      if (r.sideways > 0) problems.push(`${at} scrolls ${r.sideways}px sideways`);
      if (r.cut.length) problems.push(`${at}: ${r.cut.slice(0, 3).join('; ')}${r.cut.length > 3 ? `, and ${r.cut.length - 3} more` : ''}`);
    } catch (e) {
      problems.push(`${at}: ${e.message.split('\n')[0]}`);
    }
  }
  if (words < 200) problems.push(`only ${words} drawn words were measured; the screens may not have drawn`);
  await ctx.close();
  const name = `flow     wider text spacing cuts nothing off: ${screens.length} screens, ${words} drawn words`;
  if (problems.length) fail(name, problems);
  else pass(name);
}

// ---------- large text and page zoom (v0.144, audit 143, F126) ----------
// A reader with older eyes enlarges a phone's page in one of two ways: a larger text size, or the browser's page zoom,
// which leaves fewer CSS pixels across. At 200% either way, no screen may scroll sideways, the Menu button stays on
// the screen, and a slide bar that wraps onto more rows stops sticking to the foot of the screen, which it would half
// cover. The skip link hides above the page until it has focus. At 150% text, Menu ran 8px past the edge on every
// screen, and at 200% it ran 141px.
export async function largeTextFlow() {
  const problems = [];
  const screens = ['#/today', '#/menu', '#/slides/move5/8', '#/slides/move3/2', '#/slides/build/4', '#/practice/move5', '#/toys/ask', '#/toys/data', '#/checks/move1', '#/review', '#/record',
    '#/plans', '#/journal', '#/showcase', '#/keep', '#/schedule', '#/course', '#/map', '#/minds/move3'];
  let bars = 0;
  for (const [mode, viewport] of [['text at 200%', { width: 390, height: 844 }], ['page zoom at 200%', { width: 195, height: 422 }]]) {
    // The test's own style is inline, which the page's policy blocks, as it should; this context alone lets it through.
    const ctx = await newContext({ viewport, bypassCSP: true });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
    for (const at of screens) {
      try {
        await openScreen(p, at);
        if (mode.startsWith('text')) await p.addStyleTag({ content: 'html { font-size: 200% !important; }' });
        await p.waitForTimeout(150);
        const r = await p.evaluate(() => {
          const menu = document.querySelector('#menu-link').getBoundingClientRect();
          const mark = document.querySelector('.bar .mark').getBoundingClientRect();
          const bar = document.querySelector('.slide-nav');
          const button = bar?.querySelector('.button');
          return {
            sideways: document.documentElement.scrollWidth - innerWidth,
            menuPast: Math.round(menu.right - innerWidth),
            menuBelow: menu.top >= mark.bottom,
            skipShows: document.activeElement?.classList.contains('skip') ? 0 : Math.round(document.querySelector('.skip').getBoundingClientRect().bottom),
            bar: bar && { wraps: bar.offsetHeight > 2 * button.offsetHeight, position: getComputedStyle(bar).position },
          };
        });
        if (r.sideways > 0) problems.push(`${mode}, ${at} scrolls ${r.sideways}px sideways`);
        if (r.menuPast > 0) problems.push(`${mode}, ${at}: Menu runs ${r.menuPast}px past the edge`);
        if (r.menuBelow) problems.push(`${mode}, ${at}: Menu drops to a row of its own under the mark, so the page starts lower`);
        if (r.skipShows > 0) problems.push(`${mode}, ${at}: ${r.skipShows}px of Skip to the page shows before it has focus`);
        if (r.bar) {
          bars++;
          if (r.bar.wraps && r.bar.position === 'sticky') problems.push(`${mode}, ${at}: the slide bar wraps onto more rows and still sticks to the foot of the screen`);
        }
      } catch (e) {
        problems.push(`${mode}, ${at}: ${e.message.split('\n')[0]}`);
      }
    }
    await ctx.close();
  }
  if (bars < 6) problems.push(`only ${bars} slide bars were measured; the slides may not have drawn`);
  // At the usual text size the name stays beside the mark, even on a 320 pixel phone (v0.148).
  for (const width of [390, 320]) {
    const ctx = await newContext({ viewport: { width, height: 700 } });
    try {
      const p = await ctx.newPage();
      await openScreen(p, '#/today');
      const shown = await p.evaluate(() => { const n = document.querySelector('.bar .name'); return n.offsetWidth > 0 && n.textContent; });
      if (!shown) problems.push(`at the usual text size, ${width} pixels wide, the course name is gone from the top bar`);
    } catch (e) {
      problems.push(`at the usual text size, ${width} pixels wide: ${e.message.split('\n')[0]}`);
    } finally {
      await ctx.close();
    }
  }
  const name = `flow     text at 200% and page zoom at 200%: ${screens.length} screens each, Menu stays on screen and on the mark's row, a wrapped slide bar lets go`;
  if (problems.length) fail(name, problems);
  else pass(name);
}
