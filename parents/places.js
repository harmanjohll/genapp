/* Where NX301 and NX302 take our students: a globe with real relief, and a map of Singapore that leans in.
   The look is the Open House show's, The Beatty Experience: a gold world on a navy sea, a coloured route for each place, names on leader lines.
   The earth is Natural Earth relief (public domain), in gold, wrapped on a sphere; where a device cannot draw it, coastlines stand in.
   Both tour their places on their own until a parent taps or turns them. The words and the places come from sets in the year's file. */
(() => {
  const D = Math.PI / 180, NAVY = '#000C53', YEL = '#FFE200';
  const cl = v => Math.max(0, Math.min(1, v)), ease = v => (v = cl(v)) * v * (3 - 2 * v), mix = (a, b, u) => a + (b - a) * u;
  const crest = new Image(); crest.src = 'assets/crest.png';

  /* What the globe and the map share: chips, a card for each place in one steady space, and the tour. */
  function shell(el, { list, s, E, may, allow, live, stage, hint, go }) {
    el.innerHTML = `<div class="wplace"><div class="wstagebox">${stage}<button type="button" class="wfpause wtour" data-tour></button></div>
      <div class="wplaces">${list.map((x, i) => `<button type="button" data-i="${i}"><i style="background:${E(x.col)}"></i>${E(x.short)}</button>`).join('')}</div>
      <div class="wout"><p class="whint">${hint}</p>${list.map(x => `<div class="wcard"><small>${E(x.code || x.kind || '')}</small><h4>${E(x.name)}</h4><p>${E(x.what)}</p>${x.who ? `<p class="wwho">${E(x.who)}</p>` : ''}</div>`).join('')}</div></div>`;
    const btn = el.querySelector('[data-tour]'), out = el.querySelector('.wout'); let timer = 0, vis = false, raf = 0;
    if (s.on == null) s.on = may();
    const mark = () => { [...out.children].forEach((c, n) => c.classList.toggle('on', n === Math.max(0, s.i + 1))); el.querySelectorAll('.wplaces button').forEach((b, n) => b.setAttribute('aria-pressed', n === s.i)); };
    const label = () => { btn.classList.toggle('off', !s.on); btn.setAttribute('aria-label', s.on ? 'Pause the tour' : 'Tour the places'); };
    const choose = i => { s.i = i; s.t = performance.now(); mark(); go(i); };
    const next = () => { clearTimeout(timer); if (s.on && vis) timer = setTimeout(() => { choose((Math.max(-1, s.i) + 1) % list.length); next(); }, s.i < 0 ? 1600 : 6500); };
    const hold = () => { s.on = false; clearTimeout(timer); label(); };
    el.onclick = e => { if (e.target.closest('[data-tour]')) { if (s.on) return hold(); allow(); s.on = true; out.removeAttribute('aria-live'); label(); choose((Math.max(-1, s.i) + 1) % list.length); return next(); }
      const b = e.target.closest('[data-i]'); if (b) { hold(); out.setAttribute('aria-live', 'polite'); choose(+b.dataset.i); } };
    mark(); label();
    const run = f => { const loop = now => { if (!vis) return void (raf = 0); f(now); raf = requestAnimationFrame(loop); }, set = v => { vis = v; if (v && !raf) raf = requestAnimationFrame(loop); next(); };
      f(performance.now()); if (!('IntersectionObserver' in window)) return set(true);
      const io = new IntersectionObserver(es => set(es[es.length - 1].isIntersecting), { threshold: .15 }); io.observe(el.querySelector('.wstagebox')); live(() => { io.disconnect(); vis = false; clearTimeout(timer); cancelAnimationFrame(raf); }); };
    return { choose, hold, run, speak: () => out.setAttribute('aria-live', 'polite') };
  }

  /* ---------- the globe ---------- */
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;uniform vec2 c;uniform float R,k;uniform vec2 ll;uniform sampler2D t;
    void main(){vec2 q=(gl_FragCoord.xy-c)/R;float r=length(q);vec3 L=normalize(vec3(-.55,.55,.75));
      float side=.55+.45*dot(normalize(q+1e-5),normalize(vec2(-.7,.7)));
      vec3 halo=vec3(1.,.86,.25)*exp(-max(r-1.,0.)*11.)*.42*side;
      if(r>1.012){float a=clamp(exp(-(r-1.)*11.)*.42*side,0.,1.);gl_FragColor=vec4(halo,a);return;}
      float z=sqrt(max(0.,1.-r*r));vec3 n=vec3(q,z);float sp=sin(ll.y),cp=cos(ll.y);
      float y=n.y*cp+n.z*sp,zz=n.z*cp-n.y*sp;float lat=asin(clamp(y,-1.,1.)),lon=ll.x+atan(n.x,zz);
      vec2 uv=vec2(fract(lon/6.2831853+.5),.5-lat/3.14159265);vec3 e=texture2D(t,uv).rgb;
      float sea=smoothstep(.06,.22,e.b-max(e.r,e.g*.86));float d=max(dot(n,L),0.);
      vec3 col=mix(vec3(.05,.12,.44),e,k)*(.40+.68*pow(d,.8));
      col+=sea*k*vec3(.55,.68,1.)*pow(max(dot(reflect(-L,n),vec3(0.,0.,1.)),0.),18.)*.30;
      col=mix(col,vec3(1.,.88,.35),pow(1.-z,5.)*.75*side);
      float edge=smoothstep(1.,1.-2.2/R,r);gl_FragColor=vec4(mix(halo,col,edge),1.);}`;
  let EARTH = null, LAND = null;
  function globe(el, o) {
    const { list, home, s, may } = o, H = { lon: 122, lat: 14, z: 1 }, v = { ...H, to: { ...H }, drag: null };
    const api = shell(el, { ...o, stage: '<canvas class="wearth" aria-hidden="true"></canvas><canvas class="wover" role="img" aria-label="A globe showing where NX301 exchanges take place"></canvas>', hint: 'Tap a place. Turn the globe with a finger.', go: i => { v.to = aim(i); if (!may()) Object.assign(v, v.to); } });
    const [ge, cv] = el.querySelectorAll('canvas'), cx = cv.getContext('2d'); let W = 0, HH = 0, R = 0, dpr = 1, k = 0, tex = false, last = 0;
    const V = p => [Math.cos(p.lat * D) * Math.cos(p.lon * D), Math.cos(p.lat * D) * Math.sin(p.lon * D), Math.sin(p.lat * D)], hv = V(home), pv = list.map(V), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const gap = list.map((_, i) => Math.acos(Math.max(-1, Math.min(1, dot(hv, pv[i])))) || 1e-6);
    // looking from above the middle of the journey, close enough to fill the frame with it
    function aim(i) { if (i < 0) return { ...H }; const m = [0, 1, 2].map(n => hv[n] + pv[i][n]), q = Math.hypot(...m); return { lon: Math.atan2(m[1], m[0]) / D, lat: Math.max(-22, Math.asin(m[2] / q) / D - 9), z: Math.max(1, Math.min(1.7, .58 / Math.sin(Math.min(1.5, gap[i] / 2 + .12)))) }; }
    if (s.i >= 0) Object.assign(v, aim(s.i), { to: aim(s.i) });
    /* the earth */
    const gl = ge.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); let U = null;
    if (gl) try {
      const pr = gl.createProgram(); [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([t, src]) => { const h = gl.createShader(t); gl.shaderSource(h, src); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(h); gl.attachShader(pr, h); });
      gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([12, 40, 118]));
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([n, x]) => gl.texParameteri(gl.TEXTURE_2D, n, x));
      U = Object.fromEntries(['c', 'R', 'k', 'll'].map(n => [n, gl.getUniformLocation(pr, n)]));
      const wear = () => { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, EARTH); tex = true; if (!may()) { k = 1; frame(performance.now()); } } catch { U = null; } };
      if (EARTH && EARTH.complete && EARTH.naturalWidth) wear(); else { EARTH = EARTH || new Image(); EARTH.addEventListener('load', wear); EARTH.addEventListener('error', coast); if (!EARTH.src) EARTH.src = 'media/maps/earth.webp'; }
      o.live(() => { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); });
      ge.addEventListener('webglcontextlost', e => { e.preventDefault(); U = null; coast(); });
    } catch { U = null; }
    function coast() { if (!LAND) fetch('media/maps/land.json').then(r => r.json()).then(j => { LAND = j; }).catch(() => {}); }
    if (!U) coast();
    const size = () => { const b = cv.parentNode; W = b.clientWidth; HH = b.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); [ge, cv].forEach(c => { c.width = W * dpr; c.height = HH * dpr; }); };
    /* a point on, or above, the globe: h is the height above the ground in radii */
    const at = (p, h = 0) => { const a = v.lon * D, b = v.lat * D, q = 1 + h, x = p[1] * Math.cos(a) - p[0] * Math.sin(a), f = p[0] * Math.cos(a) + p[1] * Math.sin(a), y = p[2] * Math.cos(b) - f * Math.sin(b), z = p[2] * Math.sin(b) + f * Math.cos(b); return { x: W / 2 + R * q * x, y: HH / 2 - R * q * y, z: q * z, ok: z > 0 || Math.hypot(x, y) * q > 1 }; };
    const along = (i, f, up = 1) => { const w = gap[i], a = Math.sin((1 - f) * w) / Math.sin(w), b = Math.sin(f * w) / Math.sin(w); return at([0, 1, 2].map(n => a * hv[n] + b * pv[i][n]), up * Math.sin(Math.PI * f) * Math.min(.3, w * .34)); };
    const trail = (i, a, b, up) => { const n = 48; cx.beginPath(); let pen = false; for (let j = 0; j <= n; j++) { const p = along(i, mix(a, b, j / n), up); if (p.ok) pen ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); pen = p.ok; } };
    /* a name on a leader line: it takes the first clear spot around its place, and never sits on the place itself */
    const pill = (x, y, txt, col, big, boxes, gold = big) => { cx.font = `700 ${big ? 14 : 12}px Calibri,Carlito,system-ui,sans-serif`; const w = cx.measureText(txt).width + (big ? 18 : 14), h = big ? 26 : 21; let bx = null;
      const clear = c => !boxes.some(q => c[0] < q[0] + q[2] + 3 && q[0] < c[0] + c[2] + 3 && c[1] < q[1] + q[3] + 3 && q[1] < c[1] + c[3] + 3) && c[1] > 6 && c[1] + h < HH - 6 && c[0] > 6 && c[0] + w < W - 6;
      find: for (const far of big ? [30, 44, 60] : [16, 28, 44, 62]) for (const [ux, uy] of [[0, -1], [.8, -.6], [-.8, -.6], [1, 0], [-1, 0], [.8, .6], [-.8, .6], [0, 1]]) { const c = [x + ux * far + (ux > .1 ? 0 : ux < -.1 ? -w : -w / 2), y + uy * far - h / 2 + (Math.abs(ux) < .1 ? uy * h / 2 : 0), w, h]; if (clear(c)) { bx = c; break find; } }
      if (!bx) { if (!big) return; bx = [Math.max(6, Math.min(W - w - 6, x - w / 2)), Math.max(6, y - 58), w, h]; } boxes.push(bx);
      const ex = Math.max(bx[0] + 6, Math.min(bx[0] + w - 6, x)), ey = Math.max(bx[1], Math.min(bx[1] + h, y)); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(ex, ey); cx.strokeStyle = col; cx.lineWidth = 1.6; cx.stroke();
      return () => { cx.font = `700 ${big ? 14 : 12}px Calibri,Carlito,system-ui,sans-serif`; cx.beginPath(); cx.roundRect ? cx.roundRect(...bx, 7) : cx.rect(...bx); cx.fillStyle = gold ? YEL : 'rgba(0,6,31,.88)'; cx.fill(); if (!gold) { cx.strokeStyle = col; cx.lineWidth = 1.3; cx.stroke(); } cx.fillStyle = gold ? NAVY : '#fff'; cx.textBaseline = 'middle'; cx.fillText(txt, bx[0] + (big ? 9 : 7), bx[1] + h / 2 + .5); }; };
    const line = f => { cx.beginPath(); let pen = false; for (let i = 0; i <= 60; i++) { const p = at(f(i / 60)); if (p.z > .02) pen ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); pen = p.z > .02; } cx.stroke(); };
    const GRID = [...Array(18)].map((_, i) => [...Array(61)].map((_, j) => V({ lon: i * 20, lat: j * 3 - 90 }))).concat([-60, -40, -20, 20, 40, 60, 0].map(la => [...Array(61)].map((_, j) => V({ lon: j * 6, lat: la }))));
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (cv.parentNode.clientWidth !== W) size(); if (!W) return;
      if (!v.drag && may()) { if (s.i < 0) v.to.lon = 122 + Math.sin(now / 7000) * 16; const g = 1 - Math.exp(-dt * 3.2); v.lon += (((v.to.lon - v.lon + 540) % 360 + 360) % 360 - 180) * g; v.lat += (v.to.lat - v.lat) * g; v.z += (v.to.z - v.z) * g; }
      R = Math.min(W, HH) * .43 * v.z; if (tex) k = Math.min(1, k + dt * 1.6);
      if (U) { gl.viewport(0, 0, ge.width, ge.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.c, ge.width / 2, ge.height / 2); gl.uniform1f(U.R, R * dpr); gl.uniform1f(U.k, k); gl.uniform2f(U.ll, v.lon * D, v.lat * D); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, HH); cx.lineCap = cx.lineJoin = 'round';
      if (!U) { const g = cx.createRadialGradient(W / 2 - R * .35, HH / 2 - R * .4, R * .1, W / 2, HH / 2, R); g.addColorStop(0, '#1B3A9A'); g.addColorStop(1, '#040D3A'); cx.beginPath(); cx.arc(W / 2, HH / 2, R, 0, 7); cx.fillStyle = g; cx.fill(); cx.strokeStyle = '#E7C43C'; cx.lineWidth = 1.4;
        for (const r of LAND || []) { cx.beginPath(); let pen = false; for (let i = 0; i <= r.length; i += 2) { const j = i % r.length, p = at(V({ lon: r[j], lat: r[j + 1] })); if (p.z > 0) pen ? cx.lineTo(p.x, p.y) : cx.moveTo(p.x, p.y); pen = p.z > 0; } cx.stroke(); } }
      cx.lineWidth = 1; GRID.forEach((g, i) => { const eq = i === GRID.length - 1; cx.strokeStyle = eq ? 'rgba(255,226,0,.34)' : 'rgba(255,255,255,.10)'; if (eq) cx.setLineDash([5, 7]); line(u => g[Math.round(u * 60)]); }); cx.setLineDash([]);
      const boxes = [], tags = [], t = (now - (s.t || 0)) / 1000, sel = s.i, h = at(hv), any = sel >= 0;
      if (!any) list.forEach((x, i) => { trail(i, 0, 1, 1); cx.strokeStyle = x.col; cx.globalAlpha = .95; cx.lineWidth = 1.8; cx.setLineDash([5, 7]); cx.lineDashOffset = may() ? -now / 45 : 0; cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1; // a sail on every route
        const f = ((may() ? now / 8000 : 0) + i * .37 + .3) % 1, p = along(i, f), q = along(i, Math.min(1, f + .02)), b = along(i, Math.max(0, f - .02)); if (p.ok) { cx.save(); cx.translate(p.x, p.y); cx.rotate(Math.atan2(q.y - b.y, q.x - b.x)); cx.fillStyle = x.col; cx.shadowColor = x.col; cx.shadowBlur = 8; cx.beginPath(); cx.moveTo(8, 0); cx.lineTo(-5, -4.5); cx.lineTo(-5, 4.5); cx.closePath(); cx.fill(); cx.restore(); } });
      if (any) { const online = list[sel].online, g = may() ? ease((t - .5) / 1.8) : 1;
        if (g > 0) { trail(sel, 0, g, 0); cx.strokeStyle = 'rgba(0,6,40,.5)'; cx.lineWidth = 5; cx.stroke(); trail(sel, 0, g, 1); cx.strokeStyle = 'rgba(0,6,40,.75)'; cx.lineWidth = 6.5; cx.stroke(); cx.strokeStyle = list[sel].col; cx.lineWidth = 3.4; if (online) cx.setLineDash([1, 7]); cx.stroke(); cx.setLineDash([]); } }
      const name = (p, txt, col, big, gold) => { const f = pill(p.x, p.y, txt, col, big, boxes, gold); if (f) tags.push(f); };
      if (h.z > .02) boxes.push([h.x - 15, h.y - 15, 30, 30]);
      if (any) { const p = at(pv[sel]); for (const f of [.5, .66, .82, .92]) { const q = along(sel, f); boxes.push([q.x - 7, q.y - 7, 14, 14]); } boxes.push([W - 62, HH - 62, 60, 60]); if (p.z > .02) name(p, list[sel].short, YEL, true); }
      else { const said = new Set(); boxes.push([W - 58, HH - 58, 56, 56]); list.forEach((_, i) => { const p = at(pv[i]); if (p.z > .02) boxes.push([p.x - 6, p.y - 6, 12, 12]); }); if (h.z > .02) name(h, 'Beatty', YEL, false, true); list.forEach((x, i) => { const n = x.short.split(/[,:]/)[0], p = at(pv[i]); if (p.z > .15 && !said.has(n)) { said.add(n); name(p, n, x.col, false); } }); }
      list.forEach((x, i) => { const p = at(pv[i]), on = i === sel; if (p.z <= .02) return; cx.globalAlpha = any && !on ? .6 : 1;
        if (on && may()) for (const q of [0, .5]) { const u = (t / 1.8 + q) % 1; cx.beginPath(); cx.arc(p.x, p.y, 7 + u * 20, 0, 7); cx.strokeStyle = `rgba(255,255,255,${(1 - u) * .95})`; cx.lineWidth = 2.2; cx.stroke(); }
        cx.beginPath(); cx.ellipse(p.x + 1.5, p.y + 3, on ? 9 : 6, on ? 5 : 3.5, 0, 0, 7); cx.fillStyle = 'rgba(0,6,40,.4)'; cx.fill(); cx.beginPath(); cx.arc(p.x, p.y, on ? 8 : 5.5, 0, 7); cx.fillStyle = x.col; cx.fill(); cx.strokeStyle = on ? '#fff' : NAVY; cx.lineWidth = on ? 2.6 : 1.8; cx.stroke(); cx.globalAlpha = 1; });
      if (h.z > .02) { cx.beginPath(); cx.arc(h.x, h.y, 14, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.strokeStyle = YEL; cx.lineWidth = 3; cx.stroke(); if (crest.complete && crest.naturalWidth) cx.drawImage(crest, h.x - 6.6, h.y - 9.5, 13.2, 19); }
      if (any && may()) { const f = list[sel].online; // a plane goes out and comes home; an online exchange is a signal, both ways
        if (f) [0, .33, .66].forEach(q => [0, 1].forEach(w => { const u = (t / 2.6 + q) % 1, p = along(sel, w ? 1 - u : u); if (p.ok && t > 2.2) { cx.beginPath(); cx.arc(p.x, p.y, 4, 0, 7); cx.fillStyle = w ? list[sel].col : '#fff'; cx.fill(); } }));
        else { const c = (t - .5) % 7.200, u = c < 1.8 ? ease(c / 1.8) : c < 4 ? 1 : c < 5.8 ? 1 - ease((c - 4) / 1.8) : 0, back = c >= 4, p = along(sel, u), q = along(sel, cl(u + (back ? -.02 : .02))), b = along(sel, cl(u - (back ? -.02 : .02)));
          if (t > .5 && p.ok) { cx.save(); cx.translate(p.x, p.y); cx.rotate(Math.atan2(q.y - b.y, q.x - b.x)); cx.scale(1.05, 1.05); cx.shadowColor = 'rgba(0,6,40,.6)'; cx.shadowBlur = 6; cx.shadowOffsetY = 4; cx.fillStyle = '#fff'; cx.fill(new Path2D('M14 0C14 -1.800 11 -2.600 8 -2.600H4L-3 -12H-6L-2.500 -2.600H-8L-11 -6H-13L-11.500 0L-13 6H-11L-8 2.600H-2.500L-6 12H-3L4 2.600H8C11 2.600 14 1.800 14 0z')); cx.restore(); } } }
      tags.forEach(f => f());
    }
    // one finger across turns it; a finger up or down still scrolls the page; a tap on a place chooses it
    cv.onpointerdown = e => { v.drag = { x: e.clientX, y: e.clientY, lon: v.lon, lat: v.lat, far: 0 }; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { const g = v.drag; if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.far = Math.max(g.far, Math.hypot(dx, dy)); if (g.far < 6) return; api.hold(); v.lon = g.lon - dx / R / D; v.lat = Math.max(-65, Math.min(65, g.lat + dy / R / D)); v.to = { lon: v.lon, lat: v.lat, z: v.z }; if (s.i < 0) s.i = -2; if (!may()) frame(performance.now()); };
    cv.onpointerup = e => { const g = v.drag; v.drag = null; if (!g || g.far >= 6) return; const b = cv.getBoundingClientRect(), near = list.map((_, i) => { const p = at(pv[i]); return [p.z > 0 ? Math.hypot(p.x - e.clientX + b.left, p.y - e.clientY + b.top) : 999, i]; }).sort((a, c) => a[0] - c[0])[0]; if (near[0] < 28) { api.hold(); api.speak(); api.choose(near[1]); } };
    cv.onpointercancel = () => { v.drag = null; };
    api.run(frame);
  }

  /* ---------- the Singapore map ---------- */
  const KIND = { // one small picture for each kind of work
    Industry: '<path d="M-1.800 -8h3.600l.6 2.300 2 .9 2.100-1.200 2.500 2.500-1.200 2.100.9 2 2.300.6v3.600l-2.300.6-.9 2 1.200 2.100-2.500 2.500-2.100-1.200-2 .9-.6 2.300h-3.600l-.6-2.300-2-.9-2.100 1.200-2.500-2.500 1.200-2.100-.9-2-2.300-.6v-3.600l2.300-.6.9-2-1.200-2.100 2.500-2.500 2.100 1.200 2-.9z" transform="translate(0 -3) scale(.9)"/><circle cy="0" r="2.600"/>',
    Research: '<path d="M-3 -8h6M-1.800 -8v5.500L-7 6.500Q-7.500 8.500 -5.500 8.500H5.500Q7.500 8.500 7 6.500L1.800 -2.500V-8M-4.800 3H4.800"/>',
    Maritime: '<path d="M-9 2H9L6.500 7.500H-6.500zM-6 2V-3H4V2M-2 -3V-7H1.500V-3M-9 10q2.250 -2 4.500 0t4.500 0 4.500 0 4.500 0"/>',
    Media: '<path d="M-8 -7H5V7H-6Q-8 7 -8 5zM5 -3H8V5Q8 7 6 7M-5 -3.500H2M-5 0H2M-5 3.500H-1"/>',
    Engineering: '<path d="M-7 8H1M-3 8V3L-6 -3L1 -7L6 -3M6 -3L4 1M6 -3L9 0"/><circle cx="-6" cy="-3" r="1.600"/><circle cx="1" cy="-7" r="1.600"/>' };
  let SG = null;
  function sgmap(el, o) {
    const { list, home, m, s, E, may } = o, xy = p => [m.x0 + (p.lon - m.lon0) * m.kx, m.y0 + (m.lat0 - p.lat) * m.ky], h = xy(home), P = list.map(xy);
    const FIT = [48, 38, 1062, 742], c = { x: 555, y: 385, z: 1, to: { x: 555, y: 385, z: 1 } }; let W = 0, H = 0;
    const lean = i => { if (i < 0) return { x: 555, y: 385, z: 1 }; const d = Math.hypot(P[i][0] - h[0], P[i][1] - h[1]), base = Math.min(W / 1014, H / 704); return { x: (h[0] + P[i][0]) / 2, y: (h[1] + P[i][1]) / 2, z: Math.max(1.2, Math.min(2, Math.min(W, H) * .42 / base / Math.max(60, d))) }; };
    const api = shell(el, { ...o, hint: 'Tap a pin, or a name.', go: i => { c.to = lean(i); if (!may()) { Object.assign(c, c.to); frame(performance.now()); } }, stage: `<svg class="wsgsvg" role="img" aria-label="A map of Singapore showing where NX302 attachments take place"><defs>
        <radialGradient id="sgsea" cx=".5" cy=".5" r=".75"><stop offset="0" stop-color="#14307F"/><stop offset=".6" stop-color="#0A1C5C"/><stop offset="1" stop-color="#040C38"/></radialGradient>
        <linearGradient id="sgland" gradientUnits="userSpaceOnUse" x1="350" y1="40" x2="720" y2="680"><stop offset="0" stop-color="#FFE978"/><stop offset=".45" stop-color="#F2CB38"/><stop offset="1" stop-color="#D9A81C"/></linearGradient>
        <pattern id="sggrid" width="8%" height="8%" patternUnits="userSpaceOnUse"><path d="M0 0H2000M0 0V2000" stroke="#fff" stroke-opacity=".07" fill="none"/></pattern>
        <filter id="sggrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="4" seed="8"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 0  .9 0 0 0 -.36"/></filter>
        <path id="sgp"/><clipPath id="sgc"><use href="#sgp"/></clipPath></defs>
      <rect width="100%" height="100%" fill="url(#sgsea)"/><rect width="100%" height="100%" fill="url(#sggrid)"/><g data-g>
        <g fill="none" stroke="#FFE27A" stroke-linejoin="round"><use href="#sgp" stroke-width="58" opacity=".05"/><use href="#sgp" stroke-width="34" opacity=".07"/><use href="#sgp" stroke-width="15" opacity=".12"/></g>
        <g data-waves fill="none" stroke="#9FB6F5" stroke-width="2.500" stroke-linecap="round" opacity=".4">${[[120, 780], [640, 770], [860, 610], [40, 690], [980, 480], [730, 700], [470, 830], [1130, 300], [890, 760]].map(([x, y]) => `<path d="M${x} ${y}q7 -7 14 0t14 0 14 0"/>`).join('')}</g>
        <path data-near fill="#132768" stroke="#5B73B8" stroke-opacity=".35" stroke-width="1.500"/>
        <use href="#sgp" y="13" fill="#010620" opacity=".55"/><use href="#sgp" y="9" fill="#6E4F08"/><use href="#sgp" y="5" fill="#94700F"/><use href="#sgp" fill="url(#sgland)" stroke="#FFF6CF" stroke-width="2.200" stroke-linejoin="round"/>
        <g clip-path="url(#sgc)"><rect x="40" y="30" width="1040" height="740" filter="url(#sggrain)" opacity=".5"/><g fill="none" stroke="#7A5606" stroke-linejoin="round"><use href="#sgp" stroke-width="42" opacity=".08"/><use href="#sgp" stroke-width="26" opacity=".10"/><use href="#sgp" stroke-width="12" opacity=".14"/></g><use href="#sgp" fill="none" stroke="#FFF6CF" stroke-width="3.400"/></g></g>
      <g data-ships></g>
      <path data-r0 fill="none" stroke="${NAVY}" stroke-width="7.500" stroke-linecap="round" pathLength="1"/><path data-r1 fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" pathLength="1"/><g data-legs>${[...list, 0].map(x => `<g><path stroke="${x ? '#fff' : YEL}" stroke-width="2" stroke-linecap="round"/><circle r="${x ? 5.5 : 7}" fill="${x ? E(x.col) : NAVY}" stroke="${x ? '#fff' : YEL}" stroke-width="2.500"/></g>`).join('')}</g>
      <circle data-dot r="6" fill="#fff" stroke="${NAVY}" stroke-width="2.500"/></svg>
      ${list.map((x, i) => `<button type="button" class="wpin" data-i="${i}" style="--c:${E(x.col)};--i:${i}" aria-label="${E(x.name)}"><svg viewBox="-13 -13 26 26" aria-hidden="true">${KIND[(x.kind || '').split(' · ')[1]] || '<circle r="4"/>'}</svg><b>${E(x.pin || x.short)}</b></button>`).join('')}
      <span class="whome"><img src="assets/crest.png" alt=""><b>Beatty</b></span>` });
    const q = x => el.querySelector(`[data-${x}]`), svg = el.querySelector('.wsgsvg'), G = q('g'), legs = [...q('legs').children], pins = [...el.querySelectorAll('.wpin')], hm = el.querySelector('.whome'), r0 = q('r0'), r1 = q('r1'), dotEl = q('dot'), waves = q('waves');
    q('ships').innerHTML = [0, 1, 2].map(i => `<g><path d="M-13 0H13L9.500 6.500H-10z" fill="${i % 2 ? '#8C2F39' : '#1C2C63'}"/><path d="M-9 0V-5H-3V0M-2 0V-5H4V0" fill="${i % 2 ? '#FFE200' : '#E8685D'}"/><path d="M5.500 0V-8H10V0" fill="#fff"/><path d="M-15 9q3.750 -3 7.500 0t7.500 0 7.500 0 7.500 0" fill="none" stroke="#DDF3FF" stroke-width="1.500" opacity=".7"/></g>`).join(''); const ships = [...q('ships').children];
    const wear = () => { svg.querySelector('#sgp').setAttribute('d', SG.land); q('near').setAttribute('d', SG.near); };
    if (SG) wear(); else fetch('media/maps/sg.json').then(r => r.json()).then(j => { SG = j; if (el.isConnected) wear(); }).catch(() => {});
    let wide = []; const size = () => { wide = [...pins, hm].map(n => [n.offsetWidth, n.offsetHeight]); W = svg.clientWidth; H = svg.clientHeight; c.to = lean(s.i); if (!may() || !size.done) Object.assign(c, c.to); size.done = 1; }; let last = 0;
    function frame(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now; if (svg.clientWidth !== W) size(); if (!W) return;
      if (may()) { const g = 1 - Math.exp(-dt * 3); c.x += (c.to.x - c.x) * g; c.y += (c.to.y - c.y) * g; c.z += (c.to.z - c.z) * g; }
      const z = Math.min(W / (FIT[2] - FIT[0]), H / (FIT[3] - FIT[1])) * c.z, X = p => (p[0] - c.x) * z + W / 2, Y = p => (p[1] - c.y) * z + H / 2, t = now / 1000, u = Math.max(1, Math.min(1.35, W / 420)); if (document.fonts && document.fonts.status === 'loaded' && !size.fonts) { size.fonts = 1; size(); }
      G.setAttribute('transform', `translate(${W / 2 - c.x * z} ${H / 2 - c.y * z}) scale(${z})`); waves.setAttribute('transform', `translate(${may() ? Math.sin(t * .9) * 9 : 0} 0)`);
      ships.forEach((x, i) => { const f = ((may() ? t / (46 + i * 13) : 0) + [.52, .2, .8][i]) % 1, p = i === 1 ? [mix(1330, -140, f), 812 - f * 40] : [mix(-140, 1330, f), 742 + i * 26 - f * 130]; x.setAttribute('transform', `translate(${X(p)} ${Y(p) + (may() ? Math.sin(t * 2 + i) : 0)}) scale(${(i === 1 ? -1 : 1) * .8 * u} ${.8 * u})`); });
      const hx = X(h), hy = Y(h), z0 = z / c.z, put = (n, el, x, y, [ax, ay], from, on, dim) => { // a name keeps its distance from its place however close the map leans, and stays inside the frame
        const w = wide[n][0] / 2, t2 = wide[n][1] / 2, px = Math.max(w + 6, Math.min(W - w - 6, x + (ax - from[0]) * z0)), py = Math.max(t2 + 6, Math.min(H - t2 - 6, y + (ay - from[1]) * z0 + (on && may() ? Math.sin(t * 3) * 1.500 : 0)));
        const [ln, dt2] = legs[n].children; dt2.setAttribute('cx', x); dt2.setAttribute('cy', y); ln.setAttribute('d', `M${x} ${y}L${px} ${py}`); ln.style.display = dim ? 'none' : ''; dt2.style.opacity = dim ? .75 : 1; el.style.transform = `translate(${px}px,${py}px) translate(-50%,-50%)`; };
      P.forEach((p, i) => { const on = i === s.i, [nx, ny] = list[i].nudge || [0, 0]; put(i, pins[i], X(p) + nx, Y(p) + ny, list[i].head || [p[0], p[1] - 100], p, on, s.i >= 0 && !on); pins[i].classList.toggle('sel', on); pins[i].classList.toggle('dim', s.i >= 0 && !on); });
      put(list.length, hm, hx, hy, m.home || [h[0], h[1] - 90], h);
      const on = s.i >= 0; [r0, r1, dotEl].forEach(n => { n.style.display = on ? '' : 'none'; });
      if (on) { const [nx, ny] = list[s.i].nudge || [0, 0], x = X(P[s.i]) + nx, y = Y(P[s.i]) + ny, d = Math.hypot(x - hx, y - hy), kx = (hx + x) / 2, ky = (hy + y) / 2 - Math.min(70, d * .32), g = may() ? ease((now - (s.t || 0) - 300) / 1300) : 1; [r0, r1].forEach(n => { n.setAttribute('d', `M${hx} ${hy}Q${kx} ${ky} ${x} ${y}`); n.setAttribute('stroke-dasharray', '1 1.100'); n.setAttribute('stroke-dashoffset', 1.020 * (1 - g)); });
        const f = g < 1 ? g : may() ? ease((1 - Math.cos((now - s.t - 1600) / 1100)) / 2 * -1 + 1) : 1; dotEl.setAttribute('cx', (1 - f) * (1 - f) * hx + 2 * f * (1 - f) * kx + f * f * x); dotEl.setAttribute('cy', (1 - f) * (1 - f) * hy + 2 * f * (1 - f) * ky + f * f * y); }
    }
    api.run(frame);
  }
  window.PLACES = { globe, sgmap };
})();
