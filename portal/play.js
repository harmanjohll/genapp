/* The brief as a short film that runs by itself: what matters most, one animated picture for each, then the whole day or week, and a moment to say it from memory.
   It says nothing that My Day does not say, and it keeps no score: what is ticked stays with the person.
   A tap is never needed. It helps in three places: Done on a thing to do, a tile turned early, and a question at the end.
   No storage of its own. app.js gives it the brief, and matters.js says what matters. card() writes a card, pace() says how long it stays, and film() moves it.
   The film has one size, whatever is on it, so nothing around it moves when a card changes. */
import { scene, icon, figure } from './scenes.js';

/* The bee is the one of the school's own brief comic */
const BEE = '<g class="bee-body"><ellipse cx="22" cy="17" rx="10" ry="7" fill="#FFE200" stroke="#000C53" stroke-width="1.6"/><path d="M19 11v12M24 11v12" stroke="#000C53" stroke-width="1.6"/><path class="wing" d="M14 12q-8-6-2 2q-6 0 2 3" fill="#fff" stroke="#000C53" stroke-width="1.2"/><path d="M31 17l4-3M31 17l4 3" stroke="#000C53" stroke-width="1.2" fill="none"/></g>';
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

/** The cards, in order. x: what app.js knows about this person and this brief. x.top: the few things to remember. */
export function deck(x) {
  const out = [{ kind: 'cover' }, ...x.top.map(m => ({ kind: 'scene', m })), { kind: x.week ? 'week' : 'day' }]; if (x.top.length > 1) out.push({ kind: 'recall' }); if (x.comic.length) out.push({ kind: 'comic' }); out.push({ kind: 'end' }); return out;
}

/** One card. s: where the person is { n, panel, day, open, last }. x adds the words and links of the page around it. */
export function card(x, cards, s) {
  const { esc, many } = x, c = cards[s.n], on = x.all.map(t => x.done.has(t.key)), got = on.filter(Boolean).length, last = x.all.findIndex(t => t.key === s.last), btn = (act, label, main) => `<button type="button" class="btn${main ? ' main-btn' : ''}" data-play="${act}">${label}</button>`, hive = on.length ? comb(on, last, c.kind === 'end' ? 1.3 : 1.1, c.kind === 'end') : '', open = s.open ?? new Set(), n = x.top.length;
  const next = btn('next', 'Next', true), body = {
    cover: () => `<p class="eyebrow">${esc(x.when)}</p><h1>${esc(x.hello)}</h1>${x.lead ? `<p class="lead">${esc(x.lead)}</p>` : ''}<p class="few">${n ? n === 1 ? 'One thing to remember' : `<b>${n}</b> things to remember` : 'A quiet one. Nothing needs you'}</p>${n ? `<ul class="peek" aria-hidden="true">${x.top.map(m => `<li>${icon(m.kind)}</li>`).join('')}</ul>` : ''}${x.sum ? `<p class="mute">${esc(x.sum)}</p>` : ''}${x.less ? `<p class="mute less">${x.less === 'on' ? '' : 'This device asks for less motion, so the pictures stand still. '}<button type="button" class="linky" data-play="lively">${x.less === 'on' ? 'Turn Off Animation' : 'Turn On Animation'}</button></p>` : ''}<p class="act-row">${btn('next', 'Next', true)}</p>`,
    scene: () => { const m = c.m, did = m.tick && x.done.has(m.key); return `${scene(m.kind)}<p class="clock${did ? ' did' : ''}">${esc(x.at(m))}</p><h1>${esc(m.say)}</h1>${m.more ? `<p class="mute more-text">${esc(m.more)}</p>` : ''}${m.link ? `<p><a href="${esc(m.link)}" target="_blank" rel="noopener noreferrer">Open link</a></p>` : ''}<p class="act-row">${m.tick ? did ? `${next}${btn('undo.' + m.key, 'Not Yet')}<b class="yes">Done.</b>` : `${btn('next', 'Next', true)}${btn('done.' + m.key, 'Done')}` : next}<span class="count">${cards.filter((k, i) => k.kind === 'scene' && i <= s.n).length} of ${n}</span></p>`; },
    day: () => `<h1>${esc(x.dayTitle)}</h1>${x.path.length ? `<ol class="path">${x.path.map(([k, w, u, kind]) => `<li${kind ? ' class="hot"' : ''}><a href="${u}"><span class="k">${esc(k)}</span><i>${kind ? icon(kind) : ''}</i><span class="t">${esc(w)}</span></a></li>`).join('')}</ol>` : '<p class="mute">Nothing else is listed.</p>'}<p class="act-row">${next}</p>`,
    week: () => { const i = Math.min(s.day ?? x.dayAt, x.days.length - 1), d = x.days[i]; return `<h1>The Week in Five</h1><div class="five" role="group" aria-label="Day">${x.days.map((y, k) => `<button type="button" data-play="day.${k}" aria-pressed="${k === i}"><b>${y.name}</b><span>${y.n}</span>${y.kinds.length ? `<em>${y.kinds.map(icon).join('')}</em>` : ''}</button>`).join('')}</div><div class="fresh"><h2>${esc(d.title)}</h2>${d.rows || '<p class="mute">Nothing listed.</p>'}</div><p class="act-row">${next}</p>`; },
    recall: () => `<h1>${n === 2 ? 'What Were the Two?' : `What Were the ${['', '', '', 'Three', 'Four', 'Five'][n] ?? n}?`}</h1><p class="mute">Say them. Then the words appear.</p><ul class="turns${n > 3 ? ' many' : ''}">${x.top.map((m, i) => `<li><button type="button" data-play="turn.${i}"${open.has(i) ? ' class="shown" disabled' : ` aria-label="${esc(x.at(m))}: show the words"`}>${scene(m.kind, true)}<span><b>${esc(x.at(m))}</b>${open.has(i) ? `<span class="words${s.turned === i ? ' new' : ''}">${esc(m.say)}</span>` : '<span class="blank"></span>'}</span></button></li>`).join('')}</ul><p class="act-row">${next}</p>`,
    comic: () => `<h1>A Lighter Note</h1>${comic(x.comic, s.panel ?? 1, esc)}<p class="act-row">${(s.panel ?? 1) >= x.comic.filter(r => r.pose !== 'hook').length ? next : `${btn('panel', 'Go On', true)}${btn('next', 'Skip')}`}</p>`,
    end: () => `<h1>${!on.length ? 'That Is All' : got === on.length ? 'The Comb Is Full' : `${got} of ${on.length} Done`}</h1>${hive}${on.length ? `<ul class="left-list">${x.all.map(t => { const did = x.done.has(t.key); return `<li${did ? ' class="did"' : ''}><span>${esc(t.short)}<small>${esc(t.when)}</small></span><button type="button" class="btn" data-play="${did ? 'undo' : 'done'}.${esc(t.key)}">${did ? 'Not Yet' : 'Done'}</button></li>`; }).join('')}</ul>` : '<p>There is nothing for you to act on.</p>'}<h2>Ask a Question</h2><div class="picks" role="group" aria-label="Questions to try">${x.asks.map((q, k) => btn('ask.' + k, esc(q))).join('')}</div><form class="ask-card" data-ask-card><label><span class="vh">Your question</span><input name="q" type="search" maxlength="200" autocomplete="off" placeholder="Type your own question" value="${esc(s.q ?? '')}"></label><button class="btn">Ask</button></form>${s.q ? `<div class="said-back fresh">${x.answer(s.q)}</div>` : ''}<p class="act-row"><a class="btn main-btn" href="${x.links.today}">Open My Day</a><a class="btn" href="${x.links.other[1]}">${x.links.other[0]}</a></p>`,
  }[c.kind]();
  const at = body.lastIndexOf('<p class="act-row">');
  return `<div class="play" data-kind="${c.kind}">${FAR}<div class="trail" aria-hidden="true"><i></i><ol class="steps">${cards.map((_, i) => `<li${i <= s.n ? ' class="on"' : ''}></li>`).join('')}</ol></div><section class="play-card${['cover', 'scene'].includes(c.kind) ? ' mid' : ''}${s.back ? ' back' : ''}${s.still ? ' still' : ''}" aria-label="Card ${s.n + 1} of ${cards.length}"><div class="play-body">${body.slice(0, at)}</div>${body.slice(at)}</section><p class="play-foot">${btn('back', 'Back')}${c.kind === 'end' ? btn('again', 'Play Again') : btn('hold', s.run ? 'Pause' : 'Play')}<a href="${x.links.home}">Close</a></p><svg class="flier" viewBox="0 0 44 34" width="44" height="34" aria-hidden="true">${BEE}</svg></div>`;
}

/* A comb far away. It moves a little as the film goes on */
const FAR = `<svg class="far" viewBox="0 0 900 190" width="900" height="190" aria-hidden="true"><path d="${[0, 1, 2].flatMap(r => Array.from({ length: 16 }, (_, i) => (i * 7 + r * 5) % 4 ? `M${30 + i * 56 + (r % 2) * 28} ${8 + r * 48}l26 15v30l-26 15l-26-15v-30z` : '')).join('')}"/></svg>`;

/** How long a card stays, and what comes then. Only the last card waits. from, to: how far along its own piece of the trail. */
export function pace(x, c, s, html) {
  const words = html.replace(/<(svg|button)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length, read = (least, most) => Math.round(1000 * Math.min(most, Math.max(least, 1.5 + words / 3.6))), beat = (i, n, then, ms) => ({ ms, from: i / n, to: (i + 1) / n, then: i + 1 < n ? then : 'next' });
  if (c.kind === 'end') return { ms: 0, from: .5, to: .5, then: '' };
  if (c.kind === 'week') { const i = Math.min(s.day ?? x.dayAt, x.days.length - 1); return beat(i, x.days.length, `day.${i + 1}`, read(2.4, 4)); }
  if (c.kind === 'recall') { const n = x.top.length, i = s.open?.size ?? 0; return beat(i, n + 1, 'turn', !i ? 3000 + 500 * n : i < n ? 1600 : 2800); } // first a moment to think, then one after another
  if (c.kind === 'comic') { const n = x.comic.filter(r => r.pose !== 'hook').length, i = Math.min(s.panel ?? 1, n) - 1; return beat(i, n, 'panel', i + 1 < n ? 3000 : 5500); }
  if (c.kind === 'scene' && c.m.tick && x.done.has(c.m.key)) return { ms: 2600, from: .5, to: 1, then: 'next' };
  return { ms: { cover: read(4, 6), scene: read(4.5, 8), day: read(5, 10) }[c.kind], from: 0, to: 1, then: 'next' };
}

/** The film itself. find: gives the film on the page, or nothing. next: what to do when a card's time is over. */
export function film(find, next) {
  let root, now, quiet = false, past = 0, shown, at = null, visit = 0, base = 0, frame = 0, was = 0, own = false, down = false;
  /* Where less motion is asked for, the cards still change by themselves, but nothing slides, flies or scrolls */
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches && !root.closest('.lively'), part = q => root.querySelector(q);
  const size = () => { const top = root.getBoundingClientRect().top + scrollY, bar = document.querySelector('.aos .parts'), under = bar && getComputedStyle(bar).position === 'fixed' ? bar.offsetHeight : 0; root.style.height = `${Math.round(Math.min(660, Math.max(430, innerHeight - top - under - 16)))}px`; };
  /* Where the bee should be: at its place on the trail, or for a moment at the cell that was filled just now */
  const goal = () => {
    const box = root.getBoundingClientRect(), line = part('.trail').getBoundingClientRect(), cell = visit > 0 && part('.cell.new')?.getBoundingClientRect(), f = now.ms && !quiet ? now.from + (now.to - now.from) * Math.min(1, past / now.ms) : now.from, x = Math.min(1, (now.n + f) / Math.max(1, now.of - 1));
    return cell ? [cell.left - box.left + cell.width / 2, cell.top - box.top + cell.height / 2, x] : [line.left - box.left + line.width * x, line.top - box.top + line.height / 2, x];
  };
  const place = (x, y, turn, bob) => { part('.flier').style.transform = `translate(${x - 22}px,${y - 17 + bob}px) scaleX(${turn})`; };
  const step = t => {
    frame = 0; if (!root?.isConnected || root !== find()) return; const gone = Math.min(64, t - was); was = t; const body = part('.play-card .play-body'), on = document.activeElement, held = down || !now.run || body?.contains(on) && on.matches(':focus-visible') && on.tagName !== 'H1';
    if (now.ms && !held) past += gone; if (visit > 0) visit -= gone;
    const [x, y, f] = goal(), k = quiet ? 1 : 1 - Math.exp(-gone / 170), dx = x - at[0]; at = [at[0] + dx * k, at[1] + (y - at[1]) * k]; shown += (f - shown) * k; if (Math.abs(dx) > 14) at.turn = Math.sign(dx); at.turn ??= 1; place(...at, at.turn, quiet || held && now.ms ? 0 : 3 * Math.sin(t / 260)); part('.trail i').style.transform = `scaleX(${shown})`;
    if (!quiet) part('.far').style.transform = `translateX(${-150 * shown}px)`;
    /* A long card moves up by itself while it is read, unless the person moves it */
    if (now.ms && !held && !own && root.dataset.kind !== 'comic' && body.scrollHeight > body.clientHeight + 20) { const p = Math.min(1, Math.max(0, past / now.ms - .3) / .5); body.scrollTop = base + (body.scrollHeight - body.clientHeight - base) * (quiet ? +(p > .5) : p * p * (3 - 2 * p)); }
    if (now.ms && past >= now.ms) { past = 0; const does = now.then; now = { ...now, ms: 0, from: now.to }; next(does); }
    run();
  };
  const run = () => { if (!frame && root) { was ||= performance.now(); frame = requestAnimationFrame(step); } };
  const settle = p => { now = p; quiet = calm(); past = 0; own = false; base = part('.play-card .play-body').scrollTop; root.classList.toggle('held', !p.run); const b = part('.play-foot :is([data-play=hold],[data-play=again])'), end = root.dataset.kind === 'end'; b.dataset.play = end ? 'again' : 'hold'; b.textContent = end ? 'Play Again' : p.run ? 'Pause' : 'Play'; part('[data-play=back]').classList.toggle('off', !p.n); };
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
      if (still || quiet) { old.remove(); if (still) card.querySelector('.play-body').scrollTop = top; } else { old.className = `play-out${old.classList.contains('mid') ? ' mid' : ''}${card.classList.contains('back') ? ' back' : ''}`; old.inert = true; old.querySelectorAll('[data-play]').forEach(b => b.removeAttribute('data-play')); old.setAttribute('aria-hidden', 'true'); setTimeout(() => old.remove(), 340); }
      const seen = still && card.querySelector('.comic .new,.said-back,.words.new'); if (seen) card.querySelector('.play-body').scrollTo({ top: seen.offsetTop - 8, behavior: quiet ? 'auto' : 'smooth' });
      settle(p); visit = still && card.querySelector('.cell.new') ? 900 : 0; run(); return card;
    },
    hold(on) { const kept = past; settle({ ...now, run: on }); past = kept; run(); },
    size: () => root?.isConnected && size(),
  };
}
