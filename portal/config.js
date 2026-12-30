/* Where the data comes from. The pages and the rules never change with the place; only this does.
     here            CSV files of made up data
     CoCher, GitHub  the files a teacher loads, kept on that teacher's own device
     Spaceship       the shared tables, behind sign in
   Each one answers read(table) with a list of rows. One that lists can be loaded into also answers save, write, undo, clear, state and start: see store.js. */
import { table } from './engine.js';
import { onDevice } from './store.js';

export const files = folder => ({ read: async t => { const r = await fetch(`${folder}${t}.csv`); if (!r.ok) throw new Error(t); return table(await r.text()); } });
export const tables = ['staff', 'roles', 'classes', 'students', 'student_names', 'subjects', 'student_subjects', 'groups', 'group_members', 'group_checks', 'timetables', 'lessons', 'weeks', 'events', 'choices', 'movements', 'student_absences', 'staff_absences', 'relief', 'headcounts', 'headcount_classes', 'headcount_rooms', 'headcount_people', 'scenarios', 'scenario_steps', 'exercises', 'exercise_steps', 'exercise_answers', 'exercise_fixes', 'links', 'activities', 'activity_students', 'activity_staff', 'activity_tasks', 'activity_details', 'activity_risks', 'brief_items', 'answers', 'changes', 'assessments', 'assessment_sittings', 'assessment_papers', 'settings'];
// The same for everyone, so they stay when a person starts with their own lists. Lines marked made up do not
const same = { keep: ['subjects', 'weeks', 'events', 'choices', 'links'], real: r => !/\(made up\)/.test(r.title ?? '') };
export const trial = {
  source: onDevice(files(new URL('data/sample/', import.meta.url).href), same), tables,
  test: true,                    // shows the strip for trying other people, dates and times
  clock: ['2027-01-12', '10:05'], // where the test clock starts
};
