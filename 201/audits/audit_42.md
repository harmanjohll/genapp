# Audit 42: after v0.36 to v0.42

Date: 14 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the keen early adopter, a Vice Principal already ahead, since this round built the course's first assessment and asks whether it holds a strong leader's attention. Audit 07 led with the facilitator, audit 14 with the data officer, audit 21 with the teacher on the receiving end, audit 28 with the accessibility user and audit 35 with the time poor sceptic; the future maintainer leads audit 49.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 35:

- ask first slides in every deck (v0.36);
- what is new on the review list, and reading times (v0.37);
- the run sheet opening at the day in hand (v0.38);
- a knowledge check for each move, with every try kept (v0.39);
- Your record, with a download (v0.40);
- three toy problems, scored and kept (v0.41);
- four pictures that build a step at a time, and the app's own schema (v0.42).

We also checked what became of audit 35's fixes.

Evidence:

- The check suite: All 2381 PASS on v0.42, in 422 seconds.
- Measures at 390 pixels wide, on 14 Dec 2026: Today, the menu, the checks, the toy problems, Your record, the pictures and the review list.
- What Today offers the day after a session, for the coffee chats on 15 Jan 2027 and the full days on 24 Feb 2027.
- A count of the questions and toy problems, and where each one's answer is taught.
- The review list, and the Status line of every content file.
- Harman's own words on 14 Dec: "Load more content, exercises, toy problems, ideas, schematics, schema, visuals, animations, assessment. Ensure assessment can be traced (like Coursera)."

## Audit 35, followed up

| Audit 35 asked | Where it stands |
|---|---|
| 1. Harman's review (F20), with reading times (F44) | Reading times are live (v0.37). The review has not started: 28 pages are drafts, from 24, and none is approved. |
| 2. Switch on the checks on GitHub (F30) | Closed by decision 50. GitHub Actions is disabled for Harman's account, and the full checks run before every merge instead. |
| 3. Ask first in the decks a leader meets first (F43) | Done in v0.36. Every deck now asks first at least once, and a check holds it. |
| 4. What is new on the review list (F43) | Done in v0.37, with a Try it link for each version. |
| 5. The run sheet opens at the day in hand (F45) | Done in v0.38. Day 2 comes to 2218 pixels, from 5392. |
| Stop adding to Today | Held. Today on 14 Dec is 8 things to tap and 128 words. |
| Keep to no new decks | Held. |
| Venue wifi rehearsal (F3); VoiceOver and TalkBack (F12) | Not yet. Both are Harman's. |

v0.39 to v0.42 were kept free for Harman's review; with the review not started, they went to what he asked for on 14 Dec instead.

## What works

- Assessment now traces both ways, as Harman asked. Each of the 25 questions, and each of the three toy problems, links back to the slide that teaches it, and each try is kept with its date, time, score and answers. Your record gathers it with the practice tasks, plans and showcase cards, 18 things in all, and a download holds the same lines with none of what a leader wrote.
- Each answer says why, and each wrong option says why it misses, in the 101's own pattern.
- The pictures teach nothing the slides do not: their words come from move 1 and move 3, and each links back. On a phone that asks for less motion, they fade and nothing moves, and the checks hold that.
- The app's schema is public to the leader. What does this app keep? names every key it saves, whether any of it leaves, and what this phone holds now, and a check fails the build if a key goes unnamed. Writing it found two gaps, both closed: Start afresh did not name the record it was clearing, and a phone holding only a record could not make a backup.
- Today stayed as it was. The checks, the toys, the record and the pictures load only when opened, so Today's first load is 241 KB, under the 250 KB line.

## Findings by archetype

Findings are numbered on from audit 35, which ended at F45.

### 1. The keen early adopter (lead)

Works: a keen VP now has 25 questions, three toy problems and four pictures beyond the slides, with a record to show for them. The pictures reward a second look, since the loop shows where the check sits and what happens when it fails.

- F46. The assessment tests recall, so a keen leader will ace it on the first try.
  - All 28 toy items come from lines in the slides and the practice tasks, and so do 21 of the 25 questions; the other four come from the 101. A VP who sat the session can score full marks on a first try, and learn nothing new from it.
  - Harman asked for assessment like Coursera's. Ours so far is all quiz: nothing yet asks a leader to use an idea on material they have not met.
  - Fix: one harder toy problem for each move, on material the slides do not hold. Move 3 has one ready to build: an agent's summary of the made up staff survey, with slips planted against the counts the practice task already gives (meetings 26, the car park dropped at two, the photocopier kept at three).
- F27 is still open. Go further lines on the practice tasks wait on Harman's review of the tasks.
- Moves 2, 4 and 5 have no toy problem. Their checks hold good material for one each, such as which connector a task needs and whether an agent gets edit rights (move 4).

### 2. The time poor sceptic

Works: Today is unchanged at 8 taps and 128 words on 14 Dec. The day after a session, it offers that move's practice task first.

- F47. The checks are two taps from Today, and only for a leader who does the practice task first.
  - On 15 Jan 2027, after Chat 1, Today offers the practice task for move 1, the calendar, the plans, the schedule and the course.
  - The check sits at the end of the practice task, so a leader who skips the task never meets it. The toy problems, the record and the pictures are reached from the menu, now 18 things to tap, and from the move cards.
  - Fix: once a move's practice task is marked as tried, Today's line for it becomes Check yourself on move N, in its place. That replaces a line, as audit 35 asked, and adds nothing.

### 3. The data and security officer

Works: the new keys hold no name and nothing about anyone else: the answers picked, the score and the date. The record shows counts and dates, never writing. The schema list and its check answer the officer's first question, what is stored and where, on the phone itself.

- F48. A record of scores invites appraisal creep.
  - Decision 51 holds the cohort view and a verifiable certificate for Harman, since both need the server and both touch data.
  - Once scores leave a phone, a supervisor could ask for them, which would put the course inside appraisal by the back door.
  - Fix: before any server work on scores, Harman decides three things and we log them: totals only, never names; no total for a group smaller than five; and a line on every such screen that the scores are not for appraisal.
- F19 is unchanged. The relay is still the public test broker, and waits on the Cloudflare move.

### 4. The facilitator running the room

Works: the run sheet opens at the day in hand. The pictures work on a laptop at `#/diagrams`.

- F49. The pictures cannot reach the big screen. The screen view shows slides only, and the loop and the layers belong on move 3's slides 4 and 5, where the room meets them.
  - Fix: a Picture line on a slide, such as `Picture: loop`, which draws the picture on the slide, on the big screen and on every phone, and steps it with the slide.

### 5. The accessibility user

Works: every new screen passes axe at both sizes. Each picture has words for a screen reader, its caption speaks each step as it changes, and Every step in words lists them all. The lines of the letter are 48 pixels tall, as every tap target is.

- In a sort, the verdict says only Not quite, and the right bin is named by the pill on it and by the why. That reads well with a screen reader, though F12 has not tested it.
- F12 is still open, now with four more kinds of screen: the checks, the toys, the record and the pictures.

### 6. The teacher on the receiving end

Works: the letter toy practises the check a teacher hopes their leader makes before a letter reaches parents, and the data line picture is one a leader can show a department.

- Nothing new against this archetype.

### 7. The future maintainer

Works: the tries for the checks and the toys share one module, so the backup, the record and Start afresh read both the same way. Every content format is in `content/README.md`, and the schema check ties the content to the code.

- F50. The checks screens and the toy screens repeat each other: the list, the tries table, the result and the look back. A third scored kind would copy them again. Fix: one module for scored screens, before a third kind is built.
- The suite is 2595 lines and runs 2381 checks, from 2088, in 422 seconds, from 376. Still fine for one run per pull request.

## Top five fixes, ranked

1. Harman's review, starting with the 14 pages needed by 14 Jan 2027, 31 days from now (F20). Three of the new files (the checks, the toys and the pictures) wait on him as well, each with its questions on the review list.
2. Today offers each move's check once its practice task is tried, in place of that line (F47).
3. One harder toy problem for each move, starting with the agent's survey summary for move 3 (F46).
4. A Picture line for slides, so the room sees the loop and the layers on the big screen (F49).
5. Harman's three calls on scores before any server work: totals only, no group under five, and never for appraisal (F48).

## What to stop

- Stop adding new kinds of screen. The next iterations deepen what is there, in the toys and in the slides, before anything new joins the menu.
- Stop writing questions that restate a slide line word for word. A new question asks a leader to use the idea.
- Keep to no new decks, and to nothing more on Today.

## Writing rules check

- The checks scan every Markdown file and every rendered screen, pictures and downloads included, for hyphens, dashes and banned words. They found nothing on v0.42.
- Read by hand: the new pages use questions as titles, and the pictures use only the 101's hawker images (the recipe card and the line to the suppliers). No forced doublets and no heavy emphasis.
- The scan cannot judge voice, and 28 pages have not met Harman's ear. That is F20 again.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.43 | Today offers each move's check once its practice task is tried (F47) | A leader with ten minutes the week after a session |
| v0.44 | A Picture line for slides, starting with move 3's loop and layers (F49) | A room of 80 meeting the loop on the big screen |
| v0.45 | Harder toy problems: the agent's survey summary for move 3, then moves 2, 4 and 5 (F46) | A keen VP who aced the first try |
| v0.46 | Kept free for what Harman's review asks for | The course in his voice |
| v0.47 | Kept free for his review, or Go further lines once he approves the practice tasks (F27) | A keen VP who finished every task |
| v0.48 | One module for the scored screens (F50) | Whoever adds the next kind of assessment |
| v0.49 | The Cloudflare move, if Harman can set it up; if not, kept free | A cohort board, and the relay off the test broker (F19) |

Then audit 49, led by the future maintainer.
