// What a leader does on the phone, end to end: the journal, the slides, plans, practice, the calendar,
// the showcase, and keeping work safe.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP, pass, fail, writingProblems, clip, DATES, dayAfter, shown, cell, dateOf, EARLIER } from '../lib.mjs';
import { decodeQr, readIcs, icsLineProblems } from '../content.mjs';
import { newContext, openScreen, axeScan, base, arrive } from '../env.mjs';

// Dates come from the schedule, so these flows still pass when Harman moves a session (v0.115, audit 113, F102).
const DAY1 = DATES.days[0];
const DAY2 = DATES.days[1];
const DAY2_MOVED = dayAfter(DAY2);
const SHOW30 = dateOf('days', /day 30/);
const SHOW90 = dateOf('days', /day 90/);

// ---------- flows: what a leader does, end to end ----------

export async function flows() {
  // Journal: write, read back, edit, back up, delete, restore, survive a reload.
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const go = async (hash) => { await openScreen(p, `?on=${DAY1}${hash}`); };
  const count = () => p.locator('.entry').count();
  try {
    await openScreen(p, `?group=days&on=${DAY1}#/journal/log`);
    await p.click('button[type=submit]');
    if (!(await p.textContent('#journal-error')).trim()) problems.push('an empty entry saved without a message');
    const boxes = p.locator('textarea');
    await boxes.nth(0).fill('Built a parent reply skill.');
    await boxes.nth(1).fill('It drafted well; it missed one urgent request.');
    await boxes.nth(2).fill('Add an urgency check. Try it with my VP.');
    const session = await p.locator('#j-session').inputValue();
    if (session !== 'Day 1') problems.push(`session picker chose "${session}", want "Day 1"`);
    await p.click('button[type=submit]');
    await p.waitForSelector('.entry');
    if ((await count()) !== 1) problems.push('the new entry is not in the list');

    await p.click('.entry a');
    await p.waitForSelector('#journal-form');
    await p.locator('textarea').nth(0).fill('Built a parent reply skill, version 2.');
    await p.click('button[type=submit]');
    await p.waitForSelector('.entry');
    if (!(await p.textContent('.entry-text')).includes('version 2')) problems.push('an edit did not save');

    await go('#/journal');
    if ((await count()) !== 1) problems.push('the entry did not survive a reload');

    await p.click('summary:has-text("Keep or move")');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=backup]')]);
    const backupPath = await dl.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    if (backup.entries?.length !== 1) problems.push('the backup does not hold the entry');
    const [dlText] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=text]')]);
    if (!readFileSync(await dlText.path(), 'utf8').includes('urgency check')) problems.push('the text download is missing the entry');

    await p.click('.entry a');
    await p.waitForSelector('[data-delete]');
    p.once('dialog', (d) => d.accept());
    await p.click('[data-delete]');
    await p.waitForSelector('h1:has-text("Your journal")');
    if ((await count()) !== 0) problems.push('delete did not remove the entry');

    await p.click('summary:has-text("Keep or move")');
    await p.setInputFiles('[data-restore]', backupPath);
    await p.waitForSelector('.entry');
    if ((await count()) !== 1) problems.push('restore did not bring the entry back');
    if (!/Restored 1 entry/.test(await p.textContent('main [role=status]'))) problems.push('restore gave no message');

    await p.setInputFiles('[data-restore]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') });
    await p.waitForFunction(() => /not a journal backup/.test(document.querySelector('main [role=status]').textContent));
    if ((await count()) !== 1) problems.push('a bad file changed the journal');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  await ctx.close();
  if (problems.length) fail('flow     journal', problems); else pass('flow     journal');

  // Slides: open from Today on a session day, answer a poll, move with the keyboard, keep the card.
  const sp = [];
  const c2 = await newContext({ viewport: { width: 390, height: 844 } });
  const q = await c2.newPage();
  const qerr = [];
  q.on('pageerror', (e) => qerr.push(e.message));
  try {
    await openScreen(q, `?group=days&on=${DAY1}`);
    await q.click('a:has-text("Open the slides")');
    await q.waitForSelector('.slide-count');
    // The deck's length and its card slide, read from step 1's file, so a slide added to the deck moves the check with it (v0.166).
    const s1 = readFileSync(join(APP, 'content/sessions/move1.md'), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
    const cardAt = s1.findIndex((c) => /^## Keep your data line\s*$/m.test(c)) + 1;
    if ((await q.textContent('.slide-count')).trim() !== `1 of ${s1.length}`) sp.push(`first slide count reads "${await q.textContent('.slide-count')}", want 1 of ${s1.length}`);
    await q.keyboard.press('ArrowRight');
    await q.waitForSelector('[data-poll]');
    await q.click('.poll .choice >> nth=1');
    await arrive(q, null);
    if (!(await q.isChecked('.poll input >> nth=1'))) sp.push('a poll answer did not survive a reload');
    await openScreen(q, `?on=${DAY1}#/slides/move1/${cardAt}`);
    await q.click('#card-form button[type=submit]');
    if (!/at least one line/.test(await q.textContent('#card-form [role=status]'))) sp.push('an empty card saved without a message');
    await q.fill('#c-0', 'Drafting a newsletter from public dates');
    await q.fill('#c-2', 'Telling a parent about a sanction');
    await q.click('#card-form button[type=submit]');
    await q.waitForSelector('#card-form [role=status] a');
    await q.click('#card-form [role=status] a');
    await q.waitForSelector('.entry');
    if (!/Take home card/.test(await q.textContent('.entry-meta'))) sp.push('the card is not in the journal');
    await q.click('.entry a');
    await q.waitForSelector('#journal-form');
    if ((await q.inputValue('textarea >> nth=2')) !== 'Telling a parent about a sanction') sp.push('the card opens in the journal without its answers');
    await openScreen(q, `#/slides/nothere/1`);
    if (!/not here/.test(await q.textContent('h1'))) sp.push('a missing deck does not say so');
  } catch (e) {
    sp.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (qerr.length) sp.push(...qerr.map((e) => `page error: ${e}`));
  await c2.close();
  if (sp.length) fail('flow     slides', sp); else pass('flow     slides');

  // Plans: set a goal and steps, tick a step, survive a reload, travel in a backup, clear a plan.
  const pl = [];
  const c3 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const r = await c3.newPage();
  const rerr = [];
  r.on('pageerror', (e) => rerr.push(e.message));
  try {
    await openScreen(r, `?group=days#/plans`);
    if ((await r.locator('.plan').count()) !== 3) pl.push('the plans screen does not show three stages');
    await r.click('a[href="#/plans/30"]');
    await r.waitForSelector('#plan-form');
    await r.click('#plan-form button[type=submit]');
    if (!(await r.textContent('#plan-error')).trim()) pl.push('an empty plan saved without a message');
    await r.fill('#p-goal', 'An agent that drafts my weekly staff update');
    await r.fill('#p-s0', 'Pick the task');
    await r.fill('#p-s1', 'Write the skill');
    await r.click('#plan-form .choice:has-text("Under way")');
    await r.click('#plan-form button[type=submit]');
    await r.waitForSelector('[data-step]');
    if (!/Under way/.test(await r.textContent('.plan >> nth=0'))) pl.push('the plan does not show it is under way');
    await r.click('.steps .choice >> nth=0');
    if (!/1 of 2 done/.test(await r.textContent('[data-count="30"]'))) pl.push('ticking a step did not update the count');
    if (!/Saved/.test(await r.textContent('#plans-status'))) pl.push('ticking a step gave no message');
    await arrive(r, null);
    if (!(await r.isChecked('[data-step="30/0"]'))) pl.push('a ticked step did not survive a reload');

    await openScreen(r, `#/journal`);
    await r.click('summary:has-text("Keep or move")');
    const [dl] = await Promise.all([r.waitForEvent('download'), r.click('[data-export=backup]')]);
    const backupPath = await dl.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    if (backup.plans?.['30']?.steps?.[0]?.done !== true) pl.push('the backup does not hold the plan');
    await r.evaluate(() => localStorage.removeItem('201:plans'));
    await arrive(r, null);
    await r.click('summary:has-text("Keep or move")');
    await r.setInputFiles('[data-restore]', backupPath);
    await r.waitForFunction(() => /and 1 plan/.test(document.querySelector('main [role=status]').textContent));
    await openScreen(r, `#/plans/30`);
    if ((await r.inputValue('#p-s1')) !== 'Write the skill') pl.push('the restored plan lost its steps');

    for (const id of ['#p-goal', '#p-s0', '#p-s1']) await r.fill(id, '');
    await r.click('#plan-form button[type=submit]');
    await r.waitForSelector('.plan');
    if (await r.locator('[data-step]').count()) pl.push('clearing a plan left its steps');
  } catch (e) {
    pl.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (rerr.length) pl.push(...rerr.map((e) => `page error: ${e}`));
  await c3.close();
  if (pl.length) fail('flow     plans', pl); else pass('flow     plans');

  // Practice: open a task from the list, copy a prompt and the made up file, download it, tick the task, keep the tick.
  const pr = [];
  const c4 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const s4 = await c4.newPage();
  const serr = [];
  s4.on('pageerror', (e) => serr.push(e.message));
  try {
    await openScreen(s4, `?group=days&on=${DAY1}#/today`);
    if (!(await s4.locator('a[href="#/practice/move1"]').count())) pr.push('Today on a move 1 day does not point to its practice task');
    // Today links to a task, not the list, so the training switch shows on the task, with the safe data (v0.81).
    await s4.click('a[href="#/practice/move1"]');
    await s4.waitForSelector('.data-line #train-h');
    const sw = await s4.evaluate(() => {
      const d = document.querySelector('.data-line details.train-tools');
      return { head: document.querySelector('#train-h').textContent.trim(), open: d ? d.open : null, sources: d ? d.querySelectorAll('a[href^="https://"]').length : 0 };
    });
    if (!/^Before we start, switch off training$/.test(sw.head) || sw.open !== false || sw.sources !== 5) pr.push(`the task opened from Today shows the training switch as ${JSON.stringify(sw)}; want its heading, folded, with five sources`);
    await openScreen(s4, `#/practice`);
    if ((await s4.locator('.task').count()) !== 5) pr.push('the list does not show five tasks');
    if (!(await s4.locator('section.train + ol .task').count())) pr.push('the list does not show the training switch before the tasks');
    await s4.click('a[href="#/practice/move3"]');
    await s4.waitForSelector('.task-steps blockquote');
    await s4.click('.copy-row button');
    await s4.waitForFunction(() => /Copied/.test(document.querySelector('#copy-note').textContent));
    if (!/three or more replies/.test(await s4.evaluate(() => navigator.clipboard.readText()))) pr.push('the prompt did not copy');
    // Our tools, one tap each (v0.86): beside the training switch, unfolded, and as buttons under what we copied, once
    // however often we copy. Each opens a new tab, and nothing rides in the address (decision 75).
    await s4.evaluate(() => { document.querySelector('#copy-note').textContent = ''; });
    await s4.click('.copy-row button');
    await s4.waitForFunction(() => /Copied/.test(document.querySelector('#copy-note').textContent));
    const tools = await s4.evaluate(() => {
      const top = [...document.querySelectorAll('.data-line #train-h ~ p a')].map((a) => [a.textContent.replace(' (opens a new tab)', ''), a.getAttribute('href'), a.target, a.rel]);
      const under = [...document.querySelectorAll('.copy-row + .open-tool .actions a.button')].map((a) => [a.textContent.replace(' (opens a new tab)', ''), a.getAttribute('href'), a.target, a.rel]);
      // The safe route, one tap too (v0.89): Pair and AIBots in the real version line, never among the open tools.
      const safe = [...document.querySelectorAll('.data-line > p a')].filter((a) => /gov\.sg/.test(a.href) && a.target === '_blank').map((a) => a.getAttribute('href'));
      return { top, under, safe, lines: document.querySelectorAll('.open-tool').length };
    });
    if (JSON.stringify(tools.safe) !== '["https://pair.gov.sg/","https://aibots.gov.sg/"]') pr.push(`the real version line links ${JSON.stringify(tools.safe)}; want Pair and AIBots, each in a new tab`);
    const names = tools.top.map((t) => t[0]).join(', ');
    if (names !== 'ChatGPT, Claude, Gemini, Copilot' || JSON.stringify(tools.under) !== JSON.stringify(tools.top) || tools.lines !== 1
      || tools.top.some(([, h, t, r]) => !/^https:\/\/[a-z.]+\/$/.test(h) || t !== '_blank' || !/noopener/.test(r))) pr.push(`our tools read ${JSON.stringify(tools)}; want four, the same beside the switch and under the copy, once, each a bare address in a new tab`);
    await s4.click('[data-copy-file]');
    await s4.waitForFunction(() => /whole file/.test(document.querySelector('#copy-note').textContent));
    const lines = (await s4.evaluate(() => navigator.clipboard.readText())).trim().split('\n').length;
    if (lines !== 101) pr.push(`the copied survey has ${lines} lines, want 101`);
    const [dl] = await Promise.all([s4.waitForEvent('download'), s4.click('a[download]')]);
    if (readFileSync(await dl.path(), 'utf8').trim().split('\n').length !== 101) pr.push('the downloaded survey is not whole');
    // Go further (v0.46): folded after the finish line, and its prompt copies like the task's.
    if (await s4.locator('details.further').evaluate((d) => d.open)) pr.push('Go further is open before anyone asks for it');
    if (!(await s4.locator('.next ~ details.further').count())) pr.push('Go further does not come after When is it done?');
    await s4.click('details.further summary');
    await s4.click('details.further .copy-row button');
    await s4.waitForFunction(() => /Copied/.test(document.querySelector('#copy-note').textContent));
    if (!/does not fit a theme/.test(await s4.evaluate(() => navigator.clipboard.readText()))) pr.push('the Go further prompt did not copy');
    // It names its time, and opening it notes the day once, so Today moves on (v0.90, audit 88, F84).
    const plain = await s4.textContent('details.further summary');
    if (!/\bminutes\./.test(plain)) pr.push('Go further names no time');
    if (/More on the task/.test(plain)) pr.push('on the task page, where we start at the heading, Go further says the task name again');
    const opened = () => s4.evaluate(() => JSON.parse(localStorage.getItem('201:further')) || {});
    if (!/^\d{4}-\d{2}-\d{2}$/.test((await opened())[3] || '')) pr.push('opening Go further did not note the day');
    // Its own address opens the task at that part, unfolded, with the focus on it and the part in sight.
    await openScreen(s4, '#/practice/move2/further');
    const at = await s4.evaluate(() => {
      const d = document.querySelector('details.further');
      const r = d.getBoundingClientRect();
      return { open: d.open, focus: document.activeElement === d.querySelector('summary'), top: Math.round(r.top), room: innerHeight, said: d.querySelector('summary').textContent, h1: document.querySelector('h1').textContent };
    });
    if (!at.open || !at.focus || at.top < 0 || at.top > at.room - 120) pr.push(`#/practice/move2/further arrives ${JSON.stringify(at)}; want Go further open, with the focus, in sight`);
    // A screen reader starts at the summary there, so it names the task out of sight (v0.96, audit 93, F91); on the
    // task's own address, which starts at the heading, it does not say the name twice (checked above).
    if (!at.said.includes(`More on the task ${at.h1}.`)) pr.push(`arriving at Go further, a screen reader hears "${at.said}", with no task name`);
    if (Object.keys(await opened()).sort().join() !== '2,3') pr.push(`Go further opened on ${Object.keys(await opened()).join()}; want 2 and 3`);
    // Step 5's message to our colleague (v0.140, audit 138, F124): named above its words, copied without its label, and
    // followed by no AI tool, since it goes to a person.
    await openScreen(s4, '#/practice/move5');
    await s4.waitForSelector('.task-steps blockquote.message');
    const msg = await s4.evaluate(() => {
      const q = document.querySelector('.task-steps blockquote.message');
      return { to: q.previousElementSibling?.matches('.message-to') ? q.previousElementSibling.textContent.trim() : '', button: q.nextElementSibling?.querySelector('button')?.textContent.trim(), prompts: document.querySelectorAll('.task-steps blockquote:not(.message)').length };
    });
    if (msg.to !== 'To our colleague' || msg.button !== 'Copy the message' || msg.prompts < 1) pr.push(`step 5's message to our colleague reads ${JSON.stringify(msg)}; want it named To our colleague, its button Copy the message, and the prompt still a prompt`);
    await s4.evaluate(() => { document.querySelector('#copy-note').textContent = ''; });
    await s4.click('blockquote.message + .copy-row button');
    await s4.waitForFunction(() => /Copied/.test(document.querySelector('#copy-note').textContent));
    const sent = await s4.evaluate(() => navigator.clipboard.readText());
    if (!/^Hi, /.test(sent) || /To our colleague/.test(sent)) pr.push(`the message copies as "${sent.slice(0, 40)}"; want it from Hi, without its label`);
    if (!/your message to your colleague/.test(await s4.textContent('#copy-note'))) pr.push('copying the message says to paste it somewhere else than our message to the colleague');
    if (await s4.locator('blockquote.message ~ .open-tool').count()) pr.push('copying the message offers an AI tool to paste it into');
    // Done it elsewhere? Today's line opens the task at its tick (v0.154, audit 153, F134): the bar for done in sight,
    // the focus on the tick, and the task named to a screen reader, since we start past the heading.
    await openScreen(s4, '#/practice/move3/done');
    const tick = await s4.evaluate(() => {
      const card = document.querySelector('.next');
      const box = card.querySelector('[data-tried]');
      const bar = card.querySelector('#done-when');
      const r = card.getBoundingClientRect();
      const b = box.getBoundingClientRect();
      return { focus: document.activeElement === box, top: Math.round(r.top), tick: Math.round(b.bottom), room: innerHeight, said: box.closest('label').textContent.trim(), h1: document.querySelector('h1').textContent.trim(), described: box.getAttribute('aria-describedby') === 'done-when' && !!bar && /\S/.test(bar.textContent) };
    });
    if (!tick.focus || tick.top < 0 || tick.tick > tick.room) pr.push(`#/practice/move3/done arrives ${JSON.stringify(tick)}; want the tick in sight, with the focus on it`);
    if (!tick.said.includes(tick.h1)) pr.push(`arriving at the tick, a screen reader hears "${tick.said}", with no task name`);
    if (!tick.described) pr.push('the tick does not point a screen reader to what done means');
    await s4.keyboard.press('Space');
    if (!/Saved/.test(await s4.textContent('#practice-status'))) pr.push('ticking a task by its key gave no message');
    await s4.click('.next .choice');
    if (!/Unticked/.test(await s4.textContent('#practice-status'))) pr.push('unticking a task gave no message');
    await s4.click('.next .choice');
    if (!/Saved/.test(await s4.textContent('#practice-status'))) pr.push('ticking a task gave no message');
    // On the task's own address we start at the heading, so the tick does not say the name again.
    await openScreen(s4, '#/practice/move2');
    const plainTick = await s4.textContent('.next .choice');
    if (plainTick.trim() !== 'I have tried this') pr.push(`on the task page, the tick reads "${plainTick.trim()}"`);
    await openScreen(s4, `#/practice`);
    if (!/Tried/.test(await s4.textContent('.task >> nth=2'))) pr.push('the tick does not show on the list');
    if (/Tried/.test(await s4.textContent('.task >> nth=0'))) pr.push('an untried task shows as tried');
  } catch (e) {
    pr.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (serr.length) pr.push(...serr.map((e) => `page error: ${e}`));
  await c4.close();
  if (pr.length) fail('flow     practice', pr); else pass('flow     practice');

  // Calendar: make the file, read it back, then move a date, add a session and drop two, and follow the app's lead.
  const ca = [];
  const c5 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const realSchedule = readFileSync(join(APP, 'content/schedule.md'), 'utf8');
  let variant = 0;   // 0 as written; 1 Day 2 moves, a Day 4 joins, the day 90 showcase goes; 2 as 1, and Day 3 goes too
  await c5.route('**/content/schedule.md', (route) => {
    let body = realSchedule;
    if (variant >= 1) {
      body = body.replace(`| Day 2 | ${cell(DAY2)} |`, `| Day 2 | ${cell(DAY2_MOVED)} |`)
        .replace(/^(\| Day 3 \|.*)$/m, `$1\n| Day 4 | ${cell(dayAfter(DATES.days[2], 7))} | 8.30am to 4.30pm | To be confirmed | 5 | Bring your build. |`)
        .replace(new RegExp(`^\\| Showcase, day 90 \\| ${cell(SHOW90)} \\|.*\\n`, 'm'), '');
    }
    if (variant >= 2) body = body.replace(/^\| Day 3 \|.*\n/m, '');
    route.fulfill({ status: 200, contentType: 'text/markdown; charset=utf-8', body });
  });
  const s5 = await c5.newPage();
  const cerr = [];
  s5.on('pageerror', (e) => cerr.push(e.message));
  const open = async (hash) => {
    await openScreen(s5, `?group=days&on=${EARLIER}${hash}`);
    await s5.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  };
  const take = async (selector) => {
    const [dl] = await Promise.all([s5.waitForEvent('download'), s5.click(selector)]);
    const body = readFileSync(await dl.path(), 'utf8');
    return { name: dl.suggestedFilename(), body, events: readIcs(body) };
  };
  try {
    await open('#/today');
    if (!(await s5.locator('a[href="#/calendar"]', { hasText: 'Put every session in your calendar' }).count())) ca.push('Today does not offer the calendar before it is made');
    await open('#/schedule');
    if (!(await s5.locator('a[href="#/calendar"]', { hasText: 'Add every session' }).count())) ca.push('Every session does not offer the calendar');
    await open('#/calendar');
    await s5.click('.choice:has-text("Two days before")');
    const first = await take('#cal-form button[type=submit]');
    if (first.name !== 'ai_leadership_201_days.ics') ca.push(`the file is named ${first.name}`);
    ca.push(...icsLineProblems(first.body));
    const ev = first.events;
    if (ev.length !== 5) ca.push(`${ev.length} sessions in the file, want 5`);
    const d1 = ev.find((e) => e.summary === 'AI and Leadership 201: Day 1');
    if (!d1 || d1.start !== `${DAY1}T00:30:00Z` || d1.end !== `${DAY1}T08:30:00Z`) ca.push(`Day 1 runs ${d1 && d1.start} to ${d1 && d1.end}, want 8.30am to 4.30pm Singapore time`);
    if (ev.some((e) => e.trigger !== '-P2D')) ca.push('the reminder chosen is not the one in the file');
    if (!d1 || !d1.description.includes('Before it: Pick one task from your week')) ca.push('the Before task is not in the file');
    if (!d1 || !d1.description.includes('?group=days#/today')) ca.push('the file does not link back to the app with the group');
    const words = writingProblems(ev.map((e) => [e.summary, e.description, e.location].join('\n')).join('\n'));
    if (words.length) ca.push(...words.map((w) => `in the file: ${w}`));
    if (!/ready/.test(await s5.textContent('#cal-status'))) ca.push('making the file gave no message');
    if (!/Is every session in your calendar/.test(await s5.textContent('h1'))) ca.push('after the file, the screen does not show it as made');
    await open('#/today');
    if (await s5.locator('a[href="#/calendar"]').count()) ca.push('Today still points to the calendar after the file is made, with nothing changed');

    variant = 1;
    await open('#/today');
    const now = await s5.textContent('.card.next');
    if (!/Day 2, Day 4 and Showcase, day 90 have changed since you added our sessions/.test(now)) ca.push(`Today does not name the changes: ${clip(now)}`);
    if (!(await s5.locator('.card.next a[href="#/calendar"]', { hasText: 'Update your calendar' }).count())) ca.push('Today does not link to the update');
    await open('#/schedule');
    if (!/have changed since/.test(await s5.textContent('main'))) ca.push('Every session does not name the changes');
    await open('#/calendar');
    const items = await s5.locator('.changes li').allTextContents();
    if (items.length !== 3) ca.push(`${items.length} changes listed, want 3`);
    if (!items.some((t) => new RegExp(`Day 2 was ${shown(DAY2)}.*now ${shown(DAY2_MOVED)}`).test(t))) ca.push('the moved date does not say what it was and what it is now');
    if (!items.some((t) => /Showcase, day 90.*no longer/.test(t))) ca.push('the dropped session is not named');
    if (!(await s5.locator('input[name=reminder][value=two]:checked').count())) ca.push('the reminder chosen before is not kept');
    const second = await take('#cal-form button[type=submit]');
    if (second.name !== 'ai_leadership_201_days_changes.ics') ca.push(`the changes file is named ${second.name}`);
    const got = second.events.map((e) => e.summary.replace('AI and Leadership 201: ', '')).sort().join(', ');
    if (got !== 'Day 2, Day 4') ca.push(`the changes file holds ${got}, want Day 2, Day 4`);
    const d2a = ev.find((e) => /Day 2$/.test(e.summary));
    const d2b = second.events.find((e) => /Day 2$/.test(e.summary));
    if (!d2a || !d2b || d2a.uid !== d2b.uid) ca.push('Day 2 has a new id, so a calendar cannot tell it is the same session');
    if (!d2b || d2b.start !== `${DAY2_MOVED}T00:30:00Z`) ca.push('Day 2 is not on its new date in the file');
    if (!/Is every session in your calendar/.test(await s5.textContent('h1'))) ca.push('after the changes file, the screen still shows changes');

    variant = 2;
    await open('#/calendar');
    if ((await s5.locator('.changes li').count()) !== 1) ca.push('a dropped session alone is not listed as one change');
    if (await s5.locator('#cal-form button[type=submit]').count()) ca.push('with nothing to add, the screen still offers a file');
    await s5.click('[data-cal-done]');
    if (!/Thank you/.test(await s5.textContent('#cal-status'))) ca.push('marking the calendar up to date gave no message');
    await open('#/today');
    if (await s5.locator('a[href="#/calendar"]').count()) ca.push('Today still shows a change after the calendar is marked up to date');
  } catch (e) {
    ca.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (cerr.length) ca.push(...cerr.map((e) => `page error: ${e}`));
  await c5.close();
  if (ca.length) fail('flow     calendar', ca); else pass('flow     calendar');

  // Showcase: get ready from Today, fill in the card, show it with a QR code that scans, copy and download it,
  // carry it in a journal backup to a new phone, and refuse a link or text that could run as script.
  const sc = [];
  const c6 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const s6 = await c6.newPage();
  const sce = [];
  s6.on('pageerror', (e) => sce.push(e.message));
  const at = async (q, hash) => {
    await openScreen(s6, `${q}${hash}`);
    await s6.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  };
  const link = 'https://example.github.io/ccatally/';
  let backup = '';
  try {
    await at(`?group=days&on=${dayAfter(SHOW30, -1)}`, '#/today');
    if (!(await s6.locator('a[href="#/showcase/30"]', { hasText: 'Get your showcase card ready' }).count())) sc.push('Today before the day 30 showcase does not point to the card');
    await at('', '#/showcase/30');
    await s6.click('#showcase-form button[type=submit]');
    if (!(await s6.textContent('#showcase-error')).trim()) sc.push('an empty card saved without a message');
    await s6.fill('#sc-0', 'A CCA points tally that adds up house points from the forms teachers send. It runs every Friday.');
    await s6.fill('#sc-1', 'The CCA teacher in charge checks the totals before they go out.');
    await s6.fill('#sc-2', 'It counted a late form twice; now it flags forms after Thursday.');
    for (const bad of ['not a link', 'javascript:alert(1)']) {
      await s6.fill('#sc-link', bad);
      await s6.click('#showcase-form button[type=submit]');
      if (!/whole link/.test(await s6.textContent('#showcase-error'))) sc.push(`the link "${bad}" was not refused`);
    }
    await s6.fill('#sc-link', link);
    await s6.click('#showcase-form button[type=submit]');
    await s6.waitForFunction(() => location.hash === '#/showcase' && !document.querySelector('main[aria-busy]'));
    if (!/Ready to show/.test(await s6.textContent('.plan >> nth=0'))) sc.push('a full card is not shown as ready');
    await s6.click('a[href="#/show/30"]');
    await s6.waitForSelector('.show h1');
    if ((await s6.textContent('.show h1')).trim() !== 'A CCA points tally that adds up house points from the forms teachers send.') sc.push(`the title is "${(await s6.textContent('.show h1')).trim()}"`);
    if (!/It runs every Friday/.test(await s6.textContent('.show'))) sc.push('the rest of the first answer is missing');
    if ((await s6.locator('.show-q').count()) !== 2) sc.push('the other two answers are not shown');
    if (!/student or staff data/.test(await s6.textContent('[data-show-gate]'))) sc.push('the show screen gives no reminder before the link');
    if (await s6.isVisible('.show-link')) sc.push('the link and QR code show before the reminder');
    await s6.click('[data-show-link]');
    if (!(await s6.isVisible('.show-link svg'))) sc.push('the QR code does not show after the reminder');
    if (await s6.locator('[data-show-gate]').count()) sc.push('the reminder stays on screen once the link shows');
    if ((await s6.evaluate(() => document.activeElement?.getAttribute('href'))) !== link) sc.push('focus does not move to the link');
    const svg = await s6.evaluate(() => document.querySelector('.show-link svg')?.outerHTML || '');
    if (decodeQr(svg) !== link) sc.push('the QR code does not scan to the link');
    if ((await s6.getAttribute('.show-link a', 'href')) !== link) sc.push('the link is not shown');
    await s6.click('[data-show-copy]');
    await s6.waitForFunction(() => /Copied/.test(document.querySelector('#show-status').textContent));
    const copied = await s6.evaluate(() => navigator.clipboard.readText());
    if (!copied.includes('It counted a late form twice') || !copied.includes(`Link: ${link}`)) sc.push('the copied card is not whole');
    const [dl] = await Promise.all([s6.waitForEvent('download'), s6.click('[data-show-download]')]);
    if (dl.suggestedFilename() !== '201 showcase day 30.txt' || readFileSync(await dl.path(), 'utf8') !== copied) sc.push('the downloaded card is not the same as the copy');
    await at(`?group=days&on=${SHOW30}`, '#/today');
    if (!(await s6.locator('a[href="#/show/30"]').count())) sc.push('Today on the showcase does not point to the show screen');
    await at('', '#/plans');
    if (!(await s6.locator('a[href="#/showcase/30"]').count())) sc.push('the day 30 plan does not point to the card');
    await at('', '#/journal');
    await s6.click('summary:has-text("Keep or move")');
    const [bk] = await Promise.all([s6.waitForEvent('download'), s6.click('[data-export=backup]')]);
    backup = readFileSync(await bk.path(), 'utf8');
    const saved = JSON.parse(backup).showcase || {};
    if (!saved['30'] || saved['30'].link !== link) sc.push('the journal backup does not carry the showcase card');
  } catch (e) {
    sc.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await c6.close();

  // A new phone: the backup brings the card back.
  const c7 = await newContext({ viewport: { width: 390, height: 844 } });
  const s7 = await c7.newPage();
  s7.on('pageerror', (e) => sce.push(e.message));
  try {
    if (backup) {
      await openScreen(s7, `#/journal`);
      await s7.setInputFiles('[data-restore]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
      await s7.waitForFunction(() => /Restored/.test(document.querySelector('main [role=status]')?.textContent || ''));   // main's own; the opening line is a status too (v0.74)
      if (!/1 showcase card/.test(await s7.textContent('main [role=status]'))) sc.push('the restore does not mention the showcase card');
      await openScreen(s7, `#/showcase`);
      if (!/Ready to show/.test(await s7.textContent('.plan >> nth=0'))) sc.push('the restored card is not on the new phone');
    }
  } catch (e) {
    sc.push(`stopped on the new phone: ${e.message.split('\n')[0]}`);
  }
  await c7.close();

  // Saved state someone tampered with: no script runs, no unsafe link shows.
  const c8 = await newContext({ viewport: { width: 390, height: 844 } });
  await c8.addInitScript(() => {
    localStorage.setItem('201:showcase', JSON.stringify({ 30: { answers: [{ prompt: '<b>q</b>', text: '<img src=x onerror="window.hit=1">Tally' }], link: 'javascript:window.hit=1' } }));
  });
  const s8 = await c8.newPage();
  try {
    await openScreen(s8, `#/show/30`);
    const bad = await s8.evaluate(() => ({ img: document.querySelectorAll('main img, main b').length, js: [...document.querySelectorAll('a')].some((a) => /^javascript:/i.test(a.getAttribute('href') || '')), hit: !!window.hit }));
    if (bad.img || bad.js || bad.hit) sc.push(`a tampered card got through: ${JSON.stringify(bad)}`);
  } catch (e) {
    sc.push(`stopped on a tampered card: ${e.message.split('\n')[0]}`);
  }
  await c8.close();
  if (sce.length) sc.push(...sce.map((e) => `page error: ${e}`));
  if (sc.length) fail('flow     showcase', sc); else pass('flow     showcase');

  // Keep your work safe: the browser is asked once to keep our data, Today nudges until there is a backup,
  // the keep screen makes one and restores it on a new phone, and changed writing with an old backup brings the nudge back.
  const kp = [];
  const kerr = [];
  const asked = async (pg) => Number(await pg.evaluate(() => localStorage.getItem('201:test-persist') || 0));
  const c9 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await c9.addInitScript(() => {
    if (!navigator.storage) return;
    navigator.storage.persisted = async () => false;
    navigator.storage.persist = async () => {
      localStorage.setItem('201:test-persist', String(Number(localStorage.getItem('201:test-persist') || 0) + 1));
      return true;
    };
  });
  const k = await c9.newPage();
  k.on('pageerror', (e) => kerr.push(e.message));
  const kat = async (q, hash) => {
    await openScreen(k, `${q}${hash}`);
  };
  const nudge = () => k.locator('main a[href="#/keep"]', { hasText: /backup/ }).count();
  const note = async (words) => {
    await kat('', '#/journal/note');
    await k.locator('textarea').first().fill(words);
    await k.click('button[type=submit]');
    await k.waitForSelector('.entry');
  };
  let keepBackup = '';
  try {
    await kat(`?group=days&on=${dayAfter(DAY1, -7)}`, '#/today');
    if (await nudge()) kp.push('Today asks for a backup before anything is written');
    await note('Tried the quick wins on the school website.');
    if ((await asked(k)) !== 1) kp.push(`the browser was asked ${await asked(k)} times to keep our data after the first save, want once`);
    await note('The summary missed the dates; check them next time.');
    if ((await asked(k)) !== 1) kp.push('the browser was asked again on a later save');
    await kat('', '#/today');
    if (!(await nudge())) kp.push('Today does not ask for a first backup once there is writing');
    await k.click('main a[href="#/keep"]');
    await k.waitForSelector('h1:has-text("Shall we keep your work safe?")');
    const before = await k.textContent('main');
    if (!/2 journal entries/.test(before)) kp.push('the keep screen does not say what the phone holds');
    if (!/not made a backup/.test(before)) kp.push('the keep screen does not say there is no backup yet');
    const [dl] = await Promise.all([k.waitForEvent('download'), k.click('[data-keep-backup]')]);
    keepBackup = readFileSync(await dl.path(), 'utf8');
    if (dl.suggestedFilename() !== '201 journal backup.json' || JSON.parse(keepBackup).entries?.length !== 2) kp.push('the backup file is not whole');
    await k.waitForFunction(() => /Backup downloaded/.test(document.querySelector('#keep-status')?.textContent || ''));
    if (!/Your last backup was on/.test(await k.textContent('main'))) kp.push('the keep screen does not show the new backup');
    await kat('', '#/today');
    if (await nudge()) kp.push('Today still asks for a backup straight after one');
    // A week on, with nothing changed: no nudge. Then new writing: a nudge naming the last backup.
    await k.evaluate(() => {
      const b = JSON.parse(localStorage.getItem('201:backup'));
      b.at = new Date(Date.now() - 8 * 86400000).toISOString();
      localStorage.setItem('201:backup', JSON.stringify(b));
    });
    await kat('', '#/today');
    if (await nudge()) kp.push('Today asks for a backup when nothing has changed');
    await note('A third note, after the backup.');
    await kat('', '#/today');
    if (!(await nudge()) || !/changed since your last backup, on/.test(await k.textContent('main'))) kp.push('Today does not ask for a fresh backup when the writing changed and the backup is a week old');
    await k.evaluate(() => {
      const b = JSON.parse(localStorage.getItem('201:backup'));
      b.at = new Date().toISOString();
      localStorage.setItem('201:backup', JSON.stringify(b));
    });
    await kat('', '#/today');
    if (await nudge()) kp.push('Today asks again within a week of the last backup');
    await kat(`?group=days&on=${dayAfter(SHOW90, 14)}`, '#/today');
    const after = await k.textContent('main');
    if (/for as long as you need it/.test(after)) kp.push('Today still says the work stays for as long as you need it');
    if (!(await k.locator('main a[href="#/keep"]').count())) kp.push('Today after the course does not point to keeping your work safe');
    await kat('', '#/journal');
    if (/saved state again/.test(await k.textContent('main'))) kp.push('the journal still says "saved state again"');
    if (!(await k.locator('main a[href="#/keep"]').count())) kp.push('the journal does not point to keeping your work safe');
    await kat('', '#/showcase/90');
    if (!/add to their load/.test(await k.textContent('#showcase-form'))) kp.push('the day 90 card does not ask about the tester\'s load');
    if (!/student or staff data/.test(await k.textContent('#showcase-form'))) kp.push('the day 90 card does not warn about what the link opens');
  } catch (e) {
    kp.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await c9.close();

  // A new phone: nothing written, so no backup to make; the restore brings everything back.
  const c10 = await newContext({ viewport: { width: 390, height: 844 } });
  const k2 = await c10.newPage();
  k2.on('pageerror', (e) => kerr.push(e.message));
  try {
    await openScreen(k2, `?group=days#/keep`);
    if (!/Nothing written yet/.test(await k2.textContent('main'))) kp.push('a new phone does not say it holds nothing yet');
    if (!(await k2.isDisabled('[data-keep-backup]'))) kp.push('a backup can be made with nothing to back up');
    if (keepBackup) {
      await k2.setInputFiles('[data-keep-restore]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(keepBackup) });
      await k2.waitForFunction(() => /Restored/.test(document.querySelector('#keep-status')?.textContent || ''));
      if (!/Restored 2 entries/.test(await k2.textContent('#keep-status'))) kp.push(`the restore says "${await k2.textContent('#keep-status')}"`);
      if (!/2 journal entries/.test(await k2.textContent('main'))) kp.push('the restored entries are not counted');
    }
    await k2.setInputFiles('[data-keep-restore]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"kind":"journal"}') });
    await k2.waitForFunction(() => /not a journal backup/.test(document.querySelector('#keep-status')?.textContent || ''));
  } catch (e) {
    kp.push(`stopped on the new phone: ${e.message.split('\n')[0]}`);
  }
  await c10.close();
  if (kerr.length) kp.push(...kerr.map((e) => `page error: ${e}`));
  if (kp.length) fail('flow     keep your work safe', kp); else pass('flow     keep your work safe');
}

// ---------- a plain meaning beside each special word (v0.83) ----------

export async function termsFlow() {
  // The first use of each word from Words we use, on a screen of course content, shows its plain meaning on a tap,
  // right beside it, in the words of words.md. Headings, quoted prompts, folded parts and a leader's own writing
  // are left alone, and each word is marked once a screen.
  const pr = [];
  const words = readFileSync(join(APP, 'content/words.md'), 'utf8');
  const agent = (words.match(/^## Agent\n\n(.+?\.)(?=\s)/m) || [])[1] || '';
  const c = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await c.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await openScreen(p, '?group=days#/practice/move3');
    const first = p.locator('main .term').first();
    if ((await first.textContent()) !== 'agent' || !(await first.evaluate((b) => !!b.closest('.lede')))) pr.push(`the first marked word on the step 3 task is "${await first.textContent()}", want agent in the question under the heading`);
    const meaning = p.locator(`#${await first.getAttribute('aria-controls')}`);
    if (await meaning.isVisible()) pr.push('a meaning shows before anyone taps the word');
    await first.click();
    const want = ` (${agent[0].toLowerCase()}${agent.slice(1, -1)})`;
    if (!(await meaning.isVisible()) || (await meaning.textContent()) !== want || (await first.getAttribute('aria-expanded')) !== 'true') pr.push(`a tap on agent shows "${await meaning.textContent()}", want "${want}" beside it, with aria-expanded true`);
    // Said aloud as it opens, in one quiet line, since VoiceOver may not say that a button opened (v0.87, F82).
    const say = await p.$$eval('main .term-say', (l) => l.map((x) => [x.getAttribute('role'), x.textContent]));
    if (say.length !== 1 || say[0][0] !== 'status' || say[0][1] !== `agent: ${want.slice(2, -1)}`) pr.push(`the line read aloud as agent opens is ${JSON.stringify(say)}; want one status line saying "agent: ${want.slice(2, -1)}"`);
    const axe = await axeScan(p);
    if (axe.length) pr.push(...axe.map((a) => `axe with a meaning open: ${a}`));
    await first.focus();
    await p.keyboard.press('Enter');
    if (await meaning.isVisible()) pr.push('Enter on an open word does not hide its meaning');
    if (await p.textContent('main .term-say')) pr.push('the line read aloud keeps a meaning once it is hidden');
    const marked = await p.$$eval('main .term', (l) => l.map((b) => b.textContent.toLowerCase().replace(/s$/, '')));
    if (new Set(marked).size !== marked.length) pr.push(`a word is marked twice on one screen: ${marked.join(', ')}`);
    const wrong = await p.$$eval('main .term', (l) => l.filter((b) => b.parentElement.closest('details, blockquote, h1, h2, h3, a, label, legend, .example-tags')).length);
    if (wrong) pr.push(`${wrong} marked words sit in a heading, a quoted prompt, a link, an answer or a folded part`);
    // Words we use is the list itself; the outcomes explain agent in brackets already; a leader's own writing is theirs.
    for (const [at, why] of [['#/read/words', 'Words we use'], ['#/journal/log', 'a learning log'], ['#/plans', 'the plans']]) {
      await openScreen(p, at);
      if (await p.locator('main .term').count()) pr.push(`${why} marks words`);
    }
    await openScreen(p, '#/read/course/outcomes');
    if (await p.locator('main .term', { hasText: /^agents?$/i }).count()) pr.push('the outcomes mark agent, though they explain it in brackets already');
  } catch (e) {
    pr.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) pr.push(...errs.map((e) => `page error: ${e}`));
  await c.close();
  if (pr.length) fail('flow     a plain meaning beside each special word', pr); else pass('flow     a plain meaning beside each special word');
}


// ---------- Pass it on (v0.91, audit 88, F87): the share sheet, or a copied link, with the address only ----------
export async function passFlow() {
  // A practice task and a toy problem each pass on their own address, from whatever address we opened them at:
  // no preview date, no group, no Go further part. With a share sheet it opens the sheet; with none, or
  // when the sheet refuses, it copies the link; when we close the sheet, it does nothing.
  const pr = [];
  const errs = [];
  const sheet = {
    none: () => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; },
    yes: () => { Navigator.prototype.share = async function (d) { window.shared = d; }; Navigator.prototype.canShare = () => true; },
    shut: () => { Navigator.prototype.share = async function () { throw new DOMException('closed', 'AbortError'); }; },
  };
  try {
    const c0 = await newContext();
    const p0 = await c0.newPage();
    await openScreen(p0, '#/toys');
    const toy = (await p0.getAttribute('main a[href^="#/toys/"]', 'href')) || '';
    await c0.close();
    for (const [from, want, what] of [[`?group=days&on=${dayAfter(DAY1)}#/practice/move3/further`, '#/practice/move3', 'task'], [`?group=chats&on=${dayAfter(DAY1)}${toy}`, toy, 'toy problem']]) {
      const url = `${base}/201/${want}`;
      for (const [kind, init] of Object.entries(sheet)) {
        const c = await newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
        await c.addInitScript(init);
        const p = await c.newPage();
        p.on('pageerror', (e) => errs.push(e.message));
        await openScreen(p, from);
        const b = p.locator('main .pass-on button');
        const label = (await b.textContent()).trim();
        if (label !== `Pass this ${what} on`) pr.push(`${from}: the button reads "${label}"`);
        if (await p.locator('main .new-here').count()) pr.push(`${from}: a phone with a group is told it is new here`);
        await p.evaluate(() => navigator.clipboard.writeText('nothing yet'));
        await b.click();
        await p.waitForTimeout(300);
        const got = await p.evaluate(async () => ({ shared: window.shared || null, copied: await navigator.clipboard.readText(), said: document.querySelector('main .pass-note').textContent, h1: document.querySelector('main h1').textContent.trim() }));
        const where = `${from}, ${kind === 'none' ? 'with no share sheet' : kind === 'yes' ? 'with a share sheet' : 'closing the sheet'}`;
        if (kind === 'none' && (got.copied !== url || !/^Copied the link\./.test(got.said) || (await b.textContent()) !== 'Link copied')) pr.push(`${where}: copied "${got.copied}" and said "${got.said}"; want ${url}, and to say so`);
        if (kind === 'yes' && (!got.shared || got.shared.url !== url || got.shared.title !== got.h1 || got.copied !== 'nothing yet' || !/^Passed on/.test(got.said))) pr.push(`${where}: shared ${JSON.stringify(got.shared)} and said "${got.said}"; want ${url} with the title "${got.h1}", and nothing copied`);
        if (kind === 'shut' && (got.copied !== 'nothing yet' || got.said)) pr.push(`${where}: copied "${got.copied}" and said "${got.said}"; want nothing`);
        if (kind === 'none') pr.push(...writingProblems(got.said).map((w) => `${where}: ${w}`));
        await c.close();
      }
    }
    // The other end (v0.92): a colleague with no group is told where the task comes from, and Today's question
    // offers the tasks and toy problems without a group.
    const c = await newContext({ viewport: { width: 390, height: 844 } });
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    for (const at of ['#/practice/move1', toy]) {
      await openScreen(p, at);
      const line = await p.evaluate(() => {
        const x = document.querySelector('main > .new-here');
        return x && { first: x === document.querySelector('main').firstElementChild, text: x.innerText, course: !!x.querySelector('a[href="#/course"]') };
      });
      if (!line || !line.first || !line.course || !/^New here\?/.test(line.text)) pr.push(`${at} on a phone with no group: ${JSON.stringify(line)}; want New here? first, with a link to the course`);
      else pr.push(...writingProblems(line.text).map((w) => `${at}, New here: ${w}`));
    }
    await openScreen(p, '#/today');
    const way = await p.$$eval('main .actions a', (as) => as.map((a) => a.getAttribute('href')));
    if (!(await p.locator('#group-form').count()) || JSON.stringify(way) !== '["#/practice","#/toys"]') pr.push(`Today on a phone with no group offers ${JSON.stringify(way)}; want the group question, then the practice tasks and toy problems`);
    await c.close();
  } catch (e) {
    pr.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) pr.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     pass a task or a toy problem on: the share sheet, or a copied link, with its address only; and someone new is told where it comes from';
  if (pr.length) fail(name, pr); else pass(name);
}

// ---------- the examples sit on their steps (v0.124, audit 123, F110) ----------
// From v0.69 to v0.123 every case lost its step: each step's filter said 0, its page said it had none, and the steps
// page stopped linking them. Here each filter counts what examples.md puts on its step, each step's page shows those
// cases tagged with the step, and the steps page links them.

export async function examplesFlow() {
  const problems = [];
  const errs = [];
  const src = readFileSync(join(APP, 'content/examples.md'), 'utf8').replace(/\r/g, '');
  const cases = src.split(/^## /m).slice(1).map((s) => ({ title: s.split('\n')[0].trim(), step: Number((s.match(/^Step:\s*(\d)\s*$/m) || [])[1]) || 0 }));
  const on = (n) => cases.filter((c) => c.step === n);
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    if (cases.some((c) => !c.step)) problems.push(`examples.md has a case with no step: ${cases.filter((c) => !c.step).map((c) => c.title).join('; ')}`);
    await openScreen(p, '#/examples');
    const chips = await p.$$eval('a.chip', (cs) => cs.map((c) => ({ href: c.getAttribute('href'), n: Number(c.querySelector('.count')?.textContent) })));
    if (chips.length !== 6) problems.push(`the examples page has ${chips.length} filters, want All and the five steps`);
    for (const c of chips) {
      const n = Number((c.href.match(/move(\d)$/) || [])[1]) || 0;
      const want = n ? on(n).length : cases.length;
      if (c.n !== want) problems.push(`the ${n ? `step ${n}` : 'All'} filter counts ${c.n}, want ${want}`);
    }
    for (const n of [1, 2, 3, 4, 5]) {
      if (!on(n).length) continue;
      await openScreen(p, `#/examples/move${n}`);
      const got = await p.$$eval('li.example', (ls) => ls.map((l) => ({ title: l.querySelector('h2')?.textContent.trim(), tag: l.querySelector('.example-tags .move')?.textContent.trim() || '' })));
      if (got.map((g) => g.title).join(' | ') !== on(n).map((c) => c.title).join(' | ')) problems.push(`step ${n}'s examples show "${got.map((g) => g.title).join(' | ')}", want "${on(n).map((c) => c.title).join(' | ')}"`);
      if (got.some((g) => !g.tag.startsWith(`Step ${n},`))) problems.push(`a case on step ${n} is tagged "${got.map((g) => g.tag).join(', ')}"`);
    }
    await openScreen(p, '#/moves');
    for (const n of [1, 2, 3, 4, 5]) {
      const k = on(n).length;
      const link = await p.$(`main a[href="#/examples/move${n}"]`);
      const said = link ? (await link.textContent()).trim() : '';
      const want = `See ${k} example${k > 1 ? 's' : ''} for this step`;
      if (k && said !== want) problems.push(`the steps page says "${said}" for step ${n}, want "${want}"`);
      if (!k && link) problems.push(`the steps page links examples for step ${n}, which has none`);
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     each example sits on its step, counted, tagged and linked';
  if (problems.length) fail(name, problems); else pass(name);
}

// ---------- what has changed lately (v0.164, audit 163, F140) ----------
// The dated changes from MOE, GovTech and the AI companies show newest first, each tagged with its step, with what it
// means for us and a question for school in view, and its sources and the date we checked them a tap away. Each
// step's filter shows only its own, the steps page links them, and the menu and the course page lead there.

export async function updatesFlow() {
  const problems = [];
  const errs = [];
  const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const day = (s) => { const m = String(s).match(/^(?:(\d{1,2}) )?([A-Z][a-z]{2}) (\d{4})/); return m ? Date.UTC(+m[3], MON[m[2]], +(m[1] || 1)) : 0; };
  const src = readFileSync(join(APP, 'content/updates.md'), 'utf8').replace(/\r/g, '');
  const all = src.split(/^## /m).slice(1).map((s) => ({ title: s.split('\n')[0].trim(), step: Number((s.match(/^Step:\s*(\d)\s*$/m) || [])[1]) || 0, when: day((s.match(/^When:\s*(.+)$/m) || [])[1] || ''), ask: ((s.match(/^Ask:\s*(.+)$/m) || [])[1] || '').trim() }));
  const newest = (list) => list.map((c, i) => ({ ...c, i })).sort((a, b) => b.when - a.when || a.i - b.i).map((c) => c.title).join(' | ');
  const on = (n) => all.filter((c) => c.step === n);
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await openScreen(p, '#/updates');
    const h1 = await p.$eval('main h1', (h) => h.textContent.trim()).catch(() => '');
    if (h1 !== 'What has changed lately?') problems.push(`#/updates opens on "${h1}", want What has changed lately?`);
    if (!(await p.$('main .tag'))) problems.push('#/updates shows no Draft tag while the page is PROVISIONAL');
    const got = await p.$$eval('li.update', (ls) => ls.map((l) => ({ title: l.querySelector('h2')?.textContent.trim(), tag: l.querySelector('.example-tags .move')?.textContent.trim() || '', text: l.textContent, open: l.querySelector('details')?.open, link: Boolean(l.querySelector('details a[href^="https://"]')), checked: l.querySelector('details .checked')?.textContent || '' })));
    if (got.map((g) => g.title).join(' | ') !== newest(all)) problems.push(`#/updates shows "${got.map((g) => g.title).join(' | ')}", want newest first: "${newest(all)}"`);
    for (const g of got) {
      const c = all.find((x) => x.title === g.title);
      if (!c) continue;
      if (!g.tag.startsWith(`Step ${c.step},`)) problems.push(`"${g.title}" is tagged "${g.tag}", want step ${c.step}`);
      if (!g.text.includes(c.ask)) problems.push(`"${g.title}" does not show its question for school`);
      if (g.open || !g.link || !/^Checked \d/.test(g.checked)) problems.push(`"${g.title}" does not keep its sources and the date we checked them a tap away`);
    }
    const chips = await p.$$eval('a.chip', (cs) => cs.map((c) => ({ href: c.getAttribute('href'), n: Number(c.querySelector('.count')?.textContent) })));
    if (chips.length !== 6) problems.push(`#/updates has ${chips.length} filters, want All and the five steps`);
    for (const c of chips) {
      const n = Number((c.href.match(/move(\d)$/) || [])[1]) || 0;
      if (c.n !== (n ? on(n).length : all.length)) problems.push(`the ${n ? `step ${n}` : 'All'} filter counts ${c.n}, want ${n ? on(n).length : all.length}`);
    }
    for (const n of [1, 2, 3, 4, 5]) {
      await openScreen(p, `#/updates/move${n}`);
      const titles = await p.$$eval('li.update h2', (hs) => hs.map((h) => h.textContent.trim()).join(' | '));
      if (titles !== newest(on(n))) problems.push(`step ${n}'s changes show "${titles}", want "${newest(on(n))}"`);
      if (!on(n).length && !(await p.$('main a.button[href="#/updates"]'))) problems.push(`step ${n} has no changes, and its screen offers no way to see them all`);
    }
    await openScreen(p, '#/moves');
    for (const n of [1, 2, 3, 4, 5]) {
      const k = on(n).length;
      const link = await p.$(`main a[href="#/updates/move${n}"]`);
      const said = link ? (await link.textContent()).trim() : '';
      const want = `See ${k} recent change${k > 1 ? 's' : ''} for this step`;
      if (k && said !== want) problems.push(`the steps page says "${said}" for step ${n}, want "${want}"`);
      if (!k && link) problems.push(`the steps page links changes for step ${n}, which has none`);
    }
    await openScreen(p, '#/menu');
    if (!(await p.$('main a[href="#/updates"]'))) problems.push('the menu does not lead to What has changed lately');
    await openScreen(p, '#/course');
    if (!(await p.$('main a[href="#/updates"]'))) problems.push('the course page does not lead to What has changed lately');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     what has changed lately shows newest first, each change on its step with its question, sources a tap away';
  if (problems.length) fail(name, problems); else pass(name);
}
