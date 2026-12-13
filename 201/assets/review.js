// The review list (v0.22, from audit 21, F20). Screen: #/review.
// content/review.md names every page in content/, with where it shows, when leaders first need it,
// and what to check. Each page's own Status line says whether it is still a draft, so a page leaves
// the list as soon as Harman deletes that line.

import { esc, inline, sections, fields, safePath } from './md.js';
import { loadSchedule, text, todayISO, formatDate, daysBetween, inDays } from './schedule.js';

const SHOWS = /^#\/[a-z0-9/]*$/;
const EDIT_AT = /^https:\/\/[^\s"'<>]+\/$/;
const NEEDED = /^(first session|move [1-5]|day (30|60|90) showcase)$/;

const isDraft = (src) => /provisional/i.test(fields(sections(src).intro).status || '');
const titleOf = (src) => (String(src).match(/^#\s+(.+?)\s*$/m) || [])[1] || '';

// About how long a page takes to read, at 200 words a minute (v0.37, audit 35, F44). Notes and field lines count,
// since a reviewer reads them; Markdown marks and link addresses do not.
export function readingMinutes(src) {
  const words = String(src || '').replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
  return Math.max(1, Math.round(words / 200));
}
const minutes = (m) => `about ${m} minute${m === 1 ? '' : 's'}`;

// What is new (v0.37, audit 35, F43): the newest versions in VERSIONS.md, each with its Try it line,
// so a sitting can start by trying what changed.
export function newest(src, n = 3) {
  return sections(src).list.map((sec) => {
    const m = sec.title.match(/^v(\d+\.\d+)\s*\(([^)]+)\):\s*(.+)$/);
    if (!m) return null;
    const tryAt = fields(sec.body)['try it'] || '';
    return { version: m[1], date: m[2], what: m[3].trim(), tryAt: SHOWS.test(tryAt) ? tryAt : '' };
  }).filter(Boolean).slice(0, n);
}

export async function loadReview() {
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

// The first dated session, across every group, that needs this page.
export function firstNeeded(needed, data) {
  const move = Number((needed.match(/^move (\d)$/) || [])[1]) || 0;
  const day = (needed.match(/^day (30|60|90) showcase$/) || [])[1];
  let best = null;
  for (const code of data.order) {
    const g = data.groups[code];
    for (const s of g.sessions) {
      if (!s.date) continue;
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
  const [list, data, versions] = await Promise.all([loadReview(), loadSchedule(), text('VERSIONS.md').then((src) => newest(src), () => [])]);
  const today = todayISO(ctx && ctx.previewDate);
  const read = await Promise.all(list.pages.map((p) => text(`content/${p.path}.md`).then((src) => ({ src }), () => ({ src: null }))));
  const pages = list.pages.map((p, i) => {
    const src = read[i].src;
    const when = p.needed ? firstNeeded(p.needed, data) : null;
    const move = (p.path.match(/^sessions\/move(\d)$/) || [])[1];
    const title = src === null ? p.path : titleOf(src) || p.path;
    return { ...p, order: i, title: move ? `Move ${move} slides: ${title}` : title, draft: src === null || isDraft(src), missing: src === null, when, mins: src === null ? 0 : readingMinutes(src) };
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
  const item = (p) => `
        <li class="example review-item" data-path="${esc(p.path)}" data-date="${p.when ? p.when.date : ''}">
          <h3>${inline(p.title)}</h3>
          ${p.mins ? `<p class="example-tags review-mins">${minutes(p.mins)[0].toUpperCase()}${minutes(p.mins).slice(1)} to read</p>` : ''}
          ${p.missing ? '<p>We could not read this page just now. Please try again in a moment.</p>' : ''}
          ${p.checks.length ? `<ul class="review-checks">${p.checks.map((c) => `<li>${inline(c)}</li>`).join('')}</ul>` : ''}
          <p class="actions">${p.shows ? `<a class="button quiet" href="${p.shows}">Read it<span class="visually-hidden">: ${esc(p.title)}</span></a>` : ''}${list.editAt ? ` <a class="button quiet" href="${esc(list.editAt + p.path)}.md" rel="noopener" target="_blank">Edit it on GitHub<span class="visually-hidden">: ${esc(p.title)} (opens a new tab)</span></a>` : ''}</p>
        </li>`;
  // The pages needed next, and any needed already, show in full; later dates fold to one line each (v0.33, audit 28, F41),
  // so a sitting of ten minutes starts and ends with one date.
  const next = groups.find((g) => g.when && g.when.date >= today);
  const open = (g) => !!g.when && (g.when.date < today || g === next);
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
  const count = drafts.length === 1 ? 'One page to review' : `${drafts.length} pages to review`;
  return `
    ${list.draft ? '<p class="tag">Draft</p>' : ''}
    <p class="eyebrow">For facilitators</p>
    <h1>${inline(list.title || 'Which page shall we review next?')}</h1>
    <p>Every page we drafted carries a Draft tag until you approve it. Here they are in the order leaders first need them, by the dates in the schedule, with what to check in each. The pages needed next are open; later dates wait, folded, until we get to them.</p>
    <p>To approve a page, please read it in the app, then open it on GitHub, tap the pencil and delete its Status line.</p>
    ${versions.length ? `
    <section class="card review-new" aria-labelledby="new-h">
      <h2 id="new-h">What is new</h2>
      <ul class="review-new-list">${versions.map((v) => `
        <li><span class="pill">v${esc(v.version)}</span> ${inline(v.what[0].toUpperCase() + v.what.slice(1))}.${v.tryAt ? ` <a href="${v.tryAt}">Try it<span class="visually-hidden">: ${esc(v.what)}</span></a>` : ''}</li>`).join('')}
      </ul>
    </section>` : ''}
    <p class="review-count">${drafts.length ? `${count}, and ${approved.length} approved.` : `Every page is approved (${approved.length} in all). Thank you.`}</p>
    ${groups.map(section).join('')}
    ${approved.length ? `
    <h2>Approved</h2>
    <ul class="review-done">${approved.map((p) => `<li>${p.shows ? `<a href="${p.shows}">${inline(p.title)}</a>` : inline(p.title)}</li>`).join('')}</ul>` : ''}
    <p class="actions"><a class="button" href="#/host">Back to the console</a></p>
    <p class="aside">To see the app as a new leader would, please <a href="#/reset">start afresh on this phone</a>. It offers a backup of your own writing first.</p>
    <details class="how">
      <summary>How this screen works</summary>
      <p>The list reads each page as it stands on the live site, so a page you approve leaves it once your change is live, usually within a few minutes.</p>
      <p>Reading times count every word on the page, the facilitator's notes included, at about 200 words a minute. What is new comes from the newest versions in <code>VERSIONS.md</code>, and Try it opens the change itself.</p>
      <p>What to check, and when each page is needed, comes from <code>content/review.md</code>. When we draft a new page, we add it there as well, and the checks make sure no page is left off.</p>
    </details>`;
}
