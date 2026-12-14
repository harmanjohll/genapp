// Knowledge checks: five questions for each move, written in content/checks.md (v0.39).
// Screens: #/checks (every check, its best score, and a dated line for every try),
//          #/checks/move<n> (one check), #/checks/move<n>/review (the last try, marked).
//
// In content/checks.md each move is a "## Move <n>" section and each question a "### " heading, then its options as
// bullets. Under a wrong option, an indented "Why not:" line says why it misses. Then Answer (counted from 1), Why,
// Taught in (the screen where we learn it) and From. "Pass mark: 4 of 5" sits under the title.
//
// Every try is kept on this phone only, under 201:checks: { move<n>: [{ at, score, of, picks, v }] }, where v marks
// the version of the questions, so a try on questions since edited still counts, though it is no longer marked.
// Nothing here leaves the phone, and nobody else sees it (decision 51).

import { store } from './store.js';
import { esc, inline, render as renderMd, sections } from './md.js';
import { loadSchedule, moveLabel, text, formatDate } from './schedule.js';

const MOST_TRIES = 50;   // kept for each check; the oldest go first

// A short mark for a block of text, so an edit to the questions shows.
const mark = (s) => [...String(s)].reduce((h, c) => ((h * 33) ^ c.charCodeAt(0)) >>> 0, 5381).toString(36);

function parseQuestion(block) {
  const lines = block.replace(/\r/g, '').split('\n');
  const q = lines[0].trim();
  const options = [];
  const f = {};
  for (const raw of lines.slice(1)) {
    const opt = raw.match(/^[-*]\s+(.+)$/);
    if (opt) { options.push({ text: opt[1].trim(), whyNot: '' }); continue; }
    const wn = raw.match(/^\s+Why not:\s*(.+)$/);
    if (wn && options.length) { options[options.length - 1].whyNot = wn[1].trim(); continue; }
    const m = raw.match(/^(Answer|Why|Taught in|From):\s*(.+)$/);
    if (m) f[m[1].toLowerCase()] = m[2].trim();
  }
  const answer = Number(f.answer) - 1;
  if (!q || options.length < 2 || !(answer >= 0 && answer < options.length)) return null;
  const taught = /^#\/[\w/]*$/.test(f['taught in'] || '') ? f['taught in'] : '';
  return { q, options, answer, why: f.why || '', taught, from: f.from || '' };
}

export function parseChecks(src) {
  const { intro, list } = sections(src);
  const passLine = intro.match(/^Pass mark:\s*(\d+)\s+of\s+(\d+)\s*$/m);
  const page = renderMd(intro.replace(/^Pass mark:.*$/m, ''));
  const checks = list.map((sec) => {
    const move = Number((sec.title.match(/^Move\s+(\d)\s*$/) || [])[1]) || 0;
    const questions = sec.body.split(/^###\s+/m).slice(1).map(parseQuestion).filter(Boolean);
    return { move, questions, v: mark(sec.body) };
  }).filter((c) => c.move && c.questions.length);
  // The pass mark is a share: 4 of 5 means four fifths of a check's questions, rounded up.
  const share = passLine ? Number(passLine[1]) / Number(passLine[2]) : 0.8;
  return { page, checks, share: share > 0 && share <= 1 ? share : 0.8 };
}

export const passMark = (share, of) => Math.ceil(share * of - 1e-9);
export const scoreOf = (check, picks) => check.questions.reduce((n, q, i) => n + (picks[i] === q.answer ? 1 : 0), 0);

export const loadChecks = async () => parseChecks(await text('content/checks.md'));

export function tries() {
  const t = store.get('checks', {});
  return t && typeof t === 'object' && !Array.isArray(t) ? t : {};
}
const triesFor = (n) => (Array.isArray(tries()[`move${n}`]) ? tries()[`move${n}`].filter((x) => x && Number.isFinite(x.score) && x.of > 0) : []);

// Tries as saved, checked field by field, for a restore from a backup file (v0.40).
export function cleanTries(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const n of [1, 2, 3, 4, 5]) {
    const list = Array.isArray(raw[`move${n}`]) ? raw[`move${n}`] : [];
    const ok = list.filter((t) => t && typeof t === 'object' && !Number.isNaN(Date.parse(t.at)) && String(t.at).length <= 40
      && Number.isInteger(t.of) && t.of >= 1 && t.of <= 20 && Number.isInteger(t.score) && t.score >= 0 && t.score <= t.of)
      .map((t) => ({ at: String(t.at), score: t.score, of: t.of, picks: (Array.isArray(t.picks) ? t.picks : []).slice(0, 20).map((x) => (Number.isInteger(x) && x >= -1 && x < 6 ? x : -1)), v: String(t.v || '').slice(0, 20) }));
    if (ok.length) out[`move${n}`] = ok.slice(-MOST_TRIES);
  }
  return out;
}

// Adds the tries in another set that this phone lacks, by when they were taken. Returns how many it added.
export function mergeTries(theirs) {
  const mine = tries();
  let added = 0;
  for (const [k, list] of Object.entries(cleanTries(theirs))) {
    const have = Array.isArray(mine[k]) ? mine[k] : [];
    const at = new Set(have.map((t) => t && t.at));
    const fresh = list.filter((t) => !at.has(t.at));
    added += fresh.length;
    if (fresh.length) mine[k] = have.concat(fresh).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-MOST_TRIES);
  }
  if (added) store.set('checks', mine);
  return added;
}

export function saveTry(n, entry) {
  const all = tries();
  const list = triesFor(n).concat(entry).slice(-MOST_TRIES);
  store.set('checks', { ...all, [`move${n}`]: list });
}

// The best try: the highest score, and of equal scores the earliest, since that is when it was first reached.
export function best(list) {
  return list.reduce((b, t) => (!b || t.score / t.of > b.score / b.of ? t : b), null);
}

// Dates and times as the phone's own clock shows them, so a try at 7am in Singapore is not filed under yesterday.
const pad = (x) => String(x).padStart(2, '0');
const day = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : formatDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
};
const time = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getHours() % 12 || 12}.${pad(d.getMinutes())}${d.getHours() < 12 ? 'am' : 'pm'}`;
};
const scoreText = (t, share) => `${t.score} of ${t.of}, ${t.score >= passMark(share, t.of) ? 'passed' : 'not yet a pass'}`;
const draftTag = (fields) => (/provisional/i.test(fields.status || '') ? '<p class="tag">Draft</p>' : '');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const letter = (k) => String.fromCharCode(65 + k);

// When a check is best taken: after the session in our group that works on its move.
function sessionFor(data, n) {
  const g = data && data.groups[store.get('group')];
  const s = g && g.sessions.find((x) => x.moves.some((m) => m.n === n));
  return s ? `after ${esc(s.name)}${s.date ? `, ${formatDate(s.date)}` : ''}` : '';
}

export async function checks(rest) {
  const [{ page, checks: list, share }, data] = await Promise.all([loadChecks(), loadSchedule().catch(() => null)]);
  const [, num, sub] = (rest || '').match(/^move(\d)(?:\/(review))?$/) || [];
  const n = Number(num) || 0;
  const check = list.find((c) => c.move === n);
  if (rest && (!check || (sub === 'review' && !lastTry(check)))) {
    return `
      <h1>${check ? 'Nothing to look back on yet' : 'That check is not here'}</h1>
      <p>${check ? 'There is no try on these questions to look back on yet. Let\'s take the check first.' : 'It may not be written yet. Every check we have is on the list.'}</p>
      <p><a class="button" href="${check ? `#/checks/move${n}` : '#/checks'}">${check ? `Take the check on move ${n}` : 'All checks'}</a></p>`;
  }
  return check ? checkPage(page, list, share, data, check, sub === 'review') : listPage(page, list, share, data);
}

// The last try, if it was on the questions as they stand, so it can be marked again.
function lastTry(check) {
  const t = triesFor(check.move).slice(-1)[0];
  return t && t.v === check.v && Array.isArray(t.picks) && t.picks.length === check.questions.length ? t : null;
}

function listPage(page, list, share, data) {
  const passed = list.filter((c) => { const b = best(triesFor(c.move)); return b && b.score >= passMark(share, b.of); }).length;
  const rows = list.flatMap((c) => triesFor(c.move).map((t) => ({ ...t, move: c.move }))).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const items = list.map((c) => {
    const mv = data && data.moves[c.move];
    const mine = triesFor(c.move);
    const b = best(mine);
    const ok = b && b.score >= passMark(share, b.of);
    const when = sessionFor(data, c.move);
    return `
      <li class="example check-item" data-move="${c.move}">
        <p class="example-tags"><span class="move">${esc(mv ? moveLabel(mv) : `Move ${c.move}`)}</span> ${plural(c.questions.length, 'question', 'questions')}${ok ? ' <span class="pill now">Passed</span>' : b ? ' <span class="pill">Not yet</span>' : ''}</p>
        <h2><a href="#/checks/move${c.move}">${esc(mv ? mv.question : `Move ${c.move}`)}</a></h2>
        <p class="check-best">${b ? `Best ${scoreText(b, share)}, on ${day(b.at)}. ${plural(mine.length, 'try', 'tries')} in all.` : `Not tried yet${when ? `. Best taken ${when}` : ''}.`}</p>
        ${b && lastTry(c) ? `<p><a href="#/checks/move${c.move}/review">Look back at your last try<span class="visually-hidden"> on move ${c.move}</span></a></p>` : ''}
      </li>`;
  }).join('');
  const next = list.find((c) => !triesFor(c.move).length) || list.find((c) => { const b = best(triesFor(c.move)); return !(b && b.score >= passMark(share, b.of)); });
  return `
    ${draftTag(page.fields)}
    <h1>${inline(page.title || 'How sure are we of each move?')}</h1>
    <div class="prose">${page.html}</div>
    <p class="checks-count">${passed === list.length && list.length ? `All ${list.length} checks passed. Well done.` : `${passed} of ${list.length} checks passed.`} The pass mark is ${passMark(share, 5)} of 5.</p>
    <ol class="examples checks-list">${items}</ol>
    <section aria-labelledby="tries-h">
      <h2 id="tries-h">Every try, newest first</h2>
      ${rows.length ? `
      <table class="tries">
        <thead><tr><th scope="col">When</th><th scope="col">Check</th><th scope="col">Score</th></tr></thead>
        <tbody>${rows.map((t) => `
          <tr><td>${day(t.at)}${time(t.at) ? `, ${time(t.at)}` : ''}</td><td>Move ${t.move}</td><td>${scoreText(t, share)}</td></tr>`).join('')}
        </tbody>
      </table>` : '<p>No tries yet. The first is a tap away, and it takes about five minutes.</p>'}
      ${next ? `<p class="actions"><a class="button" href="#/checks/move${next.move}">${triesFor(next.move).length ? 'Try' : 'Take'} the check on move ${next.move}</a></p>` : ''}
    </section>
    <p><a href="#/record">Your record: the checks, the practice tasks, your plans and your showcase, together</a></p>
    <details class="how">
      <summary>How the checks work</summary>
      <p>Each try is kept on this phone, with its date, time and score, and the list above shows every one. Your best score stands, so a later try can only add to it.</p>
      <p>The questions come from <code>content/checks.md</code>. Each one links back to the slide where we learn it, so a wrong answer leads straight to what to read again.</p>
      <p>Nobody else sees these scores. Start afresh clears them, along with everything else on this phone.</p>
    </details>`;
}

function checkPage(page, list, share, data, check, review) {
  const mv = data && data.moves[check.move];
  const mine = triesFor(check.move);
  const b = best(mine);
  const last = review ? lastTry(check) : null;
  const of = check.questions.length;
  const i = list.indexOf(check);
  const next = list[i + 1];
  return `
    ${draftTag(page.fields)}
    <p class="eyebrow">${review ? 'Your last try' : 'Knowledge check'} on ${esc(mv ? moveLabel(mv) : `move ${check.move}`)}</p>
    <h1>${esc(mv ? mv.question : `Move ${check.move}`)}</h1>
    <p class="lede">${review && last
      ? `You took this on ${day(last.at)}${time(last.at) ? `, at ${time(last.at)}` : ''}, and scored ${scoreText(last, share)}. Here is each answer, with why.`
      : `${plural(of, 'question', 'questions')}, about ${Math.max(3, of)} minutes. ${passMark(share, of)} right is a pass, and we can try again as often as we like.`}</p>
    ${!review && b ? `<p class="check-best">Your best so far is ${scoreText(b, share)}, on ${day(b.at)}.</p>` : ''}
    <form id="check-form" novalidate data-move="${check.move}"${last ? ` data-review="${esc(JSON.stringify(last.picks))}"` : ''}>
      ${check.questions.map((q, k) => `
      <fieldset class="poll check-q" data-q="${k}" id="q${k + 1}">
        <legend><span class="check-n">Question ${k + 1} of ${of}</span> ${inline(q.q)}</legend>
        ${q.options.map((o, j) => `
        <label class="choice"><input type="radio" name="q${k}" value="${j}"> <span class="choice-name"><span class="check-letter" aria-hidden="true">${letter(j)}</span> ${inline(o.text)}</span></label>`).join('')}
        <div class="check-feedback" hidden></div>
      </fieldset>`).join('')}
      <p id="check-error" class="error" role="alert"></p>
      ${review ? '' : '<button class="button" type="submit">Check my answers</button>'}
    </form>
    <section id="check-result" class="card check-result" aria-labelledby="result-h"${review ? '' : ' hidden'}>
      <h2 id="result-h" tabindex="-1">${last ? `${last.score} of ${last.of}` : ''}</h2>
      <div class="check-result-body">${last ? resultBody(last, share) : ''}</div>
    </section>
    <p class="actions">${review ? `<a class="button" href="#/checks/move${check.move}">Try it again</a> ` : ''}${next ? `<a class="button quiet" href="#/checks/move${next.move}">Next: move ${next.move}</a> ` : ''}<a class="button quiet" href="#/checks">All checks, and every try</a></p>`;
}

// The score as a ring that fills, with the words beside it; the ring is a picture of the words, and hidden from
// screen readers.
export function resultBody(t, share) {
  const ok = t.score >= passMark(share, t.of);
  const pct = Math.round((100 * t.score) / t.of);
  return `
    <div class="score">
      <svg class="score-ring${ok ? ' pass' : ''}" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" focusable="false">
        <circle class="score-track" cx="32" cy="32" r="26"></circle>
        <circle class="score-fill" cx="32" cy="32" r="26" pathLength="100" stroke-dasharray="${pct} 100" transform="rotate(-90 32 32)"></circle>
      </svg>
      <p class="score-words">${ok ? '<span class="pill now arrive">Passed</span>' : '<span class="pill arrive">Not yet a pass</span>'} ${ok ? 'Well done.' : `${passMark(share, t.of)} right is a pass. Each answer below links back to where we learn it, so let's read those and try again.`}</p>
    </div>`;
}

// ---------- behaviour ----------

function markQuestion(fs, q, pick) {
  const choices = fs.querySelectorAll('.choice');
  const right = choices[q.answer];
  right?.classList.add('is-answer', 'arrive');
  right?.querySelector('.choice-name').insertAdjacentHTML('beforeend', ' <span class="pill answer-pill arrive">The answer</span>');
  if (pick >= 0 && pick !== q.answer) choices[pick]?.querySelector('.choice-name').insertAdjacentHTML('beforeend', ' <span class="pill arrive">Yours</span>');
  const ok = pick === q.answer;
  const box = fs.querySelector('.check-feedback');
  const missed = pick >= 0 && !ok ? q.options[pick].whyNot : '';
  box.innerHTML = `
    <p class="check-verdict ${ok ? 'right' : 'wrong'}">${ok ? 'Right.' : `Not quite. The answer is ${letter(q.answer)}.`}</p>
    ${q.why ? `<p>${inline(q.why)}</p>` : ''}
    ${missed ? `<p><span class="field">Why ${letter(pick)} misses:</span> ${inline(missed)}</p>` : ''}
    ${q.taught ? `<p><a href="${q.taught}">Where we learn this</a>${q.from ? ` <span class="check-from">${inline(q.from)}</span>` : ''}</p>` : ''}`;
  box.hidden = false;
  box.classList.add('arrive');
  fs.disabled = true;
  fs.classList.add(ok ? 'is-right' : 'is-wrong');
}

export async function wireChecks(main, ctx) {
  const form = main.querySelector('#check-form');
  if (!form) return;
  const n = Number(form.dataset.move);
  const { checks: list, share } = await loadChecks();
  const check = list.find((c) => c.move === n);
  if (!check) return;

  // Looking back at the last try: mark it as it was, and save nothing.
  if (form.dataset.review) {
    let picks = [];
    try { picks = JSON.parse(form.dataset.review); } catch { picks = []; }
    check.questions.forEach((q, k) => {
      const fs = form.querySelector(`[data-q="${k}"]`);
      const input = fs.querySelector(`input[value="${picks[k]}"]`);
      if (input) input.checked = true;
      markQuestion(fs, q, Number.isInteger(picks[k]) ? picks[k] : -1);
    });
    return;
  }

  // A choice fills with colour as it is made, as on the slides (v0.35).
  form.addEventListener('change', (e) => {
    const input = e.target.closest('input[type=radio]');
    if (!input) return;
    for (const c of input.closest('fieldset').querySelectorAll('.choice')) c.classList.remove('chose');
    input.closest('.choice').classList.add('chose');
    main.querySelector('#check-error').textContent = '';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const picks = check.questions.map((_, k) => {
      const c = form.querySelector(`input[name="q${k}"]:checked`);
      return c ? Number(c.value) : -1;
    });
    const gap = picks.indexOf(-1);
    if (gap >= 0) {
      const left = picks.filter((p) => p < 0).length;
      main.querySelector('#check-error').textContent = `Please answer question ${gap + 1} before we check${left > 1 ? `, and ${left - 1} more after it` : ''}.`;
      form.querySelector(`[data-q="${gap}"] input`)?.focus();
      return;
    }
    const entry = { at: new Date().toISOString(), score: scoreOf(check, picks), of: check.questions.length, picks, v: check.v };
    saveTry(n, entry);
    check.questions.forEach((q, k) => markQuestion(form.querySelector(`[data-q="${k}"]`), q, picks[k]));
    form.querySelector('button[type=submit]')?.remove();
    const result = main.querySelector('#check-result');
    result.querySelector('#result-h').textContent = `${entry.score} of ${entry.of}`;
    result.querySelector('.check-result-body').innerHTML = `${resultBody(entry, share)}<p class="status" role="status">Saved on this phone, with today's date.</p><p class="actions"><button class="button quiet" type="button" data-again>Try it again</button></p>`;
    result.querySelector('[data-again]').addEventListener('click', () => ctx && ctx.rerender());
    result.hidden = false;
    result.classList.add('arrive');
    const actions = main.querySelector('p.actions');
    actions?.insertAdjacentHTML('afterbegin', `<a class="button" href="#/checks/move${n}/review">Look back at this try</a> `);
    result.querySelector('#result-h').focus();
  });
}
