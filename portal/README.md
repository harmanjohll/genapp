# Admin One-Stop

The new version of CoCher's Admin One-Stop: the school's admin modules on one shared set of facts. It is built and tested here with made up data. **The real one is one app on Spaceship, and CoCher only links to it.** The folder is still called `portal/`, its first working title.

Open: [`index.html`](index.html). What Spaceship should do next is always in [`spaceship/NEXT.md`](spaceship/NEXT.md).

## The one rule about structure
**One app, one Knowledge Base, many modules.** A module is a set of pages on the shared tables. It never keeps its own copy of staff, students, timetable or calendar, and it never opens another folder or app. What one module writes, the others show: an assessment booked in Exam Admin appears in Calendar, My Day, and the pages of the class and the student. Only what is truly public, or belongs to someone else, is a link.

## What sits inside, and what looks out
**Inside** means it uses staff or student data. On Spaceship it lives in this one app, behind sign in. **Looking out** means it is public or belongs to someone else. This app only links to it.

| Inside | Looking out |
| --- | --- |
| Overview, My Day, People (students, teachers, teams, free time, Org Chart), Calendar and events, Exam Admin, Daily Ops (relief, late and early, emergency) | **Beatty for Parents** and **Paths**: for parents and students, on GitHub |
| Still to build: Resource Inventory | AOR Form and Bus Booking, on FormSG; Framework Builder on GitHub; MOE Circulars |

- An outside tile is a full https address in `links.csv`, marked with an arrow. It opens in a new tab. The app adds nothing to the address, so no name or code goes out. `tools/walk.cjs` checks this.
- Public facts come **in** from GitHub: the school dates start in `parents/content/2027.json`. Nothing goes from inside to a public app by itself. A person decides and copies it.
- `events.audience` says whether a date may be public. `staff` dates never go to Beatty for Parents.

## Moving about
- **Six places, one bar, on every page:** Overview, Daily, People, Calendar, Exams, Forms (`PARTS` in `app.js`). In the header on a laptop, fixed at the bottom on a phone. Any page to any place is one tap. Inside another app the bar sits above the page.
- Pages of one place are tabs. A page about one person, class or event has a link up to its place.
- **Overview has the main tiles**: Daily Ops, People, Calendar, Exam Admin, Forms and Links. Each says one useful thing, such as who is free now. Shortcuts to single pages and outside links are add ons in Settings.
- Inside tiles are in `TILES` in `app.js`. Outside tiles are rows in `links.csv`: add a row and there is a new one.
- Only a person's changes are kept, on their device. To keep them with the account, pass `prefs: { get, set }` to `mount`.
- Modules that are not built are listed in Settings and never shown as tiles.
- On a phone, each row of a table becomes a short block. Use `grid()` in `app.js` for any new table.

## Exam Admin, inside
- `exam/rules.js` is the same file as `exadmin/engine.js`; `check.mjs` fails if they differ. `exam/kb.js` gives it the shared tables; `exam/exam.js` is its pages. The app in `exadmin/` still works by itself and was not changed.
- It has no lists of its own. Lessons come from `lessons` and `groups`, dates from `weeks` and `events`, who takes what from `student_subjects`, and who may book from `staff`.
- **An IP Head** leads a subject when the teachers under them teach most of its lessons. **An exam admin** has the duty `exam`. Leaders can do the same. Other teachers see Plan and Share.
- Bookings are in `assessments`, `assessment_sittings` and `assessment_papers`. Rules that differ from the usual are in `settings`.
- The shared timetable holds every lesson that the first app's own file had, and more: two Mother Tongue slots for each TG, and the G1 Humanities lessons of 3A, 3B and 4B.
- On GitHub a booking is kept on one device, so this is for trying out. Shared booking needs Spaceship, where the server must check the rules again before it saves.

## Events
Learning journeys, competitions, camps and workshops, in Calendar. Rules in `live/plan.js`, pages in `live/events.js`, usual hazards in `live/hazards.js`.

- **Any teacher plans one**, in their own name. The app makes the list of tasks: student list, risk assessment, venue, bus, AOR, notice to parents, notice to teachers, report. Each has a suggested due date, which can be changed.
- **Approval.** The person in charge sends it. Their reporting officer or a Head of Department checks it. A school leader approves it, and may do so before the check. Nobody checks or approves their own, except the Principal. Whoever must act sees it on Home. Nothing else counts as approved.
- **After approval**, a new day, time or place, or a changed risk, needs approval again, unless a leader made the change.
- **Only an approved event takes people out of lessons.** Then Relief, My Day, search and the headcount know. At an event in school, students are counted with their class; at one outside, they are marked as out.
- **Risk** is how bad times how likely. The limits for low, medium and high are `RISK` in `engine.js`, in one place. They follow CoCher and must be compared with the school's own RAMS form.
- **The app sends nothing.** The message to parents is copied into Parents Gateway. Messages to teachers open in Teams or email, and hold no student's name. The bus and the AOR stay on their official forms.
- No phone number and no medical detail goes in. The page with the student list says so.
- The six `activity` tables are kept in the day's store. An event that came with a load of lists moves there, whole, on its first change. After that a new load does not touch it.
- An open page reads the events again only when one has changed.

## Daily Ops
Teacher Relief, Late and Early, and Emergency. All three are in `live/`.

- **The page sends what a person did, never rows.** `do: 'live', act: 'relief.set', with: {...}`. `live/rules.js` decides if the person may, and what is written. On shared data only the server runs it. On a device the page runs it, so the two cannot differ.
- **What happens during the day has a store of its own** (`day` in `makeDesk`). A busy morning then never rewrites the loaded lists or their undo copy. Without a second store everything works, with more waiting, and without Undo and Practice. `LIVE` in `live/rules.js` names the tables.
- Each open page asks once a minute if something changed, and every 15 seconds during a headcount.
- **Relief.** Arranged by HODs, Relief Admins and leaders. A teacher, or one of them, enters the absence; no reason is kept. The order: same subject, same department, then the lightest day with the fewest reliefs this term. Anyone over 210 minutes comes last. The relief teacher is told; there is nothing to accept. Everyone sees a relief once that person is told.
- **Late and Early.** Recorded by the General Office, Movement Admins and leaders. Leaving early needs the name of who approved it, and "Seen Out" at the gate. The form teachers of the class are told in one Teams message, with the reason.
- **Emergency.** Started by leaders, Master Admins, Emergency Admins (an admin role), and the ICs and 2ICs of the emergency teams. It has a kind: Fire, External Holding Area, Lockdown or Others. Any teacher can count any class. Everyone is here until somebody taps Missing, Absent or Left. Staff tap I Am Safe. With no connection a count waits on the phone and goes by itself later. Class lists can be printed first. After it ends, the names are only for leaders and those ICs.
- **Teams.** `teams()` in `live/words.js` makes a link that opens a chat with the message written, to `staff.email`, the school address. A person presses send. Nothing leaves the app by itself.
- **Attendance stays in SCMobile.** Teachers look there for who is absent, then tap it here, so that the whole school adds up in one place. A student marked absent who has a late arrival today is counted as missing, and the teacher is told.
- **Who left early.** Seen out at the gate: not expected. Due to leave, but not seen out: marked as "may have left" from the start. A teacher can mark others. The office, a Movement Admin or an IC then says Did Leave or Missing, and that is in the log. Whoever left without a record is listed in Late and Early until the office writes one.
- **Count Again** ends this count and starts the next, such as on arrival somewhere else. Who is missing, absent or gone is carried over.
- **Lockdown.** Classes are not counted, rooms are. Each teacher says where they are and who is with them. A student in any room is safe, whatever was said before.
- **Table top exercise, TTX** (`live/ttx.js`, rules in `live/exercise.js`). The same people lead it, for the emergency teams. One step at a time: each team writes what it would do, then all the answers are shown, with what to check against. It ends with one page: answers, times, and what to put right. It starts no headcount, touches no student record, and does not run inside a practice. The four cases in `live/scenarios.js` are made up. The school writes its own steps in the app on Spaceship, never here.
- Nobody loads daily absences yet, so absent students are tapped during the count. Visitors are not in the app. No assembly point, lockdown step or real assignment belongs on GitHub.
- **Undo.** After a change in Relief or Late and Early, the person who made it can take it back once, within 10 minutes, unless somebody changed it since. The server keeps the step (`undo` in the day's store). A headcount is ended, not undone. For a load of lists, see Go Back in School Data.
- **Practice** (`live/practice.js`). A Master Admin opens it on any school day, even before the term. It has a store of its own (`practice` in `makeDesk`), so it cannot touch a real record. Only people who join see it, one browser tab at a time. Reset empties it and End closes it. Lists, roles and exam bookings stay real. Teams messages begin with “Practice only”. Teaching groups that have no list yet are filled at random there (`testlists.js`), by class, subject and level, so that every page can be tried. A real list always wins, and as soon as one is loaded it takes the place of the test list. Test lists are made when they are read and are never saved: the desk turns them away. Whoever opened the practice also gets them in CoCher, with names that begin with TEST.
- **See the app as another member of staff.** For the owner of the app, on the shared server only. A button on a person’s page starts it (`do: 'look'`), and every request then carries `see`. The desk (`eyes` in `server/desk.js`) works everything out for that person, and gives only rows that both of them may read. It refuses every change, except in a practice. The start is written in `changes`. It lasts for one browser tab, and CoCher’s pages in that tab follow it: the day and the classes carry the word TEST, and nothing is kept on the device. It never shows that teacher’s own work in CoCher, such as lessons or reflections.
- **995 and 999 are words, never links.** One wrong tap must not call them. `check.mjs` fails if any page has a `tel:` link.

## Roles and teams
- **The app knows a person's role from the sign in.** `db.roleOf` works it out: post, form class, IP Head, office or leader, and any admin role. Nobody types it. It shows on Overview, My Day, Settings and the person's page.
- `roles` holds what people do besides teaching: committee, CCA, emergency team, school event, exchange programme, year head of a level or TG. People, Teams shows them. Search answers "who is in charge of the choir", "what is my emergency role" and "who do I report to".
- The real emergency roles never go into this repository. The teams here are made up.

## Where it is going
- **What to plug in.** `source`: `read(table)`, and for loading lists `state`, `start`, `save({ tables, ops, fresh, what })`, `undo`, `clear`. `ops` holds only the changed rows, for a server. `write({ tables, ops })` saves a booking and `person({ tables, ops, was })` a change to one person. Set `shared: true` on Spaceship: the server then decides who may load and change. `ai`: `{ name, ready(), ask(instructions, question) }`, and `key: { get, set }` only where each teacher brings their own.
- **One app: Admin One-Stop moves inside CoCher** (decided by Harman, 31 December 2026). One sign in, one address, one Publish, one set of lists. Every page and every role comes along. The separate app on Spaceship stays as it is until the new one is published and checked, then it is retired. Changes to CoCher go through its own Spaceship chat. The pedagogies repository is not changed.
- **How it is joined.** `js/utils/admin_one_stop_address.js` in CoCher decides: an empty address means that Admin One-Stop runs inside CoCher, at `#/admin`, on CoCher's own server and sign in, and `within.js` places it there. An address means two apps, as it was before the move. The code is the same. Never run both with real lists: that would be two sets.
- **The move, in order.** `spaceship/cocher/COCHER.md` is the step for CoCher's Spaceship chat. Version 5 (31 December 2026) ran `tools/move.mjs`, which brings every file and makes every change, or writes nothing. Spaceship did it that day. Version 6 ran the last tests. Version 7 retires CoCher's old relief page and org chart, whose addresses lead to Admin (`moved.html`). It was published that day. Version 8 is the first update, by `tools/update.mjs`. Version 9 gives Admin CoCher’s colours and the name Overview. `files.json` lists our own files for CoCher and where they go. `adminone.json` lists every file that goes (`node portal/tools/oneapp.mjs` makes it again after any change), `changes.json` every change to a CoCher file, `server/` the store and the route as Spaceship wrote them for Admin One-Stop (30 December 2026), to be used again as they are, `vendor.json` the libraries that CoCher keeps as its own copies, so that no other website supplies code to pages that show school records.
- **What CoCher takes in is made safe first.** In one app, code that slips in through a link, a live quiz, a shared lesson or the AI could read school records as the teacher who is signed in. The changes marked "safety:" in `changes.json` close the ways that a review found on 31 December 2026, and `defuse()` cleans what is already saved. They must be in before any list is loaded. Not covered: the inside of each built in simulation, Safari and Firefox.
- **What stands between one app and more schools.** No table says which school a row belongs to, so today it can hold one school only. Before a second school: that label in every table, enforced in `server/desk.js`; MOE's agreement on who holds whose data; and Beatty's own rules (class names, G levels, periods) taken out into settings. Parked by Harman until later.
- **My Class Lists** (`#/lists`). The timetable names a teaching group and its teacher, but not its students. The General Office loads one file that does (`grouplists.js`). Then the teacher looks through each list once and says that it is right. Without the file, the app shows who could be in the group, and the teacher ticks or pastes the names. A load never calls a list checked, and never replaces one that its teacher has checked unless a person says so. A check is kept in `group_checks`, the students in `group_members`, and every page uses them at once. A list nobody has checked gives way to a checked one; nobody can sit in two places at the same time.
- **What CoCher may read.** Only what the signed in teacher may already see here, and nothing is written from CoCher except a teacher's own check of their own class list, and that only when both are one app. The desk decides (`do: 'teacher'`): the teacher's day and weeks, with relief once it is told; what matters today; their class lists; the subjects and teachers of a student they teach; the names and free times of colleagues. In two apps these are `GET /api/classes` and `GET /api/cocher?what=` in `server/cocher.js`: they answer one address only, and do not exist until `COCHER_ORIGIN` is set. No shared password, no database link. In a practice, CoCher keeps nothing on the device.
- The app can still be placed inside another page, as below. That is kept working, because the tests use it.
- `app.js` is one block. `mount(box, { source, tables, user, base: '#/admin', routed: true, home })` places it inside another page and returns a function that takes it away. Every style sits under `.aos`. `tools/walk.cjs` tests it inside another app each time. It was also tried in a copy of CoCher 3, on a laptop and a phone size.
- Its colours and fonts are the `--a-` values at the top of `app.css`. Each colour has a role: link, line, chosen, mark. On its own page these are the school's navy and yellow. Inside CoCher (`.aos-look.within`) every one is CoCher's own, in whichever look and theme the person chose, light or dark (Harman, 31 December 2026). In a new style use a role, never `--a-navy` for a line or a button. Red has two: `--a-stop` behind white words, `--a-bad` for red words and lines. The first page is called Overview: Home would mean CoCher's. `tools/one.cjs` (part `look`) finds any navy left and any words too faint to read.
- Inside another app, register four routes: `/admin`, `/admin/:page`, `/admin/:page/:id` and `/admin/:page/:id/:on`. The user is the signed in email.
- **Beatty first.** The rules read Beatty's class names (1A3) and G levels. CoCher also serves other schools: they keep today's Admin page.

| | On GitHub, for trying | On Spaceship |
| --- | --- | --- |
| Data | Made up, or files kept on one device | One set of shared tables |
| Works fully | Find a Teacher, Common Free Time, Org Chart, search, forms | All modules |
| Cannot work | Anything many people write to at once: Student Movement, relief, event approval, Emergency Ops. Show these with made up data only | |
| Who may read what | A rule on the page only. No real protection | The server must hold it back |

Only the `source` and the `ai` change between the two (`start.js` and `start.shared.js`).

### What Spaceship's own guide says (read on 29 December 2026)
- Data up to Restricted / Sensitive Normal is allowed, but none of it may go to outside services: https://spaceship.guides.gov.sg/introduction/what-data-can-spaceship-handle
- Only public officers with a .gov.sg email can open a published app. The staff list has btyss.moe.edu.sg addresses, so check that every teacher can sign in. Parents and students cannot, so Beatty for Parents and Paths stay public and are linked.
- All prototype data is stored in Singapore, on the government cloud run by OGP. The guide does not say who can read an app's database, how long backups are kept, or whether the Preview and the published app have separate ones. Ask.
- It gives no direct access to the environment variables of a published app, so ask Spaceship how the two server settings below reach it.
- It is for prototypes. For a production app, talk to the team first. Code can be exported. **Bringing existing code in is not described**: https://spaceship.guides.gov.sg/frequently-asked-questions/faqs
- Each app is sealed off from the others, so everything that shares data must be one app: https://spaceship.guides.gov.sg/introduction/is-spaceship-secure
- An app may call an AI model as an outside service, and its starter has one, `LLMClient`; see below. Gemini on a teacher's own key is an outside service, so no Restricted data may be sent to it. See Quick Ask for how that is kept.

### What we found by building there (December 2026)
- It has an AI model for apps after all: `LLMClient` in its starter, with GPT and Claude models and no key to set. Where it runs is not known. Its guide does not say how a published app keeps a secret, or which outside addresses it may call: ask support.
- Its chat takes no files, but it can read public links. It copies tested files well, so give it files and not descriptions.
- Sign in is an email address ending in .gov.sg and a one time code. The app is told the email address and nothing else.
- The Preview runs under a longer address, behind another server. Addresses that start at the root of the site fail there, and so may a check that compares the page's address with the server's own name.
- The published app also stands behind another server. It may take out `Sec-Fetch-Site` and change `Host`, so a check that the request came from the app's own page must know the published address (30 December 2026).
- The Preview refuses a request of about 100 KB (answer 413) before it reaches the app, so the server never sees it. A load travels zipped and in pieces of 60 KB, and in smaller ones if those are refused. The store keeps the pieces until the last one is in.
- The database is DynamoDB: 400 KB in one record, 4 MB in one save. The store keeps each table as compressed text, in parts when it is long.
- **Its AI builder can read the Preview's database** (it said so itself, 29 December 2026). Every step in `NEXT.md` tells it not to open the lists. Spaceship's guide clears the Preview and the published app up to Restricted / Sensitive Normal, so Harman decided that students' names, classes and subjects may go into the Preview too (30 December 2026). Marks and NRIC numbers go nowhere. The published app has its own database, which the AI builder says it cannot reach.
- **On Spaceship, sending a version to the main copy also publishes it**, as far as the CoCher chat can tell (31 December 2026). So a step ends with a saved version that is not sent. Harman gives the word to send it.
- **Publish kept the lists.** Step 12 was published on 31 December 2026, and the lists loaded before were still there (Harman checked). Spaceship itself gives no promise, so keep the files that the lists were loaded from.
- Its starter kit writes the address of everyone who asks for a sign in code to the log. That line should go before publishing.
- **A published app cannot be given settings by us**, says Spaceship's guide (30 December 2026). So `DESK_OWNERS`, who may load the first list, falls back to a file that only the server reads. `DESK_TEST` is off when it is empty.
- A load sends only the rows the app needs. The file itself, with its columns of marks, stays on the person's computer.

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
| `HowThisWorks.md` | For anyone: what this is, what went wrong and how it was fixed, in short words |
| `server/desk.js` | The lock for a place with a sign in, such as Spaceship: who may read and who may change what. It runs on the server, on the same rules as the pages |
| `server/cocher.js` | The two addresses that CoCher may read when it is a separate app |
| `server/reach.js` | Connection Check, for Master Admins: can this server reach Microsoft? It sends nothing. Shown only where `reach` is given to `makeDesk` |
| `server/memory.js` | What a store must do, and one in memory for tests |
| `shared.js`, `start.shared.js` | The page's side of it: use `start.shared.js` in place of `start.js` where people sign in |
| `testlists.js` | Random class lists for a practice, until the real ones are loaded |
| `roster.js`, `mylists.js` | My Class Lists: the rules, which the server uses too, and the page |
| `people.js`, `edit.js` | One person at a time: the rules, which the server uses too, and the pages. Admin roles are here as well |
| `spaceship/` | The handoff. `cocher_card.svg` is the picture for the link in CoCher. `cocher/` holds what CoCher needs: `COCHER.md` says what Spaceship should do in CoCher's own chat, `changes.json` holds every change to a CoCher file, and the `.js` files are the new ones. `tools/cocher.cjs` makes those changes on a copy of Co-Cher 3 and tests both apps together. `NEXT.md` is what Spaceship should do now, always at the same link. `index.html` is one page with every step: text to copy and checks to make (Spaceship's chat takes no files). `HANDOFF.md` holds the rules it is made from. `made_up_data.xlsx` is the one test file, for the app that Spaceship builds |
| `live/` | Daily Ops and Events: `rules.js` and `plan.js` (used by the server too), the pages, and the words they share |
| `exam/` | Exam Admin: its rules, its link to the shared tables, its pages |
| `app.js`, `app.css` | The pages, as one block that can be placed inside another app. No build step |
| `index.html`, `start.js` | A page of its own, for testing |
| `engine.js` | The rules: what day it is, who is where, who may read what, search. No screens in it. The pages and the checker use the same rules, and Spaceship should too |
| `config.js` | The only file to change when the app moves: where the data comes from, and whether the yellow test strip shows |
| `combi.js` | Reads School Cockpit's subject combination list |
| `grouplists.js` | Reads the school's file of who sits in which teaching group, and matches each group to the timetable |
| `brief.js` | Reads the staff brief, for a week or for one day, and works out one person's day and week. The quick checks are made here |
| `ahead.js` | Fast Forward: a later day for one person, and the made up brief for a week that has none |
| `play.js` | Plays the brief as a short film: the cards, the bee on its trail, the honeycomb and the comic. `pace()` says how long a card stays; `film()` moves it |
| `matters.js`, `scenes.js` | What is worth remembering today or this week, in order of weight, and the moving picture for each kind |
| `feed.js` | What CoCher's own pages show of a teacher's day, weeks, students and colleagues |
| `within.js` | Places the whole app inside CoCher |
| `calendar.js` | Reads the school calendar, puts it together with the dates parents see, and holds the rules for one date |
| `ask.js` | Quick Ask: understands a question, looks up the answer, and Gemini's part |
| `upload.js`, `load.js`, `sheet.js`, `store.js` | School Data: the page, what a file would change, reading .xlsx and .csv, and keeping it on the device |
| `pdf.js`, `grid.js` | Read the teachers' timetable PDF: the words and lines on each page, then the lessons in the grid |
| `rules.js` | What a date, a time or a level must look like. Used by the loader and the checker |
| `data/structure.json` | Every table and column: its type, what it links to, who sees it, and the headings it accepts from today's files |
| `data/sample/` | Made up data in that structure. The lesson times are real; the people are not |
| `data/cockpit/` | Made up files in the real layouts: Sec 1 and Sec 4 from School Cockpit, the staff deployment list, a weekly brief and a brief for one day |
| `tools/timetable.py` | Made the made up lessons from the first timetable PDF. The app now reads the PDF itself |
| `tools/ttpdf.mjs` | Makes a timetable PDF from the made up lessons, to test the reader. Never use a real one |
| `tools/sample.py` | Makes the made up data again from a new timetable. `--cockpit`, `--events`, `--exam`, `--roles` and `--brief` and `--dates` remake only those parts. `--book` puts all of it in one workbook |
| `tools/desk.mjs` | Tests the lock: every rule, as a person who may and as one who may not. `check.mjs` runs it too |
| `tools/shared.cjs` | Uses the app in a browser with a sign in, one server and two devices |
| `tools/practice.cjs` | Uses the app as the school first meets it: real sign ins, before the term. Gives roles, opens a practice, records a student as late |
| `tools/emergency.cjs` | Uses the app in a drill, a second count, a lockdown and a table top exercise, with many devices |
| `tools/events.cjs` | Plans an event on a phone, then checks and approves it as other people. Looks at Relief and at another teacher's page |
| `tools/brief.cjs` | Plays the Weekly Brief before its week is here, with a made up AI |
| `tools/one.cjs` | Puts this app inside a copy of CoCher 3 and uses both with one sign in: the day, relief, class lists, a headcount, a practice |
| `tools/safe.cjs` | Attacks a copy of CoCher 3, before and after our changes: a link, a live quiz, a colleague's file, a saved lesson, the AI's answers. After them, none may run code beside the school's records |
| `tools/move.mjs` | The move itself, run in CoCher's Spaceship chat. Checks every file, makes every change, or writes nothing. Without `--write` it only looks |
| `tools/update.mjs` | Every later update, in the same chat. Compares three things: the new files, the old ones, and what is there. A file that was changed on Spaceship stops it, and then nothing is written |
| `tools/date.mjs` | Lets a test server believe that it is another day, so that a week in term can be tried in the holidays |
| `tools/fit.mjs` | Run in CoCher's Spaceship chat: says which files there differ from GitHub, and which of our changes fit. It only reads. `--list` makes `spaceship/cocher/github.json` again |
| `tools/cc.cjs` | Makes that copy, with every change in `spaceship/cocher/changes.json` |
| `tools/oneapp.mjs`, `tools/vendor.mjs` | Make the lists of files that go into CoCher's app |
| `tools/handoff.mjs` | Makes `spaceship/index.html` from `HANDOFF.md`, the tables, the headings and the made up data. Run it, and `sample.py --book`, after a change to any of them |
| `tools/check.mjs` | Checks any folder of files, then asks it the questions the modules will ask |
| `tools/walk.cjs` | Uses the pages in a browser as a form teacher, another teacher, the office and a leader, and inside another app. Needs Playwright |

Run `node portal/tools/check.mjs` before every push that touches this folder, and `node portal/tools/walk.cjs` after a change to the pages. Every line must say PASS.

## My Day and Search
- **My Day** (`#/today`) for a teacher: the lesson now and next, five school days of lessons, their form class, and school dates. For the General Office and leaders: who came late, who is leaving early, and who is late most often this term.
- **Search** takes a name in any order, a class (2A1), a class and index number (2A1 5) or a student code. It allows one wrong letter. Each result says where that person should be now.
- The yellow strip is for testing. It changes the person, date and time. It goes when `test` is false in `config.js`.
- Who may read the late record: the student's form teachers, the General Office and leaders. **Here this is only a rule on the page**, because the data is made up. On Spaceship the server must hold back what a person may not read.
- Not known yet, and said so on the page: who is absent today, and rooms. A timetable swap runs the lessons of the day it follows, when the date says which.
- 3B4 has no group list on purpose, to show how the app behaves until the school supplies one.

## Who Am I
The app settles this in order:

1. **A signed in email** that matches `email` or `login_email` in the staff list. Nothing to choose. This is what CoCher gives, and what Spaceship should.
2. **A name chosen once** on `#/me`, where nobody signs in. The device remembers it. It comes up by itself after a staff list is loaded, and Settings has Not You? and Forget Me.
3. On made up data, a made up teacher. The yellow strip changes it.

- **On shared data nobody may choose** (`source.shared`). There the sign in decides what a person may read, so a choice would be a hole. Someone not in the list is told to ask the General Office.
- Choosing a name is for convenience, not protection. It is safe here only because the lists are the person's own copy.
- `login_email` is for a sign in that gives another address, and can hold more than one. The deployment list has three for each person: BTYSS (`email`), ICON and CES (`login_email`). Any of them is a match.
- **Singpass and Spaceship** (read on 29 December 2026). Spaceship's guide says a published app opens only for .gov.sg emails and that login can be added. It does not mention Singpass, or say whether the app is told who is signed in. Singpass proves who a person is, but the app still has to match that to the staff list. sgID, also from OGP and used with the Singpass app, can give a public officer's work email, which is what the match needs. Ask OGP whether a Spaceship app can use it, and which address it holds for school staff. Never use NRIC to match.
- With a school's own lists the app follows the real date and time once a term is on. Before that it shows a school day, and says which.

## Your Brief
On Overview, beside the lesson now. **Today** is at most four lines, **This Week** one line a day. It comes from four places:

| From | What it gives |
| --- | --- |
| Timetable | Lessons each day |
| Events | Own tasks and their due dates; being out of school; students away from own lessons |
| Calendar | School and department dates |
| Staff brief, for the week or for one day | To Do, each day, looking ahead, all week, the comic |

- What is due or overdue comes first, then what is still to come today. What is over is left out.
- A line of the staff brief is shown to a person if it is for all staff, for their role, or for a level they teach or lead a class in. A label the app does not understand is **shown, not hidden**. Whole School shows everything, and each level has its own button, as in the brief itself.
- **Fast Forward** (`ahead.js`, Settings). One person sees the brief, Overview and My Day as on a later day, in one tab. Nothing is saved, not even ticks. Daily Ops and any alarm stay on the real day. A week without a brief plays a made up one, which is never written to the lists.
- **Ask a Question** is one of the cards. It answers as the search box does, for the day that is shown.
- `#/brief` is the whole week. A tick is kept on the device.
- From Saturday it shows the week ahead.
- The staff brief is confidential. It is read on the device and never sent to an AI. The app shortens a line by cutting it, not by rewriting it, so it cannot say something the brief did not.
- **Play Today** and **Play This Week** (`#/play/today`, `#/play/week`) are the same brief as a short film that runs by itself. It shows few things: three for a day, up to five for a week, each with a moving picture of its own (`scenes.js`), when it is, and one line of detail. Then the whole day or week on one trail, then the same pictures again without their words, so that a person says them from memory before the words appear. It ends with what is left to do. `matters.js` decides what is worth a card and why; a notice that asks nothing of the person, such as a stall that is closed, is on the trail but not among the few.
- **It asks for a tap only where a tap does something:** Done on a thing to do, and a question of the person's own at the end. Pause, swipe, or use the arrow keys or the space bar. Where the device asks for less motion, the pictures stand still and the film says so, with a button to turn the motion on for this person.
- **The film has one size.** Only the card inside changes, never the page, so no tap moves the screen. `tools/brief.cjs` measures this. On Overview, Today and This Week take the same room for the same reason.
- **Each thing done fills a cell of the honeycomb**, here and in My Day. Nobody else sees it, there is no score and no ranking, and a quick check is not kept. Keep it so: a brief that scores people is not read for its news.
- Playing is a choice. The short list on Overview always says everything that matters without a tap. With reduced motion set on the device, nothing moves.
- The comic is read from the page of the brief as words and the names of its figures. The app draws it. Nothing in the file runs.
- **A brief for one day** has one date at the top. It sits next to the weekly one. What both say is shown once.
- It reads the layout of the 2026 brief. If that layout changes, `readBrief` in `brief.js` must follow.

## Quick Ask
The search box also takes questions: who is free, where someone is, who teaches a class, form teachers, what is due, what is on, when something is, common free time, late records, forms.

- **The app answers common questions by itself**, with no AI and no connection.
- **For the rest, an AI reads the question, never the data.** It says which lookup is meant. The app then does the lookup, so the AI cannot make up an answer.
- Names, emails and numbers are taken out first. The page shows the exact words that will be sent. Nothing goes until the person taps Ask Gemini or presses Enter. A name in small letters that is in no list cannot be recognised, which is why the words are shown.
- Each teacher pastes their own Gemini key in Settings. It stays on that device and goes only to Google. The app asks Google which models the key may use and takes the newest Flash model, because model names are retired often.
- Late records follow the same rights as the pages.
- It was tested with a stand in for Gemini, not with a live key.

## School Data
`#/data`, from Settings. Each file goes in **exactly as its owner makes it**. Nobody prepares anything. When one changes, load that one again. Several at once is fine, in any order.

| File | From | Load it again |
| --- | --- | --- |
| Total Deployment (.xlsx) | Staff developer or whoever keeps it | When staff or roles change |
| Teachers' timetable (.pdf) | aSc Timetables | At each new version |
| Teaching groups: student name, class, teaching group, subject, teacher | School Cockpit or SCMobile | Each semester, after the timetable. It holds student names: load it inside Spaceship, never into a chat or this repository |
| Subject combination (.xlsx) | School Cockpit | Each term, and when classes change. It holds student names: load it inside Spaceship, never into a chat or this repository |
| School calendar (.xlsx, .csv or .ics) | Outlook, or a list with a subject and a start date | When dates change. For one date, use Add a Date |
| Staff brief (.html), for the week or for one day | The Principal's email | Each week, or each day |

- Columns may be in any order. **What is not understood is asked, once**: a heading, a class such as 1-3, a teacher's name. The answer is kept.
- It shows what would change before anything is saved. Nothing is saved while a question is open or a line is in doubt.
- Someone missing from a new list is asked about. If they left, they get an end date. Someone marked as left who is still in a list is asked about too, because the list may be older.
- **The staff deployment list is read as it is**, with its repeated headings. Each Role and Area of Work column goes with its neighbour. RO and CO are posts, such as HOD/Math; the app finds the person in that post and asks when nobody has it. Committees, CCA, events, exchange programmes and emergency teams go to `roles`. In the first staff list, the committee for assessment gets the duty `exam`, or those named in a Duties column. After that only the Admin Roles page gives admin roles, never a file.
- **School Cockpit's list can start the student list by itself.** Nothing else is needed for names, classes and subjects. Index numbers are needed only where two students in a class share a name.
- A sheet of notes in a workbook is left out.
- NRIC numbers and marks are never read.
- **The school calendar** may write its dates in any order; the app works out from the whole file whether the day or the month comes first. Private entries and names of weeks are left out. An entry that is also a date for parents is shown once. A newer file replaces the older one for the same months, and asks before it takes out many dates.
- The last load can be undone, and the device can be cleared.
- On GitHub everything stays in this browser, on this device, so each teacher loads their own files. **Do not load real lists on a shared computer.** On Spaceship one load serves everyone.
- One Excel file with a sheet for staff and a sheet for the timetable works as well as two files. That is the easiest thing to share with colleagues, inside the school's own Teams or SharePoint, never here.
- The first timetable is taken to start with the half year, Term 1 or Term 3. A new version before that day corrects it. Once it is in use, a new version starts on the next school Monday, and past days keep the old one. The date can be changed.
- **The timetable PDF** is measured from the lines on each page, so another size of paper or another PDF program does not matter. It reads boxes with group codes (1ST3A1: Sec 1, Science, G3, TG A, group 1) and older ones without. A box it cannot read is named, never guessed.
- The class timetable is refused, because it does not say who teaches. It is still a good check by eye: a subject that is in it and not in the teachers' file has no teacher there.
- **Short names in the timetable** are matched by their words: MS CLOVER TAN is Ms Tan Hui Min, Clover. If only a guess is possible, it is shown first and can be changed. If two people fit, it asks. Someone new is added, and the address comes with the next staff list.
- **The deployment list has no Principal or Vice Principals.** They are typed in once, with the address they sign in with. Later lists leave them as they are.
- One address on two lines goes to the person whose name it holds. The page says which line to correct.
- Classes written as 1-1 to 1-9: one question, whether the numbers follow the order of our classes, settles the whole file.

## Dates: What Staff See and What Parents See
Staff see every date. Parents see only what is on Beatty for Parents.

- **This app never sends a date to parents.** `events.audience` only says what parents already see. `everyone` comes from `parents/content/2027.json` through `sample.py --dates`, and from nowhere else.
- Every date from a file, and every date added on the page, is `staff`. The page and the server both refuse anything else. A date that parents see cannot be changed here: change it on Beatty for Parents first.
- `note` is what parents are told. `staff_note` is for staff, and is never on that site. The page shows them apart.
- `check.mjs` compares both lists on every run, and looks for staff words in the files that parents open.
- A department's dates go to that department, and SMC dates to those who sit in it. The Calendar page shows SMC dates to all staff.
- `follows` says which day a timetable swap runs, such as Odd Mon. Lessons, free teachers and Exam Admin all use it.
- **The real school calendar is never committed.** The dates for staff in this repository are made up.

## One Person at a Time
For one person nobody needs a file. `#/edit/staff/new` and `#/edit/student/new` add, `#/edit/staff/<code>` and `#/edit/student/<code>` change. The buttons are on Teachers, Students, School Data and each person's page, for those who keep the lists.

- **Removing someone is a last day.** After it they no longer show or sign in. Nothing is deleted. Clear the day to bring them back. School Data lists who has left.
- A new student can take the subjects of a classmate, or have them one by one.
- If two people change the same person at once, the second is told.
- After such a change the last load can no longer be undone, because the undo would lose it.
- Only school and gov.sg addresses are taken. An address or an index number belongs to one person. NRIC numbers are refused.

## Admin Roles
`#/admins`, from Settings, for Master Admins. Kept in `staff.duties`. A role works as soon as it is given.

| Role | May |
| --- | --- |
| Master Admin (`master`) | Give and take away admin roles, add or remove leaders, change the address of a leader or an admin, and all of the below. **The Principal always is.** So is the owner of the app on Spaceship, so nobody can be locked out |
| Data Admin (`data`) | Load lists, add and change people. Leaders and the General Office may already. It does not open late records |
| Exam Admin (`exam`) | Book any subject, decide exceptions, set the limits. Leaders may already |
| Relief Admin (`relief`) | Mark staff as away and arrange relief. HODs and leaders may already |
| Movement Admin (`gate`) | Record students who come late or leave early. The General Office and leaders may already |

- `onlyMaster` in `people.js` guards every way in: a page, a file and an undo. Without it, someone who loads lists could put their own address on the Principal's line.
- There is always at least one Master Admin.
- Every change is in the log, with who and when. The latest are at the foot of the page.

## Modules
Everything in CoCher 3's Admin One-Stop is here or planned here.

| Module | In CoCher today | Here |
| --- | --- | --- |
| Find a Teacher | One teacher at a time | Built. A whole department at once, free first, on any date |
| Common Free Time | Yes | Built |
| Student Finder | From a file on the device | Built, as Find a Student and the search box |
| Org Chart | Typed by hand, kept on the device | Built. Drawn from `staff.ro_id`, so there is one list to keep |
| Teams | No | Built, from `roles` |
| Events and Activities | Eight tasks, status, RAMS, message templates, AI drafts. Kept on one teacher's device | Built, in Calendar, shared by everyone in it. Student list by class, usual hazards, the RAMS form to print, the message to parents, approval by a leader. The app also works out the lessons missed, the teachers to tell and the lessons that need relief. **Not built: AI drafts, Word copy of the RAMS** |
| Department Calendar | Empty card | Built, in Calendar and My Day, from `events.department` |
| AOR Form, Bus Booking, Framework Builder | Links | Built, from `links` |
| Relief Timetable | Yes | Built, in Daily Ops, on `staff_absences` and `relief` |
| Resource Inventory | Empty card | To build: `resources`. What it must do is not decided |
| MOE Circulars | Empty card | To build: `links`, addresses only, never the documents |
| Student Movement | No | Built, as Late and Early, on `movements` |
| Emergency Ops | No | Built: a headcount for a drill or an emergency, by class or by room, and the table top exercise |
| Exam Admin | No | Built, inside, on the shared tables |
| Beatty for Parents, Paths | Paths only, for students | Looking out: links |

In CoCher a teacher can mark their own event approved. Here a school leader does it. The AOR and Parents Gateway stay the official record.

## Naming
A class name gives the level and Teaching Group: 1A3 is Sec 1, TG A; 2B2 is Sec 2, TG B. So there is no TG column for classes.

It does not say which subject group a student is in. In Sec 2 TG A there are four classes, but seven English teachers teach at the same time. `group_members` holds that link.

## Subject combinations: from School Cockpit
`combi.js` reads the list as exported. It reads each heading for its meaning, not its place, so columns may move and rows above the headings do not matter. X means the student takes that subject at that level; `-` means no.

- In place of an X, a cell may hold the group code from the timetable, such as 3MA3A2. Then the same sheet gives the class lists as well, and no other file is needed.
- O is G3, N(A) is G2, N(T) is G1. Codes such as K300 are kept beside the level, in `exam_code`.
- Marks, grades, totals and percentages are left out.
- **Not understood means asked, never guessed.** A new heading, or a class written another way such as 1-1, stops the file until a person answers. The answer is passed in as `saved` and used from then on.
- **The file checks itself.** Its Total Subjects column must equal the number of subjects read for every student, or the file is not accepted.
- The list has names but no student code. The match is by name and class, so a student list, if there is one, goes in first. The names stay on the device, or in Spaceship. They never go into this repository. Two students with one name in one class are reported.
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
- **New timetable:** load the PDF. Old dates still read the old timetable.
- **Student changes class or group:** end the old row and add a new one.
- **Staff leave:** fill `active_to`. Their past records still make sense.

## Known gaps
- **The deployment list has no leaders and no office staff.** The page asks for the leaders. Office staff must be added as rows, or the app will not know them.
- Late and early leaving records are not in any list yet, and the pages say so. No record is never shown as nobody late.
- Free means free of lessons, relief and events. Meetings and duties are not in the data.
- Rooms: to come. `rooms` and `lessons.room_id` are ready.
- The PDF has no group numbers and prints few G levels. For now a group is one teacher's class in a subject and cohort. `groups.school_code` waits for the school's own code.
- Upper secondary Science is printed as a shared block (such as `CHEM / SP / SB / SCI`), so the group lists every subject in it.
- Sec 3 and 4 class names are assumed in the made up data; the PDF prints only Sec 1, Sec 2 and 5A1.
- Which student is in which group is made up until that list is supplied.
- The 2026 list writes classes as 1-1, which does not give the TG. The 2027 list should write 1A3; if not, each class is answered once.
- Subject codes `PG` and `CA` come from the 2026 file. `CA` is probably the Comp G1 of School Cockpit; both are to be confirmed.
