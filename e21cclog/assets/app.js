/* ==================================================================
   E21CC Log: the student app. The Log holds the GROW and ACT journals
   (ASK comes later), Beatty's I can statements, and a level for each
   competency earned from the statements an entry secures.
   Needs core.js and store.js. Nothing leaves the device unless the
   student presses a button that says so.
   ================================================================== */
'use strict';

/* ---------- runtime ---------- */
const QS = new URLSearchParams(location.search);
// the demo (index.html?demo=student) runs as a guest: a made up log from assets/demo-data.js, never saved
const DEMO = QS.get('demo') === 'student';
const GUEST = QS.get('guest') === '1' || DEMO;
const TEAMS = typeof InTeams !== 'undefined' && InTeams.asked && !GUEST;   // 6.5: a page of its own inside Teams, not a preview in a frame
const EMBED = !TEAMS && (() => { try{ return window.self !== window.top || QS.get('embed') === '1'; }catch{ return true; } })();
if (EMBED) document.body.classList.add('embedded');
LocalStore.guest = GUEST;
const STORE = LocalStore;               // Phase 2 swaps this for OneDriveStore
/* Inside the claude.ai preview the viewer can ask Claude on the viewer's own
   account and save a file. Both resolve later, or stay null. */
let SAMPLE = null, DOWNLOADS = null;
async function initRuntime(){
  if (!(window.claude && typeof window.claude.use === 'function')) return;
  try{ SAMPLE = await window.claude.use('sample'); }catch{ SAMPLE = null; }
  try{ DOWNLOADS = await window.claude.use('downloads'); }catch{ DOWNLOADS = null; }
  if (SAMPLE && me && !me.coach.touched && me.coach.mode === 'builtin'){ me.coach.mode = 'preview'; saveDb(); }
  if (SAMPLE && (location.hash || '').startsWith('#/settings')) route();
}
let db = STORE.open();
let me = null;               // current profile
let unlocked = false;        // PIN passed this session
/* A log opened in this tab stays open through a refresh; closing the tab or switching logs locks it again. */
const OPEN_KEY = 'e21cclog.open';
function rememberOpen(id){ try{ if (id) sessionStorage.setItem(OPEN_KEY, id); else sessionStorage.removeItem(OPEN_KEY); }catch{} }
function openInTab(id){ try{ return !!id && sessionStorage.getItem(OPEN_KEY) === id; }catch{ return false; } }
let draft = null;            // composer state
let toastTimer = null;
function saveDb(){ if (typeof cloudTouched === 'function') cloudTouched(); if (!STORE.save(db)) toast('Could not save on this device. Export your log to keep it.'); }
/* 6.5: what was deleted, and when, so another device keeping in step does not bring it back (assets/cloud.js, mergeCloudExtras).
   An entry, goal or event by its id; a draft as d:key, a confirmation as c:competency, a milestone as m:id. */
function markGone(...ids){ me.gone = me.gone || {}; for (const id of ids) me.gone[id] = Date.now(); }
const goneSince = (p, id, at) => !!(p.gone && p.gone[id] >= (at || 0));
function dropGone(p){
  if (!p.gone) return;
  p.entries = p.entries.filter(e => !goneSince(p, e.id, version(e)));
  for (const k of ['goals', 'events']) if (Array.isArray(p[k])) p[k] = p[k].filter(g => !goneSince(p, g.id, g.updated || g.created));
  for (const [t, k, at] of [['d', 'drafts', x => x.saved], ['c', 'confirmed', x => x.at], ['m', 'milestones', x => x.at]]) for (const [id, x] of Object.entries(p[k] || {})) if (x && goneSince(p, t + ':' + id, at(x))) delete p[k][id];
}
/* A backup brings back what was deleted: it counts as new from now, so it stays on every device. */
function revive(p){
  const now = Date.now(); for (const e of [...p.entries, ...(p.goals || []), ...(p.events || [])]) if (goneSince(p, e.id, version(e))) e.updated = now;
  for (const [k, d] of Object.entries(p.drafts || {})) if (d && goneSince(p, 'd:' + k, d.saved)) d.saved = now;
}
function newProfile(name, email, code){
  return migrateProfile({
    id:uid(), name:name.trim(), email:(email || '').trim().toLowerCase(),
    groups: code ? [{code:code.trim().toUpperCase(), type:'subject'}] : [],
    pin:null, created:Date.now(),
    prefs:{look:'b', colour:'navy', theme:'light', accent:'yellow', size:'normal', avatar:AVATAR_IDS[Math.floor(Math.random() * AVATAR_IDS.length)], motto:MOTTOS[0]},
    coach:{mode:'builtin', key:'', relayUrl:'', token:'', model:'claude-opus-5'},
    entries:[], drafts:{}, done:{}
  });
}
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
async function hashPin(email, pin){ return sha256Hex(email + ':' + pin); }
/* Learning Log PINs set on a page without secure crypto used a short fallback hash; still accept those. */
/* 6.3: a PIN is kept under the email (or id) the log had when the PIN was set. Changing the email keeps that key, so
   the same PIN still opens the log. */
function setEmail(p, email){ if (p.pin && !p.pinKey) p.pinKey = p.email || p.id; p.email = String(email || '').trim().toLowerCase(); }
async function pinMatches(p, pin){
  const under = p.pinKey || p.email || p.id; const key = under + ':' + pin;
  if (await hashPin(under, pin) === p.pin) return true;
  if (String(p.pin || '').startsWith('x')){ let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'x' + h === p.pin; }
  return false;
}

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
function esc(s){ return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c])); }
function fmtDate(t){ return new Date(t).toLocaleDateString('en-SG', {day:'numeric', month:'short', year:'numeric'}); }
function fmtDay(t){ return new Date(t).toLocaleDateString('en-SG', {weekday:'short', day:'numeric', month:'short'}); }
function firstName(n){ return (n || '').trim().split(/\s+/)[0] || 'there'; }
function plural(n, one, many){ return `${n} ${n === 1 ? one : (many || one + 's')}`; }
function today(){ return new Date().toLocaleDateString('en-CA'); }
function toast(msg, ms = 2600, action){
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ''}`;
  if (action) $('button', t).onclick = () => { action.fn(); t.hidden = true; if (action.done) toast(action.done); };
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, ms);
}
function icon(n){
  const P = {
    map:'<path d="M3 20l6-11 4 6 3-4 5 9z"/><path d="M14 6l1.5-2L17 6"/>',
    log:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M9 8h6"/>',
    settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    back:'<path d="M15 18l-6-6 6-6"/>', close:'<path d="M18 6L6 18M6 6l12 12"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
    send:'<path d="M22 2L11 13M22 2l-7 20-4-9-9-4z"/>', copy:'<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    down:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>', up:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2.5 6.5L12 13l9.5-6.5"/>', trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', nexus:'<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="8" r="2.5"/><circle cx="10" cy="18" r="2.5"/><path d="M8.4 6.4l7.2 1.2M16.4 10l-4.8 6M6.8 8.4l2.4 7.2"/>', check:'<path d="M20 6L9 17l-5-5"/>', spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', plus:'<path d="M12 5v14M5 12h14"/>', user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    note:'<path d="M4 4h16v12H8l-4 4z"/><path d="M8 9h8M8 12h5"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', flag:'<path d="M5 21V4h11l-1.5 4L16 12H5"/>',
    wheel:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', shelf:'<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="16" rx="1"/><path d="M17.5 5l3 .8-3.8 14.4-3-.8"/>',
    book:'<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h12"/>',
    home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.2a5 5 0 0 1 5.5 5"/>',
    tent:'<path d="M3 20 12 4l9 16"/><path d="M9 20l3-6 3 6"/><path d="M2 20h20"/>',
    trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8 21h8"/>',
    heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    grow:'<circle cx="12" cy="12" r="8"/><path d="M12 4v4M20 12h-4M12 20v-4M4 12h4"/>', act:'<path d="M4 12h4l3-7 3 14 3-7h3"/>',
    star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.01"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', ask:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5h.01"/>',
    chev:'<path d="M9 6l6 6-6 6"/>', ladder:'<path d="M7 3v18M17 3v18M7 7h10M7 12h10M7 17h10"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;
}
function ringSvg(kind, active){
  if (kind === 'grow'){
    // W top left, G top right, R bottom right, O bottom left: the slide's clock.
    const pos = {w:[30,30], g:[110,30], r:[110,110], o:[30,110]};
    let s = `<svg class="ring" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="52" fill="#fff" stroke="#e3e5ef" stroke-width="2"/>
      <text x="70" y="66" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="22" fill="#EC3237">GROW</text>
      <text x="70" y="84" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="10" fill="#5a5f7a">Believe you can</text>`;
    for (const k of ['g','r','o','w']){
      const [x, y] = pos[k]; const on = k === active;
      s += `<circle cx="${x}" cy="${y}" r="${on ? 19 : 16}" fill="${on ? '#FFE200' : '#000C53'}" stroke="#fff" stroke-width="3"/>
            <text x="${x}" y="${y + 6}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="18" fill="${on ? '#000C53' : '#FFE200'}">${k.toUpperCase()}</text>`;
    }
    return s + '</svg>';
  }
  if (kind === 'across'){
    // four small peaks, one per basket, under a ridge line
    return `<svg class="ring" viewBox="0 0 140 140" aria-hidden="true"><circle cx="70" cy="70" r="52" fill="#fff" stroke="#e3e5ef" stroke-width="2"/>
      <path d="M26 92 L46 62 L58 78 L74 48 L88 70 L100 58 L114 92 Z" fill="#000C53"/><path d="M68 56 L74 48 L80 56 Z" fill="#FFE200"/>
      <text x="70" y="112" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="11" fill="#5a5f7a">Look across</text></svg>`;
  }
  // ACT: three arcs, navy, yellow, red, as on the slide. The current step's arc is wider; none is faded,
  // so each letter keeps its contrast. The red is a shade deeper than the slide's, for the white T.
  const arcs = [{k:'a', c:'#000C53', from:150, to:270}, {k:'c', c:'#FFE200', from:270, to:390}, {k:'t', c:'#c8252b', from:30, to:150}];
  let s = `<svg class="ring" viewBox="0 0 140 140" aria-hidden="true">`;
  for (const a of arcs){
    const on = a.k === active;
    s += `<path d="${arcPath(70, 70, on ? 50 : 46, a.from, a.to)}" fill="none" stroke="${a.c}" stroke-width="${on ? 22 : 16}" stroke-linecap="butt"/>`;
    const mid = (a.from + a.to) / 2 * Math.PI / 180; const x = 70 + 48 * Math.cos(mid), y = 70 + 48 * Math.sin(mid);
    s += `<text x="${x}" y="${y + 6}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="18" fill="${a.k === 'c' ? '#000C53' : '#fff'}">${a.k.toUpperCase()}</text>`;
  }
  s += `<text x="70" y="76" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="20" fill="var(--head)">ACT</text>`;
  return s + '</svg>';
}
function arcPath(cx, cy, r, a1, a2){
  const p = a => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x1, y1] = p(a1), [x2, y2] = p(a2);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}
function medal(kind, extra = ''){ const m = {grow:['navy','G'], act:['red','A'], across:['yellow','L']}[kind] || ['navy','?']; return `<span class="medal ${m[0]}" ${extra}>${m[1]}</span>`; }
/* The four views the student can choose, each with a light and a dark theme, and a colour. */
const LOOKS = [
  {id:'a', label:'Case and notebooks', help:'A cloth case with lined paper notebooks.'},
  {id:'b', label:'Clean record', help:'Calm and light, in Beatty navy and yellow.'},
  {id:'c', label:'Editorial', help:'Like a printed magazine: serif type, rules and space.'},
  {id:'d', label:'Bright and friendly', help:'Rounded shapes, warm colours, big buttons.'}
];
const COVERS = [
  {id:'navy', label:'Navy', c:'#0d1b5e'}, {id:'forest', label:'Forest', c:'#1d4a37'}, {id:'plum', label:'Plum', c:'#4a2a5c'},
  {id:'crimson', label:'Crimson', c:'#861c27'}, {id:'teal', label:'Teal', c:'#0e5461'}, {id:'ochre', label:'Ochre', c:'#77560f'}
];
/* The student's icon: line drawings that look the same on every device.
   Earlier logs stored an emoji; it maps to the nearest drawing. */
const AVATARS = {
  leaf:'<path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15"/><path d="M5 19l8-8"/>',
  owl:'<circle cx="8.5" cy="10.5" r="2.5"/><circle cx="15.5" cy="10.5" r="2.5"/><path d="M5 5l3 2.5M19 5l-3 2.5"/><path d="M5 9v5a7 7 0 0 0 14 0V9"/><path d="M11 14.5l1 1.5 1-1.5"/>',
  bee:'<ellipse cx="12" cy="14" rx="5" ry="6"/><path d="M7.4 12h9.2M7.4 16h9.2"/><path d="M9 8.5C7 5 4 5 4 7.5S7 10 9 9.5M15 8.5c2-3.5 5-3.5 5-1S17 10 15 9.5"/>',
  mountain:'<path d="M3 20l6-11 4 6 3-4 5 9z"/><path d="M14 6l1.5-2L17 6"/>',
  wave:'<path d="M2 7c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 12c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/><path d="M2 17c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 4-2"/>',
  flame:'<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-3 2-5 5-5 8 0 4 3 7 7 7z"/>',
  moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  paw:'<circle cx="7" cy="8.5" r="1.8"/><circle cx="12" cy="6" r="1.8"/><circle cx="17" cy="8.5" r="1.8"/><path d="M12 11.5c-3 0-6 3.5-6 6.5 0 2 1.5 3 3 3 1.2 0 2-.6 3-.6s1.8.6 3 .6c1.5 0 3-1 3-3 0-3-3-6.5-6-6.5z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  book:'<path d="M4 4h12a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z"/><path d="M4 17a3 3 0 0 1 3-3h12"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18c1.1 0 1.5-.8 1.5-1.6 0-.9-.6-1.4-.6-2.2 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4c0-4.7-4-8.5-9-8.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  ball:'<circle cx="12" cy="12" r="9"/><path d="M12 7l4.3 3.1-1.6 5h-5.4l-1.6-5z"/><path d="M12 3v4M20.5 9.5l-4.2.6M17.5 19.5l-2.8-4.4M6.5 19.5l2.8-4.4M3.5 9.5l4.2.6"/>',
  flask:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/><path d="M7.5 15h9"/>',
  rocket:'<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.1 2.1 0 0 0-2.9-.1z"/><path d="M12 15l-3-3a22 22 0 0 1 2-4A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
  rainbow:'<path d="M22 17a10 10 0 0 0-20 0"/><path d="M18 17a6 6 0 0 0-12 0"/><path d="M14 17a2 2 0 0 0-4 0"/>',
  fish:'<path d="M7 12c2.5-3.5 6-5 9-5 3 0 6 2.5 6 5s-3 5-6 5c-3 0-6.5-1.5-9-5z"/><path d="M7 12L2 8v8z"/><circle cx="17" cy="11" r=".6"/>',
  butterfly:'<path d="M12 8v12"/><path d="M12 10C9 5 3 4 3 8c0 3 3 5 9 5"/><path d="M12 10c3-5 9-6 9-2 0 3-3 5-9 5"/><path d="M12 13c-3 0-6 2-5 5s4 1 5-2M12 13c3 0 6 2 5 5s-4 1-5-2"/>',
  cat:'<path d="M4 4l4 4h8l4-4v9a8 8 0 0 1-16 0z"/><path d="M9 13h.01M15 13h.01M11 16.5l1 .8 1-.8"/>',
  smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  bulb:'<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  cup:'<path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
  pencil:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8 21h8"/>'
};
const AVATAR_IDS = Object.keys(AVATARS);
const EMOJI_AVATAR = {'🌱':'leaf','🌿':'leaf','🍀':'leaf','🦉':'owl','🐝':'bee','⛰':'mountain','🧗':'mountain','🌊':'wave','🛶':'wave','🔥':'flame','🌙':'moon','⭐':'star','🔭':'star','✨':'star','🐢':'paw','🦁':'paw','🎯':'target','🧭':'compass','📚':'book','🎨':'palette','🎵':'music','🎸':'music','🎧':'music','⚽':'ball','🏀':'ball','🏸':'ball','🧪':'flask','🌈':'rainbow','🦊':'cat','🐬':'fish','🦋':'butterfly','🌻':'sun','🚀':'rocket','🎭':'smile','🧩':'bulb','💡':'bulb','✏':'pencil','🐉':'bolt','🦖':'bolt','🍉':'heart','☕':'cup','🎓':'owl'};
function avatarId(v){ return AVATARS[v] ? v : EMOJI_AVATAR[String(v || '').replace(/\uFE0F/g, '')] || 'leaf'; }
function avatarSvg(v){ return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AVATARS[avatarId(v)]}</svg>`; }
function iconPicker(){ const cur = avatarId(me.prefs.avatar); return `<div class="icons-pick" role="group" aria-label="Your icon">${AVATAR_IDS.map(id => `<button type="button" data-av="${id}" class="${cur === id ? 'on' : ''}" aria-pressed="${cur === id}" aria-label="${id[0].toUpperCase() + id.slice(1)}">${avatarSvg(id)}</button>`).join('')}</div>`; }
function wireIconPicker(){ $$('[data-av]').forEach(b => b.onclick = () => { me.prefs.avatar = b.dataset.av; saveDb(); $$('[data-av]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); const a = $('.topbar .avatar'); if (a) a.innerHTML = avatarSvg(b.dataset.av); }); }
function applyPrefs(){
  if (me && !AVATARS[me.prefs.avatar]) me.prefs.avatar = avatarId(me.prefs.avatar);
  const p = me ? me.prefs : {look:'b', colour:'navy', theme:'light', accent:'yellow', size:'normal'};
  const B = document.body.dataset;
  B.look = LOOKS.some(l => l.id === p.look) ? p.look : 'b'; setLevelWords(B.look); B.colour = p.colour || 'navy'; B.theme = p.theme === 'dark' ? 'dark' : 'light'; B.accent = p.accent || 'yellow'; B.size = p.size || 'normal';
  // the browser bar takes the colour of the top of the page
  const m = document.getElementById('themeColor'); if (m) m.content = B.theme === 'dark' ? '#10131f' : B.look === 'a' ? (COVERS.find(c => c.id === p.colour) || COVERS[0]).c : B.look === 'c' ? '#f7f4ee' : B.look === 'd' ? '#fff6e5' : '#ffffff';
}
function logTitle(){ return (me && me.prefs.title && me.prefs.title.trim()) || APP_NAME; }

/* ---------- groups: a form class, subject classes, a CCA, each with its own adult and drop box ---------- */
const ROLE_OF = {form:'Form teacher', subject:'Subject teacher', cca:'CCA teacher', other:'Teacher'};
function groupCfg(code){ return code ? db.groups[code] || null : null; }
function myGroups(){ return (me ? me.groups : []).map(g => Object.assign({code:g.code, type:g.type}, {cfg:groupCfg(g.code)})).filter(g => g.code); }
function groupType(g){ return (g.cfg && g.cfg.type) || g.type || 'subject'; }
/* The form class leads; otherwise the first group added. */
function primaryGroup(){ const gs = myGroups(); const f = gs.find(g => groupType(g) === 'form'); return (f || gs[0] || {}).cfg || null; }
function groupFor(entry){ return (entry && groupCfg(entry.groupCode)) || primaryGroup(); }
function groupName(cfg){ return cfg ? `${cfg.subject || cfg.code}${cfg.teacherName ? ' with ' + cfg.teacherName : ''}` : ''; }
/* The coach link: the entry's group first, then any group that has one (the school usually shares one relay). */
function relayFor(entry){ const g = groupFor(entry); if (g && g.relay && g.relay.url) return g.relay; const any = myGroups().map(x => x.cfg).find(c => c && c.relay && c.relay.url); return any ? any.relay : null; }
async function loadGroup(code){
  code = (code || '').trim().toUpperCase(); if (!code) return null;
  const have = db.groups[code];
  if (have && have._fetched && Date.now() - have._fetched < 6 * 3600e3) return have;
  try{
    const r = await fetch(`classes/${encodeURIComponent(code)}.json`, {cache:'no-cache'});
    if (!r.ok) return have || null;
    const cfg = await r.json(); cfg.code = code; cfg._fetched = Date.now(); db.groups[code] = cfg; adoptGroup(cfg); saveDb(); return cfg;
  }catch{ return have || null; }
}
function adoptGroup(cfg){
  if (!me || !cfg) return;
  const g = me.groups.find(x => x.code === cfg.code); if (g && cfg.type) g.type = cfg.type;
  if (cfg.relay && cfg.relay.url && !me.coach.touched && me.coach.mode === 'builtin') me.coach.mode = 'relay';
  if (cfg.type === 'form' && cfg.band) me.band = cfg.band;
}
function addGroupToMe(code){ code = code.trim().toUpperCase(); if (!code || !me) return; if (!me.groups.some(g => g.code === code)) me.groups.push({code, type:(groupCfg(code) || {}).type || 'subject'}); }
function decodeConfig(b64){
  try{ const json = decodeURIComponent(escape(atob(b64.replace(/-/g, '+').replace(/_/g, '/')))); const cfg = JSON.parse(json); if (!cfg.code) throw 0; cfg.code = String(cfg.code).toUpperCase(); return cfg; }catch{ return null; }
}

/* ---------- I can statements: Beatty's own set; a form group may name another ---------- */
const BUILTIN_SET = normaliseStatementSet(DEFAULT_STATEMENTS);
let STMT_SET = BUILTIN_SET;
async function loadStatements(){ await loadStatementSet(); refreshBuiltinStatements(); }
/* Built in reads made before statements existed (or under another set) get their suggestions recomputed; AI reads are left alone. */
function refreshBuiltinStatements(){
  if (!me) return; const st = myStatements(); let changed = false;
  for (const e of me.entries){ if (!e.e21cc || e.e21cc.source !== 'builtin') continue; const s = builtinE21cc(e, st).statements; if (JSON.stringify(s) !== JSON.stringify(e.e21cc.statements || [])){ e.e21cc.statements = s; changed = true; } }
  if (changed) saveDb();
}
async function loadStatementSet(){
  const f = myGroups().find(g => groupType(g) === 'form' && g.cfg && g.cfg.statements);
  let id = (f && String(f.cfg.statements).replace(/[^\w.-]/g, '')) || BUILTIN_SET.id;
  // the starter sets are retired: groups that still name them get Beatty's set
  if (id === 'default' || id === 'example-banded') id = BUILTIN_SET.id;
  if (id === BUILTIN_SET.id){ STMT_SET = BUILTIN_SET; return; }
  const cached = db.statementSets[id];
  if (cached && cached._fetched && Date.now() - cached._fetched < 6 * 3600e3){ STMT_SET = normaliseStatementSet(cached) || STMT_SET; return; }
  try{
    const r = await fetch(`statements/${encodeURIComponent(id)}.json`, {cache:'no-cache'});
    if (r.ok){ const raw = await r.json(); const set = normaliseStatementSet(raw); if (set && set.list.length){ raw._fetched = Date.now(); db.statementSets[id] = raw; STMT_SET = set; saveDb(); return; } }
  }catch{}
  if (cached) STMT_SET = normaliseStatementSet(cached) || STMT_SET;
}
/* The student's band (from their Sec level, else their form group), their statements, and the rest of the ladder. */
function myBand(){ return bandFor(STMT_SET, me); }
function bandLabel(b){ return ((STMT_SET.bands || []).find(x => x.id === b) || {label:BAND_LABEL[b] || ''}).label; }
function myStatements(){ return statementsFor(STMT_SET, myBand()); }
function otherStatements(){ return otherBandFor(STMT_SET, myBand()); }
function isStretch(s){ return !!(s && s.band && s.band !== myBand()); }
function stretchWord(s){ return s.band === 'upper' ? 'Stretch' : 'Earlier ground'; }
function levelsNow(){ const out = {}; for (const c of COMPETENCIES) out[c.id] = levelOf(me.entries, STMT_SET, c.id, me.confirmed); return out; }
function statementById(id){ return STMT_SET.list.find(s => s.id === id) || null; }

/* ---------- the coach ---------- */
/* The adult key option shows only with ?adult=1 (or when a profile already uses it). */
function ADULT(){ return QS.get('adult') === '1'; }
/* The coach options. Gemini comes first while the log is being tested; the
   others stay for later (the school relay) or for special cases. */
function COACH_MODES(){
  const relay = relayFor(null);
  const main = [
    ['builtin', 'Built in coach', 'Works offline. Reads for specifics, reasons and a dated next step. Nothing leaves the device.'],
    ['gemini', 'Gemini (for testing)', 'Your own Gemini API key gives E21CC feedback on every entry. For testing by adults: Gemini’s terms do not allow users under 18.']
  ];
  const more = [
    ['relay', 'School coach link (later)', 'The school holds one key in a relay; students hold none.' + (relay ? ' Your group already provides one.' : '')],
    ['local', 'On this device (Chrome built in AI)', 'Free and private, but only on Chrome 148 or newer on a laptop or Chromebook Plus.']
  ];
  if (SAMPLE || (me && me.coach.mode === 'preview')) main.push(['preview', 'Claude in this preview', 'Uses the Claude account that opened this preview.']);
  if (ADULT() || (me && me.coach.mode === 'key')) more.push(['key', 'An Anthropic key held by an adult', 'The key stays in this browser.']);
  return {main, more};
}
/* Credit guard: a daily allowance of coach reads that cost someone money. */
const METERED = ['relay', 'key', 'gemini'];
function dailyLimit(){ if (me && me.coach.mode === 'gemini') return 40; const v = myGroups().map(g => g.cfg && g.cfg.relay && Number(g.cfg.relay.daily)).filter(n => n > 0); return v.length ? Math.max(...v) : 8; }
function readsUsed(){ const a = me.coach.allowance || (me.coach.allowance = {day:'', used:0}); if (a.day !== today()){ a.day = today(); a.used = 0; } return a.used; }
function readsLeft(){ return METERED.includes(me.coach.mode) ? Math.max(0, dailyLimit() - readsUsed()) : Infinity; }
function countRead(){ if (METERED.includes(me.coach.mode)){ readsUsed(); me.coach.allowance.used++; saveDb(); } }
class AllowanceError extends Error {}

function shapeHint(stmts){
  return 'Reply with only one JSON object and no other text, with exactly these keys: gift, stretch, question, competency, depth (one of "surface", "working", "deep"), answers: [{qid, status (one of "empty", "thin", "answered")}], stretch_qid, follow_through: {status (one of "done", "partly", "not_done", "unclear", "none"), note}, scaffold: {level (1, 2 or 3), frame, model}, content_check, e21cc: {stance (one of "task", "mixed", "competency"), stance_note, evidence: [{id, strength (one of "glimpse", "clear", "strong"), quote, why}], suggested: [ids], tagged_not_shown: [ids], probe, probe_for, ksvd: [{id, quote, strength}]' + (stmts.length ? ', statements: [{sid, quote, why}]' : '') + '}. Valid competency ids: ' + COMPETENCY_IDS.join(', ') + '.';
}
function parseModelJson(text){ try{ return JSON.parse(text); }catch{ const a = text.indexOf('{'), b = text.lastIndexOf('}'); return JSON.parse(text.slice(a, b + 1)); } }
/* The model's read, checked against the words and the profile before it is kept. */
function finish(entry, parsed, model, stmts, profile){
  if (!['surface','working','deep'].includes(parsed.depth)) parsed.depth = 'working';
  parsed.e21cc = normaliseE21cc(entry, parsed.e21cc, 'ai', stmts);
  const extra = normaliseCoachExtras(entry, parsed, profile);
  return Object.assign({source:'ai', model, at:Date.now(), inputHash:inputHash(entry, stmts)}, parsed, extra);
}
/* Nothing written: no model is asked, no read is counted, and nothing is said but that. */
function nothingRead(entry){ return Object.assign(builtinCoach(entry, null, null), {source:'builtin', at:Date.now()}); }
function profileFor(entry, opts = {}){ return learnerProfile(me, STMT_SET, me.entries, entry, {stuck:opts.stuck || (draft && draft._stuck) || {}}); }
/* ---------- Gemini, for testing: the user's own key, called from this browser ---------- */
const GEMINI = 'https://generativelanguage.googleapis.com/v1beta';
const GEMINI_DEFAULT = 'gemini-flash-latest';
/* Gemini's JSON schema support is a subset: drop what it may not accept. */
function geminiSchema(s){ return JSON.parse(JSON.stringify(s, (k, v) => k === 'additionalProperties' ? undefined : v)); }
function geminiError(status, text){
  const t = String(text || ''); let msg = ''; try{ msg = (JSON.parse(t).error || {}).message || ''; }catch{}
  if (status === 400 && /api key/i.test(msg + t)) return 'Gemini did not accept the key. Check it in Settings, Coach.';
  if (status === 403) return 'Gemini refused the key here. If the key is restricted, allow this site and the Generative Language API.';
  if (status === 404) return 'That Gemini model is not available to this key. Pick another in Settings, Coach.';
  if (status === 429) return 'The Gemini key has hit its limit for now. Try again later.';
  return `Gemini could not answer (status ${status}). ${msg.slice(0, 160)}`;
}
async function geminiModels(key){
  const res = await fetch(`${GEMINI}/models?pageSize=200`, {headers:{'x-goog-api-key':key}});
  if (!res.ok) throw new Error(geminiError(res.status, await res.text()));
  const data = await res.json();
  const ids = (data.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name || '').replace(/^models\//, ''))
    .filter(id => /^gemini/.test(id) && !/embedding|image|tts|audio|live|vision|robotics|computer/.test(id));
  const num = id => { const m = /gemini-(\d+(?:\.\d+)?)/.exec(id); return m ? parseFloat(m[1]) : 0; };
  ids.sort((a, b) => num(b) - num(a) || a.localeCompare(b));
  const pick = ids.includes(GEMINI_DEFAULT) ? GEMINI_DEFAULT : (ids.find(id => /flash/.test(id) && !/lite|preview|exp/.test(id)) || ids.find(id => /flash/.test(id)) || ids[0] || GEMINI_DEFAULT);
  return {ids, pick};
}
/* One way to ask whichever coach is set: a system prompt, a message and a schema.
   Returns the parsed answer and the model's name. Metered coaches count one read. */
async function askModel(entry, system, user, schema, opts = {}){
  const c = me.coach; const cls = groupFor(entry); const shape = opts.shape || '';
  if (c.mode === 'preview'){
    if (!SAMPLE) throw new Error('Claude is not available in this view. Open the preview in claude.ai, or use the school coach link.');
    let data;
    try{ data = await SAMPLE.json(system + '\n\n' + shape + '\n\n' + user, {modelTier:'default', cache:false}); }
    catch(e){
      const m = {not_granted:'You did not allow this preview to use Claude.', rate_limited:'Claude is busy for this account. Try again in a minute.', refused:'Claude declined to read this one.', invalid_json:'Claude answered in a shape the page could not read. Try again.', sampling_disabled:'Claude is not available for this account.', session_expired:'Sign in to claude.ai again.'};
      throw new Error(m[e && e.code] || (e && e.message) || 'The preview coach could not answer.');
    }
    if (!data || typeof data !== 'object') throw new Error('Claude answered in a shape the page could not read.');
    return {data, model:'claude (preview)'};
  }
  if (c.mode === 'local'){
    // Chrome's built in Prompt API (desktop and Chromebook Plus only).
    if (typeof LanguageModel === 'undefined') throw new Error('This browser has no built in AI. It needs Chrome 148 or newer on a laptop or Chromebook Plus. Use the school coach link instead.');
    if (await LanguageModel.availability() === 'unavailable') throw new Error('Built in AI is not available on this device.');
    const session = await LanguageModel.create({initialPrompts:[{role:'system', content:system + '\n\n' + shape}]}); let text;
    try{ text = await session.prompt(user, {responseConstraint:schema}); }catch{ text = await session.prompt(user); }
    try{ session.destroy && session.destroy(); }catch{}
    return {data:parseModelJson(text), model:'chrome-built-in'};
  }
  if (METERED.includes(c.mode) && !opts.test && readsLeft() <= 0) throw new AllowanceError(`You have used today’s ${dailyLimit()} coach reads. The built in read stands; the coach is back tomorrow.`);
  if (c.mode === 'gemini'){
    if (!c.geminiKey) throw new Error('No Gemini key saved yet. Add one in Settings, Coach.');
    const model = c.geminiModel || GEMINI_DEFAULT;
    const body = {systemInstruction:{parts:[{text:system}]}, contents:[{role:'user', parts:[{text:user}]}],
      generationConfig:{responseMimeType:'application/json', responseJsonSchema:geminiSchema(schema), temperature:0.4}};
    const call = () => fetch(`${GEMINI}/models/${encodeURIComponent(model)}:generateContent`, {method:'POST', headers:{'Content-Type':'application/json', 'x-goog-api-key':c.geminiKey}, body:JSON.stringify(body)});
    let res = await call();
    if (res.status === 400){
      const t = await res.text();
      if (/api key/i.test(t)) throw new Error(geminiError(400, t));
      // an older model or API version that does not take the schema: ask for JSON by instruction instead
      delete body.generationConfig.responseJsonSchema; body.systemInstruction.parts[0].text = system + '\n\n' + shape;
      res = await call();
    }
    if (!res.ok) throw new Error(geminiError(res.status, await res.text()));
    const data = await res.json(); const cand = (data.candidates || [])[0];
    if (!cand) throw new Error(data.promptFeedback && data.promptFeedback.blockReason ? 'Gemini declined to read this one. The built in feedback stands.' : 'Gemini gave no answer. Try again.');
    const text = ((cand.content && cand.content.parts) || []).map(p => p.text || '').join('');
    if (!opts.test) countRead();
    return {data:parseModelJson(text), model:'gemini:' + model};
  }
  const body = {
    model:c.model || 'claude-opus-5', max_tokens:opts.maxTokens || 1800, system,
    messages:[{role:'user', content:user}],
    output_config:{effort:'low', format:{type:'json_schema', schema}},
    fallbacks:'default'
  };
  let res;
  if (c.mode === 'relay'){
    const r = relayFor(entry) || {}; const url = c.relayUrl || r.url || ''; const token = c.token || r.token || '';
    if (!url) throw new Error('No coach link set. Ask your teacher for the group file, or add the link in Settings.');
    const student = (await sha256Hex('cdl:' + token + ':' + (me.email || me.id))).slice(0, 32);
    res = await fetch(url, {method:'POST', headers:{'Content-Type':'application/json', 'x-class-token':token, 'x-class-code':(cls && cls.code) || '', 'x-student':student}, body:JSON.stringify(body)});
  } else if (c.mode === 'key'){
    if (!c.key) throw new Error('No API key saved. Add one in Settings, or switch to the built in coach.');
    res = await fetch('https://api.anthropic.com/v1/messages', {method:'POST', headers:{
      'Content-Type':'application/json', 'x-api-key':c.key, 'anthropic-version':'2023-06-01',
      'anthropic-beta':'server-side-fallback-2026-07-01', 'anthropic-dangerous-direct-browser-access':'true'}, body:JSON.stringify(body)});
  } else throw new Error('The AI coach is off. The built in coach is already reading your entry.');
  if (!res.ok){
    let t = ''; try{ t = await res.text(); }catch{}
    if (res.status === 401 || res.status === 403) throw new Error('The coach service did not accept the key or class token. Check Settings.');
    if (res.status === 429) throw new Error('The coach is busy. Try again in a minute.');
    throw new Error(`The coach could not answer (status ${res.status}). ${t.slice(0, 140)}`);
  }
  const data = await res.json();
  if (data.stop_reason === 'refusal') throw new Error('The coach declined to answer this one. The built in feedback still stands.');
  if (!opts.test) countRead();
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  return {data:parseModelJson(text), model:data.model || body.model};
}
/* The full read of an entry: the profile first, then the entry. An entry with nothing written is never sent. */
async function aiCoach(entry, opts = {}){
  if (!opts.test && !hasAnyAnswer(entry)) return nothingRead(entry);
  const cls = groupFor(entry); const stmts = opts.noStatements ? [] : myStatements();
  const profile = opts.test ? null : profileFor(entry, opts);
  const {data, model} = await askModel(entry, coachSystem(cls, stmts, me.prefs.tone, STMT_SET), entryForCoach(entry, profile), coachSchema(stmts), {test:opts.test, shape:shapeHint(stmts)});
  return finish(entry, data, model, stmts, profile);
}
/* Help while writing, from the AI: once per entry, on the question the student is stuck on. */
async function aiStuck(entry, qid, level){
  const profile = profileFor(entry);
  const {data} = await askModel(entry, stuckSystem(), stuckUser(entry, qid, level, profile), STUCK_SCHEMA, {shape:'Reply with only one JSON object and no other text, with exactly these keys: question, frame, model.', maxTokens:500});
  const own = normText((entry.answers || {})[qid]);
  const clean = t => { t = String(t || '').trim().slice(0, 300); return t && !(own.split(' ').length >= 5 && normText(t).includes(own.split(' ').slice(0, 5).join(' '))) ? t : ''; };
  const frame = level >= 2 ? clean(data.frame) : ''; const model = level >= 3 ? clean(data.model) : '';
  return {level, question:String(data.question || '').slice(0, 240), frame:frame.includes('___') ? frame : '', model, source:'ai'};
}

/* The smart action: every logged entry is read. The built in read is instant;
   with a coach configured, the entry (no name, no email) is read once per
   version of its words. */
const aiPending = new Set(); const aiErrors = new Map();
function aiReady(){ return !!(me && me.coach && me.coach.mode !== 'builtin'); }
function autoEval(){ return aiReady() && me.coach.auto !== false; }
function aiFresh(e){ return !!(e.coach && e.coach.ai && e.coach.ai.inputHash && e.coach.ai.inputHash === inputHash(e, myStatements())); }
async function runAiFor(e){
  if (aiPending.has(e.id) || aiFresh(e) || !hasAnyAnswer(e)) return;
  aiPending.add(e.id); aiErrors.delete(e.id);
  try{ const r = await aiCoach(e); e.coach = e.coach || {}; e.coach.ai = r; if (r.e21cc) e.e21cc = r.e21cc; saveDb(); }
  catch(err){ aiErrors.set(e.id, {msg:err.message, allowance:err instanceof AllowanceError}); }
  finally{ aiPending.delete(e.id); const h = location.hash || ''; if (h.startsWith('#/entry/' + e.id) || (h.startsWith('#/journal/') && hashParts().q.get('e') === e.id)) route(); }
}

/* ---------- entry text ---------- */
function nextStepOf(e){ return e.kind === 'grow' ? e.answers.r2 : e.kind === 'act' ? e.answers.t1 : e.answers.x3; }
/* D2: one plan on Home. The newest plan that is due (the day it names, or a week after it was written) is asked
   about, up to three weeks after; Not yet asks again in three days. Otherwise the next plan coming up is shown. */
const PLAN_ASK_FOR = 21 * 864e5, PLAN_AGAIN = 3 * 864e5;
function planToShow(E){
  const now = Date.now(), today = dayStart(now), checks = me.planChecks || {};
  const open = E.filter(e => e.kind !== 'across' && String(nextStepOf(e) || '').trim() && !me.done[e.id] && !(checks[e.id] && ['partly', 'no'].includes(checks[e.id].answer)));
  const due = open.find(e => { const d = planCheckDay(nextStepOf(e), e.created); const c = checks[e.id]; return d <= today && today - d <= PLAN_ASK_FOR && !(c && c.answer === 'notyet' && c.again > now); });
  if (due) return {e:due, due:planCheckDay(nextStepOf(due), due.created), named:!!planDue(nextStepOf(due), due.created), ask:true};
  const up = open.filter(e => planCheckDay(nextStepOf(e), e.created) > today).sort((a, b) => planCheckDay(nextStepOf(a), a.created) - planCheckDay(nextStepOf(b), b.created))[0];
  return up ? {e:up, due:planCheckDay(nextStepOf(up), up.created), named:!!planDue(nextStepOf(up), up.created), ask:false} : null;
}
function coachOf(e){ return e.coach && (e.coach.ai || e.coach.builtin); }
function depthOf(e){ const c = coachOf(e); return c ? c.depth : ''; }
function claimText(e){ const ls = (e.links || []).map(l => statementById(l.sid)).filter(Boolean).map(s => s.text); const t = (e.competencies || []).map(x => (compOf(x.id) || {}).label).filter(Boolean); return (ls.length ? 'I can statements: ' + ls.join('; ') + '. ' : '') + 'Claimed: ' + (t.length ? t.join('; ') : 'none') + (e.e21cc ? '. ' + e21ccSummary(e.e21cc) : ''); }
function entryTitle(e){
  if (e.kind === 'across') return `Look across: ${(basketOf(e.basket) || {}).short || ''}`;
  const ctx = e.context || {}; const name = ctx.name || e.subject || FRAMEWORKS[e.kind].name;
  return `${name}${e.topic ? ' · ' + e.topic : ''}`;
}
function contextLine(e){
  if (e.kind === 'across') return `Look across · ${termLabel(e.term)}`;
  const t = e.context && e.context.type; return `${FRAMEWORKS[e.kind].tagline}${t && t !== 'subject' ? ' · ' + contextTypeOf(t).label : ''}`;
}
function entryText(e, forAdult){
  const fw = FRAMEWORKS[e.kind]; const L = [];
  L.push(`${fw.tagline} · ${entryTitle(e)} · ${fmtDate(e.created)}`);
  if (forAdult && me) L.push(`${me.name}${me.email ? ' <' + me.email + '>' : ''}`);
  if (e.kind === 'act' && e.feedbackText) L.push(`Feedback (${e.feedbackFrom || 'teacher'}): ${e.feedbackText}`);
  for (const s of fw.steps) for (const q of s.qs) L.push(`${s.letter} · ${q.q.replace(/<[^>]+>/g, '')}\n${e.answers[q.id] || '(blank)'}`);
  if (e.kind !== 'across') L.push(claimText(e));
  const c = coachOf(e); if (c && DEPTHS[c.depth]) L.push(`Depth: ${DEPTHS[c.depth].label}`);
  return L.join('\n\n');
}

/* ---------- adults and sharing: nothing is shared until the student says so ---------- */
const SECTIONS = [['grow', 'GROW'], ['act', 'ACT'], ...DOMAINS.map(d => [d.id, d.short])];
/* ---------- your teachers, picked from the school staff list (A2) ---------- */
function staffList(){ return (db.staff && Array.isArray(db.staff.list)) ? db.staff.list : []; }
function staffByEmail(email){ const e = String(email || '').toLowerCase(); return staffList().find(t => t.email === e) || null; }
const byStaffName = (a, b) => a.name.localeCompare(b.name);
// who on the list teaches this subject at the student's Sec level (a subject with no levels: every level), or has this CCA
function staffFor(kind, name){
  const n = String(name || '').toLowerCase();
  if (kind === 'cca') return staffList().filter(t => (t.ccas || []).some(c => c.toLowerCase() === n)).sort(byStaffName);
  return staffList().filter(t => (t.subjects || []).some(x => sameSubject(x.name, name) && (!x.levels || !x.levels.length || !me.level || x.levels.includes(me.level)))).sort(byStaffName);
}
function pickedFor(kind, name){
  const T = me.teachers || {}; if (kind === 'form') return T.form || null;
  const map = kind === 'cca' ? T.ccas : T.subjects; if (!map) return null;
  const k = Object.keys(map).find(x => kind === 'cca' ? x.toLowerCase() === String(name).toLowerCase() : sameSubject(x, name));
  return k ? map[k] : null;
}
// the teacher an entry belongs with: its subject's or CCA's teacher, when the student picked one
function teacherFor(e){
  const ctx = (e && e.context) || {type:'subject', name:e && e.subject};
  if (!ctx.name || !['subject', 'cca'].includes(ctx.type || 'subject')) return null;
  const p = pickedFor(ctx.type === 'cca' ? 'cca' : 'subject', ctx.name); return p ? adultById('t:' + p.email) : null;
}
// each picked teacher once, with every role they hold for this student
function staffAdults(){
  const T = me.teachers || {}; const by = {};
  const add = (p, role, what) => { if (!p || !p.email) return; const t = staffByEmail(p.email); const a = by[p.email] = by[p.email] || {id:'t:' + p.email, name:(t && t.name) || p.name || 'Teacher', email:p.email, roles:[], teaches:[], staff:true, onList:!!t, sink:null, group:false, groupCode:''};
    if (!a.roles.includes(role)) a.roles.push(role); if (what && !a.teaches.includes(what)) a.teaches.push(what); };
  for (const [what, p] of Object.entries(T.subjects || {})) add(p, 'Subject teacher', what);
  for (const [what, p] of Object.entries(T.ccas || {})) add(p, 'CCA teacher', what);
  add(T.form, 'Form teacher', '');
  return Object.values(by).map(a => Object.assign(a, {role:a.roles.join(' · '), groupLabel:a.teaches.join(', ')}));
}
function adults(){
  const out = [];
  for (const g of myGroups()){ const c = g.cfg; if (!c || !(c.teacherName || c.teacherEmail)) continue;
    out.push({id:'g:' + g.code, name:c.teacherName || 'Teacher', email:c.teacherEmail || '', role:ROLE_OF[groupType(g)] || 'Teacher', groupCode:g.code, groupLabel:c.subject || g.code, sink:c.sink || null, group:true}); }
  out.push(...staffAdults());
  for (const a of Object.values(me.shares.adults)) out.push(Object.assign({sink:null, group:false, groupCode:''}, a));
  return out;
}
function adultById(id){ return adults().find(a => a.id === id) || null; }
function scopeOf(a){ return me.shares.scope[a.id] || (a.group ? 'group' : a.staff && a.teaches.length && !a.roles.includes('Form teacher') ? 'teaches' : 'all'); }
function sectionsOf(a){ return Object.entries(me.shares.sections).filter(([, ids]) => ids.includes(a.id)).map(([k]) => k); }
function sharesEntry(a, e){
  const secs = sectionsOf(a);
  if (e.kind === 'across') return secs.includes(e.basket);
  if (!secs.includes(e.kind)) return false;
  const sc = scopeOf(a);
  if (sc === 'teaches'){ const t = teacherFor(e); return !!t && t.id === a.id; }
  return sc === 'all' || !a.groupCode || e.groupCode === a.groupCode;
}
function version(e){ return e.updated || e.created; }
function isSent(a, e){ return !!(e.sent && e.sent[a.id] >= version(e)); }
/* What a domain shares: each competency's level, and the statements under way with the quotes that back them. */
function basketSnapshot(b){
  const entries = me.entries; const comps = COMPETENCIES.filter(c => c.d === b);
  const levels = {}; for (const c of comps){ const L = levelOf(entries, STMT_SET, c.id, me.confirmed); if (!L.none) levels[c.id] = {level:L.level, waiting:L.waiting, secured:L.secured, total:L.total}; }
  const all = STMT_SET.list.filter(s => s.basket === b);
  const ksvd = {}; for (const e of entries) for (const k of ((e.e21cc && e.e21cc.ksvd) || [])){ const it = ksvdById(coreSet(), k.id); if (it && k.strength !== 'glimpse' && compOf(it.comp) && compOf(it.comp).d === b) ksvd[k.id] = (ksvd[k.id] || 0) + 1; }
  return {basket:b, set:STMT_SET.id, band:myBand(), sec:me.level || null, look:LEVEL_LOOK, evidence:entries.filter(e => e.kind !== 'across' && basketsOf(e).includes(b)).length, levels, ksvd, total:all.length,
    statements:all.map(s => { const st = statementStatus(entries, s); return {id:s.id, text:s.text, comp:s.comp, band:s.band, state:st.state, quotes:st.backing.slice(0, 3).map(k => ({eid:k.e.id, quote:k.l.quote}))}; }).filter(x => x.state !== 'none')};
}
function snapHash(s){ return fnvHex(JSON.stringify(s.statements) + '|' + JSON.stringify(s.levels || {}) + '|' + JSON.stringify(s.ksvd || {}) + '|' + s.evidence); }
function unsentFor(a){
  const items = me.entries.filter(e => sharesEntry(a, e) && !isSent(a, e)).sort((x, y) => x.created - y.created).map(e => ({t:'e', id:e.id, title:entryTitle(e), e}));
  for (const b of BASKET_IDS) if (sectionsOf(a).includes(b)){ const s = basketSnapshot(b); if ((me.sentBaskets[a.id] || {})[b] !== snapHash(s)) items.push({t:'b', id:'basket:' + b, title:`${basketOf(b).short}: statements and evidence`, b, snap:s}); }
  return items;
}
function toPayloadItem(it){ return it.t === 'e' ? {t:'e', e:compactEntry(it.e)} : {t:'b', b:it.snap}; }
function markSent(a, items){
  const now = Date.now();
  for (const it of items){
    if (it.t === 'e'){ const e = me.entries.find(x => x.id === it.id); if (e){ e.sent = e.sent || {}; e.sent[a.id] = Math.max(now, version(e)); e.pushed = {at:now, kind:a.sink ? a.sink.kind : 'link'}; } }
    else { me.sentBaskets[a.id] = me.sentBaskets[a.id] || {}; me.sentBaskets[a.id][it.b] = snapHash(it.snap); }
  }
  saveDb();
}
async function senderInfo(){ return {name:me.name, email:me.email, tag:me.email ? await emailTag(me.email) : '', groups:me.groups.map(g => g.code)}; }
function readableFields(a, slice){
  const head = {timestamp:new Date().toISOString(), studentName:me.name, studentEmail:me.email, classCode:a.groupCode || ((me.groups[0] || {}).code || ''), teacherEmail:a.email || '',
    section:[...new Set(slice.map(x => x.t === 'b' ? x.b.basket : x.e.kind))].join(', ')};
  if (slice.length === 1 && slice[0].t === 'e'){
    const e = me.entries.find(x => x.id === slice[0].e.id) || slice[0].e;
    return Object.assign(head, {framework:e.kind.toUpperCase(), subject:(e.context && e.context.name) || e.subject || '', context:contextTypeOf(e.context && e.context.type).label, topic:e.topic || '',
      entry:entryText(e, false).slice(0, 1500), competencies:claimText(e).slice(0, 1500), depth:depthOf(e), nextStep:(nextStepOf(e) || '').slice(0, 500), entryId:e.id});
  }
  return Object.assign(head, {framework:'BUNDLE', subject:'', context:'', topic:'', depth:'', nextStep:'', competencies:'',
    entry:slice.map(x => x.t === 'e' ? `${x.e.kind.toUpperCase()} · ${(x.e.context && x.e.context.name) || ''}${x.e.topic ? ' · ' + x.e.topic : ''}` : `Basket · ${basketOf(x.b.basket).short}`).join('\n').slice(0, 1500),
    entryId:slice.map(x => x.t === 'e' ? x.e.id : 'basket:' + x.b.basket).join(' ').slice(0, 500)});
}
/* The send sheet for one adult: their unsent items, ticked, or a given list. */
async function sendSheet(a, preset){
  const items = preset || unsentFor(a);
  if (!items.length){ toast(`Nothing new for ${a.name}.`); return; }
  dialog(`<h2>Send to ${esc(a.name)}</h2><p class="tiny">${esc(a.role)}${a.groupLabel ? ' · ' + esc(a.groupLabel) : ''} · ${a.sink && a.sink.kind === 'msforms' ? 'their Microsoft Form' : a.sink && a.sink.kind === 'gforms' ? 'their Google Form' : 'by email, or in Teams'}</p>
    <div class="stack" id="sendList">${items.map((it, i) => `<label class="pick-row"><input type="checkbox" data-i="${i}" checked><span><b>${esc(it.title)}</b><small>${it.t === 'e' ? esc(contextLine(it.e)) + ' · ' + fmtDay(it.e.created) + (it.e.sent && it.e.sent[a.id] ? ' · updated since you sent it' : '') : 'Your statements, the quotes that back them, and your evidence count'}</small></span></label>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="dGo">${icon('send')} Send</button><button class="btn sec" id="dClose">Cancel</button></div>`);
  $('#dClose').onclick = closeDialog;
  $('#dGo').onclick = async () => { const chosen = $$('#sendList input').filter(x => x.checked).map(x => items[+x.dataset.i]); if (!chosen.length) return toast('Tick at least one.'); $('#dGo').disabled = true; await deliver(a, chosen); };
}
async function deliver(a, chosen){
  // 6.0: signed in with the school account, a teacher with an email gets it through OneDrive
  if (typeof cloudMine === 'function' && cloudMine() && a.email && !a.viaLink && !(a.sink && a.sink.url)) return cloudDeliver(a, chosen);
  const from = await senderInfo(); const payloadItems = chosen.map(toPayloadItem); const sink = a.sink;
  if (sink && sink.url && (sink.kind === 'msforms' || sink.kind === 'gforms')){
    if (!mappedCount(sink, Object.fromEntries(FORM_FIELDS.map(f => [f, 1])))){ dialog(`<h2>The drop box is not set up</h2><p>${esc(a.name)}’s form has no field map yet. Tell them, or send a link instead.</p><div class="row"><button class="btn" id="dLink">${icon('link')} Send a link instead</button><button class="btn sec" id="dClose">Close</button></div>`); $('#dClose').onclick = closeDialog; $('#dLink').onclick = () => deliver(Object.assign({}, a, {sink:null}), chosen); return; }
    const subs = await buildSubmissions(sink, slice => readableFields(a, slice), from, payloadItems);
    const parts = subs.map(s => ({items:s.items.map(pi => chosen.find(c => (pi.t === 'e' ? c.id === pi.e.id : c.id === 'basket:' + pi.b.basket))), fields:s.fields, url:s.url}));
    if (sink.kind === 'gforms'){ for (const p of parts) FormsTransport.postGoogle(sink, p.fields); markSent(a, chosen); closeDialog(); toast(`Sent to ${a.name}’s sheet.`); route(); return; }
    return msStep(a, parts, 0);
  }
  // no drop box: a link that opens in the adult's teacher console, by email first (6.3), or in Teams
  if (!me.email) return askEmail(a, chosen);
  const link = consoleUrl() + '#/in?p=' + await packCDL('i', {v:1, from, to:a.id, items:payloadItems});
  const m = sendMail(a, chosen, link);
  const draw = () => {
    const r = myMail();
    dialog(`<h2>Send to ${esc(a.name)}</h2><p>The Log copies this message for you. ${a.email ? 'Tap' : 'Add their address, then tap'} inside the email, paste, and press Send.</p>
      <div class="letter" id="dMsg" data-link="${esc(link)}" role="group" aria-label="Your message">${m.view}</div>
      <div class="row" style="margin-top:12px"><a class="btn" id="dMail" href="${esc(letterMail(r.id, m))}"${r.id === 'app' ? '' : ' target="_blank" rel="noopener"'}>${icon('mail')} Copy and open email</a></div>
      <div class="f" style="margin-top:12px"><span class="flabel" id="dViaL">Open it in</span><div class="seg" role="group" aria-labelledby="dViaL">${MAIL_ROUTES.map(x => `<button type="button" data-mail="${x.id}" class="${x.id === r.id ? 'on' : ''}" aria-pressed="${x.id === r.id}">${x.label}</button>`).join('')}</div></div>
      <div class="row" style="margin-top:12px">${a.email ? `<a class="btn sec" id="dTeams" href="${esc(letterTeams(m))}" target="_blank" rel="noopener">${icon('send')} Copy and open Teams</a>` : ''}<button class="btn sec" id="dCopy">${icon('copy')} Copy link</button></div>
      <p class="tiny" style="margin-top:8px">Anyone with the link can read it, so send it only to them.</p>
      <div class="row" style="margin-top:10px"><button class="btn acc" id="dDone">${icon('check')} I sent it</button><button class="btn ghost" id="dClose">Not yet</button></div>`);
    $('#dMail').onclick = e => { if (letterTap(e.currentTarget, m, letterMail(r.id, m, true))) toast('Copied. Paste it into the email.', 3600); };
    const t = $('#dTeams'); if (t) t.onclick = () => { if (letterTap(t, m, letterTeams(m, true))) toast('Copied. Paste it into the chat.', 3600); };
    $$('[data-mail]').forEach(b => b.onclick = () => { me.prefs.mail = b.dataset.mail; saveDb(); draw(); const on = $('[data-mail].on'); if (on) on.focus(); });
    $('#dCopy').onclick = () => copyText(link);
    $('#dDone').onclick = () => { markSent(a, chosen); closeDialog(); toast(`Marked as sent to ${a.name}.`); route(); };
    $('#dClose').onclick = closeDialog;
  };
  draw();
}
/* 6.3: the student's mail. Student iCON is Gmail; anyone else starts with the device's own mail app, and a choice is kept. */
function myMail(){ return mailRoute(me.prefs.mail || (/@(students\.edu\.sg|gmail\.com)$/i.test(me.email || '') ? 'gmail' : 'app')); }
/* 6.4: what is being sent, in words: for the message ("my GROW journal entry on Titration") and for its subject. */
function sentWords(chosen){
  if (chosen.length > 1) return chosen.every(x => x.t === 'e' && x.e.kind !== 'across') ? {see:`my ${chosen.length} journal entries`, sub:`${chosen.length} journal entries`} : {see:`${chosen.length} items from my E21CC Log`, sub:`${chosen.length} items`};
  const x = chosen[0]; const area = id => (basketOf(id) || {}).short || 'my learning';
  if (x.t === 'b') return {see:`my I can statements and evidence for ${area(x.b)}`, sub:`I can statements for ${area(x.b)}`};
  if (x.e.kind === 'across') return {see:`my look across ${area(x.e.basket)}`, sub:`Look across ${area(x.e.basket)}`};
  const w = entryWords(x.e); return {see:`my ${w.kind} journal entry${w.on}`, sub:w.kind + w.on};
}
function sendMail(a, chosen, link){
  const g = a.groupCode || ((me.groups[0] || {}).code || ''); const w = sentWords(chosen);
  return letter({to:a.email, cc:me.email, subject:`${MAIL_TAG} ${me.name}${g ? ', ' + g : ''}: ${w.sub}`, link,
    paras:[`Dear ${a.name},`, {see:`Please see ${w.see}`}, `Thank you for your advice, ${a.name}.`, `Regards,\n${me.name}${g ? ` (${g})` : ''}`]});
}
/* A reply finds the student by their school email, so sending asks for it once. */
function askEmail(a, chosen){
  dialog(`<h2>Your school email first</h2><p>${esc(a.name)}’s reply finds your log by your email, and your copy goes there.</p>
    <form id="dEmailF"><label class="f"><span>School email</span><input class="in" name="email" type="email" required maxlength="120" placeholder="name@students.edu.sg" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="email"></label>
    <div class="row"><button class="btn" type="submit">${icon('arrow')} Save and go on</button><button class="btn ghost" type="button" id="dClose">Cancel</button></div></form>`);
  $('#dClose').onclick = closeDialog;
  $('#dEmailF').onsubmit = ev => { ev.preventDefault(); const v = String(new FormData(ev.target).get('email') || '').trim(); if (!v) return; setEmail(me, v); saveDb(); deliver(a, chosen); };
}
function msStep(a, parts, k){
  const p = parts[k]; const n = parts.length;
  dialog(`<h2>${n > 1 ? `Part ${k + 1} of ${n}` : 'One more tap'}</h2><p>Open ${esc(a.name)}’s form: your ${plural(p.items.length, 'item')} ${p.items.length === 1 ? 'is' : 'are'} already filled in. Check it, then press <b>Submit</b> there.</p>
    <div class="row"><a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener" id="dOpen">${icon('send')} Open the form</a></div>
    <div class="row" style="margin-top:12px"><button class="btn acc" id="dDone">${icon('check')} I pressed Submit</button><button class="btn ghost" id="dClose">Not yet</button></div>`);
  $('#dDone').onclick = () => { markSent(a, p.items); if (k + 1 < n) msStep(a, parts, k + 1); else { closeDialog(); toast(`Sent to ${a.name}.`); route(); } };
  $('#dClose').onclick = closeDialog;
}

/* ---------- margin notes arrive by link: index.html#/note?n=CDL1.n.… ---------- */
/* One teacher's note as the log keeps it. A review of a claim also carries its verdict, the statement, and the sentence the teacher read. */
function noteIn(n, by){
  const note = {id:String(n.id), by:String(by.name || 'Your teacher').slice(0, 60), role:String(by.role || '').slice(0, 40), at:n.at || Date.now(), anchor:String(n.anchor || 'entry'), text:String(n.text).slice(0, 600), seen:false};
  if ((n.verdict === 'yes' || n.verdict === 'notyet') && n.sid){ note.verdict = n.verdict; note.sid = String(n.sid).slice(0, 40); note.quote = String(n.quote || '').slice(0, 400); }
  return note;
}
/* Notes for this log, from any route: added where their entry is, waiting where it is not. Returns what landed. */
function landNotes(list, by){
  let added = 0, pending = 0, first = null; const landed = new Set();
  for (const n of (Array.isArray(list) ? list : [])){
    if (!n || !n.id || !n.text) continue;
    const note = noteIn(n, by || {});
    const e = me.entries.find(x => x.id === n.eid);
    if (!e){ if (!me.pendingNotes.some(p => p.note.id === note.id)){ me.pendingNotes.push({eid:n.eid, note}); pending++; } continue; }
    if (!(e.notes = e.notes || []).some(x => x.id === note.id)){ e.notes.push(note); added++; first = first || e.id; landed.add(e.id); }
  }
  return {added, pending, first, entries:landed.size};
}
async function importNoteLink(text){
  const got = await unpackCDL(text); if (!got || got.kind !== 'n') throw new Error('That link is not a note link.');
  const d = got.data || {};
  if (!me.email) throw new Error('Add your school email in Settings first. Notes find you by it.');
  if (d.to !== await emailTag(me.email)) throw new Error('This note is addressed to a different student email. Check the email in Settings, or ask your teacher to resend it.');
  const by = d.by || {}; let added = 0, pending = 0, first = null; const confirmed = [], landed = new Set();
  // a teacher's confirmation of the top level in a competency
  for (const c of (Array.isArray(d.confirms) ? d.confirms : [])){ if (!c || !compOf(c.comp) || compOf(c.comp).d === 'sec') continue; me.confirmed[c.comp] = {by:String(by.name || 'Your teacher').slice(0, 60), role:String(by.role || '').slice(0, 40), at:Number(c.at) || Date.now()}; confirmed.push(c.comp); }
  for (const n of (Array.isArray(d.notes) ? d.notes : [])){
    if (!n || !n.id || !n.text) continue;
    const note = noteIn(n, by);
    const e = me.entries.find(x => x.id === n.eid);
    if (!e){ if (!me.pendingNotes.some(p => p.note.id === note.id)){ me.pendingNotes.push({eid:n.eid, note}); pending++; } continue; }
    if (!e.notes.some(x => x.id === note.id)){ e.notes.push(note); added++; first = first || e.id; landed.add(e.id); }
  }
  saveDb();
  return {added, pending, first, entries:landed.size, confirmed, by:by.name || 'Your teacher'};
}
function applyPendingNotes(){
  let n = 0; me.pendingNotes = (me.pendingNotes || []).filter(p => { const e = me.entries.find(x => x.id === p.eid); if (!e) return true; if (!e.notes.some(x => x.id === p.note.id)){ e.notes.push(p.note); n++; } return false; });
  return n;
}
function stashLink(){ const h = location.hash || ''; if (!h.startsWith('#/note')) return false; try{ sessionStorage.setItem('cdl.link', h); }catch{} try{ history.replaceState(null, '', location.pathname + location.search + '#/'); }catch{ location.hash = '#/'; } return h; }
async function processStashedLink(h){
  if (!h){ try{ h = sessionStorage.getItem('cdl.link'); }catch{} }
  if (!h || !me || (me.pin && !unlocked)) return;
  try{ sessionStorage.removeItem('cdl.link'); }catch{}
  const q = new URLSearchParams(h.split('?')[1] || '');
  try{
    const r = await importNoteLink(q.get('n') || '');
    if (r.confirmed.length){ const L = r.confirmed.map(c => compOf(c).label).join(', '); toast(`${r.by} confirmed ${levelWords()[2]} in ${L}.`, 4200); location.hash = '#/c/' + r.confirmed[0]; }
    // notes on one entry open it; notes on several open Home, where From your teachers lists them all
    else if (r.added){ toast(`${plural(r.added, 'note')} from ${r.by}.`, 3200); const to = r.entries > 1 ? '#/' : '#/entry/' + r.first; if (location.hash === to) route(); else location.hash = to; }
    else if (r.pending) dialog(`<h2>A note for an entry not on this device</h2><p>${esc(r.by)} wrote on ${plural(r.pending, 'entry', 'entries')} that this device does not have. Import your exported log (Settings, Your data) and the note will land in place.</p><div class="row"><button class="btn sec" id="dClose">OK</button></div>`), $('#dClose').onclick = closeDialog;
    else toast('You already have these notes.');
  }catch(err){ dialog(`<h2>That note did not open</h2><p>${esc(err.message)}</p><div class="row"><button class="btn sec" id="dClose">OK</button></div>`); $('#dClose').onclick = closeDialog; }
}

/* ---------- 6.3: back in from an email ----------
   A link in an email opens in the browser, which is not always where the log is (a Log opened from its Home Screen
   icon keeps its own copy). So the whole email can be pasted here instead: a teacher's reply lands beside the entry,
   and an email the student once sent brings those entries back. Several emails at once are fine. */
async function readPasted(text){
  const out = {notes:[], sent:[], bad:0};
  for (const t of cdlTokens(text)){
    try{ const g = await unpackCDL(t); if (g.kind === 'n') out.notes.push(t); else if (g.kind === 'i' && g.data && g.data.from) out.sent.push(g.data); }catch{ out.bad++; }
  }
  return out;
}
/* What a teacher was sent is a compact copy. As a log entry again: safe ids, its claims, and already sent to that teacher. */
function entryBack(e, to){
  if (!e || !/^[\w-]{1,40}$/.test(String(e.id || '')) || !FRAMEWORKS[e.kind] || (e.kind === 'across' && !basketOf(e.basket))) return null;
  const x = JSON.parse(JSON.stringify(e)); x.created = Number(x.created) || Date.now(); x.updated = Number(x.updated) || x.created;
  x.links = (Array.isArray(x.links) ? x.links : []).filter(l => l && statementById(l.sid)).map(l => ({sid:l.sid, quote:String(l.quote || '').slice(0, 400), at:x.updated}));
  x.competencies = (Array.isArray(x.competencies) ? x.competencies : []).filter(c => c && compOf(c.id)); x.notes = []; x.sent = to ? {[String(to).slice(0, 140)]:x.updated} : {};
  delete x.read; delete x.depth; delete x.question; const said = x.answers && typeof x.answers === 'object' ? x.answers : {}; if (!stepsFor(x).flatMap(s => s.qs).some(q => String(said[q.id] || '').trim())) return null; x.fromEmail = true; return migrateEntry(x);
}
/* The coach's read does not travel, so the built in one is made again once the log is open. */
function readsAgain(){ for (const e of me.entries) if (e.fromEmail){ delete e.fromEmail; try{ if (!e.coach) e.coach = {builtin:builtinCoach(e, groupFor(e), profileFor(e)), ai:null}; if (!e.e21cc) e.e21cc = builtinE21cc(e, myStatements()); }catch{} } }
function entriesIn(sent){ return sent.flatMap(d => (Array.isArray(d.items) ? d.items : []).filter(i => i && i.t === 'e').map(i => entryBack(i.e, d.to)).filter(Boolean)); }
const NO_LINK = 'There is no Log link in that. Copy the whole email and paste it here. Or press and hold the word “here” in it, copy the link, and paste that.';
const CUT_LINK = 'The link in that email is cut short. Open the email in full, select everything, copy, and paste it here.';
async function bringPasted(text){
  const got = await readPasted(text); const said = []; let landed = 0;
  if (!got.notes.length && !got.sent.length) return {error:got.bad ? CUT_LINK : NO_LINK};
  const tag = me.email ? await emailTag(me.email) : '';
  const mine = got.sent.filter(d => me.email ? d.from.tag === tag || String(d.from.email || '').toLowerCase() === me.email : sameName(d.from.name, me.name));
  if (got.sent.length && !mine.length && !got.notes.length) return {error:`That email is from ${String(got.sent[0].from.name || 'another student').slice(0, 60)}’s log, not this one.`};
  if (mine.length){ const r = mergeBackup(me, {entries:entriesIn(mine), email:mine[0].from.email || ''}); readsAgain(); landed += applyPendingNotes(); saveDb(); if (r.added || r.updated) said.push(mergeWords(r)); }
  let error = '', by = '', waiting = 0;
  for (const t of got.notes){ try{ const r = await importNoteLink(t); landed += r.added; waiting += r.pending; by = r.by; if (r.confirmed.length) said.push(`${r.by} confirmed ${levelWords()[2]} in ${r.confirmed.map(c => compOf(c).label).join(', ')}.`); }catch(err){ error = err.message; } }
  if (landed) said.push(`${plural(landed, 'note')}${by ? ' from ' + by : ''}.`);
  if (waiting) said.push(`${plural(waiting, 'note')} will land once the entry is on this device: paste the email you sent, too.`);
  if (!said.length && error) return {error};
  return {text:said.join(' ') || 'You already have everything in that email.'};
}
function pasteDialog(){
  dialog(`<h2>Paste from an email</h2><p>A teacher’s reply, or an email you sent: select everything in it, copy, and paste it here. Several emails at once are fine.</p>
    <label class="f"><span>The email</span><textarea class="in" id="pText" style="min-height:140px"></textarea></label><p class="tiny" id="pMsg" role="alert"></p>
    <div class="row"><button class="btn" id="pGo">${icon('arrow')} Bring it in</button><button class="btn ghost" id="dClose">Cancel</button></div>`);
  $('#dClose').onclick = closeDialog; keepLinks($('#pText')); $('#pText').focus();
  $('#pGo').onclick = async () => { const r = await bringPasted($('#pText').value); if (r.error){ $('#pMsg').textContent = r.error; $('#pText').focus(); return; } closeDialog(); toast(r.text, 4600); route(); };
}
/* On a device with no log: the emails a student sent become the log, or are added to the one here with that name. */
async function logFromPasted(text){
  const got = await readPasted(text);
  if (!got.sent.length) return {error:got.notes.length ? 'That is a teacher’s reply. Bring your log in first: paste an email you sent, or use a backup. Then paste the reply.' : got.bad ? CUT_LINK : NO_LINK};
  const f = got.sent[0].from; const same = got.sent.filter(d => (d.from.tag || d.from.name) === (f.tag || f.name));
  const p = newProfile(String(f.name || 'Me').slice(0, 60), String(f.email || '').slice(0, 120), ''); p.groups = (Array.isArray(f.groups) ? f.groups : []).map(c => String(c).toUpperCase()).filter(c => /^[A-Z0-9-]{1,16}$/.test(c)).map(code => ({code, type:'subject'}));
  mergeBackup(p, {entries:entriesIn(same)}); if (!p.entries.length) return {error:'There are no entries in that email.'};
  for (const e of p.entries){ const c = e.context || {}; if (c.type === 'subject' && c.name && !p.experiences.subjects.includes(c.name)) p.experiences.subjects.push(c.name); if (c.type === 'cca' && c.name && !p.experiences.cca) p.experiences.cca = c.name; }
  return {profile:p};
}

/* ---------- 6.3: start again ---------- */
/* Clearing keeps what setup asked for; deleting removes the log from this device. A backup is offered first. */
const SETUP_KEEPS = ['id', 'name', 'email', 'groups', 'pin', 'pinKey', 'created', 'prefs', 'coach', 'level', 'band', 'experiences', 'teachers', 'shares', 'reminder'];
function resetDialog(){
  const cloud = typeof cloudMine === 'function' && cloudMine(); const n = plural(me.entries.length, 'entry', 'entries');
  dialog(`<h2>Reset my log</h2><p>This log has ${n}. A reset cannot be undone, and what you already sent stays with your teacher.</p>
    ${me.entries.length ? `<div class="row"><button class="btn sec" id="rsBackup">${icon('down')} Back up first</button></div>` : ''}
    <div class="stack" style="margin-top:14px">
      <div><button class="btn danger" id="rsClear">Clear my entries</button><p class="tiny" style="margin-top:4px">Entries, goals, notes and unfinished writing go${cloud ? ', here and in your OneDrive' : ''}. Your name, subjects, teachers and settings stay.</p></div>
      ${TEAMS ? '' : `<div><button class="btn danger" id="rsDelete">${icon('trash')} Delete this log</button><p class="tiny" style="margin-top:4px">Everything goes from this device, and you start from the first page.${cloud ? ' Your OneDrive keeps its copy.' : ''}</p></div>`}
    </div><div class="row" style="margin-top:10px"><button class="btn ghost" id="dClose">Keep my log</button></div>`);
  $('#dClose').onclick = closeDialog;
  const sure = (title, yes, go) => { dialog(`<h2>${title}</h2><p>${n} will go. This cannot be undone.</p><div class="row"><button class="btn danger" id="dYes">${yes}</button><button class="btn sec" id="dNo">Keep my log</button></div>`); $('#dNo').onclick = closeDialog; $('#dYes').onclick = go; };
  const b = $('#rsBackup'); if (b) b.onclick = async () => { if (await backupNow()) toast('Backed up. Keep the file somewhere safe, such as OneDrive.', 4200); };
  const c = $('#rsClear'); if (c) c.onclick = () => sure('Clear your entries?', 'Clear my entries', () => {
    // what goes is marked first, so another device or OneDrive does not bring it back
    markGone(...me.entries.map(e => e.id), ...(me.goals || []).map(g => g.id), ...(me.events || []).map(x => x.id), ...Object.keys(me.drafts || {}).map(k => 'd:' + k), ...Object.keys(me.confirmed || {}).map(c => 'c:' + c), ...Object.keys(me.milestones || {}).map(m => 'm:' + m));
    const p = {}; for (const k of [...SETUP_KEEPS, 'gone', 'cloud']) if (me[k] !== undefined) p[k] = me[k];
    me = db.profiles[me.id] = migrateProfile(Object.assign(p, {entries:[], drafts:{}, done:{}})); draft = null; saveDb(); closeDialog(); applyPrefs(); toast('Cleared. Your setup is still here.', 3600); if ((location.hash || '#/') === '#/') route(); else location.hash = '#/';
  });
  const del = $('#rsDelete'); if (del) del.onclick = () => sure(`Delete ${esc(me.name)}’s log from this device?`, 'Delete', () => { delete db.profiles[me.id]; db.current = null; me = null; draft = null; unlocked = false; rememberOpen(null); saveDb(); closeDialog(); applyPrefs(); location.hash = '#/welcome'; });
}

/* ---------- 6.3: the Log open in two tabs ----------
   A teacher's reply opens a tab of its own. What one tab saves, the other takes in, so neither writes over the other.
   Writing in progress is left alone; the page is drawn again once it is in view and nothing is being typed. */
let otherTabSaved = false;
window.addEventListener('storage', e => {
  if (GUEST || e.key !== DB_KEY || !e.newValue) return;
  try{ const id = me && me.id; db = migrateDb(JSON.parse(e.newValue)); if (!id) return; me = db.profiles[id] || null; }catch{ return; }
  if (!me){ draft = null; unlocked = false; rememberOpen(null); closeComposer(); applyPrefs(); location.hash = '#/welcome'; return; }
  otherTabSaved = true; showOtherTab();
});
function showOtherTab(){
  if (!otherTabSaved || !me || document.visibilityState === 'hidden' || (me.pin && !unlocked)) return;
  if (document.body.classList.contains('composing')){ otherTabSaved = false; return; }
  if (document.querySelector('dialog[open]') || document.body.classList.contains('typing')){ setTimeout(showOtherTab, 900); return; }
  otherTabSaved = false; const y = window.scrollY; route(); window.scrollTo(0, y);
}
document.addEventListener('visibilitychange', showOtherTab);

/* ---------- dialogs, copy, download ---------- */
/* Copied without a word, as a spare beside a button that opens a mail page. */
async function copyText(t){ try{ await navigator.clipboard.writeText(t); toast('Copied.'); }catch{ dialog(`<h2>Copy this</h2><textarea class="in" style="min-height:220px">${esc(t)}</textarea><div class="row" style="margin-top:10px"><button class="btn sec" id="dClose">Close</button></div>`); $('#dClose').onclick = closeDialog; } }
function dialog(html){
  if (EMBED){
    // a modal centred on a frame the viewer cannot scroll would land off screen; show it in the flow instead
    let p = $('#inlineDlg'); if (!p){ p = document.createElement('div'); p.id = 'inlineDlg'; p.className = 'card inline-dlg'; }
    p.innerHTML = html; const host = $('#sheet .inner') || $('#app main') || document.body; host.prepend(p);
    try{ p.scrollIntoView({block:'start', behavior:'smooth'}); }catch{} return;
  }
  $('#dlgBody').innerHTML = html; const d = $('#dlg'); if (!d.open) d.showModal();
}
function closeDialog(){ const p = $('#inlineDlg'); if (p) p.remove(); const d = $('#dlg'); if (d.open) d.close(); }
function download(name, text, type = 'application/json'){
  if (DOWNLOADS){ DOWNLOADS.save({filename:name, data:text}).then(() => toast('Saved.')).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], {type})); a.download = name; a.hidden = true; a.textContent = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}

/* ---------- resume where I left off (B1) ----------
   Each log keeps the last ordinary page and how far down it was, under its own small key on this device
   (e21cclog.resume.<log id>), so remembering a place never rewrites the log itself. When the Log opens at
   Home in a new tab, or a log with a PIN is opened, it goes back there, if that was in the last 12
   hours. A link to somewhere else wins. It never opens the composer: a draft waits on Home instead. */
const RESUMED = 'e21cclog.resumed', RESUME_FOR = 12 * 3600e3;
let bootStart = '#/', resumeSaveAt = 0;
const resumeKey = () => 'e21cclog.resume.' + me.id;
function readResume(){ try{ return JSON.parse(localStorage.getItem(resumeKey()) || 'null'); }catch{ return null; } }
function writeResume(r){ try{ localStorage.setItem(resumeKey(), JSON.stringify(r)); }catch{} }
// only these pages are gone back to: never the composer, a link, or an older address that leads into one
const ordinaryPage = h => h === '#/' || /^#\/(c|c\/[\w-]+|journal\/(grow|act|ask)|entry\/[\w-]+|settings|sharing|setup)(\?[^#]*)?$/.test(h);
function rememberPage(h){
  // writing goes back to Home, where the unfinished entry waits
  if (/^#\/(write|across)\//.test(h)) h = '#/';
  if (!me || GUEST || !ordinaryPage(h)) return;
  const r = readResume(); if (r && r.hash === h) return;
  writeResume({hash:h, y:0, at:Date.now()});
}
function rememberScroll(force){
  if (!me || GUEST || document.body.classList.contains('composing')) return;
  if (!force && Date.now() - resumeSaveAt < 500) return; resumeSaveAt = Date.now();
  const r = readResume(); if (!r || r.hash !== (location.hash || '#/')) return;
  r.y = Math.round(window.scrollY); r.at = Date.now(); writeResume(r);
}
let scrollIdle = 0; window.addEventListener('scroll', () => { clearTimeout(scrollIdle); scrollIdle = setTimeout(() => rememberScroll(true), 300); }, {passive:true});
window.addEventListener('scroll', () => rememberScroll(false), {passive:true});
window.addEventListener('pagehide', () => rememberScroll(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') rememberScroll(true); });
// once per tab, and only when the Log opened at Home: where to go back to, or nothing
function takeResume(){
  if (!me || GUEST) return null; let seen = false;
  try{ seen = !!sessionStorage.getItem(RESUMED); sessionStorage.setItem(RESUMED, '1'); }catch{ return null; }
  if (seen || (bootStart !== '#/' && bootStart !== '#')) return null;
  const r = readResume(); if (!r || !r.hash || !ordinaryPage(r.hash) || Date.now() - (r.at || 0) > RESUME_FOR) return null;
  if (r.hash.startsWith('#/entry/') && !me.entries.some(e => e.id === r.hash.slice(8).split('?')[0])) return null;
  if (r.hash === '#/' && !r.y) return null;
  return {hash:r.hash, y:r.y || 0};
}
function applyScroll(r){ if (r && r.y) requestAnimationFrame(() => requestAnimationFrame(() => { window.scrollTo(0, r.y); rememberScroll(true); })); }

/* ---------- routing ---------- */
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', boot);

function loadScript(src){ return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
async function boot(){
  if (DEMO){ try{ await loadScript('assets/demo-data.js'); await loadScript('assets/demo.js'); db = window.demoStudentDb(); }catch{} }
  initRuntime();
  const sk = $('.skip'); if (sk) sk.onclick = ev => { ev.preventDefault(); const m = $('#main'); if (m){ m.focus(); m.scrollIntoView(); } };
  // Escape closes an open entry, keeping the draft, unless it closed something smaller first
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !ev.defaultPrevented && document.body.classList.contains('composing') && !document.querySelector('dialog[open]')){ const c = $('#cClose'); if (c){ ev.preventDefault(); c.click(); } } });
  if (DESK.addEventListener) DESK.addEventListener('change', () => { if (!me) return; if (draft && document.body.classList.contains('composing')) renderComposer(); else { lastFrameKey = ''; route(); } });
  const typing = el => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select');
  document.addEventListener('focusin', ev => { if (typing(ev.target)) document.body.classList.add('typing'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing(document.activeElement)) document.body.classList.remove('typing'); }, 60));
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-actnote]'); if (!b || !me) return; ev.preventDefault(); const [eid, nid] = b.dataset.actnote.split('|'); location.hash = `#/write/act?n=${encodeURIComponent(eid + '.' + nid)}`; });
  if (db.current && db.profiles[db.current]){ me = db.profiles[db.current]; if (me.pin && openInTab(me.id)) unlocked = true; }
  applyPrefs();
  // 6.0: back from the school's sign in page, open (or start) that person's log, in step with their OneDrive
  let signedIn = null;
  if (typeof M365 !== 'undefined' && !GUEST && !DEMO) await M365.prepare();
  // 6.5: inside Teams, the log of whoever is signed in to Teams, from their OneDrive, and no other
  if (TEAMS && typeof teamsGate === 'function'){ await InTeams.start(); if (InTeams.on || InTeams.lost) signedIn = await teamsGate(); }
  if (typeof M365 !== 'undefined' && M365.wasReply && !GUEST && !DEMO){ await M365.init('student'); if (M365.who()) signedIn = await cloudAdopt(); }
  bootStart = location.hash || '#/';
  const back = me && (!me.pin || unlocked) ? takeResume() : null;
  if (back && back.hash !== '#/') history.replaceState(null, '', location.pathname + location.search + back.hash);
  const link = stashLink();
  if ((location.hash || '').startsWith('#/config')) await importConfigFromHash();
  if ((location.hash || '').startsWith('#/staff')) await importStaffFromHash();
  if ((location.hash || '').startsWith('#/ask')) await importAskFromHash();
  if (QS.get('class') && !me) db._preClass = QS.get('class').toUpperCase();
  route();
  if (me){ await Promise.all(me.groups.map(g => loadGroup(g.code))); await loadStatements(); const h = location.hash || '#/'; if (h === '#/' || h.startsWith('#/c')) route(); }
  applyScroll(back);
  processStashedLink(link || null);
  if (db.broughtAcross && !db.broughtAcross.noticed){ const b = db.broughtAcross; b.noticed = true; saveDb(); setTimeout(() => toast(`${plural(b.added + b.updated, 'entry', 'entries')} brought across from ${b.from === 'v1' ? 'the first version' : 'v2'}.`, 5200), 700); }
  keepSafe();
  if (signedIn && signedIn.fresh && (location.hash || '#/') === '#/') location.hash = '#/setup';
  if (typeof cloudStart === 'function') cloudStart();
  if (DEMO && window.demoStart) window.demoStart();
}
async function importConfigFromHash(){
  const q = new URLSearchParams((location.hash.split('?')[1]) || ''); const cfg = decodeConfig(q.get('c') || '');
  if (!cfg){ toast('That group link did not work.'); location.hash = '#/'; return; }
  cfg._fetched = Date.now(); db.groups[cfg.code] = cfg;
  if (me){ addGroupToMe(cfg.code); adoptGroup(cfg); loadStatements(); }
  else db._preClass = cfg.code;
  saveDb(); toast(`Group ${cfg.code} added${cfg.teacherName ? ' (' + cfg.teacherName + ')' : ''}.`);
  location.hash = me ? '#/settings' : '#/welcome';
}
/* The school staff list arrives by link (index.html#/staff?s=CDL1.s.…) from the pilot lead, through Teams or SLS.
   It is kept on this device, for every log here, before any log is open or unlocked; a newer list replaces an older one. */
/* 6.2: a teacher's occasion link, index.html#/ask?o=CDL1.o.…: what they ask for, the experience, and the I can
   statements to look at. Kept on this device, like the staff list; it names no student. */
async function importAskFromHash(){
  const q = new URLSearchParams((location.hash.split('?')[1]) || ''); let d = null;
  try{ const got = await unpackCDL(q.get('o') || ''); if (got && got.kind === 'o') d = got.data; }catch{}
  const to = me && (!me.pin || unlocked) ? '#/' : '#/welcome';
  if (!d || !d.id || !d.title){ toast('That link did not open. Ask your teacher to send it again.', 4200); location.hash = to; return; }
  const c = d.ctx || {}, t = d.teacher || {};
  const oc = {id:String(d.id).slice(0, 40), title:String(d.title).slice(0, 120), kind:d.kind === 'act' ? 'act' : 'grow',
    ctx:{type:CONTEXT_TYPES.some(x => x.id === c.type) ? c.type : 'subject', name:String(c.name || '').slice(0, 80)}, topic:String(d.topic || '').slice(0, 80),
    sids:(Array.isArray(d.sids) ? d.sids : []).filter(x => typeof x === 'string').slice(0, 3), parts:Array.isArray(d.parts) ? d.parts.filter(k => GROW_PARTS.includes(k)) : null,
    teacher:{name:String(t.name || '').slice(0, 60), email:String(t.email || '').trim().toLowerCase().slice(0, 120)}, at:Date.now()};
  db.occasions = db.occasions || {}; db.occasions[oc.id] = oc; saveDb();
  toast(`${oc.teacher.name || 'Your teacher'} asks: ${oc.title}`, 4200);
  if ((location.hash || '') === to) route(); else location.hash = to;
}
async function importStaffFromHash(){
  const q = new URLSearchParams((location.hash.split('?')[1]) || '');
  let got = null; try{ got = await unpackCDL(q.get('s') || ''); }catch{}
  const list = got && got.kind === 's' && got.data ? staffExpand(got.data.staff) : [];
  const dest = me && (!me.pin || unlocked) ? '#/' : '#/welcome';
  if (!list.length){ toast('That staff list link did not work. Ask your teacher for a fresh one.'); location.hash = dest; return; }
  const at = Number(got.data.at) || Date.now();
  if (db.staff && db.staff.at > at){ toast('This device already has a newer staff list.'); location.hash = dest; return; }
  db.staff = {at, loaded:Date.now(), list}; saveDb();
  toast(`Your school’s staff list is here (${plural(list.length, 'teacher')}).`, 4200);
  location.hash = dest;
}
function hashParts(){ const h = location.hash || '#/'; const [path, q] = h.split('?'); return {parts:path.split('/'), q:new URLSearchParams(q || '')}; }
function route(){
  const h = location.hash || '#/';
  if (h.startsWith('#/note')){ const l = stashLink(); processStashedLink(l); return; }
  if (h.startsWith('#/config')){ importConfigFromHash(); return; }
  if (h.startsWith('#/staff')){ importStaffFromHash(); return; }
  if (h.startsWith('#/ask')){ importAskFromHash(); return; }
  if (!me && TEAMS && InTeams.on){ location.reload(); return; }   // no page inside Teams starts a log by hand
  if (!me || (me.pin && !unlocked)){ if (h !== '#/welcome'){ location.hash = '#/welcome'; return; } return renderWelcome(); }
  const {parts} = hashParts(); rememberPage(h);
  if (h.startsWith('#/write/')){ const kind = parts[2]; if (kind === 'grow' || kind === 'act'){ if (!parts[3] && !setupDone() && !GUEST) return settingsGate(kind); return openComposer(kind, parts[3]); } }
  if (h.startsWith('#/across/')) return openComposer('across', parts[3], parts[2]);
  // addresses from earlier versions
  if (/^#\/(grow|act)(\/|$|\?)/.test(h)){ location.hash = '#/write/' + parts[1] + (parts[2] ? '/' + parts[2] : ''); return; }
  if (h.startsWith('#/log') || h.startsWith('#/journey')){ location.hash = '#/journal/grow'; return; }
  if (h.startsWith('#/basket/')){ location.hash = '#/'; return; }
  closeComposer();
  if (h.startsWith('#/entry/')) return renderEntry(h.slice(8));
  if (h.startsWith('#/c/') && parts[2]) return renderCompetency(parts[2]);
  if (h === '#/c' || h.startsWith('#/c?') || h.startsWith('#/c/')) return renderCompetencies();
  if (h.startsWith('#/journal/')){ const k = ['grow', 'act', 'ask'].includes(parts[2]) ? parts[2] : 'grow'; return k === 'ask' ? renderAsk() : renderJournal(k); }
  if (h === '#/journal') { location.hash = '#/journal/' + lastJournal(); return; }
  if (h.startsWith('#/setup')) return renderSetup();
  if (h.startsWith('#/sharing')) return renderSharing();
  if (h.startsWith('#/goals')) return renderGoals();
  if (h.startsWith('#/story')) return renderStory();
  if (h.startsWith('#/settings')) return renderSettings();
  // a log already open never shows the welcome page: it would invite a second log
  if (h.startsWith('#/welcome')){ location.hash = '#/'; return; }
  return renderHome();
}
/* ---------- keeping the log safe ----------
   The log lives in this browser. Three things help it last until Phase 2 puts it in OneDrive:
   asking the browser to keep it, installing the Log to the Home Screen (installed apps are not
   cleared as ordinary sites can be), and backups the student keeps as files. An offline copy of the
   app (sw.js) lets it open without wifi. */
let installEvt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (me && (location.hash || '#/') === '#/') route(); });
function installed(){ return !!((window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true); }
function isApple(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function canInstall(){ return !TEAMS && !installed() && (!!installEvt || isApple()); }
async function askPersist(){ if (GUEST || !navigator.storage || !navigator.storage.persist) return; try{ const ok = (await navigator.storage.persisted()) || (await navigator.storage.persist()); db.persist = {at:Date.now(), granted:!!ok}; saveDb(); }catch{} }
function keepSafe(){
  if (GUEST) return;
  if (me && me.entries.length && !(db.persist && db.persist.granted)) askPersist();
  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)){
    navigator.serviceWorker.register('sw.js').then(reg => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (!w) return; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('A new version of the Log is ready.', 9000, {label:'Reload', fn:() => w.postMessage('skip')}); }); });
    }).catch(() => {});
    // reload only when a new version replaces the copy already in charge; a first visit just carries on
    const had = !!navigator.serviceWorker.controller; let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || reloading) return; reloading = true; location.reload(); });
  }
}
/* A backup is due after five new entries, or after three weeks with anything new, since the last one. */
/* A backup is due after five entries written or changed since the last one, or after three weeks with anything new.
   Once a backup is newer than the last entry, nothing is due. */
function sinceBackup(){ const b = me.backup; return b ? me.entries.filter(e => version(e) > b.at).length : me.entries.length; }
function backupDue(){
  if (!me || GUEST || (TEAMS && InTeams.on) || !me.entries.length) return false;
  const fresh = sinceBackup(); const since = me.backup ? me.backup.at : Math.min(...me.entries.map(e => e.created));
  return fresh >= 5 || (fresh >= 1 && Date.now() - since >= 21 * 864e5);
}
/* ---------- B2: backups that travel, and come back without doubling anything ---------- */
/* A file goes out through the share sheet where the device allows (an iPad saves to Files or OneDrive),
   otherwise it downloads. A cancelled share changes nothing. */
async function shareFile(name, text, type, title){
  try{ const f = new File([text], name, {type}); if (navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], title:title || name}); return 'shared'; } }
  catch(err){ if (err && err.name === 'AbortError') return 'cancelled'; }
  download(name, text, type); return 'downloaded';
}
/* One merge for every restore: entries by id (the newer copy wins, notes from both), drafts by the newer save,
   plans followed through and answers kept, milestones at their earliest. A second restore of the same file
   finds nothing new. */
function mergeBackup(t, pr, step){
  let added = 0, updated = 0, drafts = 0, other = 0;
  for (const e of pr.entries){
    const i = t.entries.findIndex(x => x.id === e.id);
    if (i < 0){ t.entries.push(e); added++; continue; }
    const cur = t.entries[i];
    if (version(e) > version(cur)){ const keep = cur.notes || []; e.notes = [...keep, ...(e.notes || []).filter(n => !keep.some(k => k.id === n.id))]; t.entries[i] = e; updated++; }
    else for (const n of (e.notes || [])) if (!(cur.notes = cur.notes || []).some(k => k.id === n.id)){ cur.notes.push(n); other++; }
  }
  t.drafts = t.drafts || {};
  for (const [k, d] of Object.entries(pr.drafts || {})){ const cur = t.drafts[k]; if (draftHasWork(d) && (!cur || (d.saved || 0) > (cur.saved || 0))){ t.drafts[k] = d; drafts++; } }
  t.done = t.done || {}; for (const [id, v] of Object.entries(pr.done || {})) if (v && !t.done[id]){ t.done[id] = true; other++; }
  t.planChecks = t.planChecks || {}; for (const [id, c] of Object.entries(pr.planChecks || {})) if (!t.planChecks[id] || (c.at || 0) > (t.planChecks[id].at || 0)){ t.planChecks[id] = c; other++; }
  if (pr.milestones){ t.milestones = t.milestones || {}; for (const [id, m] of Object.entries(pr.milestones)) if (!t.milestones[id] || m.at < t.milestones[id].at){ t.milestones[id] = m; other++; } }
  if (!t.email && pr.email){ setEmail(t, pr.email); other++; }
  for (const g of (pr.groups || [])) if (!t.groups.some(x => x.code === g.code)){ t.groups.push(g); other++; }
  const xs = pr.experiences || {}; t.experiences = t.experiences || {subjects:[], cca:'', others:[]};
  for (const s of (xs.subjects || [])) if (!t.experiences.subjects.includes(s)){ t.experiences.subjects.push(s); other++; }
  if (!t.experiences.cca && xs.cca){ t.experiences.cca = xs.cca; other++; }
  if (!t.level && pr.level){ t.level = pr.level; other++; }
  if (pr.goals){ t.goals = t.goals || []; other += mergeGoals(t.goals, pr.goals); }
  if (pr.events){ t.events = t.events || []; other += mergeGoals(t.events, pr.events); }
  if (!step) revive(t);
  return {added, updated, drafts, other, any:added + updated + drafts + other > 0};
}
function mergeWords(r, from = 'that backup', verb = 'brought back'){
  if (!r.any) return `Nothing new in ${from}.`;
  const bits = [r.added ? plural(r.added, 'entry', 'entries') + ' ' + verb : '', r.updated ? plural(r.updated, 'entry', 'entries') + ' updated' : '', r.drafts ? plural(r.drafts, 'unfinished entry', 'unfinished entries') : ''].filter(Boolean);
  return bits.length ? bits.join(', ') + '.' : `Your log is up to date with ${from}.`;
}
async function backupNow(){ const how = await shareFile(`e21cc-log-${(me.name || 'me').replace(/\W+/g, '-').toLowerCase()}-${today()}.json`, STORE.exportProfile(me), 'application/json', 'My E21CC Log backup'); if (how === 'cancelled') return false; me.backup = {at:Date.now(), count:me.entries.length}; saveDb(); return true; }
function installHow(){ return installEvt ? `<button type="button" class="btn small" id="doInstall">${icon('down')} Install the Log</button>` : `<span class="tiny" style="flex-basis:100%">On an iPad or iPhone: tap <b>Share</b>, then <b>Add to Home Screen</b>. Open the Log from its new icon from then on.</span>`; }
function wireSafe(){
  const ib = $('#doInstall'); if (ib) ib.onclick = async () => { if (!installEvt) return; installEvt.prompt(); try{ await installEvt.userChoice; }catch{} installEvt = null; route(); };
  const bb = $('#nxBackup'); if (bb) bb.onclick = async () => { if (await backupNow()){ toast('Backed up. Keep the file somewhere safe, such as OneDrive.', 4200); setTimeout(route, 300); } };
  const ih = $('#nxInstallLater'); if (ih) ih.onclick = () => { me.installLater = Date.now(); saveDb(); route(); };
}

/* The Log: a top bar with its name, the student and their Sec level; four places (Home,
   Competencies, Journals, Settings); the page. On a phone the places sit in a bar at the
   bottom, on a tablet under the top bar, and on a laptop in a sidebar (or across the top in
   the Editorial view) with New GROW and New ACT beside them. On a laptop a page can open
   into two leaves, or three columns on Home. */
const TABS = [['home', '#/', 'Home', 'home'], ['comp', '#/c', 'Competencies', 'wheel', 'E21CC'], ['journals', '#/journal', 'Journals', 'shelf'], ['goals', '#/goals', 'Goals', 'target'], ['settings', '#/settings', 'Settings', 'sliders']];
const DESK = window.matchMedia ? window.matchMedia('(min-width:1024px)') : {matches:true};
function isDesk(){ return !!DESK.matches; }
function lastJournal(){ const k = me && me.prefs.journal && me.prefs.journal.kind; return ['grow', 'act', 'ask'].includes(k) ? k : 'grow'; }
let lastFrameKey = '';
function frame(inner, active, opts = {}){
  document.body.classList.toggle('wide', !!opts.wide); document.body.classList.remove('atwelcome');
  const t = logTitle(); const spread = inner && typeof inner === 'object';
  const body = !spread ? inner : inner.cols ? inner.cols.map((c, i) => `<div class="col c${i + 1}">${c}</div>`).join('') : `<div class="leaf l">${inner.left}</div><div class="leaf r">${inner.right}</div>`;
  const href = id => id === 'journals' ? '#/journal/' + lastJournal() : TABS.find(x => x[0] === id)[1];
  $('#app').innerHTML = `
    <header class="topbar">
      <a class="brand" href="#/" aria-label="${esc(t)}, ${esc(me.name)}: Home"><span class="avatar" aria-hidden="true">${avatarSvg(me.prefs.avatar)}</span><span class="bt"><span class="word">${esc(t)}<span class="vmark" aria-label="version ${SITE_MARK.slice(1)}">${SITE_MARK}</span></span><span class="sub">${esc(me.name)}${me.level ? ' · Sec ' + me.level : ''}</span></span></a>
    </header>
    <nav class="tabs" aria-label="Places in your log">${TABS.map(([id, , label, ic, short]) => `<a class="tab t-${id}${active === id ? ' on' : ''}" href="${href(id)}" aria-label="${label}"${active === id ? ' aria-current="page"' : ''}><span class="ti">${icon(ic)}</span><span class="tl">${short ? `<span class="tll">${label}</span><span class="tls">${short}</span>` : label}</span></a>`).join('')}
      <div class="navnew"><a class="btn" href="#/write/grow">${icon('plus')} New GROW</a><a class="btn sec" href="#/write/act">${icon('plus')} New ACT</a></div></nav>
    <main class="page fade${spread ? (inner.cols ? ' cols' : ' spread') : ''}${opts.cls ? ' ' + opts.cls : ''}" id="main" tabindex="-1"${spread && inner.split ? ` style="--split:${inner.split}"` : ''}>${body}</main>
    <footer class="footer"><b>Beatty Secondary School</b> · Non Vi Sed Arte${DEMO ? '<br>Demo: nothing is saved.' : GUEST ? '<br>Guest: nothing is saved.' : ''}<span class="ver">E21CC Log ${esc(VERSION_NO)}</span></footer>`;
  // moving within the same view (another entry in the reader) keeps the scroll; a new view starts at the top
  const key = opts.key || ''; if (!key || key !== lastFrameKey) scrollTop(); lastFrameKey = key;
}
function redirect(h){ history.replaceState(null, '', h); route(); }
function leaves(html, split){ const [left, right] = html.split('<!--leaf-->'); return {left, right:right || '', split}; }
function scrollTop(){ window.scrollTo(0, 0); if (EMBED){ try{ document.documentElement.scrollIntoView({block:'start'}); }catch{} } }

/* ---------- welcome, then a first page that makes it yours ---------- */
const sameName = (a, b) => String(a || '').trim().replace(/\s+/g, ' ').toLowerCase() === String(b || '').trim().replace(/\s+/g, ' ').toLowerCase();
function lastWritten(p){ return (p.entries || []).reduce((m, e) => Math.max(m, e.updated || e.created || 0), 0); }
// what tells two logs apart on one device: how many entries, and when it was last written in
// two logs with one name are also told apart by when each was started
function logLine(p, twin){
  const started = new Date(p.created || Date.now()).toLocaleString('en-SG', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'});
  return (p.entries.length ? `${plural(p.entries.length, 'entry', 'entries')} · last written ${fmtDate(lastWritten(p))}${twin ? ` · started ${started}` : ''}` : `Started ${twin ? started : fmtDate(p.created || Date.now())}`)
    + (twin && p.email ? ' · ' + p.email : '') + (p.pin ? ' · PIN' : '');
}
/* Three ways in. A log this device remembers, with a PIN: welcome back, and only the PIN to type.
   Logs but none remembered: choose yours. No logs, or asked for: start one. Starting a log never sits
   beside the logs already here, so it cannot be mistaken for signing in. */
/* Bring a log from a backup: on a new device it becomes the log here; where a log with that name is already here,
   it offers to add what is new to it (behind that log's PIN, if it has one), or to keep it separate. */
function restoreCard(){ return GUEST ? '' : `<section class="card fade wrestore" aria-labelledby="wRestoreH"><h2 id="wRestoreH">New device?</h2><p class="tiny" style="margin-top:0">From a backup file in Files or OneDrive.</p>
  <label class="btn sec" for="wRestore">${icon('up')} Bring my log from a backup<input type="file" id="wRestore" accept="application/json,.json" hidden></label>
  <p class="tiny" style="margin:12px 0 0">No backup? <button type="button" class="linkbtn" id="wPaste">Paste the emails you sent</button></p><div id="wRestoreOut" class="restoreout" aria-live="polite"></div></section>`; }
/* 6.3: a reply opened in a browser without the log. The log may live behind its Home Screen icon, so the reply can be carried there. */
function replyWaiting(){
  let h = ''; try{ h = sessionStorage.getItem('cdl.link') || ''; }catch{} if (GUEST || !h.startsWith('#/note')) return '';
  return `<section class="card fade" id="wReply" aria-labelledby="wReplyH"><h2 id="wReplyH">A teacher’s reply is waiting</h2>${Object.keys(db.profiles).length ? '<p style="margin:0">Open your log below to read it.</p>'
    : `<p>Your log is not in this browser. If you open the Log from an icon on your Home Screen, copy the reply here, open that icon, then go to Settings, Your data, <b>Paste from an email</b>.</p><button type="button" class="btn" id="wReplyCopy">${icon('copy')} Copy the reply</button>`}</section>`;
}
function restoreAsNew(pr, opts = {}){
  const p = JSON.parse(JSON.stringify(pr)); if (db.profiles[p.id]) p.id = uid();
  if (opts.file !== false) p.backup = {at:Date.now(), count:p.entries.length}; else delete p.backup;
  db.profiles[p.id] = p; saveDb(); if (opts.after) opts.after();
  toast(`${plural(p.entries.length, 'entry', 'entries')} brought ${opts.file === false ? 'across' : 'back'}${Object.keys(p.drafts || {}).length ? ', with your unfinished entry' : ''}.`, 4200); openProfile(p.id);
}
/* A log to bring in, from a file or from the test version: it becomes a log here, or, where a log with that
   name is here, what is new is added to it (behind that log's PIN), or it is kept as a separate log. */
function restoreFlow(pr, out, opts = {}){
  const same = Object.values(db.profiles).find(p => sameName(p.name, pr.name));
  if (!same) return restoreAsNew(pr, opts);
  $$('.restoreout').forEach(o => { if (o !== out) o.innerHTML = ''; });
  out.innerHTML = `<div class="notice" role="alert"><p><b>${esc(same.name)} already has a log on this device.</b> ${esc(logLine(same))}.</p>
    ${same.pin ? '<label class="f"><span>That log’s PIN</span><input class="in" id="wMergePin" inputmode="numeric" maxlength="4" autocomplete="off"></label>' : ''}
    <div class="row" style="margin-top:8px"><button type="button" class="btn" id="wMerge">${icon('arrow')} Add what is new to that log</button><button type="button" class="linkbtn" id="wSeparate">Keep it as a separate log</button></div><p class="tiny" id="wMergeMsg"></p></div>`;
  $('#wSeparate').onclick = () => restoreAsNew(pr, opts);
  $('#wMerge').onclick = async () => {
    if (same.pin && !(await pinMatches(same, ($('#wMergePin') || {}).value || ''))){ $('#wMergeMsg').textContent = 'That PIN did not match. Try again.'; return; }
    const r = mergeBackup(same, pr); if (opts.file !== false) same.backup = {at:Date.now(), count:same.entries.length};
    saveDb(); if (opts.after) opts.after(); toast(mergeWords(r, opts.from, opts.verb), 4200); openProfile(same.id);
  };
  ($('#wMergePin') || $('#wMerge')).focus();
}
function wireRestore(){
  const rc = $('#wReplyCopy'); if (rc) rc.onclick = () => { let h = ''; try{ h = sessionStorage.getItem('cdl.link') || ''; }catch{} copyText(appUrl() + h); };
  const inp = $('#wRestore'); if (!inp) return; const out = $('#wRestoreOut');
  $('#wPaste').onclick = () => {
    out.innerHTML = `<label class="f"><span>Emails you sent to a teacher, one or more</span><textarea class="in" id="wPasteText" style="min-height:120px"></textarea></label><p class="tiny" id="wPasteMsg" role="alert"></p><button type="button" class="btn" id="wPasteGo">${icon('arrow')} Bring my entries back</button>`;
    keepLinks($('#wPasteText')); $('#wPasteText').focus();
    $('#wPasteGo').onclick = async () => { const r = await logFromPasted($('#wPasteText').value); if (r.error){ $('#wPasteMsg').textContent = r.error; return; } restoreFlow(r.profile, out, {file:false, from:'those emails', verb:'brought back'}); };
  };
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return; let pr; inp.value = '';
    try{ pr = STORE.parseImport(await f.text()); }catch{ out.innerHTML = '<p class="tiny" role="alert">That file is not a log backup. Look for a file named like e21cc-log-your-name.json.</p>'; return; }
    restoreFlow(pr, out);
  };
}
/* Version 4 folded in the test version that ran beside the pilot (e21cclog/next/). A log kept there on this device
   is offered once: on Home when it has the open log's name, and on the welcome page otherwise. It is never deleted
   from where it was; "Leave it" only stops the offer. */
const FROMTEST_KEY = 'e21cclog.next', FROMTEST_DONE = 'e21cclog.fromtest';
function testHandled(){ try{ return JSON.parse(localStorage.getItem(FROMTEST_DONE) || '[]'); }catch{ return []; } }
function testHandle(id){ try{ const h = testHandled(); if (!h.includes(id)) h.push(id); localStorage.setItem(FROMTEST_DONE, JSON.stringify(h)); }catch{} }
function testLogs(){
  if (GUEST || DEMO) return [];
  let d = null; try{ const raw = localStorage.getItem(FROMTEST_KEY); d = raw ? migrateDb(JSON.parse(raw)) : null; }catch{ return []; }
  const done = testHandled();
  return Object.values((d && d.profiles) || {}).filter(p => p && p.name && !done.includes(p.id) && ((p.entries || []).length || Object.keys(p.drafts || {}).length));
}
function testCard(where){
  const logs = testLogs().filter(p => where === 'home' ? (me && sameName(p.name, me.name)) : true); if (!logs.length) return '';
  return `<section class="card fromtest" aria-labelledby="ftH"><h2 id="ftH">From the test version</h2>
    <p class="tiny" style="margin-top:0">This device has ${logs.length > 1 ? 'logs' : 'a log'} from the test version. Bring ${logs.length > 1 ? 'each' : 'it'} across; nothing is doubled.</p>
    <ul class="ftlist">${logs.map(p => `<li><p><b>${esc(p.name)}</b> <span class="tiny">${esc(logLine(p))}</span></p><div class="row"><button type="button" class="btn small" data-fromtest="${esc(p.id)}">${icon('arrow')} Bring it across</button><button type="button" class="btn small ghost" data-fromtestleave="${esc(p.id)}">Leave it</button></div></li>`).join('')}</ul>
    <div id="ftOut" class="restoreout" aria-live="polite"></div></section>`;
}
function wireFromTest(){
  $$('[data-fromtestleave]').forEach(b => b.onclick = () => { testHandle(b.dataset.fromtestleave); toast('Left where it was. It stays on this device.'); route(); });
  $$('[data-fromtest]').forEach(b => b.onclick = () => {
    const pr = testLogs().find(p => p.id === b.dataset.fromtest); if (!pr) return route();
    const opts = {file:false, from:'the test version’s log', verb:'brought across', after:() => testHandle(pr.id)};
    // the open log is already unlocked: add what is new to it straight away
    if (me && sameName(me.name, pr.name)){ const r = mergeBackup(me, pr); saveDb(); opts.after(); toast(mergeWords(r, opts.from, opts.verb), 4200); return route(); }
    restoreFlow(pr, $('#ftOut'), opts);
  });
}
function renderWelcome(view){
  document.body.classList.remove('wide'); document.body.classList.add('atwelcome');
  const profiles = Object.values(db.profiles).sort((a, b) => (lastWritten(b) || b.created) - (lastWritten(a) || a.created));
  const known = db.current && db.profiles[db.current];
  view = view || (!profiles.length ? 'new' : known && known.pin ? 'pin' : 'choose');
  if (view === 'pin' && !known) view = 'choose';
  if (!profiles.length) view = 'new';
  const pre = db._preClass || '';
  const guest = `<p class="tiny" style="margin-top:12px">Saved in this browser. Nothing goes online unless you share. <a href="?guest=1#/welcome">Try as a guest</a> (nothing saved).</p><p class="tiny ver">E21CC Log ${esc(VERSION_NO)}</p>`;
  const panel = view === 'pin' ? `
    <section class="card fade" id="wPin"><div class="wback"><span class="avatar" aria-hidden="true">${avatarSvg(known.prefs.avatar)}</span><div><h2>Welcome back, ${esc(known.name)}</h2><p class="tiny" style="margin:2px 0 0">${esc(logLine(known))}</p></div></div>
      <form id="pinForm" class="row" style="margin-top:14px"><label class="f grow" style="margin:0"><span>Your PIN</span><input class="in" name="pin" inputmode="numeric" maxlength="4" autocomplete="off" enterkeyhint="done" aria-describedby="pinMsg"></label><button class="btn" type="submit" style="margin-top:22px">${icon('arrow')} Open my log</button></form>
      <p class="tiny" id="pinMsg" role="alert"></p>
      <div class="wlinks"><button type="button" class="linkbtn" id="wChoose">Not ${esc(known.name)}? Choose another log</button><button type="button" class="linkbtn" id="wNew">Start a new log</button></div>
    </section>`
  : view === 'choose' ? `
    <section class="card fade" id="wChooseCard"><h2>Choose your log</h2><div class="profiles">${profiles.map(p => `
      <button class="pcard" data-id="${p.id}"><span class="avatar" aria-hidden="true">${avatarSvg(p.prefs.avatar)}</span><span><b>${esc(p.name)}</b><small>${esc(logLine(p, profiles.some(q => q !== p && sameName(q.name, p.name))))}</small></span></button>`).join('')}</div>
      <button type="button" class="btn ghost" id="wNew" style="margin-top:14px">${icon('plus')} Start a new log</button>
    </section>`
  : `
    <section class="card fade" id="wNewCard">
      <h2>${profiles.length ? 'Start a new log' : 'Start your log'}</h2>
      ${profiles.length ? `<p class="tiny" style="margin-top:0">Only for someone without a log on this device. <button type="button" class="linkbtn" id="wChoose">Back to the logs here</button></p>` : ''}
      <form id="newForm" autocomplete="on">
        <label class="f"><span>Your name</span><input class="in" name="name" required maxlength="60" placeholder="What your teachers call you" autocapitalize="words" autocomplete="name" enterkeyhint="next"></label>
        <div id="sameBox"></div>
        <label class="f"><span>School email <small style="display:inline">(optional)</small></span><input class="in" name="email" type="email" inputmode="email" maxlength="120" placeholder="name@students.edu.sg" autocapitalize="none" autocorrect="off" spellcheck="false" autocomplete="email" enterkeyhint="next"><small>Only for sharing with a teacher.</small></label>
        ${pre ? `<label class="f"><span>Group code</span><input class="in" name="classCode" maxlength="16" value="${esc(pre)}" style="" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off"><small>From your teacher.</small></label>` : ''}
        <label class="f"><span>4 digit PIN <small style="display:inline">(optional)</small></span><input class="in" name="pin" inputmode="numeric" pattern="\\d{4}" maxlength="4" placeholder="For shared devices" autocomplete="off" enterkeyhint="done"><small>Keeps classmates out on a shared device.</small></label>
        <button class="btn wide" type="submit">${icon('arrow')} Open my log</button>
      </form>
    </section>`;
  $('#app').innerHTML = `
  <div class="welcome">
    <section class="cover-big fade">
      <img src="assets/crest.png" alt="" class="crest">
      <h1>E21CC<br>Log <span class="vmark">${SITE_MARK}</span></h1>
      <p class="motto">GROW by reflecting. ACT on feedback.</p>
      <p class="meta">One log for what you learn at Beatty: lessons, CCA, camps and competitions.</p>
      <div class="cover-tabs" aria-hidden="true"><span class="t-grow">GROW</span><span class="t-act">ACT</span><span class="t-ask">ASK</span></div>
    </section>
    <div class="wcol">${replyWaiting()}${typeof cloudWelcome === 'function' ? cloudWelcome() : ''}${panel}${testCard('welcome')}${restoreCard()}${guest}</div>
  </div>`;
  const w = $('#wChoose'); if (w) w.onclick = () => { if (view === 'pin'){ db.current = null; saveDb(); } renderWelcome('choose'); };
  const n = $('#wNew'); if (n) n.onclick = () => { renderWelcome('new'); const f = $('#newForm [name=name]'); if (f) f.focus(); };
  $$('.pcard').forEach(b => b.onclick = () => pickProfile(b.dataset.id));
  const ci = $('#cloudIn'); if (ci) ci.onclick = cloudSignIn;
  wireRestore(); wireFromTest();
  if (view === 'pin'){
    const inp = $('#pinForm input'); if (inp) inp.focus();
    $('#pinForm').onsubmit = async (e) => {
      e.preventDefault(); const pin = new FormData(e.target).get('pin');
      if (await pinMatches(known, pin)) return openProfile(known.id);
      $('#pinMsg').textContent = 'That PIN did not match. Try again. Forgotten it? Your teacher can help you start again from an exported log.';
      inp.value = ''; inp.focus();
    };
  }
  if (view === 'new') $('#newForm').onsubmit = async (e) => {
    e.preventDefault(); const form = e.target; const f = new FormData(form);
    const name = String(f.get('name') || '').trim(); if (!name) return;
    // a name already here opens that log; a second log with the same name takes a deliberate step
    const same = profiles.find(p => sameName(p.name, name));
    if (same && form.dataset.anyway !== '1'){
      $('#sameBox').innerHTML = `<div class="notice" role="alert"><p><b>There is already a log for ${esc(same.name)} on this device.</b> ${esc(logLine(same))}.</p><div class="row" style="margin-top:8px"><button type="button" class="btn" id="sameOpen">${icon('arrow')} Open that log</button><button type="button" class="linkbtn" id="sameAnyway">This is someone else with the same name</button></div></div>`;
      $('#sameOpen').onclick = () => pickProfile(same.id);
      $('#sameAnyway').onclick = () => { form.dataset.anyway = '1'; form.requestSubmit(); };
      $('#sameOpen').focus(); return;
    }
    const p = newProfile(name, f.get('email'), String(f.get('classCode') || ''));
    const pin = String(f.get('pin') || '').trim(); if (/^\d{4}$/.test(pin)) p.pin = await hashPin(p.email || p.id, pin);
    db.profiles[p.id] = p; db.current = p.id; delete db._preClass; me = p; unlocked = true; rememberOpen(p.id);
    for (const g of me.groups) if (db.groups[g.code]) adoptGroup(db.groups[g.code]);
    saveDb(); applyPrefs();
    Promise.all(me.groups.map(g => loadGroup(g.code))).then(loadStatements);
    location.hash = '#/setup'; processStashedLink();
  };
}
async function openProfile(id){
  const p = db.profiles[id]; db.current = id; me = p; unlocked = true; rememberOpen(id); readsAgain(); saveDb(); applyPrefs();
  const back = takeResume(); const to = back ? back.hash : '#/';
  Promise.all(p.groups.map(g => loadGroup(g.code))).then(loadStatements).then(() => { const h = location.hash || '#/'; if (h === '#/' || h.startsWith('#/c')) route(); applyScroll(back); });
  history.replaceState(null, '', location.pathname + location.search + to); route(); processStashedLink();
}
// a log with a PIN asks for it on its own welcome back card
function pickProfile(id){
  const p = db.profiles[id]; if (!p) return;
  if (!p.pin) return openProfile(id);
  db.current = id; saveDb(); renderWelcome('pin');
}
/* First page after the name: Sec level, subjects and CCA, a view and an icon. All of it can wait. */
function levelPicker(){ return `<div class="f"><span class="flabel" id="lvLbl">Your level</span><div class="seg wrap" role="group" aria-labelledby="lvLbl">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-lv="${n}" class="${me.level === n ? 'on' : ''}" aria-pressed="${me.level === n}">Sec ${n}</button>`).join('')}</div><small class="help">Sec 1 and 2 work towards the Lower Sec statements, and Sec 3 to 5 towards Upper Sec. You can claim the others too.</small></div>`; }
function wireLevel(after){ $$('[data-lv]').forEach(b => b.onclick = () => { me.level = +b.dataset.lv; saveDb(); $$('[data-lv]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); const sub = $('.topbar .sub'); if (sub) sub.textContent = `${me.name} · Sec ${me.level}`; refreshBuiltinStatements(); if (after) after(); }); }
function renderSetup(){
  frame(leaves(`
    <section class="hero"><h1>Make it yours</h1><p class="meta">Your level decides which I can statements you work towards. Your subjects and CCA become bookmarks in your journals. You can change all of this later in Settings.</p></section>
    <section class="card">${levelPicker()}</section>
    ${experiencesEditor()}<!--leaf-->
    <section class="card"><h2>Your view</h2>${lookPicker()}<span class="flabel" style="margin-top:14px">Your icon</span>${iconPicker()}</section>
    <div class="row" style="justify-content:space-between;margin-top:6px"><a class="btn ghost" href="#/">Skip for now</a><a class="btn acc" href="#/">${icon('check')} Open my log</a></div>
  `, 'minmax(0,1fr) minmax(0,1fr)'), 'settings', {wide:true});
  wireExperiences(renderSetup); wireLook(); wireIconPicker(); wireLevel(expRefresh(renderSetup));
}

/* Before a first entry: the two settings an entry needs. Without a Sec level the entry counts
   towards the wrong band of statements; without a subject or CCA it has nowhere to be filed. */
function settingsGate(kind){
  closeComposer(); renderHome();
  const x = me.experiences; let going = false;
  const missing = () => [!me.level ? 'your Sec level' : '', !myExperiences().length ? 'a subject or CCA' : ''].filter(Boolean);
  dialog(`<h2>Two things before you write</h2>
    <p class="muted">Your Sec level decides which I can statements your entries count towards. Your subjects and CCA are where your entries are filed. You can change both later in Settings.</p>
    ${levelPicker()}
    <span class="flabel">My subjects</span><div id="gateSubj">${subjectPicker('gsubj', false)}</div>
    ${ccaSelect('gateCca')}
    <p class="tiny" id="gateMsg" aria-live="polite"></p>
    <div class="row"><button type="button" class="btn" id="gateGo">${icon('arrow')} Continue to my entry</button><button type="button" class="btn ghost" id="gateLater">Not now</button></div>`);
  const update = () => { const m = missing(); const go = $('#gateGo'); if (!go) return; go.disabled = m.length > 0; $('#gateMsg').textContent = m.length ? `Still needed: ${m.join(' and ')}.` : 'All set.'; };
  const wireSubj = () => $$('[data-gsubj]').forEach(b => b.onclick = () => { const sb = b.dataset.gsubj; const i = x.subjects.indexOf(sb); if (i >= 0) x.subjects.splice(i, 1); else x.subjects.push(sb); const on = i < 0; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); saveDb(); update(); });
  const wireUsual = () => $$('[data-usual]').forEach(b => b.onclick = () => { addUsualSubjects(); $('#gateSubj').innerHTML = subjectPicker('gsubj', false); wireSubj(); wireUsual(); update(); toast('Added. Remove what you do not take, and add your Mother Tongue.', 4200); });
  wireLevel(() => { $('#gateSubj').innerHTML = subjectPicker('gsubj', false); wireSubj(); wireUsual(); update(); }); wireSubj(); wireUsual();
  $('#gateCca').onchange = e => { setCcas([e.target.value, ...ccasOf().slice(1)]); saveDb(); update(); };
  $('#gateGo').onclick = () => { if (!setupDone()) return; going = true; closeDialog(); openComposer(kind); };
  $('#gateLater').onclick = () => { closeDialog(); location.hash = '#/'; };
  const d = $('#dlg'); if (d && d.open) d.addEventListener('close', () => { if (!going && (location.hash || '').startsWith('#/write/')) location.hash = '#/'; }, {once:true});
  update();
}

/* ---------- the wheel, levels and statements ---------- */
const DOMAIN_COLOUR = {cait:'#1f3fa8', cci:'#0f7a6b', cgc:'#b23a48', sec:'#c98a00'};
const WHEEL_LABEL = {critical:['Critical'], adaptive:['Adaptive'], inventive:['Inventive'], communication:['Communication'], collaboration:['Collaboration'], information:['Information'],
  civic:['Civic'], global:['Global'], crosscultural:['Cross', 'cultural'], selfaware:['Self', 'awareness'], selfmanage:['Self', 'management'], socialaware:['Social', 'awareness'], relationship:['Relationships'], decisions:['Decisions']};
const EV_WORD = ['no evidence yet', 'a glimpse or a claim', 'clear evidence', 'strong evidence'];
const LEVEL_SHADE = [0, .3, .62, .95];
function weekKey(t){ const d = new Date(t); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day); d.setHours(0, 0, 0, 0); return d.getTime(); }
/* The strongest evidence of a competency in one entry: 3 strong, 2 clear, 1 glimpse or claim. */
function compLevelOf(e, id){
  let lv = 0;
  // a quote the coach could not find in the student's words counts for nothing
  for (const v of ((e.e21cc && e.e21cc.evidence) || [])) if (v.id === id && !v.unverified) lv = Math.max(lv, v.strength === 'strong' ? 3 : v.strength === 'clear' ? 2 : 1);
  if (!lv && (e.competencies || []).some(t => t.id === id)) lv = 1;
  return lv;
}
/* How each competency stands: its level, earned from secured statements, and its evidence in GROW and ACT entries. */
function compStats(){
  const st = {}; for (const c of COMPETENCIES) st[c.id] = {ev:0, n:0, g:0, a:0, last:0};
  for (const e of me.entries){ if (e.kind === 'across') continue; for (const c of COMPETENCIES){ const lv = compLevelOf(e, c.id); if (lv){ const s = st[c.id]; s.ev = Math.max(s.ev, lv); s.n++; if (e.kind === 'act') s.a++; else s.g++; s.last = Math.max(s.last, e.created); } } }
  for (const c of COMPETENCIES){ const L = levelOf(me.entries, STMT_SET, c.id, me.confirmed); Object.assign(st[c.id], {L, idx:L.idx, secured:L.secured, total:L.total, none:L.none}); }
  return st;
}
/* "from 2 GROW and 1 ACT entry": both journals feed the wheel, and the student can see it */
function fromLine(x){ const parts = []; if (x.g) parts.push(`${x.g} GROW`); if (x.a) parts.push(`${x.a} ACT`); return parts.length ? `from ${parts.join(' and ')} ${x.n === 1 ? 'entry' : 'entries'}` : 'no entries yet'; }
function levelWord(x){ const W = levelWords(); return x.none ? 'Evidence only' : x.L.waiting ? `${W[2]}: waiting for a teacher` : x.idx ? W[x.idx - 1] : 'Not yet'; }
function meter(idx, label){ return `<span class="meter" role="img" aria-label="${esc(label)}">${[1, 2, 3].map(n => `<i class="${idx >= n ? 'on' : ''}"></i>`).join('')}</span>`; }
const STAR = '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>';
function sector(cx, cy, r0, r1, a0, a1){
  const P = (r, a) => [cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180)];
  const [x0, y0] = P(r1, a0), [x1, y1] = P(r1, a1), [x2, y2] = P(r0, a1), [x3, y3] = P(r0, a0); const big = a1 - a0 > 180 ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r1} ${r1} 0 ${big} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${r0} ${r0} 0 ${big} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}
/* MOE's framework drawn as rings: values at the centre, the five social and emotional
   competencies around them, the nine emerging competencies outside. Each outer part is
   shaded by the student's level; the social and emotional ring shows evidence only. */
function wheelSvg(st){
  const cx = 160, cy = 160; let s = `<svg class="wheel" viewBox="0 0 320 320" role="group" aria-label="Your competencies, each shaded by your level">`;
  s += `<defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" class="hatchbg"/><line x1="0" y1="0" x2="0" y2="6" stroke="${DOMAIN_COLOUR.sec}" stroke-width="2.4" stroke-opacity=".6"/></pattern></defs>`;
  const seg = (c, r0, r1, a0, a1, fs) => {
    const x = st[c.id]; const col = DOMAIN_COLOUR[c.d]; const sec = c.d === 'sec'; const d = sector(cx, cy, r0, r1, a0, a1);
    const mid = (a0 + a1) / 2, rm = (r0 + r1) / 2; const tx = cx + rm * Math.cos(mid * Math.PI / 180), ty = cy + rm * Math.sin(mid * Math.PI / 180);
    const rot = mid > 0 && mid < 180 ? mid - 90 : mid + 90; const lines = WHEEL_LABEL[c.id] || [c.label];
    const label = sec ? `${c.label}: evidence only, ${EV_WORD[x.ev]}, ${fromLine(x)}. Open.` : `${c.label}: ${levelWord(x)}, ${x.secured} of ${x.total} statements secured, ${fromLine(x)}. Open.`;
    let g = `<a href="#/c/${c.id}" class="seg${sec ? ' sec' : ''} lv${x.idx || 0}" data-comp="${c.id}" aria-label="${esc(label)}"><path d="${d}" class="segbg"/>`;
    if (sec){ if (x.ev >= 2) g += `<path d="${d}" fill="url(#hatch)"/>`; }
    else if (x.idx) g += `<path d="${d}" fill="${col}" fill-opacity="${LEVEL_SHADE[x.idx]}"/>`;
    g += `<path d="${d}" class="segline" stroke="${col}"/>`;
    g += `<text transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) rotate(${rot.toFixed(1)})" text-anchor="middle" font-size="${fs}" class="${!sec && x.idx >= 3 ? 'on' : ''}">${lines.map((l, i) => `<tspan x="0" dy="${i === 0 ? (lines.length > 1 ? -fs * .2 : fs * .35) : fs * 1.1}">${esc(l)}</tspan>`).join('')}</text>`;
    if (x.secured){ const ra = r1 - 7, sx = cx + ra * Math.cos(a1 * Math.PI / 180 - .16), sy = cy + ra * Math.sin(a1 * Math.PI / 180 - .16); g += `<path class="star" transform="translate(${(sx - 6).toFixed(1)} ${(sy - 6).toFixed(1)}) scale(.5)" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>`; }
    return g + '</a>';
  };
  // the nine emerging competencies, three domains of 120 degrees, Thinking at the top
  const outer = ['cait', 'cci', 'cgc'].flatMap(d => COMPETENCIES.filter(c => c.d === d));
  outer.forEach((c, i) => { const a0 = -150 + i * 40; s += seg(c, 104, 156, a0 + .6, a0 + 40 - .6, 11.5); });
  COMPETENCIES.filter(c => c.d === 'sec').forEach((c, i) => { const a0 = -126 + i * 72; s += seg(c, 50, 100, a0 + .8, a0 + 72 - .8, 10.4); });
  s += `<circle cx="${cx}" cy="${cy}" r="46" class="core"/><text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="11" class="corelabel">Core</text><text x="${cx}" y="${cy + 11}" text-anchor="middle" font-size="11" class="corelabel">values</text>`;
  return s + '</svg>';
}
/* The legend names the look's level words; on Home it also counts the competencies at each. */
function wheelLegend(st){ const n = [0, 0, 0, 0]; if (st) COMPETENCIES.filter(c => c.d !== 'sec').forEach(c => n[st[c.id].idx]++);
  return `<div class="wlegend">${levelWords().map((l, i) => `<span><i style="opacity:${LEVEL_SHADE[i + 1]}"></i>${esc(l)}${st ? ` <b>${n[i + 1]}</b>` : ''}</span>`).join('')}<span><i class="hatch"></i>SEC: evidence only</span>${st ? `<span><svg class="istar" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg> Secured</span>` : ''}</div>`; }
/* The statement's place: its competency, its strand, its band, and Stretch when it is beyond the student's band. */
function stmtMeta(s, withComp = true){ return `${withComp ? esc(compOf(s.comp).label) + ' · ' : ''}Strand ${s.strandN} · ${esc(bandLabel(s.band))}${isStretch(s) ? ` <span class="stag">${s.band === 'upper' ? icon('star') : ''}${esc(stretchWord(s))}</span>` : ''}`; }
function ctxNames(x){ return [...new Set(x.backing.map(k => contextName(k.e)).filter(Boolean))]; }
function progressWord(x){ const n = x.backing.length; return x.secured ? 'Secured' : n < SECURE.entries ? `${n} of ${SECURE.entries} entries` : `${n} entries`; }
function levelRows(st, comps, big){
  return `<ul class="lvlist${big ? ' big' : ''}">${comps.map(c => { const x = st[c.id];
    return `<li><a href="#/c/${c.id}"><i class="cdot" style="--d:${DOMAIN_COLOUR[c.d]}" aria-hidden="true"></i><span class="ln"><b>${esc(c.label)}</b>${big ? `<small>${x.none ? (x.n ? `In ${plural(x.n, 'entry', 'entries')}` : 'Not in your entries yet') : `${x.secured} of ${x.total} statements secured`}</small>` : ''}</span>${x.none ? '' : meter(x.idx, `${c.label}: ${levelWord(x)}`)}<span class="lw">${esc(levelWord(x))}</span></a></li>`; }).join('')}</ul>`;
}
/* Home has two places. Where am I now?: the wheel, and beside it the level of whichever part
   the student points at, taps or tabs to. What next?: steps for now, then for the longer term,
   each with a reason the student can act on. */
function setupDone(){ return !!me.level && myExperiences().length > 0; }
/* The panel beside the wheel: one competency's level, its strands, the next statement, and the
   student's own words that showed it. Before anything is pointed at, the most recently active one. */
function pbar(n, t, met){ const p = t ? Math.round(100 * n / t) : 0; return `<span class="pbar${met ? ' met' : ''}" role="img" aria-label="${n} of ${t} secured"><i style="width:${p}%"></i></span>`; }
function compPanel(c, x, recent){
  const d = DOMAINS.find(k => k.id === c.d);
  const shown = me.entries.filter(e => e.kind !== 'across' && compLevelOf(e, c.id) >= 2).sort((a, b) => b.created - a.created).map(e => ({e, q:bestQuote(e, c.id)})).find(k => k.q);
  const qt = shown ? shown.q.quote.replace(/…$/, '') : ''; const qs = qt.length > 170 ? qt.slice(0, 168).replace(/\s+\S*$/, '') + '…' : qt;
  const words = shown ? `<div class="cpq"><span class="kick">In your words</span><q>${esc(qs)}</q><small>${esc(contextName(shown.e) || FRAMEWORKS[shown.e.kind].name)} · ${fmtDay(shown.e.created)}</small></div>` : '';
  const head = `<p class="kicker">${recent ? 'Most recent · ' : ''}${esc(d.short)}</p><h2>${esc(c.label)}</h2>`;
  const open = `<a class="btn small sec" href="#/c/${c.id}">${icon('arrow')} Open ${esc(c.label)}</a>`;
  if (x.none) return `<div class="cpa">${head}<p class="lvline"><span class="pill lv none">Evidence only</span></p><p class="tiny">${esc(EV_WORD[x.ev][0].toUpperCase() + EV_WORD[x.ev].slice(1))}, ${esc(fromLine(x))}. The school is still writing statements for this one.</p></div><div class="cpb">${words}${open}</div>`;
  const strands = x.L.strands.map(r => `<li><span class="sn">${esc(r.strand.name)}</span><span class="sbars"><span class="sb">Lower Sec ${pbar(r.sl, r.lower.length, r.lowerMet)} <b>${r.sl}/${r.lower.length}</b></span><span class="sb">Upper Sec ${pbar(r.su, r.upper.length, r.upperMet)} <b>${r.su}/${r.upper.length}</b></span></span></li>`).join('');
  const aim = x.L.target ? `<p class="cpaim">${icon('ladder')}<span>Aim at: “${esc(x.L.target.text.replace(/\.$/, ''))}”</span></p>` : '';
  return `<div class="cpa">${head}<p class="lvline"><span class="pill lv">${esc(levelWord(x))}</span>${meter(x.idx, `${c.label}: ${levelWord(x)}`)}</p><p class="tiny">${x.secured} of ${x.total} statements secured · ${esc(fromLine(x))}</p><ul class="cpstrands">${strands}</ul></div><div class="cpb">${x.L.next ? `<p class="nextlv">${esc(x.L.next)}</p>` : ''}${aim}${words}${open}</div>`;
}
function recentComp(st){ return COMPETENCIES.filter(c => st[c.id].last).sort((a, b) => st[b.id].last - st[a.id].last)[0] || COMPETENCIES[0]; }
function wheelHint(sNow, sAll, n){ return `<p class="tiny hint">${icon('wheel')}<span>${n ? `${plural(n, 'entry', 'entries')}. ` : ''}${sNow ? `You secured ${plural(sNow, 'statement')} this term. ` : sAll ? `You have secured ${plural(sAll, 'statement')} so far. ` : ''}</span></p>`; }
function wireWheel(st, first){
  const panel = $('#cpanel'); if (!panel) return;
  const coarse = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  // the most recent competency is shown only where the panel has room beside the wheel
  let sel = getComputedStyle(panel).display === 'none' ? '' : first;
  const mark = id => $$('.wheel a.seg').forEach(a => a.classList.toggle('sel', a.dataset.comp === id)); if (sel) mark(sel);
  const show = id => { if (sel === id) return; sel = id; panel.classList.remove('is-default'); panel.innerHTML = compPanel(compOf(id), st[id]); mark(id); };
  $$('.wheel a.seg').forEach(a => {
    a.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') show(a.dataset.comp); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) show(a.dataset.comp); });
    // on a touch screen the first tap shows the level and the second opens the competency
    a.addEventListener('click', ev => { const touch = ev.pointerType ? ev.pointerType !== 'mouse' : coarse; if (touch && sel !== a.dataset.comp){ ev.preventDefault(); show(a.dataset.comp); } });
  });
}
function more(html){ return html ? `<details class="more"><summary>Details</summary><p>${html}</p></details>` : ''; }
function nextItem(ic, html, href, go, detail){ return `<li><span class="nxi" aria-hidden="true">${icon(ic)}</span><div><p>${html}</p>${more(detail)}${href ? `<a class="nxgo" href="${href}">${esc(go || 'Open')}</a>` : ''}</div></li>`; }
/* ---------- D4: this term's rhythm, and milestones ----------
   Rhythm: one dot for each week of the term, Monday to Sunday from its start, filled when anything was written that
   week. No count of weeks in a row, nothing that resets, and nothing said about a week without an entry. */
function termRhythm(entries, now = Date.now()){
  const tp = termPos(now); const T = termsFor(tp.year)[tp.term - 1]; const W = 7 * 864e5; const start = weekKey(T.start);
  const weeks = Math.round((weekKey(T.end) - start) / W) + 1;
  const wrote = new Set(entries.filter(e => e.created >= T.start && e.created <= T.end).map(e => Math.round((weekKey(e.created) - start) / W) + 1));
  return {term:tp.term, year:tp.year, weeks, wrote, cur:tp.inTerm ? Math.round((weekKey(now) - start) / W) + 1 : null, ended:!tp.inTerm && now > T.end};
}
function rhythmRow(E){
  const r = termRhythm(E); const w = [...r.wrote].sort((a, b) => a - b);
  const say = w.length ? `Term ${r.term}${r.ended ? '' : ' so far'}: you wrote in ${w.length === 1 ? 'week ' + w[0] : 'weeks ' + w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1]}.` : `Term ${r.term}: a dot fills for each week you write.`;
  return `<div class="rhythm"><span class="rlab" aria-hidden="true">Term ${r.term}</span><span class="rdots" role="img" aria-label="${esc(say)}">${Array.from({length:r.weeks}, (_, i) => `<i class="${r.wrote.has(i + 1) ? 'on' : ''}${r.cur === i + 1 ? ' now' : ''}"></i>`).join('')}</span><span class="tiny rcap" aria-hidden="true">A dot for each week you write</span></div>`;
}
/* Milestones: private and unannounced, kept in Settings, never shared. Each is worked out from the log, with when it
   was reached; the first time Home sees one it is kept (me.milestones), quietly. An older log is filled in silently. */
const MILESTONES = {first:'Your first entry', secured:'Your first secured statement', twoplaces:'A competency shown in two places', followed:'A plan followed through', actchange:'An ACT that led to a change'};
function milestonesNow(){
  const E = me.entries.slice().sort((a, b) => a.created - b.created); const out = {};
  if (E.length) out.first = {at:E[0].created, detail:entryTitle(E[0])};
  const sec = STMT_SET.list.map(x => statementStatus(me.entries, x)).filter(x => x.secured).sort((a, b) => a.securedAt - b.securedAt)[0];
  if (sec) out.secured = {at:sec.securedAt, detail:sec.stmt.text};
  // the same competency, linked or read clearly, in entries from two different subjects or CCAs
  const seen = {};
  for (const e of E){
    const comps = new Set([...(e.links || []).map(l => (statementById(l.sid) || {}).comp), ...((e.e21cc && e.e21cc.evidence) || []).filter(v => v.strength === 'clear' || v.strength === 'strong').map(v => v.id)].filter(c => c && compOf(c)));
    for (const c of comps){ const m = seen[c] = seen[c] || {}; const k = contextKey(e); if (!k || m[k]) continue; m[k] = (e.context && e.context.name) || e.subject || '';
      if (Object.keys(m).length === 2 && !out.twoplaces) out.twoplaces = {at:e.created, detail:`${compOf(c).label}: ${Object.values(m).join(' and ')}`}; }
    if (out.twoplaces) break;
  }
  const checks = me.planChecks || {}; const at = id => (checks[id] && checks[id].answer === 'yes' && checks[id].at) || 0;
  const done = E.filter(e => e.kind !== 'across' && me.done && me.done[e.id]).sort((a, b) => (at(a.id) || Infinity) - (at(b.id) || Infinity));
  if (done.length) out.followed = {at:at(done[0].id), detail:nextStepOf(done[0]) || ''};
  const act = done.find(e => e.kind === 'act'); if (act) out.actchange = {at:at(act.id), detail:nextStepOf(act) || ''};
  return out;
}
function noteMilestones(){
  if (!me) return [];
  const now = milestonesNow(); const backfill = !me.milestones; const kept = me.milestones = me.milestones || {}; const fresh = [];
  for (const [id, m] of Object.entries(now)) if (!kept[id]){ kept[id] = {at:m.at || Date.now(), detail:fragment(m.detail || '', 140)}; if (!backfill) fresh.push(id); }
  if (backfill || fresh.length) saveDb();
  return fresh;
}
const lowerFirst = t => t.charAt(0).toLowerCase() + t.slice(1);
function milestoneToast(fresh){
  if (!fresh.length) return;
  const words = fresh.map(id => lowerFirst(MILESTONES[id]));
  setTimeout(() => toast(fresh.length === 1 ? `A milestone: ${words[0]}. It is kept in Settings, My milestones.` : `${fresh.length} milestones: ${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}. They are kept in Settings, My milestones.`, 5600), 350);
}
/* ---------- D3: one gentle prompt each time the Log is opened ----------
   In turn: a plan that is due, a statement almost secured, a subject or CCA with no entry yet this term. Only what
   applies now is offered, and not a kind put aside with Not now in the last week. One per open: the choice is kept
   for the whole open, and once it is answered or put aside nothing takes its place until the next open. */
const PROMPT_KINDS = ['plan', 'almost', 'subject'];
function promptOptions(pl, almost){
  const out = {}; const tp = termPos(Date.now()); const tk = termKey(Date.now());
  if (pl && pl.ask) out.plan = {pl};
  if (almost) out.almost = {almost};
  if (tp.inTerm){
    const nameOf = e => (e.context && e.context.name) || e.subject || '';
    const quiet = myExperiences().filter(x => !me.entries.some(e => termKey(e.created) === tk && sameSubject(nameOf(e), x.name)))
      .map(x => ({x, last:Math.max(0, ...me.entries.filter(e => sameSubject(nameOf(e), x.name)).map(e => e.created))})).sort((a, b) => a.last - b.last);
    if (quiet.length) out.subject = {x:quiet[0].x};
  }
  return out;
}
function choosePrompt(opts){
  const P = me.prompts = Object.assign({away:{}, last:null}, me.prompts || {}); const key = 'e21cclog.prompt.' + me.id;
  const ok = k => !!opts[k] && !((P.away[k] || 0) > Date.now());
  let kept = null; try{ kept = sessionStorage.getItem(key); }catch{}
  if (kept !== null) return ok(kept) ? kept : null;   // this open already had its prompt
  const from = PROMPT_KINDS.indexOf(P.last); let pick = null;
  for (let i = 1; i <= PROMPT_KINDS.length && !pick; i++){ const k = PROMPT_KINDS[(from + i + PROMPT_KINDS.length) % PROMPT_KINDS.length]; if (ok(k)) pick = k; }
  try{ sessionStorage.setItem(key, pick || ''); }catch{}
  if (pick && P.last !== pick){ P.last = pick; saveDb(); }
  return pick;
}
function promptCard(kind, o){
  if (!kind) return '';
  let body = '';
  if (kind === 'plan') body = `<p><b id="nudgeH">${o.pl.named ? `Your plan for ${fmtDay(o.pl.due)} has come round.` : 'A plan from a week ago.'}</b> “${esc(nextStepOf(o.pl.e))}” Did it happen?</p>
    <div class="seg" role="group" aria-labelledby="nudgeH">${[['yes', 'Yes'], ['partly', 'Partly'], ['notyet', 'Not yet']].map(([k, l]) => `<button type="button" data-plan="${k}">${l}</button>`).join('')}</div>`;
  else if (kind === 'almost') body = `<p><b id="nudgeH">Close to secured:</b> “${esc(o.almost.stmt.text.replace(/\.$/, ''))}”. ${esc(o.almost.missing)}</p><a class="btn small sec" href="#/c/${o.almost.stmt.comp}">See the statement</a>`;
  else { const x = o.x; body = `<p><b id="nudgeH">Nothing in your log yet for ${esc(x.name)} this term.</b> Your next ${esc(x.name)} ${x.type === 'cca' ? 'session' : 'lesson'} could be the one.</p><a class="btn small" href="#/write/grow?x=${encodeURIComponent((x.type === 'cca' ? 'cca' : 'subject') + ':' + x.name)}">${icon('plus')} New GROW</a>`; }
  return `<section class="card nudge" data-kind="${kind}" aria-labelledby="nudgeH">${body}<div class="nudgeend"><button type="button" class="linkbtn" id="nudgeLater">Not now</button></div></section>`;
}
/* 6.2: Start here. Staff found it unclear what to do first: three steps, one button, until the first entry is shared. */
function startCard(){
  if (me.startDone) return '';
  const wrote = me.entries.slice().sort((a, b) => a.created - b.created).find(e => e.kind !== 'across'); const shared = me.entries.some(e => Object.keys(e.sent || {}).length > 0);
  const steps = [{done:setupDone(), label:'Set up your Sec level, subjects and CCA', href:'#/setup', go:'Set up'},
    {done:!!wrote, label:'Write your first GROW, about something you have just finished', href:'#/write/grow', go:'Write a GROW'},
    {done:shared, label:'Share it with your teacher, who checks your claim', href:wrote ? '#/entry/' + wrote.id : '#/sharing', go:'Share it'}];
  const cur = steps.find(x => !x.done); if (!cur) return '';
  return `<section class="card startcard" aria-labelledby="startH"><h2 id="startH">Start here</h2>
    <ol class="startlist">${steps.map((x, i) => `<li class="${x.done ? 'done' : x === cur ? 'now' : ''}"><span class="smark" aria-hidden="true">${x.done ? icon('check') : i + 1}</span><span>${esc(x.label)}${x.done ? '<span class="sr"> (done)</span>' : ''}</span></li>`).join('')}</ol>
    <div class="row"><a class="btn" id="startGo" href="${cur.href}">${esc(cur.go)}</a><button type="button" class="btn ghost" id="startHide">Hide this</button></div>
    ${more('Home shows where you are and what to do next. Journals holds what you wrote. Competencies lists your I can statements. Goals holds your goals and your calendar.')}</section>`;
}
/* 6.2: what a teacher asks for (an occasion link), until this log has an entry for it. */
function openOccasions(){ return Object.values(db.occasions || {}).filter(o => !me.entries.some(e => e.occasion && e.occasion.id === o.id) && !(me.occasionsHidden || {})[o.id]).sort((a, b) => b.at - a.at); }
function askCards(){
  return openOccasions().slice(0, 2).map(o => `<section class="card askcard" aria-label="Your teacher asks"><h2>${esc(o.teacher.name || 'Your teacher')} asks: ${esc(o.title)}</h2>
    <p class="tiny">${o.kind === 'act' ? 'An ACT' : 'A GROW'}${o.ctx.name ? ' about ' + esc(o.ctx.name) : ''}${o.topic ? ' · ' + esc(o.topic) : ''}${o.sids.length ? `, with ${plural(o.sids.length, 'I can statement')} to look at` : ''}.</p>
    <div class="row"><a class="btn" href="#/write/${o.kind}?oc=${encodeURIComponent(o.id)}">${icon('edit')} Write it</a><button type="button" class="btn ghost" data-askhide="${esc(o.id)}">Not for me</button></div></section>`).join('');
}
function renderHome(){
  const E = me.entries.slice().sort((a, b) => b.created - a.created); const st = compStats(); const tp = termPos(Date.now()); const W = levelWords(); const fresh = noteMilestones();
  const unread = E.flatMap(e => (e.notes || []).filter(n => !n.seen).map(n => ({e, n})));
  const pl = planToShow(E);
  const drafts = Object.keys(me.drafts || {}).filter(k => draftHasWork(me.drafts[k]) && FRAMEWORKS[k]);
  // the unfinished entry saved most recently waits at the top, unless the student put it aside (Not now) and has not saved it since
  const putAside = me.draftLater || {};
  const carry = drafts.filter(k => !(putAside[k] && putAside[k] >= (me.drafts[k].saved || 0))).sort((a, b) => (me.drafts[b].saved || 0) - (me.drafts[a].saved || 0))[0] || null;
  const termEnd = tp.inTerm ? termsFor(tp.year)[tp.term - 1].end : 0; const daysLeft = termEnd ? Math.ceil((termEnd - Date.now()) / 864e5) : 0;
  const tk = termKey(Date.now()); const acrossDone = new Set(me.entries.filter(e => e.kind === 'across' && e.term === tk).map(e => e.basket));
  const all = STMT_SET.list.map(x => statementStatus(me.entries, x));
  const securedNow = all.filter(x => x.secured && termKey(x.securedAt) === tk).length; const securedAll = all.filter(x => x.secured).length;
  const lastAt = x => Math.max(...x.backing.map(k => k.e.created));
  const almost = all.filter(x => x.state === 'started').sort((a, b) => b.backing.length - a.backing.length || lastAt(b) - lastAt(a))[0];
  const aimEntry = E.find(e => e.target && statementById(e.target) && !all.find(x => x.stmt.id === e.target && x.secured));
  const aim = aimEntry ? statementById(aimEntry.target) : null;
  const followed = Object.keys(me.done || {}).filter(id => me.done[id] && me.entries.some(e => e.id === id)).length;
  const thisWeek = E.some(e => e.kind !== 'across' && weekKey(e.created) === weekKey(Date.now()));
  const outer = COMPETENCIES.filter(c => c.d !== 'sec');
  // immediate: what to do this week
  const now = [];
  if (!setupDone()) now.push(nextItem('sliders', `<b>Set up your log.</b> ${!me.level ? 'Choose your Sec level' : 'Your Sec level is set'}${!me.level && !myExperiences().length ? ' and add' : !myExperiences().length ? '; now add' : ''}${!myExperiences().length ? ' a subject or CCA' : ''}.`, '#/setup', 'Set up'));
  const from = e => { const w = (e.context && e.context.name) || e.subject || ''; return `From your ${w ? esc(w) + ' ' : ''}${FRAMEWORKS[e.kind].name} on ${fmtDay(e.created)}`; };
  const ftc = followed ? `<p class="ftcount">${icon('check')} Plans you followed through: ${followed}</p>` : '';
  // D3: one prompt for this open; what it shows is not listed again below
  const popts = promptOptions(pl, almost); const promptKind = choosePrompt(popts);
  const plan = !pl || promptKind === 'plan' ? '' : pl.ask
    ? `<li class="nxplan"><span class="nxi" aria-hidden="true">${icon('check')}</span><div><p><b id="planQ">Did you do it?</b> “${esc(nextStepOf(pl.e))}”</p><p class="tiny" style="margin:4px 0 8px">${from(pl.e)}${pl.named ? ', for ' + fmtDay(pl.due) : ''}.</p><div class="seg" role="group" aria-labelledby="planQ">${[['yes', 'Yes'], ['partly', 'Partly'], ['notyet', 'Not yet']].map(([k, l]) => `<button type="button" data-plan="${k}">${l}</button>`).join('')}</div>${ftc}</div></li>`
    : `<li class="nxplan"><span class="nxi" aria-hidden="true">${icon('clock')}</span><div><p><b>${pl.named ? `Your plan for ${fmtDay(pl.due)}:` : 'Your plan:'}</b> ${esc(nextStepOf(pl.e))}</p><p class="tiny" style="margin:4px 0 0">${from(pl.e)}.</p>${more(pl.named ? 'The Log will ask how it went on the day.' : 'The Log will ask how it went in a week.')}${ftc}</div></li>`;
  const nFirst = now.length;
  { const gs = goalStepsDue()[0];   // 5.1: one goal step a week, asked about on its day
    if (gs) now.push(`<li class="nxplan"><span class="nxi" aria-hidden="true">${icon('target')}</span><div><p><b id="gstepQ">Did you do it?</b> “${esc(gs.step)}”</p><p class="tiny" style="margin:4px 0 8px">For your goal: ${esc(goalTitle(gs.g))}, ${esc(fmtDay(gs.day))}.</p>${stepAsk(gs, 'gstepQ')}</div></li>`); }
  if (backupDue()){ const fresh = sinceBackup(); now.push(`<li><span class="nxi" aria-hidden="true">${icon('down')}</span><div><p><b>Back up your log.</b> ${me.backup ? `Last backup: ${fmtDay(me.backup.at)}.` : 'Not backed up yet.'} ${plural(fresh, 'entry', 'entries')} ${fresh === 1 ? 'is' : 'are'} not in a backup yet.</p>${more('A backup is a file you keep, in OneDrive or Files. It opens again on any device.')}<button type="button" class="btn small sec" id="nxBackup">${icon('down')} Back up now</button></div></li>`); }
  if (me.entries.length >= 3 && canInstall() && !(me.installLater && Date.now() - me.installLater < 14 * 864e5)) now.push(`<li><span class="nxi" aria-hidden="true">${icon('home')}</span><div><p><b>Add the Log to your Home Screen.</b></p>${more('An installed Log is kept safe on this device, and opens without wifi.')}<div class="row">${installHow()}<button type="button" class="linkbtn flush" id="nxInstallLater">Not now</button></div></div></li>`);
  for (const k of drafts) if (k !== carry) now.push(nextItem('edit', `<b>Finish your ${FRAMEWORKS[k].name} entry.</b> Your answers so far are saved.`, '#/write/' + k + '?go=1', 'Carry on'));
  if (almost && promptKind !== 'almost') now.push(nextItem('ladder', `<b>Almost secured:</b> “${esc(almost.stmt.text.replace(/\.$/, ''))}”.`, `#/c/${almost.stmt.comp}`, 'See the statement', esc(almost.missing)));
  { const today = ymd(Date.now()); const soon = calItems().find(it => it.kind === 'event' && it.date >= today && goalDate(it.date) <= addDays(Date.now(), 7));
    if (soon) now.push(nextItem('clock', `<b>Coming up:</b> ${esc(soon.title)}, ${fmtDay(goalDate(soon.date))}${soon.time ? ', ' + esc(clockWords(soon.time)) : ''}.`, '#/goals/calendar', 'Calendar')); }
  if (!thisWeek && setupDone()) now.push(nextItem('plus', `<b>Finished a topic, a unit or a camp?</b> Write a GROW about it.`, '#/write/grow', 'New GROW', 'The end of something is the time to look back. Take your time: your teacher reads it and checks your claim.'));
  if (!now.length && !plan && promptKind) now.push(nextItem('check', `<b>One thing above,</b> then you are up to date.`));
  if (!now.length && !plan && unread.length) now.push(nextItem('note', `<b>Read your teachers’ notes,</b> above.`));
  if (!now.length && !plan) now.push(nextItem('check', `<b>You are up to date.</b>`, '', '', 'Write a GROW after your next lesson, or an ACT when feedback comes back.'));
  // longer term: this term and beyond
  const later = [];
  const nextGoal = goalsOf().filter(g => !g.done).sort((a, b) => goalSoon(a) - goalSoon(b))[0];
  if (nextGoal){ const c = goalNext(nextGoal); later.push(nextItem('target', `<b>Goal:</b> ${esc(goalTitle(nextGoal))}.`, '#/goals/' + nextGoal.id, 'Open', c ? esc(`Next checkpoint: ${c.text}, ${fmtDay(goalDate(c.date))}.`) : goalWhen(nextGoal) ? esc(`By ${goalWhen(nextGoal)}.`) : '')); }
  else if (me.entries.length && !GUEST) later.push(nextItem('target', `<b>Set a goal.</b>`, '#/goals/new', 'Set a goal', 'A subject grade, a competency, a CCA skill or your own.'));
  if (aim) later.push(nextItem('star', `<b>Aiming for:</b> “${esc(aim.text.replace(/\.$/, ''))}”.`, `#/c/${aim.comp}`, 'See the ladder', `You chose it in your ${FRAMEWORKS[aimEntry.kind].name} entry on ${fmtDay(aimEntry.created)}.`));
  const waiting = outer.filter(c => st[c.id].L.waiting);
  if (waiting.length) later.push(nextItem('users', `<b>${esc(waiting.map(c => c.label).join(', '))}:</b> ready for ${esc(W[2])}.`, '#/sharing', 'Share', 'Share your log with a teacher and ask them to confirm it.'));
  const close = outer.filter(c => st[c.id].idx >= 1 && !st[c.id].L.waiting && st[c.id].L.need > 0 && st[c.id].idx < 3).sort((a, b) => st[a.id].L.need - st[b.id].L.need || st[b.id].idx - st[a.id].idx || st[b.id].last - st[a.id].last).slice(0, aim ? 1 : 2);
  for (const c of close){ const x = st[c.id]; later.push(nextItem('ladder', `<b>${esc(c.label)}, now ${esc(W[x.idx - 1])}.</b>`, `#/c/${c.id}`, 'See what it takes', esc(x.L.next))); }
  // nothing started yet: one way in, rather than a list of competencies that all say the same
  if (!outer.some(c => st[c.id].idx >= 1)) later.push(nextItem('ladder', `<b>Start with one competency.</b>`, '#/c', 'Choose one', 'Write an entry that shows it, then link it to one of its I can statements.'));
  if (tp.inTerm && daysLeft <= 21 && acrossDone.size < 4) later.push(`<li><span class="nxi" aria-hidden="true">${icon('clock')}</span><div><p><b>Term ${tp.term} ends in ${plural(daysLeft, 'day')}.</b> Look across one area.</p><div class="chips">${DOMAINS.map(d => `<a class="chip ${acrossDone.has(d.id) ? 'on' : ''}" href="#/across/${d.id}">${acrossDone.has(d.id) ? icon('check') : ''}${esc(d.short)}</a>`).join('')}</div></div></li>`);
  if (!me.reminder && me.entries.length && !GUEST) later.push(nextItem('clock', `<b>Remind me each week.</b>`, '#/settings?s=remind', 'Set it up', 'A weekly event in your own calendar, at a time that suits you.'));
  if (!later.length) later.push(nextItem('ladder', `<b>Over the term:</b> a GROW when a topic, unit or camp ends, and an ACT for feedback that matters.`));
  const first = recentComp(st);
  // replies from teachers come first (A5): who, on which entry, and the words
  unread.sort((a, b) => (b.n.at || 0) - (a.n.at || 0));
  const fromT = unread.length ? `<section class="card fromcard" aria-labelledby="fromH"><h2 id="fromH">From your teachers</h2><ul class="fromlist">${unread.slice(0, 3).map(({e, n}) => `<li>${noteHtml(n, e)}<p class="tiny">On your entry <a href="#/entry/${e.id}">${esc(entryTitle(e))}</a></p><div class="row"><a class="btn small" href="#/entry/${e.id}">Open the entry</a><button type="button" class="btn small ghost" data-readnote="${esc(e.id)}|${esc(n.id)}">Mark as read</button></div></li>`).join('')}</ul>${unread.length > 3 ? `<p class="tiny">${plural(unread.length - 3, 'more note')} in your entries.</p>` : ''}</section>` : '';
  let carryCard = '';
  if (carry){ const d = me.drafts[carry], fw = FRAMEWORKS[carry]; const name = (d.context && d.context.name) || d.subject || ''; const qs = fw.steps.flatMap(x => x.qs); const done = qs.filter(q => String((d.answers || {})[q.id] || '').trim()).length;
    carryCard = `<section class="card carrycard" aria-labelledby="carryH"><h2 id="carryH">${name ? `Carry on with your ${esc(name)} ${fw.name}` : `Carry on with your ${fw.name} entry`}</h2><p class="tiny">${d.saved ? 'Last saved ' + fmtDay(d.saved) + ' · ' : ''}${done} of ${qs.length} questions answered. Your words are saved.</p><div class="row"><a class="btn" href="#/write/${carry}?go=1">${icon('edit')} Continue</a><button type="button" class="btn ghost" id="carryLater">Not now</button></div></section>`; }
  // 6.2: Start here leads a log with no entry yet; once there is one, it sits under the wheel, so on a phone New GROW and New ACT stay in the first screen
  const startHtml = startCard(); const startTop = !me.entries.some(e => e.kind !== 'across');
  frame(`
    ${testCard('home')}${startTop ? startHtml : ''}${askCards()}${carryCard}${fromT}
    <section class="card wheelcard">
      <p class="kicker">${tp.inTerm ? `Term ${tp.term} · Week ${tp.week}` : 'School holidays'}</p>
      <h1>Where am I now?</h1>
      <div class="nowgrid">
        <div class="wheelwrap">${wheelSvg(st)}</div>
        <div class="cpanel is-default" id="cpanel">${compPanel(first, st[first.id], true)}</div>
      </div>
      ${wheelHint(securedNow, securedAll, E.length)}
      ${rhythmRow(E)}
      ${wheelLegend(st)}
    </section>
    <div class="acts">
      <a class="btn big" href="#/write/grow">${icon('plus')}<span>New GROW</span></a>
      <a class="btn sec big" href="#/write/act">${icon('plus')}<span>New ACT</span></a>
    </div>
    ${promptCard(promptKind, popts[promptKind])}
    ${startTop ? '' : startHtml}
    <section class="card nextcard">
      <h2>What next?</h2>
      <div class="nxparts">
        <div class="nxpart"><h3 class="nxh">Immediate <small>this week</small></h3><ul class="nxlist">${now.slice(0, nFirst).join('')}${plan}${now.slice(nFirst).join('')}</ul></div>
        <div class="nxpart"><h3 class="nxh">Longer term <small>this term and beyond</small></h3><ul class="nxlist">${later.join('')}</ul></div>
      </div>
    </section>
  `, 'home', {wide:true, cls:'home'});
  wireWheel(st, first.id); wireSafe(); milestoneToast(fresh);
  const nl = $('#nudgeLater'); if (nl) nl.onclick = () => { me.prompts.away[promptKind] = Date.now() + 7 * 864e5; saveDb(); route(); };
  const sh0 = $('#startHide'); if (sh0) sh0.onclick = () => { me.startDone = Date.now(); saveDb(); route(); };
  $$('[data-askhide]').forEach(b => b.onclick = () => { me.occasionsHidden = Object.assign({}, me.occasionsHidden, {[b.dataset.askhide]:Date.now()}); saveDb(); route(); });
  const cl = $('#carryLater'); if (cl) cl.onclick = () => { me.draftLater = Object.assign({}, me.draftLater, {[carry]:me.drafts[carry].saved || Date.now()}); saveDb(); route(); };
  wireFromTest();
  wireStepAnswers();
  $$('[data-readnote]').forEach(b => b.onclick = () => { const [eid, nid] = b.dataset.readnote.split('|'); const e = me.entries.find(x => x.id === eid); const n = e && (e.notes || []).find(x => x.id === nid); if (n){ n.seen = true; saveDb(); } toast('Marked as read.'); route(); });
  $$('[data-plan]').forEach(b => b.onclick = () => {
    const a = b.dataset.plan, id = pl.e.id; me.planChecks = me.planChecks || {};
    if (a === 'yes'){ me.done[id] = true; me.planChecks[id] = {answer:'yes', at:Date.now()}; toast('Well done for following through.'); }
    else if (a === 'partly'){ me.planChecks[id] = {answer:'partly', at:Date.now()}; toast('Partly counts. Your next entry can say what got in the way.', 4200); }
    else { me.planChecks[id] = {answer:'notyet', at:Date.now(), again:Date.now() + PLAN_AGAIN}; toast('That is fine. The Log will ask again in a few days.'); }
    saveDb(); setTimeout(route, 400);
  });
}

/* ---------- Competencies: every competency and its level; one competency and its two ladders ---------- */
/* 6.2: My growth story. Staff asked for an export that shows growth (DSA, EAE). Only what a teacher affirmed is
   in it: the statement, the student's own sentence, and the teacher's words. Printed, or saved as a PDF, by the browser. */
function storyData(){
  const out = [];
  for (const d of DOMAINS.filter(x => x.id !== 'sec')) for (const c of COMPETENCIES.filter(x => x.d === d.id)){
    const rows = [];
    for (const st of STMT_SET.list.filter(x => x.comp === c.id)){ const x = securedOf(me.entries, st); if (x.backing.length) rows.push({st, secured:x.secured, items:x.backing.map(k => ({e:k.e, quote:k.l.quote, r:k.review}))}); }
    if (rows.length) out.push({c, level:levelOf(me.entries, STMT_SET, c.id, me.confirmed), rows});
  }
  return out;
}
function renderStory(){
  const data = storyData(); const E = me.entries.filter(e => e.kind !== 'across'); const places = new Set(E.map(e => contextName(e).toLowerCase()).filter(Boolean));
  frame(`<section class="card story" id="story">
    <div class="row noprint" style="justify-content:space-between"><a class="backlink" href="#/c">${icon('back')} Competencies</a><button type="button" class="btn" id="storyPrint">${icon('down')} Print, or save as a PDF</button></div>
    <p class="kicker">Beatty Secondary School · E21CC Log</p>
    <h1>My growth story</h1>
    <p class="storywho"><b>${esc(me.name)}</b>${me.level ? ' · Sec ' + me.level : ''} · ${fmtDate(Date.now())}</p>
    <p class="muted">${plural(E.length, 'entry', 'entries')}, across ${plural(places.size, 'subject or experience', 'subjects and experiences')}. Only claims a teacher affirmed are shown, each with my own words and what my teacher said.</p>
    ${data.length ? data.map(x => `<section class="scomp"><h2>${esc(x.c.label)} <span class="tiny">${esc(levelLabel(x.level.level))}${x.level.confirmed ? ', confirmed by ' + esc(x.level.confirmed.by) : ''}</span></h2>
      ${x.rows.map(r => `<div class="sstmt"><p class="stt"><b>${esc(r.st.text)}</b> <span class="tiny">${r.secured ? 'Secured' : r.items.length > 1 ? 'Affirmed in ' + r.items.length + ' entries' : 'Affirmed in 1 entry'}</span></p>
        ${r.items.map(it => `<div class="sev"><p class="tiny">${fmtDate(it.e.created)} · ${esc(entryTitle(it.e))}</p>${it.quote ? `<q>${esc(it.quote)}</q>` : ''}${it.r ? `<p class="steacher"><b>${esc(it.r.by || 'My teacher')}:</b> ${esc(it.r.text)}</p>` : ''}</div>`).join('')}</div>`).join('')}</section>`).join('')
      : `<div class="notice">Nothing here yet. When a teacher affirms a claim in one of your entries, it appears here with your words and theirs.</div>`}
  </section>`, 'comp', {wide:true, key:'story'});
  $('#storyPrint').onclick = () => window.print();
}
function renderCompetencies(){
  const st = compStats(); const band = myBand();
  const dom = d => `<section class="card"><p class="kicker">${esc(d.short)}</p><h2>${esc(d.label)}</h2><p class="tiny">${esc(d.blurb)}</p>${levelRows(st, COMPETENCIES.filter(c => c.d === d.id), true)}${d.id === 'sec' ? more('The school is still writing its statements for these. Your entries show evidence of them in the meantime.') : ''}</section>`;
  frame(leaves(`
    <section class="hero"><h1>Competencies</h1><p class="storylink"><a class="btn small sec" href="#/story">${icon('book')} My growth story</a></p>
      <p class="meta">Your levels grow from the I can statements you secure.${me.level ? '' : ` <a href="#/settings?s=me">Set your Sec level</a> first.`}</p>
      ${more(`A statement is secured when two entries back it in your own words, from two different subjects or CCAs, at least two weeks apart. ${me.level ? `You are in Sec ${me.level}, so your statements are ${esc(bandLabel(band))}. ${band === 'lower' ? 'Upper Sec statements are a stretch you can claim too.' : 'Lower Sec statements are earlier ground you can still claim.'}` : `Until you set your level you see ${esc(bandLabel(band))}.`}`)}
      <details class="howlv"><summary>How levels work</summary><ol class="lvkey">${LOG_LEVELS.map((l, i) => `<li>${meter(i + 1, levelWords()[i])}<div><b>${esc(levelWords()[i])}</b><span>${esc(l.help)}</span></div></li>`).join('')}</ol></details>
    </section>
    ${dom(DOMAINS[0])}<!--leaf-->${dom(DOMAINS[1])}${dom(DOMAINS[2])}${dom(DOMAINS[3])}
  `, 'minmax(0,1fr) minmax(0,1fr)'), 'comp', {wide:true, cls:'complist'});
}
const MARK = {secured:'check', started:'clock', linked:'link'};
function stmtRow(x){
  const s = x.stmt; const stretch = isStretch(s) && x.state === 'none';
  const ctx = ctxNames(x);
  const line = x.secured ? `Secured${ctx.length ? ' · ' + esc(ctx.join(', ')) : ''}` : x.backing.length ? `<b>${progressWord(x)}</b>${ctx.length ? ' · ' + esc(ctx.join(', ')) : ''}. ${esc(x.missing)}` : x.links.length ? (x.notyet ? 'Claimed. Your teacher said not yet: read their advice.' : 'Claimed. Waiting for a teacher to check it.') : '';
  const sr = {secured:'secured', started:'started', linked:x.notyet ? 'claimed, not yet' : 'claimed, waiting for a teacher', none:'not started'}[x.state];
  const ev = x.links.map(k => `<div class="ev ${k.backed ? 'ok' : ''}"><div class="row" style="justify-content:space-between;gap:6px"><a href="#/entry/${k.e.id}"><span class="badge b-${k.e.kind}" style="margin-right:6px">${FRAMEWORKS[k.e.kind].name}</span>${esc(entryTitle(k.e))}, ${fmtDay(k.e.created)}</a><span class="str ${k.backed ? 'strong' : 'none'}">${k.backed ? 'Backed' : 'Not backed yet'}</span></div>${k.l.quote ? `<q>${esc(k.l.quote)}</q>` : ''}${k.backed ? '' : `<small class="muted">${esc((compOf(s.comp) || {}).probe || '')}</small>`}<button class="linkbtn" data-unlink="${k.e.id}|${esc(s.id)}">Unlink</button></div>`).join('');
  const sug = x.suggested.slice(0, 2).map(e => { const m = ((e.e21cc && e.e21cc.statements) || []).find(y => y.sid === s.id); return `<div class="sugg"><span class="kick">The coach suggests</span><a href="#/entry/${e.id}"><span class="badge b-${e.kind}" style="margin-right:6px">${FRAMEWORKS[e.kind].name}</span>${esc(entryTitle(e))}, ${fmtDay(e.created)}</a>${m && m.quote ? `<q>${esc(m.quote)}</q>` : ''}<button class="btn small sec" data-linkit="${e.id}|${esc(s.id)}">${icon('link')} Link it</button></div>`; }).join('');
  return `<li class="st s-${x.state}${stretch ? ' stretch' : ''}"><span class="mk" aria-hidden="true">${MARK[x.state] ? icon(MARK[x.state]) : stretch ? icon('star') : ''}</span><div class="grow">
    <p class="st-text">${esc(s.text)}<span class="sr"> (${sr})</span></p>
    ${line ? `<small class="stl">${line}</small>` : ''}
    <details class="stx"><summary>${x.links.length ? plural(x.links.length, 'linked entry', 'linked entries') : x.suggested.length ? 'The coach suggests an entry' : 'Link an entry'}</summary>
      ${ev}${sug}<button class="btn small sec" data-linkone="${esc(s.id)}">${icon('link')} ${x.links.length ? 'Link another entry' : 'Link an entry'}</button></details>
  </div></li>`;
}
function mvvLine(m){ const k = []; if ((m.m || []).length) k.push('Mission: ' + m.m.join(', ')); if ((m.vi || []).length) k.push('Vision: ' + m.vi.join(', ')); if ((m.va || []).length) k.push('DREAM: ' + m.va.join(', ')); return k.join(' · '); }
function strandHtml(r){
  const st = r.strand; const own = myBand() === 'upper' ? 'upper' : 'lower'; const other = own === 'upper' ? 'lower' : 'upper';
  const block = b => r[b].length ? `<p class="bandlbl">${b === own ? `${esc(bandLabel(b))} · your band` : `${b === 'upper' ? icon('star') : ''}${esc(bandLabel(b))} · ${b === 'upper' ? 'stretch' : 'earlier ground'}`}</p><ul class="ladder">${r[b].map(stmtRow).join('')}</ul>` : '';
  const mvv = mvvLine(st.mvv);
  return `<section class="card strand"><p class="kicker">Strand ${st.n}</p><h2>${esc(st.name)}</h2>${mvv ? `<p class="mvv">${esc(mvv)}</p>` : ''}
    ${block(own)}${block(other)}
    ${st.milestone && (st.milestone.lower || st.milestone.upper) ? `<details class="ms"><summary>MOE milestones for this strand</summary>${st.milestone.lower ? `<p>${esc(st.milestone.lower)}</p>` : ''}${st.milestone.upper ? `<p>${esc(st.milestone.upper)}</p>` : ''}</details>` : ''}</section>`;
}
function wireStmtButtons(compId){
  $$('[data-linkone]').forEach(b => b.onclick = () => linkDialog(b.dataset.linkone, compId));
  $$('[data-linkit]').forEach(b => b.onclick = () => { const [eid, sid] = b.dataset.linkit.split('|'); const e = me.entries.find(x => x.id === eid); const m = ((e.e21cc && e.e21cc.statements) || []).find(x => x.sid === sid); addLink(e, sid, m ? m.quote : ''); });
  $$('[data-unlink]').forEach(b => b.onclick = () => { const [eid, sid] = b.dataset.unlink.split('|'); const e = me.entries.find(x => x.id === eid); if (e){ e.links = e.links.filter(l => l.sid !== sid); saveDb(); toast('Unlinked.'); route(); } });
}
function bestQuote(e, id){ return ((e.e21cc && e.e21cc.evidence) || []).filter(v => v.id === id && v.quote && !v.unverified).sort((a, b) => ({strong:3, clear:2, glimpse:1}[b.strength] - {strong:3, clear:2, glimpse:1}[a.strength]))[0] || null; }
function renderCompetency(id){
  const c = compOf(id); if (!c){ location.hash = '#/c'; return; }
  const d = basketOf(c.d); const st = compStats()[id]; const L = st.L;
  const shows = me.entries.filter(e => e.kind !== 'across' && compLevelOf(e, id)).sort((a, b) => compLevelOf(b, id) - compLevelOf(a, id) || b.created - a.created);
  const tk = termKey(Date.now()); const across = me.entries.find(e => e.kind === 'across' && e.basket === c.d && e.term === tk);
  const head = `<section class="hero comp-hero" style="--d:${DOMAIN_COLOUR[c.d]}">
      <p class="kicker"><a href="#/c">Competencies</a> · ${esc(d.short)}</p>
      <h1>${esc(c.label)}</h1>
      ${L.none ? `<p class="lvline"><span class="pill lv none">Evidence only</span> <span class="tiny">${esc(fromLine(st))}</span></p>`
        : `<p class="lvline"><span class="pill lv">${esc(levelWord(st))}</span> <span class="tiny">${L.secured} of ${L.total} statements secured</span></p>${meter(st.idx, `${c.label}: ${levelWord(st)}`)}${L.next ? `<p class="nextlv">${esc(L.next)}</p>` : ''}${L.confirmed ? `<p class="tiny">${esc(levelWords()[2])} confirmed by ${esc(L.confirmed.by)} on ${fmtDate(L.confirmed.at)}.</p>` : ''}`}
    </section>`;
  const evidLi = evidLiFor(id);
  const ladders = L.none ? `<section class="card flat"><h2>No statements yet</h2><p class="muted" style="margin:0">The school is still writing its I can statements for the social and emotional competencies. Until then, ${esc(c.label.toLowerCase())} shows as evidence from your entries, with no level.</p></section>` : L.strands.map(strandHtml).join('');
  frame(leaves(`${head}${ladders}<!--leaf-->
    <section class="card"><h2>Where it shows in your log</h2>${shows.length ? `<p class="tiny" style="margin:0 0 8px">${fromLine(st)[0].toUpperCase() + fromLine(st).slice(1)}. GROW and ACT entries both count.</p>` : ''}
      ${shows.length ? `<ul class="evid">${shows.slice(0, 3).map(evidLi).join('')}</ul>${shows.length > 3 ? `<details class="more"><summary>All ${shows.length} entries</summary><ul class="evid">${shows.slice(3).map(evidLi).join('')}</ul></details>` : ''}` : `<p class="muted">Not in your log yet. ${esc(c.probe)}</p>`}
    </section>
    ${shownSoFar(id)}
    <section class="card"><h2>What it means</h2><p class="plain">${esc(c.plain)}</p>${c.moe ? more(`MOE: “${esc(c.moe)}”`) : ''}</section>
    <section class="card flat"><h2>Go deeper</h2><p class="ask">${esc(c.probe)}</p>
      <p class="tiny" style="margin-top:10px">Once a term, look across ${esc(d.short.toLowerCase())}: ${across ? `<a href="#/entry/${across.id}">read this term’s look across</a>` : `<a href="#/across/${c.d}">look across ${termLabel(tk)}</a>`}.</p></section>
  `, 'minmax(0,3fr) minmax(0,2fr)'), 'comp', {wide:true, key:'comp:' + id});
  wireStmtButtons(id);
}
/* One entry where a competency shows: its kind, title, day, strength and best quote. */
function evidLiFor(id){ return e => { const q = bestQuote(e, id); const lv = compLevelOf(e, id); return `<li><span class="badge b-${e.kind}">${FRAMEWORKS[e.kind].name}</span> <a href="#/entry/${e.id}"><b>${esc(entryTitle(e))}</b></a> <span class="tiny">${fmtDay(e.created)}</span> <span class="str ${lv === 3 ? 'strong' : lv === 2 ? 'clear' : 'none'}">${lv === 3 ? 'Strong' : lv === 2 ? 'Clear' : 'Glimpse or claim'}</span>${q ? `<q>${esc(q.quote)}</q>` : ''}</li>`; }; }
/* Knowledge, skills, values and dispositions shown clearly so far, in plain words. */
function shownSoFar(comp){
  const n = {}; for (const e of me.entries) for (const k of ((e.e21cc && e.e21cc.ksvd) || [])) if (k.strength !== 'glimpse' && (k.comp === comp || ((ksvdById(coreSet(), k.id) || {}).comp === comp))) n[k.id] = (n[k.id] || 0) + 1;
  const rows = Object.entries(n).sort((a, b) => b[1] - a[1]).map(([id, c]) => ({it:ksvdById(STMT_SET, id) || ksvdById(coreSet(), id), c})).filter(r => r.it);
  return `<section class="card"><h2>What you have shown so far</h2>${rows.length ? `<ul class="kslist">${rows.map(r => `<li><details class="kitem"><summary><span class="ktag t-${r.it.type}">${KSVD_NAME[r.it.type]}</span> <b>${esc(r.it.label)}</b> <small>in ${plural(r.c, 'entry', 'entries')}</small></summary><span class="kplain">${esc(r.it.plain)}</span></details></li>`).join('')}</ul>` : `<p class="muted" style="margin:0">Nothing yet. It fills in as your entries show it clearly.</p>`}</section>`;
}
/* The competencies an entry claims follow the statements it is linked to, so the coach checks them. */
function claimsFromLinks(links, old){
  const byComp = new Map(); for (const l of links){ const s = statementById(l.sid); if (s && !byComp.has(s.comp)) byComp.set(s.comp, l.quote || ''); }
  const prev = new Map((old || []).map(t => [t.id, t]));
  return [...byComp].map(([id, q]) => prev.get(id) || {id, level:2, where:q.slice(0, 160)});
}
function addLink(e, sid, quote){
  if (!e) return; const s = statementById(sid);
  e.links = (e.links || []).filter(l => l.sid !== sid); e.links.push({sid, quote:String(quote || '').slice(0, 400), at:Date.now()});
  if (s && !(e.competencies || []).some(t => t.id === s.comp)) e.competencies = (e.competencies || []).concat([{id:s.comp, level:2, where:String(quote || '').slice(0, 160)}]);
  saveDb(); closeDialog();
  const x = s ? securedOf(me.entries, s) : null;
  toast(!s ? 'Linked.' : x.secured ? 'Linked. That statement is now secured.' : 'Claimed. Share the entry with your teacher, who checks each claim.', 4200);
  route();
}
/* Link an entry: pick an entry, then the sentence of yours that shows the statement. */
function linkDialog(sid, compId){
  const s = statementById(sid); if (!s) return; compId = compId || s.comp;
  const showing = me.entries.filter(e => e.kind !== 'across' && compLevelOf(e, compId)).sort((a, b) => b.created - a.created);
  const others = me.entries.filter(e => e.kind !== 'across' && !showing.includes(e)).sort((a, b) => b.created - a.created).slice(0, 20);
  const btn = e => `<button class="entry" data-e="${e.id}">${medal(e.kind)}<span class="grow"><b>${esc(entryTitle(e))}</b><small>${fmtDay(e.created)}${(e.links || []).some(l => l.sid === sid) ? ' · already linked' : ''}</small></span></button>`;
  dialog(`<h2>Link an entry</h2><p class="st-quote">${esc(s.text)}</p>
    ${showing.length ? `<span class="kick">Entries that show ${esc(compOf(compId).label.toLowerCase())}</span>${showing.map(btn).join('')}` : ''}
    ${others.length ? `<span class="kick" style="margin-top:10px">Other entries</span>${others.map(btn).join('')}` : ''}
    ${!showing.length && !others.length ? '<p class="muted">Write a GROW or ACT entry first, then link it here.</p>' : ''}
    <div class="row" style="margin-top:12px"><button class="btn sec" id="dClose">Cancel</button></div>`);
  $('#dClose').onclick = closeDialog;
  $$('#dlgBody [data-e], #inlineDlg [data-e]').forEach(b => b.onclick = () => {
    const e = me.entries.find(x => x.id === b.dataset.e); const sents = sentencesOf(entryAnswersText(e));
    const sug = ((e.e21cc && e.e21cc.statements) || []).find(x => x.sid === sid) || bestQuote(e, compId);
    const pre = sug ? sents.findIndex(t => normText(t).includes(normText(sug.quote)) || normText(sug.quote).includes(normText(t))) : -1;
    dialog(`<h2>Which words show it?</h2><p class="st-quote">${esc(s.text)}</p><p class="tiny">Pick the sentence from “${esc(entryTitle(e))}” that shows this.</p>
      <div class="stack" id="sentList">${sents.map((t, i) => `<label class="pick-row"><input type="radio" name="sent" value="${i}" ${i === (pre >= 0 ? pre : 0) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('') || '<p class="muted">This entry has no words yet.</p>'}</div>
      <div class="row" style="margin-top:12px"><button class="btn" id="dLink" ${sents.length ? '' : 'disabled'}>${icon('link')} Link</button><button class="btn sec" id="dBack">Back</button></div>`);
    $('#dBack').onclick = () => linkDialog(sid, compId);
    $('#dLink').onclick = () => { const r = $$('#sentList input').find(x => x.checked); addLink(e, sid, r ? sents[+r.value] : ''); };
  });
}
/* From an entry's feedback: the coach saw a competency; which of its statements do these words show? */
function claimDialog(e, compId){
  const c = compOf(compId); const ev = bestQuote(e, compId);
  const list = myStatements().concat(otherStatements()).filter(s => s.comp === compId);
  if (!list.length){ toast('This competency has no statements yet.'); return; }
  dialog(`<h2>Which statement does it show?</h2><p class="tiny">${esc(c.label)}${ev && ev.quote ? `. Your words: “${esc(ev.quote)}”` : ''}</p>
    <div class="stack" id="stList">${list.map((s, i) => `<label class="pick-row"><input type="radio" name="st" value="${i}" ${i === 0 ? 'checked' : ''}><span><b>${esc(s.text)}</b><small>${stmtMeta(s, false)}${(e.links || []).some(l => l.sid === s.id) ? ' · already linked' : ''}</small></span></label>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="dLink">${icon('link')} Link</button><button class="btn sec" id="dClose">Cancel</button></div>`);
  $('#dClose').onclick = closeDialog;
  $('#dLink').onclick = () => { const r = $$('#stList input').find(x => x.checked); const sents = sentencesOf(entryAnswersText(e)); const q = ev && ev.quote ? (sents.find(t => normText(t).includes(normText(ev.quote))) || ev.quote) : ''; addLink(e, list[+r.value].id, q); };
}

/* ---------- composer: GROW, ACT, and the termly look across ---------- */
function draftKey(kind, basket){ return kind === 'across' ? 'across:' + basket : kind; }
function draftHasWork(d){ return !!d && (Object.values(d.answers || {}).some(v => String(v || '').trim()) || !!(d.context && d.context.name) || !!d.subject || !!String(d.topic || '').trim()); }
function freshDraft(kind, key, basket){ return {kind, key, step:0, context:{type:'subject', name:''}, topic:'', groupCode:'', feedbackFrom:'teacher', feedbackText:'', answers:{}, competencies:[], claims:[], target:'', parts:kind === 'grow' ? GROW_PARTS.slice() : null, basket:basket || null, term:termKey(Date.now()), started:Date.now()}; }
function noteRef(ref){ const [eid, nid] = String(ref || '').split('.'); const e = me.entries.find(x => x.id === eid); const n = e && (e.notes || []).find(x => x.id === nid); return e && n ? {e, n} : null; }
function applyNote(ref){
  const r = noteRef(ref); if (!r) return; const {e, n} = r;
  draft.context = Object.assign({}, e.context || {type:'subject', name:e.subject || ''}); draft.topic = e.topic || ''; draft.groupCode = e.groupCode || '';
  draft.feedbackFrom = 'teacher'; draft.feedbackText = `${n.by || 'My teacher'}: ${n.text}`; draft.fromNote = {eid:e.id, nid:n.id}; draft.step = 0;
  if (!n.seen){ n.seen = true; saveDb(); }
}
function applyOccasion(id){
  const o = (db.occasions || {})[id]; if (!o) return;
  if (o.ctx.name) draft.context = {type:o.ctx.type, name:o.ctx.name}; if (o.topic) draft.topic = o.topic;
  if (draft.kind === 'grow' && o.parts) draft.parts = partsOf({kind:'grow', parts:o.parts});
  draft.occasion = {id:o.id, title:o.title}; draft.ocSids = o.sids.slice(); draft.step = 0; matchGroup();
  // the teacher who asks is offered first when the entry is shared; the student still presses Send
  const em = o.teacher.email;
  if (em && !adults().some(a => String(a.email || '').toLowerCase() === em)){ const aid = 'o:' + em; me.shares.adults[aid] = {id:aid, name:o.teacher.name || 'Your teacher', email:em, role:'Teacher'}; const sec = me.shares.sections[draft.kind] = me.shares.sections[draft.kind] || []; if (!sec.includes(aid)) sec.push(aid); saveDb(); }
}
function applyPrefill(pre){ const i = pre.indexOf(':'); draft.context = {type:pre.slice(0, i) || 'subject', name:pre.slice(i + 1)}; draft.step = 0; matchGroup(); }
function openComposer(kind, editId, basket){
  if (kind === 'across' && !basketOf(basket)){ location.hash = '#/'; return; }
  const key = draftKey(kind, basket);
  if (!draft || draft.key !== key || (editId && draft.editId !== editId) || (!editId && draft.editId)){
    let base = me.drafts[key] ? JSON.parse(JSON.stringify(me.drafts[key])) : null;
    // a Learning Log draft carries a subject, not a context; it comes back only if the student chooses to continue it
    if (base && !base.context && base.subject) base.context = {type:inferContextType(base.subject), name:base.subject};
    let ask = false;
    if (editId){
      const e = me.entries.find(x => x.id === editId);
      if (e){ base = JSON.parse(JSON.stringify(e)); base.coachAi = e.coach && e.coach.ai ? JSON.parse(JSON.stringify(e.coach.ai)) : null;
        // reads made before v2 carry no hash: they were made on these words
        if (base.coachAi && !base.coachAi.inputHash) base.coachAi.inputHash = inputHash(e, myStatements());
        // the statements it is linked to become the claim
        base.claims = (e.links || []).filter(l => statementById(l.sid)).map(l => ({sid:l.sid, quote:l.quote || ''})); }
    } else if (base && kind !== 'across' && draftHasWork(base)) ask = !hashParts().q.has('go');
    else if (base && kind !== 'across') base = null;
    draft = Object.assign(freshDraft(kind, key, basket), base || {});
    draft.key = key; draft.editId = editId || null; draft.step = draft.step || 0; draft._ask = ask;
    if (!draft.context) draft.context = {type:inferContextType(draft.subject), name:draft.subject || ''};
    if (!Array.isArray(draft.claims)) draft.claims = [];
    draft.parts = kind === 'grow' ? partsOf({kind:'grow', parts:draft.parts}) : null;
    // nothing is assumed: the subject or experience comes from the student, or from the bookmark they started at
    draft._pre = kind !== 'across' && !editId ? hashParts().q.get('x') || '' : '';
    if (draft._pre && !ask) applyPrefill(draft._pre);
    // 5.1: started from a goal, the entry names it; started from a result, it is about that result
    const gq = kind !== 'across' && !editId ? hashParts().q.get('g') || '' : ''; draft._goal = gq && goalById(gq) ? gq : '';
    if (draft._goal && !ask){ draft.goal = draft._goal; const gg = goalById(gq); if (hashParts().q.get('r') && gg.got && !draft.topic) draft.topic = `My result: ${gradeLabel(gg.level, gg.got)}`; }
    // 6.0: started from a teacher's note, an ACT is about that entry's experience, with the note as its feedback
    draft._note = kind === 'act' && !editId ? hashParts().q.get('n') || '' : '';
    if (draft._note && !ask) applyNote(draft._note);
    draft._oc = kind !== 'across' && !editId ? hashParts().q.get('oc') || '' : '';
    if (draft._oc && !ask) applyOccasion(draft._oc);
    if (kind === 'across') draft.lookedAt = acrossEvidence(basket, draft.term).map(x => ({eid:x.e.id, quote:x.q.quote})).slice(0, 8);
  }
  renderComposer();
}
let composerFrom = '';
function closeComposer(){
  const was = document.body.classList.contains('composing'); $('#sheet').innerHTML = ''; document.body.classList.remove('composing');
  // focus goes back to what opened the entry, or to the page
  if (was) setTimeout(() => { const t = composerFrom && [...document.querySelectorAll(`a[href="${composerFrom}"]`)].find(a => a.offsetParent); const m = t || $('#main'); if (m) m.focus({preventScroll:true}); }, 80);
}
function saveDraft(){
  if (!draft || draft._ask) return; const d = Object.assign({}, draft); delete d.editId; delete d.coachAi; delete d._ask; delete d._pre; delete d._goal; delete d._note; delete d._oc; delete d._pickQ; delete d._claimNudged; delete d._lack; d.saved = Date.now();
  if (!draft.editId){ me.drafts[draft.key] = d; const p = $('#sheet .prog'); if (p && !$('.saved', p)) p.insertAdjacentHTML('beforeend', `<span class="saved">${icon('check')} Draft saved</span>`); }
  saveDb();
}
function stepsOf(){ const fw = FRAMEWORKS[draft.kind]; return draft.kind === 'across' ? ['evidence', ...fw.steps.map((_, i) => 'letter' + i), 'readback'] : ['context', ...fw.steps.map((st, i) => draft.kind !== 'grow' || (draft.parts || GROW_PARTS).includes(st.k) ? 'letter' + i : null).filter(Boolean), 'claim', 'readback']; }
/* An unfinished entry waits; the student decides whether to pick it up. */
function resumeCard(fw){
  const qs = fw.steps.flatMap(s => s.qs); const done = qs.filter(q => String(draft.answers[q.id] || '').trim()).length;
  const what = [draft.context.name, draft.topic].filter(Boolean).join(' · ') || 'No subject or experience chosen yet';
  const when = draft.saved;
  return `<div class="resume">${stepHead(null, fw.name + ' journal', `You have an unfinished ${fw.name} entry`)}
    <p style="margin:0 0 4px"><b>${esc(what)}</b></p>
    <p class="tiny">${when ? 'Last saved ' + fmtDay(when) + ' · ' : ''}${done} of ${qs.length} questions answered</p>
    <p class="muted">Do you want to continue it, or start a new one? Starting a new one deletes the unfinished entry.</p>
    <div class="row"><button class="btn" id="rContinue">${icon('edit')} Continue it</button><button class="btn sec" id="rNew">${icon('plus')} Start a new one</button></div></div>`;
}
function renderComposer(){
  const wasOpen = document.body.classList.contains('composing');
  if (!wasOpen){ const a = document.activeElement; composerFrom = a && a.getAttribute && a.getAttribute('href') || ''; }
  const fw = FRAMEWORKS[draft.kind]; const steps = stepsOf(); const n = steps.length; const i = Math.min(draft.step, n - 1); const kind = steps[i];
  const ask = draft._ask; const counter = fw.tagline;
  let body = '';
  if (ask) body = resumeCard(fw);
  else if (kind === 'context') body = stepHead(null, counter, 'What is this entry about?') + contextStep(fw);
  else if (kind === 'evidence'){ const b = basketOf(draft.basket); body = stepHead({colour:'yellow', letter:'L'}, `${termLabel(draft.term)} · ${esc(b.short)}`, 'Read your <em>evidence</em>') + evidenceStep(); }
  else if (kind.startsWith('letter')){ const s = fw.steps[+kind.slice(6)]; body = stepHead(s, draft.kind === 'across' ? `Look across · ${esc(basketOf(draft.basket).short)}` : counter, s.title) + letterStep(s); }
  else if (kind === 'claim') body = stepHead(null, counter, 'Which <em>I can</em> statements does this entry show?') + claimStep();
  else body = stepHead(null, counter, 'Read it back') + readbackStep();
  const last = i === n - 1;
  const title = draft.kind === 'across' ? `Look across · ${basketOf(draft.basket).short}` : draft.editId ? `Editing ${fw.name} entry` : draft.context.name && !ask ? `${fw.name} · ${draft.context.name}` : `New ${fw.name} entry`;
  const saved = !draft.editId && !ask && me.drafts[draft.key];
  $('#sheet').innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="inner">
    <div class="bar"><button class="homebtn" id="cHome" type="button">${icon('home')}<span>Home</span></button><b>${esc(title)}</b><button class="roundbtn" id="cClose" type="button" aria-label="Close">${icon('close')}</button></div>
    <div class="cbody${ask ? ' solo' : ''}">
      <div class="cmain">
        ${ask ? '<div style="height:8px"></div>' : `<div class="prog"><span>Step ${i + 1} of ${n}</span><div class="track" aria-hidden="true"><i style="width:${Math.round((i + 1) / n * 100)}%"></i></div>${saved ? `<span class="saved">${icon('check')} Draft saved</span>` : ''}</div>`}
        <div class="card fade" id="main" tabindex="-1">${body}</div>
        ${ask ? '' : `<div class="dock"><div class="dinner">
          ${i > 0 ? `<button class="btn ghost" id="cBack" type="button">${icon('back')} Back</button>` : ''}
          ${last ? `<button class="btn acc go" id="cSave" type="button">${icon('check')} ${draft.editId ? 'Save changes' : 'Log it'}</button>` : `<button class="btn go" id="cNext" type="button">Next ${icon('arrow')}</button>`}
        </div></div>`}
      </div>
      ${ask ? '' : guideHtml(fw, steps, i)}
    </div>
  </div></div>`;
  const leave = to => { if (!draft._ask){ collect(); saveDraft(); } const kept = !draft._ask && !draft.editId && draftHasWork(draft); draft = null; location.hash = to; if (kept) toast('Draft saved. It will be waiting when you start a new entry.'); };
  $('#cHome').onclick = () => leave('#/');
  $('#cClose').onclick = () => leave(draftReturn());
  const rc = $('#rContinue'); if (rc) rc.onclick = () => { draft._ask = false; renderComposer(); };
  const rn = $('#rNew'); if (rn) rn.onclick = () => { delete me.drafts[draft.key]; markGone('d:' + draft.key); saveDb(); const pre = draft._pre, gl = draft._goal, nt = draft._note, oc = draft._oc; draft = Object.assign(freshDraft(draft.kind, draft.key, draft.basket), {editId:null, _pre:pre, _goal:gl, _note:nt, _oc:oc}); if (pre) applyPrefill(pre); if (gl) draft.goal = gl; if (nt) applyNote(nt); if (oc) applyOccasion(oc); renderComposer(); };
  const bk = $('#cBack'); if (bk) bk.onclick = () => { collect(); draft.step = Math.max(0, i - 1); saveDraft(); renderComposer(); };
  // leaving step 1 needs a subject or experience; a new one joins the student's list
  const leaveContext = () => {
    if (!draft.context.name){ toast('First choose a subject or an experience.'); const f = $('.xchips .chip') || $('.tile') || $('[name=ctxName]'); if (f) f.focus(); return false; }
    const undo = rememberExperience(draft.context);
    if (undo){ const nm = draft.context.name; toast(`${nm} is now in your ${draft.context.type === 'subject' ? 'subjects' : draft.context.type === 'cca' ? 'CCA list' : 'experiences'}.`, 5000, {label:'Undo', fn:undo, done:`${nm} removed from your list.`}); }
    return true;
  };
  const nx = $('#cNext'); if (nx) nx.onclick = () => { collect(); if (kind === 'context' && !leaveContext()) return;
    // 6.0: every entry should carry a claim for a teacher to check; the first Next without one asks once
    if (kind === 'claim' && !(draft.claims || []).length && !draft._claimNudged){ draft._claimNudged = true; renderComposer(); const nn = $('#claimNudge'); if (nn) nn.focus(); return; } draft.step = i + 1; saveDraft(); renderComposer(); };
  $$('[data-jump]', $('#sheet')).forEach(b => b.onclick = () => { collect(); const k = +b.dataset.jump; if (k === i) return; if (kind === 'context' && !leaveContext()) return; draft.step = k; saveDraft(); renderComposer(); });
  const sv = $('#cSave'); if (sv) sv.onclick = saveEntry;
  $$('textarea.in, input.in', $('#sheet')).forEach(t => t.addEventListener('focus', () => { setTimeout(() => { try{ t.scrollIntoView({block:'center', behavior:'smooth'}); }catch{} }, 250); }));
  $$('textarea.in', $('#sheet')).forEach(t => { autosize(t); t.addEventListener('input', () => { autosize(t); debounceSave(); }); });
  $$('input.in', $('#sheet')).forEach(t => t.addEventListener('input', () => { t.dataset.typed = '1'; debounceSave(); }));
  wireStep();
  document.body.classList.add('composing'); document.body.classList.remove('wide');
  scrollTop();
  const first = $('.sheet textarea'); const stepMoved = renderComposer.at !== draft.key + ':' + i; renderComposer.at = draft.key + ':' + i;
  if (first && kind.startsWith('letter') && window.innerWidth > 760 && stepMoved) first.focus();
  // a keyboard or screen reader user lands in the entry, and on each new step's heading
  else if (!wasOpen || stepMoved){ const h = $('.sheet h1'); if (h){ h.setAttribute('tabindex', '-1'); h.focus({preventScroll:true}); } }

}
/* On a laptop the editor has a guide beside it: the ring, every step, what the entry is about, and a tip. */
function stepLabel(fw, st){
  if (st === 'context') return 'What it is about'; if (st === 'evidence') return 'Your evidence'; if (st === 'claim') return 'Your statements'; if (st === 'readback') return 'Read it back';
  const s = fw.steps[+st.slice(6)]; return `${s.letter} · ${s.title.replace(/<[^>]+>/g, '')}`;
}
function stepFilled(fw, st){
  if (st === 'context') return !!draft.context.name; if (st === 'claim') return (draft.claims || []).length > 0;
  if (st.startsWith('letter')) return fw.steps[+st.slice(6)].qs.every(q => String(draft.answers[q.id] || '').trim());
  return false;
}
function guideTip(fw, st){
  if (st === 'context') return ['Pick the learning experience this entry is about. If it is not listed, choose a type and type its name.'];
  if (st === 'evidence') return ['Read what you wrote this term. Look for things that happened more than once.'];
  if (st === 'claim') return ['Only choose a statement if you can point to a sentence in your answers that shows it.', 'Your teacher checks each claim. A statement is secured when a teacher has affirmed it in two entries, from two different subjects or CCAs, at least two weeks apart.'];
  if (st === 'readback') return ['Read your answers once more. Change anything vague before you log it.'];
  return ['Each question has an (i) beside it: point at it or tap it to see what the question asks, what a strong answer has, and examples.', 'Press I’m stuck under a box for help with your own answer.'];
}
function guideHtml(fw, steps, i){
  const cur = steps[i]; const letter = cur.startsWith('letter') ? fw.steps[+cur.slice(6)].k : null;
  const locked = draft.kind !== 'across' && !draft.context.name; const g = myGroups().find(x => x.code === draft.groupCode);
  return `<aside class="guide" aria-label="Your progress">
    ${ringSvg(draft.kind, letter)}
    <ol class="gsteps">${steps.map((st, k) => { const done = stepFilled(fw, st); const on = k === i; return `<li><button type="button" data-jump="${k}" class="${on ? 'on' : ''}${done ? ' done' : ''}"${locked && k > 0 ? ' disabled' : ''}${on ? ' aria-current="step"' : ''}><span class="gmark" aria-hidden="true">${done && !on ? icon('check') : k + 1}</span><span>${esc(stepLabel(fw, st))}</span>${done ? '<span class="sr"> (done)</span>' : ''}</button></li>`; }).join('')}</ol>
    ${draft.kind !== 'across' ? `<div class="gabout"><span class="kick">About this entry</span><p>${draft.context.name ? esc([draft.context.name, draft.topic].filter(Boolean).join(' · ')) : 'Not chosen yet'}</p>${g ? `<p class="tiny">Teacher’s group: ${esc(g.cfg ? groupName(g.cfg) : g.code)}</p>` : ''}</div>` : ''}
    <div class="gtip"><span class="kick">If you are stuck</span>${guideTip(fw, cur).map(t => `<p>${esc(t)}</p>`).join('')}</div>
  </aside>`;
}
function draftReturn(){ return !draft ? '#/' : draft.kind === 'across' ? '#/' : '#/journal/' + draft.kind; }
/* If a teacher's group teaches the chosen subject or CCA, link it; never pick a subject from the group. */
function matchGroup(){ if (!draft || draft.groupCode) return; const n = (draft.context.name || '').toLowerCase(); const g = myGroups().find(x => x.cfg && [x.cfg.subject, ...(x.cfg.subjects || [])].some(s => s && sameSubject(s, n))); if (g) draft.groupCode = g.code; }
let saveT = null; function debounceSave(){ clearTimeout(saveT); saveT = setTimeout(() => { if (!draft) return; collect(); saveDraft(); }, 400); }
function autosize(t){ t.style.height = 'auto'; t.style.height = Math.max(96, t.scrollHeight + 4) + 'px'; }
function stepHead(s, kicker, title){
  const m = s ? `<span class="medal ${s.colour}" aria-hidden="true">${s.letter}</span>` : `<span class="medal navy" aria-hidden="true">${icon('spark')}</span>`;
  return `<div class="stephead">${m}<div><div class="kicker">${kicker}</div><h1>${title}</h1></div></div>`;
}
function collect(){
  const sh = $('#sheet'); if (!sh || !draft || draft._ask) return;
  $$('[data-a]', sh).forEach(el => { draft.answers[el.dataset.a] = el.value; });
  const nm = $('[name=ctxName]', sh);
  if (nm){ const v = nm.value.trim(); if (v) draft.context = {type:draft._pick || draft.context.type || 'subject', name:v}; else if (nm.dataset.typed === '1') draft.context = {type:draft._pick || 'subject', name:''}; matchGroup(); }
  const top = $('[name=topic]', sh); if (top) draft.topic = top.value.trim();
  const g = $('[name=groupCode]', sh); if (g) draft.groupCode = g.value;
  const ft = $('[name=feedbackText]', sh); if (ft) draft.feedbackText = ft.value.trim();
  const tg = $('[name=target]', sh); if (tg) draft.target = tg.value;
  const gl = $('[name=goalLink]', sh); if (gl) draft.goal = gl.value;
}
/* A new subject or experience the student picks joins their list, so it is there next time. */
function rememberExperience(ctx){
  if (!ctx || !ctx.name || ctx.type === 'across' || myExperiences().some(x => x.name.toLowerCase() === ctx.name.toLowerCase())) return null;
  const x = me.experiences;
  if (ctx.type === 'subject') x.subjects.push(ctx.name);
  else if (ctx.type === 'cca') x.cca = [x.cca, ctx.name].filter(Boolean).join(', ');
  else x.others.push({type:ctx.type, name:ctx.name});
  saveDb();
  return () => {
    if (ctx.type === 'subject') x.subjects = x.subjects.filter(s => s !== ctx.name);
    else if (ctx.type === 'cca') x.cca = String(x.cca || '').split(/\s*,\s*/).filter(s => s && s !== ctx.name).join(', ');
    else x.others = x.others.filter(o => o.name !== ctx.name);
    saveDb();
  };
}
const PICK_TYPES = [['subject', 'Subject', 'book'], ['cca', 'CCA', 'users'], ['nexus', 'NEXUS@BTY', 'nexus'], ['camp', 'Camp or trip', 'tent'], ['competition', 'Competition', 'trophy'], ['service', 'Service', 'heart'], ['other', 'Something else', 'spark']];
function typeIcon(t){ return (PICK_TYPES.find(p => p[0] === t) || ['', '', 'spark'])[2]; }
function groupLine(){
  const gs = myGroups(); if (!gs.length) return '';
  const g = gs.find(x => x.code === draft.groupCode);
  return `<div class="grpline"><span>Teacher’s group: <b>${g ? esc(g.cfg ? groupName(g.cfg) : g.code) : 'none'}</b></span><button type="button" class="linkbtn" id="grpChange" aria-expanded="${!!draft._grpOpen}">Change</button></div>
    ${draft._grpOpen ? `<label class="f" style="margin-top:6px"><span>Teacher’s group</span><select class="in" name="groupCode"><option value="">None</option>${gs.map(x => `<option value="${esc(x.code)}" ${draft.groupCode === x.code ? 'selected' : ''}>${esc(x.cfg ? groupName(x.cfg) : x.code)}</option>`).join('')}</select><small>The coach uses this teacher’s voice. This teacher can see the entry if you share it.</small></label>` : ''}`;
}
function contextStep(fw){
  const cur = draft.context || {type:'subject', name:''}; const curL = (cur.name || '').toLowerCase();
  const exps = myExperiences(); const recent = [];
  for (const e of me.entries.slice().sort((a, b) => b.created - a.created)){ const nm = e.context && e.context.name; if (nm && e.kind !== 'across' && ![...exps, ...recent].some(x => x.name.toLowerCase() === nm.toLowerCase())) recent.push({type:e.context.type, name:nm}); }
  const usual = [...exps, ...recent.slice(0, 4)];
  const inUsual = usual.some(x => x.name.toLowerCase() === curL);
  const ptype = draft._pick !== undefined && draft._pick !== null ? draft._pick : (cur.name && !inUsual ? cur.type : '');
  const chip = (x, withIcon = true) => { const on = x.name.toLowerCase() === curL; return `<button type="button" class="chip ${on ? 'on' : ''}" data-exp="${esc(x.type)}|${esc(x.name)}" aria-pressed="${on}">${withIcon ? icon(typeIcon(x.type)) : ''}${esc(x.name)}${withIcon && x.type === 'cca' ? ' <em>CCA</em>' : ''}</button>`; };
  let panel = '';
  if (ptype === 'subject'){
    const offered = subjectsFor(me.level).map(x => x.name);
    const own = (me.experiences.subjects || []).filter(s => !offered.some(o => sameSubject(o, s)));
    const typed = cur.type === 'subject' && cur.name && ![...offered, ...own].some(x => x.toLowerCase() === curL);
    const groups = [...subjectGroups(me.level).map(g => ({head:g.group, names:g.subjects.map(x => x.name)})), ...(own.length ? [{head:'Your own', names:own}] : [])];
    panel = `${groups.map((g, i) => `<span class="mini" id="pkSubj${i}">${esc(g.head)}</span><div class="chips" role="group" aria-labelledby="pkSubj${i}">${g.names.map(x => chip({type:'subject', name:x}, false)).join('')}</div>`).join('')}
      <label class="f" style="margin:12px 0 0"><span>Another subject</span><input class="in" name="ctxName" value="${typed ? esc(cur.name) : ''}" placeholder="If yours is not listed" autocapitalize="words" autocomplete="off" maxlength="60"></label>`;
  } else if (ptype){
    const ct = contextTypeOf(ptype); const known = usual.filter(x => x.type === ptype);
    const isKnown = n => known.some(k => k.name.toLowerCase() === n.toLowerCase());
    // the school's own lists: its CCAs, the NEXUS@BTY modules for this level, the year's camps and service
    const school = ptype === 'cca' ? ccaList().map(g => ({head:g.group, names:g.names}))
      : ptype === 'nexus' ? nexusFor(me.level).map(t => ({head:`${t.id} ${t.name}`, names:t.modules.map(m => m.label)}))
      : [{head:'At Beatty this year', names:schoolExperiences(ptype, me.level)}];
    const offered = school.map(g => ({head:g.head, names:g.names.filter(n => !isKnown(n))})).filter(g => g.names.length);
    const typed = cur.type === ptype && cur.name && ![...known.map(k => k.name), ...school.flatMap(g => g.names)].some(n => n.toLowerCase() === curL);
    const label = ptype === 'cca' ? 'Your CCA' : ptype === 'other' ? 'Where did the learning happen?' : `Name of the ${ct.label.toLowerCase()}`;
    const any = known.length || offered.length;
    panel = `${known.length ? `<span class="mini" id="pkKnown">Yours so far</span><div class="chips" role="group" aria-labelledby="pkKnown">${known.map(x => chip(x, false)).join('')}</div>` : ''}
      ${offered.map((g, i) => `<span class="mini" id="pkSch${i}">${esc(g.head)}</span><div class="chips" role="group" aria-labelledby="pkSch${i}">${g.names.map(n => chip({type:ptype, name:n}, false)).join('')}</div>`).join('')}
      <label class="f" style="margin:${any ? '12px' : '0'} 0 0"><span>${any ? (ptype === 'cca' ? 'Another CCA' : 'Another one') : label}</span><input class="in" name="ctxName" value="${typed ? esc(cur.name) : ''}" placeholder="${esc(ct.ph)}" autocapitalize="words" autocomplete="off" maxlength="60"></label>`;
  }
  const willAdd = cur.name && !exps.some(x => x.name.toLowerCase() === curL);
  const where = cur.type === 'subject' ? 'subjects' : cur.type === 'cca' ? 'CCA list' : 'experiences';
  const ct = contextTypeOf(cur.type);
  return `
    <p class="muted">${fw.id === 'grow' ? 'Write this soon after the learning experience. Two or three sentences for each question is enough.' : 'Write this when you get feedback: a marked piece of work, a comment from your coach, or a note from a friend.'}</p>
    ${usual.length ? `<span class="mini" id="pkUsual">Your usual</span><div class="chips xchips" role="group" aria-labelledby="pkUsual">${usual.map(x => chip(x)).join('')}</div>` : ''}
    <span class="mini" id="pkType">${usual.length ? 'Or choose a type' : 'Choose a type'}</span>
    <div class="tiles" role="group" aria-labelledby="pkType">${PICK_TYPES.map(([id, l, ic]) => `<button type="button" class="tile ${ptype === id ? 'on' : ''}" data-ptype="${id}" aria-expanded="${ptype === id}">${icon(ic)}${esc(l).replace('@', '<wbr>@')}</button>`).join('')}</div>
    ${ptype ? `<div class="typepanel">${panel}${willAdd && cur.type === ptype ? `<p class="addhint">${icon('check')} ${esc(cur.name)} will be added to your ${where}.</p>` : ''}</div>` : willAdd ? `<p class="addhint">${icon('check')} ${esc(cur.name)} will be added to your ${where}.</p>` : ''}
    ${!usual.length ? `<p class="tiny" style="margin:10px 0 0">Tip: add your subjects and CCA in <a href="#/settings" id="toSettings">Settings</a>, and they will appear at the top.</p>` : ''}
    ${fw.id === 'grow' ? `<div class="f" style="margin-top:16px"><span class="flabel" id="partsLbl">Which parts of GROW?</span><div class="chips" role="group" aria-labelledby="partsLbl">${GROW.steps.map(st => { const on = (draft.parts || GROW_PARTS).includes(st.k); return `<button type="button" class="chip ${on ? 'on' : ''}" data-part="${st.k}" aria-pressed="${on}">${on ? icon('check') : ''}${st.letter} · ${st.title.replace(/<[^>]+>/g, '').split(' ')[0]}</button>`; }).join('')}</div><small>All four when a topic, a unit or a camp ends. For a shorter look back, choose two or more.</small></div>` : ''}
    <label class="f" style="margin-top:16px"><span>${fw.id === 'grow' ? ct.topic : 'What was the feedback on?'} <small style="display:inline">(optional)</small></span><input class="in" name="topic" value="${esc(draft.topic)}" placeholder="${esc(fw.id === 'grow' ? ct.topicPh : 'e.g. Chemistry practical write up')}" maxlength="80"></label>
    ${(() => { const live = goalsOf().filter(x => !x.done || x.id === draft.goal); return live.length ? `<label class="f" style="margin-top:12px"><span>For a goal <small style="display:inline">(optional)</small></span><select class="in" name="goalLink"><option value="">None</option>${live.map(x => `<option value="${esc(x.id)}" ${draft.goal === x.id ? 'selected' : ''}>${esc(goalTitle(x))}</option>`).join('')}</select></label>` : ''; })()}
    ${groupLine()}
    ${fw.id === 'act' ? `
    <div class="f" style="margin-top:12px"><span class="flabel" id="fbLbl">Who gave the feedback?</span>
      <div class="seg" id="fbFrom" role="group" aria-labelledby="fbLbl">${['teacher','coach','peer','myself'].map(x => `<button type="button" data-v="${x}" class="${draft.feedbackFrom === x ? 'on' : ''}" aria-pressed="${draft.feedbackFrom === x}">${x === 'peer' ? 'A friend' : x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div></div>
    <label class="f" style="margin-top:12px"><span>What did they say? <small style="display:inline">(optional)</small></span><textarea class="in" name="feedbackText" placeholder="Type what they said, in their words if you can. This helps with the Connect step.">${esc(draft.feedbackText)}</textarea></label>` : ''}
    ${fw.id === 'grow' ? `<div class="notice"><b>GROW has four parts:</b> Gift, Rise, Own, Watch. A learning experience is anything you learnt from: a lesson, a training, a camp day, an event. The more you write, the more useful the feedback.</div>` : `<div class="notice"><b>ACT has three parts:</b> Acknowledge the feedback, Connect it to your goals, then Test one change.</div>`}`;
}
/* This term's evidence for a basket, strongest quote per entry. */
function acrossEvidence(basket, term){ return me.entries.filter(e => e.kind !== 'across' && termKey(e.created) === term && basketsOf(e).includes(basket)).map(e => ({e, q:quoteFor(e, basket)})).filter(x => x.q).sort((a, b) => a.e.created - b.e.created); }
function evidenceStep(){
  const b = basketOf(draft.basket); const ev = acrossEvidence(draft.basket, draft.term);
  const sts = myStatements().filter(s => s.basket === draft.basket).map(s => statementStatus(me.entries, s));
  return `<p class="muted">${esc(b.label)}. Read what you wrote this term before you answer. Look for things that happened more than once.</p>
    ${ev.length ? `<ul class="evid">${ev.map(x => `<li><b>${esc(entryTitle(x.e))}</b> <span class="tiny">${fmtDay(x.e.created)}</span><q>${esc(x.q.quote)}</q><span class="str ${x.q.strength}">${STRENGTHS[x.q.strength].label}</span> <small>${esc(compOf(x.q.id).label)}</small></li>`).join('')}</ul>` : `<div class="notice">You have no entries for this area this term yet. You can still answer: what did you notice about yourself here?</div>`}
    ${sts.length ? `<h2 style="margin-top:14px">Your statements</h2><ul class="stmts mini">${sts.map(st => `<li class="st ${st.state}"><span class="mark" aria-hidden="true"></span><span>${esc(st.stmt.text)}</span></li>`).join('')}</ul>` : ''}`;
}
/* GROW's Watch and ACT's Test look ahead: the student may name a statement to aim for next time. */
function aimField(){
  const comps = COMPETENCIES.filter(c => strandsOf(STMT_SET, c.id).length);
  const cur = draft.target ? statementById(draft.target) : null;
  const comp = draft._aimComp != null ? draft._aimComp : cur ? cur.comp : '';
  const list = comp ? myStatements().concat(otherStatements()).filter(s => s.comp === comp) : [];
  const bands = [...new Set(list.map(s => s.band))];
  const opts = bands.map(b => `<optgroup label="${esc(bandLabel(b))}${b !== myBand() ? ` (${b === 'upper' ? 'stretch' : 'earlier ground'})` : ''}">${list.filter(s => s.band === b).map(s => `<option value="${esc(s.id)}" ${draft.target === s.id ? 'selected' : ''}>${esc(s.text)}</option>`).join('')}</optgroup>`).join('');
  return `<div class="f aim"><span class="flabel">Next time, aim for <small style="display:inline">(optional)</small></span>
    <div class="aimpick">
      <label class="f"><span class="mini">First, a competency</span><select class="in" name="aimComp"><option value="">Choose a competency</option>${DOMAINS.filter(d => comps.some(c => c.d === d.id)).map(d => `<optgroup label="${esc(d.short)}">${comps.filter(c => c.d === d.id).map(c => `<option value="${c.id}" ${comp === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label class="f"><span class="mini">Then, one of its statements</span><select class="in" name="target"${comp ? '' : ' disabled'}><option value="">${comp ? 'No statement chosen' : 'Choose a competency first'}</option>${opts}</select></label>
    </div>
    <small>An I can statement to work towards in your next entry. It shows on your Home page, under What next.</small></div>`;
}
/* Beside each question, an (i): what the question asks, what a strong answer has, and examples
   from other places. It opens on hover with a mouse, and on a tap or a key press anywhere. */
function qInfo(q){ return QHELP[q.id] ? `<button type="button" class="qinfo" data-qinfo="${q.id}" aria-expanded="false" aria-controls="qp-${q.id}" aria-label="What this question asks, with examples">${icon('info')}</button>` : ''; }
function qPop(q){
  const h = QHELP[q.id]; if (!h) return '';
  return `<div class="qpop" id="qp-${q.id}" hidden><p class="qpa">${esc(h.asks)}</p><span class="kick">A strong answer has</span><ul class="qps">${h.strong.map(t => `<li>${esc(t)}</li>`).join('')}</ul><span class="kick">Examples from other places</span><ul class="qpex">${h.ex.map(([w, t]) => `<li><b>${esc(w)}</b> ${esc(t)}</li>`).join('')}</ul><p class="tiny">Still stuck? Press I’m stuck under the box for help with your own answer.</p></div>`;
}
function wireQInfo(sh){
  const all = $$('[data-qinfo]', sh);
  const set = (b, open, pinned) => { const pop = $('#qp-' + b.dataset.qinfo, sh); if (!pop) return; pop.hidden = !open; b.setAttribute('aria-expanded', open); b.classList.toggle('on', open); b._pinned = !!(open && pinned); };
  all.forEach(b => {
    const head = b.closest('.qhead');
    b.onclick = () => { const was = b.getAttribute('aria-expanded') === 'true' && b._pinned; all.forEach(x => x !== b && set(x, false)); set(b, !was, true); };
    b.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse' && b.getAttribute('aria-expanded') !== 'true'){ all.forEach(x => x !== b && !x._pinned && set(x, false)); set(b, true, false); } });
    if (head) head.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse' && !b._pinned) set(b, false); });
  });
  // the sheet is drawn afresh on every step, so these go on it rather than on the page
  const root = $('.sheet', sh) || sh;
  root.addEventListener('keydown', ev => { if (ev.key === 'Escape'){ const open = all.find(b => b.getAttribute('aria-expanded') === 'true'); if (open){ ev.preventDefault(); set(open, false); open.focus(); } } });
  root.addEventListener('click', ev => { if (!ev.target.closest('.qhead')) all.forEach(b => set(b, false)); });
}
/* Help while writing: a question first, then a frame, then a model from another subject.
   The profile decides where it starts; the student decides when to ask for more. */
function helpPanel(qid){
  const h = (draft._help || {})[qid]; if (!h) return '';
  const canAsk = aiReady() && !draft._askedAi && readsLeft() > 0;
  return `<div class="helpbox" role="status">
    <p class="ask">${esc(h.question)}</p>
    ${h.frame ? `<p class="frame"><span class="kick">Try this frame</span>${esc(h.frame)}</p>` : ''}
    ${h.model ? `<p class="model"><span class="kick">An example from another subject</span>${esc(h.model.replace(/^For example, in [^:]+:\s*/, ''))}</p>` : ''}
    <div class="row">${h.level < 3 ? `<button type="button" class="btn small sec" data-stuck="${qid}">${icon('plus')} More help</button>` : ''}${canAsk && h.source !== 'ai' ? `<button type="button" class="btn small ghost" data-askstuck="${qid}">${icon('spark')} Ask the coach</button>` : ''}<span class="tiny" id="stuckMsg-${qid}"></span></div>
  </div>`;
}
/* GROW's plan question and ACT's change question ask about last time's plan first: following through is the habit being built. */
function followBox(){
  const pr = profileFor(draftEntry()); const p = pr.plans[0]; if (!p) return '';
  const ft = draft.followThrough && draft.followThrough.eid === p.eid ? draft.followThrough.answer : '';
  return `<div class="ftbox"><span class="kick">Last time you planned</span><p class="plan">“${esc(p.text)}”</p><span class="tiny">From your entry on ${fmtDay(p.at)}. Did you do it?</span>
    <div class="seg" role="group" aria-label="Did you do it?">${[['yes', 'Yes'], ['partly', 'Partly'], ['no', 'No']].map(([k, l]) => `<button type="button" data-ft="${k}" data-eid="${esc(p.eid)}" class="${ft === k ? 'on' : ''}" aria-pressed="${ft === k}">${l}</button>`).join('')}</div>
    ${ft ? `<p class="tiny" style="margin:8px 0 0">${ft === 'yes' ? 'Then say in your answer what difference it made.' : 'Then make this plan smaller: one task, one day, one place.'}</p>` : ''}</div>`;
}
function letterStep(s){
  const ahead = (draft.kind === 'grow' && s.k === 'w') || (draft.kind === 'act' && s.k === 't');
  const hasPlan = draft.kind !== 'across' && s.qs.some(q => q.id === PLAN_Q[draft.kind]) && !draft.editId;
  return `${ringSvg(draft.kind, s.k)}${hasPlan ? followBox() : ''}` + s.qs.map(q => `
    <div class="q"><div class="qhead"><label class="qlabel" for="ta-${q.id}">${q.q}</label>${qInfo(q)}${qPop(q)}</div>
      <textarea class="in" id="ta-${q.id}" data-a="${q.id}" placeholder="${q.next ? 'Instead of “study more”, write what you will do, when and for how long.' : 'Two or three sentences are enough.'}">${esc(draft.answers[q.id] || '')}</textarea>
      ${q.next ? `<span class="hint">Write what you will do, when and where. For example: “Redo Q4 to Q6 on Tuesday after CCA, for 20 minutes, then check with Wei Ling.”</span>` : ''}
      ${(draft._help || {})[q.id] ? '' : `<div class="stuckrow"><button type="button" class="linkbtn stuckbtn" data-stuck="${q.id}">${icon('ask')} I’m stuck</button></div>`}
      ${helpPanel(q.id)}
    </div>`).join('') + (ahead && STMT_SET.strands ? aimField() : '');
}
/* The claim: which of Beatty's I can statements this entry shows. At most two, each with the
   sentence that shows it. Suggestions come from the competencies the words already show. */
function claimSuggestions(entry){
  const x = builtinE21cc(entry, myStatements()); const band = myBand();
  const comps = [...new Set([...x.evidence.filter(v => v.strength !== 'glimpse').map(v => v.id), ...detectCompetencies(entryAnswersText(entry)).map(d => d.c.id)])].filter(id => strandsOf(STMT_SET, id).length).slice(0, 3);
  const out = [];
  for (const id of comps) for (const st of strandsOf(STMT_SET, id)){ const own = st[band] || st.lower; const pick = own.find(s => !securedOf(me.entries, s).secured) || own[0]; if (pick) out.push(pick); }
  return out.slice(0, 4);
}
function claimStep(){
  const claims = draft.claims || (draft.claims = []); const entry = draftEntry();
  const sents = sentencesOf(entryAnswersText(entry)); const ocs = (draft.ocSids || []).map(statementById).filter(Boolean); const sug = claimSuggestions(entry).filter(x => !ocs.some(o => o.id === x.id)); const chosen = new Set(claims.map(c => c.sid));
  const card = s => { const on = chosen.has(s.id); const cl = claims.find(c => c.sid === s.id); const picking = on && draft._pickQ === s.id;
    return `<div class="claim${on ? ' on' : ''}"><button type="button" class="cpick" data-claim="${esc(s.id)}" aria-pressed="${on}"><span class="cbox" aria-hidden="true">${on ? icon('check') : ''}</span><span class="grow"><b>${esc(s.text)}</b><small>${stmtMeta(s)}</small></span></button>
      ${on ? `<div class="where">${cl.quote ? `<span>Where it shows: <q>${esc(cl.quote)}</q></span>` : '<span>Choose the sentence that shows it.</span>'} <button type="button" class="linkbtn" data-chq="${esc(s.id)}" aria-expanded="${picking}">${cl.quote ? 'Change' : 'Choose'}</button></div>
        ${picking ? `<div class="stack sents" role="radiogroup" aria-label="The sentence that shows it">${sents.map((t, i) => `<label class="pick-row"><input type="radio" name="q-${esc(s.id)}" data-q="${esc(s.id)}" value="${i}" ${normText(t) === normText(cl.quote) ? 'checked' : ''}><span>${esc(t)}</span></label>`).join('') || '<p class="muted">Write your answers first, then come back.</p>'}</div>` : ''}` : ''}</div>`; };
  const extra = claims.map(c => statementById(c.sid)).filter(s => s && !sug.some(x => x.id === s.id) && !ocs.some(x => x.id === s.id));
  const browse = draft._browse || ''; const band = myBand(); const other = band === 'upper' ? 'lower' : 'upper';
  const nudge = draft._claimNudged && !claims.length ? `<div class="notice" id="claimNudge" tabindex="-1" role="status"><b>Choose one statement before you go on.</b> Your teacher can only affirm a claim you make. Pick the one closest to what you wrote, and point to your sentence. Or press Next again to go on without one for now.</div>` : '';
  return `${nudge}<p class="muted">Choose up to two. Then point to the sentence in your answers that shows each one. Your teacher reads each claim and affirms it, or says not yet. Each affirmed claim moves the statement towards secured.</p>
    ${ocs.length ? `<span class="mini">Your teacher asks you to look at these</span>${ocs.map(card).join('')}` : ''}
    ${extra.length ? `<span class="mini">Your choices</span>${extra.map(card).join('')}` : ''}
    ${sug.length ? `<span class="mini">Suggested from your words</span>${sug.map(card).join('')}` : `<div class="notice">Your answers do not clearly show a competency yet. Browse the statements below, or go back and add a moment where you reasoned, worked with others or connected your learning to the world.</div>`}
    <span class="mini" id="brLbl">Browse all statements</span>
    <div class="chips" role="group" aria-labelledby="brLbl">${DOMAINS.filter(d => COMPETENCIES.some(c => c.d === d.id && strandsOf(STMT_SET, c.id).length)).map(d => `<button type="button" class="chip${browse === d.id ? ' on' : ''}" data-browse="${d.id}" aria-expanded="${browse === d.id}">${esc(d.short)}</button>`).join('')}</div>
    ${browse ? COMPETENCIES.filter(c => c.d === browse).map(c => `<details class="bcomp" data-bc="${c.id}"${draft._bc === c.id ? ' open' : ''}><summary>${esc(c.label)}</summary>${strandsOf(STMT_SET, c.id).map(st => `<p class="bandlbl">Strand ${st.n} · ${esc(st.name)}</p>${st[band].concat(st[other]).map(card).join('')}`).join('')}</details>`).join('') : ''}
    <p class="tiny" style="margin-top:12px">Social and emotional competencies have no statements yet. The coach still notices them in your words.</p>`;
}
function draftEntry(){
  const base = {id:draft.editId || draft._id || (draft._id = uid()), kind:draft.kind, created:draft.created || Date.now(), answers:draft.answers};
  if (draft.kind === 'across'){ const b = basketOf(draft.basket); return Object.assign(base, {basket:draft.basket, term:draft.term, context:{type:'across', name:b.label}, subject:b.short, topic:termLabel(draft.term), lookedAt:draft.lookedAt || [], groupCode:'', competencies:[]}); }
  const claims = draft.claims || [];
  return Object.assign(base, {context:{type:draft.context.type, name:draft.context.name}, subject:draft.context.name, topic:draft.topic, groupCode:draft.groupCode || '', feedbackFrom:draft.feedbackFrom, feedbackText:draft.feedbackText, fromNote:draft.fromNote || null,
    competencies:claims.length ? claimsFromLinks(claims, draft.competencies) : (draft.competencies || []), target:draft.target || '', followThrough:draft.followThrough || null, goal:draft.goal || '', parts:draft.kind === 'grow' ? (draft.parts || GROW_PARTS).slice() : undefined, occasion:draft.occasion || undefined});
}
function readbackStep(){
  const fw = FRAMEWORKS[draft.kind]; const entry = draftEntry(); const cls = groupFor(entry); const stmts = myStatements();
  const b = builtinCoach(entry, cls, profileFor(entry)); const fresh = draft.coachAi && draft.coachAi.inputHash === inputHash(entry, stmts) ? draft.coachAi : null; const none = !hasAnyAnswer(entry);
  const stale = draft.coachAi && !fresh; const mode = me.coach.mode; const left = readsLeft();
  return `
    <div class="readback">
      <p class="tiny">${esc(entryTitle(entry))} · ${fmtDate(Date.now())}</p>
      ${draft._lack ? `<div class="notice warn" id="lackNote" tabindex="-1" role="alert">${esc(draft._lack)}</div>` : ''}
      ${stepsFor(entry).map(s => s.qs.map(q => `<div class="qa"><b>${s.letter} · ${q.q}</b><p class="${draft.answers[q.id] ? '' : 'empty'}">${esc(draft.answers[q.id] || 'Not answered')}</p></div>`).join('')).join('')}
      ${draft.kind !== 'across' ? ((draft.claims || []).length ? `<div class="backs"><span class="kick">Your statements</span><ul class="blist">${draft.claims.map(c => { const st = statementById(c.sid); return st ? `<li><b>${esc(st.text)}</b><small>${stmtMeta(st)}${c.quote ? ` · “${esc(c.quote)}”` : ''}</small></li>` : ''; }).join('')}</ul></div>` : '<p class="tiny">No statement chosen. You can link one later from the entry or a competency page.</p>') : ''}
      ${draft.target && statementById(draft.target) ? `<p class="tiny">Next time, aiming for: ${esc(statementById(draft.target).text)}</p>` : ''}
    </div>
    <h2 style="margin-top:14px">Feedback</h2>
    ${autoEval() && !fresh && !none ? `<p class="tiny">When you log this, the coach reads it (without your name or email) and gives feedback. You can turn this off in Settings.</p>` : ''}
    ${stale ? `<div class="notice">You changed your words after the coach read them, so that feedback no longer applies. Ask again, or log the entry and the coach will read the new version.</div>` : ''}
    ${coachCard(fresh || b, cls, fresh ? fresh.e21cc : builtinE21cc(entry, stmts))}
    ${mode !== 'builtin' && !none ? `<div class="row" style="margin-top:10px"><button class="btn sec" id="askAi" ${fresh || left <= 0 ? 'disabled' : ''}>${icon('spark')} ${draft.coachAi ? 'Ask again' : 'Ask the AI coach'}</button><span class="tiny" id="aiMsg">${fresh ? 'Change your words to ask again.' : left <= 0 ? `Today’s ${dailyLimit()} coach reads are used up.` : left !== Infinity ? `${left} of ${dailyLimit()} coach reads left today.` : 'Sends this entry to the coach, without your name or email.'}</span></div>` : none ? '' : `<p class="tiny" style="margin-top:8px">This feedback comes from the built in coach, which works offline. It checks for details, reasons and a next step with a day. You can turn on an AI coach in Settings.</p>`}`;
}
function coachWho(src, model, cls){
  if (src !== 'ai') return {name:'Built in coach', sub:'Checks for details, reasons and a next step', glyph:'bee'};
  const tone = (TONES[me.prefs.tone] || TONES.warm).label.toLowerCase();
  if (String(model || '').startsWith('gemini')) return {name:'Gemini coach', sub:`${String(model).replace(/^gemini:/, '')} · ${tone} tone`, glyph:'bulb'};
  return {name:cls && cls.teacherName ? cls.teacherName + '’s coach' : 'AI coach', sub:`Claude · ${tone} tone`, glyph:'owl'};
}
/* What the words show: knowledge, skills, values and dispositions, each with the student's own words. */
function ksvdList(x, title){
  const ks = (x && x.ksvd) || []; if (!ks.length) return '';
  return `<div class="part"><b>${title || 'What your words show'}</b><ul class="kslist">${ks.map(k => { const it = ksvdById(STMT_SET, k.id) || ksvdById(coreSet(), k.id); return it ? `<li><span class="ktag t-${it.type}">${KSVD_NAME[it.type]}</span> <b>${esc(it.label)}</b> <small>${esc(compOf(it.comp).label)}</small><q>${esc(k.quote)}</q></li>` : ''; }).join('')}</ul></div>`;
}
function coachCard(c, cls, x){
  if (c.nothing) return `<div class="coach nothing"><p>${esc(NOTHING_LINE)}</p></div>`;
  const d = DEPTHS[c.depth] || DEPTHS.surface; const lvl = c.depth === 'deep' ? 3 : c.depth === 'working' ? 2 : 1;
  const w = coachWho(c.source, c.model, cls); const sc = c.scaffold || {}; const ft = c.follow_through || {};
  const seen = x ? (x.evidence || []).filter(v => v.strength !== 'glimpse' && !v.unverified).slice(0, 3) : [];
  return `<div class="coach"><div class="who"><span class="avatar">${avatarSvg(w.glyph)}</span><div><b>${esc(w.name)}</b><small>${esc(w.sub)}</small></div></div>
    ${x ? `<div class="part"><b>E21CC</b>${seen.length ? `<div class="chips">${seen.map(v => `<span class="chip dchip" style="--d:${DOMAIN_COLOUR[compOf(v.id).d]}">${esc(compOf(v.id).label)}<small>${STRENGTHS[v.strength].label}</small></span>`).join('')}</div>` : `<p>${esc(x.stance_note || 'No competency shows clearly yet.')}</p>`}</div>` : ''}
    <div class="depth"><i class="${lvl >= 1 ? 'on' : ''}"></i><i class="${lvl >= 2 ? 'on' : ''}"></i><i class="${lvl >= 3 ? 'on' : ''}"></i><b>${d.label}</b><span class="tiny">${esc(d.help)}</span></div>
    ${ksvdList(x)}
    ${c.gift ? `<div class="part"><b>What went well</b><p>${esc(c.gift)}</p></div>` : ''}
    ${ft.note ? `<div class="part"><b>Your plan from last time</b><p>${esc(ft.note)}</p></div>` : ''}
    ${c.stretch ? `<div class="part"><b>What to work on</b><p>${esc(c.stretch)}</p></div>` : ''}
    ${c.competency ? `<div class="part"><b>Competency</b><p>${esc(c.competency)}</p></div>` : ''}
    ${c.question ? `<div class="part"><b>A question for you</b><p class="ask">${esc(c.question)}</p></div>` : ''}
    ${sc.frame ? `<div class="part"><b>Try this frame</b><p class="frame">${esc(sc.frame)}</p></div>` : ''}
    ${sc.model ? `<div class="part"><b>An example from another subject</b><p class="model">${esc(sc.model.replace(/^For example, in [^:]+:\s*/, ''))}</p></div>` : ''}
    ${c.content_check ? `<div class="part"><b>Check with your teacher</b><p class="ask">${esc(c.content_check)}</p></div>` : ''}
  </div>`;
}
function wireStep(){
  const sh = $('#sheet');
  $$('[data-ptype]', sh).forEach(b => b.onclick = () => { collect(); const t = b.dataset.ptype; const open = draft._pick === t || (draft._pick == null && $('.tile.on', sh) === b); draft._pick = open ? '' : t; if (!open && draft.context.type !== t) draft.context = {type:t, name:''}; saveDraft(); renderComposer(); if (!open && t !== 'subject'){ const n = $('[name=ctxName]'); if (n && !$('.typepanel .chip', sh)) n.focus(); } });
  $$('[data-exp]', sh).forEach(b => b.onclick = () => { collect(); const s = b.dataset.exp; const i = s.indexOf('|'); draft.context = {type:s.slice(0, i), name:s.slice(i + 1)}; if (b.closest('.xchips')) draft._pick = ''; const n = $('[name=ctxName]', sh); if (n) n.value = ''; matchGroup(); saveDraft(); renderComposer(); });
  $$('[data-part]', sh).forEach(b => b.onclick = () => { collect(); const k = b.dataset.part; const p = (draft.parts || GROW_PARTS).slice(); const i = p.indexOf(k);
    if (i >= 0){ if (p.length <= 2){ toast('Keep at least two parts.'); return; } p.splice(i, 1); } else p.push(k);
    draft.parts = GROW_PARTS.filter(x => p.includes(x)); saveDraft(); renderComposer(); const again = $(`[data-part="${k}"]`, $('#sheet')); if (again) again.focus(); });
  const gc = $('#grpChange', sh); if (gc) gc.onclick = () => { collect(); draft._grpOpen = !draft._grpOpen; saveDraft(); renderComposer(); };
  const ts = $('#toSettings', sh); if (ts) ts.onclick = () => { collect(); saveDraft(); draft = null; };
  const fb = $('#fbFrom', sh); if (fb) $$('button', fb).forEach(b => b.onclick = () => { draft.feedbackFrom = b.dataset.v; $$('button', fb).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); saveDraft(); });
  const keepScroll = fn => { const y = window.scrollY; fn(); window.scrollTo(0, y); };
  $$('[data-claim]', sh).forEach(b => b.onclick = () => {
    const sid = b.dataset.claim; const list = draft.claims || (draft.claims = []); const i = list.findIndex(c => c.sid === sid);
    if (i >= 0){ list.splice(i, 1); if (draft._pickQ === sid) draft._pickQ = null; }
    else {
      if (list.length >= 2){ toast('You can choose up to two. Remove one first.'); return; }
      // start from the sentence where the coach saw this competency, if there is one
      const st = statementById(sid); const entry = draftEntry(); const ev = (builtinE21cc(entry, []).evidence || []).find(v => v.id === st.comp && v.strength !== 'glimpse');
      const sents = sentencesOf(entryAnswersText(entry)); const q = ev ? sents.find(t => normText(t).includes(normText(ev.quote.replace(/…$/, '')))) || '' : '';
      list.push({sid, quote:q}); draft._pickQ = q ? null : sid;
    }
    saveDraft(); keepScroll(renderComposer);
  });
  $$('[data-stuck]', sh).forEach(b => b.onclick = () => {
    collect(); const qid = b.dataset.stuck; draft._stuck = draft._stuck || {}; draft._help = draft._help || {};
    const presses = draft._stuck[qid] = Math.min(3, (draft._stuck[qid] || 0) + 1);
    const start = (profileFor(draftEntry(), {stuck:{}}).scaffold || {})[qid] || 1; const level = Math.min(3, presses + Math.min(1, start - 1));
    draft._help[qid] = Object.assign(stuckOffline(draftEntry(), qid, level), {source:'builtin'}); saveDraft(); keepScroll(renderComposer);
  });
  $$('[data-askstuck]', sh).forEach(b => b.onclick = async () => {
    collect(); const qid = b.dataset.askstuck; const h = (draft._help || {})[qid] || {level:1}; const msg = $('#stuckMsg-' + qid);
    b.disabled = true; if (msg) msg.innerHTML = '<span class="spin"></span> The coach is reading what you have so far…';
    try{ const r = await aiStuck(draftEntry(), qid, h.level || 1); draft._askedAi = true; if (r.question) draft._help[qid] = r; saveDraft(); keepScroll(renderComposer); }
    catch(e){ if (msg) msg.textContent = e.message; b.disabled = e instanceof AllowanceError; }
  });
  $$('[data-ft]', sh).forEach(b => b.onclick = () => {
    collect(); draft.followThrough = {eid:b.dataset.eid, answer:b.dataset.ft};
    if (b.dataset.ft === 'yes') me.done[b.dataset.eid] = true;
    me.planChecks = Object.assign({}, me.planChecks, {[b.dataset.eid]:{answer:b.dataset.ft, at:Date.now()}});
    saveDraft(); keepScroll(renderComposer);
  });
  const ac = $('[name=aimComp]', sh); if (ac) ac.onchange = () => { collect(); draft._aimComp = ac.value; const t = draft.target && statementById(draft.target); if (t && t.comp !== ac.value) draft.target = ''; saveDraft(); keepScroll(renderComposer); const tg = $('#sheet [name=target]'); if (tg && ac.value) tg.focus(); };
  wireQInfo(sh);
  $$('[data-chq]', sh).forEach(b => b.onclick = () => { draft._pickQ = draft._pickQ === b.dataset.chq ? null : b.dataset.chq; keepScroll(renderComposer); });
  $$('[data-q]', sh).forEach(r => r.onchange = () => { const c = (draft.claims || []).find(x => x.sid === r.dataset.q); const sents = sentencesOf(entryAnswersText(draftEntry())); if (c) c.quote = sents[+r.value] || ''; draft._pickQ = null; saveDraft(); keepScroll(renderComposer); });
  $$('[data-browse]', sh).forEach(b => b.onclick = () => { draft._browse = draft._browse === b.dataset.browse ? '' : b.dataset.browse; keepScroll(renderComposer); });
  $$('details.bcomp', sh).forEach(d => d.addEventListener('toggle', () => { if (d.open) draft._bc = d.dataset.bc; else if (draft._bc === d.dataset.bc) draft._bc = ''; }));
  const ask = $('#askAi', sh); if (ask) ask.onclick = async () => {
    ask.disabled = true; $('#aiMsg').innerHTML = '<span class="spin"></span> The coach is reading your entry…';
    try{ draft.coachAi = await aiCoach(draftEntry()); renderComposer(); }
    catch(e){ ask.disabled = e instanceof AllowanceError; $('#aiMsg').textContent = e.message; }
  };
}
/* The claim becomes the entry's links; links to statements no longer in the set are kept as they were. */
function linksFromClaims(prev){
  if (draft.kind === 'across') return prev;
  const now = Date.now(); const out = (draft.claims || []).map(c => ({sid:c.sid, quote:String(c.quote || '').slice(0, 400), at:(prev.find(l => l.sid === c.sid) || {}).at || now}));
  return out.concat(prev.filter(l => !statementById(l.sid)));
}
function saveEntry(){
  collect(); const e = draftEntry(); const stmts = myStatements(); const h = inputHash(e, stmts);
  // 6.2: an entry with nothing real in it is not logged
  const lack = logLack(e); if (lack){ draft._lack = lack; renderComposer(); const ln = $('#lackNote'); if (ln) ln.focus(); return; }
  delete draft._lack;
  const fresh = draft.coachAi && draft.coachAi.inputHash === h ? draft.coachAi : null;
  e.updated = Date.now();
  e.coach = {builtin:builtinCoach(e, groupFor(e), profileFor(e)), ai:fresh};
  e.e21cc = fresh && fresh.e21cc ? fresh.e21cc : builtinE21cc(e, stmts);
  let changed = true;
  if (draft.editId){
    const i = me.entries.findIndex(x => x.id === draft.editId); const old = me.entries[i];
    if (old){
      e.created = old.created; e.pushed = old.pushed; e.sent = old.sent || {}; e.notes = old.notes || [];
      e.links = linksFromClaims(old.links || []);
      changed = inputHash(old, stmts) !== h;
      if (!changed && !fresh && old.coach && old.coach.ai){ e.coach.ai = old.coach.ai; e.e21cc = old.e21cc; }   // same words: keep the read that was paid for
      if (!changed) e.updated = old.updated || old.created;
      me.entries[i] = migrateEntry(e);
    }
  } else { me.entries.push(migrateEntry(Object.assign(e, {links:linksFromClaims([]), notes:[], sent:{}}))); delete me.drafts[draft.key]; markGone('d:' + draft.key); }
  if (!draft.editId && e.kind !== 'across') rememberExperience(e.context);
  saveDb(); const id = e.id; const isEdit = !!draft.editId; draft = null; closeComposer();
  if (!(db.persist && db.persist.granted)) askPersist();
  location.hash = '#/entry/' + id + (!isEdit ? '?new=1' : changed ? '?edited=1' : '');
}

/* ---------- an entry: the words, the margin notes, the read ---------- */
/* A teacher's note. A review of a claim says what the teacher decided, and every note can start an ACT. */
function noteHtml(n, e){
  const st = n.sid ? statementById(n.sid) : null;
  const head = n.verdict === 'yes' ? `<p class="verdict yes">${icon('check')} Affirmed${st ? ': ' + esc(st.text) : ''}</p>` : n.verdict === 'notyet' ? `<p class="verdict notyet">Not yet${st ? ': ' + esc(st.text) : ''}</p>` : '';
  return `<aside class="mnote${n.seen ? '' : ' unread'}" aria-label="Note from ${esc(n.by)}"><span class="by">${esc(n.by)}${n.role ? ' · ' + esc(n.role) : ''} · ${fmtDay(n.at)}</span>${head}<p>${esc(n.text)}</p>${e && e.kind !== 'across' ? `<button type="button" class="linkbtn" data-actnote="${esc(e.id)}|${esc(n.id)}">Act on this feedback</button>` : ''}</aside>`;
}
/* How a claim stands, in the student's words: affirmed (and how far the statement has come), not yet, or waiting. */
function claimWord(e, s, x){
  const r = reviewOf(e, s.id); x = x || securedOf(me.entries, s);
  if (r && r.verdict === 'yes') return {ok:true, word:progressWord(x), by:r.by};
  if (r && r.verdict === 'notyet') return {ok:false, notyet:true, word:`Not yet: see ${r.by || 'your teacher'}’s advice`};
  return {ok:false, word:'Waiting for a teacher', hint:wordsShow(e, s)};
}
function answersWithNotes(e){
  const fw = FRAMEWORKS[e.kind]; const notes = e.notes || [];
  return stepsFor(e).map(s => s.qs.map(q => {
    const ns = notes.filter(n => n.anchor === q.id).sort((a, b) => a.at - b.at);
    const latest = ns[ns.length - 1]; const older = ns.slice(0, -1);
    return `<div class="qa-row${ns.length ? ' has-note' : ''}" data-anchor="${q.id}"><div class="qa"><b>${s.letter} · ${q.q}</b><p class="${e.answers[q.id] ? '' : 'empty'}">${esc(e.answers[q.id] || 'Not answered. ' + EMPTY_LINE)}</p></div>
      ${latest ? `<div class="notes">${older.length ? `<details class="older"><summary>${plural(older.length, 'earlier note')}</summary>${older.map(n => noteHtml(n, e)).join('')}</details>` : ''}${noteHtml(latest, e)}</div>` : ''}</div>`;
  }).join('')).join('');
}
/* The statements an entry is linked to, and how far each has come. */
function backsHtml(e){
  const links = (e.links || []).map(l => ({l, s:statementById(l.sid)})).filter(x => x.s);
  const aim = e.target ? statementById(e.target) : null;
  const legacy = !links.length && (e.competencies || []).length ? `<p style="margin-top:8px"><span class="tiny">You claimed: </span>${e.competencies.map(t => { const c = compOf(t.id); return c ? `<span class="tag">${esc(c.label)}</span>` : ''; }).join('')}</p>` : '';
  return `${links.length ? `<div class="backs"><span class="kick">Statements this entry claims</span><ul class="blist">${links.map(({l, s}) => { const x = securedOf(me.entries, s); const w = claimWord(e, s, x); const ok = w.ok;
      return `<li class="${ok ? 'ok' : 'no'}"><span class="mk" aria-hidden="true">${icon(ok ? (x.secured ? 'check' : 'clock') : 'link')}</span><div><p class="stt"><a href="#/c/${s.comp}">${esc(s.text)}</a></p><small>${esc(compOf(s.comp).label)} · <b>${esc(w.word)}</b>${ok && !x.secured ? '. ' + esc(x.missing) : ''}</small></div></li>`; }).join('')}</ul></div>`
    : legacy || '<p class="tiny" style="margin-top:8px">No claim yet. Edit the entry and choose the statement your words show, so your teacher can check it.</p>'}
    ${aim ? `<p class="aimline">${icon('ladder')}<span>Next time, aiming for: <a href="#/c/${aim.comp}">${esc(aim.text)}</a></span></p>` : ''}`;
}
function entryParts(e, f = {}){
  const fw = FRAMEWORKS[e.kind]; const cls = groupFor(e);
  const coach = coachOf(e); const fresh = aiFresh(e); const left = readsLeft(); const H = f.h || 'h1';
  const topNotes = (e.notes || []).filter(n => !fw.steps.some(s => s.qs.some(x => x.id === n.anchor))).sort((a, b) => a.at - b.at);
  const sentTo = Object.entries(e.sent || {}).map(([aid, t]) => { const a = adultById(aid); return a ? `${esc(a.name)} (${fmtDay(t)}${t < version(e) ? ', before your last edit' : ''})` : ''; }).filter(Boolean);
  const files = basketsOf(e);
  return {
    banner: f.isNew || f.edited ? `<div class="banner" role="status"><span class="medal yellow" aria-hidden="true">${icon('check')}</span><div><b>${f.isNew ? 'Logged.' : 'Saved.'}</b><p>${nextStepOf(e) ? `Your next step, also on your Home page: ${esc(nextStepOf(e))}` : 'Next time, add a small step with a day on it.'}</p></div></div>` : '',
    words: `<section class="card entrycard">
      <div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap">
        <div class="grow"><span class="tiny">${esc(contextLine(e))} · ${fmtDay(e.created)}</span><${H} class="etitle">${esc(entryTitle(e))}</${H}>
          ${files.length ? `<p class="tiny" style="margin:4px 0 0">Shows ${COMPETENCIES.filter(c => compLevelOf(e, c.id) >= 2).map(c => `<a href="#/c/${c.id}">${esc(c.label)}</a>`).join(', ') || files.map(b => esc(basketOf(b).short)).join(', ')}</p>` : ''}</div>
        <span class="badge b-${e.kind}">${fw.name}</span>
      </div>
      ${topNotes.map(n => noteHtml(n, e)).join('')}
      ${e.kind === 'act' && e.feedbackText ? `<div class="notice"><b>Feedback (${esc(e.feedbackFrom || 'teacher')}):</b> ${esc(e.feedbackText)}</div>` : ''}
      ${e.kind === 'across' && (e.lookedAt || []).length ? `<details style="margin-top:10px"><summary>The evidence you looked across (${e.lookedAt.length})</summary><ul class="evid" style="margin-top:8px">${e.lookedAt.map(x => `<li><q>${esc(x.quote)}</q></li>`).join('')}</ul></details>` : ''}
      <div class="readback" style="margin-top:12px">${answersWithNotes(e)}</div>
      ${e.kind !== 'across' ? backsHtml(e) : ''}
      <div class="row" style="margin-top:6px">
        <button class="btn small" id="eShare">${icon('share')} Share</button>
        <button class="btn small sec" id="eCopy">${icon('copy')} Copy</button>
        <a class="btn small sec" href="#/${e.kind === 'across' ? 'across/' + e.basket : 'write/' + e.kind}/${e.id}">${icon('edit')} Edit</a>
        <button class="btn small ghost danger" id="eDel">${icon('trash')} Delete</button>
      </div>
      ${sentTo.length ? `<p class="tiny" style="margin:8px 0 0">Sent to ${sentTo.join(', ')}.</p>` : ''}
    </section>`,
    feedback: `${e21ccCard(e, {pending:aiPending.has(e.id), error:aiErrors.get(e.id)})}
    <section class="card"><h2>Coach’s notes</h2>${coach ? coachCard(coach, cls) : ''}
      ${e.coach && e.coach.ai && e.coach.builtin ? `<details style="margin-top:10px"><summary>Built in coach’s read</summary>${coachCard(e.coach.builtin, cls)}</details>` : ''}
      ${me.coach.mode !== 'builtin' ? `<div class="row" style="margin-top:10px"><button class="btn sec" id="eAsk" ${fresh || aiPending.has(e.id) || left <= 0 ? 'disabled' : ''}>${icon('spark')} ${e.coach && e.coach.ai ? 'Ask again' : 'Ask the AI coach'}</button><span class="tiny" id="eAskMsg">${fresh ? 'The coach has read these words. Change them to ask again.' : left <= 0 ? `Today’s ${dailyLimit()} coach reads are used up.` : left !== Infinity ? `${left} of ${dailyLimit()} coach reads left today.` : ''}</span></div>` : ''}
    </section>`
  };
}
function wireEntry(e, f, rerender){
  // reading a note is seeing it
  let seen = false; for (const n of (e.notes || [])) if (!n.seen){ n.seen = true; seen = true; } if (seen) saveDb();
  $('#eShare').onclick = () => shareEntry(e);
  $('#eCopy').onclick = () => copyText(entryText(e, true));
  $('#eDel').onclick = () => { dialog(`<h2>Delete this entry?</h2><p>It will be deleted from ${typeof cloudMine === 'function' && cloudMine() ? 'your log, on every device' : 'this device'}. If you sent it to a teacher, they keep their copy.</p><div class="row"><button class="btn danger" id="dYes">Delete</button><button class="btn sec" id="dNo">Keep it</button></div>`); $('#dYes').onclick = () => { me.entries = me.entries.filter(x => x.id !== e.id); markGone(e.id); saveDb(); closeDialog(); location.hash = f.after || '#/'; }; $('#dNo').onclick = closeDialog; };
  const ask = $('#eAsk'); if (ask) ask.onclick = () => { ask.disabled = true; $('#eAskMsg').innerHTML = '<span class="spin"></span>'; runAiFor(e); };
  const retry = $('#e21Retry'); if (retry) retry.onclick = () => { aiErrors.delete(e.id); runAiFor(e); rerender(); };
  $$('[data-claimc]').forEach(b => b.onclick = () => claimDialog(e, b.dataset.claimc));
  $$('[data-maylink]').forEach(b => b.onclick = () => { const m = ((e.e21cc && e.e21cc.statements) || []).find(x => x.sid === b.dataset.maylink); addLink(e, b.dataset.maylink, m ? m.quote : ''); });
  // the smart action: a fresh or changed entry is read once by the coach
  if ((f.isNew || f.edited) && autoEval() && !aiFresh(e) && !aiPending.has(e.id) && !aiErrors.has(e.id)){ runAiFor(e); rerender(); }
}
function renderEntry(idq){
  const [id, q] = idq.split('?'); const e = me.entries.find(x => x.id === id);
  if (!e){ location.hash = '#/'; return; }
  // on a laptop, GROW and ACT entries open in their journal's reader, beside the index
  if (isDesk() && e.kind !== 'across'){ redirect(`#/journal/${e.kind}?e=${encodeURIComponent(id)}${q ? '&' + q : ''}`); return; }
  const f = {isNew:(q || '').includes('new=1'), edited:(q || '').includes('edited=1'), after:e.kind === 'across' ? '#/' : '#/journal/' + e.kind};
  const P = entryParts(e, f);
  const crumb = `<p class="crumb"><a class="backlink" href="${e.kind === 'across' ? '#/c' : '#/journal/' + e.kind}">${icon('back')} ${e.kind === 'across' ? 'Competencies' : FRAMEWORKS[e.kind].name + ' journal'}</a></p>`;
  frame(isDesk() ? {left:crumb + P.banner + P.words, right:P.feedback, split:'minmax(0,1fr) minmax(0,1fr)'} : crumb + P.banner + P.words + P.feedback, e.kind === 'across' ? 'comp' : 'journals', {wide:true, key:'entry:' + id});
  wireEntry(e, f, () => renderEntry(idq));
}
function e21ccCard(e, opts = {}){
  if (!hasAnyAnswer(e)) return `<section class="card" id="e21cc"><h2 style="margin:0 0 6px">E21CC feedback</h2><p class="muted" style="margin:0">${esc(NOTHING_LINE)}</p></section>`;
  const x = e.e21cc; if (!x) return '';
  const st = STANCES[x.stance] || STANCES.mixed; const pos = x.stance === 'task' ? 0 : x.stance === 'mixed' ? 1 : 2;
  const claims = e.competencies || []; const claimed = new Set(claims.map(t => t.id));
  const seenEv = id => (x.evidence || []).find(v => v.id === id && v.strength !== 'glimpse');
  const cls = groupFor(e);
  const who = esc(x.source === 'ai' ? coachWho('ai', (e.coach && e.coach.ai && e.coach.ai.model) || '', cls).name : 'Built in coach');
  const links = (e.links || []).map(l => ({l, s:statementById(l.sid)})).filter(x => x.s);
  const claimRows = links.length ? links.map(({l, s}) => { const c = compOf(s.comp); const ev = seenEv(s.comp); const w = claimWord(e, s); const r = reviewOf(e, s.id);
    return `<li><div class="row" style="justify-content:space-between"><b>${esc(s.text)}</b><span class="str ${w.ok ? 'strong' : w.notyet ? 'glimpse' : 'none'}">${w.ok ? 'Affirmed' : w.notyet ? 'Not yet' : 'Waiting for a teacher'}</span></div>
      <small>${esc(c.label)}${l.quote ? `. You pointed to “${esc(l.quote)}”` : ''}.</small>
      ${r ? `<small><b>${esc(r.by || 'Your teacher')}:</b> ${esc(r.text)}</small>` : w.hint ? `<small>The coach sees it in your words. Your teacher decides.</small>` : `<small>The coach does not see it in your words yet. ${esc(c.probe)}</small>`}</li>`; }).join('')
    : claims.map(t => { const c = compOf(t.id); if (!c) return ''; const ev = seenEv(t.id);
    return `<li><div class="row" style="justify-content:space-between"><b>${esc(c.label)}</b><span class="str ${ev ? ev.strength : 'none'}">${ev ? 'Seen · ' + STRENGTHS[ev.strength].label : 'Not seen yet'}</span></div>
      ${t.where ? `<small>You pointed to “${esc(t.where)}”.</small>` : ''}
      ${ev ? (ev.quote ? `<q>${esc(ev.quote)}</q>` : '') + `<small>${esc(ev.why)}</small>` : `<small>Your words do not show this yet. ${esc(c.probe)}</small>`}</li>`; }).join('');
  const linkedComps = new Set(links.map(k => k.s.comp));
  const others = (x.evidence || []).filter(v => !claimed.has(v.id) && !linkedComps.has(v.id) && v.strength !== 'glimpse');
  const linked = new Set((e.links || []).map(l => l.sid));
  const may = e.kind === 'across' ? [] : (x.statements || []).filter(s => statementById(s.sid) && !linked.has(s.sid) && !linkedComps.has(statementById(s.sid).comp)).slice(0, 2);
  const err = opts.error;
  return `<section class="card" id="e21cc">
    <div class="row" style="justify-content:space-between"><h2 style="margin:0">E21CC feedback</h2><span class="tiny">${who}${opts.pending ? ' · <span class="spin"></span> reading…' : ''}</span></div>
    ${err ? (err.allowance ? `<div class="notice">${esc(err.msg)}</div>` : `<div class="notice warn">The coach could not read this entry: ${esc(err.msg)} The built in feedback is shown instead. <button class="btn small sec" id="e21Retry" style="margin-top:6px">Try again</button></div>`) : ''}
    ${ksvdList(x)}
    ${e.kind === 'across' ? '' : claimRows ? `<span class="kick">Your claim, and what your teacher says</span><ul class="evid">${claimRows}</ul>` : `<p class="muted">You did not choose a statement this time. If the coach sees a competency below, link it to a statement.</p>`}
    ${others.length ? `<span class="kick" style="margin-top:12px">${e.kind === 'across' ? 'Shown in your words' : 'Also shown in your words'}</span><ul class="evid">${others.map(ev => { const c = compOf(ev.id); if (!c) return ''; return `<li><div class="row" style="justify-content:space-between"><b>${esc(c.label)}</b><span class="str ${ev.strength}">${STRENGTHS[ev.strength].label}</span></div>${ev.quote ? `<q>${esc(ev.quote)}</q>` : ''}<small>${esc(ev.why)}</small>${e.kind === 'across' || !strandsOf(STMT_SET, ev.id).length ? '' : `<button class="btn small sec" data-claimc="${ev.id}">${icon('link')} Link a statement</button>`}</li>`; }).join('')}</ul>` : ''}
    ${may.length ? `<span class="kick" style="margin-top:12px">Could back a statement</span><ul class="evid">${may.map(s => { const stmt = statementById(s.sid); return `<li><b>${esc(stmt.text)}</b><q>${esc(s.quote)}</q>${s.why ? `<small>${esc(s.why)}</small>` : ''}<button class="btn small sec" data-maylink="${esc(s.sid)}">${icon('link')} Link it</button></li>`; }).join('')}</ul>` : ''}
    <div class="stance" style="margin-top:12px"><div class="track"><i class="${pos >= 0 ? 'on' : ''}"></i><i class="${pos >= 1 ? 'on' : ''}"></i><i class="${pos >= 2 ? 'on' : ''}"></i></div><div><b>${st.label}</b> <span class="tiny">${esc(x.stance_note || st.help)}</span></div></div>
    ${x.probe ? `<div style="margin-top:8px"><span class="kick">Go deeper${compOf(x.probe_for) ? ' on ' + esc(compOf(x.probe_for).label) : ''}</span><p class="ask">${esc(x.probe)}</p></div>` : ''}
    <p class="tiny" style="margin:10px 0 0">Glimpse: one word hints at it. Clear: you describe a moment. Strong: you describe a moment and say how or why.${x.source !== 'ai' && aiReady() && !opts.pending && !err && !(e.coach && e.coach.ai) ? ' The coach has not read this one yet.' : ''}</p>
  </section>`;
}
/* Share one entry: choose the adults; those whose sharing settings cover it come ticked. */
function shareEntry(e){
  const own = teacherFor(e); const list = own ? [own, ...adults().filter(a => a.id !== own.id)] : adults();
  if (!list.length){ dialog(`<h2>No one to share with yet</h2><p>Add your teacher’s name and school email in Sharing, or a group code from them (Settings, Groups).</p><div class="row"><a class="btn" href="#/sharing" id="dGo">${icon('share')} Open Sharing</a><button class="btn sec" id="dClose">Close</button></div>`); $('#dClose').onclick = closeDialog; $('#dGo').onclick = closeDialog; return; }
  dialog(`<h2>Share this entry</h2><p class="tiny">${esc(entryTitle(e))}. Only the people you pick get it.</p>
    <div class="stack" id="shareList">${list.map((a, i) => `<label class="pick-row"><input type="radio" name="who" value="${i}" ${i === 0 ? 'checked' : ''}><span><b>${esc(a.name)}</b><small>${own && a.id === own.id ? `Your ${esc((e.context && e.context.name) || e.subject || '')} teacher${a.roles.includes('Form teacher') ? ' · Form teacher' : ''}` : esc(a.role) + (a.groupLabel ? ' · ' + esc(a.groupLabel) : '')}${isSent(a, e) ? ' · already has this version' : ''}</small></span></label>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn" id="dGo">${icon('send')} Next</button><button class="btn sec" id="dClose">Cancel</button><a class="btn ghost" href="#/sharing" id="dSet">Sharing settings</a></div>`);
  $('#dClose').onclick = closeDialog; $('#dSet').onclick = closeDialog;
  $('#dGo').onclick = () => { const r = $$('#shareList input').find(x => x.checked); const a = list[+r.value]; deliver(a, [{t:'e', id:e.id, title:entryTitle(e), e}]); };
}

/* ---------- the GROW and ACT journals: bookmarks or a shelf, pivoted four ways ---------- */
const PIVOTS = [['experience', 'Experience'], ['date', 'Date'], ['competency', 'Competency'], ['term', 'Term']];
const TYPE_COLOUR = {cca:'#0f7a6b', subject:'#1f3fa8', camp:'#2f6b3a', competition:'#b23a48', service:'#a8740b', other:'#6a3f86', across:'#c98a00'};
function backsLine(e){
  const l = (e.links || []).find(x => statementById(x.sid)); if (!l) return '';
  const s = statementById(l.sid); const w = claimWord(e, s); const more = (e.links || []).filter(y => statementById(y.sid)).length - 1;
  return `<span class="backsl">${icon('link')}<span>Claims: ${esc(s.text)} <b>${esc(w.word)}</b>${more > 0 ? ` and ${more} more` : ''}</span></span>`;
}
function entryRow(e){
  const fw = FRAMEWORKS[e.kind]; const c = coachOf(e); const first = fw.steps[0].qs[0].id;
  const unread = (e.notes || []).filter(n => !n.seen).length; const anySent = Object.keys(e.sent || {}).length;
  const comps = COMPETENCIES.filter(x => compLevelOf(e, x.id) >= 2).slice(0, 3);
  const d = new Date(e.created);
  return `<a class="entry" href="#/entry/${e.id}"><span class="dt" aria-hidden="true"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-SG', {month:'short'})}</span></span><span class="grow"><b>${esc(entryTitle(e))}</b><small>${e.context && e.context.type && e.context.type !== 'subject' ? esc(typeLabel(e.context.type)) + ' · ' : ''}${c && DEPTHS[c.depth] ? DEPTHS[c.depth].label : ''}${anySent ? '<span class="dot ok" title="shared"></span>' : ''}${unread ? ` <span class="newnote">${plural(unread, 'new note')}</span>` : ''}</small><span class="snip">${esc(e.answers[first] || nextStepOf(e) || '')}</span>${backsLine(e) || (comps.length ? `<span class="cdots">${comps.map(x => `<i style="--d:${DOMAIN_COLOUR[x.d]}">${esc(x.label)}</i>`).join('')}</span>` : '')}</span></a>`;
}
/* The student's own experiences, in their order: CCA first, then subjects, then the rest. */
function myExperiences(){
  const x = me.experiences || {subjects:[], cca:'', others:[]}; const out = []; const seen = new Set();
  const push = (type, name) => { name = String(name || '').trim(); const k = name.toLowerCase(); if (!name || seen.has(k)) return; seen.add(k); out.push({type, name}); };
  for (const n of String(x.cca || '').split(/\s*,\s*/)) push('cca', n);
  for (const s of (x.subjects || [])) push('subject', s);
  for (const o of (x.others || [])) push(o.type || 'other', o.name);
  return out;
}
function typeLabel(t){ return t === 'cca' ? 'CCA' : t === 'across' ? 'Look across' : contextTypeOf(t).label; }
function journalGroups(kind, pivot){
  const E = me.entries.filter(e => e.kind === kind).sort((a, b) => b.created - a.created);
  const groups = new Map();
  const add = (key, label, meta, e) => { if (!groups.has(key)) groups.set(key, Object.assign({key, label, entries:[]}, meta)); if (e) groups.get(key).entries.push(e); };
  if (pivot === 'experience'){
    for (const x of myExperiences()) add('x:' + x.name.toLowerCase(), x.name, {type:x.type, colour:TYPE_COLOUR[x.type] || TYPE_COLOUR.other}, null);
    for (const e of E){ const n = ((e.context && e.context.name) || e.subject || '').trim() || 'Unsorted'; const t = (e.context && e.context.type) || 'subject'; add('x:' + n.toLowerCase(), n, {type:t, colour:TYPE_COLOUR[t] || TYPE_COLOUR.other}, e); }
  } else if (pivot === 'date'){
    for (const e of E){ const d = new Date(e.created); add(`d:${d.getFullYear()}-${d.getMonth()}`, d.toLocaleDateString('en-SG', {month:'long', year:'numeric'}), {colour:'var(--cover)'}, e); }
  } else if (pivot === 'term'){
    for (const e of E){ const k = termKey(e.created); add('t:' + k, termLabel(k), {colour:'var(--cover)'}, e); }
  } else {
    // notebooks carry white text, so the social and emotional ochre is darkened for them
    for (const c of COMPETENCIES){ for (const e of E) if (compLevelOf(e, c.id)) add('c:' + c.id, c.label, {colour:c.d === 'sec' ? '#8a5f00' : DOMAIN_COLOUR[c.d], comp:c.id}, e); }
    const none = E.filter(e => !COMPETENCIES.some(c => compLevelOf(e, c.id))); for (const e of none) add('c:none', 'No competency yet', {colour:'var(--g5)'}, e);
  }
  return [...groups.values()];
}
/* The three journals, switched in one place. ASK is still being written. */
function jswitch(kind){ return `<nav class="jswitch seg" aria-label="Journals">${[['grow', 'GROW'], ['act', 'ACT'], ['ask', 'ASK']].map(([k, l]) => `<a href="#/journal/${k}" class="${kind === k ? 'on' : ''}"${kind === k ? ' aria-current="page"' : ''}>${l}${k === 'ask' ? '<small>soon</small>' : ''}</a>`).join('')}</nav>`; }
function renderAsk(){
  if (me.prefs.journal.kind !== 'ask'){ me.prefs.journal.kind = 'ask'; saveDb(); }
  frame(`${jswitch('ask')}
    <section class="jhead"><div class="grow"><h1>ASK journal</h1><p class="meta">Coming soon</p></div></section>
    <section class="card askcard"><span class="medal navy" aria-hidden="true">${icon('ask')}</span><div><h2>The third journal is on its way</h2>
      <p>Your E21CC Log will hold three journals: GROW after learning experiences, ACT after feedback, and ASK. The school is still writing the ASK questions, so this journal stays closed for now.</p>
      <p class="muted">Until then, keep writing GROW and ACT entries. Both back your I can statements.</p>
      <div class="row"><a class="btn" href="#/write/grow">${icon('plus')} New GROW</a><a class="btn sec" href="#/write/act">${icon('plus')} New ACT</a></div></div></section>`, 'journals', {wide:true, cls:'askpage'});
}
function renderJournal(kind){
  const fw = FRAMEWORKS[kind]; const {q} = hashParts();
  const pref = me.prefs.journal; if (pref.kind !== kind){ pref.kind = kind; saveDb(); } const pivot = PIVOTS.some(p => p[0] === q.get('p')) ? q.get('p') : pref.pivot; const view = q.get('v') === 'shelf' || q.get('v') === 'bookmarks' ? q.get('v') : pref.view;
  if (pivot !== pref.pivot || view !== pref.view){ pref.pivot = pivot; pref.view = view; saveDb(); }
  const groups = journalGroups(kind, pivot); const gkey = q.get('g') || ''; const sel = groups.find(g => g.key === gkey) || null;
  const total = me.entries.filter(e => e.kind === kind).length;
  const base = `#/journal/${kind}`;
  const href = (o) => { const p = new URLSearchParams({p:o.p || pivot, v:o.v || view}); if (o.g) p.set('g', o.g); if (o.e) p.set('e', o.e); return `${base}?${p}`; };
  const newHref = g => `#/write/${kind}` + (g && pivot === 'experience' && g.key !== 'x:unsorted' ? `?x=${encodeURIComponent((g.type || 'subject') + ':' + g.label)}` : '');
  const groupPanel = g => `<section class="gpanel" style="--g:${g.colour}">
      <div class="row" style="justify-content:space-between;align-items:flex-end"><div><span class="kick">${pivot === 'experience' ? esc(typeLabel(g.type)) : pivot === 'competency' && g.comp ? esc(basketOf(compOf(g.comp).d).short) : esc(PIVOTS.find(p => p[0] === pivot)[1])}</span><h2 style="margin:0">${esc(g.label)}</h2></div>
        ${pivot === 'experience' ? `<a class="btn small" href="${newHref(g)}">${icon('plus')} New ${fw.name}</a>` : g.comp ? `<a class="btn small sec" href="#/c/${g.comp}">Open ${esc(g.label)}</a>` : ''}</div>
      ${g.entries.length ? g.entries.map(entryRow).join('') : `<p class="muted" style="margin-top:10px">No ${fw.name} entries here yet.${pivot === 'experience' ? ` Start one after your next ${fw.id === 'grow' ? 'learning experience' : g.type === 'cca' ? 'session' : g.type === 'subject' ? 'lesson' : 'activity'}.` : ''}</p>`}
    </section>`;
  let body = '';
  if (view === 'shelf'){
    body = sel ? `<p style="margin:0 0 4px"><a class="backlink" href="${href({})}">${icon('back')} All notebooks</a></p>${groupPanel(sel)}`
      : groups.length ? `<div class="shelf">${groups.map(g => `<a class="nb${g.entries.length ? '' : ' empty'}" href="${href({g:g.key})}" style="--g:${g.colour}"><span class="nb-title">${esc(g.label)}</span><span class="nb-meta">${pivot === 'experience' ? esc(typeLabel(g.type)) + '<br>' : ''}${plural(g.entries.length, 'entry', 'entries')}${g.entries[0] ? '<br>' + fmtDay(g.entries[0].created) : ''}</span></a>`).join('')}</div>` : '';
  } else {
    body = sel ? groupPanel(sel) : groups.filter(g => g.entries.length).map(g => `<section class="gblock" style="--g:${g.colour}"><h2><a href="${href({g:g.key})}">${esc(g.label)}</a>${pivot === 'experience' && g.type === 'cca' ? '<span class="gtag">CCA</span>' : ''}<span class="tiny">${plural(g.entries.length, 'entry', 'entries')}</span></h2>${g.entries.map(entryRow).join('')}</section>`).join('');
  }
  const empty = !total;
  if (isDesk()) return journalSpread(kind, {fw, q, pivot, view, groups, sel, gkey, total, href, newHref});
  const viewSw = `<div class="seg icons" role="group" aria-label="View"><a class="${view === 'bookmarks' ? 'on' : ''}" href="${href({v:'bookmarks', g:gkey})}" title="Bookmarks" aria-label="Bookmarks"${view === 'bookmarks' ? ' aria-current="true"' : ''}>${icon('list')}</a><a class="${view === 'shelf' ? 'on' : ''}" href="${href({v:'shelf', g:gkey})}" title="Shelf of notebooks" aria-label="Shelf of notebooks"${view === 'shelf' ? ' aria-current="true"' : ''}>${icon('shelf')}</a></div>`;
  const marks = view === 'bookmarks' ? `<div class="bookmarks" role="list"><a role="listitem" class="bm${sel ? '' : ' on'}" href="${href({})}">All <b>${total}</b></a>${groups.map(g => `<a role="listitem" class="bm${sel === g ? ' on' : ''}${g.entries.length ? '' : ' empty'}" href="${href({g:g.key})}" style="--g:${g.colour}">${esc(g.label)} <b>${g.entries.length}</b></a>`).join('')}</div>` : '<span class="grow"></span>';
  frame(`${jswitch(kind)}
    <section class="jhead">
      <div class="grow"><h1>${fw.name} journal</h1><p class="meta">${kind === 'grow' ? 'Gift · Rise · Own · Watch' : 'Acknowledge · Connect · Test'}</p></div>
      <a class="btn acc" href="#/write/${kind}">${icon('plus')} New entry</a>
    </section>
    <div class="sortby"><span id="sortLbl">Sort by</span><div class="seg" role="group" aria-labelledby="sortLbl">${PIVOTS.map(([k, l]) => `<a class="${pivot === k ? 'on' : ''}" href="${href({p:k})}" ${pivot === k ? 'aria-current="true"' : ''}>${l}</a>`).join('')}</div></div>
    <div class="bmrow"${view === 'shelf' ? ' style="border-bottom:0"' : ''}>${marks}${viewSw}</div>
    ${empty && pivot === 'experience' && !myExperiences().length ? `<div class="notice">Add your subjects and CCA in <a href="#/settings">Settings</a>, and they will appear here as bookmarks.</div>` : ''}
    ${body}
    ${empty ? `<section class="card flat"><p class="muted" style="margin:0">Your ${fw.name} journal is empty. ${kind === 'grow' ? 'After your next learning experience, write your first entry. Two or three sentences for each question is enough.' : 'When you next get feedback on your work, write your first entry.'}</p></section>` : ''}
  `, 'journals');
}

function readerRow(e, href, on){
  const d = new Date(e.created); const comps = COMPETENCIES.filter(x => compLevelOf(e, x.id) >= 2).slice(0, 2);
  const unread = (e.notes || []).filter(n => !n.seen).length;
  return `<a class="rrow${on ? ' on' : ''}" href="${href}"${on ? ' aria-current="true"' : ''}><span class="dt" aria-hidden="true"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-SG', {month:'short'})}</span></span><span class="grow"><b>${esc(entryTitle(e))}</b>${backsLine(e) || (comps.length ? `<span class="cdots">${comps.map(x => `<i style="--d:${DOMAIN_COLOUR[x.d]}">${esc(x.label)}</i>`).join('')}</span>` : '')}${unread ? `<span class="newnote">${plural(unread, 'new note')}</span>` : ''}</span></a>`;
}
function journalSpread(kind, o){
  const {fw, q, pivot, view, groups, sel, gkey, total, href, newHref} = o;
  const list = sel ? sel.entries : me.entries.filter(e => e.kind === kind).sort((a, b) => b.created - a.created);
  const eid = q.get('e'); const cur = me.entries.find(x => x.id === eid && x.kind === kind) || list[0] || null;
  const f = {isNew:q.get('new') === '1', edited:q.get('edited') === '1', after:`#/journal/${kind}`, h:'h2'};
  const viewSw = `<div class="seg icons" role="group" aria-label="View"><a class="${view === 'bookmarks' ? 'on' : ''}" href="${href({v:'bookmarks', g:gkey})}" title="Bookmarks" aria-label="Bookmarks"${view === 'bookmarks' ? ' aria-current="true"' : ''}>${icon('list')}</a><a class="${view === 'shelf' ? 'on' : ''}" href="${href({v:'shelf', g:gkey})}" title="Shelf of notebooks" aria-label="Shelf of notebooks"${view === 'shelf' ? ' aria-current="true"' : ''}>${icon('shelf')}</a></div>`;
  const index = view === 'shelf'
    ? `<div class="shelf compact">${groups.map(g => `<a class="nb${g.entries.length ? '' : ' empty'}${sel === g ? ' on' : ''}" href="${href({g:g.key})}" style="--g:${g.colour}"${sel === g ? ' aria-current="true"' : ''}><span class="nb-title">${esc(g.label)}</span><span class="nb-meta">${plural(g.entries.length, 'entry', 'entries')}</span></a>`).join('')}</div>${sel ? `<p style="margin:0 0 6px"><a class="backlink" href="${href({})}">${icon('back')} All notebooks</a></p>` : ''}`
    : `<nav class="jindex" aria-label="Bookmarks"><a class="ji${sel ? '' : ' on'}" href="${href({})}"${sel ? '' : ' aria-current="true"'}><span class="grow">All</span><b>${total}</b></a>${groups.map(g => `<a class="ji${sel === g ? ' on' : ''}${g.entries.length ? '' : ' empty'}" href="${href({g:g.key})}" style="--g:${g.colour}"${sel === g ? ' aria-current="true"' : ''}><i class="tdot" aria-hidden="true"></i><span class="grow">${esc(g.label)}${pivot === 'experience' && g.type === 'cca' ? ' <span class="gtag">CCA</span>' : ''}</span><b>${g.entries.length}</b></a>`).join('')}</nav>`;
  const rows = list.length ? `<div class="rrows">${list.map(e => readerRow(e, href({g:gkey, e:e.id}), cur && e.id === cur.id)).join('')}</div>`
    : `<p class="muted">No ${fw.name} entries ${sel ? 'here' : ''} yet.</p>`;
  const left = `${jswitch(kind)}<div class="lstick">
    <section class="jhead"><div class="grow"><h1>${fw.name} journal</h1><p class="meta">${kind === 'grow' ? 'Gift · Rise · Own · Watch' : 'Acknowledge · Connect · Test'}</p></div>
      <a class="btn acc" href="${sel ? newHref(sel) : '#/write/' + kind}">${icon('plus')} New entry</a></section>
    <div class="sortby"><span id="sortLbl">Sort by</span><div class="seg" role="group" aria-labelledby="sortLbl">${PIVOTS.map(([k, l]) => `<a class="${pivot === k ? 'on' : ''}" href="${href({p:k})}" ${pivot === k ? 'aria-current="true"' : ''}>${l}</a>`).join('')}</div>${viewSw}</div>
    ${!total && pivot === 'experience' && !myExperiences().length ? `<div class="notice">Add your subjects and CCA in <a href="#/settings">Settings</a>, and they will appear here as bookmarks.</div>` : ''}
    ${index}
    <span class="mini">${sel ? esc(sel.label) : 'All entries'}${list.length ? ' · ' + plural(list.length, 'entry', 'entries') : ''}</span>
    ${rows}
  </div>`;
  let right;
  if (cur){ const P = entryParts(cur, f); right = P.banner + P.words + P.feedback; }
  else if (sel) right = `<section class="card reader-empty"><h2>${esc(sel.label)}</h2><p class="muted">No ${fw.name} entries here yet.${pivot === 'experience' ? ` Write one after your next ${fw.id === 'grow' ? 'learning experience' : sel.type === 'cca' ? 'session' : sel.type === 'subject' ? 'lesson' : 'activity'}.` : ''}</p>${pivot === 'experience' ? `<a class="btn acc" href="${newHref(sel)}">${icon('plus')} New ${fw.name} entry for ${esc(sel.label)}</a>` : ''}</section>`;
  else right = `<section class="card reader-empty"><h2>Your ${fw.name} journal is empty</h2>
    <p class="muted">${kind === 'grow' ? 'Write a GROW entry after any learning experience: a lesson, a CCA session or a camp day. Two or three sentences for each question is enough.' : 'Write an ACT entry when you get feedback on your work: a marked piece, a comment from your coach, or a note from a friend.'}</p>
    <ol class="fwsteps">${fw.steps.map(st => `<li><span class="medal ${st.colour}" aria-hidden="true">${st.letter}</span><div><b>${st.title}</b><span>${st.qs.map(x => x.q).join(' ')}</span></div></li>`).join('')}</ol>
    <a class="btn acc" href="#/write/${kind}">${icon('plus')} Write your first ${fw.name} entry</a></section>`;
  frame({left, right, split:'minmax(0,2fr) minmax(0,3fr)'}, 'journals', {wide:true, key:'journal:' + kind});
  if (cur){
    wireEntry(cur, f, () => renderJournal(kind));
    const r = $('.leaf.r'); if (r && r.getBoundingClientRect().top < 0) r.scrollIntoView({block:'start'});
    const on = $('.rrow.on'); if (on && on.scrollIntoViewIfNeeded) on.scrollIntoViewIfNeeded(false);
  }
}

/* ---------- sharing: who sees what. Nothing is shared by default. ---------- */
function renderSharing(){
  const list = adults();
  const card = a => {
    const secs = sectionsOf(a); const unsent = unsentFor(a); const sink = a.sink && a.sink.kind && a.sink.kind !== 'none' ? (a.sink.kind === 'msforms' ? 'Microsoft Form' : 'Google Form') : 'email or Teams';
    return `<section class="card adult" data-a="${esc(a.id)}">
      <div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin:0">${esc(a.name)}</h2><p class="tiny" style="margin:2px 0 0">${esc(a.role)}${a.groupLabel ? ' · ' + esc(a.groupLabel) : ''} · sends by ${sink}</p></div>${a.group ? '' : a.staff ? `<a class="btn small ghost" href="#/settings?s=expCard">Change</a>` : `<button class="btn small ghost danger" data-remove="${esc(a.id)}">${icon('trash')} Remove</button>`}</div>
      <span class="flabel" style="margin-top:12px">What ${esc(a.name)} can see</span>
      <div class="chips">${SECTIONS.map(([k, l]) => `<button type="button" class="chip ${secs.includes(k) ? 'on' : ''}" data-sec="${k}" aria-pressed="${secs.includes(k)}">${secs.includes(k) ? icon('eye') : icon('lock')}${esc(l)}</button>`).join('')}</div>
      ${a.group || (a.staff && a.teaches.length) ? `<span class="flabel" style="margin-top:12px">Which entries</span><div class="seg" role="group" aria-label="Which entries">${(a.group ? [['group', `Only ${a.groupLabel || 'this group'}`], ['all', 'All my entries']] : [['teaches', `Only ${a.teaches.join(', ')}`], ['all', 'All my entries']]).map(([k, l]) => `<button type="button" data-scope="${k}" class="${scopeOf(a) === k ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:12px;justify-content:space-between"><span class="tiny">${secs.length ? (unsent.length ? `${plural(unsent.length, 'item')} not sent yet` : 'Up to date') : 'Nothing shared'}</span>${unsent.length ? `<button class="btn small" data-send="${esc(a.id)}">${icon('send')} Send ${unsent.length} new</button>` : ''}</div>
    </section>`;
  };
  frame(leaves(`
    <section class="hero"><h1>Sharing</h1><p class="meta">Each adult sees only what you open to them, and only when you send.</p>${more('GROW and ACT share whole entries. A domain shares your levels, the I can statements you have started or secured with the quotes that back them, and your look across. Teachers reply with notes in the margin, and can confirm the top level.')}</section>
    ${list.length ? list.map(card).join('') : `<section class="card flat"><p class="muted">No adults yet. Add your teacher below, with their school email, or use a group code from them (Settings, Groups).</p></section>`}<!--leaf-->
    <section class="card"><h2>Add a teacher or another adult</h2>
      <form id="addAdult" class="two">
        <label class="f"><span>Name</span><input class="in" name="name" maxlength="60" required placeholder="e.g. Ms Lim"></label>
        <label class="f"><span>Email</span><input class="in" name="email" type="email" maxlength="120" placeholder="name@moe.edu.sg" autocapitalize="none" autocorrect="off" spellcheck="false"></label>
        <label class="f"><span>Role</span><select class="in" name="role">${['Teacher','Mentor','Counsellor','CCA coach','Year head','Other'].map(r => `<option>${r}</option>`).join('')}</select></label>
        <div class="f" style="align-self:end"><button class="btn" type="submit">${icon('plus')} Add</button></div>
      </form>
      <p class="tiny">You send by email or Teams.</p>
    </section>
    <section class="card flat"><h2>Got a reply?</h2><p class="muted">Tap its link, or paste the email.</p><button type="button" class="btn sec" id="shPaste">${icon('mail')} Paste from an email</button></section>
  `, 'minmax(0,3fr) minmax(0,2fr)'), 'settings', {wide:true});
  $$('.adult').forEach(card => {
    const a = adultById(card.dataset.a);
    $$('[data-sec]', card).forEach(b => b.onclick = () => { const arr = me.shares.sections[b.dataset.sec]; const i = arr.indexOf(a.id); if (i >= 0) arr.splice(i, 1); else arr.push(a.id); saveDb(); renderSharing(); });
    $$('[data-scope]', card).forEach(b => b.onclick = () => { me.shares.scope[a.id] = b.dataset.scope; saveDb(); renderSharing(); });
    const s = $('[data-send]', card); if (s) s.onclick = () => sendSheet(a);
    const r = $('[data-remove]', card); if (r) r.onclick = () => { delete me.shares.adults[a.id]; for (const k of Object.keys(me.shares.sections)) me.shares.sections[k] = me.shares.sections[k].filter(x => x !== a.id); saveDb(); renderSharing(); };
  });
  $('#shPaste').onclick = pasteDialog;
  $('#addAdult').onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target); const name = String(f.get('name') || '').trim(); if (!name) return; const id = 'm:' + uid(); me.shares.adults[id] = {id, name, email:String(f.get('email') || '').trim().toLowerCase(), role:String(f.get('role') || 'Teacher')}; saveDb(); toast(`${name} added. Choose what they can see.`); renderSharing(); };
}

/* ---------- pieces shared by setup and settings ---------- */
// the student's CCAs, kept as one line ("Football, Choir")
function ccasOf(){ return String((me.experiences || {}).cca || '').split(/\s*,\s*/).filter(Boolean); }
function setCcas(list){ const seen = new Set(); me.experiences.cca = list.map(n => String(n || '').trim()).filter(n => n && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).join(', '); }
const outsideAll = s => !!(s.outside && s.levels && s.outside.length === s.levels.length);
/* The subjects Beatty offers at the student's Sec level, by group, with any of the student's own
   subjects that are not on the list (kept from an earlier year, or taken elsewhere). */
function addUsualSubjects(){ const x = me.experiences; for (const n of usualSubjects(me.level)) if (!x.subjects.some(sb => sameSubject(sb, n))) x.subjects.push(n); saveDb(); }
function subjectPicker(attr, check){
  const x = me.experiences;
  if (!me.level) return `<p class="tiny" style="margin:0 0 8px">Choose your Sec level first: your subjects depend on it.${(location.hash || '').startsWith('#/settings') ? ' <a href="#/settings?s=me">Choose it in Me</a>' : ''}</p>`;
  const offered = subjectsFor(me.level); const has = n => x.subjects.includes(n);
  const own = x.subjects.filter(n => !offered.some(o => sameSubject(o.name, n)));
  const usual = usualSubjects(me.level); const lacksUsual = usual.some(n => !x.subjects.some(sb => sameSubject(sb, n)));
  const usualBtn = lacksUsual ? `<div class="usual"><button type="button" class="btn small sec" data-usual="${attr}">${icon('check')} Start with the usual subjects for Sec ${me.level}</button><p class="tiny gnote">Then remove what you do not take, and add your Mother Tongue.</p></div>` : '';
  const chip = (n, note) => `<button type="button" class="chip ${has(n) ? 'on' : ''}" data-${attr}="${esc(n)}" aria-pressed="${has(n)}">${check && has(n) ? icon('check') : ''}<span>${esc(n)}${note ? ` <em>${note}</em>` : ''}</span></button>`;
  return usualBtn + subjectGroups(me.level).map((g, i) => `<span class="mini" id="sg${attr}${i}">${esc(g.group)}</span><div class="chips" role="group" aria-labelledby="sg${attr}${i}">${g.subjects.map(s => chip(s.name, outsideAll(s) ? 'outside school' : '')).join('')}</div>${g.note ? `<p class="tiny gnote">${esc(g.note)}</p>` : ''}`).join('')
    + (own.length ? `<span class="mini" id="sg${attr}own">Your own</span><div class="chips" role="group" aria-labelledby="sg${attr}own">${own.map(n => chip(n)).join('')}</div><p class="tiny gnote">Not on Beatty's list for Sec ${me.level}. Tap one to remove it.</p>` : '');
}
// one CCA, chosen from the school's list (the gate before a first entry)
function ccaSelect(id){
  const cur = ccasOf()[0] || ''; const k = n => n.toLowerCase() === cur.toLowerCase(); const listed = ccaNames().some(k);
  return `<label class="f" style="margin-top:12px"><span>My CCA</span><select class="in" id="${id}"><option value="">None yet</option>${cur && !listed ? `<option selected>${esc(cur)}</option>` : ''}${ccaList().map(g => `<optgroup label="${esc(g.group)}">${g.names.map(n => `<option ${k(n) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
}
function experiencesEditor(){
  const x = me.experiences; const mine = ccasOf(); const names = ccaNames();
  const ownCca = mine.filter(n => !names.some(m => m.toLowerCase() === n.toLowerCase()));
  const onCca = n => mine.some(m => m.toLowerCase() === n.toLowerCase());
  const ccaChip = n => `<button type="button" class="chip ${onCca(n) ? 'on' : ''}" data-cca="${esc(n)}" aria-pressed="${onCca(n)}">${onCca(n) ? icon('check') : ''}${esc(n)}</button>`;
  const tiers = nexusFor(me.level); const nxMine = x.others.filter(o => o.type === 'nexus').map(o => o.name);
  const nxLabels = tiers.flatMap(t => t.modules.map(m => m.label));
  const nxChip = m => { const on = nxMine.includes(m.label); return `<button type="button" class="chip ${on ? 'on' : ''}" data-nx="${esc(m.label)}" aria-pressed="${on}">${on ? icon('check') : ''}${esc(m.label)}</button>`; };
  const lv = x.subjects.map(sb => ({sb, offer:subjectOffer(sb, me.level)})).filter(r => r.offer && r.offer.levels && r.offer.levels.length);
  const others = x.others.map((o, i) => ({o, i})).filter(({o}) => !(o.type === 'nexus' && nxLabels.includes(o.name)));
  return `<section class="card" id="expCard"><h2>My experiences</h2>
    <p class="tiny" style="margin-top:0">These become bookmarks in your GROW and ACT journals, and the first choices when you write. Pick only what you take.</p>
    <span class="flabel">My subjects${me.level ? ` <small style="display:inline;font-weight:400">(Sec ${me.level}, ${me.level >= 3 ? 'Upper' : 'Lower'} Sec)</small>` : ''}</span>
    ${subjectPicker('subj', true)}
    ${lv.length ? `<span class="flabel" style="margin-top:12px">Level of demand <small style="display:inline;font-weight:400">(optional)</small></span><div class="slevels">${lv.map(({sb, offer}) => offer.levels.length === 1
      ? `<div class="slv"><span>${esc(sb)}</span><span class="lvonly">${offer.levels[0]} only</span></div>`
      : `<label class="slv"><span>${esc(sb)}</span><select class="in" data-slv="${esc(sb)}" aria-label="Level of demand for ${esc(sb)}"><option value="">Not set</option>${offer.levels.map(g => `<option value="${g}" ${(x.levels || {})[sb] === g ? 'selected' : ''}>${g}${(offer.outside || []).includes(g) ? ', outside school' : ''}</option>`).join('')}</select></label>`).join('')}</div><p class="tiny" style="margin:4px 0 0">The coach pitches its questions to the level you take each subject at.</p>` : ''}
    <form class="row" id="addSubj" style="margin-top:8px"><input class="in grow" name="s" maxlength="60" aria-label="Another subject" placeholder="Another subject, if yours is not listed"><button class="btn sec small" type="submit">${icon('plus')} Add</button></form>
    <span class="flabel" style="margin-top:16px">My CCA</span>
    ${ccaList().map((g, i) => `<span class="mini" id="cg${i}">${esc(g.group)}</span><div class="chips" role="group" aria-labelledby="cg${i}">${g.names.map(ccaChip).join('')}</div>`).join('')}
    ${ownCca.length ? `<span class="mini" id="cgown">Your own</span><div class="chips" role="group" aria-labelledby="cgown">${ownCca.map(ccaChip).join('')}</div>` : ''}
    <form class="row" id="addCca" style="margin-top:8px"><input class="in grow" name="c" maxlength="60" aria-label="Another CCA" placeholder="Another CCA, if yours is not listed" autocapitalize="words"><button class="btn sec small" type="submit">${icon('plus')} Add</button></form>
    ${teacherPicks()}
    ${tiers.length ? `<span class="flabel" style="margin-top:16px">NEXUS@BTY</span>${tiers.map((t, i) => `<span class="mini" id="ng${i}">${esc(t.id + ' ' + t.name)} · ${esc(t.who)}</span><div class="chips" role="group" aria-labelledby="ng${i}">${t.modules.map(nxChip).join('')}</div>`).join('')}` : ''}
    <span class="flabel" style="margin-top:16px">Other experiences</span>
    ${others.length ? `<ul class="groups">${others.map(({o, i}) => `<li><div class="grow"><b>${esc(o.name)}</b> <span class="tag">${esc(typeLabel(o.type))}</span></div><button class="btn small ghost" data-dropx="${i}" aria-label="Remove ${esc(o.name)}">${icon('trash')}</button></li>`).join('')}</ul>` : '<p class="tiny" style="margin:0 0 8px">Camps, competitions, service, leadership: add them as they happen, or straight from a new entry.</p>'}
    <form class="row" id="addOther"><select class="in" name="t" style="width:auto" aria-label="Type of experience">${CONTEXT_TYPES.filter(c => !['subject', 'cca', 'nexus'].includes(c.id)).map(c => `<option value="${c.id}">${esc(c.label)}</option>`).join('')}</select><input class="in grow" name="n" maxlength="60" aria-label="Name of the experience" placeholder="e.g. Sec 2 camp"><button class="btn sec small" type="submit">${icon('plus')} Add</button></form>
  </section>`;
}
function teacherPicks(){
  const head = `<span class="flabel" style="margin-top:16px" id="tpHead">Who teaches you?</span>`;
  if (!staffList().length) return head + `<p class="tiny" id="tpNone" style="margin:0">Ask your teacher for the school link to pick your teachers.</p>`;
  const opts = (list, cur, label = t => t.name) => {
    const gone = cur && !list.some(t => t.email === cur.email);
    return `<option value="">Not chosen</option>${list.map(t => `<option value="${esc(t.email)}" ${cur && cur.email === t.email ? 'selected' : ''}>${esc(label(t))}</option>`).join('')}${gone ? `<option value="${esc(cur.email)}" selected>${esc(cur.name || cur.email)} (no longer on the school list)</option>` : ''}`; };
  const row = (kind, name) => { const list = staffFor(kind, name), cur = pickedFor(kind, name);
    if (!list.length && !cur) return `<div class="slv"><span>${esc(name)}</span><span class="lvonly">None on the school list</span></div>`;
    return `<label class="slv"><span>${esc(name)}</span><select class="in" data-tpick="${kind}|${esc(name)}" aria-label="Your ${esc(name)} teacher">${opts(list, cur)}</select></label>`; };
  const subs = me.experiences.subjects, ccas = ccasOf();
  const all = staffList().slice().sort((a, b) => (b.form ? 1 : 0) - (a.form ? 1 : 0) || byStaffName(a, b));
  return head + `<p class="tiny" style="margin:0 0 8px">From the school’s staff list (${esc(fmtDate(db.staff.at))}). Nothing is shared with a teacher until you choose to share.</p>
    <div class="slevels" id="tpicks" role="group" aria-labelledby="tpHead">${subs.map(n => row('subject', n)).join('')}${ccas.map(n => row('cca', n)).join('')}
    <label class="slv"><span>Form teacher</span><select class="in" data-tpick="form|" aria-label="Your form teacher">${opts(all, pickedFor('form'), t => t.form ? `${t.name} (${t.form})` : t.name)}</select></label></div>
    ${!subs.length && !ccas.length ? `<p class="tiny" style="margin:6px 0 0">Choose your subjects and CCA above to pick their teachers.</p>` : ''}`;
}
function wireExperiences(rerender){
  const x = me.experiences;
  $$('[data-tpick]').forEach(sel => sel.onchange = () => { const [kind, name] = sel.dataset.tpick.split('|'); const T = me.teachers; const t = staffByEmail(sel.value);
    const val = sel.value ? {email:sel.value, name:t ? t.name : ((pickedFor(kind, name) || {}).name || '')} : null;
    if (kind === 'form') T.form = val; else { const map = kind === 'cca' ? T.ccas : T.subjects; for (const k of Object.keys(map)) if (kind === 'cca' ? k.toLowerCase() === name.toLowerCase() : sameSubject(k, name)) delete map[k]; if (val) map[name] = val; }
    saveDb(); toast(val ? `${val.name || 'Teacher'} is your ${kind === 'form' ? 'form teacher' : name + ' teacher'}.` : 'Choice cleared.'); });
  const again = sel => { const y = window.scrollY; rerender(); window.scrollTo(0, y); const nb = sel && $(sel); if (nb) nb.focus(); };
  $$('[data-usual]').forEach(b => b.onclick = () => { addUsualSubjects(); toast('Added. Remove what you do not take, and add your Mother Tongue.', 4200); again('[data-subj]'); });
  $$('[data-subj]').forEach(b => b.onclick = () => { const s = b.dataset.subj; const i = x.subjects.indexOf(s); if (i >= 0) x.subjects.splice(i, 1); else x.subjects.push(s); saveDb(); again(`[data-subj="${CSS.escape(s)}"]`); });
  $('#addSubj').onsubmit = ev => { ev.preventDefault(); const v = canonSubject(String(new FormData(ev.target).get('s') || '')); if (!v) return; if (!x.subjects.some(s => sameSubject(s, v))) x.subjects.push(v); saveDb(); rerender(); };
  $$('[data-cca]').forEach(b => b.onclick = () => { const n = b.dataset.cca; const mine = ccasOf(); setCcas(mine.some(m => m.toLowerCase() === n.toLowerCase()) ? mine.filter(m => m.toLowerCase() !== n.toLowerCase()) : [...mine, n]); saveDb(); again(`[data-cca="${CSS.escape(n)}"]`); });
  $('#addCca').onsubmit = ev => { ev.preventDefault(); const v = String(new FormData(ev.target).get('c') || '').trim(); if (!v) return; const known = ccaNames().find(n => n.toLowerCase() === v.toLowerCase()); setCcas([...ccasOf(), known || v]); saveDb(); rerender(); };
  $$('[data-nx]').forEach(b => b.onclick = () => { const n = b.dataset.nx; const i = x.others.findIndex(o => o.type === 'nexus' && o.name === n); if (i >= 0) x.others.splice(i, 1); else x.others.push({type:'nexus', name:n}); saveDb(); again(`[data-nx="${CSS.escape(n)}"]`); });
  $$('[data-slv]').forEach(sel => sel.onchange = () => { x.levels = x.levels || {}; if (sel.value) x.levels[sel.dataset.slv] = sel.value; else delete x.levels[sel.dataset.slv]; saveDb(); });
  $$('[data-dropx]').forEach(b => b.onclick = () => { x.others.splice(+b.dataset.dropx, 1); saveDb(); rerender(); });
  $('#addOther').onsubmit = ev => { ev.preventDefault(); const f = new FormData(ev.target); const n = String(f.get('n') || '').trim(); if (!n) return; x.others.push({type:String(f.get('t') || 'other'), name:n}); saveDb(); rerender(); };
}
// a new Sec level redraws the experiences card: its subjects and NEXUS modules follow the level
function expRefresh(rerender){ return () => { const c = $('#expCard'); if (!c) return; c.outerHTML = experiencesEditor(); wireExperiences(rerender); }; }
/* The view (four looks), its colour, and light or dark. Nothing on the page changes but its look. */
function lookPicker(){
  const p = me.prefs;
  return `<span class="flabel" id="lookLbl">View</span><div class="looks" role="group" aria-labelledby="lookLbl">${LOOKS.map(l => `<button type="button" class="lookopt lk-${l.id}${p.look === l.id ? ' on' : ''}" data-lk="${l.id}" aria-pressed="${p.look === l.id}"><i class="lkprev" aria-hidden="true"><b></b><b></b><b></b></i><span><b>${l.label}</b><small>${l.help}</small></span></button>`).join('')}</div>
    <span class="flabel" style="margin-top:14px">Colour</span><div class="swatches">${COVERS.map(c => `<button type="button" class="sw ${p.colour === c.id ? 'on' : ''}" data-col="${c.id}" style="--c:${c.c}" aria-label="${c.label}" aria-pressed="${p.colour === c.id}"></button>`).join('')}</div>
    <span class="flabel" style="margin-top:14px" id="thLbl">Theme</span><div class="seg" role="group" aria-labelledby="thLbl">${[['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button type="button" data-th="${k}" class="${p.theme === k ? 'on' : ''}" aria-pressed="${p.theme === k}">${l}</button>`).join('')}</div>`;
}
function wireLook(){
  const pick = (sel, key, attr) => $$(`[${sel}]`).forEach(b => b.onclick = () => { me.prefs[key] = b.getAttribute(sel); saveDb(); applyPrefs(); $$(`[${sel}]`).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
  pick('data-lk', 'look'); pick('data-col', 'colour'); pick('data-th', 'theme');
}

/* ---------- settings ---------- */
function milestonesCard(){
  // what is kept, plus anything reached since Home last looked; nothing unreached is listed
  const now = milestonesNow(); const all = Object.assign({}, Object.fromEntries(Object.entries(now).map(([k, m]) => [k, {at:m.at || Date.now(), detail:fragment(m.detail || '', 140)}])), me.milestones || {});
  const list = Object.entries(all).filter(([id]) => MILESTONES[id]).sort((a, b) => a[1].at - b[1].at);
  return `<section class="card" id="miles"><h2>My milestones</h2><p class="muted">Kept here quietly, for you. They are not shared with anyone, and there are no points.</p>
    ${list.length ? `<ul class="miles">${list.map(([id, m]) => `<li>${icon('star')}<span><b>${MILESTONES[id]}</b><small>${esc(fmtDate(m.at))}${m.detail ? ' · ' + esc(m.detail) : ''}</small></span></li>`).join('')}</ul>` : '<p class="tiny">Your first one comes with your first entry.</p>'}</section>`;
}
const REMIND_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clockWords = hm => { const [h, m] = String(hm || '').split(':').map(Number); return `${h % 12 || 12}.${String(m || 0).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
/* ---------- V2: goals ----------
   Four kinds: a subject grade (last result to next result), a competency (an I can statement to secure), a CCA skill,
   and the student's own. Each has up to three steps and dated checkpoints. Goals stay on this device: they are in the
   backup, never in what is shared. */
let goalDraft = null;
function goalsOf(){ return me.goals || (me.goals = []); }
function goalById(id){ return goalsOf().find(g => g.id === id) || null; }
function subjectLevel(name){
  const lv = (me.experiences && me.experiences.levels) || {}; const k = Object.keys(lv).find(x => sameSubject(x, name));
  if (k && GRADE_SCALES[String(lv[k]).slice(0, 2)]) return String(lv[k]).slice(0, 2);
  const off = name ? subjectOffer(name, me.level) : null; const ls = off && off.levels ? off.levels.filter(l => GRADE_SCALES[l]) : [];
  return ls.length === 1 ? ls[0] : '';
}
function goalKindLabel(k){ return (GOAL_KINDS.find(x => x[0] === k) || [k, 'Goal'])[1]; }
function goalTitle(g){
  if (g.kind === 'grade') return g.now && g.target ? `${g.subject}: ${gradeLabel(g.level, g.now)} to ${gradeLabel(g.level, g.target)}` : g.target ? `${g.subject}: ${gradeLabel(g.level, g.target)}` : (g.subject || 'A subject grade');
  if (g.kind === 'comp'){ const s = statementById(g.sid); return s ? s.text.replace(/\.$/, '') : 'A competency'; }
  return g.title || 'My goal';
}
function goalWhen(g){
  const r = g.kind === 'grade' ? (g.result === 'other' ? (g.resultName || 'Another assessment') : ((RESULTS.find(x => x[0] === g.result) || [])[1] || '')) : '';
  return [r, g.by ? fmtDay(goalDate(g.by)) : ''].filter(Boolean).join(', ');
}
const HOW_FAR = 'How far is far? One grade up from your last result is within reach for most; two is a stretch. Both are fine. You choose.';
function gradeGapLine(level, now, tg){ const t = gradeGap(level, now, tg); return t ? `<p class="tiny coachgap">${esc(t)}</p>` : ''; }
/* 5.1: a goal's steps, checked back. Each week's step is asked about for six days, until the next week's takes its place. */
const STEP_ASK_FOR = 6 * 864e5;
function goalStepsDue(now = Date.now()){
  const today = dayStart(now), out = [];
  for (const g of goalsOf()) if (!g.done) (g.steps || []).forEach((s, i) => {
    if (!String(s || '').trim() || isIfThen(s)) return;
    const d = stepCheckDay(s, g.created || now, now); if (d == null || today - d > STEP_ASK_FOR) return;
    const key = i + ':' + ymd(d); if ((g.stepChecks || {})[key]) return;
    out.push({g, i, step:s, day:d, key});
  });
  return out.sort((a, b) => a.day - b.day);
}
function stepAsk(x, labelId){ return `<div class="seg" role="group" aria-labelledby="${labelId}">${[['yes', 'Yes'], ['partly', 'Partly'], ['no', 'Not this week']].map(([k, l]) => `<button type="button" data-gstepans="${esc(x.g.id)}|${x.i}|${ymd(x.day)}|${k}">${l}</button>`).join('')}</div>`; }
function wireStepAnswers(){
  $$('[data-gstepans]').forEach(b => b.onclick = () => {
    const [gid, i, day, a] = b.dataset.gstepans.split('|'); const g = goalById(gid); if (!g) return;
    g.stepChecks = Object.assign({}, g.stepChecks, {[i + ':' + day]:{answer:a, at:Date.now()}}); g.updated = Date.now(); saveDb();
    toast(a === 'yes' ? 'Noted on your goal.' : a === 'partly' ? 'Partly counts. Your next entry can say what got in the way.' : 'Noted. Next week is a fresh go.', 3600);
    setTimeout(route, 400);
  });
}
/* The weeks so far for one step: a filled dot for yes, half for partly, a ring for not that week or not answered. */
function stepWeeks(g, i, s){
  const d0 = stepCheckDay(s, g.created || Date.now()); if (d0 == null) return '';
  const days = [3, 2, 1, 0].map(k => addDays(d0, -7 * k)).filter(d => d > dayStart(g.created || 0));
  const ans = d => ((g.stepChecks || {})[i + ':' + ymd(d)] || {}).answer;
  const word = a => a === 'yes' ? 'yes' : a === 'partly' ? 'partly' : a === 'no' ? 'not that week' : 'not answered';
  return `<span class="gwk"><small aria-hidden="true">Weeks so far</small><span class="rdots gweeks" role="img" aria-label="${esc('Weeks so far: ' + days.map(d => word(ans(d))).join(', '))}">${days.map(d => { const a = ans(d); return `<i class="${a === 'yes' ? 'on' : a === 'partly' ? 'part' : ''}"></i>`; }).join('')}</span></span>`;
}
/* Write about a goal: a GROW entry that names it, on the goal's subject or CCA. */
function goalWriteHref(g, extra = ''){
  const x = g.kind === 'grade' && g.subject ? 'subject:' + g.subject : g.kind === 'cca' && g.cca ? 'cca:' + g.cca : '';
  return '#/write/grow?g=' + encodeURIComponent(g.id) + (x ? '&x=' + encodeURIComponent(x) : '') + extra;
}
function goalNext(g){ return (g.checks || []).filter(c => !c.done && c.date).sort((a, b) => goalDate(a.date) - goalDate(b.date))[0] || null; }
function goalSoon(g){ const c = goalNext(g); return c ? goalDate(c.date) : g.by ? goalDate(g.by) : Infinity; }
function goalCard(g){
  const c = goalNext(g); const ticks = (g.checks || []).length;
  return `<li class="goal${g.done ? ' done' : ''}"><a href="#/goals/${esc(g.id)}"><span class="kicker">${esc(goalKindLabel(g.kind))}</span><b>${esc(goalTitle(g))}</b>
    <small>${esc([goalWhen(g) ? 'By ' + goalWhen(g) : '', c ? `Next: ${c.text}, ${fmtDay(goalDate(c.date))}` : '', ticks ? `${(g.checks || []).filter(x => x.done).length} of ${ticks} checkpoints` : ''].filter(Boolean).join(' · '))}</small></a></li>`;
}
function renderGoals(){
  const {parts, q} = hashParts(); const id = parts[2] || '';
  if (id === 'new') return renderGoalForm(q.get('k'), q.get('e'));
  if (id === 'calendar') return renderCalendar();
  if (id === 'coach') return renderCoach();
  if (id) return renderGoal(id);
  const live = goalsOf().filter(g => !g.done).sort((a, b) => goalSoon(a) - goalSoon(b)); const done = goalsOf().filter(g => g.done);
  frame(`
    <section class="hero"><h1>Goals</h1>${goalsSwitch('goals')}<p class="meta">Where you are, and where you are going next.</p>
      <div class="row"><a class="btn" href="#/goals/new" id="gNew">${icon('plus')} New goal</a></div></section>
    ${live.length ? `<section class="card"><ul class="goals">${live.map(goalCard).join('')}</ul></section>`
      : `<section class="card flat"><p class="muted" style="margin:0">No goals yet. Start with one: a subject, a competency, your CCA, or your own.</p></section>`}
    ${done.length ? `<section class="card flat"><details class="more"><summary>Done (${done.length})</summary><ul class="goals">${done.map(goalCard).join('')}</ul></details></section>` : ''}
  `, 'goals', {key:'goals'});
}
function renderGoalForm(kind, editId){
  const old = editId ? goalById(editId) : null;
  if (!goalDraft || goalDraft._for !== (editId || 'new:' + (kind || ''))) goalDraft = old ? Object.assign(JSON.parse(JSON.stringify(old)), {_for:editId}) : {_for:'new:' + (kind || ''), kind:kind || '', steps:['', '', ''], checks:[]};
  const d = goalDraft; kind = d.kind;
  if (!kind){
    frame(`<section class="hero"><a class="backlink" href="#/goals">${icon('back')} Goals</a><h1>New goal</h1><p class="meta">What kind of goal?</p></section>
      <section class="card gdoorcard"><a class="gdoor" href="#/goals/coach?m=meaning" id="gCoach">${icon('spark')}<span><b>Help me find a goal that matters to me</b><small>A few questions, then a draft you can change</small></span></a>
        ${goalsOf().some(g => !g.done && smartCheck(g).open.length) ? `<details class="more"><summary>Help me make a goal SMART</summary><ul class="gsmartlist">${goalsOf().filter(g => !g.done && smartCheck(g).open.length).map(g => `<li><a href="#/goals/coach?m=smart&g=${esc(g.id)}">${esc(goalTitle(g))}</a></li>`).join('')}</ul></details>` : ''}</section>
      <h2 class="cweek">Or set it yourself</h2><section class="card"><div class="gkinds">${GOAL_KINDS.map(([k, l, h]) => `<a class="gkind" href="#/goals/new?k=${k}"><b>${esc(l)}</b><small>${esc(h)}</small></a>`).join('')}</div></section>`, 'goals', {key:'goals:new'});
    return;
  }
  const field = (label, html, help) => `<label class="f"><span>${label}</span>${html}${help ? `<small>${help}</small>` : ''}</label>`;
  const chips = (list, attr) => `<div class="chips">${list.map(t => `<button type="button" class="chip" ${attr}="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  let body = '';
  if (kind === 'grade'){
    const subs = myExperiences().filter(x => x.type === 'subject').map(x => x.name);
    if (!d.subject && subs.length) d.subject = subs[0];
    if (!d.level) d.level = subjectLevel(d.subject) || 'G3';
    const scale = GRADE_SCALES[d.level]; if (d.now && !scale.includes(d.now)) d.now = ''; if (d.target && !gradeChoices(d.level, d.now).includes(d.target)) d.target = '';
    body = `${subs.length ? field('Subject', `<select class="in" id="gSubject">${subs.map(s => `<option ${sameSubject(s, d.subject) ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`) : field('Subject', `<input class="in" id="gSubjectText" value="${esc(d.subject || '')}" maxlength="60" placeholder="Which subject?">`)}
      <div class="f"><span class="flabel" id="gLvL">Level</span><div class="seg" role="group" aria-labelledby="gLvL">${['G3', 'G2', 'G1'].map(l => `<button type="button" data-glevel="${l}" class="${d.level === l ? 'on' : ''}" aria-pressed="${d.level === l}">${l}</button>`).join('')}</div><small>${esc(GRADE_NAMES[d.level])}</small></div>
      ${field('Your last result', `<select class="in" id="gNow"><option value="">Choose</option>${scale.map(g => `<option value="${g}" ${d.now === g ? 'selected' : ''}>${esc(gradeLabel(d.level, g))}</option>`).join('')}</select>`)}
      ${d.now ? field('The result you want next', `<select class="in" id="gTarget"><option value="">Choose</option>${gradeChoices(d.level, d.now).map(g => `<option value="${g}" ${d.target === g ? 'selected' : ''}>${esc(gradeLabel(d.level, g))}</option>`).join('')}</select>`) + gradeGapLine(d.level, d.now, d.target) + more(HOW_FAR)
        : '<div class="f"><span class="flabel">The result you want next</span><small>Choose your last result first.</small></div>'}
      <div class="f"><span class="flabel" id="gResL">When</span><div class="seg wrap" role="group" aria-labelledby="gResL">${RESULTS.map(([k, l]) => `<button type="button" data-gresult="${k}" class="${d.result === k ? 'on' : ''}" aria-pressed="${d.result === k}">${esc(l)}</button>`).join('')}</div></div>
      ${d.result === 'other' ? field('Which assessment', `<input class="in" id="gResName" value="${esc(d.resultName || '')}" maxlength="60" placeholder="e.g. Science practical test">`) : ''}`;
  } else if (kind === 'comp'){
    const comps = COMPETENCIES.filter(c => strandsOf(STMT_SET, c.id).length);
    const cur = d.sid ? statementById(d.sid) : null; const comp = d._comp != null ? d._comp : cur ? cur.comp : '';
    const list = comp ? myStatements().concat(otherStatements()).filter(s => s.comp === comp) : [];
    body = `${field('Competency', `<select class="in" id="gComp"><option value="">Choose a competency</option>${comps.map(c => `<option value="${c.id}" ${comp === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>`)}
      ${field('I can statement', `<select class="in" id="gSid" ${comp ? '' : 'disabled'}><option value="">${comp ? 'Choose one' : 'Choose a competency first'}</option>${list.map(s => `<option value="${esc(s.id)}" ${d.sid === s.id ? 'selected' : ''}>${esc(s.text)}${s.band !== myBand() ? ' (' + (s.band === 'upper' ? 'stretch' : 'earlier ground') + ')' : ''}</option>`).join('')}</select>`)}`;
  } else {
    const ccas = myExperiences().filter(x => x.type === 'cca').map(x => x.name);
    if (kind === 'cca' && !d.cca && ccas.length) d.cca = ccas[0];
    const presets = kind === 'cca' ? (CCA_PRESETS[ccaGroup(d.cca)] || CCA_PRESETS.Clubs) : OWN_PRESETS;
    body = `${kind === 'cca' ? (ccas.length > 1 ? field('CCA', `<select class="in" id="gCca">${ccas.map(c => `<option ${c === d.cca ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`) : field('CCA', `<input class="in" id="gCcaText" value="${esc(d.cca || '')}" maxlength="60" placeholder="Your CCA">`)) : ''}
      <div class="f"><span class="flabel">Start from</span>${chips(presets, 'data-gpreset')}</div>
      ${field('Your goal', `<input class="in" id="gTitle" value="${esc(d.title || '')}" maxlength="90" placeholder="In your own words">`)}
      ${field('Where you are now <small style="display:inline">(optional)</small>', `<input class="in" id="gNowText" value="${esc(d.nowText || '')}" maxlength="90">`)}
      ${field('Where you want to be <small style="display:inline">(optional)</small>', `<input class="in" id="gToText" value="${esc(d.toText || '')}" maxlength="90">`)}`;
  }
  const steps = [0, 1, 2].map(i => `<input class="in" data-gstep="${i}" value="${esc((d.steps || [])[i] || '')}" maxlength="90" aria-label="Step ${i + 1}" placeholder="${i === 0 ? 'What will you do each week?' : 'Another step (optional)'}">`).join('');
  frame(`<section class="hero"><a class="backlink" href="${old ? '#/goals/' + esc(old.id) : '#/goals/new'}">${icon('back')} ${old ? 'Back' : 'Kinds'}</a><h1>${old ? 'Edit goal' : esc(goalKindLabel(kind))}</h1>${d._coached ? '<p class="meta">Your draft, from your answers. Change anything, then set it.</p>' : ''}</section>
    <section class="card goalform">${body}
      ${field('Why it matters <small style="display:inline">(optional)</small>', `<input class="in" id="gWhy" maxlength="120" value="${esc(d.why || '')}">`)}
      ${field('By <small style="display:inline">(optional)</small>', `<input class="in" id="gBy" type="date" value="${esc(d.by || '')}">`)}
      <div class="f"><span class="flabel">Steps</span><div class="gsteps-in">${steps}</div>${chips(STEP_PRESETS[kind] || [], 'data-gsteppre')}</div>
      <p class="tiny" id="gMsg" role="alert"></p>
      <div class="row"><button type="button" class="btn" id="gSave">${icon('check')} ${old ? 'Save' : 'Set this goal'}</button><a class="linkbtn" href="${old ? '#/goals/' + esc(old.id) : '#/goals'}">Cancel</a></div>
      <p class="tiny">Only you see your goals, unless you choose to share.</p></section>`, 'goals', {key:'goals:form'});
  wireGoalForm(old);
}
function wireGoalForm(old){
  const d = goalDraft; const keep = fn => { const y = window.scrollY; fn(); renderGoalForm(d.kind, old && old.id); window.scrollTo(0, y); };
  const val = id => ($('#' + id) || {}).value;
  const collectGoal = () => {
    if (val('gSubjectText') !== undefined) d.subject = val('gSubjectText').trim();
    for (const [id, k] of [['gResName', 'resultName'], ['gTitle', 'title'], ['gNowText', 'nowText'], ['gToText', 'toText'], ['gCcaText', 'cca'], ['gBy', 'by'], ['gWhy', 'why']]) if (val(id) !== undefined) d[k] = val(id).trim();
    d.steps = $$('[data-gstep]').map(i => i.value.trim());
  };
  const on = (id, fn) => { const el = $('#' + id); if (el) el.onchange = () => { collectGoal(); keep(() => fn(el.value)); const f = $('#' + id); if (f) f.focus(); }; };   // the focus stays where the student was
  on('gSubject', v => { d.subject = v; d.level = subjectLevel(v) || d.level; });
  on('gNow', v => { d.now = v; if (d.target && !gradeChoices(d.level, v).includes(d.target)) d.target = ''; });   // the student names the target: none is chosen for them
  on('gTarget', v => { d.target = v; });
  on('gComp', v => { d._comp = v; d.sid = ''; });
  on('gSid', v => { d.sid = v; });
  on('gCca', v => { d.cca = v; });
  $$('[data-glevel]').forEach(b => b.onclick = () => { collectGoal(); keep(() => { if (d.level !== b.dataset.glevel){ d.level = b.dataset.glevel; d.now = ''; d.target = ''; } }); });
  $$('[data-gtarget]').forEach(b => b.onclick = () => { collectGoal(); keep(() => { d.target = b.dataset.gtarget; }); });
  $$('[data-gresult]').forEach(b => b.onclick = () => { collectGoal(); keep(() => { d.result = b.dataset.gresult; }); });
  $$('[data-gpreset]').forEach(b => b.onclick = () => { collectGoal(); keep(() => { d.title = b.dataset.gpreset; }); });
  $$('[data-gsteppre]').forEach(b => b.onclick = () => { collectGoal(); keep(() => { const i = d.steps.findIndex(s => !s); if (i >= 0) d.steps[i] = b.dataset.gsteppre; else d.steps[2] = b.dataset.gsteppre; }); });
  $('#gSave').onclick = () => {
    collectGoal();
    const miss = d.kind === 'grade' ? (!d.subject ? 'Choose a subject.' : !d.now ? 'Choose your last result.' : !d.target ? 'Choose the result you want next.' : '') : d.kind === 'comp' ? (!d.sid ? 'Choose an I can statement.' : '') : (!d.title ? 'Write your goal, or start from one above.' : '');
    if (miss){ $('#gMsg').textContent = miss; return; }
    const g = Object.assign({}, d); delete g._for; delete g._comp; delete g._coached; g.steps = (g.steps || []).filter(Boolean).slice(0, 3);
    g.updated = Date.now();
    if (old){ const i = goalsOf().findIndex(x => x.id === old.id); goalsOf()[i] = Object.assign(old, g); }
    else { g.id = uid(); g.created = g.updated; g.checks = g.checks || []; goalsOf().push(g); }
    saveDb(); goalDraft = null; toast(old ? 'Saved.' : 'Goal set.'); location.hash = '#/goals/' + (old ? old.id : g.id);
  };
}
function renderGoal(id){
  const g = goalById(id); if (!g){ location.hash = '#/goals'; return; }
  const checks = (g.checks || []).slice().sort((a, b) => (goalDate(a.date) || Infinity) - (goalDate(b.date) || Infinity));
  const nowTo = g.kind === 'grade' ? `<p class="gnowto"><span><small>Last result</small><b>${esc(gradeLabel(g.level, g.now))}</b></span>${icon('arrow')}<span><small>Next result</small><b>${esc(gradeLabel(g.level, g.target))}</b></span></p>`
    : (g.nowText || g.toText) ? `<p class="gnowto"><span><small>Now</small><b>${esc(g.nowText || '…')}</b></span>${icon('arrow')}<span><small>Next</small><b>${esc(g.toText || '…')}</b></span></p>` : '';
  const sec = g.kind === 'comp' && statementById(g.sid) ? statementStatus(me.entries, statementById(g.sid)) : null;
  const due = g.done ? [] : goalStepsDue().filter(x => x.g.id === g.id);
  const stepsHtml = (g.steps || []).length ? `<h2>What you will do</h2><ul class="gsteps-list">${g.steps.map((s, i) => { const d = due.find(x => x.i === i); return `<li><span class="gstep">${esc(s)}</span>${isIfThen(s) ? '' : stepWeeks(g, i, s)}${d ? `<div class="gstepask"><p class="tiny" id="gsq${i}">Did you do it, ${esc(fmtDay(d.day))}?</p>${stepAsk(d, 'gsq' + i)}</div>` : ''}</li>`; }).join('')}</ul>` : '';
  const linked = me.entries.filter(e => e.goal === g.id).sort((a, b) => b.created - a.created);
  frame(`<section class="hero"><a class="backlink" href="#/goals">${icon('back')} Goals</a><p class="kicker">${esc(goalKindLabel(g.kind))}${g.kind === 'grade' ? ' · ' + esc(g.level) : g.kind === 'cca' && g.cca ? ' · ' + esc(g.cca) : ''}</p><h1>${esc(goalTitle(g))}</h1>
      ${goalWhen(g) ? `<p class="meta">By ${esc(goalWhen(g))}</p>` : ''}${g.done ? `<p class="pill lv">Done${g.doneAt ? ' · ' + esc(fmtDay(g.doneAt)) : ''}</p>` : ''}</section>
    <section class="card">${stepsHtml}${nowTo}${g.why ? `<p class="gwhy"><small>Why it matters</small>${esc(g.why)}</p>` : ''}${smartRow(g)}
      ${sec ? `<p class="tiny">${sec.secured ? 'Secured.' : esc(sec.missing || 'Not started yet.')} <a href="#/c/${esc(statementById(g.sid).comp)}">See the statement</a></p>` : ''}</section>
    <section class="card"><h2>Your entries for this goal</h2>
      ${linked.length ? `<ul class="glinked">${linked.map(e => `<li><a href="#/entry/${esc(e.id)}">${esc(FRAMEWORKS[e.kind].name)} · ${esc(fmtDay(e.created))}${e.topic ? ' · ' + esc(e.topic) : ''}</a></li>`).join('')}</ul>` : '<p class="muted">None yet. A GROW or ACT entry can name this goal.</p>'}
      <a class="btn small sec" href="${goalWriteHref(g)}" id="gWrite">${icon('edit')} Write about this goal</a></section>
    <section class="card"><h2>Checkpoints</h2>
      ${checks.length ? `<ul class="gchecks">${checks.map(c => `<li><label><input type="checkbox" data-gcheck="${esc(c.id)}" ${c.done ? 'checked' : ''}><span>${esc(c.text)}${c.date ? ` <small>${esc(fmtDay(goalDate(c.date)))}</small>` : ''}</span></label><button type="button" class="linkbtn" data-gdelcheck="${esc(c.id)}" aria-label="Remove ${esc(c.text)}">${icon('trash')}</button></li>`).join('')}</ul>` : '<p class="muted">Small steps on the way, with a date. Tick them as you go.</p>'}
      <div class="gaddcheck"><input class="in" id="gCheckText" maxlength="80" placeholder="e.g. Redo the WA1 paper" aria-label="New checkpoint"><input class="in" id="gCheckDate" type="date" aria-label="Its date"><button type="button" class="btn small sec" id="gCheckAdd">${icon('plus')} Add</button></div></section>
    ${g.kind === 'grade' && !g.done ? `<section class="card flat"><h2>Got your result?</h2><div class="row"><select class="in" id="gGot" aria-label="Your result"><option value="">Choose your result</option>${GRADE_SCALES[g.level].map(x => `<option value="${x}">${esc(gradeLabel(g.level, x))}</option>`).join('')}</select><button type="button" class="btn small" id="gGotSave">Record it</button></div></section>` : ''}
    ${g.got ? `<section class="card flat"><p>Result: <b>${esc(gradeLabel(g.level, g.got))}</b>. ${gradeIndex(g.level, g.got) <= gradeIndex(g.level, g.target) ? 'You reached your goal.' : 'Not this time.'}</p><div class="row"><a class="btn small" href="${goalWriteHref(g, '&r=1')}" id="gReflect">${icon('edit')} What helped? What will you change?</a><a class="btn small sec" href="#/goals/new?k=grade" id="gAgain">${icon('plus')} Next goal from here</a></div></section>` : ''}
    <div class="row gactions"><a class="btn small sec" href="#/goals/new?k=${esc(g.kind)}&e=${esc(g.id)}">${icon('edit')} Edit</a><button type="button" class="btn small sec" id="gDone">${g.done ? 'Not done yet' : `${icon('check')} Mark as done`}</button><button type="button" class="linkbtn" id="gDel">Delete</button></div>
  `, 'goals', {key:'goal:' + id});
  const save = (msg) => { g.updated = Date.now(); saveDb(); if (msg) toast(msg); route(); };
  wireStepAnswers();
  $$('[data-gcheck]').forEach(b => b.onchange = () => { const c = g.checks.find(x => x.id === b.dataset.gcheck); if (c){ c.done = b.checked; c.doneAt = b.checked ? Date.now() : null; save(b.checked ? 'Ticked.' : ''); } });
  $$('[data-gdelcheck]').forEach(b => b.onclick = () => { g.checks = g.checks.filter(x => x.id !== b.dataset.gdelcheck); save('Removed.'); });
  $('#gCheckAdd').onclick = () => { const t = $('#gCheckText').value.trim(); if (!t){ $('#gCheckText').focus(); return; } g.checks = g.checks || []; g.checks.push({id:uid(), text:t, date:$('#gCheckDate').value || '', done:false}); save('Checkpoint added.'); };
  $('#gDone').onclick = () => { g.done = !g.done; g.doneAt = g.done ? Date.now() : null; save(g.done ? 'Marked as done.' : ''); };
  $('#gDel').onclick = () => { dialog(`<h2>Delete this goal?</h2><p>${esc(goalTitle(g))}</p><div class="row"><button type="button" class="btn" id="gDelYes">Delete</button><button type="button" class="btn ghost" id="gDelNo">Keep it</button></div>`);
    $('#gDelYes').onclick = () => { me.goals = goalsOf().filter(x => x.id !== g.id); markGone(g.id); saveDb(); closeDialog(); toast('Deleted.'); location.hash = '#/goals'; }; $('#gDelNo').onclick = closeDialog; };
  const gs = $('#gGotSave'); if (gs) gs.onclick = () => { const v = $('#gGot').value; if (!v) return; g.got = v; g.gotAt = Date.now(); if (gradeIndex(g.level, v) <= gradeIndex(g.level, g.target)){ g.done = true; g.doneAt = Date.now(); } save('Result recorded.'); };
  const ag = $('#gAgain'); if (ag) ag.onclick = ev => { ev.preventDefault(); goalDraft = {_for:'new:grade', kind:'grade', subject:g.subject, level:g.level, now:g.got, target:'', steps:['', '', ''], checks:[]}; location.hash = '#/goals/new?k=grade'; };
}
/* ---------- V4: the goal coach ----------
   Two doors: find a goal that matters (why first, then where I am, what might get in the way and an if then plan for it, what I will try), or make a
   goal SMART (one question for each letter it lacks). At most five questions, any skipped, then a draft to edit. */
let coachState = null;
function smartRow(g){
  const s = smartCheck(g);
  return `<div class="smart"><span class="sr">SMART: ${['S', 'M', 'A', 'R', 'T'].map(k => `${SMART_NAMES[k]} ${s[k] ? 'yes' : 'not yet'}`).join(', ')}.</span>${['S', 'M', 'A', 'R', 'T'].map(k => `<span class="sl${s[k] ? ' on' : ''}" aria-hidden="true" title="${SMART_NAMES[k]}">${k}</span>`).join('')}${s.open.length && !g.done ? `<a class="btn small sec" href="#/goals/coach?m=smart&g=${esc(g.id)}" id="gSmart">Make it SMART</a>` : ''}</div>`;
}
function coachSteps(cs){ if (cs.m === 'smart'){ const g = goalById(cs.g); return g ? smartCheck(g).open.filter(k => !(k === 'M' && ['grade', 'comp'].includes(g.kind))) : []; } return ['area', 'why', 'now', 'block', 'try']; }   // a grade's or a statement's M comes with its S
function coachChips(list, key, cur){ return `<div class="chips" role="group">${list.map(([v, l]) => `<button type="button" class="chip${cur === v ? ' on' : ''}" aria-pressed="${cur === v}" data-ca="${esc(key)}|${esc(v)}">${esc(l)}</button>`).join('')}</div>`; }
function coachQuestion(key, cs, g){
  const a = cs.a; const field = (label, html) => `<label class="f"><span>${label}</span>${html}</label>`;
  const area = cs.m === 'smart' ? g.kind : (a.area || 'own');
  const own = '<small style="display:inline">(optional)</small>', ideas = '<span class="flabel">Or start from one of these</span>';
  // a grade the student names, from the whole scale up from the last result; then how far that is, said plainly, with no advice
  const gradePick = (level, now, cur) => field('The result you want next', `<select class="in" id="cTarget"><option value="">Choose</option>${gradeChoices(level, now).map(x => `<option value="${x}" ${cur === x ? 'selected' : ''}>${esc(gradeLabel(level, x))}</option>`).join('')}</select>`);
  const gap = gradeGapLine, howFar = more(HOW_FAR);
  if (key === 'area') return {q:'What is the goal about?', html:coachChips([['grade', 'A subject'], ['comp', 'A competency'], ['cca', 'My CCA'], ['own', 'Something else']], 'area', a.area)};
  if (key === 'why' || key === 'R') return {q:'Why does it matter to you?', hint:'This is what keeps you going.', html:field('In your own words', `<input class="in" id="cWhy" maxlength="120" value="${esc(a.why || (g && g.why) || '')}">`) + ideas + coachChips(COACH_WHY.map(w => [w, w]), 'why', a.why)};
  if (key === 'block'){   // what might get in the way next time, then an if then plan for it
    const obs = String(a.blockText || '').trim();
    return {q:'What might get in the way next time?', hint:'Then plan for it.', html:field('In your own words', `<input class="in" id="cBlock" maxlength="90" value="${esc(obs)}">`) + ideas + coachChips(COACH_BLOCKS, 'block', a.block)
      + `<div id="cThenWrap"${obs && obs !== COACH_NONE ? '' : ' hidden'}><label class="f"><span id="cThenLab">${esc(thenLabel(obs))}</span><input class="in" id="cThen" maxlength="90" value="${esc(a.then || '')}"></label>${ideas}${coachChips(coachThens(area, a.block).map(t => [t, t]), 'then', a.then)}</div>`};
  }
  if (key === 'try') return {q:'What will you try, and on which day?', html:field('In your own words', `<input class="in" id="cTry" maxlength="90" value="${esc(a.try || '')}">`) + ideas + coachChips(coachTries(area, a.block).map(t => [t, t]), 'try', a.try) + `<span class="flabel">Day</span>` + coachChips(COACH_DAYS.map(d => [d, d.slice(0, 3)]), 'day', a.day)};
  if (key === 'now'){
    if (area === 'grade'){
      const subs = myExperiences().filter(x => x.type === 'subject').map(x => x.name); if (!a.subject && subs.length) a.subject = subs[0];
      if (!a.level) a.level = subjectLevel(a.subject) || 'G3';
      return {q:'Where are you now, and where do you want to get to?', html:(subs.length ? field('Subject', `<select class="in" id="cSubject">${subs.map(s => `<option ${sameSubject(s, a.subject) ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>`) : field('Subject', `<input class="in" id="cSubjectText" maxlength="60" value="${esc(a.subject || '')}">`))
        + `<span class="flabel">Level</span>` + coachChips(['G3', 'G2', 'G1'].map(l => [l, l]), 'level', a.level)
        + field('Your last result', `<select class="in" id="cNow"><option value="">Choose</option>${GRADE_SCALES[a.level].map(x => `<option value="${x}" ${a.now === x ? 'selected' : ''}>${esc(gradeLabel(a.level, x))}</option>`).join('')}</select>`)
        + (a.now ? gradePick(a.level, a.now, a.target) + gap(a.level, a.now, a.target) + howFar : '')};
    }
    if (area === 'comp'){
      const comps = COMPETENCIES.filter(c => strandsOf(STMT_SET, c.id).length); const list = a.comp ? myStatements().concat(otherStatements()).filter(s => s.comp === a.comp) : [];
      return {q:'Which I can statement?', html:field('Competency', `<select class="in" id="cComp"><option value="">Choose</option>${comps.map(c => `<option value="${c.id}" ${a.comp === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>`)
        + field('Statement', `<select class="in" id="cSid" ${a.comp ? '' : 'disabled'}><option value="">${a.comp ? 'Choose one' : 'Choose a competency first'}</option>${list.map(s => `<option value="${esc(s.id)}" ${a.sid === s.id ? 'selected' : ''}>${esc(s.text)}</option>`).join('')}</select>`)};
    }
    const ccas = myExperiences().filter(x => x.type === 'cca').map(x => x.name); if (area === 'cca' && !a.cca && ccas.length) a.cca = ccas[0];
    const presets = area === 'cca' ? (CCA_PRESETS[ccaGroup(a.cca)] || CCA_PRESETS.Clubs) : OWN_PRESETS;
    return {q:area === 'cca' ? 'What do you want to get better at?' : 'What do you want to change or get better at?', html:(area === 'cca' ? (ccas.length > 1 ? field('CCA', `<select class="in" id="cCca">${ccas.map(c => `<option ${c === a.cca ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>`) : field('CCA', `<input class="in" id="cCcaText" maxlength="60" value="${esc(a.cca || '')}">`)) : '')
      + field('In your own words', `<input class="in" id="cTitle" maxlength="90" value="${esc(a.title || '')}">`) + ideas + coachChips(presets.map(t => [t, t]), 'title', a.title) + field(`Where you are now ${own}`, `<input class="in" id="cNowText" maxlength="90" value="${esc(a.nowText || '')}">`)};
  }
  // the SMART path: one question for each open letter
  if (key === 'S'){
    if (g.kind === 'grade'){
      const now = a.now || g.now;
      return {q:'What result would you be proud of next time?', html:(g.now ? '' : field('Your last result', `<select class="in" id="cNow"><option value="">Choose</option>${(GRADE_SCALES[g.level] || []).map(x => `<option value="${x}" ${now === x ? 'selected' : ''}>${esc(gradeLabel(g.level, x))}</option>`).join('')}</select>`))
        + (now ? gradePick(g.level, now, a.target) + gap(g.level, now, a.target) + howFar : '<p class="tiny">Choose your last result first.</p>')};
    }
    return {q:'Say exactly what you will be able to do.', html:field('The goal', `<input class="in" id="cTitle" maxlength="90" value="${esc(a.title || g.title || '')}">`)};
  }
  if (key === 'M') return {q:'How will you know you got there?', html:field('What you will see', `<input class="in" id="cToText" maxlength="90" value="${esc(a.toText || g.toText || '')}" placeholder="e.g. all eight drills, in time, with no stops">`)};
  if (key === 'A'){
    if (g.kind === 'grade'){
      const now = a.now || g.now, tg = a.target || g.target; const n = now && tg ? gradeIndex(g.level, now) - gradeIndex(g.level, tg) : 0;
      if (n > 2){   // a big jump: ask what would make it reachable; the student names any first step
        const between = (GRADE_SCALES[g.level] || []).filter(x => gradeIndex(g.level, x) < gradeIndex(g.level, now) && gradeIndex(g.level, x) > gradeIndex(g.level, tg));
        return {q:`${gradeLabel(g.level, now)} to ${gradeLabel(g.level, tg)} is ${n} grades up. What would make it within reach?`, html:coachChips([['step', 'A first step on the way'], ['keep', 'Keep it, and plan the steps']], 'achieve', a.achieve)
          + (a.achieve === 'step' ? field('Which grade first?', `<select class="in" id="cFirst"><option value="">Choose</option>${between.map(x => `<option value="${x}" ${a.first === x ? 'selected' : ''}>${esc(gradeLabel(g.level, x))}</option>`).join('')}</select>`) : '')};
      }
      return {q:'Can you reach it by your date, with steady work?', html:coachChips([['keep', 'Yes, I can'], ['unsure', 'Not sure yet']], 'achieve', a.achieve)};
    }
    return {q:'Can you do this by your date, with steady work?', html:coachChips([['yes', 'Yes, I can'], ['smaller', 'Make it smaller']], 'achieve', a.achieve) + (a.achieve === 'smaller' ? field('A smaller goal', `<input class="in" id="cTitle" maxlength="90" value="${esc(a.title || g.title || '')}">`) : '')};
  }
  if (key === 'T'){ const tp = termPos(Date.now()); const end = tp.inTerm ? ymd(termsFor(tp.year)[tp.term - 1].end) : ''; return {q:'By when?', html:coachChips([...(end ? [[end, 'End of this term']] : []), [ymd(addDays(Date.now(), 14)), 'In two weeks'], [ymd(addDays(Date.now(), 30)), 'In a month']], 'by', a.by) + field('Or a day', `<input class="in" id="cBy" type="date" value="${esc(a.by || '')}">`)}; }
  return {q:'', html:''};
}
function thenLabel(obs){ return `If ${lcStart(String(obs || '').trim().replace(/^if\s+/i, ''))}, then I will…`; }
function coachCollect(){
  const a = coachState.a; const v = id => { const el = $('#' + id); return el ? el.value.trim() : undefined; };
  for (const [id, k] of [['cWhy', 'why'], ['cSubject', 'subject'], ['cSubjectText', 'subject'], ['cNow', 'now'], ['cComp', 'comp'], ['cSid', 'sid'], ['cCca', 'cca'], ['cCcaText', 'cca'], ['cTitle', 'title'], ['cNowText', 'nowText'], ['cToText', 'toText'], ['cBy', 'by'], ['cTarget', 'target'], ['cTry', 'try'], ['cFirst', 'first'], ['cBlock', 'blockText'], ['cThen', 'then']]){ const x = v(id); if (x !== undefined && (x || k !== 'by')) a[k] = x; }
  if (a.block && (COACH_BLOCKS.find(x => x[0] === a.block) || [])[1] !== a.blockText) a.block = '';   // own words in place of an idea
}
function renderCoach(){
  const {q} = hashParts(); const m = q.get('m') === 'smart' ? 'smart' : 'meaning'; const gid = q.get('g') || '';
  if (!coachState || coachState.m !== m || coachState.g !== gid) coachState = {m, g:gid, i:0, a:{}, steps:null};
  const cs = coachState; const g = gid ? goalById(gid) : null;
  if (m === 'smart' && !g){ location.hash = '#/goals'; return; }
  if (!cs.steps) cs.steps = coachSteps(cs).slice(0, 5);   // the limit: never more than five questions
  if (cs.i >= cs.steps.length) return coachFinish();
  const key = cs.steps[cs.i]; const Q = coachQuestion(key, cs, g); const last = cs.i + 1 >= cs.steps.length;
  frame(`<section class="hero"><a class="backlink" href="${g ? '#/goals/' + esc(g.id) : '#/goals/new'}">${icon('back')} ${g ? 'Back to the goal' : 'New goal'}</a><p class="kicker">Question ${cs.i + 1} of ${cs.steps.length}</p><h1 id="coachQ">${esc(Q.q)}</h1>${Q.hint ? `<p class="meta">${esc(Q.hint)}</p>` : ''}</section>
    <section class="card coachstep" aria-labelledby="coachQ">${Q.html}
      <div class="row coachnav"><button type="button" class="btn" id="coachNext">${icon('arrow')} ${last ? (m === 'smart' ? 'Done' : 'Draft my goal') : 'Next'}</button><button type="button" class="linkbtn" id="coachSkip">Skip</button>${m === 'meaning' && !last ? '<button type="button" class="linkbtn" id="coachDraft">Draft my goal now</button>' : ''}</div></section>`, 'goals', {key:'coach:' + m + ':' + cs.i});
  const redraw = () => { coachCollect(); renderCoach(); };
  $$('[data-ca]').forEach(b => b.onclick = () => {
    const i = b.dataset.ca.indexOf('|'); const k = b.dataset.ca.slice(0, i), val = b.dataset.ca.slice(i + 1);
    coachCollect(); cs.a[k] = cs.a[k] === val && !['area', 'level'].includes(k) ? '' : val;
    if (k === 'why') cs.a.why = cs.a[k]; if (k === 'level'){ cs.a.now = ''; } if (k === 'by' && $('#cBy')) $('#cBy').value = cs.a.by || '';
    if (k === 'title' && $('#cTitle')) $('#cTitle').value = cs.a.title || '';
    if (k === 'block'){ cs.a.blockText = cs.a.block ? (COACH_BLOCKS.find(x => x[0] === cs.a.block) || [])[1] : ''; if (cs.a.block === 'none') cs.a.then = ''; }
    renderCoach();
  });
  // a last result or a chosen grade redraws what follows, and keeps the focus where the student was
  // the if then line follows the student's own words as they type, with nothing redrawn under their next tap
  { const cb = $('#cBlock'); if (cb) cb.oninput = () => { const t = cb.value.trim(), w = $('#cThenWrap'); if (w) w.hidden = !t || t === COACH_NONE; const l = $('#cThenLab'); if (l) l.textContent = thenLabel(t); }; }
  for (const id of ['cNow', 'cTarget']){ const el = $('#' + id); if (el) el.onchange = () => { coachCollect(); const lv = m === 'smart' ? g.level : cs.a.level; if (id === 'cNow' && cs.a.target && !gradeChoices(lv, cs.a.now).includes(cs.a.target)) cs.a.target = ''; renderCoach(); const f = $('#' + id); if (f) f.focus(); }; }
  for (const id of ['cSubject', 'cComp', 'cCca']){ const el = $('#' + id); if (el) el.onchange = () => { if (id === 'cSubject'){ coachCollect(); cs.a.level = subjectLevel(el.value) || cs.a.level; cs.a.now = ''; renderCoach(); } else if (id === 'cComp'){ coachCollect(); cs.a.sid = ''; renderCoach(); } else redraw(); }; }
  $('#coachNext').onclick = () => { coachCollect(); cs.i++; renderCoach(); };
  $('#coachSkip').onclick = () => { cs.i++; renderCoach(); };
  const dn = $('#coachDraft'); if (dn) dn.onclick = () => { coachCollect(); cs.i = cs.steps.length; renderCoach(); };
  const first = $('.coachstep .chip, .coachstep .in'); if (first) first.focus();
}
function coachFinish(){
  const cs = coachState; coachState = null;
  if (cs.m === 'meaning'){
    const d = draftGoal(cs.a); goalDraft = Object.assign({_for:'new:' + d.kind, checks:[], _coached:true}, d, {steps:[...(d.steps || []), '', '', ''].slice(0, 3)});
    location.hash = '#/goals/new?k=' + d.kind; if (location.hash === '#/goals/new?k=' + d.kind) route(); return;
  }
  const g = goalById(cs.g); if (!g){ location.hash = '#/goals'; return; } const a = cs.a;
  if (a.now && !g.now && GRADE_SCALES[g.level] && GRADE_SCALES[g.level].includes(a.now)) g.now = a.now;
  const scale = GRADE_SCALES[g.level] || [];
  if (a.target && scale.includes(a.target)) g.target = a.target;
  if (a.achieve === 'keep' || a.achieve === 'yes') g.sure = true;
  if (a.achieve === 'step' && scale.includes(a.first)){ g.target = a.first; g.sure = true; }   // the first step the student named
  if (a.achieve === 'smaller' && a.title){ g.title = a.title; g.sure = true; }
  if (a.title && g.kind !== 'grade' && g.kind !== 'comp') g.title = a.title;
  if (a.toText) g.toText = a.toText; if (a.why) g.why = a.why; if (a.by) g.by = a.by;
  g.updated = Date.now(); saveDb();
  const open = smartCheck(g).open; toast(open.length ? `Still open: ${open.map(k => SMART_NAMES[k]).join(', ')}.` : 'Your goal is SMART now.', 4200);
  location.hash = '#/goals/' + g.id;
}

/* ---------- V3: the calendar ----------
   One calendar for the T in SMART: the student's own events (an assessment, a CCA event, something else), goals'
   checkpoints and By dates, and the days plans name. Four views: coming up, a week, a month, and by goal. The Log
   cannot send notifications, so reminders go to the student's own calendar as a file. */
const EVENT_TYPES = [['assessment', 'Assessment'], ['cca', 'CCA'], ['other', 'Other']];
const CAL_VIEWS = [['list', 'Coming up'], ['week', 'Week'], ['month', 'Month'], ['goal', 'By goal']];
function eventsOf(){ return me.events || (me.events = []); }
const ymd = t => new Date(t).toLocaleDateString('en-CA');
function goalsSwitch(on){ return `<nav class="seg gswitch" aria-label="Goals and calendar"><a href="#/goals" class="${on === 'goals' ? 'on' : ''}"${on === 'goals' ? ' aria-current="page"' : ''}>Goals</a><a href="#/goals/calendar" class="${on === 'calendar' ? 'on' : ''}"${on === 'calendar' ? ' aria-current="page"' : ''}>Calendar</a></nav>`; }
function calItems(){
  const out = [];
  for (const ev of eventsOf()) out.push({key:'e:' + ev.id, kind:'event', type:ev.type || 'other', title:ev.title, date:ev.date, time:ev.time || '', goal:ev.goal || '', id:ev.id});
  for (const g of goalsOf()) if (!g.done){
    for (const c of (g.checks || [])) if (c.date) out.push({key:'c:' + g.id + ':' + c.id, kind:'check', title:c.text, date:c.date, goal:g.id, done:!!c.done});
    if (g.by) out.push({key:'b:' + g.id, kind:'by', title:goalTitle(g), date:g.by, goal:g.id});
  }
  const since = Date.now() - 30 * 864e5;
  for (const e of me.entries) if (e.created >= since && e.kind !== 'across' && String(planOf(e) || '').trim()){
    const pc = (me.planChecks || {})[e.id]; if (pc && (pc.answer === 'yes' || pc.answer === 'partly')) continue;
    const due = planDue(planOf(e), e.created); if (due) out.push({key:'p:' + e.id, kind:'plan', title:planOf(e), date:ymd(due), eid:e.id});
  }
  return out.sort((a, b) => (a.date + (a.time || '99')).localeCompare(b.date + (b.time || '99')));
}
const CAL_TAG = {check:'Checkpoint', by:'Goal', plan:'Plan'};
function calTag(it){ return it.kind === 'event' ? (EVENT_TYPES.find(x => x[0] === it.type) || [0, 'Other'])[1] : CAL_TAG[it.kind]; }
function weekLabel(w){ const tp = termPos(addDays(w, 2)); return `${tp.inTerm ? `Term ${tp.term} · Week ${tp.week} · ` : ''}from ${fmtDay(w)}`; }
function calRow(it, showDay){
  const t = goalDate(it.date); const g = it.goal ? goalById(it.goal) : null;
  const href = it.kind === 'plan' ? '#/entry/' + it.eid : it.goal && it.kind !== 'event' ? '#/goals/' + it.goal : '';
  const label = `<span class="ctag t-${esc(it.kind === 'event' ? it.type : it.kind)}">${esc(calTag(it))}</span> <b>${esc(it.title)}</b>${it.time ? ` <small>${esc(clockWords(it.time))}</small>` : ''}${g && it.kind === 'event' ? ` <small>· ${esc(goalTitle(g))}</small>` : ''}`;
  return `<li class="crow${it.done ? ' done' : ''}">${showDay ? `<span class="cday" aria-hidden="true"><b>${new Date(t).getDate()}</b><small>${new Date(t).toLocaleDateString('en-SG', {weekday:'short'})}</small></span>` : ''}
    <div class="cbody">${showDay ? `<span class="sr">${esc(fmtDay(t))}: </span>` : ''}${it.kind === 'event' ? `<button type="button" class="cev" data-cev="${esc(it.id)}">${label}</button>` : href ? `<a href="${href}">${label}</a>` : label}</div></li>`;
}
function renderCalendar(){
  const {q} = hashParts(); const view = CAL_VIEWS.some(v => v[0] === q.get('v')) ? q.get('v') : 'list';
  const today = ymd(Date.now()); const at = /^\d{4}-\d{2}-\d{2}$/.test(q.get('d') || '') ? q.get('d') : today;
  const items = calItems(); const link = (v, d) => `#/goals/calendar?v=${v}${d ? '&d=' + d : ''}`;
  const nav = (prev, label, next, what) => `<div class="cnav"><a class="btn small ghost" href="${prev}" aria-label="Previous ${what}">${icon('back')}</a><b>${esc(label)}</b><a class="btn small ghost" href="${next}" aria-label="Next ${what}">${icon('arrow')}</a></div>`;
  let body = '';
  if (view === 'list'){
    const up = items.filter(it => it.date >= today && !it.done).slice(0, 40); const weeks = new Map();
    for (const it of up){ const w = weekKey(goalDate(it.date)); if (!weeks.has(w)) weeks.set(w, []); weeks.get(w).push(it); }
    body = up.length ? [...weeks].map(([w, list]) => `<h2 class="cweek">${esc(weekLabel(w))}</h2><ul class="clist">${list.map(it => calRow(it, true)).join('')}</ul>`).join('')
      : '<p class="muted" style="margin:0">Nothing coming up. Add an assessment or a CCA event, or give a goal a date.</p>';
  } else if (view === 'week'){
    const w = weekKey(goalDate(at)); const days = [0, 1, 2, 3, 4, 5, 6].map(i => ymd(addDays(w, i)));
    body = nav(link('week', ymd(addDays(w, -7))), weekLabel(w), link('week', ymd(addDays(w, 7))), 'week') + `<ul class="cdays">${days.map(d => { const list = items.filter(it => it.date === d);
      return `<li class="${d === today ? 'today' : ''}"><h2>${esc(fmtDay(goalDate(d)))}${d === today ? ' <small>Today</small>' : ''}</h2>${list.length ? `<ul class="clist">${list.map(it => calRow(it, false)).join('')}</ul>` : '<p class="tiny">Nothing</p>'}</li>`; }).join('')}</ul>`;
  } else if (view === 'month'){
    const d0 = new Date(goalDate(at)); const start = weekKey(new Date(d0.getFullYear(), d0.getMonth(), 1).getTime());
    const month = d0.toLocaleDateString('en-SG', {month:'long', year:'numeric'}); const cells = Array.from({length:42}, (_, i) => ymd(addDays(start, i)));
    const list = items.filter(it => it.date === at);
    body = nav(link('month', ymd(new Date(d0.getFullYear(), d0.getMonth() - 1, 1))), month, link('month', ymd(new Date(d0.getFullYear(), d0.getMonth() + 1, 1))), 'month')
      + `<div class="cgrid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span class="cgh" aria-hidden="true">${x}</span>`).join('')}${cells.map(d => { const n = items.filter(it => it.date === d).length; const inM = new Date(goalDate(d)).getMonth() === d0.getMonth();
        return `<a class="cgc${inM ? '' : ' out'}${d === today ? ' today' : ''}${d === at ? ' sel' : ''}" href="${link('month', d)}" aria-label="${esc(fmtDay(goalDate(d)))}${n ? ', ' + plural(n, 'item') : ''}"${d === at ? ' aria-current="date"' : ''}><span>${new Date(goalDate(d)).getDate()}</span>${n ? `<i aria-hidden="true">${n}</i>` : ''}</a>`; }).join('')}</div>
      <ul class="cmlist">${cells.filter(d => new Date(goalDate(d)).getMonth() === d0.getMonth()).map(d => [d, items.filter(it => it.date === d).length]).filter(([, n]) => n).map(([d, n]) => `<li><a href="${link('month', d)}"${d === at ? ' aria-current="date"' : ''}>${esc(fmtDay(goalDate(d)))} <small>${plural(n, 'item')}</small></a></li>`).join('') || '<li class="tiny">Nothing this month.</li>'}</ul>
      <h2 class="cweek">${esc(fmtDay(goalDate(at)))}</h2>${list.length ? `<ul class="clist">${list.map(it => calRow(it, false)).join('')}</ul>` : '<p class="tiny">Nothing on this day.</p>'}`;
  } else {
    const gs = goalsOf().filter(g => !g.done);
    body = gs.length ? gs.map(g => { const list = items.filter(it => it.goal === g.id); return `<section class="cgoal"><h2><a href="#/goals/${esc(g.id)}">${esc(goalTitle(g))}</a></h2>${list.length ? `<ul class="clist">${list.map(it => calRow(it, true)).join('')}</ul>` : '<p class="tiny">No dates yet. Add a checkpoint or a By date.</p>'}</section>`; }).join('')
      : '<p class="muted" style="margin:0">No goals yet. <a href="#/goals/new">Set one</a>.</p>';
  }
  const upcoming = items.filter(it => it.date >= today && !it.done);
  frame(`<section class="hero"><h1>Calendar</h1>${goalsSwitch('calendar')}
      <nav class="seg cviews" aria-label="Calendar views">${CAL_VIEWS.map(([k, l]) => `<a href="${link(k, k === view ? q.get('d') : '')}" class="${view === k ? 'on' : ''}"${view === k ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav></section>
    <section class="card cal">${body}</section>
    <section class="card flat"><div class="row"><button type="button" class="btn small" id="cAdd">${icon('plus')} Add to the calendar</button>${upcoming.length ? `<button type="button" class="btn small sec" id="cIcs">${icon('down')} Put these in my calendar</button>` : ''}</div>
      ${more('The Log cannot send notifications. Put these in my calendar saves a file that your phone or laptop calendar opens, with a reminder for each item.')}</section>`, 'goals', {key:'cal:' + view});
  $('#cAdd').onclick = () => eventDialog(null);
  const ci = $('#cIcs'); if (ci) ci.onclick = () => icsOut(upcoming.slice(0, 60));
  $$('[data-cev]').forEach(b => b.onclick = () => eventDialog(eventsOf().find(x => x.id === b.dataset.cev)));
}
function eventDialog(ev){
  const e = ev || {date:ymd(Date.now()), type:'assessment'}; const live = goalsOf().filter(g => !g.done);
  dialog(`<h2>${ev ? 'Edit' : 'Add to the calendar'}</h2>
    <label class="f"><span>What</span><input class="in" id="evTitle" maxlength="80" value="${esc(e.title || '')}" placeholder="e.g. Chemistry WA2"></label>
    <div class="f"><span class="flabel" id="evTypeL">Kind</span><div class="seg" role="group" aria-labelledby="evTypeL">${EVENT_TYPES.map(([k, l]) => `<button type="button" data-evtype="${k}" class="${e.type === k ? 'on' : ''}" aria-pressed="${e.type === k}">${l}</button>`).join('')}</div></div>
    <div class="row2"><label class="f"><span>Day</span><input class="in" id="evDate" type="date" value="${esc(e.date || '')}"></label><label class="f"><span>Time <small style="display:inline">(optional)</small></span><input class="in" id="evTime" type="time" value="${esc(e.time || '')}"></label></div>
    ${live.length ? `<label class="f"><span>For a goal <small style="display:inline">(optional)</small></span><select class="in" id="evGoal"><option value="">None</option>${live.map(g => `<option value="${esc(g.id)}" ${e.goal === g.id ? 'selected' : ''}>${esc(goalTitle(g))}</option>`).join('')}</select></label>` : ''}
    <p class="tiny" id="evMsg" role="alert"></p>
    <div class="row"><button type="button" class="btn" id="evSave">${icon('check')} Save</button>${ev ? `<button type="button" class="btn small sec" id="evIcs">${icon('down')} Put it in my calendar</button><button type="button" class="linkbtn" id="evDel">Delete</button>` : ''}<button type="button" class="linkbtn" id="evCancel">Cancel</button></div>`);
  let type = e.type || 'other';
  $$('[data-evtype]').forEach(b => b.onclick = () => { type = b.dataset.evtype; $$('[data-evtype]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); });
  $('#evCancel').onclick = closeDialog;
  $('#evSave').onclick = () => {
    const title = $('#evTitle').value.trim(), date = $('#evDate').value;
    if (!title || !date){ $('#evMsg').textContent = !title ? 'Say what it is.' : 'Choose a day.'; return; }
    const rec = Object.assign(ev || {id:uid(), created:Date.now()}, {title, date, time:$('#evTime').value || '', type, goal:($('#evGoal') || {}).value || '', updated:Date.now()});
    if (!ev) eventsOf().push(rec); saveDb(); closeDialog(); toast(ev ? 'Saved.' : 'Added.'); route();
  };
  if (ev){
    $('#evDel').onclick = () => { me.events = eventsOf().filter(x => x.id !== ev.id); markGone(ev.id); saveDb(); closeDialog(); toast('Deleted.'); route(); };
    $('#evIcs').onclick = () => icsOut(calItems().filter(it => it.key === 'e:' + ev.id));
  }
  $('#evTitle').focus();
}
async function icsOut(list){
  const url = appUrl() + '#/goals/calendar'; const pre = {check:'Checkpoint: ', by:'Goal: ', plan:'Plan: '};
  const text = icsEvents(list.map(it => ({uid:it.key.replace(/[^a-z0-9]/gi, '') + '.' + me.id, title:(pre[it.kind] || '') + it.title, date:it.date, time:it.time || '', note:'From your E21CC Log', url})));
  const how = await shareFile(list.length === 1 ? 'E21CC Log event.ics' : 'E21CC Log calendar.ics', text, 'text/calendar', 'E21CC Log');
  if (how !== 'cancelled') toast(list.length === 1 ? 'Open the file to add it to your calendar.' : `Open the file to add ${plural(list.length, 'item')} to your calendar.`, 4200);
}
const SETTINGS_SECS = [['me', 'Me', 'user'], ['look', 'Look', 'eye'], ['coach', 'Coach', 'spark'], ['expCard', 'Experiences', 'book'], ['groups', 'Groups', 'users'], ['remind', 'Reminder', 'clock'], ['data', 'Your data', 'down'], ['miles', 'Milestones', 'star'], ['about', 'About', 'note']];
function renderSettings(){
  const p = me.prefs; const c = me.coach; const gs = myGroups(); const relay = relayFor(null); const modes = COACH_MODES();
  const sinkLabel = cfg => cfg && cfg.sink && cfg.sink.kind && cfg.sink.kind !== 'none' ? (cfg.sink.kind === 'msforms' ? 'Microsoft Form' : 'Google Form') : 'no drop box';
  const asked = SETTINGS_SECS.some(x => x[0] === hashParts().q.get('s')); const secOn = asked ? hashParts().q.get('s') : 'me';
  const modeCard = ([k, l, h]) => `<label class="pcard" style="cursor:pointer"><input type="radio" name="cm" value="${k}" ${c.mode === k ? 'checked' : ''} style="width:22px;height:22px;accent-color:var(--cover)"><span><b>${l}</b><small>${h}</small></span></label>`;
  frame(leaves(`
    <section class="hero"><a class="setback" href="#/settings">${icon('arrow')}<span>All settings</span></a><h1>Settings</h1><p class="meta">Your level, your look, your coach.</p>
      <nav class="jumps" aria-label="Jump to">${SETTINGS_SECS.slice(0, 6).map(([id, l]) => `<a href="#" data-jump="${id}">${l}</a>`).join('')}</nav>
      <nav class="snav" aria-label="Settings sections">${SETTINGS_SECS.map(([id, l, ic]) => `<a href="#/settings?s=${id}" class="${secOn === id && (asked || isDesk()) ? 'on' : ''}"${secOn === id && (asked || isDesk()) ? ' aria-current="true"' : ''}>${icon(ic)}<span>${l}</span></a>`).join('')}<a href="#/sharing">${icon('share')}<span>Sharing: who sees what</span></a></nav></section><!--leaf-->
    <section class="card" id="me"><h2>Me</h2>
      <label class="f"><span>Name</span><input class="in" id="sName" value="${esc(me.name)}" maxlength="60"></label>
      ${levelPicker()}
      <label class="f"><span>Title of your log</span><input class="in" id="sTitle" value="${esc(p.title || '')}" maxlength="50" placeholder="E21CC Log"><small>Shown at the top. Leave blank for “E21CC Log”.</small></label>
      <label class="f"><span>Your line</span><input class="in" id="sMotto" value="${esc(p.motto || '')}" maxlength="80" placeholder="A sentence you want to see every day"></label>
      <div class="f"><span class="flabel">Your icon</span>${iconPicker()}</div>
      <label class="f"><span>School email</span><input class="in" id="sEmail" type="email" value="${esc(me.email)}" maxlength="120" placeholder="name@students.edu.sg"><small>Only needed for sharing with teachers. Their notes reach you through it.</small></label>
    </section>
    <section class="card" id="look"><h2>Look</h2>
      ${lookPicker()}
      <span class="flabel" style="margin-top:14px">Highlight colour</span><div class="swatches">${ACCENTS.map(a => `<button type="button" class="sw ${p.accent === a.id ? 'on' : ''}" data-accent="${a.id}" style="--c:${a.c}" aria-label="${a.id}"></button>`).join('')}</div>
      <span class="flabel" style="margin-top:14px" id="sizeLbl">Text size</span><div class="seg" role="group" aria-labelledby="sizeLbl">${[['normal','A'],['large','A+'],['xl','A++']].map(([k, l]) => `<button type="button" data-size="${k}" class="${p.size === k ? 'on' : ''}" aria-label="${k === 'normal' ? 'Normal' : k === 'large' ? 'Large' : 'Extra large'} text">${l}</button>`).join('')}</div>
    </section>
    <section class="card" id="coach"><h2>Coach</h2>
      <span class="flabel">Tone</span>
      <div class="tones">${Object.entries(TONES).map(([k, t]) => `<button type="button" class="tone ${p.tone === k ? 'on' : ''}" data-tone="${k}"><b>${t.label}</b><small>${t.help}</small></button>`).join('')}</div>
      <span class="flabel" style="margin-top:14px">Who reads your entries</span>
      <div class="stack" id="coachMode">${modes.main.map(modeCard).join('')}</div>
      <div id="geminiBox" ${c.mode === 'gemini' ? '' : 'hidden'} class="subpanel">
        <label class="f"><span>Gemini API key</span><input class="in" id="sGKey" type="password" value="${esc(c.geminiKey || '')}" placeholder="Paste the key from Google AI Studio" autocomplete="off" autocapitalize="none" spellcheck="false"><small>Stored only in this browser. Make one at aistudio.google.com, and restrict it to the Generative Language API and this site. For testing by adults: Gemini’s terms do not allow users under 18.</small></label>
        <div class="row"><label class="f grow" style="margin:0"><span>Model</span><select class="in" id="sGModel"><option value="${esc(c.geminiModel || GEMINI_DEFAULT)}">${esc(c.geminiModel || GEMINI_DEFAULT)}</option></select></label><button class="btn sec small" id="sGLoad" style="margin-top:26px">Load models</button></div>
        <p class="tiny" id="sGMsg"></p>
      </div>
      <details style="margin-top:10px" ${['relay','local','key'].includes(c.mode) ? 'open' : ''}><summary>Other options</summary><div class="stack" id="coachMore" style="margin-top:8px">${modes.more.map(modeCard).join('')}</div>
        <div id="coachRelay" ${c.mode === 'relay' ? '' : 'hidden'} class="subpanel">
          <label class="f"><span>Coach link</span><input class="in" id="sRelay" value="${esc(c.relayUrl || '')}" placeholder="${esc((relay && relay.url) || 'https://…workers.dev')}"></label>
          <label class="f"><span>Class token</span><input class="in" id="sToken" value="${esc(c.token || '')}" placeholder="${relay && relay.token ? 'Provided by your group' : 'From your teacher'}"></label>
        </div>
        <div id="coachKey" ${c.mode === 'key' ? '' : 'hidden'} class="subpanel">
          <label class="f"><span>Anthropic API key</span><input class="in" id="sKey" type="password" value="${esc(c.key || '')}" placeholder="sk-ant-…" autocomplete="off"></label>
          <label class="f"><span>Model</span><select class="in" id="sModel">${[['claude-opus-5','Claude Opus 5'],['claude-sonnet-5','Claude Sonnet 5'],['claude-haiku-4-5','Claude Haiku 4.5']].map(([v, l]) => `<option value="${v}" ${c.model === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        </div></details>
      <label class="check" id="autoRow" style="margin-top:8px" ${c.mode === 'builtin' ? 'hidden' : ''}><input type="checkbox" id="sAuto" ${c.auto !== false ? 'checked' : ''}><span>Give feedback on every entry when I log it<small style="display:block;color:var(--text-2)">Each version of your words is read once. Off means only when you press the button.</small></span></label>
      <p class="tiny" id="allowRow" ${METERED.includes(c.mode) ? '' : 'hidden'} style="margin-top:8px">Coach reads today: ${readsUsed()} of ${dailyLimit()}.</p>
      <div class="row" style="margin-top:8px"><button class="btn sec small" id="sTest" ${c.mode === 'builtin' ? 'hidden' : ''}>Test the coach</button><span class="tiny" id="sTestMsg"></span></div>
    </section>
    ${experiencesEditor()}
    <section class="card" id="groups"><h2>Groups and sharing</h2>
      <p class="tiny" style="margin-top:0">A group is a class or CCA a teacher set up. It brings their coach voice and lets you share entries with them.</p>
      ${gs.length ? `<ul class="groups">${gs.map(g => `<li><div class="grow"><b>${esc(g.cfg ? (g.cfg.subject || g.code) : g.code)}</b> <span class="tag">${groupType(g) === 'cca' ? 'CCA' : groupType(g) === 'form' ? 'Form class' : groupType(g) === 'subject' ? 'Subject' : 'Group'}</span><small>${esc(g.code)}${g.cfg ? ' · ' + esc(g.cfg.teacherName || 'teacher') + ' · ' + sinkLabel(g.cfg) : ' · not loaded yet'}</small></div><button class="btn small ghost" data-drop="${esc(g.code)}" aria-label="Remove ${esc(g.code)}">${icon('trash')}</button></li>`).join('')}</ul>` : ''}
      <div class="row"><label class="f grow" style="margin:0"><span>Add a group code</span><input class="in" id="sClass" maxlength="16" style="" placeholder="From your teacher" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="off"></label><button class="btn sec" id="sLoad" style="margin-top:22px">Add</button></div>
      <p class="tiny" id="clsMsg" style="margin-top:8px"></p>
      <p class="tiny" id="staffLine" style="margin-top:4px">${db.staff && db.staff.list ? `School staff list: ${plural(db.staff.list.length, 'teacher')}, from ${esc(fmtDate(db.staff.at))}.` : 'No school staff list on this device yet. Your teacher will share a link to it.'}</p>
      <p style="margin:6px 0 0"><a class="btn sec small" href="#/sharing">${icon('share')} Sharing: who sees what</a></p>
    </section>
    <section class="card" id="remind"><h2>Weekly reminder</h2>
      <p class="muted">The Log cannot send notifications itself. This puts a weekly event in your calendar instead, with a link back here.</p>
      ${me.reminder ? `<p class="tiny" id="rNow">Your reminder: ${REMIND_DAYS[me.reminder.day]}s at ${esc(clockWords(me.reminder.time))}. To change it, add a new one here, then delete the old event in your calendar.</p>` : ''}
      <div class="row"><label class="f" style="margin:0"><span>Day</span><select class="in" id="rDay">${[1, 2, 3, 4, 5, 6, 0].map(d => `<option value="${d}" ${(me.reminder ? me.reminder.day : 5) === d ? 'selected' : ''}>${REMIND_DAYS[d]}</option>`).join('')}</select></label>
        <label class="f" style="margin:0"><span>Time</span><input class="in" type="time" id="rTime" value="${esc(me.reminder ? me.reminder.time : '15:30')}"></label></div>
      <div class="row" style="margin-top:10px"><button class="btn" id="rAdd">${icon('down')} Add to my calendar</button></div></section>
    <section class="card" id="data"><h2>Your data</h2>
      ${typeof cloudCard === 'function' ? cloudCard() : ''}
      <p class="muted">${typeof cloudMine === 'function' && cloudMine() ? 'Your log is kept in this browser and in your OneDrive. A backup file is still worth keeping.' : 'Your log lives in this browser. Back it up now and then.'}</p>${more('A cleared cache, a new laptop or a school reimage loses it. A backup file opens again here, or on any device.')}
      <p><a class="btn small sec" href="#/story">${icon('book')} My growth story</a> <span class="tiny">What your teachers affirmed, ready to print or save.</span></p>
      <ul class="safe">
        <li>${icon(me.backup ? 'check' : 'clock')}<span>${me.backup ? `Last backed up on ${fmtDate(me.backup.at)}, with ${plural(me.backup.count, 'entry', 'entries')}.` : 'Not backed up yet.'}</span></li>
        <li>${icon(db.persist && db.persist.granted ? 'check' : 'clock')}<span>${db.persist && db.persist.granted ? 'This browser has agreed to keep your log.' : 'This browser may clear your log if it is not opened for a while.'}</span></li>
        <li>${icon(installed() ? 'check' : 'home')}<span>${installed() ? 'The Log is installed on this device.' : 'The Log is not installed on this device.'}</span>${!installed() && canInstall() ? `<span class="safe-how">${installHow()}</span>` : ''}</li>
      </ul>
      <div class="row">
        <button class="btn sec" id="sExport">${icon('down')} Back up my log</button>
        <label class="btn sec" for="sImport">${icon('up')} Bring my log from a backup<input type="file" id="sImport" accept="application/json,.json" hidden></label>
        <button class="btn sec" id="sPaste">${icon('mail')} Paste from an email</button>
        <button class="btn sec" id="sCopyAll">${icon('copy')} Copy all as text</button>
      </div>
      <details style="margin-top:14px"><summary>Change or remove PIN</summary>
        <form id="pinChange" class="row" style="margin-top:8px"><input class="in grow" name="pin" inputmode="numeric" maxlength="4" aria-label="New 4 digit PIN" placeholder="New 4 digit PIN, or blank to remove"><button class="btn small" type="submit">Set</button></form></details>
      <div class="row" style="margin-top:14px">
        ${TEAMS && InTeams.on ? '' : `<button class="btn ghost" id="sOut">${icon('user')} Switch to another log</button>`}
        <button class="btn danger small" id="sReset">${icon('trash')} Reset my log</button>
      </div>
    </section>
    ${milestonesCard()}
    <section class="card flat" id="about"><h2>About the E21CC Log <span class="verpill">${esc(SITE_MARK)}</span></h2>
      <div class="letter"><p>Dear Beattyian,</p>
        <p>This is your log. After a lesson, a CCA session or feedback, write a short GROW or ACT. Over time, your own words show how you think, learn and work with others, and what to try next.</p>
        <p>It stays on your device unless you choose to share it.</p>
        <p>Write a little, often.</p>
        <p>Warmly,<br><b>Mr Johll</b></p></div>
      <p class="tiny">You are on ${esc(APP_VERSION.label)}, ${esc(APP_VERSION.date)}. The address stays the same from version to version, so bookmarks and links keep working. Older versions: <a href="legacy/">the archive</a>.</p>
      <details><summary>More about the Log</summary><p class="tiny">GROW by reflecting and ACT on Feedback are the school’s frameworks (ASK comes later). The competencies follow MOE’s 21st Century Competencies (2023 refresh), and the I can statements are Beatty’s own (draft ${esc(STMT_SET.draft || 'V1')}). No accounts and no database. Teachers: see <a href="teacher.html">the teacher console</a>.</p></details>
      <details><summary>What is new</summary><ul class="tiny">${APP_VERSION.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details></section>
  `, 'minmax(240px,1fr) minmax(0,3fr)'), 'settings', {wide:true, key:'settings', cls:'settingsspread'});
  // a laptop shows the index and one section; a phone shows the index, or one section with a way back
  const desk = isDesk(); $$('.leaf.r > section[id]').forEach(x => { x.hidden = (desk || asked) ? x.id !== secOn : true; });
  $('#main').classList.toggle('setmenu', !desk && !asked); $('#main').classList.toggle('setone', !desk && asked);
  const sv = () => { saveDb(); applyPrefs(); };
  $$('[data-jump]').forEach(a => a.onclick = ev => { ev.preventDefault(); const t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({behavior:'smooth', block:'start'}); });
  $('#sName').oninput = e => { me.name = e.target.value; sv(); };
  $('#sTitle').oninput = e => { me.prefs.title = e.target.value; sv(); const w = $('.topbar .word'); if (w) w.textContent = logTitle(); };
  $('#sEmail').oninput = e => { setEmail(me, e.target.value); sv(); };
  $('#sMotto').oninput = e => { me.prefs.motto = e.target.value; sv(); };
  wireIconPicker(); wireLook(); wireLevel(expRefresh(renderSettings));
  $$('button[data-accent]').forEach(b => b.onclick = () => { me.prefs.accent = b.dataset.accent; sv(); $$('button[data-accent]').forEach(x => x.classList.toggle('on', x === b)); });
  $$('button[data-size]').forEach(b => b.onclick = () => { me.prefs.size = b.dataset.size; sv(); $$('button[data-size]').forEach(x => x.classList.toggle('on', x === b)); });
  $$('[data-tone]').forEach(b => b.onclick = () => { me.prefs.tone = b.dataset.tone; saveDb(); $$('[data-tone]').forEach(x => x.classList.toggle('on', x === b)); });
  wireExperiences(renderSettings);
  $$('[data-drop]').forEach(b => b.onclick = () => { me.groups = me.groups.filter(g => g.code !== b.dataset.drop); saveDb(); toast('Group removed. Its entries stay in your log.'); loadStatements().then(renderSettings); });
  $('#sLoad').onclick = async () => {
    const code = $('#sClass').value.trim().toUpperCase(); if (!code) return;
    $('#clsMsg').innerHTML = '<span class="spin"></span> Looking for the group…';
    const cfg = await loadGroup(code);
    if (cfg){ addGroupToMe(code); adoptGroup(cfg); saveDb(); await loadStatements(); toast(`Added ${code}.`); renderSettings(); }
    else $('#clsMsg').textContent = `No group file found for ${code}. Ask your teacher for a share link, or check the code.`;
  };
  $$('#coachMode input, #coachMore input').forEach(r => r.onchange = () => {
    me.coach.mode = r.value; me.coach.touched = true; saveDb();
    $$('#coachMode input, #coachMore input').forEach(x => x.checked = x.value === r.value);
    $('#geminiBox').hidden = r.value !== 'gemini'; $('#coachRelay').hidden = r.value !== 'relay'; $('#coachKey').hidden = r.value !== 'key';
    $('#sTest').hidden = r.value === 'builtin'; $('#autoRow').hidden = r.value === 'builtin'; $('#allowRow').hidden = !METERED.includes(r.value);
  });
  $('#sGKey').oninput = e => { me.coach.geminiKey = e.target.value.trim(); saveDb(); };
  $('#sGModel').onchange = e => { me.coach.geminiModel = e.target.value; saveDb(); };
  $('#sGLoad').onclick = async () => {
    const m = $('#sGMsg'); if (!me.coach.geminiKey){ m.textContent = 'Paste a key first.'; return; }
    m.innerHTML = '<span class="spin"></span> Asking Gemini which models this key can use…';
    try{
      const {ids, pick} = await geminiModels(me.coach.geminiKey); const curM = me.coach.geminiModel || pick;
      $('#sGModel').innerHTML = (ids.length ? ids : [pick]).map(id => `<option value="${esc(id)}" ${id === curM ? 'selected' : ''}>${esc(id)}${id === pick ? ' (suggested)' : ''}</option>`).join('');
      if (!me.coach.geminiModel){ me.coach.geminiModel = pick; saveDb(); }
      m.textContent = `${plural(ids.length, 'model')} available. A Flash model is quick and cheap enough for feedback.`;
    }catch(err){ m.textContent = err.message; }
  };
  $('#sAuto').onchange = e => { me.coach.auto = e.target.checked; saveDb(); };
  $('#sRelay').oninput = e => { me.coach.relayUrl = e.target.value.trim(); saveDb(); };
  $('#sToken').oninput = e => { me.coach.token = e.target.value.trim(); saveDb(); };
  $('#sKey').oninput = e => { me.coach.key = e.target.value.trim(); saveDb(); };
  $('#sModel').onchange = e => { me.coach.model = e.target.value; saveDb(); };
  $('#sTest').onclick = async () => { const m = $('#sTestMsg'); m.innerHTML = '<span class="spin"></span> Testing…'; try{ const r = await aiCoach({id:'test', kind:'grow', context:{type:'subject', name:'Mathematics'}, subject:'Mathematics', topic:'Test', answers:{g1:'I understand that simultaneous equations are two rules that must both be true at once, because the lines cross at one point.', r2:'Redo Q3 to Q5 tonight after dinner for 20 minutes.'}, competencies:[]}, {test:true, noStatements:true}); m.textContent = 'The coach answered: “' + r.question + '”'; }catch(e){ m.textContent = e.message; } };
  $('#rAdd').onclick = async () => {
    const day = +$('#rDay').value, time = $('#rTime').value || '15:30'; const text = icsWeekly({day, time, url:appUrl()}); const name = 'E21CC Log reminder.ics';
    if (await shareFile(name, text, 'text/calendar', 'E21CC Log reminder') === 'cancelled') return;
    me.reminder = {day, time, at:Date.now()}; saveDb(); toast('Open the file to add the weekly event to your calendar.', 4200); renderSettings();
  };
  $('#sExport').onclick = async () => { if (await backupNow()){ toast('Backed up. Keep the file somewhere safe, such as OneDrive.', 4200); renderSettings(); } }; wireSafe(); if (typeof wireCloud === 'function') wireCloud();
  $('#sImport').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try{
      const pr = STORE.parseImport(await f.text()); const r = mergeBackup(me, pr);
      for (const g of pr.groups) addGroupToMe(g.code);
      const landed = applyPendingNotes(); saveDb();
      toast(mergeWords(r) + (landed ? ` And ${plural(landed, 'waiting note')} landed.` : ''), 3800); renderSettings();
      Promise.all(me.groups.map(g => loadGroup(g.code))).then(loadStatements);
    }catch{ toast('That file is not a log backup.'); }
    ev.target.value = '';
  };
  $('#sCopyAll').onclick = () => copyText(me.entries.slice().sort((a, b) => a.created - b.created).map(e => entryText(e, true)).join('\n\n' + '─'.repeat(24) + '\n\n'));
  $('#pinChange').onsubmit = async e => { e.preventDefault(); const pin = new FormData(e.target).get('pin').trim(); if (!pin){ me.pin = null; saveDb(); toast('PIN removed.'); return; } if (!/^\d{4}$/.test(pin)){ toast('Four digits.'); return; } delete me.pinKey; me.pin = await hashPin(me.email || me.id, pin); saveDb(); toast('PIN set.'); e.target.reset(); };
  const so = $('#sOut'); if (so) so.onclick = () => { db.current = null; saveDb(); me = null; unlocked = false; rememberOpen(null); applyPrefs(); location.hash = '#/welcome'; };
  $('#sReset').onclick = resetDialog; $('#sPaste').onclick = pasteDialog;
}
