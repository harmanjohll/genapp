/* The staff brief as a short walk through: one card at a time, with things to do on the way. Each thing done fills a cell of the honeycomb.
   It says nothing that My Day does not say, and it keeps no score: what is ticked stays with the person, and quick checks are not kept at all.
   No storage and no screens of its own. app.js gives it the brief and draws what comes back. */

/* The bee and the two figures are the ones of the school's own brief comic */
const BEE = '<g class="bee-body"><ellipse cx="22" cy="17" rx="10" ry="7" fill="#FFE200" stroke="#000C53" stroke-width="1.6"/><path d="M19 11v12M24 11v12" stroke="#000C53" stroke-width="1.6"/><path class="wing" d="M14 12q-8-6-2 2q-6 0 2 3" fill="#fff" stroke="#000C53" stroke-width="1.2"/><path d="M31 17l4-3M31 17l4 3" stroke="#000C53" stroke-width="1.2" fill="none"/></g>';
const DOTS = '<circle class="eye" cx="52" cy="31" r="2.2"/><circle class="eye" cx="68" cy="31" r="2.2"/>', SHUT = '<path d="M49 31h6M65 31h6"/>', HAIR = '<path d="M53 14L50 4M60 12V2M67 14L70 4"/>', DOWN = 'M60 66L44 96M60 66L76 96';
const POSE = { 'a-talk': [HAIR + DOTS, 'M50 40q10 8 20 0', 'M60 66L44 96M60 66L82 52'], 'a-grin': [HAIR + DOTS, 'M48 39q12 12 24 0', 'M60 64L40 50M60 64L80 50'], 'a-neutral': [HAIR + DOTS, 'M51 41q9 6 18 0', DOWN], 'b-neutral': [DOTS, 'M52 42h16', DOWN], 'b-deadpan': [SHUT, 'M52 42h16', 'M46 74L74 88M74 74L46 88'], 'b-facepalm': [SHUT, 'M52 43h16', 'M60 66L50 60L58 44M60 66L76 96'] };
const figure = (id, x = 0) => { const [face, mouth, arms] = POSE[id] ?? POSE['b-neutral']; return `<g transform="translate(${x} 0)"><path class="gr" d="M40 171h40"/><circle cx="60" cy="34" r="22"/>${face}<path d="${mouth}M60 56v62${arms}M60 118L46 168M60 118L74 168"/></g>`; };

/** The honeycomb: one cell for each thing to do. on: true or false for each. last: the cell that was filled just now. */
export function comb(on, last = -1, size = 1) {
  const n = Math.min(on.length, 24), wide = n <= 7 ? n : Math.ceil(n / Math.ceil(n / 7)), W = 34, H = 30, at = i => { const row = Math.floor(i / wide); return [22 + (i % wide) * W + (row % 2 ? W / 2 : 0), 30 + row * H]; }, hex = ([x, y]) => `M${x} ${y - 18}l15.6 9v18l-15.6 9l-15.6-9v-18z`, rows = Math.ceil(n / wide), left = on.indexOf(false), full = n > 0 && left < 0, [bx, by] = at(full || left >= n ? n - 1 : left);
  if (!n) return ''; const w = 22 + wide * W + (rows > 1 ? W / 2 : 0) + 8, h = 30 + rows * H;
  return `<svg class="comb${full ? ' full' : ''}" viewBox="0 0 ${w} ${h}" width="${Math.round(w * size)}" height="${Math.round(h * size)}" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} done">${on.slice(0, n).map((x, i) => `<path class="cell${x ? ' on' : ''}${i === last ? ' new' : ''}" d="${hex(at(i))}"/>`).join('')}<g transform="translate(${bx - 20} ${by - 19})"><g class="bee">${BEE}</g></g></svg>`;
}

/** The comic at the end of the brief, one panel at a time. shown: how many panels are open. */
export function comic(rows, shown, esc) {
  const said = t => esc(t).replace(/\*([^*]+)\*/g, '<b class="pun">$1</b>'), panels = rows.filter(r => r.pose !== 'hook').slice(0, 4), hook = rows.find(r => r.pose === 'hook'), all = shown >= panels.length;
  return `<ol class="comic">${panels.slice(0, shown).map((r, i) => { const p = r.pose.split(' ').filter(Boolean), last = i === panels.length - 1; return `<li class="${i === shown - 1 ? 'new' : ''}${last ? ' last' : ''}"><p class="bubble">${said(r.text)}</p><svg viewBox="0 0 ${p.length > 1 ? 240 : 120} 185" aria-hidden="true">${p.length > 1 ? figure(p[0], -6) + figure(p[1], 120) : figure(p[0])}</svg>${last ? '<span class="groan" aria-hidden="true">?!</span>' : ''}</li>`; }).join('')}</ol>${all ? hook ? `<p class="mute">${said(hook.text)}</p>` : '' : `<p><button type="button" class="btn" data-play="panel">${shown === 1 ? 'And Then?' : 'Go On'}</button></p>`}`;
}

/** The cards, in order. x: what app.js knows about this person and this brief. */
export function deck(x) {
  const out = [{ kind: 'cover' }, { kind: x.week ? 'week' : 'day' }]; for (const t of x.todo.slice(0, 8)) out.push({ kind: 'do', t }); for (const q of x.quiz) out.push({ kind: 'quiz', q }); if (x.comic.length) out.push({ kind: 'comic' }); out.push({ kind: 'end' }); return out;
}

/** One card. s: where the person is { n, said, panel, day, last }. x adds the words and links of the page around it. */
export function card(x, cards, s) {
  const { esc, many } = x, c = cards[s.n], on = x.all.map(t => x.done.has(t.key)), got = on.filter(Boolean).length, last = x.all.findIndex(t => t.key === s.last), btn = (act, label, main) => `<button type="button" class="btn${main ? ' main-btn' : ''}" data-play="${act}">${label}</button>`, hive = on.length ? comb(on, last, 1.5) : '';
  const next = btn('next', 'Next', true), body = {
    cover: () => `<p class="eyebrow">${esc(x.when)}</p><h1>${esc(x.hello)}</h1>${x.lead ? `<p class="lead">${esc(x.lead)}</p>` : ''}<ul class="nums">${x.nums.filter(n => n[0]).map(([n, w]) => `<li><b>${n}</b> ${esc(w)}</li>`).join('') || '<li>A quiet one. Nothing is listed.</li>'}</ul>${hive}<p class="act-row">${btn('next', 'Start', true)}<span class="mute">${many(cards.length - 1, 'card')}</span></p>`,
    day: () => `<h1>${esc(x.dayTitle)}</h1>${x.dayRows || '<p class="mute">Nothing else is listed.</p>'}<p class="act-row">${next}</p>`,
    week: () => { const i = Math.min(s.day ?? x.dayAt, x.days.length - 1), d = x.days[i]; return `<h1>The Week in Five</h1><p class="mute">Tap a day.</p><div class="five" role="group" aria-label="Day">${x.days.map((y, k) => `<button type="button" data-play="day.${k}" aria-pressed="${k === i}"><b>${y.name}</b><span>${y.n}</span></button>`).join('')}</div><h2>${esc(d.title)}</h2>${d.rows || '<p class="mute">Nothing listed.</p>'}<p class="act-row">${next}</p>`; },
    do: () => `<p class="eyebrow">${esc(c.t.who)}</p><h1>${esc(c.t.short)}</h1><p><span class="tag${c.t.soon ? ' soon' : ''}">${esc(c.t.when)}</span>${c.t.important ? ' <span class="tag">Important</span>' : ''}</p>${c.t.more}${hive}<p class="act-row">${x.done.has(c.t.key) ? `<b class="yes">Done.</b>${btn('undo.' + s.n, 'Not Yet')}${next}` : `${btn('done.' + s.n, 'Done', true)}${btn('next', 'Later')}`}</p>`,
    quiz: () => { const pick = s.said[c.q.key], right = pick === c.q.answer; return `<p class="eyebrow">Quick check. Nobody keeps the score</p><h1>${c.q.ask}</h1><p class="lead">${esc(c.q.text)}</p><div class="picks" role="group" aria-label="Answers">${c.q.options.map((o, k) => `<button type="button" class="btn${pick ? o === c.q.answer ? ' right' : o === pick ? ' wrong' : '' : ''}" data-play="pick.${k}"${pick ? ' disabled' : ''}>${esc(x.word(c.q, o))}</button>`).join('')}</div>${pick ? `<p class="yes" role="status">${right ? 'Yes, that is it.' : `Not quite. It is ${esc(x.word(c.q, c.q.answer))}.`}</p>` : ''}<p class="act-row">${pick ? next : btn('next', 'Skip')}</p>`; },
    comic: () => `<h1>A Lighter Note</h1>${comic(x.comic, s.panel ?? 1, esc)}<p class="act-row">${(s.panel ?? 1) >= x.comic.filter(r => r.pose !== 'hook').length ? next : btn('next', 'Skip')}</p>`,
    end: () => `<h1>${!on.length ? 'That Is All' : got === on.length ? 'The Comb Is Full' : `${got} of ${on.length} Done`}</h1>${hive}<p>${!on.length ? 'There is nothing for you to act on.' : got === on.length ? 'Everything for you is done. Well done.' : `${on.length - got} ${on.length - got === 1 ? 'is' : 'are'} left. Find ${on.length - got === 1 ? 'it' : 'them'} in My Day when you are ready.`}</p><p class="act-row"><a class="btn main-btn" href="${x.links.today}">Open My Day</a><a class="btn" href="${x.links.other[1]}">${x.links.other[0]}</a>${btn('again', 'Start Again')}</p>`,
  }[c.kind]();
  return `<div class="play" data-kind="${c.kind}"><ol class="steps" aria-hidden="true">${cards.map((_, i) => `<li${i <= s.n ? ' class="on"' : ''}></li>`).join('')}</ol><section class="play-card${s.back ? ' back' : ''}${s.still ? ' still' : ''}" aria-label="Card ${s.n + 1} of ${cards.length}">${body}</section><p class="play-foot">${s.n ? btn('back', 'Back') : '<span></span>'}<a href="${x.links.home}">Close</a></p></div>`;
}
