/* Modules. The app is for every school leader; a module is the part of it that belongs to one group of leaders, or to one course.
   What a module holds comes from content/modules.json and from its admin team, so a new group needs no new screens. Until its team is ready, the module says so. */
import { h, icon, mark, button, link, plural } from '../ui.js';
import { row, rows, back, arcs, KIND } from './parts.js';
import { entry } from './sessions.js';
import { talkCard } from './talk.js';
const DAY = 86400000;
/** One line on where a module stands for this person today. */
function now(app, m) {
  const t = Date.now(), next = (app.d?.sessions ?? []).filter(s => s.module === m.id && s.end > t && app.forMe(s)).sort((a, b) => a.start - b.start)[0], arc = m.arcs?.find(a => app.today >= a.from && app.today <= a.to);
  return m.state === 'soon' ? 'Being prepared' : [arc && `${arc.name}, ${arc.years}`, next && `Next session ${app.when.until(next.start, t)}`].filter(Boolean).join('. ') || 'Open';
}
export const card = (app, m) => h('a.item', { href: `#module-${m.id}`, class: m.strand ?? 'change' }, mark(m.strand ?? 'change'), h('div', h('h3', m.name), h('p', m.line), h('div.meta', h('span', now(app, m)))));
export function modules(app) {
  const mine = app.modules.filter(m => app.isFor(m.id)), rest = app.modules.filter(m => !app.isFor(m.id));
  return h('div.wrap', h('header.pagehead', back('#learn', 'Learn'), h('h1', 'Modules'), h('p', 'Most of this app is for all of us. A module is the part that belongs to one group of leaders, or to one course.')), h('section', h('h2', 'For you'), rows(mine, m => card(app, m))), rest.length > 0 && h('section.block', h('h2', 'For others'), rows(rest, m => card(app, m))));
}
export function module(app, r) {
  const m = app.module(r.id), { d, c } = app; if (!m) return h('div.wrap.pagehead', back('#modules', 'Modules'), h('h1', 'That module is not here'));
  const mine = app.isFor(m.id), run = app.can(m.id), group = m.kind === 'group', top = h('header.masthead', back('#modules', 'Modules'), h('p.from', mark('change'), mine ? 'Your module' : `For ${m.many ?? 'others'}`), h('h1', m.name), h('p.line', m.line)), team = run && h('section.block', h('div.sheet.tint', h('h2', 'For the admin team'), h('p', { style: 'margin:.4rem 0 .9rem' }, m.state === 'soon' ? 'Say what the module is for, name its arcs, and open it when you are ready. Sessions, surveys and notices can begin before that.' : 'You can change what this page says, and plan what comes next.'), h('div.row', link(`#admin-module.${m.id}`, m.state === 'soon' ? 'Set it up' : 'Change this module', 'btn'), link('#admin-session.new', 'Plan a session', 'btn quiet'))));
  if (!mine && !run) return h('article.wrap', top, h('div.sheet.tint', h('p', `This part is for ${m.many}. What we can all use is in Learn, and what we share with one another is in Together.`), h('div.row', link('#learn', 'Go to Learn', 'btn main'), link('#together', 'Go to Together', 'btn quiet'))), team);
  if (d.me?.state === 'waiting') return h('article.wrap', top, h('div.sheet.tint', h('p', { style: 'margin:0' }, 'This will open once the admin team confirms your sign up. Everything under Learn is open to you now.')));
  const t = Date.now(), ses = (d.sessions ?? []).filter(s => s.module === m.id && s.end > t).sort((a, b) => a.start - b.start), past = (d.sessions ?? []).filter(s => s.module === m.id && s.end <= t).sort((a, b) => b.start - a.start), ask = (d.surveys ?? []).filter(s => s.module === m.id && s.for_me && !s.answered), posts = (d.posts ?? []).filter(p => p.module === m.id).sort((a, b) => b.at - a.at), people = (d.people ?? []).filter(p => p.role === m.id), start = (m.start ?? []).map(i => c.find(i)).filter(Boolean);
  const soon = m.state === 'soon' && h('section.sheet.tint', h('h2', 'We are still putting this together'), h('p', { style: 'margin:.5rem 0 0' }, `When it is ready, sessions, conversations and a path of learning for ${m.many} will be here. ${ask.length ? 'You can help to shape it now.' : 'Everything else in the app is open to you already.'}`));
  return h('article.wrap', top, soon, m.arcs?.length > 0 && arcs(app, m),
    ask.length > 0 && h('section.block', { style: 'margin-top:1.6rem' }, h('h2', 'We would like to hear from you'), rows(ask, s => h('a.item', { href: `#survey-${s.id}` }, icon('note'), h('div', h('h3', s.title), h('p', s.line), h('div.meta', h('span', `${plural(s.questions.length, 'question')}. Open until ${app.when.date(s.close)}`)))))),
    (ses.length > 0 || m.state === 'open') && h('section.block', { style: 'margin-top:1.8rem' }, h('div.blockhead', h('h2', 'Coming up'), link('#sessions', 'All sessions')), ses.length ? rows(ses.slice(0, 3), s => entry(app, s)) : h('p.soft', 'Nothing is planned yet.'), past.length > 0 && h('p.small', link(`#session-${past[0].id}`, `Last time: ${past[0].title}`))),
    mine && group && d.round && talkCard(app),
    m.communities?.length > 0 && h('section.block', h('h2', 'Learning communities'), h('p.soft', 'Each takes up a challenge from our schools, and works on it across schools.'), rows(m.communities, x => { const n = people.filter(p => p.nlc === x.id).length; return h('a.item', { href: '#people', class: x.id, onclick: () => { app.state.ppl = { where: 'zone', role: m.id, nlc: x.id, q: '' }; } }, mark(x.id), h('div', h('h3', x.name), h('div.meta', h('span', plural(n, 'person', 'people')), d.me?.nlc === x.id && h('span', 'You are in this one')))); })),
    start.length > 0 && h('section.block', h('h2', 'A good place to begin'), rows(start, x => row(app, x))),
    group && h('section.block', h('div.blockhead', h('h2', `Between ${m.many}`), mine && link('#together', 'See all')), posts.length ? rows(posts.slice(0, 3), p => h('a.item', { href: `#post-${p.id}`, class: p.strand }, mark(p.strand), h('div', h('h3', p.title || KIND[p.kind][0]), h('div.meta', h('span', `${KIND[p.kind][0]} from ${app.who(p.person).name}, ${app.when.ago(p.at, t)}`))))) : h('p.soft', `Nothing here yet. What you share with ${m.many} is read by ${m.many}, and by nobody in another role apart from the admin team.`), people.length > 1 && h('p', { style: 'margin-top:1rem' }, h('a.btn', { href: '#people', onclick: () => { app.state.ppl = { where: 'zone', role: m.id, nlc: '', q: '' }; } }, `Meet the ${people.length} ${m.many}`))), team);
}
