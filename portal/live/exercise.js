/* The table top exercise (TTX): what may be done, and the rows it makes. The emergency teams talk through an emergency, one step at a time.
   Each team writes what it would do. The app keeps the time, then shows all the answers. It never starts a headcount, and it touches no student record.
   rules.js runs these actions with the others. The page is ttx.js. Written cases to begin with are in scenarios.js. */
import { STARTERS } from './scenarios.js';

export const TABLES = ['scenarios', 'scenario_steps', 'exercises', 'exercise_steps', 'exercise_answers', 'exercise_fixes'];
export const KINDS = { Fire: 'Fire Drill', Holding: 'External Holding Area', Lockdown: 'Lockdown', Other: 'Others' };
/** The exercise that is on now, if there is one. */
export const onNow = db => db.T.exercises.find(x => !x.ended_at);
/** The emergency teams of a person, or all of them. */
export const teamsOf = (db, id) => [...new Set(db.T.roles.filter(r => r.kind === 'emergency' && (!id || r.staff_id === id) && !db.left(r.staff_id)).map(r => r.team))].sort();
/** Who takes part: the emergency teams, and those who may lead one. */
export const takesPart = (db, id, role) => !!id && (role.emergency || teamsOf(db, id).length > 0);
/** One written case, from the school's own or from those that come with the app: { scenario_id, title, type, steps } */
export const caseOf = (db, id) => { const x = db.T.scenarios.find(s => s.scenario_id === id); return x ? { ...x, steps: db.T.scenario_steps.filter(s => s.scenario_id === id).sort((a, b) => a.position - b.position) } : STARTERS.find(s => s.scenario_id === id); };
export const cases = db => [...db.T.scenarios.map(s => caseOf(db, s.scenario_id)).sort((a, b) => a.title.localeCompare(b.title)), ...STARTERS];

/* What the server sends. The person who leads sees everything. The others see a step once it is opened, and the other teams' answers once they are shown */
const over = (db, id) => db.T.exercises.find(x => x.exercise_id === id), stepOf = (db, r) => db.T.exercise_steps.find(s => s.exercise_id === r.exercise_id && s.position === r.position);
export const READ = {
  scenarios: (r, p) => p.role.emergency, scenario_steps: (r, p) => p.role.emergency, exercises: (r, p, db) => takesPart(db, p.id, p.role), exercise_fixes: (r, p, db) => takesPart(db, p.id, p.role),
  exercise_steps: (r, p, db) => { const x = over(db, r.exercise_id); return takesPart(db, p.id, p.role) && (x?.led_by === p.id || !!r.opened_at || !!x?.ended_at && p.role.emergency); },
  exercise_answers: (r, p, db) => { const x = over(db, r.exercise_id); return takesPart(db, p.id, p.role) && (x?.led_by === p.id || !!x?.ended_at || !!stepOf(db, r)?.shown_at || teamsOf(db, p.id).includes(r.team)); },
};
/** What to check against stays with the person who leads until the answers are shown. */
export const masked = (r, p, db) => { const x = over(db, r.exercise_id); return r.shown_at || x?.ended_at || x?.led_by === p.id ? r : { ...r, checks: '' }; };

export const exercise = ({ no, words, clean }) => {
  const may = c => { if (!c.role.emergency) no('Leaders, Emergency Admins and the ICs of the emergency teams lead an exercise.', 403); };
  const on = (c, q) => { const x = onNow(c.db); return x && x.exercise_id === q.exercise_id ? x : no('This exercise has ended.', 409); };
  const led = (c, q) => { const x = on(c, q); return x.led_by === c.me ? x : no(`${c.db.staff.get(x.led_by)?.name ?? 'Somebody else'} is leading this exercise.`, 403); };
  const step = (c, x, position = x.position) => c.db.T.exercise_steps.find(s => s.exercise_id === x.exercise_id && s.position === position) ?? no('This step is not there.', 409);
  const fresh = (rows, key, id) => { let k = id; for (let i = 2; rows.some(r => r[key] === k); i++) k = `${id}.${i}`; return k; };
  return {
    'ttx.keep'(c, q) {
      may(c); const { db } = c, title = words(q.title, 120), old = db.T.scenarios.find(s => s.scenario_id === q.scenario_id), all = Array.isArray(q.steps) ? q.steps : []; if (!title) no('Please give it a title.'); if (!Object.hasOwn(KINDS, q.type)) no('Please choose the kind of emergency.'); if (q.scenario_id && !old) no('This case is no longer there.', 409);
      if (all.length > 30) no('That is more than 30 steps.'); const steps = all.map(s => ({ time_text: words(s?.time_text, 20), says: words(s?.says, 1500), asks: words(s?.asks, 1000), checks: words(s?.checks, 2000) })).filter(s => s.says || s.asks || s.checks); if (!steps.length) no('Please write at least one step.'); const bad = steps.findIndex(s => !s.says || !s.asks); if (bad >= 0) no(`Step ${bad + 1} needs what happens and a question.`);
      const scenario_id = old?.scenario_id ?? fresh(db.T.scenarios, 'scenario_id', `T${c.stamp}`); return { ops: [{ table: 'scenarios', put: [{ scenario_id, title, type: q.type, kept_by: c.me, kept_at: c.stamp }] }, { table: 'scenario_steps', where: { scenario_id }, put: steps.map((s, i) => ({ scenario_id, position: String(i + 1), ...s })) }], log: [[old ? 'change' : 'add', 'scenarios', title]] };
    },
    'ttx.drop'(c, q) { may(c); const x = c.db.T.scenarios.find(s => s.scenario_id === q.scenario_id) ?? no('This case is no longer there.', 409), where = { scenario_id: x.scenario_id }; return { ops: [{ table: 'scenarios', where, put: [] }, { table: 'scenario_steps', where, put: [] }], log: [['cancel', 'scenarios', x.title]] }; },
    'ttx.start'(c, q) {
      may(c); if (onNow(c.db)) no('An exercise is already on.', 409); const x = caseOf(c.db, q.scenario_id); if (!x?.steps.length) no('Please choose what to talk through.'); if (!teamsOf(c.db).length) no('There are no emergency teams in the staff list yet.');
      const exercise_id = fresh(c.db.T.exercises, 'exercise_id', `X${c.stamp}`); return { ops: [{ table: 'exercises', put: [{ exercise_id, title: x.title, type: x.type, led_by: c.me, started_at: c.stamp, position: '1', ended_at: '' }] }, { table: 'exercise_steps', put: x.steps.map((s, i) => ({ exercise_id, position: String(i + 1), time_text: s.time_text, says: s.says, asks: s.asks, checks: s.checks, opened_at: i ? '' : c.stamp, shown_at: '' })) }], log: [['add', 'exercises', exercise_id, '', x.title]] };
    },
    'ttx.answer'(c, q) {
      const x = on(c, q), s = step(c, x, String(q.position)), lead = x.led_by === c.me, answer = words(q.answer, 1500); if (!s.opened_at) no('This step is not open yet.', 409); if (!(lead ? teamsOf(c.db) : teamsOf(c.db, c.me)).includes(q.team)) no('Please choose your own team.', 403); if (s.shown_at && !lead) no('The answers are already shown, so this step is closed.', 409); if (!answer) no('Please write what your team would do.');
      const had = c.db.T.exercise_answers.find(a => a.exercise_id === x.exercise_id && a.position === s.position && a.team === q.team); if ((q.was ?? '') !== (had?.answer ?? '')) no('Somebody in this team wrote an answer a moment ago. Read it, then change it if you need to.', 409);
      return { ops: [{ table: 'exercise_answers', put: [{ exercise_id: x.exercise_id, position: s.position, team: q.team, answer, first_at: had?.first_at ?? c.stamp, set_by: c.me, set_at: c.stamp }] }] };
    },
    'ttx.show'(c, q) { const s = step(c, led(c, q)); if (s.shown_at) no('The answers are already shown.', 409); return { ops: [{ table: 'exercise_steps', put: [{ ...s, shown_at: c.stamp }] }] }; },
    'ttx.next'(c, q) { const x = led(c, q); if (String(q.from) !== x.position) no('This step is already over.', 409); const s = step(c, x), n = step(c, x, String(+x.position + 1)); return { ops: [{ table: 'exercises', put: [{ ...x, position: n.position }] }, { table: 'exercise_steps', put: [{ ...s, shown_at: s.shown_at || c.stamp }, { ...n, opened_at: c.stamp }] }] }; },
    'ttx.lead'(c, q) { may(c); const x = on(c, q); return { ops: [{ table: 'exercises', put: [{ ...x, led_by: c.me }] }], log: [['change', 'exercises', x.exercise_id, x.led_by, c.me]] }; },
    'ttx.end'(c, q) { const x = led(c, q); return { ops: [{ table: 'exercises', put: [{ ...x, ended_at: c.stamp }] }], log: [['change', 'exercises', x.exercise_id, 'running', 'ended']] }; },
    'ttx.fix'(c, q) { may(c); const x = over(c.db, q.exercise_id) ?? no('This exercise is no longer there.', 409), text = words(q.text, 500), owner_id = q.owner_id || ''; if (!text) no('Please write what to fix.'); if (owner_id && !c.db.staff.has(owner_id)) no('This person is not in the staff list.'); return { ops: [{ table: 'exercise_fixes', put: [{ fix_id: fresh(c.db.T.exercise_fixes, 'fix_id', `F${c.stamp}`), exercise_id: x.exercise_id, text, owner_id, set_by: c.me, set_at: c.stamp }] }] }; },
    'ttx.unfix'(c, q) { may(c); const f = c.db.T.exercise_fixes.find(r => r.fix_id === q.fix_id) ?? no('This is no longer there.', 409); return { ops: [{ table: 'exercise_fixes', where: { fix_id: f.fix_id }, put: [] }] }; },
    'ttx.remove'(c, q) { may(c); const x = over(c.db, q.exercise_id) ?? no('This exercise is no longer there.', 409); if (!x.ended_at) no('End the exercise first.', 409); if (x.led_by !== c.me && !c.role.master) no('Only the person who led it, or a Master Admin, removes it.', 403); const where = { exercise_id: x.exercise_id }; return { ops: ['exercises', 'exercise_steps', 'exercise_answers', 'exercise_fixes'].map(table => ({ table, where, put: [] })), log: [['cancel', 'exercises', x.exercise_id, x.title, 'Removed']] }; },
  };
};
