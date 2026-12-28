// t39 (6.5): the Log and its console inside Microsoft Teams, against a stand in for Teams (fixtures/teams.js) that
// answers Microsoft's own libraries, and the stand in for OneDrive (fixtures/graph.js). The app packages open the right
// pages; the student's log opens with no sign in page, and is the one from the browser; what is deleted on one device
// stays deleted on the other; the first share needs no message; the console finds the student by itself, believes
// Microsoft about whose file it is, saves replies for a whole class in one press, and follows the teacher to another
// device. When Teams cannot sign in, does not answer, or OneDrive is down, a plain page says so and no log is started.
const fs = require('fs'); const path = require('path'); const zlib = require('zlib');
const launch = require('./fixtures/launch.js');
const { graph, auth } = require('./fixtures/graph.js');
const { host, site, HOST, LOG } = require('./fixtures/teams.js');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const shots = require('./shots.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (name, ok, info = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };
const CFG = JSON.stringify({tenantId:'11111111-2222-3333-4444-555555555555', clientId:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', consoleClientId:'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee', folder:'E21CC Log'});
const T = path.join(__dirname, '../teams/');
const entry = (id, topic, text) => ({id, kind:'grow', created:Date.now() - 864e5, updated:Date.now() - 864e5, context:{type:'subject', name:'Chemistry'}, subject:'Chemistry', topic, answers:{g1:text}, competencies:[], links:[{sid:'ct1.l1', quote:text, at:Date.now()}], notes:[], sent:{}});
/* the files in a zip, by name (stored or deflated), read from its central directory */
function unzip(buf){
  const out = {}; let p = buf.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')); const n = buf.readUInt16LE(p + 10); p = buf.readUInt32LE(p + 16);
  for (let i = 0; i < n; i++){ const how = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), at = buf.readUInt32LE(p + 42); const name = buf.toString('utf8', p + 46, p + 46 + nl);
    const d = at + 30 + buf.readUInt16LE(at + 26) + buf.readUInt16LE(at + 28); const raw = buf.subarray(d, d + size); out[name] = how ? zlib.inflateRawSync(raw) : raw; p += 46 + nl + xl + cl; }
  return out;
}
(async () => {
  const browser = await launch(); const errors = [];
  const watch = p => p.on('pageerror', e => errors.push(p.url().split('#')[0] + ' ' + e.message));
  const axe = async f => { await f.addScriptTag({content:AXE}); return f.evaluate(async () => (await axe.run(document, {resultTypes:['violations']})).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].target.join(' '))); };
  const until = async (f, fn, arg, ms = 9000) => { const end = Date.now() + ms; for (;;){ let v = false; try{ v = await f.evaluate(fn, arg); }catch{} if (v) return v; if (Date.now() > end) return false; await sleep(120); } };

  // 1. the two packages ICT uploads
  const man = {}; const problems = [];
  for (const k of ['students', 'teachers']){
    const m = man[k] = JSON.parse(fs.readFileSync(T + k + '/manifest.json', 'utf8')); const z = unzip(fs.readFileSync(`${T}e21cclog_${k}.zip`)); const tab = m.staticTabs[0];
    if (Object.keys(z).sort().join() !== 'color.png,manifest.json,outline.png' || !Object.entries(z).every(([n, d]) => d.equals(fs.readFileSync(T + k + '/' + n)))) problems.push(k + ': the zip is not what is in the folder; run teams/build.py');
    const wh = f => { const b = fs.readFileSync(T + k + '/' + f); return b.readUInt32BE(16) + 'x' + b.readUInt32BE(20); }; if (wh('color.png') !== '192x192' || wh('outline.png') !== '32x32') problems.push(k + ': icon sizes');
    if (!/^[0-9a-f-]{36}$/.test(m.id) || m.name.short.length > 30 || m.description.short.length > 80 || m.validDomains.join() !== new URL(LOG).host) problems.push(k + ': fields');
    for (const u of [tab.contentUrl, tab.websiteUrl, m.developer.privacyUrl, m.developer.termsOfUseUrl]) if (!u.startsWith(LOG) || !fs.existsSync(path.join(__dirname, '..', new URL(u).pathname.split('/e21cclog/')[1]))) problems.push(k + ': no page at ' + u);
    if (/[\u2010-\u2015-]/.test(m.name.full + m.description.short + m.description.full + tab.name)) problems.push(k + ': a dash in the words');
  }
  check('the two packages hold what Teams needs, and every address in them has a page', !problems.length && man.students.id !== man.teachers.id, problems.join(' | '));
  const STU = man.students.staticTabs[0].contentUrl, CON = man.teachers.staticTabs[0].contentUrl;

  const G = graph();
  const teams = async (who, src, mode = 'ok', config = CFG, size = {width:1280, height:800}) => {
    const ctx = await browser.newContext({viewport:size, serviceWorkers:'block'}); await G.attach(ctx); await host(ctx, {who, src, mode, config}); const p = await ctx.newPage(); watch(p); p.on('dialog', d => { errors.push('a browser box: ' + d.message()); d.dismiss().catch(() => {}); });
    await p.goto(HOST); await sleep(300); const f = p.frames().find(x => x.url().startsWith(LOG)); return {ctx, p, f};
  };
  const plain = async tok => { const ctx = await browser.newContext({viewport:{width:1280, height:800}, serviceWorkers:'block'}); await ctx.addInitScript(auth(tok)); await G.attach(ctx); await site(ctx, CFG); const p = await ctx.newPage(); watch(p); return {ctx, p}; };
  const again = async t => { await t.p.reload(); await sleep(300); t.f = t.p.frames().find(x => x.url().startsWith(LOG)); };

  // 2. a log made in the browser opens in Teams, with no sign in page
  const B = await plain('tok-aisha'); await B.p.goto(LOG + 'index.html#code=abc&state=xyz'); await until(B.p, () => me && !Cloud.busy && me.cloud && me.cloud.syncedAt);
  await B.p.evaluate(e => { me.level = 3; me.entries.push(migrateEntry(e[0]), migrateEntry(e[1])); db.staff = {at:5, loaded:5, list:[{name:'Ms Lim', email:'lim_mei@btyss.moe.edu.sg', subjects:['Chemistry']}]}; db.occasions = {o1:{id:'o1', title:'End of unit: Acids', kind:'grow', ctx:{type:'subject', name:'Chemistry'}, sids:[], teacher:{name:'Ms Lim', email:''}, at:Date.now()}}; me.drafts.grow = {key:'grow', kind:'grow', answers:{g1:'An unfinished thought about filtration.'}, saved:Date.now()}; saveDb(); return cloudSync(); }, [entry('x1', 'Titration', 'I checked both readings because the first titre was too high.'), entry('x2', 'Salts', 'I wrote down a private worry here.')]);
  const S = await teams('tok-aisha', STU); const opened = await until(S.f, () => me && me.entries.length && document.querySelector('#app main'));
  const s1 = await S.f.evaluate(() => ({n:me.entries.length, email:me.email, level:me.level, staff:(db.staff || {list:[]}).list.length, ask:Object.keys(db.occasions || {}).join(), draft:!!me.drafts.grow, embedded:document.body.classList.contains('embedded')}));
  const seen = await S.p.evaluate(() => ({fn:seen, auth:lastAuth})); 
  check('inside Teams the log opens by itself, and it is the one from the browser', opened && s1.n === 2 && s1.level === 3 && s1.email === 'aisha_tan@btyss.moe.edu.sg' && s1.draft && !s1.embedded, JSON.stringify(s1));
  check('the staff list and a teacher’s ask, opened once in the browser, are there too', s1.staff === 1 && s1.ask === 'o1');
  check('Teams signed in without a tap or a page, for the students’ app, asking only for the student’s own files', !seen.fn.includes('GetTokenPopup') && seen.auth.clientId === 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' && /Files\.ReadWrite/.test(seen.auth.scope) && !/\.All/.test(seen.auth.scope), JSON.stringify(seen.auth && seen.auth.scope));
  check('Teams was told the page is ready', seen.fn.includes('appInitialization.success'));
  await S.p.screenshot({path:shots('t39-teams-home.png'), animations:'disabled'});

  // 3. what is deleted stays deleted, on both sides; a reset does too
  await S.f.evaluate(() => { location.hash = '#/entry/x2'; }); await sleep(500); await S.f.click('#eDel'); 
  check('deleting says it goes from every device', /on every device/.test(await S.f.textContent('dialog[open]'))); await S.f.click('#dYes');
  await S.f.evaluate(() => { delete me.drafts.grow; markGone('d:grow'); saveDb(); return cloudSync({push:true}); });
  await B.p.evaluate(e => { me.entries.push(migrateEntry(e)); saveDb(); return cloudSync(); }, entry('x3', 'Gases', 'I tested the gas with a glowing splint and it relit.')); await S.f.evaluate(() => cloudSync());
  const del = {b:await B.p.evaluate(() => [me.entries.map(e => e.id).join(), !!me.drafts.grow]), s:await S.f.evaluate(() => [me.entries.map(e => e.id).join(), !!me.drafts.grow]), c:G.file('d-aisha', 'E21CC Log/log.json').data.profile.entries.map(e => e.id).join()};
  check('an entry and a draft deleted in Teams do not come back from the browser', del.b[0] === 'x1,x3' && del.s[0] === 'x1,x3' && del.c === 'x1,x3' && !del.b[1] && !del.s[1], JSON.stringify(del));
  await B.p.evaluate(e => { mergeBackup(me, STORE.parseImport(JSON.stringify({entries:[e]}))); saveDb(); return cloudSync(); }, entry('x2', 'Salts', 'I wrote down a private worry here.')); await S.f.evaluate(() => cloudSync());
  check('a backup brings a deleted entry back, for good', (await S.f.evaluate(() => me.entries.some(e => e.id === 'x2'))) && (await B.p.evaluate(() => me.entries.some(e => e.id === 'x2'))));

  // 4. Settings inside Teams, and a link pasted from a chat
  await S.f.evaluate(() => { location.hash = '#/settings?s=data'; }); await sleep(600);
  const set = await S.f.evaluate(() => ({out:!!document.querySelector('#cloudOut'), sw:!!document.querySelector('#sOut'), box:!!document.querySelector('#teamLink'), reset:!!document.querySelector('#sReset')}));
  check('Settings in Teams has no Sign out and no Switch to another log: the log is the person’s who is in Teams', !set.out && !set.sw && set.box && set.reset, JSON.stringify(set));
  const a1 = await axe(S.f); check('Settings in Teams has no serious or critical accessibility issues', !a1.length, a1.join(' | '));
  const askLink = await S.f.evaluate(async () => 'Please do this one: ' + appUrl() + '#/ask?o=' + await packCDL('o', {v:1, id:'o2', title:'After the camp', kind:'grow', ctx:{type:'other', name:'Camp'}, sids:[], teacher:{name:'Ms Lim'}}));
  await S.f.fill('#teamLink [name=link]', askLink); await S.f.click('#teamLink button'); 
  check('a link from a teacher opens from the box in Settings', await until(S.f, () => (db.occasions || {}).o2 && location.hash === '#/'));

  // 5. the first share: no message needed, and one tap in Teams if it is urgent
  await S.f.evaluate(() => { me.shares.adults['a:lim'] = {id:'a:lim', name:'Ms Lim', email:'lim_mei@btyss.moe.edu.sg', role:'Subject teacher'}; me.shares.sections.grow = ['a:lim']; saveDb(); const a = adultById('a:lim'); deliver(a, unsentFor(a).filter(it => it.id === 'x1' || it.id === 'x3')); });
  await until(S.f, () => /Shared with Ms Lim/.test((document.querySelector('dialog[open]') || {}).textContent || ''));
  const first = await S.f.evaluate(() => ({text:document.querySelector('dialog[open]').textContent.replace(/\s+/g, ' '), told:!!me.cloud.teachers['lim_mei@btyss.moe.edu.sg'].told}));
  check('the first share says it is done, that only Ms Lim can read it, and that it may take a few hours', /Only Ms Lim can read it/.test(first.text) && /a few hours/.test(first.text) && first.told, first.text.slice(0, 200));
  const a2 = await axe(S.f); check('that box has no serious or critical accessibility issues', !a2.length, a2.join(' | '));
  await S.p.screenshot({path:shots('t39-teams-shared.png'), animations:'disabled'});
  await S.f.click('#dTeams'); await sleep(400); const went = await S.p.evaluate(() => opened);
  check('Tell them now opens the chat in Teams itself, not a new browser page', went.length === 1 && /teams\.microsoft\.com\/l\/chat/.test(went[0]) && S.ctx.pages().length === 1, JSON.stringify(went).slice(0, 160));
  await S.f.click('#dDone');

  // 6. the console in Teams: a PIN of its own, no sign in page, and the student is found with no message
  G.state.page = 1;   // Microsoft may hand its answers out in pages
  await (async () => { const g = await plain('tok-goh'); await g.p.goto(LOG + 'index.html#code=abc&state=xyz'); await until(g.p, () => me && me.cloud && me.cloud.syncedAt && !Cloud.busy);
    await g.p.evaluate(e => { me.entries.push(migrateEntry(e)); me.shares.adults['a:lim'] = {id:'a:lim', name:'Ms Lim', email:'lim_mei@btyss.moe.edu.sg', role:'Subject teacher'}; me.shares.sections.grow = ['a:lim']; saveDb(); window.senderInfo = async () => ({name:'Aisha Tan', email:'aisha_tan@btyss.moe.edu.sg', tag:'', groups:[]}); const a = adultById('a:lim'); return cloudDeliver(a, unsentFor(a)).then(() => cloudSync()); }, entry('g1', 'Metals', 'I say this is from Aisha but it is not.')); await until(g.p, () => !Cloud.busy && me.cloud.pushedAt >= me.cloud.changedAt); await g.ctx.close(); })();
  const C = await teams('tok-lim', CON); await until(C.f, () => typeof store !== 'undefined' && store.cloud.refreshedAt && !cloudBusy, null, 14000);
  const c1 = await C.f.evaluate(() => ({conn:Object.keys(store.cloud.connections).sort(), items:Object.keys(store.items).sort(), card:document.querySelector('#cloudCard').textContent.replace(/\s+/g, ' '), names:Object.values(store.students).map(s => s.name).sort()})); const ca = await C.p.evaluate(() => lastAuth);
  check('the console in Teams signs in as the teachers’ app', ca.clientId === 'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee' && /Files\.ReadWrite\.All/.test(ca.scope), JSON.stringify(ca && ca.scope));
  check('it finds both students by itself, with no message from either, however Microsoft pages its answers', c1.conn.length === 2 && /2 students share with you/.test(c1.card) && c1.items.some(k => k === 'aisha_tan@btyss.moe.edu.sg|x1'), JSON.stringify(c1).slice(0, 300));
  check('a student who writes another’s name in their file is shown under their own', c1.items.includes('goh_siew@btyss.moe.edu.sg|g1') && !c1.items.includes('aisha_tan@btyss.moe.edu.sg|g1') && c1.names.join() === 'Aisha Tan,Goh Siew', JSON.stringify(c1.names));
  const wd = await C.f.evaluate(() => [$('#topLine').textContent, $('#pasteLead').textContent, $('#drop').hidden && $('#quiet').hidden, $('#cBackupLine').textContent]);
  check('the console no longer says its work comes by email and stays only in this browser', /stays in their OneDrive/.test(wd[0]) && /arrives by itself/.test(wd[1]) && wd[2] && /follow you to any device/.test(wd[3]), wd.join(' | ').slice(0, 260));
  check('the card has no Sign out in Teams, and one button', !(await C.f.$('#cloudOut')) && !!(await C.f.$('#cloudGet')));
  const a3 = await axe(C.f); check('the console in Teams has no serious or critical accessibility issues', !a3.length, a3.join(' | '));
  await C.p.screenshot({path:shots('t39-teams-console.png'), animations:'disabled'});

  // 7. replies: a whole class in one press, then on another device
  await C.f.evaluate(() => { store.me.name = 'Ms Lim'; store.me.role = 'Subject teacher'; for (const k of ['aisha_tan@btyss.moe.edu.sg|x1', 'goh_siew@btyss.moe.edu.sg|g1']) notesFor(k).push({id:'n-' + k.slice(0, 3), anchor:'claim:ct1.l1', verdict:'yes', sid:'ct1.l1', quote:'', text:'You repeated the reading for a reason you could name. Next, say what it showed.', at:Date.now(), sentAt:null}); return save().then(() => renderReplies()); });
  await until(C.f, () => document.querySelector('#replyAll')); const say = await C.f.textContent('#replyCard'); await C.f.click('#replyAll'); await until(C.f, () => document.querySelector('#replyCard').hidden);
  const nf = who => G.file('d-' + who, 'E21CC Log/notes/E21CC notes from lim_mei@btyss.moe.edu.sg.json').data;
  check('Save all puts each reply in its own student’s log, signed', /Save all 2 to their logs/.test(say) && !/paste/i.test(say) && nf('aisha').notes.length === 1 && nf('goh').notes.length === 1 && nf('aisha').by.name === 'Ms Lim', say.replace(/\s+/g, ' ').slice(0, 160));
  await C.f.evaluate(() => cloudRefresh()); const book = G.file('d-lim', 'E21CC Log/console.json');
  check('what the teacher needs elsewhere is in a file of their own, open to nobody else', book && !book.perms.length && Object.keys(book.data.connections).length === 2 && book.data.me.name === 'Ms Lim' && !JSON.stringify(book.data).includes('repeated the reading'));
  const D = await plain('tok-lim'); G.state.indexed = false; await D.p.goto(LOG + 'teacher.html'); await until(D.p, () => typeof store !== 'undefined' && store.cloud.refreshedAt && !cloudBusy, null, 14000);
  const d1 = await D.p.evaluate(() => ({conn:Object.keys(store.cloud.connections).length, name:store.me.name, items:Object.keys(store.items).length, sent:Object.values(store.notes).flat().filter(n => n.sentAt).length, wait:Object.keys(store.items).filter(k => !answered(store.items[k])).length, field:document.querySelector('#meName').value}));
  check('on another device the console has the same students, the teacher’s name, and the replies already given', d1.conn === 2 && d1.items === 3 && d1.name === 'Ms Lim' && d1.field === 'Ms Lim' && d1.sent === 2 && d1.wait === 1, JSON.stringify(d1));
  const calls = G.calls.length; await D.p.evaluate(() => cloudRefresh(true)); const reads = G.calls.slice(calls).filter(c => /items|console\.json/.test(c)).length;
  check('looking again fetches no file that has not changed', reads <= 5, reads + ' calls');

  // 8. the reply lands in the log in Teams; clearing the console holds until something new is shared
  await S.f.evaluate(() => cloudSync()); check('the reply lands in Aisha’s log in Teams', await S.f.evaluate(() => { const r = reviewOf(me.entries.find(e => e.id === 'x1'), 'ct1.l1'); return !!r && r.verdict === 'yes'; }));
  G.state.indexed = true; await sleep(30);
  await C.f.click('#cReset'); await C.f.click('#rcWork'); await C.f.click('#dYes'); await C.f.evaluate(() => cloudRefresh()); await D.p.evaluate(() => cloudRefresh());
  const cl = [await C.f.evaluate(() => Object.keys(store.cloud.connections).length + Object.keys(store.items).length), await D.p.evaluate(() => Object.keys(store.cloud.connections).length)];
  check('students cleared from the console stay cleared, on both devices', cl[0] === 0 && cl[1] === 0, JSON.stringify(cl));
  await S.f.evaluate(() => { const a = adultById('a:lim'); return cloudDeliver(a, unsentFor(a)); }); await C.f.evaluate(() => cloudRefresh());
  check('and one who shares something new comes back', (await C.f.evaluate(() => Object.keys(store.cloud.connections).join())) === 'aisha_tan@btyss.moe.edu.sg');
  await C.f.evaluate(() => { showTab('setup'); }).catch(() => {}); 
  await C.f.evaluate(() => { askFirst('Forget 3E1?', 'It goes from this device.', 'Forget it', () => { window.__yes = 1; }); }); const a4 = await axe(C.f); await C.f.click('#dYes');
  check('the console asks in a box of its own, since a frame blocks the browser’s', !a4.length && await C.f.evaluate(() => window.__yes === 1 && document.querySelector('#dlg').hidden), a4.join(' | '));

  // 9. a reset in Teams clears the browser too
  await S.f.evaluate(() => { location.hash = '#/settings?s=data'; }); await sleep(500); await S.f.click('#sReset'); 
  check('a reset in Teams offers to clear the entries, not to delete a log that lives in OneDrive', !!(await S.f.$('#rsClear')) && !(await S.f.$('#rsDelete')) && /in your OneDrive/.test(await S.f.textContent('dialog[open]')));
  await S.f.click('#rsClear'); await S.f.click('#dYes'); await S.f.evaluate(() => cloudSync({push:true})); await B.p.evaluate(() => cloudSync()); await S.f.evaluate(() => cloudSync());
  const rs = [await S.f.evaluate(() => [me.entries.length, me.level]), await B.p.evaluate(() => [me.entries.length, me.level])]; check('and the entries go from the browser as well, with the set up kept', rs[0][0] === 0 && rs[1][0] === 0 && rs[0][1] === 3, JSON.stringify(rs));

  // 10. a shared laptop: the next person in Teams gets their own log, never the last person's
  await S.ctx.unroute('https://teams.microsoft.com/**'); await host(S.ctx, {who:'tok-goh', src:STU, config:CFG}); await again(S); await until(S.f, () => me && me.cloud && me.cloud.syncedAt);
  const next = await S.f.evaluate(() => me && me.email + ' ' + me.entries.map(e => e.id)); check('the next person to use Teams on this computer gets their own log', next === 'goh_siew@btyss.moe.edu.sg g1', String(next));

  // 11. when it cannot work, a plain page, and no log started
  const kept = f => f.evaluate(() => Object.keys((JSON.parse(localStorage.getItem('e21cclog') || '{}')).profiles || {}).length);
  const tapS = await teams('tok-aisha', STU, 'tap', CFG, {width:390, height:844}); await until(tapS.f, () => document.querySelector('#teamsIn'));
  const a5 = await axe(tapS.f); check('when Teams wants a tap first, there is one button, and the page has no serious or critical accessibility issues', !a5.length && /Sign in once/.test(await tapS.f.textContent('#teamsCard')) && !(await kept(tapS.f)), a5.join(' | '));
  await tapS.p.screenshot({path:shots('t39-teams-tap.png'), animations:'disabled'});
  await tapS.f.click('#teamsIn'); check('and one tap opens the log', !!(await until(tapS.f, () => me && me.email === 'aisha_tan@btyss.moe.edu.sg' && document.querySelector('#app .nav, #app nav'))));
  const cases = [['old', CFG, 'Please use your browser'], ['silent', CFG, 'Teams did not answer'], ['ok', null, 'Not switched on yet']];
  await Promise.all(cases.map(async ([mode, cfg, title]) => { const t = await teams('tok-aisha', STU, mode, cfg); await until(t.f, x => (document.querySelector('#teamsH') || {}).textContent === x, title, 16000);
    const r = await t.f.evaluate(() => ({h:(document.querySelector('#teamsH') || {}).textContent, away:(document.querySelector('#teamsCard a') || {}).href, form:!!document.querySelector('#newForm')}));
    check(`${title}: said plainly, with the way to the browser, and no log is started`, r.h === title && r.away === LOG + 'index.html' && !r.form && !(await kept(t.f)), JSON.stringify(r)); await t.ctx.close(); }));
  const off = await teams('tok-lim', CON, 'ok', null); await until(off.f, () => /has not set up sign in/.test((document.querySelector('#cloudCard') || {}).textContent || ''));
  check('the console says the same', /use the console in your browser/.test(await off.f.textContent('#cloudCard')) && (await off.f.$eval('#cloudCard a', a => a.href)) === LOG + 'teacher.html');
  const down = await teams('tok-aisha', 'about:blank'); let broken = true; await down.ctx.route('https://graph.microsoft.com/**', r => broken ? r.fulfill({status:503, headers:{'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'*'}, body:''}) : r.fallback());
  await down.p.evaluate(u => { document.querySelector('#app').src = u; }, STU); await sleep(400); down.f = down.p.frames().find(x => x.url().startsWith(LOG)); await until(down.f, () => document.querySelector('#teamsAgain'));
  check('with OneDrive down, it says the log did not open, and does not show an empty one', /Your log did not open/.test(await down.f.textContent('#teamsCard')) && !(await kept(down.f)));
  broken = false; await down.f.click('#teamsAgain'); check('and Try again opens it', !!(await until(down.f, () => me && me.level === 3 && !document.querySelector('#teamsCard'))));

  // 12. outside Teams nothing changes
  const o = await browser.newContext({serviceWorkers:'block'}); await site(o); const op = await o.newPage(); watch(op); const asked = []; op.on('request', r => asked.push(r.url()));
  await op.goto(LOG + 'index.html'); await sleep(900);
  check('in a browser, Microsoft’s Teams library is never loaded', !asked.some(u => /vendor\//.test(u)) && await op.evaluate(() => !InTeams.on && !!document.querySelector('#newForm')));
  await op.goto(STU); await until(op, () => document.querySelector('#newForm')); check('the address for Teams, opened in a browser tab, is just the Log', await op.evaluate(() => !InTeams.on && !!document.querySelector('#newForm')));
  await op.goto(LOG + 'privacy.html'); const a6 = await axe(op); check('the privacy page has no serious or critical accessibility issues', !a6.length && !/[\u2010-\u2015]/.test(await op.textContent('body')), a6.join(' | '));

  check('no page errors, and no browser boxes', !errors.length, errors.join(' | '));
  await browser.close();
  console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); console.log('FAIL crashed'); process.exit(1); });
