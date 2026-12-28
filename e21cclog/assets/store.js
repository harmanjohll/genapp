/* ==================================================================
   Storage and transport seam for the E21CC Log.

   The Log lives at e21cclog/, an address that stays the same from version
   to version, under one lasting key. Later versions change the data in
   place, through migrateDb on open. The older versions are kept read only
   in e21cclog/legacy/; nothing is copied from them.

   Phase 1 (now): LocalStore keeps the log in this browser; FormsTransport
   sends chosen items to an adult's Microsoft or Google Form; share and note
   links carry items and margin notes as CDL payloads.

   Phase 2 (after MOE IT clears it): OneDriveStore and GraphTransport take
   the same shapes, so screens do not change. See PHASE2-REQUEST.md.
   Needs core.js loaded first.
   ================================================================== */
'use strict';

const DB_KEY = 'e21cclog';
/* A fresh start, once per browser: before any students, every log made while testing goes, with the
   older versions' logs and the teacher console's items. Only the Log's own keys are removed: other
   pages on this site keep theirs. Changing FRESH_START would clear every log again, so it stays. */
const FRESH_START = '2026-11-01';
const FRESH_KEYS = ['e21cclog', 'e21cclog.teacher', 'cdl.logsv3', 'cdl.logsv2', 'cdl.v2', 'logs.v1', 'logs.teacher.logsv3', 'logs.teacher.logsv2', 'logs.teacher.v2', 'logs.teacher.v1'];
(function freshStart(){
  try{
    if (localStorage.getItem('e21cclog.fresh') === FRESH_START) return;
    for (const k of FRESH_KEYS) localStorage.removeItem(k);
    localStorage.setItem('e21cclog.fresh', FRESH_START);
    try{ sessionStorage.removeItem('e21cclog.open'); }catch{}
  }catch{}
})();

const LocalStore = {
  guest:false,
  open(){
    if (this.guest) return migrateDb({});
    try{
      const cur = localStorage.getItem(DB_KEY);
      if (cur) return migrateDb(JSON.parse(cur));
    }catch{}
    return migrateDb({});
  },
  save(db){ if (this.guest) return true; try{ localStorage.setItem(DB_KEY, JSON.stringify(db)); return true; }catch{ return false; } },
  exportProfile(p){ return JSON.stringify({app:'cdl', schemaVersion:2, exported:new Date().toISOString(), profile:p}, null, 2); },
  /* Reads a v2 export, a Learning Log v1 export, or a bare profile. */
  parseImport(text){ const d = JSON.parse(text); const p = d && (d.profile || d); if (!p || !Array.isArray(p.entries)) throw new Error('not a log'); return migrateProfile(JSON.parse(JSON.stringify(p))); }
};

/* ---------- what an adult receives ---------- */
const FORM_FIELDS = ['timestamp','studentName','studentEmail','classCode','teacherEmail','framework','subject','topic','entry','competencies','depth','nextStep','entryId','context','section','payload1','payload2','payload3'];

/* A compact copy of an entry for an adult: the words, the claim, the read.
   Coach prose is left out to keep links and form answers small. */
function compactEntry(e){
  const answers = {}; for (const [k, v] of Object.entries(e.answers || {})) if (String(v || '').trim()) answers[k] = v;
  const x = e.e21cc || null; const c = e.coach && (e.coach.ai || e.coach.builtin);
  const out = {id:e.id, kind:e.kind, created:e.created, updated:e.updated || e.created, context:e.context, topic:e.topic || '', groupCode:e.groupCode || '', answers,
    competencies:(e.competencies || []).map(t => ({id:t.id, level:t.level, where:t.where || ''})),
    links:(e.links || []).map(l => ({sid:l.sid, quote:l.quote})),
    depth:c ? c.depth : '', question:c ? c.question : '', target:e.target || '', followThrough:e.followThrough || null,
    // how the coach met the student: statuses, the stretch, help given, follow through, a content question
    read:c ? {nothing:!!c.nothing, answers:c.answers || [], stretch_qid:c.stretch_qid || '', follow_through:c.follow_through || null, scaffold:c.scaffold ? {level:c.scaffold.level || 1} : null, content_check:c.content_check || '', gift:c.gift || '', stretch:c.stretch || ''} : null};
  if (e.kind === 'grow' && Array.isArray(e.parts)) out.parts = e.parts;
  if (e.occasion && e.occasion.title) out.occasion = {id:e.occasion.id, title:e.occasion.title};
  if (e.kind === 'act'){ out.feedbackFrom = e.feedbackFrom || ''; out.feedbackText = e.feedbackText || ''; }
  if (e.kind === 'across'){ out.basket = e.basket; out.term = e.term; out.lookedAt = (e.lookedAt || []).slice(0, 8); }
  if (x) out.e21cc = {source:x.source, stance:x.stance, evidence:(x.evidence || []).map(v => ({id:v.id, strength:v.strength, quote:v.quote || '', unverified:!!v.unverified})), statements:(x.statements || []).map(s => ({sid:s.sid, quote:s.quote})), ksvd:(x.ksvd || []).map(k => ({id:k.id, strength:k.strength, quote:k.quote}))};
  return out;
}

/* Packs items into as few submissions as the form allows: each answer at most
   `chunk` characters across payload1 to payload3, and (Microsoft Forms) the
   whole pre filled link under `budget` characters. */
async function buildSubmissions(sink, readable, from, items, opts){
  const chunk = (opts && opts.chunk) || 3900; const budget = (sink && sink.maxUrl) || (opts && opts.budget) || 8000;
  const out = []; let i = 0;
  while (i < items.length){
    let n = items.length - i, sub = null;
    for (; n >= 1; n--){
      const slice = items.slice(i, i + n);
      const payload = await packCDL('i', {v:1, from, items:slice});
      const parts = splitCDL(payload, chunk); if (parts.length > 3 && n > 1) continue;
      const fields = Object.assign({}, readable(slice), {payload1:parts[0] || '', payload2:parts[1] || '', payload3:parts[2] || ''});
      if (parts.length > 3) fields.payload3 = parts.slice(2).join('');   // a single item too big for three answers: the form may truncate it
      const url = sink && sink.kind === 'msforms' ? formUrl(sink, fields) : '';
      if (url && url.length > budget && n > 1) continue;
      if (url && url.length > budget){ fields.entry = String(fields.entry || '').slice(0, 300); fields.competencies = String(fields.competencies || '').slice(0, 300); }
      sub = {items:slice, fields, url: sink && sink.kind === 'msforms' ? formUrl(sink, fields) : ''}; break;
    }
    out.push(sub); i += sub.items.length;
  }
  return out;
}
function formUrl(sink, fields){
  const u = new URL(sink.url); const map = sink.fields || {};
  for (const [k, id] of Object.entries(map)) if (k in fields && fields[k] !== '') u.searchParams.set(id, String(fields[k]));
  return u.toString();
}
function mappedCount(sink, fields){ return Object.keys(sink.fields || {}).filter(k => k in fields).length; }

const FormsTransport = {
  /* Google Forms accepts a silent POST when the form allows responses from outside the organisation. */
  postGoogle(sink, fields){
    const action = sink.url.replace(/\/viewform.*$/, '/formResponse').replace(/\?.*$/, '');
    const f = document.createElement('form'); f.method = 'POST'; f.action = action; f.target = 'pushframe'; f.style.display = 'none';
    for (const [k, id] of Object.entries(sink.fields || {})){ if (!(k in fields)) continue; const inp = document.createElement('input'); inp.name = id; inp.value = fields[k]; f.appendChild(inp); }
    let fr = document.querySelector('iframe[name=pushframe]'); if (!fr){ fr = document.createElement('iframe'); fr.name = 'pushframe'; fr.style.display = 'none'; document.body.appendChild(fr); }
    document.body.appendChild(f); f.submit(); setTimeout(() => f.remove(), 3000);
  },
  /* Microsoft Forms has no silent submit: the form opens filled in and the student presses Submit. */
  openMicrosoft(url){ window.open(url, '_blank', 'noopener'); }
};

/* ---------- links ---------- */
function consoleUrl(){ return location.href.replace(/[#?].*$/, '').replace(/index\.html$/, '').replace(/\/?$/, '/') + 'teacher.html'; }
function appUrl(){ return location.href.replace(/[#?].*$/, '').replace(/teacher\.html$/, '').replace(/index\.html$/, '').replace(/\/?$/, '/') + 'index.html'; }
/* A Teams chat with one person, message filled in. Falls back to copying when Teams is not available. */
function teamsChatUrl(email, message){ return `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(email)}&message=${encodeURIComponent(message)}`; }

/* ---------- 6.3: email, the everyday postman ----------
   The Log writes the email and the person presses Send in their own mail, so nothing passes through a server of ours.
   Students' school mail is Gmail (Student iCON) and teachers' is Outlook, so each side starts with its own; the device's
   mail app is there for anyone else. Every subject starts the same way, so one mail rule can file them all.
   A mail page takes only so much in its address. A longer message opens with the names and subject filled in, and
   the words, already copied, are pasted. */
const MAIL_TAG = '[E21CC Log]';
const MAIL_ROUTES = [{id:'gmail', label:'Gmail', room:4000}, {id:'outlook', label:'Outlook', room:1900}, {id:'app', label:'Mail app', room:1900}];
function mailRoute(id){ return MAIL_ROUTES.find(r => r.id === id) || MAIL_ROUTES[2]; }
function mailUrl(id, m){
  const q = o => Object.entries(o).filter(([, v]) => v).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&'); const body = String(m.body || '').replace(/\r?\n/g, '\r\n');
  if (id === 'gmail') return 'https://mail.google.com/mail/?view=cm&fs=1&tf=cm&' + q({to:m.to, cc:m.cc, su:m.subject, body});
  if (id === 'outlook') return 'https://outlook.office.com/mail/deeplink/compose?' + q({to:m.to, cc:m.cc, subject:m.subject, body});
  return `mailto:${encodeURIComponent(m.to || '').replace(/%40/g, '@')}?` + q({cc:m.cc, subject:m.subject, body});
}
function mailLink(id, m){ const r = mailRoute(id); const full = mailUrl(r.id, m); return full.length <= r.room ? {url:full, paste:false} : {url:mailUrl(r.id, Object.assign({}, m, {body:''})), paste:true}; }

/* ---------- 6.4: one template, for email and for Teams ----------
   Harman's wording, with the long link under the word "here". A mail page or a Teams chat can be opened with plain text
   only, so the message is copied with its link, the page opens with the names and subject filled in, and the person
   pastes. Where a browser will not copy, the page opens with the plain words and the whole link, as in 6.3.
   paras: a line of text, or {see:'Please see my entry'}, which ends with the linked "here". */
const htmlText = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
function letter({to, cc, subject, paras, link}){
  const each = here => paras.map(p => p.see ? `${htmlText(p.see)} ${here}.` : htmlText(p).replace(/\n/g, '<br>')).join('<br><br>');
  const plain = paras.map(p => p.see ? `${p.see} here:\n${link}` : p).join('\n\n');
  return {to:to || '', cc:cc || '', subject, link, plain, html:`<div>${each(`<a href="${htmlText(link)}">here</a>`)}</div>`, view:each('<span class="lk">here</span>')};
}
function letterMail(id, m, plain){ return plain ? mailLink(id, {to:m.to, cc:m.cc, subject:m.subject, body:m.plain}).url : mailUrl(id, {to:m.to, cc:m.cc, subject:m.subject}); }
function letterTeams(m, plain){ return `https://teams.microsoft.com/l/chat/0/0?users=${encodeURIComponent(m.to)}` + (plain ? '&message=' + encodeURIComponent(m.plain) : ''); }
/* An entry in a sentence: GROW, and " on Titration", or " for Chemistry" when it has no topic. */
function entryWords(e){
  const short = t => { const x = String(t || '').replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, ''); return x.length > 70 ? x.slice(0, 70).replace(/\s+\S*$/, '') + '…' : x; };
  const topic = short(e.topic); const name = short((e.context || {}).name || e.subject); return {kind:FRAMEWORKS[e.kind].name, on:topic ? ` on ${topic}` : name ? ` for ${name}` : ''};
}
/* Copied in the same moment as the tap, before the mail page takes over the screen. host: an element in the open dialog. */
function copyLetter(m, host){
  const box = document.createElement('div'); box.innerHTML = m.html; box.setAttribute('aria-hidden', 'true');
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;user-select:text;-webkit-user-select:text';
  let set = false; let done = false; const sel = document.getSelection();
  const on = e => { if (!e.clipboardData) return; e.clipboardData.setData('text/html', m.html); e.clipboardData.setData('text/plain', m.plain); e.preventDefault(); e.stopImmediatePropagation(); set = true; };
  (host || document.body).appendChild(box); document.addEventListener('copy', on, true);
  try{ const r = document.createRange(); r.selectNodeContents(box); sel.removeAllRanges(); sel.addRange(r); done = document.execCommand('copy'); sel.removeAllRanges(); }catch{}
  document.removeEventListener('copy', on, true); box.remove(); return done && set;
}
/* The buttons that open a mail page or a chat: copy first, and only if that fails carry the words in the address. */
function letterTap(a, m, plainUrl){
  if (copyLetter(m, a.parentElement)) return true;
  a.href = plainUrl; try{ navigator.clipboard.writeText(m.plain).catch(() => {}); }catch{} return false;
}
/* A pasted email keeps only its words in a text box, and the link sits under "here". This puts the links back in. */
function keepLinks(box){
  box.addEventListener('paste', e => {
    const d = e.clipboardData; const html = d ? d.getData('text/html') : ''; if (!html.includes('CDL')) return; const plain = d.getData('text/plain');
    const hrefs = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a[href]')].map(a => a.getAttribute('href')).join('\n');
    const have = new Set(cdlTokens(plain)); const hidden = cdlTokens(hrefs).filter(t => !have.has(t)); if (!hidden.length) return;
    e.preventDefault(); box.setRangeText(`${plain}\n${hidden.join('\n')}\n`, box.selectionStart, box.selectionEnd, 'end'); box.dispatchEvent(new Event('input', {bubbles:true}));
  });
}
