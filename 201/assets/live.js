// Live sessions: phones follow the facilitator's slides, answer polls, and see the room's results.
// Screens: #/live (type a room code), #/live/<code> (follow a room),
//          #/screen (type a room code), #/screen/<code> (the room on a projector: big type, the join code, results),
//          #/host (open a room), #/host/<code> (the facilitator console).
//
// Messages go through assets/sync.js and are anonymous: a slide position, a poll choice under a random id, counts.
// A phone never shows text that came over the relay. It shows our own slides, picked by deck and number,
// and numbers. A phone follows only the console it heard first, so a stray sender cannot take over the room.

import { store } from './store.js';
import { esc, inline, render as renderMd, safePath } from './md.js';
import { loadDecks } from './schedule.js';
import { loadDeck, slideArticle, wireSlides, revealAnswer, answerLine, answerPill, carryOn } from './slides.js';
import { joinRoom, RELAY, newCode, newId, isId, normCode, checkRelay } from './sync.js';
import { qrSvg } from './qr.js';
import { savedMap, saveMap, relayMap, validMap, namesFor, mapHtml, MOST_TABLES, MOST_HELPERS } from './tablemap.js';

const HEARTBEAT = 15000;    // the console repeats where it is, so a late phone catches up
const HELLO_EVERY = 25000;  // each phone says it is still here
const PRESENT_FOR = 70000;  // a phone counts as in the room this long after it was last heard
const QUIET_AFTER = 40000;  // a phone that has not heard the console this long says so
const MAX_VOTERS = 500;     // per poll: a guard against a flood
const SETTLE = 5000;        // after the console connects, phones say hello again within two seconds; wait before comparing
const GIVE_UP_AFTER = 3;    // failed tries before a screen names the fallback

let room = null;   // the open connection: { code, role, stop() }

export function leaveLive() {
  if (!room) return;
  const r = room;
  room = null;
  r.stop();
}

// On this computer only, the checks point the app at a local relay. The live site always uses RELAY.
function relayUrl() {
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const custom = local ? store.get('relay') : null;
  return typeof custom === 'string' && /^wss?:\/\/[\w.:]+(\/[\w/.]*)?$/.test(custom) ? custom : RELAY;
}

// The link a phone opens to join. It goes straight to the room, with no group to pick first.
const joinUrl = (code) => `${location.origin}${location.pathname}#/live/${code}`;
const joinQr = (code) => qrSvg(joinUrl(code), `QR code that opens room ${code} on a phone`);

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// The task timer (v0.16): started from the console, shown on the console and the big screen, never on phones.
// The console sends how long is left, not a clock time, so a screen with its clock set differently still agrees.
const TIMER_MOST = 60 * 60000;          // the longest a timer may run, adding minutes included
const TIMER_OVER_MOST = 6 * 3600000;   // past this, a screen stops showing a timer someone forgot
const clock = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const timerFace = (left, what = 'left') => (left > 0
  ? `<span class="timer-left">${clock(left)}</span> <span class="timer-note">${what}</span>`
  : `<span class="timer-up">Time is up</span> <span class="timer-note">${clock(-left)} over</span>`);
const validLeft = (t) => (t && Number.isInteger(t.left) && t.left <= TIMER_MOST && t.left > -TIMER_OVER_MOST ? t.left : null);
const share = (count, total) => (total ? Math.round((count / total) * 100) : 0);
const sum = (t) => t.reduce((a, b) => a + b, 0);
const validTally = (t, len) => Array.isArray(t) && t.length === len && t.every((x) => Number.isInteger(x) && x >= 0 && x <= 100000);
const plainTitle = (t) => String(t || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim();

function countVotes(votes, len) {
  const tally = Array(len).fill(0);
  for (const c of Object.values(votes || {})) if (Number.isInteger(c) && c >= 0 && c < len) tally[c]++;
  return tally;
}

// The same question asked earlier in the deck, such as walking in for walking out. The earliest wins.
function twinOf(deck, n) {
  const s = deck.slides[n - 1];
  if (!s || !s.poll.length) return 0;
  const key = JSON.stringify(s.poll);
  for (let i = 0; i < n - 1; i++) if (JSON.stringify(deck.slides[i].poll) === key) return i + 1;
  return 0;
}

// Bars are drawn in SVG, so the page needs no inline styles (see the security policy in index.html).
const bar = (pct) => `<span class="result-bar" aria-hidden="true"><svg viewBox="0 0 100 1" preserveAspectRatio="none" focusable="false"><rect width="${pct}" height="1"/></svg></span>`;

// On an Ask first slide, answer is the right option once it is shown; grow lets the bars grow the first time they show.
function resultsHtml(options, tally, { mine = null, title = 'How the room answered', before = null, answer = -1, grow = false } = {}) {
  if (before) return compareHtml(options, tally, before, title, mine, answer, grow);
  const total = sum(tally);
  const rows = options.map((opt, i) => {
    const pct = share(tally[i], total);
    return `
      <li${i === answer ? ' class="is-answer"' : ''}>
        <span class="result-name">${esc(opt)}${i === answer ? answerPill : ''}${mine && mine.now === i ? ' <span class="pill">Yours</span>' : ''}</span>
        <span class="result-count">${tally[i]}, ${pct}%</span>
        ${bar(pct)}
      </li>`;
  }).join('');
  return `
    <section class="results${grow ? ' grow' : ''}">
      <h2>${esc(title)}</h2>
      <ul class="result-list">${rows}</ul>
      <p class="result-total">${plural(total, 'answer', 'answers')}</p>
    </section>`;
}

// Both answers to the same question, side by side, so the room can see what shifted.
function compareHtml(options, tally, before, title, mine, answer = -1, grow = false) {
  const then = sum(before.tally);
  const now = sum(tally);
  const cell = (c, t) => `<td><span class="result-count">${c}, ${share(c, t)}%</span>${bar(share(c, t))}</td>`;
  const yours = [];
  if (mine && options[mine.then] !== undefined) yours.push(`${options[mine.then]} on slide ${before.n}`);
  if (mine && options[mine.now] !== undefined) yours.push(`${options[mine.now]} now`);
  return `
    <section class="results${grow ? ' grow' : ''}">
      <h2>${esc(title)}</h2>
      <table class="compare">
        <caption>The same question on slide ${before.n}, beside the answers now</caption>
        <thead><tr><th scope="col">Answer</th><th scope="col">Slide ${before.n}</th><th scope="col">Now</th></tr></thead>
        <tbody>${options.map((opt, i) => `<tr${i === answer ? ' class="is-answer"' : ''}><th scope="row">${esc(opt)}${i === answer ? answerPill : ''}</th>${cell(before.tally[i], then)}${cell(tally[i], now)}</tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row">Answers</th><td>${then}</td><td>${now}</td></tr></tfoot>
      </table>
      ${yours.length ? `<p class="result-yours">You answered ${esc(yours.join(', and '))}.</p>` : ''}
    </section>`;
}

const setTitle = (main) => {
  const h = main.querySelector('h1');
  if (h) document.title = `${h.textContent.trim()}: AI and Leadership 201`;
};

// Copy to the clipboard. If the browser will not let us, show the text to copy by hand.
async function copyText(text, status, fallback, done) {
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = done;
    if (fallback) fallback.innerHTML = '';
  } catch {
    status.textContent = 'This browser would not let us copy. Please select the text below, and copy it.';
    if (!fallback) return;
    const id = `${fallback.id}-text`;
    fallback.innerHTML = `
      <label class="field-label" for="${id}">The text to copy</label>
      <textarea id="${id}" rows="${Math.min(12, text.split('\n').length + 1)}" readonly>${esc(text)}</textarea>`;
    const box = fallback.querySelector('textarea');
    box.focus();
    box.select();
  }
}

// ---------- a leader's phone ----------

export async function live(rest) {
  if (!rest) return codePage('live');
  const code = normCode(rest);
  if (!code) return codePage('live', 'That code is not right. It has four letters and numbers.');
  return `
    <p class="live-bar"><span class="live-dot" aria-hidden="true"></span><span id="live-status" role="status">Connecting to room ${code}</span></p>
    <div id="live-slide">
      <p class="eyebrow">Room ${code}</p>
      <h1>Waiting for the facilitator</h1>
      <p>Keep this page open, and your phone will move to each slide with the facilitator.</p>
    </div>
    <p id="live-said" class="visually-hidden" role="status"></p>
    <p class="actions"><a class="button quiet" id="own-pace" href="#/slides">Go at my own pace</a> <a class="button quiet" href="#/live">Change the room</a></p>
    ${howLive()}`;
}

// The form for a room code: a leader joining on a phone, or a facilitator setting up the big screen.
function codePage(name, error = '') {
  const screen = name === 'screen';
  return `
    ${screen ? '<p class="eyebrow">For facilitators</p>' : ''}
    <h1>${screen ? 'Show a room on the big screen' : 'Join the live session'}</h1>
    <p>${screen
    ? 'Type in the room code from your console. This screen will then show each slide in big type, with the join code beside it, and the results whenever you share them. Your notes stay on the console.'
    : 'Type in the room code from the screen. Your phone will then follow the facilitator\'s slides, and you can answer polls with the rest of the room.'}</p>
    <form id="join-form" novalidate>
      <label class="field-label" for="room-code">Room code</label>
      <input id="room-code" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" aria-describedby="join-help join-error">
      <p id="join-help" class="help">${screen ? 'Four letters and numbers, shown on your console.' : 'Four letters and numbers, shown on the screen at the front.'}</p>
      <p id="join-error" class="error" role="alert">${esc(error)}</p>
      <button class="button" type="submit">${screen ? 'Show the room' : 'Join'}</button>
    </form>
    ${screen
    ? '<p class="aside"><a href="#/host">No room yet? Open a live room</a></p>'
    : `<p>No code? <a href="#/slides">Follow the slides at your own pace</a>.</p>
    ${howLive()}
    <p class="aside"><a href="#/host">Running the session? Open a live room</a></p>`}`;
}

function howLive() {
  return `
    <details class="how">
      <summary>How live sessions work</summary>
      <p>Your phone follows the facilitator through a public relay, a message service open to anyone.</p>
      <p>It sends only which poll answer you pick, under a random number in place of your name. Anyone with the room code could read the counts, so polls never ask for anything personal.</p>
      <p>What you type on a take home card stays on this phone.</p>
    </details>`;
}

// ---------- the big screen ----------

export async function screen(rest) {
  if (!rest) return codePage('screen');
  const code = normCode(rest);
  if (!code) return codePage('screen', 'That code is not right. It has four letters and numbers.');
  return `
    <div class="screen">
      <div class="screen-main">
        <div id="live-slide">
          <p class="eyebrow">Room ${code}</p>
          <h1>Join room ${code} on your phone</h1>
          <p class="lede">Scan the code with your phone's camera. Or open the course app, tap Join the live session, and type ${code}.</p>
        </div>
        <section id="screen-map" class="screen-map" aria-labelledby="map-title" hidden></section>
      </div>
      <aside class="screen-join big" aria-label="How to join room ${code}">
        ${joinQr(code)}
        <p>Room <span class="room-code">${code}</span></p>
        <div id="screen-timer" class="screen-timer" role="timer" aria-label="Task timer" hidden></div>
      </aside>
    </div>
    <p class="live-bar"><span class="live-dot" aria-hidden="true"></span><span id="live-status" role="status">Connecting to room ${code}</span></p>
    <p class="screen-exit"><a href="#/today">Leave the screen view</a></p>`;
}

const pollList = (poll, answer = -1, ask = false) => `
  <p class="prompt"><span class="prompt-kind">${ask ? 'Ask first' : 'Poll'}</span> Please answer on your phone.</p>
  <ul class="poll-list">${poll.map((o, i) => `<li${i === answer ? ' class="is-answer"' : ''}>${esc(o)}${i === answer ? answerPill : ''}</li>`).join('')}</ul>`;

// How leaders join (v0.129, audit 128, F115). In full on each deck's first slide, while the room fills. After that it
// folds to one line with the code, since the screen view shows the code beside every slide; the notes come up the page.
function joinBox(h, n) {
  const box = `<aside class="join-box" aria-label="How leaders join room ${h.code}">
      ${joinQr(h.code)}
      <div>
        <p class="join-line">Leaders scan this code with a phone camera. Or they open the app, tap Join the live session, and type <span class="room-code">${h.code}</span></p>
        <p class="actions"><button class="button quiet" type="button" data-copy-link>Copy the join link</button> <a class="button quiet" href="#/screen/${h.code}" target="_blank" rel="noopener">Open the screen view</a></p>
        <p id="link-status" class="status" role="status"></p>
        <div id="link-fallback"></div>
      </div>
    </aside>`;
  return n === 1 ? box : `<details class="join-fold"><summary>How leaders join room ${h.code}</summary>${box}</details>`;
}

// One slide for the room to read: big, with no inputs and no notes.
function screenArticle(deck, n) {
  const total = deck.slides.length;
  const s = deck.slides[n - 1];
  return `
    <article class="slide" aria-roledescription="slide" aria-label="Slide ${n} of ${total}">
      <p class="eyebrow">${esc(deck.title)}</p>
      <h1>${inline(s.title || deck.title)}</h1>
      <div class="prose slide-body">${s.html}</div>
      ${s.poll.length ? `<div id="room-results">${pollList(s.poll, -1, s.ask)}</div>` : ''}
      ${s.ask ? `
        <section class="ask-answer" id="ask-answer" aria-label="The answer" hidden>
          <p class="ask-right">${esc(answerLine(s))}</p>
          ${s.after ? `<div class="prose slide-body">${s.after}</div>` : ''}
        </section>` : ''}
      ${s.card.length ? `
        <p class="prompt"><span class="prompt-kind">Card</span> Please fill in your take home card on your phone. It stays on your phone.</p>
        <ul>${s.card.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    </article>`;
}

// ---------- following a room: a phone, or the big screen ----------

function follow(main, ctx, code, mode) {
  leaveLive();
  const onScreen = mode === 'screen';
  let voter = null;
  if (!onScreen) {
    const saved = store.get('live') || {};
    voter = saved.code === code && isId(saved.voter) ? saved.voter : newId();
    store.set('live', { code, voter });
  }

  const r = { code, host: null, deck: null, n: 0, total: 0, title: '', heard: 0, ended: false, everOpen: false, tries: 0, tally: '', sent: {}, timerEnd: null, map: '', revealed: false };
  let state = 'connecting';
  let chain = Promise.resolve();
  let known = null;   // the deck list, read once per room: messages arrive often

  const describe = () => {
    if (r.ended) return `Room ${code} has closed.`;
    if (state === 'open') {
      if (!r.deck) return `In room ${code}. Waiting for the facilitator.`;
      if (Date.now() - r.heard > QUIET_AFTER) return `In room ${code}. The facilitator has gone quiet, so the slide stays here.`;
      return [`${onScreen ? 'Showing' : 'Following'} room ${code}. Slide ${r.n} of ${r.total}`, r.title];
    }
    if (state === 'retrying') {
      if (onScreen) return r.tries >= GIVE_UP_AFTER ? 'We cannot reach the live room from this network, and we keep trying.' : 'Connection lost. Trying again; the slide stays here.';
      if (r.everOpen) return 'Connection lost. Trying again; your slide stays here.';
      return r.tries >= GIVE_UP_AFTER ? 'We cannot reach the live room from this network. Go at your own pace below, or try another network.' : `Cannot reach room ${code} yet. Trying again.`;
    }
    return `Connecting to room ${code}`;
  };
  // The slide's title is spoken with the status, for a screen reader, but not shown twice on the screen.
  const refresh = () => {
    const el = main.querySelector('#live-status');
    const said = describe();
    const [text, title] = Array.isArray(said) ? said : [said, ''];
    if (el && el.textContent !== text + (title ? `: ${title}` : '')) {
      el.textContent = text;
      if (title) {
        const extra = document.createElement('span');
        extra.className = 'visually-hidden';
        extra.textContent = `: ${title}`;
        el.append(extra);
      }
    }
    const dot = main.querySelector('.live-dot');
    if (dot) dot.dataset.state = state === 'open' && !r.ended ? 'open' : 'off';
  };

  // A phone says hello, and is counted. The screen only asks where the room is.
  const hello = () => conn.send(onScreen ? { t: 'look' } : { t: 'hi', v: voter });

  const conn = joinRoom({
    code,
    role: 'phone',
    url: relayUrl(),
    onStatus(s, tries) {
      state = s;
      r.tries = tries;
      if (s === 'open') {
        r.everOpen = true;
        hello();
        for (const m of Object.values(r.sent)) conn.send(m);   // answers given here, in case the console missed them
      }
      refresh();
    },
    onMessage(m) { chain = chain.then(() => apply(m)).catch((e) => console.warn(e)); },
  });

  async function apply(m) {
    if (room !== handle || m.t !== 'state' || !isId(m.h)) return;
    if (r.host && m.h !== r.host) return;
    if (m.roll === true && !onScreen) setTimeout(() => { if (room === handle) hello(); }, Math.random() * 2000);
    if (m.end === true) {
      r.host = m.h;
      r.ended = true;
      r.timerEnd = null;
      paintEnded();
      refresh();
      return;
    }
    if (typeof m.deck !== 'string' || !safePath(m.deck)) return;
    known = known || (await loadDecks()).decks.map((d) => d.code);
    if (!known.includes(m.deck)) return;
    const deck = await loadDeck(m.deck);
    if (room !== handle || !Number.isInteger(m.n) || m.n < 1 || m.n > deck.slides.length) return;
    if (r.host && m.h !== r.host) return;
    r.host = m.h;
    r.heard = Date.now();
    r.ended = false;
    const slide = deck.slides[m.n - 1];
    const reveal = slide.ask && m.reveal === true;
    if (r.deck !== m.deck || r.n !== m.n || (r.revealed && !reveal)) {
      r.deck = m.deck;
      r.n = m.n;
      r.total = deck.slides.length;
      r.tally = null;
      r.revealed = false;
      paintSlide(deck, m.n);
    }
    if (reveal && !r.revealed) {
      r.revealed = true;
      r.marking = true;   // the answer is marked with a little motion once, as it is shown
      r.tally = null;     // the results mark the answer from now on
      const box = main.querySelector('#live-slide');
      const line = box ? revealAnswer(box, slide, `${m.deck}/${m.n}`) : '';
      if (!onScreen) say(line);
    }
    const tally = m.show === true && validTally(m.tally, slide.poll.length) ? m.tally : null;
    const twin = tally ? twinOf(deck, m.n) : 0;
    const before = twin && m.before && m.before.n === twin && validTally(m.before.tally, slide.poll.length)
      ? { n: twin, tally: m.before.tally } : null;
    paintResults(slide, tally, before);
    if (onScreen) {
      const left = validLeft(m.timer);
      r.timerEnd = left === null ? null : Date.now() + left;
      paintTimer();
      paintMap(validMap(m.map));
    }
    refresh();
  }

  // The big screen's table map, in place of the slide while it shows, with names only if this device holds them; phones never show it.
  function paintMap(map) {
    const el = main.querySelector('#screen-map');
    const sig = map ? JSON.stringify(map) : '';
    if (!el || sig === r.map) return;
    r.map = sig;
    el.innerHTML = map ? `<h2 id="map-title">Who helps at your table?</h2>${mapHtml(map, namesFor(map))}` : '';
    el.hidden = !map;
    main.querySelector('#live-slide').hidden = Boolean(map);
  }

  // The big screen's countdown; phones never show it.
  function paintTimer() {
    const el = main.querySelector('#screen-timer');
    if (!el) return;
    if (r.timerEnd === null) { if (!el.hidden) { el.hidden = true; el.innerHTML = ''; } return; }
    const html = timerFace(r.timerEnd - Date.now(), 'left for this task');
    if (el.innerHTML !== html) el.innerHTML = html;
    el.hidden = false;
  }

  // If the reader was in the slide when it changed, take them to the new title, so a screen reader keeps its place.
  function paintSlide(deck, n) {
    const box = main.querySelector('#live-slide');
    if (!box) return;
    const active = document.activeElement;
    const inside = active && active !== document.body && box.contains(active);
    box.innerHTML = onScreen ? screenArticle(deck, n) : slideArticle(deck, n, { live: true });
    const h1 = box.querySelector('h1');
    h1.tabIndex = -1;
    r.title = h1.textContent.trim();
    if (onScreen) main.querySelector('.screen-join')?.classList.remove('big');
    else {
      wireSlides(box, ctx);   // keeps the answer and the card on this phone
      for (const input of box.querySelectorAll('[data-poll]')) {
        input.addEventListener('change', () => {
          const vote = { t: 'vote', v: voter, deck: deck.code, n, c: Number(input.value) };
          r.sent[`${deck.code}/${n}`] = vote;
          conn.send(vote);
        });
      }
      const own = main.querySelector('#own-pace');
      if (own) own.href = `#/slides/${deck.code}/${n}`;
    }
    setTitle(main);
    if (inside) h1.focus();
    window.scrollTo(0, 0);
  }

  function paintResults(slide, tally, before) {
    const box = main.querySelector('#room-results');
    const sig = JSON.stringify([tally, before, r.revealed]);
    if (!box || sig === r.tally) return;
    const first = tally && !box.querySelector('.results');   // bars grow only as they first appear, not with each new vote
    r.tally = sig;
    const polls = store.get('polls', {}) || {};
    const mine = onScreen ? null : { now: polls[`${r.deck}/${r.n}`], then: before ? polls[`${r.deck}/${before.n}`] : undefined };
    const answer = r.revealed ? slide.answer : -1;
    box.innerHTML = tally ? resultsHtml(slide.poll, tally, { mine, before, answer, grow: first })
      : (onScreen ? pollList(slide.poll, answer, slide.ask) : '');
    if (r.marking) { box.querySelector('.is-answer')?.classList.add('arrive'); r.marking = false; }
    if (first && !onScreen) say('The facilitator is showing how the room answered, below your answer.');
  }

  // A phone with a screen reader hears results and answers arrive, without losing its place (audit 28, F39).
  function say(text) {
    const el = main.querySelector('#live-said');
    if (!el || !text) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = text; }, 50);
  }

  function paintEnded() {
    const box = main.querySelector('#live-slide');
    if (!box) return;
    const active = document.activeElement;
    const inside = active && active !== document.body && box.contains(active);
    box.innerHTML = onScreen ? `
      <p class="eyebrow">Room ${code}</p>
      <h1 tabindex="-1">The live session has ended</h1>
      <p class="lede">Thank you, everyone, for your time and your answers today.</p>` : `
      <p class="eyebrow">Room ${code}</p>
      <h1 tabindex="-1">The live session has ended</h1>
      <p>Thank you for your time today. Your poll answers and your card are kept on this phone.</p>
      <p class="actions"><a class="button" href="#/journal/log">Take two minutes for a learning log</a> <a class="button quiet" href="#/today">Back to today</a></p>`;
    main.querySelector('.screen-join')?.remove();
    main.querySelector('#screen-map')?.remove();
    box.hidden = false;
    setTitle(main);
    if (inside) box.querySelector('h1').focus();
  }

  const helloTimer = onScreen ? null : setInterval(() => { if (conn.ready) hello(); }, HELLO_EVERY);
  const tick = setInterval(refresh, 5000);
  const timerTick = onScreen ? setInterval(paintTimer, 250) : null;
  const handle = {
    code,
    role: mode,
    stop() { clearInterval(helloTimer); clearInterval(tick); clearInterval(timerTick); conn.close(); },
  };
  room = handle;
}

// ---------- the facilitator ----------

export async function host(rest) {
  const h = store.get('host');
  if (!rest) return hostStart(h);
  const code = normCode(rest);
  const { decks } = await loadDecks();
  const usable = h && h.code === code && decks.some((d) => d.code === h.deck) && isId(h.id);
  if (!code || !usable) {
    return `
      <h1>That room is not open here</h1>
      <p>A room belongs to the device that opened it. Open a new room, or go back to the device you used.</p>
      <p class="actions"><a class="button" href="#/host">Open a live room</a></p>`;
  }
  return hostConsole(h);
}

async function hostStart(h) {
  const open = h && normCode(h.code) === h.code;
  if (open) {
    return `
      <p class="eyebrow">For facilitators</p>
      <h1>Room ${h.code} is open</h1>
      <p>Go back to it, or close it to open a new one. Closing tells every phone the session has ended and clears the answers from this device, so please copy the results first if you would like to keep them.</p>
      <p class="actions"><a class="button" href="#/host/${h.code}">Go back to room ${h.code}</a> <button class="button quiet" type="button" data-copy-results>Copy the results</button> <button class="button quiet danger" type="button" data-close>Close room ${h.code}</button></p>
      <p id="copy-status" class="status" role="status"></p>
      <div id="copy-fallback"></div>
      ${howHost()}
      ${reviewLink()}`;
  }
  const { decks } = await loadDecks();
  return `
    <p class="eyebrow">For facilitators</p>
    <h1>Open a live room</h1>
    <p>Pick the slides, and we will make a room code. Leaders scan it or type it into their phones, and their phones follow your slides from there.</p>
    <form id="host-form" novalidate>
      <fieldset>
        <legend class="field-label">Slides</legend>
        ${decks.map((d, i) => `
          <label class="choice">
            <input type="radio" name="deck" value="${esc(d.code)}"${i === 0 ? ' checked' : ''}>
            <span><span class="choice-name">${esc(d.title)}</span>${d.meta ? `<span class="choice-meta">${esc(d.meta)}</span>` : ''}</span>
          </label>`).join('')}
      </fieldset>
      <p id="host-error" class="error" role="alert"></p>
      <button class="button" type="submit">Open a room</button>
    </form>
    ${rehearse()}
    ${howHost()}
    ${reviewLink()}`;
}

// The run sheet for whoever runs the day (v0.31), open at the session in hand (v0.38), the review list for whoever reviews the drafts (v0.22, audit 21, F20),
// and a way to start afresh to try the course again (v0.28).
const reviewLink = () => '<p class="aside"><a href="#/read/runsheet">How does each session run?</a> The run sheet opens at today\'s session, or the next one, with its times and which slides go when. <a href="#/review">Which pages of the course still need your review?</a> To try the course again as a new leader would, <a href="#/reset">start afresh on this phone</a>.</p>';

function rehearse() {
  return `
    <section class="card" aria-labelledby="rehearse-h">
      <h2 id="rehearse-h">Have we tried the venue's wifi?</h2>
      <p>The day before, please open a room on the venue's wifi, join it from your phone, and answer a poll. Some school networks block the relay, and it is far better to find out then than in front of the room.</p>
      <p>Weeks before, on any network, we can check the relay in a few seconds, without opening a room. It tests the network this device is on, so at the venue, please run it from a phone on the leaders' wifi too; the console opens on a phone.</p>
      <p class="actions"><button class="button quiet" type="button" data-relay-check>Check the relay from here</button></p>
      <p class="status" id="relay-said" role="status"></p>
      <p>If the room cannot connect on the day, we carry on regardless. Present from the console, and leaders tap Go at my own pace to follow the slides on their phones.</p>
      <p>Please keep a PowerPoint copy of the day's slides on this laptop as well, from <a href="#/slides">Session slides</a>, so the big screen still has them if the venue's network lets nothing through.</p>
    </section>`;
}

// Check the relay from here (v0.94, audit 93, F90): one word sent to itself, and how long it took to come back.
function wireRelayCheck(main) {
  const b = main.querySelector('[data-relay-check]');
  const said = main.querySelector('#relay-said');
  if (!b || !said) return;
  let busy = false;
  b.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    said.textContent = 'Checking, for up to ten seconds.';
    const r = await checkRelay({ url: relayUrl() });
    busy = false;
    said.textContent = r.ok
      ? `The relay answered in ${(r.ms / 1000).toFixed(1)} seconds, so the live room can work on this network.`
      : 'Nothing came back, so this network may block the relay. Please try another network, or plan to present from the console, with leaders at their own pace.';
  });
}

function howHost() {
  return `
    <details class="how">
      <summary>How live rooms work</summary>
      <p>Your console sends the slide number and the poll counts through a public relay. Phones send only the answer they pick, under a random number; no names travel, and nothing anyone types.</p>
      <p>Since the relay is public, anyone watching it could see our code and add answers of their own. If a poll ever shows far more answers than phones in the room, please close the room and open another, with a new code.</p>
      <p>The room lives on this device, with its code, where you are, and the answers. Close the room at the end to clear them, after you copy the results.</p>
      <p>For the projector, open the screen view on the computer that drives it. It shows each slide in big type, the join code, and the results when you share them, and never your notes.</p>
      <p>Here, your notes sit under each slide's title, with the next slide's title and the timer below them. How leaders join shows in full on each deck's first slide, then folds to one line, and Next brings each new slide to the top. What to open or set up ahead, such as a source to read once, folds under the notes as Before you present, and the run sheet lists it before each session.</p>
      <p>On a poll, Show results stays in the bar at the foot of the screen, beside the count of answers, wherever you scroll. On an Ask first slide, Show the answer sits under the answer.</p>
    </details>`;
}

const resultsTitle = (h) => (h.show ? 'Results, shown to the room' : 'Results, for your eyes only');

// The earlier answers to the same question, if anyone gave one.
function beforeFor(h, deck, n) {
  const twin = twinOf(deck, n);
  if (!twin) return null;
  const tally = countVotes((h.votes || {})[`${deck.code}/${twin}`], deck.slides[n - 1].poll.length);
  return sum(tally) ? { n: twin, tally } : null;
}

// The console's timer: a start button on a slide with a Time line, and the countdown while one runs, on any slide.
function timerBox(h, s) {
  if (h.timer && !Number.isFinite(h.timer.end)) h.timer = null;
  if (!h.timer && !s.time) return '';
  if (!h.timer) {
    return `
    <section class="timer-box" aria-label="Task timer">
      <p>This slide's task takes ${plural(s.time, 'minute', 'minutes')}. Where the run sheet gives it less, such as in a coffee chat, change the minutes first.</p>
      <p class="timer-set"><label for="timer-mins">Minutes</label> <input id="timer-mins" type="number" inputmode="numeric" min="1" max="${TIMER_MOST / 60000}" value="${s.time}" data-timer-mins></p>
      <p><button class="button" type="button" data-timer-start>Start the ${s.time} minute timer</button></p>
      <p class="timer-say">Phones do not show the timer, so please say the time aloud as it starts, and again with a minute to go.</p>
    </section>`;
  }
  return `
    <section class="timer-box running" aria-label="Task timer">
      <p class="timer-face" role="timer" data-timer-face>${timerFace(h.timer.end - Date.now())}</p>
      <p class="actions"><button class="button quiet" type="button" data-timer-add>Add a minute</button> <button class="button quiet" type="button" data-timer-stop>Stop the timer</button></p>
      <p id="timer-said" class="visually-hidden" role="status"></p>
    </section>`;
}

let mapOpen = false;   // keep the table map's settings open while the console repaints

function mapSetup(h) {
  const map = savedMap();
  return `
    <details class="how map-setup" id="map-setup"${mapOpen ? ' open' : ''}>
      <summary>Table map and helpers</summary>
      <p>Tell us how many tables the room has and who helps, and the screen view shows which tables each helper looks after. Tables are shared out in order. The names stay on this laptop; the room's phones and the relay only ever see table and helper numbers.</p>
      <p>Each helper can read what the slides ask of them on their own phone, before the session. It sits under Session slides, as what the slides ask of table helpers.</p>
      <form id="map-form" novalidate>
        <label class="field-label" for="map-tables">Tables, from 1 to ${MOST_TABLES}</label>
        <input id="map-tables" name="tables" type="number" inputmode="numeric" min="1" max="${MOST_TABLES}" value="${map.tables}">
        <label class="field-label" for="map-helpers">Helpers' first names, one on each line (up to ${MOST_HELPERS})</label>
        <textarea id="map-helpers" name="helpers" rows="4">${esc(map.helpers.join('\n'))}</textarea>
        <p id="map-error" class="error" role="alert"></p>
        <p class="actions"><button class="button quiet" type="submit">Save the table map</button>${map.helpers.length ? ' <button class="button quiet" type="button" data-map-clear>Clear the names</button>' : ''}</p>
      </form>
      <p id="map-status" class="status" role="status"></p>
      <div class="map-preview">${mapHtml(relayMap(map), (i) => map.helpers[i])}</div>
    </details>`;
}

async function hostConsole(h) {
  const deck = await loadDeck(h.deck);
  const total = deck.slides.length;
  h.n = Math.min(Math.max(Number.isInteger(h.n) ? h.n : 1, 1), total);
  const n = h.n;
  const { decks } = await loadDecks();
  const at = decks.findIndex((d) => d.code === h.deck);
  const { next: following, build } = n === total && at >= 0 ? carryOn(decks, h.deck) : {};
  const s = deck.slides[n - 1];
  const tally = s.poll.length ? countVotes((h.votes || {})[`${deck.code}/${n}`], s.poll.length) : null;
  return `
    <p class="eyebrow">Facilitator console, room ${h.code}</p>
    ${joinBox(h, n)}
    <p class="live-bar"><span class="live-dot" aria-hidden="true"></span><span id="host-status" role="status">Connecting</span></p>
    <article class="slide host-slide" aria-roledescription="slide" aria-label="Slide ${n} of ${total}">
      <h1 tabindex="-1">${inline(s.title || deck.title)}</h1>
      ${s.notes || s.before ? `<section class="card notes" aria-labelledby="notes-h"><h2 id="notes-h">Your notes</h2><div class="prose">${renderMd(s.notes, 'sessions').html}</div>${s.before ? `
        <details class="how before-fold"><summary>Before you present</summary><div class="prose">${renderMd(s.before, 'sessions').html}</div></details>` : ''}</section>` : ''}
      ${n < total ? `<p class="next-up">Next slide: ${esc(plainTitle(deck.slides[n].title || deck.title))}</p>` : ''}
      ${timerBox(h, s)}
      <div class="prose slide-body">${s.html}</div>
      ${tally ? `
        <div id="host-results">${resultsHtml(s.poll, tally, { title: resultsTitle(h), before: beforeFor(h, deck, n), answer: s.ask ? s.answer : -1, grow: h.show })}</div>
        <p id="host-warn" class="status" role="status"></p>` : ''}
      ${s.ask ? `
        <section class="card ask-host" aria-labelledby="ask-h">
          <h2 id="ask-h">${h.reveal ? 'The answer, showing to the room' : 'The answer, for your eyes only'}</h2>
          <p class="ask-right">${esc(answerLine(s))}</p>
          <p><button class="button${h.reveal ? ' quiet' : ''}" type="button" data-reveal>${h.reveal ? 'Hide the answer from the room' : 'Show the answer to the room'}</button></p>
          ${s.after ? `<div class="prose">${s.after}</div>` : ''}
        </section>` : ''}
      ${s.card.length ? `<p>Leaders fill in a take home card on their phones. It stays on their phones.</p><ul>${s.card.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
    </article>
    <div class="host-bar">${tally ? `
      <p class="poll-bar"><span class="poll-count" data-answers>${plural(sum(tally), 'answer', 'answers')}</span>
        <button class="button${h.show ? ' quiet' : ''}" type="button" data-show>${h.show ? 'Hide results from the room' : 'Show results to the room'}</button></p>` : ''}
      <nav class="slide-nav" aria-label="Slides">
        <button class="button quiet" type="button" data-go="-1"${n === 1 ? ' disabled' : ''}>Back</button>
        <span class="slide-count">${n} of ${total}</span>
        <button class="button" type="button" data-go="1"${n === total ? ' disabled' : ''}>Next</button>
      </nav>
    </div>
    <details class="how slide-jump">
      <summary>Go to another slide</summary>
      <p>The run sheet skips some slides, such as build time slides 1 to 3 in a coffee chat. Phones and the screen follow.</p>
      <ul class="jump-list">${deck.slides.map((x, i) => `
        <li><button class="button quiet" type="button" data-goto="${i + 1}"${i + 1 === n ? ' aria-current="step" disabled' : ''}>${i + 1}. ${esc(plainTitle(x.title || deck.title))}${i + 1 === n ? ' (showing now)' : ''}</button></li>`).join('')}
      </ul>
    </details>
    ${following || build ? `<p class="next-deck">${following ? `<button class="button" type="button" data-next-deck="${esc(following.code)}">Carry on with the next slides: ${esc(plainTitle(following.title))}</button>` : ''}${build ? ` <button class="button${following ? ' quiet' : ''}" type="button" data-next-deck="${esc(build.code)}">${following ? 'Or go to the build time slides' : 'Carry on with the build time slides'}</button>` : ''}</p>
    <p class="hint">Same room and code; phones and the screen follow you.</p>` : ''}
    <p class="actions"><button class="button quiet" type="button" data-copy-results>Copy the results</button> <button class="button quiet" type="button" data-map-show>${h.mapShown ? 'Hide the table map' : 'Show the table map on the screen'}</button> <a class="button quiet" href="#/live/${h.code}" target="_blank" rel="noopener">See what phones see</a> <button class="button quiet danger" type="button" data-close>Close the room</button></p>
    <p id="copy-status" class="status" role="status"></p>
    <div id="copy-fallback"></div>
    ${mapSetup(h)}
    ${howHost()}`;
}

// Every poll in every deck the room used, as plain text, to paste into our session notes before the room closes.
async function resultsText(h) {
  const { decks } = await loadDecks();
  const used = new Set(Object.keys(h.votes || {}).map((k) => k.split('/')[0]).concat(h.deck));
  const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const lines = [];
  for (const d of decks.filter((x) => used.has(x.code))) {
    const deck = await loadDeck(d.code);
    lines.push(plainTitle(deck.title));
    if (lines.length === 1) lines.push(`Room ${h.code}, ${day}`);
    lines.push('');
    deck.slides.forEach((s, i) => {
      if (!s.poll.length) return;
      const tally = countVotes((h.votes || {})[`${deck.code}/${i + 1}`], s.poll.length);
      const total = sum(tally);
      lines.push(`Slide ${i + 1}. ${plainTitle(s.title)}`);
      s.poll.forEach((opt, j) => lines.push(`${opt}: ${tally[j]} (${share(tally[j], total)}%)${j === s.answer ? ', the answer' : ''}`));
      lines.push(plural(total, 'answer', 'answers'), '');
    });
  }
  return lines.join('\n').trim() + '\n';
}

function wireCopy(main) {
  main.querySelector('[data-copy-results]')?.addEventListener('click', async () => {
    const h = store.get('host');
    if (!h) return;
    await copyText(await resultsText(h), main.querySelector('#copy-status'), main.querySelector('#copy-fallback'),
      'Copied. Please paste the results wherever you keep your session notes.');
  });
  main.querySelector('[data-copy-link]')?.addEventListener('click', () => {
    const h = store.get('host');
    if (!h) return;
    copyText(joinUrl(h.code), main.querySelector('#link-status'), main.querySelector('#link-fallback'),
      'Copied. Paste the link into your chat, or anywhere leaders will see it.');
  });
}

async function startRoom(main) {
  const form = main.querySelector('#host-form');
  const picked = form.querySelector('input[name=deck]:checked');
  const { decks } = await loadDecks();
  if (!picked || !decks.some((d) => d.code === picked.value)) {
    main.querySelector('#host-error').textContent = 'Pick the slides first.';
    return;
  }
  const h = { code: newCode(), id: newId(), deck: picked.value, n: 1, show: false, votes: {} };
  store.set('host', h);
  location.hash = `#/host/${h.code}`;
}

// Tell every phone the room has closed, then forget it on this device.
async function closeRoom() {
  const h = store.get('host');
  if (!h) { location.hash = '#/host'; return; }
  if (!window.confirm(`Close room ${h.code}? Phones stop following, and the answers are cleared from this device. If you would like to keep the results, please copy them first.`)) return;
  const end = { t: 'state', h: h.id, end: true };
  if (room && room.role === 'host' && room.code === h.code) room.end(end);
  else {
    const conn = joinRoom({ code: h.code, role: 'host', url: relayUrl(), onStatus(s) { if (s === 'open') conn.send(end); } });
    setTimeout(() => conn.close(), 1500);
  }
  store.remove('host');
  leaveLive();
  if (location.hash === '#/host') ctxRerender(); else location.hash = '#/host';
}
let ctxRerender = () => {};

async function runHost(main, ctx, h) {
  leaveLive();
  let deck = await loadDeck(h.deck);   // changes when the facilitator carries on with the next slides
  if (!location.hash.startsWith(`#/host/${h.code}`)) return;
  h.votes = h.votes && typeof h.votes === 'object' ? h.votes : {};
  const seen = new Map();   // random phone ids and when each last said hello; kept in memory only
  let openSince = 0;
  let state = 'connecting';
  let tries = 0;
  let pending = null;
  let stopped = false;

  const save = () => { if (!stopped) store.set('host', h); };
  const present = () => {
    const now = Date.now();
    let n = 0;
    for (const [v, t] of seen) { if (now - t < PRESENT_FOR) n++; else seen.delete(v); }
    return n;
  };
  const refresh = () => {
    const el = main.querySelector('#host-status');
    if (!el) return;
    const phones = plural(present(), 'phone', 'phones');
    const text = state === 'open' ? `Connected. ${phones} in the room.`
      : state !== 'retrying' ? 'Connecting'
        : tries >= GIVE_UP_AFTER ? 'We cannot reach the live room from this network, and we keep trying. Meanwhile, please carry on from this console, and ask leaders to tap Go at my own pace on their phones.'
          : 'Reconnecting. Phones keep the current slide meanwhile.';
    if (el.textContent !== text) el.textContent = text;
    const dot = main.querySelector('.live-dot');
    if (dot) dot.dataset.state = state === 'open' ? 'open' : 'off';
    // The relay is public (decision 14), so a stranger who reads our code could add answers. Phones say hello every
    // 25 seconds and answers do not count as one, so answers far past the phones in the room are a sign (v0.99, audit 98, F92).
    const warn = main.querySelector('#host-warn');
    if (warn) {
      const s = deck.slides[h.n - 1];
      const answers = s && s.poll.length ? Object.keys(h.votes[`${deck.code}/${h.n}`] || {}).length : 0;
      const phonesNow = present();
      const odd = state === 'open' && Date.now() - openSince > SETTLE && answers > phonesNow * 1.1 + 3;
      const said = odd ? `${plural(answers, 'answer', 'answers')} on this poll, from ${plural(phonesNow, 'phone', 'phones')} in the room. If that looks wrong, someone outside may have our code, so please close this room and open another, with a new code.` : '';
      if (warn.textContent !== said) warn.textContent = said;
    }
  };

  const stateMsg = () => {
    const s = deck.slides[h.n - 1];
    const tally = s.poll.length && h.show ? countVotes(h.votes[`${deck.code}/${h.n}`], s.poll.length) : null;
    const before = tally ? beforeFor(h, deck, h.n) : null;
    const timer = h.timer ? { timer: { left: Math.round(h.timer.end - Date.now()) } } : {};
    const map = h.mapShown ? { map: relayMap(savedMap()) } : {};
    const reveal = s.ask && h.reveal ? { reveal: true } : {};
    return { t: 'state', h: h.id, deck: deck.code, n: h.n, show: !!tally, tally, ...(before ? { before } : {}), ...reveal, ...timer, ...map };
  };
  const sendState = (extra) => { clearTimeout(pending); pending = null; if (conn.ready) conn.send({ ...stateMsg(), ...extra }); };
  const soon = () => { if (!pending) pending = setTimeout(() => sendState(), 300); };

  const conn = joinRoom({
    code: h.code,
    role: 'host',
    url: relayUrl(),
    onStatus(s, n) { state = s; tries = n; if (s === 'open') { openSince = Date.now(); sendState({ roll: true }); } refresh(); },   // roll call: phones say hello again
    onMessage: hear,
  });

  function hear(m) {
    if (stopped) return;
    if (m.t === 'look') { soon(); return; }   // the big screen asks where we are; it is not counted as a phone
    if (!isId(m.v)) return;
    if (m.t === 'hi') { seen.set(m.v, Date.now()); soon(); refresh(); return; }   // a phone arrived or is still here: tell it where we are
    if (m.t !== 'vote' || m.deck !== deck.code || !Number.isInteger(m.n)) return;
    const s = deck.slides[m.n - 1];
    if (!s || !s.poll.length || !Number.isInteger(m.c) || m.c < 0 || m.c >= s.poll.length) return;
    const key = `${deck.code}/${m.n}`;
    const votes = (h.votes[key] = h.votes[key] || {});
    if (votes[m.v] === m.c) return;
    if (!(m.v in votes) && Object.keys(votes).length >= MAX_VOTERS) return;
    votes[m.v] = m.c;
    save();
    const cur = deck.slides[h.n - 1];
    if (m.n === h.n || m.n === twinOf(deck, h.n)) {
      const box = main.querySelector('#host-results');
      const tally = countVotes(h.votes[`${deck.code}/${h.n}`], cur.poll.length);
      if (box) box.innerHTML = resultsHtml(cur.poll, tally, { title: resultsTitle(h), before: beforeFor(h, deck, h.n), answer: cur.ask ? cur.answer : -1 });
      const count = main.querySelector('[data-answers]');   // the bar's count, beside Show results (v0.132)
      if (count) count.textContent = plural(sum(tally), 'answer', 'answers');
      if (h.show) soon();
    }
    refresh();
  }

  async function paint(focus) {
    main.innerHTML = await hostConsole(h);
    bind();
    refresh();
    setTitle(main);
    const el = focus && main.querySelector(focus);
    if (el && !el.disabled) el.focus();
    else main.querySelector('h1')?.focus();
  }

  // Back and Next move by one; Go to another slide (v0.100) jumps straight to a slide, as the run sheet asks.
  function go(step, to) {
    const n = Math.min(Math.max(to || h.n + step, 1), deck.slides.length);
    if (n === h.n) return;
    h.n = n;
    h.show = false;
    h.reveal = false;
    if (h.timer && Date.now() >= h.timer.end) h.timer = null;   // a finished timer goes when we move on; a running one carries on
    save();
    sendState();
    // The new slide's title comes to the top, with its notes under it; focus stays on Back or Next (v0.129, F115).
    paint(`[data-go="${step}"]`).then(() => main.querySelector('.host-slide h1')?.scrollIntoView({ block: 'start' }));
  }

  function bind() {
    for (const b of main.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(Number(b.dataset.go)));
    for (const b of main.querySelectorAll('[data-goto]')) b.addEventListener('click', () => go(0, Number(b.dataset.goto)));
    main.querySelector('[data-show]')?.addEventListener('click', () => {
      h.show = !h.show;
      save();
      sendState();
      paint('[data-show]');
    });
    main.querySelector('[data-reveal]')?.addEventListener('click', () => {
      h.reveal = !h.reveal;
      save();
      sendState();
      paint('[data-reveal]');
    });
    main.querySelector('[data-close]')?.addEventListener('click', closeRoom);
    // The minutes start at the slide's time, and can change before the timer starts (v0.102): a coffee chat runs
    // build block one for 30 minutes of its 45.
    const mins = main.querySelector('[data-timer-mins]');
    const minutesSet = () => {
      const s = deck.slides[h.n - 1];
      const m = Math.round(Number(mins?.value));
      return Number.isFinite(m) && m >= 1 ? Math.min(m, TIMER_MOST / 60000) : s.time;
    };
    mins?.addEventListener('input', () => {
      const b = main.querySelector('[data-timer-start]');
      if (b) b.textContent = `Start the ${minutesSet()} minute timer`;
    });
    main.querySelector('[data-timer-start]')?.addEventListener('click', () => {
      const s = deck.slides[h.n - 1];
      if (!s.time) return;
      const m = minutesSet();
      h.timer = { end: Date.now() + m * 60000 };
      timed('[data-timer-stop]', `Timer started: ${plural(m, 'minute', 'minutes')}.`);
    });
    main.querySelector('[data-timer-add]')?.addEventListener('click', () => {
      if (!h.timer) return;
      h.timer = { end: Math.min(Math.max(h.timer.end, Date.now()) + 60000, Date.now() + TIMER_MOST) };
      timed('[data-timer-add]', 'A minute added.');
    });
    main.querySelector('[data-timer-stop]')?.addEventListener('click', () => {
      h.timer = null;
      timed('[data-timer-start]', '');
    });
    main.querySelectorAll('[data-next-deck]').forEach((b) => b.addEventListener('click', async (e) => {
      const code = e.currentTarget.dataset.nextDeck;
      const { decks } = await loadDecks();
      if (!decks.some((d) => d.code === code)) return;
      deck = await loadDeck(code);
      h.deck = code;
      h.n = 1;
      h.show = false;
      h.reveal = false;
      if (h.timer && Date.now() >= h.timer.end) h.timer = null;
      save();
      sendState();
      paint();
    }));
    main.querySelector('[data-map-show]')?.addEventListener('click', () => {
      h.mapShown = !h.mapShown;
      save();
      sendState();
      paint('[data-map-show]');
    });
    const setup = main.querySelector('#map-setup');
    setup?.addEventListener('toggle', () => { mapOpen = setup.open; });
    main.querySelector('#map-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const tables = Number(form.elements.tables.value);
      if (!Number.isInteger(tables) || tables < 1 || tables > MOST_TABLES) {
        main.querySelector('#map-error').textContent = `Please give a number of tables from 1 to ${MOST_TABLES}.`;
        form.elements.tables.focus();
        return;
      }
      const names = form.elements.helpers.value.split('\n').map((x) => x.trim()).filter(Boolean);
      if (names.length > MOST_HELPERS) {
        main.querySelector('#map-error').textContent = `Please keep to ${MOST_HELPERS} helpers or fewer.`;
        form.elements.helpers.focus();
        return;
      }
      saveMap({ tables, helpers: names });
      mapSaved('Table map saved.');
    });
    main.querySelector('[data-map-clear]')?.addEventListener('click', () => {
      saveMap({ tables: savedMap().tables, helpers: [] });
      mapSaved('Names cleared from this laptop.');
    });
    wireCopy(main);
  }

  async function mapSaved(said) {
    mapOpen = true;
    if (h.mapShown) sendState();
    await paint('#map-form button[type=submit]');
    const el = main.querySelector('#map-status');
    if (el) el.textContent = said;
  }

  async function timed(focus, said) {
    save();
    sendState();
    await paint(focus);
    const el = main.querySelector('#timer-said');
    if (el && said) el.textContent = said;
  }

  // The console's countdown, and one word to a screen reader when time is up.
  const timerTick = setInterval(() => {
    const face = main.querySelector('[data-timer-face]');
    if (!face || !h.timer) return;
    const left = h.timer.end - Date.now();
    const html = timerFace(left);
    if (face.innerHTML !== html) face.innerHTML = html;
    if (left <= 0 && !h.timer.up) {
      h.timer.up = true;   // once per timer, however often the console repaints
      const el = main.querySelector('#timer-said');
      if (el) el.textContent = 'Time is up.';
      sendState();
    }
  }, 250);

  // Arrow keys move the room, unless the facilitator is typing.
  const onKey = (e) => {
    if (!location.hash.startsWith('#/host/') || e.target.closest('input, textarea, select')) return;
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (step) { e.preventDefault(); go(step); }
  };
  document.addEventListener('keydown', onKey);

  const beat = setInterval(() => sendState(), HEARTBEAT);
  const tick = setInterval(refresh, 10000);
  bind();
  refresh();

  room = {
    code: h.code,
    role: 'host',
    end(msg) { if (conn.ready) conn.send(msg); stopped = true; },
    stop() {
      stopped = true;
      clearTimeout(pending);
      clearInterval(beat);
      clearInterval(tick);
      clearInterval(timerTick);
      document.removeEventListener('keydown', onKey);
      conn.close();
    },
  };
}

// ---------- after a live screen renders ----------

export async function wireLive(main, ctx, name, rest) {
  leaveLive();
  ctxRerender = () => ctx.rerender();
  if (name === 'host') {
    main.querySelector('#host-form')?.addEventListener('submit', (e) => { e.preventDefault(); startRoom(main); });
    wireRelayCheck(main);
    const h = store.get('host');
    const code = normCode(rest);
    if (code && h && h.code === code && main.querySelector('[data-go]')) await runHost(main, ctx, h);
    else {
      main.querySelector('[data-close]')?.addEventListener('click', closeRoom);
      wireCopy(main);
    }
    return;
  }
  const form = main.querySelector('#join-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = normCode(form.elements.code.value);
      if (!code) {
        main.querySelector('#join-error').textContent = name === 'screen' ? 'Type the four letters and numbers on your console.' : 'Type the four letters and numbers on the screen.';
        form.elements.code.focus();
        return;
      }
      location.hash = `#/${name}/${code}`;
    });
    return;
  }
  const code = normCode(rest);
  if (code) follow(main, ctx, code, name === 'screen' ? 'screen' : 'phone');
}
