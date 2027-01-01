/* Pieces that several screens share: a row in a list, what happens when something is finished, and the boxes for sharing and for a small trial. */
import { h, icon, mark, button, link, panel, field, read, draft, say, chips, choose, plural, prose } from '../ui.js';
import { FILES } from '../server/desk.js';
export const KIND = { reflection: ['Reflection', 'Something you noticed, or are still thinking about'], ask: ['Ask', 'A question for the others'], offer: ['Offer', 'Something you can help with'], problem: ['Problem to work on', 'A difficulty that two or three schools could take up together'], resource: ['Resource', 'A guide, a template or a link that others can use'] };
const WAY = { read: ['read', 'Read'], listen: ['listen', 'Listen'], decide: ['decide', 'Decide'], make: ['make', 'Make'], talk: ['talk', 'Talk'], book: ['book', 'Book'], walk: ['walk', 'Walk'] };
/** What a part of a course is called, by its kind. */
export const PART = { cards: 'Lesson', picture: 'Picture', sort: 'Quick try', flag: 'Quick try', task: 'Task', story: 'Story', check: 'Five questions' };
const TYPE = { idea: 'Idea', case: 'Case', tool: 'Tool', book: 'Book', path: 'Path', walk: 'Walk' };
export const min = n => plural(n, 'minute');
/** Where a serving opens. A sitting is a few pages one after another, so it starts a queue and not a page. */
export const href = (item, form) => `#${item.replace(':', '-')}${form ? `--${form}` : ''}`;
const FORM = { short: 'short', long: 'long', listen: 'listen', hear: 'hear', team: 'team', ask: 'ask' };
export function open(app, s) {
  if (s.type === 'sitting') { const i = app.c.ideas.find(x => x.id === s.id); return app.start('A longer sitting', [`idea-${s.id}--long`, i.case && `case-${i.case}`, i.tool && `tool-${i.tool}`].filter(Boolean)); }
  if (s.type === 'path') return app.start(s.title, app.c.paths.find(p => p.id === s.id).steps.filter(x => x.startsWith('idea:')).map(x => `${x.replace(':', '-')}--listen`));
  draft.clear('queue'); app.go(href(s.item, FORM[s.form]).slice(1));
}
export const how = s => { const w = WAY[s.way]; return [icon(s.type === 'sitting' ? 'stack' : w[0]), s.type === 'sitting' ? `A longer sitting, ${min(s.mins)}` : s.type === 'path' ? `Listen to a path, ${min(s.mins)}` : s.type === 'book' ? 'A book for the evening' : s.form === 'ask' ? 'One question for the table, 3 minutes' : `${w[1]}, ${min(s.mins)}`]; };
export function row(app, x, { extra, form, meta } = {}) {
  const type = x.type ?? 'part', item = `${type}:${x.id}`, was = app.was(item), time = { idea: () => `${min(x.short)}, or ${min(x.long)}`, case: () => min(x.mins), tool: () => min(x.mins), walk: () => min(x.mins), book: () => x.by, path: () => plural(x.steps.length, 'step'), part: () => min(x.mins) }[type]();
  return h('a.item', { href: href(item, form), class: `${x.strand} ${was?.state === 'done' ? 'was' : ''}` }, mark(x.strand), h('div', h('h3', x.title), h('p', x.line ?? x.why), h('div.meta', meta ?? [h('span', `${TYPE[x.type] ?? PART[x.kind]}. ${time}`), was?.state === 'done' && h('span', 'Done'), x.private && h('span', 'Private'), extra])));
}
export const rows = (list, f) => h('ul.list', list.map(x => h('li', f(x))));
export const back = (to, text) => link(to, [icon('back'), text], 'backlink');
export const person = (app, id) => { const p = app.who(id); return [h('b', p.name), p.school && h('span', [app.module(p.role)?.one, p.school, p.cluster].filter(Boolean).join(', '))]; };
/** The long arc of a module, with where we are now. */
export const arcs = (app, m) => [h('div.arc', { role: 'list', 'aria-label': `The arcs for ${m.name}` }, m.arcs.map(a => { const on = app.today >= a.from && app.today <= a.to; return h('div', { role: 'listitem', class: on ? 'on' : '' }, h('b', a.name), a.years, on && h('span.sr', ', now')); })), h('details.small', h('summary', { style: 'min-height:44px;display:flex;align-items:center;cursor:pointer' }, 'What each part holds'), m.arcs.map(a => h('p', h('b', `${a.name}. `), a.line)))];

/** One step at a time, in large type, with a clock that does not shout. st keeps the step and when it began. */
export function stage(app, steps, st, end, last = 'We have finished') {
  const s = steps[st.n], clock = h('span.clock'), bar = h('i');
  const tick = () => { const gone = (Date.now() - st.from) / 1000, left = s.mins * 60 - gone; clock.textContent = left > 0 ? `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left` : 'Time to move on, when you are ready'; bar.style.width = `${Math.min(100, gone / (s.mins * 60) * 100)}%`; }; tick(); const t = setInterval(() => { if (!clock.isConnected && Date.now() - st.from > 2000) return clearInterval(t); tick(); }, 1000); app.onleave(() => clearInterval(t)); navigator.wakeLock?.request('screen').then(l => app.onleave(() => l.release().catch(() => {})), () => {});
  const to = n => { st.n = n; st.from = Date.now(); app.draw(); };
  return h('div.stage.dark', h('div.row', h('span', `Step ${st.n + 1} of ${steps.length}`), h('span.push', clock)), h('div.track', bar), h('p.big', s.text), s.more && h('p.more', s.more), h('div.row', st.n > 0 && button('Back', () => to(st.n - 1)), st.n < steps.length - 1 ? button('Next step', () => to(st.n + 1), 'main', { id: 'huddle' }) : button(last, () => { st.n = null; end(); }, 'main', { id: 'huddle' })));
}
/** What others have said about the same thing. */
export function about(app, item) {
  const posts = (app.d.posts ?? []).filter(p => p.about === item).sort((a, b) => b.at - a.at).slice(0, 3); if (!posts.length) return null;
  return h('section.linked', h('h2', 'What others made of it'), rows(posts, p => h('a.item', { href: `#post-${p.id}`, class: p.strand }, mark(p.strand), h('div', h('h3', p.title || KIND[p.kind][0]), h('p', p.text.length > 150 ? `${p.text.slice(0, 145).replace(/\s\S*$/, '')}…` : p.text), h('div.meta', h('span', `${app.who(p.person).name}, ${app.who(p.person).cluster}`))))));
}

/** The end of anything. There is always one clear thing to do next, and a clear way to stop. */
export function finish(app, item, { title = 'Before you go', start = '' } = {}) {
  const was = app.was(item), x = app.c.find(item), q = app.queue, here = location.hash.slice(1), at = q?.steps.indexOf(here) ?? -1, next = at >= 0 ? q.steps[at + 1] : '', end = async feel => { await app.mark({ do: 'progress', item, state: 'done', feel }); app.draw(); };
  const feels = chips({ label: 'How was this for you?', options: [['useful', 'Useful now'], ['later', 'Not now'], ['known', 'I know this']], value: was?.feel ?? '', onpick: end });
  const soon = was?.feel === 'useful' && item.startsWith('idea:') ? 'Good. We will ask you about it in three days, so that it stays.' : was?.feel === 'later' ? 'Noted. We will keep it out of your way for two weeks.' : was?.feel === 'known' ? 'Noted. We will not offer it again.' : '';
  return h('section.finish', h('h2', title), h('p.soft', 'How was this for you? It helps the app to choose better.'), feels, soon && h('p.small.soft', { role: 'status' }, soon),
    h('div.row', button([icon('tick'), 'Try it'], () => trial(app, item), 'quiet'), button([icon('note'), 'Keep a note'], () => app.note(item, start), 'quiet'), app.d.me?.state === 'in' && !x?.private && button([icon('send'), 'Share a thought'], () => compose(app, { about: item, kind: 'reflection', strand: x?.strand }), 'quiet')),
    h('div.row', { style: 'margin-top:1rem' }, next ? [button('Go on to the next', async () => { await app.mark({ do: 'progress', item, state: 'done' }); app.go(next); }, 'main'), h('span.small.soft', app.c.find(next.replace(/--.*$/, '').replace('-', ':'))?.title ?? '')] : button('Done', async () => { await app.mark({ do: 'progress', item, state: 'done' }); draft.clear('queue'); app.state.thanks = true; app.go('today'); }, 'main')));
}

/** One small change, a short time, and a date to look back. */
export function trial(app, item = '', had = {}) {
  const x = app.c.find(item), key = `trial/${had.id ?? item ?? 'new'}`, days = [['7', 'In a week'], ['14', 'In two weeks'], ['28', 'In four weeks'], ['70', 'At the end of term']];
  panel('A small trial', ({ close }) => [x && h('p.soft', `From ${x.title}`), field({ id: `${key}/when`, label: 'When', hint: 'Tie it to something that will happen anyway.', value: had.when ?? '', placeholder: 'When the Monday meeting ends', max: 300 }), field({ id: `${key}/then`, label: 'I will', value: had.then ?? '', rows: 2, placeholder: 'walk the second floor, and only look', max: 300 }), field({ id: `${key}/look`, label: 'What do we hope to see?', hint: 'And what would tell us to stop?', value: had.look_for ?? '', rows: 2, max: 300 }), choose({ id: `${key}/days`, label: 'When shall we look back?', options: days, value: '14' }), h('p.small.soft', icon('lock'), ' Only you can read this. It comes back to you on the day.'),
    h('div.row', button('Start the trial', async () => { const when = read(`${key}/when`), then = read(`${key}/then`); if (!then) return say('Say what you will try.'); if (await app.ask({ do: 'trial', id: had.id, when, then, look_for: read(`${key}/look`), days: +read(`${key}/days`, '14'), about: item }, 'Your trial has begun.')) { draft.clear(key); close(); } }, 'main'))]);
}
export const sentence = t => `${t.when ? `${t.when.replace(/[,.]\s*$/, '')}, ` : ''}${/^i\b/i.test(t.then) ? t.then.replace(/^i\b/i, t.when ? 'I' : 'I') : `I will ${t.then}`}`.replace(/([^.!?])$/, '$1.').replace(/^./, c => c.toUpperCase());
/** Looking back at a trial that is due. */
export function lookBack(app, t) {
  const key = `back/${t.id}`; panel('Looking back', ({ close }) => { const save = (more, done) => async () => { if (await app.ask({ do: 'trial', id: t.id, result: read(`${key}/r`, t.result), ...more }, done)) { draft.clear(key); close(); } };
    return [h('p', { class: 'big', style: 'font-size:1.25rem' }, sentence(t)), t.look_for && h('p.soft', `You hoped to see: ${t.look_for}`), field({ id: `${key}/r`, label: 'What happened?', hint: 'It may not have worked, or you may not have started. Both are worth a line.', rows: 4, value: t.result }), h('div.row', button('Keep doing it', save({ state: 'done' }, 'Kept. It is in your thread.'), 'main'), button('Change it, and try again', save({ state: 'on', days: 14 }, 'We will look again in two weeks.')), button('Let it go', save({ state: 'gone' }, 'Let go. What you learnt is in your thread.'), 'quiet'))]; });
}

/** Writing something for others. Who will see it is chosen here, and said again on the button. */
export function compose(app, had = {}) {
  const key = `post/${had.id ?? had.about ?? 'new'}`, me = app.me, mine = app.group, st = { kind: had.kind ?? 'reflection', module: mine ? had.module ?? mine.id : '', scope: me.cluster ? had.scope ?? 'cluster' : 'zone', file: had.file ?? null, busy: '' }, x = app.c.find(had.about), ses = (app.d.sessions ?? []).find(s => s.id === had.session), W = k => `${key}/${k}`;
  panel(had.id ? 'Change your post' : 'Share with others', ({ close, draw }) => [(x || ses) && h('p.soft', `On ${(x ?? ses).title}`),
    chips({ label: 'What is it?', options: Object.entries(KIND).map(([k, [t]]) => [k, t]), value: st.kind, onpick: v => { st.kind = v; draw(); } }), h('p.hint', { style: 'margin:.5rem 0 1rem' }, `${KIND[st.kind][1]}.`),
    field({ id: W('title'), label: st.kind === 'reflection' ? 'A title, if you like' : 'Title', value: had.title ?? '', max: 160 }), field({ id: W('text'), label: st.kind === 'problem' ? 'What happens, to whom, and how often?' : 'Your words', hint: st.kind === 'problem' ? 'Leave the answer out for now. Please leave out names of people.' : 'Please leave out names of staff and students.', rows: 5, value: had.text ?? '' }),
    field({ id: W('link'), label: 'A link, if there is one', type: 'url', value: had.link ?? '', placeholder: 'https://' }),
    h('div.field', h('span.label', 'A file, if there is one'), st.file ? h('div.row', h('span.attach', icon('file'), st.file.name), button('Take it off', () => { st.file = null; draw(); }, 'quiet')) : h('label.btn', { for: W('file'), style: 'font-weight:600' }, icon('file'), 'Choose a file'), h('input', { id: W('file'), type: 'file', class: 'sr', accept: Object.keys(FILES).map(e => `.${e}`).join(','), onchange: e => { const f = e.target.files[0]; if (!f) return; if (f.size > 3e6) return say('That file is too large. Please keep it under 3 MB, or share a link to it.', 'bad'); if (!FILES[f.name.split('.').pop().toLowerCase()]) return say('Please use PDF, Word, PowerPoint, Excel, a picture or plain text.', 'bad'); st.file = { name: f.name, blob: f }; draw(); } }), h('p.hint', { style: 'margin-top:.4rem' }, 'Up to 3 MB.')),
    choose({ id: W('strand'), label: 'What is it about?', value: had.strand ?? '', options: [['', 'Anything'], ...app.c.strands.map(s => [s.id, s.name])] }),
    mine && [h('span.label', 'Who should see it?'), chips({ label: 'Who should see it?', options: [[mine.id, mine.many], ['', 'All school leaders']], value: st.module, onpick: v => { st.module = v; draw(); } })], me.cluster && [h('span.label', { style: mine ? 'margin-top:1rem' : null }, mine ? 'Where?' : 'Who should see it?'), chips({ label: 'Where?', options: [['cluster', `Cluster ${me.cluster}`], ['zone', 'The whole zone']], value: st.scope, onpick: v => { st.scope = v; draw(); } })],
    h('div.row', { style: 'margin-top:1.3rem' }, button(st.busy || (had.id ? 'Save' : `Share with ${st.module ? mine?.many ?? 'them' : 'all leaders'} in ${st.scope === 'zone' ? 'the zone' : me.cluster}`), async () => {
      if (st.busy) return; const title = read(W('title')), text = read(W('text')); if (!title && !text) return say('Write a few words first.'); st.busy = 'Sending…'; draw();
      try { let file = st.file; if (file?.blob) file = await send(app, file.blob); const ok = await app.ask({ do: 'post', id: had.id, kind: st.kind, module: st.module, scope: st.scope, title, text, link: read(W('link')), strand: read(W('strand')), about: had.about, session: had.session, ...(st.file?.blob ? { file } : st.file ? {} : { file: null }) }, had.id ? 'Saved.' : 'Shared. Thank you.'); if (ok) { draft.clear(key); close(); if (!had.id) app.go(`post-${ok.saved}`); return; } } catch (e) { say(e.message, 'bad'); } st.busy = ''; draw();
    }, 'main', { disabled: !!st.busy }))], { wide: true });
}
const SIZE = 45000; // small enough, once written as text, for whatever stands in front of a server
async function send(app, blob) {
  const b = new Uint8Array(await blob.arrayBuffer()), id = crypto.randomUUID().slice(0, 18), of = Math.max(1, Math.ceil(b.length / SIZE));
  for (let n = 0; n < of; n++) { let t = ''; for (const x of b.subarray(n * SIZE, (n + 1) * SIZE)) t += String.fromCharCode(x); await app.source.ask({ do: 'piece', file: id, n, data: btoa(t) }); } return { id, name: blob.name, of };
}
export async function fetchFile(app, file) { const bits = []; for (let n = 0; n < file.of; n++) { const r = await app.source.ask({ do: 'file', file: file.id, n }); bits.push(Uint8Array.from(atob(r.data), c => c.charCodeAt(0))); } return new Blob(bits, { type: file.type }); }
export { prose };
