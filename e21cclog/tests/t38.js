// t38 (6.4): one message template for email and Teams, with the long link under the word "here". What the student sees,
// what is copied (as formatted text and as plain words), the words for each kind of entry, what happens when a browser
// will not copy, "here" opening its own entry in the console, an email pasted back with its link hidden, the teacher's
// replies on the same template, and Not sent. Real Gmail, Outlook and Teams still need a person (BACKLOG Y5, Y6).
const fs = require('fs'); const path = require('path');
const launch = require('./fixtures/launch.js');
const BASE = process.env.BASE || 'http://localhost:8123/e21cclog/';
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const shots = require('./shots.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (name, ok, info = '') => { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); };
const seed = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/seed3.json'), 'utf8')); const P = seed.profiles[seed.current];
P.email = 'wei_ling_tan@students.edu.sg'; P.coach = {mode:'builtin'};
const T = (name, email, subject) => ({name, email, subjects:[{name:subject, levels:[]}], ccas:[], form:''});
seed.staff = {at:Date.now(), loaded:Date.now(), list:[T('Ms Sum', 'sum_li@moe.edu.sg', 'Chemistry')]};
P.teachers = {subjects:{Chemistry:{email:'sum_li@moe.edu.sg', name:'Ms Sum'}}, ccas:{}, form:null};
const chem = P.entries.find(e => e.id === 's3e0');
const add = (id, topic, days) => { const e = JSON.parse(JSON.stringify(chem)); Object.assign(e, {id, topic, created:Date.now() - days * 864e5, updated:Date.now() - days * 864e5}); delete e.sent; P.entries.push(e); };
add('k1', 'Titration', 3); add('k2', '', 2); add('k3', 'Acids <b>& "bases"</b>. ' + 'and the many ways that we can tell them apart in the laboratory', 1);
(async () => {
  const browser = await launch(); const errors = [];
  const ctx = await browser.newContext({viewport:{width:390, height:844}, permissions:['clipboard-read', 'clipboard-write']});
  const watch = p => { p.on('pageerror', e => errors.push(p.url().split('#')[0] + ' ' + e.message)); return p; };
  const tab = async (url, noPin) => { const p = watch(await ctx.newPage()); if (noPin) await p.addInitScript(() => { window.__noAutoPin = true; }); await p.goto(url); await sleep(900); return p; };
  const axe = async p => { await p.addScriptTag({content:AXE}); return p.evaluate(async () => (await axe.run(document, {resultTypes:['violations']})).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].html.slice(0, 140))); };
  const stay = p => p.evaluate(() => { window.__went = ''; document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[target=_blank], a[href^="mailto:"]'); if (a) e.preventDefault(); }, true); document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[target=_blank], a[href^="mailto:"]'); if (a) window.__went = a.getAttribute('href'); }); });
  const plain = p => p.evaluate(() => navigator.clipboard.readText().then(t => t.replace(/\r\n/g, '\n')));
  // a new email, as a mail page sees it: an editable box, pasted into with the keyboard
  const compose = await tab(BASE + 'manifest.webmanifest'); const pasteInto = async () => { await compose.goto('about:blank'); await compose.setContent('<div id="body" contenteditable style="min-height:200px"></div>'); await compose.bringToFront(); await compose.focus('#body'); await compose.keyboard.press('Control+V'); await sleep(250);
    return compose.evaluate(() => { const b = document.querySelector('#body'); const l = [...b.querySelectorAll('a')]; return {text:b.innerText.replace(/\u00a0/g, ' ').replace(/\n{2,}/g, '\n').trim(), links:l.map(a => ({word:a.textContent, href:a.href})), odd:b.querySelectorAll('script, img, b').length}; }); };

  /* ---- the student ---- */
  const stu = await tab(BASE + 'index.html'); await stu.evaluate(x => localStorage.setItem('e21cclog', x), JSON.stringify(seed)); await stu.reload(); await sleep(900); await stay(stu);
  const send = async id => { await stu.bringToFront(); await stu.evaluate(h => { location.hash = h; }, '#/entry/' + id); await sleep(500); await stu.click('#eShare'); await sleep(400); await stu.click('#dGo'); await sleep(600); };
  const message = () => stu.$eval('#dMsg', d => d.innerText.replace(/\n{2,}/g, '\n').trim());
  await send('k1'); const g = await stu.evaluate(() => (me.groups[0] || {}).code || ''); const name = P.name; const sign = await stu.evaluate(() => { const a = adultById('t:sum_li@moe.edu.sg') || {}; const c = a.groupCode || ((me.groups[0] || {}).code || ''); return me.name + (c ? ` (${c})` : ''); });
  const want = `Dear Ms Sum,\nPlease see my GROW journal entry on Titration here.\nThank you for your advice, Ms Sum.\nRegards,\n${sign}`;
  check('the message is shown before it is sent, word for word as the template', (await message()) === want, JSON.stringify(await message()));
  check('"here" reads as a link', await stu.$eval('#dMsg .lk', s => s.textContent === 'here' && getComputedStyle(s).textDecorationLine === 'underline'));
  const link = await stu.$eval('#dMsg', d => d.dataset.link);
  for (const [w, h] of [[320, 640], [390, 844], [1280, 800]]){ await stu.setViewportSize({width:w, height:h}); await sleep(150); check(`the dialog fits ${w} across`, await stu.evaluate(() => { const d = document.querySelector('#dMsg').closest('dialog, .panel, #app'); return d.scrollWidth <= d.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; })); await stu.screenshot({path:shots(`t38-send-${w}.png`), animations:'disabled'}); }
  await stu.setViewportSize({width:390, height:844}); await sleep(150);
  const a1 = await axe(stu); check('no serious or critical accessibility issues', !a1.length, a1.join(' | '));
  const mail = new URL(await stu.$eval('#dMail', a => a.href)); check('the email page opens with the teacher, a copy to the student, and the subject', mail.searchParams.get('to') === 'sum_li@moe.edu.sg' && mail.searchParams.get('cc') === P.email && mail.searchParams.get('su') === `[E21CC Log] ${sign.replace(/ \((.*)\)$/, ', $1')}: GROW on Titration`, mail.searchParams.get('su'));
  await stu.click('#dMail'); await sleep(250); check('and the Log says to paste', /Copied\. Paste it into the email\./.test(await stu.textContent('#toast')));
  const m1 = await pasteInto();
  check('pasted into an email, the words are the template’s', m1.text === want, JSON.stringify(m1.text));
  check('and "here" is the only link, to this entry in the console', m1.links.length === 1 && m1.links[0].word === 'here' && m1.links[0].href === link && /teacher\.html#\/in\?p=CDL1\.i\./.test(link), JSON.stringify(m1.links).slice(0, 120));
  await compose.screenshot({path:shots('t38-pasted.png')});
  await stu.bringToFront(); await stu.click('#dTeams'); await sleep(250); const teams = new URL(await stu.evaluate(() => window.__went));
  check('Teams opens a chat with the teacher; the same message is copied', teams.host === 'teams.microsoft.com' && teams.searchParams.get('users') === 'sum_li@moe.edu.sg' && !teams.searchParams.get('message') && (await plain(stu)).includes(link) && /Paste it into the chat/.test(await stu.textContent('#toast')), teams.href.slice(0, 90));
  check('focus stays in the dialog, and nothing is left selected', await stu.evaluate(() => !!document.activeElement.closest('dialog, #app') && !String(document.getSelection())));
  // a browser that will not copy
  await stu.evaluate(() => { document.__x = document.execCommand; document.execCommand = () => false; }); await stu.click('#dMail'); await sleep(200);
  const spare = new URL(await stu.evaluate(() => window.__went)).searchParams.get('body') || '';
  check('where a browser will not copy, the email opens with the plain words and the whole link', spare.replace(/\r\n/g, '\n').startsWith('Dear Ms Sum,\n\nPlease see my GROW journal entry on Titration here:\n' + link), spare.slice(0, 90));
  await stu.click('#dTeams'); await sleep(200); check('and so does the Teams chat', (new URL(await stu.evaluate(() => window.__went)).searchParams.get('message') || '').includes(link));
  await stu.evaluate(() => { delete document.execCommand; }); await stu.click('#dDone'); await sleep(300);

  // the words for each kind of thing that can be sent
  await send('k2'); check('an entry with no topic is named by its subject', /Please see my GROW journal entry for Chemistry here\./.test(await message()), await message()); await stu.click('#dClose'); await sleep(200);
  await send('k3'); const odd = await message(); await stu.click('#dMail'); await sleep(200); const m3 = await pasteInto();
  check('a topic with odd characters is only words, and a long one is cut at a word', /on Acids <b>& "bases"<\/b>\. and the many .*… here\./.test(odd) && m3.odd === 0 && m3.text.includes('<b>& "bases"</b>') && m3.links.length === 1, odd.split('\n')[1]); await stu.bringToFront(); await stu.click('#dClose'); await sleep(200);
  const words = await stu.evaluate(() => { const e = me.entries.find(x => x.id === 'k1'); const act = Object.assign({}, e, {kind:'act', topic:'Clean Up Day.', context:{type:'other', name:'Green Club'}}); const b = BASKET_IDS[0]; const short = basketOf(b).short;
    return {act:sentWords([{t:'e', e:act}]).see, two:sentWords([{t:'e', e}, {t:'e', e:act}]).see, mix:sentWords([{t:'e', e}, {t:'b', b}]).see, b:sentWords([{t:'b', b}]).see, across:sentWords([{t:'e', e:{kind:'across', basket:b}}]).see, short}; });
  check('ACT, several entries, a mix, statements and a look across each read well', words.act === 'my ACT journal entry on Clean Up Day' && words.two === 'my 2 journal entries' && words.mix === '2 items from my E21CC Log' && words.b === `my I can statements and evidence for ${words.short}` && words.across === `my look across ${words.short}`, JSON.stringify(words));

  /* ---- the teacher ---- */
  const con = await tab(BASE + 'teacher.html'); await stay(con); await con.evaluate(() => { store.me.name = 'Ms Sum'; return save(); });
  const linkOf = ids => stu.evaluate(async ids => consoleUrl() + '#/in?p=' + await packCDL('i', {v:1, from:{name:me.name, email:me.email, tag:await emailTag(me.email), groups:['3I']}, items:ids.map(id => toPayloadItem({t:'e', e:me.entries.find(e => e.id === id)}))}), ids);
  const open = () => con.evaluate(() => { const r = document.querySelector('#inboxList .reader'); return r ? r.textContent : ''; }); const inConsole = () => con.evaluate(() => openKey);
  const click = async l => { const t = await tab(l, true); await t.close(); await sleep(300); };
  await click(await linkOf(['k3'])); await click(link); check('"here" opens its own entry in the console already open', /\|k1$/.test(await inConsole()) && /Titration/.test(await open()), await inConsole());
  await click(await linkOf(['k3'])); check('a link opened a second time opens the entry it carries, not the newest', /\|k3$/.test(await inConsole()), await inConsole());
  await con.evaluate(() => { showTab('grid'); }); await click(link); check('from another part of the console too', /\|k1$/.test(await inConsole()) && await con.evaluate(() => !document.querySelector('#tab-inbox').hidden));
  await con.close(); const con2 = await tab(link); check('and in a console that was closed', /\|k1$/.test(await con2.evaluate(() => openKey)) && /Titration/.test(await con2.textContent('#inboxList .reader'))); await stay(con2);

  // an email copied from the mail page and pasted back: the link is only under "here"
  const copyFrom = async html => { await compose.goto('about:blank'); await compose.setContent(`<div id="m">${html}</div>`); await compose.bringToFront(); await compose.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('#m')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }); await compose.keyboard.press('Control+C'); await sleep(200); };
  const k2 = await linkOf(['k2']); const safe = 'https://apc01.safelinks.protection.outlook.com/?url=' + encodeURIComponent(k2) + '&amp;data=05%7C02%7C&amp;reserved=0';
  await copyFrom(`<p>Dear Ms Sum,</p><p>Please see my GROW journal entry for Chemistry <a href="${safe}">here</a>.</p><p>Dear Ms Sum,</p><p>Please see my GROW journal entry on Titration <a href="${link}">here</a>.</p>`);
  check('copied out of the mail page, the words alone hold no link', !(await compose.evaluate(() => String(getSelection()))).includes('CDL'));
  await con2.bringToFront(); await con2.click('#paste'); await con2.keyboard.press('Control+V'); await sleep(200); await con2.click('#pasteGo'); await sleep(500);
  check('pasted into the console, the hidden links are found, a rewritten one too', /1 new item/.test(await con2.textContent('#pasteMsg')) && await con2.evaluate(() => Object.keys(store.items).some(k => k.endsWith('|k2'))), await con2.textContent('#pasteMsg'));

  // the teacher's reply, on the same template
  await con2.evaluate(() => { const it = Object.values(store.items).find(i => i.key.endsWith('|k1')); addNote(it.key, 'entry', 'Name the indicator you used.'); renderInbox(); }); await sleep(500);
  await con2.setViewportSize({width:1280, height:800}); await con2.evaluate(() => window.scrollTo(0, 0)); await sleep(200); await con2.screenshot({path:shots('t38-replies.png'), animations:'disabled'});
  await con2.click('#replyCard [data-replymail]'); await sleep(500); const back = await pasteInto();
  check('a reply is the same kind of message, with its own "here"', back.text.startsWith(`Dear ${name},\nThank you for sharing your GROW journal entry on Titration.\nPlease see my note here.\nRegards,\nMs Sum`) && back.links.length === 1 && back.links[0].href.includes('index.html#/note?n=CDL1.n.'), JSON.stringify(back.text));
  await con2.bringToFront(); await con2.click('#toast button'); await sleep(500);
  check('Not sent puts the reply back', await con2.evaluate(() => !document.querySelector('#replyCard').hidden && Object.values(store.notes).flat().every(n => !n.sentAt)));
  const it = await con2.evaluate(() => Object.values(store.items).find(i => i.key.endsWith('|k1')).sk); await con2.evaluate(sk => sendNotes(sk, renderInbox), it); await sleep(500);
  check('Send notes shows the message first', /^Dear .*Please see my note here\./s.test(await con2.textContent('#dMsg'))); await con2.screenshot({path:shots('t38-notes-1280.png'), animations:'disabled'});
  const a2 = await axe(con2); check('and has no serious or critical accessibility issues', !a2.length, a2.join(' | '));
  await con2.setViewportSize({width:390, height:844}); await sleep(200); await con2.screenshot({path:shots('t38-notes-390.png'), animations:'disabled'});
  await con2.click('#dMail'); await sleep(200); check('and copies it from inside the dialog', (await plain(con2)).includes('index.html#/note?n=CDL1.n.'));

  // the student pastes the teacher's email, its link hidden under "here"
  await copyFrom(`<p>Dear ${name},</p><p>Please see my note <a href="${back.links[0].href}">here</a>.</p>`);
  await stu.bringToFront(); await stu.evaluate(() => pasteDialog ? pasteDialog() : 0).catch(() => {}); await sleep(300);
  if (await stu.$('#pText')){ await stu.click('#pText'); await stu.keyboard.press('Control+V'); await sleep(200); await stu.click('#pGo'); await sleep(600); check('the student can paste the whole email, link and all', await stu.evaluate(() => (me.entries.find(e => e.id === 'k1').notes || []).some(n => /indicator/.test(n.text)))); }
  else check('the student can paste the whole email, link and all', false, 'the paste dialog did not open');
  check('no page errors', !errors.length, errors.join(' | '));
  await browser.close(); console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();
