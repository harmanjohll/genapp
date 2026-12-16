// The review list (v0.22, from audit 21, F20). Screen: #/review.
// content/review.md names every page in content/, with where it shows, when leaders first need it,
// and what to check. Each page's own Status line says whether it is still a draft, so a page leaves
// the list as soon as Harman deletes that line. It also names any line in a page that did not read (v0.50, audit 49,
// F51), since an edit on GitHub goes live with no check run, and the screens leave such a line out without a word.
// And it names any fact a page says was checked on a date, once that date will be more than 60 days old by the session
// that next needs the page (v0.65, audit 63, F60), so a setting that has moved is checked again before the room meets it.

import { esc, inline, sections, fields, safePath } from './md.js';
import { loadSchedule, text, todayISO, formatDate, daysBetween, inDays } from './schedule.js';
import { problemsIn } from './lint.js';
import { store } from './store.js';

const SHOWS = /^#\/[a-z0-9/]*$/;
const EDIT_AT = /^https:\/\/[^\s"'<>]+\/$/;
const NEEDED = /^(first session|(?:step|move) [1-5]|day (30|60|90) showcase)$/;

const isDraft = (src) => /provisional/i.test(fields(sections(src).intro).status || '');
const titleOf = (src) => (String(src).match(/^#\s+(.+?)\s*$/m) || [])[1] || '';

// About how long a page takes to read, at 200 words a minute (v0.37, audit 35, F44). Notes and field lines count,
// since a reviewer reads them; Markdown marks and link addresses do not.
export function readingMinutes(src) {
  const words = String(src || '').replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  return Math.max(1, Math.round(words / 200));
}
const minutes = (m) => `about ${m} minute${m === 1 ? '' : 's'}`;
const plain = (t) => String(t || '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').trim();

// Answers to the questions waiting (v0.101): typed under each question, kept on this phone only, and copied together,
// each with its question, so a sitting ends with one message to send.
const answersSaved = () => {
  const a = store.get('answers', {});
  return a && typeof a === 'object' && !Array.isArray(a) ? a : {};
};

// What is new (v0.37, audit 35, F43): the newest versions in VERSIONS.md, each with its Try it line,
// so a sitting can start by trying what changed. Since v0.121 (audit 118, F108), a version with the bullet
// "Nothing a leader sees changes." on a line of its own is behind the scenes: it is counted in one line, among the
// versions shown, rather than listed above Harman's questions.
const BEHIND = /^- Nothing a leader sees changes\.$/m;
export function newest(src, n = 3) {
  const all = sections(src).list.map((sec) => {
    const m = sec.title.match(/^v(\d+\.\d+)\s*\(([^)]+)\):\s*(.+)$/);
    if (!m) return null;
    const tryAt = fields(sec.body)['try it'] || '';
    return { version: m[1], date: m[2], what: m[3].trim(), tryAt: SHOWS.test(tryAt) ? tryAt : '', behind: BEHIND.test(sec.body) };
  }).filter(Boolean);
  const list = all.filter((v) => !v.behind).slice(0, n);
  const upTo = list.length ? all.indexOf(list[list.length - 1]) + 1 : 0;
  return { list, behind: all.slice(0, upTo).filter((v) => v.behind).length };
}

// A question for Harman on the review list: "New in v0.84. ... Is that the order you want?"
// A question for Harman opens with its version and a full stop, as in "New in v0.104. ...?" (v0.107: a line written
// otherwise never showed, so the content checks hold every New in line that asks to this).
export const ASKED = /^New in v(\d+)\.(\d+)\.\s+(.*\?.*)$/;
// A question that needs Harman's word on data or security says so straight after its version, as in "New in v0.134.
// Data and security: ...?" (v0.137, audit 133). Those come first on his list, marked, whatever date their page is needed.
export const SAFETY = /^Data and security:\s+/;
// A label reads as a label: a screen reader pauses after it, on a full stop it alone hears (v0.145, audit 143, F127).
const PAUSE = '<span class="visually-hidden">.</span>';
const SAFETY_PILL = `<span class="pill safety">Data and security</span>${PAUSE}`;
// A page's own list shows the mark in the same place.
const checkLine = (c) => {
  const m = c.match(/^(New in v\d+\.\d+\.\s+)(.*)$/);
  return m && SAFETY.test(m[2]) ? `${inline(m[1])}${SAFETY_PILL} ${inline(m[2].replace(SAFETY, ''))}` : inline(c);
};
// A yes answers a question that asks is, does, shall and the like, with no or in it (v0.108). Which venue, or say
// this or that, needs words, so those get the box alone.
const yesNo = (said) => {
  const q = (said.split(/(?<=[.?!])\s+/).filter((s) => s.includes('?')).pop() || '').split(/;\s*/).pop();
  return /^(is|are|does|do|did|shall|should|could|can|would|will|has|have|was|were)\b/i.test(q) && !/\bor\b/i.test(q);
};
const CALLS = 5;
const CALLS_MOST = 10;   // a sitting's worth of questions, when more than five are needed by the next session (v0.98)

async function loadReview() {
  const doc = sections(await text('content/review.md'));
  const head = fields(doc.intro);
  const pages = [];
  for (const sec of doc.list) {
    const path = safePath(sec.title.trim().replace(/\.md$/, ''));
    if (!path) continue;
    const f = fields(sec.body);
    const needed = (f.needed || '').toLowerCase().trim();
    pages.push({
      path,
      shows: SHOWS.test(f['shows at'] || '') ? f['shows at'] : '',
      needed: NEEDED.test(needed) ? needed : '',
      checks: sec.body.split('\n').filter((l) => /^\s*-\s+/.test(l)).map((l) => l.replace(/^\s*-\s+/, '').trim()),
    });
  }
  return {
    title: titleOf(doc.intro),
    draft: isDraft(doc.intro),
    editAt: EDIT_AT.test(head['edit at'] || '') ? head['edit at'] : '',
    pages,
  };
}

// Facts a page says were checked, with the date: any sentence with "checked" in it and a date such as 12 Dec 2026,
// however it is worded ("checked on", "checked by web search on", "and again on"). The latest date in the sentence counts.
export const FRESH_DAYS = 60;
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const counted = (n, one, many) => `${n < WORDS.length ? WORDS[n] : n} ${n === 1 ? one : many}`;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DATED = /\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* (\d{4})\b/g;
export function factChecks(src) {
  const out = [];
  const plain = String(src || '').replace(/\r/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  for (const line of plain.split('\n')) {
    for (const said of line.replace(/\.\s+/g, '.\u0000').split('\u0000')) {
      if (!/\bchecked\b/i.test(said)) continue;
      const dates = [...said.matchAll(DATED)].map((m) => `${m[3]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}-${m[1].padStart(2, '0')}`);
      if (dates.length) out.push({ date: dates.sort().pop(), said: said.replace(/^\s*(?:[-*]\s+)?(?:Notes|Before|Why|Why not):\s*/, '').trim() });
    }
  }
  return out;
}

// The first dated session, across every group, that needs this page; from a date, the first on or after it.
function firstNeeded(needed, data, from = '') {
  const move = Number((needed.match(/^(?:step|move) (\d)$/) || [])[1]) || 0;
  const day = (needed.match(/^day (30|60|90) showcase$/) || [])[1];
  let best = null;
  for (const code of data.order) {
    const g = data.groups[code];
    for (const s of g.sessions) {
      if (!s.date || (from && s.date < from)) continue;
      const hit = needed === 'first session'
        || (move && s.moves.some((m) => m.n === move))
        || (day && new RegExp(`\\bday ${day}\\b`, 'i').test(s.name));
      if (!hit) continue;
      if (!best || s.date < best.date) best = { date: s.date, session: s.name, groups: [g.name] };
      else if (s.date === best.date && !best.groups.includes(g.name)) best.groups.push(g.name);
    }
  }
  return best;
}

export async function review(rest, ctx) {
  const [list, data, versions] = await Promise.all([loadReview(), loadSchedule(), text('VERSIONS.md').then((src) => newest(src), () => ({ list: [], behind: 0 }))]);
  const today = todayISO(ctx && ctx.previewDate);
  const read = await Promise.all(list.pages.map((p) => text(`content/${p.path}.md`).then((src) => ({ src }), () => ({ src: null }))));
  const pages = list.pages.map((p, i) => {
    const src = read[i].src;
    const when = p.needed ? firstNeeded(p.needed, data) : null;
    const move = (p.path.match(/^sessions\/move(\d)$/) || [])[1];
    const title = src === null ? p.path : titleOf(src) || p.path;
    const next = p.needed ? firstNeeded(p.needed, data, today) : null;
    const due = next ? factChecks(src).filter((f) => daysBetween(f.date, next.date) > FRESH_DAYS) : [];
    return { ...p, order: i, title: move ? `Step ${move} slides: ${title}` : title, draft: src === null || isDraft(src), missing: src === null, when, mins: src === null ? 0 : readingMinutes(src), problems: problemsIn(p.path, src), next, due };
  });
  const key = (p) => (p.when ? p.when.date : '9999');
  const drafts = pages.filter((p) => p.draft).sort((a, b) => key(a).localeCompare(key(b)) || a.order - b.order);
  const approved = pages.filter((p) => !p.draft);

  // Drafts that share a date sit under one heading, in the order leaders meet them.
  const groups = [];
  for (const p of drafts) {
    const last = groups[groups.length - 1];
    if (last && key(last.items[0]) === key(p)) last.items.push(p);
    else groups.push({ when: p.when, items: [p] });
  }
  const heading = (w) => {
    if (!w) return { h: 'Not in the schedule yet', sub: '' };
    const n = daysBetween(today, w.date);
    return {
      h: n >= 0 ? `Needed by ${formatDate(w.date)}, ${inDays(n)}` : `Needed since ${formatDate(w.date)}`,
      sub: `For ${esc(w.session)}, ${w.groups.length > 1 ? 'in both groups' : `in the ${esc(w.groups[0].toLowerCase())}`}.`,
    };
  };
  // What did not read in a page, with how to put it right.
  const unread = (p) => (p.problems.length ? `
          <div class="review-problems">
            <p>${p.problems.length === 1 ? 'One line here did not read as written, and it says' : `${p.problems.length} lines here did not read as written, and each says`} what leaders see instead. Please fix ${p.problems.length === 1 ? 'it' : 'them'} on GitHub; the rest of the page shows as it is.</p>
            <ul>${p.problems.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          </div>` : '');
  // Facts checked long enough ago to go stale before the page is next used (v0.65, audit 63, F60).
  const short = (s) => (s.length > 170 ? `${s.slice(0, 167).replace(/\s+\S*$/, '')}…` : s);
  const stale = (p) => (p.due.length ? `
          <div class="review-due">
            <p>${p.due.length === 1 ? `One fact here was checked on ${formatDate(p.due[0].date)}, and will be ${daysBetween(p.due[0].date, p.next.date)} days old` : `${counted(p.due.length, 'fact', 'facts')} here were checked on ${[...new Set(p.due.map((f) => formatDate(f.date)))].join(' or ')}, and will be more than ${FRESH_DAYS} days old`} by ${formatDate(p.next.date)}, when this page is next needed. Please check ${p.due.length === 1 ? 'it' : 'each'} again before then, and change the date beside ${p.due.length === 1 ? 'it' : 'each'}.</p>
            <ul>${p.due.map((f) => `<li>${esc(short(f.said))}</li>`).join('')}</ul>
          </div>` : '');
  const item = (p) => `
        <li class="example review-item" data-path="${esc(p.path)}" data-date="${p.when ? p.when.date : ''}">
          <h3>${inline(p.title)}</h3>
          ${p.mins ? `<p class="example-tags review-mins">${minutes(p.mins)[0].toUpperCase()}${minutes(p.mins).slice(1)} to read</p>` : ''}
          ${unread(p)}
          ${stale(p)}
          ${p.missing ? '<p>We could not read this page just now. Please try again in a moment.</p>' : ''}
          ${p.checks.length ? `<ul class="review-checks">${p.checks.map((c) => `<li>${checkLine(c)}</li>`).join('')}</ul>` : ''}
          <p class="actions">${p.shows ? `<a class="button quiet" href="${p.shows}">Read it<span class="visually-hidden">: ${esc(p.title)}</span></a>` : ''}${list.editAt ? ` <a class="button quiet" href="${esc(list.editAt + p.path)}.md" rel="noopener" target="_blank">Edit it on GitHub<span class="visually-hidden">: ${esc(p.title)} (opens a new tab)</span></a>` : ''}</p>
        </li>`;
  // The pages needed next, and any needed already, show in full; later dates fold to one line each (v0.33, audit 28, F41),
  // so a sitting of ten minutes starts and ends with one date.
  const next = groups.find((g) => g.when && g.when.date >= today);
  const open = (g) => (!!g.when && (g.when.date < today || g === next)) || g.items.some((p) => p.problems.length);
  const section = (g) => {
    const { h, sub } = heading(g.when);
    const n = g.items.length;
    const total = g.items.reduce((a, p) => a + p.mins, 0);
    const listed = `<ol class="examples">${g.items.map(item).join('')}</ol>`;
    return `
    <section class="review-when${open(g) ? ' review-now' : ''}">
      <h2>${h}</h2>
      ${sub ? `<p class="example-tags">${sub}</p>` : ''}
      ${open(g) ? `<p class="example-tags review-total">${n === 1 ? 'One page' : `${n} pages`}, ${minutes(total)} to read${n === 1 ? '' : ' in all'}.</p>${listed}` : `<details class="review-later"><summary>Show ${n === 1 ? 'the one page' : `these ${n} pages`}, ${minutes(total)}</summary>${listed}</details>`}
    </section>`;
  };
  // Questions waiting for Harman (v0.88): each New in line that asks something, on a page still in draft, so a sitting
  // starts with what only he can answer. Since v0.98 they come in the order their pages are needed, newest first
  // within a date, and those needed by the next session all show, up to ten; at least five show. Each also sits with its page.
  // Since v0.137, those that need his word on data or security come first of all (audit 133).
  const asked = drafts.flatMap((p) => p.checks.map((c) => c.match(ASKED)).filter(Boolean).map((m) => ({ v: `${m[1]}.${m[2]}`, rank: Number(m[1]) * 1000 + Number(m[2]), safety: SAFETY.test(m[3]), said: m[3].replace(SAFETY, ''), p })))
    .sort((a, b) => b.safety - a.safety || key(a.p).localeCompare(key(b.p)) || b.rank - a.rank || a.p.order - b.p.order);
  const safety = asked.filter((q) => q.safety).length;
  const soon = next ? asked.filter((q) => !q.safety && q.p.when && q.p.when.date <= next.when.date).length : 0;
  const shown = Math.min(asked.length, CALLS_MOST, Math.max(CALLS, safety + soon));
  const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const inWords = (n) => NUMBER[n] || String(n);
  // The heading says how many wait, so the card's first line has a number to say "Of these" to (v0.145, audit 143, F127).
  const total = asked.length === 1 ? 'One question waiting for you' : `${inWords(asked.length).replace(/^./, (c) => c.toUpperCase())} questions waiting for you`;
  const saved = answersSaved();
  const call = (q) => {
    const k = `${q.p.path} v${q.v}`;
    const id = `answer-${k.replace(/[^a-z0-9]+/gi, '-')}`;
    const said = typeof saved[k] === 'string' ? saved[k] : '';
    return `
        <li data-path="${esc(q.p.path)}"${q.safety ? ' class="review-safety"' : ''}><p><span class="pill">v${esc(q.v)}</span>${PAUSE} ${q.safety ? `${SAFETY_PILL} ` : ''}${inline(q.said)}</p><p>${q.p.shows ? `<a href="${q.p.shows}">Read it: ${inline(q.p.title)}</a>` : `On ${inline(q.p.title)}`}</p>
          ${yesNo(plain(q.said)) ? `<p class="answer-yes"><button class="button quiet" type="button" data-answer-yes="${esc(id)}">Answer yes<span class="visually-hidden">, on ${esc(plain(q.p.title))}, v${esc(q.v)}</span></button></p>` : ''}
          <details class="answer"${said ? ' open' : ''}>
            <summary>${said ? 'Your answer' : 'Answer this'}</summary>
            <label class="visually-hidden" for="${esc(id)}">Your answer to: ${esc(plain(q.said))}</label>
            <textarea id="${esc(id)}" rows="3" data-answer="${esc(k)}" data-asked="${esc(plain(q.said))}" data-about="${esc(`${plain(q.p.title)}, v${q.v}`)}">${esc(said)}</textarea>
          </details></li>`;
  };
  const calls = asked.length ? `
    <section class="card review-calls" aria-labelledby="calls-h">
      <h2 id="calls-h">${total}</h2>
      <p class="review-calls-lead">${safety ? `Of these, ${inWords(safety)} need${safety === 1 ? 's' : ''} your word on data or security, so ${safety === 1 ? 'it comes' : 'they come'} first. ` : ''}${soon ? `${safety ? (soon === 1 ? 'Then comes the one on a page' : `Then come the ${soon} on pages`) : (soon === 1 ? 'Of these, one is on a page' : `Of these, ${soon} are on pages`)} needed by ${formatDate(next.when.date)}, for ${esc(next.when.session)}${safety ? '.' : `, so ${soon === 1 ? 'it comes' : 'they come'} first.`}${safety + soon > shown ? ` The first ${shown === CALLS_MOST ? 'ten' : shown} show here.` : ''} ` : `${safety ? 'The rest come' : 'They come'} by the date their page is needed. `}Each also sits with its page below.</p>
      <ul class="review-new-list">${asked.slice(0, shown).map(call).join('')}
      </ul>
      ${asked.length > shown ? `<details class="how review-calls-more"><summary>Show the other ${asked.length - shown}</summary><ul class="review-new-list">${asked.slice(shown).map(call).join('')}</ul></details>` : ''}
      <p class="actions"><button class="button" type="button" data-copy-answers>Copy my answers</button></p>
      <p id="answers-status" class="status" role="status"></p>
      <div id="answers-fallback"></div>
    </section>` : '';
  const count = drafts.length === 1 ? 'One page to review' : `${drafts.length} pages to review`;
  const broken = pages.filter((p) => p.problems.length);
  const dueAll = pages.filter((p) => p.due.length);
  const dueCount = dueAll.reduce((a, p) => a + p.due.length, 0);
  return `
    ${list.draft ? '<p class="tag">Draft</p>' : ''}
    <p class="eyebrow">For facilitators</p>
    <h1>${inline(list.title || 'Which page shall we review next?')}</h1>
    <p>Here are the pages we drafted, in the order leaders first need them. To approve one, please read it, then tap Edit it on GitHub, tap the pencil and delete its Status line.</p>
    ${broken.length ? `
    <section class="card review-fix" aria-labelledby="fix-h">
      <h2 id="fix-h">Something did not read</h2>
      <p>${broken.length === 1 ? 'One page has' : `${broken.length} pages have`} a line the app could not read, so leaders do not see ${broken.reduce((a, p) => a + p.problems.length, 0) === 1 ? 'it' : 'them'}: ${broken.map((p) => esc(p.title)).join(', ')}. Each is marked below, with what to fix.</p>
    </section>` : ''}
    ${calls}
    ${versions.list.length ? `
    <section class="card review-new" aria-labelledby="new-h">
      <h2 id="new-h">What is new</h2>
      <ul class="review-new-list">${versions.list.map((v) => `
        <li><span class="pill">v${esc(v.version)}</span>${PAUSE} ${inline(v.what[0].toUpperCase() + v.what.slice(1))}.${v.tryAt ? ` <a href="${v.tryAt}">Try it<span class="visually-hidden">: ${esc(v.what)}</span></a>` : ''}</li>`).join('')}
      </ul>
      ${versions.behind ? `<p class="review-behind">We also made ${counted(versions.behind, 'change', 'changes').toLowerCase()} behind the scenes that leaders will not see. <code>VERSIONS.md</code> lists ${versions.behind === 1 ? 'it' : 'them'}.</p>` : ''}
    </section>` : ''}
    ${dueAll.length ? `
    <section class="card review-due-all" aria-labelledby="due-h">
      <h2 id="due-h">Facts to check again</h2>
      <p>${counted(dueCount, 'fact', 'facts')} on ${counted(dueAll.length, 'page', 'pages').toLowerCase()} will be more than ${FRESH_DAYS} days old by the session that next needs ${dueAll.length === 1 ? 'it' : 'them'}: ${dueAll.map((p) => esc(p.title)).join(', ')}. Settings and figures move, so each is marked below, with the date to check it by.</p>
    </section>` : ''}
    <p class="review-count">${drafts.length ? `${count}, and ${approved.length} approved.` : `Every page is approved (${approved.length} in all). Thank you.`}</p>
    ${groups.map(section).join('')}
    ${approved.length ? `
    <h2>Approved</h2>
    <ul class="review-done">${approved.map((p) => `<li data-path="${esc(p.path)}">${p.shows ? `<a href="${p.shows}">${inline(p.title)}</a>` : inline(p.title)}${unread(p)}${stale(p)}</li>`).join('')}</ul>` : ''}
    <p class="actions"><a class="button" href="#/host">Back to the console</a></p>
    <p class="aside">To see the app as a new leader would, please <a href="#/reset">start afresh on this phone</a>. It offers a backup of your own writing first.</p>
    <details class="how">
      <summary>How this screen works</summary>
      <p>Every page we drafted carries a Draft tag until you approve it. The list puts them in order by the dates in the schedule, with what to check in each. The pages needed next are open; later dates wait, folded, until we get to them.</p>
      <p>It opens with any line the app could not read, then your questions, then what is new, so a few minutes between meetings go first to what only you can answer.</p>
      <p>The list reads each page as it stands on the live site, so a page you approve leaves it once your change is live, usually within a few minutes.</p>
      <p>Questions waiting for you are the lines on the review list that start New in and ask something, on pages still in draft. Those that need your word on data or security come first, marked. The rest come in the order their pages are needed, newest first within a date. Once a page is approved, its questions leave with it.</p>
      <p>Your answers stay on this phone as you type them, and leave only when you copy them. Answer yes, on a question that a yes can answer, writes Yes. in the box, or puts it before what you wrote, and saves it. Copy my answers gathers every question you have answered, in the order they show, folded ones included.</p>
      <p>Reading times count every word on the page, the facilitator's notes included, at about 200 words a minute. What is new comes from the newest versions in <code>VERSIONS.md</code>, and Try it opens the change itself. A version that changes nothing a leader sees is counted there, not listed.</p>
      <p>The list also reads each page the way its screen does, and names any line it could not read, since an edit on GitHub goes live without the checks Claude runs.</p>
      <p>Where a page says a fact was checked on a date, the list names it once that date will be more than ${FRESH_DAYS} days old by the next session that needs the page, so we can check it again in time.</p>
      <p>What to check, and when each page is needed, comes from <code>content/review.md</code>. When we draft a new page, we add it there as well, and the checks make sure no page is left off.</p>
    </details>`;
}

// ---------- behaviour ----------

// Each answer saves as it is typed, and an emptied one is forgotten. Copy my answers gathers those written, in the
// order they show, each with its question and its page; a browser that will not copy shows them to copy by hand.
export function wireReview(main) {
  const boxes = [...main.querySelectorAll('[data-answer]')];
  if (!boxes.length) return;
  const keep = (b) => {
    const a = answersSaved();
    if (b.value.trim()) a[b.dataset.answer] = b.value;
    else delete a[b.dataset.answer];
    store.set('answers', a);
    const sum = b.closest('details')?.querySelector('summary');
    if (sum) sum.textContent = b.value.trim() ? 'Your answer' : 'Answer this';
  };
  for (const b of boxes) b.addEventListener('input', () => keep(b));
  const status = main.querySelector('#answers-status');
  // Answer yes (v0.108): most questions ask whether something is right, so a yes takes one tap. It opens the fold to
  // show the answer, and the focus stays on the button, since moving it to the box would bring up a phone's keyboard.
  for (const y of main.querySelectorAll('[data-answer-yes]')) {
    y.addEventListener('click', () => {
      const b = main.querySelector(`#${y.dataset.answerYes}`);
      if (!b) return;
      const now = b.value.trim();
      if (!/^yes\b/i.test(now)) b.value = now ? `Yes. ${now}` : 'Yes.';
      keep(b);
      b.closest('details').open = true;
      status.textContent = `Saved your yes, on ${b.dataset.about}.`;
    });
  }
  const fallback = main.querySelector('#answers-fallback');
  main.querySelector('[data-copy-answers]')?.addEventListener('click', async () => {
    const done = boxes.filter((b) => b.value.trim());
    if (!done.length) {
      status.textContent = 'Write an answer first; even one will do.';
      return;
    }
    const day = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const text = [`Answers from the review list, ${day}`, ...done.map((b, i) => `${i + 1}. ${b.dataset.about}\nQuestion: ${b.dataset.asked}\nAnswer: ${b.value.trim()}`)].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = done.length === 1 ? 'Copied your answer, with its question. Please paste it into a message.' : `Copied your ${done.length} answers, each with its question. Please paste them into one message.`;
      fallback.innerHTML = '';
    } catch {
      status.textContent = 'This browser would not let us copy. Please select the text below, and copy it.';
      fallback.innerHTML = `
        <label class="field-label" for="answers-text">Your answers, to copy</label>
        <textarea id="answers-text" rows="${Math.min(12, text.split('\n').length + 1)}" readonly>${esc(text)}</textarea>`;
      const box = fallback.querySelector('textarea');
      box.focus();
      box.select();
    }
  });
}

