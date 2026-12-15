// The scored screens (v0.49, audit 42, F50): what the knowledge checks and the toy problems share, so a third kind
// brings only its own questions and its own marking. A list of every item with its best try, a table of every try,
// the result with its ring, the look back at the last try, a word for a pick not yet made, and the save on submit.
// The tries themselves are kept by tries.js, one key for each kind.

import { esc } from './md.js';
import { store } from './store.js';
import { best, passMark, day, time, scoreText } from './tries.js';

// A short mark of an item's words, kept with each try, so a look back marks only a try on the item as it stands.
export const mark = (s) => [...String(s)].reduce((h, c) => ((h * 33) ^ c.charCodeAt(0)) >>> 0, 5381).toString(36);
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
export const draftTag = (fields) => (/provisional/i.test(fields.status || '') ? '<p class="tag">Draft</p>' : '');
const newest = (a, b) => String(b.at).localeCompare(String(a.at));

export const passed = (mine, share) => { const b = best(mine); return !!(b && b.score >= passMark(share, b.of)); };

// The last try, if it was on the item as it stands (its mark, and as many picks as it has), so it can be marked again.
export function lastTryOn(mine, v, n) {
  const t = mine.slice(-1)[0];
  return t && t.v === v && Array.isArray(t.picks) && t.picks.length === n ? t : null;
}

// An item on a list: a pill for where it stands, and a line for its best try, or what to expect before the first.
export const standPill = (mine, share) => (passed(mine, share) ? ' <span class="pill now">Passed</span>' : best(mine) ? ' <span class="pill">Not yet</span>' : '');
export function bestLine(mine, share, before) {
  const b = best(mine);
  return `<p class="check-best">${b ? `Best ${scoreText(b, share)}, on ${day(b.at)}. ${plural(mine.length, 'try', 'tries')} in all.` : before}</p>`;
}
export const countLine = (n, total, noun) => (n === total && total ? `All ${total} ${noun} passed. Well done.` : `${n} of ${total} ${noun} passed.`);

// Every try, newest first. Each row names what it was a try at (what), and the next step sits under the table.
export function triesSection(rows, share, column, next = '') {
  const list = rows.slice().sort(newest);
  return `
    <section aria-labelledby="tries-h">
      <h2 id="tries-h">Every try, newest first</h2>
      ${list.length ? `
      <table class="tries">
        <thead><tr><th scope="col">When</th><th scope="col">${esc(column)}</th><th scope="col">Score</th></tr></thead>
        <tbody>${list.map((t) => `
          <tr><td>${day(t.at)}${time(t.at) ? `, ${time(t.at)}` : ''}</td><td>${esc(t.what)}</td><td>${scoreText(t, share)}</td></tr>`).join('')}
        </tbody>
      </table>` : '<p>No tries yet. The first is a tap away, and it takes about five minutes.</p>'}
      ${next}
    </section>`;
}

// The line above the questions: when a try was made and how it went, for a look back; else the time and the pass mark.
export function ledeLine(last, share, made, before, each = 'one') {
  return last
    ? `You ${made} on ${day(last.at)}${time(last.at) ? `, at ${time(last.at)}` : ''}, and scored ${scoreText(last, share)}. Here is each ${each}, with why.`
    : before;
}
export const bestSoFar = (mine, share) => { const b = best(mine); return b ? `<p class="check-best">Your best so far is ${scoreText(b, share)}, on ${day(b.at)}.</p>` : ''; };

// The score as a ring that fills, with the words beside it; the ring is a picture of the words, and hidden from
// screen readers.
export function resultBody(t, share, hint = 'Each answer below links back to where we learn it, so let\'s read those and try again.') {
  const ok = t.score >= passMark(share, t.of);
  const pct = Math.round((100 * t.score) / t.of);
  return `
    <div class="score">
      <svg class="score-ring${ok ? ' pass' : ''}" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
        <circle class="score-track" cx="32" cy="32" r="26"></circle>
        <circle class="score-fill" cx="32" cy="32" r="26" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 32 32)"></circle>
      </svg>
      <p class="score-words">${ok ? '<span class="pill now arrive">Passed</span>' : '<span class="pill arrive">Not yet a pass</span>'} ${ok ? 'Well done.' : `${passMark(share, t.of)} right is a pass. ${hint}`}</p>
    </div>`;
}

// ---------- behaviour ----------

// The picks of the try a look back shows, as the page carries them.
export function reviewPicks(form) {
  try { const p = JSON.parse(form.dataset.review); return Array.isArray(p) ? p : []; } catch { return []; }
}

// A choice fills with colour as it is made, as on the slides (v0.35).
export function choose(input) {
  for (const c of input.closest('fieldset').querySelectorAll('.choice')) c.classList.remove('chose');
  input.closest('.choice').classList.add('chose');
}

// Before a try is marked, every pick is made. If one is not, say which (ask: "answer question", "place number"),
// move to it, and mark nothing.
export function allPicked(main, form, picks, ask) {
  const gap = picks.indexOf(-1);
  if (gap < 0) return true;
  const left = picks.filter((p) => p < 0).length;
  main.querySelector('#check-error').textContent = `Please ${ask} ${gap + 1} before we check${left > 1 ? `, and ${left - 1} more after it` : ''}.`;
  form.querySelector(`[data-q="${gap}"] input`)?.focus();
  return false;
}

// A try cut short waits on this phone until it is checked (v0.120, audit 118, F107), so a bell between meetings costs
// nothing. One key, halfway, holds the picks made so far on each item started, with the item's mark, so a changed
// item starts afresh. Checking the try clears it, and so does Start afresh. A pick of -1 is none yet; on a flag
// problem each line is 0 or 1. The picks are the same numbers a checked try keeps, and never leave the phone.
export const halfway = {
  get(id, v, n) {
    const h = (store.get('halfway', {}) || {})[id];
    return h && h.v === v && Array.isArray(h.picks) && h.picks.length === n ? h.picks : null;
  },
  put(id, v, picks, any) {
    const all = store.get('halfway', {}) || {};
    if (any) all[id] = { v, picks, at: new Date().toISOString() };
    else delete all[id];
    store.set('halfway', all);
  },
  drop(id) {
    const all = store.get('halfway', {}) || {};
    if (!(id in all)) return;
    delete all[id];
    if (Object.keys(all).length) store.set('halfway', all); else store.remove('halfway');
  },
};
// Picks kept from earlier, put back on the form, with a line to say so.
export function restorePicks(form, picks, put) {
  picks.forEach((p, k) => put(k, p));
  form.insertAdjacentHTML('beforebegin', '<p class="aside halfway-note" role="status">We kept the picks you made earlier on this phone, so let\'s carry on where we left off.</p>');
}

// After a try is saved: the score, the result, and two ways on, to look back at this try or to try again.
export function showResult(main, form, ctx, entry, body, reviewHref) {
  form.querySelector('button[type=submit]')?.remove();
  const result = main.querySelector('#check-result');
  result.querySelector('#result-h').textContent = `${entry.score} of ${entry.of}`;
  result.querySelector('.check-result-body').innerHTML = `${body}<p class="status" role="status">Saved on this phone, with today's date.</p><p class="actions"><a class="button" href="${reviewHref}">Look back at this try</a> <button class="button quiet" type="button" data-again>Try it again</button></p>`;
  result.querySelector('[data-again]').addEventListener('click', () => ctx && ctx.rerender());
  result.hidden = false;
  result.classList.add('arrive');
  result.querySelector('#result-h').focus();
}
