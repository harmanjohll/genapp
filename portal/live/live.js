/* Daily Ops: relief, late coming and early leaving, headcounts, and the table top exercise. Events and My Class Lists use the same frame.
   Each page draws for the person the app already knows, on the app's own tables, and saves through h.live(action, details). What may be done is decided in rules.js.
   h is what the app hands over: db, me, role, today, stamp, words and dates, live, draw, dialog, toast. */
import * as relief from './relief.js';
import * as movement from './movement.js';
import * as emergency from './emergency.js';
import * as practice from './practice.js';
import * as ttx from './ttx.js';
import * as events from './events.js';
import * as lists from '../mylists.js';
import { btn } from './words.js';

const PAGES = { relief, movement, emergency, practice, ttx, events, lists };
const ALONE = ['practice', 'ttx', 'lists']; // pages with a heading of their own
export const names = Object.keys(PAGES);
let busy = false, said = '', at = '', done = '';
/* The last change of this person, which they can take back for some minutes. The words are the ones they just read, or these */
const LAST = { 'away.add': 'Marked as away', 'away.end': 'Not away after all', 'relief.set': 'Relief changed', 'relief.fill': 'Relief chosen for all', 'relief.tell': 'Relief teachers told', 'relief.note': 'Work for the class saved', 'move.late': 'Recorded as late', 'move.early': 'Recorded as leaving early', 'move.out': 'Seen out', 'move.cancel': 'Record removed', 'move.told': 'Marked as told',
  'event.add': 'The event is made', 'event.set': 'The details changed', 'event.need': 'The list of tasks changed', 'event.task': 'The task is saved', 'event.students': 'The student list is saved', 'event.staff': 'The staff going changed', 'event.risks': 'Hazards added', 'event.risk': 'The risk assessment changed', 'event.send': 'Sent for approval', 'event.recall': 'Taken back', 'event.check': 'Checked', 'event.approve': 'Approved', 'event.back': 'Sent back', 'event.cancel': 'The event is cancelled', 'event.restore': 'Brought back', 'event.remove': 'The event is deleted' };
export const upFrom = events.upFrom;
const back = h => h.step && LAST[h.step] ? `<p class="last" role="group" aria-label="Your last change"><span>${h.esc(/^move\.(late|early)$/.test(h.step) && done || LAST[h.step])}.${/tell|told/.test(h.step) ? ' A message already sent stays sent.' : ''}</span>${btn('undo', 'Undo')}</p>` : '';
/* Where the practice stands, for whoever is not in it */
const invite = h => h.practice && !h.practice.in && (h.practice.date || h.role.master) ? `<p class="mute invite">${h.practice.date ? 'A practice is open. ' : 'Want to try this first? '}<a href="${h.to('practice')}">${h.practice.date ? 'Join Practice' : 'Open a Practice'}</a></p>` : '';
/* One action. While it is on its way nothing else is taken, so two quick taps never save twice. The answer to a refusal stays on the page until the next tap */
async function run(h, name, q, words) {
  if (busy) return false; busy = true; said = '';
  try { await h.live(name, q); busy = false; done = words ?? ''; if (words) h.tell(words); return true; }
  catch (e) { busy = false; said = e.say ?? 'This was not saved. Check the connection, then try again.'; if (!e.say) console.error(e); return false; }
  finally { h.draw(); }
}
const kit = h => ({ ...h, run: (name, q, words) => run(h, name, q, words), say: t => { said = t; h.draw(); } });
export const view = (app, page, id, on) => { if (at !== page) { at = page; said = ''; } const h = kit(app); return `<div class="lv">${said ? `<p class="warn bad" role="alert">${h.esc(said)}</p>` : ''}${ALONE.includes(page) || counting(app, page, id) ? '' : back(h)}${PAGES[page].view(h, id, on)}${ALONE.includes(page) || counting(app, page, id) ? '' : invite(h)}</div>`; };
export const click = (el, app, page) => { if (el.dataset.lv === 'undo') return run(kit(app), 'undo', {}, 'Undone'); if (!el.disabled) return PAGES[page].ACT[el.dataset.lv]?.(kit(app), el.dataset, el); };
export const submit = (el, app, page) => PAGES[page].SEND[el.dataset.lvForm]?.(kit(app), el.elements);
/** input: as a person types. changed: once a choice is made. Both keep what was given, so that drawing the page again never loses it. */
export const input = (el, app, page) => PAGES[page].input?.(kit(app), el);
export const changed = (el, app, page) => PAGES[page].changed?.(kit(app), el);
export const leave = () => { said = done = ''; for (const p of Object.values(PAGES)) p.leave?.(); };
/** Counts that could not be sent, because there was no connection. */
export const again = app => emergency.again(kit(app));
export const waiting = app => ({ relief: relief.waiting(app), movement: movement.waiting(app), emergency: emergency.waiting(app), events: events.waiting(app) });
export const banner = app => emergency.banner(app);
export const counting = (app, page, id) => page === 'emergency' && emergency.counting(app, id);
