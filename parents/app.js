/* Beatty Parents' Space. One content file in, one page out. No tracking. Sign in, where offered, is by Singpass and keeps no personal details. */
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
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* HEART colours, from the school's own 2026 deck: [on light, on dark] */
const PAL = [['#1F2A6B', '#8C9BFF'], ['#B94A22', '#F08A5B'], ['#B8322A', '#F4776C'], ['#3F7563', '#7CC3AB'], ['#96720F', '#E5BC4A']];
const HC = {};   // letter to colours, filled from the year's own frame
const HERO = { 1: ['#000C53', '#101F85'], 2: ['#3B1D13', '#7A3520'], 3: ['#47212A', '#234438'], 4: ['#2E230A', '#6B5212'] };
const CATS = { exam: 'Examinations', hbl: 'Home learning', parents: 'For parents', learning: 'Programmes', event: 'Events', holiday: 'Holidays', admin: 'Day changes' };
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
const evKey = e => e.d + '|' + e.t;
const api = (r, body) => fetch('api/?r=' + r, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRF': AUTH.csrf || '' }, body: JSON.stringify(body) } : { cache: 'no-store' }).then(async x => { const j = await x.json().catch(() => ({})); if (!x.ok) throw new Error(j.error || 'Something went wrong. Please try again.'); return j; });
/* What a device or the server hands back is shaped before it is trusted or drawn. */
const shape = { levels: v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= 5))].sort(), set: v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, list: v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string') };
const S = {
  view: 'term', term: 1, levels: shape.levels(store.get('levels', [])), done: shape.set(store.get('done', {})),
  cat: 'all', heart: 'H', q: '', vg: 'all', lf: 'all', guide: '', gi: 0, gl: '', showPast: false, qi: 0,
  saved: shape.list(store.get('saved', [])), hidden: shape.list(store.get('hidden', [])), pulsed: shape.set(store.get('pulsed', {})), code: store.get('code', ''), anon: store.get('anon', '')
};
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
const termOf = ev => { let r = C.terms[0]; for (const t of C.terms) if (D(ev.d) >= D(t.start)) r = t; return r; };
const evEnd = ev => D(ev.e || ev.d);
const lvOk = x => !x || !x.length || !S.levels.length || x.some(l => S.levels.includes(l));
const lvLabel = lv => { lv = (lv || []).map(Number).filter(n => n >= 1 && n <= 5); return lvText(lv); };
const lvText = lv => !lv.length ? '' : lv.length === 1 ? 'Sec ' + lv[0] : (lv[lv.length - 1] - lv[0] === lv.length - 1 && lv.length > 2 ? `Sec ${lv[0]} to ${lv[lv.length - 1]}` : 'Sec ' + lv.slice(0, -1).join(', ') + ' and ' + lv[lv.length - 1]);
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
const sec = (i, kicker, title, sub, body, cls = '') =>
  `<section class="sec rise ${cls}" style="--i:${i}">${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}<h2>${esc(title)}</h2>${sub ? `<p class="sub">${sub}</p>` : '<p class="sub"></p>'}${body}</section>`;

function levelBar() {
  const b = (v, l) => `<button class="chip" data-act="level" data-v="${v}" aria-pressed="${v === 0 ? !S.levels.length : S.levels.includes(v)}">${l}</button>`;
  return `<div class="levelbar"><div class="wrap"><div class="levels" role="group" aria-label="Choose your child's level"><span>${S.levels.length ? 'Showing' : 'My child is in'}</span>${[1, 2, 3, 4, 5].map(n => b(n, 'Sec ' + n)).join('')}${b(0, 'All')}</div></div></div>`;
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
/* A year whose emblem is a picture, not a score: the school's own artwork, moving, with the still beneath it while it loads. */
function emblemHero() {
  const e = C.meta.emblem || {}, img = safeSrc(e.image), anim = safeSrc(e.animation);
  return `<div class="stave art"><div class="artbox">${img ? `<img src="${esc(img)}" alt="${esc(e.alt || '')}">` : ''}${anim ? `<iframe src="${esc(anim)}" title="" aria-hidden="true" tabindex="-1" sandbox="allow-scripts" scrolling="no" loading="lazy"></iframe>` : ''}</div></div>`;
}
function waves() {
  cancelAnimationFrame(raf);
  $$('.artbox iframe').forEach(f => f.addEventListener('load', () => setTimeout(() => f.classList.add('on'), 350), { once: true }));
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
  if (w.kind === 'in') status = isNow ? `Today is ${td}. Term ${t.id}, Week ${w.wk} of ${w.total}.` : `Today is ${td}. We are in Term ${w.t.id}; you are looking at Term ${t.id}.`;
  else if (w.kind === 'break') status = `Today is ${td}. School holidays; Term ${w.t.id} begins on ${range({ d: w.t.start }, 1)}.`;
  else if (w.kind === 'before') status = `Today is ${td}. The school year begins on ${range({ d: w.t.start }, 1)}.`;
  else status = `Today is ${td}. The ${C.meta.year} school year has closed; every term stays here to look back on.`;
  const span = x => { const a = D(x.start), b = D(x.end); return `${MON[a.getMonth()]} to ${MON[b.getMonth()]}`; };
  return `<section class="mast"><div class="wrap mast-in">
    <img class="crest" src="assets/crest.png" alt="Beatty Secondary School crest" width="128" height="183">
    <div><p class="eyebrow">${esc(C.meta.school.name)}</p><h1>Parents' Space <i>${C.meta.year}</i></h1><p class="status">${status}</p></div>
    <p class="pgline"><b>Parents Gateway</b> remains the school's main channel: it is where we write to you, and where you reply. This space keeps the year in one place, so you can look things up.</p>
    <div class="termpick" role="tablist" aria-label="Choose a term">${C.terms.map(x => `<button role="tab" data-act="term" data-v="${x.id}" aria-selected="${x.id === t.id}">${w.kind === 'in' && w.t.id === x.id ? '<i class="now">Now</i>' : ''}<b>Term ${x.id}</b><span>${span(x)}</span></button>`).join('')}</div>
  </div></section>`;
}
/* The year's theme, lower on the page: the term's word, its question, and the emblem. */
function themeBand(t) {
  const hs = t.focus.map(letter);
  const title = hs.map((h, i) => `<span class="cap" style="--capc:${HC[h.k][1]};--i:${i}">${h.k}</span>${esc((h.word || '').slice(1))}`).join(' <em>and</em> ') + (hs.some(h => !h.word) ? ` <em>of ${esc(FRAME)}</em>` : '');
  return `<section class="hero lower${C.meta.hero === 'emblem' ? ' night' : ''}" style="--h1:${HERO[t.id][0]};--h2:${HERO[t.id][1]}"><div class="hero-in">
    <p class="eyebrow">Our theme for ${C.meta.year} <i>${esc(C.meta.theme.filter(Boolean).join(', '))}</i></p>
    <h2 class="h1">${title}</h2>
    <p class="hq">${hs.map(h => esc(h.q)).join(' ')}</p>
    ${C.meta.hero === 'emblem' ? emblemHero() : stave(t)}
    <p class="status">This is the word our Beattyians carry in Term ${t.id}. <a class="more" href="#heart">About this year's theme</a></p>
  </div></section>`;
}

function message(t, i) {
  const [first, ...rest] = t.message;
  return `<section class="sec rise" style="--i:${i}"><div class="card msg" style="--acc:${HC[t.focus[0]][0]}">
    <div class="kicker">A message from the Principal</div>
    <p class="first">${esc(first)}</p>
    ${rest.length ? `<details><summary><span>Read the full message</span></summary><div class="more">${rest.map(p => `<p>${esc(p)}</p>`).join('')}</div></details>` : ''}
    <p class="sign"><b>Mr Harman Johll</b>, Principal · <i>Non Vi Sed Arte</i></p>
  </div></section>`;
}

function actions(t, i) {
  const list = t.actions.filter(a => lvOk(a.levels)); if (!list.length) return '';
  const know = list.every(a => a.know), n = list.filter(a => S.done[a.id]).length;
  const body = `<div class="prog"><span data-prog>${n} of ${list.length} ${know ? 'noted' : 'done'}</span><div class="bar"><i style="--w:${n / list.length * 100}%"></i></div></div>
    <div class="acts">${list.map(a => `<article class="card act ${know ? 'compact' : ''} ${S.done[a.id] ? 'done' : ''}" data-id="${a.id}">
      <h3>${know ? `<button data-act="openact" aria-expanded="false">${esc(a.title)}</button>` : esc(a.title)}</h3><p>${esc(a.body)}</p>${a.tag ? `<span class="tag">${esc(a.tag)}</span>` : ''}
      <button class="tick" data-act="done" data-v="${a.id}" aria-pressed="${!!S.done[a.id]}" aria-label="${know ? 'Noted' : 'Done'}: ${esc(a.title)}">${ICON.tick}</button></article>`).join('')}</div>
    <div data-alldone>${n === list.length ? `<p class="alldone">All caught up for Term ${t.id}. Thank you for partnering us.</p>` : ''}</div>`;
  return sec(i, know ? 'For your attention' : 'For your action', know ? 'What you need to know' : 'What you need to do', know ? 'Tap a line to read more, and tick it once noted. Your ticks stay on this device.' : 'Tick each one off as you go; your ticks stay on this device.', `<div data-acts="${t.id}" data-know="${know ? 1 : ''}">${body}</div>`);
}

function evRow(ev, nextId) {
  const [k, label] = rel(ev), a = D(ev.d), b = evEnd(ev), single = +a === +b;
  const tile = single ? `<b>${a.getDate()}</b><span>${MON[a.getMonth()]} · ${DAY[a.getDay()].slice(0, 3)}</span>`
    : `<b class="rg">${a.getDate()}${a.getMonth() !== b.getMonth() ? ' ' + MON[a.getMonth()] : ''} to ${b.getDate()}</b><span>${MON[b.getMonth()]}</span>`;
  const cls = k === 'past' ? 'past' : k === 'live' ? 'live' : ev === nextId ? 'next' : '';
  return `<details class="ev c-${ev.c} ${cls}" data-ev="${C.events.indexOf(ev)}"><summary><div class="tile">${tile}</div><div><h3>${S.q ? hl(ev.t) : esc(ev.t)}</h3><div class="meta"><span class="c">${CATS[ev.c]}</span>${ev.lv ? `<span>${lvLabel(ev.lv)}</span>` : ''}</div></div><span class="when">${S.saved.includes(evKey(ev)) ? '<i class="star" aria-label="Saved">★</i> ' : ''}${k === 'past' ? '' : label}</span></summary>
    <div class="body"><p><b>${range(ev, 1)} ${C.meta.year}.</b> ${ev.n ? (S.q ? hl(ev.n) : esc(ev.n)) : ''}</p><button class="btn" data-act="cal" data-v="${C.events.indexOf(ev)}">${ICON.cal}Add to my calendar</button> <button class="btn ${S.saved.includes(evKey(ev)) ? 'solid' : ''}" data-act="save" data-v="${C.events.indexOf(ev)}" aria-pressed="${S.saved.includes(evKey(ev))}">★ ${S.saved.includes(evKey(ev)) ? 'Saved to my dates' : 'Save to my dates'}</button></div></details>`;
}
function evList(evs, opts = {}) {
  const list = evs.filter(e => S.cat === 'saved' ? S.saved.includes(evKey(e)) : lvOk(e.lv) && (S.cat === 'all' || e.c === S.cat)).sort((x, y) => D(x.d) - D(y.d) || evEnd(x) - evEnd(y));
  if (!list.length) return `<p class="empty">Nothing in this view. Try another filter, or choose All levels.</p>`;
  const next = C.events.filter(e => lvOk(e.lv) && D(e.d) > today).sort((x, y) => D(x.d) - D(y.d))[0];
  let shown = list, hidden = 0;
  if (opts.fold && !S.showPast) { const past = list.filter(e => evEnd(e) < today); if (past.length > 2 && past.length < list.length) { hidden = past.length; shown = list.filter(e => evEnd(e) >= today); } }
  let out = hidden ? `<button class="linkbtn" data-act="showpast">Show ${hidden} earlier dates this term</button>` : '', m = -1;
  for (const e of shown) { const mm = D(e.d).getMonth(); if (mm !== m) { m = mm; out += `<div class="month">${MONTH[m]}</div>`; } out += evRow(e, next); }
  return out;
}
function catChips(evs) {
  const have = Object.keys(CATS).filter(c => evs.some(e => e.c === c && lvOk(e.lv)));
  return `<div class="chips" role="group" aria-label="Filter dates">${[['all', 'Everything'], ...(evs.some(e => S.saved.includes(evKey(e))) ? [['saved', '★ My dates']] : []), ...have.map(c => [c, CATS[c]])].map(([v, l]) => `<button class="chip" data-act="cat" data-v="${v}" aria-pressed="${S.cat === v}">${l}</button>`).join('')}</div>`;
}

function nextUp() {
  const up = C.events.filter(e => lvOk(e.lv) && evEnd(e) >= today).sort((x, y) => D(x.d) - D(y.d)).slice(0, 4);
  if (!up.length) return '';
  return `<section class="sec rise" style="--i:1;margin-bottom:0"><div class="kicker">Coming up${S.levels.length ? ' for ' + lvLabel(S.levels) : ''}</div><div class="nextup">${up.map(e => { const [k, l] = rel(e); return `<button class="card nu c-${e.c} ${k}" data-act="openev" data-v="${C.events.indexOf(e)}">${l ? `<small>${l}</small>` : ''}<b>${esc(e.t)}</b><span>${range(e)}${e.lv ? ' · ' + lvLabel(e.lv) : ''}</span></button>`; }).join('')}</div></section>`;
}

/* updates from the school and our community */
const GRP = { school: ['School leaders', 'SL'], psg: ['Parents Support Group', 'PSG'], alumni: ['Alumni', 'AL'] };
const isNew = u => u.at && Date.parse(u.at) > seenAt;
const ago = at => { const n = days(new Date(Date.parse(at)), new Date()); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : n < 7 ? `${n} days ago` : range({ d: at.slice(0, 10) }); };
/* Singpass, offered on the open page: never a wall, always a choice */
function spInvite() {
  if (!API || !AUTH.singpass || AUTH.in || store.get('nosp', false)) return '';
  return `<section class="sec"><div class="card spcard"><div><h3>Keep your dates on every device</h3><p>Log in with Singpass and your levels, ticks and saved dates follow you. We do not receive your NRIC, your name or your contact details.</p></div><div class="spbtns"><button class="btn sp" data-act="spin">Log in with Singpass</button><button class="linkbtn" data-act="nosp">Not now</button></div></div></section>`;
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
    out.push({ k: x.kind, date: x.date, title: x.title, note: x.note || '', body: x.body || [], src: safeSrc(x.src), lv: x.lv, pg: okDay(x.pg) ? x.pg : '', until: okDay(x.until) ? x.until : '', li: i, fresh: fresh(okDay(x.from) ? x.from : x.date) }); });
  C.terms.forEach((t, i) => { if (D(t.start) <= today || (i === 0 && cur.kind === 'before')) out.push({ k: 'message', date: t.start, title: `Term ${t.id}: a message from the Principal`, by: 'Mr Harman Johll, Principal', body: t.message, note: '' }); });
  (C.voices || []).forEach(v => { if (v && GRP[v.group] && okDay(v.date) && D(v.date) <= today) out.push({ k: v.group, date: v.date, title: v.title, by: v.by, body: v.body || [], note: '', fresh: fresh(v.date) }); });
  U.filter(u => lvOk(u.levels) && !u.urgent).forEach(u => out.push({ k: u.group, date: u.at.slice(0, 10), title: u.title, by: u.byline || u.by, body: u.body, note: '', fresh: isNew(u), pin: u.pin }));
  return out.sort((a, b) => (b.pin ? 1 : 0) - (a.pin ? 1 : 0) || b.date.localeCompare(a.date));
}
function newFrom(i) {
  const list = posts().filter(p => p.k !== 'message' && (p.until ? D(p.until) >= today : days(D(p.date), today) <= 45)).slice(0, 3); if (!list.length) return '';
  return sec(i, 'New from the school', 'Letters and updates', '', `<div class="latest">${list.map(p => `<a class="card lt v-${p.k} p-${p.k}" href="#letters">${p.fresh ? '<em>New</em>' : ''}<small>${LK[p.k]}${p.lv && p.lv.length ? ' · ' + lvLabel(p.lv) : ''} · ${range({ d: p.date })}</small><b>${esc(p.title)}</b><span>${esc(p.note || p.body[0] || '')}</span></a>`).join('')}</div><p><a class="linkbtn" href="#letters">See all letters and updates</a></p>`);
}
function postCard(p, i) {
  const lead = p.note || p.body[0] || '', rest = p.note ? p.body : p.body.slice(1);
  return `<article class="card post v-${p.k} p-${p.k} rise" style="--i:${Math.min(i, 8) + 2}"><small>${LK[p.k]}${p.lv && p.lv.length ? ' · ' + lvLabel(p.lv) : ''} · ${range({ d: p.date }, 1)} ${D(p.date).getFullYear()}${p.fresh ? ' <em class="newtag">New</em>' : ''}${p.pin ? ' <em class="newtag pin">Pinned</em>' : ''}</small>
    <h3>${S.q ? hl(p.title) : esc(p.title)}</h3>${p.by ? `<p class="by">${esc(p.by)}</p>` : ''}${lead ? `<p>${S.q ? hl(lead) : esc(lead)}</p>` : ''}
    ${rest.length ? `<details class="acc" style="border:0"><summary><span>Read on</span></summary><div class="body">${rest.map(x => `<p>${esc(x)}</p>`).join('')}</div></details>` : ''}
    ${p.src ? `<p style="margin:8px 0 0"><button class="btn solid" data-act="openletter" data-v="${p.li}">Open the ${LK[p.k].toLowerCase()}</button></p>` : ''}
    ${p.pg ? `<p class="hint">Sent on Parents Gateway on ${range({ d: p.pg }, 1)}. Consent and replies stay there.</p>` : ''}</article>`;
}
function pulse(t) {
  if (!API) return '';
  return `<section class="sec"><div class="card pulse" data-pulse="${t.id}">${S.pulsed[C.meta.year + '-' + t.id] ? '<p class="alldone" style="margin:0">Thank you. Your view helps us serve you better.</p>' : `<h3>Was the Term ${t.id} guide useful to you?</h3><div class="pulsebtns"><button class="btn" data-act="pulse" data-v="3">Yes</button><button class="btn" data-act="pulse" data-v="2">Somewhat</button><button class="btn" data-act="pulse" data-v="1">Not yet</button></div><p class="hint">Anonymous. We read every response.</p>`}</div></section>`;
}

/* reinforce at home */
function block(b) {
  if (b.type === 'list') return `<div class="card blk"><h3>${esc(b.title)}</h3>${b.intro ? `<p>${esc(b.intro)}</p>` : ''}<ul>${b.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${b.after ? `<p class="hint">${esc(b.after)}</p>` : ''}</div>`;
  if (b.type === 'text') return `<div class="card blk wide"><h3>${esc(b.title)}</h3>${b.paras.map(p => `<p>${esc(p)}</p>`).join('')}</div>`;
  if (b.type === 'sss') return `<div class="card blk wide"><h3>Spot · Stop · Swap</h3><p>The routine our students use before they respond. Tap through it with your child.</p>
    <div class="sss" data-sss>${[['spot', 'Spot', 'Name the emotion'], ['stop', 'Stop', 'Pause and calm down'], ['swap', 'Swap', b.swap || 'Choose a better response']].map(([i, t, s], n) => `<button data-act="sss" data-v="${n}" class="${n === 0 ? 'on' : ''}">${ICON[i]}<b>${t}</b><span>${esc(s)}</span></button>`).join('')}</div></div>`;
  if (b.type === 'breathing') return `<div class="card blk"><h3>Box breathing</h3><p>Our Mindfulness practice, the M in DREAM. It powers the Stop: four counts in, hold, out, hold.</p>
    <div class="breath" data-breath><div class="box idle p3"><div class="orb"></div><div class="dot"></div></div><div class="phase" aria-live="polite">Ready when you are</div>
    <button class="btn solid" data-act="breath">Breathe with me</button>
    <div class="steps4">${['In', 'Hold', 'Out', 'Hold'].map(x => `<div><b>${x}</b>4 sec</div>`).join('')}</div></div></div>`;
  if (b.type === 'grounding') return `<div class="card blk"><h3>4 · 3 · 2 · 1 grounding</h3><p>This term's strategy: a quiet way to settle and refocus. Tap as you name each one.</p>
    <div class="ground" data-ground>${[[4, 'things you can see'], [3, 'things you can feel'], [2, 'things you can smell'], [1, 'thing you can taste']].map(([n, t]) => `<button data-act="ground" data-n="${n}" data-c="0"><b>${n}</b><span>${t}</span><i>${'<u></u>'.repeat(n)}</i></button>`).join('')}</div><p class="hint" data-ground-msg>Worth practising at home.</p></div>`;
  if (b.type === 'study') {
    const rows = [['Calmness', 3.700, 2.600], ['Focus in class', 3.800, 3.100], ['Coping with exam stress', 3.500, 2.700]];
    return `<details class="card blk study" data-study><summary>Does box breathing help? See the numbers</summary><div class="legend"><span><i></i>Practised box breathing</span><span><i class="g"></i>Did not practise</span></div>
      ${rows.map(([l, a, c]) => `<div class="row"><div class="lab">${l}<span><b>${a.toFixed(1)}</b> vs ${c.toFixed(1)}</span></div><div class="b" style="--w:${a / 5 * 100}%"></div><div class="b g" style="--w:${c / 5 * 100}%"></div></div>`).join('')}
      <p class="hint">Averages on a scale of 1 to 5. Students who practised box breathing rated themselves higher on every measure and reported less anxiety. Local study: Lim Bee Leng (2024), London Metropolitan University.</p></details>`;
  }
  return '';
}
function deck(t) {
  const qs = t.ask; S.qi = S.qi % qs.length;
  return `<div class="deck" style="--h1:${HERO[t.id][0]};--h2:${HERO[t.id][1]}" data-deck="${t.id}"><small>Ask your child this week</small>
    <blockquote>${esc(qs[S.qi])}</blockquote>
    <div class="row"><div class="dots">${qs.map((_, i) => `<i class="${i === S.qi ? 'on' : ''}"></i>`).join('')}</div>${qs.length > 1 ? `<button class="btn" data-act="nextq">Another question</button>` : ''}</div></div>`;
}

/* ---------- views ---------- */
function viewTerm() {
  const t = term(S.term), evs = C.events.filter(e => termOf(e) === t);
  const isNow = cur.kind === 'in' && cur.t === t, todo = !t.actions.every(x => x.know);
  return banner() + mast(t) + levelBar() + `<div class="wrap" style="--acc:${HC[t.focus[0]][0]}">
    ${C.meta.note ? `<p class="card yearnote rise">${esc(C.meta.note)}</p>` : ''}
    ${nextUp()}${spInvite()}
    ${todo ? actions(t, 2) : ''}
    ${newFrom(2)}
    ${sec(3, 'Term ' + t.id, 'Key dates', S.levels.length ? `Showing dates for ${lvLabel(S.levels)}, and for everyone.` : 'Choose your child\'s level above to see only what applies.', catChips(evs) + `<div data-dates>${evList(evs, { fold: isNow })}</div><p><a class="linkbtn" href="#year">See the whole year</a></p>`)}
    ${todo ? '' : actions(t, 4)}
    ${shelf(t)}
    ${message(t, 4)}
  </div>${themeBand(t)}<div class="wrap" style="--acc:${HC[t.focus[0]][0]}">
    ${t.home.length ? sec(4, 'At home', 'Practise together', esc(t.summary), `<div class="home">${t.home.map(block).join('')}</div>`) : ''}
    ${t.ask.length ? `<section class="sec rise" style="--i:5">${deck(t)}</section>` : ''}
    ${pulse(t)}
  </div>`;
}

/* Key dates in a phone's own calendar. With no server, the files in calendar/ are subscribed to as they are. */
const calFile = n => 'webcal://' + location.host + location.pathname.replace(/[^/]*$/, '') + 'calendar/' + (n ? 'sec' + n : 'all') + '.ics';
const calBtns = () => API ? (AUTH.access === 'open' ? `<a class="btn solid" href="${esc(calUrl())}">Subscribe</a>` : '')
  : (S.levels.length ? S.levels : [0]).map(n => `<a class="btn solid" href="${esc(calFile(n))}">Subscribe${n ? ' for Sec ' + n : ''}</a>`).join(' ');
function calCard(i) {
  const b = calBtns();
  return `<div class="card calsub rise" style="--i:${i}"><h3>Put these dates in your phone's calendar</h3><p>${b ? 'Subscribe once. Every key date then sits in your own calendar and updates itself when the school adds or changes a date. Reminders follow your calendar\'s own settings.' : 'Save the dates to your own calendar.'}</p><div>${b} <button class="btn" data-act="calall">${ICON.cal}Download the dates instead</button></div></div>`;
}

function viewYear() {
  const hbl = C.events.filter(e => e.c === 'hbl' && lvOk(e.lv));
  const hd = []; hbl.forEach(e => { for (let d = D(e.d); d <= evEnd(e); d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) hd.push(d); });
  return `<div class="wrap"><div class="pagehead rise"><h1>Calendar</h1><p>Every date we have shared for ${C.meta.year}. Tap a date for details.</p></div></div>
  ${levelBar()}<div class="wrap">${calCard(1)}
    <div class="rise" style="--i:1;margin-top:14px">${catChips(C.events)}</div>
    ${hd.length && (S.cat === 'all' || S.cat === 'hbl') ? `<div class="card hbl rise" style="--i:2"><h3>Home Based Learning days</h3><div class="ds">${hd.map(d => `<span class="${d < today ? 'past' : ''}">${d.getDate()} ${MON[d.getMonth()]}</span>`).join('')}</div></div>` : ''}
    ${C.terms.filter(t => S.cat === 'all' || C.events.some(e => termOf(e) === t && (S.cat === 'saved' ? S.saved.includes(evKey(e)) : e.c === S.cat && lvOk(e.lv)))).map((t, i) => `<div class="rise" style="--i:${i + 3}"><div class="termhead" id="t${t.id}" style="--h1:${HERO[t.id][0]};--h2:${HERO[t.id][1]}"><span class="ltr">${t.focus.map(k => `<span style="color:${HC[k][1]}">${k}</span>`).join('')}</span><div><h2>Term ${t.id}: ${t.focus.map(lw).join(' and ')}</h2><p>${range({ d: t.start, e: t.end })}</p></div><button class="btn" data-act="term" data-v="${t.id}">Open term</button></div>
      ${evList(C.events.filter(e => termOf(e) === t))}</div>`).join('')}
  </div>`;
}

function emblem() {
  const e = C.meta.emblem, src = e && safeSrc(e.image); if (!src) return '';
  const i = (C.library || []).findIndex(x => x.src === e.animation);
  return `<figure class="emblem"><img src="${esc(src)}" alt="${esc(e.alt || '')}" loading="lazy">${i >= 0 ? `<figcaption><button class="btn solid" data-act="openlib" data-v="${i}">See it move</button></figcaption>` : ''}</figure>`;
}
function viewHeart() {
  const h = letter(S.heart), t = term(h.term);
  return `<section class="hpage"><div class="wrap"><h1 class="rise">${esc(C.meta.theme[0])}<i>${esc(C.meta.theme[1] || '')}</i></h1><p class="rise" style="--i:1">Our theme for ${C.meta.year}, carried by five words across four terms. Each asks our Beattyians a question; each is worth asking at home.</p>
    <div class="letters rise" style="--i:2" role="tablist">${C.heart.map(x => `<button role="tab" data-act="heart" data-v="${x.k}" aria-selected="${x.k === h.k}" style="--lc:${HC[x.k][1]};--ld:${HC[x.k][0]}"><b>${x.k}</b><span>${esc(x.word || 'To come')}</span></button>`).join('')}</div></div></section>
  <div class="wrap hpanel" style="--acc:${HC[h.k][0]}">
    <section class="sec rise" style="--i:3"><div class="kicker">Term ${h.term} · ${esc(t.label)}</div><h2 style="font-size:1.9rem">${esc(h.word || h.k + ' of ' + FRAME)}</h2><p class="hq2">${esc(h.q)}</p><p>${esc(h.lede)}</p>
      ${h.threads.length ? `<div class="threads">${h.threads.map(th => `<div class="card thread"><small>${esc(th.name.toUpperCase().split('').join(' '))}</small><h3>${esc(th.head)}</h3>${th.lines.map(l => `<p>${esc(l)}</p>`).join('')}${th.close ? `<p class="close">${esc(th.close)}</p>` : ''}</div>`).join('')}</div>` : ''}
    </section>
    ${t.ask.length ? `<section class="sec rise" style="--i:4" >${deck(t)}</section>` : ''}
    ${(C.meta.symbols || []).length ? sec(5, 'Our emblem for ' + C.meta.year, 'What the symbols say', '', `${emblem()}<div class="threads">${C.meta.symbols.map(s => `<div class="card thread"><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div>`) : ''}
    ${sec(5, 'The whole arc', 'Five questions for the year', '', `<div class="arc">${C.heart.map(x => `<button data-act="heart" data-v="${x.k}" style="--lc:${HC[x.k][0]}"><b>${x.k}</b><i>${esc(x.q)}<span>${esc(x.word || 'To come')} · Term ${x.term}</span></i></button>`).join('')}</div>`)}
    ${sec(6, 'Our values, every year', 'DREAM', `${esc(FRAME)} is our theme for ${C.meta.year}. DREAM is the five values our Beattyians practise every year.`, `<div class="dream">${C.dream.map(d => `<span><b>${d[0]}</b>${d.slice(1)}</span>`).join('')}</div>`)}
    ${sec(7, 'Practise together', 'Three ways to pause', 'The same routines our students learn in school. A few minutes at home goes a long way.', `<div class="home">${[{ type: 'sss' }, { type: 'breathing' }, { type: 'grounding' }].map(block).join('')}</div>`)}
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
const taskMedia = k => k.video && safeSrc(k.video) ? `<video class="howvid" src="${esc(safeSrc(k.video))}" poster="${esc(safeSrc(k.video).replace(/\.mp4$/i, '.jpg'))}" controls playsinline preload="none"></video>${(k.steps || []).length ? `<ol class="howsteps">${k.steps.map(l => `<li>${esc(stepSay(l))}</li>`).join('')}</ol>` : ''}`
  : (k.steps || []).length && window.WG ? WG.html('howto', k.id) : '';
const taskHtml = (k, open) => `<details class="acc" ${open ? 'open' : ''}><summary><span>${hl(k.q)}<small>${esc(k.where)}</small></span></summary><div class="body"><p>${hl(k.a)}</p>${taskMedia(k)}${k.tel ? `<a class="btn solid" href="tel:${k.tel}">${ICON.phone}Call ${esc(C.meta.school.tel)}</a>` : ''}</div></details>`;
const topicHtml = (k, open) => `<details class="acc" ${open ? 'open' : ''}><summary><span>${hl(k.t)}</span></summary><div class="body">${k.b.map(p => `<p>${hl(p)}</p>`).join('')}${k.links ? C.meta.school.socials.map(s => `<a class="btn" href="${esc(/^https?:\/\//.test(s.url) ? s.url : '#')}" target="_blank" rel="noopener">${s.name}</a>`).join('') : ''}</div></details>`;
const glossHtml = list => `<dl class="gloss">${list.map(g => `<div><dt>${hl(g.t)}</dt><dd>${hl(g.m)}</dd></div>`).join('')}</dl>`;
function findBody() {
  TOK = norm(S.q).split(/\s+/).filter(x => x.length > 1);
  if (!TOK.length) return `${sec(1, 'Most asked', 'I need to…', 'Each answer tells you where to go and what happens next.', C.tasks.slice(0, 5).map(k => taskHtml(k)).join('') + '<p><a class="linkbtn" href="#howto">See every answer and guide under How to</a></p>')}`;
  const tasks = C.tasks.filter(k => hit(k.q, k.a, k.keys, k.where)), topics = C.topics.filter(k => hit(k.t, k.b.join(' '), k.k, k.g));
  const evs = C.events.filter(e => hit(e.t, e.n || '', CATS[e.c], range(e, 1), lvLabel(e.lv))).sort((a, b) => D(a.d) - D(b.d));
  const ps = posts().filter(p => hit(p.title, p.note, p.body.join(' '), LK[p.k], p.by || ''));
  const acts = C.terms.filter(t => hit(t.actions.map(a => a.title + ' ' + a.body).join(' ')));
  const libs = LIB().filter(x => hit(x.title, x.note || '', x.label || KIND[x.kind] || ''));
  const gds = GUIDES().filter(g => hit(g.title, g.note || '', (g.body || []).join(' '), g.keys || ''));
  const words = (C.glossary || []).filter(g => hit(g.t, g.m, g.k || ''));
  const n = tasks.length + topics.length + evs.length + ps.length + acts.length + libs.length + gds.length + words.length;
  if (!n) return `<p class="empty" style="margin-top:18px">Nothing found for "${esc(S.q)}". Try a shorter word, or call the General Office on ${esc(C.meta.school.tel)}.</p>`;
  return `<p class="count">${n} ${n === 1 ? 'result' : 'results'}</p>
    ${words.length ? `<div class="group">Words we use</div>` + glossHtml(words) : ''}
    ${tasks.length ? `<div class="group">Quick answers</div>` + tasks.map((k, i) => taskHtml(k, n < 4 || (i === 0 && !topics.length))).join('') : ''}
    ${libs.length + gds.length ? `<div class="group">Guides and things to watch</div><div class="lib">` + gds.map(guideCard).join('') + libs.map(libCard).join('') + '</div>' : ''}
    ${topics.length ? `<div class="group">Routines and rules</div>` + topics.map(k => topicHtml(k, n < 4)).join('') : ''}
    ${evs.length ? `<div class="group">Dates</div>` + evs.map(e => evRow(e)).join('') : ''}
    ${ps.length ? `<div class="group">Letters and updates</div>` + ps.map(postCard).join('') : ''}
    ${acts.length ? `<div class="group">What you need to do</div>` + acts.map(t => `<details class="acc"><summary><span>Term ${t.id}<small>For your action</small></span></summary><div class="body">${t.actions.map(a => a.title + '. ' + a.body).filter(p => hit(p)).map(p => `<p>${hl(p)}</p>`).join('')}<button class="btn" data-act="term" data-v="${t.id}">Open Term ${t.id}</button></div></details>`).join('') : ''}`;
}
function viewFind() {
  const sug = ['absence', 'Parents Gateway', 'phone', 'teacher', 'home based learning', 'uniform', 'device', 'calendar'];
  return `<div class="wrap"><div class="pagehead rise"><h1>Search</h1>
    <div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><input id="q" type="search" inputmode="search" autocomplete="off" placeholder="Try &quot;absence&quot; or &quot;uniform&quot;" aria-label="Search this space" value="${esc(S.q)}"></div>
    <div class="chips">${sug.map(s => `<button class="chip" data-act="sug" data-v="${s}">${s}</button>`).join('')}</div></div>
    <div data-find>${findBody()}</div></div>`;
}

/* Letters and updates: what the school has sent, kept by term. Parents Gateway sends; this keeps. */
function viewLetters() {
  const all = posts(), kinds = Object.keys(LK).filter(k => all.some(p => p.k === k));
  if (S.vg !== 'all' && !kinds.includes(S.vg)) S.vg = 'all';
  const list = all.filter(p => S.vg === 'all' || p.k === S.vg);
  store.set('lseen', nowIso); if (U.length) { seenAt = Date.now(); store.set('seen', seenAt); } const tb = $('.tabs [data-tab=letters]'); if (tb) tb.classList.remove('dot');
  const byTerm = C.terms.slice().reverse().map(t => [t, list.filter(p => termOf({ d: p.date }) === t)]).filter(([, l]) => l.length);
  return `<div class="wrap"><div class="pagehead rise"><h1>Letters and updates</h1><p>What the school has sent this year, kept by term so that you need not scroll back. Each letter reaches you on Parents Gateway first; consent and replies stay there.</p></div>
    ${kinds.length > 1 ? `<div class="chips rise" style="--i:1">${[['all', 'Everything'], ...kinds.map(k => [k, LKS[k]])].map(([v, l]) => `<button class="chip" data-act="vg" data-v="${v}" aria-pressed="${S.vg === v}">${l}</button>`).join('')}</div>` : ''}
    ${byTerm.length ? byTerm.map(([t, l]) => `<div class="sec"><div class="group">Term ${t.id} · ${esc(t.label)}</div>${l.map(postCard).join('')}</div>`).join('') : `<p class="empty" style="margin-top:18px">Letters and newsletters for ${C.meta.year} will be kept here as they go out on Parents Gateway.</p>`}
  </div>`;
}

/* ---------- the library: every format in one place, sorted by what a parent wants to do with it ---------- */
const KIND = { video: 'Video', image: 'Infographic', html: 'Interactive', pdf: 'Document', link: 'Link', app: 'App', guide: 'Guide' };
const FOR = { child: 'With my child', school: 'With the school', know: 'Good to know' };
const KICON = { video: '<svg viewBox="0 0 24 24"><rect x="3.500" y="5.500" width="17" height="13" rx="2.500"/><path d="m10.500 9.500 4 2.500-4 2.500z"/></svg>', image: '<svg viewBox="0 0 24 24"><rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><path d="m4.500 16 4.500-4.500 3.500 3.500 2.500-2.500 4.500 4.500"/><circle cx="9" cy="9" r="1.500"/></svg>', html: '<svg viewBox="0 0 24 24"><path d="M12 3.500 14.500 9l5.500 1-4 4 1 6-5-3-5 3 1-6-4-4 5.500-1z"/></svg>', pdf: '<svg viewBox="0 0 24 24"><path d="M6.500 3.500h8l4 4v13h-12zM14 3.500v4.500h4.500M9 13h6M9 16.500h6"/></svg>', link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.500 0l3-3a4 4 0 0 0-5.500-5.500l-1 1M14 10a4 4 0 0 0-5.500 0l-3 3A4 4 0 0 0 11 18.500l1-1"/></svg>', app: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.500"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.500"/><path d="M16.750 13.500v6.500M13.500 16.750h6.500"/></svg>', guide: '<svg viewBox="0 0 24 24"><path d="M12 6.500C10 5 7 4.500 4 5v13c3-.500 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.500-6 0-8 1.500zM12 6.500v13"/></svg>' };
/* A source is either a file of our own (a path with no scheme) or an https address. Nothing else is ever opened. */
const safeSrc = u => typeof u === 'string' && (/^https:\/\//.test(u) || /^(?![a-z][a-z0-9+.-]*:)(?!\/\/)[^<>"\s]+$/i.test(u)) ? u : '';
const LIB = () => (C.library || []).filter(x => x && safeSrc(x.src) && KIND[x.kind] && x.kind !== 'guide' && lvOk(x.lv) && inWin(x));
const GUIDES = () => (C.guides || []).filter(g => g && /^[a-z0-9]+$/.test(g.id || '') && g.title && lvOk(g.lv) && inWin(g));
const srcKind = u => /\.pdf(\?|$)/i.test(u) ? 'pdf' : /\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(u) ? 'image' : embed(u) || /\.(mp4|webm)(\?|$)/i.test(u) ? 'video' : /^https:/.test(u) ? 'link' : /\.html?(\?|$)/i.test(u) ? 'html' : 'pdf';
const embed = u => { let m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/); if (m) return 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0'; m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/); return m ? 'https://player.vimeo.com/video/' + m[1] : ''; };
function libCard(x) {
  const i = C.library.indexOf(x);
  return `<button class="card libcard k-${x.kind}" data-act="openlib" data-v="${i}">${x.kind === 'image' ? `<span class="thumb"><img src="${esc(safeSrc(x.src))}" alt="" loading="lazy"></span>` : `<span class="thumb ico">${KICON[x.kind]}</span>`}<span class="what"><small>${esc(x.label || KIND[x.kind])}${x.lv && x.lv.length ? ' · ' + lvLabel(x.lv) : ''}${fresh(x.added) ? ' <em class="newtag">New</em>' : ''}</small><b>${esc(x.title)}</b>${x.note ? `<i>${esc(x.note)}</i>` : ''}</span></button>`;
}
function shelf(t) {
  const list = LIB().filter(x => +x.term === t.id), gs = GUIDES().filter(g => +g.term === t.id); if (!list.length && !gs.length) return '';
  return sec(4, 'Useful this term', 'Guides and things to watch', '', `<div class="lib">${gs.map(guideCard).join('')}${list.map(libCard).join('')}</div><p><a class="linkbtn" href="#howto">See everything under How to</a></p>`);
}
/* How to: the answers, the guides, the routines and the words, in one place. */
function viewHowto() {
  const gs = GUIDES(), lib = LIB(), groups = [...new Set(C.topics.map(t => t.g))], gl = C.glossary || [];
  const tabs = [['all', 'Everything'], ['answers', 'I need to…'], ...(gs.length ? [['guides', 'Guides']] : []), ['rules', 'Routines and rules'], ['media', 'Watch and explore'], ...(gl.length ? [['words', 'Words we use']] : [])];
  if (!tabs.some(([v]) => v === S.lf)) S.lf = 'all';
  const on = k => S.lf === 'all' || S.lf === k;
  TOK = [];
  return `<div class="wrap"><div class="pagehead rise"><h1>How to</h1><p>How things work at Beatty, in plain terms: what to do, where to go and whom to ask.</p>
      <a class="search fake" href="#find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/></svg><span>Search this space</span></a></div>
    <div class="chips rise" style="--i:1">${tabs.map(([v, l]) => `<button class="chip" data-act="lf" data-v="${v}" aria-pressed="${S.lf === v}">${l}</button>`).join('')}</div>
    ${on('answers') ? sec(1, 'Quick answers', 'I need to…', 'Each answer tells you where to go and what happens next.', C.tasks.map(k => taskHtml(k)).join('')) : ''}
    ${on('guides') && gs.length ? sec(2, 'Guides', 'How it works', 'Each guide takes one topic and walks you through it.', `<div class="lib">${gs.map(guideCard).join('')}</div>`) : ''}
    ${on('rules') ? sec(3, 'Routines and rules', 'The handbook, in brief', 'By topic. The Student Handbook on the school website has the full detail.', groups.map(g => `<div class="group">${esc(g)}</div>` + C.topics.filter(t => t.g === g).map(k => topicHtml(k)).join('')).join('')) : ''}
    ${on('media') ? sec(4, 'Watch and explore', 'From the school', '', `<div class="lib"><a class="card libcard k-guide" href="#heart"><span class="thumb ico">${KICON.html}</span><span class="what"><small>Our theme for ${C.meta.year}</small><b>${esc(C.meta.theme.filter(Boolean).join(', ') || FRAME)}</b><i>What ${esc(FRAME)} stands for, with a question to ask at home each term.</i></span></a>${lib.map(libCard).join('')}</div>`) : ''}
    ${on('words') && gl.length ? sec(5, 'Words we use', 'A short glossary', 'School life comes with its own short forms. Here is what each one means.', glossHtml(gl)) : ''}
    <p class="fine" style="margin-top:18px">Forms, consent and anything that needs your reply stay in Parents Gateway.</p></div>`;
}
function openLib(x) {
  const src = x && safeSrc(x.src); if (!src) return;
  const out = () => void window.open(src, '_blank', 'noopener');
  if (x.kind === 'app' && /^https:/.test(src)) return out();
  if (x.kind === 'link' || (x.kind === 'pdf' && /iP(hone|ad)|Android/.test(navigator.userAgent))) return out();
  const em = x.kind === 'video' ? embed(src) : '';
  const body = x.kind === 'video' ? (em ? `<iframe src="${esc(em)}" title="${esc(x.title)}" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>` : (/^https:/.test(src) && !/\.(mp4|webm)(\?|$)/i.test(src) ? '' : `<video src="${esc(src)}" controls playsinline preload="metadata"></video>`))
    : x.kind === 'image' ? `<div class="pic"><img src="${esc(src)}" alt="${esc(x.title)}"></div>`
    : x.kind === 'html' ? `<iframe src="${esc(src)}" title="${esc(x.title)}" sandbox="allow-scripts allow-popups"></iframe>`
    : x.kind === 'app' ? `<iframe src="${esc(src)}" title="${esc(x.title)}" allow="clipboard-write; web-share"></iframe>`
    : `<iframe src="${esc(src)}" title="${esc(x.title)}"></iframe>`;
  if (!body) return out();
  const v = $('#viewer'); v.className = 'k-' + x.kind;
  v.innerHTML = `<div class="vbar"><b>${esc(x.title)}</b><a class="linkbtn" href="${esc(src)}" target="_blank" rel="noopener">Open on its own</a><button class="x" data-act="closelib" aria-label="Close">×</button></div><div class="vbody">${body}</div>${x.note && x.kind !== 'app' ? `<p class="vnote">${esc(x.note)}</p>` : ''}`;
  v.showModal();
}

/* ---------- guides: evergreen pages, written as plain lines, drawn for a phone ----------
   A guide's body is a list of lines:  # Heading   |   1. Step | detail   |   Name | G1 G2 G3 | note
   * point   |   > a note that stands out   |   ~ First > Then > Last   |   [Label](address)   |   anything else is a paragraph. */
function guideCard(g) {
  return `<a class="card libcard k-guide" href="#guide/${g.id}"><span class="thumb ico">${KICON.guide}</span><span class="what"><small>${g.walk ? 'Step by step' : 'Guide'}${g.lv && g.lv.length ? ' · ' + lvLabel(g.lv) : ''}</small><b>${esc(g.title)}</b>${g.note ? `<i>${esc(g.note)}</i>` : ''}</span></a>`;
}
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
    if (/^=\s/.test(l)) out += `<div class="gstats" data-study>${take(/^=\s/).map((x, n) => { const [v, lab, ring] = x.slice(2).split(' | '); return `<div class="gstat" style="--i:${n}">${ring ? `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="17" pathLength="100" style="--p:${+ring || 0}"/></svg>` : ''}<b data-count="${esc(v)}">${esc(v)}</b><span>${esc(lab || '')}</span></div>`; }).join('')}</div>`;
    else if (/^\{[a-z]+(:[a-z0-9]+)?\}$/.test(l)) { i++; const [n, k] = l.slice(1, -1).split(':'); out += window.WG ? WG.html(n, k) : ''; }
    else if (/^\d+\.\s/.test(l)) out += `<ol class="gsteps" data-study>${take(/^\d+\.\s/).map((x, n) => { const [a, b] = x.replace(/^\d+\.\s*/, '').split(' | '); return `<li style="--i:${n}"><b>${esc(a)}</b>${b ? `<span>${esc(b)}</span>` : ''}</li>`; }).join('')}</ol>`;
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
function viewGuide() {
  const g = GUIDES().find(x => x.id === S.guide);
  if (!g) return `<div class="wrap"><div class="pagehead"><h1>Guide not found</h1><p><a class="linkbtn" href="#howto">Go to How to</a></p></div></div>`;
  const parts = guideParts(g), intro = parts[0] && !parts[0].h ? parts.shift() : null;
  const levels = (g.body || []).some(l => LVL.test((String(l).split(' | ')[1] || '').trim()));
  const head = `<div class="pagehead rise"><a class="linkbtn back" href="#howto">How to</a><h1>${esc(g.title)}</h1>${g.lv && g.lv.length ? `<p class="for">For parents of ${lvLabel(g.lv)}</p>` : ''}${g.art && window.WG ? WG.art(g.art) : ''}</div>`;
  if (g.walk) {
    const n = parts.length, k = Math.max(0, Math.min(n - 1, S.gi)), p = parts[k];
    return `<div class="wrap guide walk">${head}${intro && k === 0 ? `<div class="gintro rise" style="--i:1">${guideLines(intro.lines)}</div>` : ''}
      <div class="gbar" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${k + 1}" aria-label="Step ${k + 1} of ${n}">${parts.map((_, j) => `<button data-act="gi" data-v="${j}" class="${j < k ? 'past' : j === k ? 'now' : ''}" aria-label="Go to step ${j + 1}"></button>`).join('')}</div>
      <section class="card gsec gstage in" aria-live="polite"><div class="gnum"><b>${k + 1}</b><span>of ${n}</span></div><h2>${gico(p)}${esc(p.h)}</h2>${guideLines(p.lines)}</section>
      <div class="gnav">${k ? `<button class="btn" data-act="gi" data-v="${k - 1}">Back</button>` : '<span></span>'}${k < n - 1 ? `<button class="btn solid" data-act="gi" data-v="${k + 1}">Next: ${esc(parts[k + 1].h)}</button>` : `<a class="btn solid" href="#term">Done. Take me home</a>`}</div></div>`;
  }
  return `<div class="wrap guide">${head}${intro ? `<div class="gintro rise" style="--i:1">${guideLines(intro.lines)}</div>` : ''}
    ${levels ? `<div class="glv rise" style="--i:2"><span>Show what is offered at</span><div class="chips">${[['', 'All levels'], ['G1', 'G1'], ['G2', 'G2'], ['G3', 'G3']].map(([v, l]) => `<button class="chip" data-act="gl" data-v="${v}" aria-pressed="${S.gl === v}">${l}</button>`).join('')}</div></div>` : ''}
    ${parts.length > 2 ? `<nav class="gtoc rise" style="--i:2" aria-label="In this guide">${parts.map((p, j) => `<button data-act="gjump" data-v="${j}">${esc(p.h)}</button>`).join('')}</nav>` : ''}
    ${parts.map((p, j) => `<section class="card gsec" id="g${j}" data-study><h2>${gico(p)}${esc(p.h)}</h2>${guideLines(p.lines)}</section>`).join('')}
    <p class="fine" style="margin-top:18px">This guide is for understanding. Anything that needs your reply, and anything about your own child, reaches you through Parents Gateway or your child's teachers.</p></div>`;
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
const snapshot = () => ({ levels: S.levels, done: S.done, saved: S.saved, hidden: S.hidden, pulsed: S.pulsed, anon: S.anon, big: document.documentElement.classList.contains('big') });
let pushT;
function persist() {
  const st = snapshot(); for (const k of ['levels', 'done', 'saved', 'hidden', 'pulsed', 'anon', 'big']) store.set(k, st[k]);
  store.set('t', Date.now());
  if (API && AUTH.in) { clearTimeout(pushT); pushT = setTimeout(() => api('parent.save', { state: { ...st, t: Date.now() } }).catch(() => {}), 900); }
  else if (API && S.code) { clearTimeout(pushT); pushT = setTimeout(() => api('sync.save', { code: S.code, state: { ...st, t: Date.now() } }).catch(() => {}), 900); }
}
function adopt(st) {
  if (!st) return; S.levels = shape.levels(st.levels); S.done = shape.set(st.done); S.saved = shape.list(st.saved); S.hidden = shape.list(st.hidden); S.pulsed = shape.set(st.pulsed); if (typeof st.anon === 'string' && st.anon) S.anon = st.anon;
  document.documentElement.classList.toggle('big', !!st.big);
  for (const k of ['levels', 'done', 'saved', 'hidden', 'pulsed', 'anon']) store.set(k, S[k]); store.set('big', !!st.big); store.set('t', st.t || Date.now());
}
function sheet() {
  const n = Object.keys(S.done).length;
  $('#me .sheet').innerHTML = `<button class="x" data-act="closeme" aria-label="Close">×</button><h2>My settings</h2><p class="sub">${AUTH.in ? 'Your choices follow you to any device you sign in on.' : 'What this device remembers for you. No name, no contact details.'}</p>
    <div class="row"><b>My child is in</b><div class="levels" style="margin:6px 0 0;padding:0">${[1, 2, 3, 4, 5].map(v => `<button class="chip" data-act="level" data-v="${v}" aria-pressed="${S.levels.includes(v)}">Sec ${v}</button>`).join('')}</div></div>
    <div class="row"><b>Text size</b><div><button class="chip" data-act="textsize" aria-pressed="${document.documentElement.classList.contains('big')}">Larger text</button></div></div>
    <div class="row"><b>Kept so far</b><p>${S.saved.length} saved ${S.saved.length === 1 ? 'date' : 'dates'} · ${n} ${n === 1 ? 'tick' : 'ticks'}</p></div>
    ${canPush() ? `<div class="row"><b>Notifications</b><p>${store.get('push', false) ? 'This device is told when the school posts something new here.' : 'Be told on this device when the school posts something new here. On an iPhone, add this space to your Home Screen first.'} Announcements that need your reply still come through Parents Gateway.</p><div><button class="btn ${store.get('push', false) ? '' : 'solid'}" data-act="push">${store.get('push', false) ? 'Stop notifications' : 'Notify me on this device'}</button></div></div>` : ''}
    ${calBtns() ? `<div class="row"><b>Key dates in my phone's calendar</b><p>Subscribe once and every key date${S.levels.length ? ' for ' + lvLabel(S.levels) : ''} appears in your own calendar, and stays up to date.</p><div>${calBtns()}</div></div>` : ''}
    ${API && AUTH.singpass ? `<div class="row"><b>Singpass</b>${AUTH.in
      ? `<p>You are signed in. We hold your saved choices against a scrambled reference from Singpass. We do not receive your NRIC, your name or your contact details.</p><div><button class="btn" data-act="spout">Sign out</button> <button class="linkbtn" data-act="spforget">Delete what the school's server holds for me</button></div>`
      : `<p>Sign in to keep your levels, ticks and saved dates on every device you use. We do not receive your NRIC, your name or your contact details.</p><div><button class="btn sp" data-act="spin">Log in with Singpass</button></div>`}</div>` : ''}
    ${API && !AUTH.singpass ? `<div class="row"><b>Use this on another phone</b>${S.code
      ? `<p>Your code. Enter it on the other device, under My space.</p><output class="code">${esc(S.code)}</output><div><button class="btn" data-act="copycode">Copy code</button> <button class="linkbtn" data-act="unlink">Stop sharing from this device</button></div>`
      : `<p>Create a code to carry your levels, ticks and saved dates to another phone, or to share them with your spouse. The code holds only those choices.</p><div><button class="btn solid" data-act="newcode">Create my code</button></div>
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
  main.classList.toggle('noanim', !anim);
  main.innerHTML = VIEWS[S.view]();
  $$('.tabs a').forEach(a => a.dataset.tab === (TABOF[S.view] || S.view) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const t = term(S.term), k = S.view === 'heart' ? S.heart : t.focus[0];
  document.documentElement.style.setProperty('--acc', HC[k][0]);
  waves(); watch(); if (window.WG) WG.mount();
  if (!anim) scrollTo(0, y);
}
function watch() {
  const els = $$('[data-study]'); if (!els.length) return;
  if (!('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  // On a guide, a diagram plays when it is reached and plays again when it is come back to. Elsewhere, once.
  if (watch.io) watch.io.disconnect();
  const io = watch.io = new IntersectionObserver(es => es.forEach(e => { const again = e.target.closest('.guide');
    if (e.isIntersecting) { e.target.classList.add('in'); if (!again) io.unobserve(e.target); } else if (again && !e.rootBounds) return; else if (again) e.target.classList.remove('in'); }), { rootMargin: '-10% 0px -14% 0px', threshold: .15 });
  requestAnimationFrame(() => requestAnimationFrame(() => els.forEach(e => io.observe(e))));
}
function route() {
  let [h, id] = location.hash.slice(1).split('/'); h = ALIAS[h] || h;
  S.view = VIEWS[h] ? h : 'term'; if (h === 'guide' && S.guide !== id) { S.guide = id; S.gi = 0; S.gl = ''; }
  render(); scrollTo(0, 0);
}
function toast(msg) { const t = $('.toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- calendar file ---------- */
function ics(list, name) {
  const f = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`, x = s => String(s || '').replace(/([,;\\])/g, '\\$1');
  const one = ev => { const a = D(ev.d), b = evEnd(ev); let when;
    if (ev.tm) { const end = ev.te || `${pad(Math.min(23, +ev.tm.slice(0, 2) + 1))}:${ev.tm.slice(3)}`; when = `DTSTART;TZID=Asia/Singapore:${f(a)}T${ev.tm.replace(':', '')}00\r\nDTEND;TZID=Asia/Singapore:${f(b)}T${end.replace(':', '')}00`; }
    else { const n = new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1); when = `DTSTART;VALUE=DATE:${f(a)}\r\nDTEND;VALUE=DATE:${f(n)}`; }
    return ['BEGIN:VEVENT', `UID:${ev.d}${ev.t.replace(/\W/g, '')}@beatty`, `DTSTAMP:${f(new Date())}T000000Z`, when, `SUMMARY:${x('Beatty: ' + ev.t)}`, `DESCRIPTION:${x((ev.lv ? lvLabel(ev.lv) + '. ' : '') + (ev.n || ''))}`, `LOCATION:${x(C.meta.school.name)}`, 'END:VEVENT'].join('\r\n'); };
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:Beatty Parents Space', ...list.map(one), 'END:VCALENDAR'].join('\r\n');
  const a2 = document.createElement('a'); a2.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a2.download = name.replace(/[^\w]+/g, ' ').trim() + '.ics'; a2.click();
  setTimeout(() => URL.revokeObjectURL(a2.href), 2000); toast('Saved. Open the file to add it to your calendar.');
}

/* ---------- actions ---------- */
const ACT = {
  level(v) { v = +v; if (!v) S.levels = []; else S.levels = S.levels.includes(v) ? S.levels.filter(x => x !== v) : [...S.levels, v].sort(); persist(); if (store.get('push', false) && canPush()) pushOn().catch(() => {}); S.cat = 'all'; render(false); if ($('#me').open) sheet(); toast(S.levels.length ? 'Showing ' + lvLabel(S.levels) : 'Showing all levels'); },
  term(v) { S.term = +v; S.cat = 'all'; S.showPast = false; S.qi = 0; if (S.view !== 'term') { location.hash = 'term'; return; } render(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); },
  cat(v) { S.cat = v; render(false); },
  showpast() { S.showPast = true; render(false); },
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
  openev(v) { const ev = C.events[+v], t = termOf(ev); S.term = t.id; S.cat = 'all'; S.showPast = true; render(false); const row = $(`[data-ev="${v}"]`); if (row) { row.open = true; row.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); } },
  textsize() { const b = document.documentElement.classList.toggle('big'); persist(); toast(b ? 'Larger text' : 'Standard text'); if ($('#me').open) sheet(); },
  save(v) { const k = evKey(C.events[+v]); S.saved = S.saved.includes(k) ? S.saved.filter(x => x !== k) : [...S.saved, k]; persist(); if (S.cat === 'saved' && !S.saved.length) S.cat = 'all'; render(false); const row = $(`[data-ev="${v}"]`); if (row) row.open = true; toast(S.saved.includes(k) ? 'Saved to my dates' : 'Removed from my dates'); },
  hide(v) { S.hidden.push(v); persist(); render(false); },
  me() { sheet(); $('#me').showModal(); },
  lf(v) { S.lf = v; render(false); },
  openlib(v) { openLib(C.library[+v]); },
  closelib() { $('#viewer').close(); },
  gl(v) { S.gl = v; render(false); },
  gi(v) { S.gi = +v; render(); const b = $('.gbar'); if (b) scrollTo({ top: Math.max(0, b.getBoundingClientRect().top + scrollY - 90), behavior: reduce ? 'auto' : 'smooth' }); },
  gjump(v) { const e = $('#g' + v); if (e) e.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); },
  async push(v, el) { el.disabled = true; try { if (store.get('push', false)) { await pushOff(); toast('Notifications stopped'); } else { await pushOn(); toast('You will be told when there is something new'); } } catch (e) { toast(e.message); } sheet(); },
  year(v) { try { v ? sessionStorage.setItem('bps.y', v) : sessionStorage.removeItem('bps.y'); sessionStorage.removeItem('bps.on'); } catch {} location.href = location.pathname; },
  async spin(v, el) { el.disabled = true; el.textContent = 'Opening Singpass…'; try { location.href = (await api('sp.begin', { as: 'parent' })).url; } catch (e) { el.disabled = false; el.textContent = 'Log in with Singpass'; toast(e.message); } },
  nosp() { store.set('nosp', true); render(false); },
  async spout() { try { await api('parent.out', {}); } catch {} await dropCache(); location.reload(); },
  async spforget() { if (!confirm('Delete your saved choices from the school\'s server and sign out? What this device remembers stays until you clear it.')) return; try { await api('parent.forget', {}); } catch (e) { return toast(e.message); } await dropCache(); location.reload(); },
  closeme() { $('#me').close(); },
  async newcode() { try { const r = await api('sync.new', { state: { ...snapshot(), t: Date.now() } }); S.code = r.code; store.set('code', S.code); sheet(); } catch (e) { toast(e.message); } },
  copycode() { navigator.clipboard?.writeText(S.code).then(() => toast('Code copied'), () => toast('Please copy it by hand')); },
  unlink() { S.code = ''; store.set('code', ''); sheet(); toast('This device no longer shares its choices'); },
  forget() { ['levels', 'done', 'saved', 'hidden', 'pulsed', 'code', 'big', 't', 'seen', 'owner', 'nosp', 'visit', 'lseen'].forEach(k => { try { localStorage.removeItem('bps.' + k); } catch {} }); S.code = ''; adopt({}); $('#me').close(); render(false); toast('Cleared'); },
  pulse(v, el) {
    const box = el.closest('[data-pulse]'), term = +box.dataset.pulse;
    if (v === 'send' || v === 'skip') { api('pulse', { y: C.meta.year, term, score: +box.dataset.score, note: v === 'send' ? $('textarea', box).value : '' }).catch(() => {}); S.pulsed[C.meta.year + '-' + term] = 1; persist(); box.innerHTML = '<p class="alldone" style="margin:0">Thank you. Your view helps us serve you better.</p>'; return; }
    box.dataset.score = v; box.innerHTML = `<h3>${v === '3' ? 'Glad it helped. Anything we should add?' : 'What would make it more useful?'}</h3><textarea maxlength="280" rows="3" aria-label="Your suggestion, optional" placeholder="Optional, up to 280 characters. Please do not include names."></textarea><div class="pulsebtns"><button class="btn solid" data-act="pulse" data-v="send">Send</button><button class="btn" data-act="pulse" data-v="skip">Skip</button></div>`;
  },
  sss(v, el) { const bs = $$('button', el.parentNode), n = (+v + 1) % 3; bs.forEach((b, i) => b.classList.toggle('on', i === n)); },
  nextq(v, el) { const d = el.closest('.deck'), t = term(+d.dataset.deck); S.qi = (S.qi + 1) % t.ask.length; const q = $('blockquote', d); q.textContent = t.ask[S.qi]; q.classList.remove('flip'); void q.offsetWidth; q.classList.add('flip'); $$('.dots i', d).forEach((x, i) => x.classList.toggle('on', i === S.qi)); },
  ground(v, el) {
    const n = +el.dataset.n; let c = +el.dataset.c; if (c >= n) return; c++; el.dataset.c = c;
    $$('u', el).forEach((u, i) => u.classList.toggle('f', i < c)); el.classList.toggle('fin', c >= n);
    const box = el.closest('[data-ground]'), fin = $$('button', box).every(b => +b.dataset.c >= +b.dataset.n);
    if (fin) { $('[data-ground-msg]', box.parentNode).textContent = 'Settled. Notice how you feel now.'; setTimeout(() => { $$('button', box).forEach(b => { b.dataset.c = 0; b.classList.remove('fin'); $$('u', b).forEach(u => u.classList.remove('f')); }); }, 4000); }
  },
  breath(v, el) {
    const w = el.closest('[data-breath]'), box = $('.box', w), ph = $('.phase', w), orb = $('.orb', w), st = $$('.steps4 div', w);
    if (w._t) { clearInterval(w._t); w._t = 0; box.className = 'box idle p3'; ph.textContent = 'Well done. Ready when you are'; orb.textContent = ''; st.forEach(s => s.classList.remove('on')); el.textContent = 'Breathe with me'; return; }
    const names = ['Breathe in', 'Hold', 'Breathe out', 'Hold']; let s = 0;
    const tick = () => { const p = Math.floor(s / 4) % 4, c = 4 - (s % 4); if (s % 4 === 0) { box.className = 'box p' + p; ph.textContent = names[p]; st.forEach((x, i) => x.classList.toggle('on', i === p)); } orb.textContent = c; s++; if (s >= 64) ACT.breath(v, el); };
    el.textContent = 'Stop'; tick(); w._t = setInterval(tick, 1000); timers.push(w._t);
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
$('#viewer').addEventListener('close', () => { $('#viewer').innerHTML = ''; });

/* ---------- the door, when the school limits the space to Beatty parents ---------- */
function gate() {
  document.body.classList.add('gated');
  $('[data-urgent-note]').textContent = SHELL.emergency; $('[data-build]').textContent = `Beatty Parents' Space ${SHELL.year}`;
  $('#main').innerHTML = `<section class="gate"><div class="gatecard rise"><p class="eyebrow">Beatty Secondary School</p><h1>A space for the parents of our Beattyians</h1>
    ${AUTH.in ? `<p>One last step, once only. Enter the parents' code from the message we sent through Parents Gateway.</p>
      <form data-joinform><label for="joinin">Parents' code</label><div class="codein"><input id="joinin" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="word-word-1234" required><button class="btn solid">Enter</button></div><p class="err" role="alert"></p></form>
      <p class="hint"><button class="linkbtn" data-act="spout">Sign out</button></p>`
    : `<p>The term guides, key dates and messages here are for Beatty parents. Please log in with Singpass to come in.</p>
      <div><button class="btn sp" data-act="spin">Log in with Singpass</button></div>
      <p class="hint">Singpass confirms it is you each time. We do not receive your NRIC, your name or your contact details.</p>`}</div></section>`;
}

/* ---------- start ---------- */
function setDay(on) {
  const ok = on && /^\d{4}-\d\d-\d\d$/.test(on);
  today = ok ? D(on) : new Date(); today = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  cur = where(); S.term = cur.t.id; S.heart = cur.t.focus[0]; S.showPast = false;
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
  $('[data-build]').textContent = (okDay(C.meta.updated) ? `Updated ${D(C.meta.updated).getDate()} ${MONTH[D(C.meta.updated).getMonth()]} ${C.meta.updated.slice(0, 4)}` : `Beatty Parents' Space ${C.meta.year}`) + (P.has('draft') ? ' (draft preview)' : '');
  if (!S.anon) { S.anon = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()); store.set('anon', S.anon); }
  if (API && S.code) { try { const r = await api('sync&code=' + encodeURIComponent(S.code)); if ((r.state.t || 0) > store.get('t', 0)) adopt(r.state); } catch (e) { if (/could not find/.test(e.message)) { S.code = ''; store.set('code', ''); } } }
  if (posts().some(p => p.fresh) && store.get('lseen', '') !== nowIso) $('.tabs [data-tab=letters]').classList.add('dot');
  route();
  if ('serviceWorker' in navigator && !P.has('draft') && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
})();
