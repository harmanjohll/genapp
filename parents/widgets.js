/* Beatty Parents' Space: the moving parts of a guide.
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

  const KINDS = { pick, options, mix, globe, sgmap };
  window.WG = {
    html: (name, key) => KINDS[name] ? `<div class="wg wg-${name}" data-wg="${name}" data-key="${E(key || '')}"></div>` : '',
    mount() { live.forEach(f => f()); live = []; document.querySelectorAll('[data-wg]').forEach(el => KINDS[el.dataset.wg](el, el.dataset.key)); }
  };
})();
