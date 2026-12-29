# Prompts for Spaceship, in order

Type one step, read the plan that Spaceship gives back, correct it, let it build, then test with `answers.csv` before the next step. Do not send two steps at once: Spaceship's own guide advises small steps.

**Before you start**

1. Sign up at spaceship.gov.sg with your government email. If you are not yet in the pilot, apply at https://go.gov.sg/spaceship-pilot
2. If CoCher is already an app on Spaceship, do all of this inside that app.
3. Have ready: this folder and `portal/data/cockpit/`. They hold made up people only, so they are safe to attach. If the chat takes no files, paste the text of `HANDOFF.md`, `tables.csv` and `headings.csv`.
4. **Keep every real list out of the chat.** Real lists come in Step 7, through the app's own upload page.

## Step 1. What does the sign in tell us?

This is the start of the real app, so the sign in work is kept.

```
Build the first page of an internal app for Beatty Secondary School, called Admin One-Stop. For now it does one thing: it tests the sign in.

1. A person opens the published app and signs in with their government account. Use the sign in that Spaceship already has for published apps. Do not make passwords.
2. The page shows exactly what the app is told about the signed in person: each field name and its value, such as name, work email, agency and any code.
3. If the app is told nothing about the person, say so on the page in plain words.
4. Store nothing.

Before you build, tell me:
- Can a published app know who is signed in? If yes, which fields does it get, and can the server trust them?
- Is Singpass or sgID used? Can the app receive the person's work email from it?
- Which email address will a school teacher have there: schools.gov.sg, moe.gov.sg, moe.edu.sg or btyss.moe.edu.sg?
```

**Test.** Publish it. Open it as yourself, one teacher and one General Office staff. Write down what each one sees. That answers section 3 of `HANDOFF.md`. If a teacher cannot open it at all, stop and write to support@spaceship.gov.sg.

## Step 2. The Knowledge Base and School Data

Attach `HANDOFF.md`, `tables.csv`, `headings.csv`, `made_up_data.xlsx` and the four files in `portal/data/cockpit/`.

```
Read HANDOFF.md first. It describes the whole app. In this step, build only the shared tables and the School Data page.

1. Make the tables in tables.csv, with those names, columns, types, keys and links. These are the only tables. Every module that we add later must read and write them. No module may keep its own copy of staff, students, timetable or calendar.
2. Match the signed in email to staff.email and staff.login_email, as in section 3. Work out the person's roles on the server for every request. A person who is not in the staff list sees one plain page and gets no data.
3. Build School Data, for the General Office and leaders, as in section 4. It reads .xlsx and .csv. It shows what would change, asks about anything it does not understand, and saves only when I agree.
4. Follow sections 4.1 and 4.2 exactly for the staff deployment list and the School Cockpit lists. Never read NRIC, marks, grades or percentages.
5. Undo the last load. Write each load in the table changes.
6. Use fixed rules for all reading. Do not use AI in this step.

All the files attached hold made up people. While we test, let me switch to any made up person from a yellow strip at the top. The strip must not exist in the published app once real data is loaded.

Show me your plan first. List anything in HANDOFF.md that you cannot do.
```

**Test.** The rows of `answers.csv` marked "after step 2".

## Step 3. Home, People, Calendar

```
Now build the pages in section 7 of HANDOFF.md, except Exams: Home, My Day, People (Students, Teachers, Teams, Free Time, Org Chart), Calendar (Dates and Events), Forms and Links, Settings, and the search box.

1. Follow the rules in section 5 word for word, most of all "Where is this person?" and "Certainty". When the data cannot tell, the page says so.
2. The bar with Home, People, Calendar, Exams and Forms is on every page: in the header on a laptop, fixed at the bottom on a phone. One tap goes anywhere. Nothing opens in a new tab except outside links.
3. Home shows the person's roles in one line under the greeting. Nobody types their role or chooses their name.
4. The late record is sent only to the form teachers of the class, the General Office and leaders. The server checks this.
5. Read the weekly staff brief as in section 4.5, and show each person only the lines for them.

Use the date and time in answers.csv for testing: Tuesday 12 January 2027, 10.05am.
```

**Test.** The rows marked "after step 3", on a laptop and on a phone.

## Step 4. Exam Admin

```
Now build Exam Admin, as in section 6 of HANDOFF.md, inside this app and on the same tables.

1. It has no list of its own. Lessons come from lessons and groups, dates from weeks and events, who takes what from student_subjects, and who may book from staff.
2. Put all the clash rules in one place on the server. The page, the suggestions and the final check use the same rules.
3. When a booking is saved, check it again against the latest bookings in one transaction.
4. A booking then shows in Calendar, in My Day of the teachers whose lessons it uses, on the page of each student who sits it, and on Home. Nothing is copied to make this happen.
5. An IP Head sees only the subjects they lead under My Subjects. A teacher sees Plan and Share only.
6. Every change can be undone for a short time, and is written in changes.
```

**Test.** The rows marked "after step 4". Then let two people book the same slot at the same moment.

## Step 5. Questions in the search box, and AI

```
Let the search box take questions, as in section 8 of HANDOFF.md.

1. First, with fixed rules and no AI: who is free, where someone is, who teaches a class, form teachers, what is due, what is on, when something is, who is in charge of a team, who I report to, my roles.
2. Then tell me, before you build it: is there an AI model that this app may call? Which one, where does it run, and does any data leave Spaceship?
3. If there is one, use the lightest model that passes, only to turn a question that the rules do not understand into one of the lookups you built. Replace names, emails and numbers before the question goes out. The app then finds the answer itself, with the same access rules.
4. If there is none, or if data would leave, stop after point 1. The app must work fully without AI.
```

**Test.** Ask ten questions in your own words. Ask one that the person may not see the answer to, such as the late record of another class.

## Step 6. The checks before real data

```
Go through section 10 of HANDOFF.md, points 1 to 5, and show me the result of each. For each data request in the app, list who may call it and how the server checks that. Then remove the yellow strip and the made up people, and keep the school dates, subjects, weeks and links.
```

Then open the Testing tab and generate the Security report. There should be no outside service in it.

## Step 7. The real lists

You do this by yourself, in the published app, not in the chat. Publish to a few testers first.

1. The staff list, then check: is there one tree with the Principal at the top, and does each tester see the right roles?
2. The School Cockpit lists, one for each level, with the marks columns deleted first.
3. The timetable.
4. Ask three teachers to compare their own day with their printed timetable.

## Step 8. The next modules, one at a time

Each uses the same tables, so each is small. The order that gives the most use soonest:

1. **Teacher Relief**: `staff_absences` and `relief`. Free teachers are already known.
2. **Student Movement**: `movements`. This replaces the two Microsoft Lists.
3. **Events**: adding and changing an event, tasks, message templates, risk assessment.
4. **Emergency Ops**: last, because the headcount needs the timetable, the movement log and the absentees. The teams are already in `roles`.
