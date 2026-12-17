import { chromium } from 'playwright'; import fs from 'fs'; import { execSync } from 'child_process';
// The Singpass journey, in a browser, against MockPass (the Government's open source mock). How to run it: see SERVER.md.
const SP = process.env.OUT || '.', DATA = process.env.BPS_DATA, B = process.env.BASE || 'http://localhost:8802/', CONTENT = new URL('../content/2026.json', import.meta.url).pathname;
const errs = []; let n = 0; const ok = (name, cond, extra = '') => { console.log((cond ? 'ok   ' : 'FAIL ') + name + (cond ? '' : ' ' + extra)); if (!cond) n++; };
(async () => {
  const br = await chromium.launch();
  const mk = async (w = 400, scale = 1) => { const c = await br.newContext({ viewport: { width: w, height: 860 }, deviceScaleFactor: scale }); const p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept()); return p; };
  const singpass = async (p, uuid) => { await p.waitForURL(/5156.*request_uri/); const ru = new URL(p.url()).searchParams.get('request_uri'); await p.goto(`http://localhost:5156/singpass/v3/fapi/auth/custom-profile?request_uri=${encodeURIComponent(ru)}&nric=S8979373D&uuid=${uuid}`); await p.waitForURL(/8802/); await p.waitForTimeout(900); };
  // 1 setup by Singpass
  const L = await mk(1280, 2); await L.goto(B + 'studio.html'); await L.waitForSelector('[data-gate=setup]');
  const key = fs.readFileSync(DATA + '/setup-key.txt.php', 'utf8').trim().split('\n').pop();
  await L.screenshot({ path: SP + '/o3-setup.png' });
  await L.fill('[name=key]', key); await L.fill('[name=name]', 'School Leader'); await L.click('[data-sp=setup]'); await singpass(L, 'uuid-leader-0001');
  ok('setup by Singpass signs the leader in', (await L.textContent('#who')).includes('School Leader'));
  // 2 invite a contributor
  await L.click('[data-tab=people]'); await L.click('[data-do=newuser]'); await L.fill('[name=name]', 'PSG Chair'); await L.click('[data-userform] .btn.solid'); await L.waitForSelector('.linkout');
  const link = (await L.textContent('.linkout')).trim(); ok('invitation link made', /studio\.html\?invite=[a-f0-9]{40}/.test(link), link);
  await L.screenshot({ path: SP + '/o3-people.png' });
  const P = await mk(1000); await P.goto(link); await P.waitForSelector('[data-gate=invite]'); await P.click('[data-sp=invite]'); await singpass(P, 'uuid-psg-0002');
  ok('invited contributor is in with their own tabs', (await P.$$eval('.nav button', b => b.map(x => x.textContent).join('|'))) === 'My pieces|Account');
  const P2 = await mk(1000); await P2.goto(link); await P2.waitForSelector('[data-gate=invite]'); await P2.click('[data-sp=invite]'); await P2.waitForTimeout(800);
  ok('invitation link works only once', /no longer valid/.test(await P2.textContent('.msgline')));
  // 3 unknown Singpass
  const X = await mk(1000); await X.goto(B + 'studio.html'); await X.waitForSelector('[data-gate=login]'); await X.click('[data-sp=login]'); await singpass(X, 'uuid-stranger-0003');
  ok('unlinked Singpass is turned away from the Studio', /not linked/.test(await X.textContent('.msgline')));
  const pwd = await X.evaluate(async () => (await fetch('api/?r=login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"email":"a@b.sg","password":"0123456789ab"}' })).json());
  ok('password sign in is closed when Singpass is on', /Singpass/.test(pwd.error || ''));
  // 4 parent sign in and state follows
  const A = await mk(400, 2); await A.goto(B + 'index.html?on=2026-07-06'); await A.waitForSelector('[data-act=me]'); await A.click('[data-act=me]'); await A.waitForTimeout(300); await A.screenshot({ path: SP + '/o3-myspace.png' });
  await A.click('#me [data-act=spin]'); await singpass(A, 'uuid-parent-0004');
  ok('parent signed in', await A.evaluate(async () => (await (await fetch('api/?r=state')).json()).auth.in));
  await A.click('[data-act=level][data-v="3"]'); await A.waitForTimeout(1600);
  await A.click('[data-act=closeme]').catch(() => {}); await A.keyboard.press('Escape'); await A.click('[data-act=done]'); await A.waitForTimeout(1600); await A.reload(); await A.waitForTimeout(1500);
  ok('a tick survives a reload when signed in', Object.keys(JSON.parse(await A.evaluate(() => localStorage.getItem('bps.done')))).length === 1);
  const A2 = await mk(400); await A2.goto(B + 'index.html'); await A2.waitForSelector('[data-act=me]'); await A2.click('[data-act=me]'); await A2.click('#me [data-act=spin]'); await singpass(A2, 'uuid-parent-0004');
  ok('choices follow the parent to a second device', (await A2.evaluate(() => localStorage.getItem('bps.levels'))) === '[3]');
  await A2.click('[data-act=me]'); await A2.waitForTimeout(300); await A2.screenshot({ path: SP + '/o3-signedin.png' });
  // 5 members only
  await L.click('[data-tab=access]'); await L.click('input[value=members]'); await L.waitForTimeout(900); await L.screenshot({ path: SP + '/o3-access.png' });
  const code = (await L.textContent('.linkout')).trim(); ok('parents code made', /^[a-z]+-[a-z]+-\d{5}$/.test(code), code);
  ok('content file is moved out of public reach', !fs.existsSync(CONTENT) && (await L.evaluate(async () => (await fetch('content/2026.json')).status)) === 404);
  const G = await mk(400, 2); await G.goto(B + 'index.html'); await G.waitForSelector('.gatecard'); await G.screenshot({ path: SP + '/o3-gate.png' });
  const st = await G.evaluate(async () => (await (await fetch('api/?r=state')).json())); ok('no content for a stranger', st.content === null && !st.updates.length);
  await G.click('[data-act=spin]'); await singpass(G, 'uuid-parent-0005'); await G.waitForSelector('[data-joinform]');
  await G.fill('#joinin', 'bee-bee-00000'); await G.click('[data-joinform] button'); await G.waitForTimeout(600); ok('wrong code refused', /not right/.test(await G.textContent('.err')));
  await G.screenshot({ path: SP + '/o3-join.png' });
  await G.fill('#joinin', code); await G.click('[data-joinform] button'); await G.waitForSelector('.hero', { timeout: 8000 }).catch(() => {}); ok('right code opens the space', !!(await G.$('.hero')));
  await A.reload(); await A.waitForTimeout(1200); ok('a parent who has not entered the code now meets the door', !!(await A.$('[data-joinform]')));
  ok('staff still read the space', await L.evaluate(async () => !!(await (await fetch('api/?r=state')).json()).content));
  await L.click('input[value=open]'); await L.waitForTimeout(900); ok('opening again puts the content file back', fs.existsSync(CONTENT));
  // 6 forget
  await A2.reload(); await A2.waitForSelector('[data-act=me]'); await A2.click('[data-act=me]'); await A2.click('[data-act=spforget]'); await A2.waitForTimeout(1500);
  ok('a parent can delete what the server holds', !fs.readFileSync(DATA + '/parents.php', 'utf8').includes('"levels":[3]'));
  ok('no NRIC anywhere in the data folder', !execSync(`grep -rl S8979373D ${DATA} || true`).toString().trim());
  ok('no page errors', !errs.length, errs.join(' | '));
  await br.close(); console.log(n ? `FAILED ${n}` : 'PASS'); process.exit(n ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 600)); process.exit(1); });
