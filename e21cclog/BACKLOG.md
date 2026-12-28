# Backlog for the E21CC Log

Built in order, one item at a time (see `LOOP.md`; the scheduled runs are paused). Items A1 to D4 and S1 were built in `e21cclog/next/` beside the pilot, then folded into the Log as Version 4 on 8 November 2026; from here every item is built in the Log itself, at `e21cclog/`. Statuses: `ready`, `needs Harman` (a question below the item), `blocked` (waiting on something outside the code), `done`.

**Version 6 (built 12 November):** the audit against Harman's seven intents, his decisions and what is open are in `V6.md`; what was built is section W below; the steps for school sign in are in `MICROSOFT.md`.

The decisions behind these items were made with Harman in November 2026:
- serverless first, with school Microsoft 365 later;
- a school staff list in the app, reaching students by one school link;
- delivery to a teacher by a Teams message (from December, email first, with Teams beside it);
- a PIN on the console;
- coaching that stays offline;
- nudges without pressure;
- feelings data that never leaves the device;
- one app, moving forward (8 November): no Labs, no test version beside it. A Labs tab is built only when Harman asks for one;
- a goal coach that asks before it suggests (9 November): coaching questions first, and the student names the target; the Log never picks one;
- a teacher responds to a student's goal, and does not suggest one, at least for now (9 November);
- close loops before adding features, then gather evidence from the pilot (9 November, after the audit): V6, V5 and P1 come first; C1 to C3, E2 to E5 and Paths in goals wait for pilot data;
- the pilot count (9 November): each form teacher's console shows their own weekly count, and the pilot lead adds them up;
- a teacher validates wherever there is a claim, with substantial advice, not a quick reply (11 November);
- entries come where useful, at the end of a topic, unit or camp, not every week (11 November);
- every entry should carry a claim: the Log nudges, it does not force (11 November);
- the reader of class signals is the subject teacher (11 November);
- the school's own Microsoft tenant is the platform: students hold accounts on the same domain as staff, and the school's ICT can register apps (11 November).

## Waiting on Harman (outside the runs)
- **ICT for W6:** the two app registrations and the three IDs (`MICROSOFT.md`, part A), then the one day test (part C).
- **Support contacts for E1:** the school counsellor's name and how to reach them, and the helplines to show, checked by the counsellor.
- **The timetable for A1:** a CSV from the pilot lead or ICT, with name, school email, subjects with levels, CCAs and form class for each teacher.
- **Dilemma cards in E5b:** a content review of the twelve cards, in that item's pull request.

## The order, agreed on 4 November
What multiplies use is how often students log, whether anyone answers, and whether the record pays off later. So the loop comes first, and depth comes after reach.
1. **A5 Reply in one tap.** A teacher answers a shared entry in one tap; the student sees it on Home.
2. **B1 Resume where I left off.**
3. **D nudges, with the timetable:** a gentle prompt after a lesson ends (to be specced once the timetable CSV arrives).
4. **F Microsoft 365 sign in,** once ICT answers.
5. **G1 My growth story:** evidence for each competency, ready for testimonials, DSA, ECG and PSG talks (to be specced).
6. **C coaching,** then **E regulation and scenarios.**

The measure: students active each week who got at least one reply from a teacher.

## The order, agreed on 8 November
Version 4 is live. Harman's next three, built in this order, each its own version number:
1. **V1 Fewer words (4.1).** One line and one action per card; the rest under Details. The version number at the bottom of every page, and a note in Settings, About, on what the Log is for (like Co-Cher's).
2. **V2 Goals (4.2).** Academic grades, competencies, CCA and the student's own, each from where the student is now to their next result.
3. **V3 Calendar (4.3).** A simple calendar for the T in SMART: what is coming up, by week, month, list or goal.

Then, agreed on 9 November: **V4 The goal coach, released as Version 5 (5.0).** After the audit that day: **V6 The goal loop (5.1)**, then V5 (share a goal with a teacher, who responds), then P1 (a pilot report), C1 to C3 coaching, E regulation. Later, when Harman says: a link to the Teams calendar, and Paths' pathways woven into goals.

---

## Y. Email, the everyday postman (December 2026), built as 6.3

Harman was stuck on getting work from student to teacher, and on moving a log between devices, without a database. Spaceship is set aside: students cannot sign in to it. School sign in and OneDrive (W6) is still the lasting answer, and waits for ICT. Until then the Log writes an email, and the person presses Send.

### Y1 Send by email
- **Status:** done (6.3)
- **What:** Gmail, Outlook or the mail app opens with the email written, and a copy to the student. A message too long for the address opens without its words, which are already copied to paste. With no staff list, a student adds a teacher in Sharing by name and school email.

### Y2 Reply by email, and Paste from an email
- **Status:** done (6.3)
- **What:** notes, replies and confirmed levels go back by email. A student pastes a reply in, or starts a log on a new device from the emails they sent.

### Y3 Fewer emails to face
- **Status:** done (6.3)
- **What:** the same words start every subject, for one mail rule; the open console takes a link with no second PIN; many emails go in at once. For a whole class, use the Microsoft Form.

### Y4 Reset
- **Status:** done (6.3)
- **What:** Reset my log for a student, Reset the console for a teacher, each with a backup offered first.

### Y5 Try it with real mail
- **Status:** needs Harman
- **What to check:** that a secondary student's school account can email a teacher; that the link in the email still opens after the school's mail filter has rewritten it; that the email opens filled in on a school iPad, in Gmail and in Outlook. The tests read where each button goes, and cannot sign in to real mail.

### Y6 One template, with the link under "here"
- **Status:** done (6.4)
- **What:** Harman's wording for email and Teams, with the names, the kind of entry and the topic filled in. The Log copies it with its link; the person pastes it. "here" opens the exact entry. The console's replies use the same template.
- **To check with real mail (with Y5):** that the pasted link stays a link in Gmail, Outlook and Teams, on a laptop and on a school iPad.

### Y7 SLS as the drop box for a whole class
- **Status:** needs a teacher to try it
- **What:** one free response question in SLS, "Paste your E21CC Log entry here". Students use Copy link. The teacher downloads the class's responses as a CSV and drops it into the console, which already reads a file laid out like that. The Log itself stays where it is.
- **What to check:** that an SLS answer box takes a link of about 1,300 characters, and that the real download reads the same way.

## Z. The Log inside Teams (December 2026), built as 6.5

Every class already has a class team, and every student a school account. So the Log becomes a Teams app, with each log in the student's own OneDrive: W6 (school sign in) and Teams together.

### Z1 The two Teams apps
- **Status:** done (6.5), off until ICT has done `MICROSOFT.md`, parts A and B
- **What:** the Log for students and the console for teachers, each opened with the school account; no sign in page and no links to carry.

### Z2 The one day test with real accounts
- **Status:** needs ICT, then Harman
- **What to check:** `MICROSOFT.md`, part C. Two answers matter most: whether Teams on a school iPad signs in by itself, and how long Microsoft's search takes to notice a student's first share.

### Z3 The privacy page
- **Status:** needs Harman to read and approve the words (`privacy.html`)

### Z4 Ideas, only after Z2 passes
- Finding a teacher by name from the school directory, in place of the staff list (needs one more permission, `User.ReadBasic.All`).
- The Log as a tab in a class channel, and links that open the Teams app itself.
- Groups that follow the teacher from device to device.

---

Left out of section Y: adding a student's last few entries to every email. It would make most emails too long to open already written, and the console keeps every entry it has been sent.

## X. From the staff Padlet (16 November 2026), built as 6.2

Staff groups (Classroom Teaching, CCA, Enrichment, Leadership, Level Programmes, NEXUS) explored 6.1 and posted 16 notes under Must have, Nice to have and Worry about. By theme:

| Theme | What staff said | What was done |
| --- | --- | --- |
| Orientation (5 notes) | Not clear what to do next, when to use the Log, or which part of the wheel; a navigation guide; build familiarity first | **X1 Start here** and **X2 Ask for an entry** |
| Effort and form (5) | Fewer GROW questions; dropdowns; a rating scale; photos of handwritten work; other inputs | **X3 parts of GROW**. Rating scale declined. Photos: see X7 |
| Empty entries (1) | A blank GROW can be logged | **X4 no empty entries** |
| Payoff (2) | An export that shows growth (DSA, EAE); entries that follow the student by name | **X5 My growth story**. Logs are already the student's, not the class's |
| I can statements (2) | A programme picks the statements for its activity; align other questionnaires | **X2**. Aligning other questionnaires is a school decision |
| Setup (1) | Select subjects in one go | **X6 the usual subjects** |
| Time (1) | A timetable | Declined: outside the seven intents; the Calendar in Goals holds dates |
| Teacher portal (1) | Easy, with analysis for teaching | What your class says (6.0); ease waits for school sign in |
| Rollout (1) | Trial with student leaders or a small group first | The plan already |

Harman, 16 November: GROW stays whole, not diluted, and a student may do all four parts or two or more; no timetable; no rating scale; build the rest.

### X1 Start here
- **Status:** done (6.2)
- **Spec:** a card at the top of Home until the first entry is shared, or Hide this: 1 set up, 2 write your first GROW, 3 share it. The current step holds the one button. Details says what each place is for.

### X2 Ask for an entry (the occasion link)
- **Status:** done (6.2)
- **Spec:** console, Set up: a title, GROW or ACT, the experience, a topic, up to three I can statements, the parts of GROW, the teacher's name and email. One link (`#/ask?o=`, kind `o`), naming no student. On the student's device it is kept in `db.occasions`; Home shows "(teacher) asks: (title)" until an entry for it is logged; the composer starts on that experience, and the claim step lists the teacher's statements first. The entry carries `occasion`, shown in the console as "For:". The teacher joins the student's adults, to share with.

### X3 The parts of GROW
- **Status:** done (6.2)
- **Spec:** `parts` on a GROW draft and entry (`partsOf`, `stepsFor` in `assets/core.js`). The first step offers G, R, O, W, all on; at least two stay. Only the chosen parts are steps, are shown on the entry and in the console, and are read by the coach.

### X4 No empty entries
- **Status:** done (6.2)
- **Spec:** `logLack` in `assets/core.js`: a GROW needs a real answer in two parts, an ACT two real answers, a look across one. A real answer is one the coach would call answered (four words or more, not "idk"). Log it is refused on Read it back, with the reason.

### X5 My growth story
- **Status:** done (6.2). It was G1 in the order of 4 November.
- **Spec:** `#/story`: per competency, each statement a teacher affirmed, with the entries, the student's sentence and the teacher's words; the level, and who confirmed Proficient. Print styles show the story alone.

### X6 The usual subjects
- **Status:** done (6.2)
- **Spec:** `usualSubjects(level)` in `assets/core.js`; one button in the subject picker.

### X7 Photos of handwritten work
- **Status:** needs Harman, after school sign in
- **Why not now:** a link in Teams cannot carry an image, and the browser's store is too small for photos. With sign in, a photo can sit in the student's OneDrive beside the entry and open for the teacher it is shared with.
- **Reading the handwriting into text** needs an AI service, through the school's relay: a cost and consent decision.

## W. Version 6 (built 12 November 2026)

From the audit against the seven intents and Harman's decisions of 11 November (`V6.md`).

### W1 A teacher validates every claim
- **Status:** done (6.0)
- **Spec:** in the console reader, each claim on a shared entry asks for a verdict (I saw this too, or Not yet, show me) and advice of at least ten words. No replies in one tap. The review is a note anchored to the claim (`anchor:'claim:<id>'`, `sid`, `verdict`, `quote`), so it travels by the note link or OneDrive. An entry with no claim says so and still takes a note.
- **Tests:** t34.

### W2 Only an affirmed claim backs a statement
- **Status:** done (6.0)
- **Spec:** `linkBacked` asks for the latest review of the claim to be yes, for the sentence the student still points to (`reviewOf` in `assets/core.js`). The coach's reading (`wordsShow`) is a hint only. Securing is otherwise unchanged. States: waiting for a teacher, not yet, started, secured.
- **Tests:** t34; earlier suites seed a stand in teacher (`tests/fixtures/affirm.js`).

### W3 A note starts an ACT
- **Status:** done (6.0)
- **Spec:** every teacher's note has Act on this feedback: `#/write/act?n=<entry>.<note>` opens an ACT about that entry's experience, with the note as its feedback (`fromNote` on the entry).
- **Tests:** t34.

### W4 The claim nudge, and occasions not weeks
- **Status:** done (6.0)
- **Spec:** Next on the claim step without a claim asks once (`#claimNudge`); a second Next goes on. Home's "Write a GROW this week" becomes "Finished a topic, a unit or a camp? Write a GROW about it."
- **Tests:** t34; t2 and t10 pass the nudge.

### W5 What your class says
- **Status:** done (6.0)
- **Spec:** the Class grid's second card: this term's shared entries, by topic: what students do not yet understand (R1), what comes next (W2), and plans checked back. For the subject teacher.
- **Tests:** t34.

### W6 School sign in and OneDrive
- **Status:** built, off until ICT registers the apps (`MICROSOFT.md`)
- **Spec:** `assets/m365.js` (MSAL 5.27.0, saved in `assets/vendor/`, redirect sign in, tokens in this browser), `assets/cloud.js` (students), the console's "school sign in" section. Two registrations: the Log (`Files.ReadWrite`) and the console (`Files.ReadWrite.All`). Files in the student's OneDrive, folder `E21CC Log`: `log.json`, `shares/E21CC share for <email>.json` (read for that teacher), `notes/E21CC notes from <email>.json` (write for that teacher). The student sends one Teams message per teacher the first time; the console can also find students through Shared with me.
- **Done when:** the sixteen checks in `MICROSOFT.md` part C pass with real accounts.
- **Tests:** t35, against a stand in for Microsoft.

### W7 Next, once the pilot has run
- **Status:** needs Harman
- A teacher names the occasion (the end of a unit) so the Log prompts the class then.
- Who validates an entry with no subject or CCA teacher (a camp, service): the form teacher?
- A small summary for each student that CoCher can read (levels with affirmed evidence), agreed with Co-Cher's own work.
- Where Goals and Calendar sit among the seven intents.

## V. Version 4 onwards

### V1 Fewer words
- **Status:** done (4.1)
- **Needs:** nothing
- **Spec:**
  - **One line, one action.** Each card on Home, Settings, Competencies, a competency, Sharing and the welcome page shows a headline and one action. Explanations sit under a closed Details.
  - **Settings on a phone** opens as a list of sections, like a phone's own settings; each section opens on its own, with a way back.
  - **The version** shows at the bottom of every page of the app and the console (for example "E21CC Log 4.1"), from one number in `assets/core.js`.
  - **About the Log.** Settings, About opens with a short signed note to students on what the Log is for, the version, and a link to older versions; the longer description sits under Details.
- **Done when:** Home, Settings, a competency page and the welcome page each show at most an agreed number of visible words at phone size, and the version shows on every page.
- **Tests:** a word budget per screen at 390 by 844, the version on every page, the About note, Settings opening section by section on a phone, and the suites that open Settings updated.

### V2 Goals
- **Status:** done (4.2)
- **Needs:** V1
- **Spec:**
  - **A Goals place** in the navigation, beside Home, Competencies, Journals and Settings.
  - **Kinds.** A subject grade; a competency (an I can statement to secure); a CCA skill; the student's own. Each kind offers presets to start from.
  - **Grades at Beatty.** G3: A1 to F9. G2: Grades 1 to 6. G1: A to D. The subject's level comes from the student's subjects and levels of demand.
  - **Where I am, where I am going.** The last result, and the target for the next result (which assessment, and when). The Log suggests a realistic target (one grade up) and a stretch (two up), and the student chooses.
  - **Steps and checkpoints.** Up to three steps (what I will do each week) and dated checkpoints, ticked when done.
  - **Private.** Goals stay on the device: never in what is shared, unless a later item lets the student share one.
  - **Kept safe.** Goals are in the backup, and a restore merges them with nothing doubled.
- **Done when:** a student sets a G3, a G2 and a G1 grade goal, a competency goal and a CCA goal from presets, sees the realistic and stretch suggestions, ticks a checkpoint, and the goals survive a backup and restore.
- **Tests:** the scales, the suggestions at the top and bottom of each scale, presets, checkpoints, privacy (not in the share payload), the backup merge, axe and the word budget.

### V3 Calendar
- **Status:** done (4.3)
- **Needs:** V2
- **Spec:**
  - **One calendar** inside Goals, with four views: week, month, list (what is coming up) and by goal.
  - **What it shows.** Goal checkpoints and next results; the days plans name (from D2); the student's own events (an assessment, a CCA event, something else), each with a date, an optional time and an optional goal.
  - **Reminders** go to the student's own calendar, one event at a time, as a calendar file (the Log cannot send notifications).
  - **School weeks.** Days show the term and week.
- **Done when:** a student adds an assessment linked to a goal, sees it in all four views with the goal's checkpoints and a plan's day, and adds it to their own calendar.
- **Tests:** the four views, items from each source, adding, editing and removing an event, the calendar file, the backup merge, axe and the word budget.

### V4 The goal coach
- **Status:** done (5.0)
- **Needs:** V2
- **Harman, 9 November:** the student chooses between a goal that matters to them and a SMART goal; the Log coaches through questions, with a limit, more than it suggests. Then: scaffolding and coaching questions only, with no "you should aim for".
- **Spec:**
  - **Two doors on New goal.** "Help me find a goal that matters to me", and "Help me make a goal SMART" for any goal already set. Setting it yourself stays.
  - **Questions with a limit.** At most five, one at a time, each with answer chips and room for the student's own words. Any can be skipped; "Draft my goal now" is always there; the coach never asks a sixth.
  - **The meaningful path** follows goal, reality, options, way forward: the area; why it matters; where you are now and where you want to get to; what got in the way; what you will try, and when.
  - **Asks before it suggests.** Each question opens with the student's own words; ideas come after, as "Or start from one of these". For a grade, the student names the result they want from the whole scale up from their last result; the Log then says how far that is ("B4 to B3: one grade up"), with no advice. What realistic and stretch mean sits under Details.
  - **The draft** comes from the answers with no AI, so the same answers give the same draft. It never sets a target the student did not name. It opens in the goal form for the student to change before setting.
  - **The SMART path** reads the goal's five letters (a named target; a measure; within reach; a why; a date) and asks one question for each open letter only. A big jump is met with a question ("C6 to A1 is 5 grades up. What would make it within reach?"): a first step the student names, or keep it and plan the steps.
  - **The why** shows on the goal's page, with the letters; "Make it SMART" shows only while a letter is open.
  - **Private.** The answers stay in the goal and the backup, never in what is shared. No praise for what is not there, and no "missed".
- **Done when:** a student answers five questions or fewer, sets the draft, and sees its why; and a goal with open letters becomes SMART by answering only those.
- **Tests:** t31: `smartCheck` and `draftGoal` (never a target the student did not name), the five question limit, skipping, Draft my goal now, the student naming the grade with no advice shown, the draft in the form, the SMART paths and the big jump, the icons, the words, the backup, axe.

### V5 Share a goal with a teacher
- **Status:** ready
- **Needs:** V4
- **Harman, 9 November:** a teacher responds to the student's goal only, at least for now.
- **Spec:** a student shares one goal with a teacher, coach or instructor, who responds with a note, through the share and reply already built (A3, A5). The teacher does not set or suggest a goal. The goal stays private until the student shares it.

### V6 The goal loop
- **Status:** done (5.1)
- **Needs:** V4
- **Why (the audit, 9 November):** goals sat beside the journals, not inside them. Goals work when progress is fed back (Locke and Latham), and if then plans for what might get in the way have the strongest evidence for follow through (Gollwitzer and Sheeran; Duckworth and colleagues with high school students).
- **Spec:**
  - **Steps checked back.** Each week, on the weekday a step names ("Every Tuesday: ...") or a week at a time from the day the goal was set, Home asks "Did you do it?": Yes, Partly or Not this week. The goal's page asks too, and shows the weeks so far as dots. An if then line is never checked back.
  - **The goal page leads with what the student will do,** then the grade, the why and the letters.
  - **An entry can name a goal.** A GROW or ACT entry has "For a goal (optional)"; Write about this goal starts one on the goal's subject or CCA. The goal's page lists its entries.
  - **A result opens a reflection.** "What helped? What will you change?" starts a GROW about the result, naming the goal.
  - **The coach plans for what might get in the way.** Question 4 asks what might get in the way next time, then "If that happens, then I will…"; the draft carries the if then line as a step.
  - **The form asks first.** Setting a grade goal yourself, the student names the result they want; the form says how far that is, with no advice, and what realistic and stretch mean sits under Details.
  - **Private.** The goal an entry names, and the weeks answered, stay on the device and in the backup, never in what is shared.
- **Done when:** a step set for Tuesday is asked about on Tuesday and its answer shows on the goal; an entry names a goal and is listed on it; a result opens a reflection; the coach's draft carries an if then line.
- **Tests:** t32; t29 and t31 for the form that asks first; the colour sweep and the route audit visit a goal with a step to check.

### P1 Pilot report
- **Status:** done (5.2)
- **Needs:** nothing
- **Harman, 9 November:** each form teacher's console shows their own count, and the pilot lead adds them up.
- **Spec:**
  - **The count.** Class grid, under the group filter: for each school week of the term so far, the students who shared an entry written that week, and how many of them got a reply that was sent (a drafted reply does not count). In a holiday, the term just ended.
  - **Copy for the pilot lead.** Plain text, counts only, never names: the teacher, the group, the term, then one line a week.
  - **Said under About these counts:** a student who shares with two teachers is counted by both, so the pilot lead's total counts exchanges, not separate students.
  - **Beyond the count** (see the README): a three question pulse at week 4, and a 20 minute think aloud with five students. No feelings data leaves the device.
- **Tests:** t33: the counts by week, sent replies only, the group filter, a holiday, the copy with no names, axe.

## S. Showing what is possible

### S1 The demo
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Addresses.** `demo/` is a landing page for staff, students and parents. `demo/student/` and `demo/teacher/` go straight in.
  - **People.** Sam Lee, a made up Sec 3 student with a term of entries across five subjects and Concert Band, notes from teachers and an entry half written. Mrs Goh, Sam's made up form teacher, with what eight students shared.
  - **Nothing saved.** The student view runs as a guest. The console opens the sample store, never the real sealed one, and skips the PIN only for that. A reload starts again.
  - **The tour.** A banner says it is a demo. An optional tour points at each feature and hands over to the other view.
  - **Fresh data.** `demo/make-demo.js` builds `assets/demo-data.js` with the app's own code; dates move forward to today when the demo opens.
- **Done when:** a teacher, a student or a parent can open one link and see what the Log does, without a log of their own.
- **Tests:** a real log and a real console untouched by the demo, both views loaded, every tour step, the landing links, and axe.

## A. Teacher access and sharing

### A1 Staff list
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Import.** In the console's Set up tab, a new card "School staff list" lets the pilot lead paste or upload a CSV with these columns:
    - name and school email;
    - subjects, each with its levels (for example `Mathematics: Sec 1, Sec 2`);
    - CCAs;
    - form class.
  - **Review before saving.** The console shows the parsed list for checking and editing: add, remove and correct a teacher. It flags rows with no email or an unknown subject, using the subject names in `school/beatty.json`.
  - **The school link.** The console makes one link: `index.html#/staff?s=` plus the list packed with the same codec as share links (`packCDL` in `assets/app.js`, `unpackCDL` to read).
  - **Copying it.** "Copy school link" puts it on the clipboard for Teams or SLS.
  - **On the student's side.** Opening the link stores the list on the device under the student's log (`db.staff`, with the date it was loaded), then shows "Your school's staff list is here" and goes Home. A newer link replaces an older list.
  - **Nothing in the repository.** No staff data goes in the repository or on the public site.
- **Done when:** a pasted CSV of 5 teachers becomes a link that, opened in the student app, leaves the same 5 teachers on the device, with bad rows flagged before the link is made.
- **Tests:** CSV parsing (quotes, commas inside quotes, blank lines), the flagged rows, and the link's round trip. Also: the list survives a reload; a newer link replaces it; axe on the new console card.

### A2 Pick your teachers
- **Status:** done
- **Needs:** A1
- **Spec:**
  - **At setup.** In `#/setup` ("My experiences") and in Settings, once a staff list is on the device, each chosen subject and the CCA gets a "Who teaches you?" select. It lists teachers from the list who teach that subject at the student's Sec level.
  - **Form teacher.** A "Form teacher" select lists everyone.
  - **Stored as adults.** Choices are stored as the student's adults (`me.shares.adults` and the group shapes in `assets/app.js`), each with name, email, role (subject teacher, CCA teacher, form teacher) and what they teach.
  - **Routing.** An entry about a subject or CCA now knows its teacher, through a helper `teacherFor(entry)` in `assets/app.js`.
  - **Without a staff list.** Setup works exactly as today and explains: "Ask your teacher for the school link to pick your teachers."
- **Done when:** a student with three subjects and a CCA picks four teachers and a form teacher in under a minute on a phone, and each new entry resolves to the right teacher.
- **Tests:** the select filtering by subject and level, `teacherFor` across subjects and CCA, changing a teacher in Settings, no list present, and axe.

### A3 Share to the right teacher
- **Status:** done
- **Needs:** A2
- **Spec:**
  - **The entry's Share.** Share on an entry defaults to that entry's teacher from A2. The student can still choose another adult.
  - **Teams.** "Open Teams chat" opens a chat with that teacher's email and the link ready (the existing `#dTeams` flow). "Copy link" and "I sent it" stay.
  - **Bundling.** On `#/sharing`, "Send n new" works per teacher and bundles that teacher's new entries in one link.
  - **The form teacher.** They get only the sections the student turns on for them; nothing is on by default.
  - **Reuse.** Use `packCDL`, `senderInfo`, the sharing sections and the "Send to" dialog. Do not build a second sharing path.
- **Done when:** a Chemistry entry offers Ms Lim first, and three new Chemistry entries go to her in one link. The form teacher receives nothing until the student turns a section on.
- **Tests:** the default adult per entry, the bundle contents per teacher, the form teacher's default, the Teams link's `users` and `message`, and the console opening the link with all items.

### A4 Console PIN
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Setting it.** On first open, the console asks the teacher to set a 4 to 6 digit PIN.
  - **Asking for it.** It asks again on every open, and after 10 minutes without use.
  - **Encryption.** The console store (`e21cclog.teacher`) is encrypted with a key derived from the PIN (WebCrypto PBKDF2 with a stored salt and many iterations, then AES GCM). On a borrowed device, the stored data shows nothing readable.
  - **Wrong PINs.** They say so. After 5 wrong tries, a 30 second pause.
  - **Forgotten PIN.** "Forgot PIN" offers to clear the console after a clear warning to back it up first. It cannot be recovered; say so.
  - **Existing data.** A console with data and no PIN asks for one and encrypts what is there.
  - **The flows still work.** The share link flow (`#/in?p=`) asks for the PIN first, then adds the items.
- **Done when:** with a PIN set, `localStorage` holds no readable student text, and the console opens only with the right PIN.
- **Tests:**
  - encrypt and decrypt round trip;
  - wrong PIN, the pause, and forgot PIN clearing;
  - the idle lock (use a short test interval);
  - a share link while locked, and existing data migrated;
  - axe on the PIN screen.

### A5 Reply in one tap
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Quick replies.** In the console reader, each shared entry offers three replies in a teacher's voice ("Seen. Thank you for sharing this.", "Clear thinking here. Keep going.", "Let’s talk about this next lesson.") and a line of the teacher's own. One tap readies a note on the whole entry, using the existing margin notes.
  - **Replies to send.** At the top of the Inbox, every student with replies waiting, each with one "Send in Teams" button: a Teams chat to the student with one link for all their replies. The tap marks them sent; sending again is harmless, since the student's log ignores a note it already has.
  - **Waiting for a reply.** The Inbox can be ordered to show the entries no one has answered yet, oldest first.
  - **The student's Home.** Unread notes come first, as a "From your teachers" card: who wrote, on which entry, and the words. Open the entry, or mark it read there.
  - **Reuse.** The note link (`#/note?n=`), `sendNotes`, `pendingNotes` and the student's `importNoteLink`. Notes still go one student at a time, never a class bundle.
- **Done when:** a teacher answers five students in under two minutes, and each student sees the reply on Home the moment the link opens.
- **Tests:** a quick reply readied and removable, the own line, Replies to send with the right Teams address and link, sent after the tap, Waiting for a reply, the student's Home card and marking it read, and axe on both.

## B. Saved state

### B1 Resume where I left off
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Remembering.** The app remembers the last page and scroll position per log, under the log's own small key on this device, so remembering a place never rewrites the log.
  - **On open.** On open, or after the PIN, it returns there.
  - **A draft in progress.** When a draft exists, Home shows one card at the top: "Carry on with your Geography GROW", with Continue and Not now.
  - **What it never does.** It never jumps into the composer by itself.
- **Done when:** a student closes the tab mid entry, opens the Log again, and is one tap from their half written entry, with nothing lost.
- **Tests:** last page restored, scroll restored on a long page, the draft card and both buttons, and no card without a draft.

### B2 Backup and restore
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **One tap backup.** One tap "Back up my log" uses the share sheet where it exists (`navigator.share` with a file), so an iPad can save to Files or OneDrive. Otherwise it downloads the file.
  - **What it carries.** The backup includes drafts.
  - **Restore.** "Bring my log from a backup" on the welcome page and in Settings restores from the file. When a log with that name exists, it offers to add the newer entries rather than replace.
  - **Reminders.** They say when the last backup was, and stop once a backup is newer than the last entry.
- **Done when:** a log backed up on one device and restored on another has every entry and draft, and a second restore adds nothing twice.
- **Tests:** the backup file contents, a restore into an empty browser, merging into an existing log with no duplicates, and the reminder timing.

## C. Coaching (offline; the AI coach stays off for students)

### C1 Sharpen the reflection
- **Status:** ready
- **Needs:** nothing
- **Spec:**
  - **Placing the writing.** After Log it, the coach places the entry on the pilot's four step rubric:
    1. describes;
    2. explains;
    3. connects to a competency;
    4. plans a change.
  - **How it decides.** It uses the existing offline coach signals (`assets/core.js`: the learner profile, the competency evidence and the plan checks).
  - **What the student sees.** Where the writing sits, in plain words, and one move up, as a question or a sentence starter (for example "You said what happened. Now say why it worked.").
  - **Who sees it.** The student only. The step is not shown to teachers or used in levels.
- **Done when:** a golden set of at least 20 short entries, written to sit at known steps, is placed correctly at least 85% of the time, and every move up is one sentence.
- **Tests:** a golden set file and checker in the style of `t10`, the card on the entry page, and its absence from share payloads.

### C2 Remember across entries
- **Status:** ready
- **Needs:** C1
- **Spec:**
  - **Noticing.** The coach looks across the student's entries for the same habit or plan in different subjects. It uses the competency evidence and plan text already stored.
  - **Saying so.** At most one connection per entry, shown under the coach's notes (for example "Same habit as your Maths entry on 29 Oct: checking your working before you hand it in.").
  - **Linking.** The connection links to the other entry.
- **Done when:** a seeded log with a planning habit in Maths and Chemistry shows the connection on the newer entry, and a log with nothing in common shows none.
- **Tests:** connections found and not found, at most one per entry, and the link opening the other entry.

### C3 Fit the writer
- **Status:** ready
- **Needs:** C1
- **Spec:**
  - **The writer profile.** It comes from recent entries (length, sentences per answer, how often they are stuck) and the student's levels of demand.
  - **Short writers and G1 students.** They get shorter frames, sentence starters ready to tap, and a tip about dictation on the iPad keyboard.
  - **Confident writers.** They get a harder probe after Log it.
  - **Changing it.** The student can switch in Settings between "Give me more help" and "Push me harder".
- **Done when:** the same question shows starters for a short writer and a harder probe for a long writer, and the student's setting overrides both.
- **Tests:** profile from seeded logs, help per profile, the setting, and no change for a new log until it has three entries.

## D. Nudges (no pressure, no scoreboard)

### D1 Calendar reminder
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Making it.** In Settings (Weekly reminder), reached from Home's What next by "Remind me each week", the student picks a day and time. It then gives a weekly repeating calendar event as an `.ics` file, through the share sheet or a download.
  - **The event.** It is titled "Write a GROW in your E21CC Log" and links to the Log.
  - **What the app does not do.** It cannot send notifications itself; say so plainly.
- **Done when:** the file imports into iPad Calendar as a weekly event at the chosen time.
- **Tests:** the `.ics` text (RRULE weekly, the time zone `Asia/Singapore`, the title and link) for several day and time choices.

### D2 If then plans, checked back
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Reading the plan.** When a plan names a day or time ("on Thursday", "tomorrow after CCA", "next Monday"), it is read into a check date.
  - **Checking back.** On or after that day, Home's What next asks "Did you do it?" with Yes, Partly and Not yet. This joins the follow through that exists.
  - **Plans without a date.** They are checked seven days after they were written. (Before D2, Home showed the plan to tick straight away.)
  - **Not yet.** It asks again in three days. A plan is asked about for up to three weeks after its day, then left quietly.
- **Done when:** a plan for Thursday written on Monday is asked about on Thursday, not before, and its answer counts in "Plans you followed through".
- **Tests:** date reading for at least 10 phrasings (including none), the check day, and the answer recorded.

### D3 Gentle prompts when the app opens
- **Status:** done
- **Needs:** D2
- **Spec:**
  - **One prompt per open.** At most one prompt each time the app opens, on Home, rotating among:
    - a plan that is due;
    - a statement almost secured;
    - a subject or CCA not written about this term.
  - **Wording.** Plain and kind, never "you missed" or "you have not".
  - **Dismissing.** Not now puts that kind of prompt aside for a week. Once a prompt is answered or put aside, nothing takes its place until the next open.
  - **No repeats.** While a prompt shows a plan or a statement, What next does not list it again.
- **Done when:** a seeded log sees a different single prompt on each of three opens, and a dismissed prompt does not return within a week.
- **Tests:** the rotation, the dismiss rule, the wording scan (no missed or have not), and no prompt when nothing is due.

### D4 Rhythm and milestones
- **Status:** done
- **Needs:** nothing
- **Spec:**
  - **Rhythm.** On Home, one dot per week of this term, filled when the student wrote that week. There is no count of weeks in a row, nothing that resets, and no message about a missed week.
  - **Milestones.** These are private and unannounced. They appear quietly when reached, and are kept in "My milestones" in Settings:
    - first entry;
    - first secured statement;
    - a competency shown in two subjects;
    - a plan followed through;
    - an ACT that led to a change.
  - **What they are not.** No points, no ranking, and nothing shared or shown to teachers.
- **Done when:** a seeded term shows the right dots, and each milestone appears once, at the moment it is reached.
- **Tests:** dots per week across a term boundary, each milestone's trigger, the absence of streak and missed wording, and none in share payloads.

## E. Regulation and scenarios (inside the Log, private, never shared)

### E1 Check in space and safeguarding
- **Status:** ready
- **Needs:** nothing
- **Spec:**
  - **The space.** A new private area, "Check in" (route `#/feel`), reached from Home and the navigation.
  - **Where its data lives.** Inside the student's log, under `checkins`, and kept out of every sharing payload, every console view and the class grid. A test proves this.
  - **The support card.** After three check ins in a row in the lowest band, it shows gently with "Talk to someone".
    - It reads contacts from `school/beatty.json` under `support`.
    - Until Harman supplies verified contacts, it says "Talk to your form teacher or the school counsellor", with no phone numbers. Never invent contacts.
  - **No reporting.** Nothing is ever sent or reported automatically.
- **Done when:** the area exists with an empty state, the support card appears on the third low check in and not before, and no check in data appears in any share or export a teacher can read.
- **Tests:** the privacy check across share links, the console and exports; the support card rule; and the empty state.

### E2 Name the feeling
- **Status:** ready
- **Needs:** E1
- **Spec:**
  - **The grid.** A quick check in on a grid of energy (low to high) and pleasantness (unpleasant to pleasant). It must be generic: not a copy of any branded programme's chart, names or colours.
  - **Finding the word.** Then "Find a more exact word" offers words for that part of the grid.
  - **Saving.** The check in saves with an optional line of why.
  - **Keyboard and screen readers.** The grid has its own keyboard and screen reader path (two selects, or arrow keys with labels).
- **Done when:** a student can check in with two taps and a word, by touch or keyboard, and see it in their check ins.
- **Tests:** saving by touch and keyboard, the word sets per region, and axe.

### E3 Try a strategy
- **Status:** ready
- **Needs:** E1
- **Spec:** three short guided strategies, each ending with "Did it help?" (Yes, A little, No), which is saved with the check in.
  - **A breathing pacer.** It stays still, with step text, when reduced motion is on.
  - **Reframe a thought.** What happened, the thought, and another way to see it.
  - **Grounding.** Five things you see, four you can touch, and so on.
- **Done when:** each strategy runs start to finish on a phone and its answer is saved.
- **Tests:** each flow, the reduced motion version of the pacer, the saved answers, and axe.

### E4 Patterns over time
- **Status:** ready
- **Needs:** E2, E3
- **Spec:**
  - **A private view of the student's own check ins.** Energy and pleasantness by weekday and time of day, over the term, and the strategies that helped most.
  - **Wording.** Plain sentences such as "Mondays tend to be lower energy", shown only with enough data (at least 8 check ins).
  - **No diagnosis language.**
- **Done when:** a seeded month of check ins shows correct patterns, and fewer than 8 show "Check in a few more times to see patterns".
- **Tests:** the pattern sentences from seeded data, the threshold, and the wording scan.

### E5a Plan ahead
- **Status:** ready
- **Needs:** nothing
- **Spec:**
  - **The scenarios space.** A new "Scenarios" space where the learner picks one of three kinds: Plan ahead (this item), Dilemmas (E5b) and Futures (E5c).
  - **Plan ahead.** For a coming situation (an exam, a match, a talk):
    - what might happen;
    - how I might feel;
    - what I will do if it goes well;
    - what I will do if it goes wrong.
  - **Checking back.** It is checked back after the date, like Watch: "How did it go? Did your plan help?"
- **Done when:** a student plans ahead for a dated situation and is asked how it went on or after that date.
- **Tests:** the flow, the check back date, and the answer saved.

### E5b Dilemma cards
- **Status:** ready
- **Needs:** E5a
- **Spec:**
  - **The cards.** Twelve made up dilemmas for Sec 1 to 4 school life (a friend asks to copy your work, a teammate blames you, a group member does nothing, and so on).
  - **Playing a card.** Each card offers three or four choices, shows a likely consequence of the one picked, and asks for one line of reflection.
  - **As evidence.** A reflection can back self and others statements as evidence only.
  - **Review.** The card text is in a JSON file for Harman's review in the pull request.
- **Done when:** all twelve cards play through, and a reflection can be kept as evidence.
- **Tests:** every card's choices and consequences, the saved reflection, and the evidence link.

### E5c Futures
- **Status:** ready
- **Needs:** E5a
- **Spec:**
  - **Who sees it.** Sec 3 and up only.
  - **Prompts.** Prompts on possible futures (work, Singapore in 2040, a changing world), and what I might need to learn and how I would prepare.
  - **Ties.** To adaptive thinking and global awareness statements as evidence.
- **Done when:** Sec 3 and above see Futures and can save a response; Sec 1 and 2 do not see it.
- **Tests:** level gating, saving, and the evidence link.

## F. Microsoft 365 (after ICT answers)

### F1 Teacher sign in
- **Status:** blocked (waiting on ICT, see above)
- **Spec:** the console signs in with the teacher's school Microsoft account and reads their Forms responses through Microsoft Graph, so there is no pasting.

### F2 Student sign in and OneDrive backup
- **Status:** blocked (waiting on ICT, see above)
- **Spec:** students sign in with their school Microsoft account, and the Log backs up to their own OneDrive automatically.
