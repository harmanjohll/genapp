# Admin Portal (working title)

One place for the school's admin modules, on one shared set of facts. **Structure only: there are no screens yet.** It is developed here with made up data, then moved to Spaceship, where the real data is loaded.

## Rules
- This repository is public. Only `data/sample/` holds people, and every one is made up. Never commit a real staff list, student list, timetable with names, or the school's real emergency plan.
- Each fact has one home. Other tables point to it by its code.
- Data is separate from the app. New data is a new file, not new code.
- Nothing is deleted. People and groups get an end date; a mistaken record is cancelled.

## What is here
| File | What it does |
| --- | --- |
| `data/structure.json` | Every table and column: its type, what it links to, who sees it, and the headings it accepts from today's files |
| `data/sample/` | Made up data in that structure. The lesson times are real; the people are not |
| `tools/timetable.py` | Turns a new timetable PDF into `lessons.csv` and `groups.csv` |
| `tools/sample.py` | Makes the made up data again from a new timetable |
| `tools/check.mjs` | Checks any folder of files, then asks it the questions the modules will ask |

Run `node portal/tools/check.mjs` before every push that touches this folder. Every line must say PASS.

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
- Which student is in which group is made up until School Cockpit's file is known.
- Subject codes `PG` and `CA` come from the 2026 file; their names are to be confirmed.
