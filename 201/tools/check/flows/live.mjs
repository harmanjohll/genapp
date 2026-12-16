// The live room: a facilitator, one phone and a hundred simulated ones, and what shows with no relay.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, pass, fail, clip, writingProblems, DATES } from '../lib.mjs';
import { decodeQr } from '../content.mjs';
import { base, wss, relay, newContext, axeScan, openScreen, arrive } from '../env.mjs';

// ---------- live: a facilitator, one real phone, and 100 simulated phones ----------

// Step 1's deck and step 2's, read from their files, so a slide added to either moves this flow with it (v0.166).
const deckSlides = (code) => readFileSync(join(APP, `content/sessions/${code}.md`), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());

export async function liveFlow() {
  const M1 = deckSlides('move1').length;
  const OUT = deckSlides('move1').findIndex((c) => /^## Walking out/m.test(c)) + 1;
  const M2 = deckSlides('move2').length;
  const problems = [];
  const errs = [];
  const watch = (page, who) => {
    page.on('pageerror', (e) => errs.push(`${who} page error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(`${who} console: ${m.text()}`); });
  };
  const hostCtx = await newContext({ viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const hp = await hostCtx.newPage();
  watch(hp, 'console');
  const screenCtx = await newContext({ viewport: { width: 1920, height: 1080 } });
  const sp = await screenCtx.newPage();
  watch(sp, 'screen');
  const phoneCtx = await newContext({ viewport: { width: 390, height: 844 } });
  const pp = await phoneCtx.newPage();
  watch(pp, 'phone');
  const { joinRoom, newId } = await import(pathToFileURL(join(APP, 'assets/sync.js')).href);
  const sims = [];
  const SIMS = 100;
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await test()) return true; await new Promise((r) => setTimeout(r, 50)); }
    problems.push(`timed out: ${what}`);
    return false;
  };
  const pct = (list, p) => { const a = [...list].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.ceil((p / 100) * a.length) - 1)] : NaN; };
  const hostStatus = () => hp.textContent('#host-status');
  const phoneStatus = () => pp.textContent('#live-status');
  const screenStatus = () => sp.textContent('#live-status');
  let load = null;

  try {
    // The facilitator opens a room.
    await openScreen(hp, `#/host`);
    await hp.check('#host-form input[name=deck][value=move1]');
    await hp.click('#host-form button[type=submit]');
    await hp.waitForSelector('[data-go]');
    const code = (await hp.textContent('.room-code')).trim();
    await until(async () => /Connected/.test(await hostStatus()), 5000, 'the console never connected');

    // The console's QR code opens the room, and its join link copies.
    const link = `${base}/201/#/live/${code}`;
    const qrText = decodeQr(await hp.$eval('.join-box svg.qr', (el) => el.outerHTML));
    if (qrText !== link) problems.push(`the console's QR code reads "${qrText}", want "${link}"`);
    await hp.click('[data-copy-link]');
    await until(async () => /Copied/.test(await hp.textContent('#link-status')), 3000, 'copying the join link gave no message');
    if ((await hp.evaluate(() => navigator.clipboard.readText())) !== link) problems.push('the join link did not copy');

    // A leader types the code, in lower case, and follows.
    await openScreen(pp, `#/live`);
    await pp.click('#join-form button[type=submit]');
    if (!/four letters/.test(await pp.textContent('#join-error'))) problems.push('an empty code gave no message');
    await pp.fill('#room-code', code.toLowerCase());
    await pp.click('#join-form button[type=submit]');
    await until(async () => /Slide 1 of/.test(await phoneStatus()), 5000, 'the phone did not reach slide 1');
    await until(async () => /1 phone in the room/.test(await hostStatus()), 5000, 'the console did not count the phone');

    // The big screen opens from the console, shows the join code, follows, and is not counted as a phone.
    await openScreen(sp, `${await hp.getAttribute('a[href^="#/screen/"]', 'href')}`);
    if (decodeQr(await sp.$eval('svg.qr', (el) => el.outerHTML)) !== link) problems.push('the screen\'s QR code does not open the room');
    await until(async () => new RegExp(`Showing room \\w+\\. Slide 1 of ${M1}: We draw the line`).test(await screenStatus()), 5000, 'the screen did not reach slide 1');
    await new Promise((r) => setTimeout(r, 600));
    if (!/1 phone in the room/.test(await hostStatus())) problems.push('the console counted the screen as a phone');

    // Slide 2 hears back from school (v0.30); the room moves on from it to the walking in poll.
    await hp.click('[data-go="1"]');
    await until(async () => new RegExp(`Slide 2 of ${M1}: What happened when we tried it at school`).test(await phoneStatus()), 5000, 'the phone did not reach slide 2');

    // Next on the console: the phone follows to the poll, and answers it.
    // A screen reader user reading the slide is taken to the new title, and the status line says it.
    await pp.focus('#live-slide h1');
    await hp.click('[data-go="1"]');
    await pp.waitForSelector('[data-poll]', { timeout: 5000 });
    const focused = await pp.evaluate(() => (document.activeElement?.matches('#live-slide h1') ? document.activeElement.textContent : ''));
    if (!/^Walking in/.test(focused)) problems.push('a slide change lost the place of a reader who was on the slide');
    await until(async () => new RegExp(`Slide 3 of ${M1}: Walking in`).test(await phoneStatus()), 3000, 'the status line does not say the new slide\'s title');
    await until(async () => new RegExp(`Slide 3 of ${M1}`).test(await screenStatus()), 5000, 'the screen did not reach slide 3');
    if (await sp.locator('#live-slide input').count()) problems.push('the screen shows answer buttons');
    if (!/Please answer on your phone/.test(await sp.textContent('#live-slide'))) problems.push('the screen does not ask the room to answer on their phones');
    await pp.click('.poll .choice >> nth=1');
    if (!/Your answer is in/.test(await pp.textContent('.poll [role=status]'))) problems.push('a live answer gave no message');

    // 100 more phones join and answer.
    const expected = [0, 1, 0];
    for (let i = 0; i < SIMS; i++) {
      const v = newId();
      const sim = { v, states: [], opens: [] };
      sim.conn = joinRoom({
        code, role: 'phone', url: relay,
        onStatus(st) { if (st === 'open') { sim.opens.push(Date.now()); sim.conn.send({ t: 'hi', v }); } },
        onMessage(m) { sim.states.push({ at: Date.now(), m }); if (m.roll) sim.conn.send({ t: 'hi', v }); },
      });
      sim.beat = setInterval(() => { if (sim.conn.ready) sim.conn.send({ t: 'hi', v }); }, 25000);   // as a phone does (HELLO_EVERY)
      sims.push(sim);
    }
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 3)), 10000, 'not every simulated phone reached slide 3');
    for (const [i, sim] of sims.entries()) {
      const c = i % 3;
      expected[c]++;
      sim.conn.send({ t: 'vote', v: sim.v, deck: 'move1', n: 3, c });
    }
    const total = SIMS + 1;
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, `the console did not count ${total} phones`);
    await until(async () => new RegExp(`^${total} answers`).test((await hp.textContent('.result-total')).trim()), 10000, `the console did not count ${total} answers`);
    const counts = await hp.$$eval('.result-count', (els) => els.map((e) => Number(e.textContent.split(',')[0])));
    if (counts.join() !== expected.join()) problems.push(`the console counts ${counts.join()}, want ${expected.join()}`);
    // The bar beside Show results keeps count as the answers come in (v0.132).
    const barCount = (await hp.textContent('.host-bar [data-answers]'))?.trim();
    if (barCount !== `${total} answers`) problems.push(`the bar beside Show results says "${barCount}", want "${total} answers"`);
    // One answer from each phone in the room raises no alarm (v0.99, audit 98, F92).
    if ((await hp.textContent('#host-warn')).trim()) problems.push(`with one answer a phone, the console warns: ${await hp.textContent('#host-warn')}`);

    // Show results: every phone sees the room.
    let t0 = Date.now();
    await hp.click('[data-show]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.show && s.m.tally?.join() === expected.join())), 10000, 'not every phone got the results');
    const showLag = sims.map((x) => (x.states.find((s) => s.m.show && s.m.tally?.join() === expected.join())?.at || Infinity) - t0);
    await pp.waitForSelector('.results', { timeout: 5000 });
    if (!new RegExp(`${total} answers`).test(await pp.textContent('.results'))) problems.push('the phone shows the wrong total');
    if (!/Yours/.test(await pp.textContent('.results'))) problems.push('the phone does not mark its own answer');
    await sp.waitForSelector('.results', { timeout: 5000 });
    if (!new RegExp(`${total} answers`).test(await sp.textContent('.results'))) problems.push('the screen shows the wrong total');

    // Next: everyone moves.
    t0 = Date.now();
    await hp.click('[data-go="1"]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 4 && s.at >= t0)), 10000, 'not every phone reached slide 4');
    const moveLag = sims.map((x) => (x.states.find((s) => s.m.n === 4 && s.at >= t0)?.at || Infinity) - t0);
    await until(async () => /Slide 4 of/.test(await phoneStatus()), 5000, 'the phone did not reach slide 4');
    if (!/#\/slides\/move1\/4$/.test(await pp.getAttribute('#own-pace', 'href'))) problems.push('"Go at my own pace" does not keep the slide');

    // A stray sender with its own id is ignored. One that copies the console's id gets only checked slides.
    const hostId = await hp.evaluate(() => JSON.parse(localStorage.getItem('201:host')).id);
    const stray = joinRoom({ code, role: 'host', url: relay });
    await until(() => stray.ready, 5000, 'the stray sender never connected');
    stray.send({ t: 'state', h: 'strangerid1', deck: 'move1', n: 5, show: false, tally: null });
    stray.send({ t: 'state', h: hostId, deck: '../../secret', n: 1 });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 999 });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: true, tally: ['<b>x</b>', 1, 2] });
    stray.send({ text: '<img src=x onerror=alert(1)>' });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, timer: { left: 99999999 } });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, timer: { left: '<b>5</b>' } });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, map: { tables: 99, of: [0] } });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, map: { tables: 2, of: [0, '<b>1</b>'] } });
    await new Promise((r) => setTimeout(r, 800));
    if (await sp.isVisible('#screen-timer')) problems.push('a timer that is too long, or not a number, showed on the screen');
    if (await sp.isVisible('#screen-map')) problems.push('a table map with too many tables, or a helper that is not a number, showed on the screen');
    if (!/Slide 4 of/.test(await phoneStatus())) problems.push('a stray message moved the phone');
    if (await pp.locator('.results').count()) problems.push('a stray message showed results');
    stray.close();

    // The relay drops everyone: all reconnect, spread out (v0.95, F89), and the room carries on.
    const dropAt = Date.now();
    for (const c of wss.clients) c.terminate();
    await until(async () => /Connected/.test(await hostStatus()), 10000, 'the console did not reconnect');
    await until(async () => /Following room/.test(await phoneStatus()), 10000, 'the phone did not reconnect');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'the count did not recover after the drop');
    t0 = Date.now();
    await hp.click('[data-go="1"]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 5 && s.at >= t0)), 10000, 'after the drop, not every phone reached slide 5');
    const dropLag = sims.map((x) => (x.states.find((s) => s.m.n === 5 && s.at >= t0)?.at || Infinity) - t0);
    // The busiest tenth of a second as the phones come back. Bunched as before v0.95, it held 23 or more of 100.
    const back = sims.map((x) => x.opens.find((t) => t >= dropAt)).filter(Number.isFinite).sort((a, b) => a - b);
    let herd = 0;
    for (let i = 0, j = 0; i < back.length; i++) { while (back[i] - back[j] > 100) j++; herd = Math.max(herd, i - j + 1); }
    if (back.length !== SIMS || herd > 20) problems.push(`after a drop, ${back.length} of ${SIMS} phones came back, ${herd} in the busiest tenth of a second; want all, and 20 at most`);

    // The facilitator reloads: same room, same slide, answers kept, phones counted again.
    await arrive(hp, null);
    await hp.waitForSelector('[data-go]');
    if ((await hp.textContent('.slide-count')).trim() !== `5 of ${M1}`) problems.push('a reload lost the console\'s place');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'after a reload, the console did not count the phones again');
    const kept = await hp.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('201:host')).votes['move1/3'] || {}).length);
    if (kept !== total) problems.push(`after a reload the console holds ${kept} answers, want ${total}`);

    // Walking out: the same question as walking in, so the console, the phones and the screen show both side by side.
    const next = async (n) => {
      await hp.click('[data-go="1"]');
      await hp.waitForFunction((want) => document.querySelector('.slide-count')?.textContent.trim() === want, `${n} of ${M1}`);
    };
    const face = async (pg, sel) => ((await pg.textContent(sel).catch(() => '')) || '').trim();
    const secs = (t) => { const m = t.match(/(\d+):(\d\d)/); return m ? Number(m[1]) * 60 + Number(m[2]) : -1; };
    for (let n = 6; n <= 8; n++) await next(n);

    // The task timer (slide 8 has "Time: 2 minutes"): started from the console, shown on the screen, never on a phone.
    if ((await hp.locator('[data-timer-start]').count()) !== 1 || !/Start the 2 minute timer/.test(await hp.textContent('.timer-box'))) problems.push('the console does not offer the slide\'s 2 minute timer');
    if (!/say the time aloud/.test(await hp.textContent('.timer-box'))) problems.push('the console does not ask us to say the time aloud');
    await hp.click('[data-timer-start]');
    await until(async () => { const v = secs(await face(hp, '[data-timer-face]')); return v >= 115 && v <= 120; }, 3000, 'the console timer did not start at 2 minutes');
    await until(async () => /left for this task/.test(await face(sp, '#screen-timer')), 5000, 'the screen did not show the timer');
    { const v = secs(await face(sp, '#screen-timer')); if (v < 110 || v > 120) problems.push(`the screen's timer reads ${v} seconds, want about 120`); }
    for (const [pg, who] of [[sp, 'the screen'], [hp, 'the console']]) problems.push(...(await axeScan(pg)).map((x) => `axe on ${who} with the timer running: ${x}`));
    await until(async () => new RegExp(`Slide 8 of ${M1}`).test(await phoneStatus()), 5000, 'the phone did not reach slide 8');
    if (await pp.locator('.timer-left, .timer-up, .timer-box, #screen-timer').count()) problems.push('a phone shows the timer');
    if (/Time: 2 minutes/.test(await pp.textContent('main'))) problems.push('the Time line shows on the phone\'s slide');
    await hp.click('[data-timer-add]');
    await until(async () => { const v = secs(await face(hp, '[data-timer-face]')); return v >= 170 && v <= 180; }, 3000, 'Add a minute did not add one on the console');
    await until(async () => { const v = secs(await face(sp, '#screen-timer')); return v >= 165 && v <= 180; }, 5000, 'the screen did not get the extra minute');
    // A running timer carries on to the next slide.
    await next(9);
    if (!(await hp.locator('[data-timer-face]').count())) problems.push('a running timer stopped when the slide changed');
    // Time is up: the console and the screen say so, and count the time over.
    await hp.evaluate(() => { const h = JSON.parse(localStorage.getItem('201:host')); h.timer = { end: Date.now() - 65000 }; localStorage.setItem('201:host', JSON.stringify(h)); });
    await arrive(hp, null);
    await hp.waitForSelector('[data-go]');
    if (!/Time is up/.test(await face(hp, '.timer-box'))) problems.push('the console does not say time is up');
    await until(async () => /Time is up/.test(await face(sp, '#screen-timer')), 8000, 'the screen does not say time is up');
    if (!/1:0\d over/.test(await face(sp, '#screen-timer'))) problems.push(`the screen does not count the time over: "${await face(sp, '#screen-timer')}"`);
    // Stop: the timer goes from both, and the console offers this slide's own timer.
    await hp.click('[data-timer-stop]');
    await until(async () => /Start the 15 minute timer/.test(await face(hp, '.timer-box')), 3000, 'after a stop, the console does not offer this slide\'s 15 minute timer');
    await until(async () => !(await sp.isVisible('#screen-timer')), 5000, 'the screen still shows a stopped timer');
    // A finished timer goes by itself when the facilitator moves on.
    await hp.click('[data-timer-start]');
    await hp.evaluate(() => { const h = JSON.parse(localStorage.getItem('201:host')); h.timer = { end: Date.now() - 1000 }; localStorage.setItem('201:host', JSON.stringify(h)); });
    await arrive(hp, null);
    await hp.waitForSelector('[data-go]');
    await next(10);
    if (await hp.locator('.timer-box').count()) problems.push('a finished timer stayed after moving on');
    await until(async () => !(await sp.isVisible('#screen-timer')), 5000, 'the screen kept a finished timer after the facilitator moved on');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'after the timer reloads, the console did not count the phones again');
    for (let n = 11; n <= OUT; n++) await next(n);
    await until(async () => new RegExp(`Slide ${OUT} of ${M1}`).test(await phoneStatus()), 5000, `the phone did not reach slide ${OUT}, walking out`);
    await pp.click('.poll .choice >> nth=2');
    const expected9 = [0, 0, 1];
    for (const [i, sim] of sims.entries()) {
      const c = i < 60 ? 2 : 1;
      expected9[c]++;
      sim.conn.send({ t: 'vote', v: sim.v, deck: 'move1', n: OUT, c });
    }
    await until(async () => (await hp.textContent('.compare tfoot td:last-child').catch(() => '')).trim() === String(total), 10000, 'the console did not count the walking out answers');
    const cols = await hp.$$eval('.compare tbody tr', (rows) => rows.map((r) => [...r.querySelectorAll('.result-count')].map((e) => Number(e.textContent.split(',')[0]))));
    if (cols.map((c) => c[0]).join() !== expected.join()) problems.push(`the console's walking in column reads ${cols.map((c) => c[0]).join()}, want ${expected.join()}`);
    if (cols.map((c) => c[1]).join() !== expected9.join()) problems.push(`the console's walking out column reads ${cols.map((c) => c[1]).join()}, want ${expected9.join()}`);
    await hp.click('[data-show]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === OUT && s.m.before?.n === 3 && s.m.before.tally.join() === expected.join())), 10000, 'not every phone got both sets of results');
    await pp.waitForSelector('.compare', { timeout: 5000 });
    if (!/You answered Fairly sure on slide 3, and Sure now/.test(await pp.textContent('.results'))) problems.push('the phone does not show its own two answers');
    await sp.waitForSelector('.compare', { timeout: 5000 });

    // The table map: the names stay on the facilitator's laptop; the relay, the phones and any other screen see numbers only.
    const sp2 = await hostCtx.newPage();   // a screen view opened on the facilitator's own laptop
    watch(sp2, 'screen on the laptop');
    await openScreen(sp2, `#/screen/${code}`);
    await hp.click('summary:has-text("Table map and helpers")');
    await hp.fill('#map-tables', '0');
    await hp.click('#map-form button[type=submit]');
    if (!/from 1 to 16/.test(await hp.textContent('#map-error'))) problems.push('a table count of 0 was not refused');
    await hp.fill('#map-tables', '6');
    await hp.fill('#map-helpers', 'Aisha\nBen\n<b>Cy</b>');
    await hp.click('#map-form button[type=submit]');
    await until(async () => /Table map saved/.test(await hp.textContent('#map-status')), 3000, 'saving the table map gave no message');
    if ((await hp.locator('.map-preview .pod').count()) !== 6) problems.push('the console\'s preview does not show 6 tables');
    if (!/Aisha: tables 1 and 2/.test(await hp.textContent('.map-preview'))) problems.push('the console\'s preview does not share the tables out in order');
    if (await sp.isVisible('#screen-map')) problems.push('the map shows on the screen before the facilitator shows it');
    const mark = Date.now();
    await hp.click('[data-map-show]');
    await until(async () => (await sp2.locator('#screen-map .pod').count()) === 6, 5000, 'the laptop\'s screen view did not show the table map');
    const near = await sp2.textContent('#screen-map');
    if (!/Aisha: tables 1 and 2/.test(near) || !/<b>Cy<\/b>: tables 5 and 6/.test(near)) problems.push(`the laptop's screen view does not name the helpers: ${clip(near)}`);
    if (await sp2.locator('#screen-map b').count()) problems.push('a helper\'s name ran as markup');
    await until(async () => (await sp.locator('#screen-map .pod').count()) === 6, 5000, 'the screen on another device did not show the table map');
    const far = await sp.textContent('#screen-map');
    if (/Aisha|Ben|Cy/.test(far) || !/Helper 1: tables 1 and 2/.test(far)) problems.push(`a screen on another device shows ${clip(far)}`);
    if (await pp.locator('.table-map').count()) problems.push('a phone shows the table map');
    if (await sp.isVisible('#live-slide')) problems.push('the slide still shows behind the table map');
    for (const [pg, who] of [[sp2, 'the laptop\'s screen view'], [sp, 'the screen'], [hp, 'the console']]) problems.push(...(await axeScan(pg)).map((x) => `axe on ${who} with the table map showing: ${x}`));
    await until(() => sims.every((x) => x.states.some((s) => s.at >= mark && s.m.map?.tables === 6)), 10000, 'the map did not reach every phone\'s messages');
    if (sims.some((x) => x.states.some((s) => s.at >= mark && /Aisha|Ben|Cy/.test(JSON.stringify(s.m))))) problems.push('a helper\'s name crossed the relay');
    await hp.click('[data-map-show]');
    await until(async () => !(await sp.isVisible('#screen-map')), 5000, 'hiding the table map left it on the screen');
    if (!(await sp.isVisible('#live-slide'))) problems.push('hiding the table map did not bring the slide back');
    await hp.click('[data-map-clear]');
    await until(async () => /Names cleared/.test(await hp.textContent('#map-status')), 3000, 'clearing the names gave no message');
    if (await hp.evaluate(() => (JSON.parse(localStorage.getItem('201:tablemap')) || {}).helpers?.length)) problems.push('the names were not cleared from the laptop');
    await sp2.close();

    // Copy the results before closing, and copy by hand where the browser will not.
    await hp.click('[data-copy-results]');
    await until(async () => /Copied/.test(await hp.textContent('#copy-status')), 3000, 'copying the results gave no message');
    const copied = await hp.evaluate(() => navigator.clipboard.readText());
    const line = (opt, c) => `${opt}: ${c} (${Math.round((c / total) * 100)}%)`;
    for (const want of [`Room ${code}`, 'Slide 3. Walking in', line('Fairly sure', expected[1]), `Slide ${OUT}. Walking out`, line('Sure', expected9[2]), `${total} answers`]) {
      if (!copied.includes(want)) problems.push(`the copied results lack "${want}"`);
    }
    await hp.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('not allowed')); });
    await hp.click('[data-copy-results]');
    await hp.waitForSelector('#copy-fallback textarea', { timeout: 3000 });
    if ((await hp.inputValue('#copy-fallback textarea')) !== copied) problems.push('the results to copy by hand differ from the copied ones');
    if (!/select the text/.test(await hp.textContent('#copy-status'))) problems.push('a refused copy gave no message');

    // A stranger who reads our code on the public relay adds 60 answers, and never says hello: the console names it,
    // and says what to do (v0.99, audit 98, F92). The console waits five seconds after it connects before it compares,
    // and the reload above was moments ago, so the warning can take up to its ten second refresh.
    const outsider = joinRoom({ code, role: 'phone', url: relay });
    await until(() => outsider.ready, 5000, 'the outsider never connected');
    for (let i = 0; i < 60; i++) outsider.send({ t: 'vote', v: `outsider${String(i).padStart(2, '0')}`, deck: 'move1', n: OUT, c: 0 });
    await until(async () => /someone outside may have our code/.test(await hp.textContent('#host-warn')), 15000, `60 answers from outside raised no warning on the console: "${await hp.textContent('#host-warn')}"`);
    if (!new RegExp(`^${total + 60} answers on this poll, from ${total} phones in the room`).test((await hp.textContent('#host-warn')).trim())) problems.push(`the console's warning reads "${await hp.textContent('#host-warn')}"`);
    outsider.close();

    // The last slide offers the next slides; carrying on keeps the room and its code, and everyone follows.
    if (await hp.locator('[data-next-deck]').count()) problems.push('the next slides are offered before the last slide');
    await next(M1);
    if (!/Carry on with the next slides: What could this do for me\?/.test(await hp.textContent('[data-next-deck="move2"]'))) problems.push('the last slide does not offer the next slides');
    if ((await hp.textContent('[data-next-deck="build"]').catch(() => '')).trim() !== 'Or go to the build time slides') problems.push('the last slide does not offer the build time slides');
    const t1 = Date.now();
    await hp.click('[data-next-deck="move2"]');
    await hp.waitForFunction((want) => document.querySelector('.slide-count')?.textContent.trim() === want, `1 of ${M2}`);
    if ((await hp.textContent('.room-code')).trim() !== code) problems.push('carrying on changed the room code');
    await until(async () => new RegExp(`Slide 1 of ${M2}`).test(await phoneStatus()), 5000, 'the phone did not follow to the next slides');
    await until(async () => new RegExp(`Slide 1 of ${M2}`).test(await screenStatus()), 5000, 'the screen did not follow to the next slides');
    await until(() => sims.every((x) => x.states.some((s) => s.at >= t1 && s.m.deck === 'move2' && s.m.n === 1)), 10000, 'not every phone followed to the next slides');
    await hp.click('[data-copy-results]');
    await until(async () => { const t = await hp.inputValue('#copy-fallback textarea').catch(() => ''); return t.includes('What could this do for me?'); }, 3000, 'the results do not include the next slides');
    if (!(await hp.inputValue('#copy-fallback textarea')).includes(`Slide ${OUT}. Walking out`)) problems.push('after carrying on, the results lost the first slides');

    // Close the room: phones and the screen say so.
    let asked = '';
    hp.once('dialog', (d) => { asked = d.message(); d.accept(); });
    await hp.click('[data-close]');
    await hp.waitForSelector('h1:has-text("Open a live room")');
    if (!/copy them first/.test(asked)) problems.push('closing does not remind the facilitator to copy the results');
    await until(async () => /has ended/.test(await pp.textContent('h1')), 5000, 'the phone did not hear the room close');
    await until(async () => /has ended/.test(await sp.textContent('h1')), 5000, 'the screen did not hear the room close');
    if (await sp.locator('svg.qr').count()) problems.push('the screen still invites people to join a closed room');
    await until(() => sims.every((x) => x.states.some((s) => s.m.end === true)), 5000, 'not every simulated phone heard the room close');

    load = { showLag, moveLag, dropLag, herd };
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  for (const x of sims) { clearInterval(x.beat); x.conn.close(); }
  await hostCtx.close();
  await phoneCtx.close();
  await screenCtx.close();
  if (errs.length) problems.push(...errs);
  if (problems.length) fail('flow     live room', problems); else pass('flow     live room');

  if (load) {
    const line = (label, lag) => `${label} p95 ${pct(lag, 95)}ms, slowest ${Math.max(...lag)}ms`;
    const name = `load     ${SIMS + 1} phones: ${line('results', load.showLag)}; ${line('next slide', load.moveLag)}; ${line('after a drop', load.dropLag)}, with ${load.herd} back in the busiest tenth of a second`;
    const slow = [load.showLag, load.moveLag, load.dropLag].some((lag) => pct(lag, 95) > 2000 || !Number.isFinite(Math.max(...lag)));
    if (slow) fail(name, ['want every phone within 2 seconds at p95']); else pass(name);
  } else fail('load     live room', ['the live flow stopped before the load test']);
}

// ---------- no relay: the console and a phone name the fallback ----------

export async function fallbackFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('201:relay', JSON.stringify('ws://127.0.0.1:9/mqtt'));   // nothing listens here
    localStorage.setItem('201:host', JSON.stringify({ code: 'K7Q2', id: 'hostcheck1', deck: 'move1', n: 1, show: false, votes: {} }));
  });
  const errs = [];
  const wait = async (page, sel, re) => {
    const end = Date.now() + 15000;
    let text = '';
    while (Date.now() < end) { text = (await page.textContent(sel).catch(() => '')) || ''; if (re.test(text)) return text; await new Promise((r) => setTimeout(r, 100)); }
    return text;
  };
  try {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`console page error: ${e.message}`));
    await p.goto(`${base}/201/#/host/K7Q2`, { waitUntil: 'domcontentloaded' });
    const said = await wait(p, '#host-status', /cannot reach/);
    if (!/Go at my own pace/.test(said)) problems.push(`the console says "${said}", want it to name the fallback`);
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errs.push(`phone page error: ${e.message}`));
    await q.goto(`${base}/201/#/live/K7Q2`, { waitUntil: 'domcontentloaded' });
    const told = await wait(q, '#live-status', /cannot reach/);
    if (!/Go at your own pace/.test(told)) problems.push(`the phone says "${told}", want it to name the fallback`);
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  problems.push(...errs);
  if (problems.length) fail('flow     no relay: the fallback is named', problems); else pass('flow     no relay: the fallback is named');
}

// ---------- Check the relay from here (v0.94, audit 93, F90): a working relay answers, a closed one is named ----------
export async function relayCheckFlow() {
  const problems = [];
  const errs = [];
  for (const [kind, url, want] of [['a working relay', null, /^The relay answered in \d+\.\d seconds, so the live room can work on this network\.$/], ['a closed relay', 'ws://127.0.0.1:9/mqtt', /^Nothing came back, so this network may block the relay\./]]) {
    const ctx = await newContext({ viewport: { width: 1280, height: 800 } });
    if (url) await ctx.addInitScript((u) => localStorage.setItem('201:relay', JSON.stringify(u)), url);
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`${kind}: ${e.message}`));
    try {
      await openScreen(p, '#/host');
      const before = await p.evaluate(() => Object.keys(localStorage).sort().join());
      const t0 = Date.now();
      await p.click('[data-relay-check]');
      if (!/^Checking/.test(await p.textContent('#relay-said'))) problems.push(`with ${kind}, the check does not say it is checking`);
      await p.waitForFunction(() => !/^Checking/.test(document.querySelector('#relay-said').textContent), null, { timeout: 12000 });
      const said = (await p.textContent('#relay-said')).trim();
      if (!want.test(said)) problems.push(`with ${kind}, the check says "${said}"`);
      if (url && Date.now() - t0 > 11000) problems.push(`with ${kind}, the check took ${Date.now() - t0} ms; want ten seconds at most`);
      problems.push(...writingProblems(said).map((w) => `with ${kind}: ${w}`));
      if (await p.evaluate(() => Object.keys(localStorage).sort().join()) !== before) problems.push(`with ${kind}, the check kept something on this laptop`);
    } catch (e) {
      problems.push(`with ${kind}, stopped: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  const name = 'flow     check the relay from here: a working relay answers in seconds, a closed one is named, and nothing is kept';
  if (problems.length) fail(name, problems); else pass(name);
}

// Chat 1, as the run sheet plans it (v0.100, audit 98's plan): the opening to its end, then the build time slides,
// straight to build block one, then straight to the learning log. Go to another slide skips what the run sheet skips,
// so a phone never sees build time slides 1 to 3, or 5 to 9.
export async function chat1Flow() {
  const problems = [];
  const errs = [];
  const { joinRoom } = await import(pathToFileURL(join(APP, 'assets/sync.js')).href);
  const sheet = readFileSync(join(APP, 'content/runsheet.md'), 'utf8').replace(/\r/g, '');
  const part = sheet.split(/^## /m).find((s) => /^Chat 1/.test(s)) || '';
  const want = [...part.matchAll(/Build time slide (\d+)\b/g)].map((m) => Number(m[1]));
  if (want.join() !== '4,10') problems.push(`Chat 1 on the run sheet names build time slides ${want.join(', ')}; this check walks 4 and 10`);
  const ctx = await newContext({ viewport: { width: 1280, height: 800 } });
  const hp = await ctx.newPage();
  hp.on('pageerror', (e) => errs.push(e.message));
  const heard = [];
  let phone = null;
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await test()) return true; await new Promise((r) => setTimeout(r, 50)); }
    problems.push(`timed out: ${what}`);
    return false;
  };
  const h1 = () => hp.evaluate(() => ({ text: document.querySelector('main h1')?.textContent.trim(), focus: document.activeElement?.tagName }));
  const jump = async (n) => {
    await hp.click('details.slide-jump > summary');
    await hp.click(`[data-goto="${n}"]`);
    await hp.waitForFunction((k) => document.querySelector('.slide-count')?.textContent.trim().startsWith(`${k} of`), n, { timeout: 5000 });
  };
  try {
    await openScreen(hp, `?group=chats&on=${DATES.chats[0]}#/host`);
    await hp.check('#host-form input[name=deck][value=opening]');
    await hp.click('#host-form button[type=submit]');
    await hp.waitForSelector('[data-go]');
    const code = (await hp.textContent('.room-code')).trim();
    phone = joinRoom({ code, role: 'phone', url: relay, onMessage: (m) => heard.push(m), onStatus(st) { if (st === 'open') phone.send({ t: 'hi', v: 'chatonephone' }); } });
    await until(async () => /1 phone in the room/.test(await hp.textContent('#host-status')), 5000, 'the console did not count the phone');

    // The opening, to its last slide in one jump; the console then offers the build time slides.
    const total = Number((await hp.textContent('.slide-count')).match(/of (\d+)/)[1]);
    await jump(total);
    if ((await h1()).focus !== 'H1') problems.push('after a jump, the focus is not on the slide\'s heading');
    await hp.click('[data-next-deck="build"]');
    await hp.waitForFunction(() => document.querySelector('.slide-count')?.textContent.trim().startsWith('1 of'), null, { timeout: 5000 });

    // Build block one, straight from slide 1, as the run sheet says.
    await jump(4);
    const four = await h1();
    if (!/^Build block one/.test(four.text)) problems.push(`build time slide 4 is "${four.text}"; Chat 1's run sheet means build block one`);
    if (!(await hp.locator('[data-goto="4"][aria-current="step"]').count())) problems.push('the list does not mark slide 4 as the one showing');
    await until(() => heard.some((m) => m.deck === 'build' && m.n === 4), 5000, 'the phone did not follow to build time slide 4');
    // Its timer, set to the minutes the run sheet gives (v0.102), not the slide's 45.
    const mins = Number((part.match(/Build time slide 4, with its timer set to (\d+) minutes/) || [])[1]);
    if (!mins) problems.push('Chat 1 on the run sheet does not say how many minutes build time slide 4 runs');
    else {
      await hp.fill('#timer-mins', String(mins));
      if ((await hp.textContent('[data-timer-start]')).trim() !== `Start the ${mins} minute timer`) problems.push(`after setting ${mins} minutes, the button reads "${(await hp.textContent('[data-timer-start]')).trim()}"`);
      await hp.click('[data-timer-start]');
      await until(() => heard.some((m) => m.deck === 'build' && m.n === 4 && m.timer && m.timer.left > (mins - 0.5) * 60000 && m.timer.left <= mins * 60000), 5000, `the phone did not hear a ${mins} minute timer`);
    }

    // Then the learning log and close.
    await jump(10);
    const ten = await h1();
    const last = await hp.textContent('.slide-count');
    if (!/^10 of 10$/.test(last.trim())) problems.push(`build time slide 10 is "${last.trim()}"; Chat 1 closes on the last one`);
    if (!/learning log/i.test(await hp.textContent('.host-slide'))) problems.push(`build time slide 10, "${ten.text}", does not ask for a learning log`);
    await until(() => heard.some((m) => m.deck === 'build' && m.n === 10), 5000, 'the phone did not follow to build time slide 10');
    const flashed = [...new Set(heard.filter((m) => m.deck === 'build' && m.n !== 1 && m.n !== 4 && m.n !== 10).map((m) => m.n))];
    if (flashed.length) problems.push(`the phone was sent build time slides ${flashed.join(', ')}, which Chat 1 skips`);
    await hp.evaluate(() => { window.confirm = () => true; });
    await hp.click('[data-close]');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  phone?.close();
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     Chat 1 on the console', problems);
  else pass('flow     Chat 1 on the console: the opening, then build time slides 4 and 10, with nothing between on the phones');
}

// ---------- the console: what to say next, at a glance (v0.129, audit 128, F115) ----------

// Every slide of every deck, on a phone and a laptop. The notes sat below the first screen on every slide on a phone,
// under a join box half a screen tall, and Next left the view where it was. Now the notes come under the slide's title,
// the join box folds after each deck's first slide, and Next brings the new slide's title to the top. Under the notes,
// a line names the next slide, as PowerPoint's Presenter View shows it (v0.130, F117).
export async function consoleFlow() {
  const problems = [];
  const errs = [];
  let slides = 0;
  let polls = 0;
  let asks = 0;
  let tabbed = 0;
  // Which slides of each deck have a Before line, read from the files.
  const befores = {};
  let beforesSeen = 0;
  for (const f of readdirSync(join(APP, 'content/sessions')).filter((x) => x.endsWith('.md') && x !== 'index.md')) {
    const chunks = readFileSync(join(APP, 'content/sessions', f), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
    befores[f.replace(/\.md$/, '')] = new Set(chunks.map((c, i) => (/^Before: /m.test(c) ? i + 1 : 0)).filter(Boolean));
  }
  const allBefores = Object.values(befores).reduce((n, x) => n + x.size, 0);
  for (const [label, width, height] of [['phone', 390, 844], ['laptop', 1280, 800]]) {
    const pick = await newContext({ viewport: { width, height } });
    const first = await pick.newPage();
    await openScreen(first, '#/host');
    const decks = await first.$$eval('#host-form input[name=deck]', (l) => l.map((x) => x.value));
    await pick.close();
    if (decks.length < 8) problems.push(`the console offers ${decks.length} decks; want every deck`);
    for (const deck of decks) {
      const ctx = await newContext({ viewport: { width, height } });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(`${label} ${deck}: ${e.message}`));
      try {
        await openScreen(p, '#/host');
        await p.check(`#host-form input[name=deck][value=${deck}]`);
        await p.click('#host-form button[type=submit]');
        await p.waitForSelector('[data-go]');
        // The deck's titles, from Go to another slide, for the line that names the next one (v0.130, F117).
        const titles = await p.$$eval('.jump-list button', (bs) => bs.map((b) => b.textContent.trim().replace(/^\d+\. /, '').replace(/ \(showing now\)$/, '')));
        for (;;) {
          const r = await p.evaluate(() => {
            const at = (el) => (el ? el.getBoundingClientRect() : null);
            const notes = at(document.querySelector('.host-slide .notes h2'));
            const title = at(document.querySelector('.host-slide h1'));
            const fold = document.querySelector('details.join-fold');
            return {
              count: document.querySelector('.slide-count').textContent.trim(),
              notes: notes && { top: notes.top + scrollY, bottom: notes.bottom + scrollY, seen: notes.top >= -2 && notes.bottom <= innerHeight + 2 },
              title: !!title && title.top >= -2 && title.bottom <= innerHeight + 2,
              folded: !!fold && !fold.open,
              full: !!document.querySelector('.join-box:not(details .join-box)'),
              order: [...document.querySelectorAll('.host-slide > h1, .host-slide > .notes, .host-slide > .timer-box, .host-slide > .slide-body')].map((e) => e.tagName === 'H1' ? 'title' : e.classList[e.classList.length - 1].replace('slide-body', 'body').replace('timer-box', 'timer').replace('running', 'timer')).join(' '),
              last: document.querySelector('[data-go="1"]').disabled,
              next: document.querySelector('.host-slide .next-up')?.textContent.trim() ?? null,
              before: [...document.querySelectorAll('.host-slide .notes details.before-fold')].map((d) => ({ open: d.open, says: d.querySelector('summary')?.textContent.trim(), chars: d.querySelector('.prose')?.textContent.trim().length || 0 })),
              y: scrollY,
              // On a poll, Show results sits in the bar at the foot, beside the count (v0.132).
              poll: (() => {
                const show = document.querySelector('[data-show]');
                if (!show) return null;
                const b = show.getBoundingClientRect();
                return { inBar: !!show.closest('.host-bar'), seen: b.top >= 0 && b.bottom <= innerHeight + 1, count: document.querySelector('.host-bar [data-answers]')?.textContent.trim() };
              })(),
              polled: !!document.querySelector('#host-results'),
              // On an Ask first slide, Show the answer comes straight under the answer, ahead of the why.
              ask: [...(document.querySelector('.ask-host')?.children || [])].map((e) => (e.querySelector('[data-reveal]') ? 'button' : e.tagName === 'H2' ? 'heading' : e.className || e.tagName.toLowerCase())).join(' '),
            };
          });
          slides++;
          const where = `${label}, ${deck} slide ${r.count}`;
          const firstSlide = r.count.startsWith('1 of');
          const at = Number(r.count.split(' ')[0]);
          // A Before line folds under the notes, shut, so the cues come first (v0.131, F116).
          const wantBefore = befores[deck]?.has(at) ? 1 : 0;
          if (r.before.length !== wantBefore || r.before.some((b) => b.open || b.says !== 'Before you present' || !b.chars)) problems.push(`${where}: shows ${r.before.length} Before folds ${JSON.stringify(r.before)}; want ${wantBefore}, shut, under Your notes`);
          if (label === 'phone') beforesSeen += r.before.length;
          if (r.polled !== !!r.poll) problems.push(`${where}: ${r.polled ? 'shows results with no Show results button' : 'offers Show results with no results'}`);
          if (r.poll) {
            polls++;
            if (!r.poll.inBar || !r.poll.seen || r.poll.count !== '0 answers') problems.push(`${where}: Show results is ${r.poll.inBar ? '' : 'not '}in the bar and ${r.poll.seen ? 'in view' : 'out of view'}, beside "${r.poll.count}"; want it in view in the bar, beside "0 answers"`);
          }
          if (r.ask) {
            asks++;
            if (!/^heading ask-right button( prose)?$/.test(r.ask)) problems.push(`${where}: the answer card reads "${r.ask}"; want Show the answer straight under the answer`);
            // The bar is taller on a poll, so on a phone, Tab through the slide: nothing it reaches may sit under the bar.
            if (label === 'phone') {
              await p.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
              for (let t = 0; t < 40; t++) {
                await p.keyboard.press('Tab');
                tabbed++;
                const k = await p.evaluate(() => {
                  const el = document.activeElement;
                  const bar = document.querySelector('.host-bar');
                  if (!el || el === document.body || !bar || bar.contains(el)) return { done: true };
                  const a = el.getBoundingClientRect();
                  const b = bar.getBoundingClientRect();
                  return { covered: Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)), what: (el.textContent || el.tagName).trim().slice(0, 40) };
                });
                if (k.done) break;
                if (k.covered > 0.5) problems.push(`${where}: "${k.what}" has ${Math.round(k.covered)}px under the bar once Tab reaches it`);
              }
            }
          }
          const wantNext = r.last ? null : `Next slide: ${titles[at]}`;
          if (r.next !== wantNext) problems.push(`${where}: ${wantNext ? `says "${r.next}", want "${wantNext}"` : `names a next slide, "${r.next}", on the last slide`}`);
          if (firstSlide && (!r.full || r.folded)) problems.push(`${where}: the first slide does not show in full how leaders join`);
          if (!firstSlide && (!r.folded || r.full)) problems.push(`${where}: how leaders join is not folded to one line`);
          if (r.notes) {
            if (!/^title notes/.test(r.order)) problems.push(`${where}: the console reads "${r.order}"; want the notes straight under the title`);
            if (firstSlide ? r.notes.top >= height : r.notes.bottom > height) problems.push(`${where}: Your notes start ${Math.round(r.notes.top)}px down, below the first screen`);
            const out = [r.title ? '' : 'the title', r.notes.seen ? '' : 'Your notes'].filter(Boolean);
            if (!firstSlide && out.length) problems.push(`${where}: after Next, ${out.join(' and ')} ${out.length > 1 ? 'are' : 'is'} out of view (the view is ${Math.round(r.y)}px down)`);
          }
          if (r.last) break;
          // Read to the foot of the page, as a facilitator might, then tap Next.
          await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
          await p.click('[data-go="1"]');
          await p.waitForFunction((b) => document.querySelector('.slide-count')?.textContent.trim() !== b, r.count);
          // Focus stays on Next for the next tap; on the last slide, where Next is off, it goes to the title.
          await p.waitForFunction(() => document.activeElement?.matches('[data-go="1"]:not(:disabled), [data-go="1"]:disabled ~ *, h1'));
          if (!(await p.evaluate(() => { const nx = document.querySelector('[data-go="1"]'); return document.activeElement === (nx.disabled ? document.querySelector('.host-slide h1') : nx); }))) problems.push(`${label}, ${deck} slide ${r.count}: after Next, focus is not on Next, or on the title of the last slide`);
        }
      } catch (e) {
        problems.push(`${label}, ${deck}: ${e.message.split('\n')[0]}`);
      }
      await ctx.close();
    }
  }
  if (!polls || !asks || !tabbed) problems.push(`the console met ${polls} polls and ${asks} Ask first slides, and Tab went ${tabbed} times; want some of each`);
  if (beforesSeen !== allBefores) problems.push(`on a phone the console folded ${beforesSeen} Before lines; the decks hold ${allBefores}`);
  problems.push(...errs);
  const name = 'flow     the console shows the notes at a glance, names the next slide, and keeps Show results in reach';
  if (problems.length) fail(name, problems.length > 12 ? [...problems.slice(0, 12), `and ${problems.length - 12} more`] : problems);
  else pass(`${name}: ${slides} slides, ${polls} of them polls, on a phone and a laptop`);
}
