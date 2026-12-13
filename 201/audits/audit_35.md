# Audit 35: after v0.29 to v0.35

Date: 13 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the time poor sceptic, a Principal with ten minutes between meetings, on a phone. Harman has just asked a second time for three things that were already live, which is the sceptic's test failing in front of us. Audit 07 led with the facilitator, audit 14 with the data officer, audit 21 with the teacher on the receiving end and audit 28 with the accessibility user.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 28:

- questions before content, and motion on the multiple choice (v0.29);
- the slide in move 1 that hears back from school (v0.30);
- the run sheet, and slides for build time (v0.31);
- a lighter start, with the live room loaded only when it opens (v0.32);
- the review list, folded by date (v0.33);
- Start afresh, a tap away (v0.34);
- motion we notice, with a gentle version for a phone that asks for less (v0.35).

We also checked what became of audit 28's fixes.

Evidence:

- The check suite: All 2088 PASS on v0.35, in 376 seconds.
- Measures at 390 pixels wide: Today on Day 1, on Chat 2 and on 13 Dec 2026; the menu; the review list; the run sheet; Start afresh.
- What Today loads before a tap, from the check that now holds it.
- A count of slides, timed minutes and ask first slides in each deck.
- The review list read on 13 Dec 2026.
- GitHub's record of checks on the merge of v0.35 to `main` (8e99fb4).
- Harman's own words: on 13 Dec he asked for a reset, for questions before content and for animation on the multiple choice, after v0.28 and v0.29 had put all three live.

## Audit 28, followed up

| Audit 28 asked | Where it stands |
|---|---|
| 1. Harman's review (F20), with the list folded by date (F41) | The fold is done in v0.33. The review has not started: 24 drafts and none approved, since move 1 went back to Draft for its new slide. |
| 2. Switch on the checks on GitHub (F30) | Still open. The merge of v0.35 shows 0 check runs. |
| 3. Harman's three calls | Answered on 13 Dec (decision 46), and built: move 1's slide in v0.30, the run sheet in v0.31, one set of showcase slides kept. |
| 4. Questions before content, with F39 and F40 | Built in v0.29. Rebuilt in v0.35, since Harman did not see the motion. |
| 5. The live room loaded only when it opens (F28) | Done in v0.32. Today loads 184 KB before a tap, from 242 KB, and a check holds it under 250 KB. |
| The crawl's cap counts every deck (F42) | Done in v0.29 |
| Stop adding decks | Bent once, by decision 47, for build time, which decision 36 had planned as timed slides |
| Venue wifi rehearsal (F3); VoiceOver and TalkBack (F12) | Not yet. Both are Harman's. |

## What works

- Every format now has a run sheet, and every full day an afternoon of slides to build with. The console offers build time from the last slide of any deck, so a morning that runs long still lands in the afternoon's slides.
- Questions before content work alone and in a room. A phone with a screen reader now hears the results and the answer arrive (F39), and the answer is always named in words as well as colour (F40).
- Today is lighter: 184 KB before a tap, and a check fails the build if it passes 250 KB.
- Start afresh is in the footer of every screen, at the foot of Today and in the menu, and still asks twice before it clears anything.
- The review list opens on the date that matters next, and folds the rest to a line each.
- Nothing new leaves the phone in v0.29 to v0.35. A revealed answer sends one flag through the relay, and no one's answer.

## Findings by archetype

Findings are numbered on from audit 28, which ended at F42.

### 1. The time poor sceptic (lead)

Works: Today on 13 Dec, a month before the first chat, is 6 things to tap and 96 words. On a session day it offers each of the day's decks by name, build time included.

- F43. What we build is hard to find.
  - Harman asked again for three things that were live: Start afresh (v0.28), questions before content and motion (v0.29).
  - Start afresh sat in the menu only. The four ask first slides sit at slide 4 or later of moves 2 to 5, and none is in the decks a leader meets first, the opening and move 1. The motion grew a choice by under two per cent, and a phone set to reduce motion saw none.
  - v0.34 and v0.35 fixed the first and the last. The decks a leader meets first still ask nothing first.
  - Fix: ask first slides in the opening, move 1, build time and the showcase, as Harman has now asked (v0.36). Then a short note on the review list of what is new in the last few versions, each with a link that opens the change itself, so a sitting starts by trying it.
- F20 has grown again. 24 pages are drafts and none is approved. 14 of them are needed by 14 Jan 2027, the opening chat, 32 days from now; the run sheet joined them in v0.31.
- F44. The first sitting is still long. The fold hides later dates, but the date that matters holds 14 pages, 4065 pixels on a phone, about five screens. A reviewer cannot tell which page fits ten minutes. Fix: give each page on the review list its reading time, worked out from its length, so a sitting can pick what fits.
- Today on Day 1 grew to 11 things to tap and 160 words, from 8 and 136 at audit 28: a third slides button for build time, and the Start afresh line. Both were asked for. Anything further should replace something.

### 2. The facilitator running the room

Works: the run sheet gives each format by the clock, with the slides for each hour; the console carries the room into build time without a new code.

- F45. The run sheet is 5198 pixels on a phone, about six screens, holding all five formats. On Day 2 a facilitator scrolls past Day 1 to find the morning. Fix: open the run sheet at the day in hand from the console, and give each format its own anchor.
- Day 1's afternoon runs 195 minutes, a 15 minute break among them, and build time gives 150 of them to timed work. That leaves about 30 minutes for ten slides, two polls and the swap between tables. Tight, and only a room will tell us.
- F3 is still open: no rehearsal on a venue's wifi yet.

### 3. The accessibility user

Works: the motion now shows on every phone; on a phone that asks for less, nothing moves, and colour and fades carry it (decision 48). The checks confirm that no animation on that phone changes anything but opacity.

- The chosen and the right options now differ in fill as well as in their pills. The two greens are close, so the pills carry the meaning, as F40 asks.
- F12 is still open. VoiceOver and TalkBack have not met the ask first slides, Start afresh or the review list's folds.

### 4. The data and security officer

Works: build time's tasks hold to the data line, public or made up data with anything sensitive on Pair or AIBots, and the checks hold every deck to it.

- F19 is unchanged. The relay is still the public test broker, and waits on the Cloudflare move.

### 5. The teacher on the receiving end

Works: build time's swap asks someone from another table to try each build cold, and to say what confused them before what worked. It is the first test by someone else, and a rehearsal for the teacher who meets it at school.

- Nothing new.

### 6. The keen early adopter

Works: build time gives a keen VP two blocks of 45 minutes each day to go further with their own build.

- F27 is still open. Go further lines on the practice tasks wait on Harman's review of the tasks.

### 7. The future maintainer

Works: decisions 44 to 48 record every call since audit 28. The live room's module loads in one place in `app.js`, and a failed load recovers on Try again.

- F30, for the fifth audit running. GitHub runs no checks on `main`. Fix: Settings, then Actions, then General, then allow actions. About two minutes, and only Harman can do it.
- The checks take 376 seconds, from 352 at audit 28, for 2088 lines from 1943. Still fine for one run per pull request.

## Top five fixes, ranked

1. Harman's review, starting with the 14 pages needed by 14 Jan 2027 (F20), with a reading time beside each page (F44).
2. Switch on the checks on GitHub (F30). Harman's, about two minutes.
3. Ask first in the decks a leader meets first, as Harman asked: the opening, move 1, build time and the showcase (F43).
4. A note of what is new on the review list, each change a link away (F43).
5. The run sheet opens at the day in hand (F45).

## What to stop

- Stop shipping changes Harman cannot find. Every change lands where he will meet it, with a link to try it in the report.
- Stop adding to Today. Anything new there replaces something.
- Keep to no new decks. Build time was the last one decision 36 planned.

## Writing rules check

- The checks scan every Markdown file and every rendered screen for hyphens, dashes and banned words. They found nothing on v0.35.
- Read by hand: no forced doublets and no heavy emphasis. The run sheet and the build slides use questions as pivots in their titles.
- The scan cannot judge voice, and 24 pages have not met Harman's ear. That is F20 again.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.36 | Ask first slides in the opening, move 1, build time and the showcase, drawn from what the course already holds (F43) | A leader guessing in the first hour of the course |
| v0.37 | What is new, on the review list, with a link to each change, and a reading time beside each page (F43, F44) | Harman with ten minutes between meetings |
| v0.38 | The run sheet opens at the day in hand, from the console (F45) | A facilitator at 8.30am on Day 2 |
| v0.39 | Kept free for what Harman's review asks for | The course in his voice |
| v0.40 | Kept free for what Harman's review asks for | The course in his voice |
| v0.41 | Go further lines on the practice tasks, once he has approved them (F27) | A keen VP who finished every task |
| v0.42 | The Cloudflare move, if Harman can set it up; if not, kept free | A cohort board, and the relay off the test broker (F19) |

Then audit 42.
