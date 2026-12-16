// Session slides, written in Markdown: content/sessions/<deck>.md.
// A line with only --- starts a new slide. In a slide:
//   "## " is its title, "Poll:" then bullets is a poll, "Card:" then bullets is the take home card,
//   "Talk:" and "Task:" lines are prompts, and everything after "Notes:" is for the facilitator only. A "Before:" line
//   below it holds what to open or set up ahead, such as a source to read (v0.131); the run sheet gathers these.
//   "Time: 5 minutes" sets the task timer the facilitator can start from the console; it is not shown on the slide.
//   "Ask first:" then bullets asks the question before the content (v0.29): the title is the question, lines
//   above it show with the question, and lines below it wait until the answer is shown. "Answer: 2" names
//   the right option, counting from 1; leave it out for a question with no right answer.
//   "Picture: loop" draws one of the pictures from content/diagrams.md on the slide, whole (v0.44); below an Ask
//   first question, it waits with the rest for the answer.
// Screens: #/slides (every deck), #/slides/<deck>/<n>, and #/slides/helpers (what the slides ask of table helpers).
// Self paced here: polls are answered on this phone. assets/live.js shows the same slides in a live room.

import { store } from './store.js';
import { esc, inline, render as renderMd, safePath } from './md.js';
import { loadSchedule, todayISO, text, loadDecks, BUILD } from './schedule.js';
import { loadPractice } from './practice.js';
import { loadChecks, tries, best, passMark } from './checks.js';

const deckCache = new Map();

export async function loadDeck(code) {
  if (deckCache.has(code)) return deckCache.get(code);
  const src = await text(`content/sessions/${code}.md`);
  const chunks = src.replace(/\r/g, '').split(/^---[ \t]*$/m);
  const head = renderMd(chunks[0], 'sessions');
  const slides = chunks.slice(1).map(parseSlide).filter(Boolean);
  // Pictures are drawn once the deck has one, so a deck without them loads nothing more (v0.44).
  if (slides.some((s) => s.pictures.length)) {
    text('content/diagrams.md').catch(() => {});   // asked for beside its module, not after it (v0.146, audit 143, F128)
    const { loadDiagrams, pictureFigure } = await import('./diagrams.js');
    const { list } = await loadDiagrams().catch(() => ({ list: [] }));
    const draw = (html) => html.replace(/<p>\u0002picture:([a-z]+)\u0002<\/p>/g, (m, id) => pictureFigure(list.find((d) => d.id === id)));
    for (const s of slides) { s.html = draw(s.html); s.after = draw(s.after); }
  }
  const deck = { code, title: head.title || code, fields: head.fields, slides };
  deckCache.set(code, deck);
  return deck;
}

function parseSlide(chunk) {
  const lines = chunk.split('\n');
  const notesAt = lines.findIndex((l) => /^Notes:/.test(l));
  const tail = notesAt >= 0 ? lines.slice(notesAt) : [];
  // A Before line, below Notes, is what to open or set up ahead, kept apart from the cues (v0.131, audit 128, F116).
  const isBefore = (l) => /^Before:/.test(l);
  const before = tail.filter(isBefore).map((l) => l.replace(/^Before:\s*/, '').trim()).join(' ');
  const notes = tail.filter((l) => !isBefore(l)).join('\n').replace(/^Notes:\s*/, '').trim();
  const body = notesAt >= 0 ? lines.slice(0, notesAt) : lines;

  let title = '';
  const rest = [];
  let block = null;   // 'poll' or 'card' while reading their bullets
  const poll = [];
  const card = [];
  let time = 0;
  let askAt = -1;     // where the content held back by an Ask first question begins
  let answer = -1;
  const pictures = [];
  for (const line of body) {
    const tm = line.match(/^Time:\s*(.*)$/);
    if (tm) { time = slideMinutes(tm[1]); continue; }
    const an = line.match(/^Answer:\s*(\d+)\s*$/);
    if (an) { answer = Number(an[1]) - 1; block = null; continue; }
    const t = line.match(/^##\s+(.+)$/);
    if (t && !title) { title = t[1].trim(); continue; }
    const pic = line.match(/^Picture:\s*([a-z]+)\s*$/);
    if (pic) { pictures.push(pic[1]); rest.push('', `\u0002picture:${pic[1]}\u0002`, ''); block = null; continue; }
    if (/^Poll:\s*$/.test(line)) { block = 'poll'; continue; }
    if (/^Ask first:\s*$/.test(line)) { block = 'poll'; askAt = rest.length; continue; }
    if (/^Card:\s*$/.test(line)) { block = 'card'; continue; }
    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    if (block && bullet) { (block === 'poll' ? poll : card).push(bullet[1].trim()); continue; }
    if (block && line.trim()) block = null;
    rest.push(line);
  }
  if (!title && !rest.join('').trim() && !poll.length && !card.length) return null;

  const ask = askAt >= 0 && poll.length > 0;
  if (!ask || answer >= poll.length) answer = -1;
  const lead = ask ? rest.slice(0, askAt) : rest;
  const held = ask ? rest.slice(askAt) : [];
  const after = held.join('').trim() ? prose(held) : '';
  // The title of the held back part, if it opens with one, for the PowerPoint copy's answer slide.
  const afterTitle = ((held.find((l) => l.trim()) || '').match(/^##\s+(.+)$/) || [])[1]?.trim() || '';
  const asks = helperAsks([...body, ...tail.filter((l) => !isBefore(l))]);
  return { title, html: prose(lead), poll, card, notes, before, time, ask, answer, after, afterTitle, pictures, asks };
}

// Sentences that speak to table helpers by name, such as "Table helpers, please ..." or "Helpers, pick ...", from the
// slide and its notes; a Before line is the facilitator's to set up, so it stays out. Brackets round a sentence go.
// The screen for table helpers gathers them (v0.159, audit 158, F137).
const TO_HELPERS = /\bhelpers,\s/i;
function helperAsks(lines) {
  return lines.filter((l) => !/^(Time|Answer|Picture):/.test(l) && !/^##\s/.test(l)).join(' ')
    .replace(/\b(Notes|Talk|Task):\s*/g, ' ')
    .split(/(?<=[.?!)])\s+/).map((s) => s.trim().replace(/^\((.*)\)$/, '$1'))
    .filter((s) => TO_HELPERS.test(s));
}

// Talk: and Task: lines become prompts; the rest is ordinary Markdown.
function prose(lines) {
  const md = lines.map((l) => l.replace(/^(Talk|Task):\s*/, (m, k) => `\u0001${k}\u0001`)).join('\n');
  const html = renderMd(md, 'sessions').html;
  return html.replace(/<p>\u0001(Talk|Task)\u0001\s*/g, (m, k) => `<p class="prompt prompt-${k.toLowerCase()}"><span class="prompt-kind">${k}</span> `);
}

// "5 minutes" or "1 minute", from 1 to 60; anything else gives no timer (and the checks say so).
export function slideMinutes(text) {
  const m = String(text).trim().match(/^(\d{1,2})\s*minutes?\.?$/i);
  const n = m ? Number(m[1]) : 0;
  return n >= 1 && n <= 60 ? n : 0;
}

// Where the console can carry on from a deck's last slide: the next deck in the index's order, and build time,
// since a full day builds in the afternoon whichever deck the morning ends on. Build time ends a session, so it offers neither.
export function carryOn(decks, code) {
  const at = decks.findIndex((d) => d.code === code);
  if (at < 0 || code === BUILD) return { next: null, build: null };
  const next = decks[at + 1] || null;
  const build = decks.find((d) => d.code === BUILD) || null;
  return { next, build: next && next.code === BUILD ? null : build };
}

// Read alone, the last slide of a deck carries on (v0.160, audit 158, F138). It offers the next deck in the list's
// order, as the console does, so reading ahead or catching up no longer goes back through Today. For a step, it
// offers that step's practice task too, with its time, until this phone has tried it; then its knowledge check, with
// its length, until it is passed (v0.163), the first two rungs of Today's ladder for a step.
const triedOn = (n) => /^\d{4}-\d{2}-\d{2}$/.test((store.get('practice', {}) || {})[n] || '');
const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
async function stepRung(n) {
  if (!triedOn(n)) {
    const task = (await loadPractice().catch(() => ({ tasks: [] }))).tasks.find((t) => t.move === n);
    if (task) return `<a href="#/practice/move${n}">step ${n}'s practice task</a>, ${esc((task.time || 'About 15 minutes').replace(/^./, (c) => c.toLowerCase()))}`;
  }
  const { checks: list, share } = await loadChecks().catch(() => ({ checks: [], share: 0.8 }));
  const check = list.find((x) => x.move === n);
  const mine = Array.isArray(tries()[`move${n}`]) ? tries()[`move${n}`] : [];
  const b = best(mine);
  if (!check || (b && b.score >= passMark(share, b.of))) return '';
  return `<a href="#/checks/move${n}">step ${n}'s knowledge check</a>, in ${WORDS[check.questions.length] || check.questions.length} questions`;
}
async function carryOnLine(decks, code) {
  const { next } = carryOn(decks, code);
  const n = Number((code.match(/^move(\d+)$/) || [])[1]) || 0;
  const rung = n ? await stepRung(n) : '';
  const read = next ? `<a href="#/slides/${esc(next.code)}/1">the slides for ${esc(next.meta || next.title)}</a>` : '';
  if (read && rung) return `<p class="carry-on">Read on with ${read}, or first try ${rung}.</p>`;
  if (read) return `<p class="carry-on">Read on with ${read}.</p>`;
  if (rung) return `<p class="carry-on">Next, try ${rung}.</p>`;
  return '';
}

// ---------- screens ----------

export async function slides(rest, ctx) {
  const [code, nRaw] = (rest || '').split('/');
  if (!code) return deckList();
  if (code === 'helpers') return helpersScreen();
  const missing = '<h1>Those slides are not here</h1><p>They may not be written yet.</p><p><a class="button" href="#/slides">All slides</a></p>';
  if (!safePath(code)) return missing;
  const { decks } = await loadDecks();
  if (!decks.some((d) => d.code === code)) return missing;
  const deck = await loadDeck(code);
  const total = deck.slides.length;
  const n = Math.min(Math.max(Number(nRaw) || 1, 1), total);

  const prev = n > 1 ? `#/slides/${code}/${n - 1}` : '';
  const next = n < total ? `#/slides/${code}/${n + 1}` : '';
  return `
    ${/provisional/i.test(deck.fields.status || '') ? '<p class="tag">Draft</p>' : ''}
    ${slideArticle(deck, n)}
    ${n === total ? await carryOnLine(decks, code) : ''}
    <nav class="slide-nav" aria-label="Slides">
      ${prev ? `<a class="button quiet" href="${prev}" data-key="prev">Back</a>` : '<a class="button quiet" href="#/slides">All slides</a>'}
      <span class="slide-count">${n} of ${total}</span>
      ${next ? `<a class="button" href="${next}" data-key="next">Next</a>` : '<a class="button" href="#/today">Done</a>'}
    </nav>`;
}

// One slide as a leader sees it, on their own or following a live room.
// Live, the poll answer also goes to the room, and the room's results appear under it.
// An Ask first slide holds back what follows the question: on their own, a leader shows it with a tap;
// in a live room, the facilitator shows it to every phone at once.
export function slideArticle(deck, n, { live = false } = {}) {
  const total = deck.slides.length;
  const s = deck.slides[n - 1];
  const code = deck.code;
  const key = `${code}/${n}`;

  const savedMsg = live ? 'Your answer is in. You will see how the room answered when the facilitator shares it.' : 'Your answer is saved on this phone.';
  const answered = (store.get('polls', {}) || {})[key];
  const shown = s.ask && !live && (store.get('seen', {}) || {})[key] === true;
  const pollHtml = s.poll.length ? `
    <fieldset class="poll${s.ask ? ' ask-poll' : ''}" data-saved="${esc(savedMsg)}"${shown ? ' disabled' : ''}>
      <legend class="visually-hidden">${s.ask ? 'Your guess' : 'Your answer'}</legend>
      ${s.poll.map((opt, i) => `
        <label class="choice${shown && i === s.answer ? ' is-answer' : ''}">
          <input type="radio" name="poll" value="${i}"${answered === i ? ' checked' : ''} data-poll="${esc(key)}">
          <span class="choice-name">${esc(opt)}${shown && i === s.answer ? answerPill : ''}${shown && i === answered ? yoursPill : ''}</span>
        </label>`).join('')}
      <p class="status" role="status">${answered != null ? esc(savedMsg) : ''}</p>
    </fieldset>
    ${s.ask ? askHtml(s, key, { live, shown, mine: answered }) : ''}
    ${live ? '<div id="room-results"></div>' : ''}` : '';

  const saved = (store.get('cards', {}) || {})[code];
  const cardHtml = s.card.length ? `
    <form id="card-form" data-deck="${esc(code)}" novalidate>
      ${s.card.map((p, i) => `
        <label class="field-label" for="c-${i}">${esc(p)}</label>
        <textarea id="c-${i}" name="c${i}" rows="2">${esc(saved ? (saved[i] || '') : '')}</textarea>`).join('')}
      <p class="private">Use made up or public examples only. No student or staff names. What you type stays on this phone.</p>
      <p class="actions"><button class="button" type="submit">Keep this card in my journal</button></p>
      <p class="status" role="status"></p>
    </form>` : '';

  return `
    <article class="slide" aria-roledescription="slide" aria-label="Slide ${n} of ${total}">
      <p class="eyebrow">${esc(deck.title)}</p>
      <h1>${inline(s.title || deck.title)}</h1>
      <div class="prose slide-body">${s.html}</div>
      ${pollHtml}
      ${cardHtml}
    </article>`;
}

// ---------- Ask first (v0.29) ----------

export const answerPill = ' <span class="pill answer-pill">The answer</span>';
const yoursPill = ' <span class="pill">Yours</span>';

// An option inside a sentence: "Nearly six in ten" becomes "nearly six in ten", and "A build" "a build" (v0.36);
// "AI at work" and "I" stay as they are.
export const inSentence = (t) => (/^(?:[A-Z][a-z]|A\s)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);

// What the answer line says, with the leader's own guess when it was right.
export function answerLine(s, mine) {
  if (s.answer < 0) return mine == null ? 'Let\'s see what we know.' : 'Thank you for your answer. Let\'s see what we know.';
  const right = inSentence(s.poll[s.answer]);
  return mine === s.answer ? `The answer is ${right}, as you said.` : `The answer is ${right}.`;
}

function askHtml(s, key, { live, shown, mine }) {
  return `
    ${live
      ? '<p class="ask-wait">Your facilitator will show the answer once the room has answered.</p>'
      : `<div class="ask-go"${shown ? ' hidden' : ''}>
          <p class="hint">Please have a guess first. Even a wrong guess helps the answer stay with us.</p>
          <p class="actions"><button class="button" type="button" data-reveal="${esc(key)}">Show the answer</button></p>
        </div>`}
    <section class="ask-answer" id="ask-answer" aria-label="The answer"${shown ? '' : ' hidden'}>
      <p class="ask-right" tabindex="-1">${esc(answerLine(s, mine))}</p>
      ${s.after ? `<div class="prose slide-body">${s.after}</div>` : ''}
    </section>`;
}

// Show what an Ask first slide held back, in place, with the right option marked in words as well as colour.
// Returns the answer line, for a screen reader to hear, or '' if there was nothing to show.
export function revealAnswer(root, s, key, { focus = false } = {}) {
  const box = root.querySelector('#ask-answer');
  if (!s || !s.ask || !box || !box.hidden) return '';
  const line = answerLine(s, (store.get('polls', {}) || {})[key]);
  box.querySelector('.ask-right').textContent = line;
  box.hidden = false;
  box.classList.add('arrive');
  for (const el of root.querySelectorAll('.ask-go, .ask-wait')) el.hidden = true;
  const field = root.querySelector('fieldset.ask-poll');
  if (field) {
    field.disabled = true;
    const choices = field.querySelectorAll('.choice');
    const right = choices[s.answer];
    if (right && !right.classList.contains('is-answer')) {
      right.classList.remove('chose');
      right.classList.add('is-answer', 'arrive');
      right.querySelector('.choice-name').insertAdjacentHTML('beforeend', answerPill.replace('answer-pill', 'answer-pill arrive'));
    }
    const mine = [...choices].find((c) => c.querySelector('input:checked'));
    if (mine) mine.querySelector('.choice-name').insertAdjacentHTML('beforeend', yoursPill.replace('"pill"', '"pill arrive"'));
  }
  if (focus) box.querySelector('.ask-right').focus();
  return line;
}

async function deckList() {
  const { page, decks } = await loadDecks();
  const drafts = new Set((await Promise.all(decks.map((d) => loadDeck(d.code).catch(() => null))))
    .filter((d) => d && /provisional/i.test(d.fields.status || '')).map((d) => d.code));
  return `
    ${/provisional/i.test(page.fields.status || '') ? '<p class="tag">Draft</p>' : ''}
    <h1>${inline(page.title || 'Session slides')}</h1>
    <div class="prose">${page.html.replace(/<ul class="menu">[\s\S]*<\/ul>/, '')}</div>
    <ul class="menu">${decks.map((d) => `<li><a href="#/slides/${esc(d.code)}/1"><span class="menu-name">${esc(d.title)}${drafts.has(d.code) ? ' <span class="pill">Draft</span>' : ''}</span>${d.meta ? `<span class="menu-meta">${esc(d.meta)}</span>` : ''}</a></li>`).join('')}</ul>
    ${decks.length < 5 ? '<p>We are still writing the slides for the other steps.</p>' : ''}
    <p>Helping at a table? Here is <a href="#/slides/helpers">what the slides ask of table helpers</a>, from every deck.</p>
    <section class="pptx-box" aria-labelledby="pptx-title">
      <h2 id="pptx-title">Would you rather present from PowerPoint?</h2>
      <p>Take any deck with you as a PowerPoint file, with the facilitator's notes under each slide. Polls and take home cards come across as plain lists, so leaders still answer them in the app. A question we ask before the content comes across as two slides, the question and then its answer. Anything you change in the file stays in that file.</p>
      <form id="pptx-form" novalidate>
        <label class="field-label" for="pptx-deck">Which slides?</label>
        <select id="pptx-deck" name="deck">${decks.map((d) => `<option value="${esc(d.code)}">${esc(d.meta ? `${d.meta}: ${d.title}` : d.title)}</option>`).join('')}</select>
        <p class="actions"><button class="button quiet" type="submit">Download the PowerPoint copy</button></p>
        <p id="pptx-status" class="status" role="status"></p>
      </form>
    </section>
    <p><a class="button" href="#/today">Back to today</a></p>`;
}

// What the slides ask of table helpers, from every deck in the list's order (v0.159, audit 158, F137). Most of these
// sit in the facilitator's notes, which no phone shows, so a helper heard them only if they were read aloud. Each
// links to its slide, and nothing is copied: change a deck, and this screen follows.
async function helpersScreen() {
  const { page, decks } = await loadDecks();
  const loaded = await Promise.all(decks.map((d) => loadDeck(d.code).then((deck) => ({ d, deck }), () => null)));
  const parts = loaded.filter(Boolean)
    .map(({ d, deck }) => ({ d, items: deck.slides.flatMap((s, i) => s.asks.map((ask) => ({ ask, n: i + 1, title: s.title }))) }))
    .filter((x) => x.items.length);
  return `
    ${/provisional/i.test(page.fields.status || '') ? '<p class="tag">Draft</p>' : ''}
    <h1>What do the slides ask of table helpers?</h1>
    <div class="prose">
      <p>Thank you for helping at a table. Here is every line in our slides that asks something of a table helper, deck by deck, so we can read them before the session. Most come from the facilitator's notes, which a phone does not show.</p>
      <p>At the table, we hold the same data line as everyone else: made up or public material only, with real work on Pair or AIBots.</p>
    </div>
    ${parts.length ? parts.map(({ d, items }) => `
      <h2>${esc(d.meta || d.title)}</h2>
      <ul class="asks">${items.map((it) => `<li><p class="ask">${inline(it.ask)}</p><p><a href="#/slides/${esc(d.code)}/${it.n}">Slide ${it.n}: ${inline(it.title || d.title)}</a></p></li>`).join('')}</ul>`).join('')
      : '<p>No slide asks anything of table helpers just now.</p>'}
    <p class="actions"><a class="button" href="#/slides">All slides</a></p>`;
}

// ---------- behaviour ----------

let keyHandler = null;

// v0.150 (audit 148, F132): a browser scrolls a focused box into view only when much of it is hidden, so the last few
// pixels of a box can stay under the bar of Back and Next. Once the focus lands, any part under the bar scrolls clear.
// One listener for the whole app, which finds the bar on screen at that moment.
let clearing = false;
function clearOfBar(e) {
  const bar = document.querySelector('#main .slide-nav');
  if (!bar || bar.contains(e.target) || getComputedStyle(bar).position !== 'sticky') return;
  requestAnimationFrame(() => {
    const under = e.target.getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
    if (under > 0) window.scrollBy(0, under + 8);
  });
}

export function wireSlides(main, ctx) {
  // v0.144 (audit 143, F126): with large text or page zoom, the bar of Back and Next wraps onto more rows. Then it
  // stops sticking to the foot of the screen, which it would half cover, and sits under the slide instead.
  const bar = main.querySelector('.slide-nav');
  if (bar && 'ResizeObserver' in window) {
    const fit = () => bar.classList.toggle('wraps', bar.offsetHeight > 2 * (bar.querySelector('.button')?.offsetHeight || 48));
    new ResizeObserver(fit).observe(bar);
  }
  if (bar && !clearing) {
    clearing = true;
    document.addEventListener('focusin', clearOfBar);
  }

  const pptxForm = main.querySelector('#pptx-form');
  pptxForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const said = main.querySelector('#pptx-status');
    const button = pptxForm.querySelector('button');
    button.disabled = true;
    said.textContent = 'Making your copy.';
    try {
      const { downloadPptx } = await import('./pptx.js');
      const { slides } = await downloadPptx(pptxForm.elements.deck.value);
      said.textContent = `Your copy of ${slides} slides is in your downloads, with the notes under each slide.`;
    } catch {
      said.textContent = 'That did not work. Please check your connection, and try again.';
    }
    button.disabled = false;
  });

  for (const input of main.querySelectorAll('[data-poll]')) {
    input.addEventListener('change', () => {
      const polls = store.get('polls', {}) || {};
      polls[input.dataset.poll] = Number(input.value);
      store.set('polls', polls);
      const box = input.closest('fieldset');
      const st = box.querySelector('[role=status]');
      if (st) st.textContent = box.dataset.saved || 'Your answer is saved on this phone.';
      // The choice just made fills with colour, and a tick comes in beside the saved line (v0.35).
      // On a phone that asks for less motion, app.css turns both into fades.
      for (const c of box.querySelectorAll('.choice.chose')) c.classList.remove('chose');
      st?.classList.remove('said');
      const choice = input.closest('.choice');
      void choice.offsetWidth;
      choice.classList.add('chose');
      st?.classList.add('said');
    });
  }

  // On their own, a leader shows an Ask first slide's answer once they have had a guess, and it stays shown.
  main.querySelector('[data-reveal]')?.addEventListener('click', async (e) => {
    const key = e.currentTarget.dataset.reveal;
    const [code, n] = key.split('/');
    const deck = await loadDeck(code);
    const seen = store.get('seen', {}) || {};
    seen[key] = true;
    store.set('seen', seen);
    revealAnswer(main, deck.slides[Number(n) - 1], key, { focus: true });
  });

  const form = main.querySelector('#card-form');
  if (form) {
    // Keep what is typed as it is typed, so a slide change in a live room loses nothing.
    form.addEventListener('input', () => {
      const cards = store.get('cards', {}) || {};
      cards[form.dataset.deck] = [...form.querySelectorAll('textarea')].map((t) => t.value);
      store.set('cards', cards);
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = form.dataset.deck;
      const deck = await loadDeck(code);
      const cardSlide = deck.slides.find((x) => x.card.length);
      const answers = cardSlide.card.map((p, i) => ({ prompt: p, text: form.elements[`c${i}`].value.trim() }));
      const st = form.querySelector('[role=status]');
      if (!answers.some((a) => a.text)) { st.textContent = 'Fill in at least one line first.'; return; }

      const cards = store.get('cards', {}) || {};
      cards[code] = answers.map((a) => a.text);
      store.set('cards', cards);

      const data = await loadSchedule().catch(() => null);
      const g = data && data.groups[store.get('group')];
      const day = todayISO(ctx.previewDate);
      const session = g ? ((g.sessions.filter((x) => x.date && x.date <= day).pop()) || {}).name || '' : '';
      const journal = store.get('journal', []) || [];
      const id = `card${code}`;
      const now = new Date().toISOString();
      const existing = journal.find((x) => x.id === id);
      if (existing) Object.assign(existing, { answers, updated: now, title: deck.title });
      else journal.push({ id, kind: 'card', title: deck.title, date: day, session, answers, created: now, updated: now });
      store.set('journal', journal);
      st.innerHTML = 'Kept in your journal. <a href="#/journal">Open your journal</a>';
    });
  }

  // Arrow keys move between slides, unless the leader is typing.
  if (keyHandler) document.removeEventListener('keydown', keyHandler);
  keyHandler = (e) => {
    if (!location.hash.startsWith('#/slides/')) return;
    if (e.target.closest('input, textarea, select')) return;
    const which = e.key === 'ArrowRight' ? 'next' : e.key === 'ArrowLeft' ? 'prev' : '';
    const link = which && main.querySelector(`[data-key="${which}"]`);
    if (link) { e.preventDefault(); location.hash = link.getAttribute('href'); }
  };
  document.addEventListener('keydown', keyHandler);
}
