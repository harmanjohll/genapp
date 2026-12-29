/* The only file that changes when the app moves. On Spaceship: data points to the real tables, test is false, and sign in decides who is using it. */
export default {
  data: 'data/sample/',
  tables: ['staff', 'classes', 'students', 'student_names', 'subjects', 'student_subjects', 'groups', 'group_members', 'timetables', 'lessons', 'weeks', 'events', 'choices', 'movements'],
  test: true,                    // shows the strip for trying other people, dates and times
  clock: ['2027-01-12', '10:05'], // where the test clock starts
};
