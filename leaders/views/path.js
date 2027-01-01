/* A path: a few pieces in a good order. It remembers where you are, and nothing is locked. */
import { h, icon, mark, button, plural } from '../ui.js';
import { row, rows, back, min, href } from './parts.js';
export function path(app, r) {
  const p = app.c.find(`path:${r.id}`); if (!p) return h('div.wrap.pagehead', back('#learn', 'Learn'), h('h1', 'That path is no longer here')); const on = app.mine.prefs?.path === p.id, steps = p.steps.map(s => ({ item: s, ...app.c.find(s) })), done = steps.filter(s => app.done(s.item)).length, next = steps.find(s => !app.done(s.item)), time = steps.reduce((n, s) => n + (s.long ?? s.mins ?? 0), 0), ideas = steps.filter(s => s.type === 'idea');
  return h('article.wrap', { class: p.strand }, h('header.masthead', back('#learn', 'Learn'), h('p.from', mark(p.strand), `A path. ${plural(steps.length, 'step')}, about ${min(time)} in all`), h('h1', p.title), h('p.line', p.line)),
    h('div.row', { style: 'margin-bottom:1.6rem' }, next ? button(done ? 'Carry on' : 'Begin', async () => { if (!on) await app.mark({ do: 'prefs', path: p.id }); app.start(p.title, p.steps.map(s => href(s, s.startsWith('idea:') ? 'long' : '').slice(1)), steps.indexOf(next)); }, 'main') : h('b', 'You have walked the whole path.'), button([icon('listen'), 'Listen to the ideas'], () => app.start(p.title, ideas.map(i => `idea-${i.id}--listen`)), 'quiet'), button(on ? 'Stop following' : 'Follow it, a piece at a time', () => app.ask({ do: 'prefs', path: on ? '' : p.id }, on ? 'You are no longer following this path.' : 'Today will offer you the next piece.'), 'quiet')),
    done > 0 && h('p.small.soft', `${done} of ${steps.length} done`), rows(steps, s => row(app, s, { form: s.type === 'idea' ? 'long' : '' })));
}
