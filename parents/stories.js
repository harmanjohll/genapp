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

  /* ---------- the learning device ----------
     Four short steps to buy it, then what it is for: the rhythm (Prepare, Participate, Process) and the habits (ASK, MAP, ACT, GROW).
     The device is on the table throughout, and closed when the child explains the lesson. The learner is always the largest thing in the picture. */
  let kidN = 0;
  function device(task) {
    const st = (task.steps || []).map(l => { const p = String(l).split(' | '); return { d: p[1] || p[0], cap: p[2] || p[1] || p[0] }; }); if (st.length !== 4) return null;
    const uid = 'dv' + (++kidN), END = 78, PH = [180, 214], TOP = 304;
    const T = { in: 20.6, pan1: 26.6, ask: 28.4, pan2: 35.4, map: 37, act: 44.2, pan3: 51.8, grow: 53.4, tell: 60, wheel: 66.6, last: 72.4 };

    /* A child seated behind a table, facing us. 0,0 is where the chest meets the table. The arms are drawn after the table, so they rest on it. */
    const kid = (id, shirt) => `<g data-n="${id}"><path d="M-30 6V-34Q-30 -58 -8 -60H8Q30 -58 30 -34V6z" fill="${shirt}" stroke="#D5DBEA" stroke-width="1.5"/><path d="M-9 -60L0 -48L9 -60" fill="none" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round" opacity=".35"/>
      <g data-n="${id}hd"><path d="M-7 -72h14v14q-7 7 -14 0z" fill="#D49C72"/><circle cx="-26" cy="-90" r="5" fill="${SKIN}"/><circle cx="26" cy="-90" r="5" fill="${SKIN}"/><circle cx="0" cy="-97" r="28" fill="${DARK}"/><circle cx="0" cy="-91" r="25" fill="${SKIN}"/>
        <path d="M-26 -92Q-28 -124 0 -124Q28 -124 26 -92Q18 -98 13 -107Q-2 -96 -26 -92z" fill="${DARK}"/><g data-n="${id}fc"><g data-n="${id}ey" fill="${DARK}"><circle cx="-9" cy="-88" r="3"/><circle cx="9" cy="-88" r="3"/></g><circle cx="-15" cy="-80" r="4.5" fill="${RED}" opacity=".25"/><circle cx="15" cy="-80" r="4.5" fill="${RED}" opacity=".25"/><path data-n="${id}m" fill="none" stroke="#8A4B3A" stroke-width="2.4" stroke-linecap="round"/></g></g></g>`;
    const arms = (id, shirt) => `<g data-n="${id}ar">${line(id + 'L', '#C9D0E2', 16)}${line(id + 'L_', shirt, 13)}${line(id + 'R', '#C9D0E2', 16)}${line(id + 'R_', shirt, 13)}<circle data-n="${id}hl" r="7.5" fill="${SKIN}"/><g data-n="${id}pn"><path d="M0 0L13 -26" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M0 0L13 -26" stroke="#9AA3BF" stroke-width="1.4"/></g><circle data-n="${id}hr" r="7.5" fill="${SKIN}"/></g>`;
    const table = `<path d="M34 300H222L238 326H18z" fill="#DDB37D"/><rect x="18" y="326" width="220" height="13" rx="3" fill="#C2935A"/><path d="M34 339V414M222 339V414" stroke="#B08450" stroke-width="9" stroke-linecap="round"/>`;
    // the device lying on the table; `lid` closes over it
    const pad = id => `<g data-n="${id}"><path d="M-34 -9H34L41 11H-41z" fill="${NAVY}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path data-n="${id}s" d="M-31 -7H31L37 8.500H-37z" fill="#E7F0FF"/><path d="M-20 -2.500H8M-23 2.500H16" stroke="#8FA6DA" stroke-width="2" stroke-linecap="round"/><path data-n="${id}lid" fill="#4A5685" stroke="${NAVY}" stroke-width="2" stroke-linejoin="round"/></g>`;
    const chairB = `<path d="M94 300V232Q94 222 104 222H152Q162 222 162 232V300z" fill="#C2CBE6" stroke="#8B93B5" stroke-width="2.500"/>`;

    /* ---- the habit cards: a name, what it is for, and its parts, which light up as the child does them ---- */
    const cardBox = (n, name, what, h, inner) => `<g data-n="${n}"><rect x="20" y="58" width="320" height="${h}" rx="14" fill="#fff" stroke="${NAVY}" stroke-width="2.500"/><rect x="30" y="67" width="${name.length * 12 + 18}" height="27" rx="7" fill="${YEL}"/><text x="${39 + name.length * 6}" y="86" font-size="17" text-anchor="middle">${name}</text><text x="${name.length * 12 + 57}" y="86" font-size="14.500">${what}</text>${inner}</g>`;
    const tile = (n, x, w, word, icon) => `<g transform="translate(${x} 102)"><rect data-n="${n}" width="${w}" height="66" rx="9" stroke="#C9CDE0" stroke-width="1.500"/><g transform="translate(${w / 2} 25)" stroke-linecap="round" stroke-linejoin="round">${icon}</g><text x="${w / 2}" y="59" font-size="13" text-anchor="middle">${word}</text></g>`;
    const tri = 'M-17 12L0 -14L17 12z';
    const ask = cardBox('kA', 'ASK', 'good questions', 118, ['What do I already know?', 'What am I trying to find out?'].map((q, i) => `<g data-n="qa${i}"><rect x="32" y="${102 + i * 34}" width="296" height="28" rx="14" fill="#FFF9CC" stroke="${NAVY}" stroke-width="1.500"/><circle cx="47" cy="${116 + i * 34}" r="10" fill="${NAVY}"/><text x="47" y="${121 + i * 34}" font-size="14" text-anchor="middle" style="fill:${YEL}">?</text><text x="66" y="${121 + i * 34}" font-size="14">${q}</text></g>`).join(''));
    const map = cardBox('kM', 'MAP', 'their learning', 118,
      tile('mt0', 30, 94, 'Make', `<path d="${tri}" fill="none" stroke="#C9CDE0" stroke-width="2" stroke-dasharray="3 5"/><path data-n="mk" d="${tri}" fill="none" stroke="${RED}" stroke-width="3.500" pathLength="1" stroke-dasharray="1"/>`)
      + tile('mt1', 133, 94, 'Apply', `<g data-n="ap"><rect x="-13" y="0" width="26" height="15" fill="#fff" stroke="${NAVY}" stroke-width="2.500"/><path d="M-4 15v-8h8v8" fill="${YEL}" stroke="${NAVY}" stroke-width="2"/></g><g data-n="rf"><path d="M-19 0L0 -18L19 0z" fill="${RED}"/></g>`)
      + tile('mt2', 236, 94, 'Practise', [0, 1, 2].map(i => `<circle cx="${-24 + i * 24}" cy="0" r="9" fill="#fff" stroke="#C9CDE0" stroke-width="2"/><g data-n="pr${i}">${tick(9.5)}</g>`).join('')));
    const act = cardBox('kC', 'ACT', 'on feedback', 118,
      tile('ct0', 30, 94, 'Acknowledge', `<path d="M-20 -14H20V7H-4L-12 15V7H-20z" fill="#fff" stroke="${NAVY}" stroke-width="2.500"/><path d="M-11 -7H11M-11 0H4" stroke="${RED}" stroke-width="2.500"/>`)
      + tile('ct1', 133, 94, 'Connect', `<circle data-n="c1a" r="11" fill="none" stroke="${NAVY}" stroke-width="3.500"/><circle data-n="c1b" r="11" fill="none" stroke="${RED}" stroke-width="3.500"/>`)
      + tile('ct2', 236, 94, 'Test', `<path data-n="tw" d="M-22 10L-8 -6L2 4L20 -14" fill="none" stroke="${RED}" stroke-width="3.500" pathLength="1" stroke-dasharray="1"/><path d="M-24 15H24" stroke="${NAVY}" stroke-width="2.500"/>`));
    const grow = cardBox('kG', 'GROW', 'their thinking', 121, [['Gift yourself', 'success'], ['Rise above with', 'small steps'], ['Own your', 'knowledge'], ['Watch for what', 'comes next']].map(([a, b], i) => `<g transform="translate(${28 + (i % 2) * 154} ${98 + (i >> 1) * 39})"><rect data-n="gt${i}" width="150" height="36" rx="9" stroke="#C9CDE0" stroke-width="1.500"/><circle cx="19" cy="19" r="12" fill="${NAVY}"/><text x="19" y="24.500" font-size="16" text-anchor="middle" style="fill:${YEL}">${a[0]}</text><text x="38" y="16" font-size="13">${a}</text><text x="38" y="31" font-size="13">${b}</text></g>`).join(''));

    /* ---- the rooms, side by side like a doll's house ---- */
    const floor = (wall, fl, edge) => `<rect width="360" height="432" fill="${wall}"/><rect y="350" width="360" height="82" fill="${fl}"/><path d="M0 350h360" stroke="${edge}" stroke-width="3"/>`;
    const dining = `${floor('#FCEFD3', '#E4C79C', '#CFAE80')}<rect x="26" y="196" width="50" height="58" rx="5" fill="#BFE0F7" stroke="#fff" stroke-width="6"/><path d="M51 199v52M29 225h44" stroke="#fff" stroke-width="3.500"/>
      <g data-n="lamp"><path d="M128 0V22" stroke="${NAVY}" stroke-width="2.500"/><path d="M104 44Q106 20 128 20Q150 20 152 44z" fill="${RED}"/><ellipse cx="128" cy="45" rx="13" ry="4" fill="#FFF6C2"/></g>
      ${chairB}${kid('p', '#FFF3B0')}<path d="M176 219l2 0" stroke="none"/>${table}
      <g data-n="box"><path data-n="flL" fill="#D9A866"/><path data-n="flR" fill="#D9A866"/><rect x="-46" y="-40" width="92" height="50" rx="4" fill="#E3B676" stroke="#B98A54" stroke-width="2"/><rect x="-9" y="-40" width="18" height="50" fill="#F3DDB4"/><rect x="-19" y="-24" width="38" height="20" rx="4" fill="${NAVY}"/><rect x="-15" y="-20.500" width="30" height="13" rx="1.500" fill="#DDE9FF"/></g>
      ${pad('pd')}${arms('p', '#FFF3B0')}${person('m', { shirt: RED, trousers: '#33406F', hair: 'bun' })}<g data-n="mini"><rect x="-8" y="-14" width="16" height="28" rx="3.500" fill="${NAVY}"/><rect x="-6" y="-11" width="12" height="21" rx="1.500" fill="#DDE9FF"/></g>${line('marm', RED, 15)}<circle data-n="mh" r="8" fill="${SKIN}"/>
      ${grow}<g data-n="say"><path d="M44 66H262Q276 66 276 80V152Q276 166 262 166H164L142 186L144 166H44Q30 166 30 152V80Q30 66 44 66z" fill="#fff" stroke="${NAVY}" stroke-width="2.500" stroke-linejoin="round"/><g transform="translate(82 124) scale(1.7)"><path data-n="sy1" d="${tri}" fill="none" stroke="${RED}" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-linejoin="round"/></g><path data-n="sy2" d="M128 118h34m-10 -9l10 9l-10 9" fill="none" stroke="${NAVY}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/><g data-n="sy3"><rect x="-23" y="0" width="46" height="28" fill="#fff" stroke="${NAVY}" stroke-width="3"/><path d="M-7 28v-15h14v15" fill="${YEL}" stroke="${NAVY}" stroke-width="2.500"/><path d="M-32 1L0 -28L32 1z" fill="${RED}"/></g></g>`;
    const study = `${floor('#D8E0F4', '#C9AE8A', '#B0926A')}<rect x="22" y="196" width="60" height="72" rx="5" fill="#1D2A63" stroke="#fff" stroke-width="7"/><circle cx="61" cy="218" r="9" fill="#FFF6C2"/><circle cx="57" cy="215" r="8" fill="#1D2A63"/><g fill="#fff"><circle data-n="s1" cx="37" cy="216" r="1.800"/><circle data-n="s2" cx="45" cy="246" r="1.800"/><circle data-n="s3" cx="68" cy="250" r="1.500"/></g><path d="M52 199v66M25 234h54" stroke="#fff" stroke-width="3.500"/>
      <path d="M262 246h78M262 304h78" stroke="#A97F52" stroke-width="7" stroke-linecap="round"/><g><rect x="268" y="212" width="11" height="31" fill="${RED}"/><rect x="281" y="206" width="12" height="37" fill="${NAVY}"/><rect x="295" y="215" width="10" height="28" fill="${YEL}"/><path d="M309 243l11 -30 9 3 -11 27z" fill="#7DB57A"/><rect x="268" y="272" width="28" height="29" rx="3" fill="#E9D2A8"/><circle cx="318" cy="287" r="14" fill="#7DB57A"/><path d="M308 290h20l-3 12h-14z" fill="#C2734C"/></g>
      <path data-n="glow" d="M212 262L178 326H262L234 262z" fill="#FFF3A8"/>${chairB}${kid('h', '#BFD9F2')}${table}<path d="M222 312V282L208 262" fill="none" stroke="${NAVY}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M198 270L206 252L226 262z" fill="${NAVY}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="222" cy="313" rx="12" ry="4" fill="${NAVY}"/>
      <g transform="translate(66 313)"><path d="M-22 -8H-1L0 -7L1 -8H20L25 8H1L0 9L-1 8H-28z" fill="#fff" stroke="#A9B1CC" stroke-width="1.500" stroke-linejoin="round"/><path data-n="nt" d="M-18 -3H-6M-20 2H-5" stroke="${NAVY}" stroke-width="1.800" stroke-linecap="round"/></g>${pad('hd')}${arms('h', '#BFD9F2')}${ask}`;
    const mate = (x, n, shirt, hair) => `<g data-n="${n}"><g transform="translate(${x} 416)"><path d="M-36 40V8Q-36 -14 -12 -15H12Q36 -14 36 8V40z" fill="${shirt}" stroke="#D5DBEA" stroke-width="1.500"/>${hair ? `<circle cy="-66" r="12" fill="${DARK}"/>` : ''}<circle cy="-38" r="25" fill="${DARK}"/></g></g>`;
    const klass = `${floor('#EAF2F4', '#D8CDB8', '#BFB296')}<rect x="24" y="186" width="312" height="62" rx="5" fill="#2F6B57" stroke="#B98A54" stroke-width="6"/><path d="M42 206h34M42 220h24M288 206h30M288 220h20" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".7"/>
      ${chairB}${kid('c', '#FFFFFF')}${table}${pad('cd')}${arms('c', '#FFFFFF')}${person('t', { shirt: '#3E62B8', trousers: '#4A4458', hair: 'short', glasses: 1 })}${line('tarm', '#3E62B8', 14)}<circle data-n="th" r="7.500" fill="${SKIN}"/><g data-n="fb"><path d="M-22 -16H22V9H-6L-20 20L-16 9H-22z" fill="#fff" stroke="${NAVY}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-13 -8H13M-13 0H5" stroke="${RED}" stroke-width="2.800" stroke-linecap="round"/></g>${mate(44, 'mt', '#fff', 1)}${mate(176, 'mt_', '#fff', 0)}${map}${act}`;
    const wall = x => `<rect x="${x - 7}" width="14" height="432" fill="#fff"/><path d="M${x - 7} 0v432M${x + 7} 0v432" stroke="#C9CDE0" stroke-width="1.500"/>`;

    /* ---- the rhythm, above every room ---- */
    const P3 = ['Prepare', 'Participate', 'Process'], RX = [66, 180, 294];
    const strip = `<g data-n="strip"><rect width="360" height="46" fill="#FFFDF7"/><path d="M66 23H294" stroke="#C9CDE0" stroke-width="4"/><path data-n="prog" stroke="${RED}" stroke-width="4"/>${P3.map((w, i) => `<rect data-n="r${i}" x="${RX[i] - 49}" y="8" width="98" height="30" rx="15" stroke="${NAVY}" stroke-width="2"/><text data-n="rt${i}" x="${RX[i]}" y="28.500" font-size="15" text-anchor="middle">${w}</text>`).join('')}</g>`;

    /* ---- buying it: one phone, four steps ---- */
    const bar = w => `<path d="M-75 -140h150v44h-150z" fill="${NAVY}"/><text x="0" y="-112" font-size="13.500" text-anchor="middle" style="fill:#fff">${w}</text>`;
    const phone = `<g data-n="ph"><rect x="-84" y="-152" width="168" height="304" rx="24" fill="${NAVY}"/><svg x="-75" y="-140" width="150" height="280" viewBox="-75 -140 150 280"><rect x="-75" y="-140" width="150" height="280" rx="15" fill="#fff"/>
      <g data-n="g0">${bar('Parents Gateway')}${[1, 2].map(i => `<g transform="translate(0 ${-58 + i * 58})"><rect x="-64" y="-22" width="128" height="44" rx="9" fill="#F1F3FA"/><path d="M-50 -6h78M-50 7h50" stroke="#D6DCEE" stroke-width="7" stroke-linecap="round"/></g>`).join('')}<g data-n="nw"><rect x="-66" y="-84" width="132" height="50" rx="10" fill="${YEL}" stroke="${NAVY}" stroke-width="2"/><rect x="-56" y="-73" width="20" height="28" rx="4" fill="${NAVY}"/><rect x="-53" y="-69.500" width="14" height="20" rx="1.500" fill="#DDE9FF"/><text x="-28" y="-54" font-size="12.500">Learning device</text></g></g>
      <g data-n="g1">${bar('Learning device')}<rect x="-30" y="-74" width="60" height="82" rx="8" fill="${NAVY}"/><rect x="-24" y="-68" width="48" height="70" rx="3" fill="#DDE9FF"/><text y="36" font-size="12.500" text-anchor="middle">I intend to purchase</text><rect data-n="btn" x="-52" y="52" width="104" height="36" rx="18" stroke="${NAVY}" stroke-width="2"/><text data-n="btx" y="75" font-size="14" text-anchor="middle">Yes</text></g>
      <g data-n="g2">${bar('Standing Order Form')}${[5, 6, 7].map((n, i) => `<g transform="translate(0 ${-66 + i * 54})"><rect ${n === 7 ? 'data-n="q7"' : ''} x="-66" y="-22" width="132" height="44" rx="9" fill="#F7F8FC" stroke="#C9CDE0" stroke-width="2"/><text x="-52" y="5" font-size="14">${n}</text>${n === 7 ? `<text x="-34" y="5" font-size="13.500">Edusave</text><rect x="36" y="-10" width="20" height="20" rx="4" fill="#fff" stroke="${NAVY}" stroke-width="2"/><path data-n="q7t" d="M40 0L45 6L54 -7" fill="none" stroke="${RED}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1"/>` : `<path d="M-34 0h${n === 5 ? 82 : 62}" stroke="#D6DCEE" stroke-width="7" stroke-linecap="round"/>`}</g>`).join('')}</g>
      <g data-n="g3">${bar('Singpass')}<path data-n="lk" d="M-20 0V-24A20 20 0 0 1 20 -24V0" fill="none" stroke="${NAVY}" stroke-width="8" stroke-linecap="round"/><rect x="-34" y="-6" width="68" height="54" rx="10" fill="${RED}"/><circle cy="16" r="6.500" fill="#fff"/><path d="M0 18v12" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g data-n="lko" transform="translate(0 86)">${tick(16)}</g></g></svg></g>
      <g data-n="hc"><rect x="-54" y="-70" width="108" height="140" rx="5" fill="#fff" stroke="#A9B1CC" stroke-width="2"/><path d="M-54 -65q0 -5 5 -5h98q5 0 5 5v24h-108z" fill="${RED}"/><text y="-51" font-size="14" text-anchor="middle" style="fill:#fff">Hardcopy form</text><path d="M-40 -22h80M-40 -4h80M-40 14h58" stroke="#C9CDE0" stroke-width="6" stroke-linecap="round"/><path data-n="sg" d="M-6 48q8 -20 13 0t13 -4t14 0" fill="none" stroke="${NAVY}" stroke-width="3" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/><path d="M-10 56h52" stroke="#C9CDE0" stroke-width="2"/></g>
      <circle data-n="rip" fill="none" stroke="${RED}" stroke-width="4"/>`;

    /* ---- the wheel: the rhythm and the habits around the child ---- */
    const at = (r, a) => [r * Math.sin(a * Math.PI / 180), -r * Math.cos(a * Math.PI / 180)], arc = (r, a, b, back) => { const [p, q] = back ? [b, a] : [a, b], [x, y] = at(r, p), [u, v] = at(r, q); return `M${x.toFixed(1)} ${y.toFixed(1)}A${r} ${r} 0 ${Math.abs(b - a) > 180 ? 1 : 0} ${back ? 0 : 1} ${u.toFixed(1)} ${v.toFixed(1)}`; };
    const seg = (n, r, w, a, b, back, word, col, ink, size) => `<g data-n="${n}"><path data-n="${n}p" d="${arc(r, a, b)}" fill="none" stroke="${col}" stroke-width="${w}"/><path id="${uid + n}" d="${arc(r + (back ? size * .34 : -size * .34), a, b, back)}" fill="none"/><text font-size="${size}" style="fill:${ink}"><textPath href="#${uid + n}" startOffset="50%" text-anchor="middle">${word}</textPath></text></g>`;
    const wheel = `<g data-n="wh"><rect width="360" height="432" fill="#FFFDF7"/><g transform="translate(180 216)">${[['GROW', -40, 40, 0], ['ACT', 50, 130, 0], ['MAP', 140, 220, 1], ['ASK', 230, 310, 0]].map(([w, a, b, k], i) => seg('hb' + i, 156, 28, a, b, k, w, YEL, NAVY, 19)).join('')}${[['Prepare', 4, 116, 0], ['Participate', 124, 236, 1], ['Process', 244, 356, 0]].map(([w, a, b, k], i) => seg('rg' + i, 119, 38, a, b, k, w, NAVY, YEL, 21)).join('')}
      <circle data-n="orb" r="7" fill="${RED}" stroke="#fff" stroke-width="2.500"/><clipPath id="${uid}c"><circle r="95"/></clipPath><circle r="95" fill="#DCE8FA"/><g clip-path="url(#${uid}c)"><g transform="translate(0 72) scale(1.160)">${kid('w', '#FFFFFF')}<path d="M-100 0H100V60H-100z" fill="#DDB37D"/><g data-n="wdv" transform="translate(0 7) scale(.62)">${pad('wd')}</g>${arms('w', '#FFFFFF')}</g></g></g></g>`;

    const set = () => `<svg class="crowd story" viewBox="0 0 360 432"><g data-n="cam"><g data-n="din">${dining}</g><g data-n="stu" transform="translate(360 0)">${study}</g><g data-n="kls" transform="translate(720 0)">${klass}</g>${wall(360)}${wall(720)}${wall(1080)}</g><rect data-n="dim" width="360" height="432" fill="#FFFDF7"/>${phone}${strip}${wheel}<text data-n="fine" class="cs" x="180" y="34">A drawing, not the actual app screens</text></svg>`;

    const LID = (u) => { const y = -9 - Math.sin(u * Math.PI) * 26 + u * 20, w = 34 + u * 7; return `M-34 -9H34L${w.toFixed(1)} ${y.toFixed(1)}H${(-w).toFixed(1)}z`; };
    function draw(el, now) {
      const film = document.documentElement.classList.contains('rec'); let t = now > END - .8 && !film ? 0 : now;   // as the wheel fades, the first room is already behind it, so the loop has no seam; a saved video ends on the wheel
      const m = el._s || (el._s = Object.fromEntries([...el.querySelectorAll('[data-n]')].map(n => [n.dataset.n, n])));
      const s = (n, a) => { const x = m[n]; if (x) for (const k in a) x.setAttribute(k, a[k]); }, on = (n, o) => { const x = m[n]; if (x) { x.style.display = o <= .001 ? 'none' : ''; x.setAttribute('opacity', o); } };
      const seated = (id, x, { y = TOP, tilt = 0, look = 0, down = 0, smile = 0, L = [-24, 12], R = [24, 12], pen = 0, k = 1, talk = 0 }) => {
        const br = Math.sin(t * 1.8) * .9; s(id, { transform: `translate(${x} ${y}) scale(${k})` }); s(id + 'ar', { transform: `translate(${x} ${y}) scale(${k})` });
        s(id + 'hd', { transform: `translate(0 ${br}) rotate(${tilt} 0 -62)` }); s(id + 'fc', { transform: `translate(${look * 6} ${down * 5})` }); const b = blinkAt(t + id.charCodeAt(0)); s(id + 'ey', { transform: `translate(0 ${-88 * (1 - b)}) scale(1 ${b})` });
        s(id + 'm', { d: talk ? `M-6 -74Q0 ${-72 + Math.abs(Math.sin(t * 9)) * 7} 6 -74Q0 -76 -6 -74` : `M-7 -75Q0 ${-75 + smile * 7} 7 -75` });
        [['L', -27, L, 1], ['R', 27, R, -1]].forEach(([n, sx, h, side]) => { const d = limb(sx, -40, h[0], h[1], Math.max(29, Math.hypot(h[0] - sx, h[1] + 40) / 2 + .5), side); s(id + n, { d }); s(id + n + '_', { d }); });
        s(id + 'hl', { cx: L[0], cy: L[1] }); s(id + 'hr', { cx: R[0], cy: R[1] }); on(id + 'pn', pen); s(id + 'pn', { transform: `translate(${R[0] - 4} ${R[1] + 3})` });
      };
      const write = (a, b) => { const w = e(t, a, a + .4) * (1 - e(t, b - .4, b)); return [14 + Math.sin(t * 5) * 9 * w, 8 + Math.sin(t * 11) * 2.5 * w]; };
      const lit = (n, a, col = YEL) => s(n, { fill: t > a ? '#FFF4A3' : '#F7F8FC', stroke: t > a ? NAVY : '#C9CDE0' });
      const card = (n, a, b) => { const o = e(t, a, a + .5) * (1 - e(t, b - .4, b)); on(n, o); s(n, { transform: `translate(0 ${(1 - e(t, a, a + .6)) * -14})` }); return o; };

      // one move along the rooms, and the day starts and ends at the same table
      const cx = 360 * (e(t, T.pan1, T.pan1 + 1.7) + e(t, T.pan2, T.pan2 + 1.7) + e(t, T.pan3, T.pan3 + 1.7)), late = t > 40;
      s('cam', { transform: `translate(${-cx} 0)` }); s('din', { transform: `translate(${late ? 1080 : 0} 0)` }); on('din', cx < 360 || cx > 720 ? 1 : 0); on('stu', cx > 0 && cx < 720 ? 1 : 0); on('kls', cx > 360 && cx < 1080 ? 1 : 0);
      const sr = e(t, T.pan1 - .4, T.pan1 + .4); on('strip', sr); s('strip', { transform: `translate(0 ${(sr - 1) * 46})` });
      const pg = t < T.map ? e(t, T.pan2, T.pan2 + 1.7) : 1 + e(t, T.pan3, T.pan3 + 1.7); s('prog', { d: `M66 23H${66 + 114 * pg}` });
      const nowP = t < T.pan2 + .9 ? 0 : t < T.pan3 + .9 ? 1 : 2; [0, 1, 2].forEach(i => { const a = i === nowP; s('r' + i, { fill: a ? NAVY : i < nowP ? '#FFF4A3' : '#fff' }); m['rt' + i].style.fill = a ? YEL : NAVY; });

      // ---- the dining table: buying at the start, thinking back at the end
      if (cx < 360 || cx > 720) {
        s('lamp', { transform: `rotate(${Math.sin(t * .9) * 1.5} 128 0)` });
        if (!late) {
          const drop = e(t, T.in, T.in + .7), bounce = Math.sin(cl((t - T.in - .7) / .4) * Math.PI) * 4, open = e(t, T.in + 1.3, T.in + 1.9), rise = e(t, T.in + 1.8, T.in + 2.8), land = e(t, T.in + 4, T.in + 4.8), gone = e(t, T.in + 3.4, T.in + 4);
          on('box', drop * (1 - gone)); s('box', { transform: `translate(128 ${mix(120, 314, drop * drop) - bounce})` }); s('flL', { d: `M-46 -40L${-46 + 46 * (1 - open) - 24 * open} ${-40 - 22 * Math.sin(open * Math.PI * .75)}L0 -40z` }); s('flR', { d: `M46 -40L${46 - 46 * (1 - open) + 24 * open} ${-40 - 22 * Math.sin(open * Math.PI * .75)}L0 -40z` });
          const hover = rise * (1 - land); on('pd', rise > 0 ? rise : 0); s('pd', { transform: `translate(128 ${mix(276, 314, land) - hover * 34 + Math.sin(t * 3) * 1.5 * hover}) scale(${1 + hover * .15})` }); s('pdlid', { d: LID(0) }); on('pdlid', 0);
          const glad = e(t, T.in + 1.8, T.in + 2.6), wave = Math.sin(cl((t - .4) / 2) * Math.PI * 4) * 3;
          const up = e(t, T.in + 1.6, T.in + 2.4) * (1 - e(t, T.in + 3.6, T.in + 4.6));
          seated('p', 128, { tilt: wave * .5 - 3, look: t < 3 ? .8 : t < T.in ? .5 : .1, down: t > T.in ? .5 : 0, smile: .5 + glad * .6, L: [-34 - 22 * up, 10 - 34 * up], R: [34 + 22 * up, 10 - 34 * up] });
          const look = e(t, .8, 1.8) * (1 - e(t, T.in - .6, T.in + .2)), buzz = t > 2 && t < 2.7 ? Math.sin(t * 60) * 1.4 : 0, hx = 300 - 46 * look - 14 * (1 - look), hy = mix(286, 232, look) + buzz;
          pose(s, 'm', { x: 300, y: 404, smile: .5 + glad * .5, blink: blinkAt(t), nod: look > .5 ? -6 : 0 }); s('marm', { d: limb(286, 278, hx, hy, 28, -1) }); s('mh', { cx: hx, cy: hy }); on('mini', 1); s('mini', { transform: `translate(${hx - 5} ${hy - 10}) rotate(-10)` }); m._mini = [hx - 5, hy - 10];
          on('kG', 0); on('say', 0);
        } else {
          on('box', 0); on('pd', 1); s('pd', { transform: 'translate(128 314)' }); const lid = e(t, T.tell, T.tell + 1); on('pdlid', lid > 0 ? 1 : 0); s('pdlid', { d: LID(lid) });
          const tell = e(t, T.tell + .8, T.tell + 1.4), g = write(T.grow + .8, T.tell - .3), ta = Math.sin(t * 3.2) * tell, wr = 1 - e(t, T.tell - .4, T.tell);
          seated('p', 128, { tilt: tell ? ta * 2 : -5 + Math.sin(t * .9) * 2, look: tell ? .75 : t < T.grow + 2 ? -.6 : 0, down: tell ? 0 : t < T.grow + 2 ? -.8 : .9, smile: .5 + tell * .5, talk: tell > .9 && t < T.wheel - .6 && Math.sin(t * 1.7) > -.6, L: [mix(-30, -44, tell) - ta * 5, mix(8, -20, tell) + ta * 6], R: [mix(g[0], 44, tell) - ta * 5, mix(g[1], -22, tell) - ta * 6], pen: wr });
          // the parent comes to the table to listen
          const come = e(t, T.tell - .8, T.tell + .7), walk = Math.sin(Math.PI * come), px = mix(430, 300, come), hx = px - 30, hy = 296 + Math.sin(t * 2) * 1.5; on('mini', 0);
          pose(s, 'm', { x: px, y: 404, step: t * 8, walk, smile: .6 + tell * .4, blink: blinkAt(t), nod: tell ? Math.max(0, Math.sin(t * 2.6)) * 7 : 0 }); s('marm', { d: limb(px - 14, 278, hx, hy, 28, -1) }); s('mh', { cx: hx, cy: hy });
          card('kG', T.grow, T.tell + .5); [0, 1, 2, 3].forEach(i => lit('gt' + i, T.grow + 1 + i * 1.15));
          const sy = e(t, T.tell + 1, T.tell + 1.5); on('say', sy); s('say', { transform: `translate(${142 * (1 - sy) * .2} ${186 * (1 - sy) * .2}) scale(${mix(.8, 1, sy)})` });
          s('sy1', { 'stroke-dashoffset': 1 - e(t, T.tell + 1.5, T.tell + 2.7) }); s('sy2', { 'stroke-dashoffset': 1 - e(t, T.tell + 2.8, T.tell + 3.3) }); const h3 = pop(t, T.tell + 3.4); on('sy3', h3 > 0 ? 1 : 0); s('sy3', { transform: `translate(218 122) scale(${h3 * 1.15})` });
        }
      }
      // ---- prepare: the evening before
      if (cx > 0 && cx < 720) {
        ['s1', 's2', 's3'].forEach((n, i) => s(n, { opacity: .5 + .5 * Math.sin(t * 2 + i * 2) })); s('glow', { opacity: .55 + Math.sin(t * 1.3) * .05 });
        const think = e(t, T.ask + .7, T.ask + 1.2) * (1 - e(t, T.ask + 4.6, T.ask + 5)), w = write(T.ask + 4.4, T.pan2 + .6);
        s('hd', { transform: 'translate(128 314)' }); on('hdlid', 0); s('hds', { fill: '#E7F0FF' });
        seated('h', 128, { tilt: -6 * think + Math.sin(t * .8) * 1.5, look: -.5 * think, down: mix(.9, -.7, think), smile: .4 + e(t, T.ask + 4, T.ask + 5) * .5, L: [mix(-32, -14, think), mix(9, -58, think)], R: [mix(w[0], 26, think), mix(w[1], 10, think)], pen: 1 });
        card('kA', T.ask, T.pan2 + .6); [0, 1].forEach(i => { const o = pop(t, T.ask + 1 + i * 1.7); on('qa' + i, o > 0 ? Math.min(1, o) : 0); s('qa' + i, { transform: `translate(${180 * (1 - o)} ${(116 + i * 34) * (1 - o)}) scale(${o})` }); });
      }
      // ---- participate: in class
      if (cx > 360 && cx < 1080) {
        s('cd', { transform: 'translate(128 314)' }); on('cdlid', 0); s('mt', { transform: `translate(${Math.sin(t * 1.1) * 2} 0)` }); s('mt_', { transform: `translate(${Math.sin(t * .9 + 2) * 2} 0)` });
        const come = e(t, T.act - .6, T.act + .9), leave = e(t, T.pan3 - .2, T.pan3 + 1.2), hear = e(t, T.act + .6, T.act + 1.1) * (1 - e(t, T.act + 4.6, T.act + 5.1)), w = t < T.act ? write(T.map + .5, T.act) : write(T.act + 4.8, T.pan3 + .5);
        seated('c', 128, { tilt: 3 * hear + Math.sin(t) * 1.5, look: .9 * hear, down: mix(.9, -.3, hear), smile: .4 + .4 * e(t, T.act + 3, T.act + 4), L: [-32, 9], R: [mix(w[0], 30, hear), mix(w[1], 11, hear)], pen: 1 });
        const px = mix(410, 294, come), walk = Math.sin(Math.PI * come), hx = px - mix(26, 46, hear), hy = mix(318, 262, hear) + Math.sin(t * 3) * 3 * hear;
        pose(s, 't', { x: px, y: 404, step: t * 8, walk, smile: .8, blink: blinkAt(t + 1), nod: hear * Math.sin(t * 2.4) * 3 }); s('tarm', { d: limb(px - 14, 278, hx, hy, 28, -1) }); s('th', { cx: hx, cy: hy });
        const f = pop(t, T.act + 1) * (1 - e(t, T.act + 4.2, T.act + 4.7)), fly = e(t, T.act + 1.9, T.act + 3); on('fb', f > 0 ? Math.min(1, f) : 0); s('fb', { transform: `translate(${mix(226, 168, fly)} ${mix(222, 262, fly)}) scale(${f * mix(1, .7, fly)})` });
        card('kM', T.map, T.act + .3); [0, 1, 2].forEach(i => lit('mt' + i, T.map + .8 + i * 2)); s('mk', { 'stroke-dashoffset': 1 - e(t, T.map + .9, T.map + 2.4) }); const r = e(t, T.map + 3, T.map + 3.8); on('ap', e(t, T.map + 2.7, T.map + 3.1)); on('rf', r); s('rf', { transform: `translate(0 ${-16 * (1 - r)})` }); [0, 1, 2].forEach(i => { const o = pop(t, T.map + 5 + i * .5); on('pr' + i, o > 0 ? 1 : 0); s('pr' + i, { transform: `translate(${-24 + i * 24} 0) scale(${o})` }); });
        card('kC', T.act + .3, T.pan3 + .4); [0, 1, 2].forEach(i => lit('ct' + i, T.act + 1.7 + i * 1.6)); const c = e(t, T.act + 3.3, T.act + 4.1); s('c1a', { cx: mix(-22, -7, c) }); s('c1b', { cx: mix(22, 7, c) }); s('tw', { 'stroke-dashoffset': 1 - e(t, T.act + 5, T.act + 6.4) });
      }
      // ---- buying: the phone, close up
      const near = e(t, 3.2, 4) * (1 - e(t, 19.7, T.in)), from = m._mini || PH; on('ph', near > 0 ? 1 : 0); on('dim', near * .78); on('fine', near > .9 ? 1 : 0);
      if (near > 0) {
        const aside = e(t, 16.8, 17.4) * near; s('ph', { transform: `translate(${mix(from[0], PH[0], near) - aside * 62} ${mix(from[1], PH[1], near) + Math.sin(t * 1.6) * 1.5}) scale(${mix(.095, 1, near) * (1 - aside * .14)}) rotate(${mix(-10, 0, near)})` });
        const p = [e(t, 7, 7.6), e(t, 10.4, 11), e(t, 14.1, 14.7)]; [0, 1, 2, 3].forEach(i => { const x = 150 * ((i ? 1 - p[i - 1] : 0) - (i < 3 ? p[i] : 0)); s('g' + i, { transform: `translate(${x} 0)` }); });
        const n = pop(t, 4.4); on('nw', n > 0 ? 1 : 0); s('nw', { transform: `translate(0 ${-59 * (1 - n)}) scale(${n})` });
        const y = t > 9.3; s('btn', { fill: y ? NAVY : '#fff' }); m.btx.style.fill = y ? YEL : NAVY; s('q7', { fill: t > 11.8 ? '#FFF4A3' : '#F7F8FC', stroke: t > 11.8 ? NAVY : '#C9CDE0' }); s('q7t', { 'stroke-dashoffset': 1 - e(t, 12.7, 13.2) });
        s('lk', { transform: `rotate(${-28 * e(t, 15.6, 16)} -20 0)` }); const o = pop(t, 16); on('lko', o > 0 ? 1 : 0); s('lko', { transform: `translate(0 86) scale(${o})` });
        s('hc', { transform: `translate(${mix(440, 266, aside)} 220) rotate(${mix(14, 4, aside)})` }); s('sg', { 'stroke-dashoffset': 1 - e(t, 18.1, 19.2) });
      }
      on('hc', near > 0 && t > 16.8 ? near : 0);
      const taps = [[6.6, 180, 155], [9.3, 180, 285], [12.7, 226, 256]], tp = taps.find(x => t >= x[0] && t < x[0] + .6); on('rip', tp ? 1 - (t - tp[0]) / .6 : 0); if (tp) s('rip', { cx: tp[1], cy: tp[2], r: 6 + (t - tp[0]) * 50 });

      // ---- the wheel
      t = now; const wh = e(t, T.wheel, T.wheel + .7) * (film ? 1 : 1 - e(t, END - .7, END)); on('wh', wh);
      if (wh > 0) {
        [0, 1, 2].forEach(i => { const o = e(t, T.wheel + .5 + i * .55, T.wheel + 1 + i * .55); on('rg' + i, o); s('rg' + i, { transform: `scale(${mix(.86, 1, o)})` }); }); [3, 2, 1, 0].forEach((i, k) => { const o = e(t, T.wheel + 2.4 + k * .4, T.wheel + 2.9 + k * .4); on('hb' + i, o); s('hb' + i, { transform: `scale(${mix(.88, 1, o)})` }); });
        const ang = 4 + Math.max(0, t - T.wheel - 2.2) * 62, [ox, oy] = at(140, ang), oo = e(t, T.wheel + 2.2, T.wheel + 2.7), d = ang % 360; on('orb', oo); s('orb', { cx: ox, cy: oy }); [[0, 120], [120, 240], [240, 360]].forEach(([a, b], i) => s('rg' + i + 'p', { stroke: oo && d >= a && d < b ? '#2A3DAF' : NAVY }));
        const last = e(t, T.last, T.last + .8); s('wd', { transform: `translate(0 ${last * 10})` }); on('wdlid', last > 0 ? 1 : 0); s('wdlid', { d: LID(last) });
        seated('w', 0, { y: 0, tilt: Math.sin(t * 1.2) * 2.5, down: .3 * (1 - last), smile: .8 + last * .3, L: [-34, 8], R: [mix(20, 34, last), 8], pen: 1 - last });
      }
    }
    const steps = [{ at: 0, cap: 'Every secondary student owns a learning device. Buying it takes four steps.' }, { at: 3.6, cap: st[0].cap }, { at: 7.3, cap: st[1].cap }, { at: 10.7, cap: st[2].cap }, { at: 14.4, cap: st[3].cap }].concat(task.done ? [{ at: 16.8, cap: task.done }] : [], [
      { at: T.in, cap: 'The device is a tool. It is there to help your child learn how to learn.' },
      { at: T.pan1 + .6, cap: 'Prepare. Before the lesson, your child looks ahead and thinks of good questions to ASK.' },
      { at: T.pan2 + .6, cap: 'Participate. In class, your child will MAP the learning: make, apply and practise.' },
      { at: T.act, cap: 'When the teacher gives feedback, your child will ACT on it: acknowledge, connect and test.' },
      { at: T.pan3 + .6, cap: 'Process. After the lesson, your child thinks back over it, to GROW.' },
      { at: T.tell, cap: 'Then the device is closed, and your child explains the lesson to you.' },
      { at: T.wheel, cap: 'This is the rhythm of every lesson. The four habits can come in at any point, in any order.' },
      { at: T.last, cap: 'The device supports the learning. The learner is your child.' }]);
    return { title: 'The learning device', how: true, tall: true, clock: { draw, end: END }, set, steps };
  }
  window.STORIES = { absence, pld: device };
})();
