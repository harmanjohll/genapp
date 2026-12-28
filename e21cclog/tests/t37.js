// t37 (6.3, and the template of 6.4): email, the everyday postman, and starting again. One browser holds both sides, as Harman tries it: the
// student in one tab, the console in another, and every emailed link in a tab of its own. The student's email to the
// teacher (Gmail, Outlook, the mail app; a long one; no school email yet), a link handed to the open console with no
// second PIN, many emails pasted at once or dropped as files, the teacher's reply by email, a reply opened or pasted,
// a new device started from emails, two tabs that never write over each other, and both resets.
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
seed.staff = {at:Date.now(), loaded:Date.now(), list:[T('Ms Lim', 'lim_mei@moe.edu.sg', 'Chemistry')]};
P.teachers = {subjects:{Chemistry:{email:'lim_mei@moe.edu.sg', name:'Ms Lim'}}, ccas:{}, form:null};
const chem = P.entries.find(e => e.id === 's3e0');
for (let k = 1; k <= 6; k++){ const e = JSON.parse(JSON.stringify(chem)); e.id = 'c' + k; e.created = e.updated = Date.now() - k * 864e5; e.topic = 'Rates ' + k; delete e.sent; P.entries.push(e); }
const LIM = 't:lim_mei@moe.edu.sg';
(async () => {
  const browser = await launch(); const errors = [];
  const ctx = await browser.newContext({viewport:{width:390, height:844}, permissions:['clipboard-read', 'clipboard-write']});
  const watch = p => { p.on('pageerror', e => errors.push(p.url().split('#')[0] + ' ' + e.message)); return p; };
  const tab = async (url, noPin, c = ctx) => { const p = watch(await c.newPage()); if (noPin) await p.addInitScript(() => { window.__noAutoPin = true; }); await p.goto(url); await sleep(900); return p; };
  const axe = async p => { await p.addScriptTag({content:AXE}); return p.evaluate(async () => (await axe.run(document, {resultTypes:['violations']})).violations.filter(v => v.impact === 'serious' || v.impact === 'critical').map(v => v.id + ' ' + v.nodes[0].html.slice(0, 140))); };
  const tokenIn = t => (String(t).match(/CDL1\.[a-z]\.[A-Za-z0-9_-]+/) || [''])[0];
  const clip = p => p.evaluate(() => navigator.clipboard.readText().then(t => t.replace(/\r\n/g, '\n')));
  const stay = p => p.evaluate(() => document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[target=_blank], a[href^="mailto:"]'); if (a) e.preventDefault(); }, true));   // read where a mail button goes without going there

  /* ---- the student's tab ---- */
  const stu = await tab(BASE + 'index.html'); await stu.evaluate(x => localStorage.setItem('e21cclog', x), JSON.stringify(seed)); await stu.reload(); await sleep(900); await stay(stu);
  const go = async (h, p = stu) => { await p.evaluate(x => { location.hash = x; }, h); await sleep(500); };
  check('the version is 6.4', (await stu.evaluate(() => VERSION_NO)) === '6.4');

  // 1. Share one entry: an email, from the student's own Gmail, with a copy to them
  await go('#/entry/c1'); await stu.click('#eShare'); await sleep(400); await stu.click('#dGo'); await sleep(600);
  const g = new URL(await stu.$eval('#dMail', a => a.href)); const q = k => g.searchParams.get(k);
  check('a student with a school address is offered Gmail first, to the teacher, with a copy to the student', g.host === 'mail.google.com' && q('view') === 'cm' && q('to') === 'lim_mei@moe.edu.sg' && q('cc') === P.email, g.host + ' ' + q('to') + ' ' + q('cc'));
  check('the subject always starts [E21CC Log], and names the student', q('su').startsWith('[E21CC Log] ' + P.name) && /: GROW on Rates 1$/.test(q('su')), q('su'));
  const shown = await stu.$eval('#dMsg', d => d.innerText); check('the message to come is shown, in the template’s words', /^Dear Ms Lim,\s+Please see my GROW journal entry on Rates 1 here\.\s+Thank you for your advice, Ms Lim\.\s+Regards,\s+/.test(shown) && shown.includes(P.name), JSON.stringify(shown));
  check('the page opens with names and subject only: its words are pasted', q('body') === null && g.href.length < 400, g.href.length + ' characters');
  await stu.screenshot({path:shots('t37-send-email.png'), animations:'disabled'});
  const a1 = await axe(stu); check('the send dialog has no serious or critical accessibility issues', !a1.length, a1.join(' | '));
  await stu.click('#dMail'); await sleep(200); const sent1 = await clip(stu);
  check('one tap copies the message, with the console link in its plain words', /^Dear Ms Lim,/.test(sent1) && sent1.includes('teacher.html#/in?p=CDL1.i.'), sent1.slice(0, 120));
  await stu.click('[data-mail=outlook]'); await sleep(200);
  const o = new URL(await stu.$eval('#dMail', a => a.href)); check('Outlook opens its own compose page', o.host === 'outlook.office.com' && o.pathname === '/mail/deeplink/compose' && o.searchParams.get('cc') === P.email && o.searchParams.get('subject').startsWith('[E21CC Log]'), o.host + o.pathname);
  await stu.click('[data-mail=app]'); await sleep(200);
  const m = await stu.$eval('#dMail', a => a.getAttribute('href')); check('Mail app is an ordinary mailto link', m.startsWith('mailto:lim_mei@moe.edu.sg?cc=wei_ling_tan%40students.edu.sg&subject=') && !(await stu.$eval('#dMail', a => a.target)), m.slice(0, 90));
  check('the choice is remembered', (await stu.evaluate(() => me.prefs.mail)) === 'app');
  check('Teams and Copy link are still there', !!(await stu.$('#dTeams')) && !!(await stu.$('#dCopy')));
  await stu.click('[data-mail=gmail]'); await sleep(200);
  const link1 = tokenIn(sent1); await stu.click('#dDone'); await sleep(400);
  check('I sent it marks the entry as sent to her', await stu.evaluate(id => isSent(adultById(id), me.entries.find(e => e.id === 'c1')), LIM));

  // 2. Everything new goes in one email
  await go('#/sharing'); await stu.click(`.adult[data-a="${LIM}"] [data-sec=grow]`); await sleep(300);
  await stu.click(`.adult[data-a="${LIM}"] [data-send]`); await sleep(300); await stu.click('#dGo'); await sleep(600);
  await stu.click('[data-mail=outlook]'); await sleep(200);
  const long = new URL(await stu.$eval('#dMail', a => a.href));
  check('one email carries everything new, and its subject counts them', !long.searchParams.get('body') && long.searchParams.get('to') === 'lim_mei@moe.edu.sg' && /[5-9] journal entries$/.test(long.searchParams.get('subject')), long.searchParams.get('subject'));
  check('and so does the message', /Please see my [5-9] journal entries here\./.test(await stu.textContent('#dMsg')));
  await stu.click('#dMail'); await sleep(200); const longBody = await clip(stu);
  const inside = await stu.evaluate(async t => (await unpackCDL(t)).data.items.map(i => i.e.id).sort().join(), tokenIn(longBody)); const said = +long.searchParams.get('subject').match(/(\d+) journal entries$/)[1];
  check('the whole message is on the clipboard, with every entry the subject counts', /^Dear Ms Lim,/.test(longBody) && inside.split(',').length === said && inside.includes('c6') && !inside.includes('c1,'), inside);
  await stu.click('#dClose'); await sleep(200);
  await stu.evaluate(() => { me.prefs.mail = ''; saveDb(); });

  /* ---- the console, in a second tab of the same browser ---- */
  const con = await tab(BASE + 'teacher.html'); await stay(con);
  check('one browser holds both: the console opens in a second tab, and the student’s log is untouched', (await con.evaluate(() => Object.keys(store.items).length)) === 0 && (await stu.evaluate(() => JSON.parse(localStorage.e21cclog).profiles[me.id].entries.length)) === P.entries.length);
  await con.evaluate(() => { store.me.name = 'Ms Lim'; store.me.role = 'Subject teacher'; save(); renderInbox(); });
  const q1 = await con.textContent('#quiet summary'); await con.click('#quiet summary'); await sleep(150);
  check('Too many emails? gives the one rule’s words, and the Form for a class', /Too many emails/.test(q1) && (await con.textContent('#quietTag')) === '[E21CC Log]' && /Microsoft Form/.test(await con.textContent('#quiet')));
  await con.screenshot({path:shots('t37-console-inbox.png'), animations:'disabled'});

  // 3. The link in the email opens a third tab, which hands it to the open console: no second PIN
  const hop = await tab(BASE + 'teacher.html#/in?p=' + link1, true);
  check('an emailed link opens a tab that says it is in the console already, and asks for no PIN', /In your console/.test(await hop.textContent('#pinGate h1')) && /1 item from .* added to your Inbox/.test(await hop.textContent('#pinTaken')) && !(await hop.$('#pinGate input')), await hop.textContent('#pinGate'));
  await hop.screenshot({path:shots('t37-handed-over.png'), animations:'disabled'});
  check('and the open console has it', (await con.evaluate(() => Object.values(store.items).map(i => i.data.topic).join())) === 'Rates 1' && /Rates 1/.test(await con.textContent('#inboxList')));
  await hop.close();

  // 4. A note half typed is never drawn over when another link lands
  check('and it is open to read', (await con.$$('#inboxList .reader')).length === 1);
  await con.click('#inboxList [data-note]'); await sleep(150); await con.fill('#inboxList .noteedit textarea, #inboxList textarea[maxlength="600"]', 'What did you see change first?');
  const other = await stu.evaluate(async () => packCDL('i', {v:1, from:{name:'Aisyah Rahman', email:'aisyah@students.edu.sg', tag:await emailTag('aisyah@students.edu.sg'), groups:[]}, items:[{t:'e', e:compactEntry(Object.assign({}, me.entries[0], {id:'ax1', topic:'Moles'}))}]}));
  const hop2 = await tab(BASE + 'teacher.html#/in?p=' + other, true); await hop2.close();
  const typed = await con.evaluate(() => ({text:[...document.querySelectorAll('#inboxList textarea')].map(t => t.value).join(''), n:Object.keys(store.items).length}));
  check('a note being typed stays while another student’s work arrives', typed.text === 'What did you see change first?' && typed.n === 2, JSON.stringify(typed));
  await con.evaluate(() => { const t = [...document.querySelectorAll('#inboxList textarea')].find(x => x.value); t.parentElement.querySelector('button').click(); }); await sleep(400);
  check('and the note is kept on the entry', (await con.evaluate(() => Object.values(store.notes).flat().map(n => n.text).join())) === 'What did you see change first?');

  // 5. Two consoles open: what one saves the other takes in, so neither writes over the other
  const con2 = await tab(BASE + 'teacher.html');
  await con2.evaluate(() => { store.me.role = 'Form teacher'; return save(); }); await sleep(500);
  await con.evaluate(() => { store.me.mail = 'outlook'; return save(); }); await sleep(500);
  const both = await con2.evaluate(() => ({role:store.me.role, mail:store.me.mail, items:Object.keys(store.items).length, notes:Object.values(store.notes).flat().length}));
  check('two consoles open at once stay in step', both.role === 'Form teacher' && both.mail === 'outlook' && both.items === 2 && both.notes === 1, JSON.stringify(both));
  await con2.close();

  // 6. Many emails pasted at once: a thread, a rewritten link, a link shown twice (once cut short), stray quotes
  const mk = (n, id) => stu.evaluate(async ([n, id]) => packCDL('i', {v:1, from:{name:n, email:id + '@students.edu.sg', tag:await emailTag(id + '@students.edu.sg'), groups:['3I']}, items:[{t:'e', e:compactEntry(Object.assign({}, me.entries[0], {id, topic:'Topic ' + id}))}]}), [n, id]);
  const [t1, t2, t3, t4, t5] = await Promise.all([mk('Ben Koh', 'ben'), mk('Chloe Ng', 'chloe'), mk('Devi Nair', 'devi'), mk('Ethan Lee', 'ethan'), mk('Farah Aziz', 'farah')]);
  const url = BASE + 'teacher.html#/in?p='; const safe = 'https://apc01.safelinks.protection.outlook.com/?url=' + encodeURIComponent(url + t2) + '&data=05%7C02%7C&reserved=0';
  const note = await stu.evaluate(async () => packCDL('n', {v:1, to:'x', by:{name:'Ms Lim'}, notes:[]}));
  await con.fill('#paste', `From: Ben Koh\nSubject: [E21CC Log] Ben Koh, 3I: 1 item\n\n"Dear Ms Lim,\nHere is 1 item\n${url}${t1.slice(0, 60)}\n${url}${t1}\n\n________\nFrom: Chloe Ng\tSent: Monday\nDear Ms Lim, see ${safe}\n\nOn Monday Ms Lim wrote:\n> Open it: index.html#/note?n=${note}\n`);
  await con.click('#pasteGo'); await sleep(500);
  const p1 = await con.evaluate(() => ({msg:document.querySelector('#pasteMsg').textContent, names:Object.values(store.students).map(s => s.name)}));
  check('two students’ emails pasted together both come in; a rewritten link, a cut copy and a quoted reply do no harm', /^2 new items from 2 students\.$/.test(p1.msg) && ['Ben Koh', 'Chloe Ng'].every(n => p1.names.includes(n)), JSON.stringify(p1));
  await con.fill('#paste', 'Dear Ms Lim, thank you for the lesson.'); await con.click('#pasteGo'); await sleep(300);
  check('an email with no link says what to do', /There is no student link in that/.test(await con.textContent('#pasteMsg')));
  await con.fill('#paste', url + t3.slice(0, 200)); await con.click('#pasteGo'); await sleep(300);
  check('a link cut short says so', /cut short/.test(await con.textContent('#pasteMsg'))); await con.fill('#paste', '');

  // 7. Emails saved as files: long lines wrapped with "=", and words packed in base64
  const wrap = s => s.replace(/=/g, '=3D').replace(/(.{70})/g, '$1=\r\n');
  const eml = b => ({mimeType:'message/rfc822', buffer:Buffer.from(b)});
  await con.setInputFiles('#inFiles', [
    Object.assign({name:'one.eml'}, eml(`Subject: x\r\nContent-Type: text/plain\r\nContent-Transfer-Encoding: quoted-printable\r\n\r\n${wrap(url + t3)}\r\n`)),
    Object.assign({name:'two.eml'}, eml(`Subject: x\r\nContent-Type: text/plain\r\nContent-Transfer-Encoding: base64\r\n\r\n${Buffer.from('Dear Ms Lim,\n' + url + t4).toString('base64').replace(/(.{76})/g, '$1\r\n')}\r\n`)),
    {name:'many.txt', mimeType:'text/plain', buffer:Buffer.from('From: Farah\n' + url + t5 + '\n')}]); await sleep(700);
  const names = await con.evaluate(() => Object.values(store.students).map(s => s.name)); check('saved emails come in as files, however mail wrapped them', ['Devi Nair', 'Ethan Lee', 'Farah Aziz'].every(n => names.includes(n)), names.join(', '));

  // 8. The teacher's reply, by email
  await con.evaluate(() => { renderInbox(); window.scrollTo(0, 0); }); await sleep(300);
  const rr = new URL(await con.$eval('[data-replymail]', a => a.href)); const body = await con.evaluate(async () => (await noteLink(Object.values(store.items).map(i => i.sk).find(sk => pendingNotes(sk).length))).m.plain);
  check('a reply opens Outlook, to the student, under the same subject words', rr.host === 'outlook.office.com' && rr.searchParams.get('to') === P.email && rr.searchParams.get('subject') === '[E21CC Log] Ms Lim replied', rr.searchParams.get('subject'));
  check('it carries the note link, and says how to paste it if the log does not open', body.includes('index.html#/note?n=CDL1.n.') && /Paste from an email/.test(body) && /^Dear /.test(body));
  await con.screenshot({path:shots('t37-replies.png'), animations:'disabled'});
  const a2 = await axe(con); check('the console Inbox has no serious or critical accessibility issues', !a2.length, a2.join(' | '));
  await con.click('[data-replymail]'); await sleep(400);
  check('and the reply is copied, ready to paste', tokenIn(await clip(con)).startsWith('CDL1.n.') && /^Dear /.test(await clip(con)));
  check('opening the email marks the reply as sent', await con.evaluate(() => Object.values(store.notes).flat().every(n => n.sentAt)) && (await con.$eval('#replyCard', c => c.hidden)));

  // 9. The reply opens in a tab of its own while the Log is open in another
  await go('#/entry/c1'); check('before the reply, the entry open in the first tab has no note', !/What did you see change first/.test(await stu.textContent('#app')));
  const rep = tokenIn(body); const rt = await tab(BASE + 'index.html#/note?n=' + rep);
  check('the reply lands beside the entry', await rt.evaluate(() => location.hash === '#/entry/c1' && me.entries.find(e => e.id === 'c1').notes.length === 1), await rt.evaluate(() => location.hash)); await rt.close(); await sleep(300);
  check('the Log already open shows it too', await stu.evaluate(() => me.entries.find(e => e.id === 'c1').notes.length === 1 && /What did you see change first/.test(document.querySelector('#app').textContent)));
  await stu.evaluate(() => { me.prefs.motto = 'Kept'; saveDb(); });
  check('and saving from that tab does not write over it', await stu.evaluate(() => { const p = JSON.parse(localStorage.e21cclog).profiles[me.id]; return p.prefs.motto === 'Kept' && p.entries.find(e => e.id === 'c1').notes.length === 1; }));
  // writing in one tab while a reply lands from another
  await go('#/write/act'); await stu.evaluate(() => { draft.context = {type:'subject', name:'Chemistry'}; draft.answers.a1 = 'My units were missing in two answers.'; saveDraft(); });
  const send = (id, text, eid) => con.evaluate(async ([id, text, eid, em]) => packCDL('n', {v:1, to:await emailTag(em), by:{name:'Ms Lim', role:'Subject teacher'}, notes:[{id, eid, anchor:'entry', text, at:Date.now()}]}), [id, text, eid, P.email]);
  const r2 = await tab(BASE + 'index.html#/note?n=' + await send('n2', 'Try the units first.', 'c2')); await r2.close(); await sleep(300);
  const w = await stu.evaluate(() => ({writing:document.body.classList.contains('composing'), a:draft && draft.answers.a1, n:me.entries.find(e => e.id === 'c2').notes.length})); await stu.evaluate(() => saveDraft());
  check('an entry being written stays open, and both the draft and the reply are kept', w.writing && /units were missing/.test(w.a) && w.n === 1 && await stu.evaluate(() => { const p = JSON.parse(localStorage.e21cclog).profiles[me.id]; return !!p.drafts.act && p.entries.find(e => e.id === 'c2').notes.length === 1; }), JSON.stringify(w));
  await go('#/');
  // two tabs side by side settle: no saving back and forth
  const side = await tab(BASE + 'index.html'); await side.evaluate(() => { window.__n = 0; window.addEventListener('storage', () => window.__n++); }); await stu.evaluate(() => { me.prefs.motto = 'Settle'; saveDb(); }); await sleep(1500); const n1 = await side.evaluate(() => window.__n); await sleep(1500);
  check('two tabs side by side settle, and do not keep saving to each other', n1 <= 3 && (await side.evaluate(() => window.__n)) === n1, n1 + ' saves seen'); await side.close();

  // 10. Paste from an email, in Settings
  await go('#/settings?s=data'); await stu.click('#sPaste'); await sleep(250);
  await stu.screenshot({path:shots('t37-paste.png'), animations:'disabled'});
  await stu.click('#pGo'); await sleep(200); check('an empty paste says what to do', /There is no Log link in that/.test(await stu.textContent('#pMsg')));
  await stu.fill('#pText', url + other); await stu.click('#pGo'); await sleep(300); check('another student’s email does not come in', /Aisyah Rahman’s log, not this one/.test(await stu.textContent('#pMsg')) && !(await stu.evaluate(() => me.entries.some(e => e.id === 'ax1'))));
  await stu.fill('#pText', `Dear Wei Ling,\n\nOpen it in your E21CC Log:\n${BASE}index.html#/note?n=${await send('n3', 'Say which bond breaks.', 'c3')}\n\nMs Lim`); await stu.click('#pGo'); await sleep(500);
  check('a pasted reply lands beside its entry', await stu.evaluate(() => me.entries.find(e => e.id === 'c3').notes.length === 1) && /1 note from Ms Lim/.test(await stu.textContent('#toast')), await stu.textContent('#toast'));
  await go('#/sharing'); check('Sharing has the same way in', !!(await stu.$('#shPaste')));

  // 11. A teacher's ask is still there after a refresh
  await go('#/ask?o=' + await stu.evaluate(async () => packCDL('o', {v:1, id:'oc1', title:'After the titration', kind:'grow', ctx:{type:'subject', name:'Chemistry'}, topic:'', sids:[], teacher:{name:'Ms Lim', email:'lim_mei@moe.edu.sg'}})));
  await stu.reload(); await sleep(900); await stay(stu); await go('#/');
  check('a teacher’s ask is still on Home after a refresh', /After the titration/.test(await stu.textContent('#app')));

  /* ---- a new device ---- */
  const ctx2 = await browser.newContext({viewport:{width:1280, height:800}, permissions:['clipboard-read', 'clipboard-write']});
  const n = await tab(BASE + 'index.html#/note?n=' + rep, false, ctx2);
  check('a reply opened where there is no log says where to take it', /A teacher’s reply is waiting/.test(await n.textContent('#wReply')) && /Paste from an email/.test(await n.textContent('#wReply')));
  await n.screenshot({path:shots('t37-reply-waiting.png'), animations:'disabled'});
  await n.click('#wReplyCopy'); await sleep(200); check('and copies it whole', (await clip(n)).includes(rep));
  await n.click('#wPaste'); await n.fill('#wPasteText', body); await n.click('#wPasteGo'); await sleep(300); check('a reply alone does not start a log', /teacher’s reply/.test(await n.textContent('#wPasteMsg')) && (await n.evaluate(() => Object.keys(db.profiles).length)) === 0);
  const blank = await stu.evaluate(async () => packCDL('i', {v:1, from:{name:'Blank', tag:'x', groups:[]}, items:[{t:'e', e:{id:'b1', kind:'grow', answers:{}}}, {t:'e', e:{id:'b2', kind:'grow'}}, {t:'e', e:{id:'b3', kind:'grow', answers:{zz:'Under a name the Log does not know'}}}, {t:'e', e:null}]}));
  await n.fill('#wPasteText', url + blank); await n.click('#wPasteGo'); await sleep(300); check('an email whose entries hold no words is refused, not opened as a broken log', /There are no entries in that email/.test(await n.textContent('#wPasteMsg')) && (await n.evaluate(() => Object.keys(db.profiles).length)) === 0);
  await n.fill('#wPasteText', sent1 + '\n\n' + longBody); await n.click('#wPasteGo'); await sleep(900);
  const nd = await n.evaluate(id => ({name:me && me.name, email:me && me.email, n:me && me.entries.length, sent:me && me.entries.every(e => e.sent[id] >= version(e)), coach:me && me.entries.every(e => e.coach && e.coach.builtin && !e.fromEmail), subj:me && me.experiences.subjects.join()}), LIM);
  check('the emails a student sent bring their log back on a new device', nd.name === P.name && nd.email === P.email && nd.n >= 6 && nd.coach && nd.subj.includes('Chemistry'), JSON.stringify(nd));
  check('and nothing asks to be sent to her again', nd.sent);
  check('the reply that was waiting has landed', await n.evaluate(() => me.entries.find(e => e.id === 'c1').notes.length === 1));
  await go('#/entry/c1', n); check('an entry brought back opens like any other', /Rates 1/.test(await n.textContent('#app')) && /What did you see change first/.test(await n.textContent('#app')));

  // 12. No school email yet: asked once, and a PIN set before still opens the log
  await n.evaluate(async () => { me.email = ''; me.pin = await hashPin(me.id, '1357'); saveDb(); });
  await go('#/sharing', n); await n.fill('#addAdult [name=name]', 'Ms Lim'); await n.fill('#addAdult [name=email]', 'lim_mei@moe.edu.sg'); await n.click('#addAdult [type=submit]'); await sleep(400);
  check('with no staff list, a student adds a teacher by name and email', await n.evaluate(() => adults().some(x => x.name === 'Ms Lim' && x.role === 'Teacher' && x.email === 'lim_mei@moe.edu.sg')));
  await go('#/entry/c1', n); await n.click('#eShare'); await sleep(300);
  await n.click('#dGo'); await sleep(400); check('without a school email, sending asks for it first', /Your school email first/.test(await n.textContent('#dlgBody')));
  await n.fill('#dEmailF [name=email]', 'Wei_Ling_Tan@students.edu.sg'); await n.click('#dEmailF [type=submit]'); await sleep(500);
  check('then the email is ready, with the copy to that address', new URL(await n.$eval('#dMail', a => a.href)).searchParams.get('cc') === P.email); await n.click('#dClose');
  check('the PIN set before the email was added still opens the log', await n.evaluate(() => pinMatches(me, '1357')) && !(await n.evaluate(() => pinMatches(me, '2468'))));
  await n.evaluate(() => { me.pin = null; saveDb(); });

  /* ---- start again ---- */
  await n.evaluate(() => { localStorage.setItem('another.app', 'mine'); }); await go('#/settings?s=data', n); await n.click('#sReset'); await sleep(250);
  await n.screenshot({path:shots('t37-reset.png'), animations:'disabled'});
  check('Reset my log offers a backup first, then two ways', !!(await n.$('#rsBackup')) && !!(await n.$('#rsClear')) && !!(await n.$('#rsDelete')));
  await n.click('#rsClear'); await sleep(200); await n.click('#dNo'); await sleep(200); check('keeping it keeps it', (await n.evaluate(() => me.entries.length)) >= 6);
  await n.click('#sReset'); await sleep(200); await n.click('#rsClear'); await sleep(200); await n.click('#dYes'); await sleep(500);
  const cl = await n.evaluate(() => ({n:me.entries.length, d:Object.keys(me.drafts).length, name:me.name, email:me.email, subj:me.experiences.subjects.length, ad:Object.keys(me.shares.adults).length, h:location.hash}));
  check('Clear my entries empties the log and keeps the setup', cl.n === 0 && cl.d === 0 && cl.name === P.name && cl.email === P.email && cl.subj > 0 && cl.ad > 0 && cl.h === '#/', JSON.stringify(cl));
  await n.reload(); await sleep(800); check('and it stays cleared after a refresh', (await n.evaluate(() => me.entries.length)) === 0);
  await go('#/settings?s=data', n); await n.click('#sReset'); await sleep(200); await n.click('#rsDelete'); await sleep(200); await n.click('#dYes'); await sleep(500);
  check('Delete this log returns to the first page, and touches nothing of any other app', await n.evaluate(() => location.hash === '#/welcome' && !Object.keys(db.profiles).length && localStorage.getItem('another.app') === 'mine'));

  await con.click('#cReset'); await sleep(200); await con.screenshot({path:shots('t37-console-reset.png'), animations:'disabled'}); await con.click('#rcWork'); await sleep(200); await con.click('#dYes'); await sleep(500);
  check('Clear students’ work empties the console, keeps the teacher’s name, and leaves the student’s log in the same browser alone', await con.evaluate(() => !Object.keys(store.items).length && !Object.keys(store.students).length && !Object.keys(store.notes).length && store.me.name === 'Ms Lim') && (await stu.evaluate(() => me.entries.length)) >= P.entries.length);
  await con.reload(); await sleep(1000); check('the same PIN opens it, still empty', await con.evaluate(() => !Object.keys(store.items).length && store.me.name === 'Ms Lim'));
  // the demo's reset never reaches the real console
  await con.evaluate(() => { store.items.keep = {key:'keep', sk:'a', kind:'t', data:{}, received:1}; return save(); });
  const demo = await tab(BASE + 'teacher.html?demo=1'); await sleep(600); await demo.evaluate(() => window.__consoleClear()); await sleep(900); check('a reset in the demo leaves the real console alone', await demo.evaluate(() => !!localStorage.getItem('e21cclog.teacher') && !!localStorage.getItem('e21cclog.teacher.pin'))); await demo.close();
  await con.evaluate(() => { window.__noAutoPin = true; }); await con.addInitScript(() => { window.__noAutoPin = true; });
  await con.click('#cReset'); await sleep(200); await con.click('#rcAll'); await sleep(200); await con.click('#dYes'); await sleep(1000);
  check('Clear everything asks for a new PIN, and holds nothing', /Set a PIN/.test(await con.textContent('#pinGate h1')) && await con.evaluate(() => !localStorage.getItem('e21cclog.teacher') && !localStorage.getItem('e21cclog.teacher.pin') && !!localStorage.getItem('e21cclog')));

  console.log('ERRORS', errors.length ? errors : 'none'); if (errors.length) fails++;
  console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await browser.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL the suite stopped: ' + e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
