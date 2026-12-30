/* Late coming and early leaving: record it in three taps, then tell the form teachers */
import { teams, btn, text, seg, people, device, ONLY } from './words.js';

const START = () => ({ q: '', who: '', type: 'LateArrival', time: '', by: '', reason: '', other: '', sure: '', all: false });
let ui = START(); export const leave = () => { ui = { ...START(), type: ui.type }; };
const TYPES = [['LateArrival', 'Late'], ['EarlyLeave', 'Leaving Early']], nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
const listOf = (h, k) => h.db.T.choices.filter(c => c.list === k && c.active === 'yes').sort((a, b) => a.position - b.position).map(c => c.value), now = h => h.stamp.slice(11);
const centre = h => { const all = listOf(h, 'centre'), was = device.get('aos.centre'); return all.includes(was) ? was : all[0]; };
const hits = h => { const q = ui.q.trim(); return q.length < 2 ? [] : h.db.search(q, h.today).students.slice(0, 6); };
const why = m => m.reason === 'Others' ? m.other_reason : m.reason;

/* One student, once found */
function card(h) {
  const s = h.db.students.get(ui.who), n = h.db.late(s.student_id, h.today).length, early = ui.type === 'EarlyLeave', first = h.db.formTeachers(s.class_id), reasons = listOf(h, 'reason');
  return `<section class="record"><div class="act-row"><h2>${h.esc(h.db.nameOf(s.student_id))}</h2>${btn('drop', 'Another Student')}</div><p class="mute">${h.esc(s.class_id)}${s.index_no ? `, index ${h.esc(s.index_no)}` : ''}. ${n ? `Late ${h.many(n, 'time')} this term` : 'Not late before this term'}.</p>
  <div class="rec-row">${seg('type', 'What happened', TYPES, ui.type)}${seg('centre', 'Where', listOf(h, 'centre').map(c => [c, h.esc(c)]), centre(h))}<label>Time<input type="time" data-lv-keep="time" value="${h.esc(ui.time || now(h))}"></label></div>
  ${early ? `<label class="find">Approved by<select data-lv-keep="by"><option value="">Choose</option><optgroup label="Form teachers">${first.map(id => `<option value="${h.esc(id)}"${id === ui.by ? ' selected' : ''}>${h.esc(h.db.staff.get(id)?.name)}</option>`).join('')}</optgroup><optgroup label="All staff">${people(h, first.includes(ui.by) ? '' : ui.by)}</optgroup></select></label>` : ''}
  <p class="ask-why">Reason. ${early && !ui.by ? 'Choose who approved it first.' : 'One tap records it.'}</p><div class="reasons">${reasons.map(r => btn(r === 'Others' ? 'others' : 'record', h.esc(r), `data-k="${h.esc(r)}" aria-pressed="${ui.reason === r}"${early && !ui.by ? ' disabled' : ''}`, 'main-btn')).join('')}</div>
  ${ui.reason === 'Others' ? `<form class="work" data-lv-form="others"><label>What is the reason?<input name="other" data-lv-keep="other" maxlength="200" autocomplete="off" value="${h.esc(ui.other)}"></label><button class="btn main-btn">Record</button><p class="mute">The form teachers see this on Teams. Leave out medical details.</p></form>` : ''}</section>`;
}
/* The message to the two form teachers of one class. It says who, when, which, and the reason */
const wordsFor = (h, c, rows) => [...(h.practice?.in ? [ONLY] : []), `${c}, ${h.dd(h.today)}:`, ...rows.map(m => `${h.db.nameOf(m.student_id)}: ${m.type === 'LateArrival' ? `came late, ${h.ap(m.time)}` : m.left_at ? `left early, ${h.ap(m.left_at)}` : `leaving early, ${h.ap(m.time)}`}. Reason: ${why(m)}`), 'Sent from Admin One-Stop.'].join('\n');
function tell(h, rows) {
  const by = new Map(); for (const m of rows) if (!m.told_at) by.set(m.class_id, [...(by.get(m.class_id) ?? []), m]); const done = new Set(rows.filter(m => m.told_at).map(m => m.class_id)).size;
  return `<section><h2>Tell Form Teachers</h2>${by.size ? `<p class="mute">Teams opens with the message written to both form teachers. You press send.</p><ul class="list needs">${[...by].sort((a, b) => a[0].localeCompare(b[0])).map(([c, all]) => { const ft = h.db.formTeachers(c), url = teams(h.db, ft, wordsFor(h, c, all)); return `<li class="need"><span class="wide"><b>${h.L('class', c, c)}</b> <span class="mute">${h.many(all.length, 'student')}</span><br><span class="mute">${ft.map(x => h.esc(h.db.staff.get(x)?.name)).join(', ') || 'No form teacher in the list'}</span></span><span class="who">${url ? `<a class="btn" href="${h.esc(url)}" target="_blank" rel="noopener noreferrer" data-lv="told" data-ids="${h.esc(all.map(m => m.movement_id).join(' '))}">Teams<span class="vh"> message about ${h.esc(c)}, opens in a new tab</span></a>` : '<span class="mute">No address in the staff list</span>'}</span></li>`; }).join('')}</ul>` : `<p class="mute">${rows.length ? 'All form teachers have been told.' : 'Nobody to tell yet.'}</p>`}${by.size && done ? `<p class="mute">${h.many(done, 'class', 'classes')} told already.</p>` : ''}</section>`;
}
const row = (h, m, may) => { const n = h.db.late(m.student_id, h.today).length, out = m.type === 'EarlyLeave'; return `<li class="need"><time>${h.ap(m.time)}</time><span><b>${h.L('student', m.student_id, h.db.nameOf(m.student_id))}</b> <span class="mute">${h.esc(m.class_id)}</span><br><span class="mute">${h.esc(why(m))}${out ? `, approved by ${h.esc(h.db.staff.get(m.approved_by)?.name ?? '')}` : `, ${nth(n)} time this term`}${m.told_at ? '. Form teachers told' : ''}</span></span><span class="who">${out ? m.left_at ? `<span class="mute">Left at ${h.ap(m.left_at)}</span>` : may ? btn('out', 'Seen Out', `data-id="${h.esc(m.movement_id)}"`, 'main-btn') : '<span class="mute">Not seen out yet</span>' : ''}${may ? text('cancel', ui.sure === m.movement_id ? 'Tap Again to Remove' : 'Remove', `data-id="${h.esc(m.movement_id)}" aria-label="Remove the record of ${h.esc(h.db.nameOf(m.student_id))}"`) : ''}</span></li>`; };
const today = (h, may, own) => {
  const all = h.db.moves(h.today).filter(m => !own || m.class_id === own), late = all.filter(m => m.type === 'LateArrival').sort((a, b) => b.time.localeCompare(a.time)), out = all.filter(m => m.type === 'EarlyLeave').sort((a, b) => !!a.left_at - !!b.left_at || a.time.localeCompare(b.time)), some = ui.all ? late : late.slice(0, 12);
  const first = `<section><h2>Late Today: ${late.length}</h2>${late.length ? `<ul class="list needs short">${some.map(m => row(h, m, may)).join('')}</ul>${some.length < late.length ? `<button type="button" class="more" data-lv="all">Show all ${late.length}</button>` : ''}` : '<p class="mute">Nobody so far.</p>'}</section>`, then = `<section><h2>Leaving Early Today: ${out.length}</h2>${out.length ? `<ul class="list needs short">${out.map(m => row(h, m, may)).join('')}</ul>` : '<p class="mute">Nobody so far.</p>'}</section>`;
  return out.some(m => !m.left_at) ? then + first : first + then; // somebody still to be seen out comes first, for whoever is at the gate
};
const often = (h, own) => { const n = new Map(); for (const m of h.db.T.movements) if (m.type === 'LateArrival' && !m.cancelled_by && (!own || m.class_id === own) && h.db.term(m.date) === h.db.term(h.today) && m.date <= h.today) n.set(m.student_id, (n.get(m.student_id) ?? 0) + 1); const all = [...n].filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8); return all.length ? `<section><h2>Late Most Often This Term</h2><ul class="list names">${all.map(([id, k]) => `<li><span>${h.L('student', id, h.db.nameOf(id))}, ${h.esc(h.db.students.get(id)?.class_id)}</span><b>${k}</b></li>`).join('')}</ul></section>` : ''; };

export function view(h) {
  if (!h.me) return '<p class="mute">Choose your name first.</p>'; const own = h.db.formClass(h.me.staff_id), all = h.role.move || h.me.type === 'office' || h.me.type === 'leader';
  if (!h.role.move) return own ? `<p class="sub">Your form class, ${h.L('class', own, own)}. The General Office records this.</p><div class="cols"><div>${today(h, false, own)}</div><div>${often(h, own)}</div></div>` : '<p class="sub">The General Office records who comes late and who leaves early. Form teachers see it here for their own class.</p>';
  if (ui.who && !h.db.students.has(ui.who)) ui.who = ''; const found = hits(h), day = h.db.day(h.today);
  const pick = `<section class="record"><form data-lv-form="first"><label class="find">Student: a name, or class and index number such as 2A1 5<input type="search" name="q" data-lv-keep="q" value="${h.esc(ui.q)}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label></form>${found.length ? `<ul class="list ranks">${found.map(s => `<li><button type="button" data-lv="who" data-id="${h.esc(s.student_id)}"><b>${h.esc(h.db.nameOf(s.student_id))}</b><span class="mute">${h.esc(s.class_id)}${s.index_no ? `, index ${h.esc(s.index_no)}` : ''}</span></button></li>`).join('')}</ul>` : ui.q.trim().length > 1 ? '<p class="mute">No student by that name or number.</p>' : ''}</section>`;
  return `<div class="cols"><div>${!day.school ? `<p class="warn">No school today: ${h.esc(day.why)}.</p>` : ui.who ? card(h) : pick}${today(h, true)}</div><div>${tell(h, h.db.moves(h.today))}${all ? often(h) : ''}</div></div>`;
}
const pickOne = (h, id) => { Object.assign(ui, { who: id, time: '', reason: '', other: '', by: '' }); h.draw(); h.focus('.reasons .btn:not(:disabled), [data-lv-keep="by"]'); };
const record = async (h, reason) => {
  const s = ui.who, early = ui.type === 'EarlyLeave', q = { student_id: s, time: ui.time || now(h), centre: centre(h), reason, other_reason: reason === 'Others' ? ui.other : '', ...(early ? { approved_by: ui.by } : {}) };
  if (await h.run(early ? 'move.early' : 'move.late', q, `${h.db.nameOf(s)}: ${early ? 'leaving early' : 'late'}, recorded`)) { ui = { ...START(), type: ui.type }; h.draw(); h.focus('[data-lv-keep="q"]'); }
};
export const ACT = {
  who: (h, d) => pickOne(h, d.id), drop: h => { ui.who = ''; ui.q = ''; h.draw(); h.focus('[data-lv-keep="q"]'); }, type: (h, d) => { ui.type = d.k; ui.reason = ''; h.draw(); }, centre: (h, d) => { device.set('aos.centre', d.k); h.draw(); },
  record: (h, d) => record(h, d.k), others: h => { ui.reason = 'Others'; h.draw(); h.focus('[data-lv-keep="other"]'); }, all: h => { ui.all = true; h.draw(); },
  out: (h, d) => h.run('move.out', { movement_id: d.id }, 'Seen out'), cancel: async (h, d) => { if (ui.sure !== d.id) { ui.sure = d.id; return h.draw(); } ui.sure = ''; await h.run('move.cancel', { movement_id: d.id }, 'Removed. The log keeps it'); },
  // the link itself opens Teams. The app notes that this class was told
  told: (h, d) => void h.run('move.told', { ids: d.ids.split(' ') }),
};
export const SEND = { first: h => { const all = hits(h); if (all.length === 1) pickOne(h, all[0].student_id); }, others: h => record(h, 'Others') };
export const input = (h, el) => { const k = el.dataset.lvKeep; if (!k) return; ui[k] = el.value; if (k === 'q') h.draw(); };
export const changed = (h, el) => { const k = el.dataset.lvKeep; if (!k || k === 'q') return; ui[k] = el.value; if (k === 'by') h.draw(); };
export function waiting(h) { if (!h.me || !h.db.day(h.today).school) return ''; const all = h.db.moves(h.today); if (h.role.move) { const n = all.filter(m => m.type === 'LateArrival').length, t = new Set(all.filter(m => !m.told_at).map(m => m.class_id)).size; return n || t ? `${n} late today${t ? `. ${h.many(t, 'class', 'classes')} to tell` : ''}` : ''; } const c = h.db.formClass(h.me.staff_id), n = all.filter(m => m.class_id === c).length; return c && n ? `${h.many(n, 'student')} in ${c} late or leaving early` : ''; }
