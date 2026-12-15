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
// Nothing here leaves the phone, and nobody else sees it (decision 51). The list, the tries, the result and the look
// back are shared with the toy problems, in scored.js (v0.49).

import { store } from './store.js';
import { esc, inline, render as renderMd, sections } from './md.js';
import { loadSchedule, moveLabel, text, formatDate } from './schedule.js';
import { makeTries, best, passMark } from './tries.js';
import { mark, plural, draftTag, passed, lastTryOn, standPill, bestLine, countLine, triesSection, ledeLine, bestSoFar, resultBody, reviewPicks, choose, allPicked, showResult, halfway, restorePicks } from './scored.js';

export { resultBody };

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
    const move = Number((sec.title.match(/^(?:Step|Move)\s+(\d)\s*$/) || [])[1]) || 0;
    const questions = sec.body.split(/^###\s+/m).slice(1).map(parseQuestion).filter(Boolean);
    return { move, questions, v: mark(sec.body) };
  }).filter((c) => c.move && c.questions.length);
  // The pass mark is a share: 4 of 5 means four fifths of a check's questions, rounded up.
  const share = passLine ? Number(passLine[1]) / Number(passLine[2]) : 0.8;
  return { page, checks, share: share > 0 && share <= 1 ? share : 0.8 };
}

export const scoreOf = (check, picks) => check.questions.reduce((n, q, i) => n + (picks[i] === q.answer ? 1 : 0), 0);

export const loadChecks = async () => parseChecks(await text('content/checks.md'));

// Every try is kept as the toy problems keep theirs, in tries.js (v0.41).
const kept = makeTries('checks', (k) => /^move[1-5]$/.test(k));
export const tries = kept.all;
const triesFor = (n) => kept.of(`move${n}`);
export const mergeTries = kept.merge;
const saveTry = (n, entry) => kept.save(`move${n}`, entry);
export { best, passMark };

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
      <p><a class="button" href="${check ? `#/checks/move${n}` : '#/checks'}">${check ? `Take the check on step ${n}` : 'All checks'}</a></p>`;
  }
  return check ? checkPage(page, list, share, data, check, sub === 'review') : listPage(page, list, share, data);
}

// The last try, if it was on the questions as they stand, so it can be marked again.
const lastTry = (check) => lastTryOn(triesFor(check.move), check.v, check.questions.length);

function listPage(page, list, share, data) {
  const done = list.filter((c) => passed(triesFor(c.move), share)).length;
  const rows = list.flatMap((c) => triesFor(c.move).map((t) => ({ ...t, what: `Step ${c.move}` })));
  const items = list.map((c) => {
    const mv = data && data.moves[c.move];
    const mine = triesFor(c.move);
    const when = sessionFor(data, c.move);
    return `
      <li class="example check-item" data-move="${c.move}">
        <p class="example-tags"><span class="move">${esc(mv ? moveLabel(mv) : `Step ${c.move}`)}</span> ${plural(c.questions.length, 'question', 'questions')}${standPill(mine, share)}</p>
        <h2><a href="#/checks/move${c.move}">${esc(mv ? mv.question : `Step ${c.move}`)}</a></h2>
        ${bestLine(mine, share, `Not tried yet${when ? `. Best taken ${when}` : ''}.`)}
        ${lastTry(c) ? `<p><a href="#/checks/move${c.move}/review">Look back at your last try<span class="visually-hidden"> on step ${c.move}</span></a></p>` : ''}
      </li>`;
  }).join('');
  const next = list.find((c) => !triesFor(c.move).length) || list.find((c) => !passed(triesFor(c.move), share));
  return `
    ${draftTag(page.fields)}
    <h1>${inline(page.title || 'How sure are we of each step?')}</h1>
    <div class="prose">${page.html}</div>
    <p class="checks-count">${countLine(done, list.length, 'checks')} The pass mark is ${passMark(share, 5)} of 5.</p>
    <ol class="examples checks-list">${items}</ol>
    ${triesSection(rows, share, 'Check', next ? `<p class="actions"><a class="button" href="#/checks/move${next.move}">${triesFor(next.move).length ? 'Try' : 'Take'} the check on step ${next.move}</a></p>` : '')}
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
  const last = review ? lastTry(check) : null;
  const of = check.questions.length;
  const i = list.indexOf(check);
  const next = list[i + 1];
  return `
    ${draftTag(page.fields)}
    <p class="eyebrow">${review ? 'Your last try' : 'Knowledge check'} on ${esc(mv ? moveLabel(mv) : `step ${check.move}`)}</p>
    <h1>${esc(mv ? mv.question : `Step ${check.move}`)}</h1>
    <p class="lede">${ledeLine(last, share, 'took this', `${plural(of, 'question', 'questions')}, about ${Math.max(3, of)} minutes. ${passMark(share, of)} right is a pass, and we can try again as often as we like.`, 'answer')}</p>
    ${review ? '' : bestSoFar(mine, share)}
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
    <p class="actions">${review ? `<a class="button" href="#/checks/move${check.move}">Try it again</a> ` : ''}${next ? `<a class="button quiet" href="#/checks/move${next.move}">Next: step ${next.move}</a> ` : ''}<a class="button quiet" href="#/checks">All checks, and every try</a></p>`;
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
    ${q.taught ? `<p><a href="${q.taught}">Where we learn this</a></p>${q.from ? `<p class="check-from">${inline(q.from)}</p>` : ''}` : ''}`;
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
    const picks = reviewPicks(form);
    check.questions.forEach((q, k) => {
      const fs = form.querySelector(`[data-q="${k}"]`);
      const input = fs.querySelector(`input[value="${picks[k]}"]`);
      if (input) input.checked = true;
      markQuestion(fs, q, Number.isInteger(picks[k]) ? picks[k] : -1);
    });
    return;
  }

  const picksNow = () => check.questions.map((_, k) => {
    const c = form.querySelector(`input[name="q${k}"]:checked`);
    return c ? Number(c.value) : -1;
  });

  // Picks from a try cut short come back as they were (v0.120).
  const where = `checks/move${n}`;
  const back = halfway.get(where, check.v, check.questions.length);
  if (back) {
    restorePicks(form, back, (k, p) => {
      const input = p >= 0 ? form.querySelector(`input[name="q${k}"][value="${p}"]`) : null;
      if (!input) return;
      input.checked = true;
      choose(input);
    });
  }

  // A choice fills with colour as it is made, as on the slides (v0.35).
  form.addEventListener('change', (e) => {
    const input = e.target.closest('input[type=radio]');
    if (!input) return;
    choose(input);
    main.querySelector('#check-error').textContent = '';
    const picks = picksNow();
    halfway.put(where, check.v, picks, picks.some((p) => p >= 0));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const picks = picksNow();
    if (!allPicked(main, form, picks, 'answer question')) return;
    const entry = { at: new Date().toISOString(), score: scoreOf(check, picks), of: check.questions.length, picks, v: check.v };
    saveTry(n, entry);
    halfway.drop(where);
    check.questions.forEach((q, k) => markQuestion(form.querySelector(`[data-q="${k}"]`), q, picks[k]));
    showResult(main, form, ctx, entry, resultBody(entry, share), `#/checks/move${n}/review`);
  });
}
