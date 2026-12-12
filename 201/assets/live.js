// Live sessions: phones follow the facilitator's slides, answer polls, and see the room's results.
// Screens: #/live (type a room code), #/live/<code> (follow a room),
//          #/host (open a room), #/host/<code> (the facilitator console).
//
// Messages go through assets/sync.js and are anonymous: a slide position, a poll choice under a random id, counts.
// A phone never shows text that came over the relay. It shows our own slides, picked by deck and number,
// and numbers. A phone follows only the console it heard first, so a stray sender cannot take over the room.

import { store } from './store.js';
import { esc, inline, render as renderMd, safePath } from './md.js';
import { loadDecks, loadDeck, slideArticle, wireSlides } from './slides.js';
import { joinRoom, RELAY, newCode, newId, isId, normCode } from './sync.js';

const HEARTBEAT = 15000;    // the console repeats where it is, so a late phone catches up
const HELLO_EVERY = 25000;  // each phone says it is still here
const PRESENT_FOR = 70000;  // a phone counts as in the room this long after it was last heard
const QUIET_AFTER = 40000;  // a phone that has not heard the console this long says so
const MAX_VOTERS = 500;     // per poll: a guard against a flood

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

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const validTally = (t, len) => Array.isArray(t) && t.length === len && t.every((x) => Number.isInteger(x) && x >= 0 && x <= 100000);

function countVotes(votes, len) {
  const tally = Array(len).fill(0);
  for (const c of Object.values(votes || {})) if (Number.isInteger(c) && c >= 0 && c < len) tally[c]++;
  return tally;
}

function resultsHtml(options, tally, { mine = null, title = 'How the room answered' } = {}) {
  const total = tally.reduce((a, b) => a + b, 0);
  const rows = options.map((opt, i) => {
    const pct = total ? Math.round((tally[i] / total) * 100) : 0;
    return `
      <li>
        <span class="result-name">${esc(opt)}${mine === i ? ' <span class="pill">Yours</span>' : ''}</span>
        <span class="result-count">${tally[i]}, ${pct}%</span>
        <span class="result-bar" aria-hidden="true"><span style="width: ${pct}%"></span></span>
      </li>`;
  }).join('');
  return `
    <section class="results">
      <h2>${esc(title)}</h2>
      <ul class="result-list">${rows}</ul>
      <p class="result-total">${plural(total, 'answer', 'answers')}</p>
    </section>`;
}

const setTitle = (main) => {
  const h = main.querySelector('h1');
  if (h) document.title = `${h.textContent.trim()}: AI and Leadership 201`;
};

// ---------- a leader's phone ----------

export async function live(rest) {
  if (!rest) return joinPage();
  const code = normCode(rest);
  if (!code) return joinPage('That code is not right. It has four letters and numbers.');
  return `
    <p class="live-bar"><span class="live-dot" aria-hidden="true"></span><span id="live-status" role="status">Connecting to room ${code}</span></p>
    <div id="live-slide">
      <p class="eyebrow">Room ${code}</p>
      <h1>Waiting for the facilitator</h1>
      <p>Keep this page open, and your phone will move to each slide with the facilitator.</p>
    </div>
    <p class="actions"><a class="button quiet" id="own-pace" href="#/slides">Go at my own pace</a> <a class="button quiet" href="#/live">Change the room</a></p>
    ${howLive()}`;
}

function joinPage(error = '') {
  return `
    <h1>Join the live session</h1>
    <p>Type in the room code from the screen. Your phone will then follow the facilitator's slides, and you can answer polls with the rest of the room.</p>
    <form id="join-form" novalidate>
      <label class="field-label" for="room-code">Room code</label>
      <input id="room-code" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="8" aria-describedby="join-help join-error">
      <p id="join-help" class="help">Four letters and numbers, shown on the screen at the front.</p>
      <p id="join-error" class="error" role="alert">${esc(error)}</p>
      <button class="button" type="submit">Join</button>
    </form>
    <p>No code? <a href="#/slides">Follow the slides at your own pace</a>.</p>
    ${howLive()}
    <p class="aside"><a href="#/host">Running the session? Open a live room</a></p>`;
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

function follow(main, ctx, code) {
  leaveLive();
  const saved = store.get('live') || {};
  const voter = saved.code === code && isId(saved.voter) ? saved.voter : newId();
  store.set('live', { code, voter });

  const r = { code, role: 'phone', host: null, deck: null, n: 0, total: 0, heard: 0, ended: false, everOpen: false, tries: 0, tally: '', sent: {} };
  let state = 'connecting';
  let chain = Promise.resolve();
  let known = null;   // the deck list, read once per room: messages arrive often

  const describe = () => {
    if (r.ended) return `Room ${code} has closed.`;
    if (state === 'open') {
      if (!r.deck) return `In room ${code}. Waiting for the facilitator.`;
      if (Date.now() - r.heard > QUIET_AFTER) return `In room ${code}. The facilitator has gone quiet, so your slide stays here.`;
      return `Following room ${code}. Slide ${r.n} of ${r.total}.`;
    }
    if (state === 'retrying') {
      if (r.everOpen) return 'Connection lost. Trying again; your slide stays here.';
      return r.tries >= 3 ? 'We cannot reach the live room from this network. Go at your own pace below, or try another network.' : `Cannot reach room ${code} yet. Trying again.`;
    }
    return `Connecting to room ${code}`;
  };
  const refresh = () => {
    const el = main.querySelector('#live-status');
    const text = describe();
    if (el && el.textContent !== text) el.textContent = text;
    const dot = main.querySelector('.live-dot');
    if (dot) dot.dataset.state = state === 'open' && !r.ended ? 'open' : 'off';
  };

  const conn = joinRoom({
    code,
    role: 'phone',
    url: relayUrl(),
    onStatus(s, tries) {
      state = s;
      r.tries = tries;
      if (s === 'open') {
        r.everOpen = true;
        conn.send({ t: 'hi', v: voter });
        for (const m of Object.values(r.sent)) conn.send(m);   // answers given here, in case the console missed them
      }
      refresh();
    },
    onMessage(m) { chain = chain.then(() => apply(m)).catch((e) => console.warn(e)); },
  });

  async function apply(m) {
    if (room !== handle || m.t !== 'state' || !isId(m.h)) return;
    if (r.host && m.h !== r.host) return;
    if (m.roll === true) setTimeout(() => { if (room === handle) conn.send({ t: 'hi', v: voter }); }, Math.random() * 2000);
    if (m.end === true) {
      r.host = m.h;
      r.ended = true;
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
    if (r.deck !== m.deck || r.n !== m.n) {
      r.deck = m.deck;
      r.n = m.n;
      r.total = deck.slides.length;
      r.tally = '';
      paintSlide(deck, m.n);
    }
    const tally = m.show === true && validTally(m.tally, slide.poll.length) ? m.tally : null;
    paintResults(slide, tally);
    refresh();
  }

  function paintSlide(deck, n) {
    const box = main.querySelector('#live-slide');
    if (!box) return;
    box.innerHTML = slideArticle(deck, n, { live: true });
    box.querySelector('h1').tabIndex = -1;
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
    setTitle(main);
    window.scrollTo(0, 0);
  }

  function paintResults(slide, tally) {
    const box = main.querySelector('#room-results');
    const sig = tally ? tally.join(',') : '';
    if (!box || sig === r.tally) return;
    r.tally = sig;
    const mine = (store.get('polls', {}) || {})[`${r.deck}/${r.n}`];
    box.innerHTML = tally ? resultsHtml(slide.poll, tally, { mine }) : '';
  }

  function paintEnded() {
    const box = main.querySelector('#live-slide');
    if (!box) return;
    box.innerHTML = `
      <p class="eyebrow">Room ${code}</p>
      <h1 tabindex="-1">The live session has ended</h1>
      <p>Thank you for your time today. Your poll answers and your card are kept on this phone.</p>
      <p class="actions"><a class="button" href="#/journal/log">Take two minutes for a learning log</a> <a class="button quiet" href="#/today">Back to today</a></p>`;
    setTitle(main);
  }

  const hello = setInterval(() => { if (conn.ready) conn.send({ t: 'hi', v: voter }); }, HELLO_EVERY);
  const tick = setInterval(refresh, 5000);
  const handle = {
    code,
    role: 'phone',
    stop() { clearInterval(hello); clearInterval(tick); conn.close(); },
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
      <p>Go back to it, or close it to open a new one. Closing tells every phone the session has ended and clears the answers from this device.</p>
      <p class="actions"><a class="button" href="#/host/${h.code}">Go back to room ${h.code}</a> <button class="button quiet danger" type="button" data-close>Close room ${h.code}</button></p>
      ${howHost()}`;
  }
  const { decks } = await loadDecks();
  return `
    <p class="eyebrow">For facilitators</p>
    <h1>Open a live room</h1>
    <p>Pick the slides, and we will make a room code. Leaders type it into their phones, and their phones follow your slides from there.</p>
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
    ${howHost()}`;
}

function howHost() {
  return `
    <details class="how">
      <summary>How live rooms work</summary>
      <p>Your console sends the slide number and the poll counts through a public relay. Phones send only the answer they pick, under a random number; no names travel, and nothing anyone types.</p>
      <p>The room lives on this device, with its code, where you are, and the answers. Close the room at the end to clear them.</p>
      <p>To show the slides on a projector without your notes, open the app on a second screen and join your own room.</p>
    </details>`;
}

async function hostConsole(h) {
  const deck = await loadDeck(h.deck);
  const total = deck.slides.length;
  h.n = Math.min(Math.max(Number.isInteger(h.n) ? h.n : 1, 1), total);
  const n = h.n;
  const s = deck.slides[n - 1];
  const tally = s.poll.length ? countVotes((h.votes || {})[`${deck.code}/${n}`], s.poll.length) : null;
  return `
    <p class="eyebrow">Facilitator console, room ${h.code}</p>
    <p class="join-line">Leaders join: open the app, tap Join the live session, and type <span class="room-code">${h.code}</span></p>
    <p class="live-bar"><span class="live-dot" aria-hidden="true"></span><span id="host-status" role="status">Connecting</span></p>
    <article class="slide host-slide" aria-roledescription="slide" aria-label="Slide ${n} of ${total}">
      <h1 tabindex="-1">${inline(s.title || deck.title)}</h1>
      <div class="prose slide-body">${s.html}</div>
      ${tally ? `
        <div id="host-results">${resultsHtml(s.poll, tally, { title: h.show ? 'Results, shown to the room' : 'Results, for your eyes only' })}</div>
        <p><button class="button${h.show ? ' quiet' : ''}" type="button" data-show>${h.show ? 'Hide results from the room' : 'Show results to the room'}</button></p>` : ''}
      ${s.card.length ? `<p>Leaders fill in a take home card on their phones. It stays on their phones.</p><ul>${s.card.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}
      ${s.notes ? `<section class="card notes" aria-labelledby="notes-h"><h2 id="notes-h">Your notes</h2><div class="prose">${renderMd(s.notes, 'sessions').html}</div></section>` : ''}
    </article>
    <nav class="slide-nav" aria-label="Slides">
      <button class="button quiet" type="button" data-go="-1"${n === 1 ? ' disabled' : ''}>Back</button>
      <span class="slide-count">${n} of ${total}</span>
      <button class="button" type="button" data-go="1"${n === total ? ' disabled' : ''}>Next</button>
    </nav>
    <p class="actions"><a class="button quiet" href="#/live/${h.code}" target="_blank" rel="noopener">See what phones see</a> <button class="button quiet danger" type="button" data-close>Close the room</button></p>
    ${howHost()}`;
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
  if (!window.confirm(`Close room ${h.code}? Phones stop following, and the answers are cleared from this device.`)) return;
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
  const deck = await loadDeck(h.deck);
  if (!location.hash.startsWith(`#/host/${h.code}`)) return;
  h.votes = h.votes && typeof h.votes === 'object' ? h.votes : {};
  const seen = new Map();   // random phone ids and when each was last heard; kept in memory only
  let state = 'connecting';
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
      : state === 'retrying' ? 'Reconnecting. Phones keep the current slide meanwhile.' : 'Connecting';
    if (el.textContent !== text) el.textContent = text;
    const dot = main.querySelector('.live-dot');
    if (dot) dot.dataset.state = state === 'open' ? 'open' : 'off';
  };

  const stateMsg = () => {
    const s = deck.slides[h.n - 1];
    const tally = s.poll.length && h.show ? countVotes(h.votes[`${deck.code}/${h.n}`], s.poll.length) : null;
    return { t: 'state', h: h.id, deck: deck.code, n: h.n, show: !!tally, tally };
  };
  const sendState = (extra) => { clearTimeout(pending); pending = null; if (conn.ready) conn.send({ ...stateMsg(), ...extra }); };
  const soon = () => { if (!pending) pending = setTimeout(() => sendState(), 300); };

  const conn = joinRoom({
    code: h.code,
    role: 'host',
    url: relayUrl(),
    onStatus(s) { state = s; if (s === 'open') sendState({ roll: true }); refresh(); },   // roll call: phones say hello again
    onMessage: hear,
  });

  function hear(m) {
    if (stopped || !isId(m.v)) return;
    seen.set(m.v, Date.now());
    if (m.t === 'hi') { soon(); refresh(); return; }   // a phone arrived or is still here: tell it where we are
    if (m.t !== 'vote' || m.deck !== deck.code || !Number.isInteger(m.n)) return;
    const s = deck.slides[m.n - 1];
    if (!s || !s.poll.length || !Number.isInteger(m.c) || m.c < 0 || m.c >= s.poll.length) return;
    const key = `${deck.code}/${m.n}`;
    const votes = (h.votes[key] = h.votes[key] || {});
    if (votes[m.v] === m.c) return;
    if (!(m.v in votes) && Object.keys(votes).length >= MAX_VOTERS) return;
    votes[m.v] = m.c;
    save();
    if (m.n === h.n) {
      const box = main.querySelector('#host-results');
      if (box) box.innerHTML = resultsHtml(s.poll, countVotes(votes, s.poll.length), { title: h.show ? 'Results, shown to the room' : 'Results, for your eyes only' });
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

  function go(step) {
    const n = Math.min(Math.max(h.n + step, 1), deck.slides.length);
    if (n === h.n) return;
    h.n = n;
    h.show = false;
    save();
    sendState();
    paint(`[data-go="${step}"]`);
  }

  function bind() {
    for (const b of main.querySelectorAll('[data-go]')) b.addEventListener('click', () => go(Number(b.dataset.go)));
    main.querySelector('[data-show]')?.addEventListener('click', () => {
      h.show = !h.show;
      save();
      sendState();
      paint('[data-show]');
    });
    main.querySelector('[data-close]')?.addEventListener('click', closeRoom);
  }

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
    const h = store.get('host');
    const code = normCode(rest);
    if (code && h && h.code === code && main.querySelector('[data-go]')) await runHost(main, ctx, h);
    else main.querySelector('[data-close]')?.addEventListener('click', closeRoom);
    return;
  }
  const form = main.querySelector('#join-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = normCode(form.elements.code.value);
      if (!code) {
        main.querySelector('#join-error').textContent = 'Type the four letters and numbers on the screen.';
        form.elements.code.focus();
        return;
      }
      location.hash = `#/live/${code}`;
    });
    return;
  }
  const code = normCode(rest);
  if (code) follow(main, ctx, code);
}
