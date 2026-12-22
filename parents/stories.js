/* Stories: how to films with people and places in them, drawn from the time alone (see clockFilm in widgets.js).
   A story takes its words from the quick answer's own `steps` and `done`, so the page and the picture cannot disagree.
   If the steps change in number, the story steps aside and the plain step film plays until it is redrawn. */
(() => {
  const SKIN = '#E3AE84', DARK = '#2A2024', NAVY = '#000C53', RED = '#EC3237', YEL = '#FFE200';
  const cl = v => Math.max(0, Math.min(1, v)), e = (t, a, b) => { const u = cl((t - a) / (b - a)); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;
  const pop = (t, a) => { const u = cl((t - a) / .5); return u <= 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2); };   // grows a little past, then settles
  const X = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // An arm or a leg: two equal bones from a to b, bending to one side.
  const limb = (ax, ay, bx, by, bone, side) => { const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, h = Math.sqrt(Math.max(0, bone * bone - d * d / 4)) * side; return `M${ax.toFixed(1)} ${ay.toFixed(1)}L${((ax + bx) / 2 - dy / d * h).toFixed(1)} ${((ay + by) / 2 + dx / d * h).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`; };
  const turn = (x, y, cx, cy, deg) => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; };
  const line = (n, col, w) => `<path data-n="${n}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* A grown up, standing with the feet at 0,0 and about 195 tall. The front arm is drawn apart, so it can reach over things. */
  const person = (id, { shirt, trousers, hair, glasses }) => `<g data-n="${id}">${line(id + 'l1', trousers, 17)}${line(id + 'l2', trousers, 17)}
    <ellipse data-n="${id}f1" rx="13" ry="6" fill="#3A3340"/><ellipse data-n="${id}f2" rx="13" ry="6" fill="#3A3340"/>
    <g data-n="${id}u">${line(id + 'a2', shirt, 14)}<circle data-n="${id}h2" r="7.5" fill="${SKIN}"/>
      <path d="M-8 -150h16v14h-16z" fill="#D49C72"/><path d="M-23 -122q0 -20 20 -20h6q20 0 20 20l-3 58h-40z" fill="${shirt}"/><path d="M-9 -142q9 12 18 0" fill="#fff" opacity=".85"/>
      <g data-n="${id}hd">${hair === 'bun' ? `<circle cx="16" cy="-190" r="10" fill="${DARK}"/>` : ''}<circle cx="2" cy="-170" r="24" fill="${DARK}"/><circle cx="0" cy="-166" r="21" fill="${SKIN}"/>
        <path d="${hair === 'bun' ? 'M-21 -170Q-16 -194 6 -190Q22 -186 22 -164Q10 -172 4 -182Q-6 -172 -21 -170z' : 'M-21 -172Q-18 -195 4 -193Q24 -190 22 -164Q17 -176 10 -180Q-6 -176 -21 -172z'}" fill="${DARK}"/>
        <g data-n="${id}ey" fill="${DARK}"><circle cx="-9" cy="-165" r="2.4"/><circle cx="6" cy="-165" r="2.4"/></g>${glasses ? `<g fill="none" stroke="${NAVY}" stroke-width="1.6"><circle cx="-9" cy="-165" r="6"/><circle cx="6" cy="-165" r="6"/><path d="M-3 -165h3"/></g>` : ''}
        <path data-n="${id}m" fill="none" stroke="#8A4B3A" stroke-width="2" stroke-linecap="round"/></g></g></g>`;
  const pose = (s, id, { x, y, k = 1, step = 0, walk = 0, lean = 0, smile = 0, far = [14, -84], blink = 1, nod = 0 }) => {
    const a = Math.sin(step) * 15 * walk, b = -a, up = v => Math.max(0, v) * 9 * walk, u1 = up(Math.cos(step)), u2 = up(-Math.cos(step));
    s(id, { transform: `translate(${x} ${y - Math.abs(Math.sin(step)) * 2.5 * walk}) scale(${k})` });
    s(id + 'l1', { d: limb(-8, -70, -8 + a, -6 - u1, 34, 1) }); s(id + 'l2', { d: limb(8, -70, 8 + b, -6 - u2, 34, 1) });
    s(id + 'f1', { cx: -12 + a, cy: -4 - u1 }); s(id + 'f2', { cx: 4 + b, cy: -4 - u2 });
    s(id + 'u', { transform: `rotate(${lean} 0 -70)` }); s(id + 'a2', { d: limb(16, -126, far[0] + b * .8, far[1], 26, -1) }); s(id + 'h2', { cx: far[0] + b * .8, cy: far[1] });
    s(id + 'hd', { transform: `rotate(${nod} 0 -146)` }); s(id + 'ey', { transform: `translate(0 ${-165 * (1 - blink)}) scale(1 ${blink})` });
    s(id + 'm', { d: `M-7 -154Q-2 ${-154 + smile * 5} 4 -154` });
  };
  const blinkAt = t => { const u = t % 3.7; return u < .14 ? .15 : 1; };
  const envelope = (w, h) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${w * .09}" fill="#fff" stroke="${NAVY}" stroke-width="${w * .05}"/><path d="M${-w / 2 + 1} ${-h / 2 + 2}L0 ${h * .1}L${w / 2 - 1} ${-h / 2 + 2}" fill="none" stroke="${NAVY}" stroke-width="${w * .05}" stroke-linejoin="round"/>`;
  const tick = (r, col = '#1E9E57') => `<circle r="${r}" fill="${col}"/><path d="M${-r * .45} ${r * .02}L${-r * .1} ${r * .38}L${r * .48} ${-r * .34}" fill="none" stroke="#fff" stroke-width="${r * .24}" stroke-linecap="round" stroke-linejoin="round"/>`;

  /* ---------- report an absence ---------- */
  function absence(task) {
    const st = (task.steps || []).map(l => { const p = String(l).split(' | '); return { d: p[1] || p[0], cap: p[2] || p[1] || p[0] }; }); if (st.length !== 4) return null;
    const [rule, ...rest] = String(task.done || '').split(/(?<=\.)\s+/), limit = rest.join(' '), letters = +(limit.match(/Up to (\d+)/) || [])[1] || 0;
    const HOME = { x: 45, y: 236, w: 68.4 }, CLASS = { x: 232, y: 212, w: 86 }, ALL = { x: 0, y: 0, w: 360 }, END = 49, PH = [180, 214];
    const room = (r, inner) => `<svg x="${r.x}" y="${r.y}" width="${r.w}" height="${r.w * 1.2}" viewBox="0 0 360 432">${inner}</svg>`;
    const paper = `<rect x="-34" y="-44" width="68" height="88" rx="5" fill="#fff" stroke="#B9BED6" stroke-width="2"/><path d="M-34 -39q0 -5 5 -5h58q5 0 5 5v17h-68z" fill="${RED}"/><text x="0" y="-34" font-size="9" fill="#fff" text-anchor="middle" style="fill:#fff">Medical</text><text x="0" y="-25" font-size="9" text-anchor="middle" style="fill:#fff">certificate</text><path d="M-24 -8h48M-24 4h48M-24 16h32" stroke="#C9CDE0" stroke-width="4" stroke-linecap="round"/><path d="M6 32q6 -10 9 0t11 -4" fill="none" stroke="${NAVY}" stroke-width="2" stroke-linecap="round"/>`;
    const home = `<rect width="360" height="432" fill="#FCEFD3"/><rect y="336" width="360" height="96" fill="#E4C79C"/><path d="M0 336h360" stroke="#CFAE80" stroke-width="3"/><ellipse cx="170" cy="386" rx="140" ry="24" fill="#C9D6F2"/><ellipse cx="170" cy="386" rx="112" ry="17" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>
      <rect x="34" y="52" width="104" height="116" rx="6" fill="#BFE0F7" stroke="#fff" stroke-width="8"/><circle cx="110" cy="84" r="13" fill="${YEL}"/><g data-n="cloud" fill="#fff"><circle cx="62" cy="112" r="9"/><circle cx="74" cy="106" r="12"/><circle cx="87" cy="112" r="9"/></g><path d="M86 56v108M38 110h96" stroke="#fff" stroke-width="5"/><path d="M26 44h120" stroke="#A97F52" stroke-width="6" stroke-linecap="round"/><path data-n="cur" fill="${RED}" opacity=".85"/>
      <circle cx="292" cy="84" r="25" fill="#fff" stroke="${NAVY}" stroke-width="5"/><path d="M292 84L279 95" stroke="${NAVY}" stroke-width="4" stroke-linecap="round"/><path data-n="min" d="M292 84V67" stroke="${NAVY}" stroke-width="3" stroke-linecap="round"/>
      <g><rect x="196" y="58" width="50" height="40" rx="3" fill="#fff" stroke="#A97F52" stroke-width="4"/><path d="M200 94l13 -18 9 11 8 -8 12 15z" fill="#9CC59A"/></g>
      ${person('p', { shirt: RED, trousers: '#33406F', hair: 'bun' })}
      <rect x="286" y="296" width="62" height="8" rx="3" fill="#A97F52"/><path d="M294 304v58M340 304v58" stroke="#A97F52" stroke-width="6" stroke-linecap="round"/><rect x="330" y="274" width="13" height="22" rx="3" fill="#D8EEFB" stroke="#9FC4DC" stroke-width="2"/><g data-n="mc0" transform="translate(306 270) rotate(-8) scale(.52)">${paper}</g>
      <rect x="22" y="222" width="15" height="136" rx="6" fill="#A97F52"/><rect x="258" y="262" width="13" height="96" rx="6" fill="#A97F52"/><rect x="30" y="300" width="234" height="36" rx="8" fill="#C99C68"/><rect x="34" y="284" width="226" height="26" rx="10" fill="#fff"/>
      <rect x="40" y="250" width="86" height="42" rx="18" fill="#fff" stroke="#E2E6F3" stroke-width="2"/>
      <g data-n="kid"><circle cx="86" cy="252" r="26" fill="${DARK}"/><circle cx="89" cy="256" r="22.5" fill="${SKIN}"/><path d="M67 254Q68 230 92 230Q112 232 112 250Q100 246 94 238Q84 250 67 254z" fill="${DARK}"/><circle cx="76" cy="264" r="5.5" fill="${RED}" opacity=".38"/><circle cx="103" cy="264" r="5.5" fill="${RED}" opacity=".38"/>
        <path d="M76 256q4 4 8 0M95 256q4 4 8 0" fill="none" stroke="${DARK}" stroke-width="2.2" stroke-linecap="round"/><path d="M85 270q5 -4 10 0" fill="none" stroke="#8A4B3A" stroke-width="2.2" stroke-linecap="round"/><g data-n="therm"><path d="M93 269l22 -9" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M93 269l22 -9" stroke="#9FB2CF" stroke-width="1.5"/><path d="M93 269l14 -6" stroke="${RED}" stroke-width="2.2" stroke-linecap="round"/></g></g>
      <path data-n="quilt" fill="${NAVY}"/><path data-n="quilt2" fill="none" stroke="${YEL}" stroke-width="6"/><path data-n="fold" fill="#fff" stroke="#E2E6F3" stroke-width="1.5"/>
      <rect data-n="cloth" x="-17" y="-6" width="34" height="13" rx="6" fill="#A9D8F2" stroke="#7DBBDC" stroke-width="1.5"/>
      <g data-n="mini"><rect x="-8" y="-14" width="16" height="28" rx="3.5" fill="${NAVY}"/><rect x="-6" y="-11" width="12" height="21" rx="1.5" fill="#DDE9FF"/></g>${line('arm', RED, 15)}<circle data-n="hand" r="8" fill="${SKIN}"/>`;
    const back = (x, y, k, n, hair) => `<g data-n="s${n}"><g transform="translate(${x} ${y}) scale(${k})">${line('w' + n, SKIN, 9)}<path d="M-27 52v-12q0 -20 20 -20h14q20 0 20 20v12z" fill="#fff" stroke="#D5DBEA" stroke-width="1.5"/><path d="M-6 10h12v12h-12z" fill="#D49C72"/>${hair === 1 ? `<path d="M0 0q16 12 9 34q-4 5 -9 0z" fill="${DARK}"/>` : hair === 2 ? `<circle cy="-20" r="9" fill="${DARK}"/>` : ''}<circle cx="-19" cy="2" r="4" fill="${SKIN}"/><circle cx="19" cy="2" r="4" fill="${SKIN}"/><circle r="19" fill="${DARK}"/></g></g>`;
    const chair = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-22 88V34M22 88V34" stroke="#8B93B5" stroke-width="5" stroke-linecap="round"/><rect x="-26" y="28" width="52" height="28" rx="7" fill="#C2CBE6" stroke="#8B93B5" stroke-width="2.5"/></g>`;
    const desk = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-42" y="4" width="84" height="12" rx="4" fill="#D9B27C"/><path d="M-34 16v44M34 16v44" stroke="#8B93B5" stroke-width="5"/></g>`;
    const klass = `<rect width="360" height="432" fill="#EAF2F4"/><rect y="292" width="360" height="140" fill="#D8CDB8"/><path d="M0 292h360" stroke="#BFB296" stroke-width="3"/><rect x="118" y="62" width="196" height="116" rx="6" fill="#2F6B57" stroke="#B98A54" stroke-width="7"/><path d="M142 92h92M142 114h132M142 136h74" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75"/><circle cx="278" cy="140" r="17" fill="none" stroke="${YEL}" stroke-width="3.5"/>
      ${person('q', { shirt: '#3E62B8', trousers: '#4A4458', hair: 'short', glasses: 1 })}<g data-n="note"><path data-n="flap" d="M-15 -10L0 -22L15 -10z" fill="#fff" stroke="${NAVY}" stroke-width="1.6" stroke-linejoin="round"/>${envelope(30, 20)}</g>${line('qarm', '#3E62B8', 13)}<circle data-n="qhand" r="7" fill="${SKIN}"/>
      ${desk(196, 262, .85)}${desk(300, 262, .85)}${back(196, 262, .85, 1, 1)}${chair(196, 262, .85)}${back(300, 262, .85, 2, 0)}${chair(300, 262, .85)}
      ${desk(60, 330, 1.1)}${desk(180, 330, 1.1)}${desk(300, 330, 1.1)}${back(60, 332, 1.1, 3, 2)}${chair(60, 332, 1.1)}<g data-n="seat">${chair(180, 332, 1.1)}</g>${back(300, 332, 1.1, 4, 1)}${chair(300, 332, 1.1)}<g data-n="ok">${tick(20)}</g>`;
    const tree = (x, y, k, n) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0 0v-26" stroke="#8A6A45" stroke-width="6" stroke-linecap="round"/><g data-n="t${n}"><circle cy="-42" r="19" fill="#7DB57A"/><circle cx="-11" cy="-32" r="13" fill="#6DA66A"/><circle cx="12" cy="-31" r="13" fill="#8CC288"/></g></g>`;
    const town = `<rect width="360" height="432" fill="#D9ECF8"/><circle cx="318" cy="52" r="22" fill="${YEL}"/><g data-n="c1" fill="#fff"><circle cx="60" cy="78" r="13"/><circle cx="78" cy="70" r="18"/><circle cx="98" cy="78" r="13"/></g><g data-n="c2" fill="#fff" opacity=".85"><circle cx="228" cy="112" r="10"/><circle cx="242" cy="106" r="14"/><circle cx="257" cy="112" r="10"/></g>
      <path d="M0 262Q70 200 150 246T360 214V432H0z" fill="#C4DFC0"/><g fill="#B8C7DE"><rect x="136" y="196" width="26" height="90"/><rect x="166" y="176" width="28" height="110"/></g><g fill="#E9F0FA"><path d="M141 206h6v7h-6zM151 206h6v7h-6zM141 222h6v7h-6zM151 222h6v7h-6zM141 238h6v7h-6zM151 238h6v7h-6zM172 188h6v7h-6zM183 188h6v7h-6zM172 204h6v7h-6zM183 204h6v7h-6zM172 220h6v7h-6zM183 220h6v7h-6zM172 236h6v7h-6zM183 236h6v7h-6z"/></g>
      <rect y="284" width="360" height="148" fill="#A9D0A0"/>${tree(146, 322, .95, 1)}${tree(202, 318, .75, 2)}
      <path d="M26 240L79 194L132 240z" fill="${RED}" stroke="${RED}" stroke-width="6" stroke-linejoin="round"/><rect x="36" y="232" width="86" height="94" rx="3" fill="#fff"/>${room(HOME, home)}
      <path d="M275 196V150" stroke="#8B93B5" stroke-width="3" stroke-linecap="round"/><path data-n="flag" fill="${RED}"/><rect x="212" y="196" width="126" height="130" rx="4" fill="#fff"/><rect x="206" y="190" width="138" height="13" rx="4" fill="${NAVY}"/><g fill="#BFD9EE"><rect x="217" y="214" width="10" height="14"/><rect x="217" y="238" width="10" height="14"/><rect x="217" y="262" width="10" height="14"/><rect x="323" y="214" width="10" height="14"/><rect x="323" y="238" width="10" height="14"/><rect x="323" y="262" width="10" height="14"/></g>${room(CLASS, klass)}
      <rect y="352" width="360" height="44" fill="#8D93A8"/><path d="M0 374h360" stroke="#fff" stroke-width="3" stroke-dasharray="16 13"/><g data-n="bus"><rect x="-38" y="-34" width="76" height="32" rx="6" fill="${YEL}" stroke="${NAVY}" stroke-width="2"/><path d="M-32 -28h13v11h-13zM-14 -28h13v11h-13zM4 -28h13v11h-13zM22 -28h11v11h-11z" fill="#D9ECF8"/><circle cx="-21" cy="-1" r="6.5" fill="${DARK}"/><circle cx="21" cy="-1" r="6.5" fill="${DARK}"/></g>${tree(20, 424, 1, 3)}${tree(338, 424, .9, 4)}
      ${[...Array(16).keys()].map(i => `<circle data-n="d${i}" r="2.2" fill="${NAVY}"/>`).join('')}<g data-n="mail">${envelope(34, 23)}</g>`;
    const tile = (i, on) => `<g transform="translate(${-44 + (i % 3) * 44} ${-78 + Math.floor(i / 3) * 52})"><rect x="-15" y="-15" width="30" height="30" rx="8" fill="${on ? NAVY : '#E6EAF5'}"/>${on ? `<circle cx="-4" cy="-3" r="4.5" fill="${YEL}"/><circle cx="6" cy="0" r="3.2" fill="#fff"/><path d="M-11 9q7 -9 14 0M3 9q4 -6 8 0" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>` : ''}</g>`;
    const phone = `<g data-n="ph"><rect x="-84" y="-152" width="168" height="304" rx="24" fill="${NAVY}"/><svg x="-75" y="-140" width="150" height="280" viewBox="-75 -140 150 280"><rect x="-75" y="-140" width="150" height="280" rx="15" fill="#fff"/>
      <g data-n="g0">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => tile(i, i === 4)).join('')}<text x="0" y="6" font-size="11" text-anchor="middle">${X('Parents Gateway')}</text></g>
      <g data-n="g1"><path d="M-75 -140h150v44h-150z" fill="${NAVY}"/><text x="0" y="-112" font-size="13.5" text-anchor="middle" style="fill:#fff">Parents Gateway</text>${[0, 1, 3].map(i => `<g transform="translate(0 ${-68 + i * 46})"><rect x="-64" y="-18" width="128" height="36" rx="9" fill="#F1F3FA"/><circle cx="-46" r="8" fill="#D6DCEE"/><path d="M-30 0h${[62, 48, 0, 70][i]}" stroke="#D6DCEE" stroke-width="7" stroke-linecap="round"/></g>`).join('')}<rect data-n="row" x="-66" y="4" width="132" height="40" rx="10" stroke="${NAVY}" stroke-width="2"/><text x="0" y="29" font-size="14" text-anchor="middle">${X(st[1].d)}</text></g>
      <g data-n="g2"><path d="M-75 -140h150v44h-150z" fill="${NAVY}"/><text x="0" y="-112" font-size="13.5" text-anchor="middle" style="fill:#fff">${X(st[1].d)}</text><text x="-62" y="-76" font-size="11.5">Reason</text><rect data-n="box" x="-64" y="-68" width="128" height="42" rx="8" fill="#fff" stroke-width="2"/><text data-n="type" x="-55" y="-42" font-size="13"></text><path data-n="car" stroke="${NAVY}" stroke-width="2"/><rect data-n="slot" x="-64" y="-10" width="128" height="116" rx="8" fill="#F7F8FC" stroke-width="2" stroke-dasharray="6 5"/><path data-n="plus" d="M0 38v20M-10 48h20" stroke="#A9B1CC" stroke-width="4" stroke-linecap="round"/></g></svg></g>
      <circle data-n="rip" fill="none" stroke="${YEL}" stroke-width="5"/><g data-n="fin"><path d="M78 190L46 92" stroke="${RED}" stroke-width="44" stroke-linecap="round"/><path d="M44 86L30 54" stroke="${SKIN}" stroke-width="38" stroke-linecap="round"/><path d="M26 48L6 10" stroke="${SKIN}" stroke-width="17" stroke-linecap="round"/><path d="M44 48L36 34M56 56L50 42" stroke="#D49C72" stroke-width="3" stroke-linecap="round"/><path d="M1 3q4 -5 8 -1" fill="none" stroke="#F9DCC4" stroke-width="5" stroke-linecap="round"/></g>
      <g data-n="mc">${paper}</g><g data-n="mcok">${tick(15)}</g>`;
    const gap = letters ? Math.min(60, 280 / letters) : 0, lx = i => 180 + (i - (letters - 1) / 2) * gap;
    const card = letters ? `<g data-n="card"><rect x="20" y="112" width="320" height="208" rx="20" fill="#fff" stroke="${NAVY}" stroke-width="3"/><text x="180" y="146" font-size="17" text-anchor="middle">One semester</text>${[...Array(letters).keys()].map(i => `<g transform="translate(${lx(i)} 258)"><rect x="-23" y="-22" width="46" height="46" rx="8" fill="#F3F5FB" stroke="#C9CDE0" stroke-width="2"/><path d="M-23 -14q0 -8 8 -8h30q8 0 8 8v3h-46z" fill="#C9CDE0"/><text y="12" font-size="12" text-anchor="middle">1 day</text></g><g data-n="e${i}">${envelope(42, 29)}</g><g data-n="k${i}">${tick(9)}</g>`).join('')}</g>` : '';
    const set = () => `<svg class="crowd story" viewBox="0 0 360 432"><g data-n="cam">${town}</g><rect data-n="dim" width="360" height="432" fill="#FFFDF7"/>${phone}${card}<text data-n="fine" class="cs" x="180" y="34">A drawing, not the actual app screens</text></svg>`;

    const view = (A, B, u) => { const w = A.w * Math.pow(B.w / A.w, u), q = A.w === B.w ? u : (w - A.w) / (B.w - A.w); return { x: mix(A.x, B.x, q), y: mix(A.y, B.y, q), w }; };
    const TXT = 'Unwell, with fever';
    function draw(el, t) {
      const m = el._s || (el._s = Object.fromEntries([...el.querySelectorAll('[data-n]')].map(n => [n.dataset.n, n])));
      const s = (n, a) => { const x = m[n]; if (x) for (const k in a) x.setAttribute(k, a[k]); }, on = (n, o) => { const x = m[n]; if (x) { x.style.display = o <= .001 ? 'none' : ''; x.setAttribute('opacity', o); } };
      // the camera: one unbroken move from the bedroom, out over the town, into the classroom, and home again
      const v = t < 28 ? view(HOME, ALL, e(t, 25, 27.6)) : t < 40 ? view(ALL, CLASS, e(t, 30, 32.6)) : t < 47 ? view(CLASS, ALL, e(t, 44.4, 46.5)) : view(ALL, HOME, e(t, 46.7, 49));
      s('cam', { transform: `scale(${360 / v.w}) translate(${-v.x} ${-v.y})` });
      const w = Math.sin(t * 1.3); s('c1', { transform: `translate(${w * 6} 0)` }); s('c2', { transform: `translate(${-w * 8} 0)` }); [1, 2, 3, 4].forEach(i => s('t' + i, { transform: `rotate(${Math.sin(t * 1.4 + i) * 3})` }));
      s('bus', { transform: `translate(${mix(-60, 430, cl((t - 25.6) / 7))} 368)` });
      const f = Math.sin(t * 4) * 3; s('flag', { d: `M276 151q10 ${-4 + f} 18 0t18 0v20q-9 ${4 - f} -18 0t-18 0z` });

      // home
      if (t < 30.5 || t > 44) {
        const h = t > 40 ? 0 : t, br = Math.sin(t * Math.PI * 2 / 3.5) * 2.4, walk = e(h, .5, .8) * (1 - e(h, 2.8, 3.1)), px = mix(400, 172, cl((h - .5) / 2.5)), lean = -13 * e(h, 3, 3.7) * (1 - e(h, 5.3, 5.9));
        s('cloud', { transform: `translate(${Math.sin(t * .35) * 12} 0)` }); s('min', { transform: `rotate(${h * 4} 292 84)` }); s('cur', { d: `M30 46h18q${3 + w * 2} 60 ${-2 + w * 3} 126h-18zM124 46h18v126h-${18 + w}q-6 -60 0 -126z` });
        const cough = (h > 1.2 && h < 1.9) || (h > 4 && h < 4.3) ? Math.sin(h * 38) * 1.6 : 0; s('kid', { transform: `translate(${cough} ${br * .3})` }); on('therm', h < 7 ? 1 : 0);
        s('quilt', { d: `M112 ${284 + br * .3}Q118 ${262 - br} 160 ${262 - br}T258 268Q264 270 264 282V312Q264 320 256 320H118Q110 320 110 312z` }); s('quilt2', { d: `M152 ${262 - br}V320M200 ${264 - br * .7}V320` }); s('fold', { d: `M106 ${286 + br * .3}Q112 ${258 - br} 132 ${260 - br}Q142 ${262 - br} 138 274V320H118Q106 320 106 312z` });
        pose(s, 'p', { x: px, y: 340, step: h * 8, walk, lean, smile: h < 5.5 ? -.7 : h < 23 ? 0 : .9, blink: blinkAt(t), nod: h > 6 && h < 25 ? -6 : 0 });
        // the hand: a cool cloth to the forehead, then the phone
        const sh = turn(px - 14, 340 - 126, px, 340 - 70, lean), at = (x, y) => [x, y], rest = at(px - 26 - Math.sin(h * 8) * 12 * walk, 262), brow = at(100, 236), look = at(px - 46, 196 + Math.sin(t * 2) * .8);
        const u1 = e(h, 3, 4), u2 = e(h, 5, 5.6), u3 = e(h, 5.6, 6.4), hd = [mix(mix(mix(rest[0], brow[0], u1), rest[0], u2), look[0], u3), mix(mix(mix(rest[1], brow[1], u1), rest[1], u2), look[1], u3)];
        s('arm', { d: limb(sh[0], sh[1], hd[0], hd[1], Math.max(29, Math.hypot(hd[0] - sh[0], hd[1] - sh[1]) / 2 + .5), -1) }); s('hand', { cx: hd[0], cy: hd[1] });
        const laid = h > 4.3; s('cloth', { transform: laid ? `translate(90 ${238 + br * .3}) rotate(-4)` : `translate(${hd[0] - 6} ${hd[1] + 5})` }); on('cloth', h > .5 ? 1 : 0);
        on('mini', e(h, 5.7, 6.1)); s('mini', { transform: `translate(${hd[0] - 5} ${hd[1] - 10}) rotate(-10)` }); on('mc0', h > 19 ? 0 : 1);
        m._mini = [(45 + (hd[0] - 5) * .19 - v.x) * 360 / v.w, (236 + (hd[1] - 10) * .19 - v.y) * 360 / v.w];
      }
      // the phone, close up
      const near = e(t, 6.6, 7.6) * (1 - e(t, 24, 24.9)), from = m._mini || PH; on('ph', near > 0 ? 1 : 0); on('dim', near * .72); on('fine', near > .9 ? 1 : 0);
      if (near > 0) {
        s('ph', { transform: `translate(${mix(from[0], PH[0], near)} ${mix(from[1], PH[1], near) + Math.sin(t * 1.6) * 1.5}) scale(${mix(.095, 1, near)}) rotate(${mix(-10, 0, near)})` });
        const p1 = e(t, 10.5, 11.1), p2 = e(t, 14.3, 14.9); s('g0', { transform: `translate(${-150 * p1} 0)` }); s('g1', { transform: `translate(${150 * (1 - p1) - 150 * p2} 0)` }); s('g2', { transform: `translate(${150 * (1 - p2)} 0)` });
        s('row', { fill: t > 13.7 ? YEL : '#E8ECFA' });
        const n = Math.floor(cl((t - 15.8) / 2.4) * TXT.length); if (m.type.textContent !== TXT.slice(0, n)) m.type.textContent = TXT.slice(0, n);
        const cx = -55 + (n ? m.type.getComputedTextLength() : 0) + 2; s('car', { d: `M${cx} -55v16` }); on('car', t > 15 && t < 19 && (t % .9 < .55 || (t > 15.8 && t < 18.2)) ? 1 : 0); s('box', { stroke: t > 15 && t < 19 ? NAVY : '#C9CDE0' }); s('slot', { stroke: t > 19 ? NAVY : '#C9CDE0' }); on('plus', t < 21.6 ? 1 : 0);
      }
      // the finger that taps
      const taps = [[10, 180, 210], [13.7, 196, 238]], k = t < 11.4 ? 0 : 1, [ta, tx, ty] = taps[k], come = k ? e(t, 12, 13.2) * (1 - e(t, 14.1, 14.9)) : e(t, 8.2, 9.5) * (1 - e(t, 10.4, 11.2)), press = Math.max(0, 1 - Math.abs(t - ta) / .22);
      on('fin', come > 0 ? 1 : 0); s('fin', { transform: `translate(${mix(330, tx, come)} ${mix(460, ty, come) + 8 - press * 6}) scale(${1 - press * .05})` });
      const r = cl((t - ta) / .6); on('rip', r > 0 && r < 1 ? 1 - r : 0); s('rip', { cx: tx, cy: ty, r: 8 + r * 34 });
      // the certificate, from the bedside table into the phone
      const a = e(t, 19, 20.5), b = e(t, 21, 21.9); on('mc', t >= 19 && t < 24 ? 1 : 0);
      s('mc', { transform: `translate(${mix(mix(306, 268, a), PH[0], b)} ${mix(mix(270, 210, a) - Math.sin(a * Math.PI) * 26, PH[1] + 48, b) + (b === 1 ? Math.sin(t * 1.6) * 1.5 : 0)}) rotate(${mix(mix(-8, 7, a), 0, b)}) scale(${mix(mix(.52, 1.35, a), 1.1, b)})` });
      const okk = t < 24 ? pop(t, 22.1) : 0; on('mcok', okk > 0 ? 1 : 0); s('mcok', { transform: `translate(216 ${PH[1] + 94}) scale(${okk})` });

      // the letter crosses the town
      const g = e(t, 26.6, 30.4), q = (u, A, B, D) => (1 - u) * (1 - u) * A + 2 * u * (1 - u) * B + u * u * D, mx = u => q(u, 79, 176, 275), my = u => q(u, 214, 66, 188);
      on('mail', t > 26.4 && t < 31.3 ? e(t, 26.4, 26.8) * (1 - e(t, 30.8, 31.3)) : 0); s('mail', { transform: `translate(${mx(g)} ${my(g)}) rotate(${Math.sin(t * 5) * 6}) scale(${mix(.5, 1, e(t, 26.4, 27.2)) * mix(1, .4, e(t, 30.4, 31.2))})` });
      for (let i = 0; i < 16; i++) { const u = (i + .5) / 16; s('d' + i, { cx: mx(u), cy: my(u) }); on('d' + i, t < 32.6 && g > u + .06 ? .55 * (1 - e(t, 30.4, 31.4)) : 0); }

      // the classroom
      if (t > 25) {
        const c = e(t, 32.7, 34), got = c > .98, hx = 104, hy = mix(214, 196, e(t, 33.4, 34.2));
        pose(s, 'q', { x: 62, y: 318, k: .98, smile: got ? 1 : .4, blink: blinkAt(t + 1), nod: got && t < 38 ? 5 : 0, far: [18, -86] });
        s('qarm', { d: limb(74, 196, hx, hy + 6, 27, 1) }); s('qhand', { cx: hx, cy: hy + 6 });
        on('note', t > 32.6 && t < 47 ? 1 : 0); s('note', { transform: `translate(${mix(330, hx + 3, c)} ${mix(-20, hy - 8, c) - Math.sin(c * Math.PI) * 10}) rotate(${mix(24, -6, c)}) scale(1.15)` }); on('flap', e(t, 34.2, 34.6));
        [1, 2, 3, 4].forEach(i => { s('s' + i, { transform: `translate(${Math.sin(t * 1.1 + i * 2) * 1.6} 0)` }); }); const up = e(t, 35.6, 36.2) * (1 - e(t, 40, 40.8)); [1, 2, 3].forEach(i => on('w' + i, 0)); on('w4', up > 0 ? 1 : 0); s('w4', { d: `M20 34L${28 + up * 4} ${34 - up * 52}` });
        const o = pop(t, 35); on('ok', o > 0 && t < 47 ? 1 : 0); s('ok', { transform: `translate(180 340) scale(${o})` }); 
      }
      // the letters a parent may write
      const cd = letters ? e(t, 38.6, 39.3) * (1 - e(t, 44, 44.6)) : 0; on('card', cd); s('card', { transform: `translate(0 ${(1 - cd) * 40})` });
      if (cd > 0) for (let i = 0; i < letters; i++) { const z = 39.4 + i * .6, d = cl((t - z) / .45), y = 194 - (1 - d) * (1 - d) * 90 - Math.abs(Math.sin(d * Math.PI * 1.5)) * 6 * (1 - d); on('e' + i, d > 0 ? Math.min(1, d * 3) : 0); s('e' + i, { transform: `translate(${lx(i)} ${y})` }); const o = pop(t, z + .45); on('k' + i, o > 0 ? 1 : 0); s('k' + i, { transform: `translate(${lx(i) + 20} 238) scale(${o})` }); }
    }
    const steps = [{ at: 0, cap: "Your child is unwell and cannot come to school." }, { at: 6.6, cap: st[0].cap }, { at: 11, cap: st[1].cap }, { at: 14.8, cap: st[2].cap }, { at: 19, cap: st[3].cap }, { at: 25, cap: "The reason goes to the school." }, { at: 33, cap: rule }].concat(limit ? [{ at: 38.6, cap: limit }] : []);
    return { title: task.q, how: true, tall: true, clock: { draw, end: END }, set, steps };
  }
  window.STORIES = { absence };
})();
