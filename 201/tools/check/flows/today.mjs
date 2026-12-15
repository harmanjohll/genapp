// Today and the menu, Start afresh, what loads before a tap, and the question asked first.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail } from '../lib.mjs';
import { newContext, browser, axeScan, openScreen } from '../env.mjs';

// ---------- Today and the menu: thinner on a session day, the calendar up in the week before, the menu in three groups ----------

export async function todayMenuFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const at = async (q, hash) => {
    await openScreen(p, `?group=days${q}${hash}`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  };
  const has = (sel, text) => p.locator(sel, { hasText: text }).count();
  try {
    await at('&on=2027-02-23', '#/today');
    if (await has('main a[href="#/calendar"]', 'Put every session')) problems.push('on a session day, Today still offers the calendar');
    if (await has('main a[href="#/plans"]', 'plans')) problems.push('on a session day, Today still offers the plans');
    if (!(await has('.card.next a[href="#/journal/log"]', 'learning log'))) problems.push('on a session day, Today does not offer the learning log');
    if (!(await has('main a[href="#/practice/move1"]', 'practice task'))) problems.push('on a session day, Today does not offer the practice task');
    const gap = await p.evaluate(() => {
      const a = document.querySelector('.card.next .actions'); const log = document.querySelector('.card.next .after-actions');
      return a && log ? log.getBoundingClientRect().top - a.getBoundingClientRect().bottom : -1;
    });
    if (gap < 20) problems.push(`the learning log link sits ${gap}px under the buttons, want at least 20`);

    await at('&on=2027-02-16', '#/today');
    if (!(await has('.card.next a[href="#/calendar"]', 'Put every session'))) problems.push('in the week before a session, the calendar is not under What to do now');
    if (!(await has('main a[href="#/plans"]', 'plans'))) problems.push('before a session, Today does not offer the plans');
    await at('&on=2027-02-09', '#/today');
    if (await has('.card.next a[href="#/calendar"]', 'Put every session')) problems.push('two weeks before a session, the calendar is under What to do now');
    if (!(await has('.card:not(.next) a[href="#/calendar"]', 'Put every session'))) problems.push('two weeks before a session, the calendar is not under What comes next');

    // The opening chat has its own slides (v0.26).
    await openScreen(p, `?group=chats&on=2027-01-14#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!(await p.locator('.card.next a[href="#/slides/opening/1"]').count())) problems.push('Today on the opening chat does not open its slides');
    await openScreen(p, `?group=chats&on=2027-01-28#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (await p.locator('a[href="#/slides/opening/1"]').count()) problems.push('Today on Chat 2 offers the opening slides');
    await openScreen(p, `?group=chats&on=2027-04-08#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!(await p.locator('.card.next a[href="#/slides/showcase/1"]').count())) problems.push('Today on the day 30 showcase does not open its slides');
    if (await p.locator('a[href="#/slides/build/1"]').count()) problems.push('Today on the day 30 showcase offers the build time slides');
    await openScreen(p, `?group=days&on=2027-02-23#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    const day1 = await p.$$eval('.card.next a[href^="#/slides/"]', (as) => as.map((a) => a.textContent.trim()));
    if (day1.join(' | ') !== 'Open the slides: Step 1, Root | Open the slides: Step 2, Experiment | Open the slides: Build time') problems.push(`Today on Day 1 offers ${day1.join(' | ')}`);

    await at('', '#/menu');
    const groups = await p.$$eval('nav .menu-group', (hs) => hs.map((h) => h.textContent.trim()));
    if (groups.join('|') !== 'Our sessions|Yours, on this phone|About the course') problems.push(`the menu groups are ${groups.join(', ')}`);
    const yours = await p.evaluate(() => {
      const h = [...document.querySelectorAll('nav .menu-group')].find((x) => /Yours/.test(x.textContent));
      let el = h && h.nextElementSibling; while (el && !el.matches('ul')) el = el.nextElementSibling;
      return el ? [...el.querySelectorAll('a')].map((a) => a.getAttribute('href')) : [];
    });
    if (yours.join(' ') !== '#/journal #/plans #/showcase #/record #/keep #/reset') problems.push(`Yours, on this phone holds ${yours.join(' ')}`);
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     Today and the menu', problems); else pass('flow     Today and the menu');
}

// ---------- Start afresh: shows what goes, offers a backup, clears only this app's keys, and only after two taps (v0.28) ----------
export async function resetFlow() {
  const problems = [];
  // No relay key from newContext here: the flow counts every key, and the reset screen needs no relay.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const ours = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('201:')).sort());
  const ready = () => p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  const text = async () => (await p.textContent('main')).replace(/\s+/g, ' ');
  try {
    await openScreen(p, `?on=2027-02-24#/reset`);
    await ready();
    if (!/holds nothing from this app yet/.test(await text())) problems.push('an empty phone is not told it holds nothing');
    if (await p.locator('[data-reset-ask]').count()) problems.push('an empty phone is offered the clear button');

    await p.evaluate(() => {
      const put = (k, v) => localStorage.setItem(`201:${k}`, JSON.stringify(v));
      put('group', 'days');
      put('journal', [{ id: 'r1', kind: 'note', date: '2027-02-24', session: '', answers: [{ prompt: 'Note', text: 'Ask for sources.' }], created: '2027-02-24T10:00:00.000Z', updated: '2027-02-24T10:00:00.000Z' }]);
      put('polls', { 'move1/2': 1 });
      put('live', { code: 'K7Q2', voter: 'aaaaaaa9' });
      put('calendar', { group: 'days', on: '2027-02-20', reminder: 'none', sessions: [] });
      localStorage.setItem('other:keep', 'x');   // another app at this address
    });
    await p.reload({ waitUntil: 'networkidle' });
    await ready();
    const items = await p.$$eval('#reset-holds ~ ul li', (lis) => lis.map((l) => l.textContent.trim()));
    const want = ['Your group (the three day group)', '1 journal entry', 'Your answers in the session slides', 'Your place in live room K7Q2'];
    for (const w of want) if (!items.includes(w)) problems.push(`the list of what goes lacks "${w}": ${items.join(' | ')}`);
    if (!items.some((i) => /small settings/.test(i))) problems.push('the list does not mention the small settings');
    if (!(await p.locator('#reset-keep ~ p a[href="#/keep"]').count())) problems.push('there is writing, and no offer of a backup first');
    if (!(await p.isVisible('[data-reset-ask]')) || await p.isVisible('[data-reset-go]')) problems.push('the first tap is not the only button showing');
    if ((await ours()).length !== 5) problems.push(`opening the screen changed what is kept: ${(await ours()).join(', ')}`);

    await p.click('[data-reset-ask]');
    if (!(await p.isVisible('[data-reset-go]'))) problems.push('the first tap does not ask to confirm');
    if (await p.evaluate(() => document.activeElement && document.activeElement.id) !== 'reset-q') problems.push('the question does not take focus after the first tap');
    problems.push(...(await axeScan(p)).map((x) => `axe while asking to confirm: ${x}`));
    await p.click('[data-reset-keep]');
    if (await p.isVisible('[data-reset-go]') || !(await p.isVisible('[data-reset-ask]'))) problems.push('Keep it all does not step back');
    if ((await ours()).length !== 5) problems.push('Keep it all cleared something');

    await p.click('[data-reset-ask]');
    await p.waitForTimeout(500);
    await Promise.all([p.waitForEvent('load'), p.click('[data-reset-go]')]);
    await ready();
    if (!p.url().endsWith('?on=2027-02-24#/reset/done')) problems.push(`after clearing, the address is ${p.url()}`);
    if ((await ours()).length) problems.push(`keys left after clearing: ${(await ours()).join(', ')}`);
    if (await p.evaluate(() => localStorage.getItem('other:keep')) !== 'x') problems.push('clearing touched another app\'s key');
    if (!/This phone is clear/.test(await text())) problems.push('the screen after clearing does not say the phone is clear');
    await p.click('main a[href="#/today"]');
    await p.waitForSelector('#group-form');
    if ((await p.textContent('h1')).trim() !== 'Which group are you in?') problems.push('after clearing, Today does not ask for the group');

    // A facilitator running a room is asked to close it first, and is offered no clear button.
    await p.evaluate(() => localStorage.setItem('201:host', JSON.stringify({ code: 'K7Q2', id: 'hostcheck1', deck: 'move1', n: 2, show: false, votes: {} })));
    await openScreen(p, `#/reset`);
    await ready();
    if (!(await p.locator('#reset-room').count()) || await p.locator('[data-reset-ask]').count()) problems.push('a running room does not ask to be closed first');
    // The address #/reset/done clears nothing on its own.
    await openScreen(p, `#/reset/done`);
    await ready();
    if (!(await ours()).includes('201:host') || /This phone is clear/.test(await text())) problems.push('#/reset/done with something kept says the phone is clear, or cleared it');
    if (await p.isVisible('footer a[href="#/reset"]')) problems.push('the footer offers Start afresh on its own screen');

    // Start afresh is a tap away on Today, on a session day and after the last one, and in the footer of every other screen (v0.34).
    for (const [on, what] of [['2027-02-23', 'a session day'], ['2027-12-31', 'after the last session']]) {
      await openScreen(p, `?group=days&on=${on}#/today`);
      await ready();
      if (!(await p.locator('main .afresh a[href="#/reset"]').count())) problems.push(`Today on ${what} has no Start afresh link`);
      if (!(await p.isVisible('footer a[href="#/reset"]'))) problems.push(`the footer on Today, ${what}, has no Start afresh link`);
    }
    await openScreen(p, `#/schedule`);
    await ready();
    await p.click('footer a[href="#/reset"]');
    if (!(await p.waitForFunction(() => location.hash === '#/reset' && /^Start afresh/.test(document.title), null, { timeout: 5000 }).catch(() => null))) problems.push('the footer link does not open Start afresh');
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     start afresh', problems); else pass('flow     start afresh');
}

// What a leader loads before tapping anything (audit 28, F28): under 250 KB, with the live room and the
// PowerPoint copy left until their screens open (v0.32). Then the live room loads, and leaving it is clean.
export async function weightFlow() {
  const problems = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const got = [];
  p.on('response', async (r) => {
    try { got.push([new URL(r.url()).pathname.replace(/^\/201\//, ''), (await r.body()).length]); } catch { /* a response with no body */ }
  });
  const ready = () => p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  let kb = 0;
  try {
    await openScreen(p, `?group=days&on=2027-02-23`);
    await ready();
    await p.waitForTimeout(300);
    kb = got.reduce((a, [, n]) => a + n, 0) / 1024;
    if (!got.length) problems.push('no files were counted');
    // The line came down from 250 KB to 230 KB once the screens opened now and then took their styles with them
    // (v0.60, audit 56, F57), so the next creep shows sooner.
    if (kb > 230) problems.push(`Today loads ${kb.toFixed(0)} KB before a tap, over the 230 KB line`);
    const early = got.map(([u]) => u).filter((u) => /^assets\/((live|sync|tablemap|pptx|journal|review|runsheet|record|reset|toys|diagrams)\.js|(scored|record|pictures|review)\.css)$/.test(u));
    if (early.length) problems.push(`Today loads ${early.join(', ')}, which only their own screens use`);
    got.length = 0;
    await p.click('.card.next a[href="#/live"]');
    await p.waitForSelector('h1:has-text("Join the live session")');
    await ready();
    if (!got.some(([u]) => u === 'assets/live.js')) problems.push('the live room did not load when its screen opened');
    await p.click('#menu-link');
    await p.waitForSelector('#menu-link:has-text("Close")');
    await openScreen(p, `?on=2027-02-23#/host`);
    await p.waitForSelector('#host-form');
    await p.click('#menu-link');
    await p.waitForSelector('#menu-link:has-text("Close")');
    // When the live room cannot load, the screen says so, and Try again loads it once the connection is back.
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errs.push(e.message));
    await q.route('**/assets/live.js', (r) => r.abort());
    await openScreen(q, `?on=2027-02-23#/live`);
    await q.waitForSelector('h1:has-text("We could not load the course")');
    await q.unroute('**/assets/live.js');
    await q.click('[data-retry]');
    await q.waitForSelector('h1:has-text("Join the live session")', { timeout: 5000 }).catch(() => problems.push('Try again did not load the live room once the connection was back'));
    // Each screen opened now and then loads its own styles, and draws only once they have loaded (v0.60, audit 56, F57).
    const SHEETS = [['#/checks/move1', 'scored'], ['#/toys/data', 'scored'], ['#/record', 'record'], ['#/record/certificate', 'record'], ['#/diagrams/voice', 'pictures'], ['#/slides/move3/4', 'pictures'], ['#/live', 'pictures'], ['#/review', 'review']];
    for (const [route, name] of SHEETS) {
      const s = await ctx.newPage();
      const asked = [];
      s.on('request', (r) => asked.push(new URL(r.url()).pathname.replace(/^\/201\//, '')));
      s.on('pageerror', (e) => errs.push(e.message));
      await openScreen(s, `?on=2027-02-23${route}`);
      if (!asked.includes(`assets/${name}.css`)) problems.push(`${route} did not load assets/${name}.css`);
      const styled = await s.evaluate((n) => [...document.styleSheets].some((x) => (x.href || '').endsWith(`assets/${n}.css`) && x.cssRules.length > 0), name);
      if (!styled) problems.push(`${route} drew before assets/${name}.css had loaded`);
      await s.close();
    }
    // A sheet that fails to load says so, and Try again loads it once the connection is back.
    const t = await ctx.newPage();
    t.on('pageerror', (e) => errs.push(e.message));
    await t.route('**/assets/record.css', (r) => r.abort());
    await openScreen(t, `?on=2027-02-23#/record`);
    await t.waitForSelector('h1:has-text("We could not load the course")');
    await t.unroute('**/assets/record.css');
    await t.click('[data-retry]');
    await t.waitForSelector('h1:has-text("What have we done so far?")', { timeout: 5000 }).catch(() => problems.push('Try again did not load the record once its styles could load'));
    await t.close();
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  await ctx.close();
  if (problems.length) fail('flow     the start stays light', problems); else pass(`flow     the start stays light: Today loads ${kb.toFixed(0)} KB before a tap`);
}

// ---------- Ask first: the question before the content, on a phone alone and in a live room (v0.29) ----------
export async function askFlow() {
  const problems = [];
  const errs = [];
  const watch = (page, who) => page.on('pageerror', (e) => errs.push(`${who}: ${e.message}`));
  // The first Ask first slide in move 2, read from the deck itself.
  const src = readFileSync(join(APP, 'content/sessions/move2.md'), 'utf8').replace(/\r/g, '');
  const chunks = src.split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
  const n = chunks.findIndex((c) => /^Ask first:/m.test(c)) + 1;
  const c = chunks[n - 1];
  const question = c.match(/^##\s+(.+)$/m)[1].trim();
  const held = c.split(/^Ask first:/m)[1];
  const options = held.split('\n').filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, '').trim());
  const answer = Number(c.match(/^Answer:\s*(\d+)/m)[1]) - 1;
  const heldTitle = held.match(/^##\s+(.+)$/m)[1].trim();
  const wrong = answer === 0 ? 1 : 0;
  const { inSentence } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  const said = inSentence(options[answer]);
  const anim = (p, sel) => p.$eval(sel, (el) => getComputedStyle(el).animationName);
  const animB = (p, sel) => p.$eval(sel, (el) => getComputedStyle(el, '::before').animationName);
  // Every property any animation on the page changes, apart from opacity: a phone that asks for less motion should have none.
  const moving = (p) => p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))]
    .filter((k) => !['offset', 'computedOffset', 'easing', 'composite', 'opacity'].includes(k)));
  const ctxs = [];
  const open = async (opts, who) => { const x = await newContext(opts); ctxs.push(x); const pg = await x.newPage(); watch(pg, who); return pg; };
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await test().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 50)); }
    problems.push(`timed out: ${what}`);
    return false;
  };
  try {
    // On a phone alone: guess, then show the answer; it stays shown.
    const q = await open({ viewport: { width: 390, height: 844 } }, 'phone alone');
    await openScreen(q, `#/slides/move2/${n}`);
    await q.waitForSelector('[data-reveal]');
    if ((await q.textContent('h1')).trim() !== question) problems.push(`slide ${n} is titled "${await q.textContent('h1')}", want the question`);
    if (await q.isVisible('#ask-answer') || await q.isVisible(`h2:has-text("${heldTitle}")`)) problems.push('the answer shows before the leader has guessed');
    if (!/have a guess first/.test(await q.textContent('main'))) problems.push('no line asks for a guess first');
    await q.click(`.poll .choice >> nth=${wrong}`);
    if (!(await q.locator('.choice.chose').count())) problems.push('a choice made gets no motion');
    if (await animB(q, '.choice.chose') !== 'sweep') problems.push('a choice made does not fill with colour');
    if (await animB(q, '.poll .status.said') !== 'tick') problems.push('the saved line gets no tick');
    await q.click('[data-reveal]');
    if (!(await q.isVisible('#ask-answer')) || !(await q.isVisible(`h2:has-text("${heldTitle}")`))) problems.push('Show the answer does not show what was held back');
    const line = (await q.textContent('.ask-right')).trim();
    if (line !== `The answer is ${said}.`) problems.push(`after a wrong guess the answer reads "${line}"`);
    if (await q.evaluate(() => document.activeElement && document.activeElement.className) !== 'ask-right') problems.push('the answer does not take focus');
    const marked = await q.$$eval('.poll .choice', (cs) => cs.map((x, i) => [i, x.classList.contains('is-answer'), x.textContent.includes('The answer')]).filter(([, a, b]) => a || b));
    if (JSON.stringify(marked) !== JSON.stringify([[answer, true, true]])) problems.push(`the marked options are ${JSON.stringify(marked)}, want only ${answer} marked in words`);
    if (!/Yours/.test(await q.textContent(`.poll .choice >> nth=${wrong}`))) problems.push('a wrong guess is not marked as the leader\'s own once the answer shows');
    if (!(await q.$eval('fieldset.ask-poll', (f) => f.disabled))) problems.push('the guess can still change once the answer shows');
    if (await anim(q, '#ask-answer') !== 'arrive') problems.push('the answer arrives without its motion');
    if (await animB(q, '.choice.is-answer') !== 'sweep') problems.push('the answer\'s option does not fill with colour');
    if (await anim(q, '.pill.answer-pill') !== 'pop') problems.push('the answer\'s pill does not pop in');
    problems.push(...(await axeScan(q)).map((x) => `axe with the answer shown: ${x}`));
    await q.reload({ waitUntil: 'networkidle' });
    await q.waitForSelector('#ask-answer');
    if (!(await q.isVisible('#ask-answer')) || await q.isVisible('[data-reveal]')) problems.push('the answer is hidden again after a reload');
    if (await anim(q, '#ask-answer') !== 'none') problems.push('the answer moves again on a later visit');

    // A phone that asks for less motion sees a gentle version (v0.35): fades and colour, and nothing that moves.
    const still = await open({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, 'phone, less motion');
    await openScreen(still, `#/slides/move2/${n}`);
    await still.click(`.poll .choice >> nth=${answer}`);
    if (await animB(still, '.choice.chose') !== 'glow') problems.push('on a phone that asks for less motion, a choice made does not fade in its colour');
    await still.click('[data-reveal]');
    if ((await still.textContent('.ask-right')).trim() !== `The answer is ${said}, as you said.`) problems.push('a right guess is not acknowledged');
    if (await anim(still, '#ask-answer') !== 'fade') problems.push('on a phone that asks for less motion, the answer does not fade in');
    const moved = await moving(still);
    if (moved.length) problems.push(`on a phone that asks for less motion, something still moves: ${moved.join(', ')}`);

    // In a live room: the console holds the answer back, then shows it to every phone and the screen.
    const hp = await open({ viewport: { width: 1280, height: 800 } }, 'console');
    await openScreen(hp, `#/host`);
    await hp.evaluate(({ n }) => localStorage.setItem('201:host', JSON.stringify({ code: 'A5K9', id: 'askcheck01', deck: 'move2', n, show: false, votes: {} })), { n });
    await openScreen(hp, `#/host/A5K9`);
    await hp.waitForSelector('[data-reveal]');
    if ((await hp.textContent('#ask-h')).trim() !== 'The answer, for your eyes only') problems.push('the console does not hold the answer for the facilitator alone');
    const pp = await open({ viewport: { width: 390, height: 844 } }, 'phone in the room');
    await openScreen(pp, `#/live/A5K9`);
    const sp = await open({ viewport: { width: 1920, height: 1080 } }, 'screen');
    await openScreen(sp, `#/screen/A5K9`);
    await until(async () => (await pp.textContent('h1')).trim() === question, 8000, 'the phone shows the question');
    await until(async () => (await sp.textContent('h1')).trim() === question, 8000, 'the screen shows the question');
    if (await pp.isVisible('#ask-answer') || !(await pp.isVisible('.ask-wait'))) problems.push('the phone shows the answer before the facilitator does, or does not say who will');
    if (await pp.locator('[data-reveal]').count()) problems.push('a phone in a room can show the answer itself');
    if (await sp.isVisible('#ask-answer') || (await sp.locator('.poll-list li').count()) !== options.length) problems.push('the screen shows the answer early, or not every option');
    await pp.click(`.poll .choice >> nth=${answer}`);
    await until(async () => /1 answer\b/.test(await hp.textContent('#host-results')), 8000, 'the console counts the vote');
    if (!(await hp.locator('#host-results .is-answer').count())) problems.push('the console does not mark the answer for the facilitator');
    await hp.click('[data-show]');
    await until(async () => (await pp.locator('#room-results .results.grow').count()) > 0, 8000, 'the phone shows the results, growing');
    await until(async () => /showing how the room answered/.test(await pp.textContent('#live-said')), 3000, 'the phone says the results are showing');
    if (await pp.locator('#room-results .is-answer').count()) problems.push('the phone\'s results mark the answer before it is shown');
    if (await anim(pp, '#room-results .result-bar rect') !== 'bar-grow') problems.push('the bars do not grow as they first show');
    await hp.click('[data-reveal]');
    await until(async () => pp.isVisible('#ask-answer'), 8000, 'the phone shows the answer');
    await until(async () => sp.isVisible('#ask-answer'), 8000, 'the screen shows the answer');
    if ((await pp.textContent('.ask-right')).trim() !== `The answer is ${said}, as you said.`) problems.push(`the phone's answer reads "${await pp.textContent('.ask-right')}"`);
    await until(async () => (await pp.textContent('#live-said')).trim() === `The answer is ${said}, as you said.`, 3000, 'the phone says the answer');
    if (!(await pp.$eval('fieldset.ask-poll', (f) => f.disabled))) problems.push('a phone can change its guess once the answer shows');
    if (!/The answer/.test(await pp.textContent('#room-results .is-answer'))) problems.push('the phone\'s results do not mark the answer in words');
    if (!(await sp.locator('#room-results .is-answer.arrive').count())) problems.push('the screen does not mark the answer as it arrives');
    if ((await hp.textContent('#ask-h')).trim() !== 'The answer, showing to the room') problems.push('the console does not say the answer is showing');
    if (await pp.isVisible('.ask-wait')) problems.push('the phone still says the facilitator will show the answer');
    problems.push(...(await axeScan(pp)).map((x) => `axe on the phone with the answer shown: ${x}`));
    problems.push(...(await axeScan(sp)).map((x) => `axe on the screen with the answer shown: ${x}`));
    // On to the next slide and back: the answer is held back again, and the phone's guess stays.
    await hp.click('[data-go="1"]');
    await until(async () => (await pp.textContent('h1')).trim() !== question, 8000, 'the phone moves on');
    await hp.click('[data-go="-1"]');
    await until(async () => (await pp.textContent('h1')).trim() === question, 8000, 'the phone comes back');
    if (await pp.isVisible('#ask-answer')) problems.push('coming back to the slide shows the answer before the facilitator does');
    if (!(await pp.isChecked(`.poll input >> nth=${answer}`))) problems.push('the phone forgot its guess');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  for (const x of ctxs) await x.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     ask first', problems); else pass('flow     ask first');
}
