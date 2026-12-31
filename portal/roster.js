/* Who sits in which teaching group. The timetable names the group and its teacher. The subject combinations say who could be in it. Only its teacher knows who is.
   So the teacher checks each list once, and from then on everybody uses it: a student's timetable, relief, events, and the class lists in CoCher.
   The page uses these rules to draw the lists. The server's desk uses them again to decide what is saved. */
const list = v => v ? v.split(';') : [], byName = (a, b) => a.class_id.localeCompare(b.class_id) || a.index_no - b.index_no;
const levels = g => new Set(g.class_id ? [g.class_id[0]] : list(g.cohorts).map(c => c[0])), ids = (db, g) => (db.roll.get(g) ?? []).map(m => m.student_id).filter(s => db.students.has(s) && !db.left(s));

/** The teaching groups of one teacher, in the timetable in use on a date. */
export const groupsOf = (db, me, d) => { const { meets } = db.groupsNow(d); return [...meets].filter(([g, rows]) => db.groups.has(g) && rows.some(l => l.staff_id === me)).map(([g]) => db.groups.get(g)).sort((a, b) => title(db, a).localeCompare(title(db, b)) || a.group_id.localeCompare(b.group_id)); };
/** What a group is called: Sec 3 TG B Mathematics G3. Two that would sound the same also carry the code of the school. */
export const title = (db, g) => `${db.sitting(g)} ${db.subject(g.subjects)}${g.g_level ? ` ${list(g.g_level).join(' and ')}` : ''}`;
export const checkOf = (db, g) => db.T.group_checks.find(c => c.group_id === g);

/** Two teachers of one group, as the school's own file names it. They teach the same students at the same time. */
const together = (db, a, b) => { const x = db.groups.get(a)?.school_code; return !!x && x === db.groups.get(b)?.school_code; };

/** One group: everyone who could be in it, who is in it now, and who cannot be because they sit somewhere else at that time. */
export function roster(db, id, d) {
  const g = db.groups.get(id), { meets } = db.groupsNow(d), check = checkOf(db, id), held = new Set(ids(db, id)), lv = levels(g);
  const rows = db.T.students.filter(s => !db.left(s.student_id) && (held.has(s.student_id) || lv.has(s.class_id[0]) && db.couldSit(s.student_id, g, d))).sort(byName).map(s => {
    const other = (db.memberOf.get(s.student_id) ?? []).find(m => m.group_id !== id && checkOf(db, m.group_id) && db.meetTogether(id, m.group_id, d) && !together(db, id, m.group_id))?.group_id;
    return { s, held: held.has(s.student_id), sure: db.groupsOf(s.student_id, d).some(x => x.g === g && x.sure), other };
  });
  // where the list starts: as it is kept, or else with those who can be in no other group
  const start = new Set(rows.filter(r => held.size ? r.held : r.sure && !r.other).map(r => r.s.student_id));
  return { g, title: title(db, g), check, held, rows, start, teachers: [...new Set((meets.get(id) ?? []).map(l => l.staff_id))], levels: lv };
}
/** How far a teacher is: their groups, and which are still to be checked. */
export const progress = (db, me, d) => { const all = groupsOf(db, me, d); return { all, left: all.filter(g => !checkOf(db, g.group_id)) }; };

/** Saves one list. q: group_id, students, checked, and was: when the page last saw it checked. Answers with the rows to write, or why not. */
export function saveRoster(db, q, { me, role, today, stamp }) {
  const no = (why, status = 400) => ({ why, status }), g = db.groups.get(String(q.group_id)), { meets } = db.groupsNow(today); if (!g || !meets.has(g.group_id)) return no('This group is not in the timetable now.', 404);
  if (!me || !role.data && !meets.get(g.group_id).some(l => l.staff_id === me)) return no('Only the teacher of this group, or the General Office, can check its list.', 403);
  const want = q.students, check = checkOf(db, g.group_id), lv = levels(g), name = s => db.nameOf(s); if (!Array.isArray(want) || want.length > 200 || new Set(want).size !== want.length || want.some(s => typeof s !== 'string')) return no('This list could not be read.');
  if ((q.was ?? '') !== (check?.checked_at ?? '')) return no('Someone else has just changed this list. Please look at it again.', 409); if (q.checked && !want.length) return no('Choose at least one student.');
  const strange = want.find(s => !db.students.has(s) || db.left(s) || !lv.has(db.students.get(s).class_id[0])); if (strange !== undefined) return no(db.students.has(strange) ? `${name(strange)} is not in this level now.` : 'A student in this list is not known.');
  const set = new Set(want), was = (db.roll.get(g.group_id) ?? []), ops = [{ table: 'group_members', where: { group_id: g.group_id }, put: want.map(s => was.find(m => m.student_id === s) ?? { group_id: g.group_id, student_id: s, active_from: '', active_to: '' }) }], out = new Map();
  /* Nobody can sit in two places. A list that its teacher has checked stays as it is. One that nobody has checked gives way */
  for (const s of want) for (const m of db.memberOf.get(s) ?? []) if (m.group_id !== g.group_id && db.groups.has(m.group_id) && db.meetTogether(g.group_id, m.group_id, today) && !together(db, g.group_id, m.group_id)) {
    if (checkOf(db, m.group_id)) return no(`${name(s)} is in the list of ${db.staff.get(meets.get(m.group_id)?.[0]?.staff_id)?.name ?? 'another teacher'} at the same time. Ask them to take ${name(s)} off first.`, 409); out.set(m.group_id, [...(out.get(m.group_id) ?? []), s]);
  }
  if (q.checked) for (const [k, gone] of out) ops.push({ table: 'group_members', where: { group_id: k }, put: db.roll.get(k).filter(m => !gone.includes(m.student_id)) });
  ops.push({ table: 'group_checks', where: { group_id: g.group_id }, put: q.checked ? [{ group_id: g.group_id, checked_by: me, checked_at: stamp }] : [] });
  return { ops, log: [{ action: check ? 'change' : 'add', table: 'group_checks', record: g.group_id, before: `${was.length} students${check ? ', checked' : ''}`, after: `${set.size} students${q.checked ? ', checked' : ', not checked'}` }] };
}

/** What CoCher may read for one teacher: the groups they teach that have a list, and their own form class. Nothing about any other class. checked is empty when the list came from the school and the teacher has not said that it is right. */
export function classesOf(db, me, d) {
  const { all, left } = progress(db, me, d), seen = new Map(), pupil = s => ({ id: s.student_id, name: db.nameOf(s.student_id), class: s.class_id, no: s.index_no ?? '' }), form = db.formClass(me);
  const has = all.filter(g => !left.includes(g) || ids(db, g.group_id).length), lists = has.map(g => { const t = title(db, g), n = (seen.get(t) ?? 0) + 1; seen.set(t, n); return { id: g.group_id, kind: 'teaching', name: n > 1 ? `${t} (${n})` : t, subject: db.subject(g.subjects), level: [...levels(g)].map(l => `Sec ${l}`)[0], g: g.g_level ?? '', checked: checkOf(db, g.group_id)?.checked_at ?? '', students: ids(db, g.group_id).map(s => db.students.get(s)).sort(byName).map(pupil) }; });
  if (form) lists.push({ id: `form-${form}`, kind: 'form', name: form, subject: '', level: `Sec ${form[0]}`, g: '', checked: '', students: db.classList(form, d).map(pupil) });
  return { teacher: db.staff.get(me)?.name ?? '', lists, waiting: all.length - has.length };
}
/** In a practice: the person, or, for someone who teaches no group, the teacher of the largest test list. Then CoCher has a day and classes to show. */
export function standIn(db, me, d) {
  const { meets } = db.groupsNow(d), test = g => db.groups.has(g) && db.testList(g); if ([...meets].some(([g, rows]) => test(g) && rows.some(l => l.staff_id === me))) return me;
  const full = [...meets.keys()].filter(test).sort((a, b) => ids(db, b).length - ids(db, a).length || a.localeCompare(b))[0]; return full ? meets.get(full)[0].staff_id : me;
}
/** The same for whoever opened a practice, from its test lists. Someone who teaches no group gets two of another teacher's. The names begin with TEST, and the codes are not those of the real groups, so a test class never becomes a real one. */
export function testClasses(db, me, d, self = false) {
  const of = id => classesOf(db, id, d).lists.filter(l => l.kind === 'teaching' && db.testList(l.id)), who = self ? me : standIn(db, me, d), all = of(who);
  return (who === me ? all : all.slice(0, 2)).map(asTest);
}
export const asTest = l => ({ ...l, id: `test-${l.id}`, name: `TEST ${l.name}`, checked: '' });
