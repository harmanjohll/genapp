# How This Works

Admin One-Stop, Beatty Secondary School. Written 29 December 2026. Short words. No technical knowledge needed.

## TLDR

- **Before:** many files. Same name typed many times. Change one file, the others go wrong.
- **Now:** one app. One set of lists. Every page reads the same lists.
- **You sign in.** App knows you. App shows your day.
- **Status:** works on Spaceship's test page, with our real staff and timetable. Not published yet.

Think of one kitchen, many dishes. One fridge (the lists). Many dishes (the pages). No page keeps its own food.

## How it works

1. School gives the lists: staff, timetable, student subjects, calendar.
2. App reads them, and shows what will change. A person says yes. Then the app saves.
3. You sign in with your school email.
4. App finds your email in the staff list. Now it knows your job, your class and your lessons.
5. You open a page. You see only what you are allowed to see.

## What you can do

| You ask | App answers |
| --- | --- |
| What must I do today? | Overview shows your lessons and a short list. Tap Play. A few moving pictures show what to remember. It runs by itself. Pause any time |
| What is on this month? | Calendar shows every date for staff. It marks the ones parents see too |
| Where is this student? | People shows the lesson now, or says "not certain" |
| Who is in my class? | People, My Class Lists. The office loads the lists. Check yours once. Everyone then uses it, and CoCher can read yours |
| Who is free now? | People shows the names |
| Who is in which team? Who reports to whom? | Teams and Org Chart |
| When can we hold this test? | Exam Admin suggests a slot, and stops a bad one |
| How do I plan a learning journey? | Calendar, Events, Plan an Event. The app makes the list of tasks and says what is next |
| Who goes for this event? Who needs relief? | The event's page shows it |

## What we did, in order

1. Built Exam Admin on its own. It books tests and stops overload.
2. Built one bigger app for daily administration.
3. Put Exam Admin inside it. Same lists for both.
4. Added the staff list with jobs, teams, CCA, emergency roles and reporting officers.
5. Put it on the web, with made up people, to try.
6. Moved it to Spaceship, which is the government's own app builder. The sign in works there.
7. Loaded the real staff list and timetable there.
8. Added pages to add, change or remove one person, and a page to give admin roles.
9. Added the full calendar for staff, and a brief you can play.

## Problems, and how we fixed them

| Problem | Fix |
| --- | --- |
| Same facts in many files | One set of lists. Each fact is kept once |
| Timetable came as a PDF. The app could not use it. Each new version needed work by hand | App now reads the PDF itself. Drop it in. Done |
| Updating the lists took too many steps | Four files, just as they come: staff deployment, subject combination, timetable, teaching groups. Drop in the one that changed |
| Timetable says MS CLOVER TAN. Staff list says Ms Tan Hui Min, Clover | App matches the words. If it is not sure, it asks once |
| Staff list says "HOD/Math", not a name | App works out who holds the post. A person can check |
| Student list says the subject, not which teacher's group | App does not guess. It shows the possible teachers and says "not certain" |
| School Cockpit files have marks in them | App does not read the marks. We also take them out before loading |
| A heading in a file is new or different | App asks what it means. Saves nothing until someone answers |
| Too many tests on one day | More than 2 in a day or 4 in a week is too many for a student. If too many students go over, the app stops the booking and shows better slots |
| Too many buttons on the first page | Four tiles. The rest can be switched on in Settings |
| Hard to move between pages | One bar on every page. Any place is one tap away |
| App said "0 late today" when it had no records | App now says that there are no records yet |
| Names on the test site are not our staff | On purpose. The test site is public, so real names stay out |
| Could the app know who I am? | Yes. Spaceship sends a code to your .gov.sg email. You type it in. No password. We tested it |
| btyss.moe.edu.sg email is not accepted on Spaceship | Use schools.gov.sg. A few staff still need theirs added |
| Cannot send files to Spaceship's chat | Spaceship can read web links. So we gave it the link to the test version |
| On Spaceship, the page opened but the lists did not | Spaceship took our own page for another website. It now knows its own page |
| On Spaceship, the Excel file was read but not saved | The door was too small for the parcel. We now squeeze it and send it in small pieces |
| One new teacher meant a whole new file | Add, change or remove one person on their own page |
| A person left, but an old file still has them | App asks. It does not bring them back by itself |
| Calendar had only the dates for parents. Staff meetings and other staff dates were missing | App now reads the full school calendar. Staff see all of it. Parents see only what is on their own site |
| Could a staff date reach parents by mistake? | No. This app sends nothing to the parents' site. A test checks both lists each time |
| Timetable swap days showed the wrong lessons | The date says which day it follows. The app shows those lessons |
| The screen jumped at every tap in the brief | The brief now has one fixed size. Only the card inside changes |
| A brief is easy to skip | Play it. It runs by itself, and waits at a question. Each thing done fills a cell of the honeycomb. The comic comes last. Nobody keeps a score |
| A student left early, but nobody is sure | The headcount asks: Did Leave, or Missing? The answer is kept in the log |
| In a lockdown, classes are not together | Each teacher reports the room, not the class |
| Teams cannot practise an emergency at a table | TTX: one step at a time, each team writes, then all see. One page at the end |
| Event papers were in many places | One page for each event: student list, risks, message to parents, approval |
| A teacher could approve their own event | No more. A school leader approves. The app checks |
| The brief can be seen only when the week comes | Fast Forward, in Settings. It plays any week now. Nothing is saved |
| Who may load lists? Who runs exams? | The Principal decides, on one page: Admin Roles |
| Spaceship's AI can see the lists on its test page | We tell it not to open them. Marks and NRIC never go in |
| Something failed and nobody could see why | The page now says why, next to the button |
| Instructions were too long, with too many files | One small step at a time |

## Who sees what

- **All staff:** timetable, teams, calendar.
- **Form teachers:** late records of their own class only.
- **Heads of department:** book tests for their own subjects.
- **Exam Admins:** book any test, and decide special cases.
- **HODs and Relief Admins:** see who is away, and arrange relief. Others see a relief once the relief teacher is told.
- **Who is planning an event:** only they, their team, the checker and the leaders see its risks, costs and messages. All staff see who goes and when.
- **Movement Admins:** record who comes late or leaves early.
- **In a headcount:** all staff see who is missing. Afterwards, only leaders, Emergency Admins and the emergency ICs.
- **Emergency Admins:** start and end a headcount, and lead a table top exercise.
- **In a table top exercise:** only the emergency teams. They see the other answers when the leader shows them.
- **Data Admins:** load the lists. Add, change and remove people. They do not see late records.
- **General Office:** the same as Data Admins, and sees late records.
- **School leaders:** all of the above.
- **Master Admins:** all of the above, and choose who holds these roles. The Principal always is one.
- **Sign in addresses:** only those who keep the lists. Others see the school address.

The GitHub version shows this on the screen only. On Spaceship, the server checks it as well.

## What it does not do

- No marks. No NRIC.
- Does not replace School Cockpit or Parents Gateway.
- AI does not book, approve or decide. At most, it helps to understand a question.

## Not done yet

- CoCher opens this app and reads a teacher's own class lists. Next: CoCher's own Now, Week and Term pages read from here too. Built and tested, not live yet.
- Decided on 31 December 2026: all of this moves inside CoCher, with one sign in. The separate app stays until the new one is checked.
- Attendance stays in SCMobile. This app only adds it up in an emergency.
- Who sits in which teaching group is not loaded yet. In Practice the app fills it at random, for testing only. The real list replaces it by itself.
- Try it first: Settings, Practice. Nothing in it is real. Reset empties it.
- See the app as a teacher: open the teacher’s page, tap See the App as. Only the owner of the app can. Nothing is saved, except in Practice. The record says who looked.
- Wrong tap: Undo, within 10 minutes.
- Teams messages: the app writes, a person presses send. Sending by itself needs answers from Spaceship and MOE.
- Later: Resource Inventory, MOE Circulars.

## Three rules to remember

1. One fact, one place.
2. If the app is not sure, it says so.
3. Real names stay inside Spaceship. Never in the public test page, never in a chat.
