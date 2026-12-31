/* Beatty for Parents. One content file in, one page out. No tracking. Sign in, where offered, is by Singpass and keeps no personal details. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad = n => String(n).padStart(2, '0');
const D = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const days = (a, b) => Math.round((b - a) / 864e5);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const store = {
  get(k, f) { try { const v = localStorage.getItem('bps.' + k); return v == null ? f : JSON.parse(v); } catch { return f; } },
  set(k, v) { try { localStorage.setItem('bps.' + k, JSON.stringify(v)); } catch {} }
};
const reduce = !!window.STILL;

/* HEART colours, from the school's own 2026 deck: [on light, on dark] */
const PAL = [['#1F2A6B', '#8C9BFF'], ['#B94A22', '#F08A5B'], ['#B8322A', '#F4776C'], ['#3F7563', '#7CC3AB'], ['#96720F', '#E5BC4A']];
const HC = {};   // letter to colours, filled from the year's own frame
const HERO = { 1: ['#000C53', '#101F85'], 2: ['#3B1D13', '#7A3520'], 3: ['#47212A', '#234438'], 4: ['#2E230A', '#6B5212'] };
const CICO = { exam: 'pen', hbl: 'home', parents: 'people', event: 'star', holiday: 'sun', admin: 'swap' };
const CATS = { exam: 'Examinations', hbl: 'Home learning', parents: 'For parents', event: 'Events', holiday: 'Holidays', admin: 'Day changes' };
const ICON = {
  cal: '<svg viewBox="0 0 24 24"><path d="M5 5h14v15H5zM5 9.500h14M9 3v4M15 3v4M12 12.500v5M9.500 15h5"/></svg>',
  tick: '<svg viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>',
  spot: '<svg viewBox="0 0 32 32"><path d="M3 16s5-8 13-8 13 8 13 8-5 8-13 8S3 16 3 16z"/><circle cx="16" cy="16" r="3.500"/></svg>',
  stop: '<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"/><rect x="11.500" y="11.500" width="9" height="9" rx="1.500"/></svg>',
  swap: '<svg viewBox="0 0 32 32"><path d="M6 12h19l-5-5M26 20H7l5 5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2 2A15.500 15.500 0 0 1 4.500 5.500a2 2 0 0 1 2-2z"/></svg>'
};

let C, today, cur, U = [], API = false, AUTH = {}, SHELL = null, YEARS = [], FRAME = '';
let seenAt = store.get('seen', 0);
/* What is new since the last visit: the device remembers the day it was last here, nothing more. */
const nowIso = iso(new Date());
let visit = store.get('visit', null);
if (!visit || typeof visit.last !== 'string') visit = { last: nowIso, prev: iso(new Date(Date.now() - 14 * 864e5)) };
else if (visit.last !== nowIso) visit = { last: nowIso, prev: visit.last };
store.set('visit', visit);
const okDay = s => /^\d{4}-\d\d-\d\d$/.test(s || '');
const fresh = d => okDay(d) && d >= visit.prev && D(d) <= today;
/* An item may carry a first day (from) and a last day (until). Outside them it is not shown. */
const inWin = x => (!okDay(x.from) || D(x.from) <= today) && (!okDay(x.until) || D(x.until) >= today);
const api = (r, body) => fetch('api/?r=' + r, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': AUTH.csrf || '' }, body: JSON.stringify(body) } : { cache: 'no-store' }).then(async x => { const j = await x.json().catch(() => ({})); if (!x.ok) throw new Error(j.error || 'Something went wrong. Please try again.'); return j; });
/* What a device or the server hands back is shaped before it is trusted or drawn. */
const shape = { levels: v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 5).flatMap(n => n > 3 ? [4, 5] : [n]))].sort(), set: v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list: v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string') };
const S = {
  view: 'term', term: 1, levels: shape.levels(store.get('levels', [])), done: shape.set(store.get('done', {})),
  cats: [], mon: -1, whole: false, day: '', heart: 'H', q: '', vg: 'all', guide: '', gi: 0, gl: '', qi: 0,
  hidden: shape.list(store.get('hidden', [])), pulsed: shape.set(store.get('pulsed', {})), code: store.get('code', ''), anon: store.get('anon', '')
};
S.stillEmblem = reduce;
let timers = [], raf = 0;

/* ---------- time ---------- */
const term = id => C.terms.find(t => t.id === id);
const letter = k => C.heart.find(h => h.k === k);
const lw = k => letter(k).word || k;
function where() {
  const ts = C.terms;
  for (const t of ts) if (today >= D(t.start) && today <= D(t.end)) {
    const wk = Math.floor(days(D(t.week1), today) / 7) + 1;
    const total = Math.floor(days(D(t.week1), D(t.end)) / 7) + 1;
    return { kind: 'in', t, wk: Math.max(0, wk), total };
  }
  if (today < D(ts[0].start)) return { kind: 'before', t: ts[0] };
  for (let i = 0; i < ts.length - 1; i++) if (today > D(ts[i].end) && today < D(ts[i + 1].start)) return { kind: 'break', t: ts[i + 1], prev: ts[i] };
  return { kind: 'after', t: ts[ts.length - 1] };
}
/* Weeks alternate, odd and even, and the timetable with them. Every term opens on Week 1, an odd week. */
const parity = n => n % 2 ? 'odd' : 'even';
function weekOf(d) { const t = C.terms.find(t => d >= D(t.week1) && d <= D(t.end)); return t ? { n: Math.floor(days(D(t.week1), d) / 7) + 1, t } : null; }
function weekLine() {
  const w = cur.kind === 'in' && weekOf(today), on = range({ d: iso(today) }, 1);
  if (!w || !w.n) return cur.kind === 'after' ? '' : `Term ${cur.t.id} opens on ${range({ d: cur.t.start }, 1)} with Week 1, an odd week.`;
  const next = today.getDay() % 6 === 0 && w.n < cur.total;
  return next ? `Next week is Week ${w.n + 1}, an ${parity(w.n + 1)} week.` : `This is Week ${w.n}, an ${parity(w.n)} week.`;
}
const termOf = ev => { let r = C.terms[0]; for (const t of C.terms) if (D(ev.d) >= D(t.start)) r = t; return r; };
const evEnd = ev => D(ev.e || ev.d);
const lvOk = x => !x || !x.length || !S.levels.length || x.some(l => S.levels.includes(l));
const lvLabel = lv => { lv = (lv || []).map(Number).filter(n => n >= 1 && n <= 5); return lvText(lv); };
/* Secondary 4 and 5 are always spoken of together, as 4/5. */
const L45 = n => n > 3 ? '4/5' : String(n);
const lvText = all => { const lv = [...new Set(all.map(n => Math.min(n, 4)))].sort(), n = lv.length, z = n - 1; return !n ? '' : n === 1 ? 'Sec ' + L45(lv[0]) : lv[z] - lv[0] === z && n > 2 ? `Sec ${lv[0]} to ${L45(lv[z])}` : `Sec ${lv.slice(0, -1).join(', ')} and ${L45(lv[z])}`; };
function range(ev, long) {
  const a = D(ev.d), b = evEnd(ev), m = long ? MONTH : MON;
  if (+a === +b) return `${long ? DAY[a.getDay()] + ' ' : ''}${a.getDate()} ${m[a.getMonth()]}`;
  return a.getMonth() === b.getMonth() ? `${a.getDate()} to ${b.getDate()} ${m[a.getMonth()]}` : `${a.getDate()} ${m[a.getMonth()]} to ${b.getDate()} ${m[b.getMonth()]}`;
}
function rel(ev) {
  const a = D(ev.d), b = evEnd(ev);
  if (b < today) return ['past', 'Done'];
  if (a <= today) return ['live', +a === +b ? 'Today' : 'On now'];
  const n = days(today, a);
  return ['up', n === 1 ? 'Tomorrow' : n <= 14 ? `In ${n} days` : ''];
}

/* ---------- pieces ---------- */
/* The official marks of the services we name, as their owners draw them. */
const MARKS = {
  facebook: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z',
  instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  apple: 'M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701',
  android: 'M18.4395 5.5586c-.675 1.1664-1.352 2.3318-2.0274 3.498-.0366-.0155-.0742-.0286-.1113-.043-1.8249-.6957-3.484-.8-4.42-.787-1.8551.0185-3.3544.4643-4.2597.8203-.084-.1494-1.7526-3.021-2.0215-3.4864a1.1451 1.1451 0 0 0-.1406-.1914c-.3312-.364-.9054-.4859-1.379-.203-.475.282-.7136.9361-.3886 1.5019 1.9466 3.3696-.0966-.2158 1.9473 3.3593.0172.031-.4946.2642-1.3926 1.0177C2.8987 12.176.452 14.772 0 18.9902h24c-.119-1.1108-.3686-2.099-.7461-3.0683-.7438-1.9118-1.8435-3.2928-2.7402-4.1836a12.1048 12.1048 0 0 0-2.1309-1.6875c.6594-1.122 1.312-2.2559 1.9649-3.3848.2077-.3615.1886-.7956-.0079-1.1191a1.1001 1.1001 0 0 0-.8515-.5332c-.5225-.0536-.9392.3128-1.0488.5449zm-.0391 8.461c.3944.5926.324 1.3306-.1563 1.6503-.4799.3197-1.188.0985-1.582-.4941-.3944-.5927-.324-1.3307.1563-1.6504.4727-.315 1.1812-.1086 1.582.4941zM7.207 13.5273c.4803.3197.5506 1.0577.1563 1.6504-.394.5926-1.1038.8138-1.584.4941-.48-.3197-.5503-1.0577-.1563-1.6504.4008-.6021 1.1087-.8106 1.584-.4941z'
};
const mark = n => n === 'pg' || n === 'singpass' ? `<img class="mk mk-app" src="assets/${n}.png" alt="">` : MARKS[n] ? `<svg class="mk mk-${n}" viewBox="0 0 24 24" aria-hidden="true"><path d="${MARKS[n]}"/></svg>` : '';
const glyph = n => n === 'pg' ? mark(n) : n === 'nexus' ? `<img class="nxm" src="assets/nexus-mark.svg${reduce ? '#still' : ''}" alt="">` : window.WG && WG.path(n) ? `<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="${WG.path(n)}"/></svg>` : '';
const sec = (i, title, sub, body, cls = '') =>
  `<section class="sec rise ${cls}" style="--i:${i}"><h2>${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}${body}</section>`;
/* One accordion, used everywhere: an icon, a title, a line on what is inside. Its key keeps it open when the page is redrawn. */
const fold = (key, ico, title, sub, body, o = {}) => `<details class="fold ${o.cls || ''}" data-k="${esc(key)}" ${o.open ? 'open' : ''}><summary>${ico ? `<span class="fi">${glyph(ico)}</span>` : ''}<span class="ft"><b>${title}</b>${sub ? `<small>${sub}</small>` : ''}</span></summary><div class="fbody">${body}</div></details>`;
const folds = inner => `<div class="card folds">${inner}</div>`;

function levelBar() {
  const b = (v, l) => `<button class="chip" data-act="level" data-v="${v}" aria-label="${v ? 'Sec ' + L45(v) : 'All levels'}" aria-pressed="${v === 0 ? !S.levels.length : S.levels.includes(v)}">${l}</button>`;
  return `<div class="levelbar"><div class="wrap"><div class="levels" role="group" aria-label="Choose your child's level"><span><i>My child is in </i>Sec</span>${[1, 2, 3, 4].map(n => b(n, L45(n))).join('')}${b(0, 'All')}</div></div></div>`;
}

function stave(sel) {
  const W = 720, ys = {}, xs = {};
  C.heart.forEach((h, i) => { ys[h.k] = 196 - 32 * i; const mates = C.heart.filter(x => x.term === h.term), j = mates.indexOf(h); xs[h.k] = 40 + 160 * (h.term - 1) + (mates.length === 1 ? 80 : 38 + 84 * j); });
  const w = cur; let bx = null;
  const ti = C.terms.indexOf(w.t);
  if (today.getFullYear() === C.meta.year) {
    if (w.kind === 'in') bx = 40 + 160 * (ti + Math.min(1, Math.max(0, days(D(w.t.start), today) / Math.max(1, days(D(w.t.start), D(w.t.end))))));
    else if (w.kind === 'break') bx = 40 + 160 * ti;
    else if (w.kind === 'after') bx = 680; else bx = 40;
  }
  const clipW = bx == null ? (today.getFullYear() > C.meta.year ? W : 0) : bx;
  const keys = C.heart.map(h => h.k);
  const lines = keys.map(k => `<path class="ln" data-y="${ys[k]}" stroke="${HC[k][1]}" stroke-width="1.600" fill="none" opacity=".28"/>`).join('');
  const bright = keys.map(k => `<path class="ln" data-y="${ys[k]}" stroke="${HC[k][1]}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`).join('');
  const bars = [200, 360, 520].map(x => `<line x1="${x}" x2="${x}" y1="60" y2="204" stroke="#fff" opacity=".16"/>`).join('');
  const notes = C.heart.map(h => {
    const on = sel.focus.includes(h.k), x = xs[h.k], y = ys[h.k], r = on ? 27 : 19;
    return `<g class="note ${on ? 'on' : ''}" data-act="term" data-v="${h.term}" role="button" tabindex="0" aria-label="${esc(h.word)}, Term ${h.term}">
      ${on ? `<circle class="ring" cx="${x}" cy="${y}" r="26" fill="none" stroke="${HC[h.k][1]}" stroke-width="2"/>` : ''}
      <line x1="${x + r - 1}" x2="${x + r - 1}" y1="${y}" y2="${y - 58}" stroke="${on ? '#fff' : HC[h.k][1]}" stroke-width="2" opacity="${on ? 1 : .6}"/>
      <circle cx="${x}" cy="${y}" r="${r}" fill="${HC[h.k][on ? 0 : 1]}" stroke="#fff" stroke-width="${on ? 2.500 : 0}" opacity="${on ? 1 : .85}"/>
      <text x="${x}" y="${y + (on ? 10 : 7)}" text-anchor="middle" font-size="${on ? 29 : 20}">${h.k}</text></g>`;
  }).join('');
  const bee = bx == null ? '' : `<g transform="translate(${bx},26)"><g class="bee" transform="scale(1.5)">
      <ellipse class="wing" cx="-2" cy="-7" rx="5" ry="7" fill="#fff" opacity=".8"/><ellipse class="wing" cx="4" cy="-7" rx="4" ry="6" fill="#fff" opacity=".6"/>
      <ellipse cx="0" cy="0" rx="9" ry="6.500" fill="#FFE200"/><path d="M-3-6v12M2-6.300v12.600" stroke="#000C53" stroke-width="2.400"/><circle cx="7" cy="-1" r="1.200" fill="#000C53"/></g>
      <line x1="0" x2="0" y1="16" y2="200" stroke="#FFE200" stroke-width="1" stroke-dasharray="2 5" opacity=".55"/>
      <text x="${bx > 600 ? -20 : 22}" y="6" text-anchor="${bx > 600 ? 'end' : 'start'}" fill="#FFE200" font-size="19" font-weight="700" font-family="Calibri,Carlito,sans-serif">Today</text></g>`;
  return `<div class="stave"><svg viewBox="0 0 ${W} 232" role="img" aria-label="The year as a score: Honour in Term 1, Engagement in Term 2, Affinity and Relatedness in Term 3, Transformation in Term 4.">
    <defs><clipPath id="played"><rect x="0" y="0" width="${clipW}" height="232"/></clipPath></defs>
    ${lines}<g clip-path="url(#played)">${bright}</g>${bars}${notes}${bee}</svg></div>`;
}
/* A year whose emblem is a picture, not a score: the school's own artwork, moving in place, with the still beneath it while it loads. */
function emblemHero() {
  const e = C.meta.emblem || {}, img = safeSrc(e.image), anim = safeSrc(e.animation);
  return img || anim ? `<div class="stave art"><div class="artbox">${img ? `<img src="${esc(img)}" alt="${esc(e.alt || '')}">` : ''}${anim ? `<iframe src="${esc(anim)}" title="" aria-hidden="true" tabindex="-1" sandbox="allow-scripts" scrolling="no" loading="lazy"></iframe><button type="button" class="wfpause${S.stillEmblem ? ' off' : ''}" data-act="emblem" aria-label="${S.stillEmblem ? 'Play' : 'Pause'} the emblem"></button>` : ''}</div></div>` : '';
}
/* The same living emblem, small, wherever the theme is listed. */
const emblemMini = () => { const a = C.meta.hero === 'emblem' && safeSrc((C.meta.emblem || {}).animation), i = safeSrc((C.meta.emblem || {}).image); return a ? `<span class="fi emb"><span class="artbox">${i ? `<img src="${esc(i)}" alt="">` : ''}<iframe src="${esc(a)}" title="" aria-hidden="true" tabindex="-1" sandbox="allow-scripts" scrolling="no" loading="lazy"></iframe></span></span>` : ''; };
const withEmblem = html => { const m = emblemMini(); return m ? html.replace(/<span class="fi">.*?<\/span>/, () => m) : html; };
function waves() {
  cancelAnimationFrame(raf);
  $$('.artbox iframe').forEach(f => f.addEventListener('load', () => setTimeout(() => f.classList.toggle('on', !S.stillEmblem), 350), { once: true }));
  const ps = $$('.stave .ln'); if (!ps.length) return;
  const draw = t => {
    ps.forEach((p, i) => {
      const y0 = +p.dataset.y, ph = t / 1400 + (i % 5) * .9; let d = '';
      for (let x = 0; x <= 720; x += 30) d += `${x ? 'L' : 'M'}${x} ${(y0 + 4.5 * Math.sin(x / 95 + ph)).toFixed(1)}`;
      p.setAttribute('d', d);
    });
  };
  draw(0); if (reduce) return;
  let last = 0;
  const loop = t => { if (!$('.stave')) return; if (t - last > 40 && !document.hidden) { draw(t); last = t; } raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}

/* The top of the home page: the crest, the day, and the one line on Parents Gateway. */
function mast(t) {
  const w = cur, isNow = w.kind === 'in' && w.t.id === t.id;
  const td = `${DAY[today.getDay()]} ${today.getDate()} ${MONTH[today.getMonth()]}`;
  let status;
  if (w.kind === 'in') status = isNow ? `Today is ${td}. Term ${t.id}, Week ${w.wk} of ${w.total}, ${`an <b class="wkp">${parity(w.wk)} week</b>`}.${today.getDay() % 6 === 0 && w.wk < w.total ? ` Next week is ${parity(w.wk + 1)}.` : ''}` : `Today is ${td}. We are in Term ${w.t.id}; you are looking at Term ${t.id}.`;
  else if (w.kind === 'break') status = `Today is ${td}. School holidays; Term ${w.t.id} begins on ${range({ d: w.t.start }, 1)}: Week 1, an <b class="wkp">odd week</b>.`;
  else if (w.kind === 'before') status = `Today is ${td}. The school year begins on ${range({ d: w.t.start }, 1)}: Week 1, an <b class="wkp">odd week</b>.`;
  else status = `Today is ${td}. The ${C.meta.year} school year has closed; every term stays here to look back on.`;
  const span = x => { const a = D(x.start), b = D(x.end); return `${MON[a.getMonth()]} to ${MON[b.getMonth()]}`; };
  return `<section class="mast"><div class="wrap mast-in">
    <img class="crest" src="assets/crest.png" alt="Beatty Secondary School crest" width="146" height="183">
    <div><p class="eyebrow">${esc(C.meta.school.name)}</p><h1>Beatty for Parents <i>${C.meta.year}</i></h1><p class="status">${status}</p></div>
    <p class="pgline">${mark('pg')}<span><b>Parents Gateway</b> remains the school's main channel: we write to you there, and you reply there. This site is for looking things up.</span></p>
    <div class="termpick" role="tablist" aria-label="Choose a term">${C.terms.map(x => `<button role="tab" data-act="term" data-v="${x.id}" aria-selected="${x.id === t.id}">${w.kind === 'in' && w.t.id === x.id ? '<i class="now">Now</i>' : ''}<b>Term ${x.id}</b><span>${span(x)}</span></button>`).join('')}</div>
  </div></section>`;
}
/* The year's theme, lower on the page: the term's word, the emblem, and the questions to ask at home. */
const asks = t => { const own = t.focus.map(k => letter(k).q); return [...new Set([...(t.ask || []).some(q => own.includes(q)) ? [] : own, ...(t.ask || [])])].filter(Boolean); };
function themeBand(t) {
  const hs = t.focus.map(letter), qs = asks(t); S.qi = S.qi % (qs.length || 1);
  const title = hs.map((h, i) => `<span class="cap" style="--capc:${HC[h.k][1]};--i:${i}">${h.k}</span>${esc((h.word || '').slice(1))}`).join(' <em>and</em> ') + (hs.some(h => !h.word) ? ` <em>of ${esc(FRAME)}</em>` : '');
  return `<section class="hero lower${C.meta.hero === 'emblem' ? ' night' : ''}" style="--h1:${HERO[t.id][0]};--h2:${HERO[t.id][1]}"><div class="hero-in">
    <p class="eyebrow">Our theme for ${C.meta.year} <i>${esc(C.meta.theme.filter(Boolean).join(', '))}</i></p>
    <h2 class="h1">${title}</h2>
    ${C.meta.hero === 'emblem' ? emblemHero() : stave(t)}
    ${qs.length ? `<div class="askq" data-deck="${t.id}"><small>${glyph('chat')}Ask your child</small><blockquote aria-live="polite">${esc(qs[S.qi])}</blockquote>${qs.length > 1 ? `<button class="btn" data-act="nextq">${glyph('loop')}Another question</button>` : ''}</div>` : ''}
    <a class="more" href="#heart">What ${esc(FRAME)} means${glyph('right')}</a>
  </div></section>`;
}

function actions(t, i) {
  const list = t.actions.filter(a => lvOk(a.levels)); if (!list.length) return '';
  const know = list.every(a => a.know), n = list.filter(a => S.done[a.id]).length;
  const body = `<div class="prog" ${list.length < 3 ? 'hidden' : ''}><span data-prog>${n} of ${list.length} ${know ? 'noted' : 'done'}</span><div class="bar"><i style="--w:${n / list.length * 100}%"></i></div></div>
    <div class="acts">${list.map(a => `<article class="card act ${know ? 'compact' : ''} ${S.done[a.id] ? 'done' : ''}" data-id="${a.id}">
      <h3>${know ? `<button data-act="openact" aria-expanded="false">${esc(a.title)}</button>` : esc(a.title)}</h3><p>${esc(a.body)}</p>${a.tag ? `<span class="tag">${esc(a.tag)}</span>` : ''}
      <button class="tick" data-act="done" data-v="${a.id}" aria-pressed="${!!S.done[a.id]}" aria-label="${know ? 'Noted' : 'Done'}: ${esc(a.title)}">${ICON.tick}</button></article>`).join('')}</div>
    <div data-alldone>${n === list.length ? `<p class="alldone">All caught up for Term ${t.id}. Thank you for partnering us.</p>` : ''}</div>`;
  return sec(i, know ? 'What you need to know' : 'What you need to do', '', `<div data-acts="${t.id}" data-know="${know ? 1 : ''}">${body}</div>`);
}

const clock = s => { const [h, m] = s.split(':').map(Number); return `${h % 12 || 12}.${pad(m)}${h < 12 ? 'am' : 'pm'}`; };
/* Footnotes sit under the list they belong to: a word on each marked date, and one on every date still to be confirmed. */
const feet = list => { const f = [...new Set(list.filter(e => e.foot).map(e => '* ' + e.foot))]; if (C.meta.tbc && list.some(e => e.tbc)) f.push(C.meta.tbc); return f.length ? `<div class="feet">${f.map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''; };
/* A date can carry a plan: a day by day programme for each level. The dismissal time stands on each day, and what the day holds is inside.
   It follows the levels chosen at the top; where none is chosen, a parent can choose here. */
const planDays = ev => (ev.plan || []).map(p => ({ d: p.d, rows: p.rows.filter(r => lvOk(r.lv)) })).filter(p => p.rows.length);
const planEnd = r => r.end ? clock(r.end) : r.when || '', planWho = r => r.who || lvLabel(r.lv);
const planText = ev => planDays(ev).map(p => `${range({ d: p.d }, 1)}. ${p.rows.map(r => `${planWho(r)}: ${r.do.join(', ')}. Dismissal: ${planEnd(r)}.`).join(' ')}`).join(' ');
const planOpen = ev => ev.plan && (S.day || D(ev.d) <= today && evEnd(ev) >= today);
function planHtml(ev) {
  const k = C.events.indexOf(ev), mine = S.levels.length > 0;
  return `<div class="plan">${mine ? '' : `<div class="pfor" role="group" aria-label="Show one level"><span>Show only</span>${[1, 2, 3, 4].map(n => `<button class="chip" data-act="level" data-v="${n}">Sec ${L45(n)}</button>`).join('')}</div>`}${planDays(ev).map(p => {
    const a = D(p.d), ends = [...new Set(p.rows.map(planEnd))], one = p.rows.length === 1, late = r => r.end >= '16:00';
    const acts = r => `<ul>${r.do.map(x => `<li>${S.q ? hl(x) : esc(x)}</li>`).join('')}</ul>`;
    return `<details class="pday ${+a === +today ? 'now' : a < today ? 'gone' : ''}" data-k="plan${k}-${p.d}" data-day="${p.d}" ${S.day ? p.d === S.day : +a === +today ? 'open' : ''}><summary><b>${DAY[a.getDay()]}<small>${a.getDate()} ${MONTH[a.getMonth()]}</small></b><span class="pend ${ends.length === 1 && late(p.rows[0]) ? 'late' : ''}">${ends.length > 1 ? S.levels.length === 1 || p.rows.every(r => r.who) ? 'Times differ by group' : 'Times differ by level' : `<small>Dismissal</small>${esc(ends[0])}`}</span></summary>
      <div class="pin">${one ? (p.rows[0].who ? `<p>${esc(p.rows[0].who)}</p>` : '') + acts(p.rows[0]) : p.rows.map(r => `<section><h4>${esc(planWho(r))}${ends.length > 1 ? `<span class="pend ${late(r) ? 'late' : ''}">${esc(planEnd(r))}</span>` : ''}</h4>${acts(r)}</section>`).join('')}</div></details>`; }).join('')}</div>`;
}
function evRow(ev, nextId) {
  const [k, label] = rel(ev), a = D(ev.d), b = evEnd(ev), single = +a === +b;
  const tile = `<b>${a.getDate()}</b><span>${MON[a.getMonth()]} · ${DAY[a.getDay()].slice(0, 3)}</span>`;
  const cls = k === 'past' ? 'past' : k === 'live' ? 'live' : ev === nextId ? 'next' : '';
  return `<details class="ev c-${ev.c} ${cls}" data-ev="${C.events.indexOf(ev)}" data-k="ev${C.events.indexOf(ev)}" ${planOpen(ev) ? 'open' : ''}><summary><div class="tile">${tile}</div><div><h3>${S.q ? hl(ev.t) : esc(ev.t)}${ev.tbc ? ' <i class="tbc">(TBC)</i>' : ''}${ev.foot ? '<sup aria-label="see the footnote">*</sup>' : ''}</h3><div class="meta">${single ? '' : `<span class="rg">${range(ev)}</span>`}${ev.tm ? `<span class="rg">${clock(ev.tm)}${ev.te ? ' to ' + clock(ev.te) : ''}</span>` : ''}<span class="c">${glyph(CICO[ev.c])}${CATS[ev.c]}</span>${ev.lv ? `<span>${lvLabel(ev.lv)}</span>` : ''}</div></div><span class="when">${k === 'past' ? '' : label}</span></summary>
    <div class="body"><p><b>${range(ev, 1)} ${C.meta.year}.</b> ${ev.n ? (S.q ? hl(ev.n) : esc(ev.n)) : ''}</p>${ev.plan ? planHtml(ev) : ''}<button class="btn" data-act="cal" data-v="${C.events.indexOf(ev)}">${ICON.cal}Add to my calendar</button><p class="cpy">This adds a copy, which does not follow later changes.</p></div></details>`;
}
const nextEv = () => C.events.filter(e => lvOk(e.lv) && D(e.d) > today).sort((x, y) => D(x.d) - D(y.d))[0];
const byDay = (x, y) => D(x.d) - D(y.d) || evEnd(x) - evEnd(y);
function evRows(list, plain) {
  const next = nextEv(); let out = '', m = -1;
  for (const e of list) { const mm = D(e.d).getMonth(); if (mm !== m && !plain) { m = mm; out += `<div class="month">${MONTH[m]}</div>`; } out += evRow(e, next); }
  return out;
}
/* The filters: any number of kinds together, within the levels chosen. */
const picked = e => lvOk(e.lv) && (!S.cats.length || S.cats.includes(e.c));
/* On the home page: what is next, with the rest of the term folded away. The Calendar has every date. */
function termDates(t) {
  const list = C.events.filter(e => termOf(e) === t && lvOk(e.lv)).sort(byDay), gone = list.filter(e => evEnd(e) < today), ahead = list.filter(e => evEnd(e) >= today);
  if (!list.length) return `<p class="empty">No dates shared for this term yet.</p>`;
  if (!ahead.length) return evRows(gone) + feet(gone);
  const top = ahead.length > 7 ? ahead.slice(0, 5) : ahead, rest = ahead.slice(top.length);
  return evRows(top) + (rest.length ? fold('later' + t.id, 'calendar', 'Later this term', `${rest.length} more dates`, evRows(rest), { cls: 'plain' }) : '') + (gone.length ? fold('gone' + t.id, 'clock', 'Earlier this term', `${gone.length} ${gone.length === 1 ? 'date' : 'dates'}`, evRows(gone), { cls: 'plain' }) : '') + feet(list);
}
function catChips(evs) {
  const n = c => evs.filter(e => e.c === c && lvOk(e.lv)).length;
  const list = [['all', 'Everything', 0], ...Object.keys(CATS).filter(c => n(c) || S.cats.includes(c)).map(c => [c, CATS[c], n(c)])];
  return `<div class="chips kinds" role="group" aria-label="Show these dates">${list.map(([v, l, k]) => `<button class="chip c-${v}" data-act="cat" data-v="${v}" aria-pressed="${v === 'all' ? !S.cats.length : S.cats.includes(v)}">${CICO[v] ? glyph(CICO[v]) : ''}<span>${l}</span>${k ? ` <small>${k}</small>` : ''}</button>`).join('')}</div>`;
}

/* updates from the school and our community */
const GRP = { school: ['School leaders', 'SL'], psg: ['Parents Support Group', 'PSG'], alumni: ['Alumni', 'AL'] };
const isNew = u => u.at && Date.parse(u.at) > seenAt;
const ago = at => { const n = days(new Date(Date.parse(at)), new Date()); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? `${n} days ago` : range({ d: at.slice(0, 10) }); };
/* Singpass, offered on the open page: never a wall, always a choice */
function spInvite() {
  if (!API || !AUTH.singpass || AUTH.in || store.get('nosp', false)) return '';
  return `<section class="sec"><div class="card spcard"><div><h3>Keep your choices on every device</h3><p>Log in with Singpass and your levels and ticks follow you. We do not receive your NRIC, your name or your contact details.</p></div><div class="spbtns"><button class="btn sp" data-act="spin">${mark('singpass')}Log in with Singpass</button><button class="linkbtn" data-act="nosp">Not now</button></div></div></section>`;
}
function banner() {
  const u = U.find(x => x.urgent && lvOk(x.levels) && !S.hidden.includes(x.id)); if (!u) return '';
  return `<div class="urgentbar" role="alert"><div class="wrap"><b>${esc(u.title)}</b><p>${esc(u.body[0])}</p><span>${esc(u.byline || GRP[u.group][0])} · ${ago(u.at)}</span><button data-act="hide" data-v="${u.id}" aria-label="Dismiss this notice">Got it</button></div></div>`;
}
/* Everything dated that the school has put out, newest first. Nothing shows before its day. */
const LK = { letter: 'Letter', newsletter: 'Newsletter', notice: 'Notice', message: 'Principal\'s message', school: 'School leaders', psg: 'Parents Support Group', alumni: 'Alumni' };
const LKS = { letter: 'Letters', newsletter: 'Newsletters', notice: 'Notices', message: 'Principal\'s messages', school: 'School leaders', psg: 'Parents Support Group', alumni: 'Alumni' };
function posts() {
  const out = [];
  (C.letters || []).forEach((x, i) => { if (x && x.title && okDay(x.date) && ['letter', 'newsletter', 'notice'].includes(x.kind) && D(okDay(x.from) ? x.from : x.date) <= today && lvOk(x.lv))
    out.push({ k: x.kind, date: x.date, key: 'l' + i, title: x.title, note: x.note || '', body: x.body || [], src: safeSrc(x.src), lv: x.lv, pg: okDay(x.pg) ? x.pg : '', until: okDay(x.until) ? x.until : '', li: i, fresh: fresh(okDay(x.from) ? x.from : x.date) }); });
  C.terms.forEach((t, i) => { if (D(t.start) <= today || (i === 0 && cur.kind === 'before')) out.push({ k: 'message', key: 'm' + t.id, tid: t.id, date: t.start, title: 'A message from the Principal', by: 'Mr Harman Johll, Principal', body: t.message, note: '' }); });
  (C.voices || []).forEach((v, i) => { if (v && GRP[v.group] && okDay(v.date) && D(v.date) <= today) out.push({ k: v.group, key: 'v' + i, date: v.date, title: v.title, by: v.by, body: v.body || [], note: '', fresh: fresh(v.date) }); });
  U.filter(u => lvOk(u.levels) && !u.urgent).forEach(u => out.push({ k: u.group, key: 'u' + u.id, date: u.at.slice(0, 10), title: u.title, by: u.byline || u.by, body: u.body, note: '', fresh: isNew(u), pin: u.pin }));
  return out.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.date.localeCompare(a.date));
}
const LICO = { letter: 'mail', newsletter: 'news', notice: 'bell', message: 'chat', school: 'flag', psg: 'people', alumni: 'cap' };
/* On the home page: this term's message and anything recent, each a way into Letters, where it is kept. */
function newFrom(t, i) {
  const all = posts(), msg = all.find(p => p.tid === t.id);
  const list = [...all.filter(p => p.k !== 'message' && (p.until ? D(p.until) >= today : days(D(p.date), today) <= 45)).slice(0, 3), ...(msg ? [msg] : [])]; if (!list.length) return '';
  return sec(i, 'From the school', '', `${folds(list.map(p => row('a', `href="#letters/${encodeURIComponent(p.key)}"`, LICO[p.k], esc(p.title), esc(p.note || p.body[0] || LK[p.k]), p.fresh ? 'New' : '')).join(''))}`);
}
function postCard(p, open) {
  const text = [p.note, ...p.body].filter(Boolean);
  return fold('p' + p.key, LICO[p.k], (S.q ? hl(p.title) : esc(p.title)) + (p.fresh ? ' <em class="newtag">New</em>' : '') + (p.pin ? ' <em class="newtag pin">Pinned</em>' : ''), `${p.k === 'message' ? 'Term ' + p.tid : LK[p.k]}${p.lv && p.lv.length ? ' · ' + lvLabel(p.lv) : ''} · ${range({ d: p.date })}`,
    `${text.map(x => `<p>${S.q ? hl(x) : esc(x)}</p>`).join('')}${p.by ? `<p class="sign"><b>${esc(p.by)}</b>${p.k === 'message' ? ' · <i>Non Vi Sed Arte</i>' : ''}</p>` : ''}
    ${p.src ? `<p><button class="btn solid" data-act="openletter" data-v="${p.li}">Open the ${LK[p.k].toLowerCase()}</button></p>` : ''}
    ${p.pg ? `<p class="hint">Sent on Parents Gateway on ${range({ d: p.pg }, 1)}.</p>` : ''}`, { open, cls: 'post' });
}
function pulse(t) {
  if (!API) return '';
  return `<section class="sec"><div class="card pulse" data-pulse="${t.id}">${S.pulsed[C.meta.year + '-' + t.id] ? '<p class="alldone" style="margin:0">Thank you. Your view helps us serve you better.</p>' : `<h3>Was the Term ${t.id} guide useful to you?</h3><div class="pulsebtns"><button class="btn" data-act="pulse" data-v="3">Yes</button><button class="btn" data-act="pulse" data-v="2">Somewhat</button><button class="btn" data-act="pulse" data-v="1">Not yet</button></div><p class="hint">Anonymous. We read every response.</p>`}</div></section>`;
}

/* reinforce at home: each practice opens in place, and box breathing starts as it opens */
const TUNE = () => ((C.sets || {}).tunein || []).length && window.WG;
const PRACTICE = () => [['sss', 'spot stop swap emotion calm respond anger'], ...(TUNE() ? [['tunein', 'tuning in tune in mindfulness calm stress anxiety settle relax ' + C.sets.tunein.map(x => [x.name, x.note, x.keys].join(' ')).join(' ')]] : [['breathing', 'box breathing breathe calm stress mindfulness'], ['grounding', 'grounding calm anxiety settle senses']])];
function block(b, open) {
  const id = 'b' + b.type + (b.title || '').replace(/\W/g, ''), o = { open };
  if (b.type === 'list') return fold(id, 'home', esc(b.title), '', `${b.intro ? `<p>${esc(b.intro)}</p>` : ''}<ul class="dots2">${b.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${b.after ? `<p class="hint">${esc(b.after)}</p>` : ''}`, o);
  if (b.type === 'text') return fold(id, 'book', esc(b.title), '', b.paras.map(p => `<p>${esc(p)}</p>`).join(''), o);
  if (b.type === 'sss') return fold(id, 'eye', 'Spot, Stop, Swap', 'What our students do before they respond',
    `<ol class="sss">${[['spot', 'Spot', 'Name the emotion'], ['stop', 'Stop', 'Pause and calm down'], ['swap', 'Swap', b.swap || 'Choose a better response']].map(([i, t, s]) => `<li>${ICON[i]}<b>${t}</b><span>${esc(s)}</span></li>`).join('')}</ol>`, o);
  if (b.type === 'tunein') return TUNE() ? fold(id, 'wind', 'Tuning in', 'Four short ways to settle, for your child and for you', WG.html('tunein'), o) : '';
  if (b.type === 'breathing') return fold(id, 'wind', 'Box breathing', 'Four counts in, hold, out, hold',
    `<div class="breath" data-breath><div class="box idle p3"><div class="orb"></div><div class="dot"></div></div><div class="phase" aria-live="polite">Ready when you are</div><button class="btn" data-act="breath">Start</button></div>`, o);
  if (b.type === 'grounding') return fold(id, 'hands', 'Grounding: 4, 3, 2, 1', 'A quiet way to settle and refocus',
    `<p>Slowly, out loud or in your head, name:</p><ul class="ground">${[[4, 'things you can see'], [3, 'things you can feel'], [2, 'things you can smell'], [1, 'thing you can taste']].map(([n, t]) => `<li><b>${n}</b><span>${t}</span></li>`).join('')}</ul>`, o);
  if (b.type === 'study') {
    const rows = [['Calmness', 3.700, 2.600], ['Focus in class', 3.800, 3.100], ['Coping with exam stress', 3.500, 2.700]];
    return fold(id, 'chart', 'Does box breathing help?', 'What a local study found', `<div class="study" data-study><div class="legend"><span><i></i>Practised box breathing</span><span><i class="g"></i>Did not practise</span></div>
      ${rows.map(([l, a, c]) => `<div class="row"><div class="lab">${l}<span><b>${a.toFixed(1)}</b> vs ${c.toFixed(1)}</span></div><div class="b" style="--w:${a / 5 * 100}%"></div><div class="b g" style="--w:${c / 5 * 100}%"></div></div>`).join('')}
      <p class="hint">Averages on a scale of 1 to 5. Students who practised box breathing rated themselves higher on every measure and reported less anxiety. Local study: Lim Bee Leng (2024), London Metropolitan University.</p></div>`, o);
  }
  return '';
}

/* ---------- views ---------- */
function viewTerm() {
  const t = term(S.term), todo = !t.actions.every(x => x.know), acc = `style="--acc:${HC[t.focus[0]][0]}"`;
  return banner() + mast(t) + levelBar() + `<div class="wrap" ${acc}>
    ${!store.get('walked', false) && cur.kind !== 'after' ? `<div class="newhere rise"><button data-act="walk"><b>New here?</b> See how this works, in under a minute.</button><button data-act="nowalk" aria-label="Close">×</button></div>` : ''}
    ${C.meta.note ? `<p class="yearnote rise">${esc(C.meta.note)}</p>` : ''}
    ${spInvite()}${todo ? actions(t, 1) : ''}
    ${sec(2, 'Key dates', '', `<div data-dates>${termDates(t)}</div><p><a class="linkbtn" href="#year" data-act="wholeyear">See the whole year</a></p>`)}
    ${todo ? '' : actions(t, 3)}
    ${newFrom(t, 3)}
    ${shelf(t)}
  </div>${themeBand(t)}<div class="wrap" ${acc}>
    ${t.home.length ? sec(4, 'Practise together', esc(t.summary), folds(t.home.map(b => block(b)).join(''))) : ''}
    ${pulse(t)}
  </div>`;
}

/* Key dates in a phone's own calendar. With no server, the files in calendar/ are subscribed to as they are. */
const calFile = n => 'webcal://' + location.host + location.pathname.replace(/[^/]*$/, '') + 'calendar/' + (n ? 'sec' + n : 'all') + '.ics';
/* An Android phone cannot follow a calendar from a link, so there the button opens the way that works. */
const ANDROID = /Android/i.test(navigator.userAgent), IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const calBtns = () => ANDROID && (!API || AUTH.access === 'open') ? `<button class="btn solid" data-act="calhow">${ICON.cal}Add to my phone's calendar</button>` : API ? (AUTH.access === 'open' ? `<a class="btn solid" href="${esc(calUrl())}">${ICON.cal}Add to my phone's calendar</a>` : '')
  : (S.levels.length ? S.levels.filter(n => n < 5) : [0]).map(n => `<a class="btn solid" href="${esc(calFile(n))}">${ICON.cal}Add to my phone's calendar${n ? ' (Sec ' + L45(n) + ')' : ''}</a>`).join(' ');
function calCard() {
  const b = calBtns();
  return `<div class="card calsub"><div>${b}</div><p>${b ? 'Add it once. When we change a date, your calendar usually catches up within a day or so. For any change close to the day, we will write to you on Parents Gateway.' : 'Save the dates to your own calendar.'} <button class="linkbtn" data-act="calall">Download a copy instead</button></p>${C.meta.terms && /^https:/.test(C.meta.terms.url) ? `<p><a class="linkbtn" href="${esc(C.meta.terms.url)}" target="_blank" rel="noopener">${esc(C.meta.terms.label)}</a></p>` : ''}</div>`;
}

/* The calendar opens on one month: a grid that shows which days carry something, and that month's dates beside it.
   The whole year is one tap away, by term. Filters hold in both. */
const calMonth = () => S.mon >= 0 ? S.mon : today.getFullYear() === C.meta.year ? today.getMonth() : today.getFullYear() < C.meta.year ? 0 : 11;
/* A programme that runs over a weekend or a holiday does not mark those days; the holiday does. */
const offDay = d => d.getDay() % 6 === 0 || C.events.some(e => e.c === 'holiday' && D(e.d) <= d && evEnd(e) >= d);
const onDay = (e, d) => D(e.d) <= d && evEnd(e) >= d && (e.c === 'holiday' || !e.e || +D(e.d) === +d || +evEnd(e) === +d || !offDay(d));
function monthGrid(m, evs) {
  const y = C.meta.year, n = new Date(y, m + 1, 0).getDate(), lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const cell = i => { const d = new Date(y, m, i), on = evs.filter(e => onDay(e, d)), k = iso(d), kinds = [...new Set(on.map(e => e.c))], off = on.some(e => e.c === 'holiday' || e.off);
    const cls = `dc ${off ? 'off' : ''} ${d.getDay() % 6 === 0 ? 'we' : ''} ${+d === +today ? 'now' : ''}`, dots = `<b>${i}</b><span class="dots">${kinds.filter(c => c !== 'holiday').slice(0, 4).map(c => `<i class="c-${c}"></i>`).join('')}</span>`;
    return on.length ? `<button class="${cls}" data-act="day" data-v="${k}" aria-pressed="${S.day === k}" aria-label="${range({ d: k }, 1)}: ${esc(on.map(e => e.t).join('; '))}">${dots}</button>` : `<span class="${cls}">${dots}</span>`; };
  // each row of the month says which school week it is, odd or even
  const label = i => { const w = weekOf(new Date(y, m, i)) || weekOf(new Date(y, m, i + 4)); return w ? `<p class="mwk ${parity(w.n)}"><b>Week ${w.n}</b><span>${parity(w.n)}</span></p>` : new Date(y, m, i) > D(C.terms[0].start) ? '<p class="mwk"><b>School holidays</b></p>' : ''; };
  let rows = ''; for (let i = 1 - lead; i <= n; i += 7) rows += label(i) + Array.from({ length: Math.min(7, n - i + 1) }, (_, k) => i + k < 1 ? '<span></span>' : cell(i + k)).join('');
  return `<div class="mgrid"><div class="mdays" aria-hidden="true">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div><div class="mcells">${rows}</div>
    ${evs.some(e => e.c === 'holiday' || e.off) ? '<p class="mkey"><i></i>No school</p>' : ''}</div>`;
}
function viewYear() {
  const m = calMonth(), a = new Date(C.meta.year, m, 1), b = new Date(C.meta.year, m + 1, 0), all = C.events.filter(picked).sort(byDay), inM = all.filter(e => D(e.d) <= b && evEnd(e) >= a);
  const none = `<p class="empty">${S.cats.length || S.levels.length ? 'Nothing here for what you have chosen. Try Whole year, or Everything.' : 'No dates this month.'}</p>`;
  const step = (v, l, ok) => `<button class="mstep" data-act="mon" data-v="${v}" aria-label="${l}" ${ok ? '' : 'disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${v < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
  const count = n => `${n} ${n === 1 ? 'date' : 'dates'}`;
  let list;
  if (S.whole) list = all.length ? C.terms.map(t => [t, all.filter(e => termOf(e) === t)]).filter(([, l]) => l.length).map(([t, l]) => `<details class="term" data-k="t${t.id}" ${D(t.end) >= today || cur.kind === 'after' ? 'open' : ''}><summary class="termhead" style="--h1:${HERO[t.id][0]};--h2:${HERO[t.id][1]}"><span class="ltr" aria-hidden="true">${t.focus.map(k => `<span style="color:${HC[k][1]}">${k}</span>`).join('')}</span><span class="ft"><b>Term ${t.id}</b><small>${range({ d: t.start, e: t.end })}, ${count(l.length)}</small></span></summary>${evRows(l)}</details>`).join('') + feet(all) : none;
  else { const l = S.day ? inM.filter(e => onDay(e, D(S.day))) : inM;
    list = `<div class="lhead"><h2>${S.day ? range({ d: S.day }, 1) + (weekOf(D(S.day)) ? `<small>Week ${weekOf(D(S.day)).n}, ${parity(weekOf(D(S.day)).n)}</small>` : '') : MONTH[m]}</h2>${S.day ? `<button class="linkbtn" data-act="day" data-v="${S.day}">Show all of ${MONTH[m]}</button>` : `<span>${count(l.length)}</span>`}</div>` + (l.length ? evRows(l, 1) + feet(l) : none); }
  return `<div class="wrap wide"><div class="pagehead rise calhead"><h1>Calendar</h1><div class="seg" role="group" aria-label="View">${[['month', 'Month'], ['year', 'Whole year']].map(([v, l]) => `<button data-act="calview" data-v="${v}" aria-pressed="${S.whole === (v === 'year')}">${l}</button>`).join('')}</div></div></div>
  <div class="calbar">${levelBar()}</div><div class="wrap wide cal ${S.whole ? 'whole' : ''}">
    <div class="ckinds rise">${catChips(C.events)}</div>
    <div class="cside rise" style="--i:1">${S.whole ? '' : `<div class="card mcard"><div class="mhead">${step(-1, 'Month before', m > 0)}<h2 aria-live="polite">${MONTH[m]} ${C.meta.year}</h2>${step(1, 'Month after', m < 11)}</div>${monthGrid(m, inM)}</div>`}${calCard()}</div>
    <div class="clist rise" style="--i:2">${list}</div>
  </div>`;
}

function viewHeart() {
  const h = letter(S.heart);
  return `<section class="hpage"><div class="wrap">${backLink()}<p class="eyebrow">Our theme for ${C.meta.year}</p><h1 class="rise">${esc(C.meta.theme[0])}<i>${esc(C.meta.theme[1] || '')}</i></h1>
    ${C.meta.idea && C.meta.idea.head ? `<p class="idea"><b>${esc(C.meta.idea.head)}</b>${esc(C.meta.idea.text || '')}</p>` : ''}
    <div class="letters rise" style="--i:2" role="tablist" aria-label="The five words of the theme">${C.heart.map(x => `<button role="tab" data-act="heart" data-v="${x.k}" aria-selected="${x.k === h.k}" style="--lc:${HC[x.k][1]};--ld:${HC[x.k][0]}"><b>${x.k}</b><span>${esc(x.word || 'To come')}</span></button>`).join('')}</div></div></section>
  <div class="wrap hpanel" style="--acc:${HC[h.k][0]}">
    <section class="sec rise" style="--i:3"><h2 style="font-size:1.9rem">${esc(h.word || h.k + ' of ' + FRAME)} <small class="tno">Term ${h.term}</small></h2><p class="hq2">${esc(h.q)}</p><p>${esc(h.lede)}</p>
      ${h.threads.length ? `<div class="threads">${h.threads.map(th => `<div class="card thread"><small>${esc(th.name)}</small><h3>${esc(th.head)}</h3>${th.lines.map(l => `<p>${esc(l)}</p>`).join('')}${th.close ? `<p class="close">${esc(th.close)}</p>` : ''}</div>`).join('')}</div>` : ''}
      ${h.home ? `<div class="card athome"><h3>${glyph('chat')}Try this at home</h3><p>${esc(h.home)}</p></div>` : ''}
      ${h.value ? `<p class="hval">Our value for this word: <b>${esc(h.value)}</b></p>` : ''}
    </section>
    ${(C.meta.symbols || []).length ? sec(4, 'Our emblem', '', `<div class="emblem">${emblemHero()}</div>${folds(C.meta.symbols.map((s, i) => fold('sym' + i, s.ico || 'star', esc(s.name), '', `<p>${esc(s.text)}</p>`)).join(''))}`) : ''}
    ${sec(5, 'DREAM, our values every year', '', `<div class="dream">${C.dream.map(d => `<span><b>${d[0]}</b>${d.slice(1)}</span>`).join('')}</div>`)}
  </div>`;
}

/* find */
const norm = s => s.toLowerCase();
let TOK = [];
function hl(s) {
  let out = esc(s); if (!TOK.length) return out;
  const re = new RegExp('(' + TOK.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return out.replace(re, '<mark>$1</mark>');
}
const hit = (...txt) => { const s = norm(txt.join(' ')); return TOK.every(t => s.includes(t)); };
/* A quick answer can carry a real recording (video), or steps that play as a short how to film. */
const stepSay = l => { const p = String(l).split(' | '); return p[2] || p[1] || p[0]; };
const taskMedia = k => k.video && safeSrc(k.video) ? `<div class="vidbox"><video class="howvid" src="${esc(safeSrc(k.video))}" poster="${esc(safeSrc(k.video).replace(/\.mp4$/i, '.jpg'))}" playsinline muted loop preload="none"></video><button type="button" class="wfpause off" data-act="vid" aria-label="Play the film"></button></div>${(k.steps || []).length ? `<details class="wftext"><summary>Read it as text</summary><ol>${k.steps.map(l => `<li>${esc(stepSay(l))}</li>`).join('')}</ol></details>` : ''}`
  : k.film && window.WG ? WG.html('film', k.film) : (k.steps || []).length && window.WG ? WG.html('howto', k.id) : '';
const taskHtml = (k, open) => `<details class="acc" data-k="q${esc(k.id)}" ${open ? 'open' : ''}><summary><span>${hl(k.q)}<small>${k.where === 'Parents Gateway' ? mark('pg') : /Singpass/.test(k.where) ? mark('singpass') : ''}${esc(k.where)}</small></span></summary><div class="body">${taskMedia(k)}<p>${hl(k.a)}</p>${k.tel ? `<a class="btn solid" href="tel:${k.tel}">${ICON.phone}Call ${esc(C.meta.school.tel)}</a>` : ''}${k.url && /^https:/.test(k.url) ? `<a class="btn solid" href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.label || 'Open')}</a>` : ''}${k.guide && GUIDES().some(g => g.id === k.guide) ? `<a class="btn" href="#guide/${esc(k.guide)}">Read the guide</a>` : ''}</div></details>`;
const topicHtml = (k, open) => `<details class="acc" data-k="r${esc(k.t)}" ${open ? 'open' : ''}><summary><span>${hl(k.t)}</span></summary><div class="body">${k.film && window.WG ? WG.html('film', k.film) : ''}${k.week ? `<p class="wknow">${weekLine()}</p>` : ''}${k.b.map(p => `<p>${hl(p)}</p>`).join('')}${k.url && /^https:/.test(k.url) ? `<a class="btn solid" href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.label || 'Open')}</a>` : ''}${k.links ? C.meta.school.socials.map(s => `<a class="btn" href="${esc(/^https?:\/\//.test(s.url) ? s.url : '#')}" target="_blank" rel="noopener">${mark(s.name.toLowerCase())}${s.name}</a>`).join('') : ''}</div></details>`;
const glossHtml = list => `<dl class="gloss">${list.map(g => `<div><dt>${hl(g.t)}</dt><dd>${hl(g.m)}</dd></div>`).join('')}</dl>`;
function findBody() {
  TOK = norm(S.q).split(/\s+/).filter(x => x.length > 1);
  if (!TOK.length) return `<div class="chips tries"><span>Often looked for</span>${SUG.map(([s, i]) => `<button class="chip" data-act="sug" data-v="${s}">${glyph(i)}${s}</button>`).join('')}</div>`;
  const tasks = C.tasks.filter(k => hit(k.q, k.a, k.keys || '', k.where, (k.steps || []).join(' '), k.done || '')), topics = C.topics.filter(k => hit(k.t, k.b.join(' '), k.k, k.g));
  const evs = C.events.filter(e => hit(e.t, e.n || '', CATS[e.c], range(e, 1), lvLabel(e.lv), planText(e))).sort((a, b) => D(a.d) - D(b.d));
  const ps = posts().filter(p => hit(p.title, p.note, p.body.join(' '), LK[p.k], p.by || ''));
  const acts = C.terms.filter(t => hit(t.actions.map(a => a.title + ' ' + a.body).join(' ')));
  const libs = LIB().filter(x => hit(x.title, x.note || '', x.label || KIND[x.kind] || ''));
  const gds = GUIDES().filter(g => hit(g.title, g.note || '', (g.body || []).join(' '), g.keys || ''));
  const prac = PRACTICE().filter(([, k]) => hit(k)), theme = hit('theme', FRAME, C.meta.theme.join(' '), C.heart.map(h => h.word + ' ' + h.q).join(' '), (C.meta.symbols || []).map(x => x.name).join(' '));
  const words = (C.glossary || []).filter(g => hit(g.t, g.m, g.k || ''));
  const n = tasks.length + topics.length + evs.length + ps.length + acts.length + libs.length + gds.length + words.length + prac.length + (theme ? 1 : 0);
  if (!n) return `<p class="empty" style="margin-top:18px">Nothing found for "${esc(S.q)}". Try a shorter word, or call the General Office on ${esc(C.meta.school.tel)}.</p>`;
  return `<p class="count">${n} ${n === 1 ? 'result' : 'results'}</p>
    ${words.length ? `<div class="group">Words we use</div>` + glossHtml(words) : ''}
    ${tasks.length + topics.length ? `<div class="group">Answers</div>` + tasks.map((k, i) => taskHtml(k, n < 4 || (i === 0 && !topics.length))).join('') + topics.map(k => topicHtml(k, n < 4)).join('') : ''}
    ${prac.length ? `<div class="group">Practise together</div>` + folds(prac.map(([type]) => block({ type })).join('')) : ''}
    ${libs.length + gds.length + theme ? `<div class="group">Guides and things to explore</div>` + libList(gds, [...(theme ? [themeCard()] : []), ...libs]) : ''}
    ${evs.length ? `<div class="group">Dates</div>` + evs.map(e => evRow(e)).join('') + feet(evs) : ''}
    ${ps.length ? `<div class="group">Letters</div>` + folds(ps.map(p => postCard(p)).join('')) : ''}
    ${acts.length ? `<div class="group">What you need to do</div>` + acts.map(t => `<details class="acc"><summary><span>Term ${t.id}<small>For your action</small></span></summary><div class="body">${t.actions.map(a => a.title + '. ' + a.body).filter(p => hit(p)).map(p => `<p>${hl(p)}</p>`).join('')}<button class="btn" data-act="term" data-v="${t.id}">Open Term ${t.id}</button></div></details>`).join('') : ''}`;
}
const SUG = [['absence', 'clock'], ['odd or even week', 'calendar'], ['Parents Gateway', 'pg'], ['teacher', 'chat'], ['home based learning', 'home'], ['uniform', 'people'], ['device', 'tablet'], ['calendar', 'calendar'], ['bus', 'pin']];
function viewFind() {
  return `<div class="wrap"><div class="pagehead rise"><h1>Search</h1>
    <div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><input id="q" type="search" inputmode="search" autocomplete="off" placeholder="A word is enough" aria-label="Search this site" value="${esc(S.q)}"></div></div>
    <div data-find>${findBody()}</div></div>`;
}

/* Letters and updates: what the school has sent, kept by term. Parents Gateway sends; this keeps. */
function viewLetters() {
  const all = posts(), kinds = Object.keys(LK).filter(k => all.some(p => p.k === k));
  if (S.vg !== 'all' && !kinds.includes(S.vg)) S.vg = 'all';
  const list = all.filter(p => S.vg === 'all' || p.k === S.vg);
  store.set('lseen', nowIso); if (U.length) { seenAt = Date.now(); store.set('seen', seenAt); } const tb = $('.tabs [data-tab=letters]'); if (tb) tb.classList.remove('dot');
  const byTerm = C.terms.slice().reverse().map(t => [t, list.filter(p => termOf({ d: p.date }) === t)]).filter(([, l]) => l.length), first = S.lo || (byTerm[0] && byTerm[0][1][0].key);
  return `<div class="wrap"><div class="pagehead rise"><h1>Letters</h1><p>What the school has sent this year, kept here so that you need not scroll back.</p></div>
    ${kinds.length > 1 ? `<div class="chips rise" style="--i:1">${[['all', 'Everything'], ...kinds.map(k => [k, LKS[k]])].map(([v, l]) => `<button class="chip" data-act="vg" data-v="${v}" aria-pressed="${S.vg === v}">${LICO[v] ? glyph(LICO[v]) : ''}${l}</button>`).join('')}</div>` : ''}
    ${byTerm.length ? byTerm.map(([t, l]) => `<div class="sec"><div class="group">Term ${t.id}</div>${folds(l.map(p => postCard(p, p.key === first)).join(''))}</div>`).join('') : `<p class="empty" style="margin-top:18px">Letters and newsletters for ${C.meta.year} will be kept here as they go out on Parents Gateway.</p>`}
  </div>`;
}

/* ---------- the library: every format in one place, sorted by what a parent wants to do with it ---------- */
const KIND = { video: 'Video', image: 'Infographic', html: 'Interactive', pdf: 'Document', link: 'Link', app: 'App', guide: 'Guide' };
const KICON = { video: '<svg viewBox="0 0 24 24"><rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m10.500 9.500 4 2.500-4 2.500z"/></svg>', image: '<svg viewBox="0 0 24 24"><rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="m4.500 16 4.500-4.500 3.500 3.500 2.500-2.500 4.500 4.500"/><circle cx="9" cy="9" r="1.500"/></svg>', html: '<svg viewBox="0 0 24 24"><path d="M12 3.500 14.500 9l5.500 1-4 4 1 6-5-3-5 3 1-6-4-4 5.500-1z"/></svg>', pdf: '<svg viewBox="0 0 24 24"><path d="M6.500 3.500h8l4 4v13h-12zM14 3.500v4.500h4.500M9 13h6M9 16.500h6"/></svg>', link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.500 0l3-3a4 4 0 0 0-5.500-5.500l-1 1M14 10a4 4 0 0 0-5.500 0l-3 3A4 4 0 0 0 11 18.500l1-1"/></svg>', app: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><path d="M16.750 13.500v6.500M13.500 16.750h6.500"/></svg>', guide: '<svg viewBox="0 0 24 24"><path d="M12 6.500C10 5 7 4.500 4 5v13c3-.500 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.500-6 0-8 1.500zM12 6.500v13"/></svg>' };
/* A source is either a file of our own (a path with no scheme) or an https address. Nothing else is ever opened. */
const safeSrc = u => typeof u === 'string' && (/^https:\/\//.test(u) || /^(?![a-z][a-z0-9+.-]*:)(?!\/\/)[^<>"\s]+$/i.test(u)) ? u : '';
const LIB = () => (C.library || []).filter(x => x && safeSrc(x.src) && KIND[x.kind] && x.kind !== 'guide' && inWin(x));
const GUIDES = () => (C.guides || []).filter(g => g && /^[a-z0-9]+$/.test(g.id || '') && g.title && inWin(g)); // a level labels a guide; it never hides one
const srcKind = u => /\.pdf(\?|$)/i.test(u) ? 'pdf' : /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(u) ? 'image' : embed(u) || /\.(mp4|webm)(\?|$)/i.test(u) ? 'video' : /^https:/.test(u) ? 'link' : /\.html?(\?|$)/i.test(u) ? 'html' : 'pdf';
const embed = u => { let m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/); if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0'; m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/); return m ? 'https://player.vimeo.com/video/' + m[1] : ''; };
const KGL = { video: 'play', image: 'eye', html: 'play', pdf: 'news', link: 'right', app: 'road' };
const row = (tag, attrs, ico, title, note, tagText = '') => `<${tag} class="golink" ${attrs}><span class="fi">${glyph(ico)}</span><span class="ft"><b>${title}${tagText ? ` <em class="lvtag">${tagText}</em>` : ''}</b>${note ? `<small class="two">${note}</small>` : ''}</span>${glyph('right')}</${tag}>`;
const libCard = x => row('button', `data-act="openlib" data-v="${C.library.indexOf(x)}"`, KGL[x.kind], esc(x.title), esc(x.note || ''), (x.lv && x.lv.length ? lvLabel(x.lv) : '') + (fresh(x.added) ? ' New' : ''));
const libList = (gs, list) => folds(gs.map(guideCard).join('') + list.map(x => typeof x === 'string' ? x : libCard(x)).join(''));
const themeCard = () => withEmblem(row('a', 'href="#heart"', 'bee', esc(C.meta.theme.filter(Boolean).join(', ') || FRAME), `Our theme for ${C.meta.year}, and what ${esc(FRAME)} stands for.`));
function shelf(t) {
  const list = LIB().filter(x => +x.term === t.id), gs = GUIDES().filter(g => +g.term === t.id);
  return list.length + gs.length ? sec(4, 'Useful this term', '', libList(gs, list)) : '';
}
/* How to: every answer once, under its topic; then the guides. */
function viewHowto() {
  TOK = [];
  const all = [...C.tasks, ...C.topics], known = (C.groups || []).filter(g => all.some(x => x.g === g.name)), gl = C.glossary || [];
  const groups = [...known, ...[...new Set(all.map(x => x.g || 'Other questions'))].filter(n => !known.some(g => g.name === n)).map(name => ({ name, ico: 'ask' }))];
  const inside = g => { const q = C.tasks.filter(t => (t.g || 'Other questions') === g.name), r = C.topics.filter(t => (t.g || 'Other questions') === g.name), n = q.length + r.length;
    return fold('g' + g.name, g.ico, esc(g.name), esc(g.note || `${n} ${n === 1 ? 'answer' : 'answers'}`), q.map(k => taskHtml(k)).join('') + r.map(k => topicHtml(k)).join(''), { cls: 'nest' }); };
  return `<div class="wrap"><div class="pagehead rise"><h1>How to</h1><p>What to do, where to go and whom to ask.</p></div>
    <section class="rise" style="--i:1"><h2 class="hq">Guides</h2>${guideTiles()}</section>
    <section class="rise" style="--i:2"><h2 class="hq">Quick answers</h2>${folds(groups.map(inside).join('') + (gl.length ? fold('gloss', 'ask', 'Words we use', `${gl.length} short forms, explained`, glossHtml(gl)) : ''))}</section></div>`;
}
function openLib(x) {
  const src = x && safeSrc(x.src); if (!src) return;
  const out = () => void window.open(src, '_blank', 'noopener');
  if (x.kind === 'app' && /^https:/.test(src)) return out();
  if (x.kind === 'html' && matchMedia('(pointer:coarse)').matches) return void location.assign(src);   // on a phone, a page of its own: a page inside a page misbehaves on iPhones
  if (x.kind === 'link' || (x.kind === 'pdf' && /iP(hone|ad)|Android/.test(navigator.userAgent))) return out();
  const em = x.kind === 'video' ? embed(src) : '';
  const body = x.kind === 'video' ? (em ? `<iframe src="${esc(em)}" title="${esc(x.title)}" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : (/^https:/.test(src) && !/\.(mp4|webm)(\?|$)/i.test(src) ? '' : `<video src="${esc(src)}" controls playsinline preload="metadata"></video>`))
    : x.kind === 'image' ? `<div class="pic"><img src="${esc(src)}" alt="${esc(x.title)}"></div>`
    : x.kind === 'html' ? `<iframe src="${esc(src)}" title="${esc(x.title)}" sandbox="allow-scripts allow-popups" allow="fullscreen" allowfullscreen></iframe>`
    : x.kind === 'app' ? `<iframe src="${esc(src)}" title="${esc(x.title)}" allow="clipboard-write; web-share"></iframe>`
    : `<iframe src="${esc(src)}" title="${esc(x.title)}"></iframe>`;
  if (!body) return out();
  const v = $('#viewer'); v.className = 'k-' + x.kind;
  v.innerHTML = `<div class="vbar"><button class="vback" data-act="closelib">Back to Beatty for Parents</button><b>${esc(x.title)}</b>${x.kind === 'pdf' ? `<a class="linkbtn" href="${esc(src)}" target="_blank" rel="noopener">Open on its own</a>` : ''}</div><div class="vbody">${body}</div>${x.note && x.kind !== 'app' ? `<p class="vnote">${esc(x.note)}</p>` : ''}`;
  v.showModal(); if (!(history.state && history.state.viewer)) history.pushState({ viewer: true }, '');
}

/* ---------- guides: evergreen pages, written as plain lines, drawn for a phone ----------
   A guide's body is a list of lines:  # Heading   |   1. Step | detail   |   Name | G1 G2 G3 | note
   + icon | Name | detail, for a set of different things; steps keep their numbers, as their order matters
   * point   |   > a note that stands out   |   ~ First > Then > Last   |   [Label](address)   |   anything else is a paragraph. */
const guideCard = g => row('a', `href="#guide/${g.id}"`, g.ico || 'book', esc(g.title), esc(g.note || ''), (g.lv && g.lv.length ? lvLabel(g.lv) : '') + (hasFilm(g) ? PLAY : ''));
const hasFilm = g => /^film:/.test(g.art || '') || (g.body || []).some(l => /^\{(film:|howto:|habits\})/.test(l));
const PLAY = '<i class="playtag"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 1l7 4-7 4z"/></svg>Film</i>';
const tile = (tag, attrs, ico, title, sub, film) => `<${tag} class="gtile" ${attrs}><span class="fi">${glyph(ico)}</span><span class="ft"><b>${title.replace(/ (\d)$/, '\u00a0$1')}</b>${sub || film ? `<small>${sub || ''}${film ? PLAY : ''}</small>` : ''}</span></${tag}>`;
const guideTiles = () => `<div class="gtiles">${GUIDES().map(g => tile('a', `href="#guide/${g.id}"`, g.ico || 'book', esc(g.short || g.title), (g.short || '').includes(lvLabel(g.lv)) ? '' : lvLabel(g.lv), hasFilm(g))).join('')}${withEmblem(tile('a', 'href="#heart"', 'bee', `${esc(FRAME)}, our theme`, '', false))}${LIB().filter(x => !x.within).map(x => tile('button', `data-act="openlib" data-v="${C.library.indexOf(x)}"`, KGL[x.kind], esc(x.short || x.title), '', false)).join('')}</div>`;
const LVL = /^(?:G[123]\s*)+$/;
function guideParts(g) {
  const parts = [{ h: '', lines: [] }];
  (g.body || []).forEach(l => { l = String(l).trim(); if (!l) return; if (l[0] === '#') { const [h, ico] = l.replace(/^#+\s*/, '').split(' | '); parts.push({ h, ico, lines: [] }); } else parts[parts.length - 1].lines.push(l); });
  return parts.filter(p => p.h || p.lines.length);
}
function guideLines(lines) {
  let out = '', i = 0; const take = re => { const a = []; while (i < lines.length && re.test(lines[i])) a.push(lines[i++]); return a; };
  const isRow = l => l.includes(' | ') && !/^\d+\.\s/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (/^=\s/.test(l)) out += `<div class="gstats" data-study>${take(/^=\s/).map((x, n, row) => { const [v, lab, ring] = x.slice(2).split(' | '); return `<div class="gstat${/\d[ap]m$/.test(v) ? ' time' : row.some(r => r.slice(2).split(' | ')[0].length > 6) ? ' long' : ''}" style="--i:${n}">${ring ? `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="17" pathLength="100" style="--p:${+ring || 0}"/></svg>` : ''}<b data-count="${esc(v)}">${esc(v)}</b><span>${esc(lab || '')}</span></div>`; }).join('')}</div>`;
    else if (/^\{[a-z]+(:[a-z0-9]+)?\}$/.test(l)) { i++; const [n, k] = l.slice(1, -1).split(':'); out += window.WG ? WG.html(n, k) : ''; }
    else if (/^\d+\.\s/.test(l)) out += `<ol class="gsteps" data-study>${take(/^\d+\.\s/).map((x, n) => { const [a, b] = x.replace(/^\d+\.\s*/, '').split(' | '); return `<li style="--i:${n}"><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}</li>`; }).join('')}</ol>`;
    else if (/^\+\s/.test(l)) out += `<ul class="gicons" data-study>${take(/^\+\s/).map((x, n) => { const [ic, a, b] = x.slice(2).split(' | '); return `<li style="--i:${n}"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path pathLength="1" d="${window.WG ? WG.path(ic) : ''}"/></svg></i><span>${b ? `<b>${esc(a)}</b>${esc(b)}` : esc(a)}</span></li>`; }).join('')}</ul>`;
    else if (/^\*\s/.test(l)) out += `<ul class="gpoints">${take(/^\*\s/).map(x => `<li>${esc(x.slice(2))}</li>`).join('')}</ul>`;
    else if (/^~\s/.test(l)) { i++; out += `<div class="gflow" data-study>${l.slice(2).split(' > ').map((x, n) => `<span style="--i:${n}">${esc(x.trim())}</span>`).join('<i aria-hidden="true"></i>')}</div>`; }
    else if (/^>\s/.test(l)) { i++; out += `<p class="gnote">${esc(l.slice(2))}</p>`; }
    else if (/^\[[^\]]+\]\([^)]+\)$/.test(l)) {
      i++; const [, label, addr] = l.match(/^\[([^\]]+)\]\(([^)]+)\)$/), li = (C.library || []).findIndex(x => x.src === addr);
      out += li >= 0 ? `<p><button class="btn solid" data-act="openlib" data-v="${li}">${esc(label)}</button></p>` : addr[0] === '#' ? `<p><a class="btn solid" href="${esc(addr)}">${esc(label)}</a></p>` : safeSrc(addr) ? `<p><a class="btn" href="${esc(addr)}" target="_blank" rel="noopener">${esc(label)}</a></p>` : '';
    }
    else if (isRow(l)) {
      const rows = []; while (i < lines.length && isRow(lines[i])) rows.push(lines[i++].split(' | ').map(x => x.trim()));
      out += `<div class="grows" data-study>${rows.map(([name, lv, note], n) => { const has = LVL.test(lv || ''), tags = has ? lv.split(/\s+/) : [], off = S.gl && has && !tags.includes(S.gl); return `<div class="grow${off ? ' off' : ''}" style="--i:${Math.min(n, 12)}"><b>${esc(name)}</b>${has ? `<span class="lvls">${['G1', 'G2', 'G3'].map(t => `<em class="${tags.includes(t) ? 'on' : ''}${S.gl === t ? ' pick' : ''}">${t}</em>`).join('')}</span>` : ''}${(has ? note : lv || note) ? `<i>${esc(has ? note : [lv, note].filter(Boolean).join(' '))}</i>` : ''}</div>`; }).join('')}</div>`;
    }
    else { i++; out += `<p>${esc(l)}</p>`; }
  }
  return out;
}
const gico = p => p.ico && window.WG ? WG.icon(p.ico) : '';
/* Back goes to the page the parent came from, as they left it; opened from a shared link, it goes to How to. */
const VNAME = { term: 'Now', year: 'Calendar', letters: 'Letters', howto: 'How to', find: 'Search', heart: 'Theme' };
const backLink = () => { const h = trail.length ? trail[trail.length - 1] : '#howto', k = h.slice(1).split('/')[0] || 'term', v = ALIAS[k] || k, g = v === 'guide' && (C.guides || []).find(x => x.id === h.split('/')[1]); return `<a class="linkbtn back" data-act="back" href="${esc(h)}">${esc(g ? g.short || g.title : VNAME[v] || 'How to')}</a>`; };
function viewGuide() {
  const g = GUIDES().find(x => x.id === S.guide);
  if (!g) return `<div class="wrap"><div class="pagehead"><h1>Guide not found</h1><p><a class="linkbtn" href="#howto">Go to How to</a></p></div></div>`;
  const parts = guideParts(g), intro = parts[0] && !parts[0].h ? parts.shift() : null;
  const levels = (g.body || []).some(l => LVL.test((String(l).split(' | ')[1] || '').trim()));
  const head = `<div class="pagehead rise">${backLink()}<h1>${esc(g.title)}</h1>${g.lv && g.lv.length ? `<p class="for">${lvLabel(g.lv)}</p>` : ''}${g.art && window.WG && !/^film:/.test(g.art) ? WG.art(g.art, g.artline) : ''}</div>${/^film:/.test(g.art || '') && window.WG ? WG.html('film', g.art.slice(5)) : ''}`;
  if (g.walk) {
    const n = parts.length, k = Math.max(0, Math.min(n - 1, S.gi)), p = parts[k];
    return `<div class="wrap guide paged">${head}${intro && k === 0 ? `<div class="gintro rise" style="--i:1">${guideLines(intro.lines)}</div>` : ''}
      <div class="gbar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${k + 1}" aria-label="Step ${k + 1} of ${n}">${parts.map((_, j) => `<button data-act="gi" data-v="${j}" class="${j < k ? 'past' : j === k ? 'now' : ''}" aria-label="Go to step ${j + 1}"></button>`).join('')}</div>
      <section class="card gsec gstage in" aria-live="polite"><div class="gnum"><b>${k + 1}</b><span>of ${n}</span></div><h2>${gico(p)}${esc(p.h)}</h2>${guideLines(p.lines)}</section>
      <div class="gnav">${k ? `<button class="btn" data-act="gi" data-v="${k - 1}">Back</button>` : '<span></span>'}${k < n - 1 ? `<button class="btn solid" data-act="gi" data-v="${k + 1}">Next: ${esc(parts[k + 1].h)}</button>` : `<a class="btn solid" href="#term">Done. Take me home</a>`}</div></div>`;
  }
  return `<div class="wrap guide">${head}${intro ? `<div class="gintro rise" style="--i:1">${guideLines(intro.lines)}</div>` : ''}
    ${levels ? `<div class="glv rise" style="--i:2"><span>Show what is offered at</span><div class="chips">${[['', 'All levels'], ['G1', 'G1'], ['G2', 'G2'], ['G3', 'G3']].map(([v, l]) => `<button class="chip" data-act="gl" data-v="${v}" aria-pressed="${S.gl === v}">${l}</button>`).join('')}</div></div>` : ''}
    ${parts.map((p, j) => `<details class="card gsec" data-k="s${j}" data-study ${j === 0 || parts.length < 3 ? 'open' : ''}><summary><h2>${gico(p)}<span>${esc(p.h)}</span></h2></summary><div class="gbody">${guideLines(p.lines)}</div></details>`).join('')}</div>`;
}

/* ---------- notifications: asked for, never assumed ---------- */
const canPush = () => API && AUTH.push && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function pushOn() {
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Notifications are blocked for this site in your browser settings.');
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64bytes(AUTH.push) });
  await api('push.sub', { endpoint: sub.endpoint, levels: S.levels }); store.set('push', true);
}
async function pushOff() { try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription(); if (sub) { await api('push.unsub', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); } } catch {} store.set('push', false); }
const calUrl = () => 'webcal://' + location.host + location.pathname.replace(/[^/]*$/, '') + 'api/calendar.php' + (S.levels.length ? '?lv=' + S.levels.join(',') : '');

/* ---------- my space: what this device remembers, and carrying it to another ---------- */
const snapshot = () => ({ levels: S.levels, done: S.done, hidden: S.hidden, pulsed: S.pulsed, anon: S.anon, big: document.documentElement.classList.contains('big') });
let pushT;
function persist() {
  const st = snapshot(); for (const k of ['levels', 'done', 'hidden', 'pulsed', 'anon', 'big']) store.set(k, st[k]);
  store.set('t', Date.now());
  if (API && AUTH.in) { clearTimeout(pushT); pushT = setTimeout(() => api('parent.save', { state: { ...st, t: Date.now() } }).catch(() => {}), 900); }
  else if (API && S.code) { clearTimeout(pushT); pushT = setTimeout(() => api('sync.save', { code: S.code, state: { ...st, t: Date.now() } }).catch(() => {}), 900); }
}
function adopt(st) {
  if (!st) return; S.levels = shape.levels(st.levels); S.done = shape.set(st.done); S.hidden = shape.list(st.hidden); S.pulsed = shape.set(st.pulsed); if (typeof st.anon === 'string' && st.anon) S.anon = st.anon;
  document.documentElement.classList.toggle('big', !!st.big);
  for (const k of ['levels', 'done', 'hidden', 'pulsed', 'anon']) store.set(k, S[k]); store.set('big', !!st.big); store.set('t', st.t || Date.now());
}
const swRow = (act, title, note, on) => `<button class="srow" role="switch" aria-checked="${on}" data-act="${act}"><b>${title}</b><small>${note}</small><i aria-hidden="true"></i></button>`;
const ONHOME = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
let installer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if ($('#me').open) sheet(); });
/* The two ways to keep this close: an icon on the Home Screen, and our dates in the phone's own calendar. */
function homeHow() {
  const ios = `<ol class="how"><li>Open this page in Safari.</li><li>Tap Share. If you do not see it, tap the three dots at the bottom first.</li><li>Scroll down, tap Add to Home Screen, then tap Add.</li></ol>`;
  const and = `<ol class="how"><li>Open this page in Chrome.</li><li>Tap the three dots at the top.</li><li>Tap Add to Home screen, and follow what it asks.</li></ol>`;
  const both = `<h3>${mark("apple")}iPhone</h3>${ios}<h3>${mark("android")}Android</h3>${and}`;
  return `<p>Beatty for Parents then opens from its own icon, like an app.</p>` + (installer ? `<button class="btn solid" data-act="install">Add to my Home Screen</button>` : IOS ? ios : ANDROID ? and : both);
}
function calHow() {
  const ns = S.levels.length ? S.levels.filter(n => n < 5) : [0], of = n => n ? ` (Sec ${L45(n)})` : '';
  const sub = `<p>Add it once. When we change a date, your calendar usually catches up within a day or so. For any change close to the day, we will write to you on Parents Gateway.</p>${ns.map(n => `<a class="btn solid" href="${esc(calFile(n))}">${ICON.cal}Follow our dates${of(n)}</a>`).join('')}`;
  const and = `<p>Google Calendar follows our dates once this is set up on a computer. Your phone then shows them too. When we change a date, your calendar usually catches up within a day or so. For any change close to the day, we will write to you on Parents Gateway.</p><ol class="how"><li>Copy the link here, and send it to yourself.</li><li>On a computer, open calendar.google.com. Beside Other calendars, choose the plus sign, then From URL.</li><li>Paste the link, and choose Add calendar.</li></ol>${ns.map(n => `<button class="btn solid" data-act="callink" data-v="${n}">Copy the link${of(n)}</button>`).join('')}<p>No computer? <button class="linkbtn" data-act="calall">Download the dates</button> instead. A downloaded copy does not follow later changes.</p>`;
  return ANDROID ? and : IOS ? sub : `<h3>${mark("apple")}iPhone, iPad or Mac</h3>${sub}<h3>${mark("android")}Android</h3>${and}`;
}
function sheet() {
  const box = $('#me .sheet'), was = document.activeElement, held = box.contains(was) && was.dataset.act ? `[data-act="${was.dataset.act}"]${was.dataset.v ? `[data-v="${was.dataset.v}"]` : ''}` : '', open = $$('details[open]', box).map(d => d.dataset.k);
  sheetHtml(); $$('details', box).forEach(d => { if (open.includes(d.dataset.k)) d.open = true; }); if (held && $(held, box)) $(held, box).focus({ preventScroll: true });
}
function sheetHtml() {
  const n = Object.keys(S.done).length;
  $('#me .sheet').innerHTML = `<button class="x" data-act="closeme" aria-label="Close">×</button><h2>My settings</h2><p class="sub">${AUTH.in ? 'Your choices follow you to any device you sign in on.' : 'What this device remembers for you. No name, no contact details.'}</p>
    <div class="row"><b>My child is in</b><div class="levels" style="margin:6px 0 0;padding:0">${[1, 2, 3, 4].map(v => `<button class="chip" data-act="level" data-v="${v}" aria-pressed="${S.levels.includes(v)}">Sec ${L45(v)}</button>`).join('')}</div></div>
    <div class="row"><b>Appearance</b><div class="seg" role="group" aria-label="Appearance">${[['light', 'Light'], ['dark', 'Dark'], ['auto', 'Match my phone']].map(([v, l]) => `<button data-act="look" data-v="${v}" aria-pressed="${LOOK() === v}">${l}</button>`).join('')}</div></div>
    ${swRow('textsize', 'Larger text', 'Everything on the page is easier to read.', document.documentElement.classList.contains('big'))}
    ${swRow('motion', 'Movement', 'Films and diagrams play by themselves. When off, a film waits for you to press play.', !reduce)}
    ${C ? `<div class="row"><b>How this works</b><p>Four stops, in under a minute.</p><div><button class="btn solid" data-act="walk">Show me around</button></div></div>` : ''}
    ${C ? `<div class="row"><b>Keep this close</b>${ONHOME() ? '' : fold('homehow', 'home', 'Put it on my Home Screen', '', homeHow(), { cls: 'plain' })}${API && AUTH.access !== 'open' ? '' : fold('calhow', 'calendar', "Follow our dates in my phone's calendar", '', calHow(), { cls: 'plain' })}</div>` : ''}
    <div class="row"><b>Kept so far</b><p>${n} ${n === 1 ? 'tick' : 'ticks'}</p></div>
    ${canPush() ? `<div class="row"><b>Notifications</b><p>${store.get('push', false) ? 'This device is told when the school posts something new here.' : 'Be told on this device when the school posts something new here. On an iPhone, add this site to your Home Screen first.'} Announcements that need your reply still come through Parents Gateway.</p><div><button class="btn ${store.get('push', false) ? '' : 'solid'}" data-act="push">${store.get('push', false) ? 'Stop notifications' : 'Notify me on this device'}</button></div></div>` : ''}
    ${API && AUTH.singpass ? `<div class="row"><b>Singpass</b>${AUTH.in
      ? `<p>You are signed in. We hold your saved choices against a scrambled reference from Singpass. We do not receive your NRIC, your name or your contact details.</p><div><button class="btn" data-act="spout">Sign out</button> <button class="linkbtn" data-act="spforget">Delete what the school's server holds for me</button></div>`
      : `<p>Sign in to keep your levels and ticks on every device you use. We do not receive your NRIC, your name or your contact details.</p><div><button class="btn sp" data-act="spin">${mark('singpass')}Log in with Singpass</button></div>`}</div>` : ''}
    ${API && !AUTH.singpass ? `<div class="row"><b>Use this on another phone</b>${S.code
      ? `<p>Your code. Enter it on the other device, under My space.</p><output class="code">${esc(S.code)}</output><div><button class="btn" data-act="copycode">Copy code</button> <button class="linkbtn" data-act="unlink">Stop sharing from this device</button></div>`
      : `<p>Create a code to carry your levels and ticks to another phone, or to share them with your spouse. The code holds only those choices.</p><div><button class="btn solid" data-act="newcode">Create my code</button></div>
         <form data-codeform><label for="codein">I already have a code</label><div class="codein"><input id="codein" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="word-word-word-12345"><button class="btn">Use it</button></div><p class="err" role="alert"></p></form>`}</div>` : ''}
    <div class="row"><button class="linkbtn" data-act="forget">Clear everything this device remembers</button></div>`;
}

/* ---------- render ---------- */
window.BPS = { content: () => C };
const VIEWS = { term: viewTerm, year: viewYear, letters: viewLetters, howto: viewHowto, find: viewFind, heart: viewHeart, guide: viewGuide };
const ALIAS = { library: 'howto', voices: 'letters', now: 'term', calendar: 'year', search: 'find' }, TABOF = { guide: 'howto', heart: 'term' };
function render(anim = true) {
  timers.forEach(clearInterval); timers = [];
  const main = $('#main'), y = scrollY;
  // Redrawn in place, every accordion stays as the parent left it.
  const kept = anim ? null : new Map($$('details[data-k]', main).map(d => [d.dataset.k, d.open]));
  main.classList.toggle('noanim', !anim); document.body.dataset.view = S.view;
  main.innerHTML = VIEWS[S.view]();
  if (kept) $$('details[data-k]', main).forEach(d => { if (kept.has(d.dataset.k)) d.open = kept.get(d.dataset.k); });
  $$('.tabs a').forEach(a => a.dataset.tab === (TABOF[S.view] || S.view) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const t = term(S.term), k = S.view === 'heart' ? S.heart : t.focus[0];
  document.documentElement.style.setProperty('--acc', HC[k][0]);
  waves(); watch(); if (window.WG) WG.mount(); crestWatch();
  if (!anim) scrollTo(0, y);
  if (window.WALK) WALK.drawn();
}
/* Redrawn in place, with the keyboard left on the button just used. */
function redraw(sel) { render(false); const b = $(sel); if (b) b.focus({ preventScroll: true }); }
/* The crest leads the home page, so the bar carries it only once the large one has scrolled away. */
function crestWatch() {
  if (crestWatch.io) crestWatch.io.disconnect(); const c = $('.mast .crest'); document.body.classList.toggle('crested', !!c);
  if (c && 'IntersectionObserver' in window) (crestWatch.io = new IntersectionObserver(([e]) => document.body.classList.toggle('crested', e.isIntersecting), { rootMargin: '-60px 0px 0px' })).observe(c);
}
function watch() {
  const els = $$('[data-study]'); if (!els.length) return;
  if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  // Each part appears once, when it is reached, and then stays: a quick scroll never meets an empty card.
  if (watch.io) watch.io.disconnect();
  const io = watch.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px 12% 0px', threshold: 0 });
  requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(e => io.observe(e))));
}
/* Where the parent has been in this visit, and how each page was left: how far down, and what was open. */
let ready = false, trail = [], here = null, tapped = 0, returning = false; const left = {};
addEventListener('click', () => { tapped = Date.now(); }, true);
addEventListener('scroll', () => { if (here !== null && here === (location.hash || '#term')) (left[here] = left[here] || {}).y = scrollY; }, { passive: true });
function route() {
  if (!ready) return;   // a tab tapped before the year has loaded: start() opens it once it has
  const now = location.hash || '#term', moved = here !== null && here !== now, onward = !returning && Date.now() - tapped < 1500; returning = false; tapped = 0;
  if (moved && $('#me').open) $('#me').close();
  if (moved) {
    (left[here] = left[here] || {}).open = $$('#main details[data-k]').map(d => [d.dataset.k, d.open]);
    if (onward) trail.push(here); else if (trail[trail.length - 1] === now) trail.pop(); else trail = [];
  }
  const back = moved && !onward && left[now]; here = now;
  let [h, id] = location.hash.slice(1).split('/'); h = ALIAS[h] || h;
  S.view = VIEWS[h] ? h : 'term'; if (h === 'guide' && S.guide !== id) { S.guide = id; S.gi = 0; S.gl = ''; }
  S.lo = h === 'letters' && id ? decodeURIComponent(id) : ''; if (S.lo) S.vg = 'all';
  render(); const at = S.lo && $(`[data-k="p${CSS.escape(S.lo)}"]`); 
  if (back) { const m = new Map(back.open || []), y = back.y || 0; $$('#main details[data-k]').forEach(d => { if (m.has(d.dataset.k)) d.open = m.get(d.dataset.k); }); scrollTo(0, y); requestAnimationFrame(() => scrollTo(0, y)); }
  else if (at) at.scrollIntoView({ block: 'center' }); else scrollTo(0, 0);
}
function toast(msg) { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- calendar file ---------- */
function ics(list, name) {
  const f = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`, x = s => String(s || '').replace(/([,;\\])/g, '\\$1');
  const one = ev => { const a = D(ev.d), b = evEnd(ev); let when;
    if (ev.tm) { const end = ev.te || `${pad(Math.min(23, +ev.tm.slice(0, 2) + 1))}:${ev.tm.slice(3)}`; when = `DTSTART;TZID=Asia/Singapore:${f(a)}T${ev.tm.replace(':', '')}00\r\nDTEND;TZID=Asia/Singapore:${f(b)}T${end.replace(':', '')}00`; }
    else { const n = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1); when = `DTSTART;VALUE=DATE:${f(a)}\r\nDTEND;VALUE=DATE:${f(n)}`; }
    return ['BEGIN:VEVENT', `UID:${ev.d}${ev.t.replace(/\W/g, '')}@beatty`, `DTSTAMP:${f(new Date())}T000000Z`, when, `SUMMARY:${x('Beatty: ' + ev.t + (ev.tbc ? ' (TBC)' : ''))}`, `DESCRIPTION:${x((ev.lv ? lvLabel(ev.lv) + '. ' : '') + [ev.n, planText(ev), ev.foot, ev.tbc && C.meta.tbc].filter(Boolean).join(' '))}`, `LOCATION:${x(C.meta.school.name)}`, 'END:VEVENT'].join('\r\n'); };
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:Beatty Parents Space', ...list.map(one), 'END:VCALENDAR'].join('\r\n');
  const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a2.download = name.replace(/[^\w]+/g, ' ').trim() + '.ics'; a2.click();
  setTimeout(() => URL.revokeObjectURL(a2.href), 2000); toast('Saved. Open the file to add it to your calendar.');
}

/* ---------- actions ---------- */
const ACT = {
  level(v, el) { v = +v; const pl = el && el.closest('.plan'), ek = pl && pl.closest('.ev').dataset.ev, y0 = pl && pl.getBoundingClientRect().top; if (!v) S.levels = []; else S.levels = shape.levels(S.levels.includes(v) ? S.levels.filter(x => L45(x) !== L45(v)) : [...S.levels, v]); persist(); if (store.get('push', false) && canPush()) pushOn().catch(() => {}); if (!pl) S.day = ''; render(false); const p2 = pl && $(`[data-ev="${ek}"] .plan`); if (p2) { scrollBy({ top: p2.getBoundingClientRect().top - y0, behavior: 'instant' }); const f = $('summary', p2); if (f) f.focus({ preventScroll: true }); } if ($('#me').open) sheet(); toast(S.levels.length ? 'Showing ' + lvLabel(S.levels) : 'Showing all levels'); },
  term(v) { S.term = +v; S.qi = 0; if (S.view !== 'term') { location.hash = 'term'; return; } render(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); },
  cat(v) { S.cats = v === 'all' ? [] : S.cats.includes(v) ? S.cats.filter(x => x !== v) : [...S.cats, v]; S.day = ''; redraw(`[data-act=cat][data-v="${v}"]`); },
  wholeyear() { S.whole = true; S.day = ''; location.hash = 'year'; },
  calview(v) { S.whole = v === 'year'; S.day = ''; redraw(`[data-act=calview][data-v="${v}"]`); },
  mon(v) { S.mon = Math.min(11, Math.max(0, calMonth() + +v)); S.day = ''; redraw(`[data-act=mon][data-v="${v}"]`); },
  day(v) { S.day = S.day === v ? '' : v; redraw(`[data-act=day][data-v="${v}"]`); if (S.day) $$(`.pday`).forEach(d => { d.open = d.dataset.day === v; d.closest('.ev').open = true; }); },
  heart(v) { S.heart = v; S.qi = 0; render(false); const p = $('.hpanel'); if (p && p.getBoundingClientRect().top > innerHeight * .7) p.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); },
  vg(v) { S.vg = v; render(false); },
  done(v, el) {
    S.done[v] = !S.done[v]; if (!S.done[v]) delete S.done[v]; persist(); if (API) api('noted', { id: v, anon: S.anon, on: !!S.done[v] }).catch(() => {});
    const card = el.closest('.act'), box = el.closest('[data-acts]'); card.classList.toggle('done', !!S.done[v]); el.setAttribute('aria-pressed', !!S.done[v]);
    const all = $$('.act', box), n = all.filter(c => c.classList.contains('done')).length, know = box.dataset.know;
    $('[data-prog]', box).textContent = `${n} of ${all.length} ${know ? 'noted' : 'done'}`; $('.bar i', box).style.setProperty('--w', n / all.length * 100 + '%');
    $('[data-alldone]', box).innerHTML = n === all.length ? `<p class="alldone">All caught up for Term ${box.dataset.acts}. Thank you for partnering us.</p>` : '';
  },
  cal(v) { const ev = C.events[+v]; ics([ev], ev.t); },
  calall() { const l = C.events.filter(e => lvOk(e.lv) && evEnd(e) >= today); if (!l.length) return toast('There are no dates ahead to save.'); ics(l, 'Beatty key dates ' + C.meta.year); },
  openletter(v) { const x = (C.letters || [])[+v], src = x && safeSrc(x.src); if (src) openLib({ kind: srcKind(src), src, title: x.title }); },
  openact(v, el) { const o = el.closest('.act').classList.toggle('open'); el.setAttribute('aria-expanded', o); },
  textsize() { const b = document.documentElement.classList.toggle('big'); persist(); toast(b ? 'Larger text' : 'Standard text'); if ($('#me').open) sheet(); },
  hide(v) { S.hidden.push(v); persist(); render(false); },
  me() { sheet(); $('#me').showModal(); },
  openlib(v) { openLib(C.library[+v]); },
  vid(v, el) { const f = el.parentNode.querySelector('video'); if (f.paused) f.play().catch(() => {}); else f.pause(); },
  closelib() { $('#viewer').close(); },
  back() { if (!trail.length) return void (location.hash = 'howto'); returning = true; history.back(); },
  gl(v) { S.gl = v; render(false); },
  gi(v) { S.gi = +v; render(); const b = $('.gbar'); if (b) scrollTo({ top: Math.max(0, b.getBoundingClientRect().top + scrollY - 90), behavior: reduce ? 'auto' : 'smooth' }); },
  async push(v, el) { el.disabled = true; try { if (store.get('push', false)) { await pushOff(); toast('Notifications stopped'); } else { await pushOn(); toast('You will be told when there is something new'); } } catch (e) { toast(e.message); } sheet(); },
  year(v) { try { sessionStorage.removeItem('bps.y'); sessionStorage.removeItem('bps.on'); } catch {} location.href = location.pathname + (v ? '?y=' + v : ''); },
  async spin(v, el) { el.disabled = true; el.textContent = 'Opening Singpass…'; try { location.href = (await api('sp.begin', { as: 'parent' })).url; } catch (e) { el.disabled = false; el.textContent = 'Log in with Singpass'; toast(e.message); } },
  nosp() { store.set('nosp', true); render(false); },
  async spout() { try { await api('parent.out', {}); } catch {} await dropCache(); location.reload(); },
  async spforget() { if (!confirm('Delete your saved choices from the school\'s server and sign out? What this device remembers stays until you clear it.')) return; try { await api('parent.forget', {}); } catch (e) { return toast(e.message); } await dropCache(); location.reload(); },
  closeme() { $('#me').close(); },
  /* Movement is read before the page is drawn, so the page opens again, on My settings, with the new choice. */
  motion() { store.set('motion', reduce ? 'on' : 'off'); try { if (!reduce) localStorage.removeItem('bps-films'); sessionStorage.setItem('bps.sheet', 'motion'); } catch {} location.reload(); },
  look(v) { store.set('look', v); LOOK(); sheet(); },
  walk() { if ($('#me').open) $('#me').close(); store.set('walked', true); WALK.start({ stop: h => { if (h === 'year') { S.whole = false; S.day = ''; } }, end: done => { if (S.view === 'term') render(false); else if (done) location.hash = 'term'; if (done) toast('You can see this again in My settings'); } }); },
  nowalk() { store.set('walked', true); render(false); toast('You will find it in My settings'); },
  async install() { if (!installer) return; const p = installer; installer = null; p.prompt(); try { await p.userChoice; } catch {} sheet(); },
  calhow() { sheet(); $('#me').showModal(); const d = $('#me [data-k=calhow]'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } },
  callink(v) { const u = calFile(+v).replace(/^webcal:/, location.protocol); navigator.clipboard?.writeText(u).then(() => toast('Link copied'), () => prompt('Copy this link', u)); },
  async newcode() { try { const r = await api('sync.new', { state: { ...snapshot(), t: Date.now() } }); S.code = r.code; store.set('code', S.code); sheet(); } catch (e) { toast(e.message); } },
  copycode() { navigator.clipboard?.writeText(S.code).then(() => toast('Code copied'), () => toast('Please copy it by hand')); },
  unlink() { S.code = ''; store.set('code', ''); sheet(); toast('This device no longer shares its choices'); },
  forget() { ['levels', 'done', 'saved', 'hidden', 'pulsed', 'code', 'big', 't', 'seen', 'owner', 'nosp', 'visit', 'lseen', 'walked', 'motion', 'look'].forEach(k => { try { localStorage.removeItem('bps.' + k); } catch {} }); try { localStorage.removeItem('bps-films'); } catch {} S.code = ''; adopt({}); LOOK(); $('#me').close(); render(false); toast('Cleared'); },
  pulse(v, el) {
    const box = el.closest('[data-pulse]'), term = +box.dataset.pulse;
    if (v === 'send' || v === 'skip') { api('pulse', { y: C.meta.year, term, score: +box.dataset.score, note: v === 'send' ? $('textarea', box).value : '' }).catch(() => {}); S.pulsed[C.meta.year + '-' + term] = 1; persist(); box.innerHTML = '<p class="alldone" style="margin:0">Thank you. Your view helps us serve you better.</p>'; return; }
    box.dataset.score = v; box.innerHTML = `<h3>${v === '3' ? 'Glad it helped. Anything we should add?' : 'What would make it more useful?'}</h3><textarea maxlength="280" rows="3" aria-label="Your suggestion, optional" placeholder="Optional, up to 280 characters. Please do not include names."></textarea><div class="pulsebtns"><button class="btn solid" data-act="pulse" data-v="send">Send</button><button class="btn" data-act="pulse" data-v="skip">Skip</button></div>`;
  },
  emblem() { S.stillEmblem = !S.stillEmblem; $$('.artbox iframe').forEach(f => f.classList.toggle('on', !S.stillEmblem)); $$('[data-act=emblem]').forEach(b => { b.classList.toggle('off', S.stillEmblem); b.setAttribute('aria-label', (S.stillEmblem ? 'Play' : 'Pause') + ' the emblem'); }); },
  nextq(v, el) { const d = el.closest('[data-deck]'), qs = asks(term(+d.dataset.deck)); S.qi = (S.qi + 1) % qs.length; const q = $('blockquote', d); q.textContent = qs[S.qi]; q.classList.remove('flip'); void q.offsetWidth; q.classList.add('flip'); },
  breath(v, el) {
    const w = el.closest('[data-breath]') || el, box = $('.box', w), ph = $('.phase', w), orb = $('.orb', w), btn = $('button', w);
    const stop = say => { clearInterval(w._t); w._t = 0; box.className = 'box idle p3'; ph.textContent = say; orb.textContent = ''; btn.textContent = 'Start again'; };
    if (w._t) return stop('Ready when you are');
    const names = ['Breathe in', 'Hold', 'Breathe out', 'Hold']; let s = 0;
    const tick = () => { if (!w.isConnected) return clearInterval(w._t); if (s >= 64) return stop('Well done'); const p = Math.floor(s / 4) % 4; if (s % 4 === 0) { box.className = 'box p' + p; ph.textContent = names[p]; } orb.textContent = 4 - (s % 4); s++; };
    btn.textContent = 'Stop'; w._t = setInterval(tick, 1000); tick(); timers.push(w._t);
  },
  sug(v) { S.q = v; render(false); const q = $('#q'); if (q) q.focus(); },
  clearq() { S.q = ''; render(false); $('#q').focus(); }
};
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = ACT[el.dataset.act]; if (f) { e.preventDefault(); f(el.dataset.v, el); }
});
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('g[data-act]')) { e.preventDefault(); ACT[e.target.dataset.act](e.target.dataset.v, e.target); } });
document.addEventListener('input', e => {
  if (e.target.id !== 'q') return; S.q = e.target.value;
  const box = $('[data-find]'); box.innerHTML = findBody(); $('#main').classList.add('noanim'); if (window.WG) WG.mount();
});
// Box breathing starts when its accordion opens and stops when it closes. Printing opens every accordion.
document.addEventListener('toggle', e => { const w = e.target.matches && e.target.matches('details') && $(':scope > .fbody > [data-breath]', e.target); if (w && e.target.open !== !!w._t) ACT.breath('', w); }, true);
addEventListener('beforeprint', () => $$('#main details:not([open])').forEach(d => { d.open = true; d.dataset.shut = 1; }));
addEventListener('afterprint', () => $$('#main details[data-shut]').forEach(d => { d.open = false; delete d.dataset.shut; }));
addEventListener('hashchange', route);
const dropCache = async () => { try { for (const k of await caches.keys()) if (k.startsWith('bps-')) { const c = await caches.open(k); for (const r of await c.keys()) if (r.url.includes('api-state') || r.url.includes('/api/')) await c.delete(r); } } catch {} };
document.addEventListener('submit', async e => {
  if (e.target.matches('[data-joinform]')) { e.preventDefault(); const err = $('.err', e.target); try { await api('parent.join', { code: $('#joinin').value }); location.reload(); } catch (x) { err.textContent = x.message; } return; }
  if (!e.target.matches('[data-codeform]')) return; e.preventDefault();
  const code = $('#codein').value.trim().toLowerCase(), err = $('.err', e.target);
  try { const r = await api('sync&code=' + encodeURIComponent(code)); adopt(r.state); S.code = code; store.set('code', code); sheet(); render(false); toast('Your choices are here now'); }
  catch (x) { err.textContent = x.message; }
});
$('#me').addEventListener('click', e => { if (e.target.id === 'me') e.target.close(); });
/* The viewer is a step in the browser's own history, so Back closes it and lands on the page beneath. */
$('#viewer').addEventListener('close', () => { $('#viewer').innerHTML = ''; unwind(); });
/* Paths adds steps of its own; closing it steps back over them all, so the next Back is a true one. */
function unwind(n = 0) { if (n > 40 || $('#viewer').open || !(history.state && history.state.viewer)) return; history.back(); setTimeout(unwind, 150, n + 1); }
addEventListener('popstate', () => { const v = $('#viewer'); if (v.open && !(history.state && history.state.viewer)) v.close(); });

/* ---------- the door, when the school limits the space to Beatty parents ---------- */
function gate() {
  document.body.classList.add('gated');
  $('[data-urgent-note]').textContent = SHELL.emergency; $('[data-build]').textContent = `Beatty for Parents ${SHELL.year}`;
  $('#main').innerHTML = `<section class="gate"><div class="gatecard rise"><p class="eyebrow">Beatty Secondary School</p><h1>A space for the parents of our Beattyians</h1>
    ${AUTH.in ? `<p>One last step, once only. Enter the parents' code from the message we sent through Parents Gateway.</p>
      <form data-joinform><label for="joinin">Parents' code</label><div class="codein"><input id="joinin" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="word-word-1234" required><button class="btn solid">Enter</button></div><p class="err" role="alert"></p></form>
      <p class="hint"><button class="linkbtn" data-act="spout">Sign out</button></p>`
    : `<p>The term guides, key dates and messages here are for Beatty parents. Please log in with Singpass to come in.</p>
      <div><button class="btn sp" data-act="spin">${mark('singpass')}Log in with Singpass</button></div>
      <p class="hint">Singpass confirms it is you each time. We do not receive your NRIC, your name or your contact details.</p>`}</div></section>`;
}

/* ---------- start ---------- */
function setDay(on) {
  const ok = on && /^\d{4}-\d\d-\d\d$/.test(on);
  today = ok ? D(on) : new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  cur = where(); S.term = cur.t.id; S.heart = cur.t.focus[0];
  const inp = $('#on'); if (inp) { inp.value = ok ? on : ''; $('[data-act=backtoday]').hidden = !ok; }
}
document.addEventListener('change', e => { if (e.target.id !== 'on') return; const v = e.target.value; try { v ? sessionStorage.setItem('bps.on', v) : sessionStorage.removeItem('bps.on'); sessionStorage.removeItem('bps.y'); } catch {} if (!v || +v.slice(0, 4) !== C.meta.year) return location.reload(); setDay(v); location.hash === '#term' || !location.hash ? (render(), scrollTo(0, 0)) : (location.hash = 'term'); });
ACT.backtoday = () => { try { sessionStorage.removeItem('bps.on'); } catch {} if (new Date().getFullYear() !== C.meta.year) return location.reload(); setDay(''); render(); scrollTo(0, 0); };
async function start() {
  const P = new URLSearchParams(location.search);
  let on = P.get('on'); try { on = on || sessionStorage.getItem('bps.on'); } catch {}
  const day = on && /^\d{4}-\d\d-\d\d$/.test(on) ? D(on) : new Date();
  let want = +P.get('y') || 0; try { want = want || +sessionStorage.getItem('bps.y') || 0; } catch {}
  const pick = ys => { const y = day.getFullYear(); return ys.includes(y) ? y : (ys.filter(x => x < y).pop() || ys[0]); };
  const closed = c => day > D(c.terms[c.terms.length - 1].end);                                // the year's last term is over: look ahead
  const fromApi = async y => { const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 5000); const r = await fetch('api/?r=state' + (y ? '&y=' + y : ''), { signal: ctl.signal }); clearTimeout(tm); const j = r.ok && await r.json(); return j && j.auth ? j : null; };
  const fromFile = async y => (await fetch(`content/${y}.json`, { cache: 'no-cache' })).json();
  const take = j => { API = true; AUTH = j.auth; SHELL = j.shell || null; C = j.content; U = j.updates || []; YEARS = j.years || []; };
  try {
    const draft = P.has('draft') && localStorage.getItem('bps.draft');
    if (draft) { C = JSON.parse(draft); YEARS = [C.meta.year]; }
    else {
      let j = null; try { j = await fromApi(want); } catch {}
      if (j) {
        take(j);
        if (!want && C) { let y = pick(YEARS); if (y === j.year && closed(C) && YEARS.includes(y + 1)) y++; if (y !== j.year) { const k = await fromApi(y).catch(() => null); if (k) take(k); } }
        if (AUTH.in) {
          const owner = store.get('owner', ''), fresh = owner !== AUTH.tag;                    // first time this account is seen on this device
          if (fresh && owner) adopt({});                                                       // another parent's choices were here: do not mix them
          if (j.mine && (fresh || (j.mine.t || 0) > store.get('t', 0))) adopt(j.mine);         // on a first sign in, what the account already holds wins
          store.set('owner', AUTH.tag); if (!j.mine) setTimeout(persist, 0);
        }
      } else {
        try { YEARS = (await (await fetch('content/years.json', { cache: 'no-cache' })).json()).years; } catch { YEARS = [2026]; }
        const y = YEARS.includes(want) ? want : pick(YEARS); C = await fromFile(y);
        if (!want && closed(C) && YEARS.includes(y + 1)) C = await fromFile(y + 1);
      }
    }
  } catch (err) { $('#main').innerHTML = '<div class="loading">We could not open the year just now. Please try again in a moment.</div>'; return; }
  const flag = P.get('signin');
  if (flag) { history.replaceState(null, '', location.pathname + location.hash); setTimeout(() => toast({ ok: AUTH.in ? 'You are signed in' : 'Sign in did not complete. Please try again.', cancelled: 'Sign in was cancelled' }[flag] || 'Sign in did not complete. Please try again.'), 400); }
  if (!C) return gate();
  FRAME = C.meta.frame || 'Theme'; C.heart.forEach((h, i) => { HC[h.k] = PAL[i % PAL.length]; }); C.library = C.library || [];
  const inp = $('#on'); if (inp && YEARS.length) { inp.min = Math.min(...YEARS) + '-01-01'; inp.max = Math.max(...YEARS) + '-12-31'; }
  $('[data-years]').innerHTML = YEARS.filter(y => y !== C.meta.year).map(y => `<button class="linkbtn" data-act="year" data-v="${y}">${y < C.meta.year ? 'Look back at' : 'Look ahead to'} ${y}</button>`).join(' · ') + (want ? ' · <button class="linkbtn" data-act="year" data-v="">Back to the current year</button>' : '');
  setDay(on);
  if (store.get('big', false)) document.documentElement.classList.add('big');
  $('[data-urgent-note]').textContent = C.meta.emergency;
  $('[data-build]').textContent = (okDay(C.meta.updated) ? `Updated ${D(C.meta.updated).getDate()} ${MONTH[D(C.meta.updated).getMonth()]} ${C.meta.updated.slice(0, 4)}` : `Beatty for Parents ${C.meta.year}`) + (P.has('draft') ? ' (draft preview)' : '');
  if (!S.anon) { S.anon = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); store.set('anon', S.anon); }
  if (API && S.code) { try { const r = await api('sync&code=' + encodeURIComponent(S.code)); if ((r.state.t || 0) > store.get('t', 0)) adopt(r.state); } catch (e) { if (/could not find/.test(e.message)) { S.code = ''; store.set('code', ''); } } }
  if (posts().some(p => p.fresh) && store.get('lseen', '') !== nowIso) $('.tabs [data-tab=letters]').classList.add('dot');
  ready = true; route(); try { if (sessionStorage.getItem('bps.sheet')) { sessionStorage.removeItem('bps.sheet'); ACT.me(); const b = $('#me [data-act=motion]'); if (b) b.focus(); } } catch {}
  if ('serviceWorker' in navigator && !P.has('draft') && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
start();
})();
