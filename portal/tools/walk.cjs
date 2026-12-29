// Uses the app in a browser as staff would. Run: node portal/tools/walk.cjs [folder for pictures]   Needs Playwright.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.csv': 'text/csv' }, pics = process.argv[2];
let bad = 0; const ok = (name, c, more = '') => { if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}${c ? '' : ' ' + JSON.stringify(more)}`); };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(b); }); });
const csv = n => { const [h, ...rows] = fs.readFileSync(path.join(__dirname, '../data/sample', n + '.csv'), 'utf8').trim().split('\n').map(l => l.split(',')); return rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };

(async () => {
  await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/portal/`, b = await chromium.launch(), errs = [];
  const staff = csv('staff'), classes = csv('classes'), students = csv('students'), names = new Map(csv('student_names').map(n => [n.student_id, n.name])), moves = csv('movements'), day = '2027-01-12';
  const text = async (p, q = 'main') => (await p.innerText(q)).replace(/\s+/g, ' ');
  const open = async (size, who, at = [day, '10:05'], hash = '#/') => {
    const c = await b.newContext({ viewport: size }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => r.url().startsWith(U) || errs.push('outside: ' + r.url()));
    await p.addInitScript(([w, a]) => { if (sessionStorage.length) return; if (w) sessionStorage.setItem('portal.me', JSON.stringify(w)); sessionStorage.setItem('portal.clock', JSON.stringify(a)); }, [who, at]);
    await p.goto(U + hash); await p.waitForSelector('main h1'); return p;
  };
  const pic = (p, n) => pics && p.screenshot({ path: path.join(pics, n + '.png'), fullPage: true }), PC = { width: 1366, height: 768 }, PHONE = { width: 390, height: 844 };

  // a form teacher
  let p = await open(PC); await pic(p, 'today');
  ok('Today shows now, next, my lessons, my class and dates', /Now, until/.test(await text(p)) && /Next, at/.test(await text(p)) && /My lessons/.test(await text(p)) && /My form class/.test(await text(p)) && /Dates, next two weeks/.test(await text(p)));
  ok('The lesson going on now is marked in the list', await p.locator('.day [aria-current=time]').count() === 1);
  await p.click('.days button:nth-child(3)'); ok('Another day opens in place, and only one is chosen', await p.locator('.days [aria-pressed=true]').count() === 1 && await p.getAttribute('.days button:nth-child(3)', 'aria-pressed') === 'true' && await p.locator('.day [aria-current=time]').count() === 0);
  const links = await p.$$eval('.mods a', a => a.map(x => x.href)); for (const l of links) { const r = await p.request.get(l); ok('Module opens: ' + new URL(l).pathname, r.ok(), r.status()); }

  // search
  const s = students.find(x => x.class_id === '2A1' && x.index_no === '5'), n = names.get(s.student_id);
  await p.click('#q'); await p.keyboard.type(n.split(' ').reverse().join(' ').toLowerCase()); ok('A name in any order finds the student while typing', (await text(p, '.people')).includes(n)); await pic(p, 'search');
  await p.fill('#q', '2a1 5'); ok('Class and index finds one student', await p.locator('.people a').count() === 1); await p.press('#q', 'Enter'); await p.waitForSelector('.facts');
  ok('Enter opens the student', (await p.innerText('h1')) === n && /index 5/.test(await text(p))); await pic(p, 'student'); ok('Levels are G3, G2 and G1 only', (await p.$$eval('.facts dd', d => d.map(x => x.textContent))).every(x => /^(G[123])?$/.test(x)));
  await p.goBack(); await p.waitForSelector('.people'); ok('Back returns to the search', await p.inputValue('#q') === '2a1 5', await p.inputValue('#q'));
  await p.fill('#q', 'Sec 2 A1'); await p.press('#q', 'Enter'); await p.waitForFunction(() => document.querySelector('h1').textContent === '2A1'); ok('A class shows where each of its students is', await p.locator('.people a').count() === 10);
  const t = staff.find(x => x.type === 'teacher'); await p.fill('#q', t.name.split(' ')[1]); ok('A teacher is found by name', (await text(p)).includes(t.name));
  await p.fill('#q', 'zzzzqq'); ok('No match says what to try', /Try part of a name/.test(await text(p))); await p.fill('#q', ''); ok('Clearing the box goes back to Today', /My lessons/.test(await text(p)));
  await p.fill('#q', '<img src=x onerror=alert(1)>'); ok('Typed text is never run as code', await p.locator('main img').count() === 0);

  // who may read what
  const m = moves.find(x => x.type === 'LateArrival' && x.date === day), c = classes.find(x => x.class_id === m.class_id), fts = new Set(classes.flatMap(x => [x.ft1_id, x.ft2_id])), other = staff.find(x => x.type === 'teacher' && !fts.has(x.staff_id)), office = staff.find(x => x.type === 'office'), leader = staff.find(x => x.type === 'leader'), at = [day, '10:05'], page = '#/student/' + m.student_id;
  p = await open(PC, c.ft1_id, at, page); ok('The form teacher sees the late record', /Late this term: \d/.test(await text(p)));
  p = await open(PC, other.staff_id, at, page); ok('Another teacher does not', !/Late this term/.test(await text(p)) && /open to the form teachers/.test(await text(p)));
  p = await open(PC, other.staff_id, at, '#/class/' + m.class_id); ok('Nor on the class page', !/Late or leaving/.test(await text(p)));
  p = await open(PC, office.staff_id); const late = moves.filter(x => x.type === 'LateArrival' && x.date === day).length; ok('The office sees everyone who came late', (await text(p)).includes(`Late today: ${late}`)); await pic(p, 'office');
  p = await open(PC, leader.staff_id); ok('A leader sees the same', (await text(p)).includes(`Late today: ${late}`));

  // left early, days off, no group list
  const out = moves.find(x => x.type === 'EarlyLeave' && x.date === day); p = await open(PC, other.staff_id, [day, '14:00'], '#/student/' + out.student_id); ok('A student who left shows as left', /Left school at/.test(await text(p, '.now')));
  p = await open(PC, '', [day, '10:05'], '#/class/3B4'); ok('A class with no group list says it is unsure', /group list is not loaded/.test(await text(p)) && /one of \d+ groups/.test(await text(p)));
  p = await open(PC, '', ['2027-02-08', '10:05']); ok('A holiday shows no school', /No school Chinese New Year/.test(await text(p)));
  p = await open(PC, '', ['2027-02-11', '10:05']); ok('A swap day says the lessons may be wrong', /these lessons may be wrong/.test(await text(p)));
  await p.click('.strip summary'); await p.selectOption('[data-set=me]', office.staff_id); ok('The strip changes who is using it', /Leaving early today/.test(await text(p))); await p.fill('[data-set=t]', '07:00'); await p.press('[data-set=t]', 'Tab'); ok('and the time', /7.00am/.test(await text(p, '.strip summary')));
  await p.click('[data-real]'); ok('and can follow the real time', /real time/.test(await text(p, '.strip summary')));

  // sizes, keyboard and touch
  for (const [w, size] of [['phone', PHONE], ['tablet', { width: 820, height: 1180 }]]) for (const [k, h] of [['today', '#/'], ['student', page], ['class', '#/class/2A1'], ['search', '#/find/ra']]) {
    p = await open(size, k === 'today' ? office.staff_id : '', at, h); await pic(p, `${w}-${k}`); const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, small: [...document.querySelectorAll('button,input,.people a,.mods a')].filter(x => x.offsetParent && x.getBoundingClientRect().height < 40).length }));
    ok(`${w}, ${k}: nothing runs off the side and nothing is too small to tap`, r.wide <= 0 && !r.small, r);
  }
  p = await open(PC); await p.keyboard.press('Tab'); ok('The first Tab offers to skip to the content', (await p.evaluate(() => document.activeElement.className)) === 'skip');
  ok('No errors, and nothing asked of any other site', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(bad ? `${bad} FAILED` : 'All walks PASS'); process.exit(bad ? 1 : 0);
})();
