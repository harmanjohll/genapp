// Practice tasks: one small, safe task for each move, written in content/practice.md.
// Screens: #/practice (every task), #/practice/move<n> (one task).
//
// A task's fields sit at the top of its section (Move, Time, From, File, Safe data, Real work, Pairs with,
// Checked, Done when, Answer); the rest is its steps. A quoted line ("> ") is text to paste, and gets a Copy button.
// Steps may end with a "### Go further" part, for a leader who finishes early (v0.46); it shows folded, after the
// task's finish line, so it never crowds the task itself. Its first line may give its Time (v0.90).
// #/practice/move<n>/further opens the task at that part, unfolded, as the last thing Today offers on a step.
// Arriving there, a screen reader starts at the part, so its summary names the task, out of sight (v0.96, audit 93, F91).
// #/practice/move<n>/done opens the task at its tick, for a leader who did it elsewhere and comes back through Today
// (v0.154, audit 153, F134): the tick was three to four screens down. The bar for done stays in sight above it.
// Whether a leader has tried a task, and the day a Go further part was first opened, are kept on this phone only.

import { store } from './store.js';
import { esc, inline, render as renderMd, sections, key } from './md.js';
import { loadSchedule, moveLabel, text } from './schedule.js';
import { passOn, wirePass, newHere } from './pass.js';

const KEYS = new Set(['move', 'step', 'time', 'from', 'file', 'safe data', 'real work', 'pairs with', 'checked', 'done when', 'answer']);
const FIELD = /^([A-Z][A-Za-z ]{0,30}):\s+(.+)$/;

export const loadPractice = async () => parsePractice(await text('content/practice.md'));

// The training switch is its own part of the intro, under a ### heading, so every task can show it: Today links to a
// task, not the list, and a leader starting from Today never saw it (v0.81). Its first paragraph shows; the rest folds.
function trainingSwitch(intro) {
  const m = intro.match(/^###\s+(.+)$/m);
  if (!m) return { lead: intro, train: null };
  const html = renderMd(intro.slice(m.index + m[0].length)).html.trim();
  // The paragraphs before the list show: why, and our tools to open (v0.86). Where each switch sits folds away.
  const first = (html.match(/^(?:<p>[\s\S]*?<\/p>\s*)+/) || [''])[0].trim();
  return { lead: intro.slice(0, m.index), train: { title: m[1].trim(), first, rest: html.slice(first.length).trim() } };
}

export function parsePractice(src) {
  const { intro: whole, list } = sections(src);
  const { lead: intro, train } = trainingSwitch(whole);
  const page = { ...renderMd(intro), train };
  const tasks = list.map((s) => {
    const f = {};
    const lines = s.body.split('\n');
    let i = 0;
    for (; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const m = lines[i].match(FIELD);
      if (!m || !KEYS.has(m[1].trim().toLowerCase())) break;
      f[key(m[1])] = m[2].trim();
    }
    const file = /^practice\/[a-z0-9_]+\.(csv|txt)$/.test(f.file || '') ? f.file : '';
    const [steps, rest = ''] = lines.slice(i).join('\n').split(/^###\s+Go further\s*$/m);
    const time = rest.match(/^\s*Time:\s+(.+)/);   // the part's first line, if it gives one
    const further = (time ? rest.slice(time[0].length) : rest).trim();
    return { ...f, title: s.title, move: Number(f.move) || 0, file, html: renderMd(steps).html, further: further ? renderMd(further).html : '', furtherTime: further && time ? time[1].trim() : '' };
  }).filter((t) => t.move);
  return { page, tasks };
}

const tried = () => {
  const t = store.get('practice', {});
  return t && typeof t === 'object' ? t : {};
};
// The day each Go further part was first opened, so Today moves on to something new (v0.90, audit 88, F84).
const opened = () => {
  const t = store.get('further', {});
  return t && typeof t === 'object' ? t : {};
};
export const furtherOpened = (n) => /^\d{4}-\d{2}-\d{2}$/.test(opened()[n] || '');

const draftTag = (fields) => (/provisional/i.test(fields.status || '') ? '<p class="tag">Draft</p>' : '');
const line = (label, value) => (value ? `<p><span class="field">${label}</span> ${inline(value)}</p>` : '');
// The training switch: a heading, one line, and where the switch is in each tool, folded until asked for.
const train = (t, h) => (t ? `
      <${h} id="train-h">${inline(t.title)}</${h}>
      ${t.first}
      ${t.rest ? `<details class="how train-tools"><summary>Where the switch is, in each tool</summary><div class="prose">${t.rest}</div></details>` : ''}` : '');

export async function practice(rest) {
  const [{ page, tasks }, data] = await Promise.all([loadPractice(), loadSchedule()]);
  const [, num, part] = (rest || '').match(/^move(\d)(?:\/(further|done))?$/) || [];
  const n = Number(num) || 0;
  if (rest && !tasks.some((t) => t.move === n)) {
    return `
      <h1>That practice task is not here</h1>
      <p>It may not be written yet. Every task we have is on the list.</p>
      <p><a class="button" href="#/practice">All practice tasks</a></p>`;
  }
  return n ? taskPage(page, tasks, data, n, part) : listPage(page, tasks, data);
}

function listPage(page, tasks, data) {
  const done = tried();
  const items = tasks.map((t) => {
    const mv = data.moves[t.move];
    return `
      <li class="example task">
        <p class="example-tags">${mv ? `<span class="move">${esc(moveLabel(mv))}</span>` : ''} ${esc(t.time || '')}${done[t.move] ? ' <span class="pill now">Tried</span>' : ''}</p>
        <h2><a href="#/practice/move${t.move}">${inline(t.title)}</a></h2>
        ${line('Safe data:', t['safe data'])}
      </li>`;
  }).join('');
  return `
    ${draftTag(page.fields)}
    <h1>${inline(page.title || 'Practice tasks')}</h1>
    <div class="prose">${page.html}</div>
    ${page.train ? `<section class="card data-line train" aria-labelledby="train-h">${train(page.train, 'h2')}</section>` : ''}
    <ol class="examples">${items}</ol>
    <p class="actions"><a class="button" href="#/today">Back to today</a> <a class="button quiet" href="#/read/course/data">Where our data goes</a></p>`;
}

function taskPage(page, tasks, data, n, part) {
  const further = part === 'further';
  const done = part === 'done';
  const t = tasks.find((x) => x.move === n);
  const mv = data.moves[n];
  const i = tasks.indexOf(t);
  const next = tasks[i + 1];
  const name = t.file ? t.file.split('/').pop() : '';
  return `
    ${newHere('task')}
    ${draftTag(page.fields)}
    <p class="eyebrow">Practice for ${esc(mv ? moveLabel(mv) : `step ${n}`)}${t.time ? `, ${esc(t.time.charAt(0).toLowerCase() + t.time.slice(1))}` : ''}</p>
    <h1>${inline(t.title)}</h1>
    ${mv ? `<p class="lede">${esc(mv.question)}</p>` : ''}
    <section class="card data-line" aria-labelledby="data-h">
      <h2 id="data-h">Which data is safe here?</h2>
      ${line('Safe to use:', t['safe data'])}
      ${line('The real version:', t['real work'])}
      ${train(page.train, 'h3')}
    </section>
    ${t.file ? `
      <section class="card" aria-labelledby="file-h">
        <h2 id="file-h">The made up file</h2>
        <p class="actions"><a class="button quiet" href="content/${esc(t.file)}" download="${esc(name)}">Download ${esc(name)}</a> <button class="button quiet" type="button" data-copy-file="${esc(t.file)}">Copy it to paste</button></p>
      </section>` : ''}
    <section aria-labelledby="steps-h">
      <h2 id="steps-h">What we do</h2>
      <div class="prose task-steps">${t.html}</div>
    </section>
    ${t.answer ? `
      <details class="how">
        <summary>Open this after you have checked</summary>
        <p>${inline(t.answer)}</p>
      </details>` : ''}
    <section class="card next" aria-labelledby="done-h"${done ? ' data-arrive' : ''}>
      <h2 id="done-h">When is it done?</h2>
      <p id="done-when">${inline(t['done when'] || 'When you have tried it once, and noticed what you would check next time.')}</p>
      <label class="choice"><input type="checkbox" data-tried="${n}" aria-describedby="done-when"${tried()[n] ? ' checked' : ''}> <span class="choice-name">I have tried this${done ? `<span class="visually-hidden">: ${inline(t.title)}</span>` : ''}</span></label>
      <p id="practice-status" class="status" role="status"></p>
      <p><a href="#/journal/log">Take two minutes for a learning log about it</a></p>
      <p><a href="#/checks/move${n}">Then check yourself on this step, in five questions</a></p>
    </section>
    ${t.further ? `
      <details class="how further" data-further="${n}"${further ? ' open data-arrive' : ''}>
        <summary>Want to go further?${t.furtherTime ? ` ${esc(t.furtherTime)}.` : ''}${further ? `<span class="visually-hidden"> More on the task ${inline(t.title)}.</span>` : ''}</summary>
        <div class="prose task-steps">${t.further}</div>
      </details>` : ''}
    ${line('Pairs with:', t['pairs with'])}
    ${t.checked ? `<p class="checked">Checked ${esc(t.checked)}</p>` : ''}
    ${line('From:', t.from)}
    <p class="visually-hidden" id="copy-note" role="status"></p>
    ${passOn('task', `#/practice/move${n}`)}
    <p class="actions">${next ? `<a class="button" href="#/practice/move${next.move}">Next: ${inline(next.title)}</a> ` : ''}<a class="button${next ? ' quiet' : ''}" href="#/practice">All practice tasks</a></p>`;
}

// ---------- behaviour ----------

async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function wirePractice(main) {
  wirePass(main);
  const note = main.querySelector('#copy-note');
  const say = (msg) => { if (note) note.textContent = msg; };

  // Once something is copied, our tools sit right under it, one tap each, so a leader need not scroll back up for
  // them (v0.86, audit 83). The links are the ones beside the training switch; nothing goes in the address, since a
  // link that fills an AI's box is a known way in for someone else's words (decision 75).
  const tools = [...main.querySelectorAll('.data-line #train-h ~ p a[target="_blank"]')];
  const openLine = (after) => {
    if (!tools.length || after.nextElementSibling?.matches('.open-tool')) return;
    const box = document.createElement('div');
    box.className = 'open-tool';
    box.innerHTML = '<p>Now open our tool, and paste it in.</p><p class="actions"></p>';
    const row = box.querySelector('.actions');
    tools.forEach((a, i) => {
      const b = a.cloneNode(true);
      b.className = 'button quiet';
      if (i) row.append(' ');
      row.append(b);
    });
    after.after(box);
  };

  // Every quoted block in the steps is text to paste. One that opens "To our colleague:" is a message to send, not a
  // prompt (v0.140, audit 138, F124): its label shows above it and stays out of what we copy, and no AI tool follows.
  const TO = /^To our colleague:\s*/;
  for (const q of main.querySelectorAll('.task-steps blockquote')) {
    const first = q.querySelector('p')?.firstChild;
    const message = first?.nodeType === Node.TEXT_NODE && TO.test(first.textContent.trimStart());
    if (message) {
      first.textContent = first.textContent.trimStart().replace(TO, '');
      q.classList.add('message');
      const to = document.createElement('p');
      to.className = 'message-to';
      to.textContent = 'To our colleague';
      q.before(to);
    }
    const row = document.createElement('p');
    row.className = 'copy-row';
    row.innerHTML = `<button class="button quiet" type="button">${message ? 'Copy the message' : 'Copy<span class="visually-hidden"> the text above</span>'}</button>`;
    q.after(row);
    const b = row.querySelector('button');
    b.addEventListener('click', async () => {
      if (await copy(q.textContent.trim())) {
        b.firstChild.textContent = 'Copied';
        if (message) {
          say('Copied. Paste it into your message to your colleague, and fill in the brackets.');
          return;
        }
        say('Copied. Paste it into the AI tool.');
        openLine(row);
      } else {
        window.getSelection()?.selectAllChildren(q);
        say('This browser would not let us copy. The text is selected; please copy it by hand.');
      }
    });
  }

  main.querySelector('[data-copy-file]')?.addEventListener('click', async (e) => {
    const b = e.currentTarget;
    const body = await text(`content/${b.dataset.copyFile}`).catch(() => '');
    if (body && (await copy(body))) {
      b.textContent = 'Copied';
      say('Copied the whole file. Paste it into the AI tool, then the prompt below.');
      openLine(b.closest('.actions'));
    } else say('This browser would not let us copy. Please download the file instead.');
  });

  // Opening Go further, by a tap or by its own address, notes the day once, so Today stops offering it.
  const more = main.querySelector('details.further');
  const mark = () => {
    const t = opened();
    if (!more.open || t[more.dataset.further]) return;
    t[more.dataset.further] = new Date().toISOString().slice(0, 10);
    store.set('further', t);
  };
  more?.addEventListener('toggle', mark);
  if (more?.open) mark();

  const box = main.querySelector('[data-tried]');
  box?.addEventListener('change', () => {
    const t = tried();
    if (box.checked) t[box.dataset.tried] = new Date().toISOString().slice(0, 10);
    else delete t[box.dataset.tried];
    store.set('practice', t);
    main.querySelector('#practice-status').textContent = box.checked ? 'Well done. Saved on this phone.' : 'Unticked. Saved on this phone.';
  });
}
