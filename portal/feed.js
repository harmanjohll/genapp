/* What CoCher may read for one teacher, to show it there: their day, their students' subjects, and when colleagues teach.
   The desk makes db from exactly what this person would be sent in this app, so nothing here can say more than they may see.
     mine      the person, the weeks of the year, their timetable, this week and next, what matters, their form class, a headcount that is on
     students  the subjects of the students they teach or look after, and with whom
     staff     when colleagues teach, for finding a common free time. No email address is sent
   go is the page of this app that something belongs to, such as #/relief. CoCher only shows and links. Every change is made here. */
import { addDays, dayOf, monday } from './engine.js';
import { ap, dd, dayBrief, examsOf, linesOf, matters, fewest, many, what } from './matters.js';
import { groupsOf, progress, standIn } from './roster.js';
import { running, board, TYPES } from './live/rules.js';

export const WHAT = ['mine', 'students', 'staff'];
const go = p => '#/' + p.map(encodeURIComponent).join('/'), list = v => v ? v.split(';') : [], CYCLE = w => w === 'Even' ? 'Even' : 'Odd';

/** practice: this person opened a practice, and everything is about its day. see: the owner sees the app as this person. Both carry the word TEST. */
export function feed(name, db, me, d, t, { practice = false, see = false } = {}) {
  const who = practice && !see ? standIn(db, me, d) : me, T = db.T, test = practice || see, id = g => test ? `test-${g}` : g, rooms = new Map(T.rooms.map(r => [r.room_id, r.name || r.room_id])), room = r => rooms.get(r) ?? r ?? '';
  // a class is called by its name, a group by the school's code, such as 3MA3A2, or else by where its students come from
  const code = g => g ? g.class_id || g.school_code || db.sitting(g) : '', named = g => `${db.subject(g.subjects)}${g.g_level ? ` ${list(g.g_level).join(', ')}` : ''}`;
  const tt = T.timetables.find(x => x.valid_from <= d && (!x.valid_to || d <= x.valid_to)) ?? T.timetables.find(x => x.valid_from > d), entries = rows => rows.map(l => { const g = db.groups.get(l.group_id); return { cycle: CYCLE(l.week), day: l.day, start: l.start, end: l.end, title: g ? named(g) : l.title, class: code(g), room: room(l.room_id), kind: l.kind === 'lesson' ? 'lesson' : 'school', ...(g && { group: id(g.group_id) }) }; });
  const now = tt ? T.lessons.filter(l => l.timetable_id === tt.timetable_id) : [];
  if (name === 'staff') {
    const by = new Map(); for (const l of now) if (l.staff_id && l.staff_id !== who) by.set(l.staff_id, [...(by.get(l.staff_id) ?? []), l]);
    return { teachers: [...by].filter(([s]) => db.staff.has(s) && !db.left(s)).map(([s, rows]) => ({ name: db.staff.get(s).name, department: db.staff.get(s).department ?? '', entries: entries(rows).map(({ group, ...e }) => e) })).sort((a, b) => a.name.localeCompare(b.name)) };
  }
  if (name === 'students') {
    const form = db.formClass(who), ids = new Set([...groupsOf(db, who, d).flatMap(g => (db.roll.get(g.group_id) ?? []).map(m => m.student_id)), ...(form ? db.classList(form, d).map(s => s.student_id) : [])]), meets = db.groupsNow(d).meets;
    return { students: [...ids].map(s => db.students.get(s)).filter(s => s && !db.left(s.student_id)).map(s => { const all = db.groupsOf(s.student_id, d); return { id: s.student_id, name: db.nameOf(s.student_id), class: s.class_id, no: s.index_no ?? '', subjects: db.takesOn(s.student_id, d).map(k => { const has = all.filter(x => x.takes === k), sure = has.filter(x => x.sure); return { subject: db.subject(k.subjects), g: k.g_level ?? '', teachers: [...new Set((sure.length ? sure : []).flatMap(x => (meets.get(x.g.group_id) ?? []).map(l => l.staff_id)))].map(x => db.staff.get(x)?.name ?? '').filter(Boolean) }; }) }; }) };
  }
  const p = db.staff.get(who), b = dayBrief(db, who, d), from = b.from, all = matters(db, who, d, { t, b }), ahead = matters(db, who, d, { t, b, week: true }), line = m => ({ key: m.key, kind: m.kind, date: m.date, start: m.start, when: m.when, text: m.say, more: m.more, go: go(m.go), task: !!m.task, tick: m.tick }), form = db.formClass(who), x = running(db, d), c = x && x.type !== 'Lockdown' && form ? board(db, x).classes.find(k => k.class_id === form) : null;
  const days = [b, dayBrief(db, who, addDays(from, 7))].flatMap(w => w.days).map(({ date, day, ...rest }) => {
    const rows = day.school ? db.staffDay(who, date) : [], plain = r => { const g = db.groups.get(r.groups[0]); return { start: r.start, end: r.end, title: r.for ? `Relief for ${db.staff.get(r.for)?.name ?? 'a colleague'}: ${what(r)}` : g ? named(g) : r.title, class: code(g), room: room(r.room), kind: r.for ? 'duty' : r.kind === 'lesson' ? 'lesson' : 'school', ...(r.for ? { relief: true, note: r.note ?? '' } : g && { group: id(g.group_id) }) }; };
    return { date, school: day.school, why: day.why ?? '', term: day.term ?? '', week: day.week_no ?? '', cycle: day.week ?? '', rows: rows.filter(r => !r.cover).map(plain), covered: rows.filter(r => r.cover).map(r => ({ when: ap(r.start), text: `${db.staff.get(r.cover)?.name ?? 'A colleague'} takes your ${code(db.groups.get(r.groups[0]))} ${what(r)}`, go: '#/relief' })),
      lines: day.school ? [...(day.follows ? [['All day', `Lessons follow ${day.follows.replace(' ', ' Week ')}`, ['dates']]] : []), ...linesOf({ ...rest, relief: [] })].slice(0, 6).map(([when, text, page]) => ({ when: when === 'Today' ? 'All day' : when, text, go: go(page) })) : [] };
  });
  const own = progress(db, who, d), last = T.weeks.reduce((m, w) => w.week_start > m ? w.week_start : m, ''), moved = (type, f) => form && db.mayRead(me, form) ? db.moves(d, type).filter(m => m.class_id === form && m.time <= t).map(f) : [];
  return {
    me: { name: p?.name ?? '', department: p?.department ?? '', form: form ?? '', office: p?.type === 'office', emails: test ? [] : [p?.email, ...(p?.login_email ?? '').split(';')].map(e => (e ?? '').trim().toLowerCase()).filter(Boolean) }, today: d, time: t, practice: test ? { date: d, see, says: practice ? `TEST. Practice for ${dd(d)}${see ? `, seen as ${p?.name}` : who !== me ? `, with the timetable of ${p?.name}` : ''}` : `TEST. You see what ${p?.name} sees` } : null,
    year: T.weeks.map(w => ({ start: w.week_start, cycle: CYCLE(w.week), term: w.term, week: w.week_no })), last: last && addDays(monday(last), 6), timetable: { name: tt?.name ?? '', from: tt?.valid_from ?? '', entries: entries(now.filter(l => l.staff_id === who)) }, days,
    top: fewest(all, 3).map(line), more: all.slice(0, 12).map(line), week: fewest(ahead, 5, true).map(line), loaded: now.length > 0, /* there is a timetable. A week without a staff brief is a week like any other */
    exams: examsOf(db, who).filter(e => (e.end_date || e.start_date) >= d).slice(0, 12).map(e => ({ date: e.start_date, when: e.start ? ap(e.start) : '', text: e.say, go: '#/exam/plan' })),
    form: form ? { class: form, late: moved('LateArrival', m => ({ when: ap(m.time), name: db.nameOf(m.student_id), times: db.late(m.student_id, d).length })), left: moved('EarlyLeave', m => ({ when: ap(m.time), name: db.nameOf(m.student_id) })), go: go(['class', form]) } : null,
    lists: { all: own.all.length, left: own.left.length, go: '#/lists' },
    headcount: x ? { drill: x.kind === 'Drill', name: TYPES[x.type]?.[0] ?? x.type, since: ap(x.started_at.slice(11)), text: x.type === 'Lockdown' ? 'Stay where you are. Report your room.' : c && !c.count ? `Count ${form} now.` : c ? `${form} is counted.` : 'Open it to see where it stands.', go: go(['emergency', ...(x.type === 'Lockdown' ? [who] : c && !c.count ? [form] : [])]) } : null,
  };
}
