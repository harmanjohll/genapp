/* Test lists, for a practice only. Until the school's own list is loaded, nobody knows which of several groups a student sits in. So that every page can still be tried, each group without a list is filled here.
   Students are spread at random over the groups they could be in: by class, by subject and level, and never in two places at once. Real lists are kept as they are.
   Nothing here is ever saved. Each row says test, which is not a column of the table, so the desk turns it away if it comes back. */
const spin = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; }; // the same answer every time, so that a list does not change while it is looked at

export function testLists(db, d) {
  const { meets } = db.groupsNow(d), open = [...meets.keys()].map(g => db.groups.get(g)).filter(g => g && !(db.roll.get(g.group_id) ?? []).length), slots = new Map([...meets].map(([g, l]) => [g, l.map(x => [`${x.week}${x.day}`, x.start, x.end])])), out = new Map(open.map(g => [g.group_id, []])); if (!open.length) return [];
  const hits = (a, b) => slots.get(a).some(x => slots.get(b).some(y => x[0] === y[0] && x[1] < y[2] && y[1] < x[2])), seen = new Map(), clash = (a, b) => { const k = a < b ? `${a}|${b}` : `${b}|${a}`; if (!seen.has(k)) seen.set(k, hits(a, b)); return seen.get(k); };
  const mine = new Map(), kids = db.T.students.filter(s => !db.left(s.student_id)).sort((a, b) => spin(a.student_id) - spin(b.student_id)), could = new Map(kids.map(s => [s.student_id, open.filter(g => db.couldSit(s.student_id, g, d))])), free = (s, g) => !mine.get(s).some(x => clash(x, g.group_id)), sit = (s, g) => { mine.get(s).push(g.group_id); out.get(g.group_id).push(s); };
  for (const { student_id: s } of kids) {
    mine.set(s, (db.memberOf.get(s) ?? []).map(m => m.group_id).filter(g => slots.has(g))); const has = new Set(mine.get(s).map(g => db.groups.get(g).subjects)), by = new Map(); for (const g of could.get(s)) by.set(g.subjects, [...(by.get(g.subjects) ?? []), g]);
    // one group for each subject: the one with the fewest students so far
    for (const [subject, groups] of by) { if (has.has(subject)) continue; const fit = groups.filter(g => free(s, g)).sort((a, b) => out.get(a.group_id).length - out.get(b.group_id).length || spin(s + a.group_id) - spin(s + b.group_id))[0]; if (fit) sit(s, fit); }
  }
  // a subject may have a second teacher at other times. No teacher is left without a list, if anybody could be in it
  for (const g of open) if (!out.get(g.group_id).length) for (const { student_id: s } of kids) if (out.get(g.group_id).length < 25 && could.get(s).includes(g) && free(s, g)) sit(s, g);
  return [...out].flatMap(([group_id, all]) => all.map(student_id => ({ group_id, student_id, active_from: '', active_to: '', test: 'yes' })));
}
