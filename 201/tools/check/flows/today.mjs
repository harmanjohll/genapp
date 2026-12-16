// Today and the menu, Start afresh, what loads before a tap, and the question asked first.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail, writingProblems, moveWords, otherSteps, DATES, SCHEDULE, dayAfter, dateOf, EARLIER, LATER, AT_ONCE } from '../lib.mjs';
import { newContext, browser, axeScan, openScreen, arrive } from '../env.mjs';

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
    await at(`&on=${DATES.days[0]}`, '#/today');
    if (await has('main a[href="#/calendar"]', 'Put every session')) problems.push('on a session day, Today still offers the calendar');
    if (await has('main a[href="#/plans"]', 'plans')) problems.push('on a session day, Today still offers the plans');
    if (!(await has('.card.next a[href="#/journal/log"]', 'learning log'))) problems.push('on a session day, Today does not offer the learning log');
    if (!(await has('main a[href="#/practice/move1"]', 'practice task'))) problems.push('on a session day, Today does not offer the practice task');
    const gap = await p.evaluate(() => {
      const a = document.querySelector('.card.next .actions'); const log = document.querySelector('.card.next .after-actions');
      return a && log ? log.getBoundingClientRect().top - a.getBoundingClientRect().bottom : -1;
    });
    if (gap < 20) problems.push(`the learning log link sits ${gap}px under the buttons, want at least 20`);

    await at(`&on=${dayAfter(DATES.days[0], -7)}`, '#/today');
    if (!(await has('.card.next a[href="#/calendar"]', 'Put every session'))) problems.push('in the week before a session, the calendar is not under What to do now');
    if (!(await has('main a[href="#/plans"]', 'plans'))) problems.push('before a session, Today does not offer the plans');
    await at(`&on=${dayAfter(DATES.days[0], -14)}`, '#/today');
    if (await has('.card.next a[href="#/calendar"]', 'Put every session')) problems.push('two weeks before a session, the calendar is under What to do now');
    if (!(await has('.card:not(.next) a[href="#/calendar"]', 'Put every session'))) problems.push('two weeks before a session, the calendar is not under What comes next');

    // The opening chat has its own slides (v0.26).
    await openScreen(p, `?group=chats&on=${DATES.chats[0]}#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!(await p.locator('.card.next a[href="#/slides/opening/1"]').count())) problems.push('Today on the opening chat does not open its slides');
    // On a session's own day, what it asked us to bring stays, under the buttons and above the learning log (v0.138):
    // Chat 1 is at 2.30pm, and a leader who opens the app at lunch had nothing to remind them of their hour.
    const asked = SCHEDULE.groups.chats.sessions.find((x) => x.date === DATES.chats[0]).before;
    const bring = await p.evaluate(() => {
      const b = document.querySelector('.card.next .before-today');
      const a = document.querySelector('.card.next .actions'); const log = document.querySelector('.card.next .after-actions');
      return b ? { says: b.textContent.trim(), order: !!(a && log && (a.compareDocumentPosition(b) & 4) && (b.compareDocumentPosition(log) & 4)) } : null;
    });
    if (!asked || bring?.says !== `Before we start today: ${asked}`) problems.push(`on Chat 1's own day, Today says ${JSON.stringify(bring?.says)}; want "Before we start today: ${asked}"`);
    else if (!bring.order) problems.push("on Chat 1's own day, what to bring is not between the buttons and the learning log");
    // Between sessions, a Before line that asks us to try something at school has the learning log beside it, which
    // asks what we tried and what happened (v0.142). Not on Day 3's eve, whose Before line asks a colleague instead.
    const between = async (q) => { await openScreen(p, q); await p.waitForFunction(() => !document.querySelector('main[aria-busy]')); return p.locator('.card.next .log-between a[href="#/journal/log"]').count(); };
    if (!(await between(`?group=chats&on=${dayAfter(DATES.chats[1])}#/today`))) problems.push('between Chat 2 and Chat 3, Today does not offer a learning log for what happened at school');
    if (await between(`?group=days&on=${dayAfter(DATES.days[2], -1)}#/today`)) problems.push("on Day 3's eve, whose Before line asks a colleague, Today offers the learning log for what happened at school");
    await openScreen(p, `?group=chats&on=${DATES.chats[1]}#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (await p.locator('a[href="#/slides/opening/1"]').count()) problems.push('Today on Chat 2 offers the opening slides');
    await openScreen(p, `?group=chats&on=${dateOf('chats', /day 30/)}#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!(await p.locator('.card.next a[href="#/slides/showcase/1"]').count())) problems.push('Today on the day 30 showcase does not open its slides');
    if (await p.locator('a[href="#/slides/build/1"]').count()) problems.push('Today on the day 30 showcase offers the build time slides');
    await openScreen(p, `?group=days&on=${DATES.days[0]}#/today`);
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

// ---------- What comes next follows through (v0.84, audit 83, F79) ----------
// On the day before the first session, every session day, the day after each, and the day after the last, for both
// groups: Today offers only steps our sessions have met, the last session's first (in step order once every session
// is past), two at most, names them, and points to what is left when there is more. Until a session has met a step,
// it offers the coming session's; before the first session, a toy problem that needs no account leads (v0.85). Every
// offer names its time. With progress, it moves on: the met steps done, the coming session's step and a toy problem;
// all five done, the certificate. Every screen keeps the writing rules, the step rule included.
export async function followFlow() {
  const problems = [];
  const errs = [];
  const tri = (n) => ({ at: `${dayAfter(EARLIER, n)}T02:00:00.000Z`, score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' });
  const visit = async (state, q) => {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript((st) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(st)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
    }, state);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    await openScreen(p, `${q}#/today`);
    const seen = await p.evaluate(() => {
      const main = document.querySelector('main');
      const hrefs = (re) => [...main.querySelectorAll('a[href]')].map((a) => a.getAttribute('href')).filter((h) => re.test(h));
      return {
        practice: hrefs(/^#\/practice\/move\d$/).map((h) => Number(h.slice(-1))),
        // A task done elsewhere is ticked off from here, straight at its tick (v0.154, audit 153, F134).
        tick: hrefs(/^#\/practice\/move\d\/done$/).map((h) => Number(h.match(/move(\d)/)[1])),
        checks: hrefs(/^#\/checks\/move\d$/).length,
        toys: hrefs(/^#\/toys\//).length,
        // The step each toy problem is on, in the order offered, and the steps offered Go further (v0.90, F84, F85).
        toySteps: [...main.querySelectorAll('a[href^="#/toys/"]')].map((a) => Number((a.parentElement.textContent.match(/on step (\d)/) || [])[1])),
        further: hrefs(/^#\/practice\/move\d\/further$/).map((h) => Number(h.match(/move(\d)/)[1])),
        lead: (main.querySelector('p.follow') || {}).textContent || '',
        // Every offer names its time (v0.85, audit 83, F80): a practice task or a toy problem in minutes, a check in questions.
        untimed: [...main.querySelectorAll('p')].filter((x) => x.querySelector('a[href^="#/practice/move"], a[href^="#/toys/"], a[href^="#/checks/move"]') && !/\bminutes\b|\bquestions\b/.test(x.textContent)).map((x) => x.textContent.trim()),
        more: hrefs(/^#\/record\/certificate$/).length,
        done: /Every step is done/.test(main.textContent),
        // Three ways to keep going, once nothing is left to offer (v0.125, audit 123, F111): the optional courses are
        // the third (v0.161, audit 158, F139).
        onward: Boolean(main.querySelector('a[href="#/toys"]') && main.querySelector('a[href="#/examples"]') && main.querySelector('a[href="#/read/course/further"]')),
        // Between sessions, the slides of the one just held, for a leader called away (v0.155, audit 153, F135).
        catchUp: [...main.querySelectorAll('p.catch-up')].map((x) => ({ text: x.textContent.replace(/\s+/g, ' ').trim(), links: [...x.querySelectorAll('a')].map((a) => a.getAttribute('href')) })),
        text: main.innerText,
      };
    });
    await ctx.close();
    return seen;
  };
  const named = (ns) => (ns.length === 1 ? `step ${ns[0]}` : `steps ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`);
  let dates = 0;
  try {
    const ctx = await newContext();
    const p = await ctx.newPage();
    await openScreen(p, '#/course');
    const { groups, tasks, toys, decks } = await p.evaluate(async () => {
      const sched = await (await import('./assets/schedule.js')).loadSchedule();
      const { decksFor } = await import('./assets/schedule.js');
      const prac = await (await import('./assets/practice.js')).loadPractice();
      const play = await (await import('./assets/toys.js')).loadToys();
      return {
        toys: play.toys.map((t) => ({ id: t.id, title: t.title, of: t.items.length })),
        groups: Object.fromEntries(Object.entries(sched.groups).map(([k, g]) => [k, g.sessions.filter((x) => x.date).map((x) => ({ name: x.name, date: x.date, steps: x.moves.map((m) => m.n) }))])),
        tasks: prac.tasks.map((t) => t.move),
        // Each session's decks, as Every session lists them, less build time, which is the same each session.
        decks: Object.fromEntries(await Promise.all(Object.entries(sched.groups).map(async ([k, g]) => [k, Object.fromEntries(await Promise.all(g.sessions.filter((x) => x.date).map(async (x) => [x.date, (await decksFor(x)).map((d) => d.code).filter((c) => c !== 'build')])))]))),
      };
    });
    // What a leader reads on a deck's slides: the words above its Notes, less the lines that set a timer, a picture or
    // an answer, at 200 words a minute, as the review list counts a page.
    const deckWords = (code) => readFileSync(join(APP, `content/sessions/${code}.md`), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1)
      .map((c) => c.split(/^Notes:/m)[0].split('\n').filter((l) => !/^(Time|Picture|Answer):/.test(l)).join(' '))
      .join(' ').replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
    const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
    const asNumber = (w) => (WORD.includes(w) ? WORD.indexOf(w) : Number(w));
    await ctx.close();
    if (Object.keys(groups).length < 2 || tasks.length !== 5) problems.push(`read ${Object.keys(groups).length} groups and ${tasks.length} practice tasks from the content`);

    // Every date for both groups, opened four at a time (v0.116, audit 113, F105); the problems still come out in date order.
    const stops = Object.entries(groups).flatMap(([code, sessions]) =>
      [...new Set([dayAfter(sessions[0].date, -1), ...sessions.flatMap((x) => [x.date, dayAfter(x.date)])])].sort().map((d) => ({ code, sessions, d })));
    const seenAt = [];
    for (let i = 0; i < stops.length; i += AT_ONCE) {
      seenAt.push(...(await Promise.all(stops.slice(i, i + AT_ONCE).map(({ code, d }) => visit({}, `?group=${code}&on=${d}`)))));
    }
    for (const [i, { code, sessions, d }] of stops.entries()) {
      const last = sessions[sessions.length - 1].date;
      dates += 1;
      const met = [];
      for (const x of sessions.filter((y) => y.date <= d).reverse()) for (const n of x.steps) if (tasks.includes(n) && !met.includes(n)) met.push(n);
      if (d > last) met.sort((a, b) => a - b);
      const coming = sessions.find((x) => x.date > d);
      // Before the first session, a toy problem leads, so the practice tasks have one place left (v0.85, F81).
      const first = d < sessions[0].date;
      const want = (met.length ? met : coming && !sessions.some((x) => x.date === d) ? coming.steps.filter((n) => tasks.includes(n)) : []).slice(0, first ? 1 : 2).sort((a, b) => a - b);
      const got = seenAt[i];
      const where = `${code} on ${d}`;
      if (got.untimed.length) problems.push(`${where}, an offer names no time: ${JSON.stringify(got.untimed)}`);
      if (got.toys !== (first ? 1 : 0)) problems.push(`${where}, Today offers ${got.toys} toy problems on a fresh phone; want ${first ? 1 : 0}`);
      if (JSON.stringify(got.practice) !== JSON.stringify(want)) problems.push(`${where}, Today offers the practice tasks for ${JSON.stringify(got.practice)}; want ${JSON.stringify(want)}`);
      if (got.practice.some((n) => met.length && !met.includes(n))) problems.push(`${where}, Today offers a step no session has met yet`);
      // The session just held, between sessions only: on a session day its own slides lead, and after the last there is
      // nothing left to catch up for.
      const held = sessions.filter((y) => y.date < d).pop();
      const codes = held && d <= last && !sessions.some((y) => y.date === d) ? decks[code][held.date] : [];
      if (!codes.length) {
        if (got.catchUp.length) problems.push(`${where}, Today offers slides to catch up on: ${JSON.stringify(got.catchUp)}; want none`);
      } else {
        const short = held.name.split(':')[0];
        const c = got.catchUp[0] || { text: '', links: [] };
        const m = c.text.match(/^Missed (.+?), or want another look\? Its slides take about (\w+) minutes? to read: .+\.$/);
        const mins = Math.max(1, Math.round(codes.reduce((a, k) => a + deckWords(k), 0) / 200));
        if (got.catchUp.length !== 1 || !m || m[1] !== short || JSON.stringify(c.links) !== JSON.stringify(codes.map((k) => `#/slides/${k}/1`))) problems.push(`${where}, Today's catch up reads ${JSON.stringify(got.catchUp)}; want one line, Missed ${short}, or want another look?, with its time, linking ${codes.join(', ')}`);
        else if (!(Math.abs(asNumber(m[2]) - mins) <= 1) || (mins <= 10 && !WORD.includes(m[2]))) problems.push(`${where}, Today says ${held.name}'s slides take about ${m[2]} minutes; the decks hold about ${mins}, in words up to ten`);
      }
      if (JSON.stringify(got.tick) !== JSON.stringify(got.practice)) problems.push(`${where}, Today offers to tick off the tasks for ${JSON.stringify(got.tick)}; want the same as the tasks it offers, ${JSON.stringify(got.practice)}`);
      const lead = met.length ? `${sessions.some((x) => x.date === d) ? 'After the session, let' : 'Let'}'s follow through on ${named(want)}.` : first ? "Before we meet, let's warm up with a toy problem. It needs no account." : '';
      if (got.lead.trim() !== lead) problems.push(`${where}, the lead reads "${got.lead.trim()}"; want "${lead}"`);
      if (got.more !== (met.length > 2 ? 1 : 0)) problems.push(`${where}, ${got.more} links to what is left; want ${met.length > 2 ? 1 : 0}`);
      if (got.checks || got.done) problems.push(`${where}, a fresh phone is offered a check or the certificate`);
      const words = [...writingProblems(got.text), ...moveWords(got.text), ...otherSteps(got.text)];
      if (words.length) problems.push(...words.map((w) => `${where}: ${w}`));
    }

    // With saved progress, each case a visit and what Today should show. They open four at a time, and are checked in order (v0.116).
    const ahead = [];
    // After Day 2, steps 3 and 4 done: Today goes back for steps 1 and 2, with nothing more to point to.
    const done = (ns) => ({ practice: Object.fromEntries(ns.map((n) => [n, dayAfter(EARLIER, n)])), checks: Object.fromEntries(ns.map((n) => [`move${n}`, [tri(n)]])) });
    ahead.push([() => visit({ group: 'days', ...done([3, 4]) }, `?on=${dayAfter(DATES.days[1])}`), (got) => {
      if (JSON.stringify(got.practice) !== '[1,2]' || got.lead.trim() !== "Let's follow through on steps 1 and 2." || got.more) problems.push(`after Day 2 with steps 3 and 4 done, Today offers ${JSON.stringify(got)}`);
    }]);
    // After Chat 2, step 1 done: no step is left open, so Today offers the coming chat's step 2, then a toy problem on step 1.
    ahead.push([() => visit({ group: 'chats', ...done([1]) }, `?on=${dayAfter(DATES.chats[1])}`), (got) => {
      if (JSON.stringify(got.practice) !== '[2]' || got.toys !== 1 || got.lead || got.more || got.done) problems.push(`after Chat 2 with step 1 done, Today offers ${JSON.stringify({ ...got, text: undefined })}`);
    }]);
    // After Day 3, all five done: the certificate, and two toy problems at most.
    ahead.push([() => visit({ group: 'days', ...done([1, 2, 3, 4, 5]) }, `?on=${dayAfter(DATES.days[2])}`), (got) => {
      if (!got.done || got.more !== 1 || got.practice.length || got.checks || JSON.stringify(got.toySteps) !== '[1,2]' || got.untimed.length) problems.push(`after Day 3 with all five done, Today offers ${JSON.stringify({ ...got, text: undefined })}; want toy problems on steps 1 and 2`);
    }]);
    // A leader ahead (v0.90, audit 88). After Day 1 with all five done, the toy problems go in the order of the steps (F85).
    ahead.push([() => visit({ group: 'days', ...done([1, 2, 3, 4, 5]) }, `?on=${dayAfter(groups.days[0].date)}`), (got) => {
      if (!got.done || got.lead || got.practice.length || got.toys !== 2 || got.toySteps.some((n, i) => i && n < got.toySteps[i - 1]) || got.untimed.length) problems.push(`after Day 1 with all five done, Today offers ${JSON.stringify({ ...got, text: undefined })}; want two toy problems in the order of the steps, with no lead`);
    }]);
    // Before the first chat with all five done, no warm up: the toy problems are offers like any other (F83), and
    // they fill both places (v0.93).
    ahead.push([() => visit({ group: 'chats', ...done([1, 2, 3, 4, 5]) }, `?on=${dayAfter(groups.chats[0].date, -1)}`), (got) => {
      if (!got.done || got.lead || JSON.stringify(got.toySteps) !== '[1,2]' || /warm up/.test(got.text) || got.untimed.length) problems.push(`before the first chat with all five done, Today offers ${JSON.stringify({ ...got, text: undefined })}; want the certificate and toy problems on steps 1 and 2, with no warm up`);
    }]);
    // A step started on our own comes first until it is done (v0.93). Before Chat 1, which teaches no step, the step 1
    // task tried: its check, then a toy problem.
    const tried = (ns) => ({ practice: Object.fromEntries(ns.map((n) => [n, EARLIER])) });
    ahead.push([() => visit({ group: 'chats', ...tried([1]) }, `?on=${dayAfter(groups.chats[0].date, -1)}`), (got) => {
      if (got.checks !== 1 || JSON.stringify(got.toySteps) !== '[2]' || got.lead.trim() !== "Let's finish what we started on step 1." || got.untimed.length) problems.push(`before the first chat with the step 1 task tried, Today offers ${JSON.stringify({ ...got, text: undefined })}; want its check first, then a toy problem on step 2`);
    }]);
    // Before Day 1, the step 4 task tried: its check first, then the coming day's step 1 task.
    ahead.push([() => visit({ group: 'days', ...tried([4]) }, `?on=${dayAfter(groups.days[0].date, -1)}`), (got) => {
      if (got.checks !== 1 || JSON.stringify(got.practice) !== '[1]' || got.lead.trim() !== "Let's finish what we started on step 4." || got.untimed.length) problems.push(`before Day 1 with the step 4 task tried, Today offers ${JSON.stringify({ ...got, text: undefined })}; want the step 4 check, then the step 1 task`);
    }]);
    // Every toy problem passed too: Go further is the last thing on a step, timed, until it has been opened (F84).
    const passed = { toys: Object.fromEntries(toys.map((t) => [t.id, [{ at: `${DATES.days[2]}T02:00:00.000Z`, score: t.of, of: t.of, picks: [], v: 'x' }]])) };
    ahead.push([() => visit({ group: 'days', ...done([1, 2, 3, 4, 5]), ...passed }, `?on=${dayAfter(DATES.days[2])}`), (got) => {
      if (!got.done || got.toys || JSON.stringify(got.further) !== '[1,2]' || got.untimed.length) problems.push(`after Day 3 with everything passed, Today offers ${JSON.stringify({ ...got, text: undefined })}; want Go further on steps 1 and 2`);
    }]);
    ahead.push([() => visit({ group: 'days', ...done([1, 2, 3, 4, 5]), ...passed, further: { 1: DATES.days[2], 2: DATES.days[2] } }, `?on=${dayAfter(DATES.days[2])}`), (got) => {
      if (JSON.stringify(got.further) !== '[3,4]') problems.push(`with Go further opened on steps 1 and 2, Today offers it on ${JSON.stringify(got.further)}; want [3,4]`);
      if (got.onward) problems.push('with Go further still to open, Today also offers the three ways to keep going');
    }]);
    // Everything done and opened, a week before Day 1 and after the last session: three ways to keep going (v0.125, F111; v0.161, F139).
    const everything = { group: 'days', ...done([1, 2, 3, 4, 5]), ...passed, further: Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n, EARLIER])) };
    for (const on of [dayAfter(DATES.days[0], -7), dayAfter(DATES.days[DATES.days.length - 1])]) {
      ahead.push([() => visit(everything, `?on=${on}`), (got) => {
        if (!got.done || !got.onward || got.toys || got.further.length || !/Would you like more\? Here are three ways to keep going\./.test(got.text)) problems.push(`on ${on}, with everything done, Today offers ${JSON.stringify({ ...got, text: got.text.slice(0, 300) })}; want the certificate and three ways to keep going`);
      }]);
    }
    // Before the first session, with the first toy problem passed: the next one leads instead.
    const [t1, t2] = toys;
    ahead.push([() => visit({ group: 'chats', toys: { [t1.id]: [{ at: `${dayAfter(DATES.chats[0], -2)}T02:00:00.000Z`, score: t1.of, of: t1.of, picks: [], v: 'x' }] } }, `?on=${dayAfter(groups.chats[0].date, -1)}`), (got) => {
      if (got.toys !== 1 || !got.text.includes(t2.title) || got.text.includes(t1.title)) problems.push(`before the first chat, with the first toy problem passed, Today offers ${JSON.stringify({ ...got, text: undefined })}`);
    }]);
    for (let i = 0; i < ahead.length; i += AT_ONCE) {
      const batch = ahead.slice(i, i + AT_ONCE);
      const seen = await Promise.all(batch.map(([open]) => open()));
      batch.forEach(([, check], j) => check(seen[j]));
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = `flow     Today follows through: the steps met first, two at most, across ${dates} dates in both groups`;
  if (problems.length) fail(name, problems); else pass(name);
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
    const resetOn = dayAfter(DATES.days[0]);
    await openScreen(p, `?on=${resetOn}#/reset`);
    await ready();
    if (!/holds nothing from this app yet/.test(await text())) problems.push('an empty phone is not told it holds nothing');
    if (await p.locator('[data-reset-ask]').count()) problems.push('an empty phone is offered the clear button');

    await p.evaluate(({ on, added }) => {
      const put = (k, v) => localStorage.setItem(`201:${k}`, JSON.stringify(v));
      put('group', 'days');
      put('journal', [{ id: 'r1', kind: 'note', date: on, session: '', answers: [{ prompt: 'Note', text: 'Ask for sources.' }], created: `${on}T10:00:00.000Z`, updated: `${on}T10:00:00.000Z` }]);
      put('polls', { 'move1/2': 1 });
      put('live', { code: 'K7Q2', voter: 'aaaaaaa9' });
      put('calendar', { group: 'days', on: added, reminder: 'none', sessions: [] });
      localStorage.setItem('other:keep', 'x');   // another app at this address
    }, { on: resetOn, added: dayAfter(DATES.days[0], -3) });
    await arrive(p, null);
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
    if (!p.url().endsWith(`?on=${resetOn}#/reset/done`)) problems.push(`after clearing, the address is ${p.url()}`);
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
    for (const [on, what] of [[DATES.days[0], 'a session day'], [LATER, 'after the last session']]) {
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
    await openScreen(p, `?group=days&on=${DATES.days[0]}`);
    await ready();
    await p.waitForTimeout(300);
    kb = got.reduce((a, [, n]) => a + n, 0) / 1024;
    if (!got.length) problems.push('no files were counted');
    // The line came down from 250 KB to 230 KB once the screens opened now and then took their styles with them
    // (v0.60, audit 56, F57), so the next creep shows sooner. It came down to 210 KB once the plans and the showcase
    // cards loaded only when opened (v0.143), from 229.7 to 202.3.
    if (kb > 210) problems.push(`Today loads ${kb.toFixed(0)} KB before a tap, over the 210 KB line`);
    const early = got.map(([u]) => u).filter((u) => /^assets\/((live|sync|tablemap|pptx|journal|review|runsheet|record|reset|toys|diagrams|plans|showcase|qr|slides)\.js|(scored|record|pictures|review|live)\.css)$/.test(u));
    if (early.length) problems.push(`Today loads ${early.join(', ')}, which only their own screens use`);
    got.length = 0;
    await p.click('.card.next a[href="#/live"]');
    await p.waitForSelector('h1:has-text("Join the live session")');
    await ready();
    if (!got.some(([u]) => u === 'assets/live.js')) problems.push('the live room did not load when its screen opened');
    await p.click('#menu-link');
    await p.waitForSelector('#menu-link:has-text("Close")');
    await openScreen(p, `?on=${DATES.days[0]}#/host`);
    await p.waitForSelector('#host-form');
    await p.click('#menu-link');
    await p.waitForSelector('#menu-link:has-text("Close")');
    // When the live room cannot load, the screen says so, and Try again loads it once the connection is back.
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errs.push(e.message));
    await q.route('**/assets/live.js', (r) => r.abort());
    await openScreen(q, `?on=${DATES.days[0]}#/live`);
    await q.waitForSelector('h1:has-text("We could not load the course")');
    await q.unroute('**/assets/live.js');
    await q.click('[data-retry]');
    await q.waitForSelector('h1:has-text("Join the live session")', { timeout: 5000 }).catch(() => problems.push('Try again did not load the live room once the connection was back'));
    // Each screen opened now and then loads its own styles, and draws only once they have loaded (v0.60, audit 56, F57).
    const SHEETS = [['#/checks/move1', 'scored'], ['#/toys/data', 'scored'], ['#/record', 'record'], ['#/record/certificate', 'record'], ['#/diagrams/voice', 'pictures'], ['#/slides/move3/4', 'pictures'], ['#/live', 'pictures'], ['#/live', 'live'], ['#/host', 'live'], ['#/review', 'review']];
    for (const [route, name] of SHEETS) {
      const s = await ctx.newPage();
      const asked = [];
      s.on('request', (r) => asked.push(new URL(r.url()).pathname.replace(/^\/201\//, '')));
      s.on('pageerror', (e) => errs.push(e.message));
      await openScreen(s, `?on=${DATES.days[0]}${route}`);
      if (!asked.includes(`assets/${name}.css`)) problems.push(`${route} did not load assets/${name}.css`);
      const styled = await s.evaluate((n) => [...document.styleSheets].some((x) => (x.href || '').endsWith(`assets/${n}.css`) && x.cssRules.length > 0), name);
      if (!styled) problems.push(`${route} drew before assets/${name}.css had loaded`);
      await s.close();
    }
    // A sheet that fails to load says so, and Try again loads it once the connection is back.
    const t = await ctx.newPage();
    t.on('pageerror', (e) => errs.push(e.message));
    await t.route('**/assets/record.css', (r) => r.abort());
    await openScreen(t, `?on=${DATES.days[0]}#/record`);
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
    await arrive(q, null);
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

// ---------- What the weeks between sessions ask, in minutes, where a leader decides (v0.119, audit 118, F106) ----------
// A fresh phone's group picker and Every session both say it, and the numbers come from the content's own times:
// worked out here from the same files, and moved by thirty minutes when one task's time is.
export async function weeksAskFlow() {
  const problems = [];
  const errs = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  const said = async () => {
    await p.waitForSelector('.weeks-ask', { timeout: 10000 });
    return (await p.textContent('.weeks-ask')).replace(/\s+/g, ' ').trim();
  };
  try {
    await openScreen(p, '#/course');
    const want = await p.evaluate(async () => {
      const mins = (t, or) => Number((String(t || '').match(/(\d+)\s*minutes?/i) || [])[1] || or);
      const near = (n) => Math.round(n / 5) * 5;
      const { tasks } = await (await import('./assets/practice.js')).loadPractice();
      const { checks } = await (await import('./assets/checks.js')).loadChecks();
      const { toys } = await (await import('./assets/toys.js')).loadToys();
      const core = tasks.reduce((a, t) => a + mins(t.time, 15), 0) + checks.reduce((a, c) => a + Math.max(3, c.questions.length), 0);
      const more = toys.reduce((a, t) => a + mins(t.time, 5), 0) + tasks.reduce((a, t) => a + (t.further ? mins(t.furtherTime, 10) : 0), 0);
      return { core: near(core), more: near(more), tasks: tasks.length, checks: checks.length };
    });
    const line = (core, more) => `take about ${core} minutes in all, and they earn the certificate. The toy problems and Go further add about ${more} more`;
    await openScreen(p, '#/today');
    await p.waitForSelector('#group-form');
    const picker = await said();
    if (!picker.includes(line(want.core, want.more))) problems.push(`a fresh phone's group picker says "${picker}"; want about ${want.core} minutes, and about ${want.more} more`);
    await openScreen(p, '?group=days#/schedule');
    const every = await said();
    if (!every.includes(line(want.core, want.more))) problems.push(`Every session says "${every}"; want about ${want.core} minutes, and about ${want.more} more`);
    problems.push(...[...writingProblems(every), ...moveWords(every), ...otherSteps(every)].map((w) => `the minutes line: ${w}`));
    // One task's time moved by thirty minutes moves the line with it.
    const src = readFileSync(join(APP, 'content/practice.md'), 'utf8');
    const longer = src.replace(/^Time: About (\d+) minutes$/m, (_, n) => `Time: About ${Number(n) + 30} minutes`);
    if (longer === src) problems.push('could not find a practice task time to move');
    const c2 = await newContext({ viewport: { width: 390, height: 844 } });
    const p2 = await c2.newPage();
    await c2.route('**/content/practice.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown; charset=utf-8', body: longer }));
    await openScreen(p2, '?group=chats#/schedule');
    await p2.waitForSelector('.weeks-ask', { timeout: 10000 });
    const moved = (await p2.textContent('.weeks-ask')).replace(/\s+/g, ' ');
    if (!moved.includes(`take about ${want.core + 30} minutes in all`)) problems.push(`with one task thirty minutes longer, Every session says "${moved.trim()}"; want about ${want.core + 30} minutes`);
    await c2.close();
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     the weeks between sessions, in minutes, where a leader picks a group and on Every session';
  if (problems.length) fail(name, problems); else pass(name);
}

// ---------- Today asks for its files together (v0.122, audit 118, F109) ----------
// The schedule is held back until the files Today needs next are asked for, or three seconds pass. Those must be asked
// for while it waits: the practice tasks always, and the toy problems on a fresh phone. Before the first session Today
// needs the dates to know a toy problem is due, so it asks for one as soon as it has them. Where it shows none, the
// toy problems must not load at all.

export async function earlyFlow() {
  const problems = [];
  const errs = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  try {
    const toys = ['content/toys.md', 'assets/toys.js'];
    for (const [label, path, early, loads, never] of [
      ['a fresh phone, where we pick a group', '#/today', ['content/practice.md', ...toys], [], []],
      ['before the first session', `?group=days&on=${EARLIER}#/today`, ['content/practice.md'], toys, []],
      ['the day after Day 1, with nothing tried', `?group=days&on=${dayAfter(DATES.days[0])}#/today`, ['content/practice.md'], [], toys],
    ]) {
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(e.message));
      const asked = [];
      p.on('request', (r) => asked.push(new URL(r.url()).pathname));
      const seen = (f) => asked.some((u) => u.endsWith(`/201/${f}`));
      let late = null;
      await p.route('**/content/schedule.md', async (r) => {
        const until = Date.now() + 3000;
        while (Date.now() < until && !early.every(seen)) await new Promise((ok) => setTimeout(ok, 50));
        late = early.filter((f) => !seen(f));
        await r.continue();
      });
      await openScreen(p, path);
      if (late === null) problems.push(`${label}: Today did not ask for the schedule`);
      else if (late.length) problems.push(`${label}: Today waited for the schedule before asking for ${late.join(', ')}`);
      const missed = loads.filter((f) => !seen(f));
      if (missed.length) problems.push(`${label}: Today did not load ${missed.join(', ')}`);
      const extra = never.filter(seen);
      if (extra.length) problems.push(`${label}: Today loaded ${extra.join(', ')}, which it does not show`);
      await p.close();
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     Today asks for its files together, and only for those it shows';
  if (problems.length) fail(name, problems); else pass(name);
}
