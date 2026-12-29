/* Where the data comes from. The pages and the rules never change with the place; only this does.
     here            CSV files of made up data
     CoCher, GitHub  the files a teacher loads, kept on that teacher's own device
     Spaceship       the shared tables, behind sign in
   Each one only has to answer read(table) with a list of rows. */
import { table } from './engine.js';

export const files = folder => ({ read: async t => { const r = await fetch(`${folder}${t}.csv`); if (!r.ok) throw new Error(t); return table(await r.text()); } });
export const tables = ['staff', 'classes', 'students', 'student_names', 'subjects', 'student_subjects', 'groups', 'group_members', 'timetables', 'lessons', 'weeks', 'events', 'choices', 'movements', 'links', 'activities', 'activity_students', 'activity_staff', 'activity_tasks', 'activity_details', 'activity_risks'];
export const trial = {
  source: files(new URL('data/sample/', import.meta.url).href), tables,
  test: true,                    // shows the strip for trying other people, dates and times
  clock: ['2027-01-12', '10:05'], // where the test clock starts
};
