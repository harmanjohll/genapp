/* Relief: who is away, who takes each lesson, and telling them */
import { addDays } from '../engine.js';
import { needs, choices } from './rules.js';
import { teams, mailto, btn, text, people, ONLY } from './words.js';

const START = () => ({ away: null, all: false, pick: null, sure: '' });
let ui = START(); export const leave = () => { ui = START(); };
const okDate = x => /^\d{4}-\d\d-\d\d$/.test(x ?? '') && !isNaN(Date.parse(x));
const nextDays = (h, n = 5) => { const out = []; for (let d = h.today, i = 0; out.length < n && i < 40; d = addDays(d, 1), i++) if (h.db.day(d).school) out.push(d); return out; };
const name = (h, id) => h.db.staff.get(id)?.name ?? '', lesson = n => `${[n.title, n.level.replace(';', ', ')].filter(Boolean).join(' ')}, ${n.sitting}`, span = (h, n) => `${h.ap(n.start)} to ${h.ap(n.end)}`;
const hours = (h, s) => s.start === '00:00' && s.end === '23:59' ? 'All day' : span(h, s);
const work = (h, n) => n.note ? `<br><span class="note-line">Work for the class: ${h.esc(n.note)}</span>` : '';

/* The message to one relief teacher, for a day */
const wordsFor = (h, d, mine, off) => [...(h.practice?.in ? [ONLY] : []), mine.length ? `Relief for you on ${h.dd(d)}:` : `Relief on ${h.dd(d)} has changed.`, ...mine.map(n => `${span(h, n)}: ${lesson(n)}, for ${name(h, n.staff_id)}.${n.note ? ` Work for the class: ${n.note}` : ''}`), ...off.map(r => `No longer needed: ${span(h, r)}, for ${name(h, r.staff_id)}.`), 'Sent from Admin One-Stop.'].join('\n');

/* The day, for whoever arranges relief */
function arrange(h, d) {
  const all = needs(h.db, d), away = [...new Set([...all.map(n => n.staff_id), ...h.db.T.staff_absences.filter(a => !a.cancelled_by && a.start_date <= d && d <= a.end_date).map(a => a.staff_id)])].sort((a, b) => name(h, a).localeCompare(name(h, b)));
  const open = all.filter(n => n.state === 'open').length, chosen = all.filter(n => n.state === 'chosen'), due = new Set(chosen.map(n => n.by)).size;
  const row = n => `<li class="need"><time>${span(h, n)}</time><span><b>${h.esc(lesson(n))}</b>${n.empty ? '<br><span class="mute">The whole class is out</span>' : ''}${work(h, n)}</span><span class="who">${n.by ? `<b>${h.L('staff', n.by, name(h, n.by))}</b><span class="mute">${n.state === 'told' ? 'Told' : 'Not told yet'}</span>` : n.state === 'none' ? '<span class="mute">No relief needed</span>' : ''}${btn('pick', n.by || n.state === 'none' ? 'Change' : 'Choose', `data-start="${n.start}" data-id="${h.esc(n.staff_id)}" data-d="${d}" aria-label="${n.by ? 'Change' : 'Choose'} who takes ${h.esc(lesson(n))} at ${h.ap(n.start)}"`, n.state === 'open' ? 'main-btn' : '')}</span></li>`;
  const card = id => {
    const rows = all.filter(n => n.staff_id === id), spans = [...h.db.awayOf(id, d), ...h.db.eventsOf('staff', id, d)], one = spans.find(s => s.absence)?.absence;
    return `<section class="away-one"><div class="act-row"><h3>${h.L('staff', id, name(h, id))} <span class="mute">${spans.map(s => s.activity ? `${hours(h, s)}, ${h.esc(s.activity.title)}` : `${hours(h, s)}${s.absence.end_date > d ? `, until ${h.dd(s.absence.end_date)}` : ''}`).join('; ')}</span></h3>${one ? text('back', ui.sure === one.absence_id ? 'Tap Again to Confirm' : 'Not Away', `data-id="${h.esc(one.absence_id)}"`) : ''}</div>${rows.length ? `<ul class="list needs">${rows.map(row).join('')}</ul>` : '<p class="mute">No lessons on this day.</p>'}</section>`;
  };
  return `<section><h2>${open ? `${h.many(open, 'lesson')} to fill` : all.length ? 'Every lesson is settled' : away.length ? 'No lessons to fill' : 'Nobody is away'}</h2>
  <p class="act-row">${open ? btn('fill', open > 1 ? 'Choose the Best for All' : 'Choose the Best', `data-d="${d}"`, 'main-btn') : ''}${due ? btn('tell', `Tell ${h.many(due, 'Relief Teacher')}`, `data-d="${d}"`, open ? '' : 'main-btn') : ''}${ui.away ? '' : btn('form', 'Mark Someone as Away')}</p>${ui.away ? form(h, true) : ''}${away.map(card).join('')}</section>${told(h, d, all)}`;
}
/* Each relief teacher, with a message ready to send */
function told(h, d, all) {
  const off = h.db.T.relief.filter(r => r.date === d && r.stood_down_id), who = [...new Set([...all.filter(n => n.by).map(n => n.by), ...off.map(r => r.stood_down_id)])].sort((a, b) => name(h, a).localeCompare(name(h, b))); if (!who.length) return '';
  return `<section><h2>Relief Teachers</h2><p class="mute">A relief teacher sees it on My Day once they are told. To send it on Teams as well, tap Teams: the message is written for you, and you press send.</p><ul class="list needs">${who.map(id => {
    const mine = all.filter(n => n.by === id), gone = off.filter(r => r.stood_down_id === id && !mine.some(n => n.start === r.start && n.staff_id === r.staff_id)), words = wordsFor(h, d, mine, gone), t = teams(h.db, [id], words), m = mailto(h.db, [id], `Relief on ${h.dd(d)}`, words), wait = mine.some(n => n.state === 'chosen'), more = `data-d="${d}" data-id="${h.esc(id)}" data-wait="${wait ? 1 : ''}"`;
    return `<li class="need"><span class="wide"><b>${h.L('staff', id, name(h, id))}</b><br>${[...mine.map(n => `${h.ap(n.start)}, ${h.esc(n.sitting)}`), ...gone.map(r => `<s>${h.ap(r.start)}</s> no longer needed`)].join('<br>')}</span><span class="who">${mine.length ? `<span class="mute">${wait ? 'Not told yet' : 'Told'}</span>` : ''}${t ? `<a class="btn" href="${h.esc(t)}" target="_blank" rel="noopener noreferrer" data-lv="message" ${more}>Teams<span class="vh"> message to ${h.esc(name(h, id))}, opens in a new tab</span></a><a class="btn" href="${h.esc(m)}" data-lv="message" ${more}>Email<span class="vh"> ${h.esc(name(h, id))}</span></a>` : '<span class="mute">No address in the staff list</span>'}</span></li>`;
  }).join('')}</ul></section>`;
}
/* Being away. No reason is asked */
function form(h, other) {
  const f = ui.away ??= { start_date: h.today }, v = k => h.esc(f[k] ?? '');
  return `<form class="lv-form" data-lv-form="away" novalidate>${other ? `<label>Who<select name="staff_id" data-lv-keep="staff_id" required>${people(h, f.staff_id, 'Choose')}</select></label>` : ''}<label>First day<input type="date" name="start_date" data-lv-keep="start_date" value="${v('start_date')}" min="${h.today}" required></label><label>Last day<input type="date" name="end_date" data-lv-keep="end_date" value="${v('end_date')}" min="${h.today}"></label>
  <details class="part-day"${f.start || f.end || f.part ? ' open' : ''}><summary>Only part of the day</summary><div class="pair-in"><label>From<input type="time" name="start" data-lv-keep="start" value="${v('start')}"></label><label>To<input type="time" name="end" data-lv-keep="end" value="${v('end')}"></label></div></details>
  <p class="act-row"><button class="btn main-btn">${other ? 'Mark as Away' : 'I Will Be Away'}</button>${other ? btn('form', 'Close') : ''}</p><p class="mute">No reason is asked or kept. This does not apply for leave.</p></form>`;
}
/* A teacher's own part: what they take, and their own days away */
function mine(h, arranger) {
  const me = h.me.staff_id, db = h.db, takes = db.T.relief.filter(r => r.status === 'told' && r.relief_staff_id === me && r.date >= h.today).sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start)), away = db.T.staff_absences.filter(a => a.staff_id === me && !a.cancelled_by && a.end_date >= h.today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  const rows = away.flatMap(a => { const out = []; for (let d = a.start_date < h.today ? h.today : a.start_date; d <= a.end_date && out.length < 10; d = addDays(d, 1)) if (db.day(d).school) out.push(d); return out; }), days = [...new Set(rows)];
  const says = n => n.state === 'told' ? `${h.L('staff', n.by, name(h, n.by))} takes it` : n.state === 'none' ? 'No relief needed' : 'Being arranged';
  return `<section><h2>Relief You Are Taking</h2>${takes.length ? `<ul class="list">${takes.map(r => { const n = db.staffDay(me, r.date).find(x => x.kind === 'relief' && x.start === r.start); return `<li><b>${r.date === h.today ? 'Today' : h.dd(r.date)}, ${span(h, r)}</b><br>${n ? h.esc(lesson(n)) : ''}, for ${h.L('staff', r.staff_id, name(h, r.staff_id))}${work(h, r)}</li>`; }).join('')}</ul>` : '<p class="mute">None for now.</p>'}</section>
  ${away.length ? `<section><h2>Your Days Away</h2><ul class="list">${away.map(a => `<li class="act-row"><span><b>${h.dd(a.start_date)}${a.end_date > a.start_date ? ` to ${h.dd(a.end_date)}` : ''}</b>${a.start ? `, ${span(h, a)}` : ''}</span>${btn('back', ui.sure === a.absence_id ? 'Tap Again to Confirm' : 'Not Away', `data-id="${h.esc(a.absence_id)}"`)}</li>`).join('')}</ul>${days.map(d => { const own = needs(db, d).filter(n => n.staff_id === me && !n.away.activity); return own.length ? `<h3>${h.dd(d)}</h3><ul class="list">${own.map(n => { const k = `${d}.${n.start}`; return `<li><b>${h.ap(n.start)}, ${h.esc(lesson(n))}</b><br><span class="mute">${says(n)}</span>${n.state === 'none' ? '' : `<form class="work" data-lv-form="note"><input type="hidden" name="date" value="${d}"><input type="hidden" name="start" value="${n.start}"><label>Work for the class<input name="note" data-lv-keep="note.${k}" maxlength="500" autocomplete="off" value="${h.esc(ui[`note.${k}`] ?? n.note)}"></label><button class="btn">Save</button></form>`}</li>`; }).join('')}</ul>` : ''; }).join('')}</section>` : ''}
  ${arranger ? '' : `<section><h2>I Will Be Away</h2>${form(h, false)}</section>`}`;
}

export function view(h, id) {
  if (!h.me) return '<p class="mute">Choose your name first.</p>'; const days = nextDays(h), d = okDate(id) && id >= h.today ? id : days[0] ?? h.today, day = h.db.day(d);
  if (!h.role.relief) return `<div class="cols"><div>${mine(h)}</div><div><section><p class="mute">HODs and Relief Admins choose who takes a lesson. When they tell you, it shows here and on My Day.</p></section></div></div>`;
  const count = x => { const all = needs(h.db, x), n = all.filter(y => y.state === 'open').length; return n ? `${n} to fill` : all.length ? 'Settled' : 'Nobody away'; };
  return `<div class="days" role="group" aria-label="Choose a day">${days.map(x => `<button type="button" data-lv="day" data-k="${x}" aria-pressed="${x === d}"><b>${h.dd(x).split(' ')[0]} <small>${h.short(x)}</small></b><span>${count(x)}</span></button>`).join('')}</div>${days.includes(d) ? '' : `<p class="warn">Showing ${h.dd(d)}${day.school ? '' : `. No school: ${h.esc(day.why)}`}.</p>`}
  <div class="cols"><div>${arrange(h, d)}</div><div>${mine(h, true)}<section><label class="find">Another day<input type="date" data-lv-keep="on" min="${h.today}" value="${days.includes(d) ? '' : d}"></label></section></div></div>`;
}

/* Who takes one lesson: the ranked list, in a box */
const at = (h, d) => needs(h.db, d.d).find(n => n.start === d.start && n.staff_id === d.id);
function box(h) {
  const n = at(h, ui.pick), el = h.dialog; if (!n) { el.close(); return h.draw(); } const all = choices(h.db, n), list = ui.all ? all : all.slice(0, 6), dept = h.db.staff.get(n.staff_id)?.department;
  const why = x => [x.spare ? 'Relief staff' : x.subject ? `Teaches ${n.title}` : x.dept ? 'Same department' : h.db.staff.get(x.id).department, x.lessons ? `${h.many(x.lessons, 'lesson')} that day` : 'no lessons that day, so check that they are in', x.term ? `${h.many(x.term, 'relief')} this term` : 'no relief this term', x.full && 'a full day already'].filter(Boolean).join(', ');
  el.className = 'box lv'; el.innerHTML = `<h2>Who Takes It?</h2><p>${h.esc(lesson(n))}. ${h.dd(n.date)}, ${span(h, n)}. For ${h.esc(name(h, n.staff_id))}${dept ? `, ${h.esc(dept)}` : ''}.</p>${list.length ? `<ol class="list ranks">${list.map((x, i) => `<li><button type="button" data-lv="take" data-id="${h.esc(x.id)}"${x.id === n.by ? ' aria-current="true"' : ''}><b>${h.esc(x.name)}${x.id === n.by ? ' <span class="tag">Chosen</span>' : i === 0 && !n.by ? ' <span class="tag">Best fit</span>' : ''}</b><span class="mute">${h.esc(why(x))}</span></button></li>`).join('')}</ol>${all.length > list.length ? `<button type="button" class="more" data-lv="more">Show all ${all.length} who are free</button>` : ''}` : '<p class="warn">Nobody is free at this time.</p>'}<p class="act-row">${n.state === 'none' ? '' : btn('none', 'No Relief Needed')}${n.by || n.state === 'none' ? btn('take', 'Leave It Open', 'data-id=""') : ''}${btn('close', 'Close')}</p>`;
  if (!el.open) el.showModal();
}
const set = async (h, more, words) => { const n = at(h, ui.pick); h.dialog.close(); if (!n) return h.draw(); const p = ui.pick; ui.pick = null; await h.run('relief.set', { date: p.d, start: p.start, staff_id: p.id, was: n.by, ...more }, words); };

export const ACT = {
  day: (h, d) => h.go('relief', d.k), form: h => { ui.away = ui.away ? null : { start_date: h.today }; h.draw(); },
  fill: (h, d) => h.run('relief.fill', { date: d.d }, 'Chosen. Look at each one, then tell them'), tell: (h, d) => h.run('relief.tell', { date: d.d }, 'They see it on My Day now'),
  pick: (h, d) => { ui.pick = { d: d.d, start: d.start, id: d.id }; ui.all = false; box(h); }, more: h => { ui.all = true; box(h); }, close: h => h.dialog.close(),
  take: (h, d) => set(h, { relief_staff_id: d.id }, d.id ? `${name(h, d.id)} is chosen` : 'Open again'), none: h => set(h, { relief_staff_id: '', none: true }, 'No relief needed'),
  // the link itself opens Teams or the email. The app marks the person as told
  message: (h, d) => d.wait ? void h.run('relief.tell', { date: d.d, who: d.id }) : undefined,
  back: async (h, d) => { if (ui.sure !== d.id) { ui.sure = d.id; return h.draw(); } ui.sure = ''; await h.run('away.end', { absence_id: d.id }, 'No longer marked as away'); },
};
export const SEND = {
  away: async (h, f) => { const who = f.staff_id?.value, q = { start_date: f.start_date.value, end_date: f.end_date.value, start: f.start.value, end: f.end.value, ...(f.staff_id ? { staff_id: who || '?' } : {}) }; if (await h.run('away.add', q, f.staff_id ? `${name(h, who)} is marked as away` : 'Saved. Those who arrange relief can see it')) { ui.away = null; h.draw(); } },
  note: async (h, f) => { const k = `note.${f.date.value}.${f.start.value}`; if (await h.run('relief.note', { date: f.date.value, start: f.start.value, staff_id: h.me.staff_id, note: f.note.value }, 'Saved')) delete ui[k]; },
};
export const input = (h, el) => { const k = el.dataset.lvKeep; if (!k || k === 'on') return; if (k.startsWith('note.')) ui[k] = el.value; else { (ui.away ??= {})[k] = el.value; if (k === 'start' || k === 'end') ui.away.part = true; } };
export const changed = (h, el) => { if (el.dataset.lvKeep === 'on') { if (okDate(el.value)) h.go('relief', el.value); } else input(h, el); };
/** One line for the front page. */
export function waiting(h) {
  if (!h.me || !h.db.day(h.today).school) return ''; if (h.role.relief) { const n = needs(h.db, h.today).filter(x => x.state === 'open').length; if (n) return `${h.many(n, 'lesson')} to fill today`; }
  const r = h.db.T.relief.filter(x => x.status === 'told' && x.relief_staff_id === h.me.staff_id && x.date === h.today && x.end > h.stamp.slice(11)).sort((a, b) => a.start.localeCompare(b.start))[0]; return r ? `You have relief at ${h.ap(r.start)}` : '';
}
