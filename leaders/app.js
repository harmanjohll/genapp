/* The frame around every screen: who is here, where they are, and how a change is saved.

     mount(box, { source, home })     source: see source.js. Everything else is worked out here.

   Each screen is a function of `app` that gives back what to show. It is drawn again after every change, so a screen never has to keep itself up to date. */
import { load, when } from './content.js';
import { h, icon, mark, button, panel, say, draft, field, read, link } from './ui.js';
import { today } from './views/today.js';
import { learn } from './views/learn.js';
import { idea } from './views/idea.js';
import { book } from './views/book.js';
import { path } from './views/path.js';
import { sessions, session } from './views/sessions.js';
import { together, post, people, survey } from './views/together.js';
import { talk, talkNow } from './views/talk.js';
import { me } from './views/me.js';
import { module, modules } from './views/module.js';
import { TRY } from './sample.js';
import { welcome, signup } from './views/welcome.js';

/** A large part that many people will not open today loads only when it is opened. */
const later = (open, name) => { let got; return (...a) => (got ? got[name](...a) : open().then(m => (got = m)[name](...a))); };
const tool = later(() => import('./views/tool.js'), 'tool'), theCase = later(() => import('./views/case.js'), 'theCase'), walk = later(() => import('./views/walk.js'), 'walk'), part = later(() => import('./views/course.js'), 'part'), deck = later(() => import('./views/room.js'), 'deck'), room = later(() => import('./views/room.js'), 'room'), admin = later(() => import('./views/admin.js'), 'admin');
const PAGES = { today, learn, idea, case: theCase, tool, walk, book, path, part, deck, module, modules, sessions, session, room, together, post, people, talk, survey, me, admin, join: signup };
const TABS = [['today', 'Today'], ['learn', 'Learn'], ['sessions', 'Sessions'], ['together', 'Together'], ['me', 'Me']], UNDER = { idea: 'learn', case: 'learn', tool: 'learn', walk: 'learn', book: 'learn', path: 'learn', part: 'learn', deck: 'learn', module: 'learn', modules: 'learn', session: 'sessions', room: 'sessions', post: 'together', people: 'together', talk: 'together', survey: 'sessions', admin: 'me', join: 'me' };
export const VERSION = '0.10';

export async function mount(box, { source }) {
  try { const v = localStorage.getItem('sldev.theme'); if (v) document.documentElement.dataset.theme = v; } catch { /* a private window */ }
  let c, d = null, stuck = null, drawn = 0, last = '', leave = [];
  try { c = await load(); d = await source.ask({ do: 'look' }); } catch (e) { if (!c) return box.replaceChildren(h('div.wrap.pagehead', h('h1', 'The app could not open'), h('p', 'Please check your connection, then try again.'), button('Try again', () => location.reload(), 'main'))); stuck = e; }
  const names = new Map(), route = () => { const m = /^#?([a-z]+)(?:-(?!-)(.+?))?(?:--([a-z]+))?$/.exec(decodeURIComponent(location.hash)); return m && PAGES[m[1]] ? { page: m[1], id: m[2] ?? '', form: m[3] ?? '' } : { page: 'today', id: '', form: '' }; };
  const app = {
    c, source, VERSION, state: {}, when, get d() { return d; }, get me() { return d?.me; }, get mine() { return d?.mine ?? { prefs: null, progress: [], notes: [], trials: [], works: [], shelf: [] }; }, get route() { return route(); },
    /* Modules. What came with the app, with what its team has written since */
    get modules() { return c.modules.map(m => ({ ...m, ...(d?.modules ?? []).find(x => x.id === m.id) })); }, module: id => app.modules.find(m => m.id === id), get group() { return app.modules.find(m => m.kind === 'group' && m.id === d?.me?.role) ?? null; }, get today() { return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10); },
    isFor(id) { const m = id && app.module(id); return !m || (m.kind === 'group' ? m.id === d?.me?.role : !m.for || m.for.includes(d?.me?.role)); }, forMe: x => app.isFor(x.module) && (x.scope === 'zone' || (x.scope === 'cluster' ? x.cluster : x.scope) === d?.me?.cluster),
    /** The courses that are open to this person. */
    get courses() { return app.modules.filter(m => m.kind === 'course' && m.state === 'open' && app.isFor(m.id)).map(m => m.id); },
    can: id => !!d?.admin || (!!id && !!d?.runs?.includes(id)), get team() { return !!d?.admin || !!d?.runs?.length; }, teamOf: id => `the admin team${id ? ` for ${app.module(id)?.many ?? app.module(id)?.name ?? 'this module'}` : ''}`,
    /** Whom a session, a survey, a notice or a post is for, in a few words. */
    whom: x => `${x.module ? app.module(x.module)?.many ?? app.module(x.module)?.name : 'All school leaders'}, ${x.scope === 'zone' ? c.zone : `Cluster ${x.scope === 'cluster' ? x.cluster : x.scope}`}`,
    /** Asks the desk to do something, then draws the screen again with what it sent back. Gives false if it was refused. */
    async ask(req, done) { try { const was = d; d = (await source.ask(req)) ?? d; names.clear(); if (done) say(done); if (was !== d) app.draw(); return d; } catch (e) { say(e.message, 'bad'); return false; } },
    /** The same, without drawing: for small marks made while someone is reading. */
    async mark(req) { try { d = (await source.ask(req)) ?? d; return d; } catch { return false; } },
    /** What a room asks for. Its answer is the room alone, so the rest of the app stays as it is. */
    room: req => source.ask(req),
    who(id) { if (!names.size) for (const p of d?.people ?? []) names.set(p.id, p); return names.get(id) ?? { id, name: 'Someone who has left', school: '', cluster: '' }; },
    done: item => app.mine.progress.find(p => p.item === item)?.state === 'done', was: item => app.mine.progress.find(p => p.item === item),
    go(to) { if (location.hash === `#${to}`) app.draw(true); else location.hash = to; }, draw, onleave: f => leave.push(f), note, get queue() { return draft.get('queue') ?? null; },
    /** Several things one after another: a sitting, or a path to listen to. */
    start(title, steps, n = 0) { draft.set('queue', { title, steps, n }); app.go(steps[n]); }, stopQueue() { draft.clear('queue'); app.draw(); },
    async be(email) { source.be(email); draft.wipe(); app.state = {}; d = await source.ask({ do: 'look' }).catch(() => null); names.clear(); location.hash = 'today'; app.draw(true); },
    async reset() { await source.reset(); draft.wipe(); app.state = {}; d = null; names.clear(); location.hash = 'today'; app.draw(true); },
  };
  const wordmark = () => h('a.name', { href: '#today' }, mark(''), h('span', 'SL Development'), h('span.sr', ', go to Today'));
  /** A thought can be kept from anywhere, in a few seconds. Only its writer ever reads it. */
  function note(about = '', start = '') { const key = `note/${about || 'quick'}`, what = c.find(about); panel('Keep a note', ({ close }) => [what && h('p.soft', `On ${what.title}`), field({ id: key, label: 'Your note', hide: true, rows: 5, value: start, placeholder: 'What struck you? What will you do with it?' }), h('p.small.soft', icon('lock'), ' Only you can read this.'), h('div.row', button('Keep it', async () => { const text = read(key); if (!text) return say('Write a few words first.'); if (await app.ask({ do: 'note', text, about }, 'Kept in Me, under Notes.')) { draft.clear(key); close(); } }, 'main'))]); }
  function queueBar() {
    const q = app.queue; if (!q) return null; const here = location.hash.slice(1), n = q.steps.indexOf(here); if (n >= 0 && n !== q.n) { q.n = n; draft.set('queue', q); } if (n < 0) return null; const next = q.steps[n + 1];
    return h('div.queue', h('div.in', h('span.pips', { 'aria-hidden': 'true' }, q.steps.map((_, i) => h('i', { class: i <= n ? 'on' : '' }))), h('span', `${n + 1} of ${q.steps.length}. ${q.title}`), next ? link(`#${next}`, 'Next', 'push') : button('Finish', () => { draft.clear('queue'); app.go('today'); }, 'plain push'), h('button.plain', { type: 'button', 'aria-label': 'Leave this sitting', onclick: app.stopQueue }, icon('close'))));
  }
  /** A session is live: one way in, from wherever the person is */
  const live = () => (d?.sessions ?? []).find(s => s.room === 'open' && (app.forMe(s) || (app.can(s.module) && s.start - Date.now() < 86400000)));
  function roomBar(r) { const s = live(); return s && !(r.page === 'room' && r.id === s.id) ? h('div.queue.live', h('div.in', h('i.pulse', { 'aria-hidden': 'true' }), h('span', 'The room is open', h('small', s.title)), link(`#room-${s.id}${app.can(s.module) ? '--lead' : ''}`, app.can(s.module) ? 'Lead it' : 'Go in', 'btn main push'))) : null; }
  /* draw()          the same screen again, where it was
     draw(true)      as if it had just been opened
     draw('top')     the next step of the same thing: back to the top
     draw('#after')  the same, and bring this part into view */
  function draw(fresh) {
    const r = route(), key = `${r.page}/${r.id}/${r.form}`, moved = fresh === true || key !== last, mine = ++drawn, focus = document.activeElement?.id, caret = document.activeElement?.selectionStart, y = scrollY; last = key; if (moved) { for (const f of leave.splice(0)) f(); app.state.page = {}; }
    if (source.trial && !source.as() && r.page !== 'join') return box.replaceChildren(welcome(app)); if (!d && !source.trial) return box.replaceChildren(h('main', h('div.wrap.pagehead', h('h1', stuck?.status === 401 ? 'Please sign in first' : 'The app could not open'), h('p', stuck?.status === 401 ? 'Close this page, then open the app again from where you sign in.' : stuck?.message ?? 'Please check your connection, then try again.'), button('Try again', () => location.reload(), 'main')))); if (!d?.me && (!d?.admin || r.page === 'join')) return box.replaceChildren(signup(app)); // a person who has signed in, and not yet signed up
    let view; try { view = PAGES[r.page === 'join' ? 'today' : r.page](app, r); } catch (e) { console.error(e); view = trouble(); }
    const show = v => {
      if (mine !== drawn) return; const bare = r.page === 'room' && r.form && v.querySelector?.('main'), main = bare || h('main', { id: 'main', tabindex: '-1' }, h('div', { class: moved ? 'enter' : '' }, v)), at = UNDER[r.page] ?? r.page, soon = (d.surveys ?? []).some(s => s.for_me && !s.answered), dot = { sessions: soon && ', a survey is open', together: talkNow(app)?.mine && ', a conversation is waiting for you' };
      const tabs = h('nav.tabs', { 'aria-label': 'Main' }, TABS.map(([id, t]) => h('a', { href: `#${id}`, 'aria-current': at === id ? 'page' : null }, icon(id), t, dot[id] && [h('i.dot', { 'aria-hidden': 'true' }), h('span.sr', dot[id])])));
      const desktop = matchMedia('(min-width: 860px)').matches;
      if (bare) box.replaceChildren(v); else box.replaceChildren(...[h('header.bar.dark', h('div.in', wordmark(), desktop && tabs, app.team && h('a.btn.quiet.round', { href: '#admin', 'aria-label': 'Admin', title: 'Admin' }, icon('admin')), h('button.quiet.round', { type: 'button', 'aria-label': 'Keep a note', title: 'Keep a note', onclick: () => app.note() }, icon('note')))),
        source.trial && h('div.trial', h('div.in', h('span', 'A trial. The people here are made up, and what you write stays on this device.'), button(`As ${d.me?.name ?? 'visitor'}`, tryAs, 'quiet'))), roomBar(r), queueBar(), main, !desktop && tabs].filter(Boolean));
      for (const c of main.querySelectorAll('.chips.slide')) { const on = c.querySelector('[aria-checked=true], [aria-pressed=true]'); if (on) c.scrollLeft = on.offsetLeft - c.offsetLeft - (c.clientWidth - on.offsetWidth) / 2; }
      if (moved) { scrollTo(0, 0); document.title = `${main.querySelector('h1')?.textContent ?? 'Today'} · School Leadership Development`; if (app.arrived) main.focus({ preventScroll: true }); app.arrived = true; } else if (typeof fresh === 'string') { scrollTo(0, fresh === 'top' ? 0 : y); const e = fresh === 'top' ? main : document.querySelector(fresh); if (fresh !== 'top') e?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); e?.setAttribute('tabindex', '-1'); e?.focus({ preventScroll: true }); } else { scrollTo(0, y); const e = focus && document.getElementById(focus); if (e && document.activeElement !== e && !document.querySelector('dialog[open]')) { e.focus({ preventScroll: true }); try { if (caret != null) e.setSelectionRange(caret, caret); } catch { /* not a text box */ } } }
    };
    if (view instanceof Promise) { const t = setTimeout(() => moved && show(h('div.wrap.pagehead', h('p.soft', { role: 'status' }, 'Opening…'))), 250); view.then(v => { clearTimeout(t); show(v); }, e => { clearTimeout(t); console.error(e); show(trouble()); }); } else show(view);
  }
  const trouble = () => h('div.wrap.pagehead', h('h1', 'This page did not open'), h('p', 'It may be the connection. What you have written is safe.'), h('div.row', button('Try again', () => app.draw(true), 'main'), link('#today', 'Go to Today', 'btn')));
  const tryAs = () => panel('Try it as someone else', ({ close }) => [h('p', 'See the same app through another person’s eyes. Everyone here is made up.'), h('div.as', TRY.map(([id, who]) => { const p = app.who(id); return h('button', { type: 'button', onclick: () => { close(); app.be(`${id}@sample`); } }, h('span', p.name === 'Someone who has left' ? id : p.name, h('small', `${who}${p.cluster ? `. ${p.cluster}` : ''}`))); }), h('button', { type: 'button', onclick: () => { close(); source.be(''); d = null; app.go('join'); draw(true); } }, h('span', 'Sign up as yourself', h('small', 'See what a new person sees')))), h('p', { style: 'margin-top:1.2rem' }, button('Start the trial afresh', () => { close(); app.reset(); }, 'quiet'))]);
  addEventListener('hashchange', () => { document.querySelectorAll('dialog[open]').forEach(x => x.remove()); app.draw(); }); for (const w of [860, 1080]) matchMedia(`(min-width: ${w}px)`).addEventListener('change', () => app.draw());
  /* Around the time of a session, look now and then whether its room has opened. The room itself asks more often */
  let seen = {}; setInterval(async () => { const now = Date.now(), r = route(); if (!d?.me || document.hidden || r.page === 'room' || document.querySelector('dialog[open]')) return; const s = live() ?? (d.sessions ?? []).find(s => app.forMe(s) && s.start - now < 2 * 3600000 && s.end + 3600000 > now); if (!s) return;
    const b = await source.ask({ do: 'room.look', session: s.id, since: seen.of === s.id ? seen.v : undefined }).catch(() => null); if (!b) return; seen = { of: s.id, v: b.version }; if (b.same || (b.room.state === 'open') === (s.room === 'open')) return; d = await source.ask({ do: 'look' }).catch(() => null) ?? d; names.clear(); if (!document.querySelector('dialog[open]')) app.draw(); }, 12000);
  addEventListener('unhandledrejection', e => console.error(e.reason)); app.draw(true);
  /* On a shared server others are writing too, so look again when the person comes back to the screen */
  if (!source.trial) { let at = Date.now(); document.addEventListener('visibilitychange', async () => { if (document.visibilityState === 'visible' && Date.now() - at > 60000 && !document.querySelector('dialog[open]')) { at = Date.now(); const v = d?.version, n = await source.ask({ do: 'look' }).catch(() => null); if (n && n.version !== v) { d = n; names.clear(); app.draw(); } } }); }
}
