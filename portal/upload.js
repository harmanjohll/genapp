/* School Data: the page where lists are loaded. It reads each file on this device, shows what would change, asks what it does not know, and saves only when told to. */
import { readBook } from './sheet.js';
import { readPdf } from './pdf.js';
import { timetableRows } from './grid.js';
import { readIcs } from './calendar.js';
import { planAll, apply, record, recognise, KINDS, HEADS } from './load.js';

let S, up = null; // the files in hand: { sheets, answers, base, result, error, busy }
/* On made up data, a person's own staff, student or subject combination list starts afresh. A brief or a timetable alone is added, or there would be nobody to show it to. */
const starts = () => up.start ?? (up.people ? 'fresh' : 'mix'), fresh = () => up?.own === false && starts() === 'fresh';
export const reset = () => { up = null; };
export const busy = () => !!up;
/** A save that did not work. The files stay in hand, and the reason is shown next to the button. */
export const failed = (say, detail) => up ? (up.failed = [say, detail], true) : false;
export const structure = async () => S ??= (await (await fetch(new URL('data/structure.json', import.meta.url))).json()).tables;
const plan = h => { up.people = up.sheets.some(s => s.rows && ['staff', 'students', 'combi'].includes(up.answers.kind?.[s.name] ?? recognise(s.rows, S).kind)); up.base = fresh() ? { ...Object.fromEntries(Object.keys(h.db.T).map(t => [t, []])), ...up.first } : { ...h.db.T }; up.result = planAll(up.sheets, up.base, S, up.answers, h.today, up.first); };

export async function take(files, h) {
  if (!files.length) return; const had = up?.result ? up : null; up = { sheets: had?.sheets ?? [], answers: had?.answers ?? {}, start: had?.start, busy: true }; h.draw();
  try {
    await structure(); up.own = (await h.source.state()).own; up.first = await h.source.start(); const bad = [];
    for (const f of files) {
      if (up.sheets.some(s => s.file === f.name)) up.sheets = up.sheets.filter(s => s.file !== f.name);
      try {
        if (/\.html?$/i.test(f.name)) up.sheets.push({ name: f.name, file: f.name, html: await f.text() });
        else if (/\.(xlsx|csv)$/i.test(f.name)) { const book = (await readBook(await f.arrayBuffer(), f.name)).filter(s => s.rows.some(r => r.filter(Boolean).length > 1)); if (!book.length) throw new Error('This file is empty.'); up.sheets.push(...book.map(s => ({ name: book.length > 1 ? `${f.name}, ${s.name}` : f.name, file: f.name, rows: s.rows }))); }
        else if (/\.pdf$/i.test(f.name)) up.sheets.push({ name: f.name, file: f.name, ...timetableRows(await readPdf(await f.arrayBuffer())) });
        else if (/\.ics$/i.test(f.name)) up.sheets.push({ name: f.name, file: f.name, rows: readIcs(await f.text()) });
        else throw new Error('Only .xlsx, .csv, the timetable (.pdf), the school calendar (.ics) and the weekly brief (.html) can be read.');
      } catch (e) { bad.push([f.name, e.message]); }
    }
    up.bad = bad; up.busy = false; if (up.sheets.length) plan(h); else up.result = null;
  } catch (e) { up = { sheets: [], answers: {}, bad: [['The files', 'could not be read. ' + e.message]] }; }
  h.draw(true);
}
export function answer(k, v, h) { const [g, ...t] = k.split('|'); (up.answers[g] ??= {})[t.join('|')] = v; plan(h); setTimeout(() => h.draw()); /* the next box has the focus by then, and keeps it */ }
export function choose(v, h) { up.start = v; plan(h); h.draw(); }
export function drop(name, h) { up.sheets = up.sheets.filter(s => s.name !== name); if (up.sheets.length) plan(h); else up = null; h.draw(true); }
export async function save(h) {
  const { plans, ready } = up.result; if (!ready) return; up.failed = undefined; const extra = record(plans, up.answers, h.who, h.at, S, up.base), ops = [...plans.flatMap(p => p.ops), ...extra], tables = apply(up.result.tables, extra, S);
  await h.source.save({ tables, ops, fresh: fresh(), what: plans.filter(p => p.ops.length).map(p => p.title).join(', ') }); up = null;
}
export const blank = kind => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + HEADS[kind].join(',') + '\r\n'], { type: 'text/csv' })); a.download = `${KINDS[kind]}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); };

const READS = [['staff', 'The Total Deployment file as it is, or any list with name, and email or department. Designation, Form Class, IP Head and reporting officer give each person their role.'], ['students', 'Student name and class. Index number and form teachers if there are any.'], ['combi', 'School Cockpit’s subject combination list, one file or several. An X marks each subject taken. It can start the student list too. If a cell holds the group code from the timetable, such as 3MA3A2, in place of the X, the class lists are made as well.'], ['groups', 'Who sits in each teaching group: student name, class, teaching group, subject and teacher. One file or one for each level. A group is found in the timetable by its code, such as 3MA3A2, or else by its teacher. Load the timetable first.'], ['timetable', 'The teachers’ timetable as aSc Timetables prints it (.pdf). The class timetable is not needed. A list with one row for each lesson works too.'], ['calendar', 'The school calendar from Outlook (.csv or .ics), or a list with a subject and a start date. Every date in it is for staff only. Parents see only what is on Beatty for Parents.'], ['brief', 'The staff brief for a week or for one day, as the .html file you receive. The comic at the end comes too.']];
export function view(h) {
  const { esc, many, dd, state } = h, T = h.db.T, last = n => T.changes.filter(c => c.action === 'load' && c.record === n).at(-1)?.at, week = T.brief_items.reduce((m, r) => r.week_start > m ? r.week_start : m, ''), tt = T.timetables.at(-1);
  const loaded = [['staff', T.staff.length && many(T.staff.length, 'person', 'people')], ['students', T.students.length && `${many(T.students.length, 'student')}, ${many(T.classes.length, 'class', 'classes')}`], ['combi', T.student_subjects.length && many(new Set(T.student_subjects.map(r => r.student_id)).size, 'student')], ['groups', T.group_members.length && `${many(new Set(T.group_members.map(r => r.group_id)).size, 'list')}, ${T.group_checks.length} checked by the teacher`], ['timetable', T.lessons.length && `${many(new Set(T.lessons.map(r => r.staff_id)).size, 'teacher')}, from ${dd(tt.valid_from)}`], ['calendar', T.events.some(e => e.source === 'calendar') && `${many(T.events.filter(e => e.audience === 'staff').length, 'date')} for staff, ${T.events.filter(e => e.audience === 'everyone').length} parents see too`], ['brief', week && `Week of ${dd(week)}`, week && ['play', 'week', week]]];
  const chooser = more => `<label class="drop${up?.busy ? ' wait' : ''}"><input type="file" data-files multiple accept=".xlsx,.csv,.pdf,.ics,.html,.htm"><b>${up?.busy ? 'Reading' : more ? 'Add Another File' : 'Choose Files'}</b><span>${more ? '' : 'Your own files, just as they are: Excel (.xlsx), .csv, the timetable (.pdf), the school calendar or the weekly brief (.html). Several at once is fine.'}</span></label>`;
  const asked = a => `<label class="ask"><span>${esc(a.label)}</span>${a.options === 'date' ? `<input type="date" data-ask="${esc(a.group + '|' + a.text)}" value="${esc(a.value)}">` : a.options === 'text' ? `<input type="text" autocomplete="off" data-ask="${esc(a.group + '|' + a.text)}" value="${esc(a.value)}">` : `<select data-ask="${esc(a.group + '|' + a.text)}"><option value="">Choose</option>${a.options.map(([v, t]) => `<option value="${esc(v)}"${v === a.value ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`}</label>`;
  const card = p => {
    const sum = Object.entries(p.sum).map(([k, v]) => `${v} ${k}`).join(', '), first = p.problems.slice(0, 6);
    return `<li class="plan"><div class="plan-top"><div><h2>${esc(p.title || 'Not known yet')}</h2><p class="mute">${esc(p.name)}</p></div><button type="button" class="btn" data-drop="${esc(p.name)}" aria-label="Remove ${esc(p.name)}">Remove</button></div>${sum ? `<p>${esc(sum)}${p.day ? `. For ${dd(p.day)}` : p.week ? `. Week of ${dd(p.week)}` : ''}${p.teachers ? `. ${many(p.teachers, 'teacher')}` : ''}</p>` : ''}
    ${p.ask.map(asked).join('')}${p.problems.length ? `<div class="warn"><b>To put right in the file: ${p.problems.length}</b><ul>${first.map(x => `<li>${x.line ? `Line ${x.line}: ` : ''}${esc(x.why)}</li>`).join('')}${p.problems.length > first.length ? `<li>and ${p.problems.length - first.length} more</li>` : ''}</ul></div>` : ''}${p.notes.length ? `<ul class="notes">${p.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</li>`;
  };
  const r = up?.result, todo = r ? r.plans.reduce((n, p) => n + p.ask.filter(a => a.value === '').length, 0) : 0, wrong = r ? r.plans.reduce((n, p) => n + p.problems.length, 0) : 0;
  const start = r && up.own === false ? `<fieldset class="pickone"><legend>The app is showing made up data</legend>${[['fresh', 'Use only my files', 'The made up people go. School dates and subjects stay.'], ['mix', 'Add to the made up data', 'For trying things out.']].map(([v, t, n]) => `<label><input type="radio" name="aos-start" data-start="${v}"${starts() === v ? ' checked' : ''}><span><b>${t}</b><br><span class="mute">${n}</span></span></label>`).join('')}</fieldset>` : '';
  const why = todo ? `${many(todo, 'question')} to answer first.` : wrong ? 'Put right the lines above, or remove that file.' : r && !r.ready ? 'Nothing here is new.' : '';
  return `<h1>School Data</h1><p class="sub">${h.source.shared ? 'What you load here is used by everyone.' : 'Files are read and kept on this device only. Nothing is sent anywhere.'}</p><div class="cols"><div>
  ${up?.bad?.length ? up.bad.map(([f, w]) => `<p class="warn"><b>${esc(f)}</b>: ${esc(w)}</p>`).join('') : ''}${r ? `<section>${start}<ul class="plans">${r.plans.map(card).join('')}</ul>${chooser(true)}<p class="act-row"><button type="button" class="btn main-btn" data-save${r.ready ? '' : ' disabled'}>Use This Data</button><button type="button" class="btn" data-cancel>Cancel</button></p>${up.failed ? `<p class="warn" role="alert"><b>This was not saved.</b> ${esc(up.failed[0])}${up.failed[1] ? `<br><span class="mute">${esc(up.failed[1])}</span>` : ''}</p>` : ''}${why ? `<p class="mute">${why}</p>` : ''}</section>` : `<section>${chooser()}</section><section><h2>What It Reads</h2><dl class="reads">${READS.map(([k, n]) => `<dt>${KINDS[k]}${HEADS[k] ? `<button type="button" class="more" data-blank="${k}">Blank file<span class="vh"> for ${KINDS[k]}</span></button>` : ''}</dt><dd>${n}</dd>`).join('')}</dl><p class="mute">Columns may be in any order. A heading, class or teacher the app does not know is asked about once. Marks and NRIC numbers are never read.</p></section>`}</div>
  <div>${h.one && !r ? `<section><h2>One Person or One Date</h2><p class="mute">For one change you do not need a file. To change someone, or to mark them as left, open their page.</p><p class="act-row">${h.one}</p>${h.left ? `<details class="over"><summary>People who have left</summary><ul class="list names">${h.left}</ul></details>` : ''}</section>` : ''}<section><h2>${state.own ? 'Loaded Now' : state.changed ? 'Loaded Now, With Made Up Data' : 'Made Up Data in Use'}</h2><dl class="takes">${loaded.map(([k, v, go]) => `<dt>${KINDS[k]}</dt><dd${v ? '' : ' class="todo"'}>${v || 'Not yet'}${last(KINDS[k]) ? `<br><span class="mute">Loaded ${dd(last(KINDS[k]).slice(0, 10))}</span>` : ''}${v && go ? `<br><a href="${h.to(...go)}">Play it</a>` : ''}</dd>`).join('')}</dl></section>
  ${state.kept && !r ? `<section><h2>Go Back</h2>${state.undo ? `<button type="button" class="btn" data-undo>Undo the Last Load</button><p class="mute">${esc(state.undo)}</p>` : ''}${h.source.shared && !state.test ? '' : `<p><button type="button" class="btn" data-clear>${h.sure ? 'Tap Again to Clear' : h.source.shared ? 'Clear the Made Up Lists' : 'Clear This Device'}</button></p><p class="mute">${h.source.shared ? 'Removes the made up people and every booking, for everyone. School dates and subjects stay. Do this before the real lists go in.' : 'Removes every list you loaded and every booking made here. Do this before you pass the device on.'}</p>`}</section>` : ''}</div></div>`;
}
