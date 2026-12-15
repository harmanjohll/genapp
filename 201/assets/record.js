// Your record (v0.40): everything a leader has done in the course, on this phone, with dates, and a file to keep.
// The toy problems joined it in v0.41, and the certificate, at #/record/certificate, in v0.54.
// Screen: #/record.
//
// It reads what the other screens already keep: practice tasks tried, knowledge check tries, the 30, 60 and 90 day
// plans, the showcase cards and the learning logs. It shows what was done and when, never what was written: no
// journal text, no plan goals, no showcase answers. The file it downloads holds the same, and nothing leaves the phone
// unless the leader sends that file to someone (decision 52).

import { store } from './store.js';
import { esc } from './md.js';
import { loadSchedule, formatDate, showcaseDates, moveLabel } from './schedule.js';
import { loadChecks, tries, best, passMark } from './checks.js';
import { toyKept } from './tries.js';
import { savedPlans } from './plans.js';
import { savedShowcase } from './showcase.js';

const MOVES = [1, 2, 3, 4, 5];
const STAGES = ['30', '60', '90'];
const PLAN_STATUS = { none: 'not started', going: 'under way', done: 'done' };

const pad = (x) => String(x).padStart(2, '0');
const localDay = (iso) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const day = (iso) => (localDay(iso) ? formatDate(localDay(iso)) : '');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// What the record holds, from what this phone keeps. Pure apart from reading the store, so the file and the
// screen say the same.
export function gather(data, share, toyList = []) {
  const group = data && data.groups[store.get('group')];
  const practice = store.get('practice', {}) || {};
  const all = tries();
  const plans = savedPlans();
  const cards = savedShowcase();
  const logs = (Array.isArray(store.get('journal', [])) ? store.get('journal', []) : []).filter((e) => e && e.kind === 'log' && /^\d{4}-\d{2}-\d{2}$/.test(e.date || ''));

  const moves = MOVES.map((n) => {
    const list = (Array.isArray(all[`move${n}`]) ? all[`move${n}`] : []).filter((t) => t && Number.isFinite(t.score) && t.of > 0);
    const b = best(list);
    const tried = /^\d{4}-\d{2}-\d{2}$/.test(practice[n] || '') ? practice[n] : '';
    return {
      n,
      question: (data && data.moves[n] && data.moves[n].question) || '',
      name: (data && data.moves[n] && data.moves[n].name) || '',
      practice: tried,
      check: b ? { best: b, tries: list.length, passed: b.score >= passMark(share, b.of) } : null,
      list,
    };
  });

  const toys = toyList.map((t) => {
    const list = toyKept.of(t.id);
    const b = best(list);
    return { id: t.id, title: t.label ? `${t.label} ${t.title}` : t.title, move: t.move, toy: b ? { best: b, tries: list.length, passed: b.score >= passMark(share, b.of) } : null, list };
  });

  // The showcases a leader is due at: their group's, or every group's if they have not picked one.
  const sessions = group ? group.sessions : (data ? data.order.flatMap((c) => data.groups[c].sessions) : []);
  const shows = STAGES.filter((d) => showcaseDates(sessions)[d]);
  const showcase = (shows.length ? shows : ['30', '90']).map((d) => ({ day: d, card: cards[d] || null }));
  const plan = STAGES.map((d) => ({ day: d, plan: plans[d] || null }));

  const items = [
    ...moves.map((m) => !!m.practice),
    ...moves.map((m) => !!(m.check && m.check.passed)),
    ...toys.map((t) => !!(t.toy && t.toy.passed)),
    ...plan.map((p) => !!(p.plan && p.plan.status === 'done')),
    ...showcase.map((s) => !!s.card),
  ];

  // Everything, by date, newest first.
  const events = [
    ...moves.flatMap((m) => [
      ...(m.practice ? [{ at: m.practice, what: `Tried the practice task for step ${m.n}` }] : []),
      ...m.list.map((t) => ({ at: t.at, what: `Took the knowledge check on step ${m.n}: ${t.score} of ${t.of}, ${t.score >= passMark(share, t.of) ? 'passed' : 'not yet a pass'}` })),
    ]),
    ...toys.flatMap((t) => t.list.map((x) => ({ at: x.at, what: `Tried the toy problem ‘${t.title}’: ${x.score} of ${x.of}, ${x.score >= passMark(share, x.of) ? 'passed' : 'not yet a pass'}` }))),
    ...logs.map((e) => ({ at: e.created || e.date, what: `Wrote a learning log${e.session ? `, for ${e.session}` : ''}` })),
    ...plan.filter((p) => p.plan && p.plan.updated).map((p) => ({ at: p.plan.updated, what: `Updated the day ${p.day} plan: ${PLAN_STATUS[p.plan.status]}, ${p.plan.steps.filter((s) => s.done).length} of ${p.plan.steps.length} actions done` })),
    ...showcase.filter((s) => s.card && s.card.updated).map((s) => ({ at: s.card.updated, what: `Wrote the day ${s.day} showcase card` })),
  ].filter((e) => localDay(e.at)).sort((a, b) => String(b.at).localeCompare(String(a.at)));

  return { group: group ? group.name : '', moves, toys, plan, showcase, logs: logs.length, lastLog: logs.map((e) => e.date).sort().pop() || '', done: items.filter(Boolean).length, of: items.length, events };
}

const checkLine = (m, share) => (m.check
  ? `${m.check.passed ? 'Passed' : 'Not yet a pass'}, best ${m.check.best.score} of ${m.check.best.of} on ${day(m.check.best.at)}, ${plural(m.check.tries, 'try', 'tries')}`
  : 'Not taken yet');
const toyLine = (t) => (t.toy
  ? `${t.toy.passed ? 'Passed' : 'Not yet a pass'}, best ${t.toy.best.score} of ${t.toy.best.of} on ${day(t.toy.best.at)}, ${plural(t.toy.tries, 'try', 'tries')}`
  : 'Not tried yet');
const planLine = (p) => (p.plan ? `${PLAN_STATUS[p.plan.status][0].toUpperCase()}${PLAN_STATUS[p.plan.status].slice(1)}, ${p.plan.steps.filter((s) => s.done).length} of ${p.plan.steps.length} actions done` : 'Not set yet');
const cardLine = (s) => (s.card ? `Written${s.card.updated ? `, last changed on ${day(s.card.updated)}` : ''}${s.card.link ? ', with a link to the build' : ''}` : 'Not written yet');

// ---------- the certificate (v0.54, decision 57) ----------
// Completion only: each of the five moves, with the day its practice task was tried and the day its knowledge check
// was first passed. It shows no score, so it cannot drift towards appraisal. The name is typed on the screen to print,
// and never kept.

// The day a move's check was first passed: the certificate dates the pass, not the best score.
const firstPass = (m, share) => m.list.filter((t) => t.score >= passMark(share, t.of)).map((t) => t.at).sort()[0] || '';

export function completion(r, share) {
  const moves = r.moves.map((m) => {
    const passed = firstPass(m, share);
    return { n: m.n, name: m.name, question: m.question, practice: m.practice, passed, done: !!(m.practice && passed) };
  });
  const count = moves.filter((m) => m.done).length;
  const done = count === moves.length;
  const on = done ? moves.flatMap((m) => [localDay(m.practice), localDay(m.passed)]).sort().pop() : '';
  return { moves, count, done, on };
}

const WORDS = ['None', 'One', 'Two', 'Three', 'Four', 'Five'];

// Five dots, one for each step, filled once it is done.
const dots = (c) => `
    <svg class="cert-dots" viewBox="0 0 250 50" role="img" aria-label="${c.count} of ${c.moves.length} steps done">
      ${c.moves.map((m, i) => `<g class="cert-dot${m.done ? ' is-done' : ''}"><circle cx="${25 + i * 50}" cy="25" r="19"></circle><text x="${25 + i * 50}" y="31" text-anchor="middle">${m.n}</text></g>`).join('')}
    </svg>`;

const certHow = `
    <details class="how">
      <summary>How the certificate works</summary>
      <p>It reads the same record as Your record, so there is nothing to fill in. Each step counts once its practice task is tried and its knowledge check is passed, and the certificate gives the day each was done. The toy problems, the plans and the showcase cards are there to practise and reflect with, and do not count towards it.</p>
      <p>It never shows a score, and it stays apart from appraisal, as everything in this course does. We do not keep the name you type; it stays on the screen until you leave.</p>
      <p>The certificate is made on this phone, so, like the record file, it proves nothing on its own. Until the course has a server, nobody else checks it, and the printout says so.</p>
    </details>`;

function certificate(r, share) {
  const c = completion(r, share);
  const head = '<p class="eyebrow">Yours, on this phone</p>';
  if (!c.done) {
    const todo = (m) => [
      !m.practice && `<a href="#/practice/move${m.n}">try the practice task</a>`,
      !m.passed && `<a href="#/checks/move${m.n}">pass the knowledge check</a>`,
    ].filter(Boolean).join(', then ');
    return `
    ${head}
    <h1>Your certificate, once the five steps are done</h1>
    <p>The certificate records that we have finished the course, with the practice task tried and the knowledge check passed for each of the five steps. ${c.count ? `${WORDS[c.count]} of the five ${c.count === 1 ? 'is' : 'are'} done so far.` : "None is done yet, so let's start with step 1."}</p>
    ${dots(c)}
    <h2>What is left?</h2>
    <ul class="cert-left">
      ${c.moves.filter((m) => !m.done).map((m) => `<li><span class="field">${esc(moveLabel(m))}${m.question ? `. ${esc(m.question)}` : ''}</span> To finish it, ${todo(m)}.</li>`).join('')}
    </ul>
    <p class="actions"><a class="button" href="#/record">Back to your record</a></p>
    ${certHow}`;
  }
  return `
    ${head}
    <h1>Your certificate</h1>
    <p>All five moves are done, and thank you for the work behind each one. Please type your name as it should read, then print the certificate or save it as a PDF.</p>
    <label class="field-label" for="cert-name">Your name, as it should read</label>
    <p id="cert-name-help" class="hint">We do not keep it. It stays on this screen until you leave.</p>
    <input type="text" id="cert-name" name="name" autocomplete="name" spellcheck="false" maxlength="80" aria-describedby="cert-name-help">
    <p class="actions"><button class="button" type="button" data-cert-print>Print, or save as a PDF</button></p>
    <p id="cert-status" class="status" role="status"></p>
    <article class="certificate" aria-labelledby="cert-h">
      <p class="cert-course">AI and Leadership 201</p>
      <h2 id="cert-h">Certificate of completion</h2>
      <p>This records that</p>
      <p class="cert-name is-blank" data-cert-name>Your name</p>
      <p>has completed the five moves of the course, trying each practice task and passing each knowledge check.</p>
      ${dots(c)}
      <table class="cert-moves">
        <tbody>
          ${c.moves.map((m) => `<tr><th scope="row">${esc(moveLabel(m))}</th><td>${m.question ? `<span class="cert-q">${esc(m.question)}</span>` : ''}<span class="cert-when">Practice task tried on ${day(m.practice)}; knowledge check passed on ${day(m.passed)}</span></td></tr>`).join('')}
        </tbody>
      </table>
      <p class="cert-on">Completed on ${day(c.on)}</p>
      <p class="cert-note">Made from the course record on the leader's own phone. It shows the work done, and no scores, and nobody else has checked it.</p>
    </article>
    <p class="actions"><a class="button" href="#/record">Back to your record</a></p>
    ${certHow}`;
}

// The file: plain text, readable on any phone, with what was done and when, and none of what was written.
export function recordText(r, share, now = new Date()) {
  const lines = [
    'AI and Leadership 201: my record',
    `Made on ${day(now.toISOString())} from the course app on my phone.${r.group ? ` ${r.group}.` : ''}`,
    '',
    `Done so far: ${r.done} of ${r.of}.`,
    '',
    ...r.moves.flatMap((m) => [
      `${moveLabel(m)}${m.question ? `. ${m.question}` : ''}`,
      `  Practice task: ${m.practice ? `tried on ${day(m.practice)}` : 'not tried yet'}`,
      `  Knowledge check: ${checkLine(m, share).charAt(0).toLowerCase()}${checkLine(m, share).slice(1)}`,
      '',
    ]),
    ...(r.toys.length ? ['Toy problems', ...r.toys.map((t) => `  ${t.title} ${toyLine(t)}`), ''] : []),
    'Plans',
    ...r.plan.map((p) => `  Day ${p.day}: ${planLine(p).charAt(0).toLowerCase()}${planLine(p).slice(1)}`),
    '',
    'Showcase',
    ...r.showcase.map((s) => `  Day ${s.day} card: ${cardLine(s).charAt(0).toLowerCase()}${cardLine(s).slice(1)}`),
    '',
    `Learning logs: ${r.logs}${r.lastLog ? `, the latest on ${day(r.lastLog)}` : ''}`,
    '',
    'Everything, by date, newest first',
    ...(r.events.length ? r.events.map((e) => `  ${day(e.at)}: ${e.what}`) : ['  Nothing yet']),
    '',
    'This record shows what was done and when. It holds none of what was written in the journal, plans or showcase cards. Anyone can edit a file, so it is a record for me, and for anyone I choose to show it to.',
  ];
  return lines.join('\n') + '\n';
}

// The toy problems' titles come from content/toys.md, loaded with the toy screens only when the record needs them.
async function load() {
  const [{ share }, data, play] = await Promise.all([loadChecks(), loadSchedule().catch(() => null), import('./toys.js').then((m) => m.loadToys()).catch(() => ({ toys: [] }))]);
  return { share, r: gather(data, share, play.toys) };
}

export async function record(rest, ctx) {
  const { share, r } = await load();
  if (rest === 'certificate') return certificate(r, share);
  const cert = completion(r, share);
  const row = (what, status, href, ok) => `<tr><th scope="row"><a href="${href}">${what}</a></th><td>${ok ? '<span class="pill now">Done</span> ' : ''}${esc(status)}</td></tr>`;
  return `
    <p class="eyebrow">Yours, on this phone</p>
    <h1>What have we done so far?</h1>
    <p>Here is everything you have done in the course on this phone, with dates: the practice tasks, the knowledge checks, the toy problems, your plans, your showcase cards and your learning logs. It shows what you did and when, and none of what you wrote.</p>
    <section class="card next record-sum" aria-labelledby="sum-h">
      <h2 id="sum-h">${r.done} of ${r.of} done</h2>
      <svg class="record-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect class="record-track" x="0" y="0" width="100" height="8" rx="4"></rect><rect class="record-fill" x="0" y="0" width="${r.of ? Math.round((100 * r.done) / r.of) : 0}" height="8" rx="4"></rect></svg>
      <p>A practice task counts once tried, a check or a toy problem once passed, a plan once you mark it done, and a showcase card once written.</p>
      <p class="actions"><button class="button" type="button" data-record-download>Download your record</button></p>
      <p id="record-status" class="status" role="status"></p>
      ${cert.done ? '<p><a href="#/record/certificate">Your certificate is ready to print</a></p>'
        : `<p>A certificate comes once the five steps are done, and ${WORDS[cert.count].toLowerCase()} of the five ${cert.count === 1 ? 'is' : 'are'} done so far. <a href="#/record/certificate">See what is left</a></p>`}
    </section>
    ${r.moves.map((m) => `
    <section class="record-move" aria-labelledby="rm${m.n}">
      <h2 id="rm${m.n}">${esc(moveLabel(m))}${m.question ? `. ${esc(m.question)}` : ''}</h2>
      <table class="record-table">
        <tbody>
          ${row('Practice task', m.practice ? `Tried on ${day(m.practice)}` : 'Not tried yet', `#/practice/move${m.n}`, !!m.practice)}
          ${row('Knowledge check', checkLine(m, share), `#/checks/move${m.n}`, !!(m.check && m.check.passed))}
        </tbody>
      </table>
    </section>`).join('')}
    ${r.toys.length ? `
    <section class="record-move" aria-labelledby="rt">
      <h2 id="rt">Toy problems</h2>
      <table class="record-table">
        <tbody>
          ${r.toys.map((t) => row(esc(t.title), toyLine(t), `#/toys/${t.id}`, !!(t.toy && t.toy.passed))).join('')}
        </tbody>
      </table>
    </section>` : ''}
    <section class="record-move" aria-labelledby="rp">
      <h2 id="rp">Your plans and your showcase</h2>
      <table class="record-table">
        <tbody>
          ${r.plan.map((p) => row(`Day ${p.day} plan`, planLine(p), `#/plans/${p.day}`, !!(p.plan && p.plan.status === 'done'))).join('')}
          ${r.showcase.map((s) => row(`Day ${s.day} showcase card`, cardLine(s), `#/showcase/${s.day}`, !!s.card)).join('')}
          <tr><th scope="row"><a href="#/journal">Learning logs</a></th><td>${r.logs ? `${plural(r.logs, 'log', 'logs')}, the latest on ${day(r.lastLog)}` : 'None yet'}</td></tr>
        </tbody>
      </table>
    </section>
    <section aria-labelledby="re">
      <h2 id="re">Everything, by date</h2>
      ${r.events.length ? `<ol class="record-events">${r.events.map((e) => `<li><span class="record-day">${day(e.at)}</span> ${esc(e.what)}</li>`).join('')}</ol>`
        : '<p>Nothing yet. A practice task is a good place to start, and it takes about 15 minutes.</p><p class="actions"><a class="button" href="#/practice/move1">The practice task for step 1</a></p>'}
    </section>
    <details class="how">
      <summary>How your record works</summary>
      <p>It reads what this phone already keeps, so there is nothing to fill in. The download is a plain text file with the same lines, which you can keep, or send to anyone you choose, such as a fellow leader you are learning with. It stays apart from appraisal, as everything in this course does.</p>
      <p>Anyone can edit a file, so the record proves nothing on its own; it is yours, to keep track. Nobody else sees it unless you send it. Your backup, under Keep your work safe, carries your tries at the checks and the toy problems too, so a new phone gets your record back.</p>
    </details>`;
}

export function wireRecord(main) {
  main.querySelector('[data-record-download]')?.addEventListener('click', async () => {
    const { share, r } = await load();
    const url = URL.createObjectURL(new Blob([recordText(r, share)], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = '201 my record.txt';
    a.hidden = true;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    main.querySelector('#record-status').textContent = 'Downloaded. It holds what you did and when, and none of what you wrote.';
  });

  // The certificate: the name is typed here and never kept, and printing asks for it first (v0.54).
  const nameIn = main.querySelector('#cert-name');
  const nameOut = main.querySelector('[data-cert-name]');
  if (nameIn && nameOut) {
    const blank = nameOut.textContent;
    nameIn.addEventListener('input', () => {
      const v = nameIn.value.trim();
      nameOut.textContent = v || blank;
      nameOut.classList.toggle('is-blank', !v);
    });
  }
  main.querySelector('[data-cert-print]')?.addEventListener('click', () => {
    const status = main.querySelector('#cert-status');
    if (nameIn && !nameIn.value.trim()) {
      status.textContent = 'Please type your name first, as it should read on the certificate.';
      nameIn.focus();
      return;
    }
    status.textContent = '';
    window.print();
  });
}
