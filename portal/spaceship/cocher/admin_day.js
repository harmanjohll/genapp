/*
 * What Admin One-Stop adds to Now, Week and Term. For Beatty only
 * ===============================================================
 * Each function gives back a piece of a page, or nothing: at another school,
 * or before the day was read. A tap opens the page of Admin One-Stop where the
 * thing is done. Nothing is changed from here.
 */
import { hasTimetable } from '../utils/timetable.js';
import { here, theDay, trouble, readDay, dayOf, pageOf, newTab, INSIDE } from '../utils/admin_one_stop_day.js';

const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const many = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;
const link = (go, inner, cls = 'v3-row') => `<a class="${cls}" href="${esc(pageOf(go))}"${newTab}>${inner}</a>`;
const row = (say, small, go, word = 'Open') => link(go, `<span><span class="v3-row-t">${esc(say)}</span>${small ? `<br><span class="v3-row-s">${esc(small)}</span>` : ''}</span><span class="go">${esc(word)} →</span>`);
const matter = m => row(m.text, [m.when, m.more].filter(Boolean).join('. '), m.go, m.task ? 'Do' : 'See');
const panel = (h, side, inner, style = 'margin-bottom:var(--gap);') => `<section class="v3-panel" style="${style}" aria-label="${esc(h)}"><div class="v3-h">${esc(h)} ${side}</div>${inner}</section>`;
const test = a => a.practice ? `<p style="margin:0 0 8px;padding:6px 10px;border-radius:var(--radius-sm);background:#fff3cd;color:#664d03;font-size:.85rem;font-weight:600;">${esc(a.practice.says)}${a.practice.see ? ' <button type="button" data-see-stop style="border:0;background:none;padding:0 4px;min-height:32px;font:inherit;color:inherit;text-decoration:underline;cursor:pointer;">Be Yourself Again</button>' : ''}</p>` : '';

/** A headcount comes first, wherever the teacher is. An emergency number is words, never a link. */
const headcount = h => h ? link(h.go, `<span><b>${h.drill ? 'DRILL. ' : ''}${esc(h.name)}, since ${esc(h.since)}</b><br>${esc(h.text)}</span><b style="margin-left:auto;white-space:nowrap;">Open →</b>`, 'aos-head') + `<style>.aos-head{display:flex;gap:16px;align-items:center;padding:16px 20px;margin-bottom:var(--gap);border-radius:var(--radius,12px);background:${h.drill ? '#fff3cd' : '#b3261e'};color:${h.drill ? '#3d2f00' : '#fff'};text-decoration:none;font-size:1rem;line-height:1.5}.aos-head:focus-visible{outline:3px solid var(--accent);outline-offset:3px}</style>` : '';

export function nowPanel() {
  if (!here()) return ''; const a = theDay();
  if (!a) {
    const w = trouble(); if (w === null) return ''; // still reading
    const kept = hasTimetable() ? ' Your lessons below are from the timetable kept on this device.' : '', say = w === 403 ? 'You are not in the school\u2019s staff list yet. The General Office can add you.' + kept : w === 401 ? INSIDE ? 'Your sign in has ended. Sign in to Co-Cher again to see relief and changes.' : 'Sign in to Admin One-Stop to see relief and changes here.' : 'Relief and changes did not load.' + kept;
    return panel('Today at Beatty', `<button class="btn btn-ghost btn-sm" data-day-again>Try Again</button>`, `<p class="v3-row-s" style="margin:0;">${say}</p>${w === 401 && !INSIDE ? row('Open Admin One-Stop', '', '#/') : ''}`);
  }
  const all = a.top, more = a.more.filter(m => !all.some(k => k.key === m.key)), f = a.form, day = a.days.find(d => d.date === a.today), seen = new Set([...all, ...more].map(m => m.go));
  const covered = (day?.covered || []).map(c => row(c.text, c.when, c.go, 'See')), late = f && (f.late.length || f.left.length) ? row([f.late.length && `${f.late.length} late in ${f.class}`, f.left.length && `${f.left.length} left early`].filter(Boolean).join(', '), [...f.late.map(k => `${k.name} ${k.when}${k.times > 1 ? `, ${k.times} times this term` : ''}`), ...f.left.map(k => `${k.name} left ${k.when}`)].slice(0, 5).join('; '), f.go) : '';
  const lists = a.lists.left && !seen.has(a.lists.go) ? row(`${many(a.lists.left, 'class list')} to check`, 'Once a year. Look at the names, then say that they are right', a.lists.go, 'Check') : '';
  const rows = all.map(matter).join('') + covered.join('') + late + lists;
  return headcount(a.headcount) + test(a) + panel('What Matters Today', link('#/play/today', 'Play My Day', 'btn btn-secondary btn-sm'), (rows || '<p class="v3-empty">Nothing special today. Your lessons are as planned.</p>') + (more.length ? `<details><summary class="v3-row-s" style="cursor:pointer;padding:10px 0;">${more.length} more</summary>${more.map(matter).join('')}</details>` : ''));
}

/** One line for the Now tile of My School. The tile is a link itself, so this holds none. */
export function homeLine() {
  const a = theDay(); if (!a) return ''; const h = a.headcount, t = a.top[0];
  return h ? `<div class="m" style="font-weight:700;">${h.drill ? 'DRILL. ' : ''}${esc(h.name)}. ${esc(h.text)}</div>` : t ? `<div class="m">${esc(t.when ? `${t.when}: ` : '')}${esc(t.text)}${a.more.length > 1 ? `, and ${a.more.length - 1} more` : ''}</div>` : '';
}

/** The subject of a lesson that came from Admin One-Stop. Its class is written above it. */
export const subjectOf = e => (e.group || e.relief) && e.class && e.title !== e.class ? e.title : '';

/** What is on for one day of the week: no school, or the first events of the day. */
export function weekLines(date) {
  const d = here() && dayOf(date); if (!d) return '';
  if (!d.school) return d.why ? `<div class="e other"><b>${esc(d.why)}</b><span>No school</span></div>` : '';
  return [...d.covered.map(c => [c.when, c.text, c.go]), ...d.lines.slice(0, 3).map(l => [l.when, l.text, l.go])].map(([w, t, go]) => `<div class="e other"><a href="${esc(pageOf(go))}"${newTab} style="display:block;color:inherit;text-decoration:none;"><b>${esc(t)}</b><span>${esc(w)}</span></a></div>`).join('');
}

export function weekPanel() {
  const a = theDay(); if (!a?.week.length) return '';
  return `<div style="margin-top:calc(var(--gap) * 1.2);">${test(a)}${panel('What Matters This Week', link('#/play/week', 'Play My Week', 'btn btn-secondary btn-sm'), a.week.map(matter).join(''), '')}</div>`;
}

export function termPanel() {
  const a = theDay(); if (!a?.exams.length) return '';
  const on = s => new Date(s + 'T00:00:00').toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
  return panel('Exams and Tests Ahead', link('#/exam', 'All exams', 'v3-row-s'), a.exams.slice(0, 6).map(x => row(x.text, [on(x.date), x.when].filter(Boolean).join(', '), x.go, 'See')).join(''));
}

/** Draws again when the day changed, but not while the teacher is typing on the page. Gives back what stops it. */
export function watchDay(container, draw) {
  if (!here()) return () => {};
  const on = () => { const a = document.activeElement; if (!(container.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) draw(); }, tap = e => { if (e.target.closest?.('[data-day-again]')) readDay(true); };
  window.addEventListener('cocher:day', on); container.addEventListener('click', tap); readDay();
  return () => { window.removeEventListener('cocher:day', on); container.removeEventListener('click', tap); };
}
