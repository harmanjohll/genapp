/* Beatty for Parents: the moving parts of a guide.
   A guide line of the form {name} or {name:key} is replaced by one of these, drawn from C.sets in the year's file.
   Nothing a parent taps here is kept: every choice lives on the page and is gone when the page is left. */
(() => {
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const still = !!window.STILL;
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
      set: () => st.map((x, k) => actor('h' + k, 'fa fcard' + (x.end ? ' end' : ''), `${x.end ? '<i class="fnum">&#10003;</i>' : `<i class="fnum">${k + 1}</i>`}${x.w ? `<em>${x.w === 'Parents Gateway' || x.w === 'Singpass' ? `<img src="assets/${x.w === 'Singpass' ? 'singpass' : 'pg'}.png" alt="">` : ''}${E(x.w)}</em>` : ''}<b>${E(x.d)}</b>`)).join('')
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
  let allowed = !still || !window.STILL_OWN && wantsMotion();
  const allow = () => { if (allowed) return; allowed = true; try { if (!window.STILL_OWN) localStorage.setItem(MOVE, '1'); } catch {} document.querySelectorAll('.wplayer').forEach(p => p.classList.add('moving')); document.querySelectorAll('.wfpause.first').forEach(b => { b.classList.remove('first'); b.dispatchEvent(new Event('wake')); }); };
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
    document.querySelectorAll('video.howvid').forEach(v => { v.muted = true; const b = v.parentNode.querySelector('.wfpause'), say = () => { if (b) { b.classList.toggle('off', v.paused); b.setAttribute('aria-label', v.paused ? 'Play the film' : 'Pause the film'); } }; v.onpause = () => { say(); if (!v.dataset.auto && !v.ended) v.dataset.held = 1; delete v.dataset.auto; }; v.onplay = () => { say(); delete v.dataset.held; }; io.observe(v); });
    live.push(() => io.disconnect());
  }
  function howto(el, key) { film(el, 'howto:' + key); }

  /* ---------- where NX301 and NX302 take our students: drawn in places.js ---------- */
  const place = () => ({ home: sets().home, E, may: () => allowed, allow, live: f => live.push(f) });
  function globe(el) { const list = sets().exchanges || []; if (list.length && sets().home) PLACES.globe(el, { ...place(), list, s: ST.globe = ST.globe || { i: -1 } }); }
  function sgmap(el) { const list = sets().attachments || [], m = sets().sgmap; if (list.length && m && sets().home) PLACES.sgmap(el, { ...place(), list, m, s: ST.sgmap = ST.sgmap || { i: -1 } }); }
  /* tuning in: drawn in tunein.js */
  function tunein(el, key) { TUNEIN(el, key, { list: sets().tunein || [], s: ST.tunein = ST.tunein || {}, E, live: f => live.push(f), icon: n => `<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n] || ''}"/></svg>` }); }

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
    tool: 'M20.500 6.500 17 10l-3-3 3.500-3.500a5.500 5.500 0 0 0-7 7L4 17a2.100 2.100 0 0 0 3 3l6.500-6.500a5.500 5.500 0 0 0 7-7z',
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
    head: 'M8.500 21v-3.600C5.900 16 4.300 13.700 4.300 10.900A7.400 7.400 0 0 1 11.700 3.500c4 0 6.900 2.700 7.300 6.300l1.600 3.200c.2.500-.1.900-.6.900H19v2.300a2 2 0 0 1-2 2h-2.500V21M10.200 12.600v-1.400a2.700 2.700 0 1 1 3 0v1.400zM10.600 14.800h2.200',
    hand: 'M17 11V6.500a1.600 1.600 0 0 0-3.200 0M13.800 10.500V4.800a1.600 1.600 0 0 0-3.200 0M10.600 10.500V5.300a1.600 1.600 0 0 0-3.200 0V14M17 9.500a1.600 1.600 0 0 1 3.200 0V14.500a6.500 6.500 0 0 1-6.500 6.500h-1.400c-2.200 0-3.700-.7-5-2L3.600 15.500a1.600 1.600 0 0 1 2.300-2.300L7.400 14.700',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 12v.010',
    group: 'M9 11a3.200 3.200 0 1 0 0-6.400A3.200 3.200 0 0 0 9 11zM3 19.500a6 6 0 0 1 12 0M15.500 4.900a3.200 3.200 0 0 1 0 5.900M17.300 14.200a6 6 0 0 1 3.700 5.300',
    tent: 'M12 5 3 20h18zM12 5l-1.500-2M12 5l1.500-2M12 12l-4 8M12 12l4 8',
    mountain: 'M2.500 19.500 9.500 6l7 13.500zM13.700 14 16.200 9.500l5.300 10h-5M7.200 10.500l2.300 1.700 2.300-1.700',
    school: 'M4 20V10l8-5 8 5v10zM10 20v-5h4v5M12 5V2.500h3.500M7.500 13v.5M16.500 13v.5',
    houses: 'M2.500 20v-7L7 9l4.500 4v7zM11.500 20V9.500L16.500 5l5 4.500V20zM6 20v-3h2v3M15.500 20v-4h2v4',
    compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.800 8.200l-2.300 5.300-5.300 2.300 2.300-5.300z',
    work: 'M3.500 8h17v11.500h-17zM8.500 8V5h7v3M3.500 13h17M12 12v2',
    phone: 'M7.500 3h9v18h-9zM11 18h2',
    lock: 'M5.500 11h13v9.500h-13zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11M12 15v2',
    shirt: 'M9 4 4 6.500 5.500 11 7.500 10.300V20h9v-9.700l2 .7L20 6.500 15 4M9 4c.8 3 5.200 3 6 0',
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
    stairs: () => `${[0, 1, 2, 3].map(i => `<rect class="bar step" x="${60 + i * 62}" y="${66 - i * 14}" width="62" height="${26 + i * 14}" style="--i:${i}"/><text class="fg" x="${91 + i * 62}" y="${77 - i * 14}" text-anchor="middle">${['Grow', 'Goal', 'Glow', 'Go'][i]}</text><text x="${91 + i * 62}" y="${87 - i * 14}" text-anchor="middle">Sec ${i > 2 ? '4/5' : i + 1}</text>`).join('')}<g class="climb">${bee(0, 0)}</g>`,
    play: () => `<circle class="bounce" cx="80" cy="30" r="13"/><path class="shade" d="M62 92h36"/><g class="sway"><path class="note" d="M170 78V34l34-8v42"/><circle class="nh" cx="162" cy="78" r="8"/><circle class="nh" cx="196" cy="68" r="8"/></g><path class="pole" d="M270 92V18"/><path class="wave" d="M270 20c18-10 28 10 48 0v30c-20 10-30-10-48 0z"/>`,
    tablet: () => `<rect class="slab" x="110" y="14" width="140" height="74" rx="9"/><path class="ink" d="M128 66c14-30 26 10 40-12s22 4 34-10 20 6 30-8" pathLength="1"/><g class="pen"><path d="M0 0l8-20 6 2-8 20z" fill="#FFE200"/></g>`,
    care: () => `<circle class="pp" cx="140" cy="40" r="11"/><path class="pp" d="M120 86a20 20 0 0 1 40 0"/><circle class="pp" cx="222" cy="46" r="8"/><path class="pp" d="M207 86a15 15 0 0 1 30 0"/><path class="beat" d="M181 44s-11-7-11-15a6 6 0 0 1 11-3 6 6 0 0 1 11 3c0 8-11 15-11 15z"/>`
  };
  /* NEXUS@BTY has its own logo: the compass, whose needle looks about and settles on its bearing (assets/nexus.svg) */
  const art = (n, line) => n === 'nexus' ? `<div class="gart nexus"><img src="assets/nexus.svg${allowed ? '' : '#still'}" width="522" height="512" alt="The NEXUS compass: Navigation and Exploration, Disciplinary, Understandings and Synergies">${line ? `<p>${E(line)}</p>` : ''}</div>` : ART[n] ? `<div class="gart a-${n}" aria-hidden="true"><svg viewBox="0 0 360 100" preserveAspectRatio="xMidYMid meet">${ART[n]()}</svg></div>` : '';

  /* ---------- motion that keeps going: numbers that count, flows that pass the light along ---------- */
  function motion() {
    if (!('IntersectionObserver' in window)) return;
    const timers = new Map();
    const io = new IntersectionObserver(es => es.forEach(e => {
      const el = e.target;
      if (el.classList.contains('gstats') && e.isIntersecting) el.querySelectorAll('[data-count]').forEach(b => {
        const full = b.dataset.count, m = full.match(/\d[\d,]*(\.\d+)?/); if (!m || still || /\d[ap]m$/.test(full)) return (b.textContent = full);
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
  /* What NEXUS grows: the three in our mission, with the school's own drawings, on one orbit */
  const GROW = {"think": "M31.5 44.4L31 44.2L30.6 43.7L30.9 42.3L30.7 41.4L29.2 40.9L28.3 40.2L27.2 38.7L26.2 36.9L25.6 35.3L25.8 33.3L25.5 31.8L24.9 30.8L23.4 29.5L23 28.8L22.8 26.7L22.9 17.5L22.6 16.3L21.8 15.3L19.6 14.2L17.5 13.7L16.3 13.3L12 12.1L8.5 12.1L6.7 12.7L4.7 13L4.2 12.9L3.9 12.5L4 11.8L4.3 11.4L5.5 11L10 10.7L14.5 10.7L15.6 7.7L16.1 4.5L15.7 -1.1L15 -4.3L14.6 -10.7L13.7 -13.4L11 -19.2L10.6 -21.2L9.7 -24L7.7 -27.7L5.8 -30L4.7 -30.9L3.3 -31.7L1.7 -32L-4.7 -31.9L-8.7 -32.3L-10.8 -33.4L-11.9 -34.3L-14 -36.8L-15.2 -37.9L-16.8 -38.4L-18.2 -38.3L-21 -37.9L-23 -37L-23.8 -35.9L-24.7 -33.3L-24.9 -31.7L-24.8 -30.7L-23.4 -29.2L-22.9 -27.5L-22.2 -26.8L-21 -24.7L-21.2 -23.6L-21.7 -23.4L-22.9 -24.3L-23.4 -25.7L-24.2 -26.4L-25.3 -28.4L-26.1 -29.3L-26.5 -30.5L-26.4 -33.5L-25.4 -36.7L-24.8 -37.7L-23.4 -38.8L-20.7 -39.8L-18.5 -40.2L-16.8 -40.3L-15.3 -40.1L-14.5 -39.7L-13.5 -38.8L-10.7 -35.6L-9.2 -34.4L-6.3 -33.7L1.3 -33.8L2.7 -33.7L6.2 -32L8 -30.2L8.8 -28.9L10.9 -25.3L11.7 -23.3L13.3 -17.7L14.9 -14.8L16.6 -10L16.6 -5.7L17 -3.7L17.3 -0.5L17.9 1.7L18 4.2L17.9 5.5L17.4 7L16.7 10.7L17.3 11.6L19.3 12.1L20.3 12.6L21.8 13.1L24.1 15.3L24.9 18L25 27.2L25.2 27.7L26.7 29.2L27.1 30L27.3 31.5L27.8 32.5L28.2 36.4L29 37.5L30.3 38.7L32.7 40.1L33.1 41L33.1 42.3L32.8 43.4L32.5 43.8zM-12.5 -23L-13.5 -23.2L-13.8 -23.7L-13.3 -24.5L-12.7 -26.8L-11.9 -31.2L-11.7 -31.6L-11 -31.7L-10.3 -31.2L-10.1 -30.3L-10.7 -28.7L-11.3 -25.2L-12.1 -23.3zM-2.3 40.2L-4.5 40.3L-6 40.1L-6.8 39.6L-7.7 38.2L-7.7 37.3L-6.9 35.8L-6.1 35L-3 32.5L-1.9 29.8L-1.9 28.2L-2.4 25.7L-3.5 23.6L-4.4 22.3L-5.4 21.2L-10.7 16.5L-15.7 11.1L-16.7 10.8L-18.3 11.8L-20.3 12.7L-20.9 12.7L-22.7 11.7L-24.8 10.2L-25.7 9.2L-26 8.2L-25.8 6.9L-24.8 4.2L-23.8 2.6L-20.3 -0.9L-16.8 -2.9L-15.3 -3.5L-9.5 -6.3L-8.1 -7.2L-7.8 -7.7L-8.3 -8.5L-9.5 -9L-9.8 -8.7L-9.9 -7.5L-10.7 -7.3L-11.8 -8.2L-12.8 -9.5L-14 -11.5L-14.9 -13.7L-15.6 -16L-15.4 -16.8L-14.1 -18.5L-13.9 -19.7L-14.5 -20.4L-15.2 -20.8L-16.7 -21.2L-17.6 -21.7L-18.6 -21.7L-19.9 -20.8L-20.5 -19.8L-20.7 -17.3L-19.8 -14.6L-18.3 -12.6L-17.3 -10.5L-16.3 -7.7L-15.9 -5.5L-16.5 -4.5L-17 -4.7L-17.8 -5.9L-18.4 -8.3L-19.1 -9.7L-19.3 -10.7L-20 -11.5L-20.5 -12.7L-22.2 -15.3L-22.4 -19.7L-22 -21.5L-20 -22.9L-18.2 -23.4L-16.5 -23.1L-13.5 -22L-12.2 -20.7L-12 -19.5L-12.3 -18.2L-13.4 -16.5L-13.7 -15.5L-12.9 -13.3L-11.7 -10.9L-10.5 -9.6L-10.2 -9.8L-9.9 -10.8L-9.3 -11L-8.5 -10.8L-6.7 -9.3L-5.5 -9L-4.5 -9.7L-4 -10.7L-4.2 -13.8L-4.1 -16.3L-3.9 -17.2L-3.3 -18.3L-3.2 -19.5L-3.4 -20.7L-4.2 -22.3L-4.6 -24.2L-4.1 -26.2L-3.8 -26.6L-3.5 -26.8L-2.9 -26.7L-2.5 -26.2L-2.4 -25.5L-2.8 -24.5L-2.8 -23.5L-1.9 -21.7L-1.4 -19.7L-1.5 -18.7L-2.1 -16.7L-2.4 -15L-2.5 -13.3L-2.1 -10.7L-2.4 -9.7L-3.5 -8.3L-7.6 -5.3L-11.5 -3.3L-17.2 -0.9L-18.8 0.2L-22.8 4.3L-23.9 6L-24.1 7.7L-23.8 8.7L-21.4 10.5L-20.5 10.8L-19.6 10.5L-18.4 9.7L-18.3 9.3L-18.7 8.5L-18.6 8.2L-16 4L-15.1 3L-13.9 2.2L-10.8 1.1L-7.3 0.5L-0.8 -2.3L0.8 -3.3L1.8 -4.3L2.5 -6L3.3 -11.2L4.1 -14L6.6 -19.5L7.3 -22.7L8.2 -23.2L8.8 -23L9 -22.2L8.8 -20.8L7.8 -18L5.2 -11.5L4.7 -8.2L3.9 -4.7L2.8 -2.8L0.8 -1.2L-6.2 1.9L-11.8 3.1L-13.7 4.1L-14.8 5.3L-15.3 6.5L-15.9 7.3L-16.2 8.2L-16.1 8.5L-15.1 9.2L-9.8 14.9L-6.9 17.7L-5.2 19.1L-3.2 21.1L-2.3 22.2L-1.3 24L-0.3 26.4L-0 28.8L-0.3 31.5L-1.5 33.5L-5.7 37L-5.9 37.7L-5.5 38.3L-4 38.8L-2.8 38.7L1.6 36.7L4.8 34.7L6 33.7L7.6 31.7L8.1 30.3L7.8 29.3L6.2 28.1L5.2 26.8L4.2 24.8L2.1 19.2L0.7 14.3L0.2 13.4L-0.3 11.9L-1.3 10.1L-2.8 8.3L-4 7.3L-5.6 6.5L-5.8 5.7L-5.5 5.2L-4.3 5.2L-2.6 6.2L-1.3 7.2L0.7 10L2.1 13.3L5.2 23L7.2 26.5L8.2 27.5L9.2 28L9.7 28.5L10 29.7L9.8 31L8.8 33.2L7.7 34.7L3.2 37.8L-1 39.8zM7.2 -0.5L5.5 -0.5L4.2 -1.1L3.8 -1.5L3.9 -2.2L4.2 -2.6L4.5 -2.7L5.3 -2.3L6.5 -2.2L9.3 -2.8L9.9 -2.3L10.1 -1.7L9.8 -1.2zM-11.3 43.5L-11.8 43.5L-12.8 42.8L-13.1 42.2L-12.9 41L-11.3 37.3L-11.3 34.5L-11.6 33.3L-12.5 31.4L-13.5 30.3L-23 21L-25.3 18.2L-26.1 17.7L-28 15.8L-28.8 14.3L-29.8 11.3L-29.6 9L-29.3 8.2L-28.7 7.6L-28 7.7L-27.3 8.2L-27.4 8.7L-27.9 9.5L-28.1 10.8L-27.8 12.3L-26.7 14.5L-25.7 15.7L-24.2 17L-17.9 23.7L-12.2 29L-11.3 30.2L-10.3 32L-9.4 35L-9.4 36.7L-10 39.5L-10.8 41.2L-10.8 42.8zM-3.3 31.5L-5 30.8L-6.2 29.8L-8.7 27.5L-10 25.9L-11 24.5L-13.4 19.2L-15.5 16.3L-17.1 14.8L-17.2 14.2L-16.9 13.7L-16.3 13.6L-15.5 14L-13.3 16.2L-11.3 19.3L-9.8 23L-8.8 24.6L-6.8 26.9L-3 30.2L-2.8 30.8L-3 31.3z", "learn": "M23.2 40.5L-9.7 40.5L-10.7 40.1L-11.1 39.7L-12.3 36.2L-14.4 32.3L-15.5 31.2L-16.5 30.6L-17 30.6L-19.1 31.2L-20.5 31.8L-22.3 32.2L-24.3 32.9L-25.8 33.1L-27.3 33.7L-29 33.9L-30.4 33.7L-32 32.8L-33 31.7L-33.9 29.8L-34.2 27.8L-33.9 24.5L-34.1 23.8L-34.3 23.3L-35.4 22.7L-36.3 21.7L-36.8 20.5L-36.5 19.3L-37.2 18.3L-37.9 17.7L-38.1 17.2L-38 15.5L-37.3 14.5L-37 13.7L-36.9 12.3L-37.9 11.3L-39.2 10.7L-40.7 9.5L-41.7 7.7L-41.7 7.2L-41 5.2L-37.5 0.5L-34.2 -5.3L-34.1 -6.7L-35.9 -8.5L-36.8 -10.3L-36.9 -11.5L-34.3 -18.3L-34 -20.5L-33.4 -21.7L-32.9 -23.5L-32 -25.7L-30 -28.8L-27 -32.2L-24.8 -33.9L-21 -35.9L-18 -37L-14.5 -37.9L-10.7 -38.4L-8.5 -39L-1.5 -39.7L1.7 -39.7L3.2 -39.4L3.9 -39L4.2 -38.3L4 -37.3L3.3 -36.8L-1.7 -36.8L-4.7 -36.3L-10.5 -35.8L-11.7 -35.3L-14.7 -34.9L-18.3 -33.9L-19.5 -33.2L-20.8 -32.9L-22.8 -31.8L-25.8 -29.3L-27.8 -26.9L-29.8 -23.5L-30.8 -20.9L-32.2 -15.5L-32.8 -14.5L-33.9 -11.5L-33.8 -10.5L-32.2 -9L-31.3 -7.7L-31 -6.5L-31.1 -5.2L-32.3 -2.6L-34.3 0.8L-38 6L-38.6 7.3L-37.2 8.5L-36 9.1L-35.1 9.8L-34.1 11L-33.9 12.3L-34 14.2L-34.2 14.7L-34.8 15.5L-34.9 16.3L-33.1 18.2L-33.2 20.5L-32.3 21.2L-31.2 22.7L-31 24.2L-31.2 27.2L-31.1 28.5L-30.8 29.6L-29.8 30.7L-29.2 30.9L-28 30.8L-25.3 30L-23.5 29.7L-8.7 24.6L-6.8 23.5L-5.5 22.4L-5 21.5L-4.8 20.3L-4.1 19.3L-3.7 19L-3.2 19L-2.3 19.4L-2 20.2L-2 20.8L-2.2 22.5L-3.6 24.5L-5 25.7L-6.5 26.7L-8.8 27.8L-12.7 29L-13 29.3L-12.8 30L-11.2 32.2L-10.2 33.8L-8.7 37.6L-7.5 37.8L20.5 37.6L20.7 37.3L20.7 36.7L19.1 33.5L18 30.2L17.6 27.7L17.1 26L16.7 21.2L17.1 15.2L18 11.8L19.1 9.3L21.1 6L23.7 2.7L25.7 -0.5L26.6 -2.5L27.2 -4.7L28 -5.8L28.3 -6L29.5 -5.9L29.9 -5.3L30.1 -4.5L29.8 -2.9L28.7 0L27.7 1.8L25.7 4.7L24.3 6.3L22.2 9.5L21.7 10.8L21.2 11.7L20.3 14.2L20 16L19.6 20L20.3 27.2L20.8 28.8L21.1 30.7L21.7 31.8L22.2 33.5L24.8 38L24.9 39.5L24.5 39.9zM8.2 8.5L4.7 8.6L3 7.8L2.1 6.3L1.5 3.1L1 2.3L0.5 2L-0.5 1.8L-1.5 2L-4.3 3.8L-6.2 4L-7.2 3.7L-10.1 0.8L-10.6 -0.7L-10.4 -1.7L-10 -2.8L-9.3 -3.5L-8.2 -5.3L-8.3 -6.6L-9.1 -7.7L-9.5 -8L-11.9 -8.3L-14.1 -9.3L-15 -10.7L-15.1 -14L-14.8 -15.5L-13.7 -16.8L-9.3 -18L-8.7 -18.5L-8.3 -19.1L-8.3 -20.7L-10 -23.2L-10.5 -24.5L-10.5 -25.5L-10.1 -26.7L-7.8 -29L-6.7 -29.8L-5.8 -30L-4.5 -29.8L-1 -27.5L-0.3 -27.5L1.5 -28.7L2.2 -32.4L3.2 -33.8L3.7 -34.1L5 -34.3L8.3 -34.4L10.2 -35.9L11.5 -36.2L12.7 -35.9L15 -34.3L16 -34.3L16.8 -35.2L17.1 -37L18 -38.8L19.5 -39.7L22.3 -39.7L23.8 -39.1L24.8 -37.8L25.3 -35.3L25.9 -34.5L26.3 -34.2L27.5 -34.5L29.7 -36L30.8 -36.1L31.7 -36L34 -34L34.7 -33.2L34.9 -32.5L34.8 -30.9L33.2 -28.4L33 -27.7L33.2 -27.2L34.3 -26.3L36.5 -26L37 -25.8L38 -24.8L38.6 -23.2L38.5 -20.8L37.8 -19.3L36 -18.3L34 -18L33.5 -17.7L33.1 -17L33.2 -16.1L34.8 -13.6L35 -12.5L34.7 -11.3L32.7 -9.2L31.3 -8.3L30.2 -8.3L27.5 -9.8L26.7 -9.1L25 -8.5L22.1 -7.8L21.2 -6.7L21 -5.7L21.2 -5.1L22.8 -2.8L23.4 -1.3L23.4 -0.5L22.8 0.9L20 3.7L18.8 4.1L17.2 3.8L14.2 1.9L13.3 1.8L12.2 2.1L11.2 3.5L10.7 6.5L9.7 7.8zM30.7 -11.5L31.7 -12.2L31.9 -12.7L31.6 -13.5L30.1 -15.5L29.9 -16.3L30 -17.2L30.7 -18.3L31 -19.7L31.3 -20L32.8 -20.8L35.3 -21.3L35.6 -21.7L35.8 -22.3L35.7 -22.8L35.3 -23.1L32.2 -24L31.4 -24.3L30 -27.2L29.9 -28L30 -28.8L31.8 -31.5L31.5 -32.4L31 -32.9L30.3 -33L27.7 -31.2L26.8 -31L26 -31.2L25 -31.8L23.7 -32.2L23.2 -32.7L22.8 -33.3L21.9 -36.5L21.6 -36.8L21.2 -36.9L20.5 -36.8L20.1 -36.5L19.6 -33.8L18.7 -32.3L17.2 -31.8L16 -31.2L15.3 -31L14.5 -31.2L12 -32.9L11.5 -33L11.1 -32.8L10.9 -32.3L10.9 -31.5L11.3 -29L11.8 -28.3L13.2 -27.5L13.8 -27.5L17.5 -29.8L21 -30.3L22.5 -30.2L24 -29.9L25.8 -29L26.9 -28L27.8 -27L28.7 -25.5L29.2 -22.7L28.8 -19.3L27.7 -17.3L27.2 -16.8L27.2 -16.3L27.8 -15.3L27.9 -13.7L28.1 -13.2L30.2 -11.6zM-27.2 -16.1L-28.2 -16.1L-28.9 -16.5L-29.2 -17.5L-29 -18.4L-28 -21.7L-27 -23.7L-24.9 -26.7L-23.9 -27.8L-22.7 -28.9L-21.2 -29.9L-19 -31L-16 -32L-13.7 -32.5L-12.8 -32.4L-12.2 -32.1L-11.9 -31.7L-11.9 -31L-12 -30.5L-12.3 -30.1L-14 -29.4L-16.6 -28.8L-17.5 -28.3L-18.8 -27.9L-20.7 -26.8L-21.8 -25.8L-22.8 -24.7L-24.8 -21.7L-25.8 -19.1L-26.3 -16.8L-26.7 -16.3zM7.4 5.7L7.7 5.5L7.9 5L9.2 0.4L11.7 -0.9L13.3 -1.4L14.5 -1.3L16.7 0L17.5 0.7L18.2 1L18.8 0.8L19.5 0.3L20.2 -0.5L20.2 -1.2L19.7 -2.3L18 -4.7L17.8 -5.7L18 -6.8L18.6 -7.7L19.1 -9.3L19.4 -9.8L20.3 -10.4L21.8 -10.9L24.5 -11.3L24.8 -11.8L25 -13.2L24.8 -14L24.3 -14.5L20.3 -15.3L19.1 -16.5L18.7 -18L17.9 -19.3L17.8 -20.5L18.1 -21.3L20.3 -24.5L20.2 -25L19.7 -26L18.7 -26.9L18.2 -26.9L14.5 -24.4L13.8 -24.2L13.2 -24.3L9.2 -26.2L8.9 -26.7L7.8 -31L7.2 -31.4L5.8 -31.4L5.3 -31.3L4.9 -30.7L3.8 -26.3L-0.3 -24.3L-1 -24.2L-1.7 -24.4L-5.3 -26.9L-5.9 -26.8L-7 -25.8L-7.4 -25L-7.4 -24.5L-5.1 -21L-5 -20.2L-5.2 -19.2L-5.8 -18L-6.2 -16.5L-7.2 -15.5L-7.8 -15.2L-9.8 -14.9L-11.5 -14.5L-12 -13.9L-12.1 -13L-12 -11.8L-11.7 -11.3L-8.5 -10.8L-7 -10.1L-6.3 -9.3L-5.8 -7.8L-5.2 -6.7L-5 -5.7L-5.2 -4.5L-6.8 -2.3L-7.4 -1L-7.4 -0.5L-6.4 0.5L-5.8 0.9L-5.2 0.9L-2.4 -1L-1.2 -1.4L-0.5 -1.5L1.2 -0.9L3.1 0L3.7 0.5L5.1 5.5L5.7 5.7zM23.5 -17.8L24.7 -18.3L25.7 -19.4L26.5 -21.5L26.6 -22.2L26.4 -23.3L25.7 -25L23.9 -26.8L23.3 -27L23.1 -26.8L23 -26.5L23.4 -25.3L23.4 -24.5L22.8 -23.1L21.7 -21.3L21.2 -20.8L21 -20L21.2 -19.1L21.8 -18.3L22.5 -17.9zM7 -3.5L6 -3.4L3 -4.1L1 -5.2L-0.9 -7L-1.8 -8.3L-2.9 -11.2L-3 -14.7L-1.8 -17.5L-1 -18.8L1.2 -20.8L4.2 -22.1L6.3 -22.3L8.7 -22.1L11.5 -20.9L12.8 -19.9L14.7 -17.5L15.8 -14.5L15.8 -11.3L14.8 -8.5L13.9 -7.2L12 -5.3L10.4 -4.3zM6.9 -6.3L7.8 -6.5L9.7 -7.2L11.5 -8.8L12.7 -10.8L12.9 -13.7L12.5 -15.4L11.7 -16.8L10.7 -17.9L9.3 -18.9L7.2 -19.4L6 -19.4L3.5 -18.8L2.1 -17.8L1.2 -16.9L0.1 -15L-0.1 -12.2L0.3 -10.5L1.2 -9L2 -8.2L3 -7.3L4.9 -6.5zM6.5 -11.5L5.3 -12.1L5 -12.7L5.3 -13.8L6.3 -14.2L7.5 -13.8L7.8 -13L7.7 -12.2zM-29.3 -10.2L-30.2 -10.3L-30.8 -11L-31 -11.5L-30.8 -12.2L-30.1 -12.8L-29.7 -13L-28.8 -12.7L-28.3 -12.2L-28.2 -11.7L-28.4 -11z", "give": "M25.2 27.3L14.5 27.4L13.6 26.7L13.4 25.7L13.9 25L14.8 24.7L23.5 24.6L25 23.8L25.8 22.8L26 21.5L26 9.3L27 8.3L28.7 7.8L29.7 7L30.6 5.2L30.7 -10.3L30.5 -11.3L29.3 -12.9L26.7 -13.9L25 -14.3L24.2 -14.3L22.2 -13.5L21 -13.4L19.7 -13.5L17.2 -14.3L15 -14L14.3 -13.7L13.1 -12.7L13.2 -7.8L12.9 -6.7L12.5 -6.2L11.3 -6.1L10.8 -6.5L10.3 -7.7L10.4 -13.3L9.9 -15L8.7 -16.1L6.5 -16.9L4.2 -17.5L0.2 -16.4L-4.5 -17.5L-6.9 -16.8L-9.2 -15.9L-10 -15L-10.5 -13.5L-10.5 -7.5L-11 -6.5L-11.7 -6.1L-12.7 -6.2L-13 -6.7L-13.3 -7.8L-13.3 -12.5L-13.5 -13L-14.8 -13.9L-16.8 -14.3L-17.8 -14.2L-19.8 -13.5L-21.5 -13.4L-24.5 -14.3L-25 -14.3L-26.8 -13.9L-29.2 -13.1L-30 -12.4L-30.7 -11.3L-30.9 -10.3L-30.8 4.8L-30.7 5.5L-29.8 7L-28.8 7.8L-27.2 8.3L-26.2 9.3L-26.2 21.2L-25.9 22.8L-25 24L-23.5 24.6L-14.7 24.7L-13.7 25.3L-13.2 26.3L-13.5 26.8L-14.7 27.4L-24.8 27.4L-25.7 27.2L-26.7 26.8L-27.8 25.8L-28.8 24.1L-29.1 23.3L-29.2 11.7L-29.5 11.2L-31.7 9.7L-32.7 8.6L-33.6 6.3L-33.7 -12.2L-33 -13.7L-31.7 -15L-30.6 -15.8L-29.5 -16.3L-28.5 -16.5L-28 -17L-27.8 -18.5L-28.4 -20.8L-28.4 -22.2L-27.7 -24.5L-26.2 -26.7L-24.7 -27.9L-22.8 -28.8L-22.2 -28.9L-19.5 -28.8L-17.3 -27.8L-16 -27L-14.6 -25.5L-13.9 -23.5L-13.7 -22.2L-13.7 -19.2L-14.2 -17.5L-13.8 -16.7L-13.3 -16.5L-12.3 -16.9L-10.3 -18.8L-7.8 -19.6L-7.3 -20L-7 -21.5L-7.9 -23.7L-7.7 -26.7L-6.1 -29.7L-5 -30.8L-1.5 -32.7L0.2 -32.8L1.3 -32.6L4.5 -31L5.7 -29.9L6.7 -28.2L7.7 -25.8L7.7 -23.3L6.9 -21.5L7.1 -20.2L8 -19.5L10.2 -18.8L11.8 -17.2L13 -16.6L13.7 -16.7L14 -17.5L13.6 -19L13.6 -22.8L14.3 -25.2L15.9 -27L17 -27.8L19.3 -28.8L22 -28.9L22.7 -28.8L24.5 -27.9L26 -26.7L27.5 -24.6L28.2 -22.3L28.2 -20.8L27.8 -19.5L27.6 -18.2L27.8 -17.2L28.3 -16.5L30.7 -15.7L32.7 -13.8L33.4 -12.5L33.5 6.2L32.6 8.5L31.5 9.7L30.5 10.5L29.3 11.1L29 11.5L28.9 12.7L28.9 23.5L27.7 25.8L26.6 26.7zM0.7 -19.3L2.5 -20.2L3.7 -21.5L4.4 -23.8L4.5 -24.8L3.7 -27.3L2.5 -28.6L1.5 -29.2L-0.5 -29.4L-2.3 -28.9L-3.7 -27.6L-4.2 -26.7L-4.6 -24.3L-4 -21.8L-2.8 -20.3L-0.8 -19.3zM-19.9 -16.3L-18.3 -17.2L-17.3 -18.5L-16.8 -20.5L-16.8 -21.8L-17.3 -23.7L-18.3 -24.9L-20.3 -25.8L-21.5 -25.8L-23.7 -24.8L-24.8 -23.2L-25.1 -21.7L-25 -19.7L-23.8 -17.6L-23.2 -17.1L-21.7 -16.2zM21.7 -16.3L23.5 -17.4L24.7 -19.1L24.9 -20.5L24.9 -22.5L24.7 -23.1L23.5 -24.8L21.7 -25.7L20.5 -25.8L18.3 -25L17.2 -23.7L16.8 -22.5L16.6 -20.5L17.1 -18.5L18.2 -17.2L19.8 -16.3L20.7 -16.2zM0.7 29.9L-0.5 30L-1.5 29.5L-2.8 28.3L-5.7 26.4L-7.7 24.7L-14.8 17L-16.9 13.7L-17.2 12.3L-17.8 11.2L-18.2 7.7L-18.1 5.2L-17.8 3.3L-16.9 1.2L-15.7 -0.4L-14.2 -1.8L-12.8 -2.8L-10.7 -3.8L-7.5 -4.3L-4.5 -4L-3.7 -3.8L-1.7 -2.8L-0.8 -2.1L0 -2L0.7 -2.1L1.5 -2.8L4.2 -4L7.2 -4.3L10.3 -3.9L12.6 -2.8L14.7 -1.3L16.7 1.1L17.7 3.3L18 6.7L17.8 10.3L16.8 13.5L15.7 15.5L12.5 19.5L9.7 22.2L7.6 24.7L5.5 26.5L4.3 27.1L3.8 27.7L2.8 28.2zM0.5 26.2L2.6 24.7L6 21.8L10.4 17.5L12.7 14.8L13.8 13L15 10L15.2 7L14.7 3.7L13.7 1.8L11.8 0L10.2 -1L8 -1.4L6.5 -1.5L4 -1L2.2 0.1L0.6 1.7L0 1.8L-0.8 1.7L-2.3 0.1L-4.5 -1.1L-7.2 -1.5L-10.3 -0.9L-12 0L-13.1 1L-14 2L-14.9 3.7L-15.3 5.5L-15.4 7.5L-14.9 11L-13.8 13.3L-12.9 14.8L-11.1 17L-8.6 19.5L-4 23.7L-1.3 25.8L-0.5 26.2z"};
  function grows(el) { el.innerHTML = `<ul class="wgrows">${(sets().grows || []).map((x, i) => `<li style="--i:${i}"><span aria-hidden="true"><svg viewBox="-46 -52 92 104"><path fill-rule="evenodd" d="${GROW[x.id] || ''}"/></svg></span><div><h4>${E(x.name)}</h4><p>${E(x.be)}</p><p class="to">${E(x.become)}</p></div></li>`).join('')}</ul>`; }
  const KINDS = { pick, options, mix, globe, sgmap, film, howto, habits, pillars, tunein, grows };
  window.WG = {
    html: (name, key) => KINDS[name] ? `<div class="wg wg-${name}" data-wg="${name}" data-key="${E(key || '')}"></div>` : '',
    icon, path: n => IC[n] || '', art, film: getFilm, dur, sub,
    mount() { live.forEach(f => f()); live = []; document.querySelectorAll('[data-wg]').forEach(el => KINDS[el.dataset.wg](el, el.dataset.key)); motion(); recordings(); }
  };
})();
