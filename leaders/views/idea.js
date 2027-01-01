/* One idea, at the length that suits: a minute, a few minutes, aloud, or with a team. */
import { h, icon, mark, button, panel, say, draft, copy } from '../ui.js';
import { paras, steps, items, recall } from '../md.js';
import { picture } from '../pictures.js';
import { canListen, reader } from '../listen.js';
import { row, rows, back, finish, about, trial, min } from './parts.js';
export async function idea(app, r) {
  const i = app.c.find(`idea:${r.id}`); if (!i) return h('div.wrap.pagehead', back('#learn', 'Learn'), h('h1', 'That idea is no longer here')); const item = `idea:${i.id}`, form = ['short', 'long', 'listen', 'hear', 'team', 'ask'].includes(r.form) ? r.form : 'short', { parts } = await app.c.idea(i.id), st = app.state.page;
  if (app.me && !app.was(item)?.forms?.includes(form)) app.mark({ do: 'progress', item, form, state: 'started' });
  const go = f => app.go(`idea-${i.id}--${f}`), aloud = form === 'listen' || form === 'hear', whole = form === 'long' || form === 'listen', team = steps(parts.together);
  const forms = h('div.forms', { role: 'radiogroup', 'aria-label': 'How would you like it?', class: i.strand }, [['short', 'In short', min(i.short)], ['long', 'In full', min(i.long)], ['listen', 'Listen', min(i.long + 1)], ['team', 'With my team', min(i.team)]].map(([f, t, m]) => h('button', { type: 'button', role: 'radio', id: `form-${f}`, 'aria-checked': String(form === f || (f === 'listen' && aloud) || (f === 'team' && form === 'ask')), onclick: () => go(f) }, t, h('span', m))));
  const head = h('header.masthead', { class: i.strand }, back('#learn', 'Learn'), h('p.from', mark(i.strand), app.c.strandName(i.strand)), h('h1', i.title), h('p.line', i.line));
  const draw = picture(i.picture, i.strand), tryIt = h('section.try.dark', h('h2', 'Try this'), h('p', parts.try), h('div.row', button('Make it a small trial', () => trial(app, item), 'main')));
  const linked = [i.case && { type: 'case', ...app.c.cases.find(x => x.id === i.case) }, i.tool && { type: 'tool', ...app.c.tools.find(x => x.id === i.tool) }, i.book && { type: 'book', ...app.c.books.find(x => x.id === i.book) }].filter(x => x?.id), more = linked.length > 0 && h('section.linked', h('h2', 'If you want to go further'), rows(linked, x => row(app, x))), src = items(parts.sources), sources = src.length > 0 && h('details.sources', h('summary', 'Where this comes from'), h('ul', src.map(s => h('li', s))), i.status === 'draft' && h('p', { style: 'margin-top:.7rem' }, 'This piece is a draft. It is waiting for a second pair of eyes.'));
  let body;
  if (form === 'team') body = huddle(app, i, team, parts, item); else if (form === 'ask') body = ask(app, i, parts, item, go);
  else {
    const short = paras(parts.nugget), full = whole ? paras(parts.read) : [], text = h('div.text', { class: aloud ? 'talkable' : '' }, short.map(p => h('p', p)), draw, full.map(p => h('p', p)));
    body = [aloud && player(app, text, i), text, tryIt, form === 'short' && h('p', button(`Read it in full, ${min(i.long)}`, () => go('long'))), more, about(app, item), sources, finish(app, item)];
  }
  return h('article.wrap', { class: i.strand }, head, forms, body);
}

function player(app, text, i) {
  const ps = [...text.querySelectorAll('p')]; if (!canListen()) return h('p.sheet.tint', 'This browser cannot read aloud. You can read it below, or open the app in the browser on your phone.');
  const label = h('span.at', { role: 'status' }), go = h('button.go.round', { type: 'button', id: 'play' }), speed = h('button.quiet.speed', { type: 'button' }, '1×'), q = app.queue, here = location.hash.slice(1);
  const show = ({ at = 0, playing = false, of = ps.length, rate = 1, ended, silent } = {}) => { go.replaceChildren(icon(playing ? 'pause' : 'play')); go.setAttribute('aria-label', playing ? 'Pause' : 'Play'); label.replaceChildren(playing ? 'Reading aloud' : ended ? 'That is the end' : at ? 'Paused' : 'Press play to listen', h('span.of', `Part ${at + 1} of ${of}`)); speed.textContent = `${rate}×`; speed.setAttribute('aria-label', `Speed ${rate}. Change it`); ps.forEach((p, n) => p.classList.toggle('lit', playing && n === at)); const p = ps[at]; if (playing && p) { const b = p.getBoundingClientRect(); if (b.top < 140 || b.bottom > innerHeight - 90) p.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    if (silent) say('This phone did not start reading. Check that the sound is on, or read it below.', 'bad'); if (ended) { app.mark({ do: 'progress', item: `idea:${i.id}`, state: 'done' }); const n = q?.steps[q.steps.indexOf(here) + 1]; if (n && /--listen$/.test(n) && q.steps.includes(here)) { app.state.keepPlaying = true; app.go(n); } } };
  const r = reader(ps.map(p => p.textContent), show); go.addEventListener('click', () => (r.playing ? r.pause() : r.play())); speed.addEventListener('click', () => r.speed()); ps.forEach((p, n) => p.addEventListener('click', () => { r.go(n); if (!r.playing) r.play(); })); app.onleave(() => r.stop()); show(); if (app.state.keepPlaying) { app.state.keepPlaying = false; setTimeout(() => r.play(), 600); }
  return h('div.player.dark', { role: 'group', 'aria-label': 'Listen' }, go, label, h('button.quiet.round', { type: 'button', 'aria-label': 'Back one part', onclick: () => r.back() }, icon('back')), h('button.quiet.round', { type: 'button', 'aria-label': 'On one part', onclick: () => r.next() }, icon('next')), speed);
}

function ask(app, i, parts, item, go) { const q = recall(parts.recall); return [h('section.stage.dark', { style: 'min-height:17rem' }, h('p.soft', { style: 'color:#cfe3d8;margin:0' }, 'Put this on the table. Give it a minute of quiet before anyone speaks.'), h('p.big', steps(parts.together)[0]?.text ?? q.q)), h('div.text', { style: 'margin-top:1.6rem' }, h('p.label', 'What is behind it'), paras(parts.nugget).slice(0, 2).map(p => h('p', p))), h('p', button(`Use the full guide, ${min(i.team)}`, () => go('team'))), finish(app, item)]; }

/** A guide for a short talk with a team: one step at a time, in large type, with a clock that does not shout. */
function huddle(app, i, team, parts, item) {
  const st = app.state.page, plan = [h('p', 'You do not need to prepare. Open this at the table, and take one step at a time. Each step has its own clock.'), h('ol.list', team.map(s => h('li', h('span.m', `${s.mins} min`), h('span', s.text)))), h('div.row', { style: 'margin-top:1.2rem' }, button([icon('play'), 'Start with my team'], () => { st.n = 0; st.from = Date.now(); app.draw(); }, 'main', { id: 'huddle' }), button('Copy the plan', () => copy(`${i.title}\n\n${team.map(s => `${s.mins} minutes: ${s.text}`).join('\n')}`, 'Copied. You can paste it into a message.'), 'quiet'))];
  if (st.n == null) return h('section.huddle', plan, finish(app, item, { title: 'After you have talked' })); const s = team[st.n], clock = h('span.clock'), bar = h('i');
  const tick = () => { const gone = (Date.now() - st.from) / 1000, left = s.mins * 60 - gone; clock.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left` : 'Time to move on, when you are ready'; bar.style.width = `${Math.min(100, gone / (s.mins * 60) * 100)}%`; }; tick(); const t = setInterval(() => { if (!clock.isConnected && Date.now() - st.from > 2000) return clearInterval(t); tick(); }, 1000); app.onleave(() => clearInterval(t)); navigator.wakeLock?.request('screen').then(l => app.onleave(() => l.release().catch(() => {})), () => {});
  const to = n => { st.n = n; st.from = Date.now(); app.draw(); }; return h('section', h('div.stage.dark', h('div.row', h('span', `Step ${st.n + 1} of ${team.length}`), h('span.push', clock)), h('div.track', bar), h('p.big', s.text), h('div.row', st.n > 0 && button('Back', () => to(st.n - 1)), st.n < team.length - 1 ? button('Next step', () => to(st.n + 1), 'main', { id: 'huddle' }) : button('We have finished', () => { st.n = null; app.mark({ do: 'progress', item, form: 'team', state: 'done' }); app.draw(); }, 'main', { id: 'huddle' }))), h('div', { style: 'margin-top:1rem' }, h('p.small.soft', `If someone asks where this comes from: ${i.line}`)));
}
