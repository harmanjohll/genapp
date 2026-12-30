/* What the three pages share */
/** Opens Teams with a message already written, to one person or to a small group. The person presses send, from their own Teams account.
    It goes to the school address in the staff list. */
export const teams = (db, ids, text) => { const to = [...new Set(ids)].map(i => db.staff.get(i)?.email).filter(Boolean); return to.length ? `https://teams.microsoft.com/l/chat/0/0?users=${to.map(encodeURIComponent).join(',')}&message=${encodeURIComponent(text)}` : ''; };
export const mailto = (db, ids, subject, text) => { const to = [...new Set(ids)].map(i => db.staff.get(i)?.email).filter(Boolean); return to.length ? `mailto:${to.map(encodeURIComponent).join(',')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}` : ''; };
/** The first line of every message written during a practice. */
export const ONLY = 'Practice only. Nothing here is real.';
export const btn = (act, text, more = '', cls = '') => `<button type="button" class="btn ${cls}" data-lv="${act}"${more ? ' ' + more : ''}>${text}</button>`;
/** A small action that stands back, such as taking something away. */
export const text = (act, words, more = '') => `<button type="button" class="more" data-lv="${act}"${more ? ' ' + more : ''}>${words}</button>`;
export const seg = (act, label, all, on) => `<div class="seg" role="group" aria-label="${label}">${all.map(([k, n]) => `<button type="button" data-lv="${act}" data-k="${k}" aria-pressed="${k === on}">${n}</button>`).join('')}</div>`;
export const device = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
/** The people a lesson or a message can be chosen for, by name. */
export const people = (h, on, first = '') => `${first ? `<option value="">${first}</option>` : ''}${h.db.T.staff.filter(s => !h.db.left(s.staff_id)).sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${h.esc(s.staff_id)}"${s.staff_id === on ? ' selected' : ''}>${h.esc(s.name)}</option>`).join('')}`;
