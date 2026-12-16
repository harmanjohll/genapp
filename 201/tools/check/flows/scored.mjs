// What is scored and traced: the knowledge checks, the toy problems, the ladder, Your record and the certificate.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, RECORD_OF, pass, fail, writingProblems, moveWords, otherSteps, DATES, dayAfter, shown, LATER } from '../lib.mjs';
import { newContext, axeScan, openScreen } from '../env.mjs';

// Knowledge checks: take one, see why, try again, and find every try on the list (v0.39).
export async function checksFlow() {
  const { parseChecks } = await import(pathToFileURL(join(APP, 'assets/checks.js')).href);
  const { checks } = parseChecks(readFileSync(join(APP, 'content/checks.md'), 'utf8'));
  const c1 = checks.find((c) => c.move === 1);
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('201:checks') || '{}'));
  const take = async (picks) => {
    await p.waitForSelector('#check-form button[type=submit]');
    for (const [k, v] of picks.entries()) await p.check(`input[name="q${k}"][value="${v}"]`);
    await p.click('#check-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
  };
  try {
    await openScreen(p, `?group=days#/checks`);
    await p.waitForSelector('.checks-list');
    const items = await p.$$eval('.check-item', (ls) => ls.map((l) => l.querySelector('.check-best').textContent.trim()));
    if (items.length !== checks.length) problems.push(`the list shows ${items.length} checks, want ${checks.length}`);
    if (items[0] !== `Not tried yet. Best taken after Day 1, ${shown(DATES.days[0])}.`) problems.push(`move 1 says "${items[0]}"`);
    if ((await p.textContent('.checks-count')).trim() !== `0 of ${checks.length} checks passed. The pass mark is 4 of 5.`) problems.push(`the count says "${(await p.textContent('.checks-count')).trim()}"`);
    if (await p.$('table.tries')) problems.push('a list with no tries shows a table of tries');

    // Checking with gaps saves nothing, and says which question to answer.
    await openScreen(p, `#/checks/move1`);
    await p.waitForSelector('#check-form');
    await p.check('input[name="q0"][value="0"]');
    await p.click('#check-form button[type=submit]');
    const gap = (await p.textContent('#check-error')).trim();
    if (gap !== `Please answer question 2 before we check, and ${c1.questions.length - 2} more after it.`) problems.push(`with gaps, it says "${gap}"`);
    if (!(await p.evaluate(() => document.activeElement?.name === 'q1'))) problems.push('with gaps, the first unanswered question does not take the focus');
    if (Object.keys(await saved()).length) problems.push('checking with gaps saved a try');

    // One wrong answer: four of five, a pass, and the why not for the option picked.
    const right = c1.questions.map((q) => q.answer);
    const wrong1 = (right[1] + 1) % c1.questions[1].options.length;
    await openScreen(p, `#/checks`);
    await openScreen(p, `#/checks/move1`);
    await take(right.map((a, i) => (i === 1 ? wrong1 : a)));
    const h = (await p.textContent('#result-h')).trim();
    if (h !== `${c1.questions.length - 1} of ${c1.questions.length}`) problems.push(`the score says "${h}"`);
    if (!/Passed/.test(await p.textContent('#check-result'))) problems.push('four of five does not say Passed');
    if (!(await p.evaluate(() => document.activeElement?.id === 'result-h'))) problems.push('the score does not take the focus');
    const fb = await p.$$eval('.check-q', (fs) => fs.map((f) => ({ off: f.disabled, wrong: f.classList.contains('is-wrong'), text: f.querySelector('.check-feedback').textContent.replace(/\s+/g, ' ').trim(), href: f.querySelector('.check-feedback a')?.getAttribute('href') || '' })));
    if (fb.some((f) => !f.off)) problems.push('a marked question can still be changed');
    if (fb.filter((f) => f.wrong).length !== 1 || !fb[1].wrong) problems.push(`the wrong answers marked are ${fb.map((f, i) => (f.wrong ? i + 1 : '')).filter(Boolean).join(', ')}, want question 2`);
    const missed = c1.questions[1].options[wrong1].whyNot;
    if (!fb[1].text.includes(missed.replace(/\*\*/g, ''))) problems.push(`question 2 does not say why the option picked misses: "${fb[1].text}"`);
    if (!fb[1].text.startsWith(`Not quite. The answer is ${String.fromCharCode(65 + right[1])}.`)) problems.push(`question 2 starts "${fb[1].text.slice(0, 40)}"`);
    fb.forEach((f, i) => { if (f.href !== c1.questions[i].taught) problems.push(`question ${i + 1} links to "${f.href}", want ${c1.questions[i].taught}`); });
    if (fb[0].text.indexOf('Right.') !== 0) problems.push('a right answer does not say Right');
    const one = (await saved()).move1 || [];
    if (one.length !== 1 || one[0].score !== c1.questions.length - 1 || one[0].picks.join() !== right.map((a, i) => (i === 1 ? wrong1 : a)).join()) problems.push(`the try saved is ${JSON.stringify(one)}`);
    const v1 = await axeScan(p);
    if (v1.length) problems.push(...v1.map((v) => `axe on a marked check: ${v}`));

    // Try again, all wrong: the best stays, and the list shows both tries, newest first.
    await p.click('[data-again]');
    await p.waitForSelector('#check-form button[type=submit]');
    if (!/^Your best so far is 4 of 5, passed, on /.test((await p.textContent('.check-best')).trim())) problems.push(`trying again says "${(await p.textContent('.check-best')).trim()}"`);
    if (await p.$('.check-q[disabled]')) problems.push('trying again starts with questions already marked');
    await take(right.map((a, i) => (a + 1) % c1.questions[i].options.length));
    if (!/Not yet a pass/.test(await p.textContent('#check-result'))) problems.push('none right does not say Not yet a pass');
    await openScreen(p, `#/checks`);
    await p.waitForSelector('.checks-list');
    const m1 = (await p.textContent('.check-item[data-move="1"]')).replace(/\s+/g, ' ');
    if (!/Passed/.test(m1) || !/Best 4 of 5, passed, on \w{3} \d{1,2} \w{3} \d{4}\. 2 tries in all\./.test(m1)) problems.push(`move 1 on the list says "${m1.trim()}"`);
    const rows = await p.$$eval('table.tries tbody tr', (rs) => rs.map((r) => [...r.cells].map((c) => c.textContent.trim())));
    if (rows.length !== 2 || rows[0][2] !== '0 of 5, not yet a pass' || rows[1][2] !== '4 of 5, passed') problems.push(`the tries read ${JSON.stringify(rows)}`);
    if (rows[0] && !/^\w{3} \d{1,2} \w{3} \d{4}, \d{1,2}\.\d{2}(am|pm)$/.test(rows[0][0])) problems.push(`a try's time reads "${rows[0][0]}"`);
    if ((await p.textContent('.checks-count')).trim() !== `1 of ${checks.length} checks passed. The pass mark is 4 of 5.`) problems.push(`after a pass the count says "${(await p.textContent('.checks-count')).trim()}"`);

    // Looking back at the last try marks it as it was, and saves nothing.
    await p.click('.check-item[data-move="1"] a[href="#/checks/move1/review"]');
    await p.waitForSelector('.check-q.is-wrong');
    if ((await p.$$('.check-q.is-wrong')).length !== c1.questions.length) problems.push('looking back does not mark every answer of the last try');
    if (!/scored 0 of 5, not yet a pass/.test(await p.textContent('.lede'))) problems.push(`looking back says "${(await p.textContent('.lede')).trim()}"`);
    if (((await saved()).move1 || []).length !== 2) problems.push('looking back saved a try');
    const v2 = await axeScan(p);
    if (v2.length) problems.push(...v2.map((v) => `axe on looking back: ${v}`));

    // A try on questions since edited still counts, though it cannot be marked again.
    await p.evaluate((at) => localStorage.setItem('201:checks', JSON.stringify({ move2: [{ at, score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'old' }] })), `${DATES.days[0]}T02:00:00.000Z`);
    await openScreen(p, `#/checks`);
    await p.waitForSelector('.checks-list');
    const m2 = (await p.textContent('.check-item[data-move="2"]')).replace(/\s+/g, ' ');
    if (!/Best 5 of 5, passed/.test(m2) || /Look back/.test(m2)) problems.push(`a try on edited questions shows as "${m2.trim()}"`);
    const heading = (want) => p.waitForFunction((w) => document.querySelector('main h1')?.textContent.trim() === w, want, { timeout: 5000 }).then(() => true, () => false);
    await openScreen(p, `#/checks/move2/review`);
    if (!(await heading('Nothing to look back on yet'))) problems.push('looking back at a try on edited questions does not say there is nothing to look back on');
    await openScreen(p, `#/checks/move9`);
    if (!(await heading('That check is not here'))) problems.push('a check that is not there does not say so');

    // On a phone that asks for less motion, only fades.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await openScreen(p, `#/checks/move3`);
    await take(checks.find((c) => c.move === 3).questions.map((q) => q.answer));
    const moving = await p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    if (moving.some((k) => k !== 'opacity')) problems.push(`with less motion asked for, a check animates ${moving.join(', ')}`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     knowledge checks: take one, see why, try again, and every try is kept', problems); else pass('flow     knowledge checks: take one, see why, try again, and every try is kept');
}

// Toy problems: sort where each task goes, flag what a draft got wrong, see why, and every try is kept (v0.41).
export async function toysFlow() {
  const { parseToys } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
  const { toys } = parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8'));
  const data = toys.find((t) => t.id === 'data');
  const draft = toys.find((t) => t.id === 'draft');
  const loop = toys.find((t) => t.id === 'loop');
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('201:toys') || '{}'));
  const heading = (want) => p.waitForFunction((w) => document.querySelector('main h1')?.textContent.trim() === w, want, { timeout: 5000 }).then(() => true, () => false);
  const sort = async (picks) => {
    await p.waitForSelector('#toy-form button[type=submit]');
    for (const [k, j] of picks.entries()) if (j >= 0) await p.check(`input[name="q${k}"][value="${j}"]`);
    await p.click('#toy-form button[type=submit]');
  };
  try {
    if (!data || !draft || !loop) throw new Error('content/toys.md lacks the data, draft or loop problem');
    await openScreen(p, `#/toys`);
    await p.waitForSelector('.toy-item');
    if (!new RegExp(`0 of ${toys.length} toy problems passed`).test(await p.textContent('.checks-count'))) problems.push(`a fresh list says "${(await p.textContent('.checks-count')).trim()}"`);
    if ((await p.$$('.toy-item')).length !== toys.length) problems.push('the list does not show every toy problem');
    {
      const { parseMoves } = await import(pathToFileURL(join(APP, 'assets/schedule.js')).href);
      const labelled = parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8'), parseMoves(readFileSync(join(APP, 'content/moves.md'), 'utf8'))).toys;
      const index = await p.$$eval('.toy-index-list a', (as) => as.map((a) => [a.getAttribute('href'), a.textContent.replace(/\s+/g, ' ').trim()]));
      const want = labelled.map((t) => [`#/toys/${t.id}`, `${t.label} ${t.name}`]);
      if (JSON.stringify(index) !== JSON.stringify(want)) problems.push(`the index reads ${JSON.stringify(index)}, want ${JSON.stringify(want)}`);
      const cards = await p.$$eval('.toy-item .toy-label', (ls) => ls.map((l) => l.textContent.trim()));
      if (cards.join() !== labelled.map((t) => t.label).join()) problems.push(`the cards are labelled ${cards.join(', ')}, want ${labelled.map((t) => t.label).join(', ')}`);
    }
    const v0 = await axeScan(p);
    if (v0.length) problems.push(...v0.map((v) => `axe on the toy problems: ${v}`));

    // A sort with gaps asks for the first gap; then one wrong answer of ten is still a pass, and the board shows it.
    await openScreen(p, `#/toys/data`);
    await sort(data.items.map((it, k) => (k < 2 ? it.answer : -1)));
    const err = (await p.textContent('#check-error')).trim();
    if (err !== `Please place number 3 before we check, and ${data.items.length - 3} more after it.`) problems.push(`a sort with gaps says "${err}"`);
    if (Object.keys(await saved()).length) problems.push('a sort with gaps was saved');
    const right = data.items.map((it) => it.answer);
    const oneOff = right.map((a, k) => (k === right.length - 1 ? (a + 1) % data.bins.length : a));
    for (const [k, j] of oneOff.entries()) await p.check(`input[name="q${k}"][value="${j}"]`);
    await p.click('#toy-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    const res = (await p.textContent('#check-result')).replace(/\s+/g, ' ');
    if ((await p.textContent('#result-h')).trim() !== `${data.items.length - 1} of ${data.items.length}` || !/Passed/.test(res)) problems.push(`one wrong of ten reads "${res.slice(0, 120)}"`);
    if ((await p.$$('.toy-bin')).length !== data.bins.length || (await p.$$('.toy-bin li')).length !== data.items.length || (await p.$$('.toy-bin li.is-wrong')).length !== 1) problems.push('the board does not place every item under its bin, with the one misplaced marked');
    if (!/You put it under/.test(res)) problems.push('the board does not say where the misplaced item was put');
    if ((await p.$$('.toy-q .check-feedback:not([hidden])')).length !== data.items.length) problems.push('not every item says why');
    if (!(await p.$(`#check-result a[href="${data.taught}"]`))) problems.push('the result does not link back to where we learn it');
    const s1 = await saved();
    if (s1.data?.length !== 1 || s1.data[0].score !== data.items.length - 1 || JSON.stringify(s1.data[0].picks) !== JSON.stringify(oneOff)) problems.push(`the sort saved ${JSON.stringify(s1)}`);
    const v1 = await axeScan(p);
    if (v1.length) problems.push(...v1.map((v) => `axe on a marked sort: ${v}`));

    // A flag: three of four found, and one fine line marked, is 7 of 9 and not yet a pass.
    await openScreen(p, `#/toys/draft`);
    await p.waitForSelector('#toy-form [data-letter]');
    const change = draft.items.map((it, k) => (it.answer === 1 ? k : -1)).filter((k) => k >= 0);
    const fine = draft.items.map((it, k) => (it.answer === 0 ? k : -1)).filter((k) => k >= 0);
    const marked = [...change.slice(0, -1), fine[fine.length - 1]];
    for (const k of marked) await p.check(`input[name="q${k}"]`);
    if ((await p.$$('.flag-row.flagged')).length !== marked.length) problems.push('a marked line does not show as marked before the check');
    await p.click('#toy-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    const want = draft.items.length - 2;
    const fr = (await p.textContent('#check-result')).replace(/\s+/g, ' ');
    if ((await p.textContent('#result-h')).trim() !== `${want} of ${draft.items.length}` || !/Not yet a pass/.test(fr)) problems.push(`the flag reads "${fr.slice(0, 120)}"`);
    if (!fr.includes(`You found ${change.length - 1} of the ${change.length} lines to change, and marked 1 line that was fine.`)) problems.push(`the flag does not say what was found: "${fr.slice(0, 200)}"`);
    if ((await p.$$('.flag-row .check-feedback:not([hidden])')).length !== change.length + 1) problems.push('the flag does not say why for each line to change and the fine line marked, and only those');
    if (!(await p.$('[data-letter]:disabled'))) problems.push('the letter can still be changed after the check');
    const v2 = await axeScan(p);
    if (v2.length) problems.push(...v2.map((v) => `axe on a marked flag: ${v}`));

    // Looking back marks the last try as it was, and saves nothing.
    await p.click('#check-result a[href="#/toys/draft/review"]');
    await p.waitForFunction(() => /You tried this/.test(document.querySelector('.lede')?.textContent || ''), null, { timeout: 5000 });
    await p.waitForSelector('.flag-row.is-right, .flag-row.is-wrong');
    if (!/scored 7 of 9, not yet a pass/.test(await p.textContent('.lede'))) problems.push(`looking back at the flag says "${(await p.textContent('.lede')).trim()}"`);
    if ((await p.$$('.flag-row.flagged')).length !== marked.length || await p.$('#toy-form button[type=submit]')) problems.push('looking back does not show the lines as they were marked, or offers a check');
    if ((await saved()).draft?.length !== 1) problems.push('looking back saved a try');

    // A problem that asks us to use the course on something new (v0.45): the flag names what we read, and every
    // line right is a pass.
    const survey = toys.find((t) => t.id === 'survey');
    if (!survey) throw new Error('content/toys.md lacks the survey problem');
    await openScreen(p, `#/toys/survey`);
    await p.waitForSelector('#toy-form [data-letter]');
    if ((await p.textContent('#toy-form legend')).trim() !== "The agent's summary: tap each line you would change") problems.push(`the survey problem's lines are headed "${(await p.textContent('#toy-form legend')).trim()}"`);
    for (const [k, it] of survey.items.entries()) if (it.answer === 1) await p.check(`input[name="q${k}"]`);
    await p.click('#toy-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    const sv = (await p.textContent('#check-result')).replace(/\s+/g, ' ');
    const sc = survey.items.filter((it) => it.answer === 1).length;
    if ((await p.textContent('#result-h')).trim() !== `${survey.items.length} of ${survey.items.length}` || !/Passed/.test(sv) || !sv.includes(`You found ${sc} of the ${sc} lines to change, and left every fine line alone.`)) problems.push(`a perfect try at the survey problem reads "${sv.slice(0, 200)}"`);
    if (!(await p.$('#check-result a[href="#/slides/move3/8"]'))) problems.push('the survey problem does not link back to where we learn it');

    // The list counts the passes, and every try has a line.
    await openScreen(p, `#/toys`);
    await p.waitForSelector('.toy-item');
    if (!new RegExp(`2 of ${toys.length} toy problems passed`).test(await p.textContent('.checks-count'))) problems.push(`after a pass the list says "${(await p.textContent('.checks-count')).trim()}"`);
    if ((await p.$$('table.tries tbody tr')).length !== 3) problems.push('the list does not show a line for each try');
    if (!/Best 9 of 10, passed/.test(await p.textContent('.toy-item[data-toy="data"]'))) problems.push('the list does not show the best try');
    await openScreen(p, `#/toys/loop/review`);
    if (!(await heading('Nothing to look back on yet'))) problems.push('looking back with no try does not say so');
    await openScreen(p, `#/toys/nope`);
    if (!(await heading('That toy problem is not here'))) problems.push('a toy problem that is not there does not say so');

    // Each move with a toy problem links to it.
    await openScreen(p, `#/moves`);
    await p.waitForSelector('.move-card');
    for (const t of toys) if (!(await p.$(`.move-card:nth-child(${t.move}) a[href="#/toys/${t.id}"]`))) problems.push(`move ${t.move} does not link to ${t.title}`);

    // On a phone that asks for less motion, only fades.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await openScreen(p, `#/toys/loop`);
    await sort(loop.items.map((it) => it.answer));
    await p.waitForSelector('#check-result:not([hidden])');
    const moving = await p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    if (moving.some((k) => k !== 'opacity')) problems.push(`with less motion asked for, a toy problem animates ${moving.join(', ')}`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     toy problems: sort, flag, see why, look back, and every try is kept', problems); else pass('flow     toy problems: sort, flag, see why, look back, and every try is kept');
}

// Today's line for each move steps on: the practice task, then the check, then a toy problem, then nothing, in the
// same place, so Today never grows; and the checks load only once a leader has got that far (v0.43, audit 42, F47).
export async function ladderFlow() {
  const problems = [];
  const after = dayAfter(DATES.chats[0]);   // the day after Chat 1
  const at = (iso) => `${after}T0${iso}:00:00.000Z`;
  // Every toy problem on move 1, passed, read from the content so a new one joins the test (v0.53).
  const { parseToys } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
  const move1 = parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8')).toys.filter((t) => Number(t.move) === 1);
  const allPassed = Object.fromEntries(move1.map((t, i) => [t.id, [{ at: at(2 + i), score: t.items.length, of: t.items.length, picks: [], v: 'x' }]]));
  const steps = [
    // A task done elsewhere is ticked off from the same line (v0.154, audit 153, F134); a screen reader hears its step.
    ['nothing tried', {}, /^Try the practice task for step 1, about 15 minutes\. It needs a free AI account\. Done it already\? Tick it off for step 1\.$/, false],
    ['the practice task tried', { practice: { 1: DATES.chats[0] } }, /^Check yourself on step 1, in five questions$/, true],
    ['a check not yet passed', { practice: { 1: DATES.chats[0] }, checks: { move1: [{ at: at(1), score: 2, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] } }, /^Try the knowledge check on step 1 again, in five questions$/, true],
    ['the check passed', { practice: { 1: DATES.chats[0] }, checks: { move1: [{ at: at(1), score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] } }, /^R1 Where does it go\? A toy problem on step 1, about 5 minutes\.$/, true],
    ['every toy on the move passed', { practice: { 1: DATES.chats[0] }, checks: { move1: [{ at: at(1), score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] }, toys: allPassed }, null, true],
  ];
  const errs = [];
  for (const [name, state, want, loadsChecks] of steps) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript((s) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(s)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
    }, { group: 'chats', ...state });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    const fetched = [];
    p.on('request', (r) => fetched.push(r.url()));
    try {
      await openScreen(p, `?on=${after}#/today`);
      await p.waitForSelector('main h1');
      const lines = await p.$$eval('main p', (l) => l.map((x) => x.textContent.trim()).filter((t) => /practice task|knowledge check|Check yourself|toy problem/.test(t)));
      if (want ? lines.length !== 1 || !want.test(lines[0]) : lines.length) problems.push(`with ${name}, Today offers ${JSON.stringify(lines)}`);
      if (fetched.some((u) => /content\/checks\.md/.test(u)) !== loadsChecks) problems.push(`with ${name}, Today ${loadsChecks ? 'does not load' : 'loads'} the checks`);
    } catch (e) {
      problems.push(`with ${name}, stopped: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     Today steps each move on: practice, then the check, then a toy problem, in one line', problems);
  else pass('flow     Today steps each move on: practice, then the check, then a toy problem, in one line');
}

export async function recordFlow() {
  const problems = [];
  // A week of work on days of its own, after the course, so no session date moves it (v0.115).
  const d = [0, 1, 2, 7].map((k) => dayAfter(LATER, k));
  const seed = {
    group: 'days',
    practice: { 1: d[0], 3: d[3] },
    checks: { move1: [{ at: `${d[0]}T09:00:00.000Z`, score: 3, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }, { at: `${d[1]}T01:30:00.000Z`, score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] },
    toys: { data: [{ at: `${d[2]}T02:00:00.000Z`, score: 9, of: 10, picks: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], v: 'x' }] },
    plans: { 30: { goal: 'SECRET GOAL', steps: [{ text: 'SECRET STEP', done: true }, { text: 'b', done: false }], status: 'going', updated: `${d[2]}T03:00:00.000Z` } },
    journal: [{ id: 't1', kind: 'log', date: d[0], session: 'Day 1', answers: [{ prompt: 'What did I try?', text: 'SECRET LOG' }], created: `${d[0]}T10:00:00.000Z`, updated: `${d[0]}T10:00:00.000Z` }],
  };
  const [s0, s1, s2, s7] = d.map(shown);
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
  }, seed);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await openScreen(p, `#/record`);
    await p.waitForSelector('.record-sum');
    const sum = (await p.textContent('#sum-h')).trim();
    if (sum !== `4 of ${RECORD_OF} done`) problems.push(`the record says "${sum}", want 4 of ${RECORD_OF} done (two practice tasks, one check and one toy problem passed)`);
    const rows = await p.$$eval('.record-move', (ss) => ss.map((x) => [...x.querySelectorAll('tr')].map((r) => [...r.cells].map((c) => c.textContent.trim()).join(' ').replace(/\s+/g, ' '))));
    const want1 = [`Practice task Done Tried on ${s0}`, `Knowledge check Done Passed, best 5 of 5 on ${s1}, 2 tries`];
    if (JSON.stringify(rows[0]) !== JSON.stringify(want1)) problems.push(`move 1 reads ${JSON.stringify(rows[0])}`);
    if (!rows[5] || rows[5][0] !== `R1 Where does it go? Done Passed, best 9 of 10 on ${s2}, 1 try`) problems.push(`the toy problems read ${JSON.stringify(rows[5])}`);
    if (!rows[6] || rows[6][0] !== 'Day 30 plan Under way, 1 of 2 actions done') problems.push(`the plans read ${JSON.stringify(rows[6])}`);
    const events = await p.$$eval('.record-events li', (ls) => ls.map((l) => l.textContent.replace(/\s+/g, ' ').trim()));
    if (events.length !== 7 || !events.includes(`${s2} Tried the toy problem ‘R1 Where does it go?’: 9 of 10, passed`) || events[0] !== `${s7} Tried the practice task for step 3` || !/Tried the practice task for step 1$/.test(events[6])) problems.push(`everything by date reads ${JSON.stringify(events)}`);
    if (/SECRET/.test(await p.textContent('main'))) problems.push('the record shows something the leader wrote');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on the record: ${x}`));

    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-record-download]')]);
    const file = readFileSync(await dl.path(), 'utf8');
    if (dl.suggestedFilename() !== '201 my record.txt') problems.push(`the record file is named "${dl.suggestedFilename()}"`);
    if (!file.includes(`Done so far: 4 of ${RECORD_OF}.`) || !file.includes(`  R1 Where does it go? Passed, best 9 of 10 on ${s2}, 1 try`) || !file.includes(`  Knowledge check: passed, best 5 of 5 on ${s1}, 2 tries`) || !file.includes(`  ${s0}: Took the knowledge check on step 1: 3 of 5, not yet a pass`)) problems.push(`the record file does not say what the screen says:\n${file.slice(0, 400)}`);
    if (/SECRET/.test(file)) problems.push('the record file holds something the leader wrote');
    const wp = writingProblems(file);
    if (wp.length) problems.push(...wp.map((w) => `the record file: ${w}`));

    // The backup carries the tries and the practice tasks, and a restore adds each once.
    await openScreen(p, `#/keep`);
    await p.waitForSelector('[data-keep-backup]');
    const [bk] = await Promise.all([p.waitForEvent('download'), p.click('[data-keep-backup]')]);
    const backup = readFileSync(await bk.path(), 'utf8');
    const data = JSON.parse(backup);
    if (data.checks?.move1?.length !== 2 || data.practice?.['3'] !== d[3] || data.toys?.data?.length !== 1) problems.push(`the backup holds checks ${JSON.stringify(data.checks)}, practice ${JSON.stringify(data.practice)} and toys ${JSON.stringify(data.toys)}`);
    const c2 = await newContext({ viewport: { width: 390, height: 844 } });
    const q = await c2.newPage();
    q.on('pageerror', (e) => errs.push(e.message));
    await openScreen(q, `#/record`);
    await q.waitForSelector('.record-sum');
    if ((await q.textContent('#sum-h')).trim() !== `0 of ${RECORD_OF} done` || !(await q.$('.record-sum ~ section a[href="#/practice/move1"]'))) problems.push('an empty phone does not say nothing yet, with a first step');
    await openScreen(q, `#/keep`);
    const restore = async () => {
      await q.waitForSelector('#keep-status');
      await q.$eval('#keep-status', (el) => { el.textContent = ''; });
      await q.setInputFiles('[data-keep-restore]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
      await q.waitForFunction(() => /Restored/.test(document.querySelector('#keep-status')?.textContent || ''), null, { timeout: 5000 });
      return (await q.textContent('#keep-status')).trim();
    };
    const said = await restore();
    if (!/2 tries at the knowledge checks/.test(said) || !/1 try at the toy problems/.test(said) || !/2 practice tasks tried/.test(said)) problems.push(`the restore says "${said}"`);
    await restore();
    const after = await q.evaluate(() => JSON.parse(localStorage.getItem('201:checks') || '{}'));
    if (after.move1?.length !== 2) problems.push(`restoring twice leaves ${after.move1?.length} tries, want 2`);
    await openScreen(q, `#/record`);
    await q.waitForSelector('.record-sum');
    if ((await q.textContent('#sum-h')).trim() !== `4 of ${RECORD_OF} done`) problems.push(`after a restore the record says "${(await q.textContent('#sum-h')).trim()}"`);
    await c2.close();
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     your record: what was done and when, a file with none of what was written, and a backup that carries it', problems);
  else pass('flow     your record: what was done and when, a file with none of what was written, and a backup that carries it');
}

// ---------- the certificate: completion only, the name never kept, and only the certificate prints (v0.54) ----------

export async function certificateFlow() {
  const problems = [];
  const errs = [];
  const seeded = async (state) => {
    const c = await newContext({ viewport: { width: 390, height: 844 } });
    await c.addInitScript((st) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(st)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
    }, state);
    const pg = await c.newPage();
    pg.on('pageerror', (e) => errs.push(e.message));
    return [c, pg];
  };
  const kept = (pg) => pg.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const tri = (at, score) => ({ at, score, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' });
  let ctx = null;
  try {
    // Part way: move 1 done, and move 3's practice task tried.
    let p;
    // Days of its own, after the course, so no session date moves them (v0.115).
    const day = (k) => dayAfter(LATER, k);
    [ctx, p] = await seeded({ practice: { 1: day(0), 3: day(7) }, checks: { move1: [tri(`${day(1)}T01:30:00.000Z`, 5)] } });
    await openScreen(p, '#/record');
    if (!(await p.$('.record-sum a[href="#/record/certificate"]'))) problems.push('the record does not link to the certificate');
    await openScreen(p, '#/record/certificate');
    const h1 = (await p.textContent('main h1')).trim();
    if (h1 !== 'Your certificate, once the five steps are done') problems.push(`part way, the certificate screen is headed "${h1}"`);
    if (await p.$('.certificate')) problems.push('part way, a certificate shows');
    if ((await p.$$('.cert-dot.is-done')).length !== 1 || (await p.getAttribute('.cert-dots', 'aria-label')) !== '1 of 5 steps done' || !/One of the five is done so far\./.test(await p.textContent('main'))) problems.push('part way, the dots or the words do not show one move done');
    const left = await p.$$eval('.cert-left li', (ls) => ls.map((l) => [l.textContent.replace(/\s+/g, ' ').trim(), [...l.querySelectorAll('a')].map((a) => a.getAttribute('href'))]));
    const l2 = left.find(([t]) => /^Step 2, Experiment\./.test(t));
    const l3 = left.find(([t]) => /^Step 3, Assign\./.test(t));
    if (left.length !== 4 || !l2 || JSON.stringify(l2[1]) !== '["#/practice/move2","#/checks/move2"]' || !/To finish it, try the practice task, then pass the knowledge check\.$/.test(l2[0]) || !l3 || JSON.stringify(l3[1]) !== '["#/checks/move3"]') problems.push(`what is left reads ${JSON.stringify(left)}`);
    if ((await p.title()) !== 'Your certificate: AI and Leadership 201') problems.push(`the tab reads "${await p.title()}"`);
    const v0 = await axeScan(p);
    if (v0.length) problems.push(...v0.map((x) => `axe on the certificate part way: ${x}`));
    await ctx.close();

    // All five done. Each check fails once, passes the next day at the pass mark, and scores higher a month on:
    // the certificate dates the first pass.
    const practice = {};
    const checks = {};
    for (let n = 1; n <= 5; n++) {
      practice[n] = day(5 + n);
      checks[`move${n}`] = [tri(`${day(5 + n)}T02:00:00.000Z`, 2), tri(`${day(6 + n)}T02:00:00.000Z`, 4), tri(`${day(36 + n)}T02:00:00.000Z`, 5)];
    }
    [ctx, p] = await seeded({ practice, checks });
    await openScreen(p, '#/record');
    if (!(await p.$('.record-sum a[href="#/record/certificate"]')) || !/Your certificate is ready to print/.test(await p.textContent('.record-sum'))) problems.push('the record does not say the certificate is ready');
    await openScreen(p, '#/record/certificate');
    await p.waitForSelector('.certificate');
    if ((await p.$$('.cert-dot.is-done')).length !== 5) problems.push('all five done, the dots do not all fill');
    const rows = await p.$$eval('.cert-moves tr', (rs) => rs.map((r) => [...r.querySelectorAll('th, .cert-q, .cert-when')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).join(' | ')));
    if (rows.length !== 5 || !new RegExp(`^Step 1, Root \\| .+ \\| Practice task tried on ${shown(day(6))}; knowledge check passed on ${shown(day(7))}$`).test(rows[0]) || !rows[4].endsWith(`knowledge check passed on ${shown(day(11))}`)) problems.push(`the certificate's moves read ${JSON.stringify(rows)}`);
    const cert = (await p.textContent('.certificate')).replace(/\s+/g, ' ');
    if (!cert.includes(`Completed on ${shown(day(11))}`)) problems.push(`the certificate does not date the last move: "${cert.slice(0, 160)}"`);
    if (/\b\d+ of \d+\b/.test(cert) || /\bbest\b/i.test(cert)) problems.push('the certificate shows a score');
    // The whole screen keeps the writing rules, the step rule included: the crawl only sees it part way (v0.84).
    const all = await p.innerText('main');
    const wp = [...writingProblems(all), ...moveWords(all), ...otherSteps(all)];
    if (wp.length) problems.push(...wp.map((w) => `the certificate: ${w}`));

    // The name: asked for before printing, shown as typed, and never kept.
    const before = await kept(p);
    await p.evaluate(() => { window.printed = 0; window.print = () => { window.printed += 1; }; });
    await p.click('[data-cert-print]');
    if (!/Please type your name first/.test(await p.textContent('#cert-status')) || (await p.evaluate(() => document.activeElement && document.activeElement.id)) !== 'cert-name' || (await p.evaluate(() => window.printed))) problems.push('printing with no name does not ask for it first');
    await p.fill('#cert-name', 'A. Leader');
    if ((await p.textContent('[data-cert-name]')).trim() !== 'A. Leader') problems.push('the name typed does not show on the certificate');
    await p.click('[data-cert-print]');
    if ((await p.evaluate(() => window.printed)) !== 1) problems.push('the print button does not print');
    if ((await kept(p)) !== before) problems.push('typing a name or printing saved something on the phone');
    const v1 = await axeScan(p);
    if (v1.length) problems.push(...v1.map((x) => `axe on the certificate: ${x}`));

    // Printed, the certificate stands alone on the page.
    await p.emulateMedia({ media: 'print' });
    const printed = await p.evaluate(() => ['.certificate', 'header.bar', 'footer', '#cert-name', 'main > h1', 'main > details.how'].map((sel) => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; }));
    if (JSON.stringify(printed) !== '[true,false,false,false,false,false]') problems.push(`printed, the page shows ${JSON.stringify(printed)} for the certificate, the bar, the footer, the name box, the heading and the how it works; want the certificate alone`);
    await p.emulateMedia({ media: 'screen' });

    // Opened afresh, the name has gone.
    await openScreen(p, '#/record/certificate');
    if ((await p.textContent('[data-cert-name]')).trim() !== 'Your name' || (await p.inputValue('#cert-name'))) problems.push('the name came back when the screen opened afresh');
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (ctx) await ctx.close().catch(() => {});
  if (problems.length) fail('flow     the certificate: completion only, dated, the name never kept, and printed alone', problems);
  else pass('flow     the certificate: completion only, dated, the name never kept, and printed alone');
}

// ---------- A try cut short waits on the phone until it is checked (v0.120, audit 118, F107) ----------
// Half a toy problem, half a check and two lines of a flag problem, then a trip to Today and back: each comes back as
// it was, coloured, with a line to say so. Checking clears it, Try again starts empty, a changed item starts afresh,
// and Start afresh names it and clears it.
export async function halfwayFlow() {
  const problems = [];
  const errs = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  const on = `?group=days&on=${dayAfter(DATES.days[0])}`;
  const open = async (hash) => {
    await openScreen(p, `${on}${hash}`);
    await p.waitForSelector('main form');
  };
  const held = () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('201:halfway') || '{}')).sort().join(', '));
  try {
    await openScreen(p, '#/toys');
    const sortToy = (await p.getAttribute('main a[href^="#/toys/"]', 'href')).replace('#/toys/', '');
    const toys = await p.$$eval('main a[href^="#/toys/"]', (l) => l.map((a) => a.getAttribute('href').replace('#/toys/', '')));
    let flagToy = '';
    for (const id of toys) {
      await open(`#/toys/${id}`);
      if (await p.locator('main input[type=checkbox]').count()) { flagToy = id; break; }
    }
    if (!flagToy) problems.push('found no toy problem that flags lines');
    const cases = [[`#/toys/${sortToy}`, 'sort'], ['#/checks/move1', 'check'], ...(flagToy ? [[`#/toys/${flagToy}`, 'flag']] : [])];
    for (const [hash, kind] of cases) {
      await open(hash);
      if (await p.locator('.halfway-note').count()) problems.push(`${hash} says picks were kept before any were made`);
      if (kind === 'flag') { await p.locator('main input[type=checkbox]').nth(0).check(); await p.locator('main input[type=checkbox]').nth(2).check(); }
      else for (let i = 0; i < 2; i++) await p.locator('main fieldset').nth(i).locator('label').nth(1).click();
      const made = await p.$$eval('main form input:checked', (l) => l.map((x) => `${x.name}=${x.value}`).join(' '));
      await openScreen(p, `${on}#/today`);
      await open(hash);
      const back = await p.$$eval('main form input:checked', (l) => l.map((x) => `${x.name}=${x.value}`).join(' '));
      if (back !== made) problems.push(`${hash}: picked ${made}, and after a trip to Today it holds "${back}"`);
      if ((await p.$$eval('main .chose, main .flagged', (l) => l.length)) !== 2) problems.push(`${hash}: the kept picks are not coloured as picked`);
      if (!/We kept the picks you made earlier/.test((await p.textContent('.halfway-note').catch(() => '')) || '')) problems.push(`${hash}: no line says the picks were kept`);
    }
    const all = cases.map(([h]) => h.replace('#/', '').replace(/^checks\//, 'checks/')).sort().join(', ');
    if ((await held()) !== all) problems.push(`the phone holds halfway picks for "${await held()}", want ${all}`);
    // Checking the try clears it, and Try again starts empty.
    await open('#/checks/move1');
    const n = await p.locator('main fieldset').count();
    for (let i = 0; i < n; i++) await p.locator('main fieldset').nth(i).locator('label').first().click();
    await p.click('main button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    if ((await held()).includes('checks/move1')) problems.push('a checked try still holds its halfway picks');
    await p.click('[data-again]');
    await p.waitForSelector('main form button[type=submit]');
    if ((await p.$$eval('main form input:checked', (l) => l.length)) || (await p.locator('.halfway-note').count())) problems.push('Try again does not start empty');
    // A changed item starts afresh: its picks were for words that are no longer there.
    const c2 = await newContext({ viewport: { width: 390, height: 844 } });
    const q = await c2.newPage();
    await openScreen(q, `${on}#/toys/${sortToy}`);
    await q.waitForSelector('main form');
    await q.locator('main fieldset').nth(0).locator('label').nth(1).click();
    const src = readFileSync(join(APP, 'content/toys.md'), 'utf8');
    const at = src.indexOf(`\nId: ${sortToy}\n`);
    const changed = at < 0 ? src : src.slice(0, at) + src.slice(at).replace(/^### (.+)$/m, '### $1, changed');
    if (changed === src) problems.push(`could not change an item of ${sortToy}`);
    await c2.route('**/content/toys.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown; charset=utf-8', body: changed }));
    await openScreen(q, `${on}#/today`);
    await openScreen(q, `${on}#/toys/${sortToy}`);
    await q.waitForSelector('main form');
    if ((await q.$$eval('main form input:checked', (l) => l.length)) || (await q.locator('.halfway-note').count())) problems.push('picks made before a toy problem changed come back on the changed one');
    await c2.close();
    // Start afresh names a try started, and clears it with the rest.
    await openScreen(p, `${on}#/reset`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!/tr(y|ies) started and not yet checked/.test(await p.textContent('main'))) problems.push('Start afresh does not name a try started and not yet checked');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on Start afresh: ${x}`));
    await open(`#/toys/${sortToy}`);
    const axeBack = await axeScan(p);
    if (axeBack.length) problems.push(...axeBack.map((x) => `axe on a toy problem with picks kept: ${x}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     a try cut short waits on the phone until it is checked, then goes';
  if (problems.length) fail(name, problems); else pass(name);
}
