/* The school's own file of who sits in which teaching group. Two shapes are read: one row for each student and group, or one block for each group with its subject and teacher above the names.
   A group in the file has a name of its own. It is matched to the timetable by who teaches it, the subject and the classes its students come from. What is still in doubt is asked. */
const key = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim(), list = v => v ? v.split(';') : [];
export const WORDS = { name: 'STUDENTNAME NAME FULLNAME NAMEOFSTUDENT STUDENT STUDENTSNAME', class: 'CLASS FORMCLASS REGCLASS REGISTRATIONCLASS STUDENTCLASS CLASSNAME', index: 'INDEX INDEXNO INDEXNUMBER REGISTERNO REGNO CLASSINDEX CLASSINDEXNO', student_id: 'STUDENTID STUDENTCODE', group: 'TEACHINGGROUP TEACHINGGROUPNAME TEACHINGGROUPCODE TEACHINGGROUPS TGNAME TGCODE SUBJECTGROUP SUBJECTGROUPNAME SUBJECTCLASS TEACHINGCLASS', grp: 'GROUP GROUPNAME GROUPCODE', subject: 'SUBJECT SUBJECTNAME SUBJECTCODE SUBJECTTITLE', teacher: 'TEACHER TEACHERNAME TEACHERSNAME TEACHERS TEACHERSNAMES SUBJECTTEACHER SUBJECTTEACHERS SUBJECTTEACHERNAME NAMEOFTEACHER TEACHERINCHARGE', email: 'TEACHEREMAIL TEACHERSEMAIL SUBJECTTEACHEREMAIL', g: 'GLEVEL SUBJECTLEVEL SUBJECTBAND' };
/** Enough to work with: who, from which class, and which group or whose lesson. A column called only Group may be a house or a team, so it needs a subject or a teacher next to it. */
export const enough = c => c.name !== undefined && c.class !== undefined && (c.group !== undefined || c.teacher !== undefined && (c.subject ?? c.grp) !== undefined || c.grp !== undefined && c.subject !== undefined);

const LABEL = /^(teaching group|tg|group|subject (?:group|class)|subject|(?:subject )?teachers?|teacher'?s? name|name of teacher)(?:\s*(?:name|code))?\s*(?:[:\-]\s*(.*))?$/i, IS = l => /teacher/i.test(l) ? 'teacher' : /group|tg|class/i.test(l) ? 'group' : 'subject';
/** One block for each group, made into one row for each student. Nothing comes back when the sheet is something else. */
export function blocks(rows, columnsOf) {
  // top: above the names of a block, where its subject and teacher are written
  let cols = null, info = {}, used = false, top = true; const out = [['Name', 'Class', 'Index No', 'Teaching Group', 'Subject', 'Teacher']], line = [1];
  rows.forEach((r, i) => {
    const c = columnsOf(r); if (c.name !== undefined && c.class !== undefined && r.filter(x => tidy(x)).length > 1 && !enough(c)) { cols = c; top = false; return; }
    const said = !top && !used ? [] : r.map((x, j) => { const m = tidy(x).match(LABEL); return m && [IS(m[1]), tidy(m[2]) || (y => LABEL.test(y) ? '' : y)(tidy(r.slice(j + 1).find(y => tidy(y))))]; }).filter(x => x?.[1]);
    if (said.length) { if (used) { info = {}; used = false; } top = true; for (const [k, v] of said) info[k] ??= v; return; }
    if (cols && tidy(r[cols.name]) && tidy(r[cols.class]) && (info.group || info.subject || info.teacher)) { used = true; top = false; line.push(i + 1); out.push([r[cols.name], r[cols.class], cols.index === undefined ? '' : r[cols.index], info.group ?? '', info.subject ?? '', info.teacher ?? '']); }
  });
  return out.length > 1 ? { rows: out, line } : null;
}

/** The subject codes a text may mean: 'MATHEMATICS G3', '3 MA TG2', 'Hums (Geog)'. */
export function subjectsIn(text, subjects, known) {
  const flat = tidy(text).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(), k = key(text), at = subjects.filter(s => [s.subject_code, s.name, ...list(s.timetable_labels)].some(x => key(x) === k)).map(s => s.subject_code); if (at.length) return new Set(at); if (known.has(k)) return new Set(list(known.get(k)));
  const names = subjects.filter(s => ` ${flat} `.includes(` ${s.name.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()} `)).sort((a, b) => b.name.length - a.name.length), got = new Set(); // Additional Mathematics is not Mathematics
  for (const s of names) if (![...got].some(c => subjects.find(x => x.subject_code === c).name.toUpperCase().includes(s.name.toUpperCase()))) got.add(s.subject_code); if (got.size) return got;
  for (const w of flat.split(' ').filter(w => w.length > 1)) { for (const s of subjects) if ([s.subject_code, ...list(s.timetable_labels)].some(x => key(x) === w)) got.add(s.subject_code); if (known.has(w)) for (const c of list(known.get(w))) got.add(c); }
  return got;
}

/** The codes that the timetable gives to a group: 3MA3A2, or several with / between them. A group of the school's own file keeps its name in the same place. */
export const codesOf = g => [...new Set([g?.school_code, ...(g?.school_code ?? '').split('/')].filter(Boolean).map(key))];

/** units: [{ id, group, subject, g, teachers: [staff_id], students: [student rows] }]. Answers with found: unit id to [[group_id, students]], and ask: what is still in doubt, with the groups it could be. */
export function match(units, db, d, known, saved = {}) {
  const { meets } = db.groupsNow(d), groups = [...meets.keys()].map(g => db.groups.get(g)).filter(Boolean), found = new Map(), ask = [], fit = (g, s) => g.class_id ? s.class_id === g.class_id : list(g.cohorts).includes(s.class_id.slice(0, 2)), share = (g, u) => u.students.filter(s => fit(g, s)).length / u.students.length, takes = (g, u) => u.students.filter(s => fit(g, s) && db.couldSit(s.student_id, g, d)).length / u.students.length;
  const jobs = units.flatMap(u => (u.teachers.length ? u.teachers : ['']).map(t => {
    let c = groups.filter(g => (!t || meets.get(g.group_id).some(l => l.staff_id === t)) && share(g, u) > 0); const less = f => { const x = c.filter(f); if (x.length) c = x; };
    const codes = subjectsIn(u.subject, db.T.subjects, known); for (const x of codes.size ? [] : subjectsIn(u.group, db.T.subjects, known)) codes.add(x); if (codes.size) { less(g => list(g.subjects).some(x => codes.has(x))); less(g => list(g.subjects).length === codes.size && list(g.subjects).every(x => codes.has(x))); }
    const lv = (u.g || `${u.group} ${u.subject}`).toUpperCase().match(/G\s?([123])(?!\d)/)?.[1]; if (lv) less(g => list(g.g_level).includes(`G${lv}`));
    // the code in the timetable, or a name we have seen before. Then the teacher and the subject need not be there at all
    const named = u.group ? groups.filter(g => codesOf(g).includes(key(u.group))) : [], both = named.filter(g => !t || meets.get(g.group_id).some(l => l.staff_id === t)); if (named.length) return { u, t, c: both.length ? both : named, codes: 'named', named: true };
    return { u, t, c, codes: [...codes].sort().join() };
  }));
  // one name in the file for two groups of the timetable, such as G3 and G2: each student goes where their class and their subjects say
  const sits = (g, s, gs) => gs.length === 1 || fit(g, s) && (db.couldSit(s.student_id, g, d) || !gs.some(x => fit(x, s) && db.couldSit(s.student_id, x, d)));
  const say = (j, gs) => found.set(j.u.id, [...(found.get(j.u.id) ?? []), ...gs.map(g => [g.group_id, j.u.students.filter(s => sits(g, s, gs))])]);
  for (const j of jobs) { const v = saved[j.u.id]; if (v === '-') j.done = true; else if (v && j.c.some(g => g.group_id === v)) { say(j, [db.groups.get(v)]); j.done = true; } else if (v) j.old = true; }
  for (const j of jobs) if (!j.done && j.named) { say(j, j.c); j.done = true; }
  /* The only group this teacher has in the file for this subject and these classes: it is every lesson of theirs that fits. Otherwise each group of the file takes one of the timetable */
  const rivals = j => jobs.filter(k => k !== j && k.t === j.t && k.c.some(g => j.c.includes(g)));
  for (const j of jobs) if (!j.done && j.t && j.c.length && !rivals(j).length && new Set(j.c.map(g => g.subjects)).size === 1) { say(j, j.c); j.done = true; }
  for (let more = true; more;) {
    more = false; const taken = new Set([...found.values()].flat().map(x => x[0]));
    for (const j of jobs) if (!j.done) { let good = j.c.filter(g => share(g, j.u) >= 0.8 && !(j.t && taken.has(g.group_id))); if (good.length > 1) { const [a, b] = good.map(g => [takes(g, j.u), g]).sort((x, y) => y[0] - x[0]); if (a[0] >= 0.8 && b[0] <= 0.5) good = [a[1]]; } if (good.length === 1 && (j.t || j.codes)) { say(j, good); j.done = more = true; break; } }
  }
  for (const j of jobs) if (!j.done) ask.push({ unit: j.u, old: j.old, options: (j.c.length ? j.c : groups.filter(g => share(g, j.u) > 0)).sort((a, b) => share(b, j.u) - share(a, j.u) || a.group_id.localeCompare(b.group_id)) });
  return { found, ask };
}
