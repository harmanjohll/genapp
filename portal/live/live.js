/* Daily Ops: relief, late coming and early leaving, and headcounts. Three pages in one frame.
   Each page draws for the person the app already knows, on the app's own tables, and saves through h.live(action, details). What may be done is decided in rules.js.
   h is what the app hands over: db, me, role, today, stamp, words and dates, live, draw, dialog, toast. */
import * as relief from './relief.js';
import * as movement from './movement.js';
import * as emergency from './emergency.js';

const PAGES = { relief, movement, emergency };
export const names = Object.keys(PAGES);
let busy = false, said = '', at = '';
/* One action. While it is on its way nothing else is taken, so two quick taps never save twice. The answer to a refusal stays on the page until the next tap */
async function run(h, name, q, words) {
  if (busy) return false; busy = true; said = '';
  try { await h.live(name, q); busy = false; if (words) h.tell(words); return true; }
  catch (e) { busy = false; said = e.say ?? 'This was not saved. Check the connection, then try again.'; if (!e.say) console.error(e); return false; }
  finally { h.draw(); }
}
const kit = h => ({ ...h, run: (name, q, words) => run(h, name, q, words), say: t => { said = t; h.draw(); } });
export const view = (app, page, id) => { if (at !== page) { at = page; said = ''; } const h = kit(app); return `<div class="lv">${said ? `<p class="warn bad" role="alert">${h.esc(said)}</p>` : ''}${PAGES[page].view(h, id)}</div>`; };
export const click = (el, app, page) => { if (!el.disabled) return PAGES[page].ACT[el.dataset.lv]?.(kit(app), el.dataset, el); };
export const submit = (el, app, page) => PAGES[page].SEND[el.dataset.lvForm]?.(kit(app), el.elements);
/** input: as a person types. changed: once a choice is made. Both keep what was given, so that drawing the page again never loses it. */
export const input = (el, app, page) => PAGES[page].input?.(kit(app), el);
export const changed = (el, app, page) => PAGES[page].changed?.(kit(app), el);
export const leave = () => { said = ''; for (const p of Object.values(PAGES)) p.leave?.(); };
/** Counts that could not be sent, because there was no connection. */
export const again = app => emergency.again(kit(app));
export const waiting = app => ({ relief: relief.waiting(app), movement: movement.waiting(app), emergency: emergency.waiting(app) });
export const banner = app => emergency.banner(app);
export const counting = (app, page, id) => page === 'emergency' && emergency.counting(app, id);
