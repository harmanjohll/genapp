/* Beatty for Parents: the moving parts of a guide.
   A guide line of the form {name} or {name:key} is replaced by one of these, drawn from C.sets in the year's file.
   Nothing a parent taps here is kept: every choice lives on the page and is gone when the page is left. */
(() => {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ST = {};            // what is chosen on the page, by widget; never stored
  let live = [];            // stop functions for anything animating
  const sets = () => (window.BPS && BPS.content().sets) || {};

  /* ---------- if … then: one tap, one plain answer ---------- */
  function pick(el, key) {
    const d = (sets().pick || {})[key]; if (!d) return;
    const s = ST['pick' + key] = ST['pick' + key] || { i: -1 };
    const draw = () => {
      const it = d.items[s.i];
      el.innerHTML = `<div class="wpick"><p class="wask">${E(d.ask)}</p><div class="wifs">${d.items.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === s.i}">${E(x.if)}</button>`).join('')}</div>
        <div class="wthen" aria-live="polite">${it ? `<p class="wlab">${E(d.then || 'then')}</p>${d.all ? `<ul class="wroutes">${d.all.map((r, n) => `<li class="${it.then.includes(r) ? 'on' : ''}" style="--i:${n}"><i></i>${E(r)}</li>`).join('')}</ul>` : `<ul class="wans${it.warn ? ' warn' : ''}">${it.then.map((r, n) => `<li style="--i:${n}">${E(r)}</li>`).join('')}</ul>`}${it.note ? `<p class="wfine">${E(it.note)}</p>` : ''}` : `<p class="whint">Tap one to see what follows.</p>`}</div></div>`;
    };
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; s.i = +b.dataset.i; draw(); };
    draw();
  }

  /* ---------- subject baskets: one choice from each, and what each choice brings with it ---------- */
  function options(el) {
    const d = sets().options; if (!d) return;
    const s = ST.options = ST.options || { p: d.profiles[0].id, c: {} };
    const item = id => { for (const b of d.baskets) for (const x of b.items) if (x.id === id) return x; };
    const has = t => Object.values(s.c).some(id => (item(id).tags || []).includes(t));
    // Why an option cannot be taken with what is already chosen; empty when it can.
    const why = (b, x) => {
      const t = x.tags || [], chem = s.c.sci && (item(s.c.sci).tags || []).includes('chem'), sciPicked = !!s.c.sci;
      if (t.includes('pure2') && sciPicked && !chem) return 'Physics and Biology are taken only with G3 Chemistry.';
      if (chem && b.id === 's6' && !t.includes('pure2')) return 'With G3 Chemistry, this basket is Physics or Biology.';
      if (chem && b.id === 's7' && !t.includes('amath')) return 'With G3 Chemistry, Additional Mathematics is taken.';
      if (t.includes('course') && (chem || has('pure2'))) return 'Coursework subjects are not taken with Pure Sciences.';
      if (b.id === 'plus') {
        if (Object.entries(s.c).some(([k, id]) => k !== 'plus' && (id === x.id || item(id).name === x.name))) return 'Already in the combination.';
        if (s.c.s6 === 'phy' && !t.includes('afterphy')) return 'With G3 Physics, an eighth subject is Geography, Literature or Biology.';
      }
      return '';
    };
    const draw = () => {
      const p = d.profiles.find(x => x.id === s.p), bs = d.baskets.filter(b => b.for.includes(s.p));
      // drop anything the latest choice has ruled out
      for (const b of bs) if (s.c[b.id] && (why(b, item(s.c[b.id])) || !item(s.c[b.id]).for.includes(s.p))) delete s.c[b.id];
      for (const k of Object.keys(s.c)) if (!bs.some(b => b.id === k)) delete s.c[k];
      const chosen = bs.filter(b => s.c[b.id]).map(b => item(s.c[b.id])), fixed = p.fixed || [];
      const chem = s.c.sci && (item(s.c.sci).tags || []).includes('chem');
      const then = [];
      if (chem) then.push('G3 Chemistry brings Physics or Biology, and Additional Mathematics, with it.');
      if (chem || has('pure2')) then.push('Pure Sciences are not taken with coursework subjects such as Art or Nutrition and Food Science.');
      if (s.c.sci && !chem && s.p === 'g3') then.push('Combined Science counts as one subject. Physics and Biology on their own are not available with it.');
      if (s.c.plus) then.push('An eighth subject is rare. It is considered only for students who show strong results and manage themselves well.');
      const missing = bs.filter(b => !b.optional && !s.c[b.id]).map(b => b.name);
      const total = fixed.length + chosen.length;
      el.innerHTML = `<div class="wopt">
        <div class="wprof" role="group" aria-label="My child takes">${d.profiles.map(x => `<button type="button" data-p="${x.id}" aria-pressed="${x.id === s.p}"><b>${E(x.label)}</b><span>${E(x.n)}</span></button>`).join('')}</div>
        <div class="wbasket fixed"><h4><i>${fixed.length}</i>Every student takes</h4><div class="wchips">${fixed.map(f => `<span class="wfix">${E(f)}</span>`).join('')}</div></div>
        ${bs.map((b, n) => `<div class="wbasket${s.c[b.id] ? ' done' : ''}" style="--i:${n}"><h4><i>${b.optional ? '+' : 1}</i>${E(b.name)}<small>${E(b.optional ? 'Only if eligible' : 'Choose one')}</small></h4>
          <div class="wchips">${b.items.filter(x => x.for.includes(s.p)).map(x => { const w = why(b, x); return `<button type="button" data-b="${b.id}" data-x="${x.id}" class="lv${x.lv}${w ? ' shut' : ''}" aria-pressed="${s.c[b.id] === x.id}" ${w ? `aria-disabled="true" data-why="${E(w)}"` : ''}><em>G${x.lv}</em>${E(x.name)}</button>`; }).join('')}</div></div>`).join('')}
        <div class="wsum" aria-live="polite"><div class="wcount"><b>${total}</b><span>subjects${missing.length ? ', ' + missing.length + ' still to choose' : ''}</span></div>
          ${then.length ? `<p class="wlab">Because of what you chose</p><ul class="wans">${then.map(t => `<li>${E(t)}</li>`).join('')}</ul>` : ''}
          ${chosen.some(x => x.need) ? `<p class="wlab">What each subject asks for</p><ul class="wneed">${chosen.filter(x => x.need).map(x => `<li><b>G${x.lv} ${E(x.name)}</b>${E(x.need)}</li>`).join('')}</ul>` : ''}
          ${p.say ? `<p class="wsay">${E(p.say)}</p>` : ''}
          <p class="wmsg" role="status"></p>
          ${chosen.length ? '<button type="button" class="btn" data-reset>Start again</button>' : ''}
          <p class="wfine">${E(d.fine)}</p></div></div>`;
    };
    el.onclick = e => {
      const p = e.target.closest('[data-p]'), x = e.target.closest('[data-x]');
      if (p) { s.p = p.dataset.p; s.c = {}; return draw(); }
      if (e.target.closest('[data-reset]')) { s.c = {}; return draw(); }
      if (!x) return;
      if (x.dataset.why) { const m = el.querySelector('.wmsg'); m.textContent = x.dataset.why; m.classList.remove('show'); void m.offsetWidth; m.classList.add('show'); x.classList.remove('nudge'); void x.offsetWidth; x.classList.add('nudge'); return; }
      const b = x.dataset.b; if (s.c[b] === x.dataset.x) delete s.c[b]; else s.c[b] = x.dataset.x; draw();
    };
    draw();
  }

  /* ---------- how classes work under Full SBB: sorted by level for a subject, mixed for the form class ---------- */
  function mix(el) {
    const n = 24, kids = Array.from({ length: n }, (_, i) => ({ lv: i % 3 + 1, form: Math.floor(i / 8) }));   // three form classes of eight
    const s = ST.mix = ST.mix || { form: false };
    el.innerHTML = `<div class="wmix"><div class="wtog"><button type="button" data-m="0">A subject lesson</button><button type="button" data-m="1">Form class</button></div>
      <div class="wstage"><div class="wcols"><span></span><span></span><span></span></div>${kids.map((k, i) => `<i class="lv${k.lv}" data-k="${i}"></i>`).join('')}</div>
      <p class="wcap" aria-live="polite"></p><div class="wkey"><span><i class="lv1"></i>G1</span><span><i class="lv2"></i>G2</span><span><i class="lv3"></i>G3</span></div></div>`;
    const dots = [...el.querySelectorAll('.wstage > i')], labs = [...el.querySelectorAll('.wcols span')], cap = el.querySelector('.wcap');
    const place = () => {
      const count = [0, 0, 0];
      dots.forEach((dot, i) => { const k = kids[i], g = s.form ? k.form : k.lv - 1, j = count[g]++; dot.style.left = (g * 33.33 + 6.5 + (j % 4) * 6.2) + '%'; dot.style.top = (30 + Math.floor(j / 4) * 30) + '%'; dot.style.transitionDelay = (still ? 0 : i * 18) + 'ms'; });
      labs.forEach((l, i) => l.textContent = s.form ? 'Class ' + (i + 1) : 'G' + (i + 1));
      cap.textContent = s.form ? 'In the form class, everyone learns together.' : 'For a subject such as Mathematics, each student joins the class at their level.';
      el.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', (+b.dataset.m === 1) === s.form));
    };
    let t = 0; const auto = () => { t = setInterval(() => { s.form = !s.form; place(); }, 3800); };
    el.onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; clearInterval(t); s.form = b.dataset.m === '1'; place(); };
    place(); if (!still) { auto(); live.push(() => clearInterval(t)); }
  }

  /* ---------- short films: a few scenes that play in turn, each with one plain caption ----------
     Each film places its actors (data-a) for every scene; the page moves them, and the caption says what is happening.
     It plays when it comes into view and pauses when it leaves. On a device set to show less motion it waits behind one large play button;
     one tap plays it, and every film after that plays by itself in that browser. */
  const put = (scr, m) => { for (const [id, v] of Object.entries(m)) { const a = scr.querySelector(`[data-a="${id}"]`); if (!a) continue;
    if (v.x != null) a.style.left = v.x + '%'; if (v.y != null) a.style.top = v.y + '%';
    a.style.opacity = v.o == null ? 1 : v.o; a.className = a.dataset.b + (v.c ? ' ' + v.c : ''); if (v.t != null) a.textContent = v.t; a.style.transitionDelay = (v.d || 0) + 'ms'; } };
  const actor = (id, base, inner = '', style = '') => `<div data-a="${id}" data-b="${base}" class="${base}"${style ? ` style="${style}"` : ''}>${inner}</div>`;
  const span = (k, n) => 3 + (100 - 6) / n * k, wide = n => (100 - 6) / n - 1.4;
  const zone = (id, k, n, top, h, label, low) => actor(id, 'fz' + (low ? ' low' : ''), label ? `<span>${E(label)}</span>` : '', `left:${span(k, n) + .7}%;top:${top}%;width:${wide(n)}%;height:${h}%`);

  /* Three form classes on the move. Every circle is a student, coloured by Posting Group, and walks from room to room:
     out of the door, along the corridor, and in at the next door. All of it is worked out from the time alone, so it can be paused, recorded or stepped. */
  const CROWD = (() => {
    const RX = [6, 124, 242], RW = 112, TOP = [34, 126], BOT = [262, 136], R = 7.4, V = 105, GAP = .19;
    const MIX = [[3, 1, 2, 3, 2, 3, 1, 2, 1, 2, 3, 1], [2, 3, 1, 1, 3, 2, 2, 1, 3, 3, 1, 2], [1, 2, 3, 2, 1, 3, 3, 2, 1, 2, 1, 3]];   // four of each Posting Group in every form class
    const kids = MIX.flatMap((m, c) => { const seen = [0, 0, 0, 0]; return m.map((pg, j) => ({ c, j, pg, n: seen[pg]++ })); });
    // Who takes a subject one level up. For Mathematics, four from PG2 are at G3 and three from PG1 at G2; for English, others are.
    const up = { ma: k => (k.pg === 2 && (k.n === k.c || (k.c === 1 && k.n === 3))) || (k.pg === 1 && k.n === (k.c + 1) % 4), en: k => (k.pg === 2 && k.n === (k.c + 2) % 4) || (k.pg === 1 && (k.n === (k.c + 3) % 4 || (k.c === 0 && k.n === 0))) };
    const seat = (room, top, j) => ({ x: RX[room] + RW / 2 + (j % 4 - 1.5) * 23, y: (top ? TOP[0] + 32 : BOT[0] + 24) + Math.floor(j / 4) * (top ? 32 : 25) });
    const SETS = { form: kids.map(k => ({ room: k.c, top: true, j: k.j })), act: kids.map(k => ({ room: k.c, top: false, j: k.j })) };
    for (const u of ['ma', 'en']) { const count = [0, 0, 0]; SETS[u] = kids.map(k => { const room = 3 - (k.pg + (up[u](k) ? 1 : 0)); return { room, top: false, j: count[room]++ }; }); }
    for (const v of Object.values(SETS)) v.forEach(p => Object.assign(p, seat(p.room, p.top, p.j)));
    // Each student joins the jog at the point of the ring nearest their place, so nobody cuts across.
    const ring = []; kids.slice(0, 12).map(k => ({ j: k.j, a: Math.atan2(SETS.act[k.j].y - BOT[0] - 50, SETS.act[k.j].x - RX[0] - RW / 2) })).sort((x, y) => x.a - y.a).forEach((k, n) => { ring[k.j] = -Math.PI + (n + .5) * 6.2832 / 12; });
    // A walk from one place to the next, with its corners rounded.
    const walk = (a, b, lane) => {
      const da = RX[a.room] + RW / 2, db = RX[b.room] + RW / 2, ya = a.top ? TOP[0] + TOP[1] : BOT[0], yb = b.top ? TOP[0] + TOP[1] : BOT[0], mid = 190 + lane * 14;
      let p = [a, { x: da + (a.x - da) * .25, y: ya + (a.top ? -14 : 14) }, { x: da, y: ya }, { x: da, y: mid }, { x: db, y: mid }, { x: db, y: yb }, { x: db + (b.x - db) * .25, y: yb + (b.top ? -14 : 14) }, b];
      for (let r = 0; r < 3; r++) p = p.flatMap((q, i) => i === p.length - 1 ? [q] : i === 0 ? [q, { x: q.x * .25 + p[1].x * .75, y: q.y * .25 + p[1].y * .75 }] : [{ x: q.x * .75 + p[i + 1].x * .25, y: q.y * .75 + p[i + 1].y * .25 }, { x: q.x * .25 + p[i + 1].x * .75, y: q.y * .25 + p[i + 1].y * .75 }]);
      const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
      return { p, len };
    };
    const STOPS = [['form', 0, 4.5], ['act', 10, 18.5], ['form', 24, 25.5], ['ma', 32, 44], ['form', 50.5, 52], ['en', 58.5, 62], ['form', 68.5, 71]], END = 71;
    const WALKS = STOPS.slice(1).map(([to], i) => { const from = STOPS[i][0], line = [0, 0, 0];
      // those nearest the door leave first
      const order = kids.map((_, k) => k).sort((x, y) => { const a = SETS[from][x], b = SETS[from][y]; return a.top ? b.y - a.y || a.x - b.x : a.y - b.y || a.x - b.x; }), out = [];
      order.forEach(k => { const a = SETS[from][k], b = SETS[to][k]; out[k] = { ...walk(a, b, a.room === b.room ? 1 : (from === 'form' ? a.room : b.room) * 1.6), d: line[a.room]++ * GAP * (a.top ? 1.35 : 1) + a.room * .06 }; });
      return out; });
    const pos = (k, t) => {
      let i = STOPS.length - 1; while (i > 0 && t < STOPS[i - 1][2]) i--;                       // the stop being walked to, or stood at
      if (t < STOPS[i][1] && i > 0) {
        const w = WALKS[i - 1][k], L = w.len[w.len.length - 1], room = STOPS[i][1] - STOPS[i - 1][2], T = Math.min(L / V, room - w.d - .1), u = Math.min(1, Math.max(0, (t - STOPS[i - 1][2] - w.d) / T)), g = (u < .5 ? u * u * 2 : 1 - (1 - u) * (1 - u) * 2) * .35 + u * .65, s = g * L;
        let n = 1; while (n < w.len.length - 1 && w.len[n] < s) n++; const f = (s - w.len[n - 1]) / ((w.len[n] - w.len[n - 1]) || 1), a = w.p[n - 1], b = w.p[n];
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f - (u > 0 && u < 1 ? Math.abs(Math.sin(s / 7)) * 2.2 : 0) };
      }
      const [name, from, to] = STOPS[i], p = SETS[name][k], me = kids[k], since = t - from, left = to - t, mixIn = Math.min(1, Math.max(0, Math.min(since, left) / .9));
      if (name === 'act' && me.c === 0 && t < 14.5) {                                              // PE: a jog round the hall
        const e = Math.min(1, Math.max(0, Math.min(since, 14.5 - t) / .9)), a = ring[me.j] + since * 6.2832 / 4.5, x = RX[0] + RW / 2 + Math.cos(a) * 43, y = BOT[0] + 62 + Math.sin(a) * 40, z = e * e * (3 - 2 * e);
        return { x: p.x + (x - p.x) * z, y: p.y + (y - p.y) * z - Math.abs(Math.sin(t * 7 + me.j)) * 2 * z };
      }
      if (name === 'act' && me.c === 1 && t < 14.5) return { x: p.x + Math.sin(t * 3.4) * 3 * mixIn, y: p.y - Math.abs(Math.sin(t * 3.4 + me.j % 4)) * 4 * mixIn };   // Music: on the beat
      return { x: p.x, y: p.y + Math.sin(t * 1.7 + k * 1.3) * .7 };
    };
    // Nobody walks through anybody: two who come too close make room for each other. Worked out once for the whole film, then smoothed, so nobody twitches.
    const HZ = 20, W = 7; let give = null;
    const makeRoom = () => {
      const F = Math.ceil(END * HZ) + 1, N = kids.length, raw = new Float32Array(F * N * 2), out = new Float32Array(F * N * 2);
      for (let f = 0; f < F; f++) { const A = kids.map((_, i) => pos(i, f / HZ)), P = A.map(p => ({ ...p }));
        for (let r = 0; r < 5; r++) for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { const a = P[i], b = P[j], dx = b.x - a.x || .02, dy = b.y - a.y || .02, q = Math.hypot(dx, dy); if (q < 16) { const m = (16 - q) * .25 / q; a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m; } }
        P.forEach((p, i) => { raw[(f * N + i) * 2] = p.x - A[i].x; raw[(f * N + i) * 2 + 1] = p.y - A[i].y; }); }
      for (let f = 0; f < F; f++) for (let i = 0; i < N * 2; i++) { let v = 0, w = 0; for (let d = -W; d <= W; d++) { const g = f + d; if (g < 0 || g >= F) continue; const h = W + 1 - Math.abs(d); v += raw[g * N * 2 + i] * h; w += h; } out[f * N * 2 + i] = v / w; }
      return out;
    };
    const room = (i, t) => { give = give || makeRoom(); const N = kids.length * 2, f = Math.min(t * HZ, Math.ceil(END * HZ) - .001), a = Math.floor(f), u = f - a, g = k => give[a * N + k] * (1 - u) + give[(a + 1) * N + k] * u; return [g(i * 2), g(i * 2 + 1)]; };
    // What the doors say, and which room is being spoken about.
    const scene = t => {
      const low = t < 3.6 ? ['', '', ''] : t < 14.5 ? ['PE', 'Music', 'Art'] : t < 23 ? ['FCE', 'D&T', 'ALP'] : t < 49.5 ? ['G3 Mathematics', 'G2 Mathematics', 'G1 Mathematics'] : t < 68 ? ['G3 English', 'G2 English', 'G1 English'] : ['', '', ''];
      return { top: t < 4.5 ? 'CCE' : 'Form class', low, hot: t >= 32 && t < 44 ? (t < 36.5 ? 0 : t < 40.5 ? 1 : 2) : -1 };
    };
    // A room is a wall with a gap for its door.
    const wall = (k, top) => { const x = RX[k], [y, h] = top ? TOP : BOT, m = x + RW / 2, d = 13, r = 10, b = y + h;
      return top ? `M${m + d} ${b}H${x + RW - r}q${r} 0 ${r} ${-r}V${y + r}q0 ${-r} ${-r} ${-r}H${x + r}q${-r} 0 ${-r} ${r}V${b - r}q0 ${r} ${r} ${r}H${m - d}` : `M${m + d} ${y}H${x + RW - r}q${r} 0 ${r} ${r}V${b - r}q0 ${r} ${-r} ${r}H${x + r}q${-r} 0 ${-r} ${-r}V${y + r}q0 ${-r} ${r} ${-r}H${m - d}`; };
    const svg = () => `<svg class="crowd" viewBox="0 0 360 432">${[0, 1, 2].map(k => `<path class="cw" d="${wall(k, true)}"/><text class="cl" data-t="${k}" x="${RX[k] + RW / 2}" y="${TOP[0] + 15}"></text>`).join('')}<path class="cor" d="M10 211H350"/>
      ${[0, 1, 2].map(k => `<path class="cw" data-r="${k}" d="${wall(k, false)}"/><text class="cl" data-b="${k}" x="${RX[k] + RW / 2}" y="${BOT[0] + BOT[1] - 9}"></text>`).join('')}
      ${kids.map((k, i) => `<circle class="pg${k.pg}" data-k="${i}" r="${R}"/>`).join('')}
      ${[3, 2, 1].map((g, i) => `<circle class="pg${g}" cx="${28 + i * 114}" cy="17" r="6"/><text class="ck" x="${39 + i * 114}" y="21">PG${g} students</text>`).join('')}
      <text class="cs" x="180" y="421">Three form classes, twelve students in each</text></svg>`;
    const draw = (el, t) => {
      const c = el._c || (el._c = { k: [...el.querySelectorAll('[data-k]')], t: [...el.querySelectorAll('[data-t]')], b: [...el.querySelectorAll('[data-b]')], r: [...el.querySelectorAll('[data-r]')] }), sc = scene(t);
      const P = kids.map((_, i) => { const p = pos(i, t), o = room(i, t); return { x: p.x + o[0], y: p.y + o[1] }; });
      // Those taking the subject one level up hop while their class is spoken about.
      if (sc.hot >= 0) kids.forEach((k, i) => { if (SETS.ma[i].room === sc.hot && up.ma(k)) P[i].y -= Math.abs(Math.sin((t - 32) * 4)) * 6 * Math.min(1, t - 32, 44 - t); });
      c.k.forEach((d, i) => { const p = P[i]; d.setAttribute('cx', p.x.toFixed(1)); d.setAttribute('cy', p.y.toFixed(1)); });
      const say = (x, v) => { if (x.textContent !== v) x.textContent = v; };
      c.t.forEach((x, i) => say(x, sc.top === 'CCE' ? `Class ${i + 1}: CCE` : `Form class ${i + 1}`)); c.b.forEach((x, i) => say(x, sc.low[i])); c.r.forEach((x, i) => x.classList.toggle('hot', sc.hot === i));
    };
    return { svg, draw, end: END };
  })();

  /* One subject's level, year by year: it can move up, and it can move down. */
  const YRX = [28, 47, 66, 84], ROWY = { 3: 24, 2: 50, 1: 76 }, SCI = [2, 2, 3, 3], MAT = [3, 3, 3, 2];
  function changePos(scene) {
    const yr = [0, 1, 1, 2, 3][scene], m = {};
    const place = (id, lvls, off) => { const l = lvls[yr]; m[id] = { x: YRX[yr], y: ROWY[l] + off, c: 'lv' + l + (id === 'sci' && scene === 2 ? ' ask' : '') };
      for (let y = 0; y < 4; y++) m['g' + id + y] = { x: YRX[y], y: ROWY[lvls[y]] + off, o: y < yr ? .55 : 0, c: 'lv' + lvls[y] }; };
    place('sci', SCI, -6); place('mat', MAT, 6);
    for (let y = 0; y < 4; y++) m['c' + y] = { c: y === yr ? 'now' : '' };
    return m;
  }

  /* From the PSLE to the first day: the Posting Group, then the starting level, subject by subject. */
  const ENX = [27, 47, 67, 87], ENS = ['English Language', 'Mother Tongue', 'Mathematics', 'Science'];
  function entryPos(scene) {
    const m = { me: scene === 0 ? { x: 13, y: 36 } : { x: 64, y: 36 } };
    [1, 2, 3].forEach(g => { m['d' + g] = { o: scene === 0 || g === 2 ? 1 : .4, c: scene > 0 && g === 2 ? 'hot' : '' }; });
    ENS.forEach((_, k) => { const up = k === 2 && scene >= 3; m['s' + k] = { x: ENX[k], y: scene < 2 ? 70 : up ? 52 : 70, o: scene < 2 ? 0 : 1, c: up ? 'lv3' + (scene === 3 ? ' ask' : '') : 'lv2', d: scene === 2 ? k * 160 : 0 }; });
    [1, 2, 3].forEach(l => { m['r' + l] = { o: scene < 2 ? .3 : 1 }; });
    return m;
  }

  /* Where it leads: every subject at its own level, one examination, one certificate, and the routes after. */
  const LDX = [14, 38, 62, 86], LDS = [['English Language', 2], ['Mother Tongue', 2], ['Mathematics', 3], ['Science', 3]], LDR = ['Junior College', 'Millennia Institute', 'Polytechnic', 'ITE'];
  function leadsPos(scene) {
    const m = {};
    LDS.forEach((_, k) => { m['s' + k] = scene === 1 ? { x: 50, y: 46, o: 0, d: k * 140 } : scene === 0 ? { x: LDX[k], y: 12, o: 1 } : { x: LDX[k], y: 12, o: .35 }; });
    m.ex = { o: scene === 1 ? 1 : 0, c: scene === 1 ? 'ask' : '' }; m.ce = { o: scene >= 2 ? 1 : 0 };
    LDR.forEach((_, k) => { m['r' + k] = { o: scene >= 3 ? 1 : 0, y: scene >= 3 ? 89 : 96, c: scene === 4 ? 'hot' : '', d: scene === 3 ? k * 150 : 0 }; });
    return m;
  }

  const FILMS = {
    day: { title: 'Mixed classes, then classes by level', clock: CROWD, set: CROWD.svg,
      steps: [
        { at: 0, cap: "Every form class is a mix of students from Posting Groups 3, 2 and 1. They take Character and Citizenship Education together.", sub: "Every form class is a mix of PG3, PG2 and PG1." },
        { at: 4.5, cap: "For Physical Education, Music and Art, the whole form class goes together. Each class is still a mix.", sub: "For PE, Music and Art, the whole class goes together." },
        { at: 14.5, cap: "It is the same for Food and Consumer Education, Design and Technology, and the Applied Learning Programme.", sub: "The same for FCE, D&T and ALP. Still a mix." },
        { at: 18.5, cap: "Then everyone returns to the form class.", sub: "Then back to the form class." },
        { at: 25, cap: "For Mathematics, students leave their form class and walk to the class at their own level.", sub: "Mathematics: each student walks to their own level." },
        { at: 32, cap: "The G3 Mathematics class has PG3 students, and some PG2 students who are ready for it.", sub: "G3 Mathematics: PG3, with some PG2 students." },
        { at: 36.5, cap: "The G2 Mathematics class has PG2 students, and some PG1 students who are ready for it.", sub: "G2 Mathematics: PG2, with some PG1 students." },
        { at: 40.5, cap: "The G1 Mathematics class, in this example, has PG1 students.", sub: "G1 Mathematics: PG1 students, in this example." },
        { at: 44, cap: "After the lesson, they walk back to their form class.", sub: "After the lesson, back to the form class." },
        { at: 51.5, cap: "For English Language, different students move up. The level is set subject by subject.", sub: "English: different students move up." },
        { at: 62, cap: "And they come back together again, as one form class.", sub: "And back together, as one form class." }
      ] },
    speak: { title: 'Who to speak to', how: true, set: () => CLIPS.speak.set(), clock: { draw: (el, t) => CLIPS.speak.draw(el, t), end: CLIPS.speak.end },
      steps: [
        { at: 0, cap: "About learning, or how your child is settling in: email the Form Teacher or subject teacher.", sub: "Learning or settling in: email the Form Teacher or subject teacher." },
        { at: 4.7, cap: "If the matter needs more attention, email the Assistant Year Head or Year Head.", sub: "Needs more attention: email the Assistant Year Head or Year Head." },
        { at: 9.4, cap: "For anything urgent, or if you are unsure, call the General Office on 6256 9108. We will point you the right way.", sub: "Urgent, or unsure: call the General Office. We will point you the right way." }
      ] },
    phones: { title: 'Phones and lockers', how: true, set: () => CLIPS.phones.set(), clock: { draw: (el, t) => CLIPS.phones.draw(el, t), end: CLIPS.phones.end },
      steps: [
        { at: 0, cap: "Phones go into the class handphone lockers at the start of the day.", sub: "Phones go into the class lockers at the start of the day." },
        { at: 4.6, cap: "They stay there until the end of the day. Smartwatches are not used during school hours either.", sub: "They stay there all day. Smartwatches are not used either." },
        { at: 8.4, cap: "In an emergency, call the General Office on 6256 9108 and we will connect you to your child as soon as possible.", sub: "In an emergency, call us. We will connect you to your child." },
        { at: 12.6, cap: "At the end of the day, the phone goes home with your child.", sub: "At the end of the day, the phone goes home." }
      ] },
    hurt: { title: 'Hurtful behaviour', how: true, set: () => CLIPS.hurt.set(), clock: { draw: (el, t) => CLIPS.hurt.draw(el, t), end: CLIPS.hurt.end },
      steps: [
        { at: 0, cap: "Unkind or hurtful behaviour, in person or online, is not acceptable.", sub: "Hurtful behaviour, in person or online, is not acceptable." },
        { at: 4.4, cap: "Anyone affected can speak up confidentially, through the school's online incident reporting form.", sub: "Speak up confidentially: use the online incident reporting form." },
        { at: 9.2, cap: "You can also email your child's Form Teacher or Year Head.", sub: "Or email the Form Teacher or Year Head." },
        { at: 12.8, cap: "We must learn to support, help and elevate one another.", sub: "We support, help and elevate one another." }
      ] },
    learn: { title: 'The rhythm of learning', set: () => LEARN.film(), clock: { draw: (el, t) => LEARN.draw(el, t), end: 29.5 },
      steps: [
        { at: 0, cap: "Learning at Beatty has a rhythm: prepare, participate and process.", sub: "Prepare, participate, process." },
        { at: 4.5, cap: "Process leads back to Prepare, so each turn feeds the next.", sub: "Process leads back to Prepare, and round again." },
        { at: 9, cap: "Four habits help along the way, at any point and in any order: MAP, GROW, ACT and ASK.", sub: "Four habits help, at any point, in any order." },
        { at: 15, cap: "The rhythm is the same in class, in CCA, at camp and at home. It is for every learning experience, not only for academic lessons.", sub: "In class, in CCA, at camp, at home: every learning experience." },
        { at: 24, cap: "Turn after turn, routines become habits.", sub: "Turn after turn, routines become habits." }
      ] },
    change: { title: 'A level can change over time', pos: changePos,
      set: () => [3, 2, 1].map(l => actor('row' + l, 'fline', '', `top:${ROWY[l]}%`) + actor('r' + l, 'fa ftxt', 'G' + l, `left:7%;top:${ROWY[l]}%`)).join('')
        + YRX.map((x, y) => actor('c' + y, 'fa fyear', 'Sec ' + (y > 2 ? '4/5' : y + 1), `left:${x}%;top:93%`)).join('')
        + ['sci', 'mat'].map(id => [0, 1, 2, 3].map(y => actor('g' + id + y, 'fa fghost')).join('')).join('') + actor('sci', 'fa fpill', 'Science') + actor('mat', 'fa fpill', 'Mathematics'),
      steps: [
        { cap: "For example: in Secondary 1, Science starts at G2 and Mathematics at G3, set by the PSLE results.", sub: "Sec 1: Science at G2, Mathematics at G3." },
        { cap: "In Secondary 2, both carry on at those levels while your child grows.", sub: "Sec 2: both carry on." },
        { cap: "Along the way, Science shows it can go further. Your child's teachers will speak with you before any change.", sub: "Teachers speak with you before any change." },
        { cap: "In Secondary 3, Science moves up to G3.", sub: "Sec 3: Science moves up to G3." },
        { cap: "A level can move down too, when that fits better. Treat it as information, not a verdict: it tells us what fits now.", sub: "Sec 4/5: a level can move down too." }
      ] },
    entry: { title: 'From the PSLE to the first day', pos: entryPos,
      set: () => actor('ps', 'fa fbox', 'PSLE Score', 'left:13%;top:15%') + [1, 2, 3].map(g => actor('d' + g, 'fa fbox', 'Posting Group ' + g, `left:${21 + g * 21.5}%;top:15%`)).join('')
        + actor('me', 'fa fme') + [3, 2, 1].map(l => actor('r' + l, 'fa ftxt', 'G' + l, `left:7%;top:${l === 3 ? 52 : l === 2 ? 70 : 88}%`)).join('')
        + ENS.map((n, k) => actor('s' + k, 'fa fchip', E(n))).join(''),
      steps: [
        { cap: "After the PSLE, the PSLE Score places your child in Posting Group 1, 2 or 3.", sub: "The PSLE Score places your child in a Posting Group." },
        { cap: "Say your child is in Posting Group 2.", sub: "Say, Posting Group 2." },
        { cap: "The Posting Group decides the level at which most subjects start. In Posting Group 2, that is G2.", sub: "Most subjects start at G2." },
        { cap: "A strong subject can start higher. With AL 5 or better in Mathematics at Standard level, your child may take Mathematics at G3.", sub: "AL 5 or better in Mathematics: G3 is open." },
        { cap: "So Secondary 1 begins with a mix of levels, set subject by subject. A Posting Group is only a starting point.", sub: "A Posting Group is only a starting point." }
      ] },
    leads: { title: 'Where it leads', pos: leadsPos,
      set: () => LDS.map(([n, l], k) => actor('s' + k, 'fa fchip lv' + l, `${E(n)}<b>G${l}</b>`)).join('')
        + actor('ex', 'fa fexam', 'Common national examination', 'left:50%;top:46%')
        + actor('ce', 'fa fcert', `<small>National certificate</small>${LDS.map(([n, l]) => `<span><i>${E(n)}</i><b class="lv${l}">G${l}</b></span>`).join('')}`, 'left:50%;top:51%')
        + LDR.map((r, k) => actor('r' + k, 'fa froute', E(r), `left:${LDX[k]}%`)).join(''),
      steps: [
        { cap: "Through secondary school, each subject is taken at its own level.", sub: "Each subject at its own level." },
        { cap: "From 2027, students sit a common national examination. There are no longer separate O Level and N Level examinations.", sub: "From 2027: one common national examination." },
        { cap: "Each student receives one national certificate, which records each subject at the level it was taken.", sub: "One certificate, each subject at its level." },
        { cap: "Admission to post secondary institutions takes the subject levels into account.", sub: "Admission looks at the levels." },
        { cap: "This is why the mix of levels matters more than any label.", sub: "The mix matters more than any label." }
      ] }
  };
  /* How to, as a film: the steps of a quick answer, one card at a time, with a marker travelling the road. */
  const trackX = (k, n) => n < 2 ? 50 : 10 + 80 * k / (n - 1);
  function howtoFilm(id) {
    const t = ((window.BPS && BPS.content().tasks) || []).find(x => x.id === id); if (!t || !(t.steps || []).length) return null;
    const story = window.STORIES && STORIES[id] && STORIES[id](t); if (story) return story;                        // drawn with people and places: stories.js
    const st = t.steps.map(l => { const [w, d, say] = String(l).split(' | ').map(x => x.trim()); return { w: d ? w : '', d: d || w, cap: say || d || w }; });
    if (t.done) st.push({ w: '', d: 'Done', cap: t.done, end: true });
    const n = st.length;
    return { title: t.q, how: true, steps: st.map(x => ({ cap: x.cap })),
      set: () => st.map((x, k) => actor('h' + k, 'fa fcard' + (x.end ? ' end' : ''), `${x.end ? '<i class="fnum">&#10003;</i>' : `<i class="fnum">${k + 1}</i>`}${x.w ? `<em>${E(x.w)}</em>` : ''}<b>${E(x.d)}</b>`)).join('')
        + '<div class="ftrack"></div>' + st.map((x, k) => actor('t' + k, 'fa fstop', '', `left:${trackX(k, n)}%;top:88%`)).join('') + actor('mk', 'fa fme'),
      pos: sc => { const m = {}; st.forEach((_, k) => { const dl = k - sc; m['h' + k] = { x: 50 + dl * 66, y: 43, o: Math.abs(dl) > 1 ? 0 : dl ? .45 : 1, c: dl ? '' : 'on' }; m['t' + k] = { c: k <= sc ? 'lit' : '' }; }); m.mk = { x: trackX(sc, n), y: 88 }; return m; } };
  }
  const getFilm = key => key.startsWith('howto:') ? howtoFilm(key.slice(6)) : FILMS[key];
  const sub = st => st.sub || st.cap;
  const dur = st => Math.min(6200, 2300 + sub(st).length * 34);
  /* The video copies made by tools/films.mjs, for saving or for a Parents Gateway post. */
  let FILES = null;
  const files = () => FILES || (FILES = fetch('media/films/films.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({})));
  const fileKey = key => key.replace(':', '-');
  const REC = () => !!window.FILM_REC;
  const MOVE = 'bps-films', wantsMotion = () => { try { return localStorage.getItem(MOVE) === '1'; } catch { return false; } };
  let allowed = !still || wantsMotion();
  const allow = () => { if (allowed) return; allowed = true; try { localStorage.setItem(MOVE, '1'); } catch {} document.querySelectorAll('.wplayer').forEach(p => p.classList.add('moving')); document.querySelectorAll('.wfpause.first').forEach(b => { b.classList.remove('first'); b.dispatchEvent(new Event('wake')); }); };
  function film(el, key) {
    const F = getFilm(key); if (!F) return;
    const s = ST['film' + key] = ST['film' + key] || { i: 0, on: allowed }, n = F.steps.length, rec = REC();
    el.innerHTML = `<figure class="wfilm${F.how ? ' how' : ''}">${rec ? '' : F.how ? '' : `<figcaption class="wft">${E(F.title)}</figcaption>`}
      <div class="wplayer${allowed ? ' moving' : ''}"><div class="wscreen nt" aria-hidden="true">${F.set()}</div>
      ${rec ? '' : `<button type="button" class="wfpause${s.on ? '' : ' first'}" data-f="play"></button>`}
      <p class="wsubs" aria-live="off"></p></div>
      ${rec ? '' : `<div class="wfmore"><details class="wftext"><summary>Read it as text</summary><ol>${F.steps.map(x => `<li>${E(x.cap)}</li>`).join('')}</ol></details><a class="wfsave" hidden download>Save as a video</a></div>`}</figure>`;
    const scr = el.querySelector('.wscreen'), cap = el.querySelector('.wsubs'), btn = el.querySelector('.wfpause');
    [...scr.querySelectorAll('[data-a]')].forEach((a, i) => a.style.setProperty('--b', i % 7));
    if (F.clock) return clockFilm(el, F, s, { scr, cap, btn, rec, key });
    let t = 0, vis = rec;
    const show = () => {
      put(scr, F.pos(s.i)); cap.textContent = sub(F.steps[s.i]);
      if (btn) { btn.classList.toggle('off', !s.on); btn.setAttribute('aria-label', s.on ? 'Pause the film' : 'Play the film'); }
      el.querySelector('.wplayer').classList.toggle('paused', !s.on);
    };
    const next = () => { clearTimeout(t); if (!s.on || !vis) return;
      t = setTimeout(() => { if (s.i < n - 1) s.i++; else if (rec) { window.FILM_DONE = true; return; } else s.i = F.loopTo || 0; show(); next(); }, dur(F.steps[s.i]) + (rec && s.i === n - 1 ? 1200 : 0)); };
    el.onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f;
      if (f === 'play') { if (allowed) s.on = !s.on; else allow(); }
      show(); next(); };
    if (!rec) saveLink(el, key);
    if (btn) btn.addEventListener('wake', () => { s.on = true; show(); next(); });
    show(); requestAnimationFrame(() => requestAnimationFrame(() => scr.classList.remove('nt')));
    if (rec) { window.FILM_START = () => { s.i = 0; s.on = true; show(); next(); }; return; }
    if (!('IntersectionObserver' in window)) { vis = true; next(); return; }
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; next(); }, { threshold: .5 });
    io.observe(scr); live.push(() => { io.disconnect(); clearTimeout(t); });
  }
  const saveLink = (el, key) => files().then(m => { const x = m[fileKey(key)], a = el.querySelector('.wfsave'); if (x && a) { a.href = x.src; a.hidden = false; a.textContent = `Save as a video (${x.s} seconds)`; } });
  /* A film that runs on a clock: every frame is drawn from the time, so the circles truly travel. */
  function clockFilm(el, F, s, { scr, cap, btn, rec, key }) {
    s.T = s.T || 0; scr.classList.add('tall'); scr.classList.remove('nt');
    let raf = 0, was = 0, vis = false;
    const paint = () => {
      F.clock.draw(scr, s.T);
      const say = sub(F.steps[F.steps.reduce((a, x, j) => s.T >= x.at ? j : a, 0)]);
      if (cap.textContent !== say) cap.textContent = say;
    };
    const frame = now => { if (!s.on || !vis) return void (raf = 0); s.T += Math.min(.1, (now - was) / 1000); was = now;
      if (s.T >= F.clock.end) { if (rec) { s.T = F.clock.end - .01; paint(); window.FILM_DONE = true; return; } s.T = 0; } paint(); raf = requestAnimationFrame(frame); };
    const go = () => { if (btn) { btn.classList.toggle('off', !s.on); btn.setAttribute('aria-label', s.on ? 'Pause the film' : 'Play the film'); } if (!raf && s.on && vis) { was = performance.now(); raf = requestAnimationFrame(frame); } };
    el.onclick = e => { if (!e.target.closest('[data-f]')) return; if (allowed) s.on = !s.on; else allow(); go(); };
    if (btn) btn.addEventListener('wake', () => { s.on = true; go(); });
    if (rec) { s.T = 0; paint(); window.FILM_START = () => { s.T = 0; s.on = vis = true; go(); }; return; }
    saveLink(el, key); paint(); go(); if (!('IntersectionObserver' in window)) { vis = true; go(); return; }
    const io = new IntersectionObserver(([e]) => { vis = e.isIntersecting; go(); }, { threshold: .4 });
    io.observe(scr); live.push(() => { io.disconnect(); vis = false; cancelAnimationFrame(raf); });
  }
  /* A recording plays in place too: silent, when it comes into view. */
  function recordings() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && allowed && !v.dataset.held) v.play().catch(() => {}); else if (!e.isIntersecting && !v.paused) { v.dataset.auto = 1; v.pause(); } }), { threshold: .5 });
    document.querySelectorAll('video.howvid').forEach(v => { v.muted = true; v.onpause = () => { if (!v.dataset.auto && !v.ended) v.dataset.held = 1; delete v.dataset.auto; }; v.onplay = () => { delete v.dataset.held; }; io.observe(v); });
    live.push(() => io.disconnect());
  }
  function howto(el, key) { film(el, 'howto:' + key); }

  /* ---------- places: a card for whichever one is tapped ---------- */
  const placeCard = x => x ? `<div class="wcard"><small>${E(x.code || x.kind || '')}</small><h4>${E(x.name)}</h4><p>${E(x.what)}</p>${x.who ? `<p class="wwho">${E(x.who)}</p>` : ''}</div>` : '';
  const chips = (list, sel) => `<div class="wplaces">${list.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${i === sel}"><i style="background:${E(x.col)}"></i>${E(x.short)}</button>`).join('')}</div>`;

  /* ---------- the globe: where NX301 takes our students ---------- */
  let LAND = null;
  function globe(el) {
    const list = sets().exchanges || [], home = sets().home; if (!list.length || !home) return;
    const s = ST.globe = ST.globe || { i: -1 };
    el.innerHTML = `<div class="wglobe"><div class="wcanvas"><canvas aria-label="A globe showing where NX301 exchanges take place" role="img"></canvas></div>${chips(list, s.i)}<div class="wout" aria-live="polite">${placeCard(list[s.i]) || '<p class="whint">Tap a place. Drag the globe to turn it.</p>'}</div></div>`;
    const cv = el.querySelector('canvas'), cx = cv.getContext('2d'), R2D = 180 / Math.PI, D = Math.PI / 180;
    const v = { lon: 118, lat: 12, tl: 118, tla: 12, drag: null, t0: performance.now() };
    if (s.i >= 0) { v.tl = (list[s.i].lon + home.lon) / 2; v.tla = (list[s.i].lat + home.lat) / 2; v.lon = v.tl; v.lat = v.tla; }
    let W = 0, R = 0, raf = 0, on = true;
    const size = () => { const w = cv.parentNode.clientWidth, dpr = Math.min(2, devicePixelRatio || 1); W = w; R = w * .46; cv.width = cv.height = w * dpr; cv.style.height = w + 'px'; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const proj = (lon, lat) => { const l = (lon - v.lon) * D, p = lat * D, p0 = v.lat * D, cc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l);
      return { x: W / 2 + R * Math.cos(p) * Math.sin(l), y: W / 2 - R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)), z: cc }; };
    const arc = (a, b, k) => { // points along the great circle from a to b, up to fraction k
      const A = [Math.cos(a.lat * D) * Math.cos(a.lon * D), Math.cos(a.lat * D) * Math.sin(a.lon * D), Math.sin(a.lat * D)], B = [Math.cos(b.lat * D) * Math.cos(b.lon * D), Math.cos(b.lat * D) * Math.sin(b.lon * D), Math.sin(b.lat * D)];
      const w = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))) || 1e-6, pts = [];
      for (let i = 0; i <= 40 * k; i++) { const f = i / 40, s1 = Math.sin((1 - f) * w) / Math.sin(w), s2 = Math.sin(f * w) / Math.sin(w), p = [s1 * A[0] + s2 * B[0], s1 * A[1] + s2 * B[1], s1 * A[2] + s2 * B[2]]; pts.push({ lon: Math.atan2(p[1], p[0]) * R2D, lat: Math.asin(p[2]) * R2D }); }
      return pts; };
    const frame = now => {
      if (!on) return;
      if (!v.drag) { let dl = ((v.tl - v.lon + 540) % 360) - 180; v.lon += dl * .07; v.lat += (v.tla - v.lat) * .07; if (s.i < 0 && !still) v.tl = 118 + Math.sin((now - v.t0) / 9000) * 22; }
      cx.clearRect(0, 0, W, W);
      const g = cx.createRadialGradient(W * .38, W * .34, R * .1, W / 2, W / 2, R); g.addColorStop(0, '#1b2f8f'); g.addColorStop(1, '#000C53');
      cx.beginPath(); cx.arc(W / 2, W / 2, R, 0, 7); cx.fillStyle = g; cx.fill();
      if (LAND) { cx.fillStyle = '#5c6fd6'; cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = .6;
        for (const r of LAND) { cx.beginPath(); let pen = false, any = false; for (let i = 0; i < r.length; i += 2) { const p = proj(r[i], r[i + 1]); if (p.z > 0) { pen ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); pen = true; any = true; } else if (pen) { const a = Math.atan2(p.y - W / 2, p.x - W / 2); cx.lineTo(W / 2 + R * Math.cos(a), W / 2 + R * Math.sin(a)); } } if (any) { cx.closePath(); cx.fill(); cx.stroke(); } } }
      const k = still ? 1 : Math.min(1, (now - (s.t || 0)) / 900), h = proj(home.lon, home.lat);
      list.forEach((x, i) => { const sel = i === s.i;
        if (sel || s.i < 0) { const pts = arc(home, x, sel ? k : 1); cx.beginPath(); let pen = false; for (const q of pts) { const p = proj(q.lon, q.lat); if (p.z > 0) { pen ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); pen = true; } else pen = false; } cx.strokeStyle = sel ? '#FFE200' : 'rgba(255,226,0,.3)'; cx.lineWidth = sel ? 2.4 : 1; cx.setLineDash(sel ? [] : [3, 4]); cx.stroke(); cx.setLineDash([]); }
        const p = proj(x.lon, x.lat); if (p.z <= 0) return;
        if (sel && !still) { const r = 8 + ((now / 16) % 60) / 3; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.strokeStyle = `rgba(255,226,0,${1 - (r - 8) / 20})`; cx.lineWidth = 2; cx.stroke(); }
        cx.beginPath(); cx.arc(p.x, p.y, sel ? 7 : 5, 0, 7); cx.fillStyle = x.col; cx.fill(); cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.stroke(); });
      if (h.z > 0) { cx.beginPath(); cx.arc(h.x, h.y, 6, 0, 7); cx.fillStyle = '#FFE200'; cx.fill(); cx.strokeStyle = '#000C53'; cx.lineWidth = 2; cx.stroke(); cx.font = '700 12px system-ui,sans-serif'; cx.fillStyle = '#fff'; cx.fillText('Beatty', h.x + 10, h.y + 4); }
      raf = requestAnimationFrame(frame);
    };
    const choose = i => { s.i = i; s.t = performance.now(); const x = list[i]; v.tl = x.lon * .6 + home.lon * .4; v.tla = Math.max(-45, Math.min(50, x.lat * .6 + home.lat * .4));
      el.querySelector('.wout').innerHTML = placeCard(x); el.querySelectorAll('.wplaces button').forEach((b, n) => b.setAttribute('aria-pressed', n === i)); };
    el.querySelector('.wplaces').onclick = e => { const b = e.target.closest('[data-i]'); if (b) choose(+b.dataset.i); };
    cv.onpointerdown = e => { v.drag = { x: e.clientX, y: e.clientY, lon: v.lon, lat: v.lat }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!v.drag) return; v.lon = v.drag.lon - (e.clientX - v.drag.x) / R * R2D; v.lat = Math.max(-70, Math.min(70, v.drag.lat + (e.clientY - v.drag.y) / R * R2D)); };
    cv.onpointerup = cv.onpointercancel = () => { if (v.drag) { v.tl = v.lon; v.tla = v.lat; v.drag = null; if (s.i < 0) s.i = -2; } };
    size(); addEventListener('resize', size); raf = requestAnimationFrame(frame);
    live.push(() => { on = false; cancelAnimationFrame(raf); removeEventListener('resize', size); });
    if (!LAND) fetch('media/maps/land.json').then(r => r.json()).then(j => { LAND = j; }).catch(() => {});
  }

  /* ---------- the Singapore map: where NX302 takes our students ---------- */
  function sgmap(el) {
    const list = sets().attachments || [], home = sets().home, m = sets().sgmap; if (!list.length || !home || !m) return;
    const s = ST.sgmap = ST.sgmap || { i: -1 };
    const xy = p => ({ x: (m.x0 + (p.lon - m.lon0) * m.kx) / m.w * 100, y: (m.y0 + (m.lat0 - p.lat) * m.ky) / m.h * 100 });
    const h = xy(home), pts = list.map(xy);
    el.innerHTML = `<div class="wsg"><div class="wmapbox"><img src="media/maps/sg.webp" alt="A map of Singapore showing where NX302 attachments take place" width="724" height="533">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${pts.map((p, i) => `<line x1="${h.x}" y1="${h.y}" x2="${p.x}" y2="${p.y}" data-l="${i}" style="--i:${i}"/>`).join('')}</svg>
      ${pts.map((p, i) => `<button type="button" class="wpin" data-i="${i}" style="left:${p.x + (list[i].dx || 0)}%;top:${p.y + (list[i].dy || 0)}%;--c:${E(list[i].col)};--i:${i}" aria-label="${E(list[i].name)}"></button>`).join('')}
      <span class="whome" style="left:${h.x}%;top:${h.y}%"><b>Beatty</b></span></div>${chips(list, s.i)}<div class="wout" aria-live="polite">${placeCard(list[s.i]) || '<p class="whint">Tap a pin, or a name.</p>'}</div></div>`;
    const mark = () => { el.querySelectorAll('.wpin').forEach((b, n) => b.classList.toggle('sel', n === s.i)); el.querySelectorAll('line').forEach((l, n) => l.classList.toggle('sel', n === s.i)); el.querySelectorAll('.wplaces button').forEach((b, n) => b.setAttribute('aria-pressed', n === s.i)); };
    el.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; s.i = +b.dataset.i; el.querySelector('.wout').innerHTML = placeCard(list[s.i]); mark(); };
    mark();
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { el.firstChild.classList.add('in'); io.disconnect(); } }), { threshold: .3 }) : null;
    io ? io.observe(el) : el.firstChild.classList.add('in'); live.push(() => io && io.disconnect());
  }

  /* ---------- icons: drawn in line, a stroke at a time, when their section is reached ---------- */
  const IC = {
    phone: 'M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3zM10.5 18h3',
    class: 'M3 20v-1.500a3.500 3.500 0 0 1 7 0V20M6.500 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM14 20v-1.500a3.500 3.500 0 0 1 7 0V20M17.500 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    tablet: 'M5 3.500h11A1.500 1.500 0 0 1 17.500 5v14a1.500 1.500 0 0 1-1.500 1.500H5A1.500 1.500 0 0 1 3.500 19V5A1.500 1.500 0 0 1 5 3.500zM20.500 6v9l-1 2.500-1-2.500V6z',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.500 2',
    chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3',
    chat: 'M4 5h16v11H10l-4 4v-4H4z',
    people: 'M12 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM5 20a7 7 0 0 1 14 0',
    heart: 'M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z',
    basket: 'M3 9h18l-2 11H5zM8 9l4-6 4 6M9 13v4M12 13v4M15 13v4',
    scale: 'M12 4v16M6 20h12M4 8h16M4 8l-2 6a3 3 0 0 0 6 0zM20 8l-2 6a3 3 0 0 0 6 0z',
    stairs: 'M3 20h5v-4h5v-4h5V8h3M15 4l3-1 1 3',
    road: 'M9 21 11 3M15 21 13 3M12 6v2M12 11v2M12 16v2M4 21h16',
    calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
    globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
    pin: 'M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11zM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    stage: 'M3 5h18v10H3zM8 20h8M12 15v5M8 9l3 2 5-4',
    eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8',
    flag: 'M5 21V4M5 5c4-2 6 2 10 0v8c-4 2-6-2-10 0',
    music: 'M9 18V5l10-2v13M9 18a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0zM19 16a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0z',
    ball: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8l3.500 2.500-1.300 4h-4.400l-1.300-4zM12 3v5M20.500 9.500l-5 1M17.500 19l-3.300-4.500M6.500 19l3.300-4.500M3.500 9.500l5 1',
    code: 'M8 8l-4 4 4 4M16 8l4 4-4 4M13.500 5l-3 14',
    cart: 'M3 4h2l2.500 11h10l2-8H6.500M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM17 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
    settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z',
    tool: 'M14.500 6a4 4 0 0 0 5 5l-9 9a2.100 2.100 0 0 1-3-3l9-9a4 4 0 0 0-2-2z',
    search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500l5 5',
    shield: 'M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2.500 2.500L15.500 10',
    home: 'M3 11l9-7 9 7M5.500 9.500V20h13V9.500M10 20v-6h4v6',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.700.800 1 1.500 1 2.500h6c0-1 .300-1.700 1-2.500A6 6 0 0 0 12 3z',
    loop: 'M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18 3v4h-4M6 21v-4h4',
    book: 'M12 6.500C10 5 7 4.500 4 5v13c3-.500 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.500-6 0-8 1.500zM12 6.500v13',
    star: 'M12 3.500 14.500 9l5.500 1-4 4 1 6-5-3-5 3 1-6-4-4 5.500-1z',
    ask: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 1-1 1.700M12 16.500v.500',
    leaf: 'M5 19c0-9 5-14 15-14 0 10-5 15-14 14M5 19l8-8',
    up: 'M12 20V5M6 11l6-6 6 6',
    hands: 'M12 8a3 3 0 1 0-6 0c0 3 6 6 6 6s6-3 6-6a3 3 0 1 0-6 0M4 16l4 4h8l4-4'
  };
  Object.assign(IC, {
    pen: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4',
    swap: 'M4 8h15l-3.500-3.500M20 16H5l3.500 3.500',
    wind: 'M3 9h11a2.500 2.500 0 1 0-2.500-2.500M3 13h15a2.500 2.500 0 1 1-2.500 2.500M3 17h7a2 2 0 1 1-2 2',
    mail: 'M3.500 6.500h17V18h-17zM3.500 7l8.500 6.500L20.500 7',
    news: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4',
    coin: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM14.500 9.300c-.5-1-1.400-1.400-2.500-1.400-1.400 0-2.500.7-2.500 2 0 2.800 5.200 1.300 5.200 4.200 0 1.300-1.200 2-2.700 2-1.200 0-2.200-.5-2.700-1.500M12 6.500v11',
    cap: 'M2.500 9.500 12 5l9.500 4.500L12 14zM6.500 11.500V16c3 2.500 8 2.500 11 0v-4.500M21 10v5',
    play: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM10 8.500l5.500 3.500L10 15.500z',
    right: 'M9 5l7 7-7 7',
    bee: 'M12 9c2.500 0 4 2.200 4 5s-1.500 6-4 6-4-3.200-4-6 1.500-5 4-5zM8.300 13h7.400M8.300 16.500h7.400M10 9C6 9 3.500 7 4.500 5s5-.5 7 3.500M14 9c4 0 6.500-2 5.500-4s-5-.5-7 3.500'
  });
  const icon = n => IC[n] ? `<span class="gico" aria-hidden="true"><svg viewBox="0 0 24 24"><path pathLength="1" d="${IC[n]}"/></svg></span>` : '';

  /* ---------- a small moving scene at the head of a guide ---------- */
  const bee = (x, y, c = '') => `<g class="bee ${c}" transform="translate(${x} ${y})"><ellipse class="wing" cx="-2" cy="-6" rx="5" ry="3.500"/><ellipse class="wing w2" cx="4" cy="-6" rx="5" ry="3.500"/><ellipse cx="0" cy="0" rx="8" ry="5.500" fill="#FFE200"/><path d="M-2-5v10M3-5v10" stroke="#000C53" stroke-width="2"/><circle cx="6.500" cy="-1" r="1" fill="#000C53"/></g>`;
  const ART = {
    path: () => `<path class="trail" d="M10 70 C60 20 90 100 140 60 S220 20 250 60 310 90 350 30" pathLength="1"/>${[[10, 70], [58, 50], [104, 74], [140, 60], [196, 36], [272, 74], [350, 30]].map(([x, y], i) => `<circle class="stop" cx="${x}" cy="${y}" r="6" style="--i:${i}"/>`).join('')}<g class="fly">${bee(0, 0)}</g>`,
    levels: () => `${[0, 1, 2].map(i => `<rect class="bar lv${i + 1}" x="${70 + i * 80}" y="${68 - i * 22}" width="60" height="${22 + i * 22}" rx="8" style="--i:${i}"/><text x="${100 + i * 80}" y="${84 - i * 11}" text-anchor="middle">G${i + 1}</text>`).join('')}<g class="hop">${bee(100, 50)}</g>`,
    baskets: () => `${[0, 1, 2, 3].map(i => `<path class="bk" d="M${42 + i * 76} 58h52l-6 30h-40z"/><circle class="drop lv${i % 3 + 1}" cx="${68 + i * 76}" cy="20" r="9" style="--i:${i}"/>`).join('')}`,
    world: () => `<circle class="orb" cx="180" cy="50" r="38"/><ellipse class="ring" cx="180" cy="50" rx="38" ry="13"/><ellipse class="ring r2" cx="180" cy="50" rx="13" ry="38"/><circle class="sat" cx="180" cy="50" r="5"/><circle class="sat s2" cx="180" cy="50" r="4"/>${[0, 1, 2].map(i => `<circle class="ping" cx="190" cy="56" r="4" style="--i:${i}"/>`).join('')}<circle cx="190" cy="56" r="4" fill="#FFE200"/>`,
    stairs: () => `${[0, 1, 2, 3].map(i => `<rect class="bar step" x="${60 + i * 62}" y="${74 - i * 17}" width="62" height="${18 + i * 17}" style="--i:${i}"/><text x="${91 + i * 62}" y="${88 - i * 17 + (i * 17) / 2}" text-anchor="middle">Sec ${i > 2 ? '4/5' : i + 1}</text>`).join('')}<g class="climb">${bee(0, 0)}</g>`,
    play: () => `<circle class="bounce" cx="80" cy="30" r="13"/><path class="shade" d="M62 92h36"/><g class="sway"><path class="note" d="M170 78V34l34-8v42"/><circle class="nh" cx="162" cy="78" r="8"/><circle class="nh" cx="196" cy="68" r="8"/></g><path class="pole" d="M270 92V18"/><path class="wave" d="M270 20c18-10 28 10 48 0v30c-20 10-30-10-48 0z"/>`,
    tablet: () => `<rect class="slab" x="110" y="14" width="140" height="74" rx="9"/><path class="ink" d="M128 66c14-30 26 10 40-12s22 4 34-10 20 6 30-8" pathLength="1"/><g class="pen"><path d="M0 0l8-20 6 2-8 20z" fill="#FFE200"/></g>`,
    care: () => `<circle class="pp" cx="140" cy="40" r="11"/><path class="pp" d="M120 86a20 20 0 0 1 40 0"/><circle class="pp" cx="222" cy="46" r="8"/><path class="pp" d="M207 86a15 15 0 0 1 30 0"/><path class="beat" d="M181 44s-11-7-11-15a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 8-11 15-11 15z"/>`
  };
  const art = n => ART[n] ? `<div class="gart a-${n}" aria-hidden="true"><svg viewBox="0 0 360 100" preserveAspectRatio="xMidYMid meet">${ART[n]()}</svg></div>` : '';

  /* ---------- motion that keeps going: numbers that count, flows that pass the light along ---------- */
  function motion() {
    if (!('IntersectionObserver' in window)) return;
    const timers = new Map();
    const io = new IntersectionObserver(es => es.forEach(e => {
      const el = e.target;
      if (el.classList.contains('gstats') && e.isIntersecting) el.querySelectorAll('[data-count]').forEach(b => {
        const full = b.dataset.count, m = full.match(/\d[\d,]*(\.\d+)?/); if (!m || still) return (b.textContent = full);
        const end = parseFloat(m[0].replace(/,/g, '')), dec = (m[1] || '').length ? m[1].length - 1 : 0, t0 = performance.now();
        const tick = now => { const k = Math.min(1, (now - t0) / 1100), v = end * (1 - Math.pow(1 - k, 3)); b.textContent = full.replace(m[0], v.toFixed(dec)); if (k < 1) requestAnimationFrame(tick); else b.textContent = full; };
        requestAnimationFrame(tick); });
      if (el.classList.contains('gflow')) {
        clearInterval(timers.get(el)); const sp = [...el.querySelectorAll('span')]; sp.forEach(x => x.classList.remove('lit'));
        if (e.isIntersecting && !still) { let i = 0; const go = () => { sp.forEach((x, n) => x.classList.toggle('lit', n === i)); i = (i + 1) % sp.length; }; timers.set(el, setInterval(go, 1100)); setTimeout(go, 700); }
      }
    }), { rootMargin: '-8% 0px -12% 0px', threshold: .2 });
    document.querySelectorAll('.gstats,.gflow').forEach(el => io.observe(el));
    live.push(() => { io.disconnect(); timers.forEach(t => clearInterval(t)); });
  }

  /* The four habits and the three pillars, drawn in learn.js */
  function habits(el) { const list = sets().habits || []; if (list.length) LEARN.habits(el, { list, E, live: f => live.push(f), may: () => allowed, allow }); }
  function pillars(el) { el.innerHTML = LEARN.pillars(); }
  const KINDS = { pick, options, mix, globe, sgmap, film, howto, habits, pillars };
  window.WG = {
    html: (name, key) => KINDS[name] ? `<div class="wg wg-${name}" data-wg="${name}" data-key="${E(key || '')}"></div>` : '',
    icon, path: n => IC[n] || '', art, film: getFilm, dur, sub,
    mount() { live.forEach(f => f()); live = []; document.querySelectorAll('[data-wg]').forEach(el => KINDS[el.dataset.wg](el, el.dataset.key)); motion(); recordings(); }
  };
})();
