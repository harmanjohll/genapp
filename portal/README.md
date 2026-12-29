# Admin Portal (working title)

One place for the school's admin modules, on one shared set of facts. It is developed here with made up data, then moved to Spaceship, where the real data is loaded.

Open: [`index.html`](index.html). Built so far: **Today** and **Search**.

## Rules
- This repository is public. Only `data/sample/` holds people, and every one is made up. Never commit a real staff list, student list, timetable with names, or the school's real emergency plan.
- Each fact has one home. Other tables point to it by its code.
- Data is separate from the app. New data is a new file, not new code.
- Levels are G3, G2 and G1 everywhere. Files that say O, N(A) or N(T) are changed as they are read.
- Never say more than the data knows. If a student could be in more than one group, the page says so.
- Marks and grades never enter the portal, even when a file that holds them is loaded.
- Nothing is deleted. People and groups get an end date; a mistaken record is cancelled.

## What is here
| File | What it does |
| --- | --- |
| `index.html`, `app.css`, `app.js` | The pages. No build step |
| `engine.js` | The rules: what day it is, who is where, who may read what, search. No screens in it. The pages and the checker use the same rules, and Spaceship should too |
| `config.js` | The only file to change when the app moves: where the data is, and whether the yellow test strip shows |
| `combi.js` | Reads School Cockpit's subject combination list |
| `data/structure.json` | Every table and column: its type, what it links to, who sees it, and the headings it accepts from today's files |
| `data/sample/` | Made up data in that structure. The lesson times are real; the people are not |
| `data/cockpit/` | The made up Sec 1s and Sec 4s in School Cockpit's own layouts, to test the reader |
| `tools/timetable.py` | Turns a new timetable PDF into `lessons.csv` and `groups.csv` |
| `tools/sample.py` | Makes the made up data again from a new timetable |
| `tools/check.mjs` | Checks any folder of files, then asks it the questions the modules will ask |
| `tools/walk.cjs` | Uses the pages in a browser as a form teacher, another teacher, the office and a leader. Needs Playwright |

Run `node portal/tools/check.mjs` before every push that touches this folder, and `node portal/tools/walk.cjs` after a change to the pages. Every line must say PASS.

## Today and Search
- **Today** for a teacher: the lesson now and next, five school days of lessons, their form class, and school dates. For the General Office and leaders: who came late, who is leaving early, and who is late most often this term.
- **Search** takes a name in any order, a class (2A1), a class and index number (2A1 5) or a student code. It allows one wrong letter. Each result says where that person should be now.
- The yellow strip is for testing. It changes the person, date and time. It goes when `test` is false in `config.js`.
- Who may read the late record: the student's form teachers, the General Office and leaders. **Here this is only a rule on the page**, because the data is made up. In Spaceship the server must hold back what a person may not read.
- Not known yet, and said so on the page: who is absent today, rooms, and which day a timetable swap follows.
- 3B4 has no group list on purpose, to show how the app behaves until the school supplies one.

## Modules
| Module | Kind | Main tables |
| --- | --- | --- |
| Teacher Relief | Works on the data | `lessons`, `staff_absences`, `relief` |
| Student Finder | Works on the data | `students`, `group_members`, `lessons` |
| Student Movement | Works on the data | `movements` |
| Exam Admin | Works on the data; built already in `exadmin/` | its own plan, plus `groups` and `events` |
| Emergency Ops | Works on the data; built last, because it needs all the others | `student_absences`, `movements`, `staff` |
| Beatty for Parents, Paths | Window: shows staff what the public app says | none |

## Naming
A class name gives the level and Teaching Group: 1A3 is Sec 1, TG A; 2B2 is Sec 2, TG B. So there is no TG column for classes.

It does not say which subject group a student is in. In Sec 2 TG A there are four classes, but seven English teachers teach at the same time. `group_members` holds that link.

## Subject combinations: from School Cockpit
`combi.js` reads the list as exported. It reads each heading for its meaning, not its place, so columns may move and rows above the headings do not matter. X means the student takes that subject at that level; `-` means no.

- O is G3, N(A) is G2, N(T) is G1. Codes such as K300 are kept beside the level, in `exam_code`.
- Marks, grades, totals and percentages are left out.
- **Not understood means asked, never guessed.** A new heading, or a class written another way such as 1-1, stops the file until a person answers. The answer is passed in as `saved` and used from then on.
- **The file checks itself.** Its Total Subjects column must equal the number of subjects read for every student, or the file is not accepted.
- The list has names but no student code. The match is by name and class, so load it only in Spaceship. Two students with one name in one class are reported.
- If an AI model is added, it may suggest what a new heading means, from the heading alone. A person confirms. It never reads the rows, so the same file always gives the same answer and no student data reaches it.
- Some subjects have a marks column but no subject column. In the Sec 4 list: CL, ML and TL at G1, Arabic (L3) at G3, SS, HEMS at G1 and Comp at G1. They must come from another list.
- The class says the TG. It does not say which teacher's group a student joins where a TG has more groups than classes. On its own the list settles about a fifth of lessons or fewer in Sec 1 to 4. `group_members` is still needed.

## Student Movement: from the two Microsoft Lists
Student Directory and StudentDailyMovementLog repeat the student's name, class and both form teachers on every row. Here each is kept once.

| Today | Here |
| --- | --- |
| StudentName | `student_names`, loaded only in Spaceship. All else uses `student_id` |
| Class | `students.class_id`. The log also keeps the class on that day |
| FT1Name, FT1Email, FT2Name, FT2Email (both lists) | `classes.ft1_id` and `ft2_id`, once for each class. A change of form teacher is one edit |
| Instance | Not stored. Counted from the log, and restarts each term (decided by Harman). Earlier terms stay in the log |
| EntryTitle | Not needed. `movement_id` is made by the app |
| MovementType, ReportingCentre, Reason, OtherReason | `type`, `centre`, `reason`, `other_reason` |
| ArrivalTime, DepartureTime | `date` and one `time`; `type` says which it is |
| New | `approved_by`, `left_at` (seen out at the gate), `recorded_by`, `recorded_at`, `cancelled_by` |

## When data changes
- **New timetable:** run `timetable.py`, then add a row to `timetables` with the date it starts, and close the old one. Old dates still read the old timetable.
- **Student changes class or group:** end the old row and add a new one.
- **Staff leave:** fill `active_to`. Their past records still make sense.

## Known gaps
- Rooms: to come. `rooms` and `lessons.room_id` are ready.
- The PDF has no group numbers and prints few G levels. For now a group is one teacher's class in a subject and cohort. `groups.school_code` waits for the school's own code.
- Upper secondary Science is printed as a shared block (such as `CHEM / SP / SB / SCI`), so the group lists every subject in it.
- Sec 3 and 4 class names are assumed in the made up data; the PDF prints only Sec 1, Sec 2 and 5A1.
- Which student is in which group is made up until that list is supplied.
- The 2026 list writes classes as 1-1, which does not give the TG. The 2027 list should write 1A3; if not, each class is answered once.
- Subject codes `PG` and `CA` come from the 2026 file. `CA` is probably the Comp G1 of School Cockpit; both are to be confirmed.
