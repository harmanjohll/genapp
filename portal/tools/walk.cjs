// Uses the app in a browser as staff would. Run: node portal/tools/walk.cjs [folder for pictures]   Needs Playwright.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.csv': 'text/csv' }, pics = process.argv[2];
// Another app that keeps its own router and its own styles, as CoCher does
const INSIDE = `<!doctype html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="app.css"><style>:root{--ink:red;--soft:red}.now,.facts,.on{outline:9px solid red}h1{color:red}</style><nav><a id="other" href="#/lessons">Lessons</a><a id="adm" href="#/admin">Admin</a></nav><h1 id="mine">Host</h1><div id="view"></div>
<script type="module">import { mount } from './app.js'; import { trial } from './config.js'; let stop; window.count = 0;
const go = () => { stop?.(); stop = null; view.innerHTML = ''; count++; if (location.hash.startsWith('#/admin')) { const b = document.createElement('div'); view.append(b); stop = mount(b, { ...trial, base: '#/admin', routed: true, home: '/portal/', test: false, user: new URLSearchParams(location.search).get('as') }); } else view.textContent = 'Lessons'; };
addEventListener('hashchange', go); go();</script>`;
let bad = 0; const ok = (name, c, more = '') => { if (!c) bad++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}${c ? '' : ' ' + JSON.stringify(more)}`); };
const srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html'; if (q.url.startsWith('/portal/inside.html')) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(INSIDE); } fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'text/plain' }); r.end(b); }); });
const csv = n => { const [h, ...rows] = fs.readFileSync(path.join(__dirname, '../data/sample', n + '.csv'), 'utf8').trim().split('\n').map(l => [...l.matchAll(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)].map(m => m[1] ?? m[2])); return rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]]))); };

(async () => {
  await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/portal/`, b = await chromium.launch(), errs = [];
  const staff = csv('staff'), classes = csv('classes'), students = csv('students'), names = new Map(csv('student_names').map(n => [n.student_id, n.name])), moves = csv('movements'), day = '2027-01-12';
  const text = async (p, q = '.main') => (await p.innerText(q)).replace(/\s+/g, ' ');
  const open = async (size, who, at = [day, '10:05'], hash = '#/today') => {
    const c = await b.newContext({ viewport: size }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('request', r => r.url().startsWith(U) || errs.push('outside: ' + r.url()));
    await p.addInitScript(([w, a]) => { if (sessionStorage.length) return; if (w) sessionStorage.setItem('portal.me', JSON.stringify(w)); sessionStorage.setItem('portal.clock', JSON.stringify(a)); }, [who, at]);
    await p.goto(U + hash); await p.waitForSelector('main h1'); return p;
  };
  const pic = (p, n) => pics && p.screenshot({ path: path.join(pics, n + '.png'), fullPage: true }), PC = { width: 1366, height: 768 }, PHONE = { width: 390, height: 844 };

  const m = moves.find(x => x.type === 'LateArrival' && x.date === day), c = classes.find(x => x.class_id === m.class_id), fts = new Set(classes.flatMap(x => [x.ft1_id, x.ft2_id])), other = staff.find(x => x.type === 'teacher' && !fts.has(x.staff_id)), office = staff.find(x => x.type === 'office'), leader = staff.find(x => x.type === 'leader'), at = [day, '10:05'], page = '#/student/' + m.student_id;

  // The parts do not depend on each other, so they run together
  await Promise.all([
  // a form teacher
  async () => { let p;
  p = await open(PC); await pic(p, 'today');
  ok('Today shows now, next, my lessons, my class and dates', /Now, until/.test(await text(p)) && /Next, at/.test(await text(p)) && /My lessons/.test(await text(p)) && /My form class/.test(await text(p)) && /Dates, next two weeks/.test(await text(p)));
  ok('The lesson going on now is marked in the list', await p.locator('.day [aria-current=time]').count() === 1);
  await p.click('.days button:nth-child(3)'); ok('Another day opens in place, and only one is chosen', await p.locator('.days [aria-pressed=true]').count() === 1 && await p.getAttribute('.days button:nth-child(3)', 'aria-pressed') === 'true' && await p.locator('.day [aria-current=time]').count() === 0);
  },
  // the front page and its tiles
  async () => { let p; const usual = 8, tile = n => p.locator('.tiles li:not(.big) a', { hasText: n });
  p = await open(PC, '', at, '#/'); await pic(p, 'home'); const h = await text(p); ok('Home greets, shows now, and has the usual tiles', /Good morning, M/.test(h) && /Now, until/.test(await text(p, '.big')) && /lessons? today/.test(await text(p, '.big')) && await p.locator('.tiles li:not(.big)').count() === usual, h);
  ok('Tiles that are not usual wait in Settings', await tile('Org Chart').count() === 0 && await tile('Paths').count() === 0);
  await p.click('.gear'); await p.waitForSelector('.switches'); const sw = n => p.locator('.switches label', { hasText: n }).locator('input'); await sw('Org Chart').click(); await sw('Paths').click(); await sw('Beatty for Parents').click(); await sw('Bus Booking').click(); await pic(p, 'settings'); ok('A switch keeps the cursor on it', await p.evaluate(() => document.activeElement.dataset.tile) === 'link.bus');
  await p.click('.up a'); await p.waitForSelector('.tiles'); ok('Adding and removing tiles changes the home page', await tile('Org Chart').count() === 1 && await tile('Paths').count() === 1 && await tile('Bus Booking').count() === 0 && await p.locator('.tiles li:not(.big)').count() === usual + 2); await p.reload(); await p.waitForSelector('.tiles'); ok('and the choice is kept', await tile('Org Chart').count() === 1); await pic(p, 'home-more');
  const all = await p.$$eval('.tiles a', a => a.map(x => ({ url: x.href, raw: x.getAttribute('href'), out: x.classList.contains('outside'), tab: x.target, rel: x.rel }))), out = all.filter(x => x.out), given = csv('links').map(l => l.url);
  ok('Outside tiles open in a new tab, over https, with exactly the listed address and nothing added', out.length === 3 && out.every(x => /^https:/.test(x.raw) && x.tab === '_blank' && x.rel === 'noopener noreferrer' && fs.readFileSync(path.join(__dirname, '../data/sample/links.csv'), 'utf8').includes(',' + x.raw + ',')), out);
  ok('Parents and students are looked out to, never inside', ['Beatty for Parents', 'Paths'].every(n => csv('links').some(l => l.title === n && l.kind === 'public' && l.url.startsWith('https://harmanjohll.github.io/'))), given);
  for (const x of all.filter(x => !x.out && !x.raw.startsWith('#'))) { const q = await p.request.get(x.url); ok('Inside tile opens: ' + new URL(x.url).pathname, q.ok(), q.status()); }
  await p.goto(U + '#/settings'); await p.click('[data-usual]'); ok('One tap brings the usual tiles back', await p.locator('.switches input:checked').count() === usual && await p.locator('[data-usual]').count() === 0);
  await p.goto(U + '#/'); await tile('Find a Student').click(); await p.waitForSelector('.classes'); ok('Find a Student lists every class', await p.locator('.classes a').count() === classes.length); await p.locator('.classes a', { hasText: '2A1' }).click(); await p.waitForFunction(() => document.querySelector('h1').textContent === '2A1'); ok('and the way back leads up a step', /Home Find a Student/.test(await text(p, '.up')));
  await p.goto(U + '#/dates'); await p.waitForSelector('[data-go]'); const jan = await p.locator('.list>li').count(); await p.selectOption('[data-go]', '2027-02'); ok('Calendar shows a month at a time', jan > 3 && /Chinese New Year/.test(await text(p)) && p.url().endsWith('2027-02')); await pic(p, 'calendar');
  p = await open(PC, office.staff_id, at, '#/'); ok('For the office, Home leads with who is late', /\d late today/.test(await text(p, '.big'))); p = await open(PC, '', ['2027-02-08', '10:05'], '#/'); ok('On a holiday, Home says so', /No school Chinese New Year/.test(await text(p, '.big')));
  },
  // search
  async () => { let p;
  p = await open(PC);
  const s = students.find(x => x.class_id === '2A1' && x.index_no === '5'), n = names.get(s.student_id);
  await p.click('#aos-q'); await p.keyboard.type(n.split(' ').reverse().join(' ').toLowerCase()); ok('A name in any order finds the student while typing', (await text(p, '.people')).includes(n)); await pic(p, 'search');
  await p.fill('#aos-q', '2a1 5'); ok('Class and index finds one student', await p.locator('.people a').count() === 1); await p.press('#aos-q', 'Enter'); await p.waitForSelector('.takes');
  ok('Enter opens the student', (await p.innerText('h1')) === n && /index 5/.test(await text(p))); await pic(p, 'student'); ok('Levels are G3, G2 and G1 only', (await p.$$eval('.takes dd', d => d.map(x => x.textContent))).every(x => /^(G[123])?$/.test(x)));
  await p.goBack(); await p.waitForSelector('.people'); ok('Back returns to the search', await p.inputValue('#aos-q') === '2a1 5', await p.inputValue('#aos-q'));
  await p.fill('#aos-q', 'Sec 2 A1'); await p.press('#aos-q', 'Enter'); await p.waitForFunction(() => document.querySelector('h1').textContent === '2A1'); ok('A class shows where each of its students is', await p.locator('.people a').count() === 10);
  const t = staff.find(x => x.type === 'teacher'); await p.fill('#aos-q', t.name.split(' ')[1]); ok('A teacher is found by name', (await text(p)).includes(t.name));
  await p.fill('#aos-q', 'zzzzqq'); ok('No match says what to try', /Try part of a name/.test(await text(p))); await p.fill('#aos-q', ''); ok('Clearing the box goes back to Home', await p.locator('.tiles').count() === 1);
  await p.fill('#aos-q', '<img src=x onerror=alert(1)>'); ok('Typed text is never run as code', await p.locator('.main img').count() === 0);
  },
  // who may read what
  async () => { let p;
  p = await open(PC, c.ft1_id, at, page); ok('The form teacher sees the late record', /Late this term: \d/.test(await text(p)));
  p = await open(PC, other.staff_id, at, page); ok('Another teacher does not', !/Late this term/.test(await text(p)) && /open to the form teachers/.test(await text(p)));
  p = await open(PC, other.staff_id, at, '#/class/' + m.class_id); ok('Nor on the class page', !/Late or leaving/.test(await text(p)));
  p = await open(PC, office.staff_id); const late = moves.filter(x => x.type === 'LateArrival' && x.date === day).length; ok('The office sees everyone who came late', (await text(p)).includes(`Late today: ${late}`)); await pic(p, 'office');
  p = await open(PC, leader.staff_id); ok('A leader sees the same', (await text(p)).includes(`Late today: ${late}`));
  },
  // left early, days off, no group list
  async () => { let p;
  const out = moves.find(x => x.type === 'EarlyLeave' && x.date === day); p = await open(PC, other.staff_id, [day, '14:00'], '#/student/' + out.student_id); ok('A student who left shows as left', /Left school at/.test(await text(p, '.here')));
  p = await open(PC, '', [day, '10:05'], '#/class/3B4'); ok('A class with no group list says it is unsure', /group list is not loaded/.test(await text(p)) && /one of \d+ groups/.test(await text(p)));
  p = await open(PC, '', ['2027-02-08', '10:05']); ok('A holiday shows no school', /No school Chinese New Year/.test(await text(p)));
  p = await open(PC, '', ['2027-02-11', '10:05']); ok('A swap day says the lessons may be wrong', /these lessons may be wrong/.test(await text(p)));
  await p.click('.strip summary'); await p.selectOption('[data-set=me]', office.staff_id); ok('The strip changes who is using it', /Leaving early today/.test(await text(p))); await p.fill('[data-set=t]', '07:00'); await p.press('[data-set=t]', 'Tab'); ok('and the time', /7.00am/.test(await text(p, '.strip summary')));
  await p.click('[data-real]'); ok('and can follow the real time', /real time/.test(await text(p, '.strip summary')));
  },
  // the tools that came from CoCher
  async () => { let p;
  p = await open(PC, '', [day, '10:05'], '#/teachers/Mathematics'); await pic(p, 'teachers'); const maths = staff.filter(x => x.department === 'Mathematics').length; ok('Find a Teacher lists a whole department, free first', await p.locator('.stack tbody tr').count() === maths && /Free\./.test(await text(p, '.stack tbody tr:first-child')));
  await p.fill('[data-on]', '2027-01-15'); ok('Another date shows that day only', /Free on Fri 15 Jan/.test(await text(p)) && !/Now,/.test(await text(p, '.stack thead'))); await p.selectOption('[data-go]', 'Science'); ok('Another department keeps the date', /Free on Fri 15 Jan/.test(await text(p)) && p.url().includes('Science'));
  await p.fill('[data-on]', '2027-02-08'); ok('A holiday says so in place of free times', /No school on Mon 8 Feb/.test(await text(p)) && await p.locator('.stack').count() === 0);
  await p.fill('#aos-q', 'maths'); ok('Search finds a department', (await text(p, '.people')).includes('Mathematics'));
  p = await open(PC, '', [day, '10:05'], '#/free'); await p.fill('[data-filter]', 'science'); ok('Typing in the list keeps the cursor there', await p.evaluate(() => document.activeElement.hasAttribute('data-filter')) && await p.locator('.pick input').count() > 5); await p.locator('.pick input').nth(1).check(); await p.locator('.pick input').nth(2).check(); ok('Two colleagues chosen, five days shown', await p.locator('.chosen li').count() === 2 && await p.locator('.cols>div:nth-child(2) .list>li').count() === 5); await pic(p, 'free');
  await p.reload(); await p.waitForSelector('.chosen'); ok('The address keeps the choice', await p.locator('.chosen li').count() === 2); await p.locator('.chosen button').first().click(); ok('One tap removes one', await p.locator('.chosen li').count() === 1);
  p = await open(PC, '', [day, '10:05'], '#/events'); await p.click('.people a'); await p.waitForSelector('.takes'); const ev = await text(p); await pic(p, 'event'); ok('An event shows tasks, relief needed, lessons missed and who goes', /Lessons that need relief: [1-9]/.test(ev) && /Lessons these students miss: [1-9]/.test(ev) && /Students going: 20/.test(ev) && /Risk assessment/.test(ev));
  const mails = decodeURIComponent(await p.getAttribute('.btn', 'href')); await p.locator('.main section:nth-of-type(2) [data-all]').click(); ok('A long list opens in full', await p.locator('.main section:nth-of-type(2) tbody tr').count() === +ev.match(/miss: (\d+)/)[1]); ok('Its email goes to each teacher once, as bcc', /^mailto:\?bcc=/.test(mails) && new Set(mails.match(/[\w.]+@example\.org/g)).size === mails.match(/@example\.org/g).length);
  const goer = csv('activity_students')[0].student_id, going = csv('activity_staff')[0].staff_id; p = await open(PC, '', ['2027-01-14', '10:00'], '#/student/' + goer); ok('A student on an approved event shows as out', /Out of school/.test(await text(p, '.here'))); p = await open(PC, '', ['2027-01-14', '10:00'], '#/staff/' + going); ok('So does the teacher', /Out of school/.test(await text(p, '.here')));
  p = await open(PC, '', [day, '10:05'], '#/org'); await p.click('[data-all]'); await pic(p, 'org'); ok('The Org Chart holds every person once', await p.locator('.tree a').count() + await p.locator('.main section:nth-of-type(2) a').count() === staff.length, await p.locator('.tree a').count());
  },
  // inside another app, as in CoCher
  async () => { let p;
  { const teach = classes[0].ft1_id, addr = staff.find(x => x.staff_id === teach).email, c = await b.newContext({ viewport: PC }); p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(U + 'inside.html?as=' + addr.toUpperCase() + '#/admin'); await p.waitForSelector('.aos h1');
    ok('Inside another app: it knows the signed in person, with no test strip', (await text(p)).includes(staff.find(x => x.staff_id === teach).name) && await p.locator('.strip').count() === 0);
    ok('Home inside CoCher has the tiles', await p.locator('.tiles li').count() === 9); await p.click('.gear'); await p.waitForSelector('.switches'); await p.locator('.switches label', { hasText: 'Org Chart' }).locator('input').click(); await p.click('.up a'); await p.waitForSelector('.tiles'); await p.locator('.tiles a', { hasText: 'Org Chart' }).click(); await p.waitForSelector('.tree'); ok('its links stay under #/admin', p.url().endsWith('#/admin/org') && await p.evaluate(() => count) === 4);
    await p.fill('#aos-q', '2A1 5'); await p.press('#aos-q', 'Enter'); await p.waitForSelector('.takes'); ok('search works there', /index 5/.test(await text(p)));
    ok('styles do not cross in either direction', await p.evaluate(() => { const c = (q, k) => getComputedStyle(document.querySelector(q))[k]; return c('.aos h1', 'color') === 'rgb(0, 12, 83)' && c('#mine', 'color') === 'rgb(255, 0, 0)' && c('.aos', 'color') === 'rgb(27, 30, 46)' && document.title === ''; }));
    await p.click('#other'); ok('and leaving takes it away', (await p.innerText('#view')) === 'Lessons'); await p.click('#adm'); await p.waitForSelector('.aos h1'); ok('coming back opens at once', await p.locator('.tiles').count() === 1);
    await p.goto(U + 'inside.html?as=nobody@example.org#/admin'); await p.waitForSelector('.aos h1'); await p.click('.big a'); await p.waitForSelector('.warn'); ok('Someone not in the staff list is told so', /not in the staff list/.test(await text(p))); await p.goto(U + 'inside.html?as=nobody@example.org#/admin/student/' + m.student_id); await p.waitForSelector('.takes'); ok('and cannot read a late record', !/Late this term/.test(await text(p))); await c.close(); }
  },
  // sizes, keyboard and touch
  async () => { let p;
  await Promise.all([['phone', PHONE], ['small phone', { width: 320, height: 640 }], ['tablet', { width: 820, height: 1180 }]].map(async ([w, size]) => { let p; for (const [k, h] of [['home', '#/'], ['today', '#/today'], ['students', '#/students'], ['student', page], ['class', '#/class/2A1'], ['search', '#/find/ra'], ['teachers', '#/teachers/Science'], ['free', '#/free/S001,S002'], ['event', '#/events/A001'], ['calendar', '#/dates'], ['org', '#/org'], ['settings', '#/settings']]) {
    p = await open(size, k === 'today' ? office.staff_id : '', at, h); if (w !== 'small phone') await pic(p, `${w}-${k}`); const r = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('.scroll')].filter(x => innerWidth <= 640 && x.scrollWidth > x.clientWidth + 1).length, small: [...document.querySelectorAll('button,input:not([type=checkbox]),select,.pick label,.switches label,.tiles a,.classes a,.people a,.up a,.gear')].filter(x => x.offsetParent && x.getBoundingClientRect().height < 40).length }));
    ok(`${w}, ${k}: nothing runs off the side or is cut, and nothing is too small to tap`, r.wide <= 0 && !r.cut && !r.small, r); if (k === 'home' && w === 'phone') ok('Phone: Settings is a labelled link under the tiles', await p.locator('.choose a').isVisible() && !await p.locator('.gear').isVisible()), ok('The whole home page fits one phone screen', await p.evaluate(() => document.querySelector('.tiles').getBoundingClientRect().bottom <= innerHeight), await p.evaluate(() => document.querySelector('.tiles').getBoundingClientRect().bottom)); await p.context().close();
  } }));
  p = await open(PC); await p.keyboard.press('Tab'); ok('The first Tab offers to skip to the content', (await p.evaluate(() => document.activeElement.className)) === 'skip');
  },
  ].map(f => f()));
  ok('No errors, and nothing asked of any other site', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(bad ? `${bad} FAILED` : 'All walks PASS'); process.exit(bad ? 1 : 0);
})();
