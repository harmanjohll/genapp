/* Practice: try Daily Ops before term, or at any time, on a school day of your choice.
   It has records of its own on the server. Only people who join see them, so nobody else notices, and no real record is touched. */
import { btn, text } from './words.js';

let sure = '', date = '';
export const leave = () => { sure = ''; date = ''; };
const nextSchoolDay = h => { const d = new Date(h.real + 'T00:00:00Z'); for (let i = 0; i < 90; i++) { const x = d.toISOString().slice(0, 10); if (h.db.day(x).school) return x; d.setUTCDate(d.getUTCDate() + 1); } return h.real; };
const twice = (k, words, again) => sure === k ? btn(k, again, '', 'main-btn') : btn(k, words);
export function view(h) {
  const p = h.practice, name = '<h1>Practice</h1>'; if (!p) return `${name}<p class="sub">Here everybody is made up, so everything is practice already.</p>`;
  const about = '<ul class="plain"><li>Only people who join see the practice. Everyone else carries on as usual.</li><li>No real record is touched. Ending the practice clears it.</li><li>Teaching groups that have no list yet are filled at random, so that every page can be tried. These test lists are never saved. In a practice, do not use the app to find a real student.</li><li>Whoever opens the practice also gets test lists in CoCher, under My Classes. Their names begin with TEST. Remove them there when you are done.</li><li>Teams messages begin with “Practice only”. They still go to a real person if you press send.</li><li>Daily Ops and Events are practice. Lists, roles and exam bookings are always real.</li></ul>';
  if (!p.date) return `${name}<p class="sub">Try relief, late coming, headcounts and events, even before the term starts.</p>${h.role.master ? `<form class="act-row start open-form" data-lv-form="open"><label class="field"><span>Act as if today is</span><input type="date" name="date" data-lv-keep="date" value="${h.esc(date || nextSchoolDay(h))}"></label><button class="btn main-btn">Open Practice</button></form>` : '<p>No practice is open now. The Principal or a Master Admin opens one.</p>'}${about}`;
  return `${name}<p class="sub">Open now, as if today is <b>${h.dd(p.date)}</b>. The time is the real time.</p><div class="act-row start">${p.in ? btn('out', 'Leave Practice') : btn('in', 'Join Practice', '', 'main-btn')}${p.in ? `<a class="btn main-btn" href="${h.to('movement')}">Go to Daily Ops</a>` : ''}</div>${about}
  ${h.role.master ? `<section><h2>For Master Admins</h2><p class="mute">Reset clears what was recorded, and the practice goes on. End clears it, and everyone is back on the real records.</p><div class="act-row start">${twice('reset', 'Reset', 'Tap Again to Reset')}${twice('end', 'End Practice', 'Tap Again to End')}${sure ? text('no', 'Cancel') : ''}</div></section>` : ''}`;
}
const again = (k, words) => h => { if (sure !== k) { sure = k; return h.draw(); } sure = ''; return h.rehearse(k, '', words); };
export const ACT = { in: h => h.join(true), out: h => h.join(false), no: h => { sure = ''; h.draw(); }, reset: again('reset', 'Practice is empty again'), end: again('end', 'Practice has ended') };
export const SEND = { open: (h, f) => h.rehearse('open', f.date.value, 'Practice is open') };
export const input = (h, el) => { if (el.dataset.lvKeep === 'date') date = el.value; }, changed = input;
