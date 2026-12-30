/* Places Admin One-Stop inside another app that people have signed in to already, such as CoCher.
   Nothing is launched and nobody signs in twice: the desk on the same server knows who is asking from that sign in.

     const leave = place(el, { base: '#/admin' });    draws the page that the address asks for. Call leave() before the other app draws something else

   el    an empty element of the other app
   base  where this app's pages begin in the other app's addresses. #/admin/relief is then this app's #/relief
   desk  the address of the server's desk (server/desk.js) */
import { mount } from './app.js';
import { tables, trial } from './config.js';
import { shared } from './shared.js';

let source, look;
const styled = () => look ??= new Promise(ok => { const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('app.css', import.meta.url).href }); l.onload = l.onerror = () => { look.done = true; ok(); }; document.head.append(l); });

export function place(el, { base = '#/admin', desk = '/api/desk' } = {}) {
  el.classList.add('aos-look'); source ??= shared(desk); let off, gone = false; const ai = { get name() { return source.ai(); }, ready: () => !!source.ai(), ask: (_, text, when) => source.think(text, when) };
  // the other app may leave room under its pages for its own bar. A button that stays in sight sits just above that bar
  let up = el.parentElement; while (up && !/auto|scroll/.test(getComputedStyle(up).overflowY)) up = up.parentElement; if (up) el.style.setProperty('--aos-room', `${Math.max(0, parseFloat(getComputedStyle(up).paddingBottom) - 12)}px`);
  const go = () => { if (!gone) off = mount(el, { source, tables, ai, clock: trial.clock, base, routed: true }); };
  if (styled().done) go(); else look.then(go); // the first time, the page waits for its colours
  return () => { gone = true; off?.(); };
}
