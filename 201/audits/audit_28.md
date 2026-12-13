# Audit 28: after v0.22 to v0.28

Date: 13 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the accessibility user. Harman has asked for questions before content, with motion on the multiple choice, so the next build changes what a leader with older eyes or a screen reader meets on every slide. Audit 07 led with the facilitator, audit 14 with the data officer and audit 21 with the teacher on the receiving end.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 21:

- the review list (v0.22);
- the slide that hears back from school, in decks 2 to 5 (v0.23);
- a thinner Today and a grouped menu (v0.24);
- the room's small fixes (v0.25);
- slides for the opening chat and the showcases (v0.26, v0.27);
- Start afresh (v0.28).

We also checked what became of audit 21's fixes.

Evidence:

- The check suite: All 1943 PASS on v0.28, in 352 seconds.
- Measures at 390 pixels wide: Today on Day 1, the menu and the review list.
- The bytes every leader loads before they tap anything, file by file.
- A count of slides and timed minutes in each deck.
- The review list read on 13 Dec 2026, grouped by the date each page is first needed.
- GitHub's record of checks on the merge of v0.28 to `main` (8e56e43).
- A read of the code and the content.

## Audit 21, followed up

| Audit 21 asked | Where it stands |
|---|---|
| 1. A review list for Harman (F20) | Built in v0.22. The review itself has not started: 21 drafts and 1 approved page, from 19 and 1. See F20 below. |
| 2. Switch on the checks on GitHub (F30) | Still open. The merge of v0.28 shows 0 check runs. |
| 3. Hear back from school (F31) | Done in v0.23, for decks 2 to 5. Whether move 1 gets the slide is Harman's call. |
| 4. A run sheet for each format (F34) | Waiting on Harman's call on the shape of a full day (decision 39). |
| 5. Thin Today, group the menu, Keep your work safe in it (F21, F22, F33) | Done in v0.24. Today on Day 1 is 8 things to tap and 136 words. |
| The room's small fixes (F35 to F38, F14) | Done in v0.25 |
| Stop adding decks | Bent once, by decision 41, for the opening chat and the showcases, the two sessions in the schedule with no slides at all |
| Venue wifi rehearsal (F3); VoiceOver and TalkBack (F12) | Not yet. Both are Harman's. |

## What works

- Every session in the schedule now has slides: the opening, moves 1 to 5 and the showcase.
- Decks 2 to 5 open by hearing what happened at school, with a poll whose last answer lets a leader say they have not tried it yet.
- axe finds nothing on any screen the checks open, at two sizes, and now also while a timer runs, while the table map shows, and while Start afresh asks to confirm.
- Start afresh clears only this app's own saved state, and only after a second tap. It offers a backup first, and asks a facilitator to close a running room first. A leader who borrows a school iPad can now leave nothing behind on it.
- The crawl's cap sizes itself, so v0.26 to v0.28 added screens and decks without anyone raising it by hand.
- Nothing new leaves the phone in v0.22 to v0.28. The review list reads the same public files the app already reads.

## Findings by archetype

Findings are numbered on from audit 21, which ended at F38.

### 1. The accessibility user (lead)

Works: the slide title is spoken with the room's status each time the facilitator moves on (`#live-status`), so a phone with a screen reader keeps up without moving focus. Every result bar has its count and share as text beside it. The app turns off all motion when a phone asks for less of it (`app.css`, the reduced motion rule).

- F39. Results arrive in silence on a phone.
  - When the facilitator shows results, the phone fills `#room-results` with the bars. Nothing announces it, so a leader using VoiceOver or TalkBack does not know the room's answers are there unless they go looking.
  - Ask first slides will add a second silent change, the answer itself.
  - Fix: a polite status line on the phone that says the results are showing, and, on an ask first slide, what the answer is. Ship it with the ask first slides.
- F40. Motion must never carry meaning on its own.
  - Harman asked for animation on multiple choice. Motion can help a room see a result land; it can also distract, and some leaders turn it off.
  - Fix, for v0.29: every animation short (under a second) and gentle, with no flashing; the right answer named in words (a tag that says The answer) as well as by colour and motion; and nothing that moves when a phone asks for reduced motion. The checks should confirm the last of these.
- F28 again. Every leader now loads 236 KB before tapping anything, from 203 KB at audit 21, against the 250 KB line. The largest single file is `assets/live.js`, at 45 KB, and most screens never use it. On a weak connection in a hall, that is the wait before Today appears. Fix: load the live room only when a live screen opens, as the PowerPoint code already does.
- F12 is still open. VoiceOver and TalkBack have not met the calendar's reminders, the showcase form, Keep your work safe, the review list or Start afresh.

### 2. The time poor sceptic

Works: Today on a session day holds what helps in the room, and the menu sits in three groups.

- F20 has grown again, and now has a date on it.
  - 21 of 22 pages are drafts. Only the move 1 slides are approved.
  - 13 of them are first needed on 14 Jan 2027, at the opening chat, 32 days from now: the schedule, the course and its five pages, the moves, the words, the journal, the plans and the examples. That is a page every two or three days from today.
  - Nothing built since audit 21 has made the review itself any shorter.
- F41. The review list runs to 8841 pixels on a phone, about ten screens. A reviewer with ten minutes between meetings meets all 21 pages at once. Fix: show the next date's pages in full and fold the later dates, so a sitting starts and ends on one screen.
- The menu grew to 1861 pixels with Start afresh, from 1762. It still fits its three groups, and each description is one line.

### 3. The facilitator running the room

Works: the console links the review list and Start afresh, so a rehearsal can begin from a clean phone. Each deck after the first hears back from school before it moves on.

- F34 is unchanged, and has grown with the two new decks. How a full day runs is still Harman's call.

  | Deck | Slides | Timed minutes |
  |---|---|---|
  | Opening | 12 | 25 |
  | Move 1 | 10 | 17 |
  | Move 2 | 12 | 25 |
  | Move 3 | 13 | 35 |
  | Move 4 | 13 | 35 |
  | Move 5 | 12 | 45 |
  | Showcase | 10 | 85 |

  The showcase gives 85 of its 120 minutes to timed work, which leaves 35 for ten slides, two polls and the move between circles. That is tight, and only a room will tell us.
- F3 is still open: no rehearsal on a venue's wifi yet.

### 4. The data and security officer

Works:

- Start afresh removes only keys under the app's own prefix, since genapp's other apps share this address, and opening any address clears nothing. Decision 43 records it.
- The reset tells the leader plainly that results a room has counted stay with the room, as anonymous counts on the console's phone.

- F19 is unchanged. The relay is still the public test broker, and waits on the Cloudflare move.

### 5. The teacher on the receiving end

Works: the slide that hears back from school (v0.23) asks what the person on the other end said, by role. The showcase asks where builds broke, which is where a teacher's extra load would show.

- Nothing new. Whether move 1 gets the same slide waits on Harman.

### 6. The keen early adopter

Works: the opening and the showcase give a keen VP a frame for the whole course and a stage for their build.

- F27 is still open. Go further lines on the practice tasks wait on Harman's review of the tasks. The ask first questions in v0.29 give a keen leader something to test themselves on before each finding.

### 7. The future maintainer

Works: decisions 36 to 43 record every call since audit 21, and `content/review.md` cannot fall behind, since the checks fail any content page it leaves out.

- F30, for the fourth audit running. GitHub runs no checks on `main`, and 21 drafts are about to be edited from a phone. Fix: Settings, then Actions, then General, then allow actions. About two minutes, and only Harman can do it.
- F42. The crawl's cap counts the slides in the move decks only. The opening and the showcase add 22 slides it does not count; the spare 100 hides it for now. Fix: count every deck the slide list names.
- The checks take 352 seconds, from 288 at audit 21. That is fine for one run per pull request, and worth watching.

## Top five fixes, ranked

1. Harman's review, starting with the 13 pages needed by 14 Jan 2027 (F20), with the review list folded by date so each sitting fits one screen (F41).
2. Switch on the checks on GitHub (F30). Harman's, about two minutes.
3. Harman's three calls: the shape of a full day (F34), the hear back slide for move 1, and whether day 90 has its own showcase slides.
4. Questions before content, as Harman asked, with results and answers announced on phones (F39) and motion that never carries meaning alone (F40).
5. Load the live room only when it opens (F28), before the start passes 250 KB.

## What to stop

- Stop adding decks. Every session in the schedule now has slides. New content waits for Harman's review or his calls.
- Stop growing what every leader loads at the start. Anything new for the room or the facilitator loads when it opens.
- Stop adding to the menu unless something comes out of it.

## Writing rules check

- The checks scan every Markdown file and every rendered screen for hyphens, dashes and banned words. They found nothing on v0.28.
- Read by hand: no forced doublets and no heavy emphasis. The opening and showcase slides use questions as pivots in their titles.
- The scan cannot judge voice, and 21 pages have not met Harman's ear. That is F20 again.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.29 | Questions before content, as Harman asked: ask first slides in moves 2 to 5, with the answer held back until the room has had its say, results and answers announced on phones (F39), motion on the bars and the answer under the rules in F40; and the crawl's cap counting every deck (F42) | A leader guessing before the finding lands, and a leader with a screen reader hearing it land |
| v0.30 | The live room loads only when it opens (F28) | A leader on a weak connection, waiting for Today |
| v0.31 | The review list folded by date (F41) | Harman with ten minutes between meetings |
| v0.32 | A run sheet for each format, once Harman has shaped the day (F34) | Day 3, 8.30am to 4.30pm |
| v0.33 | Kept free for Harman's calls on move 1 and day 90 | A leader back at Chat 2 with a story |
| v0.34 | Kept free for what Harman's review asks for | The course in his voice |
| v0.35 | Go further lines on the practice tasks, once he has approved them (F27) | A keen VP who finished every task |

The Cloudflare move still takes the next free slot as soon as Harman can set it up. Then audit 35.
