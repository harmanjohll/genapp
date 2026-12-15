// Start afresh (v0.28): clear what this app keeps on this phone, so it opens as it would for a new leader.
// Screen: #/reset. Opening it changes nothing; only a tap, and then a second tap to confirm, clears
// (decision 43). It clears this app's own keys in this browser and nothing else: nothing on the relay,
// nothing on another phone, and nothing of the other apps that share this address.

import { store } from './store.js';
import { esc } from './md.js';
import { holdings } from './keep.js';
import { loadSchedule } from './schedule.js';

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const KNOWN = new Set(['group', 'journal', 'plans', 'showcase', 'polls', 'cards', 'seen', 'live', 'host', 'practice', 'checks', 'toys', 'halfway']);
const triesIn = (key) => Object.values(store.get(key, {}) || {}).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
const filled = (key) => Object.keys(store.get(key, {}) || {}).length > 0;

// What this phone holds, in words, one line each.
async function what() {
  const keys = store.keys();
  const h = holdings();
  const data = await loadSchedule().catch(() => null);
  const g = data && data.groups[store.get('group')];
  const live = store.get('live');
  return [
    g ? `Your group (the ${esc(g.name.toLowerCase())})` : (keys.includes('group') ? 'Your group' : ''),
    h.entries ? count(h.entries, 'journal entry', 'journal entries') : '',
    h.plans ? count(h.plans, 'plan', 'plans') : '',
    h.cards ? count(h.cards, 'showcase card', 'showcase cards') : '',
    filled('polls') || filled('cards') || filled('seen') ? 'Your answers in the session slides' : '',
    triesIn('checks') ? count(triesIn('checks'), 'try at the knowledge checks', 'tries at the knowledge checks') : '',
    triesIn('toys') ? count(triesIn('toys'), 'try at the toy problems', 'tries at the toy problems') : '',
    filled('practice') ? count(Object.keys(store.get('practice', {})).length, 'practice task marked as tried', 'practice tasks marked as tried') : '',
    filled('halfway') ? count(Object.keys(store.get('halfway', {})).length, 'try started and not yet checked', 'tries started and not yet checked') : '',
    live && live.code ? `Your place in live room ${esc(String(live.code))}` : '',
    keys.some((k) => !KNOWN.has(k)) ? 'A few small settings this app keeps for you, such as your calendar and your last backup' : '',
  ].filter(Boolean);
}

export async function reset(rest) {
  const keys = store.keys();
  if (!keys.length) {
    return rest === 'done'
      ? `
    <p class="eyebrow">Your work on this phone</p>
    <h1>Shall we begin again?</h1>
    <p>This phone is clear, so the app opens here as it would for a leader seeing it for the first time. Let's start where they start, with the group they are in.</p>
    <p class="actions"><a class="button" href="#/today">Pick your group</a></p>
    <p class="aside">If you made a backup first, you can restore it whenever you like from <a href="#/keep">Keep your work safe</a>.</p>`
      : `
    <p class="eyebrow">Your work on this phone</p>
    <h1>Shall we start afresh on this phone?</h1>
    <p>This phone holds nothing from this app yet, so it already opens as it would for a new leader.</p>
    <p class="actions"><a class="button" href="#/today">Open Today</a></p>`;
  }

  const lines = await what();
  const h = holdings();
  const written = h.entries + h.plans + h.cards > 0;
  const room = store.get('host');
  return `
    <p class="eyebrow">Your work on this phone</p>
    <h1>Shall we start afresh on this phone?</h1>
    <p>Starting afresh clears everything this app keeps on this phone, so it opens as it would for a leader seeing it for the first time. It helps when we want to try the course again from the start, or before we pass a shared phone or tablet to someone else.</p>
    <section class="card next" aria-labelledby="reset-holds">
      <h2 id="reset-holds">What we would clear</h2>
      ${lines.length ? `<ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : '<p>A few small settings this app keeps for you.</p>'}
      <p>Nothing else changes. Results a live room has already counted stay with that room, and nothing on anyone else's phone is touched.</p>
    </section>
    ${written ? `
    <section class="card" aria-labelledby="reset-keep">
      <h2 id="reset-keep">Shall we make a backup first?</h2>
      <p>Once we clear your journal, plans and showcase cards, they are gone from this phone for good. A backup keeps a copy you can restore later, here or on another phone.</p>
      <p class="actions"><a class="button quiet" href="#/keep">Make a backup first</a></p>
    </section>` : ''}
    ${room && room.code ? `
    <section class="card" aria-labelledby="reset-room">
      <h2 id="reset-room">Shall we close your room first?</h2>
      <p>You are running room ${esc(String(room.code))}. Please close it on the console first, so the phones following it know it has ended. Then come back here.</p>
      <p class="actions"><a class="button" href="#/host">Go to the console</a></p>
    </section>` : `
    <div class="reset-go">
      <p class="actions" id="reset-first"><button class="button quiet danger" type="button" data-reset-ask>Clear this phone</button></p>
      <div id="reset-sure" hidden>
        <p id="reset-q" tabindex="-1">Are you sure? Once we clear it, this cannot be undone.</p>
        <p class="actions"><button class="button quiet danger" type="button" data-reset-go>Yes, clear it all</button> <button class="button quiet" type="button" data-reset-keep>Keep it all</button></p>
      </div>
    </div>`}
    <details class="how">
      <summary>How this screen works</summary>
      <p>Everything this app keeps lives in this phone's browser, under its own name. Starting afresh removes only that, after you tap twice, and leaves other sites and apps alone. Opening this screen on its own never clears anything.</p>
    </details>`;
}

export function wireReset(main) {
  const sure = main.querySelector('#reset-sure');
  const first = main.querySelector('#reset-first');
  if (!sure || !first) return;
  let asked = 0;
  main.querySelector('[data-reset-ask]').addEventListener('click', () => {
    first.hidden = true;
    sure.hidden = false;
    asked = Date.now();
    main.querySelector('#reset-q').focus();
  });
  main.querySelector('[data-reset-keep]').addEventListener('click', () => {
    sure.hidden = true;
    first.hidden = false;
    main.querySelector('[data-reset-ask]').focus();
  });
  main.querySelector('[data-reset-go]').addEventListener('click', () => {
    if (Date.now() - asked < 400) return;   // a double tap on the first button never counts as the second
    store.clearAll();
    // A fresh load, so nothing this app held in memory outlives what it kept. The preview date, if any, stays.
    history.replaceState(null, '', `${location.pathname}${location.search}#/reset/done`);
    location.reload();
  });
}
