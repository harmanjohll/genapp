// Keep your work safe (v0.15, from audit 14, F16). Screen: #/keep.
// Everything a leader writes (journal, plans, showcase cards) lives in this browser only (store.js).
// Safari may clear a site's saved data after about a week of use with no visit to it; an app on the
// Home Screen is spared, but keeps its own copy apart from Safari's. So this screen explains that,
// owns the backup file and its restore, and Today nudges when the writing has changed since the
// last backup and that backup is a week old, or there is none yet.

import { store } from './store.js';
import { esc } from './md.js';
import { formatDate } from './schedule.js';
import { savedPlans, cleanPlans } from './plans.js';
import { savedShowcase, cleanShowcase } from './showcase.js';
import { tries, mergeTries } from './checks.js';
import { toyKept } from './tries.js';

const WEEK = 7 * 86400000;
const entries = () => store.get('journal', []);
// The practice tasks tried, by move, with the day: { '1': '2027-02-23' }.
const practiceTried = () => {
  const t = store.get('practice', {});
  const out = {};
  if (t && typeof t === 'object') for (const n of ['1', '2', '3', '4', '5']) if (/^\d{4}-\d{2}-\d{2}$/.test(t[n] || '')) out[n] = t[n];
  return out;
};

// A short fingerprint of everything written, so we can tell whether it changed since the last backup.
function fingerprint() {
  const s = JSON.stringify([entries(), savedPlans(), savedShowcase(), tries(), practiceTried(), toyKept.all()]);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return `${s.length}.${h.toString(36)}`;
}

export function holdings() {
  return { entries: entries().length, plans: Object.keys(savedPlans()).length, cards: Object.keys(savedShowcase()).length };
}

const hasWork = (h = holdings()) => h.entries + h.plans + h.cards > 0;
// Tries at the checks and toy problems, and practice tasks tried: the record, which a backup carries too (v0.42).
const triesIn = (all) => Object.values(all).reduce((n, list) => n + (Array.isArray(list) ? list.length : 0), 0);
const recordHeld = () => triesIn(tries()) + triesIn(toyKept.all()) + Object.keys(practiceTried()).length;

function lastBackup() {
  const b = store.get('backup');
  return b && typeof b.at === 'string' && !Number.isNaN(Date.parse(b.at)) && typeof b.sig === 'string' ? b : null;
}

// The day of the last backup, in Singapore, as Today and this screen show it.
function backupDay(b) {
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Singapore', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(b.at));
  return formatDate(iso);
}

// Is a backup due? Only when there is writing, it changed since the last backup, and that backup is a week old or missing.
export function backupDue(now = Date.now()) {
  if (!hasWork()) return null;
  const b = lastBackup();
  if (!b) return { never: true };
  if (b.sig === fingerprint() || now - Date.parse(b.at) < WEEK) return null;
  return { never: false, day: backupDay(b) };
}

// One line for Today, or nothing.
export function backupLine() {
  const due = backupDue();
  if (!due) return '';
  return due.never
    ? '<p>This phone holds the only copy of what you have written here. <a href="#/keep">Let\'s make a backup</a></p>'
    : `<p>Your writing has changed since your last backup, on ${esc(due.day)}. <a href="#/keep">Let's make a fresh backup</a></p>`;
}

// ---------- the backup file ----------

export function backupText() {
  const list = entries().slice().sort((a, b) => (a.created < b.created ? -1 : 1));
  return JSON.stringify({ app: '201', kind: 'journal', saved: new Date().toISOString(), entries: list, plans: savedPlans(), showcase: savedShowcase(), checks: tries(), practice: practiceTried(), toys: toyKept.all() }, null, 2);
}

export function markBackup() {
  store.set('backup', { at: new Date().toISOString(), sig: fingerprint() });
}

export function downloadBackup() {
  const url = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = '201 journal backup.json';
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  markBackup();
}

// Restore adds only what this phone lacks, and checks every field. Returns the message to show; throws on a bad file.
export function restoreFrom(raw) {
  const data = JSON.parse(raw);
  if (!data || data.kind !== 'journal' || !Array.isArray(data.entries)) throw new Error('not a journal backup');
  const list = entries();
  const have = new Set(list.map((x) => x.id));
  const valid = data.entries
    .filter((e) => e && typeof e.id === 'string' && /^[a-z0-9]{1,40}$/.test(e.id) && Array.isArray(e.answers)
      && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && !have.has(e.id))
    .map((e) => ({
      id: e.id,
      kind: ['note', 'card'].includes(e.kind) ? e.kind : 'log',
      title: String(e.title || '').slice(0, 200),
      date: e.date,
      session: String(e.session || '').slice(0, 120),
      answers: e.answers.map((a) => ({ prompt: String((a && a.prompt) || '').slice(0, 300), text: String((a && a.text) || '').slice(0, 20000) })),
      created: String(e.created || ''),
      updated: String(e.updated || ''),
    }));
  store.set('journal', list.concat(valid));
  // Plans come back for any stage this phone has not planned yet.
  const mine = savedPlans();
  const theirs = cleanPlans(data.plans);
  const added = Object.keys(theirs).filter((d) => !mine[d]);
  for (const d of added) mine[d] = theirs[d];
  if (added.length) store.set('plans', mine);
  // Showcase cards come back the same way: only for a showcase this phone has no card for.
  const cards = savedShowcase();
  const theirCards = cleanShowcase(data.showcase);
  const addedCards = Object.keys(theirCards).filter((d) => !cards[d]);
  for (const d of addedCards) cards[d] = theirCards[d];
  if (addedCards.length) store.set('showcase', cards);
  // Check tries and practice tasks come back too, since they are the record of what was done (v0.40).
  const addedTries = mergeTries(data.checks);
  const addedToys = toyKept.merge(data.toys);
  const done = practiceTried();
  const theirDone = data.practice && typeof data.practice === 'object' ? data.practice : {};
  const addedDone = ['1', '2', '3', '4', '5'].filter((n) => !done[n] && /^\d{4}-\d{2}-\d{2}$/.test(theirDone[n] || ''));
  for (const n of addedDone) done[n] = theirDone[n];
  if (addedDone.length) store.set('practice', { ...(store.get('practice', {}) || {}), ...done });
  const parts = [
    `${valid.length} ${valid.length === 1 ? 'entry' : 'entries'}`,
    added.length ? `${added.length} ${added.length === 1 ? 'plan' : 'plans'}` : '',
    addedCards.length ? `${addedCards.length} showcase ${addedCards.length === 1 ? 'card' : 'cards'}` : '',
    addedTries ? `${addedTries} ${addedTries === 1 ? 'try' : 'tries'} at the knowledge checks` : '',
    addedToys ? `${addedToys} ${addedToys === 1 ? 'try' : 'tries'} at the toy problems` : '',
    addedDone.length ? `${addedDone.length} practice ${addedDone.length === 1 ? 'task' : 'tasks'} tried` : '',
  ].filter(Boolean);
  const said = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return `Restored ${said}. Anything already on this phone was kept as it was.`;
}

// ---------- the screen ----------

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const onHomeScreen = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export async function keep() {
  const h = holdings();
  const b = lastBackup();
  const kept = await store.kept();
  const items = [
    h.entries ? count(h.entries, 'journal entry', 'journal entries') : '',
    h.plans ? count(h.plans, 'plan', 'plans') : '',
    h.cards ? count(h.cards, 'showcase card', 'showcase cards') : '',
    recordHeld() ? 'your record of checks, toy problems and practice tasks' : '',
  ].filter(Boolean);
  const any = items.length > 0;
  const holds = items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}` : items[0];
  const home = onHomeScreen();
  return `
    <p class="eyebrow">Your work on this phone</p>
    <h1>Shall we keep your work safe?</h1>
    <p>Everything you write here (your journal, your plans and your showcase cards) is kept in this browser, on this phone, and nowhere else. That keeps it private. It also means a backup now and then is the surest way to keep it, because a lost or reset phone takes it all with it.</p>
    <section class="card next" aria-labelledby="keep-now">
      <h2 id="keep-now">What this phone holds</h2>
      <p>${any ? `${esc(holds.charAt(0).toUpperCase() + holds.slice(1))}.` : 'Nothing written yet. Once you write in the journal, a plan or a showcase card, a backup will keep it safe.'}</p>
      <p>${b ? `Your last backup was on ${esc(backupDay(b))}.` : 'You have not made a backup on this phone yet.'}${kept ? ' This browser has also agreed to keep your work for you.' : ''}</p>
      <p class="actions">
        <button class="button" type="button" data-keep-backup${any ? '' : ' disabled'}>Make a backup</button>
        <label class="button quiet file-button">Restore a backup<input class="visually-hidden" type="file" accept=".json,application/json" data-keep-restore></label>
      </p>
      <p id="keep-status" class="status" role="status"></p>
      <p><a href="#/diagrams/keeps">Everything this app keeps on your phone, and whether any of it leaves</a></p>
    </section>
    <section class="card" aria-labelledby="keep-iphone">
      <h2 id="keep-iphone">On an iPhone</h2>
      ${home
        ? '<p>You are using the app from your Home Screen, so Safari\'s clearing does not reach it. A backup now and then is still wise.</p>'
        : '<p>Safari may clear a site\'s saved work when we have not opened it for about a week. An app on the Home Screen is spared. To put this one there, open it in Safari, tap Share, then Add to Home Screen.</p>'}
      <p>The Home Screen app keeps its own copy, apart from Safari's. So please make a backup in Safari first, then open the app from your Home Screen and restore the backup there.</p>
      <p>At a live session, please open the app from your Home Screen and type the room code, rather than scanning the QR code, so your learning log lands in the same place.</p>
    </section>
    <section class="card" aria-labelledby="keep-android">
      <h2 id="keep-android">On Android</h2>
      <p>Chrome clears a site's saved work only when the phone runs short of space, and this app asks it to keep ours. To put the app on your Home Screen, tap the menu, then Add to Home screen or Install app.</p>
    </section>
    <p><a class="button quiet" href="#/journal">Your journal</a></p>
    <p class="aside">Trying the course again from the start, or passing this phone to someone else? <a href="#/reset">Start afresh on this phone</a></p>
    <details class="how">
      <summary>How this screen works</summary>
      <p>A backup is one file with your journal, your plans, your showcase cards, and your record of practice tasks, knowledge checks and toy problems. Keep it somewhere private, such as your own files; it holds everything you wrote. A restore adds only what this phone does not have yet, so nothing here is overwritten.</p>
      <p>Today reminds you to make a backup when your writing has changed and your last backup is a week old, or there is none yet.</p>
    </details>`;
}

export function wireKeep(main, ctx) {
  const say = (msg) => { const el = main.querySelector('#keep-status'); if (el) el.textContent = msg; };
  main.querySelector('[data-keep-backup]')?.addEventListener('click', () => {
    downloadBackup();
    ctx.rerender('Backup downloaded. Please keep the file somewhere private; it holds everything you wrote.');
  });
  main.querySelector('[data-keep-restore]')?.addEventListener('change', async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    try {
      const msg = restoreFrom(await file.text());
      ctx.rerender(msg);
    } catch {
      say('That file is not a journal backup from this app.');
    }
  });
}
