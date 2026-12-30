/* Safety and Emergency: the headcount, in a drill or a real emergency. It supports the school's procedure and never replaces it */
import { board, running } from './rules.js';
import { btn, seg, device } from './words.js';

let ui = { cls: '', off: {}, sure: '', all: false }; export const leave = () => { ui = { cls: '', off: {}, sure: '', all: false }; };
const KEPT = 'aos.counts', LINES = '<p class="calls"><a class="btn" href="tel:995">Call 995<span class="mute"> fire, ambulance</span></a><a class="btn" href="tel:999">Call 999<span class="mute"> police</span></a></p>';
const minutes = (a, b) => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 6e4)), at = s => s.slice(11, 16), kind = h1 => h1.kind === 'Drill' ? 'Drill' : 'Real emergency';
const own = (h, b) => { const c = h.db.formClass(h.me.staff_id); return b.classes.find(x => x.class_id === c); }, kept = () => device.get(KEPT) ?? {};
const known = h => { const m = new Map(); for (const a of h.db.T.student_absences) if (a.date === h.today) m.set(a.student_id, 'Absent today'); for (const x of h.db.moves(h.today, 'EarlyLeave')) if (x.left_at) m.set(x.student_id, `Left at ${h.ap(x.left_at)}`); return m; };
const ownRole = h => { const all = h.db.rolesOf(h.me.staff_id).filter(r => r.kind === 'emergency'); return all.length ? `<section><h2>Your Emergency Role</h2><ul class="list">${all.map(r => `<li><b>${h.esc(r.team)}</b>${r.role === 'Member' ? '' : `, ${h.esc(r.role)}`}${r.area ? ` <span class="mute">${h.esc(r.area)}</span>` : ''}</li>`).join('')}</ul><p class="sub"><a href="${h.to('teams', 'emergency')}">Every emergency team</a></p></section>` : ''; };

/* When nothing is on */
function calm(h) {
  const past = h.db.T.headcounts.filter(x => x.ended_at).sort((a, b) => b.started_at.localeCompare(a.started_at)).slice(0, 5);
  return `<div class="cols"><div>${h.role.emergency ? `<section><h2>Start a Headcount</h2><p class="mute">Every teacher who has the app open sees it within a minute. Sound the alarm as usual: the app does not replace it.</p><p class="act-row">${btn('ask', 'Start a Drill', 'data-k="Drill"', 'main-btn')}${btn('ask', 'Real Emergency', 'data-k="Real"', 'stop')}</p></section>` : '<section><h2>No Headcount Is On</h2><p class="mute">When one starts, a red line shows at the top of every page. Tap it, count your class, and say that you are safe.</p></section>'}
  ${h.role.emergency && past.length ? `<section><h2>Past Headcounts</h2><ul class="list">${past.map(x => { const b = board(h.db, x); return `<li><b>${h.dd(x.started_at.slice(0, 10))}, ${h.ap(at(x.started_at))}</b> <span class="tag">${kind(x)}</span><br>${b.counted} of ${b.classes.length} classes counted. ${h.many(minutes(x.started_at, x.ended_at), 'minute')}. ${b.missing.length ? `${b.missing.length} still missing at the end` : 'Nobody missing at the end'}.</li>`; }).join('')}</ul></section>` : ''}</div>
  <div>${ownRole(h)}<section><h2>In an Emergency</h2>${LINES}</section><section><h2>On Paper</h2><p class="mute">Keep a printed set with the emergency files, for when there is no connection.</p>${btn('print', 'Print Class Lists')}</section></div></div>`;
}
/* When one is on: where it stands */
function status(h, x) {
  const b = board(h.db, x), mine = own(h, b), wait = kept(), me = h.me.staff_id, safe = b.staff.here.includes(me), left = b.classes.length - b.counted, name = id => h.esc(h.db.nameOf(id));
  const cell = c => `<li><a class="${c.missing.length ? 'miss' : c.count ? 'ok' : ''}" href="${h.to('emergency', c.class_id)}"><b>${h.esc(c.class_id)}</b><span>${wait[`${x.headcount_id} ${c.class_id}`] ? 'Not sent yet' : c.missing.length ? `${c.missing.length} missing` : c.count ? `${c.here} here` : 'Not counted'}</span></a></li>`;
  const should = id => { const w = h.db.whereStudent(id, h.today, at(x.started_at)), r = w.now?.[0]; return r ? `${h.esc(r.title)}${r.staff?.length === 1 ? ` with ${h.esc(h.db.staff.get(r.staff[0])?.name ?? '')}` : ''}` : 'No lesson then'; };
  return `<div class="act-row head-top"><p><span class="tag">${kind(x)}</span> Started at ${h.ap(at(x.started_at))} by ${h.L('staff', x.started_by, h.db.staff.get(x.started_by)?.name ?? '')}</p>${h.role.emergency ? btn('ask', 'End the Headcount', 'data-k="end"') : ''}</div>
  <div class="todo2">${mine ? `<a class="btn ${mine.count ? '' : 'main-btn'}" href="${h.to('emergency', mine.class_id)}">${mine.count ? `${h.esc(mine.class_id)} is counted` : `Count ${h.esc(mine.class_id)}`}</a>` : ''}${safe ? '<span class="btn done">You are marked as safe</span>' : btn('safe', 'I Am Safe', '', mine && !mine.count ? '' : 'main-btn')}</div>
  <dl class="tally"><div><dt>Classes counted</dt><dd>${b.counted}<small> of ${b.classes.length}</small></dd></div><div${b.missing.length ? ' class="miss"' : ''}><dt>Students missing</dt><dd>${b.missing.length}</dd></div><div><dt>Students here</dt><dd>${b.here}<small> of ${b.expected}</small></dd></div><div><dt>Staff safe</dt><dd>${b.staff.here.length}<small> of ${b.staff.here.length + b.staff.waiting.length}</small></dd></div></dl>
  <div class="cols"><div>${b.missing.length ? `<section><h2>Missing: ${b.missing.length}</h2><ul class="list needs">${b.missing.map(m => `<li class="need"><span class="wide"><b>${h.L('student', m.id, h.db.nameOf(m.id))}</b> <span class="mute">${h.esc(m.class_id)}</span><br><span class="mute">Should have been in: ${should(m.id)}</span></span><span class="who">${btn('found', 'Found', `data-id="${h.esc(m.id)}" aria-label="${name(m.id)} is found"`, 'main-btn')}</span></li>`).join('')}</ul></section>` : ''}
  <section><h2>${left ? `${h.many(left, 'class', 'classes')} not counted` : 'Every class is counted'}</h2><p class="mute">Tap a class to count it. Any teacher can count any class.</p><ul class="cells">${b.classes.map(cell).join('')}</ul></section></div>
  <div>${h.role.emergency ? `<section><h2>Staff not marked yet: ${b.staff.waiting.length}</h2>${b.staff.waiting.length ? `<ul class="list names">${(ui.all ? b.staff.waiting : b.staff.waiting.slice(0, 8)).map(id => `<li><span>${h.L('staff', id, h.db.staff.get(id).name)}</span>${btn('safe', 'Safe', `data-id="${h.esc(id)}" aria-label="${h.esc(h.db.staff.get(id).name)} is safe"`)}</li>`).join('')}</ul>${!ui.all && b.staff.waiting.length > 8 ? `<button type="button" class="more" data-lv="all">Show all ${b.staff.waiting.length}</button>` : ''}` : '<p class="mute">Everybody is marked.</p>'}</section>` : ''}${ownRole(h)}<section><h2>Call for Help</h2>${LINES}<p class="mute">Visitors, vendors and parents are not in the app. Count them from the visitor book.</p></section></div></div>`;
}
/* One class. Everybody is taken as here until somebody is tapped, because that is the shorter list */
function count(h, x, c) {
  const why = known(h), k = `${x.headcount_id} ${c.class_id}`, wait = kept()[k]; if (ui.cls !== k) { ui.cls = k; ui.off = Object.fromEntries(wait ? [...wait.missing.map(i => [i, 'Missing']), ...wait.absent.map(i => [i, 'Absent'])] : [...c.missing.map(i => [i, 'Missing']), ...c.absent.map(i => [i, 'Absent'])]); }
  const s = h.db.students, all = [...c.expected].sort((a, b) => (+s.get(a).index_no || 99) - (+s.get(b).index_no || 99)), of = st => all.filter(i => ui.off[i] === st).length, miss = of('Missing'), absent = of('Absent'), here = all.length - miss - absent;
  return `<nav class="up" aria-label="Back to"><a href="${h.to('emergency')}">Headcount</a></nav><h1>${h.esc(c.class_id)}: ${all.length} Expected</h1>${wait ? '<p class="warn bad" role="alert">Kept on this device. It is not sent yet, and will be sent when the connection is back.</p>' : c.count ? `<p class="mute">Counted at ${h.ap(at(c.count.counted_at))} by ${h.esc(h.db.staff.get(c.count.counted_by)?.name ?? '')}. You can send it again.</p>` : ''}<p>Tap only the students who are not here.</p>
  <ul class="list roll">${all.map(i => `<li class="${(ui.off[i] ?? '').toLowerCase()}"><span><b>${h.esc(s.get(i).index_no)}</b> ${h.esc(h.db.nameOf(i))}</span><span class="seg" role="group" aria-label="${h.esc(h.db.nameOf(i))}">${[['Missing', 'Missing'], ['Absent', 'Absent today']].map(([st, n]) => `<button type="button" data-lv="mark" data-id="${h.esc(i)}" data-k="${st}" aria-pressed="${ui.off[i] === st}">${n}</button>`).join('')}</span></li>`).join('')}</ul>
  ${c.out.length ? `<p class="mute out-line">Not expected: ${c.out.map(i => `${h.esc(h.db.nameOf(i))} (${why.get(i)?.toLowerCase() ?? 'out of school'})`).join(', ')}. If one of them is here, tell the IC.</p>` : ''}
  <div class="send">${btn('send', miss || absent ? `Send: ${here} here${miss ? `, ${miss} missing` : ''}${absent ? `, ${absent} absent` : ''}` : `All ${all.length} Are Here`, `data-c="${h.esc(c.class_id)}"`, 'main-btn')}</div>`;
}
export function view(h, id) {
  if (!h.me) return '<p class="mute">Choose your name first.</p>'; const x = running(h.db, h.today); if (!x) return calm(h);
  const c = id && board(h.db, x).classes.find(c => c.class_id === id); return c ? count(h, x, c) : status(h, x);
}
/** True while one class is on the page. Then the heading and the tabs make way for the list. */
export const counting = (h, id) => { const x = id && h.me && running(h.db, h.today); return !!x && board(h.db, x).classes.some(c => c.class_id === id); };
/** The red line on every page while a headcount is on. */
export function banner(h) { const x = h.me && running(h.db, h.today); if (!x) return ''; const c = own(h, board(h.db, x)); return `<a href="${h.to('emergency', ...(c && !c.count ? [c.class_id] : []))}"><b>${x.kind === 'Drill' ? 'Drill: headcount' : 'Emergency: headcount'}</b> <u>${c && !c.count ? `Count ${h.esc(c.class_id)}` : 'Open'}</u></a>`; }

/* A count is kept on the device first, then sent. If it cannot be sent, it is sent again by itself */
const refused = e => [400, 409].includes(e.status); // the app itself said no. Anything else means that the count did not get through, so it stays
const drop = k => { const all = kept(); delete all[k]; device.set(KEPT, Object.keys(all).length ? all : null); };
export async function again(h) {
  const x = running(h.db, h.today); for (const [k, q] of Object.entries(kept())) { if (!x || q.headcount_id !== x.headcount_id) { drop(k); continue; } try { await h.live('head.count', q); drop(k); h.draw(); } catch (e) { if (refused(e)) drop(k); else return; } }
}
const ask = (h, k) => {
  const end = k === 'end', x = running(h.db, h.today), b = end && board(h.db, x), left = end && b.classes.length - b.counted, d = h.dialog; d.className = 'box lv';
  d.innerHTML = `<h2>${end ? 'End the Headcount?' : k === 'Drill' ? 'Start a Drill?' : 'Start a Real Headcount?'}</h2>${end ? b.missing.length || left ? `<p class="warn bad">${[b.missing.length && `${h.many(b.missing.length, 'student')} still missing`, left && `${h.many(left, 'class', 'classes')} not counted`].filter(Boolean).join('. ')}.</p>` : '<p>Every class is counted and nobody is missing.</p>' : `<p>${k === 'Drill' ? 'All staff will see that this is a drill.' : 'All staff will see that this is a real emergency. Has 995 or 999 been called?'}</p>${k === 'Drill' ? '' : LINES}`}<p class="act-row">${btn(end ? 'end' : 'start', end ? 'End It' : k === 'Drill' ? 'Start the Drill' : 'Start Now', `data-k="${k}"`, k === 'Real' ? 'stop' : 'main-btn')}${btn('close', 'Go Back')}</p>`; if (!d.open) d.showModal();
};
export const ACT = {
  ask: (h, d) => ask(h, d.k), close: h => h.dialog.close(), all: h => { ui.all = true; h.draw(); }, start: async (h, d) => { h.dialog.close(); await h.run('head.start', { kind: d.k }, 'The headcount is on'); },
  end: async h => { h.dialog.close(); const x = running(h.db, h.today); if (x) await h.run('head.end', { headcount_id: x.headcount_id }, 'The headcount is over'); },
  safe: (h, d) => h.run('head.safe', { headcount_id: running(h.db, h.today)?.headcount_id, ...(d.id ? { staff_id: d.id } : {}) }, d.id ? 'Marked as safe' : 'You are marked as safe'), found: (h, d) => h.run('head.found', { headcount_id: running(h.db, h.today)?.headcount_id, person_id: d.id }, `${h.db.nameOf(d.id)} is found`),
  mark: (h, d) => { if (ui.off[d.id] === d.k) delete ui.off[d.id]; else ui.off[d.id] = d.k; h.draw(); },
  send: async (h, d, el) => {
    const x = running(h.db, h.today); if (!x) return h.draw(); const of = st => Object.keys(ui.off).filter(i => ui.off[i] === st), q = { headcount_id: x.headcount_id, class_id: d.c, missing: of('Missing'), absent: of('Absent') }, k = `${x.headcount_id} ${d.c}`; el.disabled = true; device.set(KEPT, { ...kept(), [k]: q });
    try { await h.live('head.count', q); drop(k); ui.cls = ''; h.tell(`${d.c} is sent`); h.go('emergency'); } catch (e) { if (refused(e)) { drop(k); h.say(e.say); } else h.draw(); }
  },
  print: h => h.print([...h.db.classes.keys()].sort().map(c => { const all = h.db.classList(c, h.today).sort((a, b) => (+a.index_no || 99) - (+b.index_no || 99)); return `<section><h1>${h.esc(c)}</h1><p>${h.db.formTeachers(c).map(i => h.esc(h.db.staff.get(i)?.name)).join(', ')}. ${h.many(all.length, 'student')}. Printed ${h.dd(h.today)} ${h.today.slice(0, 4)}</p><table><thead><tr><th>No.</th><th>Name</th><th>Here</th><th>Absent</th><th>Missing</th></tr></thead><tbody>${all.map(s => `<tr><td>${h.esc(s.index_no)}</td><td>${h.esc(h.db.nameOf(s.student_id))}</td><td></td><td></td><td></td></tr>`).join('')}</tbody></table><p>Date and time: ____________________ Counted by: ____________________</p></section>`; }).join('')),
};
export const SEND = {};
export function waiting(h) { const x = h.me && running(h.db, h.today); return x ? `${kind(x)}: headcount is on` : ''; }
