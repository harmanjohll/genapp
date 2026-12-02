'use strict';
/* Sports Desk. One page, hash routes, data in this browser (localStorage).
   Views are plain functions that return HTML; clicks go through data-act. */

const KEY = 'sportsdesk.v1';      // shared programme data (a central server holds this in the real app)
const MEKEY = 'sportsdesk.me';     // this person's own choices: who they are, their theme
let db;
let me = { role: 'admin', theme: 'olive', views: { comp: 'flow', dl: 'flow', proc: 'flow' } };

/* ================= store ================= */
function load() {
  try {
    let raw = localStorage.getItem(KEY);
    if (raw) {
      // version 1 named one real school; version 2 uses only made up schools. Rename in place, keep everything else.
      if (raw.includes('"version":1')) raw = raw.replace(/Beatty Secondary School/g, 'Ashgrove Secondary School').replace(/"bty"/g, '"ags"').replace(/Beatty/g, 'Ashgrove').replace('"version":1', '"version":2');
      const x = JSON.parse(raw); if (x && x.meta && x.meta.version === 2) { db = x; save(); return; }
    }
  } catch (e) { /* fall through to seed */ }
  db = buildSeed(); save();
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { toast('Could not save on this device'); } }
function loadMe() {
  try { Object.assign(me, JSON.parse(localStorage.getItem(MEKEY) || '{}')); } catch (e) { /* defaults */ }
  if (db.settings.role) { me.role = me.role || db.settings.role; delete db.settings.role; }
  if (!THEMES.some(t => t.id === me.theme)) me.theme = me.theme === 'dark' ? 'night' : 'olive';
  if (me.role !== 'admin' && !person(me.role)) me.role = 'admin';
  if (!db.activity) db.activity = [];
  me.views = Object.assign({ comp: 'flow', dl: 'flow', proc: 'flow' }, me.views || {});
  db.comps.forEach(c => { if (!c.prep) c.prep = { entry: true, pes: true, clearance: true, letters: true }; });
  db.deadlines.forEach(d => { if (!d.status) d.status = d.done ? 'done' : 'todo'; });
}
function saveMe() { try { localStorage.setItem(MEKEY, JSON.stringify(me)); } catch (e) { /* per device only */ } }
const whoAmI = () => isAdmin() ? ((db.people.find(p => p.role === 'staff') || {}).name || 'Programme lead') : (person(me.role) || {}).name || 'Coach';
function logChange(summary) {
  const now = new Date(Date.now() + 8 * 3600e3).toISOString().slice(11, 16);
  db.activity.unshift({ id: uid('v'), at: `${today()}T${now}`, by: whoAmI(), summary });
  if (db.activity.length > 400) db.activity.length = 400;
}
const fmtAt = at => { const [d, t] = at.split('T'); let [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12; return `${d === today() ? 'Today' : D.short(d)}, ${h}:${String(m).padStart(2, '0')} ${ap}`; };
const initials = n => n.replace(/^(Mr|Ms|Mdm|Mrs|Dr) /, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase();

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => db.settings.today;
const yearStart = () => `${db.settings.year}-01-01`;
const money = n => '$' + Math.round(n).toLocaleString('en-SG');
const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
const sum = (a, f) => a.reduce((t, x) => t + (f ? f(x) : x), 0);
const by = k => (a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0);

const sportOf = id => db.sports.find(s => s.id === id);
const sportName = id => id === 'shared' ? 'Shared (all sports)' : (sportOf(id) || { name: id || 'All sports' }).name;
const sportColor = id => { const i = db.sports.findIndex(s => s.id === id); return i < 0 ? 'var(--ink-3)' : `var(--s${(i % 8) + 1})`; };
const team = id => db.teams.find(t => t.id === id);
const teamName = id => { const t = team(id); return t ? `${sportName(t.sport)} ${t.div} Div${t.gender !== 'Mixed' ? ' ' + t.gender : ''}` : id; };
const teamShort = id => { const t = team(id); return t ? `${sportName(t.sport)} ${t.div}` : id; };
const school = id => db.schools.find(s => s.id === id) || { name: id, short: id };
const person = id => db.people.find(p => p.id === id);
const student = id => db.students.find(s => s.id === id);
const sportChip = (sid, label) => `<span class="sport" style="--c:${sportColor(sid)}"><i></i>${esc(label ?? sportName(sid))}</span>`;
const teamChip = tid => { const t = team(tid); return t ? sportChip(t.sport, teamShort(tid) + ' Div') : esc(tid); };

const role = () => me.role;
const isAdmin = () => role() === 'admin';
const myTeams = () => isAdmin() ? db.teams.map(t => t.id) : db.teams.filter(t => t.coach === role()).map(t => t.id);
const mySports = () => [...new Set(myTeams().map(t => team(t).sport))];
const myStudents = () => { const t = myTeams(); return db.students.filter(s => t.includes(s.team)); };
const current = s => s.status !== 'withdrawn';

const IC = {
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 9h8V3h-8z"/>',
  roster: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c1.8.8 3 2.6 3.5 5.2"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>',
  att: '<path d="M9 11l2.5 2.5L16 9"/><rect x="3" y="3" width="18" height="18" rx="3"/>',
  comp: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  res: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
  con: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 17c.6-2 2-3 3.5-3s2.9 1 3.5 3M15 9h3M15 13h3"/>',
  dl: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bud: '<path d="M3 7h18v12H3z"/><path d="M3 7l2-3h14l2 3M16 13h2"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5.5 3.5-5.5 3.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  down: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3"/><rect x="7" y="14" width="10" height="7"/>',
  left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
};
const svg = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const STATUS = {
  active: ['good', 'Active', 'check'],
  probation: ['warn', 'Probation', 'alert'],
  withdrawn: ['neutral', 'Withdrawn', 'x'],
};
const statusPill = s => { const [c, l, i] = STATUS[s] || STATUS.active; return `<span class="pill ${c}">${svg(i)}${l}</span>`; };
const relDays = d => { const n = D.diff(today(), d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`; };

/* ================= derived data ================= */
function holidayOn(d) { return db.holidays.find(h => h.date === d); }
function periodOn(d) { return db.periods.find(p => d >= p.start && d <= p.end); }
function isSchoolDay(d) { const w = D.dow(d); if (w === 0 || w === 6 || holidayOn(d)) return false; const p = periodOn(d); return !(p && p.kind === 'break'); }
function termOf(d) { return db.terms.find(t => d >= t.start && d <= t.end); }

function sessionRoster(x) {
  return db.students.filter(st => x.teams.includes(st.team) && st.joined <= x.date && (!st.withdrawnOn || x.date < st.withdrawnOn) && (!x.roleOnly || st.role))
    .sort(by('name'));
}
const sLabel = x => `${x.type === 'special' ? x.title : teamShort(x.teams[0]) + ' Div'}, ${D.short(x.date)}`;
function markRoster(x) { const t = myTeams(); return sessionRoster(x).filter(s => t.includes(s.team)); }
function takesAttendance(x) { return x.status === 'scheduled' && !x.noAttendance; }
function unmarked(teams) {
  const t = today();
  return db.sessions.filter(x => x.date < t && takesAttendance(x) && !db.att[x.id] && x.teams.some(id => teams.includes(id)));
}
function attStats(from, to) {
  const m = {};
  for (const x of db.sessions) {
    if (x.status !== 'scheduled') continue;
    if (from && x.date < from) continue;
    if (to && x.date > to) continue;
    const a = db.att[x.id]; if (!a) continue;
    for (const sid in a) { const r = m[sid] || (m[sid] = { P: 0, L: 0, E: 0, A: 0 }); if (a[sid] in r) r[a[sid]]++; }
  }
  for (const sid in m) { const r = m[sid], c = r.P + r.L + r.A; r.n = c; r.rate = c ? Math.round((r.P + r.L) / c * 100) : null; }
  return m;
}
const yearStats = () => attStats(yearStart(), today());
function flagged(students, stats) {
  const th = db.settings.threshold;
  return students.filter(s => s.status !== 'withdrawn' && stats[s.id] && stats[s.id].rate !== null && stats[s.id].n >= 4 && stats[s.id].rate < th);
}
function compStatus(c) { const t = today(); return c.end < t ? 'done' : c.start <= t ? 'live' : 'upcoming'; }
function compDays(c) {
  if (c.fixtures.length) return [...new Set(c.fixtures.map(f => f.date))].sort();
  return D.range(c.start, c.end).filter(d => D.dow(d) !== 0);
}
function fixtureResult(f) {
  if (f.us === '' || f.them === '' || f.us == null || f.them == null) return '';
  const a = Number(f.us), b = Number(f.them); return a > b ? 'W' : a < b ? 'L' : 'D';
}
function itemsOn(d, teams) {
  const out = [];
  db.comps.forEach(c => { if (c.teams.some(t => teams.includes(t)) && compDays(c).includes(d)) out.push({ kind: 'comp', c, f: c.fixtures.filter(f => f.date === d) }); });
  db.sessions.forEach(x => { if (x.date === d && x.teams.some(t => teams.includes(t))) out.push({ kind: x.type === 'special' ? 'special' : 'training', x }); });
  const rank = { comp: 0, special: 1, training: 2 };
  return out.sort((a, b) => rank[a.kind] - rank[b.kind] || ((a.x && a.x.start) || '').localeCompare((b.x && b.x.start) || ''));
}
function achievements() {
  const out = [];
  db.comps.forEach(c => {
    if (compStatus(c) !== 'done') return;
    if (c.placing && c.series !== 'Friendly') c.squad.forEach(sid => out.push({ id: c.id + sid, student: sid, type: 'Placing', title: `Team: ${c.placing}`, event: c.name, date: c.end, level: c.series === 'NSG' ? 'National' : 'Zonal', derived: true, comp: c.id }));
    c.entries.forEach(e => { const p = Number(e.placing); if (p && p <= 3) out.push({ id: e.id, student: e.student, type: 'Placing', title: `${ordinal(p)}, ${e.event} (${e.mark})`, event: c.name, date: c.end, level: c.series === 'NSG' ? 'National' : 'Zonal', derived: true, comp: c.id }); });
  });
  db.awards.forEach(a => out.push(a));
  return out.sort((a, b) => b.date.localeCompare(a.date));
}
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
function procState(q) {
  const i = q.steps.findIndex(s => !s.done);
  const next = i < 0 ? null : q.steps[i];
  const late = next && next.due && next.due < today();
  const awarded = q.steps.some(s => (s.name === 'Award approved' || s.name === 'PO issued') && s.done);
  const paid = sum(db.spend.filter(m => m.proc === q.id), m => m.amount);
  return { next, late, awarded, paid, committed: awarded && !q.steps[q.steps.length - 1].done ? Math.max(0, q.value - paid) : 0, idx: i };
}
function budgetBySport() {
  const keys = Object.keys(db.budget.alloc);
  return keys.map(k => {
    const spent = sum(db.spend.filter(m => m.sport === k), m => m.amount);
    const committed = sum(db.procurements.filter(q => q.sport === k), q => procState(q).committed);
    const alloc = db.budget.alloc[k];
    return { sport: k, alloc, spent, committed, avail: alloc - spent - committed };
  });
}
function deadlineItems() {
  const items = db.deadlines.map(d => ({ ...d, src: 'deadline' }));
  if (isAdmin()) db.procurements.forEach(q => { const st = procState(q); if (st.next && st.next.due) items.push({ id: 'q' + q.id, date: st.next.due, type: 'Procurement', title: `${st.next.name}: ${q.title}`, sport: q.sport, done: false, src: 'proc', proc: q.id }); });
  if (!isAdmin()) { const sp = mySports(); return items.filter(d => !d.sport || sp.includes(d.sport)); }
  return items;
}

/* ================= shell ================= */
const NAV = [
  ['dashboard', 'Dashboard', 'dash'], ['roster', 'Roster', 'roster'], ['calendar', 'Training calendar', 'cal'], ['attendance', 'Attendance', 'att'],
  ['competitions', 'Competitions', 'comp'], ['results', 'Results and achievements', 'res'], ['contacts', 'Contacts', 'con'],
  ['deadlines', 'Key dates', 'dl'], ['budget', 'Budget and vendors', 'bud', true], null, ['guide', 'How to use', 'play'], ['settings', 'Settings', 'set'],
];
function route() { const h = location.hash.replace(/^#\/?/, '').split('/'); return { page: h[0] || 'dashboard', id: h[1] ? decodeURIComponent(h[1]) : '' }; }
function renderSide() {
  const r = route(), page = r.page === 'competition' ? 'competitions' : r.page;
  const toMark = unmarked(myTeams()).length;
  const overdue = deadlineItems().filter(d => !d.done && d.date < today()).length;
  $('#side').innerHTML = `
    <div class="brand">
      <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--accent)"/><path d="M7 22h18M7 16h18M7 10h18" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="16" r="3.2" fill="#f2a600"/></svg>
      <div><b>Sports Desk</b><small>${esc(db.settings.programme)} ${db.settings.year}</small></div>
    </div>
    <nav class="nav" aria-label="Main">
      ${NAV.map(n => {
        if (!n) return '<div class="nav-sep"></div>';
        if (n[3] && !isAdmin()) return '';
        const badge = n[0] === 'attendance' && toMark ? `<span class="count" title="Sessions not yet marked">${toMark}</span>` : n[0] === 'deadlines' && overdue ? `<span class="count" title="Overdue">${overdue}</span>` : '';
        return `<a href="#/${n[0]}" class="${page === n[0] ? 'on' : ''}"><svg viewBox="0 0 24 24">${IC[n[2]]}</svg>${n[1]}${badge}</a>`;
      }).join('')}
    </nav>
    <div class="side-foot">Prototype with made up data. Shared between open tabs on this device; a central server takes over later.</div>`;
}
function renderTop() {
  const coaches = [...new Set(db.teams.map(t => t.coach))].map(person).filter(Boolean);
  $('#top').innerHTML = `
    <button class="btn ghost menu" data-act="menu" aria-label="Open menu">${svg('menu')}</button>
    <div class="spacer"></div>
    <label class="chip-btn" title="Switch view to check what each person sees">${svg('user')}<span class="hide-sm">Viewing as</span>
      <select data-change="role" aria-label="Viewing as">
        <option value="admin" ${isAdmin() ? 'selected' : ''}>Programme lead (admin)</option>
        ${coaches.map(c => `<option value="${c.id}" ${role() === c.id ? 'selected' : ''}>Coach: ${esc(c.name)} (${esc(sportName(c.sport))})</option>`).join('')}
      </select></label>
    <a class="chip-btn" href="#/settings" title="Demo date; change it in Settings">${svg('clock')}<span class="hide-sm">Today</span> <b>${D.fmt(today(), true)}</b></a>`;
}
const VIEWS = {};
function render() {
  const r = route();
  if (r.page === 'budget' && !isAdmin()) { location.hash = '#/dashboard'; return; }
  renderSide(); renderTop();
  const v = VIEWS[r.page] || VIEWS.dashboard;
  const focus = document.activeElement && document.activeElement.id;
  const caret = focus && document.activeElement.selectionStart;
  $('#page').innerHTML = v(r.id);
  if (focus) { const el = document.getElementById(focus); if (el && el.closest('#page')) { el.focus(); try { el.setSelectionRange(caret, caret); } catch (e) { /* not a text field */ } } }
  $('#side').classList.remove('open');
}
function rerender(note) { if (note) logChange(note); save(); render(); }

/* ================= drawer, toast, tooltip ================= */
let drawerOnClose = null;
function openDrawer({ title, sub = '', body, foot = '', onClose = null }) {
  drawerOnClose = onClose;
  $('#drawer').innerHTML = `
    <div class="drawer-h"><div><h2 id="drawer-title">${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div><button class="x" data-act="close" aria-label="Close">&times;</button></div>
    <div class="drawer-b">${body}</div>
    ${foot ? `<div class="drawer-f">${foot}</div>` : ''}`;
  $('#drawer').classList.add('open'); $('#scrim').classList.add('open');
  setTimeout(() => { const f = $('#drawer .drawer-b input:not([type=checkbox]), #drawer .drawer-b select, #drawer .drawer-b textarea'); if (f && f.dataset.autofocus !== 'no') f.focus(); else $('#drawer .x').focus(); }, 60);
}
function closeDrawer() { $('#drawer').classList.remove('open'); $('#scrim').classList.remove('open'); const f = drawerOnClose; drawerOnClose = null; if (f) f(); }
function formData(root = $('#drawer')) {
  const o = {};
  $$('[name]', root).forEach(el => {
    if (el.type === 'checkbox') { if (el.dataset.multi) { (o[el.name] = o[el.name] || []); if (el.checked) o[el.name].push(el.value); } else o[el.name] = el.checked; }
    else o[el.name] = el.value.trim();
  });
  return o;
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2400); }
function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
const csv = rows => rows.map(r => r.map(v => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
const field = (label, input, cls = '', hint = '') => `<div class="field ${cls}"><label>${label}</label>${input}${hint ? `<span class="hint">${hint}</span>` : ''}</div>`;
const inp = (name, value = '', type = 'text', extra = '') => `<input class="input" name="${name}" type="${type}" value="${esc(value)}" ${extra}>`;
const sel = (name, opts, value, extra = '') => `<select class="select" name="${name}" ${extra}>${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
const teamOpts = (teams = db.teams.map(t => t.id)) => teams.map(t => [t, teamName(t)]);
const schoolOpts = () => db.schools.map(s => [s.id, s.name]);
const sportOpts = (ids = db.sports.map(s => s.id)) => ids.map(s => [s, sportName(s)]);
const sportShort = id => { const sp = sportOf(id); return sp ? (sp.short || sp.name.slice(0, 3).toUpperCase()) : id; };
const THEMES = [
  { id: 'olive', name: 'Olive Grove', desc: 'Cream and olive, with a serif for headings', colors: ['#eee8da', '#faf7ef', '#4f5f25', '#b7c38c'], ink: '#24251c', head: 'Fraunces', body: 'DM Sans' },
  { id: 'clay', name: 'Clay Court', desc: 'Warm sand and terracotta, friendly and bold', colors: ['#f1e9e0', '#fffaf4', '#a4441f', '#e6b298'], ink: '#2b1e17', head: 'Bricolage Grotesque', body: 'Figtree' },
  { id: 'pool', name: 'Pool Deck', desc: 'Crisp white and deep teal, clean and calm', colors: ['#ecf2f5', '#ffffff', '#0d5975', '#98c8db'], ink: '#0e2230', head: 'Manrope', body: 'Manrope' },
  { id: 'night', name: 'Night Track', desc: 'Charcoal and lime, easy on the eyes at night', colors: ['#121417', '#1b1e22', '#c3e16a', '#55682a'], ink: '#eceee9', head: 'Space Grotesk', body: 'IBM Plex Sans' },
];
function activityList(list) {
  return `<div class="list">${list.map(a => `<div class="li"><span class="avatar" aria-hidden="true">${esc(initials(a.by))}</span><div class="grow"><div class="t1" style="font-weight:500">${esc(a.summary)}</div><div class="t2">${esc(a.by)}, ${fmtAt(a.at)}</div></div></div>`).join('') || '<div class="empty">No changes yet.</div>'}</div>`;
}

/* ================= DASHBOARD ================= */
VIEWS.dashboard = () => {
  const t = today(), mon = D.monday(t), days = D.range(mon, D.add(mon, 6));
  const teams = myTeams(), studs = myStudents(), cur = studs.filter(current);
  const prob = cur.filter(s => s.status === 'probation').length;
  const wdYear = studs.filter(s => s.status === 'withdrawn' && s.withdrawnOn >= yearStart()).length;
  const weekSess = db.sessions.filter(x => x.date >= mon && x.date <= days[6] && x.teams.some(id => teams.includes(id)));
  const weekOn = weekSess.filter(x => x.status === 'scheduled');
  const upcoming = db.comps.filter(c => c.end >= t && c.teams.some(id => teams.includes(id))).sort(by('start'));
  const next = upcoming.find(c => c.start >= t) || upcoming[0];
  const s4 = attStats(D.add(t, -28), D.add(t, -1)), sy = yearStats();
  const rates = cur.map(s => s4[s.id] && s4[s.id].rate).filter(r => r != null);
  const avg = rates.length ? Math.round(sum(rates) / rates.length) : null;
  const low = flagged(cur, sy);
  const coach = !isAdmin() && person(role());

  // attention list
  const att = [];
  const um = unmarked(teams);
  if (um.length) att.push(['crit', 'att', `${plural(um.length, 'session')} not marked`, um.slice(0, 3).map(x => `${x.type === 'special' ? x.title : teamShort(x.teams[0])}, ${D.short(x.date)}`).join('; '), '#/attendance']);
  if (low.length) att.push(['warn', 'alert', `${plural(low.length, 'student')} below ${db.settings.threshold}% attendance`, low.slice(0, 3).map(s => s.name).join(', ') + (low.length > 3 ? ` and ${low.length - 3} more` : ''), '#/attendance/summary']);
  const dls = deadlineItems().filter(d => !d.done);
  const od = dls.filter(d => d.date < t), soon = dls.filter(d => d.date >= t && d.date <= D.add(t, 14));
  if (od.length) att.push(['crit', 'clock', `${plural(od.length, 'deadline')} overdue`, od.slice(0, 2).map(d => d.title).join('; '), '#/deadlines']);
  if (soon.length) att.push(['warn', 'clock', `${plural(soon.length, 'deadline')} in the next 14 days`, soon.slice(0, 2).map(d => `${d.title} (${D.short(d.date)})`).join('; '), '#/deadlines']);
  const noSquad = upcoming.filter(c => c.start <= D.add(t, 21) && !c.squad.length);
  if (noSquad.length) att.push(['warn', 'comp', `Squad not picked for ${plural(noSquad.length, 'competition')}`, noSquad.map(c => c.name).join('; '), `#/competition/${noSquad[0].id}`]);
  if (prob) att.push(['info', 'roster', `${plural(prob, 'student')} on probation`, 'Review with school mentors at the end of each term', '#/roster/probation']);
  if (!att.length) att.push(['good', 'check', 'Nothing needs attention', 'Attendance is marked and no deadline is close.', '']);

  const tiles = `
    <div class="grid g4">
      <a class="card tile link" href="#/roster" style="color:inherit;text-decoration:none"><div class="label">${coach ? 'My students' : 'Students in the programme'}</div><div class="value">${cur.length}</div><div class="sub">${prob} on probation, ${wdYear} withdrawn this year</div></a>
      <a class="card tile link" href="#/calendar" style="color:inherit;text-decoration:none"><div class="label">Training this week</div><div class="value">${weekOn.length} <small>sessions</small></div><div class="sub">${weekSess.length - weekOn.length} cancelled, ${weekOn.filter(x => x.type === 'special').length} special</div></a>
      ${next ? `<a class="card tile link" href="#/competition/${next.id}" style="color:inherit;text-decoration:none"><div class="label">Next competition</div><div class="value">${compStatus(next) === 'live' ? 'On now' : relDays(next.start).replace('in ', '')}</div><div class="sub">${esc(next.name)}</div></a>` : `<div class="card tile"><div class="label">Next competition</div><div class="value">None</div><div class="sub">Nothing scheduled</div></div>`}
      <a class="card tile link" href="#/attendance/summary" style="color:inherit;text-decoration:none"><div class="label">Attendance, last 4 weeks</div><div class="value">${avg == null ? 'No data' : avg + '%'}</div><div class="sub">${plural(low.length, 'student')} below ${db.settings.threshold}% this year</div></a>
    </div>`;

  const attention = `<div class="card"><div class="card-head"><h2>Needs attention</h2></div><div class="list">
    ${att.map(([c, i, t1, t2, href]) => `<${href ? `a href="${href}"` : 'div'} class="li" style="color:inherit;text-decoration:none"><span class="alert-ic ${c}">${svg(i)}</span><div class="grow"><div class="t1">${esc(t1)}</div><div class="t2">${esc(t2)}</div></div>${href ? svg('right', 'muted') .replace('<svg', '<svg width="16" height="16"') : ''}</${href ? 'a' : 'div'}>`).join('')}
  </div></div>`;

  const upc = `<div class="card"><div class="card-head"><h2>Upcoming competitions</h2><a href="#/competitions">All competitions</a></div>
    ${upcoming.length ? `<div class="list">${upcoming.slice(0, 5).map(c => `
      <a class="li" href="#/competition/${c.id}" style="color:inherit;text-decoration:none">
        <div class="datebox"><b>${D.parse(c.start).getUTCDate()}</b><small>${D.MON[D.parse(c.start).getUTCMonth()]}</small></div>
        <div class="grow"><div class="t1">${esc(c.name)}</div><div class="t2">${D.span(c.start, c.end)}, ${esc(c.venue)}</div></div>
        <span class="countdown">${compStatus(c) === 'live' ? 'On now' : relDays(c.start)}</span></a>`).join('')}</div>` : '<div class="empty">No competitions ahead.</div>'}
  </div>`;

  const week = `<div class="card mt"><div class="card-head"><h2>This week at a glance</h2><a href="#/calendar">Open calendar</a></div>
    <div class="week">${days.map(d => {
      const h = holidayOn(d), p = periodOn(d);
      const items = itemsOn(d, teams);
      return `<div class="day ${d === t ? 'today' : ''} ${h ? 'hol' : ''}">
        <div class="day-h"><span>${D.DAY[D.dow(d)]}</span><b>${D.short(d)}</b></div>
        ${h ? `<div class="hol-name">${esc(h.name)}</div>` : p && D.dow(d) === 1 ? `<div class="hol-name">${esc(p.name)}</div>` : ''}
        ${items.map(evChip).join('') || (h ? '' : '<div class="muted small">No training</div>')}
      </div>`;
    }).join('')}</div></div>`;

  // headcount
  const countBars = (rows) => { const max = Math.max(1, ...rows.map(r => r[1])); return `<div class="bars">${rows.map(([l, v, tip]) => `<div class="bar-row" data-tip="${esc(tip || `${l}: ${v}`)}"><span class="lbl">${esc(l)}</span><span class="trk"><span class="fill" style="width:${v / max * 100}%"></span></span><span class="val">${v}</span></div>`).join('')}</div>`; };
  const bySport = (coach ? teams.map(tid => [teamShort(tid), cur.filter(s => s.team === tid).length, `${teamName(tid)}: ${cur.filter(s => s.team === tid).length} students`]) :
    db.sports.map(sp => { const ss = cur.filter(s => team(s.team).sport === sp.id); const split = db.teams.filter(tm => tm.sport === sp.id).map(tm => `${tm.div} Div ${ss.filter(s => s.team === tm.id).length}`).join(', '); return [sp.name, ss.length, `${sp.name}: ${ss.length} students (${split})`]; })).sort((a, b) => b[1] - a[1]);
  const bySchool = db.schools.map(sc => [sc.short, cur.filter(s => s.school === sc.id).length, `${sc.name}: ${cur.filter(s => s.school === sc.id).length} students`]).filter(r => r[1]).sort((a, b) => b[1] - a[1]);
  const levels = [...new Set(cur.map(s => s.level))].sort();
  const byLevel = levels.map(l => [`Sec ${l}`, cur.filter(s => s.level === l).length, `Sec ${l}: ${cur.filter(s => s.level === l).length} students`]);
  const head = `<div class="grid g3 mt">
    <div class="card"><div class="card-head"><h2>Headcount by ${coach ? 'team' : 'sport'}</h2><a href="#/roster">Roster</a></div>${countBars(bySport)}</div>
    <div class="card"><div class="card-head"><h2>By school</h2></div>${countBars(bySchool)}</div>
    <div class="card"><div class="card-head"><h2>By level</h2></div>${countBars(byLevel)}</div>
  </div>`;

  return `
    <div class="page-head"><div><h1>${coach ? `Good to see you, ${esc(coach.name.split(' ')[0])}` : 'Dashboard'}</h1>
      <p>${coach ? `Your teams: ${teams.map(teamName).join(', ')}.` : `${db.schools.length} schools, ${db.sports.length} sports, ${db.teams.length} teams.`} Week of ${D.fmt(mon)}.</p></div></div>
    ${tiles}
    <div class="grid g2 mt">${attention}${upc}</div>
    ${week}
    ${head}
    <div class="card mt"><div class="card-head"><h2>${coach ? 'Your recent changes' : 'Recent changes by everyone'}</h2>${coach ? '' : '<a href="#" data-act="activity">See all</a>'}</div>
      ${activityList(db.activity.filter(a => !coach || a.by === coach.name).slice(0, 6))}</div>`;
};
function evChip(it) {
  if (it.kind === 'comp') {
    const c = it.c, f = it.f[0];
    return `<a class="ev comp" data-act="close-nav" style="--c:${sportColor(team(c.team).sport)}" href="#/competition/${c.id}"><span class="t">${f ? esc(f.stage) : 'Competition'}</span>${esc(c.name)}${f && f.opponent && f.opponent !== 'TBC' ? ` vs ${esc(f.opponent)}` : ''}</a>`;
  }
  const x = it.x, sp = team(x.teams[0]).sport;
  const multi = x.teams.length > 1;
  const label = x.type === 'special' ? x.title : teamShort(x.teams[0]) + ' Div';
  return `<span class="ev ${x.status === 'cancelled' ? 'cx' : ''} ${x.type === 'special' ? 'sp' : ''}" style="--c:${multi ? 'var(--ink-3)' : sportColor(sp)}" data-act="session" data-id="${x.id}" data-tip="${esc(`${label}, ${x.start} to ${x.end}, ${x.venue}${x.status === 'cancelled' ? '. Cancelled: ' + x.note : ''}`)}"><span class="t">${x.start}${x.status === 'cancelled' ? ' cancelled' : ''}</span>${esc(label)}</span>`;
}

/* ================= ROSTER ================= */
const ui = {
  roster: { q: '', sport: '', div: '', school: '', level: '', status: 'current', sort: 'name', dir: 1, sel: [] },
  cal: { team: '', view: 'week', month: '', week: '' },
  att: { tab: 'mark', team: '', sess: '', period: 'year', low: false, draft: null },
  comp: { sport: '', series: '', when: 'upcoming' },
  res: { tab: 'log', sport: '', type: '', q: '' },
  con: { role: '', q: '', who: '' },
  dl: { type: '', sport: '', done: false },
  bud: { sport: '' },
};
VIEWS.roster = (arg) => {
  const f = ui.roster;
  if (arg === 'probation') { f.status = 'probation'; history.replaceState(null, '', '#/roster'); }
  const sy = yearStats();
  let rows = myStudents().filter(s => {
    const tm = team(s.team);
    if (f.status === 'current' && !current(s)) return false;
    if (f.status !== 'current' && f.status !== 'all' && s.status !== f.status) return false;
    if (f.sport && tm.sport !== f.sport) return false;
    if (f.div && tm.div !== f.div) return false;
    if (f.school && s.school !== f.school) return false;
    if (f.level && String(s.level) !== f.level) return false;
    if (f.q && !s.name.toLowerCase().includes(f.q.toLowerCase())) return false;
    return true;
  });
  const key = { name: s => s.name, school: s => school(s.school).short, level: s => s.level, team: s => teamName(s.team), status: s => s.status, att: s => (sy[s.id] && sy[s.id].rate != null ? sy[s.id].rate : 999), joined: s => s.joined }[f.sort];
  rows.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * f.dir; });
  const total = myStudents().length;
  const th = (k, l, cls = '') => `<th class="sortable ${cls}" data-act="sort" data-k="${k}">${l}${f.sort === k ? (f.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  const admin = isAdmin();
  const selSet = new Set(f.sel);
  const allSel = rows.length && rows.every(s => selSet.has(s.id));
  return `
    <div class="page-head"><div><h1>Roster</h1><p>${admin ? 'Every student in the programme, with school, level, sport, division and status. New intakes are added each February.' : 'Students in your teams. The programme lead keeps this list up to date.'}</p></div>
      <div class="actions">
        ${admin ? `<button class="btn primary" data-act="student-new">${svg('plus')}Add student</button>
        <button class="btn" data-act="intake">February intake</button>
        <button class="btn" data-act="rollover">New year</button>` : ''}
        <button class="btn" data-act="roster-csv">${svg('down')}Export</button>
      </div></div>
    <div class="filters">
      <input class="input search" id="roster-q" placeholder="Search by name" value="${esc(f.q)}" data-input="roster-q" aria-label="Search by name">
      <select class="select" data-change="roster-f" data-k="sport" aria-label="Sport"><option value="">All sports</option>${sportOpts(mySports()).map(([v, l]) => `<option value="${v}" ${f.sport === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select class="select" data-change="roster-f" data-k="div" aria-label="Division"><option value="">B and C Div</option><option value="B" ${f.div === 'B' ? 'selected' : ''}>B Div</option><option value="C" ${f.div === 'C' ? 'selected' : ''}>C Div</option></select>
      <select class="select" data-change="roster-f" data-k="school" aria-label="School"><option value="">All schools</option>${db.schools.map(s => `<option value="${s.id}" ${f.school === s.id ? 'selected' : ''}>${esc(s.short)}</option>`).join('')}</select>
      <select class="select" data-change="roster-f" data-k="level" aria-label="Level"><option value="">All levels</option>${[1, 2, 3, 4, 5].map(l => `<option value="${l}" ${f.level === String(l) ? 'selected' : ''}>Sec ${l}</option>`).join('')}</select>
      <select class="select" data-change="roster-f" data-k="status" aria-label="Status">${[['current', 'Active and probation'], ['active', 'Active'], ['probation', 'Probation'], ['withdrawn', 'Withdrawn'], ['all', 'Everyone']].map(([v, l]) => `<option value="${v}" ${f.status === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span class="muted small">${rows.length} of ${total}</span>
    </div>
    ${admin && f.sel.length ? `<div class="banner" style="align-items:center"><b>${f.sel.length} selected</b><span>Set status:</span>
      <button class="btn sm" data-act="bulk-status" data-v="active">Active</button><button class="btn sm" data-act="bulk-status" data-v="probation">Probation</button><button class="btn sm" data-act="bulk-status" data-v="withdrawn">Withdrawn</button>
      <button class="btn sm ghost" data-act="bulk-clear">Clear</button></div>` : ''}
    <div class="table-wrap"><table>
      <thead><tr>${admin ? `<th style="width:34px"><input type="checkbox" class="check" data-act="sel-all" ${allSel ? 'checked' : ''} aria-label="Select all shown"></th>` : ''}${th('name', 'Name')}${th('school', 'School')}${th('level', 'Level')}${th('team', 'Sport and division')}${th('status', 'Status')}${th('att', 'Attendance this year')}${th('joined', 'Joined')}</tr></thead>
      <tbody>${rows.map(s => {
        const a = sy[s.id];
        return `<tr class="click ${s.status === 'withdrawn' ? 'dim' : ''}" data-act="student" data-id="${s.id}">
        ${admin ? `<td data-stop><input type="checkbox" data-act="sel" data-id="${s.id}" ${selSet.has(s.id) ? 'checked' : ''} aria-label="Select ${esc(s.name)}"></td>` : ''}
        <td><div class="name">${esc(s.name)}</div>${s.role ? `<div class="role">${esc(s.role)}</div>` : ''}</td>
        <td>${esc(school(s.school).short)}</td><td>Sec ${s.level}</td><td>${teamChip(s.team)}</td>
        <td>${statusPill(s.status)}</td><td>${pctBar(a)}</td><td class="nowrap">${D.fmt(s.joined)}</td></tr>`;
      }).join('') || `<tr><td colspan="8" class="empty">No students match these filters.</td></tr>`}</tbody>
    </table></div>`;
};
function pctBar(a) {
  if (!a || a.rate == null) return '<span class="muted small">No sessions yet</span>';
  const th = db.settings.threshold, low = a.rate < th;
  return `<span class="pct ${low ? 'low' : ''}" data-tip="${a.P} present, ${a.L} late, ${a.E} excused, ${a.A} absent"><span class="trk"><span class="fill ${low ? 'low' : ''}" style="width:${a.rate}%"></span><span class="mark" style="left:${th}%"></span></span><b>${a.rate}%</b></span>`;
}

function studentDrawer(id) {
  const s = student(id); if (!s) return;
  const tm = team(s.team), sc = school(s.school), co = person(tm.coach), me = person(sc.mentor), pr = person(sc.principal);
  const a = yearStats()[s.id];
  const recent = db.sessions.filter(x => db.att[x.id] && db.att[x.id][s.id]).slice(-12);
  const comps = db.comps.filter(c => c.squad.includes(s.id)).sort(by('start'));
  const ach = achievements().filter(x => x.student === s.id);
  const contact = (p, label) => p ? `<div class="li"><span class="alert-ic info">${svg('user')}</span><div class="grow"><div class="t1">${esc(p.name)}</div><div class="t2">${label}, ${esc(p.org)}</div></div><a class="btn sm" href="mailto:${esc(p.email)}" title="${esc(p.email)}">${svg('mail')}</a><a class="btn sm" href="tel:${esc(p.phone.replace(/ /g, ''))}" title="${esc(p.phone)}">${svg('phone')}</a></div>` : '';
  const codeCls = { P: 'good', L: 'warn', E: 'info', A: 'crit' };
  openDrawer({
    title: esc(s.name),
    sub: `Sec ${s.level}, ${esc(sc.name)}`,
    body: `
      <div class="actions mb">${statusPill(s.status)}${s.role ? `<span class="tag">${esc(s.role)}</span>` : ''}${teamChip(s.team)}</div>
      ${s.statusNote ? `<div class="banner ${s.status === 'probation' ? 'warn' : ''}"><span>${esc(s.statusNote)}${s.withdrawnOn ? ` (from ${D.fmt(s.withdrawnOn)})` : ''}</span></div>` : ''}
      <dl class="kv"><dt>Team</dt><dd>${esc(teamName(s.team))}</dd><dt>School</dt><dd>${esc(sc.name)}</dd><dt>Level</dt><dd>Sec ${s.level}</dd><dt>Gender</dt><dd>${s.gender === 'F' ? 'Female' : 'Male'}</dd><dt>Joined</dt><dd>${D.fmt(s.joined)}</dd></dl>
      <div class="section-t">Attendance this year</div>
      ${a ? `${pctBar(a)}<div class="muted small" style="margin-top:4px">${a.P} present, ${a.L} late, ${a.E} excused, ${a.A} absent. Excused does not count against.</div>
        <div class="actions" style="margin-top:8px;gap:4px">${recent.map(x => `<span class="pill ${codeCls[db.att[x.id][s.id]]}" data-tip="${D.fmt(x.date, true)}${x.type === 'special' ? ', ' + esc(x.title) : ''}">${D.short(x.date)} ${db.att[x.id][s.id]}</span>`).join('')}</div>` : '<div class="muted small">No sessions marked yet.</div>'}
      <div class="section-t">Contacts</div>
      <div class="list">${contact(co, 'Coach')}${contact(me, 'School mentor')}${contact(pr, 'Principal')}</div>
      <div class="section-t">Competitions</div>
      ${comps.length ? `<div class="list">${comps.map(c => `<a class="li" href="#/competition/${c.id}" data-act="close-nav" style="color:inherit;text-decoration:none"><div class="grow"><div class="t1">${esc(c.name)}</div><div class="t2">${D.span(c.start, c.end)}</div></div>${c.placing ? `<span class="pill info">${esc(c.placing)}</span>` : `<span class="countdown">${compStatus(c) === 'done' ? '' : relDays(c.start)}</span>`}</a>`).join('')}</div>` : '<div class="muted small">Not in a squad yet.</div>'}
      <div class="section-t">Results and achievements</div>
      ${ach.length ? `<div class="list">${ach.map(x => `<div class="li"><span class="tag">${x.type}</span><div class="grow"><div class="t1">${esc(x.title)}</div><div class="t2">${esc(x.event)}, ${D.fmt(x.date)}</div></div></div>`).join('')}</div>` : '<div class="muted small">None recorded yet.</div>'}`,
    foot: isAdmin() ? `<button class="btn danger" data-act="student-delete" data-id="${s.id}" style="margin-right:auto">Delete record</button><button class="btn" data-act="close">Close</button><button class="btn primary" data-act="student-edit" data-id="${s.id}">Edit</button>` : `<button class="btn" data-act="close">Close</button>`,
  });
}
function studentForm(s) {
  const isNew = !s;
  s = s || { name: '', gender: 'M', school: db.schools[0].id, level: 1, team: db.teams[0].id, status: 'active', statusNote: '', role: '', joined: today() };
  openDrawer({
    title: isNew ? 'Add student' : `Edit ${esc(s.name)}`,
    body: `<form class="form" onsubmit="return false">
      ${field('Full name', inp('name', s.name, 'text', 'required'), 'full')}
      ${field('School', sel('school', schoolOpts(), s.school))}
      ${field('Level', sel('level', [1, 2, 3, 4, 5].map(l => [l, `Sec ${l}`]), s.level))}
      ${field('Sport and division', sel('team', teamOpts(), s.team))}
      ${field('Gender', sel('gender', [['M', 'Male'], ['F', 'Female']], s.gender))}
      ${field('Status', sel('status', [['active', 'Active'], ['probation', 'Probation'], ['withdrawn', 'Withdrawn']], s.status))}
      ${field('Role', sel('role', [['', 'None'], 'Captain', 'Vice Captain'], s.role))}
      ${field('Reason or note', inp('statusNote', s.statusNote, 'text', 'placeholder="For probation or withdrawal"'), 'full', 'Shown on the student\'s record. Keep it factual.')}
      ${field('Joined', inp('joined', s.joined, 'date'))}
    </form>`,
    foot: `<button class="btn" data-act="${isNew ? 'close' : 'student'}" data-id="${s.id || ''}">Cancel</button><button class="btn primary" data-act="student-save" data-id="${s.id || ''}">${isNew ? 'Add student' : 'Save'}</button>`,
  });
}
function intakeDrawer() {
  const sample = `${db.schools.slice(0, 3).map((sc, i) => `${['Tan Jia Le', 'Nur Aqilah binte Yusof', 'Rohan Menon'][i]}, ${sc.short}, 1, ${['M', 'F', 'M'][i]}`).join('\n')}`;
  openDrawer({
    title: 'February intake',
    sub: 'Add the students picked at try outs. One line each.',
    body: `<form class="form" onsubmit="return false">
      ${field('Sport and division', sel('team', teamOpts(), 'wp-c'))}
      ${field('Joined on', inp('joined', `${db.settings.year}-02-15`, 'date'))}
      ${field('Students', `<textarea class="input" name="list" id="intake-list" data-input="intake" placeholder="Name, School, Level, Gender">${''}</textarea>`, 'full', `One student per line: <b>Name, School, Level, Gender</b>. School can be its short name (${db.schools.map(s => s.short).join(', ')}). <a href="#" data-act="intake-sample">Fill in an example</a>`)}
    </form><div id="intake-preview" class="mt"></div>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="intake-save" id="intake-go" disabled>Add students</button>`,
  });
  $('#drawer').dataset.sample = sample;
}
function parseIntake(text) {
  return text.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const [name, sch, lvl, g] = line.split(/\s*[,\t]\s*/);
    const scObj = db.schools.find(s => sch && (s.id === sch.toLowerCase() || s.short.toLowerCase() === sch.toLowerCase() || s.name.toLowerCase().startsWith(sch.toLowerCase())));
    const level = Number(String(lvl || '').replace(/\D/g, ''));
    const gender = /^f/i.test(g || '') ? 'F' : /^m/i.test(g || '') ? 'M' : '';
    const err = !name ? 'Name missing' : !scObj ? `School "${sch || ''}" not found` : !(level >= 1 && level <= 5) ? 'Level should be 1 to 5' : !gender ? 'Gender should be M or F' : '';
    const dup = name && db.students.some(s => s.name.toLowerCase() === name.toLowerCase() && current(s));
    return { name, school: scObj && scObj.id, level, gender, err, dup };
  });
}
function renderIntakePreview() {
  const rows = parseIntake($('#intake-list').value);
  const ok = rows.filter(r => !r.err);
  $('#intake-preview').innerHTML = rows.length ? `<div class="table-wrap"><table><thead><tr><th>Name</th><th>School</th><th>Level</th><th>Check</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${esc(r.name)}</td><td>${r.school ? esc(school(r.school).short) : ''}</td><td>${r.level ? 'Sec ' + r.level : ''}</td><td>${r.err ? `<span class="pill crit">${svg('x')}${esc(r.err)}</span>` : r.dup ? `<span class="pill warn">${svg('alert')}Name already on roster</span>` : `<span class="pill good">${svg('check')}Ready</span>`}</td></tr>`).join('')}
  </tbody></table></div>` : '';
  const b = $('#intake-go'); b.disabled = !ok.length; b.textContent = ok.length ? `Add ${plural(ok.length, 'student')}` : 'Add students';
}
function rolloverPlan(moveDiv) {
  const plan = { promote: 0, graduate: 0, move: 0 };
  db.students.filter(current).forEach(s => {
    if (s.level >= 4) plan.graduate++; else { plan.promote++; const tm = team(s.team); if (moveDiv && s.level === 2 && tm.div === 'C' && db.teams.some(t => t.sport === tm.sport && t.div === 'B')) plan.move++; }
  });
  return plan;
}
function rolloverDrawer() {
  const p = rolloverPlan(true), y = db.settings.year;
  openDrawer({
    title: `Start ${y + 1}`,
    sub: 'Move everyone up a level before the February intake.',
    body: `<div class="banner warn"><span>This changes every current record. Export a copy from Settings first if you may want to go back.</span></div>
      <dl class="kv"><dt>Move up a level</dt><dd>${plural(p.promote, 'student')}</dd><dt>Graduate</dt><dd>${plural(p.graduate, 'student')} in Sec 4 and 5 are marked withdrawn, reason "Graduated". Restore anyone staying on for Sec 5.</dd></dl>
      <label class="check mt"><input type="checkbox" name="moveDiv" checked> Move Sec 2 students to B Div of the same sport (${p.move} students)</label>
      <p class="muted small mt">Divisions follow birth year in NSG rules; check the few who do not fit. Next year's training calendar is added separately, under Settings.</p>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="rollover-go">Start ${y + 1}</button>`,
  });
}

/* ================= CALENDAR ================= */
VIEWS.calendar = () => {
  const c = ui.cal, teams = myTeams();
  if (c.team && !teams.includes(c.team)) c.team = '';
  if (!c.month) c.month = today().slice(0, 7);
  if (!c.week) c.week = D.monday(today());
  const show = c.team ? [c.team] : teams;
  const first = c.month + '-01', fd = D.parse(first);
  const last = D.iso(new Date(Date.UTC(fd.getUTCFullYear(), fd.getUTCMonth() + 1, 0)));
  const gridStart = D.monday(first), gridEnd = D.add(D.monday(last), 6);
  const title = `${D.MONTH[fd.getUTCMonth()]} ${fd.getUTCFullYear()}`;
  const legend = `<div class="legend"><span><i style="background:var(--s1)"></i>Training (colour by sport)</span><span><i style="background:var(--warn-soft);border:1px solid var(--warn)"></i>Special day</span><span><i style="background:var(--accent-soft);border:1px solid var(--accent)"></i>Competition</span><span><i style="background:repeating-linear-gradient(135deg,var(--surface),var(--surface) 2px,var(--line-2) 2px,var(--line-2) 4px)"></i>Public holiday</span><span style="text-decoration:line-through">Cancelled</span></div>`;
  let body, title2 = title, range = [first, last];
  if (c.view === 'week') { body = weekView(show); range = [c.week, D.add(c.week, 6)]; title2 = D.span(range[0], range[1]); }
  else if (c.view === 'month') {
    const cells = D.range(gridStart, gridEnd).map(d => {
      const h = holidayOn(d), p = periodOn(d), items = itemsOn(d, show);
      const shown = items.slice(0, 3);
      return `<div class="cell ${d.slice(0, 7) !== c.month ? 'out' : ''} ${h ? 'hol' : ''} ${d === today() ? 'today' : ''}" data-act="day" data-d="${d}">
        <span class="dn">${D.parse(d).getUTCDate()}</span>${h ? `<span class="band" title="${esc(h.name)}">${esc(h.name)}</span>` : p && (d === p.start || D.dow(d) === 1) ? `<span class="band" title="${esc(p.name)}">${esc(p.name)}</span>` : ''}
        ${shown.map(evChip).join('')}${items.length > 3 ? `<div class="more">${items.length - 3} more</div>` : ''}
        <div class="dots">${items.map(it => `<i style="--c:${it.kind === 'comp' ? 'var(--accent)' : it.x.status === 'cancelled' ? 'var(--line-2)' : it.kind === 'special' ? 'var(--warn)' : sportColor(team(it.x.teams[0]).sport)}"></i>`).join('')}</div>
      </div>`;
    }).join('');
    body = `<div class="cal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dh">${d}</div>`).join('')}${cells}</div>`;
  } else {
    const days = D.range(first, last).map(d => ({ d, items: itemsOn(d, show), h: holidayOn(d) })).filter(x => x.items.length || x.h);
    body = `<div class="card agenda">${days.map(({ d, items, h }) => `<div class="a-day"><div class="a-date"><b>${D.DAY[D.dow(d)]} ${D.short(d)}</b>${h ? `<span class="muted small">${esc(h.name)}</span>` : ''}</div><div>${items.map(it => evChip(it).replace('</span><', '</span> <')).join('') || '<span class="muted small">No training</span>'}</div></div>`).join('') || '<div class="empty">Nothing this month.</div>'}</div>`;
  }
  const cnt = db.sessions.filter(x => x.date >= range[0] && x.date <= range[1] && x.teams.some(t => show.includes(t)));
  return `
    <div class="page-head"><div><h1>Training calendar</h1><p>Each team has its own calendar: pick one to see only its sessions, holidays, cancellations and special days.</p></div>
      <div class="actions"><button class="btn primary" data-act="session-new">${svg('plus')}Add session</button><button class="btn" data-act="special-new">Add special day</button><button class="btn" data-act="ics" title="Download a calendar file students can add to their phones">${svg('down')}Calendar file</button></div></div>
    <div class="filters">
      <select class="select" data-change="cal-team" aria-label="Team"><option value="">${isAdmin() ? 'All teams' : 'All my teams'}</option>${teams.map(t => `<option value="${t}" ${c.team === t ? 'selected' : ''}>${esc(teamName(t))}</option>`).join('')}</select>
      <div class="seg" role="group" aria-label="View"><button class="${c.view === 'week' ? 'on' : ''}" data-act="cal-view" data-v="week">Week</button><button class="${c.view === 'month' ? 'on' : ''}" data-act="cal-view" data-v="month">Month</button><button class="${c.view === 'agenda' ? 'on' : ''}" data-act="cal-view" data-v="agenda">List</button></div>
      <button class="btn sm" data-act="cal-move" data-n="-1" aria-label="Previous">${svg('left')}</button>
      <b style="min-width:150px;text-align:center">${title2}</b>
      <button class="btn sm" data-act="cal-move" data-n="1" aria-label="Next">${svg('right')}</button>
      <button class="btn sm ghost" data-act="cal-today">Today</button>
      <span class="muted small">${cnt.filter(x => x.status === 'scheduled').length} sessions, ${cnt.filter(x => x.status === 'cancelled').length} cancelled</span>
    </div>
    <div class="mb">${legend}</div>
    ${body}`;
};
const WK = { H0: 14, H1: 19, PX: 46 };
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fmtHour = h => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
function weekView(show) {
  const days = D.range(ui.cal.week, D.add(ui.cal.week, 6));
  const byDay = days.map(d => itemsOn(d, show).filter(i => i.kind !== 'comp').map(i => i.x).sort((a, b) => a.start.localeCompare(b.start)));
  const all = byDay.flat();
  // fit the hours to the week: an afternoon programme gets tall, readable hours
  WK.H0 = Math.min(14, ...all.map(x => Math.floor(toMin(x.start) / 60)));
  WK.H1 = Math.max(WK.H0 + 4, 19, ...all.map(x => Math.ceil(toMin(x.end) / 60)));
  WK.PX = Math.max(46, Math.min(96, Math.round(600 / (WK.H1 - WK.H0))));
  const { H0, H1, PX } = WK, hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i);
  const top = t => (Math.max(toMin(t), H0 * 60) - H0 * 60) / 60 * PX;
  const hgt = (a, b) => Math.max(26, (Math.min(toMin(b), H1 * 60) - Math.max(toMin(a), H0 * 60)) / 60 * PX - 3);
  const tipOf = x => `${x.type === 'special' ? x.title : teamName(x.teams[0])}, ${x.start} to ${x.end}, ${x.venue}${x.status === 'cancelled' ? '. Cancelled: ' + x.note : ''}`;
  const colOf = x => x.teams.length > 1 ? 'var(--ink-3)' : sportColor(team(x.teams[0]).sport);
  const cols = days.map((d, di) => {
    const evs = byDay[di];
    // clusters of overlapping sessions
    const clusters = []; let cur = null;
    evs.forEach(x => { if (cur && x.start < cur.end) { cur.items.push(x); if (x.end > cur.end) cur.end = x.end; } else { cur = { start: x.start, end: x.end, items: [x] }; clusters.push(cur); } });
    const html = clusters.map(cl => {
      if (cl.items.length > 2) {
        return `<div class="wk-group" style="top:${top(cl.start) + 1}px;height:${hgt(cl.start, cl.end)}px">${cl.items.map(x => `<span class="wk-line ${x.status === 'cancelled' ? 'cx' : ''}" style="--c:${colOf(x)}" data-act="session" data-id="${x.id}" data-tip="${esc(tipOf(x))}"><i></i><b>${x.start}</b> ${esc(x.type === 'special' ? x.title : teamShort(x.teams[0]))}</span>`).join('')}</div>`;
      }
      const n = cl.items.length;
      return cl.items.map((x, li) => `<span class="wk-ev ev ${x.status === 'cancelled' ? 'cx' : ''} ${x.type === 'special' ? 'sp' : ''}" style="top:${top(x.start) + 1}px;height:${hgt(x.start, x.end)}px;left:calc(${li / n * 100}% + 2px);width:calc(${100 / n}% - 4px);--c:${colOf(x)}" data-act="session" data-id="${x.id}" data-tip="${esc(tipOf(x))}"><span class="t">${x.start} to ${x.end}${x.status === 'cancelled' ? ', cancelled' : ''}</span>${esc(x.type === 'special' ? x.title : teamShort(x.teams[0]) + ' Div')}<span class="t">${esc(x.venue.split(',')[0])}</span></span>`).join('');
    }).join('');
    return `<div class="wk-col ${d === today() ? 'today' : ''} ${holidayOn(d) ? 'hol' : ''}" data-act="slot" data-d="${d}" title="Click an empty time to add a session">
      ${hours.map(() => `<div class="wk-hr" style="height:${PX}px"></div>`).join('')}${html}</div>`;
  }).join('');
  return `<div class="card wk"><div class="wk-inner">
    <div class="wk-row wk-head"><div></div>${days.map(d => `<div class="wk-dh ${d === today() ? 'today' : ''}" data-act="day" data-d="${d}"><span>${D.DAY[D.dow(d)]}</span><b>${D.parse(d).getUTCDate()}</b></div>`).join('')}</div>
    <div class="wk-row wk-allday"><div class="wk-t" style="transform:none;padding-top:6px;height:auto">All day</div>${days.map(d => { const h = holidayOn(d), p = periodOn(d); const comps = itemsOn(d, show).filter(i => i.kind === 'comp'); return `<div class="wk-ad">${h ? `<div class="hol-name">${esc(h.name)}</div>` : p ? `<div class="muted small">${esc(p.name)}</div>` : ''}${comps.map(evChip).join('')}</div>`; }).join('')}</div>
    <div class="wk-row wk-body" style="height:${(H1 - H0) * PX}px"><div class="wk-times">${hours.map(h => `<div class="wk-t" style="height:${PX}px">${fmtHour(h)}</div>`).join('')}</div>${cols}</div>
  </div></div>
  <p class="muted small" style="margin-top:8px">Showing ${fmtHour(H0)} to ${fmtHour(H1)}. Click an empty time to add a session, or a day's date to see everything on it.</p>`;
}
function sessionDrawer(id) {
  const x = db.sessions.find(z => z.id === id); if (!x) return;
  const roster = sessionRoster(x), a = db.att[x.id];
  const p = a ? Object.values(a).filter(v => v === 'P' || v === 'L').length : 0;
  const canEdit = isAdmin() || x.teams.every(t => myTeams().includes(t));
  const label = x.type === 'special' ? x.title : teamName(x.teams[0]);
  openDrawer({
    title: esc(label),
    sub: `${D.fmt(x.date, true)}, ${x.start} to ${x.end}`,
    body: `
      <div class="actions mb">${x.status === 'cancelled' ? `<span class="pill crit">${svg('x')}Cancelled</span>` : `<span class="pill good">${svg('check')}On</span>`}${x.type === 'special' ? `<span class="tag">${esc(x.kind)}</span>` : ''}</div>
      ${x.status === 'cancelled' ? `<div class="banner warn"><span><b>Reason:</b> ${esc(x.note || 'Not given')}</span></div>` : x.note ? `<div class="banner"><span>${esc(x.note)}</span></div>` : ''}
      <dl class="kv"><dt>Where</dt><dd>${esc(x.venue)}</dd><dt>Teams</dt><dd>${x.teams.length === db.teams.length ? 'All teams' : x.teams.map(teamName).map(esc).join(', ')}</dd><dt>Expected</dt><dd>${x.noAttendance ? 'No attendance taken' : plural(roster.length, 'student')}${x.roleOnly ? ' (captains and vice captains)' : ''}</dd>
      ${a ? `<dt>Attendance</dt><dd>${p} of ${Object.keys(a).length} present</dd>` : ''}</dl>
      ${canEdit && x.status === 'scheduled' ? `<div class="section-t">Cancel this session</div><div class="field"><input class="input" name="reason" placeholder="Reason, for example: lightning, pool closed" data-autofocus="no"></div><div class="actions mt"><button class="btn danger" data-act="session-cancel" data-id="${x.id}">Cancel session</button></div>` : ''}`,
    foot: `${canEdit && x.type === 'special' ? `<button class="btn danger" data-act="session-delete" data-id="${x.id}" style="margin-right:auto">Delete</button>` : ''}
      ${canEdit && x.status === 'cancelled' ? `<button class="btn" data-act="session-restore" data-id="${x.id}">Restore session</button>` : ''}
      ${canEdit ? `<button class="btn" data-act="session-edit" data-id="${x.id}">Edit</button>` : ''}
      ${takesAttendance(x) && x.date <= today() && x.teams.some(t => myTeams().includes(t)) ? `<button class="btn primary" data-act="mark" data-id="${x.id}">${a ? 'Edit attendance' : 'Mark attendance'}</button>` : `<button class="btn" data-act="close">Close</button>`}`,
  });
}
function dayDrawer(d) {
  const items = itemsOn(d, ui.cal.team ? [ui.cal.team] : myTeams()), h = holidayOn(d), p = periodOn(d);
  openDrawer({
    title: D.fmt(d, true),
    sub: [h && h.name, p && p.name, termOf(d) && termOf(d).name].filter(Boolean).join(', ') || 'School day',
    body: items.length ? `<div class="list">${items.map(it => evChip(it)).join('')}</div>` : '<div class="empty">Nothing scheduled.</div>',
    foot: `<button class="btn" data-act="special-new" data-d="${d}">Add special day</button><button class="btn primary" data-act="session-new" data-d="${d}">Add session</button>`,
  });
}
function sessionForm(x, special, date, at) {
  const isNew = !x;
  const teams = myTeams();
  x = x || { type: special ? 'special' : 'training', kind: special ? 'Bonding' : '', title: '', teams: ui.cal.team ? [ui.cal.team] : [teams[0]], date: date || today(), start: at || '15:30', end: at ? `${String(Math.min(23, Number(at.slice(0, 2)) + 2)).padStart(2, '0')}${at.slice(2)}` : '18:00', venue: (team(ui.cal.team || teams[0]) || {}).venue || '', noAttendance: false, note: '' };
  const isSp = x.type === 'special';
  openDrawer({
    title: isNew ? (isSp ? 'Add special day' : 'Add training session') : 'Edit session',
    sub: isSp ? 'Leadership training, bonding days, camps, briefings' : 'A one off session, or a weekly run of sessions',
    body: `<form class="form" onsubmit="return false">
      ${isSp ? field('Kind', sel('kind', ['Leadership', 'Bonding', 'Camp', 'Briefing', 'Ceremony', 'Other'], x.kind)) + field('Title', inp('title', x.title, 'text', 'placeholder="Leadership training for captains"')) : ''}
      ${field('Date', inp('date', x.date, 'date'))}
      ${isNew && !isSp ? field('Repeat weekly until', inp('until', '', 'date'), '', 'Leave empty for one session. Public holidays are skipped.') : '<div></div>'}
      ${field('Starts', inp('start', x.start, 'time'))}${field('Ends', inp('end', x.end, 'time'))}
      ${field('Venue', inp('venue', x.venue), 'full')}
      ${field(isSp ? 'Teams' : 'Team', isSp ? `<div class="actions">${teams.map(t => `<label class="check"><input type="checkbox" name="teams" data-multi="1" value="${t}" ${x.teams.includes(t) ? 'checked' : ''}>${esc(teamShort(t))}</label>`).join('')}</div>` : sel('team', teamOpts(teams), x.teams[0]), 'full')}
      ${field('Note', inp('note', x.status === 'cancelled' ? '' : x.note), 'full')}
      <label class="check full"><input type="checkbox" name="noAttendance" ${x.noAttendance ? 'checked' : ''}> No attendance for this one (briefings, ceremonies)</label>
    </form>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="session-save" data-id="${x.id || ''}" data-type="${x.type}">${isNew ? 'Add' : 'Save'}</button>`,
  });
}
function icsFor(teams) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const dt = (d, t) => d.replace(/-/g, '') + 'T' + t.replace(':', '') + '00';
  const escI = s => String(s).replace(/[\\,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ev = [];
  db.sessions.filter(x => x.teams.some(t => teams.includes(t)) && x.status === 'scheduled').forEach(x => ev.push(['BEGIN:VEVENT', `UID:${x.id}@sportsdesk`, `DTSTAMP:${stamp}`, `DTSTART;TZID=Asia/Singapore:${dt(x.date, x.start)}`, `DTEND;TZID=Asia/Singapore:${dt(x.date, x.end)}`, `SUMMARY:${escI(x.type === 'special' ? x.title : teamName(x.teams[0]) + ' training')}`, `LOCATION:${escI(x.venue)}`, 'END:VEVENT'].join('\r\n')));
  db.comps.filter(c => c.teams.some(t => teams.includes(t))).forEach(c => ev.push(['BEGIN:VEVENT', `UID:${c.id}@sportsdesk`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${c.start.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${D.add(c.end, 1).replace(/-/g, '')}`, `SUMMARY:${escI(c.name)}`, `LOCATION:${escI(c.venue)}`, 'END:VEVENT'].join('\r\n')));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sports Desk//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}

/* ================= ATTENDANCE ================= */
VIEWS.attendance = (arg) => {
  const a = ui.att;
  if (arg === 'summary') { a.tab = 'summary'; a.low = true; history.replaceState(null, '', '#/attendance'); }
  if (arg && arg.startsWith('x')) { a.tab = 'mark'; a.sess = arg; a.draft = null; history.replaceState(null, '', '#/attendance'); }
  const tabs = `<div class="seg" role="tablist"><button class="${a.tab === 'mark' ? 'on' : ''}" data-act="att-tab" data-v="mark">Mark a session</button><button class="${a.tab === 'summary' ? 'on' : ''}" data-act="att-tab" data-v="summary">Summary and flags</button></div>`;
  return `<div class="page-head"><div><h1>Attendance</h1><p>Coaches mark each session. Anyone under ${db.settings.threshold}% across the period is flagged. Excused absences (medical leave, school commitments) do not count against.</p></div>${tabs}</div>
    ${a.tab === 'mark' ? attMark() : attSummary()}`;
};
function attMark() {
  const a = ui.att, teams = myTeams(), t = today();
  if (a.team && !teams.includes(a.team)) a.team = '';
  const show = a.team ? [a.team] : teams;
  const all = db.sessions.filter(x => x.date <= t && x.date >= D.add(t, -28) && takesAttendance(x) && x.teams.some(id => show.includes(id))).reverse();
  const list = a.older ? all : all.filter(x => x.date >= D.add(t, -6) || !db.att[x.id] || x.id === a.sess);
  if (!a.sess || !db.sessions.find(x => x.id === a.sess)) { const first = [...list].reverse().find(x => !db.att[x.id] && x.date < t) || list[0]; a.sess = first ? first.id : ''; a.draft = null; }
  const x = db.sessions.find(z => z.id === a.sess);
  const left = `<div class="card sess-list"><div class="card-head"><h2>${a.older ? 'Last four weeks' : 'This week, and anything unmarked'}</h2>
      <select class="select" data-change="att-team" aria-label="Team" style="min-height:30px;font-size:.8rem"><option value="">All</option>${teams.map(id => `<option value="${id}" ${a.team === id ? 'selected' : ''}>${esc(teamShort(id))}</option>`).join('')}</select></div>
    <div class="list">${list.map(s => {
      const m = db.att[s.id], r = markRoster(s);
      const st = m ? `<span class="pill good">${svg('check')}${Object.keys(m).length}/${r.length}</span>` : s.date === t ? '<span class="pill info">Today</span>' : `<span class="pill crit">${svg('alert')}Not marked</span>`;
      return `<div class="li ${s.id === a.sess ? 'on' : ''}" data-act="att-pick" data-id="${s.id}"><div class="datebox"><b>${D.parse(s.date).getUTCDate()}</b><small>${D.DAY[D.dow(s.date)]}</small></div><div class="grow"><div class="t1">${esc(s.type === 'special' ? s.title : teamShort(s.teams[0]) + ' Div')}</div><div class="t2">${s.start}, ${esc(s.venue.split(',')[0])}</div></div>${st}</div>`;
    }).join('') || '<div class="empty">No sessions in the last four weeks.</div>'}</div>
    ${all.length > list.length || a.older ? `<button class="btn sm ghost mt" data-act="att-older">${a.older ? 'Show this week only' : `Show ${all.length - list.length} older sessions`}</button>` : ''}</div>`;
  let right = '<div class="card"><div class="empty">Pick a session to mark.</div></div>';
  if (x) {
    const roster = markRoster(x);
    if (!a.draft) a.draft = { ...(db.att[x.id] || {}) };
    const sy = yearStats();
    const done = roster.filter(s => a.draft[s.id]).length;
    const counts = { P: 0, L: 0, E: 0, A: 0 }; roster.forEach(s => { if (a.draft[s.id]) counts[a.draft[s.id]]++; });
    right = `<div class="card">
      <div class="card-head"><div><h2>${esc(x.type === 'special' ? x.title : teamName(x.teams[0]))}</h2><div class="muted small">${D.fmt(x.date, true)}, ${x.start} to ${x.end}, ${esc(x.venue)}</div></div>
        <button class="btn sm" data-act="att-all">All present</button></div>
      <div class="legend mb"><span><b>P</b> present</span><span><b>L</b> late</span><span><b>E</b> excused</span><span><b>A</b> absent</span><span class="muted">${counts.P} P, ${counts.L} L, ${counts.E} E, ${counts.A} A</span></div>
      ${roster.map(s => `<div class="mark-row"><div><div class="name" style="font-weight:600">${esc(s.name)} ${s.status === 'probation' ? statusPill('probation') : ''}${s.status === 'withdrawn' ? statusPill('withdrawn') : ''}</div><div class="muted small">${esc(school(s.school).short)}, Sec ${s.level}${x.teams.length > 1 ? ', ' + esc(teamShort(s.team)) : ''}${sy[s.id] && sy[s.id].rate != null ? `, ${sy[s.id].rate}% this year` : ''}</div></div>
        <div class="att-seg" role="group" aria-label="Attendance for ${esc(s.name)}">${['P', 'L', 'E', 'A'].map(v => `<button class="${a.draft[s.id] === v ? 'on' : ''}" data-v="${v}" data-act="att-set" data-id="${s.id}" aria-pressed="${a.draft[s.id] === v}">${v}</button>`).join('')}</div></div>`).join('') || '<div class="empty">No students expected at this session.</div>'}
      <div class="actions mt" style="justify-content:space-between;align-items:center"><span class="muted small">${done} of ${roster.length} marked</span><button class="btn primary" data-act="att-save" ${done ? '' : 'disabled'}>Save attendance</button></div>
    </div>`;
  }
  return `<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.6fr)">${left}${right}</div>`;
}
function attPeriod() {
  const a = ui.att, t = today();
  if (a.period === '4w') return [D.add(t, -28), t, 'Last 4 weeks'];
  const term = db.terms.find(x => x.name === a.period);
  if (term) return [term.start, term.end < t ? term.end : t, term.name];
  return [yearStart(), t, 'Year to date'];
}
function attSummary() {
  const a = ui.att, teams = myTeams(), th = db.settings.threshold;
  if (a.team && !teams.includes(a.team)) a.team = '';
  const [from, to] = attPeriod();
  const st = attStats(from, to);
  const pool = myStudents().filter(s => current(s) && (!a.team || s.team === a.team));
  let rows = pool.filter(s => st[s.id] && st[s.id].n).sort((x, y) => st[x.id].rate - st[y.id].rate);
  const low = rows.filter(s => st[s.id].rate < th);
  if (a.low) rows = low;
  const teamRows = (a.team ? [a.team] : teams).map(tid => { const ss = pool.filter(s => s.team === tid && st[s.id] && st[s.id].n); const P = sum(ss, s => st[s.id].P + st[s.id].L), N = sum(ss, s => st[s.id].n); return [tid, N ? Math.round(P / N * 100) : null, ss.filter(s => st[s.id].rate < th).length]; });
  const started = db.terms.filter(x => x.start <= today());
  return `
    <div class="filters">
      <select class="select" data-change="att-team" aria-label="Team"><option value="">${isAdmin() ? 'All teams' : 'All my teams'}</option>${teams.map(id => `<option value="${id}" ${a.team === id ? 'selected' : ''}>${esc(teamName(id))}</option>`).join('')}</select>
      <div class="seg" role="group" aria-label="Period">${[...started.map(x => [x.name, x.name]), ['year', 'Year'], ['4w', '4 weeks']].map(([v, l]) => `<button class="${a.period === v ? 'on' : ''}" data-act="att-period" data-v="${v}">${l}</button>`).join('')}</div>
      <label class="check"><input type="checkbox" data-change="att-low" ${a.low ? 'checked' : ''}> Only below ${th}%</label>
      ${isAdmin() ? `<label class="check">Threshold <input class="input" type="number" min="50" max="100" step="5" value="${th}" data-change="threshold" style="width:72px;min-height:30px"> %</label>` : ''}
    </div>
    <div class="grid">
      <div class="card"><div class="card-head"><h2>By team</h2><span class="muted small">${low.length} flagged</span></div>
        <div class="bars">${teamRows.map(([tid, r, n]) => `<div class="bar-row" data-tip="${esc(teamName(tid))}: ${r == null ? 'no sessions' : r + '%'}, ${n} below ${th}%"><span class="lbl">${esc(teamShort(tid))}</span><span class="trk"><span class="fill" style="width:${r || 0}%;${r != null && r < th ? 'background:var(--crit)' : ''}"></span><span class="mark" style="position:absolute;left:${th}%;top:-3px;bottom:-3px;width:2px;background:var(--ink-3)"></span></span><span class="val">${r == null ? '' : r + '%'}</span></div>`).join('')}</div>
        <p class="muted small mt">The grey line marks ${th}%. A team below it is shown in red.</p></div>
      <div class="table-wrap"><table><thead><tr><th>Student</th><th>Team</th><th>School</th><th class="num">Sessions</th><th class="num" title="Present">P</th><th class="num" title="Late">L</th><th class="num" title="Excused">E</th><th class="num" title="Absent">A</th><th>Rate</th>${isAdmin() ? '<th></th>' : ''}</tr></thead><tbody>
        ${rows.map(s => { const r = st[s.id]; return `<tr class="click" data-act="student" data-id="${s.id}"><td><span class="name">${esc(s.name)}</span> ${s.status === 'probation' ? statusPill('probation') : ''}</td><td>${teamChip(s.team)}</td><td>${esc(school(s.school).short)}</td><td class="num">${r.n + r.E}</td><td class="num">${r.P}</td><td class="num">${r.L}</td><td class="num">${r.E}</td><td class="num">${r.A}</td><td>${pctBar(r)}</td>${isAdmin() ? `<td data-stop>${r.rate < th && s.status === 'active' ? `<button class="btn sm" data-act="to-probation" data-id="${s.id}" data-rate="${r.rate}" title="Put on probation and note the rate">Probation</button>` : ''}</td>` : ''}</tr>`; }).join('') || `<tr><td colspan="10" class="empty">${a.low ? `No one is below ${th}% in this period.` : 'No sessions marked in this period.'}</td></tr>`}
      </tbody></table></div>
    </div>`;
}

/* ================= FLOW BOARDS AND CALENDARS (shared by competitions, key dates, procurement) ================= */
function viewSwitch(key, opts) {
  return `<div class="seg" role="group" aria-label="View">${opts.map(([v, l]) => `<button class="${me.views[key] === v ? 'on' : ''}" data-act="view" data-k="${key}" data-v="${v}" aria-pressed="${me.views[key] === v}">${l}</button>`).join('')}</div>`;
}
// cols: [{ id, title, hint, drop }]; cards: [{ id, col, html, drag }]
function board(key, cols, cards, cap = {}) {
  return `<div class="board" data-board="${key}">${cols.map(c => {
    let list = cards.filter(x => x.col === c.id); const more = cap[c.id] && list.length > cap[c.id] ? list.length - cap[c.id] : 0; if (more) list = list.slice(0, cap[c.id]);
    return `<div class="bcol" data-board="${key}" data-col="${c.id}" ${c.drop ? 'data-drop="1"' : ''}>
      <div class="bcol-h"><h3>${esc(c.title)}</h3><span class="count-pill">${cards.filter(x => x.col === c.id).length}</span></div>
      ${c.hint ? `<div class="bcol-hint">${esc(c.hint)}</div>` : ''}
      ${list.map(x => `<div class="bcard" ${x.drag ? 'draggable="true"' : ''} data-board="${key}" data-card="${x.id}" ${x.act ? `data-act="${x.act}" data-id="${x.id}"` : ''} tabindex="0">${x.html}</div>`).join('')}
      ${more ? `<div class="muted small">and ${more} earlier</div>` : ''}
      ${!list.length ? '<div class="bcol-empty">Nothing here</div>' : ''}
    </div>`;
  }).join('')}</div>
  ${cols.some(c => c.drop) ? '<p class="muted small" style="margin-top:8px">Drag a card to another column to move it, or open it to tick items off.</p>' : ''}`;
}
// a month grid for any dated items: items [{ date, html }]
function monthGrid(key, items) {
  ui.mcal = ui.mcal || {};
  const m = ui.mcal[key] || (ui.mcal[key] = today().slice(0, 7));
  const fd = D.parse(m + '-01'), last = D.iso(new Date(Date.UTC(fd.getUTCFullYear(), fd.getUTCMonth() + 1, 0)));
  const cells = D.range(D.monday(m + '-01'), D.add(D.monday(last), 6)).map(d => {
    const its = items.filter(i => i.date === d), h = holidayOn(d);
    return `<div class="cell ${d.slice(0, 7) !== m ? 'out' : ''} ${h ? 'hol' : ''} ${d === today() ? 'today' : ''}"><span class="dn">${D.parse(d).getUTCDate()}</span>${h ? `<span class="band">${esc(h.name)}</span>` : ''}
      ${its.slice(0, 4).map(i => i.html).join('')}${its.length > 4 ? `<div class="more">${its.length - 4} more</div>` : ''}
      <div class="dots">${its.map(i => `<i style="--c:${i.color || 'var(--accent)'}"></i>`).join('')}</div></div>`;
  }).join('');
  return `<div class="filters"><button class="btn sm" data-act="mcal-move" data-k="${key}" data-n="-1" aria-label="Previous month">${svg('left')}</button>
      <b style="min-width:130px;text-align:center">${D.MONTH[fd.getUTCMonth()]} ${fd.getUTCFullYear()}</b>
      <button class="btn sm" data-act="mcal-move" data-k="${key}" data-n="1" aria-label="Next month">${svg('right')}</button>
      <button class="btn sm ghost" data-act="mcal-today" data-k="${key}">Today</button></div>
    <div class="cal mcal">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dh">${d}</div>`).join('')}${cells}</div>`;
}
const prog = (done, total) => `<span class="prog" aria-label="${done} of ${total} done">${Array.from({ length: total }, (_, i) => `<i class="${i < done ? 'done' : ''}"></i>`).join('')}</span>`;

/* competitions: stages come from the preparation checklist and the dates */
const COMP_COLS = [
  { id: 'plan', title: 'Planning', hint: 'Entry not yet submitted', drop: true },
  { id: 'paper', title: 'Paperwork', hint: 'PES and clearance', drop: true },
  { id: 'squad', title: 'Squad and letters', hint: 'Pick the squad, send excusal letters', drop: true },
  { id: 'ready', title: 'Ready', hint: 'All done before the first match', drop: true },
  { id: 'live', title: 'Competing', hint: 'Moves here on its dates' },
  { id: 'done', title: 'Results', hint: 'Enter the placing' },
];
const PREP = [['entry', 'Entry submitted', 'plan'], ['pes', 'PES submitted', 'paper'], ['clearance', 'Clearance done', 'paper'], ['squad', 'Squad picked', 'squad'], ['letters', 'Excusal letters sent', 'squad']];
const prepDone = (c, k) => k === 'squad' ? c.squad.length > 0 : !!(c.prep || {})[k];
function compStage(c) { const s = compStatus(c); if (s === 'done') return 'done'; if (s === 'live') return 'live'; for (const [k, , st] of PREP) if (!prepDone(c, k)) return st; return 'ready'; }
function moveComp(c, col) {
  const order = COMP_COLS.map(x => x.id), to = order.indexOf(col);
  if (to < 0 || !COMP_COLS[to].drop) { toast('Competitions move to Competing and Results on their own dates'); return false; }
  if (compStatus(c) !== 'upcoming') { toast('This one has started; its column follows its dates'); return false; }
  PREP.forEach(([k, , st]) => { if (k === 'squad') return; c.prep[k] = order.indexOf(st) < to; });
  if (to > order.indexOf('squad') && !c.squad.length) toast('Pick the squad on the competition page to finish this stage');
  return true;
}
function compDrawer(id) {
  const c = db.comps.find(z => z.id === id); if (!c) return;
  const canEdit = isAdmin() || c.teams.some(t => myTeams().includes(t));
  openDrawer({
    title: esc(c.name), sub: `${D.span(c.start, c.end)}, ${esc(c.venue)}`,
    body: `<div class="actions mb"><span class="tag">${esc(c.series)}</span>${c.teams.map(teamChip).join('')}<span class="pill info">${esc(COMP_COLS.find(x => x.id === compStage(c)).title)}</span></div>
      <div class="section-t">Preparation</div>
      <div class="list">${PREP.map(([k, label]) => `<label class="li check" style="color:var(--ink)"><input type="checkbox" ${prepDone(c, k) ? 'checked' : ''} ${!canEdit || k === 'squad' ? 'disabled' : ''} data-change="prep" data-c="${c.id}" data-k="${k}"> <span class="grow">${label}</span>${k === 'squad' ? `<span class="muted small">${plural(c.squad.length, 'student')}, set on the competition page</span>` : ''}</label>`).join('')}</div>`,
    foot: `<button class="btn" data-act="close">Close</button><a class="btn primary" href="#/competition/${c.id}" data-act="close-nav">Open competition</a>`,
  });
}

/* key dates: To do, In progress, Done */
const DL_COLS = [{ id: 'todo', title: 'To do', drop: true }, { id: 'doing', title: 'In progress', drop: true }, { id: 'done', title: 'Done', drop: true }];

/* procurement: the column is the step being worked on */
const PROC_COLS = [
  { id: 'aor', title: 'Approval (AOR)', drop: true }, { id: 'quote', title: 'Quotation', drop: true }, { id: 'award', title: 'Evaluation and award', drop: true },
  { id: 'order', title: 'Purchase order', drop: true }, { id: 'deliv', title: 'Delivery', drop: true }, { id: 'pay', title: 'Payment', drop: true }, { id: 'complete', title: 'Complete', drop: true },
];
const STEP_COL = { 'AOR approved': 'aor', 'ITQ published': 'quote', 'ITQ closed': 'quote', 'Quotes obtained': 'quote', 'Evaluation done': 'award', 'Award approved': 'award', 'PO issued': 'order', 'Delivered': 'deliv', 'Paid': 'pay' };
const procCol = q => { const st = procState(q); return st.next ? (STEP_COL[st.next.name] || 'aor') : 'complete'; };
function moveProc(q, col) {
  const order = PROC_COLS.map(x => x.id), to = order.indexOf(col);
  q.steps.forEach(s => { s.done = order.indexOf(STEP_COL[s.name] || 'aor') < to; });
  return true;
}
const DROP = {
  comp: (id, col) => { const c = db.comps.find(z => z.id === id); if (!c || compStage(c) === col) return; if (moveComp(c, col)) rerender(`Moved ${c.name} to ${COMP_COLS.find(x => x.id === col).title}`); },
  dl: (id, col) => { const d = db.deadlines.find(z => z.id === id); if (!d || d.status === col) return; d.status = col; d.done = col === 'done'; rerender(`Moved key date to ${DL_COLS.find(x => x.id === col).title}: ${d.title}`); },
  proc: (id, col) => { const q = db.procurements.find(z => z.id === id); if (!q || procCol(q) === col) return; moveProc(q, col); rerender(`Moved ${q.title} to ${PROC_COLS.find(x => x.id === col).title}`); },
};

/* ================= COMPETITIONS ================= */
VIEWS.competitions = () => {
  const f = ui.comp, teams = myTeams();
  let list = db.comps.filter(c => c.teams.some(t => teams.includes(t)));
  if (f.sport) list = list.filter(c => team(c.team).sport === f.sport);
  if (f.series) list = list.filter(c => c.series === f.series);
  if (f.when === 'upcoming') list = list.filter(c => compStatus(c) !== 'done').sort(by('start'));
  else if (f.when === 'done') list = list.filter(c => compStatus(c) === 'done').sort((a, b) => b.start.localeCompare(a.start));
  else list.sort(by('start'));
  const v = me.views.comp;
  let body = '';
  if (v === 'flow') {
    const all = db.comps.filter(c => c.teams.some(t => teams.includes(t)) && (!f.sport || team(c.team).sport === f.sport) && (!f.series || c.series === f.series));
    const cards = all.map(c => {
      const st = compStage(c), n = PREP.filter(([k]) => prepDone(c, k)).length, canEdit = isAdmin() || c.teams.some(t => teams.includes(t));
      const next = PREP.find(([k]) => !prepDone(c, k));
      return { id: c.id, col: st, drag: canEdit && compStatus(c) === 'upcoming', act: 'comp-card', sort: st === 'done' ? -D.parse(c.end) : D.parse(c.start),
        html: `<div class="bcard-top"><span class="tag">${esc(c.series)}</span>${st === 'done' ? (c.placing ? `<span class="pill info">${esc(c.placing)}</span>` : '<span class="pill warn">Placing to enter</span>') : st === 'live' ? '<span class="pill good">On now</span>' : `<span class="countdown">${relDays(c.start)}</span>`}</div>
          <div class="t1">${esc(c.name)}</div><div class="t2">${D.span(c.start, c.end)}</div>
          <div class="bcard-foot">${c.teams.map(teamChip).join('')}</div>
          ${st !== 'done' && st !== 'live' ? `<div class="bcard-foot">${prog(n, PREP.length)}<span class="muted small">${next ? 'Next: ' + next[1] : 'Ready'}</span></div>` : ''}` };
    }).sort((a, b) => a.sort - b.sort);
    body = board('comp', COMP_COLS, cards, { done: 6 });
  } else if (v === 'calendar') {
    const items = [];
    db.comps.filter(c => c.teams.some(t => teams.includes(t)) && (!f.sport || team(c.team).sport === f.sport) && (!f.series || c.series === f.series)).forEach(c => compDays(c).forEach(d => {
      const fx = c.fixtures.find(x => x.date === d);
      items.push({ date: d, color: sportColor(team(c.team).sport), html: `<a class="ev comp" style="--c:${sportColor(team(c.team).sport)}" href="#/competition/${c.id}"><span class="t">${fx ? esc(fx.stage) : esc(c.series)}</span>${esc(c.name)}</a>` });
    }));
    body = monthGrid('comp', items);
  }
  return `
    <div class="page-head"><div><h1>Competitions</h1><p>NSG and other events: dates, venue, division, squad, fixtures and results.</p></div>
      <div class="actions">${viewSwitch('comp', [['flow', 'Flow'], ['calendar', 'Calendar'], ['list', 'List']])}${isAdmin() ? `<button class="btn primary" data-act="comp-new">${svg('plus')}Add competition</button>` : ''}</div></div>
    <div class="filters">
      ${v === 'list' ? `<div class="seg" role="group">${[['upcoming', 'Upcoming'], ['done', 'Completed'], ['all', 'All']].map(([v, l]) => `<button class="${f.when === v ? 'on' : ''}" data-act="comp-when" data-v="${v}">${l}</button>`).join('')}</div>` : ''}
      <select class="select" data-change="comp-f" data-k="sport" aria-label="Sport"><option value="">All sports</option>${sportOpts(mySports()).map(([v, l]) => `<option value="${v}" ${f.sport === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select class="select" data-change="comp-f" data-k="series" aria-label="Series"><option value="">All series</option>${['NSG', 'NSA', 'Invitational', 'Friendly'].map(v => `<option ${f.series === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
    </div>
    ${v !== 'list' ? body : `<div class="grid g3">${list.map(c => {
      const s = compStatus(c), fx = c.fixtures, w = fx.filter(x => fixtureResult(x) === 'W').length, l = fx.filter(x => fixtureResult(x) === 'L').length, d = fx.filter(x => fixtureResult(x) === 'D').length;
      return `<a class="card comp-card" href="#/competition/${c.id}" style="color:inherit;text-decoration:none">
        <div class="row"><span class="tag">${esc(c.series)}</span>${s === 'done' ? (c.placing ? `<span class="pill info">${esc(c.placing)}</span>` : '<span class="pill neutral">Completed</span>') : s === 'live' ? '<span class="pill good">On now</span>' : `<span class="countdown">${relDays(c.start)}</span>`}</div>
        <h3>${esc(c.name)}</h3>
        <div class="actions" style="gap:10px">${c.teams.map(teamChip).join('')}</div>
        <div class="muted small">${D.span(c.start, c.end)}<br>${esc(c.venue)}</div>
        <div class="row small"><span>${plural(c.squad.length, 'student')} in squad</span>${fx.some(fixtureResult) ? `<span class="muted">W${w} D${d} L${l}</span>` : ''}</div>
      </a>`;
    }).join('') || '<div class="empty">No competitions match.</div>'}</div>`}`;
};
VIEWS.competition = (id) => {
  const c = db.comps.find(z => z.id === id);
  if (!c) return '<div class="empty">Competition not found. <a href="#/competitions">Back to competitions</a></div>';
  const canEdit = isAdmin() || c.teams.some(t => myTeams().includes(t));
  const tm = team(c.team), sp = sportOf(tm.sport), s = compStatus(c);
  const pool = db.students.filter(st => c.teams.includes(st.team) && current(st)).sort(by('name'));
  const squad = c.squad.map(student).filter(Boolean);
  const isTeam = sp.format === 'team';
  // fixtures or individual results
  const fixtures = isTeam ? `<div class="card mt"><div class="card-head"><h2>Fixtures and results</h2>${canEdit ? `<button class="btn sm" data-act="fx-add" data-id="${c.id}">${svg('plus')}Add fixture</button>` : ''}</div>
    ${c.fixtures.length ? `<div class="table-wrap"><table><thead><tr><th>Date</th><th>Stage</th><th>Opponent</th><th>Score (us : them)</th><th>Result</th>${canEdit ? '<th></th>' : ''}</tr></thead><tbody>
      ${c.fixtures.slice().sort(by('date')).map(f => { const r = fixtureResult(f); return `<tr><td class="nowrap">${D.fmt(f.date, true)}</td>
        <td>${canEdit ? `<input class="input" style="min-width:110px" value="${esc(f.stage)}" data-change="fx" data-c="${c.id}" data-f="${f.id}" data-k="stage">` : esc(f.stage)}</td>
        <td>${canEdit ? `<input class="input" style="min-width:130px" value="${esc(f.opponent)}" data-change="fx" data-c="${c.id}" data-f="${f.id}" data-k="opponent">` : esc(f.opponent)}</td>
        <td class="score">${canEdit ? `<input class="input" type="number" min="0" value="${esc(f.us)}" data-change="fx" data-c="${c.id}" data-f="${f.id}" data-k="us" aria-label="Our score"> : <input class="input" type="number" min="0" value="${esc(f.them)}" data-change="fx" data-c="${c.id}" data-f="${f.id}" data-k="them" aria-label="Their score">` : (r ? `${f.us} : ${f.them}` : '')}</td>
        <td>${r ? `<b class="${{ W: 'res-w', L: 'res-l', D: 'res-d' }[r]}">${{ W: 'Won', L: 'Lost', D: 'Drew' }[r]}</b>` : '<span class="muted small">To play</span>'}</td>
        ${canEdit ? `<td><button class="btn sm ghost" data-act="fx-del" data-c="${c.id}" data-f="${f.id}" aria-label="Remove fixture">${svg('x')}</button></td>` : ''}</tr>`; }).join('')}
    </tbody></table></div>` : '<div class="empty">No fixtures yet. Add them once the ballot is out.</div>'}</div>`
    : `<div class="card mt"><div class="card-head"><h2>Individual results</h2>${canEdit ? `<button class="btn sm" data-act="entry-add" data-id="${c.id}">${svg('plus')}Add result</button>` : ''}</div>
    ${c.entries.length ? `<div class="table-wrap"><table><thead><tr><th>Student</th><th>Event</th><th>Time or mark</th><th>Placing</th>${canEdit ? '<th></th>' : ''}</tr></thead><tbody>
      ${c.entries.slice().sort((a, b) => a.event.localeCompare(b.event) || Number(a.placing) - Number(b.placing)).map(e => { const st = student(e.student); return `<tr><td><span class="name">${esc(st ? st.name : 'Unknown')}</span></td><td>${esc(e.event)}</td><td>${esc(e.mark)}</td><td>${Number(e.placing) <= 3 ? `<span class="pill info">${ordinal(Number(e.placing))}</span>` : esc(e.placing ? ordinal(Number(e.placing)) : '')}</td>${canEdit ? `<td><button class="btn sm ghost" data-act="entry-del" data-c="${c.id}" data-e="${e.id}" aria-label="Remove">${svg('x')}</button></td>` : ''}</tr>`; }).join('')}
    </tbody></table></div>` : '<div class="empty">No results yet.</div>'}</div>`;
  // excusal
  const missDays = compDays(c).filter(isSchoolDay);
  const bySchool = db.schools.map(sc => ({ sc, studs: squad.filter(st => st.school === sc.id) })).filter(x => x.studs.length);
  const excusal = `<div class="card mt excusal"><div class="card-head"><div><h2>Excusal list by school</h2><div class="muted small">${missDays.length ? `${plural(missDays.length, 'school day')} affected: ${missDays.map(d => D.short(d)).join(', ')}` : 'No school days affected.'}</div></div>
      <div class="actions no-print"><button class="btn sm" data-act="print-excusal">${svg('print')}Print</button></div></div>
    ${missDays.length && bySchool.length ? bySchool.map(({ sc, studs }) => `<div class="li" style="align-items:flex-start"><div class="grow"><div class="t1">${esc(sc.name)}</div><div class="t2">Principal ${esc((person(sc.principal) || {}).name || '')}, mentor ${esc((person(sc.mentor) || {}).name || '')}</div>
        <div class="small" style="margin-top:4px">${studs.map(st => `${esc(st.name)} (Sec ${st.level})`).join(', ')}</div></div>
        <button class="btn sm no-print" data-act="letter" data-c="${c.id}" data-s="${sc.id}">${svg('mail')}Letter</button></div>`).join('') : '<div class="empty">Pick the squad first; the list fills in by school.</div>'}
  </div>`;
  return `
    <div class="no-print" style="margin-bottom:10px"><a href="#/competitions">${svg('left').replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"')} Competitions</a></div>
    <div class="page-head"><div><div class="actions" style="margin-bottom:6px"><span class="tag">${esc(c.series)}</span>${c.teams.map(teamChip).join('')}</div><h1>${esc(c.name)}</h1>
      <p>${D.span(c.start, c.end)} at ${esc(c.venue)}</p></div>
      <div class="actions no-print">${isAdmin() ? `<button class="btn danger" data-act="comp-delete" data-id="${c.id}">Delete</button><button class="btn" data-act="comp-edit" data-id="${c.id}">Edit details</button>` : ''}</div></div>
    <div class="grid g21">
      <div class="card"><div class="card-head"><h2>Details</h2></div>
        <dl class="kv"><dt>Status</dt><dd>${s === 'done' ? 'Completed' : s === 'live' ? 'On now' : `Starts ${relDays(c.start)}`}</dd><dt>Dates</dt><dd>${D.span(c.start, c.end)}</dd><dt>Venue</dt><dd>${esc(c.venue)}</dd><dt>Division</dt><dd>${c.teams.map(teamName).map(esc).join(', ')}</dd>
        <dt>Final placing</dt><dd>${canEdit ? `<input class="input" value="${esc(c.placing)}" placeholder="${s === 'done' ? 'For example: 2nd, Quarterfinalist' : 'After the event'}" data-change="placing" data-id="${c.id}" style="max-width:220px">` : esc(c.placing || 'Not yet')}</dd></dl></div>
      <div class="card"><div class="card-head"><h2>Squad</h2><span class="muted small">${squad.length} of ${pool.length} picked</span></div>
        <div style="max-height:300px;overflow:auto">${pool.map(st => `<label class="check" style="display:flex;padding:4px 0"><input type="checkbox" ${c.squad.includes(st.id) ? 'checked' : ''} ${canEdit ? '' : 'disabled'} data-change="squad" data-c="${c.id}" data-id="${st.id}"> <span style="flex:1">${esc(st.name)} <span class="muted small">${esc(school(st.school).short)}${c.teams.length > 1 ? ', ' + esc(teamShort(st.team)) : ''}</span></span>${st.status === 'probation' ? statusPill('probation') : ''}</label>`).join('') || '<div class="empty">No students on this team.</div>'}</div></div>
    </div>
    ${fixtures}
    ${excusal}`;
};
function compForm(c) {
  const isNew = !c;
  c = c || { name: '', series: 'NSG', team: db.teams[0].id, teams: [db.teams[0].id], start: today(), end: today(), venue: '' };
  openDrawer({
    title: isNew ? 'Add competition' : 'Edit competition',
    body: `<form class="form" onsubmit="return false">
      ${field('Name', inp('name', c.name, 'text', 'placeholder="NSG Water Polo B Division"'), 'full')}
      ${field('Series', sel('series', ['NSG', 'NSA', 'Invitational', 'Friendly'], c.series))}
      ${field('Team', sel('team', teamOpts(), c.team), '', 'Add other teams below if they compete too')}
      ${field('Starts', inp('start', c.start, 'date'))}${field('Ends', inp('end', c.end, 'date'))}
      ${field('Venue', inp('venue', c.venue), 'full')}
      ${field('Also competing', `<div class="actions">${db.teams.map(t => `<label class="check"><input type="checkbox" name="teams" data-multi="1" value="${t.id}" ${c.teams.includes(t.id) && t.id !== c.team ? 'checked' : ''}>${esc(teamShort(t.id))}</label>`).join('')}</div>`, 'full')}
    </form>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="comp-save" data-id="${c.id || ''}">${isNew ? 'Add competition' : 'Save'}</button>`,
  });
}
function letterText(c, sc) {
  const pr = person(sc.principal), studs = c.squad.map(student).filter(st => st && st.school === sc.id);
  const days = compDays(c).filter(isSchoolDay);
  return `Dear ${pr ? pr.name : 'Principal'},

${c.name}: request to excuse students

The following ${studs.length === 1 ? 'student' : 'students'} from ${sc.name} ${studs.length === 1 ? 'has' : 'have'} been selected for ${c.name} at ${c.venue}, held from ${D.span(c.start, c.end)}.

${studs.map((st, i) => `${i + 1}. ${st.name} (Sec ${st.level})`).join('\n')}

We seek your approval to excuse ${studs.length === 1 ? 'this student' : 'these students'} from lessons on: ${days.map(d => D.fmt(d, true)).join('; ')}. Match times will be confirmed by the coach; students will return to school where the schedule allows.

Please contact me if you have any questions.

Yours sincerely,
${(person(db.people.find(p => p.role === 'staff').id) || {}).name || 'Programme Lead'}
${db.settings.programme}`;
}

/* ================= RESULTS ================= */
VIEWS.results = () => {
  const f = ui.res;
  const tabs = `<div class="seg">${[['log', 'Achievements'], ['comps', 'Competition results'], ['reports', 'Reports']].map(([v, l]) => `<button class="${f.tab === v ? 'on' : ''}" data-act="res-tab" data-v="${v}">${l}</button>`).join('')}</div>`;
  let body = '';
  const studs = new Set(myStudents().map(s => s.id));
  if (f.tab === 'log') {
    let list = achievements().filter(x => studs.has(x.student));
    if (f.sport) list = list.filter(x => { const s = student(x.student); return s && team(s.team).sport === f.sport; });
    if (f.type) list = list.filter(x => x.type === f.type);
    if (f.q) list = list.filter(x => { const s = student(x.student); return s && s.name.toLowerCase().includes(f.q.toLowerCase()); });
    body = `<div class="filters">
      <input class="input search" id="res-q" placeholder="Search by student" value="${esc(f.q)}" data-input="res-q">
      <select class="select" data-change="res-f" data-k="sport"><option value="">All sports</option>${sportOpts(mySports()).map(([v, l]) => `<option value="${v}" ${f.sport === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <select class="select" data-change="res-f" data-k="type"><option value="">All types</option>${['Placing', 'Award', 'Colours', 'Selection'].map(v => `<option ${f.type === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <span class="muted small">${plural(list.length, 'record')}. Team placings come from competition results automatically.</span></div>
      <div class="table-wrap"><table><thead><tr><th>Date</th><th>Student</th><th>School</th><th>Sport</th><th>Type</th><th>Achievement</th><th>Event</th><th>Level</th><th></th></tr></thead><tbody>
      ${list.map(x => { const s = student(x.student); if (!s) return ''; return `<tr><td class="nowrap">${D.fmt(x.date)}</td><td><a href="#" data-act="student" data-id="${s.id}" class="name">${esc(s.name)}</a></td><td>${esc(school(s.school).short)}</td><td>${teamChip(s.team)}</td><td><span class="tag">${x.type}</span></td><td>${esc(x.title)}</td><td class="small">${esc(x.event)}</td><td>${esc(x.level)}</td><td>${x.derived ? `<a class="small" href="#/competition/${x.comp}">From results</a>` : `<button class="btn sm ghost" data-act="award-del" data-id="${x.id}" aria-label="Remove">${svg('x')}</button>`}</td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Nothing recorded yet.</td></tr>'}
      </tbody></table></div>`;
  } else if (f.tab === 'comps') {
    const done = db.comps.filter(c => compStatus(c) === 'done' && c.teams.some(t => myTeams().includes(t))).sort((a, b) => b.start.localeCompare(a.start));
    body = `<div class="table-wrap"><table><thead><tr><th>Competition</th><th>Team</th><th>Dates</th><th>Series</th><th>Record</th><th>Placing</th></tr></thead><tbody>
      ${done.map(c => { const r = c.fixtures.map(fixtureResult).filter(Boolean); const tops = c.entries.filter(e => Number(e.placing) <= 3).length; return `<tr class="click" data-act="go" data-href="#/competition/${c.id}"><td><span class="name">${esc(c.name)}</span></td><td>${c.teams.map(teamChip).join(' ')}</td><td class="nowrap">${D.span(c.start, c.end)}</td><td><span class="tag">${c.series}</span></td><td>${r.length ? `W${r.filter(x => x === 'W').length} D${r.filter(x => x === 'D').length} L${r.filter(x => x === 'L').length}` : c.entries.length ? `${plural(tops, 'podium finish', 'podium finishes')}` : ''}</td><td>${c.placing ? `<span class="pill info">${esc(c.placing)}</span>` : '<span class="muted small">Not entered</span>'}</td></tr>`; }).join('') || '<tr><td colspan="6" class="empty">No completed competitions yet.</td></tr>'}
    </tbody></table></div>`;
  } else body = reportsView();
  return `<div class="page-head"><div><h1>Results and achievements</h1><p>Match results, placings, awards and colours for each student, and for reporting to management.</p></div>
    <div class="actions">${tabs}${f.tab === 'log' ? `<button class="btn primary" data-act="award-new">${svg('plus')}Add award or colours</button>` : ''}</div></div>${body}`;
};
function reportsView() {
  const cur = myStudents().filter(current), sy = yearStats();
  const done = db.comps.filter(c => compStatus(c) === 'done' && c.teams.some(t => myTeams().includes(t)));
  const ach = achievements().filter(x => cur.some(s => s.id === x.student) && x.date >= yearStart());
  const lv = ['International', 'National', 'Zonal', 'School'].map(l => [l, ach.filter(x => x.level === l).length]);
  const teamAtt = myTeams().map(tid => { const ss = cur.filter(s => s.team === tid && sy[s.id] && sy[s.id].n); const P = sum(ss, s => sy[s.id].P + sy[s.id].L), N = sum(ss, s => sy[s.id].n); return [tid, N ? Math.round(P / N * 100) : null, ss.filter(s => sy[s.id].rate < db.settings.threshold).length]; });
  return `<div class="grid no-print">
      <div class="card"><h2>Management summary</h2><p class="muted small" style="margin:6px 0 12px">One page: headcount, results, achievements and attendance as of ${D.fmt(today())}. Print it or save as PDF.</p><button class="btn primary" data-act="print">${svg('print')}Print summary</button></div>
    </div>
    <div class="card mt">
      <h2>${esc(db.settings.programme)}: summary as of ${D.fmt(today())}</h2>
      <div class="grid g4 mt">
        <div><div class="muted small">Students</div><div style="font-size:1.4rem;font-weight:700">${cur.length}</div></div>
        <div><div class="muted small">Competitions completed</div><div style="font-size:1.4rem;font-weight:700">${done.length}</div></div>
        <div><div class="muted small">Achievements this year</div><div style="font-size:1.4rem;font-weight:700">${ach.length}</div></div>
        <div><div class="muted small">Below ${db.settings.threshold}% attendance</div><div style="font-size:1.4rem;font-weight:700">${flagged(cur, sy).length}</div></div>
      </div>
      <div class="grid g2 mt">
        <div><h3 class="mb">Headcount by sport and school</h3><div class="table-wrap"><table><thead><tr><th>Sport</th>${db.schools.map(s => `<th class="num" title="${esc(s.name)}">${esc(s.short.split(' ')[0])}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
          ${mySports().map(sp => { const ss = cur.filter(s => team(s.team).sport === sp); return `<tr><td>${sportChip(sp)}</td>${db.schools.map(sc => `<td class="num">${ss.filter(s => s.school === sc.id).length || ''}</td>`).join('')}<td class="num"><b>${ss.length}</b></td></tr>`; }).join('')}
        </tbody></table></div></div>
        <div><h3 class="mb">Results this year</h3><div class="table-wrap"><table><thead><tr><th>Competition</th><th>Placing</th></tr></thead><tbody>${done.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(c.placing || (c.entries.length ? plural(c.entries.filter(e => Number(e.placing) <= 3).length, 'podium finish', 'podium finishes') : ''))}</td></tr>`).join('') || '<tr><td colspan="2" class="empty">None yet</td></tr>'}</tbody></table></div></div>
        <div><h3 class="mb">Achievements by level</h3><div class="table-wrap"><table><tbody>${lv.map(([l, n]) => `<tr><td>${l}</td><td class="num"><b>${n}</b></td></tr>`).join('')}</tbody></table></div></div>
        <div><h3 class="mb">Attendance by team, year to date</h3><div class="table-wrap"><table><thead><tr><th>Team</th><th class="num">Rate</th><th class="num">Flagged</th></tr></thead><tbody>${teamAtt.map(([t, r, n]) => `<tr><td>${esc(teamName(t))}</td><td class="num">${r == null ? '' : r + '%'}</td><td class="num">${n || ''}</td></tr>`).join('')}</tbody></table></div></div>
      </div>
    </div>`;
}
function awardForm() {
  const studs = myStudents().filter(current).sort(by('name'));
  openDrawer({
    title: 'Add award, colours or selection',
    sub: 'Placings from competitions are added on their own, from the results you enter.',
    body: `<form class="form" onsubmit="return false">
      ${field('Student', `<input class="input" name="student" list="stud-list" placeholder="Start typing a name"><datalist id="stud-list">${studs.map(s => `<option value="${esc(s.name)}">${esc(teamShort(s.team))}, ${esc(school(s.school).short)}</option>`).join('')}</datalist>`, 'full')}
      ${field('Type', sel('type', ['Award', 'Colours', 'Selection', 'Placing'], 'Award'))}
      ${field('Level', sel('level', ['School', 'Zonal', 'National', 'International'], 'School'))}
      ${field('Title', inp('title', '', 'text', 'placeholder="Most Valuable Player, Half Colours"'), 'full')}
      ${field('Event or awarded by', inp('event'), 'full')}
      ${field('Date', inp('date', today(), 'date'))}
    </form>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="award-save">Add</button>`,
  });
}

/* ================= CONTACTS ================= */
const ROLES = [['', 'Everyone'], ['coach', 'Coaches'], ['mentor', 'School mentors'], ['principal', 'Principals'], ['sportsg', 'SportSG'], ['nsa', 'NSAs'], ['staff', 'Programme staff']];
VIEWS.contacts = () => {
  const f = ui.con;
  let list = db.people.filter(p => (!f.role || p.role === f.role) && (!f.q || (p.name + ' ' + p.org + ' ' + p.title + ' ' + sportName(p.sport || '')).toLowerCase().includes(f.q.toLowerCase())));
  const order = ROLES.map(r => r[0]);
  list.sort((a, b) => order.indexOf(a.role) - order.indexOf(b.role) || a.name.localeCompare(b.name));
  const who = f.who && db.students.find(s => s.name.toLowerCase() === f.who.toLowerCase());
  const studs = myStudents().filter(current).sort(by('name'));
  const card = p => `<div class="card"><div class="row" style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><div style="font-weight:700">${esc(p.name)}</div><div class="muted small">${esc(p.title)}</div></div>${p.sport ? sportChip(p.sport) : ''}</div>
    <div class="small" style="margin:8px 0">${esc(p.org)}</div>
    <div class="actions"><a class="btn sm" href="mailto:${esc(p.email)}">${svg('mail')}Email</a><a class="btn sm" href="tel:${esc(p.phone.replace(/ /g, ''))}">${svg('phone')}${esc(p.phone)}</a><button class="btn sm ghost" data-act="copy" data-v="${esc(p.email)}" title="Copy email address">${svg('copy')}</button>${isAdmin() ? `<button class="btn sm ghost" data-act="person-edit" data-id="${p.id}">Edit</button>` : ''}</div></div>`;
  let whoCard = '';
  if (who) { const tm = team(who.team), sc = school(who.school); whoCard = `<div class="grid g3 mt">${[person(tm.coach), person(sc.mentor), person(sc.principal)].filter(Boolean).map(card).join('')}</div>`; }
  return `<div class="page-head"><div><h1>Contacts</h1><p>Coaches, school mentors, principals, SportSG and NSA contacts, in one place.</p></div>${isAdmin() ? `<button class="btn primary" data-act="person-new">${svg('plus')}Add contact</button>` : ''}</div>
    <div class="card mb"><div class="card-head"><h2>Who to contact about a student</h2></div>
      <input class="input" id="con-who" list="who-list" placeholder="Type a student's name" value="${esc(f.who)}" data-input="con-who" style="width:100%;max-width:420px"><datalist id="who-list">${studs.map(s => `<option value="${esc(s.name)}">${esc(teamShort(s.team))}, ${esc(school(s.school).short)}</option>`).join('')}</datalist>
      ${who ? `<div class="muted small" style="margin-top:8px">${esc(who.name)}: ${esc(teamName(who.team))}, ${esc(school(who.school).name)}. Coach, school mentor and principal:</div>${whoCard}` : ''}
    </div>
    <div class="filters"><div class="seg">${ROLES.map(([v, l]) => `<button class="${f.role === v ? 'on' : ''}" data-act="con-role" data-v="${v}">${l}</button>`).join('')}</div>
      <input class="input search" id="con-q" placeholder="Search name, school, sport" value="${esc(f.q)}" data-input="con-q"></div>
    <div class="grid g3">${list.map(card).join('') || '<div class="empty">No one matches.</div>'}</div>`;
};
function personForm(p) {
  const isNew = !p;
  p = p || { name: '', role: 'coach', title: '', org: '', email: '', phone: '', sport: '' };
  openDrawer({
    title: isNew ? 'Add contact' : 'Edit contact',
    body: `<form class="form" onsubmit="return false">
      ${field('Name', inp('name', p.name), 'full')}
      ${field('Group', sel('role', ROLES.slice(1), p.role))}
      ${field('Sport', sel('sport', [['', 'None'], ...sportOpts()], p.sport || ''))}
      ${field('Title or role', inp('title', p.title), 'full')}
      ${field('Organisation', inp('org', p.org), 'full')}
      ${field('Email', inp('email', p.email, 'email'))}${field('Phone', inp('phone', p.phone, 'tel'))}
    </form>`,
    foot: `${!isNew ? `<button class="btn danger" data-act="person-delete" data-id="${p.id}" style="margin-right:auto">Delete</button>` : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="person-save" data-id="${p.id || ''}">Save</button>`,
  });
}

/* ================= KEY DATES ================= */
const DL_TYPES = ['PES', 'Try out', 'Application', 'Ballot', 'Excusal letter', 'Clearance', 'Intake', 'Other'];
VIEWS.deadlines = () => {
  const f = ui.dl, t = today();
  let items = deadlineItems();
  if (f.type) items = items.filter(d => d.type === f.type);
  if (f.sport) items = items.filter(d => d.sport === f.sport);
  if (!f.done) items = items.filter(d => !d.done);
  items.sort(by('date'));
  const groups = [];
  const od = items.filter(d => !d.done && d.date < t); if (od.length) groups.push(['Overdue', od]);
  const soon = items.filter(d => !od.includes(d) && d.date >= t && d.date <= D.add(t, 14)); if (soon.length) groups.push(['Next two weeks', soon]);
  const rest = items.filter(d => !od.includes(d) && !soon.includes(d));
  const months = {}; rest.forEach(d => { const k = d.date.slice(0, 7); (months[k] = months[k] || []).push(d); });
  Object.keys(months).sort().forEach(k => { const dt = D.parse(k + '-01'); groups.push([`${D.MONTH[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`, months[k]]); });
  const row = d => {
    const n = D.diff(t, d.date), late = !d.done && n < 0;
    return `<div class="li" style="${d.done ? 'opacity:.6' : ''}">
      ${d.src === 'deadline' && isAdmin() ? `<input type="checkbox" class="check" style="width:18px;height:18px" data-change="dl-done" data-id="${d.id}" ${d.done ? 'checked' : ''} aria-label="Done">` : `<span style="width:18px"></span>`}
      <div class="datebox"><b>${D.parse(d.date).getUTCDate()}</b><small>${D.MON[D.parse(d.date).getUTCMonth()]}</small></div>
      <div class="grow"><div class="t1" style="${d.done ? 'text-decoration:line-through' : ''}">${esc(d.title)}</div><div class="t2">${d.note ? esc(d.note) + '. ' : ''}${d.src === 'proc' ? '<a href="#/budget">Open in budget</a>' : ''}</div></div>
      <span class="tag">${esc(d.type)}</span>${d.sport ? sportChip(d.sport) : '<span class="muted small">All sports</span>'}
      <span class="small nowrap ${late ? '' : 'muted'}" style="min-width:92px;text-align:right;${late ? 'color:var(--crit-ink);font-weight:600' : ''}">${d.done ? 'Done' : late ? `${-n} days late` : relDays(d.date)}</span>
      ${d.src === 'deadline' && isAdmin() ? `<button class="btn sm ghost" data-act="dl-edit" data-id="${d.id}">Edit</button>` : ''}</div>`;
  };
  const v = me.views.dl;
  let body = '';
  if (v === 'flow') {
    let ds = deadlineItems().filter(d => d.src === 'deadline' && (!f.type || d.type === f.type) && (!f.sport || d.sport === f.sport));
    const cards = ds.map(d => { const n = D.diff(t, d.date), late = d.status !== 'done' && n < 0; return { id: d.id, col: d.status, drag: isAdmin(), act: isAdmin() ? 'dl-edit' : '', sort: d.status === 'done' ? -D.parse(d.date) : D.parse(d.date),
      html: `<div class="bcard-top"><span class="tag">${esc(d.type)}</span><span class="small nowrap" style="${late ? 'color:var(--crit-ink);font-weight:700' : 'color:var(--ink-3)'}">${d.status === 'done' ? D.short(d.date) : late ? `${-n} days late` : relDays(d.date)}</span></div>
        <div class="t1">${esc(d.title)}</div>${d.note ? `<div class="t2">${esc(d.note)}</div>` : ''}
        <div class="bcard-foot">${d.sport ? sportChip(d.sport) : '<span class="muted small">All sports</span>'}<span class="muted small">${D.fmt(d.date)}</span></div>` }; }).sort((a, b) => a.sort - b.sort);
    body = board('dl', DL_COLS, cards, { done: 8 });
  } else if (v === 'calendar') {
    const items = deadlineItems().filter(d => (!f.type || d.type === f.type) && (!f.sport || d.sport === f.sport)).map(d => ({ date: d.date, color: d.done ? 'var(--line-2)' : d.date < t ? 'var(--crit)' : 'var(--accent)',
      html: `<span class="ev ${d.done ? 'cx' : ''} ${!d.done && d.date < t ? 'late' : ''}" style="--c:${d.sport ? sportColor(d.sport) : 'var(--ink-3)'}" ${d.src === 'deadline' && isAdmin() ? `data-act="dl-edit" data-id="${d.id}"` : d.src === 'proc' ? 'data-act="go" data-href="#/budget"' : ''} data-tip="${esc(d.title)}"><span class="t">${esc(d.type)}</span>${esc(d.title)}</span>` }));
    body = monthGrid('dl', items);
  }
  return `<div class="page-head"><div><h1>Key dates and deadlines</h1><p>PES dates, try outs, applications and ballots, school excusal letters and clearance deadlines. ${isAdmin() ? 'Procurement steps from the budget page appear here too.' : ''}</p></div><div class="actions">${viewSwitch('dl', [['flow', 'Flow'], ['calendar', 'Calendar'], ['list', 'List']])}${isAdmin() ? `<button class="btn primary" data-act="dl-new">${svg('plus')}Add key date</button>` : ''}</div></div>
    <div class="filters">
      <select class="select" data-change="dl-f" data-k="type"><option value="">All types</option>${[...DL_TYPES, ...(isAdmin() ? ['Procurement'] : [])].map(v => `<option ${f.type === v ? 'selected' : ''}>${v}</option>`).join('')}</select>
      <select class="select" data-change="dl-f" data-k="sport"><option value="">All sports</option>${sportOpts(mySports()).map(([v, l]) => `<option value="${v}" ${f.sport === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      ${v === 'list' ? `<label class="check"><input type="checkbox" data-change="dl-showdone" ${f.done ? 'checked' : ''}> Show done</label>` : ''}
    </div>
    ${v !== 'list' ? body : groups.map(([g, list]) => `<div class="card mb"><div class="card-head"><h2 style="${g === 'Overdue' ? 'color:var(--crit-ink)' : ''}">${g}</h2><span class="muted small">${list.length}</span></div><div class="list">${list.map(row).join('')}</div></div>`).join('') || '<div class="card"><div class="empty">Nothing here. Tick "Show done" to see finished items.</div></div>'}`;
};
function dlForm(d) {
  const isNew = !d;
  d = d || { date: today(), type: 'PES', title: '', sport: '', note: '', done: false };
  openDrawer({
    title: isNew ? 'Add key date' : 'Edit key date',
    body: `<form class="form" onsubmit="return false">
      ${field('What', inp('title', d.title, 'text', 'placeholder="PES submission: Hockey C Division"'), 'full')}
      ${field('Type', sel('type', DL_TYPES, d.type))}${field('Date', inp('date', d.date, 'date'))}
      ${field('Sport', sel('sport', [['', 'All sports'], ...sportOpts()], d.sport))}
      ${field('Status', sel('status', [['todo', 'To do'], ['doing', 'In progress'], ['done', 'Done']], d.status || 'todo'))}
      ${field('Note', inp('note', d.note), 'full')}
    </form>`,
    foot: `${!isNew ? `<button class="btn danger" data-act="dl-delete" data-id="${d.id}" style="margin-right:auto">Delete</button>` : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="dl-save" data-id="${d.id || ''}">Save</button>`,
  });
}

/* ================= BUDGET ================= */
VIEWS.budget = () => {
  const rows = budgetBySport();
  const tot = { alloc: sum(rows, r => r.alloc), spent: sum(rows, r => r.spent), committed: sum(rows, r => r.committed) };
  tot.avail = tot.alloc - tot.spent - tot.committed;
  const max = Math.max(...rows.map(r => Math.max(r.alloc, r.spent + r.committed)));
  const f = ui.bud;
  const spend = db.spend.filter(m => !f.sport || m.sport === f.sport).sort((a, b) => b.date.localeCompare(a.date));
  return `<div class="page-head"><div><h1>Budget and vendors</h1><p>Spending by sport against the ${db.budget.year} allocation, and where each ITQ and AOR stands.</p></div>
      <div class="actions"><button class="btn" data-act="proc-new">${svg('plus')}Add procurement</button><button class="btn primary" data-act="spend-new">${svg('plus')}Add spending</button></div></div>
    <div class="grid g4">
      <div class="card tile"><div class="label">Allocated</div><div class="value">${money(tot.alloc)}</div><div class="sub">${db.budget.year}, all sports</div></div>
      <div class="card tile"><div class="label">Spent</div><div class="value">${money(tot.spent)}</div><div class="sub">${Math.round(tot.spent / tot.alloc * 100)}% of allocation</div></div>
      <div class="card tile"><div class="label">Committed</div><div class="value">${money(tot.committed)}</div><div class="sub">Awarded, not yet paid</div></div>
      <div class="card tile"><div class="label">Available</div><div class="value" style="${tot.avail < 0 ? 'color:var(--crit-ink)' : ''}">${money(tot.avail)}</div><div class="sub">After commitments</div></div>
    </div>
    <div class="card mt"><div class="card-head"><h2>By sport</h2><div class="legend"><span><i style="background:var(--bar)"></i>Spent</span><span><i style="background:var(--bar-2)"></i>Committed</span><span><i style="background:var(--track);border:1px solid var(--line-2)"></i>Available</span></div></div>
      <div class="table-wrap" style="border:0"><table><thead><tr><th>Sport</th><th style="width:40%"></th><th class="num">Allocated</th><th class="num">Spent</th><th class="num">Committed</th><th class="num">Available</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-act="bud-sport" data-v="${r.sport}"><td>${r.sport === 'shared' ? '<span class="sport"><i style="background:var(--ink-3)"></i>Shared</span>' : sportChip(r.sport)}</td>
        <td><div class="stack" style="width:${r.alloc / max * 100}%" data-tip="${esc(sportName(r.sport))}: ${money(r.spent)} spent, ${money(r.committed)} committed of ${money(r.alloc)}"><span style="width:${r.spent / Math.max(r.alloc, 1) * 100}%;background:var(--bar)"></span><span style="width:${r.committed / Math.max(r.alloc, 1) * 100}%;background:var(--bar-2)"></span></div></td>
        <td class="num">${money(r.alloc)}</td><td class="num">${money(r.spent)}</td><td class="num">${money(r.committed)}</td><td class="num" style="${r.avail < 0 ? 'color:var(--crit-ink);font-weight:700' : ''}">${money(r.avail)}</td></tr>`).join('')}
      </tbody></table></div></div>
    <div class="card mt"><div class="card-head"><div><h2>Procurement: ITQ and AOR milestones</h2><span class="muted small">AOR: approval of requirement. ITQ: invitation to quote. SVP: small value purchase.</span></div>${viewSwitch('proc', [['flow', 'Flow'], ['calendar', 'Calendar'], ['table', 'Table']])}</div>
      ${me.views.proc === 'flow' ? board('proc', PROC_COLS, db.procurements.map(q => { const st = procState(q), n = q.steps.filter(x => x.done).length; return { id: q.id, col: procCol(q), drag: true, act: 'proc',
        html: `<div class="bcard-top"><span class="tag">${q.type}</span><b class="small">${money(q.value)}</b></div><div class="t1">${esc(q.title)}</div><div class="t2">${esc(q.vendor)}</div>
          <div class="bcard-foot">${q.sport === 'shared' ? '<span class="muted small">Shared</span>' : sportChip(q.sport)}</div>
          <div class="bcard-foot">${prog(n, q.steps.length)}${st.next && st.next.due ? `<span class="small" style="${st.late ? 'color:var(--crit-ink);font-weight:700' : 'color:var(--ink-3)'}">due ${D.short(st.next.due)}</span>` : ''}</div>` }; }))
      : me.views.proc === 'calendar' ? monthGrid('proc', db.procurements.flatMap(q => q.steps.filter(x => x.due).map(x => ({ date: x.due, color: x.done ? 'var(--line-2)' : x.due < today() ? 'var(--crit)' : 'var(--accent)',
        html: `<span class="ev ${x.done ? 'cx' : ''}" style="--c:${q.sport === 'shared' ? 'var(--ink-3)' : sportColor(q.sport)}" data-act="proc" data-id="${q.id}" data-tip="${esc(x.name + ': ' + q.title)}"><span class="t">${esc(x.name)}</span>${esc(q.title)}</span>` }))))
      : `<div class="table-wrap" style="border:0"><table><thead><tr><th>Item</th><th>Sport</th><th>Type</th><th>Vendor</th><th class="num">Value</th><th>Progress</th><th>Next step</th></tr></thead><tbody>
      ${db.procurements.map(q => { const st = procState(q); return `<tr class="click" data-act="proc" data-id="${q.id}"><td><span class="name">${esc(q.title)}</span></td><td>${q.sport === 'shared' ? 'Shared' : sportChip(q.sport)}</td><td><span class="tag">${q.type}</span></td><td>${esc(q.vendor)}</td><td class="num">${money(q.value)}</td>
        <td><div class="steps" data-tip="${q.steps.map(s => `${s.done ? 'Done' : 'To do'}: ${s.name}`).join('; ')}">${q.steps.map((s, i) => `<i class="${s.done ? 'done' : i === st.idx ? (st.late ? 'late' : 'next') : ''}"></i>`).join('')}</div></td>
        <td class="small">${st.next ? `${esc(st.next.name)}${st.next.due ? `, ${st.late ? `<b style="color:var(--crit-ink)">due ${D.short(st.next.due)}</b>` : 'due ' + D.short(st.next.due)}` : ''}` : '<span class="pill good">Complete</span>'}</td></tr>`; }).join('')}
      </tbody></table></div>`}</div>
    <div class="card mt"><div class="card-head"><h2>Spending</h2>
      <select class="select" data-change="bud-f" style="min-height:30px;font-size:.8rem"><option value="">All sports</option>${Object.keys(db.budget.alloc).map(k => `<option value="${k}" ${f.sport === k ? 'selected' : ''}>${esc(sportName(k))}</option>`).join('')}</select></div>
      <div class="table-wrap" style="border:0"><table><thead><tr><th>Date</th><th>Sport</th><th>Vendor</th><th>Item</th><th class="num">Amount</th><th></th></tr></thead><tbody>
      ${spend.map(m => `<tr><td class="nowrap">${D.fmt(m.date)}</td><td>${m.sport === 'shared' ? 'Shared' : sportChip(m.sport)}</td><td>${esc(m.vendor)}</td><td>${esc(m.item)}${m.proc ? ' <span class="tag">ITQ</span>' : ''}</td><td class="num">${money(m.amount)}</td><td><button class="btn sm ghost" data-act="spend-del" data-id="${m.id}" aria-label="Remove">${svg('x')}</button></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No spending recorded.</td></tr>'}
      </tbody><tfoot><tr><td colspan="4"><b>Total</b></td><td class="num"><b>${money(sum(spend, m => m.amount))}</b></td><td></td></tr></tfoot></table></div></div>`;
};
function procDrawer(q) {
  const isNew = !q;
  q = q || { title: '', sport: 'shared', type: 'ITQ', vendor: '', value: 0, steps: ['AOR approved', 'ITQ published', 'ITQ closed', 'Evaluation done', 'Award approved', 'PO issued', 'Delivered', 'Paid'].map(name => ({ name, due: '', done: false })) };
  const paid = db.spend.filter(m => m.proc === q.id);
  openDrawer({
    title: isNew ? 'Add procurement' : esc(q.title),
    sub: isNew ? 'Track an ITQ or small value purchase from approval to payment' : `${q.type}, ${money(q.value)}`,
    body: `<form class="form" onsubmit="return false">
      ${field('Item', inp('title', q.title), 'full')}
      ${field('Sport', sel('sport', Object.keys(db.budget.alloc).map(k => [k, sportName(k)]), q.sport))}
      ${field('Type', sel('type', ['ITQ', 'SVP'], q.type))}
      ${field('Vendor', inp('vendor', q.vendor))}${field('Value ($)', inp('value', q.value, 'number', 'min="0" step="50"'))}
    </form>
    <div class="section-t">Milestones</div>
    <div class="list step-list">${q.steps.map((s, i) => `<div class="li"><input type="checkbox" class="check" style="width:18px;height:18px" name="done${i}" ${s.done ? 'checked' : ''}><div class="grow"><div class="t1">${esc(s.name)}</div></div><input class="input" type="date" name="due${i}" value="${s.due}" style="max-width:160px"></div>`).join('')}</div>
    ${paid.length ? `<div class="section-t">Payments</div><div class="list">${paid.map(m => `<div class="li"><div class="grow"><div class="t1">${esc(m.item)}</div><div class="t2">${D.fmt(m.date)}</div></div><b>${money(m.amount)}</b></div>`).join('')}</div>` : ''}`,
    foot: `${!isNew ? `<button class="btn danger" data-act="proc-delete" data-id="${q.id}" style="margin-right:auto">Delete</button>` : ''}<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="proc-save" data-id="${q.id || ''}">Save</button>`,
  });
}
function spendForm() {
  openDrawer({
    title: 'Add spending',
    body: `<form class="form" onsubmit="return false">
      ${field('Item', inp('item', '', 'text', 'placeholder="Coaching fees, March"'), 'full')}
      ${field('Sport', sel('sport', Object.keys(db.budget.alloc).map(k => [k, sportName(k)]), ui.bud.sport || 'wp'))}
      ${field('Amount ($)', inp('amount', '', 'number', 'min="0" step="0.01"'))}
      ${field('Vendor', inp('vendor'))}${field('Date', inp('date', today(), 'date'))}
      ${field('Against procurement', sel('proc', [['', 'None'], ...db.procurements.map(q => [q.id, q.title])], ''), 'full', 'Payments against an awarded ITQ reduce what is committed.')}
    </form>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="spend-save">Add</button>`,
  });
}

/* ================= HOW TO USE ================= */
VIEWS.guide = () => {
  const clips = window.CLIPS || [];
  return `<div class="page-head"><div><h1>How to use Sports Desk</h1><p>Short clips, one task each, with the steps written out underneath. They use the demo data, so you can follow along in another tab.</p></div></div>
    <div class="grid g2">${clips.map((c, i) => `<div class="card guide-card">
      <video controls preload="metadata" playsinline poster="guide/${c.id}.jpg" src="guide/${c.id}.mp4" aria-label="${esc(c.title)}"></video>
      <div class="muted small" style="margin-top:12px">Clip ${i + 1}<span class="dur"></span>${c.role ? `, ${esc(c.role)}` : ''}</div>
      <h2>${esc(c.title)}</h2><p class="muted small" style="margin:2px 0 8px">${esc(c.summary)}</p>
      <ol>${c.steps.map(st => `<li>${esc(st)}</li>`).join('')}</ol></div>`).join('') || '<div class="empty">The clips are not loaded.</div>'}</div>`;
};
document.addEventListener('loadedmetadata', e => { const v = e.target; if (v.tagName !== 'VIDEO' || !isFinite(v.duration)) return; const s = Math.round(v.duration), el = v.parentElement.querySelector('.dur'); if (el) el.textContent = `, ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, true);

/* ================= SETTINGS ================= */
VIEWS.settings = () => {
  const s = db.settings;
  return `<div class="page-head"><div><h1>Settings</h1><p>Your theme, programme details, the demo controls, and how data is shared.</p></div></div>
    <div class="card mb"><div class="card-head"><h2>Theme</h2><span class="muted small">Your choice only; others keep theirs</span></div>
      <div class="grid g4">${THEMES.map(t => `<button class="theme-card ${me.theme === t.id ? 'on' : ''}" data-act="theme" data-v="${t.id}" aria-pressed="${me.theme === t.id}">
        <span class="theme-prev" style="background:${t.colors[0]}"><span class="theme-mini" style="background:${t.colors[1]};color:${t.ink}"><b style="font-family:'${t.head}'">Aa</b><i style="background:${t.colors[2]}"></i><i style="background:${t.colors[3]};width:60%"></i></span><span class="theme-dot" style="background:${t.colors[2]}"></span></span>
        <span class="theme-name">${t.name}${me.theme === t.id ? ' ' + svg('check') : ''}</span><span class="muted small">${t.desc}. ${t.head}${t.body !== t.head ? ' and ' + t.body : ''}.</span></button>`).join('')}</div></div>
    <div class="grid g2">
      <div class="card"><h2 class="mb">Programme</h2><div class="form">
        ${field('Programme name', `<input class="input" value="${esc(s.programme)}" data-change="set" data-k="programme">`, 'full')}
        ${field('Year', `<input class="input" type="number" value="${s.year}" data-change="set" data-k="year">`)}
        ${field('Attendance threshold (%)', `<input class="input" type="number" min="50" max="100" step="5" value="${s.threshold}" data-change="threshold">`, '', 'Students below this are flagged.')}
      </div></div>
      <div class="card"><h2 class="mb">Demo controls</h2><div class="form">
        ${field("Today's date", `<input class="input" type="date" value="${s.today}" data-change="set" data-k="today">`, 'full', 'The demo data covers 2027. 22 Mar 2027 is the week Water Polo B Div starts NSG.')}
        <div class="actions full"><button class="btn sm" data-act="set-today" data-v="2027-03-22">22 Mar 2027</button><button class="btn sm" data-act="set-today" data-v="2027-02-10">10 Feb 2027 (intake)</button><button class="btn sm" data-act="set-today" data-v="2027-04-12">12 Apr 2027 (NSG season)</button><button class="btn sm" data-act="set-today" data-v="real">Real date</button></div>
      </div></div>
      <div class="card"><h2 class="mb">Sports and teams</h2>
        <div class="list">${db.teams.map(t => `<div class="li"><div class="grow"><div class="t1">${sportChip(t.sport, teamName(t.id))}</div><div class="t2">${t.days.map(d => D.DAY[d]).join(', ')}, ${t.start} to ${t.end}, ${esc(t.venue)}. Coach ${esc((person(t.coach) || {}).name || 'none')}</div></div></div>`).join('')}</div>
        <div class="actions mt"><button class="btn" data-act="team-new">${svg('plus')}Add sport or team</button></div></div>
      <div class="card"><h2 class="mb">Schools</h2>
        <div class="list">${db.schools.map(sc => `<div class="li"><div class="grow"><div class="t1">${esc(sc.name)}</div><div class="t2">Mentor ${esc((person(sc.mentor) || {}).name || '')}, Principal ${esc((person(sc.principal) || {}).name || '')}</div></div><span class="muted small">${db.students.filter(s => s.school === sc.id && current(s)).length}</span></div>`).join('')}</div>
        <div class="actions mt"><button class="btn" data-act="school-new">${svg('plus')}Add school</button></div></div>
      <div class="card"><h2 class="mb">Sharing and data</h2>
        <p class="small mb">Everyone works on one shared copy. In this prototype that copy lives in this browser, so you can try two people at once: open Sports Desk in a second tab, set <b>Viewing as</b> to a coach there, and make a change. The other tab updates and shows who did it.</p>
        <p class="muted small mb">In the real app a central server holds the copy, signs people in, checks who may change what, and keeps the change log. The brief for whoever builds it is in BACKEND.md, next to this app.</p>
        <div class="actions"><button class="btn" data-act="activity">See recent changes</button><button class="btn" data-act="export">${svg('down')}Export all data</button><label class="btn">Import a file<input type="file" accept="application/json" data-change="import" hidden></label><button class="btn danger" data-act="reset">Reset demo data</button></div></div>
    </div>`;
};
function teamForm() {
  openDrawer({
    title: 'Add sport or team',
    sub: 'A team is one sport and division, with its own training calendar.',
    body: `<form class="form" onsubmit="return false">
      ${field('Sport', sel('sport', [...sportOpts(), ['new', 'A new sport']], 'new'))}
      ${field('New sport name', inp('sportName', '', 'text', 'placeholder="Table Tennis"'), '', 'Only if adding a new sport')}
      ${field('Format', sel('format', [['team', 'Team (fixtures and scores)'], ['individual', 'Individual (events and marks)']], 'team'))}
      ${field('Division', sel('div', [['B', 'B Div'], ['C', 'C Div'], ['A', 'A Div']], 'C'))}
      ${field('Gender', sel('gender', ['Boys', 'Girls', 'Mixed'], 'Mixed'))}
      ${field('Coach', sel('coach', [['', 'None yet'], ...db.people.filter(p => p.role === 'coach').map(p => [p.id, p.name])], ''))}
      ${field('Training days', `<div class="actions">${[1, 2, 3, 4, 5, 6].map(d => `<label class="check"><input type="checkbox" name="days" data-multi="1" value="${d}" ${d === 2 || d === 4 ? 'checked' : ''}>${D.DAY[d]}</label>`).join('')}</div>`, 'full')}
      ${field('Starts', inp('start', '15:30', 'time'))}${field('Ends', inp('end', '17:30', 'time'))}
      ${field('Venue', inp('venue'), 'full')}
    </form><p class="muted small mt">Weekly sessions are added from today to the end of Term 4, skipping public holidays and school holidays.</p>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="team-save">Add team</button>`,
  });
}
function schoolForm() {
  openDrawer({
    title: 'Add school',
    body: `<form class="form" onsubmit="return false">
      ${field('School name', inp('name', '', 'text', 'placeholder="Example Secondary School"'), 'full')}
      ${field('Short name', inp('short', '', 'text', 'placeholder="Example"'))}<div></div>
      ${field('School mentor', inp('mentor'))}${field('Principal', inp('principal'))}
    </form>`,
    foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="school-save">Add school</button>`,
  });
}
function applyTheme() { if (me.theme === 'olive') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', me.theme); const m = $('meta[name=theme-color]'); if (m) m.content = (THEMES.find(t => t.id === me.theme) || THEMES[0]).colors[2]; }

/* ================= actions ================= */
const ACT = {
  menu: () => $('#side').classList.toggle('open'),
  close: () => closeDrawer(),
  'close-nav': () => closeDrawer(),
  go: el => { location.hash = el.dataset.href; },
  copy: el => { navigator.clipboard && navigator.clipboard.writeText(el.dataset.v).then(() => toast('Copied ' + el.dataset.v), () => toast(el.dataset.v)); },
  print: () => window.print(),

  // roster
  sort: el => { const f = ui.roster, k = el.dataset.k; f.dir = f.sort === k ? -f.dir : 1; f.sort = k; render(); },
  student: el => studentDrawer(el.dataset.id),
  'student-new': () => studentForm(null),
  'student-edit': el => studentForm(student(el.dataset.id)),
  'student-save': el => {
    const v = formData(); if (!v.name) { toast('Add a name first'); return; }
    v.level = Number(v.level);
    let s = student(el.dataset.id);
    if (!s) { s = { id: uid('s'), withdrawnOn: '' }; db.students.push(s); }
    const was = s.status;
    Object.assign(s, v);
    if (s.status === 'withdrawn' && was !== 'withdrawn') s.withdrawnOn = today();
    if (s.status !== 'withdrawn') s.withdrawnOn = '';
    rerender(`Saved student record: ${s.name}`); studentDrawer(s.id); toast('Saved');
  },
  'student-delete': el => { const s = student(el.dataset.id); if (!confirm(`Delete ${s.name}'s record? To keep history, set the status to Withdrawn instead.`)) return; db.students = db.students.filter(x => x !== s); Object.values(db.att).forEach(m => delete m[s.id]); db.comps.forEach(c => c.squad = c.squad.filter(i => i !== s.id)); closeDrawer(); rerender(`Deleted record: ${s.name}`); toast('Record deleted'); },
  sel: (el, e) => { e.stopPropagation(); const f = ui.roster, i = f.sel.indexOf(el.dataset.id); if (el.checked && i < 0) f.sel.push(el.dataset.id); if (!el.checked && i >= 0) f.sel.splice(i, 1); render(); },
  'sel-all': el => { const ids = $$('[data-act="sel"]').map(x => x.dataset.id); ui.roster.sel = el.checked ? ids : []; render(); },
  'bulk-clear': () => { ui.roster.sel = []; render(); },
  'bulk-status': el => {
    const v = el.dataset.v; const note = v === 'active' ? '' : prompt(`Reason for ${v === 'probation' ? 'probation' : 'withdrawal'} (shown on each record)`, '');
    if (note === null) return;
    ui.roster.sel.forEach(id => { const s = student(id); if (!s) return; if (v === 'withdrawn' && s.status !== 'withdrawn') s.withdrawnOn = today(); if (v !== 'withdrawn') s.withdrawnOn = ''; s.status = v; s.statusNote = note; });
    toast(`${plural(ui.roster.sel.length, 'student')} set to ${v}`); const n = ui.roster.sel.length; ui.roster.sel = []; rerender(`Changed status to ${v}: ${plural(n, 'student')}`);
  },
  'roster-csv': () => {
    const sy = yearStats();
    const rows = [['Name', 'School', 'Level', 'Sport', 'Division', 'Gender', 'Status', 'Note', 'Role', 'Joined', 'Attendance this year (%)'], ...myStudents().sort(by('name')).map(s => [s.name, school(s.school).name, `Sec ${s.level}`, sportName(team(s.team).sport), `${team(s.team).div} Div`, s.gender, s.status, s.statusNote, s.role, s.joined, sy[s.id] ? sy[s.id].rate : ''])];
    download(`roster-${today()}.csv`, csv(rows), 'text/csv');
  },
  intake: () => intakeDrawer(),
  'intake-sample': (el, e) => { e.preventDefault(); $('#intake-list').value = $('#drawer').dataset.sample; renderIntakePreview(); },
  'intake-save': () => {
    const v = formData(); const rows = parseIntake(v.list).filter(r => !r.err);
    rows.forEach(r => db.students.push({ id: uid('s'), name: r.name, gender: r.gender, school: r.school, level: r.level, team: v.team, status: 'active', statusNote: '', role: '', joined: v.joined || today(), withdrawnOn: '' }));
    closeDrawer(); rerender(`Added February intake: ${plural(rows.length, 'student')} to ${teamName(v.team)}`); toast(`${plural(rows.length, 'student')} added to ${teamName(v.team)}`);
  },
  rollover: () => rolloverDrawer(),
  'rollover-go': () => {
    const move = $('#drawer [name=moveDiv]').checked; const p = rolloverPlan(move);
    db.students.filter(current).forEach(s => {
      if (s.level >= 4) { s.status = 'withdrawn'; s.statusNote = 'Graduated'; s.withdrawnOn = `${db.settings.year + 1}-01-01`; s.role = ''; return; }
      const tm = team(s.team);
      if (move && s.level === 2 && tm.div === 'C') { const b = db.teams.find(t => t.sport === tm.sport && t.div === 'B'); if (b) s.team = b.id; }
      s.level++;
    });
    db.settings.year++; closeDrawer(); rerender(`Started ${db.settings.year}: ${p.promote} moved up, ${p.graduate} graduated`); toast(`${p.promote} moved up, ${p.graduate} graduated. Welcome to ${db.settings.year}.`);
  },

  // calendar
  'cal-view': el => {
    const c = ui.cal, v = el.dataset.v;
    if (v === 'week' && c.view !== 'week') c.week = today().slice(0, 7) === c.month ? D.monday(today()) : D.monday(c.month + '-01');
    if (v !== 'week' && c.view === 'week') c.month = D.add(c.week, 3).slice(0, 7);
    c.view = v; render();
  },
  'cal-move': el => {
    const c = ui.cal, n = Number(el.dataset.n);
    if (c.view === 'week') { c.week = D.add(c.week, 7 * n); c.month = D.add(c.week, 3).slice(0, 7); render(); return; }
    const [y, m] = c.month.split('-').map(Number); c.month = D.iso(new Date(Date.UTC(y, m - 1 + n, 1))).slice(0, 7); render();
  },
  'cal-today': () => { ui.cal.month = today().slice(0, 7); ui.cal.week = D.monday(today()); render(); },
  slot: (el, e) => {
    const y = e.clientY - el.getBoundingClientRect().top, half = Math.floor(y / WK.PX * 2);
    const h = WK.H0 + Math.floor(half / 2), m = half % 2 ? '30' : '00';
    sessionForm(null, false, el.dataset.d, `${String(h).padStart(2, '0')}:${m}`);
  },
  day: el => dayDrawer(el.dataset.d),
  session: (el, e) => { e.stopPropagation(); sessionDrawer(el.dataset.id); },
  'session-new': el => sessionForm(null, false, el.dataset.d),
  'special-new': el => sessionForm(null, true, el.dataset.d),
  'session-edit': el => sessionForm(db.sessions.find(x => x.id === el.dataset.id)),
  'session-save': el => {
    const v = formData(); const type = el.dataset.type;
    const teams = type === 'special' ? (v.teams || []) : [v.team];
    if (!teams.length) { toast('Pick at least one team'); return; }
    if (!v.date) { toast('Pick a date'); return; }
    const base = { type, kind: v.kind || '', title: v.title || (type === 'special' ? v.kind : ''), teams, start: v.start, end: v.end, venue: v.venue, note: v.note, noAttendance: v.noAttendance };
    const x = db.sessions.find(z => z.id === el.dataset.id);
    if (x) { Object.assign(x, base, { date: v.date }); toast('Session updated'); }
    else {
      const dates = v.until && v.until > v.date ? D.range(v.date, v.until).filter(d => D.dow(d) === D.dow(v.date) && !holidayOn(d)) : [v.date];
      dates.forEach(d => db.sessions.push({ id: uid('x'), status: 'scheduled', ...base, date: d }));
      toast(`${plural(dates.length, 'session')} added`);
    }
    db.sessions.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    closeDrawer(); rerender(`${x ? 'Edited' : 'Added'} ${type === 'special' ? 'special day: ' + base.title : 'training: ' + teamShort(teams[0]) + ' Div'}, ${D.short(v.date)}`);
  },
  'session-cancel': el => { const x = db.sessions.find(z => z.id === el.dataset.id); const r = $('#drawer [name=reason]').value.trim(); if (!r) { toast('Add a reason so students and parents know why'); $('#drawer [name=reason]').focus(); return; } x.status = 'cancelled'; x.note = r; rerender(`Cancelled ${sLabel(x)}: ${r}`); sessionDrawer(x.id); toast('Session cancelled'); },
  'session-restore': el => { const x = db.sessions.find(z => z.id === el.dataset.id); x.status = 'scheduled'; x.note = ''; rerender(`Restored ${sLabel(x)}`); sessionDrawer(x.id); toast('Session restored'); },
  'session-delete': el => { if (!confirm('Delete this special day?')) return; db.sessions = db.sessions.filter(x => x.id !== el.dataset.id); delete db.att[el.dataset.id]; closeDrawer(); rerender('Deleted a special day'); },
  ics: () => { const t = ui.cal.team ? [ui.cal.team] : myTeams(); download(`${ui.cal.team || 'all-teams'}-${db.settings.year}.ics`, icsFor(t), 'text/calendar'); toast('Calendar file downloaded'); },
  mark: el => { closeDrawer(); location.hash = '#/attendance/' + el.dataset.id; },

  // attendance
  'att-tab': el => { ui.att.tab = el.dataset.v; if (el.dataset.v === 'summary') ui.att.low = false; render(); },
  'att-pick': el => { ui.att.sess = el.dataset.id; ui.att.draft = null; render(); },
  'att-set': el => { ui.att.draft[el.dataset.id] = el.dataset.v; render(); },
  'att-all': () => { const x = db.sessions.find(z => z.id === ui.att.sess); markRoster(x).forEach(s => { ui.att.draft[s.id] = 'P'; }); render(); },
  'att-save': () => { const x = db.sessions.find(z => z.id === ui.att.sess); const m = { ...(db.att[x.id] || {}) }; markRoster(x).forEach(s => { if (ui.att.draft[s.id]) m[s.id] = ui.att.draft[s.id]; else delete m[s.id]; }); db.att[x.id] = m; ui.att.draft = null; rerender(`Marked attendance: ${sLabel(x)}`); toast('Attendance saved'); },
  'att-older': () => { ui.att.older = !ui.att.older; render(); },
  'att-period': el => { ui.att.period = el.dataset.v; render(); },
  'to-probation': el => { const s = student(el.dataset.id); s.status = 'probation'; s.statusNote = `Attendance ${el.dataset.rate}% (below ${db.settings.threshold}%), flagged ${D.fmt(today())}`; rerender(`Put on probation: ${s.name} (attendance ${el.dataset.rate}%)`); toast(`${s.name} is on probation. Let the school mentor know.`); },

  // competitions
  view: el => { me.views[el.dataset.k] = el.dataset.v; saveMe(); render(); },
  'mcal-move': el => { const k = el.dataset.k, [y, m] = ui.mcal[k].split('-').map(Number); ui.mcal[k] = D.iso(new Date(Date.UTC(y, m - 1 + Number(el.dataset.n), 1))).slice(0, 7); render(); },
  'mcal-today': el => { ui.mcal[el.dataset.k] = today().slice(0, 7); render(); },
  'comp-card': el => compDrawer(el.dataset.id),
  'comp-when': el => { ui.comp.when = el.dataset.v; render(); },
  'comp-new': () => compForm(null),
  'comp-edit': el => compForm(db.comps.find(c => c.id === el.dataset.id)),
  'comp-save': el => {
    const v = formData(); if (!v.name) { toast('Add a name'); return; }
    if (v.end < v.start) v.end = v.start;
    let c = db.comps.find(z => z.id === el.dataset.id);
    if (!c) { c = { id: uid('c'), placing: '', fixtures: [], entries: [], squad: [] }; db.comps.push(c); }
    Object.assign(c, { name: v.name, series: v.series, team: v.team, teams: [v.team, ...(v.teams || []).filter(t => t !== v.team)], start: v.start, end: v.end, venue: v.venue });
    closeDrawer(); save(); location.hash = '#/competition/' + c.id; render(); toast('Saved');
  },
  'comp-delete': el => { if (!confirm('Delete this competition and its results?')) return; db.comps = db.comps.filter(c => c.id !== el.dataset.id); save(); location.hash = '#/competitions'; },
  'fx-add': el => { const c = db.comps.find(z => z.id === el.dataset.id); const last = c.fixtures.map(f => f.date).sort().pop(); c.fixtures.push({ id: uid('f'), date: last && last < c.end ? D.add(last, 1) : c.start, stage: '', opponent: '', us: '', them: '' }); rerender(`Added a fixture: ${c.name}`); },
  'fx-del': el => { const c = db.comps.find(z => z.id === el.dataset.c); c.fixtures = c.fixtures.filter(f => f.id !== el.dataset.f); rerender(`Removed a fixture: ${c.name}`); },
  'entry-add': el => {
    const c = db.comps.find(z => z.id === el.dataset.id);
    const opts = c.squad.map(student).filter(Boolean);
    if (!opts.length) { toast('Pick the squad first'); return; }
    openDrawer({ title: 'Add result', sub: esc(c.name), body: `<form class="form" onsubmit="return false">${field('Student', sel('student', opts.map(s => [s.id, s.name]), opts[0].id), 'full')}${field('Event', inp('event', '', 'text', 'placeholder="K1 200m, 100m"'))}${field('Time or mark', inp('mark', '', 'text', 'placeholder="0:48.21"'))}${field('Placing', inp('placing', '', 'number', 'min="1"'))}</form>`, foot: `<button class="btn" data-act="close">Cancel</button><button class="btn primary" data-act="entry-save" data-id="${c.id}">Add</button>` });
  },
  'entry-save': el => { const c = db.comps.find(z => z.id === el.dataset.id); const v = formData(); if (!v.event) { toast('Add the event'); return; } c.entries.push({ id: uid('e'), ...v }); closeDrawer(); rerender(`Added result: ${c.name}, ${v.event}`); toast('Result added'); },
  'entry-del': el => { const c = db.comps.find(z => z.id === el.dataset.c); c.entries = c.entries.filter(e => e.id !== el.dataset.e); rerender(`Removed a result: ${c.name}`); },
  'print-excusal': () => { document.body.classList.add('print-excusal'); window.print(); setTimeout(() => document.body.classList.remove('print-excusal'), 500); },
  letter: el => { const c = db.comps.find(z => z.id === el.dataset.c), sc = school(el.dataset.s); openDrawer({ title: `Letter to ${esc(sc.short)}`, sub: 'Check it, edit if needed, then copy it into an email or onto letterhead.', body: `<textarea class="input" id="letter-text" data-autofocus="no" style="min-height:460px;font-family:inherit;font-size:.9rem;line-height:1.5">${esc(letterText(c, sc))}</textarea>`, foot: `<button class="btn" data-act="close">Close</button><button class="btn primary" data-act="copy-letter">${svg('copy')}Copy text</button>` }); },
  'copy-letter': () => { const t = $('#letter-text').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Letter copied'), () => { $('#letter-text').select(); toast('Press Ctrl+C to copy'); }); },

  // results
  'res-tab': el => { ui.res.tab = el.dataset.v; render(); },
  'award-new': () => awardForm(),
  'award-save': () => { const v = formData(); const s = db.students.find(x => x.name.toLowerCase() === v.student.toLowerCase()); if (!s) { toast('Pick a student from the list'); return; } if (!v.title) { toast('Add a title'); return; } db.awards.push({ id: uid('a'), student: s.id, type: v.type, title: v.title, event: v.event, date: v.date, level: v.level }); closeDrawer(); rerender(`Added ${v.type.toLowerCase()}: ${v.title}, ${s.name}`); toast('Added'); },
  'award-del': el => { if (!confirm('Remove this record?')) return; db.awards = db.awards.filter(a => a.id !== el.dataset.id); rerender('Removed an award'); },


  // contacts
  'con-role': el => { ui.con.role = el.dataset.v; render(); },
  'person-new': () => personForm(null),
  'person-edit': el => personForm(person(el.dataset.id)),
  'person-save': el => { const v = formData(); if (!v.name) { toast('Add a name'); return; } let p = person(el.dataset.id); if (!p) { p = { id: uid('p') }; db.people.push(p); } Object.assign(p, v); closeDrawer(); rerender(`Saved contact: ${p.name}`); toast('Saved'); },
  'person-delete': el => { if (db.teams.some(t => t.coach === el.dataset.id) || db.schools.some(s => s.mentor === el.dataset.id || s.principal === el.dataset.id)) { toast('This person is linked to a team or school. Change that first.'); return; } if (!confirm('Delete this contact?')) return; db.people = db.people.filter(p => p.id !== el.dataset.id); closeDrawer(); rerender('Deleted a contact'); },

  // deadlines
  'dl-new': () => dlForm(null),
  'dl-edit': el => dlForm(db.deadlines.find(d => d.id === el.dataset.id)),
  'dl-save': el => { const v = formData(); if (!v.title) { toast('Add what is due'); return; } let d = db.deadlines.find(x => x.id === el.dataset.id); if (!d) { d = { id: uid('k'), done: false }; db.deadlines.push(d); } Object.assign(d, v); d.done = d.status === 'done'; closeDrawer(); rerender(`Saved key date: ${d.title}`); toast('Saved'); },
  'dl-delete': el => { db.deadlines = db.deadlines.filter(d => d.id !== el.dataset.id); closeDrawer(); rerender('Deleted a key date'); },

  // budget
  'bud-sport': el => { ui.bud.sport = el.dataset.v; render(); setTimeout(() => { const t = $$('.card h2').find(h => h.textContent === 'Spending'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); },
  proc: el => procDrawer(db.procurements.find(q => q.id === el.dataset.id)),
  'proc-new': () => procDrawer(null),
  'proc-save': el => {
    const v = formData(); if (!v.title) { toast('Name the item'); return; }
    let q = db.procurements.find(x => x.id === el.dataset.id);
    if (!q) { q = { id: uid('q'), steps: ['AOR approved', 'ITQ published', 'ITQ closed', 'Evaluation done', 'Award approved', 'PO issued', 'Delivered', 'Paid'].map(name => ({ name, due: '', done: false })) }; db.procurements.push(q); }
    if (v.type === 'SVP' && q.steps.length === 8 && !q.steps.some(s => s.done)) q.steps = ['AOR approved', 'Quotes obtained', 'PO issued', 'Delivered', 'Paid'].map(name => ({ name, due: '', done: false }));
    q.steps.forEach((s, i) => { if (`due${i}` in v) s.due = v[`due${i}`]; if (`done${i}` in v) s.done = v[`done${i}`]; });
    Object.assign(q, { title: v.title, sport: v.sport, type: v.type, vendor: v.vendor, value: Number(v.value) || 0 });
    closeDrawer(); rerender(`Updated procurement: ${q.title}`); toast('Saved');
  },
  'proc-delete': el => { if (!confirm('Delete this procurement record?')) return; db.procurements = db.procurements.filter(q => q.id !== el.dataset.id); db.spend.forEach(m => { if (m.proc === el.dataset.id) m.proc = ''; }); closeDrawer(); rerender('Deleted a procurement record'); },
  'spend-new': () => spendForm(),
  'spend-save': () => { const v = formData(); const amount = Number(v.amount); if (!v.item || !amount) { toast('Add the item and amount'); return; } db.spend.push({ id: uid('m'), ...v, amount }); closeDrawer(); rerender(`Added spending: ${v.item} (${money(amount)})`); toast('Spending added'); },
  'spend-del': el => { if (!confirm('Remove this line?')) return; db.spend = db.spend.filter(m => m.id !== el.dataset.id); rerender('Removed a spending line'); },

  // settings
  'set-today': el => { db.settings.today = el.dataset.v === 'real' ? D.iso(new Date(Date.now() + 8 * 3600e3)) : el.dataset.v; ui.cal.month = ''; ui.cal.week = ''; ui.att.sess = ''; rerender(); toast('Today is now ' + D.fmt(db.settings.today, true)); },
  theme: el => { me.theme = el.dataset.v; saveMe(); applyTheme(); render(); toast(`Theme: ${THEMES.find(t => t.id === me.theme).name}`); },
  activity: () => openDrawer({ title: 'Recent changes', sub: 'Everyone\'s changes, newest first', body: activityList(db.activity.slice(0, 150)) }),
  export: () => { download(`sports-desk-${today()}.json`, JSON.stringify(db, null, 1), 'application/json'); toast('All data exported to one file'); },
  reset: () => { if (!confirm('Replace everything on this device with the original demo data?')) return; db = buildSeed(); Object.assign(ui.roster, { sel: [] }); ui.cal.month = ''; ui.cal.week = ''; ui.att.sess = ''; applyTheme(); rerender(); toast('Demo data restored'); },
  'team-new': () => teamForm(),
  'team-save': () => {
    const v = formData();
    let sport = v.sport;
    if (sport === 'new') {
      if (!v.sportName) { toast('Name the new sport'); return; }
      sport = v.sportName.toLowerCase().replace(/[^a-z]/g, '').slice(0, 6) + db.sports.length;
      db.sports.push({ id: sport, name: v.sportName, format: v.format });
      db.budget.alloc[sport] = 0;
    }
    const days = (v.days || []).map(Number);
    if (!days.length) { toast('Pick training days'); return; }
    const id = `${sport}-${v.div.toLowerCase()}${db.teams.some(t => t.id === `${sport}-${v.div.toLowerCase()}`) ? '-' + v.gender.toLowerCase() : ''}`;
    if (db.teams.some(t => t.id === id)) { toast('That team already exists'); return; }
    db.teams.push({ id, sport, div: v.div, gender: v.gender, days, start: v.start, end: v.end, venue: v.venue, coach: v.coach });
    const endT4 = (db.terms[db.terms.length - 1] || {}).end || D.add(today(), 120);
    let n = 0;
    D.range(today(), endT4).forEach(d => { if (!days.includes(D.dow(d)) || holidayOn(d)) return; const p = periodOn(d); if (p && p.kind === 'break') return; db.sessions.push({ id: uid('x'), type: 'training', status: 'scheduled', note: '', kind: '', title: '', teams: [id], date: d, start: v.start, end: v.end, venue: v.venue }); n++; });
    db.sessions.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    closeDrawer(); rerender(`Added team: ${teamName(id)}`); toast(`${teamName(id)} added with ${n} sessions`);
  },
  'school-new': () => schoolForm(),
  'school-save': () => {
    const v = formData(); if (!v.name) { toast('Add the school name'); return; }
    const sc = { id: uid('sc'), name: v.name, short: v.short || v.name.split(' ')[0] };
    if (v.mentor) { const p = { id: uid('p'), role: 'mentor', name: v.mentor, title: 'School Mentor', org: v.name, school: sc.id, email: '', phone: '' }; db.people.push(p); sc.mentor = p.id; }
    if (v.principal) { const p = { id: uid('p'), role: 'principal', name: v.principal, title: 'Principal', org: v.name, school: sc.id, email: '', phone: '' }; db.people.push(p); sc.principal = p.id; }
    db.schools.push(sc); closeDrawer(); rerender(`Added school: ${sc.name}`); toast('School added');
  },
};
const CHANGE = {
  role: el => { me.role = el.value; saveMe(); ui.att.sess = ''; ui.roster.sel = []; render(); toast(isAdmin() ? 'Viewing as programme lead' : `Viewing as ${person(el.value).name}`); },
  'roster-f': el => { ui.roster[el.dataset.k] = el.value; ui.roster.sel = []; render(); },
  'cal-team': el => { ui.cal.team = el.value; render(); },
  'att-team': el => { ui.att.team = el.value; ui.att.sess = ''; ui.att.draft = null; render(); },
  'att-low': el => { ui.att.low = el.checked; render(); },
  threshold: el => { const v = Math.max(50, Math.min(100, Number(el.value) || 75)); db.settings.threshold = v; rerender(`Set the attendance threshold to ${v}%`); },
  'comp-f': el => { ui.comp[el.dataset.k] = el.value; render(); },
  'res-f': el => { ui.res[el.dataset.k] = el.value; render(); },
  'dl-f': el => { ui.dl[el.dataset.k] = el.value; render(); },
  'dl-showdone': el => { ui.dl.done = el.checked; render(); },
  'dl-done': el => { const d = db.deadlines.find(x => x.id === el.dataset.id); d.done = el.checked; d.status = el.checked ? 'done' : (d.status === 'done' ? 'todo' : d.status); rerender(`${d.done ? 'Ticked done' : 'Reopened'}: ${d.title}`); toast(d.done ? 'Marked done' : 'Marked not done'); },
  'bud-f': el => { ui.bud.sport = el.value; render(); },
  prep: el => { const c = db.comps.find(z => z.id === el.dataset.c); c.prep[el.dataset.k] = el.checked; rerender(`${el.checked ? 'Ticked' : 'Unticked'} ${PREP.find(x => x[0] === el.dataset.k)[1].toLowerCase()}: ${c.name}`); compDrawer(c.id); },
  placing: el => { const c = db.comps.find(z => z.id === el.dataset.id); c.placing = el.value.trim(); rerender(`Entered placing: ${c.name}, ${c.placing || 'cleared'}`); toast('Placing saved'); },
  squad: el => { const c = db.comps.find(z => z.id === el.dataset.c); const id = el.dataset.id; c.squad = el.checked ? [...new Set([...c.squad, id])] : c.squad.filter(x => x !== id); rerender(`${el.checked ? 'Added to' : 'Removed from'} squad: ${(student(id) || {}).name}, ${c.name}`); },
  fx: el => { const c = db.comps.find(z => z.id === el.dataset.c); const f = c.fixtures.find(x => x.id === el.dataset.f); f[el.dataset.k] = el.value.trim(); rerender(`Updated fixture: ${c.name}, ${f.opponent || f.stage}`); },
  set: el => { const k = el.dataset.k; db.settings[k] = k === 'year' ? Number(el.value) : el.value; if (k === 'today') { ui.cal.month = ''; ui.cal.week = ''; ui.att.sess = ''; } rerender(k === 'today' ? '' : `Changed programme ${k}`); },
  import: el => {
    const file = el.files[0]; if (!file) return;
    file.text().then(t => { const x = JSON.parse(t); if (!x.meta || !x.students || !x.sessions) throw new Error('bad'); if (x.meta.version === 1) { const t2 = JSON.stringify(x).replace(/Beatty Secondary School/g, 'Ashgrove Secondary School').replace(/"bty"/g, '"ags"').replace(/Beatty/g, 'Ashgrove'); Object.assign(x, JSON.parse(t2)); x.meta.version = 2; } if (!confirm('Replace the data on this device with this file?')) return; db = x; if (!db.activity) db.activity = []; delete db.settings.role; rerender('Imported a data file'); toast('Data imported'); }).catch(() => toast('That file is not a Sports Desk export'));
  },
};
const INPUT = {
  'roster-q': el => { ui.roster.q = el.value; render(); },
  'res-q': el => { ui.res.q = el.value; render(); },
  'con-q': el => { ui.con.q = el.value; render(); },
  'con-who': el => { ui.con.who = el.value; render(); },
  intake: () => renderIntakePreview(),
};

document.addEventListener('click', e => {
  if (e.target.closest('[data-stop]') && !e.target.closest('[data-act]:not(tr)')) { e.stopPropagation(); return; }
  const el = e.target.closest('[data-act]');
  if (el && ACT[el.dataset.act]) {
    if (el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
    ACT[el.dataset.act](el, e);
  }
  if (!e.target.closest('#side') && !e.target.closest('[data-act="menu"]')) $('#side').classList.remove('open');
});
document.addEventListener('change', e => { const el = e.target.closest('[data-change]'); if (el && CHANGE[el.dataset.change]) CHANGE[el.dataset.change](el, e); });
document.addEventListener('input', e => { const el = e.target.closest('[data-input]'); if (el && INPUT[el.dataset.input]) INPUT[el.dataset.input](el, e); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('#drawer').classList.contains('open')) closeDrawer();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('tr[data-act], .cell[data-act], .li[data-act], .ev[data-act], .bcard[data-act]')) { e.preventDefault(); e.target.click(); }
});
$('#scrim').addEventListener('click', closeDrawer);
// boards: drag a card onto a column
let dragCard = null;
document.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.bcard[draggable=true]'); if (!c) return; dragCard = { board: c.dataset.board, id: c.dataset.card }; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', c.dataset.card); });
document.addEventListener('dragend', () => { $$('.bcard.dragging').forEach(x => x.classList.remove('dragging')); $$('.bcol.over').forEach(x => x.classList.remove('over')); });
document.addEventListener('dragover', e => { const col = e.target.closest && e.target.closest('.bcol'); if (!col || !dragCard || col.dataset.board !== dragCard.board) return; if (!col.dataset.drop) { e.dataTransfer.dropEffect = 'none'; return; } e.preventDefault(); $$('.bcol.over').forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
document.addEventListener('drop', e => { const col = e.target.closest && e.target.closest('.bcol[data-drop]'); if (!col || !dragCard) return; e.preventDefault(); const d = dragCard; dragCard = null; DROP[d.board](d.id, col.dataset.col); });
// tooltip
const tip = $('#tip');
document.addEventListener('mouseover', e => { const el = e.target.closest('[data-tip]'); if (!el) { tip.style.display = 'none'; return; } tip.textContent = el.dataset.tip; tip.style.display = 'block'; });
document.addEventListener('mousemove', e => { if (tip.style.display !== 'block') return; const w = tip.offsetWidth; tip.style.left = Math.min(window.innerWidth - w - 8, e.clientX + 12) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; });
window.addEventListener('hashchange', () => { closeDrawerSilently(); render(); window.scrollTo(0, 0); });
function closeDrawerSilently() { $('#drawer').classList.remove('open'); $('#scrim').classList.remove('open'); drawerOnClose = null; }
// keyboard reach for clickable rows and cells
new MutationObserver(() => $$('tr[data-act], .cell[data-act], .li[data-act], span.ev[data-act]').forEach(el => { if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0'); })).observe($('#page'), { childList: true, subtree: true });

load(); loadMe(); applyTheme(); render();
// another tab (another person, in this prototype) saved: take their copy and redraw
window.addEventListener('storage', e => {
  if (e.key !== KEY || !e.newValue) return;
  try { db = JSON.parse(e.newValue); } catch (err) { return; }
  if (!db.activity) db.activity = [];
  render();
  const last = db.activity[0];
  if (last) toast(`${last.by}: ${last.summary}`);
});
