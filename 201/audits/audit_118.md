# Audit 118: after v0.114 to v0.118

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the time poor sceptic, a leader who has not yet seen AI save them an hour. Their question: what will this cost me, in minutes, and what do I lose if I am called away?

Harman's lens stays on: ease of use and a clear flow (decision 69). Harman is time poor too, so this round also reads his review list as he would, between meetings.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 113, and four moments a time poor reader meets:

- the maintainer's guide as it is (v0.114);
- the checks follow the schedule (v0.115);
- the follow through checks in a third of the time (v0.116);
- one way to draw an arrow and a box (v0.117);
- a slipped date, named (v0.118);
- deciding whether to sign up, from the pages a leader reads first;
- the first minutes on a fresh phone, before Day 1;
- a toy problem or a check, cut short by a bell;
- Harman's first screen of the review list.

Evidence:

- The check suite: All 2779 PASS on v0.118, in 286 seconds. It took 307 at audit 113. Following Today across dates now takes 8 seconds, down from 25.
- Moving the dates: with every session a week later, and again 36 days later, all 2779 checks passed on v0.115. On v0.118, with every session 36 days later, all 2779 passed again, in 280 seconds.
- The drawings: all 67, at every part and on the slides, are the same SVG before and after v0.117, character for character.
- What the course asks between sessions, added up from the content's own times:

| What | How many | Minutes |
|---|---|---|
| Practice tasks, one a step, needed for the certificate | 5 | about 75 |
| Knowledge checks, one a step, needed for the certificate | 5 | about 25 |
| Toy problems, if we want them | 11 | about 55 |
| Go further, one a step, if we want it | 5 | about 55 |

- So the certificate asks about 100 minutes across ninety days, and everything on offer about 210. The sessions themselves are 28 hours for the three day group and 16 for the coffee chats.
- Where a leader decides: the course overview says most tasks take about 15 minutes. The page on the two ways to take the course gives the session hours. Neither says what the weeks between ask, in all.
- A fresh phone the week before Day 1: Today is 1.9 phone screens and 161 words. Above the fold, it offers the calendar and a warm up toy problem. From Today to a scored toy problem takes 12 taps: one to open it, ten picks, and Check my sort.
- Today across the course, for both groups: 1.7 to 2.0 phone screens, and 128 to 165 words.
- Today on a slow connection, from the live site: 23 files and 89 KB once compressed. It draws in 3.0 seconds on fast 3G and 5.9 on slow 3G. The first toy problem then opens in under a second. Today's files arrive in about five waves, each asked for once the last one lands, and on slow 3G each wave costs 0.4 seconds before a byte moves.
- A toy problem is 5.8 phone screens long, and each item says where we are, such as 4 of 10. Checking early names the next item to place.
- Called away: we picked 5 of 10 items on R1, opened Today, and came back. All five picks were gone. Step 1's knowledge check lost all five answers the same way.
- Harman's review list: 29 pages, about 154 minutes to read, and 55 questions. For Chat 1, in 29 days, 15 pages and about 33 minutes, with 13 questions. The list is 17.9 phone screens long.
- Harman's first screen: two paragraphs of how to use it, then What is new. Two of its three lines (v0.116 and v0.117) change nothing anyone sees. The first question starts a screen and a half down.
- Facts to check again: the review list names ten facts on four slide decks that will be over 60 days old by their session. They are needed from February, so a check today would leave most of them stale again by then. January is the time.
- The decisions log: 108 decisions on v0.118. What holds now names 86 that hold; 2 were replaced, and 20 were plans for their round.

## Audit 113, followed up

- F102, the dates by hand: fixed in v0.115. The checks read the schedule, a check fails a date written in by hand, and moved dates leave every check green.
- F103, the maintainer's guide: fixed in v0.114, and kept up in v0.115, v0.117 and v0.118.
- F104, the drawing code: fixed in v0.117, with every drawing the same to the character.
- F105, the slow follow through: fixed in v0.116.
- The relay picture on a phone sits below its task. Still a question for Harman.
- v0.118, kept for what the round found, took audit 113's question about who sets the dates. A slipped date now shows beside the schedule on the review list.

## What works

- A leader with ten minutes can choose: every offer on Today names its time.
- The first thing a new leader can finish needs no account and takes about five minutes.
- Today stays near two phone screens on every date we tried.
- The schedule can change without breaking a check, and a slip in it is named within a minute.

## Findings by archetype

Severity: High means a leader is likely to decide against us, or lose work. Medium means a leader loses time. Low means tidy when passing.

### 1. The time poor sceptic (lead)

Works: before Day 1, Today leads with a five minute warm up that needs no account.

- F106 (High). The cost is nowhere a leader decides. The pages a leader reads first give session hours and say most tasks take 15 minutes. Nobody says the certificate asks about 100 minutes across ninety days. A sceptic left to guess will guess high. Fix: Every session adds up the minutes from the content's own times, so the line stays true when Harman changes one.
- F107 (Medium). A try cut short is lost. Picks on a toy problem or a knowledge check live only on the screen, so a bell, a call or a tap on Today wipes them. Fix: the picks wait on the phone until they are checked, then go. Start afresh clears them too.
- F109 (Low). On a slow connection, Today waits in turns. Its files come in about five waves, so latency, not size, is most of the 5.9 seconds on slow 3G. Fix: index.html names the files Today needs, so the browser asks for them together. The security policy allows it, since nothing inline runs.

### 2. Harman, reviewing between meetings

Works: the pages for Chat 1 come first, with about 33 minutes of reading, and 51 of the 55 questions take one tap.

- F108 (Low). The first screen spends itself on how to use the list, and on versions only a maintainer needs. Fix: What is new shows the versions someone can see, and counts the rest in one line.

### 3. The future maintainer

Works: moving every session 36 days later leaves all 2779 checks green, and the suite is back under five minutes.

- Nothing new.

### 4. The accessibility user

Works: v0.117 changed no drawing by a character, so nothing a screen reader hears has moved.

- Nothing new.

### 5. The data and security officer

Works: nothing new is stored, sent or shown in this round.

- F107's fix would keep picks on made up material on the phone a little earlier than now. They are the same picks a try already keeps once checked. We will name the new key on what this app keeps and log it.

### 6. The facilitator running the room

Works: a session date Harman moves on GitHub no longer risks a wrong day on the leaders' phones without a word.

- Nothing new.

### 7. The keen early adopter

Works: each toy problem item says how far along we are.

- Nothing new.

## Top five fixes, ranked

1. Every session says what the weeks between ask, in minutes (F106).
2. A try cut short waits on the phone (F107).
3. What is new shows what someone can see (F108).
4. Today's files asked for together, so a slow connection waits once (F109).
5. Harman's thirteen questions for Chat 1, most of them one tap each.

## Questions for Harman

- Every session will say the certificate asks about 100 minutes across ninety days, worked out from the task times. Is that a promise you are happy to make?
- When the dates are set, would you like to change them yourself on GitHub? Since v0.118, a slip shows on the review list.
- The questions from audits 98 to 113 still stand.

## What to stop

- Stop putting versions that change nothing anyone sees at the top of Harman's list.
- Stop assuming a leader finishes a try in one sitting.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.118.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.119 | Every session says what the weeks between ask, added up from the content's own times (F106), with this audit | A leader deciding whether to sign up |
| v0.120 | A toy problem or check cut short waits on the phone until it is checked (F107) | A leader called away mid try |
| v0.121 | What is new shows the versions someone can see, and counts the rest (F108) | Harman, between meetings |
| v0.122 | Today's files asked for together, so a slow connection waits once (F109) | A leader on school wifi at the end of the day |
| v0.123 | Kept for Harman's answers, or what v0.119 to v0.122 find | Harman |

Then audit 123, led by the keen early adopter.
