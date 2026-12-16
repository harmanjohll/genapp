// The review list and the run sheet, as Harman and a facilitator use them.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail, SCHEDULE, DATES, dayAfter, shown, cell, dateOf, LATER } from '../lib.mjs';
import { REVIEW } from '../content.mjs';
import { newContext, axeScan, openScreen, base } from '../env.mjs';

// When each page is first needed, from the schedule (v0.115, audit 113, F102): the first session of all, the first to
// teach a step, and the day 30 showcase. The list is previewed 32 days before the first session.
const SESSIONS = Object.values(SCHEDULE.groups).flatMap((g) => g.sessions).filter((s) => s.date);
const FIRST = SESSIONS.map((s) => s.date).sort()[0];
const teaches = (n) => SESSIONS.filter((s) => s.moves.some((m) => m.n === n)).map((s) => s.date).sort()[0];
const BEFORE = dayAfter(FIRST, -32);

// The list's rules are tested on every page served as a draft, whatever Harman has approved, so approving a page never
// takes a test case away (v0.149, audit 148, F130). The count of approved pages is checked apart: on the pages as they
// are, with all but the schedule approved, and with every page approved.
const intro = (src) => { const at = src.search(/^## /m); return at < 0 ? [src, ''] : [src.slice(0, at), src.slice(at)]; };
function asDraft(src) {
  const [head, body] = intro(src);
  if (/^Status:.*provisional/im.test(head)) return src;
  return (/^Status:.*$/m.test(head) ? head.replace(/^Status:.*$/m, 'Status: PROVISIONAL') : head.replace(/^(# .*\n)/, '$1\nStatus: PROVISIONAL\n')) + body;
}
const approve = (src) => { const [head, body] = intro(src); return head.replace(/^Status:.*\n?/m, '') + body; };
const pageText = (path) => asDraft(readFileSync(join(APP, 'content', `${path}.md`), 'utf8'));
async function serveAs(ctx, change) {
  await ctx.route('**/201/content/**/*.md', async (route) => {
    const r = await route.fetch();
    const path = decodeURIComponent(new URL(route.request().url()).pathname).split('/201/content/')[1];
    await route.fulfill(r.ok() ? { response: r, body: change(path, await r.text()) } : { response: r });
  });
}
// Harman's questions leave content/review.md as he answers them, so the flow brings its own, as it does its drafts
// (v0.158, audit 148's What to stop, decision 118): every New in question is taken out, and these go in, placed to try
// each rule. Three need his word on data or security, one on a page needed later; eight more are on pages needed by
// Chat 1, three of them the schedule's, so more than ten are needed first; three are on later pages, one asking this
// or that. Their pages must keep a section on the review list.
const OWN = [
  ['schedule.md', 'New in v0.1. Do the test dates read right?'],
  ['schedule.md', 'New in v0.2. Is the test time right?'],
  ['schedule.md', 'New in v0.3. Should the test place come first?'],
  ['sessions/opening.md', 'New in v0.4. Data and security: Does the first test question on safety come first?'],
  ['sessions/opening.md', 'New in v0.5. Data and security: Is the second test question on safety marked?'],
  ['sessions/opening.md', 'New in v0.6. Does the opening test slide read well?'],
  ['sessions/opening.md', 'New in v0.7. Is the opening test poll clear?'],
  ['sessions/opening.md', 'New in v0.8. Shall we keep the opening test task?'],
  ['runsheet.md', 'New in v0.9. Is the test run sheet in the right order?'],
  ['runsheet.md', 'New in v0.10. Does the test cue land on time?'],
  ['showcase.md', 'New in v0.11. Data and security: Is the later test question on safety still first?'],
  ['showcase.md', 'New in v0.12. Does the test showcase card ask enough?'],
  ['sessions/move5.md', 'New in v0.13. Is the test slide on step 5 right?'],
  ['sessions/move5.md', 'New in v0.14. Shall the test slide name the room, or say To be confirmed?'],
];
const EITHER = /Shall the test slide name the room, or say To be confirmed\?/;
function ownReview(src, ASKED) {
  let out = src.replace(/\r/g, '').split('\n').filter((l) => !ASKED.test(l.replace(/^- /, ''))).join('\n');
  for (const [page, q] of OWN) {
    const at = out.indexOf(`\n## ${page}\n`);
    if (at < 0) throw new Error(`content/review.md has no section for ${page}, where the review flow puts a question of its own`);
    const next = out.indexOf('\n## ', at + 1);
    const end = next < 0 ? out.length : next;
    out = `${out.slice(0, end).replace(/\n*$/, '')}\n- ${q}\n${out.slice(end)}`;
  }
  return out;
}
// The heading counts the questions waiting in words up to ten, as the app writes them (v0.149, audit 148, F131).
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const waiting = (n) => (n === 1 ? 'One question waiting for you' : `${String(WORDS[n] || n).replace(/^./, (c) => c.toUpperCase())} questions waiting for you`);

// ---------- the review list on screen: drafts in date order, each with its edit link ----------

export async function reviewFlow() {
  const { readingMinutes, newest, ASKED, SAFETY } = await import(pathToFileURL(join(APP, 'assets/review.js')).href);
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const own = (src) => ownReview(src, ASKED);
  await serveAs(ctx, (path, src) => asDraft(path === 'review.md' ? own(src) : src));
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await openScreen(p, `#/host`);
    if (!(await p.$('main a[href="#/review"]'))) problems.push('the console does not link to the review list');
    if (!/PowerPoint copy of the day's slides/.test(await p.textContent('main'))) problems.push('the rehearsal card does not mention the PowerPoint copy');

    await openScreen(p, `?on=${BEFORE}#/review`);
    await p.waitForSelector('.review-count');
    const items = await p.$$eval('.review-item', (els) => els.map((e) => ({
      path: e.dataset.path,
      date: e.dataset.date,
      edit: [...e.querySelectorAll('a')].find((a) => /GitHub/.test(a.textContent))?.getAttribute('href') || '',
      read: [...e.querySelectorAll('a')].find((a) => /^Read it/.test(a.textContent))?.getAttribute('href') || '',
    })));
    const want = REVIEW.entries.map((e) => e.path.replace(/\.md$/, ''));
    const got = items.map((i) => i.path);
    if (got.length !== want.length || want.some((w) => !got.includes(w))) problems.push(`the list shows ${got.length} drafts (${got.join(', ')}), want ${want.length} (${want.join(', ')})`);
    for (let i = 1; i < items.length; i++) {
      if (items[i].date < items[i - 1].date) problems.push(`${items[i].path} (${items[i].date}) comes after ${items[i - 1].path} (${items[i - 1].date})`);
    }
    // When each is first needed, by the schedule, across both groups.
    const dates = { schedule: FIRST, practice: teaches(1), 'sessions/move2': teaches(2), 'sessions/move3': teaches(3), 'sessions/move4': teaches(4), 'sessions/move5': teaches(5), showcase: dateOf('days', /day 30/), 'sessions/build': teaches(1), runsheet: FIRST };
    for (const [path, date] of Object.entries(dates)) {
      const it = items.find((i) => i.path === path);
      if (it && it.date !== date) problems.push(`${path} is first needed on ${it.date}, want ${date}`);
    }
    for (const it of items) {
      if (it.edit !== `${REVIEW.editAt}${it.path}.md`) problems.push(`${it.path}: edit link is "${it.edit}"`);
      const entry = REVIEW.entries.find((e) => e.path === `${it.path}.md`);
      if (entry && it.read !== entry.shows) problems.push(`${it.path}: read link is "${it.read}", want "${entry.shows}"`);
    }
    const heads = await p.$$eval('.review-when h2', (hs) => hs.map((h) => h.textContent.trim()));
    if (heads[0] !== `Needed by ${shown(FIRST)}, in 32 days`) problems.push(`the first heading is "${heads[0]}"`);
    const subs = await p.$$eval('.review-when .example-tags', (ps) => ps.map((x) => x.textContent.trim()));
    if (!subs.includes('For Showcase, day 30, in both groups.')) problems.push(`no heading says the day 30 showcase is in both groups: ${subs.join(' | ')}`);
    const count = (await p.textContent('.review-count')).trim();
    if (count !== `${want.length} pages to review, and 0 approved.`) problems.push(`with every page served as a draft, the count says "${count}"`);
    const m1 = items.find((i) => i.path === 'sessions/move1');
    if (!m1 || m1.read !== '#/slides/move1/2' || m1.date !== teaches(1)) problems.push(`move 1's new slide is not on the list, read at slide 2 and needed by Chat 2: ${JSON.stringify(m1)}`);

    // The pages needed next show in full, and later dates fold to one line each (v0.33, audit 28, F41).
    const folds = () => p.$$eval('.review-when', (ss) => ss.map((x) => ({
      open: x.classList.contains('review-now'),
      folded: !!x.querySelector('details.review-later:not([open])'),
      says: x.querySelector('.review-later > summary')?.textContent.trim() || '',
      n: x.querySelectorAll('.review-item').length,
      mins: [...x.querySelectorAll('.review-mins')].reduce((a, e) => a + Number((e.textContent.match(/\d+/) || [0])[0]), 0),
      seen: [...x.querySelectorAll('.review-item')].filter((i) => i.checkVisibility()).length,   // a closed fold keeps its boxes, unseen
    })));
    const f1 = await folds();
    if (!f1[0]?.open || f1[0].seen !== f1[0].n) problems.push('the pages needed next are not all shown');
    f1.slice(1).forEach((g, i) => {
      if (g.open || !g.folded || g.seen) problems.push(`the date after next, number ${i + 2}, is not folded`);
      const mins = (m) => `about ${m} minute${m === 1 ? '' : 's'}`;
      if (g.says !== `${g.n === 1 ? 'Show the one page' : `Show these ${g.n} pages`}, ${mins(g.mins)}`) problems.push(`a fold says "${g.says}" for ${g.n} pages, ${g.mins} minutes`);
    });
    // Each page says about how long it takes to read, and each open date adds them up (v0.37, audit 35, F44).
    const timed = await p.$$eval('.review-item', (els) => els.map((e) => [e.dataset.path, e.querySelector('.review-mins')?.textContent.trim() || '']));
    for (const [path, says] of timed) {
      const m = readingMinutes(pageText(path));
      const want = `About ${m} minute${m === 1 ? '' : 's'} to read`;
      if (says !== want) problems.push(`${path} says "${says}", want "${want}"`);
    }
    const first = f1[0];
    const firstSays = (await p.textContent('.review-now .review-total'))?.trim();
    const firstWant = `${first.n === 1 ? 'One page' : `${first.n} pages`}, about ${first.mins} minute${first.mins === 1 ? '' : 's'} to read${first.n === 1 ? '' : ' in all'}.`;
    if (firstSays !== firstWant) problems.push(`the first date says "${firstSays}", want "${firstWant}"`);
    // What is new: the three newest versions, each with a Try it link that opens a screen (v0.37, F43).
    const wantNew = newest(readFileSync(join(APP, 'VERSIONS.md'), 'utf8')).list;
    const gotNew = await p.$$eval('.review-new li', (ls) => ls.map((l) => ({ v: l.querySelector('.pill')?.textContent.trim(), href: l.querySelector('a')?.getAttribute('href') || '' })));
    if (wantNew.length !== 3 || gotNew.length !== 3) problems.push(`what is new shows ${gotNew.length} versions, want the 3 newest`);
    const liveBehind = newest(readFileSync(join(APP, 'VERSIONS.md'), 'utf8')).behind;
    if (Boolean(await p.$('.review-new .review-behind')) !== liveBehind > 0) problems.push(`What is new ${liveBehind ? 'does not count' : 'counts'} changes behind the scenes, and ${liveBehind} fall between the three shown`);
    wantNew.forEach((w, i) => {
      if (gotNew[i]?.v !== `v${w.version}`) problems.push(`what is new, line ${i + 1}, shows ${gotNew[i]?.v}, want v${w.version}`);
      if (!w.tryAt || gotNew[i]?.href !== w.tryAt) problems.push(`v${w.version}: Try it is "${gotNew[i]?.href}", want the Try it line in VERSIONS.md ("${w.tryAt}")`);
    });
    // Questions waiting for Harman (v0.88): each New in line that asks, on a page still in draft, each with a link to
    // its page. Since v0.98, in the order their pages are needed, newest first within a date; those needed by the next
    // session all show, up to ten, and at least five show; the rest fold.
    const drafted = new Set(want);
    const asks = own(readFileSync(join(APP, 'content/review.md'), 'utf8')).split(/^## /m).slice(1).flatMap((sec, order) => {
      const path = sec.split('\n')[0].trim().replace(/\.md$/, '');
      const date = items.find((i) => i.path === path)?.date || '9999';
      return drafted.has(path) ? sec.split('\n').map((l) => l.replace(/^- /, '').match(ASKED)).filter(Boolean).map((m) => ({ at: `${path} v${m[1]}.${m[2]}`, rank: Number(m[1]) * 1000 + Number(m[2]), safety: SAFETY.test(m[3]), order, date })) : [];
    }).sort((a, b) => b.safety - a.safety || a.date.localeCompare(b.date) || b.rank - a.rank || a.order - b.order);
    // Since v0.137 (audit 133), a question that needs Harman's word on data or security comes first of all, marked.
    const nextDate = items.map((i) => i.date).filter((d) => d && d >= BEFORE).sort()[0];
    const safety = asks.filter((a) => a.safety).length;
    const soon = asks.filter((a) => !a.safety && a.date <= nextDate).length;
    const callsShown = Math.min(asks.length, 10, Math.max(5, safety + soon));
    if (soon < 6) problems.push(`only ${soon} questions are on pages needed by ${nextDate}; the check wants more than five, to prove they all show`);
    if (safety < 2 || !asks.slice(safety).some((a) => a.date > nextDate)) problems.push(`${safety} questions need Harman's word on data or security; the check wants two or more, one of them on a page needed later, to prove they come first`);
    const lead = await p.textContent('.review-calls-lead');
    if (safety + soon > callsShown && !lead.includes(`for Chat 1: opening. The first ten show here.`)) problems.push(`${safety + soon} questions are needed first and ${callsShown} show, and the card does not say so: "${lead}"`);
    const head = await p.$eval('#calls-h', (h) => h.textContent.trim());
    if (head !== waiting(asks.length)) problems.push(`the questions waiting are headed "${head}"; want "${waiting(asks.length)}", so Of these has a number to follow (v0.145)`);
    if (!lead.startsWith(`Of these, ${WORDS[safety]} need your word on data or security, so they come first. Then come the ${soon} on pages needed by ${shown(FIRST)}, for Chat 1: opening.`)) problems.push(`the questions waiting open with "${lead}"; want how many need Harman's word on data or security, then how many are needed by Chat 1`);
    // A screen reader hears a full stop after each label, so a label never runs into the question (v0.145, audit 143, F127).
    const heard = await p.$$eval('.review-calls li > p:first-child', (ps) => ps.map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
    const runOn = heard.map((h, i) => (!(i < safety ? /^v\d+\.\d+\. Data and security\. [A-Z]/ : /^v\d+\.\d+\. [A-Z]/).test(h) ? `question ${i + 1} reads "${h.slice(0, 48)}"` : '')).filter(Boolean);
    if (runOn.length) problems.push(`${runOn.length} of ${heard.length} questions waiting run their labels into the question; want a full stop heard after the version, and after Data and security: ${runOn.slice(0, 3).join('; ')}`);
    const marked = await p.$$eval('.review-calls li', (ls) => ls.map((l) => [l.classList.contains('review-safety'), l.querySelector('.pill.safety')?.textContent.trim() || '', /^Data and security:/.test(l.querySelector('p')?.textContent.replace(/^v\S+\s+/, '').replace(/^Data and security\.?\s+/, '') || '')]));
    marked.forEach(([edge, pill, raw], i) => {
      if (edge !== (i < safety) || (pill === 'Data and security') !== (i < safety)) problems.push(`question ${i + 1} waiting is ${edge || pill ? '' : 'not '}marked for data and security; want the first ${safety} marked, and no other`);
      if (raw) problems.push(`question ${i + 1} waiting still reads "Data and security:" as words`);
    });
    const pageMarks = await p.$$eval('.review-checks .pill.safety', (ps) => ps.length);
    if (pageMarks !== safety) problems.push(`the pages' own lists mark ${pageMarks} questions for data and security, want ${safety}`);
    // Harman's first screen opens on his questions (v0.123, audit 118, F108): the first starts on the first phone screen,
    // with room to read it, and What is new waits below them.
    const firstAt = await p.$eval('.review-calls li', (l) => l.getBoundingClientRect().top + scrollY).catch(() => null);
    if (firstAt === null || firstAt > 844 - 120) problems.push(`the first question waiting starts ${firstAt === null ? 'nowhere' : `${(firstAt / 844).toFixed(2)} phone screens`} down; want it on the first screen`);
    const cards = await p.$$eval('main > section.card', (ss) => ss.map((s) => s.classList[1]));
    if (!(cards.indexOf('review-calls') >= 0 && cards.indexOf('review-calls') < cards.indexOf('review-new'))) problems.push(`the review list's cards come ${cards.join(', ')}; want the questions before What is new`);
    const calls = await p.$$eval('.review-calls li', (ls) => ls.map((l) => ({ at: `${l.dataset.path} ${l.querySelector('.pill')?.textContent.trim()}`, seen: l.checkVisibility(), link: !!l.querySelector('a[href^="#/"]') })));
    if (JSON.stringify(calls.map((c) => c.at)) !== JSON.stringify(asks.map((a) => a.at))) problems.push(`the questions waiting read ${JSON.stringify(calls.map((c) => c.at).slice(0, 6))}..., want ${asks.length} by the date needed, then newest: ${JSON.stringify(asks.slice(0, 6).map((a) => a.at))}...`);
    if (calls.filter((c) => c.seen).length !== callsShown || calls.slice(0, callsShown).some((c) => !c.seen)) problems.push(`the questions waiting show ${calls.filter((c) => c.seen).length} before a tap; want the first ${callsShown}, the ${soon} needed by ${nextDate} up to ten`);
    if (calls.some((c) => !c.link)) problems.push('a question waiting has no link to its page');

    // Answers (v0.101): typed under a question, kept on this phone as they are typed, and copied together, each with
    // its question and its page; an emptied answer is forgotten.
    await p.click('[data-copy-answers]');
    if (!/^Write an answer first/.test(await p.textContent('#answers-status'))) problems.push('copying with no answers gave no message');
    const answerBox = (i) => p.locator('.review-calls > ul [data-answer]').nth(i);
    for (const [i, said] of [[0, 'Yes, as drafted.'], [2, 'Please drop it.']]) {
      await p.click(`.review-calls > ul > li:nth-child(${i + 1}) details.answer > summary`);
      await answerBox(i).fill(said);
    }
    const about = async (i) => ({ asked: await answerBox(i).getAttribute('data-asked'), about: await answerBox(i).getAttribute('data-about') });
    const [a0, a2] = [await about(0), await about(2)];
    await p.reload();
    await p.waitForSelector('.review-count');
    const kept = await p.$$eval('.review-calls > ul [data-answer]', (bs) => bs.map((b) => [b.value, b.closest('details').open]));
    if (kept[0]?.join() !== 'Yes, as drafted.,true' || kept[2]?.join() !== 'Please drop it.,true' || kept[1]?.[0] || kept[1]?.[1]) problems.push(`after a reload, the answers read ${JSON.stringify(kept.slice(0, 3))}; want the first and third kept, and open`);
    await p.click('[data-copy-answers]');
    const sent = await p.evaluate(() => navigator.clipboard.readText());
    const wantSent = [`1. ${a0.about}\nQuestion: ${a0.asked}\nAnswer: Yes, as drafted.`, `2. ${a2.about}\nQuestion: ${a2.asked}\nAnswer: Please drop it.`];
    if (!/^Answers from the review list, \d{1,2} \w{3} \d{4}\n\n/.test(sent) || wantSent.some((w) => !sent.includes(w)) || /\n3\. /.test(sent)) problems.push(`Copy my answers gave ${JSON.stringify(sent.slice(0, 400))}`);
    if (!/^Copied your 2 answers, each with its question/.test(await p.textContent('#answers-status'))) problems.push(`copying the answers said "${await p.textContent('#answers-status')}"`);
    await answerBox(2).fill('');
    const left = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('201:answers')) || {}));
    if (left.length !== 1) problems.push(`after emptying an answer, ${left.length} answers are kept; want 1`);
    // Answer yes (v0.108): one tap writes Yes. into an empty box, saves it, opens its fold and says so, with the focus
    // left on the button; a box that says something else keeps it after the yes, and one that says yes is left alone.
    const yesAt = (i) => `.review-calls > ul > li:nth-child(${i + 1}) [data-answer-yes]`;
    const yesShown = await p.$$eval('.review-calls li', (ls) => ls.map((l) => ({ yes: !!l.querySelector('[data-answer-yes]'), said: l.querySelector('p').textContent, empty: !l.querySelector('[data-answer]').value })));
    const yeses = yesShown.filter((y) => y.yes).length;
    if (yeses !== OWN.length - 1) problems.push(`${yeses} of ${yesShown.length} questions have Answer yes; want every one but the one that asks this or that`);
    const either = yesShown.find((y) => EITHER.test(y.said));
    if (!either || either.yes) problems.push('the question that asks this or that has Answer yes, or is not there to check');
    const topShown = await p.$$eval('.review-calls > ul > li', (ls) => ls.length);
    const [e1, e2] = yesShown.slice(1, topShown).map((y, i) => (y.yes && y.empty ? i + 1 : -1)).filter((i) => i > 0);
    if (!yesShown[0]?.yes || !e2) problems.push('the check needs Answer yes on the first question and two empty ones among those showing');
    const yesName = await p.textContent(yesAt(e1));
    if (!/^Answer yes, on .+, v\d+\.\d+$/.test(yesName.trim())) problems.push(`an Answer yes button is named "${yesName.trim()}"; want it to name its page and version, out of sight`);
    await p.click(yesAt(e1));
    const yes1 = await answerBox(e1).evaluate((b) => [b.value, b.closest('details').open, b.closest('details').querySelector('summary').textContent.trim()].join('|'));
    if (yes1 !== 'Yes.|true|Your answer') problems.push(`Answer yes on an empty box left "${yes1}"; want "Yes.|true|Your answer"`);
    if (!(await p.evaluate(() => document.activeElement?.hasAttribute('data-answer-yes')))) problems.push('Answer yes moved the focus off the button, which brings up a phone\'s keyboard');
    if (!/^Saved your yes, on .+, v\d+\.\d+\.$/.test(await p.textContent('#answers-status'))) problems.push(`Answer yes said "${await p.textContent('#answers-status')}"`);
    // Its fold may be open already, as one emptied above stays open; a tap on an open fold would close it.
    if (!(await answerBox(e2).evaluate((b) => b.closest('details').open))) await p.click(`.review-calls > ul > li:nth-child(${e2 + 1}) details.answer > summary`);
    await answerBox(e2).fill('Shorter, please.');
    await p.click(yesAt(e2));
    await p.click(yesAt(0));
    const yesAll = await Promise.all([0, e1, e2].map((i) => answerBox(i).inputValue()));
    if (JSON.stringify(yesAll) !== JSON.stringify(['Yes, as drafted.', 'Yes.', 'Yes. Shorter, please.'])) problems.push(`after Answer yes on three boxes, they read ${JSON.stringify(yesAll)}`);
    const yesKept = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('201:answers')) || {}));
    if (yesKept.length !== 3 || !yesKept.includes('Yes.')) problems.push(`after Answer yes, the phone keeps ${JSON.stringify(yesKept)}`);
    for (const w of wantNew.filter((x) => x.tryAt)) {
      const q = await ctx.newPage();
      await openScreen(q, `${w.tryAt}`);
      const h1 = (await q.waitForSelector('main h1', { timeout: 5000 }).then((h) => h.textContent(), () => '')) || '';
      if (!h1.trim() || /not here|could not load/i.test(h1)) problems.push(`v${w.version}: Try it (${w.tryAt}) opens "${h1.trim()}"`);
      await q.close();
    }
    // Facts to check again (v0.65, audit 63, F60): every page names the facts that will be more than 60 days old by the
    // session that next needs it, worked out here from the content and the dates the list shows, and nothing else.
    const { factChecks, FRESH_DAYS, counted } = await import(pathToFileURL(join(APP, 'assets/review.js')).href);
    const sample = factChecks('Notes: Checked by web search on 12 Dec 2026, and again on 3 Jan 2027. A figure from 2026.\n- The switches were [checked](https://x.test/) on 9 Feb 2027.');   // not a session date
    if (JSON.stringify(sample.map((f) => f.date)) !== '["2027-01-03","2027-02-09"]' || !/^Checked by web search/.test(sample[0]?.said || '')) problems.push(`the list reads checked dates as ${JSON.stringify(sample)}`);   // not a session date
    const ageAt = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
    const listed = await p.$$eval('.review-item', (els) => els.map((e) => [e.dataset.path, e.dataset.date, e.querySelectorAll('.review-due li').length, e.querySelector('.review-due p')?.textContent.trim() || '']));
    let flagged = 0;
    for (const [path, date, n, says] of listed) {
      const due = factChecks(readFileSync(join(APP, 'content', `${path}.md`), 'utf8')).filter((f) => ageAt(f.date, date) > FRESH_DAYS);
      flagged += due.length;
      if (n !== due.length) problems.push(`${path} names ${n} facts to check again, want ${due.length} (${due.map((f) => f.date).join(', ')})`);
      if (due.length === 1 && !says.includes(`will be ${ageAt(due[0].date, date)} days old`)) problems.push(`${path} says "${says}"`);
    }
    if (!flagged) problems.push('no fact is named to check again, though the step 2 slides were checked over 60 days before the session that needs them');
    const dueTop = (await p.textContent('.review-due-all').catch(() => '')) || '';
    if (flagged && !dueTop.includes(`${counted(flagged, 'fact', 'facts')} on`)) problems.push(`the top of the list says "${dueTop.trim().slice(0, 160)}", want ${flagged} facts`);
    await p.click('.review-later >> nth=0 >> summary');
    if (!(await p.locator('.review-later >> nth=0 >> .review-item >> nth=0').isVisible())) problems.push('opening a fold does not show its pages');
    if (await p.$('.review-fix, .review-problems')) problems.push('the review list says something did not read, on content that reads');
    const needs = [...new Set(items.map((i) => i.date).filter(Boolean))].sort();
    const between = dayAfter(needs[1]);   // after the second date a page is needed, before the third
    await openScreen(p, `?on=${between}#/review`);
    await p.waitForSelector('.review-count');
    const f2 = await folds();
    const opened = f2.map((g) => g.open);
    if (opened.slice(0, 3).join() !== 'true,true,true' || opened.slice(3).some(Boolean)) problems.push(`on ${shown(between)} the open dates are ${opened.join(', ')}, want the two already needed and the next one`);

    // A line that does not read is named beside its page, even on a folded date, and at the top (v0.50, F51).
    const b = await ctx.newPage();
    b.on('pageerror', (e) => errs.push(e.message));
    const deck = readFileSync(join(APP, 'content/sessions/move5.md'), 'utf8').replace('Picture: ship', 'Picture: Ship');
    await b.route('**/content/sessions/move5.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown', body: asDraft(deck) }));
    await openScreen(b, `#/review`);
    await b.waitForSelector('.review-count');
    const top = (await b.textContent('.review-fix').catch(() => '')) || '';
    if (!/One page has a line the app could not read/.test(top) || !/Step 5 slides/.test(top)) problems.push(`with a broken Picture line, the top of the list says "${top.trim().slice(0, 160)}"`);
    const box = b.locator('.review-item[data-path="sessions/move5"] .review-problems');
    if (!(await box.count()) || !(await box.isVisible())) problems.push('the broken page does not show what did not read, or its date stays folded');
    else if (!/names no picture/.test(await box.textContent())) problems.push(`the broken page says "${(await box.textContent()).trim().slice(0, 160)}"`);
    if ((await b.$$('.review-problems')).length !== 1) problems.push('a page that reads is marked as not reading');
    const bcards = await b.$$eval('main > section.card', (ss) => ss.map((s) => s.classList[1]));
    if (bcards[0] !== 'review-fix') problems.push(`with a line that did not read, the review list opens with ${bcards[0]}; want Something did not read first`);
    const vb = await axeScan(b);
    if (vb.length) problems.push(...vb.map((x) => `axe on a review list with a line that did not read: ${x}`));
    await b.close();
    // A session date slipped on a phone, the edit Harman is most likely to make (v0.118): named beside the schedule.
    const c = await ctx.newPage();
    c.on('pageerror', (e) => errs.push(e.message));
    const d2 = cell(DATES.days[1]);
    const slip = d2.replace(/ 20(\d\d)$/, ' $1');
    const sched = readFileSync(join(APP, 'content/schedule.md'), 'utf8').replace(`| Day 2 | ${d2} |`, `| Day 2 | ${slip} |`);
    if (sched === readFileSync(join(APP, 'content/schedule.md'), 'utf8')) problems.push('could not slip Day 2\'s date to test the review list');
    await c.route('**/content/schedule.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown', body: asDraft(sched) }));
    await openScreen(c, `#/review`);
    await c.waitForSelector('.review-count');
    const sbox = c.locator('.review-item[data-path="schedule"] .review-problems');
    const said = (await sbox.count()) && (await sbox.isVisible()) ? await sbox.textContent() : '';
    if (!said.includes(`has the date "${slip}", which did not read, so leaders see Date to be set`)) problems.push(`with Day 2's date written as ${slip}, the schedule on the review list says "${said.trim().slice(0, 200)}"`);
    await c.close();
    // A version behind the scenes on top (v0.121, audit 118, F108): left out of What is new, and counted in one line.
    const vsrc = readFileSync(join(APP, 'VERSIONS.md'), 'utf8');
    const tidy = vsrc.replace(/^## v/m, '## v9.9 (today): a tidy behind the scenes\n\n- Nothing a leader sees changes.\n\n## v');
    const seen = newest(tidy);
    // One more than the real list counts, which may hold its own versions behind the scenes (v0.127).
    const wantBehind = liveBehind + 1;
    if (seen.behind !== wantBehind || seen.list.map((v) => v.version).join() !== wantNew.map((v) => v.version).join()) problems.push(`with a version behind the scenes on top, newest() lists ${seen.list.map((v) => v.version).join(', ')} and counts ${seen.behind}`);
    const t = await ctx.newPage();
    t.on('pageerror', (e) => errs.push(e.message));
    await t.route('**/VERSIONS.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown', body: tidy }));
    await openScreen(t, `#/review`);
    await t.waitForSelector('.review-new li');
    const tv = await t.$$eval('.review-new li .pill', (ls) => ls.map((l) => l.textContent.trim()));
    if (tv.join() !== wantNew.map((v) => `v${v.version}`).join()) problems.push(`with a version behind the scenes on top, What is new shows ${tv.join(', ')}`);
    const tb = (await t.textContent('.review-new .review-behind').catch(() => '')) || '';
    if (!tb.includes(`We also made ${counted(wantBehind, 'change', 'changes').toLowerCase()} behind the scenes that leaders will not see.`)) problems.push(`What is new does not count the change behind the scenes: "${tb.trim()}"`);
    await t.close();
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  // As Harman approves pages (v0.149, audit 148, F130): the count and the approved list follow the pages, the heading
  // of a short list counts in words (F131), and with every page approved the list thanks him and asks nothing.
  const sections = ownReview(readFileSync(join(APP, 'content/review.md'), 'utf8'), ASKED).split(/^## /m).slice(1);
  const asked = (paths) => sections.filter((sec) => paths.has(sec.split('\n')[0].trim())).flatMap((sec) => sec.split('\n').map((l) => l.replace(/^- /, '')).filter((l) => ASKED.test(l))).length;
  for (const [state, keep] of [['as they are', null], ['with all but the schedule approved', 'schedule.md'], ['with every page approved', '']]) {
    const c = await newContext({ viewport: { width: 390, height: 844 } });
    try {
      // With every page approved, step 5's deck also has a Picture line slipped, which the list must still name.
      const slipped = (path, src) => (keep === '' && path === 'sessions/move5.md' ? src.replace('Picture: ship', 'Picture: Ship') : src);
      await serveAs(c, (path, src) => (path === 'review.md' ? ownReview(src, ASKED) : keep === null ? src : path === keep ? asDraft(src) : approve(slipped(path, src))));
      const q = await c.newPage();
      await openScreen(q, `?on=${BEFORE}#/review`);
      await q.waitForSelector('.review-count');
      const drafts = new Set(REVIEW.entries.filter((e) => (keep === null ? e.draft : e.path === keep)).map((e) => e.path));
      const done = REVIEW.entries.length - drafts.size;
      const wantCount = drafts.size ? `${drafts.size === 1 ? 'One page to review' : `${drafts.size} pages to review`}, and ${done} approved.` : `Every page is approved (${done} in all). Thank you.`;
      const said = (await q.textContent('.review-count')).trim();
      if (said !== wantCount) problems.push(`${state}, the count says "${said}"; want "${wantCount}"`);
      const listed = await q.$$eval('.review-done a', (as) => as.length);
      if (listed !== done) problems.push(`${state}, the approved list holds ${listed} pages; want ${done}`);
      const n = asked(drafts);
      const head = (await q.$eval('#calls-h', (h) => h.textContent.trim()).catch(() => '')) || '';
      if (head !== (n ? waiting(n) : '')) problems.push(`${state}, the questions waiting are headed "${head}"; want ${n ? `"${waiting(n)}"` : 'no card of questions'}`);
      if (keep === 'schedule.md' && !(n > 1 && n <= 10)) problems.push(`the schedule asks ${n} questions; the check wants two to ten, to try a heading in words`);
      if (keep === '') {
        const top = (await q.textContent('.review-fix').catch(() => '')) || '';
        const box = q.locator('.review-problems');
        if (!/One page has a line the app could not read/.test(top) || !/Step 5 slides/.test(top)) problems.push(`${state}, a broken Picture line on step 5's deck is not named at the top: "${top.trim().slice(0, 120)}"`);
        if ((await box.count()) !== 1 || !(await box.isVisible()) || !/names no picture/.test(await box.textContent())) problems.push(`${state}, step 5's approved deck does not show what did not read`);
      }
    } catch (e) {
      problems.push(`${state}: ${e.message.split('\n')[0]}`);
    } finally {
      await c.close();
    }
  }
  if (problems.length) fail('flow     review list', problems); else pass('flow     review list');
}

// The run sheet opens at the session in hand, and folds the other formats (v0.38, audit 35, F45).
export async function runsheetFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const look = async (url) => {
    await openScreen(p, `${url}`);
    await p.waitForSelector('main h1');
    // The list before a session follows the sheet (v0.134); read the sheet once each list has taken its place.
    await p.waitForFunction(() => [...document.querySelectorAll('[data-before-for]')].every((s) => s.dataset.ready), null, { timeout: 10000 }).catch(() => problems.push(`${url}: a list before a session never took its place`));
    return p.evaluate(() => ({
      open: [...document.querySelectorAll('.runsheet-now')].map((x) => ({ part: x.dataset.part, h: x.querySelector('h2')?.textContent.trim(), says: x.querySelector('.example-tags')?.textContent.trim() || '', top: x.querySelector('h2')?.getBoundingClientRect().top, rows: x.querySelectorAll('tbody tr').length })),
      folded: [...document.querySelectorAll('details.runsheet-later')].map((d) => ({ part: d.dataset.part, open: d.open, seen: [...d.querySelectorAll('tr, p')].filter((e) => e.checkVisibility()).length })),
      others: !!document.querySelector('.runsheet-rest h2'),
      // What applies to every session: under the session in hand, or under the title when none is (v0.128).
      order: [...document.querySelectorAll('main h1, .runsheet-now, .runsheet-all, main > .prose, .runsheet-rest')].map((x) => x.className || x.tagName.toLowerCase()).join(' '),
      aloud: /say each timer's time aloud/.test(document.querySelector('.runsheet-all, main > .prose')?.textContent || ''),
      table: document.querySelector('.runsheet-now tbody tr')?.getBoundingClientRect().top ?? -1,
      before: (() => { const d = document.querySelector('.runsheet-now details.runsheet-before'); return d && { open: d.open, says: d.querySelector('summary').textContent.trim(), links: [...d.querySelectorAll('li > a')].map((a) => a.getAttribute('href')) }; })(),
      height: document.documentElement.scrollHeight,
    }));
  };
  try {
    await openScreen(p, `#/host`);
    if (!(await p.$('main a[href="#/read/runsheet"]'))) problems.push('the console does not link to the run sheet');

    // 8.30am on Day 2: the day's table is on the first screen, and the rest fold.
    const day2 = await look(`?on=${DATES.days[1]}#/read/runsheet`);
    const d2 = day2.open[0];
    if (day2.open.length !== 1 || d2.part !== 'day2' || d2.h !== 'Day 2: steps 3 and 4') problems.push(`on Day 2 the run sheet opens at ${JSON.stringify(day2.open.map((o) => o.h))}, want Day 2 alone`);
    if (d2 && d2.says !== 'For Day 2, today.') problems.push(`Day 2 says "${d2?.says}", want "For Day 2, today."`);
    if (d2 && !(d2.top < 844)) problems.push(`Day 2's heading starts ${Math.round(d2.top)}px down, below the first screen`);
    if (!(day2.table > 0 && day2.table < 844)) problems.push(`Day 2's first row starts ${Math.round(day2.table)}px down; want it on the first screen`);
    if (day2.order !== 'h1 runsheet-now runsheet-all runsheet-rest' || !day2.aloud) problems.push(`on Day 2 the run sheet reads in the order "${day2.order}"${day2.aloud ? '' : ', with no word on saying timers aloud'}; want the title, the day, what applies to every session, then the rest`);
    if (d2 && d2.rows < 10) problems.push(`Day 2's table shows ${d2.rows} rows`);
    // What to open the night before: every Before line in the decks Day 2 uses, steps 3 and 4 and build time (v0.131).
    // The run sheet's own Before lines come first, such as trying the venue's wifi (v0.136, audit 133, F119).
    const general = [...readFileSync(join(APP, 'content/runsheet.md'), 'utf8').split('## ')[0].matchAll(/^Before: (.+)$/gm)].map((m) => m[1]);
    const inner = (t) => [...t.matchAll(/\]\((#[^)]+)\)/g)].map((m) => m[1]);
    const slidesWant = ['move3', 'move4', 'build'].flatMap((d) => readFileSync(join(APP, `content/sessions/${d}.md`), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim())
      .map((c, i) => (/^Before: /m.test(c) ? [`#/slides/${d}/${i + 1}`, ...inner([...c.matchAll(/^Before: (.+)$/gm)].map((m) => m[1]).join(' '))] : null)).filter(Boolean));
    // A Before line's own links follow its slide's link, such as a step's changes to open with (v0.165).
    const want = [...general.flatMap(inner), ...slidesWant.flat()];
    const things = general.length + slidesWant.length;
    const b2 = day2.before;
    if (general.length < 2 || !general.some((g) => /venue's wifi/.test(g))) problems.push(`the run sheet holds ${general.length} Before lines of its own; want the venue's wifi among them`);
    if (!b2 || b2.open || b2.says !== `Before Day 2: ${things} things to open or set up` || b2.links.join() !== want.join()) problems.push(`on Day 2 the list of what to open reads ${JSON.stringify(b2)}; want ${things} things, folded, linking ${want.join(', ')}`);
    // The sheet draws without waiting on its decks (v0.134, audit 133, F122): with step 3's deck held back, the
    // day's table shows, and the list comes once the deck does.
    {
      const held = [];
      await p.route('**/content/sessions/move3.md', (route) => { held.push(route); });
      await p.goto(`${base}/201/?on=${DATES.days[1]}&held=1#/read/runsheet`, { waitUntil: 'domcontentloaded' });   // a new address, so the page loads afresh
      const drawn = await p.waitForSelector('.runsheet-now tbody tr', { timeout: 8000 }).then(() => true, () => false);
      const early = await p.evaluate(() => ({ list: !!document.querySelector('.runsheet-before'), slots: [...document.querySelectorAll('[data-before-for]')].map((x) => !!x.dataset.ready) }));
      if (!drawn) problems.push('with step 3\'s deck held back, the run sheet does not draw: it waits on its decks before the day\'s table');
      else if (!held.length || early.list || early.slots.join() !== 'false') problems.push(`with step 3's deck held back, the sheet shows ${JSON.stringify(early)}, with ${held.length} requests held; want the table, and its list still to come`);
      await p.unroute('**/content/sessions/move3.md');
      for (const r of held) await r.continue().catch(() => {});
      if (!(await p.waitForSelector('.runsheet-now details.runsheet-before', { timeout: 10000 }).then(() => true, () => false))) problems.push('once step 3\'s deck arrives, the list before Day 2 does not follow');
    }
    if (day2.folded.length !== 5 || day2.folded.some((f) => f.open || f.seen)) problems.push(`on Day 2 the other formats are not all folded: ${JSON.stringify(day2.folded)}`);
    if (!day2.others) problems.push('the folds have no heading to say what they are');
    await p.$$eval('details.runsheet-later', (ds) => ds.forEach((d) => { d.open = true; }));
    const whole = await p.evaluate(() => document.documentElement.scrollHeight);
    if (day2.height > whole * 0.6) problems.push(`the run sheet on Day 2 is ${day2.height}px, ${Math.round((100 * day2.height) / whole)}% of the whole (${whole}px); want well under`);
    await p.$$eval('details.runsheet-later', (ds) => ds.forEach((d) => { d.open = false; }));   // the same address with a hash would not reload
    await p.click('details.runsheet-later[data-part="day1"] > summary');
    if (!(await p.locator('details.runsheet-later[data-part="day1"] tbody tr >> nth=0').isVisible())) problems.push('opening Day 1 does not show its table');

    // The day before a coffee chat, a week before the showcase, and after the last session.
    const cases = [
      [`?on=${dayAfter(DATES.chats[3], -1)}#/read/runsheet`, 'chat', `For Chat 4, on ${shown(DATES.chats[3])}, tomorrow.`],
      [`?on=${dayAfter(dateOf('days', /day 30/), -7)}#/read/runsheet`, 'showcase', `For Showcase, day 30, in both groups, on ${shown(dateOf('days', /day 30/))}, in 7 days.`],
      [`?on=${dayAfter(DATES.days[2], -86)}#/read/runsheet/day3`, 'day3', `For Day 3, on ${shown(DATES.days[2])}, in about 12 weeks.`],
      [`?on=${BEFORE}#/read/runsheet/nope`, 'opening', `For Chat 1: opening, on ${shown(FIRST)}, in 32 days.`],
      [`?on=${dayAfter(DATES.chats[1], -1)}#/read/runsheet`, 'chat', `For Chat 2, on ${shown(DATES.chats[1])}, tomorrow.`],
    ];
    for (const [url, part, says] of cases) {
      const r = await look(url);
      if (r.open.length !== 1 || r.open[0].part !== part || r.open[0].says !== says) problems.push(`${url} opens ${JSON.stringify(r.open.map((o) => [o.part, o.says]))}, want ${part}, "${says}"`);
      if (r.folded.length !== 5) problems.push(`${url} folds ${r.folded.length} formats, want 5`);
    }
    const after = await look(`?on=${LATER}#/read/runsheet`);
    if (after.order !== 'h1 prose runsheet-rest' || !after.aloud) problems.push(`after the last session the run sheet reads in the order "${after.order}"; want what applies to every session under the title, then the folds`);
    if (after.open.length || after.folded.length !== 6 || after.others) problems.push(`after the last session the run sheet opens ${after.open.length} and folds ${after.folded.length}, want every format folded and no heading over them`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     the run sheet opens at the session in hand', problems); else pass('flow     the run sheet opens at the session in hand');
}
