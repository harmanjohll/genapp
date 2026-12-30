/* The staff brief as a short film: one card flows into the next, with things to do on the way. Each thing done fills a cell of the honeycomb.
   It says nothing that My Day does not say, and it keeps no score: what is ticked stays with the person, and quick checks are not kept at all.
   No storage of its own. app.js gives it the brief. card() writes a card, pace() says how long it stays, and film() moves it.
   The film has one size, whatever is on it, so nothing around it moves when a card changes. */

/* The bee and the two figures are the ones of the school's own brief comic */
const BEE = '<g class="bee-body"><ellipse cx="22" cy="17" rx="10" ry="7" fill="#FFE200" stroke="#000C53" stroke-width="1.6"/><path d="M19 11v12M24 11v12" stroke="#000C53" stroke-width="1.6"/><path class="wing" d="M14 12q-8-6-2 2q-6 0 2 3" fill="#fff" stroke="#000C53" stroke-width="1.2"/><path d="M31 17l4-3M31 17l4 3" stroke="#000C53" stroke-width="1.2" fill="none"/></g>';
const DOTS = '<circle class="eye" cx="52" cy="31" r="2.2"/><circle class="eye" cx="68" cy="31" r="2.2"/>', SHUT = '<path d="M49 31h6M65 31h6"/>', HAIR = '<path d="M53 14L50 4M60 12V2M67 14L70 4"/>', DOWN = 'M60 66L44 96M60 66L76 96';
const POSE = { 'a-talk': [HAIR + DOTS, 'M50 40q10 8 20 0', 'M60 66L44 96M60 66L82 52'], 'a-grin': [HAIR + DOTS, 'M48 39q12 12 24 0', 'M60 64L40 50M60 64L80 50'], 'a-neutral': [HAIR + DOTS, 'M51 41q9 6 18 0', DOWN], 'b-neutral': [DOTS, 'M52 42h16', DOWN], 'b-deadpan': [SHUT, 'M52 42h16', 'M46 74L74 88M74 74L46 88'], 'b-facepalm': [SHUT, 'M52 43h16', 'M60 66L50 60L58 44M60 66L76 96'] };
const figure = (id, x = 0) => { const [face, mouth, arms] = POSE[id] ?? POSE['b-neutral']; return `<g transform="translate(${x} 0)"><path class="gr" d="M40 171h40"/><circle cx="60" cy="34" r="22"/>${face}<path d="${mouth}M60 56v62${arms}M60 118L46 168M60 118L74 168"/></g>`; };

/** The honeycomb: one cell for each thing to do. on: true or false for each. last: the cell that was filled just now. */
export function comb(on, last = -1, size = 1, bee = true) {
  const n = Math.min(on.length, 24), wide = n <= 7 ? n : Math.ceil(n / Math.ceil(n / 7)), W = 34, H = 30, at = i => { const row = Math.floor(i / wide); return [22 + (i % wide) * W + (row % 2 ? W / 2 : 0), 30 + row * H]; }, hex = ([x, y]) => `M${x} ${y - 18}l15.6 9v18l-15.6 9l-15.6-9v-18z`, rows = Math.ceil(n / wide), left = on.indexOf(false), full = n > 0 && left < 0, [bx, by] = at(full || left >= n ? n - 1 : left);
  if (!n) return ''; const w = 22 + wide * W + (rows > 1 ? W / 2 : 0) + 8, h = 30 + rows * H;
  return `<svg class="comb${full ? ' full' : ''}" viewBox="0 0 ${w} ${h}" width="${Math.round(w * size)}" height="${Math.round(h * size)}" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} done">${on.slice(0, n).map((x, i) => `<path class="cell${x ? ' on' : ''}${i === last ? ' new' : ''}" d="${hex(at(i))}"/>`).join('')}${bee ? `<g transform="translate(${bx - 20} ${by - 19})"><g class="bee">${BEE}</g></g>` : ''}</svg>`;
}

/** The comic at the end of the brief, one panel at a time. shown: how many panels are open. */
export function comic(rows, shown, esc) {
  const said = t => esc(t).replace(/\*([^*]+)\*/g, '<b class="pun">$1</b>'), panels = rows.filter(r => r.pose !== 'hook').slice(0, 4), hook = rows.find(r => r.pose === 'hook'), all = shown >= panels.length;
  return `<ol class="comic">${panels.slice(0, shown).map((r, i) => { const p = r.pose.split(' ').filter(Boolean), last = i === panels.length - 1; return `<li class="${i === shown - 1 ? 'new' : ''}${last ? ' last' : ''}"><p class="bubble">${said(r.text)}</p><svg viewBox="0 0 ${p.length > 1 ? 240 : 120} 185" aria-hidden="true">${p.length > 1 ? figure(p[0], -6) + figure(p[1], 120) : figure(p[0])}</svg>${last ? '<span class="groan" aria-hidden="true">?!</span>' : ''}</li>`; }).join('')}</ol>${all && hook ? `<p class="mute">${said(hook.text)}</p>` : ''}`;
}

/** The cards, in order. x: what app.js knows about this person and this brief. */
export function deck(x) {
  const out = [{ kind: 'cover' }, { kind: x.week ? 'week' : 'day' }]; for (const t of x.todo.slice(0, 8)) out.push({ kind: 'do', t }); for (const q of x.quiz) out.push({ kind: 'quiz', q }); if (x.asks) out.push({ kind: 'ask' }); if (x.comic.length) out.push({ kind: 'comic' }); out.push({ kind: 'end' }); return out;
}

/** One card. s: where the person is { n, said, panel, day, last }. x adds the words and links of the page around it. */
export function card(x, cards, s) {
  const { esc, many } = x, c = cards[s.n], on = x.all.map(t => x.done.has(t.key)), got = on.filter(Boolean).length, last = x.all.findIndex(t => t.key === s.last), btn = (act, label, main) => `<button type="button" class="btn${main ? ' main-btn' : ''}" data-play="${act}">${label}</button>`, hive = on.length ? comb(on, last, c.kind === 'end' ? 1.5 : 1.2, c.kind === 'end') : '';
  const next = btn('next', 'Next', true), body = {
    cover: () => `<p class="eyebrow">${esc(x.when)}</p><h1>${esc(x.hello)}</h1>${x.lead ? `<p class="lead">${esc(x.lead)}</p>` : ''}<ul class="nums">${x.nums.filter(n => n[0]).map(([n, w]) => `<li><b>${n}</b> ${esc(w)}</li>`).join('') || '<li>A quiet one. Nothing is listed.</li>'}</ul>${hive}<p class="act-row">${btn('next', 'Start', true)}<span class="mute">${many(cards.length - 1, 'card')}</span></p>`,
    day: () => `<h1>${esc(x.dayTitle)}</h1>${x.dayRows || '<p class="mute">Nothing else is listed.</p>'}<p class="act-row">${next}</p>`,
    week: () => { const i = Math.min(s.day ?? x.dayAt, x.days.length - 1), d = x.days[i]; return `<h1>The Week in Five</h1><p class="mute">Tap a day.</p><div class="five" role="group" aria-label="Day">${x.days.map((y, k) => `<button type="button" data-play="day.${k}" aria-pressed="${k === i}"><b>${y.name}</b><span>${y.n}</span></button>`).join('')}</div><div class="fresh"><h2>${esc(d.title)}</h2>${d.rows || '<p class="mute">Nothing listed.</p>'}</div><p class="act-row">${next}</p>`; },
    do: () => `<p class="eyebrow">${esc(c.t.who)}</p><h1>${esc(c.t.short)}</h1><p><span class="tag${c.t.soon ? ' soon' : ''}">${esc(c.t.when)}</span>${c.t.important ? ' <span class="tag">Important</span>' : ''}</p>${c.t.more}${hive}<p class="act-row">${x.done.has(c.t.key) ? `${next}${btn('undo.' + s.n, 'Not Yet')}<b class="yes">Done.</b>` : `${btn('done.' + s.n, 'Done', true)}${btn('next', 'Later')}`}</p>`,
    quiz: () => { const pick = s.said[c.q.key], right = pick === c.q.answer; return `<p class="eyebrow">Quick check. Nobody keeps the score</p><h1>${c.q.ask}</h1><p class="lead">${esc(c.q.text)}</p><div class="picks" role="group" aria-label="Answers">${c.q.options.map((o, k) => `<button type="button" class="btn${pick ? o === c.q.answer ? ' right' : o === pick ? ' wrong' : '' : ''}" data-play="pick.${k}"${pick ? ' disabled' : ''}>${esc(x.word(c.q, o))}</button>`).join('')}</div>${pick ? `<p class="yes" role="status">${right ? 'Yes, that is it.' : `Not quite. It is ${esc(x.word(c.q, c.q.answer))}.`}</p>` : ''}<p class="act-row">${pick ? next : btn('next', 'Skip')}</p>`; },
    ask: () => `<h1>Ask a Question</h1><p class="mute">Tap one, or type your own. The app answers from the brief, the calendar and the timetable.</p><div class="picks" role="group" aria-label="Questions to try">${x.asks.map((q, k) => btn('ask.' + k, esc(q))).join('')}</div><form class="ask-card" data-ask-card><label><span class="vh">Your question</span><input name="q" type="search" maxlength="200" autocomplete="off" placeholder="Type your own question" value="${esc(s.q ?? '')}"></label><button class="btn">Ask</button></form>${s.q ? `<div class="said-back fresh">${x.answer(s.q)}</div>` : ''}<p class="act-row">${s.q ? next : btn('next', 'Skip')}</p>`,
    comic: () => `<h1>A Lighter Note</h1>${comic(x.comic, s.panel ?? 1, esc)}<p class="act-row">${(s.panel ?? 1) >= x.comic.filter(r => r.pose !== 'hook').length ? next : `${btn('panel', (s.panel ?? 1) === 1 ? 'And Then?' : 'Go On', true)}${btn('next', 'Skip')}`}</p>`,
    end: () => `<h1>${!on.length ? 'That Is All' : got === on.length ? 'The Comb Is Full' : `${got} of ${on.length} Done`}</h1>${hive}<p>${!on.length ? 'There is nothing for you to act on.' : got === on.length ? 'Everything for you is done. Well done.' : `${on.length - got} ${on.length - got === 1 ? 'is' : 'are'} left. Find ${on.length - got === 1 ? 'it' : 'them'} in My Day when you are ready.`}</p><p class="act-row"><a class="btn main-btn" href="${x.links.today}">Open My Day</a><a class="btn" href="${x.links.other[1]}">${x.links.other[0]}</a>${btn('again', 'Start Again')}</p>`,
  }[c.kind]();
  const at = body.lastIndexOf('<p class="act-row">');
  return `<div class="play" data-kind="${c.kind}">${FAR}<div class="trail" aria-hidden="true"><i></i><ol class="steps">${cards.map((_, i) => `<li${i <= s.n ? ' class="on"' : ''}></li>`).join('')}</ol></div><section class="play-card${['cover', 'do', 'quiz', 'end'].includes(c.kind) ? ' mid' : ''}${s.back ? ' back' : ''}${s.still ? ' still' : ''}" aria-label="Card ${s.n + 1} of ${cards.length}"><div class="play-body">${body.slice(0, at)}</div>${body.slice(at)}</section><p class="play-foot">${btn('back', 'Back')}${btn('hold', s.run ? 'Pause' : 'Play')}<a href="${x.links.home}">Close</a></p><svg class="flier" viewBox="0 0 44 34" width="44" height="34" aria-hidden="true">${BEE}</svg></div>`;
}

/* A comb far away. It moves a little as the film goes on */
const FAR = `<svg class="far" viewBox="0 0 900 190" width="900" height="190" aria-hidden="true"><path d="${[0, 1, 2].flatMap(r => Array.from({ length: 16 }, (_, i) => (i * 7 + r * 5) % 4 ? `M${30 + i * 56 + (r % 2) * 28} ${8 + r * 48}l26 15v30l-26 15l-26-15v-30z` : '')).join('')}"/></svg>`;

/** How long a card stays when the film runs by itself, and what comes then. Nothing in then: it waits for the person. from, to: how far along its own piece of the trail. */
export function pace(x, c, s, html) {
  const words = html.replace(/<(svg|button|h1)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length, read = (least, most) => Math.round(1000 * Math.min(most, Math.max(least, 2 + words / 3))), beat = (i, n, then, ms) => ({ ms, from: i / n, to: (i + 1) / n, then: i + 1 < n ? then : 'next' }), wait = { ms: 0, from: .5, to: .5, then: '' };
  if (c.kind === 'week') { const i = Math.min(s.day ?? x.dayAt, x.days.length - 1); return beat(i, x.days.length, `day.${i + 1}`, read(3, 8)); }
  if (c.kind === 'comic') { const n = x.comic.filter(r => r.pose !== 'hook').length, i = Math.min(s.panel ?? 1, n) - 1; return beat(i, n, 'panel', i + 1 < n ? 3400 : 6500); }
  if (c.kind === 'quiz') return s.said[c.q.key] ? { ms: 3000, from: .5, to: 1, then: 'next' } : wait;
  if (c.kind === 'do' && x.done.has(c.t.key)) return { ms: 2600, from: .5, to: 1, then: 'next' };
  return ['ask', 'end'].includes(c.kind) ? wait : { ms: read(5, c.kind === 'cover' ? 8 : 15), from: 0, to: 1, then: 'next' };
}

/** The film itself. find: gives the film on the page, or nothing. next: what to do when a card's time is over. */
export function film(find, next) {
  let root, now, past = 0, shown, at = null, visit = 0, base = 0, frame = 0, was = 0, own = false, down = false;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches, part = q => root.querySelector(q);
  const size = () => { const top = root.getBoundingClientRect().top + scrollY, bar = document.querySelector('.aos .parts'), under = bar && getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0; root.style.height = `${Math.round(Math.min(660, Math.max(430, innerHeight - top - under - 16)))}px`; };
  /* Where the bee should be: at its place on the trail, or for a moment at the cell that was filled just now */
  const goal = () => {
    const box = root.getBoundingClientRect(), line = part('.trail').getBoundingClientRect(), cell = visit > 0 && part('.cell.new')?.getBoundingClientRect(), f = now.ms ? now.from + (now.to - now.from) * Math.min(1, past / now.ms) : now.from, x = Math.min(1, (now.n + f) / Math.max(1, now.of - 1));
    return cell ? [cell.left - box.left + cell.width / 2, cell.top - box.top + cell.height / 2, x] : [line.left - box.left + line.width * x, line.top - box.top + line.height / 2, x];
  };
  const place = (x, y, turn, bob) => { part('.flier').style.transform = `translate(${x - 22}px,${y - 17 + bob}px) scaleX(${turn})`; };
  const step = t => {
    frame = 0; if (!root?.isConnected || root !== find()) return; const gone = Math.min(64, t - was); was = t; const body = part('.play-card .play-body'), on = document.activeElement, held = down || !now.run || body?.contains(on) && on.matches(':focus-visible') && on.tagName !== 'H1';
    if (now.ms && !held) past += gone; if (visit > 0) visit -= gone;
    const [x, y, f] = goal(), k = 1 - Math.exp(-gone / 170), dx = x - at[0]; at = [at[0] + dx * k, at[1] + (y - at[1]) * k]; shown += (f - shown) * k; if (Math.abs(dx) > 14) at.turn = Math.sign(dx); at.turn ??= 1; place(...at, at.turn, held && now.ms ? 0 : 3 * Math.sin(t / 260)); part('.trail i').style.transform = `scaleX(${shown})`;
    part('.far').style.transform = `translateX(${-150 * shown}px)`;
    /* A long card moves up by itself while it is read, unless the person moves it */
    if (now.ms && !held && !own && root.dataset.kind !== 'comic' && body.scrollHeight > body.clientHeight + 20) { const p = Math.min(1, Math.max(0, past / now.ms - .3) / .5); body.scrollTop = base + (body.scrollHeight - body.clientHeight - base) * p * p * (3 - 2 * p); }
    if (now.ms && past >= now.ms) { past = 0; const does = now.then; now = { ...now, ms: 0, from: now.to }; next(does); }
    run();
  };
  const run = () => { if (!frame && root && !calm()) { was ||= performance.now(); frame = requestAnimationFrame(step); } };
  const settle = p => { now = p; past = 0; own = false; base = part('.play-card .play-body').scrollTop; root.classList.toggle('calm', calm()); root.classList.toggle('held', !p.run); part('[data-play=hold]').textContent = p.run ? 'Pause' : 'Play'; part('[data-play=back]').classList.toggle('off', !p.n); };
  return {
    /* The page was drawn: begin here */
    start(p) {
      const el = find(); if (!el) return void (root = null); if (root !== el) { root = el; size(); visit = 0; was = 0; root.addEventListener('pointerdown', e => { down = !e.target.closest('button,a,input'); }); root.addEventListener('wheel', () => { own = true; past = 0; }, { passive: true }); root.addEventListener('touchmove', () => { own = true; past = 0; }, { passive: true }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(k, () => { down = false; }); }
      settle(p); const [x, y, f] = goal(); at = [x, y]; shown = f; place(x, y, 1, 0); part('.trail i').style.transform = `scaleX(${f})`; run();
    },
    /* The next card flows in while the last one flows out. On the same card, only what is new moves */
    show(html, p, still) {
      if (!root?.isConnected) return; const t = document.createElement('template'); t.innerHTML = html; const el = t.content.firstElementChild, card = el.querySelector('.play-card'), old = part('.play-card'), top = part('.play-card .play-body').scrollTop; root.querySelectorAll('.play-out').forEach(x => x.remove());
      root.dataset.kind = el.dataset.kind; part('.steps').replaceWith(el.querySelector('.steps')); old.after(card);
      if (still || calm()) { old.remove(); if (still) card.querySelector('.play-body').scrollTop = top; } else { old.className = `play-out${old.classList.contains('mid') ? ' mid' : ''}${card.classList.contains('back') ? ' back' : ''}`; old.inert = true; old.querySelectorAll('[data-play]').forEach(b => b.removeAttribute('data-play')); old.setAttribute('aria-hidden', 'true'); setTimeout(() => old.remove(), 340); }
      const seen = still && card.querySelector('.comic .new,.said-back'); if (seen) card.querySelector('.play-body').scrollTo({ top: seen.offsetTop - 8, behavior: calm() ? 'auto' : 'smooth' });
      settle(p); visit = still && card.querySelector('.cell.new') ? 900 : 0; if (calm()) { const [x, y, f] = goal(); at = [x, y]; shown = f; place(x, y, 1, 0); part('.trail i').style.transform = `scaleX(${f})`; } else run(); return card;
    },
    hold(on) { const kept = past; settle({ ...now, run: on }); past = kept; run(); },
    size: () => root?.isConnected && size(),
  };
}
