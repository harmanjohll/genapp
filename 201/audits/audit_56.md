# Audit 56: after v0.50 to v0.56

Date: 14 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the facilitator running the room, Harman with 80 leaders live, since the first session is 31 days away and this round added more for leaders to do between sessions than in them. Audit 07 led with the facilitator, then the data officer, the teacher on the receiving end, the accessibility user, the time poor sceptic, the keen early adopter and the future maintainer; the data and security officer leads audit 63.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 49:

- the review list names any line in a content file that the app could not read (v0.50);
- how a change goes live, in `MAINTAIN.md`, with the release script beside the checks (v0.51);
- one helper in the suite for moving between screens, and one way to load a screen when first opened (v0.52);
- a toy problem on the 101's clear breach read (v0.53);
- a certificate of completion, made on the phone from the record (v0.54);
- a case in every knowledge check (v0.55);
- a seventh picture, for the day the data line is crossed (v0.56).

We also checked what became of audit 49's fixes.

Evidence:

- The check suite: All 2469 PASS on v0.56, in about eight minutes, with 90 moves between screens that each wait for the new screen to draw.
- The code: 27 modules and 6329 lines of JavaScript, 849 lines of CSS, and a suite of 2912 lines in one file.
- What Today loads before a tap on a session day, run by run: 206 KB at v0.49, 209 KB from v0.51, and 212 KB from v0.54, against our line of 250 KB.
- The live room with 101 simulated phones on a local relay, in six runs this round: results reach every phone with a p95 of 39 to 58 ms, and the next slide 34 to 53 ms. A phone that drops and rejoins catches up in about 35 ms in half the runs, and about 355 ms in the other half.
- Every deck and the run sheet, searched for any pointer to the knowledge checks, the toy problems, the record or the certificate.
- The review list as Harman meets it: 27 pages to review and 0 approved; the 14 needed by Thu 14 Jan 2027 take about 29 minutes to read.
- Harman's own words, sent again on 14 Dec: "Keep building. I'll test later. Load more content, exercises, toy problems, ideas, schematics, schema, visuals, animations, assessment. Ensure assessment can be traced (like Coursera)."

## Audit 49, followed up

| Audit 49 asked | Where it stands |
|---|---|
| 1. Harman's review, starting with the 14 pages needed by 14 Jan 2027 (F20) | Not started. 27 pages to review, none approved; the 14 needed first take about 29 minutes. The date is 31 days away. |
| 2. Content that does not read says so, on the review list (F51) | Done in v0.50. The review list reads 13 pages as their screens do, and the checks plant a broken line in each format to prove it is found. |
| 3. How a change goes live, written in the repo (F52) | Done in v0.51. `MAINTAIN.md` gives both paths, and `tools/ship.sh` shipped every version since, v0.51 to v0.56, with no step by hand. |
| 4. One helper in the suite for moving between screens (F53) | Done in v0.52. All 90 moves go through it, a check fails on any that does not, and no false alarm has come back. F54 closed with it: the toy problems, the pictures and the live room load through `lazy()`, and the suite reads the pictures from the code. |
| 5. Harman's three calls on scores, the breach read and a certificate (F48) | Still his. Since he asked twice to keep building assessment, we built the two that are easy to undo on the defaults we would recommend: the breach read as a toy problem, a case and a picture, and a certificate with no scores (decision 57). Cohort scores wait on a server and on him. |
| Stop adding drafts faster than they can be read | Not held, at Harman's word. No new page joined the review list, but five pages grew: a toy problem, five questions swapped for cases, a picture, and a certificate under the record. Each change carries its own question on the review list. |
| Stop fixing the same kind of false alarm one flow at a time | Held. |
| No new kinds of screen, no new decks, nothing more on Today | Mostly held. The certificate is a new view under Your record, reached from it; no deck changed, and Today shows nothing new. |

F46, open since audit 42, closed in v0.55: every move's check now holds a case on material the slides do not show.

## What works

- Assessment traces both ways, as Harman asked. Every try at a check or a toy problem is kept with its date and score; the record lists it; the backup carries it to a new phone; every answer links back to the slide where we learn it; and the certificate dates the day each move's practice task was tried and its check first passed.
- The certificate stays clear of appraisal by design. It shows no score, the name is typed to print and never kept, and both the screen and the printout say that nobody else has checked it. A check proves that typing a name and printing save nothing.
- The breach read now runs through the course three ways, in the 101's own words: a note to fix (the toy problem), a call to make (move 1's check), and four steps to see (the picture).
- Counts in the suite now come from the content: the number of toy problems, the record's total, every picture and its move. The breach toy problem joined the record, Today's steps and the pictures list with no edit to the suite beyond its own check.
- A phone edit that breaks a format now shows on the review list within a minute, in plain words, beside the page.

## Findings by archetype

Findings are numbered on from audit 49, which ended at F54.

### 1. The facilitator running the room (lead)

Works: the live room held through the round with no change, with results on every phone in under 60 ms at the p95, and the fallback when the relay cannot be reached is still named on the console and on every phone. The run sheet still opens at the day in hand.

- F55. The room never sends anyone to the assessment.
  - Searched end to end, no deck and no part of the run sheet mentions the knowledge checks, the toy problems, the record or the certificate. A leader meets them only on Today, one line at a time, and on the practice page once a task is done.
  - The certificate needs all five checks passed, and the coffee chats leave two weeks between sessions, which is where the checks belong. Unless the facilitator says so in the room, most leaders will not know the checks are there.
  - Fix: one line in the run sheet at the end of each move ("Before we close, point the room to this move's check, on Today"), and the same line in the Notes of each deck's closing slide. Move 1's deck is Harman's as approved, so its line goes in the run sheet only.
- F56. The breach read is taught off the slides.
  - The toy problem, the case in move 1's check and the picture all link back to move 1, slide 5, which draws the data line and says nothing of a breach. A leader who taps Where we learn this after the case finds the line, and no breach.
  - Fix: Harman's call. Either a Picture line for the breach picture under move 1, slide 5, or the 101's read as an Ask first slide after it. Move 1 is his approved deck, so we wait for his word.
- F57. Every phone pays for screens it does not open.
  - Today has grown from 206 KB to 212 KB in this round, from the one script that routes every screen and the one style sheet, which now holds the certificate's and the pictures' styles. Today shows none of them.
  - With 80 phones joining at 8.30am on the venue's wifi, that is about 17 MB in the first minutes, before a single slide.
  - Fix: the styles of the screens opened now and then (the record and certificate, the toy problems, the pictures, the review list) load with their own modules, so Today goes back under 206 KB, and the line in the suite drops from 250 KB to 230 KB so the next creep shows sooner.
- F3 (a rehearsal on the venue's wifi) is still Harman's, and now urgent. The local relay says little about a public relay on a crowded network: only a rehearsal tells us the catch up time when 80 phones drop at once.

### 2. The data and security officer

Works: nothing new is stored. The app still saves the same 17 keys, the schema names each one, and a check holds the list to the code. The certificate keeps no name, and the breach materials teach reporting first, in the 101's words.

- The second step of the breach picture (log what was pasted, into which tool, and when) is our wording, beyond the 101's "log the breach". It is marked for Harman's review.
- F48 is unchanged, and still blocks any server work on scores. F19 is unchanged: the relay is still the public test broker.

### 3. The keen early adopter

Works: eight toy problems (74 items), five of them asking for transfer, and now a case in every check. A VP who sat the session can no longer ace a check on recall alone.

- The certificate counts only the practice tasks and the checks. A keen leader who passes all eight toy problems sees nothing for it on the certificate, which is right for a record of completion, and worth Harman's word.

### 4. The accessibility user

Works: the certificate's name box has a label and a hint read with it, the print button says what is missing through a status line, and the five dots carry their count in words for a screen reader. The breach picture has a title that speaks each step, like the others.

- The five cases are longer to read than the questions they replaced, at 29 to 36 words each. On a small phone, with older eyes, a check now takes a little longer. The pass mark is unchanged, and the checks still allow as many tries as we like.
- F12 (VoiceOver and TalkBack on a real phone) is still open, and still Harman's.

### 5. The future maintainer

Works: `MAINTAIN.md` and `tools/ship.sh` carried six versions live with no step by hand, and a check holds both to the app, so they cannot drift.

- The suite is 2912 lines in one file, close to the 3000 at which audit 49 suggested splitting it by kind of check.
  - Fix: split it into a file for each kind (writing, pages, flows, live), with one command still running all of them, once it passes 3000.

### 6. The teacher on the receiving end

Works: the breach toy problem's note thanks the teacher who came forward before anything else, so the course teaches leaders to make reporting safe. Move 5's case keeps a teacher's class list off a public page.

- Nothing new against this archetype.

## Top five fixes, ranked

1. Harman's review, starting with the 14 pages needed by 14 Jan 2027, about 29 minutes of reading, 31 days from now (F20).
2. The room points to the checks, in the run sheet and the decks' closing notes (F55).
3. A rehearsal on the venue's wifi, with phones loading less at the start (F3, F57).
4. Harman's call on the breach read for move 1's slides (F56).
5. Harman's calls on cohort scores and on the certificate as built (F48, decision 57).

## What to stop

- Stop letting every screen's weight land on Today (F57). Each new screen's styles now cost every phone at the start of a session.
- Stop building assessment the room never mentions (F55). Anything new for leaders to do between sessions gets its line in the run sheet in the same version.
- Keep to new parts inside existing pages, each with its own question on the review list, until Harman's review starts.

## Writing rules check

- The checks scan every Markdown file and every rendered screen, the certificate, the cases and the new picture included, for hyphens, dashes and banned words. They found nothing on v0.56. The certificate's own text is also scanned as it renders.
- Read by hand: where the 101's words carried a reflex contrast ("a reporting duty, not a judgement call"), our copies say it plainly instead ("past it, a breach is a duty to report"). The cases open as questions, and their reasons read as full sentences.
- The scan cannot judge voice, and the same 27 pages wait for Harman's ear. That is F20 again.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.57 | The room points to the checks: a line in the run sheet after each move, and in each deck's closing notes (F55) | A leader leaving the room knowing what to do before the next chat |
| v0.58 | Kept free for what Harman's review asks for | The course in his voice |
| v0.59 | The breach read on move 1's slides, once Harman says so (F56); if not, kept free | The case and its slide saying the same thing |
| v0.60 | Styles that load with their screens, and Today's line at 230 KB (F57) | 80 phones joining at 8.30am on the venue's wifi |
| v0.61 | The Cloudflare move, if Harman can set it up (F19); if not, kept free | A cohort board, and the relay off the test broker |
| v0.62 | The suite split by kind of check, once it passes 3000 lines | Whoever picks the course up next |
| v0.63 | Kept free for his review | The course in his voice |

Then audit 63, led by the data and security officer.
