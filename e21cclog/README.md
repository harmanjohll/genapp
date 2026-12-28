# E21CC Log

One app, at one address that stays the same from version to version, so bookmarks and links shared in Teams keep working. The version shows only inside the app: the small badge, and Settings, About. This is **Version 6** (12 November 2026): a teacher checks every claim, and school sign in keeps each log in the student's own OneDrive once the school's ICT turns it on (`MICROSOFT.md`).

## Links to use
| Who | Link |
| --- | --- |
| Students | https://harmanjohll.github.io/genapp/e21cclog/ |
| Teachers (the console) | https://harmanjohll.github.io/genapp/e21cclog/teacher.html |
| Inside Teams, once ICT has set it up (`MICROSOFT.md`) | The apps **E21CC Log** and **E21CC Log console** |
| What the Log keeps, and who can read it | https://harmanjohll.github.io/genapp/e21cclog/privacy.html |
| Showing what is possible (staff, students, parents) | https://harmanjohll.github.io/genapp/e21cclog/demo/ |
| The demo, straight into a view | `e21cclog/demo/student/` (Sam Lee's log) and `e21cclog/demo/teacher/` (Mrs Goh's console) |
| Older versions, read only | https://harmanjohll.github.io/genapp/e21cclog/legacy/ |

## Has a change reached the live site?
A merge into `main` is published by GitHub Pages, usually within a few minutes. To check, open `https://harmanjohll.github.io/genapp/e21cclog/sw.js`: its `VERSION` line names the version the site is serving. The same number shows beside the title on the welcome page.
- **Still the old version after ten minutes, in a private window too:** the publish did not run or failed. On GitHub, open the repository's **Settings**, then **Pages**: it shows the last publish and any error. Any new commit on `main` publishes again.
- **New in a private window, old in the usual one:** that browser holds its offline copy. Close every tab of the Log and open it again.

## Where things are
| Path | What it is |
| --- | --- |
| `e21cclog/` | The Log: the student app (`index.html`), the teacher console (`teacher.html`), the statements, the school offering |
| `e21cclog/demo/` | The demo: made up people, nothing saved, an optional tour. `demo/make-demo.js` rebuilds its data |
| `e21cclog/tests/` | Every browser test, run with `run.sh`, and on each pull request by `.github/workflows/e21cclog.yml` |
| `e21cclog/BACKLOG.md`, `e21cclog/LOOP.md` | What is built next, in order, with specs; and the rules for scheduled build runs (paused) |
| `e21cclog/legacy/` | The archive: Version 1, 2 and 3, read only, and `bridge.js`, which puts them in legacy mode. See `legacy/README.md` |
| `e21cclog/next/` | Forwarding only. The test version lived here from 3 to 8 November 2026; its pages forward to the Log, and its offline copy removes itself |
| `logs/`, `logsv2/`, `logsv3/` | Short pages left at the old addresses. Teacher note links, group links, class codes and share links go to the Log; other pages go to their legacy copy |
| `e21cclog/school/beatty.json` | Beatty's offering: subjects for Lower and Upper Sec with the levels of demand each is offered at, CCAs, NEXUS@BTY modules, and the year's fixed experiences. See **Changing the school offering** |

The Log keeps one lasting store in the browser (`e21cclog`, and `e21cclog.teacher` for the console, sealed by its PIN). Later versions change the data in place: a log saved by Version 3 opens in Version 4 with nothing lost (t27). Nothing is copied from older versions, except a log kept in the test version on the same device: the Log offers it once (**From the test version**, on Home or the welcome page) and brings it across with nothing doubled. A console kept there moves across once if the console here is empty.

**The fresh start (1 November 2026).** Before any students, the Log cleared every log made while testing, once per browser: the Log's store, the older v1, v2 and v3 logs, and the console's items. Only the Log's own keys are removed; other pages on the site keep theirs. `FRESH_START` in `assets/store.js` marks it. Changing that value would clear every student's log again, so it stays as it is, in every version.

## Getting back in
- **A refresh keeps the student in.** A log with a PIN stays open in its tab through a refresh. Closing the tab, or **Switch to another log** in Settings, locks it again.
- **Welcome back.** When the device remembers a log with a PIN, the student sees "Welcome back" with their name and only the PIN to type. Other logs and starting a new one are quiet links below.
- **One log per name.** Starting a log with a name already on the device offers to open that log instead. A second log with the same name takes a deliberate extra click ("This is someone else with the same name"), and the two are told apart by when each was started.
- **An open log never shows the welcome page**, so it cannot be mistaken for signing in.

## Keeping the log safe
Until Phase 2 puts each log in the student's OneDrive, the log lives in one browser, and a cleared history, a new device or Safari's tracking prevention can lose it. So the Log:
- **Asks the browser to keep it** (persistent storage), once there is an entry.
- **Offers to install itself to the Home Screen.** On an iPad it gives the steps; on Chrome it shows a button. An installed app is not cleared the way an ordinary site can be.
- **Backs up in one tap.** **Back up my log** (Settings, Your data, and Home's Back up now) opens the share sheet where the device has one, so an iPad saves the file to Files or OneDrive; otherwise it downloads. Home reminds the student when 5 entries have changed since the last backup, or anything has after 3 weeks, and says when the last backup was.
- **Brings a log back.** On a new device, the welcome page's **Bring my log from a backup** restores it, unfinished entry and all. Where a log with that name is already here, it adds only what is new (behind that log's PIN), so restoring twice doubles nothing.
- **Opens without wifi.** An offline copy (`sw.js`) serves pages and scripts from the network first, with the copy kept for when the network is down.
- **Comes back from email.** Every email a student sends the teacher is copied to the student. On a new device, **Paste from an email** brings those entries back. It holds only what was sent, so a backup is still the full copy.
- **Backs up the console too.** The teacher console has **Back up the console** and **Restore from a backup**, and a PIN that seals what it holds.

## Tests
`e21cclog/tests/run.sh` starts a local server and a mock coach relay, then runs:
- every suite (t2 to t39);
- the console sweep;
- one colour sweep per look.

`FULL=1 run.sh` adds the full 48 combination colour sweep and the route audit at 7 screen sizes. You need Node, Python 3, Playwright with Chromium, and `npm ci` in `e21cclog/tests`.

| Suite | Covers |
| --- | --- |
| t2, t4, t6 to t10 | Groups and relay, links and the console, the composer, layouts, statements and levels, the coach |
| t11 | Version 3: Home, levels in the look's words, GROW wording, the (i), the aim, the settings alert |
| t12 | The new home: forwarding, legacy mode, the lasting store, backups, installing, the offline copy, console backup |
| t13 | Accessibility: axe, the keyboard, 200% zoom, forced colours |
| t15 | Getting back in: the fresh start, a refresh with a PIN, the welcome back card, one log per name, switching logs |
| t14 | Beatty's offering: subjects by Sec level with their levels of demand, CCAs and NEXUS@BTY, renaming older logs, the coach's level, the console |
| t16 to t20 | The staff list, picking teachers, sharing to the right teacher, the console PIN, replies in one tap |
| t21 | Resume where I left off |
| t22 | The demo |
| t23 to t25 | Plans checked back on their day and the weekly reminder; this term's rhythm and milestones; one gentle prompt per open |
| t26 | Backup in one tap, and restore with nothing doubled |
| t27 | Version 4: a Version 3 log and console open with nothing lost, the fresh start keeps pilot logs, test logs brought across once, `next/` forwarding and its offline copy, the Version 3 archive |
| t28 to t33 | Goals, the calendar, the goal coach, the goal loop, the pilot report |
| t34 | Version 6: a teacher validates every claim; only affirmed claims secure; a note starts an ACT; the claim nudge; occasions, not weeks; what the class says |
| t35 | Version 6: school sign in and OneDrive, against a stand in for Microsoft (`fixtures/graph.js`): off by default, the sign in request, a log in the student's OneDrive, two devices, sharing and replies without links, privacy |
| t36 | 6.2: Start here, the usual subjects, the parts of GROW, no empty entries, the occasion link from console to student and back, My growth story |
| t37 | 6.3: email from student to teacher and back (Gmail, Outlook, the mail app), links handed to the open console, many emails at once, a new device started from emails, two tabs in step, and both resets |
| t38 | 6.4: the message template in email and Teams, the link under "here", its words for each kind of entry, what happens when a browser will not copy, "here" opening its own entry in the console, an email pasted back with its hidden link, and Not sent |
| t39 | 6.5: the Log and the console inside Teams, against a stand in for Teams (`fixtures/teams.js`) that answers Microsoft's own libraries: the two packages, signing in, one log in both places, deletions, finding students, Save all, a second device, a shared laptop, and the plain page for each thing that can go wrong |
| `sweep.js`, `tsweep.js`, `audit.js` | Colour and state contrast in every look, theme and colour; the console; every route at every size |

A screen reader still needs a person. The **VoiceOver check for an iPad** (about 10 minutes):
1. Turn on VoiceOver (Settings, Accessibility).
2. Open the Log, and swipe through Home. Each part of the wheel should read its competency and level, and What next? should read as a list.
3. Double tap New GROW. Focus should land on the step's heading.
4. Swipe through the step: each question, its (i) button, the box and I'm stuck.
5. Open an (i). Its help should be read.
6. Close the entry. Focus should return to New GROW.
7. In Settings, turn on a look and a theme. The pressed state should be read.

Note anything that is silent, out of order, or unclear.

## Version 6

Built on 12 November 2026 from the audit against Harman's seven intents and his decisions of 11 November (`V6.md`).
- **A teacher checks every claim.** In the console, each claim on a shared entry asks for a verdict, **I saw this too** or **Not yet, show me**, and advice of at least ten words: what the teacher saw, and what next. The replies in one tap are gone. A review travels as a note on the claim, so it goes wherever notes go: a Teams link today, OneDrive once it is on.
- **Only an affirmed claim backs a statement.** The coach's reading of the words is now a hint ("The coach sees it in your words. Your teacher decides."). Securing is unchanged otherwise: two affirmed entries, from two subjects or CCAs, at least two weeks apart. If the student points to a different sentence, the claim waits for a teacher again.
- **A note starts an ACT.** Every note from a teacher has **Act on this feedback**: an ACT opens about that entry's experience, with the note as its feedback.
- **The claim step nudges once.** Next without a claim stays on the step and asks for one; a second Next goes on.
- **Occasions, not weeks.** Home asks for a GROW when a topic, unit or camp ends, not every week.
- **What your class says.** The console's Class grid shows, for this term's shared entries, what students say they do not yet understand, what they say comes next, and how their plans went: for the subject teacher planning the next lesson.
- **School sign in and OneDrive (off until ICT turns it on).** With the IDs from two app registrations in `school/microsoft.json`, students sign in with their school account and the log is kept in their own OneDrive (folder `E21CC Log`), in step on every device. Sharing with a teacher writes a share file only that teacher may read and a notes file only they may write; the student sends one Teams message the first time. The console signs in, reads what students share, and saves replies straight into their logs. `MICROSOFT.md` has every step for ICT, the one day test and the pilot.

What did not change: the log still lives in the browser first and works offline; backups, links in Teams and the Microsoft Form route all still work, and are what everyone uses until sign in is on.

## Version 4, and Version 5

Version 4 is the pilot with the twelve items built beside it in November 2026 (pull requests #110 to #119):
- **Teachers.**
  - **The staff list.** The console reads the timetable's staff list and makes one school link for students.
  - **Picking teachers.** A student picks a teacher for each subject and CCA, and a form teacher.
  - **Sharing.** An entry goes to its own teacher, and Send gives a teacher all their new entries in one Teams link.
  - **The console PIN.** It seals the console's store, and asks again after 10 minutes without use.
  - **Replies.** Quick replies in one tap, Replies to send, and a Waiting for a reply filter.
- **Students.**
  - **From your teachers** comes first on Home.
  - **Resume.** The Log opens where the student left off, and an unfinished entry waits as Carry on.
  - **Backup and restore.** A backup is one tap, and restoring on a new device doubles nothing.
- **Nudges without pressure.**
  - A plan that names a day is asked about on that day: Yes, Partly, Not yet.
  - A weekly calendar reminder.
  - This term's rhythm, a dot for each week written, with no streak.
  - Private milestones in Settings.
  - At most one gentle prompt each time the Log opens.
- **The demo** at `demo/`.

Since then, each release has its own number, shown at the bottom of every page:
- **4.1 Fewer words.** One line and one action on each card, the rest under Details; Settings section by section on a phone; the version on every page; a note in Settings, About.
- **4.2 Goals.** A Goals place: a subject grade from the last result to the next (G3 A1 to F9, G2 Grades 1 to 6, G1 A to D, with a realistic and a stretch target suggested), a competency, a CCA skill or the student's own, each with steps and dated checkpoints. Private, and in the backup.
- **4.3 Calendar.** Beside Goals: what is coming up, a week, a month, or by goal. It shows the student's own assessments, CCA events and other events, goals' checkpoints and By dates, and the days plans name. One item, or everything coming up, goes into the student's own calendar as a file, with reminders.
- **5.0 The goal coach (Version 5).** New goal offers "Help me find a goal that matters to me": at most five coaching questions (why, where I am and where I want to get to, what got in the way, what I will try and when), any skipped, then a draft to change before setting. It asks before it suggests: the student names the target, and the Log never picks one. "Make it SMART" asks only what a goal is missing. A goal's page shows why it matters.

- **5.1 The goal loop.** A goal's step is checked back on its day ("Did you do it?"), from Home or the goal's page, which leads with what the student will do and shows the weeks so far. A GROW or ACT entry can name a goal, and the goal lists its entries. A result opens a reflection: what helped, what will change. The coach asks what might get in the way next time and makes an if then plan. Setting a grade goal yourself asks first too.

- **5.2 The pilot report.** The console's Class grid counts, week by week, the students who shared and how many got a reply that was sent, with Copy for the pilot lead (counts only, never names).

- **6.0 Version 6.** See above.
- **6.3 Email, and starting again.** Every student and teacher already has school email, so it is now the first way to send (see `BACKLOG.md`, section Y). The Log writes the email; the person checks it and presses Send in their own mail. Nothing is stored anywhere new.
  - **Student to teacher.** Send opens Gmail, Outlook or the mail app with the email written, and a copy to the student. The choice is remembered; Teams and Copy link stay.
  - **Teacher to student.** A reply, a set of notes or a confirmed level goes back the same way.
  - **Paste from an email.** In Settings and Sharing, a student pastes a teacher's reply. On a new device, the welcome page starts a log from the emails the student sent.
  - **Fewer emails to face.** Every subject starts `[E21CC Log]`, so one mail rule files them all. A link opens in the console already open, with no second PIN. The Inbox takes many emails pasted at once, or saved as `.eml` or `.txt`. For a whole class, the Microsoft Form still sends no emails at all.
- **6.4 One template, with the link under "here".** Email and Teams carry the same short message: "Dear Ms Sum, Please see my GROW journal entry on Titration here. Thank you for your advice, Ms Sum. Regards, Wei Ling Tan (3I)." The teacher's name, the kind of entry, the topic and the student's name fill themselves in.
  - **Copy, then paste.** A mail page or a Teams chat can only be opened with plain text, so one tap copies the message and opens the page with the names and subject filled in. The student pastes and presses Send. If the browser will not copy, the page opens with the plain words and the whole link.
  - **Replies use it too.** Notes and confirmed levels go back the same way. In Replies to send, Not sent undoes a tap when the page did not open.
  - **"here" opens its own entry.** The console shows the entry the link carries, even one it already has, and in the console already open.
  - **Pasting an email back.** The link is hidden under "here", so the paste boxes in the Log and the console pick it out of the copied email.
- **6.5 The Log inside Teams.** The Log and the console are each a Teams app (`teams/`), opened with the school account the person is already using there. Off until ICT has done the steps in `MICROSOFT.md`; until then nothing changes in the browser except the last two points.
  - **One log, in Teams and in the browser.** In Teams the log always comes from the student's own OneDrive. If it cannot be opened, a plain page says why, and no empty log is started.
  - **No message needed.** The console finds students who have shared with a teacher, through Microsoft's search. The first time can take a while; a student with something urgent can still tell the teacher in Teams.
  - **The console follows the teacher.** Their students, name and the replies already given are the same on every device. **Save all** puts every waiting reply into its own student's log in one press.
  - **What is deleted stays deleted.** With sign in on, an entry, goal or draft deleted on one device no longer comes back from another. A backup can still bring it back.
  - **Whose work it is.** The console believes Microsoft about who owns a shared file, not the name written inside it.
  - **Boxes of its own.** The console asks "are you sure" in its own box, since a frame blocks the browser's.
  - **A privacy page** (`privacy.html`), which Teams asks every app to have.
  - **Reset.** Students: Settings, Your data, **Reset my log** (clear the entries and keep the setup, or delete the log). Teachers: Inbox, Keep the console safe, **Reset the console** (clear students' work, or everything with the PIN). Both offer a backup first.
  - **Put right.** Two tabs of the Log, or of the console, no longer write over each other. A teacher's ask stays on Home after a refresh. A PIN still opens the log after the school email changes.
- **6.2 From the staff Padlet.** Staff explored 6.1 on 16 November and said what they needed (see `BACKLOG.md`, section X).
  - **Start here.** A new log's Home leads with three steps, set up, write a GROW, share it, and one button.
  - **Ask for an entry.** In the console's Set up, a teacher makes one link for a class: what is asked, the experience, up to three I can statements, and which parts of GROW. The student's Home shows it, and the entry starts ready.
  - **GROW in all four parts, or two or more.** The questions are unchanged; the student, or the teacher's link, chooses the parts.
  - **No empty entries.** A GROW needs a real answer in two parts before it is logged; an ACT, two real answers.
  - **My growth story.** From Competencies or Settings: what teachers affirmed, with the student's own sentence and the teacher's words, to print or save as a PDF.
  - **Setup in one tap.** Start with the usual subjects for the level, then adjust.
- **6.1 A calmer page.** Labels in sentence case instead of small capitals, headings no heavier than semibold, quiet status dots instead of pill badges, no full stops on console headings, and the Class grid ahead of the week by week count. Teachers' words keep the red margin.

Their specs, and what comes next, are in `BACKLOG.md`.

### Pilot evidence
- **The weekly count.** Each pilot teacher copies Term N, week by week from the console's Class grid and sends it to the pilot lead, who adds them up. A student who shares with two teachers is counted by both: the total counts exchanges.
- **A pulse at week 4,** three questions in a Microsoft Form:
  1. Did the Log help you plan what to do next? Yes / A little / No
  2. Did a teacher's reply change what you did? Yes / A little / No / No reply yet
  3. One thing that would make you use it more? (your own words)
- **A think aloud,** 20 minutes with each of five students, on a school device: set a goal with the coach; answer "Did you do it?"; write a GROW that names the goal; find a teacher's reply. Note where each student hesitates, and what they say, in their words.

## From v3

What v3 changes:
- **Home in two parts, each the full width of the page.**
  - Where am I now?: the competency wheel, as large as the screen allows, with a panel beside it (below it on a phone). The panel shows a competency's level, each strand's progress, the next step and the statement to aim at, and the student's own words that showed it. Before anything is pointed at, it shows the most recently active competency. Pointing at a part (mouse), tapping it (phone or tablet) or tabbing to it (keyboard) shows that one; on a touch screen a second tap opens it.
  - What next?, below, with Immediate and Longer term side by side on a wide screen: Immediate (this week: the two settings if missing, a teacher's note, the plan to tick, an unfinished entry, the statement almost secured, a GROW if none this week) and Longer term (the statement aimed for, a level waiting for a teacher, the nearest next level, the term's look across).
  - New GROW and New ACT sit under the wheel on a phone, and in the sidebar on a laptop.
- **Three levels, in the words of the student's look.** The top level needs the Upper Sec band in every strand and a teacher's confirmation. v2's Leading folds into it, and confirmations carry over.

  | Look | Level 1 | Level 2 | Level 3 |
  | --- | --- | --- | --- |
  | Case and notebooks | Emerging | Developing | Proficient |
  | Clean record (default) | Setting Sail | Navigating | Charting |
  | Editorial | Level 1 | Level 2 | Level 3 |
  | Bright and friendly | One star | Two stars | Three stars |

  The teacher console always uses Emerging, Developing, Proficient, with the student's word beside it.
- **GROW says learning experience.** "From the lesson" becomes "from this learning experience". Own asks for "one real-life example or application". Watch asks "What is coming up next?" first, then "What do I already know about it, or expect from it?". The ids keep their meaning (w2 is what comes next, w1 what the student knows), so earlier entries read the same.
- **Help beside every question.** An (i) beside each guiding question opens on hover, tap or key press: what the question asks, what a strong answer has, and three short examples from different subjects and CCAs (`QHELP` in `assets/core.js`). I'm stuck stays under each box.
- **The aim in two steps.** "Next time, aim for" asks for a competency first, then lists only its statements, grouped by band, in two native dropdowns that work the same on every device.
- **Two settings before writing.** A student without a Sec level, or without any subject or CCA, sees an alert before a new entry and sets both there, then carries on.

v3, and so Version 4, keeps everything v2 added: the coach that meets each student where they are. That is described next.

## From v2

What v2 adds: a coach that meets each student where they are.
- **A learner profile on the device.** Before each read the coach gets a summary, with no name, no email and no past entries, except the sentence of the last two plans:
  - Sec level and band, and the subject level (G1, G2 or G3) the student sets for each subject;
  - the writing stage of each guiding question;
  - what the student has shown clearly before;
  - statements under way;
  - the last two plans, and whether they were done;
  - whether the last stretch was acted on.
- **Knowledge, skills, values and dispositions.** Each strand, and each social and emotional competency, is broken into a draft map (`statements/beatty-v1.json`, `ksvd`). The coach names what the student's own words show, with a verbatim quote, using only ids from the map.
- **Nothing written, nothing said.**
  - A blank answer gets no comment, and a blank entry is never sent to the AI or counted.
  - "idk" or a few words get one small question and no praise.
- **Just enough help.**
  - "I'm stuck" under every guiding question: first a question, then a sentence frame with blanks, then a short example from another subject.
  - The profile decides where help starts, and it fades once the student acts on it.
  - "Ask the coach" adds one AI hint per entry.
- **Following through.** Before the plan question, the log asks whether last time's plan was done; the coach builds on the answer.
- **Content as the vehicle.** A likely content misconception comes back as a question for the student to check with their teacher. The coach never corrects it.
- **What each person sees.** Students see their growth in plain words. Teachers see the labels in the console:
  - the status of each answer;
  - the help level given;
  - follow through;
  - the content question;
  - the knowledge, skills, values and dispositions ids.

The rest of this README describes the log as a whole, the same in every version except where Version 4 and v3 say otherwise above.

# E21CC Log

One log per Beattyian, anchored in MOE's 21st Century Competencies. The Log holds journals: **GROW** (Gift, Rise, Own, Watch) after any learning moment, and **ACT on Feedback** (Acknowledge, Connect, Test) when feedback comes back. A third journal, **ASK**, is a placeholder until its questions are written. Every guiding question is quoted verbatim from the school's slides.

Four places, the same on every device:
- **Home.** Where am I now?: the competency wheel, drawn like MOE's framework and shaded by the student's level in each competency, with the level of any part shown beside it. What next?: immediate steps and longer term ones.
- **Competencies.** Each of the nine emerging competencies with its level (three levels, named by the student's look). A competency page shows its two strands as ladders of Beatty's I can statements, Lower Sec then Upper Sec, each marked secured, started, linked or not yet. The social and emotional competencies show evidence only until the school's statements for them exist.
- **Journals.** GROW, ACT and ASK, organised by the student's own subjects, CCA and experiences; they pivot by date, competency or term.
- **Settings.** Sec level (which sets the band of statements), the view, the coach, experiences, groups, data.

The student chooses one of four views, each with a light and a dark theme and a colour: **Clean record** (the default), **Case and notebooks**, **Editorial**, and **Bright and friendly**. Only the look changes.

How it works:
- **Claim.** Every entry ends with "Which I can statements does this entry show?": up to two, each with the sentence that shows it. Suggestions come from the competencies the words already show. Upper Sec statements are a stretch for Sec 1 and 2; Lower Sec is earlier ground for Sec 3 to 5.
- **Backed.** A link counts when the entry's own words back it: the coach saw the competency, clearly, in a quote that is really there.
- **Secured.** At least two backed entries, from two different subjects or CCAs, at least two weeks apart.
- **Levels.** A band is met in a strand when half its statements, rounded up, are secured. Emerging: the competency shows in an entry. Developing: each strand's Lower Sec band is met (or an Upper Sec statement is secured there). Proficient: the Upper Sec band met in every strand, and a teacher confirms it. The student sees these in their look's words.
- **Coach.** A built in coach works offline. For testing, an adult's Gemini API key gives AI feedback anchored in E21CC, in a tone the student chooses. The school relay (Claude, school held key) is ready for later. The coach sees only the student's own band of statements.

No database. The log lives in the student's browser and exports as a file; from Version 6, once the school turns on sign in, it is also kept in the student's own OneDrive. Students share sections with named adults; teachers read in a console, reply with notes in the margin, and confirm the top level.

## Run locally

```bash
# from the repository root
python3 -m http.server 8000
# students:  http://localhost:8000/e21cclog/
# teachers:  http://localhost:8000/e21cclog/teacher.html
```

`file://` works for the student app except for loading group files by code; use a share link instead.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | Student app: page and styles for the four views, and the three scripts below |
| `assets/core.js` | Shared engine: frameworks, competency lens, Beatty's statements (embedded), the evidence gate, securing and levels, built in coach, AI coach prompt and schema, link codec, migration |
| `assets/m365.js`, `assets/cloud.js` | Version 6: school sign in (Microsoft's MSAL library in `assets/vendor/`, MIT licence) and OneDrive; the student's side of keeping the log in step and sharing. Off until `school/microsoft.json` has its IDs |
| `assets/teams.js`, `teams/`, `privacy.html` | 6.5: the Log inside Teams (Microsoft's TeamsJS library in `assets/vendor/`, MIT licence); the two app packages and `build.py`; the request to ICT, `teams/REQUEST.md`; the privacy page |
| `school/microsoft.json` | The school's Microsoft IDs for sign in. Empty: off |
| `assets/store.js` | The storage and transport seam: browser storage, form submissions, links. Phase 2 swaps it for OneDrive |
| `assets/app.js` | Student app: frame, Home, Competencies, journals, composer and claim, entries, sharing, settings, the Gemini coach |
| `assets/console-lock.js` | The console's PIN: the store sealed with AES GCM under a key made from the PIN |
| `assets/demo.js`, `assets/demo-data.js` | The demo's banner, tour and made up data (`demo/make-demo.js` rebuilds the data) |
| `assets/fonts/` | Literata and Inter, subset to Latin (SIL Open Font License) |
| `teacher.html` | Teacher console: Inbox, Class grid, Students, Statements, group set up, guide |
| `classes/*.json` | Published group files, one per code (`DEMO.json` is a sample) |
| `statements/beatty-v1.json` | Beatty's I can statements, draft V1, with each strand's MOE milestones, Mission, Vision and DREAM tags, and the draft's open questions |
| `relay/` | Cloudflare Worker that holds the school's API key and throttles per student |
| `sw.js` | The offline copy: pages and scripts from the network first, kept for when the wifi is down |
| `manifest.webmanifest` | Lets the Log install to a Home Screen |
| `legacy/` | Version 1, 2 and 3, read only, with an index page; `bridge.js` adds their banner, stops saving, and (v1 and v2) brings newer entries across |
| `demo/` | The demo's landing page, and `student/` and `teacher/`, which open each view |
| `BACKLOG.md`, `LOOP.md` | The backlog, and the rules for scheduled build runs (paused) |
| `tests/` | Every browser test; `run.sh` runs them |
| `DESIGN.md` | Decisions, verification status, and the open questions |
| `MICROSOFT.md` | Version 6: every step for school sign in: the two app registrations (for ICT), the IDs, the one day test, the pilot, turning it off |
| `V6.md` | The audit against the seven intents, Harman's decisions, and what is open |
| `PHASE2-REQUEST.md` | The earlier request to MOE IT, kept for the record; replaced by `MICROSOFT.md` |
| `E21CC.md` | Research brief on MOE's refreshed 21CC framework, with sources |

## Addresses

| Address | What it does |
| --- | --- |
| `index.html?class=2E3-MATH` | Pre fills the group code on the welcome screen |
| `index.html?guest=1` | Reads and writes nothing on the device |
| `index.html?adult=1` | Also shows the adult held Anthropic key option in Settings |
| `index.html?embed=1` | Forces the embedded layout (automatic inside a frame) |
| `index.html#/config?c=…` | A share link carrying a whole group file (made in the console) |
| `index.html#/note?n=…` | A teacher's margin notes, or a confirmation of the top level, for one student; opens only in the log whose email it was made for |
| `index.html#/`, `#/c`, `#/c/critical`, `#/journal/grow`, `#/journal/act`, `#/journal/ask`, `#/write/grow`, `#/across/sec`, `#/settings`, `#/sharing` | The screens, addressable. Journals take `?p=experience|date|competency|term` and `?v=bookmarks|shelf` |
| `teacher.html#/in?p=…` | Items a student shared by link; opens in the teacher's Inbox |

## Quick start for a teacher

1. Open `teacher.html`, Set up. Make a group file for each class or CCA: your voice, success criteria, the kind of group.
2. Optional: connect a Microsoft Form with the eighteen fields (Set up walks through it). Without one, students send to you by email or in Teams.
3. Give students the code or share link. They add the group, set their Sec level, then open Sharing and turn on the sections you ask for.
4. Read in the Inbox: paste new rows from the form's Excel sheet, or tap the links in students' emails. Write a note beside a paragraph, then Send notes: an email, or a Teams chat, opens with the link. A shared domain shows the student's levels; where Proficient is waiting, press Confirm Proficient and send the link.
5. Statements shows Beatty's ladders, with the draft's open questions.

## Changing the statements

Edit `statements/beatty-v1.json`, then paste it into `DEFAULT_STATEMENTS` in `assets/core.js` (the header on one line, one strand per line) so the log works offline. Keep statement ids stable once students link to them: an id is the strand id plus its band and rung (`ct1.l1`, `ct1.u3`). A new set can also live in its own file and be named in the form class's group file.

## Changing the school offering

Each year, edit `school/beatty.json`, then copy it into `DEFAULT_SCHOOL` in `assets/core.js` so the Log works offline (t14 fails until the two match). Paths, a separate app, keeps its own copy of the subjects and levels in `../pathways/data/offer.json`: change it too.
- **Subjects** sit under `subjects.lower` (Sec 1 and 2) and `subjects.upper` (Sec 3 to 5), in the order students see them. Each has a `name` in full, a `group`, and `levels`: the levels of demand it is offered at, or `null` for one common level. `outside` lists levels taken at another school or centre; `examinable: false` marks a subject that is not examined.
- **`notes`** add a line under a group, by level.
- **`aliases`** map short or old names to full ones, so older logs and group files still match.
- **`cca`** and **`nexus`** are listed alphabetically in the app, whatever their order in the file. A NEXUS tier's `levels` says which Sec levels see it.
- **`experiences`** holds the year's fixed experiences: `{"name", "type": "camp" | "service" | "competition" | "other", "levels": [1, 2]}`. ALP and LLP activities go here too. The composer offers them by name under their type.

Keep names stable within a year: entries are filed under the name a student chose.

## Testing with a Gemini key

1. Make a key at Google AI Studio (aistudio.google.com) with an adult's account. Restrict it to the Generative Language API, and to this site if you can.
2. In the log: Settings, Coach, choose **Gemini (for testing)**, paste the key, press **Load models**, keep the suggested Flash model.
3. Write a GROW entry and log it. The E21CC feedback appears on the entry within seconds.

The key stays in that browser only. Gemini's terms do not allow users under 18, so this is for adult testing; students get the school relay later.
