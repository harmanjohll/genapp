# How This Works

Admin One-Stop, Beatty Secondary School. Written 29 December 2026. Short words. No technical knowledge needed.

## TLDR

- **Before:** many files. Same name typed many times. Change one file, the others go wrong.
- **Now:** one app. One set of lists. Every page reads the same lists.
- **You sign in.** App knows you. App shows your day.
- **Status:** test version works, with made up people. Spaceship is making its own copy. Real lists go in last.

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
| What must I do today? | Home shows your lessons and a short list |
| Where is this student? | People shows the lesson now, or says "not certain" |
| Who is free now? | People shows the names |
| Who is in which team? Who reports to whom? | Teams and Org Chart |
| When can we hold this test? | Exam Admin suggests a slot, and stops a bad one |
| Who goes for this event? Who needs relief? | Calendar shows it |

## What we did, in order

1. Built Exam Admin on its own. It books tests and stops overload.
2. Built one bigger app for daily administration.
3. Put Exam Admin inside it. Same lists for both.
4. Added the staff list with jobs, teams, CCA, emergency roles and reporting officers.
5. Put it on the web, with made up people, to try.
6. Started the move to Spaceship, which is the government's own app builder. The sign in works there.

## Problems, and how we fixed them

| Problem | Fix |
| --- | --- |
| Same facts in many files | One set of lists. Each fact is kept once |
| Timetable came as a PDF. The app could not use it. Each new version needed work by hand | App now reads the PDF itself. Drop it in. Done |
| Updating the lists took too many steps | Three files, just as they come: staff deployment, timetable, subject combination. Drop in the one that changed |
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
| Something failed and nobody could see why | The page now says why, next to the button |
| Instructions were too long, with too many files | One small step at a time |

## Who sees what

- **All staff:** timetable, teams, calendar.
- **Form teachers:** late records of their own class only.
- **Heads of department:** book tests for their own subjects.
- **Exam admins:** book any test, and decide special cases.
- **General Office:** loads the lists, and sees late records.
- **School leaders:** all of the above.
- **Sign in addresses:** leaders and General Office only. Others see the school address.

The test version shows this on the screen only. On Spaceship, the server checks it as well. That part is built, and we are testing it with made up people. **No real lists go in before we have checked it**.

## What it does not do

- No marks. No NRIC.
- Does not replace School Cockpit or Parents Gateway.
- AI does not book, approve or decide. At most, it helps to understand a question.

## Not done yet

- Our check of Spaceship's copy: shared lists, and the lock on who sees what.
- Real student lists. The General Office loads them, in the finished app only.
- To decide: does Admin One-Stop stay on its own, or go inside CoCher? Spaceship apps cannot share lists. One app means one set of lists.
- Later: Teacher Relief, Student Movement, Emergency Ops, Resource Inventory, MOE Circulars.

## Three rules to remember

1. One fact, one place.
2. If the app is not sure, it says so.
3. Real names go in last.
