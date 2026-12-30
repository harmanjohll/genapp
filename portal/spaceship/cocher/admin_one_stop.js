/*
 * Admin One-Stop, for Beatty only
 * ===============================
 * Beatty's admin work, and its lists of who is in which class, are in Admin
 * One-Stop. Two things here lead to it.
 *
 *   beattyAdmin()   the Admin page. With an empty address, Admin One-Stop is
 *                   this page: nothing is launched and nobody signs in again.
 *                   With an address, it is one card that opens the other app
 *   classLists()    My Classes: the teacher's own class lists, read from there
 *
 * The server decides who the teacher is, from the sign in, and sends only the
 * classes they teach. Nothing is added to My Classes until the teacher taps
 * the button, and nothing is ever taken away: a student who has left a list is
 * named, for the teacher to remove.
 *
 * A list that came from the school's file, and that the teacher has not checked
 * yet, is not ticked. The names are open, and the teacher ticks it once they are right.
 */
import { Store } from '../state.js';
import { commitGroup, linkedClass, studentKey, normName } from './student-finder.js';
import { escapeHtml as esc } from './markdown.js';
import { showToast } from '../components/toast.js';
import { INSIDE, ask, sayRight, pageOf, newTab } from './admin_one_stop_day.js';

const many = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;

/* ══════════ The Admin page ══════════ */

/** events: what the teacher planned in Co-Cher before. list: Co-Cher's own function that draws them. */
export function beattyAdmin(container, { picture, events = [], list }) {
  const before = events.length && list ? `<div style="margin-top:var(--sp-8);"><div class="section-header"><span class="section-title">Your Earlier Events</span></div>
        <p style="color:var(--ink-muted);margin:0 0 var(--sp-3);">Plan new events in Admin One-Stop. You can still finish these here.</p><div id="events-list"></div></div>` : '';
  if (INSIDE) {
    container.innerHTML = `<div class="main-scroll"><div class="v3-page"><div id="admin-one-stop"><p class="v3-empty">Opening Admin One-Stop</p></div>${/^#\/admin\/?$/.test(location.hash) ? before : ''}</div></div>`; const earlier = container.querySelector('#events-list'); if (earlier) list(earlier, events);
    let leave, gone = false; const box = container.querySelector('#admin-one-stop');
    import('../../adminone/within.js').then(m => { if (!gone) leave = m.place(box, { base: '#/admin' }); }).catch(() => { box.innerHTML = '<p class="v3-empty">Admin One-Stop did not open. Check the connection, then load the page again.</p>'; });
    return () => { gone = true; leave?.(); };
  }
  container.innerHTML = `
    <div class="main-scroll"><div class="page-container">
      <style>
        .aos-card{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);overflow:hidden;padding:0;color:inherit;text-decoration:none}
        .aos-card img{width:100%;height:100%;aspect-ratio:16/9;object-fit:cover;display:block}
        .aos-card>div{padding:var(--sp-6);display:flex;flex-direction:column;gap:var(--sp-3);align-items:flex-start;justify-content:center}
        .aos-card h2{margin:0;font-size:1.375rem;color:var(--ink)}.aos-card p{margin:0;line-height:1.55;color:var(--ink-secondary)}.aos-card p.aos-small{font-size:.8125rem;color:var(--ink-muted)}
        .aos-card:focus-visible{outline:3px solid var(--accent);outline-offset:3px}
        @media(max-width:760px){.aos-card{grid-template-columns:minmax(0,1fr)}.aos-card>div{padding:var(--sp-4)}}
      </style>
      <div class="page-header"><div><h1 class="page-title">Admin</h1><p class="page-subtitle">Beatty\u2019s admin work is in Admin One-Stop.</p></div></div>
      <a class="card card-hover aos-card" href="${esc(pageOf())}"${newTab}>
        <img src="${esc(picture)}" alt="" width="640" height="360">
        <div><h2>Admin One-Stop</h2>
          <p>Relief, late and early, emergencies, events, students and teachers, calendar and exams.</p>
          <p class="aos-small">Beatty staff only. Opens in a new tab. You may need to sign in again.</p>
          <span class="btn btn-primary">Open Admin One-Stop</span></div>
      </a>
      ${before}
    </div></div>`;
  if (before) list(container.querySelector('#events-list'), events);
}

/* ══════════ My Classes ══════════ */

/** A list from Admin One-Stop, in the shape that commitGroup() in student-finder.js takes. */
const asGroup = (l, teacher) => ({
  key: `aos:${l.id}`, kind: l.kind, name: l.name, subject: l.subject, level: l.level, teacher,
  formClasses: [...new Set(l.students.map(s => s.class))], formClass: l.students[0]?.class,
  students: l.students.map(s => ({ name: s.name, formClass: s.class, index: String(s.no || '') })),
});
const sameStudent = (x, s) => x.sfKey === studentKey(s) || !x.sfKey && normName(x.name) === normName(s.name);

/** Where a list stands: new, the same as the class here, or changed. like: a class of the teacher's own with mostly the same students. */
export function standing(group, classes = Store.getClasses() || []) {
  const cls = linkedClass(group), here = cls?.students || [];
  if (cls) {
    const add = group.students.filter(s => !here.some(x => sameStudent(x, s))), gone = here.filter(x => x.sfKey && !group.students.some(s => sameStudent(x, s)));
    return { cls, add, gone, state: add.length ? 'changed' : gone.length ? 'left' : 'same' };
  }
  const like = classes.filter(c => !String(c.sf?.key || '').startsWith('aos:')).map(c => [c, group.students.filter(s => (c.students || []).some(x => normName(x.name) === normName(s.name))).length])
    .filter(([c, n]) => n >= 3 && n >= 0.6 * Math.max(group.students.length, c.students.length)).sort((a, b) => b[1] - a[1])[0];
  return { cls: null, like: like?.[0], common: like?.[1], add: group.students, gone: [], state: 'new' };
}

/** Draws the panel into host. done() is called after classes were added, so that the page can show them. */
export async function classLists(host, { done } = {}) {
  let got = null; const off = new Set(), yes = new Set(), apart = new Set();
  const chosen = l => yes.has(l.id) || !off.has(l.id) && (l.checked || l.kind === 'form'); // a form class comes from the school's class list
  const row = l => {
    const g = asGroup(l, got.teacher), s = standing(g), n = many(l.students.length, 'student');
    const say = s.state === 'left' ? 'In My Classes' : s.state === 'same' ? 'In My Classes' : s.state === 'changed' ? `${s.add.length} to add: ${s.add.map(x => x.name).slice(0, 3).join(', ')}${s.add.length > 3 ? ' and others' : ''}` : s.like && !apart.has(l.id) ? `Goes into your class \u201c${s.like.name}\u201d, which has ${s.common} of these students` : 'New';
    return `<li style="padding:var(--sp-3) 0;border-top:1px solid var(--border);display:flex;gap:var(--sp-3);align-items:flex-start;">
      ${s.state === 'same' || s.state === 'left' ? '<span aria-hidden="true" style="width:22px;text-align:center;color:var(--success,#16a34a);">&#10003;</span>' : `<input type="checkbox" data-aos="${esc(l.id)}" aria-label="${esc(l.name)}" ${chosen(l) ? 'checked' : ''} style="width:22px;height:22px;flex:none;">`}
      <div style="min-width:0;flex:1;"><b>${esc(l.name)}</b> <span style="color:var(--ink-muted);">${n}</span><br>${l.checked || l.kind === 'form' ? '' : '<span style="font-size:.875rem;color:var(--ink);">From the school. Tick it if the names are right.</span><br>'}<span style="font-size:.875rem;color:var(--ink-secondary);">${esc(say)}</span>
      ${s.like ? `<br><label style="font-size:.875rem;"><input type="checkbox" data-aos-apart="${esc(l.id)}" ${apart.has(l.id) ? 'checked' : ''}> Make a separate class instead</label>` : ''}
      ${s.gone.length ? `<br><span style="font-size:.875rem;color:var(--ink-secondary);">No longer in this list: ${esc(s.gone.map(x => x.name).join(', '))}. Open the class to remove them.</span>` : ''}
      <details style="margin-top:4px;"${l.checked || l.kind === 'form' ? '' : ' open'}><summary style="cursor:pointer;font-size:.875rem;color:var(--accent);">See the names</summary><p style="font-size:.875rem;line-height:1.6;margin:6px 0 0;">${l.students.map(x => esc(`${x.name} (${x.class})`)).join(', ')}</p></details></div></li>`;
  };
  const draw = () => {
    if (!host.isConnected) return; const box = inner => { host.innerHTML = `<section class="card" aria-label="Your class lists from Admin One-Stop" style="padding:var(--sp-5);margin-bottom:var(--sp-6);"><h2 style="margin:0 0 6px;font-size:1.0625rem;color:var(--ink);">Your Class Lists from Admin One-Stop</h2>${inner}</section>`; };
    const link = (hash, words, cls = 'btn-secondary') => `<a class="btn ${cls}" href="${esc(pageOf(hash))}"${newTab}>${words}</a>`, p = t => `<p style="margin:0 0 var(--sp-3);line-height:1.55;color:var(--ink-secondary);">${t}</p>`;
    if (!got) return box(p('Looking for your classes.'));
    if (got.fail !== undefined) return box(p(got.fail === 403 ? 'You are not in the school\u2019s staff list yet. The General Office can add you.' : INSIDE ? got.fail === 401 ? 'Your sign in has ended. Sign in to Co-Cher again, then come back to this page.' : 'The class lists did not open. Check the connection, then try again.' : got.fail === 404 ? 'Admin One-Stop does not share your class lists with Co-Cher yet.' : 'Sign in to Admin One-Stop, then come back to this page. Your classes will then be here.') + `<div style="display:flex;gap:var(--sp-3);flex-wrap:wrap;">${link('#/', 'Open Admin One-Stop')}<button type="button" class="btn btn-secondary" data-aos-again>Try Again</button></div>`);
    const open = got.lists.filter(l => l.students.length && standing(asGroup(l, got.teacher)).state !== 'same'), fresh = open.filter(l => standing(asGroup(l, got.teacher)).state !== 'left'), on = fresh.filter(chosen), fix = fresh.some(l => !l.checked && l.kind !== 'form') ? p('A name is wrong or missing? Correct the list in Admin One-Stop, then come back.') + `<div style="margin-bottom:var(--sp-3);">${link('#/lists', 'Correct My Class Lists')}</div>` : '', check = got.waiting ? p(`${many(got.waiting, 'group')} of yours ${got.waiting === 1 ? 'has' : 'have'} no list yet. Make ${got.waiting === 1 ? 'it' : 'them'} once in Admin One-Stop, then come back.`) + `<div style="margin-bottom:var(--sp-3);">${link('#/lists', 'Check My Class Lists', open.length ? 'btn-secondary' : 'btn-primary')}</div>` : '';
    if (!open.length && !got.waiting) return box(`<p style="margin:0;color:var(--ink-secondary);">${got.lists.length ? `All ${got.lists.length} are in My Classes.` : `${esc(got.teacher)} has no classes in Admin One-Stop.`}</p>`);
    box(p(`For ${esc(got.teacher)}. ${fresh.length ? 'Look through the names, then add the classes that are yours.' : 'Nothing new to add.'}`) + (check || fix) + (open.length ? `<ul style="list-style:none;margin:0;padding:0;">${open.map(row).join('')}</ul>` : '') + (fresh.length ? `<div style="display:flex;gap:var(--sp-3);flex-wrap:wrap;align-items:center;margin-top:var(--sp-3);"><button type="button" class="btn btn-primary" data-aos-add ${on.length ? '' : 'disabled'}>${on.length ? `These Are Right: Add ${many(on.length, 'Class')}` : 'Nothing Chosen'}</button><span style="font-size:.8125rem;color:var(--ink-muted);">Full names are taken out before anything goes to the AI.</span></div>` : ''));
  };
  const load = async () => { const b = await ask('classes'), wrong = b.fail === undefined && !Array.isArray(b.lists); if (!host.isConnected) return; got = wrong ? { fail: 0 } : b; draw(); };
  host.addEventListener('change', e => { const a = e.target.dataset; if (a.aos) { if (e.target.checked) { off.delete(a.aos); yes.add(a.aos); } else { yes.delete(a.aos); off.add(a.aos); } } else if (a.aosApart) { if (e.target.checked) apart.add(a.aosApart); else apart.delete(a.aosApart); } else return; const k = a.aos ? `[data-aos="${CSS.escape(a.aos)}"]` : `[data-aos-apart="${CSS.escape(a.aosApart)}"]`; draw(); host.querySelector(k)?.focus(); });
  host.addEventListener('click', async e => {
    if (e.target.closest('[data-aos-again]')) { got = null; draw(); return void load(); } if (!e.target.closest('[data-aos-add]')) return; let n = 0, added = 0; const right = [];
    for (const l of got.lists) {
      if (!l.students.length || !chosen(l)) continue; const g = asGroup(l, got.teacher), s = standing(g); if (s.state === 'same' || s.state === 'left') continue;
      if (s.like && !apart.has(l.id)) Store.updateClass(s.like.id, { sf: { ...(s.like.sf || {}), key: g.key } }); // from now on this class follows the list, under the name the teacher gave it
      else if (!s.cls && (Store.getClasses() || []).some(c => normName(c.name) === normName(g.name))) g.name += ' (Admin One-Stop)';
      const r = commitGroup(g); n++; added += r.added; right.push(l);
    }
    showToast(`${many(n, 'class')} ready, with ${many(added, 'new student')}`, 'success'); const bad = await sayRight(right); if (bad) showToast(`Added here. Admin One-Stop did not note that ${bad === 1 ? 'one list is' : `${bad} lists are`} right. Say it there once, in My Class Lists.`, 'info'); if (done) done(); else draw();
  });
  /* The teacher goes to the other tab to sign in or to check a list. On coming back, look again */
  const back = () => { if (!host.isConnected) return document.removeEventListener('visibilitychange', back); if (!document.hidden && (got?.fail !== undefined || got?.waiting || got?.lists?.some(l => !l.checked))) load(); };
  document.addEventListener('visibilitychange', back); draw(); await load();
}
