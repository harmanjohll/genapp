/* Studio for Beatty for Parents. With the server: sign in, roles, publishing, updates, people, insights.
   Without it (a plain static host): edit, preview and download the content file. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const app = $('#app');
const CATS = { exam: 'Examinations', hbl: 'Home learning', parents: 'For parents', event: 'Events', holiday: 'Holidays', admin: 'Day changes' };
const GROUPS = { school: 'School leaders', psg: 'Parents Support Group', alumni: 'Alumni' };
const KINDS = { video: 'Video', image: 'Infographic or picture', html: 'Interactive page (HTML)', pdf: 'Document (PDF)', link: 'Link to another site', app: 'Another app of ours, such as Paths' }, FORS = { child: 'Engage their child', school: 'Engage the school', know: 'Stay informed' };
const LKINDS = { letter: 'Letter', newsletter: 'Newsletter', notice: 'Notice' };
const STATUS = { draft: 'Draft', submitted: 'Awaiting approval', published: 'Published', returned: 'Returned' };
let SPM = { singpass: false, password: true }, newLink = '';
let csrf = '', me = null, D = null, C = null, live = false, tab = 'updates', col = 'events', tid = 1, open = -1, editing = null, tm, yr = +localStorage.getItem('bps.sy') || 0, YS = [];

const api = (r, body) => fetch('api/?r=' + r, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': csrf }, body: JSON.stringify(body) } : { cache: 'no-store' })
  .then(async x => { const j = await x.json().catch(() => null); if (!j) throw new Error('The server did not answer.'); if (!x.ok) { const e = new Error(j.error || 'Something went wrong.'); e.code = x.status; throw e; } return j; });
function toast(m) { const t = $('.toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2600); }
const when = s => s ? new Date(s).toLocaleString('en-SG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
const lead = () => !live || (me && me.role === 'leader');

/* ---------- the gate ---------- */
const FLAGS = { unknown: 'Your Singpass is not linked to a Studio account. Please ask a school leader for an invitation link.', used: 'That invitation is no longer valid. Please ask a school leader for a new one.', taken: 'Your Singpass is already linked to another Studio account.', failed: 'Sign in did not complete. Please try again.', cancelled: 'Sign in was cancelled.' };
function gate(kind, err = '') {
  $('#who').textContent = ''; const sp = SPM.singpass, pw = SPM.password;
  const spBtn = label => `<button class="btn sp" type="button" data-sp="${kind}">${label}</button>`;
  let f;
  if (kind === 'setup') f = `<h1>Set up the Studio</h1><p>This is the first visit. Create the first school leader. The setup key is in the file <code>api/data/setup-key.txt.php</code> on the server, so only someone with access to the hosting can do this.</p>
       <label>Setup key<input name="key" required autocomplete="off"></label><label>Your name<input name="name" required></label>
       ${sp ? '' : '<label>Email<input name="email" type="email" required autocomplete="username"></label><label>Password, at least 10 characters<input name="password" type="password" minlength="10" required autocomplete="new-password"></label>'}`;
  else if (kind === 'invite') f = `<h1>Welcome to the Studio</h1><p>A school leader has invited you. Log in with Singpass once to link your account; after that, Singpass is how you sign in.</p>`;
  else f = `<h1>Sign in</h1><p>For school leaders, and for our Parents Support Group and alumni contributors.</p>
       ${sp && !pw ? '' : '<label>Email<input name="email" type="email" required autocomplete="username"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label>'}`;
  const btn = kind === 'setup' ? (sp ? spBtn('Continue with Singpass') : '<button class="btn solid">Create and sign in</button>')
    : kind === 'invite' ? spBtn('Log in with Singpass')
    : (sp ? spBtn('Log in with Singpass') : '') + (sp && !pw ? '' : ' <button class="btn solid">Sign in</button>');
  app.innerHTML = `<form class="card gate form" data-gate="${kind}">${f}<p class="msgline bad" role="alert">${esc(err)}</p><div class="rowbtns">${btn}</div>${sp ? '<p class="note">Singpass confirms it is you. The Studio does not receive your NRIC.</p>' : ''}<p class="note"><a href="index.html">Go to the Parents\' Space</a></p></form>`;
  const i = $('input', app); if (i) i.focus();
}

/* ---------- content editor (the collections) ---------- */
const COLS = {
  events: { name: 'Key dates', get: () => C.events, title: x => x.t, sub: x => x.d + (x.e ? ' to ' + x.e : ''), blank: () => ({ d: '', t: 'New date', c: 'event' }),
    f: [['t', 'What is happening'], ['d', 'Date', 'date'], ['e', 'Last day, if more than one', 'date'], ['tm', 'Start time, optional', 'time'], ['te', 'End time, optional', 'time'], ['c', 'Kind', CATS], ['lv', 'Levels (leave empty for everyone)', 'lv'], ['tbc', 'To be confirmed: shows (TBC) and its footnote', 'check'], ['off', 'Students stay home: shades the day', 'check'], ['n', 'Note for parents', 'area'], ['foot', 'Footnote under the list, optional', 'area']] },
  actions: { name: 'Notices', term: 1, get: t => t.actions, title: x => x.title, sub: x => x.tag, blank: () => ({ id: 'n' + Date.now(), title: 'New notice', body: '', tag: '' }),
    f: [['title', 'Headline'], ['body', 'Detail', 'area'], ['tag', 'Short tag, e.g. By 1 Apr'], ['levels', 'Levels (leave empty for everyone)', 'lv'], ['know', 'This is to note, not to do', 'check']] },
  message: { name: 'Principal\'s message', term: 1, single: t => t, title: () => 'Message for this term', f: [['message', 'One paragraph per block; leave a blank line between paragraphs', 'paras'], ['summary', 'One line for the Reinforce at home section'], ['ask', 'Questions to ask your child, one per line', 'lines'],
    ['start', 'First day of term', 'date'], ['end', 'Last day of term', 'date'], ['week1', 'Monday of Week 1', 'date'], ['label', 'Months, e.g. January to March'], ['focus', 'Letters of the year\'s theme carried this term, one per line', 'lines']] },
  theme: { name: 'Theme', fixed: 1, get: () => [C.meta, ...C.heart], title: x => x === C.meta ? 'The year\'s theme' : `${x.k}: ${x.word || 'to come'}`, sub: x => x === C.meta ? x.frame : 'Term ' + x.term,
    fx: x => x === C.meta ? [['frame', 'The five letters, e.g. REACH'], ['theme', 'Theme, in one or two lines', 'lines'], ['note', 'A line at the top of the home page, e.g. while a new year is being prepared. Leave empty for none', 'area']]
      : [['word', 'The word this letter stands for'], ['q', 'The question it asks our students'], ['lede', 'What it means, in a sentence or two', 'area'], ['home', 'One thing to try at home, optional', 'area'], ['value', 'The DREAM value it carries, optional']] },
  letters: { name: 'Letters and newsletters', get: () => (C.letters = C.letters || []), title: x => x.title, sub: x => (LKINDS[x.kind] || '') + (x.date ? ', ' + x.date : ''), blank: () => ({ title: 'New letter', kind: 'letter', date: new Date().toLocaleDateString('en-CA'), note: '' }),
    f: [['title', 'Title'], ['kind', 'What it is', LKINDS], ['date', 'Date of the letter', 'date'], ['note', 'One line on what it is about', 'area'], ['src', 'The file: upload it below, or give an https link', 'src'], ['lv', 'Levels (leave empty for everyone)', 'lv'], ['pg', 'Sent on Parents Gateway on, optional', 'date'], ['from', 'First day parents see it here, if later than its date', 'date'], ['until', 'Last day on the home page. It stays under Letters after that. Leave empty for 45 days', 'date'], ['body', 'The text, if you would like it readable on the page. One paragraph per block', 'paras']] },
  library: { name: 'Watch and explore', get: () => C.library, title: x => x.title, sub: x => KINDS[x.kind] || '', blank: () => ({ title: 'New item', kind: 'video', src: '', for: 'know', note: '' }),
    f: [['title', 'Title'], ['kind', 'Format', KINDS], ['src', 'Address: a YouTube, Vimeo or other https link, or upload a file below', 'src'], ['for', 'Helps a parent', FORS], ['term', 'Show on this term\'s page', { '': 'No, library only', 1: 'Term 1', 2: 'Term 2', 3: 'Term 3', 4: 'Term 4' }], ['lv', 'Levels (leave empty for everyone)', 'lv'], ['note', 'One line on why it is worth a parent\'s time', 'area'], ['label', 'A plain label in place of the format, e.g. Slides from assembly. Optional'], ['from', 'First day shown, optional', 'date'], ['until', 'Last day shown, optional', 'date']] },
  guides: { name: 'Guides', get: () => (C.guides = C.guides || []), title: x => x.title, sub: x => x.walk ? 'Step by step' : 'Guide', blank: () => ({ id: 'g' + Date.now(), title: 'New guide', for: 'know', note: '', body: ['# First heading', 'A paragraph.'] }),
    f: [['title', 'Title'], ['short', 'Short name for its tile in How to, two or three words'], ['note', 'One line on why it is worth a parent\'s time', 'area'], ['for', 'Helps a parent', FORS], ['lv', 'Levels (leave empty for everyone)', 'lv'], ['term', 'Show on this term\'s page', { '': 'No, library only', 1: 'Term 1', 2: 'Term 2', 3: 'Term 3', 4: 'Term 4' }], ['walk', 'Show one heading at a time, as a step by step walk', 'check'],
      ['body', 'The guide, one line at a time. Start a line with # for a heading; 1. for a step (add | and the detail); * for a point; + icon | Name | detail for a point with an icon, such as + heart | Heart | what it means; > for a note that stands out; ~ First > Then > Last for a flow. A subject row is Name | G1 G2 G3 | note. A button is [Label](address).', 'lines'], ['keys', 'Other words parents might search for'], ['from', 'First day shown, optional', 'date'], ['until', 'Last day shown, optional', 'date']] },
  tasks: { name: 'Quick answers', get: () => C.tasks, title: x => x.q, sub: x => x.where, blank: () => ({ id: 'q' + Date.now(), g: gnames()[0] || '', q: 'New question', where: '', a: '', keys: '' }),
    fx: () => [['g', 'Topic it sits under', gmap()], ['q', 'I need to…'], ['where', 'Where to go'], ['a', 'The answer. If there is a film, only what the film does not already say', 'area'], ['tel', 'Phone number to call, optional'], ['url', 'A form or page to open, starting with https://, optional'], ['label', 'What its button says'], ['keys', 'Other words parents might search for'],
      ['steps', 'Steps for the how to film, one per line, as: Where | Words on the card | What the subtitle says. Leave empty for no film', 'lines'], ['done', 'Last card of the film, after the steps, optional', 'area'], ['video', 'A real screen recording instead of the film: upload it below (MP4), or give its path', 'src']] },
  topics: { name: 'Good to know', get: () => C.topics, title: x => x.t, sub: x => x.g, blank: () => ({ g: gnames()[0] || '', t: 'New topic', b: [''], k: '' }),
    fx: () => [['g', 'Topic it sits under', gmap()], ['t', 'Topic'], ['b', 'One paragraph per block', 'paras'], ['url', 'A page to open, starting with https://, optional'], ['label', 'What its button says'], ['k', 'Other words parents might search for']] },
  glossary: { name: 'Words we use', get: () => (C.glossary = C.glossary || []), title: x => x.t, sub: x => (x.m || '').slice(0, 60), blank: () => ({ t: 'New word', m: '', k: '' }),
    f: [['t', 'The word or short form'], ['m', 'What it means, in a sentence or two', 'area'], ['k', 'Other words parents might search for']] }
};
const gnames = () => [...new Set([...(C.groups || []).map(g => g.name), ...C.tasks.map(t => t.g), ...C.topics.map(t => t.g)])].filter(Boolean), gmap = () => Object.fromEntries(gnames().map(n => [n, n]));
const term = () => C.terms.find(t => t.id === tid);
const items = () => COLS[col].single ? [COLS[col].single(term())] : COLS[col].get(term());
function field(x, [k, label, type], i) {
  const v = x[k];
  if (type === 'lv') return `<label>${label}</label><div class="lv">${[1, 2, 3, 4, 5].map(n => `<label><input type="checkbox" data-i="${i}" data-k="${k}" data-lv="${n}" ${v && v.includes(n) ? 'checked' : ''}>Sec ${n}</label>`).join('')}</div>`;
  if (type === 'check') return `<div class="checks"><label><input type="checkbox" data-i="${i}" data-k="${k}" data-check ${v ? 'checked' : ''}>${label}</label></div>`;
  if (type === 'src') return `<label>${label}<input type="text" data-i="${i}" data-k="${k}" value="${esc(v)}"></label>${live ? `<label class="note">Upload a file (picture, PDF, MP4 or WebM video, or a single HTML page; up to 60 MB)<input type="file" data-upload="${i}" accept=".jpg,.jpeg,.png,.webp,.gif,.svg,.pdf,.mp4,.webm,.html,.htm"></label>` : '<p class="note">Uploading needs the server. Here, put the file in parents/media and type its path, e.g. media/2027/letters/term1.pdf.</p>'}`;
  if (type === 'area') return `<label>${label}<textarea data-i="${i}" data-k="${k}">${esc(v)}</textarea></label>`;
  if (type === 'paras' || type === 'lines') return `<label>${label}<textarea data-i="${i}" data-k="${k}" data-join="${type}" style="min-height:${type === 'paras' ? 220 : 120}px">${esc((v || []).join(type === 'paras' ? '\n\n' : '\n'))}</textarea></label>`;
  if (typeof type === 'object') return `<label>${label}<select data-i="${i}" data-k="${k}">${Object.entries(type).map(([a, b]) => `<option value="${a}" ${a == (v ?? '') ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
  return `<label>${label}<input type="${type || 'text'}" data-i="${i}" data-k="${k}" value="${esc(v)}"></label>`;
}
function styleFlags() {
  const bad = []; const walk = v => { if (typeof v === 'string') { if (/[\u2013\u2014]/.test(v) || (/[A-Za-z]-[A-Za-z]/.test(v.replace(/\]\([^)]*\)$/, '')) && !/^https?:/.test(v))) bad.push(v.slice(0, 60)); } else if (v && typeof v === 'object') Object.entries(v).forEach(([k, w]) => ['id', 'd', 'e', 'start', 'end', 'week1', 'updated', 'url', 'src', 'image', 'animation', 'date', 'from', 'until', 'pg', 'added'].includes(k) || walk(w)); };
  walk(C); return bad;
}
const dirty = () => live && D && JSON.stringify(C) !== JSON.stringify(D.content);
const uniq = a => [...new Set(a)].sort();
function viewContent() {
  const c = COLS[col], list = items(), bad = styleFlags(), n = term().actions.length;
  return `<div class="cols two"><div>
    ${YS.length > 1 || live ? `<div class="chips">${YS.map(y => `<button class="chip" data-year="${y}" aria-pressed="${y === C.meta.year}">${y}</button>`).join('')}${YS.includes(C.meta.year + 1) || !YS.includes(C.meta.year) ? '' : `<button class="chip" data-do="nextyear">Start ${C.meta.year + 1}</button>`}</div>` : ''}
    <div class="chips">${Object.entries(COLS).map(([k, x]) => `<button class="chip" data-col="${k}" aria-pressed="${k === col}">${x.name}</button>`).join('')}</div>
    ${c.term ? `<div class="chips">${C.terms.map(t => `<button class="chip" data-term="${t.id}" aria-pressed="${t.id === tid}">Term ${t.id}</button>`).join('')}</div>` : ''}
    <div class="bar" style="margin:12px 0">${c.single || c.fixed ? '' : '<button class="btn solid" data-do="add">Add</button>'}<span class="sp"></span>
      ${live ? `<input id="pubnote" placeholder="What changed? (optional)" style="font:inherit;padding:8px 12px;border:1.500px solid var(--line);border-radius:99px;min-width:200px"><button class="btn solid" data-do="publish" ${dirty() ? '' : 'disabled'}>Publish to parents</button>` : ''}
      <button class="btn" data-do="download">Download file</button><button class="btn warn" data-do="discard">Discard draft</button></div>
    <p class="msgline ${dirty() ? 'bad' : 'ok'}" id="pubmsg">${live ? (dirty() ? 'You have changes that parents cannot see yet.' : D.v ? `Parents see version ${D.v}, published ${when(D.at)} by ${esc(D.by)}.` : `${C.meta.year} has not been published yet.`) : 'No server here: download the content file and replace parents/content/' + C.meta.year + '.json to publish. If a date changed, the calendar files need making again (node parents/tools/calendar.mjs).'}</p>
    ${bad.length ? `<p class="flag"><b>House style:</b> ${bad.length} ${bad.length === 1 ? 'entry has' : 'entries have'} a hyphen or dash. First: "${esc(bad[0])}…"</p>` : ''}
    ${col === 'actions' && n > 7 ? `<p class="flag">Term ${tid} has ${n} notices. Parents read the first few; consider keeping it to seven.</p>` : ''}
    <div id="list">${list.map((x, i) => `<details class="card item" data-i="${i}" ${c.single || i === open ? 'open' : ''}><summary>${esc(c.title(x))}<small>${esc(c.sub ? c.sub(x) || '' : '')}</small></summary><div class="form">${(c.fx ? c.fx(x) : c.f).map(f => field(x, f, i)).join('')}
      ${c.single || c.fixed ? '' : `<div class="rowbtns"><button class="btn" data-up="${i}">Move up</button><button class="btn warn" data-del="${i}">Remove</button></div>`}</div></details>`).join('') || '<p class="empty">Nothing here yet. Add the first one.</p>'}</div>
    ${live && D.versions && D.versions.length ? `<div class="card panel" style="margin-top:20px"><h2>History</h2><table>${D.versions.slice(0, 12).map(v => `<tr><td>Version ${v.v}</td><td>${when(v.at)}</td><td>${esc(v.by)}</td><td>${esc(v.note || '')}</td><td>${v.v === D.v ? '<span class="pill published">Live</span>' : `<button class="linkbtn" data-restore="${v.v}" style="padding:0">Bring back</button>`}</td></tr>`).join('')}</table><p class="note">Bringing back a version loads it as your draft. Parents see it only after you publish.</p></div>` : ''}
  </div>
  <div class="pv"><div class="bar" style="margin-bottom:8px"><b>Phone preview of your draft</b><span class="sp"></span><select id="pvview"><option value="term">Now</option><option value="year">Calendar</option><option value="letters">Letters</option><option value="howto">How to</option><option value="find">Search</option><option value="heart">Theme</option></select><input type="date" id="pvdate" title="Preview as if today were"></div><iframe id="pv" title="Preview"></iframe></div></div>`;
}
function saveDraft() { const fr = [...(C.meta.frame || '')]; if (fr.length === C.heart.length && new Set(fr).size === fr.length && fr.some((k, i) => k !== C.heart[i].k)) { const old = C.heart.map(h => h.k); C.heart.forEach((h, i) => { h.k = fr[i]; }); C.terms.forEach(t => { t.focus = t.focus.map(k => fr[old.indexOf(k)] || k); }); }
  C.heart.forEach(h => { const t = C.terms.find(t => (t.focus || []).includes(h.k)); if (t) h.term = t.id; }); localStorage.setItem('bps.draft', JSON.stringify(C)); clearTimeout(tm); tm = setTimeout(preview, 500); const b = $('[data-do=publish]'); if (b) { b.disabled = !dirty(); const m = $('#pubmsg'); m.className = 'msgline ' + (dirty() ? 'bad' : 'ok'); if (dirty()) m.textContent = 'You have changes that parents cannot see yet.'; } }
function preview() { const f = $('#pv'); if (!f) return; const d = $('#pvdate').value; f.src = `index.html?draft=1${d ? '&on=' + d : ''}&r=${Date.now()}#${$('#pvview').value}`; }

/* ---------- updates ---------- */
function viewUpdates() {
  const ups = D.updates, order = { submitted: 0, returned: 1, draft: 2, published: 3 };
  const list = [...ups].sort((a, b) => order[a.status] - order[b.status] || (b.at || b.created).localeCompare(a.at || a.created));
  const e = editing, isLead = lead();
  const form = e ? `<form class="card form" data-upform style="margin-bottom:16px"><h2 style="font-size:1.15rem">${e.id ? 'Edit this piece' : 'Write a new piece'}</h2>
      ${e.status === 'returned' && e.note ? `<p class="flag"><b>Returned with a note:</b> ${esc(e.note)}</p>` : ''}
      <label>Headline<input name="title" required maxlength="120" value="${esc(e.title)}"></label>
      <label>The message. Leave a blank line between paragraphs. Parents see the first paragraph upfront<textarea name="body" required style="min-height:170px">${esc((e.body || []).join('\n\n'))}</textarea></label>
      <div class="pair"><label>Signed as<input name="byline" maxlength="100" value="${esc(e.byline || me.name)}" placeholder="Name and role"></label><label>Stop showing after (optional)<input name="until" type="date" value="${esc(e.until || '')}"></label></div>
      <label>For which levels (leave empty for everyone)</label><div class="lv">${[1, 2, 3, 4, 5].map(n => `<label><input type="checkbox" name="lv" value="${n}" ${(e.levels || []).includes(n) ? 'checked' : ''}>Sec ${n}</label>`).join('')}</div>
      ${isLead ? `<div class="pair"><label>Speaking as<select name="group">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}" ${k === (e.group || me.group) ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label>Note to the writer, if returning<input name="note" maxlength="300" value="${esc(e.note || '')}"></label></div>
      <div class="checks"><label><input type="checkbox" name="pin" ${e.pin ? 'checked' : ''}>Pin to the top</label><label><input type="checkbox" name="urgent" ${e.urgent ? 'checked' : ''}>Urgent: show as a red banner on every page</label><label><input type="checkbox" name="notify">Notify parents who have turned notifications on</label></div><p class="note">A notification is a nudge to open this site. Anything that needs a reply or an acknowledgement still goes out through Parents Gateway.</p>` : ''}
      <p class="msgline bad" role="alert"></p>
      <div class="rowbtns">${isLead ? `<button class="btn solid" name="go" value="published">${e.status === 'published' ? 'Save changes' : e.status === 'submitted' ? 'Approve and publish' : 'Publish to parents'}</button>${e.id && e.byId !== me.id && e.status !== 'published' ? '<button class="btn" name="go" value="returned">Return to writer</button>' : ''}<button class="btn" name="go" value="draft">${e.status === 'published' ? 'Take down to draft' : 'Save as draft'}</button>`
        : `<button class="btn solid" name="go" value="submitted">Send for approval</button><button class="btn" name="go" value="draft">Save as draft</button>`}
        <button class="btn" type="button" data-do="cancel">Cancel</button>${e.id ? '<span class="sp" style="flex:1"></span><button class="btn warn" type="button" data-do="delupdate">Remove</button>' : ''}</div></form>` : '';
  return `<div style="max-width:820px">${form || `<div class="bar" style="margin-bottom:14px"><button class="btn solid" data-do="newupdate">Write a new piece</button><span class="note">${isLead ? 'Updates appear on the home page and under Voices. Urgent ones show as a banner.' : 'Your pieces go to a school leader for approval before parents see them.'}</span></div>`}
    ${list.map(u => `<div class="card item"><summary style="cursor:default"><span><span class="pill ${u.status}">${STATUS[u.status]}</span> ${u.urgent ? '<span class="pill urg">Urgent</span>' : ''} ${u.pin ? '<span class="pill">Pinned</span>' : ''}<br>${esc(u.title)}</span><small>${GROUPS[u.group]} · ${esc(u.by)} · ${when(u.at || u.created)} &nbsp;<button class="btn" data-edit="${u.id}">${isLead && u.status === 'submitted' ? 'Review' : 'Open'}</button></small></summary></div>`).join('') || (form ? '' : '<p class="empty">No pieces yet.</p>')}</div>`;
}

/* ---------- people ---------- */
function viewPeople() {
  const e = editing;
  const form = e ? `<form class="card form" data-userform style="margin-bottom:16px"><h2 style="font-size:1.15rem">${e.id ? 'Change this person' : 'Add a person'}</h2>
    <div class="pair"><label>Name<input name="name" required value="${esc(e.name || '')}"></label><label>${D.singpass.password ? 'Email, used to sign in' : 'Email, optional'}<input name="email" type="email" ${D.singpass.password ? 'required' : ''} value="${esc(e.email || '')}"></label></div>
    <div class="pair"><label>Role<select name="role"><option value="contributor" ${e.role !== 'leader' ? 'selected' : ''}>Contributor: writes, a leader approves</option><option value="leader" ${e.role === 'leader' ? 'selected' : ''}>School leader: publishes and manages</option></select></label>
    <label>Speaks for<select name="group">${Object.entries(GROUPS).map(([k, v]) => `<option value="${k}" ${k === e.group ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    ${D.singpass.password ? `<label>${e.id ? 'New password (leave empty to keep the current one)' : 'First password, at least 10 characters. Share it in person; they can change it after signing in'}<input name="password" type="text" minlength="10" ${e.id ? '' : 'required'} autocomplete="off"></label>` : ''}
    ${D.singpass.on && !e.id ? '<p class="note">Saving creates an invitation link, valid for 7 days. Send it to this person; they log in with Singpass once to link their account.</p>' : ''}
    ${e.id ? `<div class="checks"><label><input type="checkbox" name="active" ${e.active ? 'checked' : ''}>Can sign in</label>${D.singpass.on ? '<label><input type="checkbox" name="invite">Issue a new invitation link (removes their current Singpass link)</label>' : ''}</div>` : ''}
    <p class="msgline bad" role="alert"></p><div class="rowbtns"><button class="btn solid">Save</button><button class="btn" type="button" data-do="cancel">Cancel</button></div></form>` : `<div class="bar" style="margin-bottom:14px"><button class="btn solid" data-do="newuser">Add a person</button></div>`;
  const link = newLink ? `<div class="card panel" style="margin-bottom:16px;border-left:5px solid #FFE200"><h2>Invitation link</h2><p>Send this to the person privately. It works once, for 7 days, and is not shown again.</p><output class="linkout">${esc(newLink)}</output><div class="rowbtns"><button class="btn" data-do="copylink">Copy link</button><button class="btn" data-do="donelink">Done</button></div></div>` : '';
  const sps = u => !D.singpass.on ? '' : u.linked ? ' <span class="pill published">Singpass linked</span>' : u.invited ? ' <span class="pill submitted">Invitation sent</span>' : ' <span class="pill">Not linked</span>';
  return `<div style="max-width:820px">${link}${form}<div class="card panel"><table><tr><th>Name</th><th>Email</th><th>Role</th><th>Speaks for</th><th></th></tr>${D.users.map(u => `<tr><td>${esc(u.name)}${sps(u)}${u.active ? '' : ' <span class="pill returned">Cannot sign in</span>'}</td><td>${esc(u.email)}</td><td>${u.role === 'leader' ? 'School leader' : 'Contributor'}</td><td>${GROUPS[u.group]}</td><td><button class="linkbtn" style="padding:0" data-user="${u.id}">Change</button></td></tr>`).join('')}</table></div></div>`;
}

/* ---------- insights ---------- */
function viewInsights() {
  const I = D.insights, opens = Object.entries(I.opens), max = Math.max(1, ...opens.map(o => o[1])), total = opens.reduce((a, o) => a + o[1], 0);
  const titles = {}; D.content.terms.forEach(t => t.actions.forEach(a => titles[a.id] = [a.title, t.id]));
  const noted = Object.entries(I.noted).filter(([id]) => titles[id]).sort((a, b) => b[1] - a[1]);
  const byTerm = {}; I.pulse.forEach(p => { const k = p.term || 0; byTerm[k] = byTerm[k] || [0, 0, 0, 0]; byTerm[k][p.score]++; });
  const notes = I.pulse.filter(p => p.note);
  return `<div style="max-width:900px"><div class="stats"><div class="card stat"><b>${total}</b><span>opens in the last ${opens.length} days</span></div><div class="card stat"><b>${I.pulse.length}</b><span>responses to "Was this useful?"</span></div><div class="card stat"><b>${D.singpass.on ? I.accounts : I.synced}</b><span>${D.singpass.on ? 'parents signed in with Singpass' : 'families carrying their choices between devices'}</span></div><div class="card stat"><b>${D.updates.filter(u => u.status === 'submitted').length}</b><span>pieces awaiting approval</span></div></div>
    <p class="note" style="margin-bottom:14px">Every figure here is anonymous. The space stores no parent's NRIC, name, contact or device identity.</p>
    <div class="card panel"><h2>Opens, day by day</h2>${opens.length ? `<div class="spark">${opens.map(([d, n]) => `<div style="height:${n / max * 100}%" title="${d}: ${n}"></div>`).join('')}</div>` : '<p class="note">No visits recorded yet.</p>'}</div>
    <div class="card panel"><h2>Notices parents have ticked</h2>${noted.length ? `<table><tr><th>Notice</th><th>Term</th><th style="text-align:right">Families</th></tr>${noted.map(([id, n]) => `<tr><td>${esc(titles[id][0])}</td><td>${titles[id][1]}</td><td class="n">${n}</td></tr>`).join('')}</table>` : '<p class="note">No ticks yet.</p>'}</div>
    <div class="card panel"><h2>Was the guide useful?</h2>${Object.keys(byTerm).length ? `<table><tr><th>Term</th><th style="text-align:right">Yes</th><th style="text-align:right">Somewhat</th><th style="text-align:right">Not yet</th></tr>${Object.entries(byTerm).map(([t, s]) => `<tr><td>Term ${t}</td><td class="n">${s[3]}</td><td class="n">${s[2]}</td><td class="n">${s[1]}</td></tr>`).join('')}</table>` : '<p class="note">No responses yet.</p>'}
      ${notes.length ? `<h2 style="margin-top:16px">What parents said</h2><table>${notes.slice(0, 40).map(p => `<tr><td style="white-space:nowrap">${p.at} · Term ${p.term}</td><td>${esc(p.note)}</td></tr>`).join('')}</table>` : ''}</div>
    <div class="card panel"><h2>Recent activity in the Studio</h2><table>${D.audit.map(a => `<tr><td style="white-space:nowrap">${when(a.at)}</td><td>${esc(a.by)}</td><td>${esc(a.what)}</td></tr>`).join('')}</table></div></div>`;
}
function viewAccess() {
  const A = D.settings, P = D.singpass, I = D.insights, mem = A.access === 'members';
  return `<div style="max-width:820px">
    <div class="card panel"><h2>Who may read Beatty for Parents</h2>
      <div class="choice"><label><input type="radio" name="access" value="open" ${mem ? '' : 'checked'}><span><b>Anyone with the address</b>Parents read at once. Singpass, where set up, is offered so that their saved choices follow them between devices.</span></label>
      <label><input type="radio" name="access" value="members" ${mem ? 'checked' : ''} ${P.on ? '' : 'disabled'}><span><b>Beatty parents only</b>A parent logs in with Singpass, then enters the parents' code once. ${P.on ? '' : 'Needs Singpass to be set up first.'}</span></label></div>
      <p class="note">Singpass proves a person is who they say they are; it cannot say whose parent they are. The parents' code, sent through Parents Gateway, is what ties a Singpass login to Beatty. No list of parents or NRICs is kept here.</p></div>
    ${P.on ? `<div class="card panel"><h2>The parents' code</h2>${A.join ? `<output class="linkout" style="font-size:1.2rem;text-align:center">${esc(A.join)}</output>` : '<p class="note">No code yet. One is created when you limit the space to Beatty parents.</p>'}
      <p><b>${I.members}</b> ${I.members === 1 ? 'parent has' : 'parents have'} entered the current code. <b>${I.accounts}</b> have signed in with Singpass.</p>
      <div class="rowbtns"><button class="btn" data-do="newcode">Change the code</button><button class="btn warn" data-do="clearmembers">Ask every parent to enter the code again</button></div>
      <p class="note">Changing the code does not remove parents who are already in. Asking everyone to enter it again does: do this at the start of each year, after the new code has gone out.</p></div>` : ''}
    <div class="card panel"><h2>Singpass</h2><p>${P.on ? `<span class="pill published">Set up</span> Client <code>${esc(P.client)}</code> at <code>${esc(P.issuer)}</code>` : '<span class="pill returned">Not set up</span> Until it is, staff sign in with a password and parents are not asked to sign in.'}</p>
      <p class="note">To register this site in the Singpass Developer Portal, give these two addresses. Then put the client ID and the Singpass address into <code>api/config.php</code>. The steps are in SERVER.md.</p>
      <table><tr><td>Redirect URL</td><td><code>${esc(P.redirect)}</code></td></tr><tr><td>JWKS URL</td><td><code>${esc(P.jwks)}</code></td></tr><tr><td>Scope</td><td><code>openid</code> only</td></tr></table></div></div>`;
}
function viewAccount() {
  if (!D.singpass.password) return `<div style="max-width:520px"><div class="card panel"><h2>Your account</h2><p>You sign in with Singpass. There is no password to keep.</p></div><div class="bar" style="margin-top:16px"><button class="btn warn" data-do="logout">Sign out</button></div></div>`;
  return `<div style="max-width:520px"><form class="card form" data-pwform><h2 style="font-size:1.15rem">Change your password</h2><label>Current password<input name="old" type="password" required autocomplete="current-password"></label><label>New password, at least 10 characters<input name="new" type="password" minlength="10" required autocomplete="new-password"></label><p class="msgline" role="alert"></p><div class="rowbtns"><button class="btn solid">Change password</button></div></form>
    <div class="bar" style="margin-top:16px"><button class="btn warn" data-do="logout">Sign out</button></div></div>`;
}

/* ---------- frame ---------- */
function draw() {
  const tabs = !live ? [['content', 'Content']] : lead() ? [['updates', 'Updates'], ['content', 'Content'], ['people', 'People'], ['access', 'Access'], ['insights', 'Insights'], ['account', 'Account']] : [['updates', 'My pieces'], ['account', 'Account']];
  if (!tabs.some(t => t[0] === tab)) tab = tabs[0][0];
  const waiting = live && lead() ? D.updates.filter(u => u.status === 'submitted').length : 0;
  $('#who').textContent = live ? `${me.name} · ${me.role === 'leader' ? 'School leader' : GROUPS[me.group]}` : 'Working without a server';
  app.innerHTML = `<div class="nav">${tabs.map(([k, l]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${l}${k === 'updates' && waiting ? `<i>${waiting}</i>` : ''}${k === 'content' && dirty() ? '<i>●</i>' : ''}</button>`).join('')}</div>` +
    ({ updates: viewUpdates, content: viewContent, people: viewPeople, access: viewAccess, insights: viewInsights, account: viewAccount })[tab]();
  if (tab === 'content') preview();
}
async function refresh() { D = await api('staff' + (yr ? '&y=' + yr : '')); me = D.user; YS = D.years || [D.content.meta.year]; let d = localStorage.getItem('bps.draft'), base = +localStorage.getItem('bps.draftv'); d = d && JSON.parse(d);
  if (d && !YS.includes(d.meta.year) && d.meta.year === yr) { D.content = null; D.v = 0; D.versions = []; C = d; YS = uniq([...YS, yr]); } else C = d && base === D.v && d.meta.year === D.content.meta.year ? d : structuredClone(D.content);
  C.library = C.library || []; if (D.content) D.content.library = D.content.library || []; localStorage.setItem('bps.draft', JSON.stringify(C)); localStorage.setItem('bps.draftv', D.v); }

/* ---------- events ---------- */
document.addEventListener('input', e => {
  const el = e.target; if (el.dataset.i == null || el.type === 'file') return; const x = items()[+el.dataset.i], k = el.dataset.k;
  if (el.dataset.lv) { const s = new Set(x[k] || []); el.checked ? s.add(+el.dataset.lv) : s.delete(+el.dataset.lv); s.size ? x[k] = [...s].sort() : delete x[k]; }
  else if (el.dataset.check != null) { el.checked ? x[k] = true : delete x[k]; }
  else if (el.dataset.join) x[k] = el.value.split(el.dataset.join === 'paras' ? /\n\s*\n/ : /\n/).map(s => s.trim()).filter(Boolean);
  else if (el.dataset.upload != null) return;
  else if (el.value === '' && ['e', 'tm', 'te', 'foot', 'tel', 'term', 'note', 'from', 'until', 'pg', 'label', 'src'].includes(k) && !(k === 'src' && col === 'library') && x !== C.meta) delete x[k]; else x[k] = k === 'frame' ? el.value.toUpperCase().replace(/[^A-Z]/g, '') : el.value;
  saveDraft();
});
document.addEventListener('change', async e => {
  if (e.target.id === 'pvview' || e.target.id === 'pvdate') preview();
  if (e.target.dataset.upload != null && e.target.files[0]) { const el = e.target, f = el.files[0], x = items()[+el.dataset.upload];
    if (f.size > 60 * 1048576) return toast('That file is over 60 MB. A long video is better placed on YouTube and linked here.');
    try { toast('Uploading…'); const fd = new FormData(); fd.append('file', f); const r = await fetch('api/?r=media.upload', { method: 'POST', headers: { 'X-CSRF': csrf }, body: fd }), j = await r.json().catch(() => null); if (!r.ok || !j) throw new Error(j && j.error || 'The upload did not go through.');
      x.src = j.src; if (col === 'library') x.kind = j.kind; if (!x.title || x.title === 'New item' || x.title === 'New letter') x.title = j.name; open = +el.dataset.upload; saveDraft(); draw(); toast('Uploaded. Publish to let parents see it.'); } catch (z) { toast(z.message); } }
  if (e.target.name === 'access' && e.target.type === 'radio') { const v = e.target.value; try { if (v === 'members' && !confirm('Limit the space to Beatty parents? Every parent will need to log in with Singpass and enter the parents\' code before they can read anything.')) return draw(); await api('settings.save', { access: v }); await refresh(); draw(); toast(v === 'members' ? 'Only Beatty parents can read now.' : 'Anyone with the address can read now.'); } catch (x) { toast(x.message); draw(); } }
});
document.addEventListener('toggle', e => { if (e.target.matches && e.target.matches('#list .item') && e.target.open) open = +e.target.dataset.i; }, true);
document.addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
  try {
    if (d.sp) { const f = t.closest('form'), v = Object.fromEntries(new FormData(f)); if (d.sp === 'setup' && !f.reportValidity()) return; t.disabled = true;
      try { location.href = (await api('sp.begin', { as: d.sp === 'login' ? 'staff' : d.sp, key: v.key, name: v.name, token: new URLSearchParams(location.search).get('invite') })).url; } catch (x) { t.disabled = false; $('.msgline', f).textContent = x.message; } return; }
    if (d.do === 'copylink') { await navigator.clipboard.writeText(newLink); return toast('Link copied'); }
    if (d.do === 'donelink') { newLink = ''; return draw(); }
    if (d.do === 'newcode') { if (confirm('Change the parents\' code? Parents already in stay in; new parents will need the new code.')) { await api('settings.save', { newcode: true }); await refresh(); draw(); } return; }
    if (d.do === 'clearmembers') { if (confirm('Ask every parent to enter the code again? Send the code through Parents Gateway first.')) { await api('settings.save', { clear: true }); await refresh(); draw(); } return; }
    if (d.tab) { tab = d.tab; editing = null; draw(); }
    else if (d.col) { col = d.col; open = -1; draw(); }
    else if (d.year) { if (+d.year === C.meta.year || (dirty() && !confirm('You have changes to ' + C.meta.year + ' that are not published. Leave them behind?'))) return; yr = +d.year; localStorage.setItem('bps.sy', yr); localStorage.removeItem('bps.draft'); open = -1; live ? await refresh() : await loadStatic(true); draw(); }
    else if (d.do === 'nextyear') { const y = C.meta.year + 1; if (!confirm(`Start ${y} from ${C.meta.year}? Quick answers, Good to know and Words we use are carried over for you to review. Dates, notices, messages and the theme start empty. Parents see nothing until you publish.`)) return;
      const shift = s => { const t = new Date(s + 'T12:00'); t.setDate(t.getDate() + 364); return t.toISOString().slice(0, 10); };
      C = { ...structuredClone(C), events: [], voices: [], library: [], letters: [] }; C.meta = { ...C.meta, year: y, theme: [''], note: `${y} is being prepared.` };
      C.heart.forEach(h => { h.word = ''; h.q = ''; h.lede = ''; h.threads = []; delete h.home; delete h.value; }); delete C.meta.idea; delete C.meta.terms;
      C.terms.forEach(t => { t.start = shift(t.start); t.end = shift(t.end); t.week1 = shift(t.week1); t.message = ['To be written.']; t.actions = []; t.ask = []; t.summary = ''; t.home = t.home.filter(b => ['sss', 'tunein', 'breathing', 'grounding', 'study'].includes(b.type)); });
      yr = y; localStorage.setItem('bps.sy', y); YS = uniq([...YS, y]); if (live) { D.content = null; D.v = 0; D.versions = []; localStorage.setItem('bps.draftv', 0); } tid = 1; col = 'theme'; saveDraft(); draw(); toast(`${y} is your draft. Set the term dates first.`); }
    else if (d.term) { tid = +d.term; open = -1; draw(); }
    else if (d.del != null) { if (confirm('Remove this entry?')) { items().splice(+d.del, 1); open = -1; saveDraft(); draw(); } }
    else if (d.up != null) { const i = +d.up, a = items(); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; open = i - 1; saveDraft(); draw(); } }
    else if (d.edit) { editing = structuredClone(D.updates.find(u => u.id === d.edit)); draw(); scrollTo(0, 0); }
    else if (d.user) { editing = structuredClone(D.users.find(u => u.id === d.user)); draw(); scrollTo(0, 0); }
    else if (d.restore) { const v = await api('content.version&v=' + d.restore); C = v.content; saveDraft(); draw(); toast(`Version ${d.restore} is now your draft. Publish to make it live.`); }
    else if (d.do === 'add') { items().unshift(COLS[col].blank()); open = 0; saveDraft(); draw(); }
    else if (d.do === 'download') { C.events.sort((a, b) => a.d.localeCompare(b.d)); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(C, null, 2)], { type: 'application/json' })); a.download = C.meta.year + '.json'; a.click(); }
    else if (d.do === 'discard') { if (confirm('Discard your draft and return to what parents see now?')) { localStorage.removeItem('bps.draft'); live ? await refresh() : await loadStatic(true); draw(); } }
    else if (d.do === 'publish') { t.disabled = true; C.events.sort((a, b) => a.d.localeCompare(b.d)); await api('content.publish', { content: C, base: D.v, note: $('#pubnote').value }); yr = C.meta.year; localStorage.removeItem('bps.draft'); await refresh(); draw(); toast('Published. Parents see it now.'); }
    else if (d.do === 'newupdate') { editing = { title: '', body: [], levels: [], group: me.group, status: 'draft' }; draw(); }
    else if (d.do === 'newuser') { editing = { role: 'contributor', group: 'psg', active: true }; draw(); }
    else if (d.do === 'cancel') { editing = null; draw(); }
    else if (d.do === 'delupdate') { if (confirm('Remove this piece for good?')) { await api('update.delete', { id: editing.id }); editing = null; await refresh(); draw(); } }
    else if (d.do === 'logout') { await api('logout', {}); me = null; localStorage.removeItem('bps.draft'); localStorage.removeItem('bps.draftv'); gate('login'); }
  } catch (x) { if (x.code === 401) { localStorage.removeItem('bps.draft'); localStorage.removeItem('bps.draftv'); return gate('login', 'Please sign in again.'); } toast(x.message); const m = $('#pubmsg'); if (m && d.do === 'publish') { m.className = 'msgline bad'; m.textContent = x.message; } }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); let sent; const f = e.target, v = Object.fromEntries(new FormData(f)), msg = $('.msgline', f), go = e.submitter && e.submitter.value;
  try {
    if (f.dataset.gate) { const r = await api(f.dataset.gate, v); csrf = r.csrf; me = r.user; live = true; await refresh(); draw(); }
    else if (f.matches('[data-upform]')) {
      await api('update.save', { id: editing.id, title: v.title, body: v.body.split(/\n\s*\n/), byline: v.byline, until: v.until, levels: $$('[name=lv]:checked', f).map(x => +x.value), group: v.group, note: v.note, pin: !!v.pin, urgent: !!v.urgent, notify: !!v.notify, status: go }).then(r => { sent = r && r.notified; });
      editing = null; await refresh(); draw(); toast({ published: 'Published. Parents see it now.' + (sent != null ? ` Notified ${sent} ${sent === 1 ? 'device' : 'devices'}.` : ''), submitted: 'Sent to a school leader for approval.', returned: 'Returned to the writer.', draft: 'Saved as a draft.' }[go]);
    }
    else if (f.matches('[data-userform]')) { const r = await api('user.save', { ...v, invite: !!v.invite, id: editing.id, active: editing.id ? !!v.active : true }); newLink = r.link || ''; editing = null; await refresh(); draw(); toast('Saved.'); }
    else if (f.matches('[data-pwform]')) { await api('password', v); f.reset(); msg.className = 'msgline ok'; msg.textContent = 'Your password is changed.'; }
  } catch (x) { if (msg) { msg.className = 'msgline bad'; msg.textContent = x.message; } else toast(x.message); }
});
addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });

/* ---------- start ---------- */
async function loadStatic(fresh) { const d = !fresh && localStorage.getItem('bps.draft'); try { YS = (await (await fetch('content/years.json', { cache: 'no-cache' })).json()).years; } catch { YS = [2026]; }
  if (!YS.includes(yr)) yr = YS.includes(new Date().getFullYear()) ? new Date().getFullYear() : YS[YS.length - 1];
  C = d && JSON.parse(d).meta.year === yr ? JSON.parse(d) : await (await fetch(`content/${yr}.json`, { cache: 'no-cache' })).json(); C.library = C.library || []; localStorage.setItem('bps.draft', JSON.stringify(C)); }
(async () => {
  let m; try { m = await api('me'); } catch { m = null; }
  if (!m) { live = false; tab = 'content'; await loadStatic(); return draw(); }
  live = true; csrf = m.csrf || ''; SPM = { singpass: !!m.singpass, password: m.password !== false };
  const q = new URLSearchParams(location.search), flag = q.get('signin'), inv = q.get('invite');
  if (flag) history.replaceState(null, '', location.pathname);
  if (m.setup) return gate('setup', flag && flag !== 'ok' ? FLAGS[flag] || FLAGS.failed : '');
  if (!m.user) return gate(inv ? 'invite' : 'login', flag && flag !== 'ok' ? FLAGS[flag] || FLAGS.failed : '');
  if (inv) history.replaceState(null, '', location.pathname);
  me = m.user; await refresh(); draw();
})();
})();
