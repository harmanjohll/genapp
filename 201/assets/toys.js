// Toy problems (v0.41): small scored problems on made up material, written in content/toys.md.
// Screens: #/toys (every toy, its best score, and a dated line for every try), #/toys/<id> (one toy),
//          #/toys/<id>/review (the last try, marked as it was).
//
// Two kinds. A sort asks where each item goes, among the bins the toy names ("Goes:" counts from 1). A flag shows a
// draft line by line, and asks which lines we would change: a line with "Change:" needed changing, and a line with
// "Fine:" did not. Each item says why, and each toy links back to the slide where we learn it.
//
// Every try is kept on this phone only, under 201:toys: { <id>: [{ at, score, of, picks, v }] }, as the knowledge
// checks keep theirs. For a sort, picks holds the bin chosen for each item; for a flag, 1 for a line marked to change.
// Nothing here leaves the phone, and nobody else sees it (decision 53).

import { esc, inline, render as renderMd, sections } from './md.js';
import { loadSchedule, moveLabel, text } from './schedule.js';
import { toyKept as kept, best, passMark, day, time, scoreText } from './tries.js';
import { resultBody } from './checks.js';

const mark = (s) => [...String(s)].reduce((h, c) => ((h * 33) ^ c.charCodeAt(0)) >>> 0, 5381).toString(36);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const draftTag = (fields) => (/provisional/i.test(fields.status || '') ? '<p class="tag">Draft</p>' : '');
const HEAD = /^(Id|Move|Kind|Bins|Lines|Taught in|Time):\s*(.+)$/;

function parseToy(sec) {
  const [head, ...blocks] = sec.body.split(/^###\s+/m);
  const f = {};
  const lede = [];
  for (const line of head.replace(/\r/g, '').split('\n')) {
    const m = line.match(HEAD);
    if (m) f[m[1].toLowerCase()] = m[2].trim();
    else lede.push(line);
  }
  const kind = ['sort', 'flag'].includes(f.kind) ? f.kind : '';
  const bins = kind === 'sort' ? (f.bins || '').split('|').map((b) => b.trim()).filter(Boolean) : ['Fine as it is', 'Change it'];
  const items = blocks.map((b) => {
    const lines = b.replace(/\r/g, '').split('\n');
    const g = {};
    for (const l of lines.slice(1)) {
      const m = l.match(/^(Goes|Why|Fine|Change):\s*(.+)$/);
      if (m) g[m[1].toLowerCase()] = m[2].trim();
    }
    const itemText = lines[0].trim();
    if (!itemText) return null;
    if (kind === 'flag') return g.change ? { text: itemText, answer: 1, why: g.change } : { text: itemText, answer: 0, why: g.fine || '' };
    const goes = Number(g.goes) - 1;
    return goes >= 0 && goes < bins.length ? { text: itemText, answer: goes, why: g.why || '' } : null;
  }).filter(Boolean);
  const id = /^[a-z][a-z0-9]{0,19}$/.test(f.id || '') ? f.id : '';
  const taught = /^#\/[\w/]*$/.test(f['taught in'] || '') ? f['taught in'] : '';
  if (!id || !kind || items.length < 2 || (kind === 'sort' && bins.length < 2)) return null;
  return { id, move: Number(f.move) || 0, kind, bins, lines: kind === 'flag' ? (f.lines || 'The lines') : '', title: sec.title, lede: renderMd(lede.join('\n')).html, taught, time: f.time || '', items, v: mark(sec.body) };
}

export function parseToys(src) {
  const { intro, list } = sections(src);
  const passLine = intro.match(/^Pass mark:\s*(\d+)\s+of\s+(\d+)\s*$/m);
  const page = renderMd(intro.replace(/^Pass mark:.*$/m, ''));
  const toys = list.map(parseToy).filter(Boolean);
  const share = passLine ? Number(passLine[1]) / Number(passLine[2]) : 0.8;
  return { page, toys, share: share > 0 && share <= 1 ? share : 0.8 };
}

export const loadToys = async () => parseToys(await text('content/toys.md'));
export const toyScore = (toy, picks) => toy.items.reduce((n, it, i) => n + (picks[i] === it.answer ? 1 : 0), 0);

export const toyTries = kept.all;
export const toyTriesFor = (id) => kept.of(id);
export const mergeToyTries = kept.merge;

// The last try, if it was on the toy as it stands, so it can be marked again.
function lastTry(toy) {
  const t = toyTriesFor(toy.id).slice(-1)[0];
  return t && t.v === toy.v && Array.isArray(t.picks) && t.picks.length === toy.items.length ? t : null;
}

const kindLine = (toy) => (toy.kind === 'flag' ? `${plural(toy.items.length, 'line', 'lines')} to read` : `${plural(toy.items.length, 'item', 'items')} to sort`);

export async function toys(rest) {
  const [{ page, toys: list, share }, data] = await Promise.all([loadToys(), loadSchedule().catch(() => null)]);
  const [, id, sub] = (rest || '').match(/^([a-z][a-z0-9]*)(?:\/(review))?$/) || [];
  const toy = list.find((t) => t.id === id);
  if (rest && (!toy || (sub === 'review' && !lastTry(toy)))) {
    return `
      <h1>${toy ? 'Nothing to look back on yet' : 'That toy problem is not here'}</h1>
      <p>${toy ? 'There is no try on this problem to look back on yet. Let\'s try it first.' : 'It may not be written yet. Every toy problem we have is on the list.'}</p>
      <p><a class="button" href="${toy ? `#/toys/${toy.id}` : '#/toys'}">${toy ? 'Try this problem' : 'All toy problems'}</a></p>`;
  }
  return toy ? toyPage(page, list, share, data, toy, sub === 'review') : listPage(page, list, share, data);
}

function listPage(page, list, share, data) {
  const passed = list.filter((t) => { const b = best(toyTriesFor(t.id)); return b && b.score >= passMark(share, b.of); }).length;
  const rows = list.flatMap((t) => toyTriesFor(t.id).map((x) => ({ ...x, title: t.title }))).sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const items = list.map((t) => {
    const mv = data && data.moves[t.move];
    const mine = toyTriesFor(t.id);
    const b = best(mine);
    const ok = b && b.score >= passMark(share, b.of);
    return `
      <li class="example toy-item" data-toy="${t.id}">
        <p class="example-tags">${t.move ? `<span class="move">${esc(mv ? moveLabel(mv) : `Move ${t.move}`)}</span> ` : ''}${kindLine(t)}${ok ? ' <span class="pill now">Passed</span>' : b ? ' <span class="pill">Not yet</span>' : ''}</p>
        <h2><a href="#/toys/${t.id}">${esc(t.title)}</a></h2>
        <p class="check-best">${b ? `Best ${scoreText(b, share)}, on ${day(b.at)}. ${plural(mine.length, 'try', 'tries')} in all.` : `Not tried yet. ${esc(t.time || 'About 5 minutes')}.`}</p>
        ${b && lastTry(t) ? `<p><a href="#/toys/${t.id}/review">Look back at your last try<span class="visually-hidden"> at ${esc(t.title)}</span></a></p>` : ''}
      </li>`;
  }).join('');
  const next = list.find((t) => !toyTriesFor(t.id).length) || list.find((t) => { const b = best(toyTriesFor(t.id)); return !(b && b.score >= passMark(share, b.of)); });
  return `
    ${draftTag(page.fields)}
    <h1>${inline(page.title || 'Shall we try a few toy problems?')}</h1>
    <div class="prose">${page.html}</div>
    <p class="checks-count">${passed === list.length && list.length ? `All ${list.length} toy problems passed. Well done.` : `${passed} of ${list.length} toy problems passed.`}</p>
    <ol class="examples checks-list">${items}</ol>
    <section aria-labelledby="tries-h">
      <h2 id="tries-h">Every try, newest first</h2>
      ${rows.length ? `
      <table class="tries">
        <thead><tr><th scope="col">When</th><th scope="col">Problem</th><th scope="col">Score</th></tr></thead>
        <tbody>${rows.map((t) => `
          <tr><td>${day(t.at)}${time(t.at) ? `, ${time(t.at)}` : ''}</td><td>${esc(t.title)}</td><td>${scoreText(t, share)}</td></tr>`).join('')}
        </tbody>
      </table>` : '<p>No tries yet. The first is a tap away, and it takes about five minutes.</p>'}
      ${next ? `<p class="actions"><a class="button" href="#/toys/${next.id}">${toyTriesFor(next.id).length ? 'Try this one again' : rows.length ? 'Try the next one' : 'Start with the first one'}<span class="visually-hidden">: ${esc(next.title)}</span></a></p>` : ''}
    </section>
    <p><a href="#/checks">The knowledge checks, five questions for each move</a></p>
    <p><a href="#/record">Your record: the checks, the toy problems, the practice tasks, your plans and your showcase, together</a></p>
    <details class="how">
      <summary>How the toy problems work</summary>
      <p>Each try is kept on this phone, with its date, time and score, and the list above shows every one. Your best score stands, so a later try can only add to it.</p>
      <p>The problems come from <code>content/toys.md</code>, and every one uses made up or public material. Each answer says why, and each problem links back to the slide where we learn it.</p>
      <p>Nobody else sees these scores. Start afresh clears them, along with everything else on this phone.</p>
    </details>`;
}

function sortItems(toy) {
  return toy.items.map((it, k) => `
      <fieldset class="poll check-q toy-q" data-q="${k}" id="q${k + 1}">
        <legend><span class="check-n">${k + 1} of ${toy.items.length}</span> ${inline(it.text)}</legend>
        ${toy.bins.map((b, j) => `
        <label class="choice"><input type="radio" name="q${k}" value="${j}"> <span class="choice-name">${esc(b)}</span></label>`).join('')}
        <div class="check-feedback" hidden></div>
      </fieldset>`).join('');
}

function flagItems(toy) {
  return `
      <fieldset class="toy-letter" data-letter>
        <legend>${esc(toy.lines)}: tap each line you would change</legend>
        ${toy.items.map((it, k) => `
        <div class="flag-row" data-q="${k}">
          <label class="flag-line"><input type="checkbox" name="q${k}" value="1"> <span class="flag-text">${inline(it.text)}</span></label>
          <div class="check-feedback" hidden></div>
        </div>`).join('')}
      </fieldset>`;
}

function toyPage(page, list, share, data, toy, review) {
  const mv = data && data.moves[toy.move];
  const mine = toyTriesFor(toy.id);
  const b = best(mine);
  const last = review ? lastTry(toy) : null;
  const of = toy.items.length;
  const next = list[list.indexOf(toy) + 1];
  return `
    ${draftTag(page.fields)}
    <p class="eyebrow">${review ? 'Your last try' : 'Toy problem'}${toy.move ? ` on ${esc(mv ? moveLabel(mv) : `move ${toy.move}`)}` : ''}</p>
    <h1>${esc(toy.title)}</h1>
    <div class="prose">${toy.lede}</div>
    <p class="lede">${review && last
      ? `You tried this on ${day(last.at)}${time(last.at) ? `, at ${time(last.at)}` : ''}, and scored ${scoreText(last, share)}. Here is each one, with why.`
      : `${esc(toy.time || 'About 5 minutes')}. ${passMark(share, of)} of ${of} right is a pass, and we can try again as often as we like.`}</p>
    ${!review && b ? `<p class="check-best">Your best so far is ${scoreText(b, share)}, on ${day(b.at)}.</p>` : ''}
    <form id="toy-form" novalidate data-toy="${toy.id}" data-kind="${toy.kind}"${last ? ` data-review="${esc(JSON.stringify(last.picks))}"` : ''}>
      ${toy.kind === 'flag' ? flagItems(toy) : sortItems(toy)}
      <p id="check-error" class="error" role="alert"></p>
      ${review ? '' : `<button class="button" type="submit">${toy.kind === 'flag' ? 'Check my changes' : 'Check my sort'}</button>`}
    </form>
    <section id="check-result" class="card check-result" aria-labelledby="result-h"${review ? '' : ' hidden'}>
      <h2 id="result-h" tabindex="-1">${last ? `${last.score} of ${last.of}` : ''}</h2>
      <div class="check-result-body">${last ? resultFor(toy, last, share) : ''}</div>
    </section>
    <p class="actions">${review ? `<a class="button" href="#/toys/${toy.id}">Try it again</a> ` : ''}${next ? `<a class="button quiet" href="#/toys/${next.id}">Next: ${esc(next.title)}</a> ` : ''}<a class="button quiet" href="#/toys">All toy problems, and every try</a></p>`;
}

// The result: the ring and the words, then for a flag what was found, and for a sort a board of where each one goes.
function resultFor(toy, t, share) {
  const picks = t.picks || [];
  let more = '';
  if (toy.kind === 'flag') {
    const toChange = toy.items.filter((it) => it.answer === 1).length;
    const found = toy.items.filter((it, k) => it.answer === 1 && picks[k] === 1).length;
    const extra = toy.items.filter((it, k) => it.answer === 0 && picks[k] === 1).length;
    more = `<p class="toy-found">You found ${found} of the ${toChange} lines to change${extra ? `, and marked ${plural(extra, 'line', 'lines')} that ${extra === 1 ? 'was' : 'were'} fine` : ', and left every fine line alone'}.</p>`;
  } else {
    more = `
      <h3>Where each one goes</h3>
      <div class="toy-board">${toy.bins.map((bin, j) => `
        <section class="toy-bin" aria-label="${esc(bin)}">
          <h4>${esc(bin)}</h4>
          <ul>${toy.items.map((it, k) => (it.answer === j ? `<li class="${picks[k] === j ? 'is-right' : 'is-wrong'}">${inline(it.text)}${picks[k] === j ? '' : `<span class="toy-yours"> You put it under ${esc(toy.bins[picks[k]] || 'nothing')}.</span>`}</li>` : '')).join('')}</ul>
        </section>`).join('')}
      </div>`;
  }
  return `${resultBody(t, share, 'Each answer below says why, and the link under it goes back to where we learn it, so let\'s read those and try again.')}${more}${toy.taught ? `<p><a href="${toy.taught}">Where we learn this</a></p>` : ''}`;
}

// ---------- behaviour ----------

function markSort(fs, it, pick) {
  const choices = fs.querySelectorAll('.choice');
  choices[it.answer]?.classList.add('is-answer', 'arrive');
  choices[it.answer]?.querySelector('.choice-name').insertAdjacentHTML('beforeend', ' <span class="pill answer-pill arrive">The answer</span>');
  if (pick >= 0 && pick !== it.answer) choices[pick]?.querySelector('.choice-name').insertAdjacentHTML('beforeend', ' <span class="pill arrive">Yours</span>');
  const ok = pick === it.answer;
  const box = fs.querySelector('.check-feedback');
  box.innerHTML = `<p class="check-verdict ${ok ? 'right' : 'wrong'}">${ok ? 'Right.' : 'Not quite.'}</p>${it.why ? `<p>${inline(it.why)}</p>` : ''}`;
  box.hidden = false;
  box.classList.add('arrive');
  fs.disabled = true;
  fs.classList.add(ok ? 'is-right' : 'is-wrong');
}

function markFlag(row, it, pick) {
  const flagged = pick === 1;
  const ok = flagged === (it.answer === 1);
  const verdict = it.answer === 1
    ? (flagged ? 'Right, this needed changing.' : 'This one needed changing.')
    : (flagged ? 'This line was fine as it was.' : 'Fine as it is.');
  row.classList.toggle('flagged', flagged);
  row.classList.add(ok ? 'is-right' : 'is-wrong', it.answer === 1 ? 'is-change' : 'is-fine', 'arrive');
  const box = row.querySelector('.check-feedback');
  if (it.answer === 0 && !flagged) return;   // a fine line left alone needs no word from us
  box.innerHTML = `<p class="check-verdict ${ok ? 'right' : 'wrong'}">${verdict}</p>${it.why && (it.answer === 1 || flagged) ? `<p>${inline(it.why)}</p>` : ''}`;
  box.hidden = false;
  box.classList.add('arrive');
}

function markAll(form, toy, picks) {
  if (toy.kind === 'flag') {
    toy.items.forEach((it, k) => markFlag(form.querySelector(`[data-q="${k}"]`), it, picks[k]));
    form.querySelector('[data-letter]').disabled = true;
  } else {
    toy.items.forEach((it, k) => markSort(form.querySelector(`[data-q="${k}"]`), it, picks[k]));
  }
}

export async function wireToys(main, ctx) {
  const form = main.querySelector('#toy-form');
  if (!form) return;
  const { toys: list, share } = await loadToys();
  const toy = list.find((t) => t.id === form.dataset.toy);
  if (!toy) return;

  // Looking back at the last try: mark it as it was, and save nothing.
  if (form.dataset.review) {
    let picks = [];
    try { picks = JSON.parse(form.dataset.review); } catch { picks = []; }
    toy.items.forEach((_, k) => {
      const input = toy.kind === 'flag' ? (picks[k] === 1 ? form.querySelector(`input[name="q${k}"]`) : null) : form.querySelector(`input[name="q${k}"][value="${picks[k]}"]`);
      if (input) input.checked = true;
    });
    markAll(form, toy, picks);
    return;
  }

  // A choice fills with colour as it is made, and a line marked to change is struck through in colour.
  form.addEventListener('change', (e) => {
    const input = e.target.closest('input');
    if (!input) return;
    if (input.type === 'radio') {
      for (const c of input.closest('fieldset').querySelectorAll('.choice')) c.classList.remove('chose');
      input.closest('.choice').classList.add('chose');
    } else {
      input.closest('.flag-row').classList.toggle('flagged', input.checked);
    }
    main.querySelector('#check-error').textContent = '';
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const picks = toy.items.map((_, k) => {
      if (toy.kind === 'flag') return form.querySelector(`input[name="q${k}"]`).checked ? 1 : 0;
      const c = form.querySelector(`input[name="q${k}"]:checked`);
      return c ? Number(c.value) : -1;
    });
    const gap = picks.indexOf(-1);
    if (gap >= 0) {
      const left = picks.filter((p) => p < 0).length;
      main.querySelector('#check-error').textContent = `Please place number ${gap + 1} before we check${left > 1 ? `, and ${left - 1} more after it` : ''}.`;
      form.querySelector(`[data-q="${gap}"] input`)?.focus();
      return;
    }
    const entry = { at: new Date().toISOString(), score: toyScore(toy, picks), of: toy.items.length, picks, v: toy.v };
    kept.save(toy.id, entry);
    markAll(form, toy, picks);
    form.querySelector('button[type=submit]')?.remove();
    const result = main.querySelector('#check-result');
    result.querySelector('#result-h').textContent = `${entry.score} of ${entry.of}`;
    result.querySelector('.check-result-body').innerHTML = `${resultFor(toy, entry, share)}<p class="status" role="status">Saved on this phone, with today's date.</p><p class="actions"><button class="button quiet" type="button" data-again>Try it again</button></p>`;
    result.querySelector('[data-again]').addEventListener('click', () => ctx && ctx.rerender());
    result.hidden = false;
    result.classList.add('arrive');
    result.querySelector('p.actions').insertAdjacentHTML('afterbegin', `<a class="button" href="#/toys/${toy.id}/review">Look back at this try</a> `);
    result.querySelector('#result-h').focus();
  });
}
