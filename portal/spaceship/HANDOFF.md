# Admin One-Stop: handoff to Spaceship

Beatty Secondary School. Written 29 December 2026. Everything in this folder is made up data or rules; it holds no real person.

**To build it, open `index.html` in this folder.** It is one page: each step has a Copy button and a list of checks. Spaceship's chat takes no files, so each step carries all the text it needs. `made_up_data.xlsx` is the one test file; it goes into the app that Spaceship builds, not into the chat.

This document is the source of the rules on that page. `node portal/tools/handoff.mjs` makes the page from it. Change the rules here, then run that.

The working version: https://harmanjohll.github.io/genapp/portal/

## 0. What this app does

**In short.** Admin One-Stop is one place for the daily administration of Beatty Secondary School. A staff member signs in. The app already knows who they are, what they teach and which roles they hold. It then answers what today takes several files, calls and messages: Where is this student now? Who is free? What must I do today? When can we hold this test without overloading students?

**Who uses it.** About 120 staff: teachers, form teachers, IP Heads (heads of department), exam admins, the General Office and school leaders. Students and parents do not use it.

**The problem.** The facts sit in separate files: the staff deployment list, the timetable, the School Cockpit subject lists, two Microsoft Lists for late and early leaving, the school calendar and the weekly staff brief. The same names are typed many times. When one file changes, the others are wrong.

**The idea.** Keep each fact once, in one shared Knowledge Base. Every part of the app reads from it and writes to it. When an assessment is booked, it appears in the calendar, in the teacher's day and on the student's page by itself.

**What each part does**

- **Home.** A greeting with the person's roles. The lesson now and the next one. Your Brief: what this person must do today or this week, in at most four short lines, from the timetable, their tasks, the calendar and the staff brief. Play turns the same brief into a short film that runs by itself and can be paused, with a honeycomb that fills as things are done, a quick check and the comic. Four tiles lead to the other parts.
- **My Day.** Five school days of lessons, the form class, what is coming up, and the person's roles.
- **People.** Find any student or teacher, and see where they should be now. See which teachers of a department are free, and when a few colleagues are all free. See teams: committees, CCA, emergency teams, school events and exchange programmes, with who leads each. See the Org Chart: who reports to whom.
- **Calendar and events.** Every school date for staff, with its details, and a mark on those that parents see too. Department dates. One date can be added or changed on its own page. For a learning journey, competition or camp: who goes, which lessons are missed, which teachers to tell, which lessons need relief, and what is still to be done.
- **Exam Admin.** Plan and book weighted assessments, orals and performance tasks. The app suggests the best lesson for each. It stops a booking when too many students would sit more than two in a day or four in a week, says why, and shows what would work. It then makes the cards for students and parents.
- **Daily Ops.** Three pages. *Relief*: who is away, who takes each lesson, one tap to fill the day and one to tell. *Late and Early*: the General Office records a student in three taps, and one Teams message goes to the form teachers. *Emergency*: a headcount by class on every phone, with one board for the leaders.
- **Forms and Links.** Official forms and public apps that live elsewhere, one tap away.
- **Search.** One box on every page, for a name, a class or a question in plain words, such as "who is free now" or "who do I report to".
- **School Data.** The General Office uploads the school's own files as they are. The app shows what would change, asks about what it does not understand, and saves only when a person agrees.

**Who sees what.** Every staff member sees the timetable, teams and calendar. Only the form teachers of a class, the General Office and leaders see its late records. IP Heads book for their own subjects. Exam admins and leaders decide exceptions. The server checks this for every request.

**An example.** It is Tuesday, 10.05am. Ms Garnet opens the app on her phone. It greets her as Head of Humanities and form teacher of 2A1. It shows that her lesson ends at 10.15am, that the next is at 10.50am, that one student in her class came late, and that a notice is due tomorrow. She taps People and sees which colleagues are free now.

**What it does not do.** It holds no marks, grades or NRIC numbers. It does not replace School Cockpit, Parents Gateway or the approval forms; those stay the official records. When the data cannot give a sure answer, it says so. AI never books, approves or decides.

**To come later.** Resource Inventory and MOE Circulars. They will use the same Knowledge Base.

## 1. The one rule about structure

**One app, one Knowledge Base, many modules.**

- Each fact is kept once. A teacher's name is in `staff` and nowhere else. Every other table holds the code `staff_id`.
- A module is a set of pages on the shared tables. It never keeps its own copy of the staff, the timetable, the calendar or the students.
- What one module writes, the others show. An assessment booked in Exam Admin appears in Calendar, in My Day of the teachers whose lessons it uses, and on the page of each student who sits it. Nobody types it twice.
- Do not build a second Spaceship app for any module. Spaceship seals each app off from the others, so two apps cannot share these tables. **CoCher may read what the signed in teacher may see: their day, weeks, class lists and students, through `server/cocher.js`.** It never writes here. (The Principal decided on 31 December 2026 that all of this moves into CoCher's own app, still as one app with one set of tables. Until that is published and checked, this one stays as it is.)
- Nothing is deleted. A person who leaves, a changed class or a mistaken record gets an end date or is marked cancelled. Old dates must still give the right answer.
- Data is separate from the program. A new timetable or a new term is a new upload, never a change to the program.

## 2. What is inside, and what is outside

| Inside: uses staff or student data | Outside: a link only |
| --- | --- |
| Home, My Day, People, Teams, Org Chart, Calendar, Events, Exam Admin, Daily Ops, search, School Data | Beatty for Parents and Paths, for parents and students, on GitHub |
| Later: Resource Inventory | AOR Form and Bus Booking on FormSG; Framework Builder; MOE Circulars |

An outside link opens in a new tab. **Nothing is added to its address**: no name, email or code. Outside links are rows in the table `links`.

## 3. Sign in and roles

Nobody chooses a name on shared data. The sign in decides what a person may read, so a choice would be a hole.

1. The person signs in. The app receives an email address.
2. The app looks for that address in `staff.email` and `staff.login_email`. School staff can have three: `btyss.moe.edu.sg`, `schools.gov.sg` and `moe.edu.sg`. Any of the three is a match. Capitals do not matter.
3. Found: the role is known, from the table below. Not found: a plain page says to ask the General Office. No data is sent.
4. While the staff table is empty, only the owner of the app may open School Data, to load the first list.

**To be tested first: what does the sign in return?** Spaceship's guide says that only public officers with a `.gov.sg` email can open a published app. It does not say what the app is told about them, and it does not mention Singpass. If the sign in returns only a code, link it to a person once, with a one time code. The code goes to the school mailbox in the staff list if Spaceship can send email; if not, the General Office gives it. The link is then kept. Never match by NRIC and never store it.

| Role | How the app knows | What it adds |
| --- | --- | --- |
| Teacher | In `staff` | Own day, brief and roles; search; People; Calendar; Exam Admin, Plan and Share |
| Form Teacher | `classes.ft1_id` or `ft2_id` | The late and early leaving record of that class |
| IP Head | Other people's `ip_id` points to them | Books assessments for the subjects their team teaches most |
| Master Admin | The Principal, always; `staff.duties` holds `master` | Gives and takes away admin roles, adds and removes leaders, and all of the below |
| Data Admin | `staff.duties` holds `data` | Loads lists; adds, changes and removes people |
| Exam Admin | `staff.duties` holds `exam` | Books any subject, decides exceptions, sees To Engage and Rules |
| General Office | `staff.type` is `office` | Loads lists; writes Student Movement; reads all late records |
| Leader | `staff.type` is `leader` | Reads all of the above, and may do what the exam admin does |

A person can hold several roles. Show them on Home in one line, such as "Head of Department. Form Teacher of 2A1. IP Head, Humanities".

**The server must enforce this.** Hiding a button is not enough. For each request, the server works out the role again and sends only what that person may read. "Not allowed" must send nothing, not a blank page with the data behind it.

## 4. The uploads

One page, School Data, for the General Office, leaders and Data Admins. Each file is read, the page shows what would change in plain numbers, and nothing is saved until the person agrees. Files: .xlsx, .csv, .pdf (timetable), .ics (calendar) and .html (staff brief), several at once, in any order. Next to the file button is a box where a person can paste rows copied from Excel, with the headings, in case a file is refused.

Rules for every upload:

- **Read each heading for its meaning, not its place.** Columns may move. There may be rows above the headings: find the heading row in the first 20 rows. Capitals, spaces and signs in a heading do not matter. The accepted headings are listed at the end.
- **Not understood means asked, never guessed.** A new heading, a class written another way or a name that is not found stops the save and asks one question. The answer is kept in `answers`, so it is asked once.
- **People are matched** by email, then by name. Two people with the same name are reported and not merged. A name alone is not a match when the person already in the list has another address that is also in the file.
- **Someone missing from a new list** is asked about: left the school, or not in this file? If they left, fill `active_to`.
- **Never read** an NRIC or FIN, a mark, a grade, a total or a percentage. Drop the column before anything else sees it, and say that it was dropped.
- Loading the same file twice changes nothing. The last load can be undone. Each load is written in `changes`: who, when, what.

### 4.1 Staff deployment list

One row a person. The headings, in the order they come today:

`Name, DEPT, Work Scheme, RO, CO, Role, Designation, Form Class Level, Form Class, AA/RecogDay/GradProm/S1Camp/Others, Role, CCA, 1st Committee, Area of Work, 2nd Committee, Area of Work, 3rd Committee, Area of Work, NX301/302, SES Group/ Team, SES Role, ICON, CES, BTYSS`

Two headings repeat. Read them by their neighbour:

- The first `Role` is the appointment and the second is the role in the `CCA` column just after it.
- Each `Area of Work` belongs to the committee just before it.

What goes where:

| Column | Goes to |
| --- | --- |
| Name, DEPT, Designation | `staff.name`, `department`, `post` |
| BTYSS | `staff.email` |
| ICON and CES | `staff.login_email`, both, with `;` between them. Keep only addresses that end in `gov.sg` or `moe.edu.sg`; report the others by line number |
| RO and CO | `staff.ro_id` and `co_id`. They are written as **posts**, such as `HOD/Math`, `P` or `VP Tan`. Find the person who holds that post in the same list. `(Ag)` for acting does not matter. A post that nobody holds, or that two people hold, is asked about once |
| Form Class | `S1A2` is form teacher of 1A2, in `classes`. The first in the list is Form Teacher 1. `S1A` is Sec 1 TG A and `S1AB` is all of Sec 1: these are roles of the kind `level`, not form teachers |
| Committees, CCA, school events, NX, SES | `roles`, one row each: kind, team, area, role (IC, 2IC, 3IC or Member). Two events in one cell have `;` between them. `Choir (IC)` also gives the role. `[ASG] Headcount Team` is the Headcount Team in the group ASG |
| N.A., PTES, NIL or empty | Nothing |

Then:

- The type of person comes from the appointment: Principal and Vice Principal are `leader`; SENO, counsellor, SWO and the like are `support`; General Relief is `relief`; office posts are `office`; all others are `teacher`.
- In the first staff list, the people in the committee Academic Administration & Assessment get the duty `exam`. Say so on the page. After that, only the page Admin Roles gives duties, never a file.
- The reporting structure must come out as one tree with the Principal at the top. Report anyone who reports to nobody, and any two who report to each other.
- **The deployment list has no office staff and no leaders.** Add them as rows, or the app will not know them.

### 4.2 Subject combinations from School Cockpit

One file for each level. The names of students come from here, so this file can start the student list by itself. The first columns are `S/N, Name, Class, Subject Combi /Course Type (For Secondary)`. Then one column for each subject at each level, such as:

`EL - G2-NIL(-), HUM(GEOG) - G2-NIL(-), Maths - G3-NIL(-)` in Sec 1, and `EL - O-NIL(01184), Maths - N(A)-NIL(04045), Sci (P,C) - O-NIL(05086), Hum(SS, Geog) - N(A)-NIL(K229)` in Sec 4.

- `X` means that the student takes this subject at this level. `-` means that they do not.
- O is G3, N(A) is G2, N(T) is G1. Show G3, G2 and G1 only. Keep a code such as 01184 or K300 in `exam_code`.
- `Sci (P,C)` is one subject with two parts, `SP;SC`. `Hum(SS, Geog)` is `SS;GE`. The full list of names is at the end.
- After the subjects come `Total Subjects /Course Type (For Secondary)` and then the marks: each subject again, each followed by `B/AL/G`, then `OVERALL Total` and `OVERALL Percentage`. **Read none of these except Total Subjects.**
- **The file checks itself.** For every student, the number of X read must equal Total Subjects. If one differs, do not save; say which line.
- The class gives the Teaching Group: 1A3 is Sec 1, TG A; 2B2 is Sec 2, TG B. A class written as 1-3 does not say TG A or TG B, so ask once for each class.
- Two students with the same name in one class need index numbers. Report them.

### 4.3 Timetable

One row a lesson: `teacher, teacher_email, week, day, start, end, kind, subject_code, sec_level, tg, g_level, form_class`. Ask from which date it applies, and close the one before it. A year has odd and even weeks; the table `weeks` says which.

### 4.4 Student movement: the two Microsoft Lists

`Student Directory` (StudentName, Class, FT1Name, FT1Email, FT2Name, FT2Email) and `StudentDailyMovementLog` (MovementType, ReportingCentre, Reason, OtherReason, ArrivalTime, DepartureTime, Instance and the same names again). Here the form teachers are kept once, with the class. `Instance` is not stored: it is counted from the log and **restarts each term**.

### 4.5 Staff brief, for a week or for one day

An HTML file. It is confidential. Keep each line as one row of `brief_items`: which day, for whom, and which levels. If the app cannot tell whom a line is for, show it to everyone; never hide it. A brief for one day has `of_day`, and sits next to the weekly one. The comic is kept as words (`kind` comic, one row a panel) and the app draws it. Never put HTML from the file on a page.

What a person ticks is theirs. Do not count it, compare it or show it to anyone else.

### 4.6 School calendar

From Outlook: .csv, .ics, or an Excel list with a subject and a start date. **Every date in it is for staff only.** The dates that parents see are already in the app, from the school's public site for parents, and are marked `audience` everyone. This app never sends a date to parents. A load or a page may never mark another date as everyone: the server refuses it. Where both lists have the same date it is shown once, with what parents are told in `note` and what staff need to know in `staff_note`.

## 5. Rules that must not change

**Dates.** A day has no school when it is a weekend, a public holiday or a school holiday. A Home Based Learning day has lessons, at home. Outside the terms there are no lessons.

**Where is this person?** Take the first that is true: no school today; absent; seen out at the gate; waiting to leave early; out on an approved event; in a lesson; between lessons.

**Certainty.** The subject combination says what a student takes. It does not say which teacher's group they are in. If `group_members` has the group, the answer is certain. If not, and only one group could fit, it is certain. If two or more could fit, show them all and say so. **Never show a guess as a fact.**

**Free** means free of lessons, relief and approved events, inside the school day. Meetings and duties are not in the data yet, and the page says so.

**Late** counts restart each term. A cancelled record does not count. If no records are loaded, say that; do not show 0.

**Events.** An event takes people out of lessons only when it is approved. For each event, work out the lessons missed, the teachers to tell, and the lessons that need relief. Any teacher plans one in their own name. Their reporting officer or a Head of Department checks it, and a school leader approves it. Nobody checks or approves their own, except the Principal. After approval, a new day, time, place or risk needs approval again. The app sends nothing to parents: the message is copied into Parents Gateway.

**Relief.** HODs, Relief Admins and leaders arrange it. A teacher may enter their own absence. No reason is asked or kept. Suggest a person who is free for the whole lesson, in this order: teaches the same subject; same department; lightest day plus fewest reliefs this term. A person with over 210 minutes that day comes last. The relief teacher is told and has nothing to accept. Everyone sees a relief once that person has been told; before that, only those who arrange it and the teacher who is away.

**Late and early.** The General Office, Movement Admins and leaders record it, once a day for each student. Leaving early needs the name of who approved it. A mistake is cancelled, never deleted. The message to the form teachers gives the reason. A typed reason must not hold medical details, and the page says so.

**Headcount.** Leaders, Master Admins, Emergency Admins, and ICs and 2ICs of the emergency teams start and end it, and say if it is a drill, and of which kind: Fire, External Holding Area, Lockdown or Others. Everyone is here until somebody taps Missing, Absent or Left. Attendance stays in SCMobile, the app teachers already use: they look there, then add it up here. A student who was seen out at the gate is not expected. One who was due to leave but was not seen out is marked as may have left, until the office or an IC says Did Leave or Missing. A student marked absent who came late today is counted as missing. Count Again ends one count and starts the next, and loses nobody. In a lockdown each teacher reports a room, not a class. Any teacher may count any class. If there is no connection, the count stays on the phone and goes later. Afterwards only leaders and those ICs may read the names. Emergency numbers are shown as words. They are never links, because one wrong tap must not call them.

**Table top exercise (TTX).** The same people lead one for the emergency teams. One step at a time, each team writes what it would do. The others see an answer only when all are shown. It ends with one page: answers, times, and what to put right. It never starts a headcount or touches a student record. The school’s own steps are typed into the app by the school. Do not ask for them.

**Undo and Practice.** A person can take back their own last change in Relief or Late and Early, once, within 10 minutes, unless somebody changed it since. A Master Admin can open a practice on any school day. It has a store of its own, only those who join see it, and it never touches a real record.

## 6. Exam Admin

For exam admins first, then IP Heads. Tabs: My Subjects (IP Heads), Plan, Book, To Engage and Rules (exam admin), Share.

**What a booking is.** One row in `assessments`: level, subject, term, kind. Then one row in `assessment_sittings` for each time it is sat, and one in `assessment_papers` for each of G3, G2 and G1: minutes, marks, topics.

**The limits for each student** (each can be changed in Rules):

| Rule | Usual |
| --- | --- |
| Assessments in a day | 2 |
| Assessments in a week | 4 |
| Never, even with an exception | more than 3 in a day or 5 in a week |
| Students over the limit before a slot is refused | more than 5 in that level |
| Weeks | Term 1: 4 to 9. Term 2: 2 to 9. Term 3: 1 to 9. Term 4: none |
| Sec 4 and 5 | No WA3: they sit the preliminary examination |
| Next to a public holiday | No assessment on the school day before or after |

- All levels of a Teaching Group sit a paper together, in a lesson of that subject. If the timetable never puts G3 and G2 in class together, each level gets its own sitting.
- TG A and TG B sit in the same week, and as close together as possible.
- The lesson must be as long as the longest paper.
- Combined Science and Combined Humanities count as one subject each. An oral counts. A performance task does not count.
- Which lessons count as which subject: any Mother Tongue is `MT` and any Higher Mother Tongue is `HMT`. Science (`ST`) and the parts of Combined Science (`SP`, `SB`, `SC`) are `SCI`; pure Chemistry, Physics and Biology are `CHEM`, `PHY` and `BIO`. In Sec 3 to 5, Social Studies with its elective is `HUM`, Combined Humanities. Geography, History and Literature on their own are `GEO`, `HIST` and `LIT`; `HU` is G1 Humanities. Art, Design and Technology, Food and Consumer Education and Music are not booked in Sec 1 and 2. PE and other lessons are never booked.
- An oral with two written papers in a day is allowed, with a flag, when there is no other choice.
- Closed days: Home Based Learning days, days marked `closed`, and a timetable swap day until the exam admin says which day it follows. Days marked `avoid` are open but come last.

**What the person sees.** For each week, the app works out every possible slot, best first: nobody over; then no day marked `avoid`; then TG A and TG B close together; then the fewest students over. It suggests one.

- Nobody goes over: it can be booked.
- 1 to 5 students go over: it can be booked, and the app lists how many students to engage. Only the exam admin sees who they are.
- More than 5: refused. A window says why, what it clashes with, and which slots would work. The IP Head may send a request with a reason. The exam admin allows or declines it.

**Two people at once.** When a booking is saved, the server checks the rules again against the latest bookings, in one transaction. If someone else took the room in between, it is refused with the reason.

**Share.** A card for each level, class and G level, and one for each student with only their own subjects. Print or PDF, a calendar file, a message for parents, and a mail merge file for the exam admin only. Only confirmed bookings go out.

## 7. Pages and moving about

- Six places, always in the same bar: **Home, Daily, People, Calendar, Exams, Forms**. On a laptop the bar is in the header. On a phone it is fixed at the bottom. Settings is at the top right.
- From any page, any place is one tap. No page is a dead end, and no module opens in another tab.
- **Home** has the lesson now and next, Your Brief (Today or This Week) and five tiles: Daily Ops, People, Calendar, Exam Admin, Forms and Links. Each tile says one useful thing, such as "9 of 14 free now in Humanities". Other tiles are switched on in Settings.
- **Daily** has tabs: Relief, Late and Early, Emergency. **People** has tabs: Students, Teachers, Teams, Free Time, Org Chart. **Calendar** has Dates and Events.
- One search box on every page. It takes names in any order, a class, a class and index number (2A1 5), and questions.
- Phones first: nothing runs off the side, tables turn into short blocks, and buttons are at least 40 pixels high.
- Look: navy `#000C53`, yellow `#FFE200`, white; Georgia for headings and Calibri for text, from the device, not from a font service; a space at the top left where the school crest will go later, and "Non Vi Sed Arte" in the footer. Plain words, no jargon, no dashes in the text.

## 8. AI: how much, and where

Choose the smallest model that passes the test for the job. Most of the app needs none.

| Job | AI | What goes in | What never goes in | It passes when |
| --- | --- | --- | --- | --- |
| Finding people, times and free slots; reading X marks and totals; clash rules; who may see what | **None.** Fixed rules | | | The checks give the right answer every time |
| Understanding a typed question | Light | The question, with names, emails and numbers replaced by "person 1" | Any table, any real name | It picks the right lookup. The app then finds the answer by itself, so the AI cannot invent one |
| Suggesting what a new heading means | Light | The heading only | The rows under it | A person confirms before it is used |
| Shortening the weekly brief; drafting a message to parents or a risk assessment | Stronger | The text to shorten, or the facts of the event | Student names; medical or discipline details | A person reads and approves it. Dates, times and places are unchanged |

- **Spaceship: before you build any of these, say which model will be used, where it runs, and whether any data leaves Spaceship.** The guide does not say that an app can call a model of Spaceship's own.
- If data would leave, use only the masked question and the heading. Do not use the brief, which is confidential.
- If no model is available, leave AI out. The app answers the common questions with fixed rules, and must work fully without AI.
- An AI never books, approves, sends, saves or decides who may see something.

## 9. Care with data

- Spaceship takes data up to Restricted / Sensitive Normal. **The Principal confirms the classification of the real lists before they are loaded.**
- **No real list ever goes into the build chat.** Build with made up people. Real lists go in only through the School Data page of the finished app, after the final checks pass.
- Before a Cockpit file is loaded, delete the marks columns. The app drops them, but it is safer that they never arrive.
- Emergency roles are for staff only. Assembly points, lockdown steps and the emergency plan do not go in.
- No outside service may receive staff or student data: no outside fonts, analytics, maps or email service. Check with the Security report under the Testing tab.
- Late and early leaving records: keep who looked at them, as well as who changed them.

## 10. Before real data goes in

1. Every check of every step gives the right answer.
2. Sign in as six people: a teacher, a form teacher, an IP Head, an exam admin, a General Office staff and a leader. Each sees only what the table of roles allows.
3. A teacher opens the address of a page that is not for them, and calls the data request directly. Nothing comes back.
4. Two IP Heads book the last good slot at the same moment. One is accepted and one is told why not.
5. The Security report shows no data going out.
6. The app is published to a few testers only. Then load the staff list, then the Cockpit files, then the timetable.

## 11. Not decided, or not known

- What the sign in returns, and whether every teacher can open a Spaceship app.
- Which students are in which teaching group, until the General Office loads that file (School Data) or each teacher has made their lists (People, My Class Lists). Without it about four in five lessons in Sec 1 to 4 show more than one possible teacher. In a practice it is filled at random. The subject combination list can carry it too, with the group code in place of the X.
- Rooms.
- The limits for low, medium and high risk. The app uses up to 4, up to 9, and above; compare them with the school's own RAMS form.
- What Resource Inventory and MOE Circulars must do.
- How a Teams message is sent. It goes to the person's `@btyss.moe.edu.sg` address, which is `email` in the staff list, never to another address of theirs. It says who, class, time, late or leaving early, and the reason. Whether a published app may call a Power Automate flow is not known yet. Until then, one tap opens the chat with the message written, and a person presses send.
- Whether the app may be used daily. Spaceship says it is for prototypes. Before daily use, write to support@spaceship.gov.sg.

Not built in the working version, so there is no tested example: Resource Inventory.
