# Audit 123: after v0.119 to v0.123

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the keen early adopter, a Vice Principal fluent with AI who races ahead. Their question: is there enough depth here, or will I be bored by the second session?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 118, and three moments a keen leader meets:

- what the weeks between sessions ask (v0.119);
- a try cut short waits for us (v0.120);
- What is new keeps to what we can try (v0.121);
- Today asks once on a slow connection (v0.122);
- the review list opens on Harman's questions (v0.123);
- every step done a week before Day 1, and what Today offers then;
- looking for more: the examples, the pictures, a second try at a check;
- finishing early in the room.

Evidence:

- The check suite: All 2784 PASS on v0.123, in 312 seconds. It took 286 at audit 118; this round added a flow for Today's files and four checks on the review list.
- Today on the live site, from a cold start, before and after v0.122:

| Connection | Audit 118 | Now |
|---|---|---|
| Fast 3G | 3.0 s | 1.7 to 2.1 s |
| Slow 3G | 5.9 s | 4.3 to 4.4 s |

- The bytes did not change: 90 KB in 23 files. Today's files now come in three turns, not seven.
- Harman's review list on a phone: the first question starts 0.80 screens down, from 1.66.
- What a keen leader can do, all of it open from the first day, since no step is locked:

| What | How many | Minutes |
|---|---|---|
| Practice tasks | 5, one a step | about 75 |
| Knowledge checks | 5, of five questions each | about 25 |
| Toy problems | 11, two or three a step, of 8 to 10 items each | about 55 |
| Go further | 5, one a step | about 55 |
| Examples | 5 cases, each with its sources and the date we checked | reading |
| Pictures | 11, tapped through a part at a time | reading |
| Mind maps | one for the course, one for each step | reading |

- Every step done a week before Day 1: Today is 1.7 phone screens. It offers the calendar, then "Every step is done, and thank you. Make your certificate", then the 30, 60 and 90 day plans. After Day 2, and after the showcase, it offers the same.
- None of the six screens Today links to then is the examples, the pictures, the mind maps or the course at a glance. Those sit in the Menu, under About the course.
- The certificate, made before any session, says what it records: each practice task tried and each check passed, on the leader's own phone, checked by nobody else. It claims no attendance.
- The examples page: All shows 5. Each step's filter shows 0. Step 1's page says "We have no examples for this step yet". The steps page links no examples.
- examples.md puts one case on step 1, two on step 3, one on step 4 and one on step 5, in its Step lines. Before v0.69 these lines said Move. The examples kept a reader of their own, which reads Move and not Step, so every case lost its step at v0.69.
- A second try at a knowledge check asks the same five questions, in the same order. There is no harder set.
- In the room: of the five decks, one tells the facilitator what to give a leader who finishes early (step 2: turn your rules into a skill). Every step has a Go further part, and no deck points to it.
- The decisions log: 110 decisions on v0.123. What holds now names 87 that hold; 2 were replaced, and 21 were plans for their round.
- Harman's review: 29 pages and the screen reader guide, none approved yet; 56 questions, 14 of them for Chat 1 on 14 Jan 2027.

## Audit 118, followed up

- F106, the cost: fixed in v0.119. Every session, and the screen where a leader picks a group, say the certificate asks about 100 minutes, added up from the task times.
- F107, a try cut short: fixed in v0.120. Picks wait on the phone until the try is checked.
- F108, Harman's first screen: fixed in v0.121 (What is new counts versions nobody sees) and v0.123 (his questions come first).
- F109, the slow start: fixed in v0.122. Live on slow 3G, Today draws in 4.3 seconds, from 5.9.

## What works

- Nothing is locked. A keen leader can do every step before Day 1, and Today pulls them ahead in the order of the steps.
- The certificate is honest about what it records.
- The toy problems are many and short, each scored, and the later ones hand us a new case to judge.
- Pass it on (v0.91) puts any task or toy problem in a colleague's hands, with its address only.

## Findings by archetype

Severity: High means a leader is likely to decide against us, or lose work. Medium means a leader loses time. Low means tidy when passing.

### 1. The keen early adopter (lead)

Works: no step is locked, and a leader ahead is offered the next step, not told to wait.

- F110 (High). The examples lost their steps at v0.69, and nobody saw. A keen leader who filters by step finds nothing, and step 1's page says it has no examples. The steps page stopped linking them. Fix: read the examples with the shared reader in `md.js`, in a module of their own. The review list then names a case whose Step line does not read.
- F111 (Medium). Finishing early ends the trail. With every step done, Today offers the certificate and the plans, and nothing deeper. The cases, pictures and mind maps are two taps away in the Menu, under a heading that sounds like background. Fix: once every step is done, Today offers one more line. It suggests a toy problem to pass to a colleague who has not started, which is step 5 in action, and a case to read.
- F112 (Low). A second try at a check asks the same five questions. For a leader who passed first time, it tests memory, not judgement. Fix: Harman's call, since new questions need his material. Today already offers a second try only before a pass.

### 2. The facilitator running the room

Works: every session closes by pointing to the checks.

- F113 (Low). A leader who finishes an activity early is given a next thing on one deck in five. Fix: each deck's notes, at its main activity, point early finishers to that step's Go further, which is already written and timed. The notes stay PROVISIONAL until Harman approves them.

### 3. The future maintainer

Works: Today's module list is held by a check, so a new import cannot slow the start without a line saying so.

- F114 (Low). One reader of `Key: value` lines was private to the examples, and the rename of Move to Step in v0.69 passed it by. No check read the examples, and the empty state ("no examples for this step yet") passed every sweep. Fix: one reader for every content file, a check that fails any other, and a flow that counts the cases on each step.

### 4. The data and security officer

Works: the halfway key holds only the numbers of picks on made up material, and Start afresh names it. The files Today now asks for early are this site's own, under the same security policy.

- Nothing new.

### 5. The accessibility user

Works: the review list kept its heading order when its cards moved, and axe finds nothing on it.

- Nobody has listened yet (F12).

### 6. The time poor sceptic

Works: Today draws in under two seconds on fast 3G.

- Nothing new.

### 7. The teacher on the receiving end

- Nothing new. F111's fix would bring them more toy problems, passed on by a colleague who has done them.

## Top five fixes, ranked

1. The examples back on their steps, with one reader for every content file (F110, F114).
2. A leader with every step done gets a next thing: a toy problem to pass on, and a case to read (F111).
3. Each deck gives early finishers that step's Go further (F113).
4. Harman's call on a harder second set of questions (F112).
5. Harman's fifteen questions for Chat 1, most of them one tap each.

## Questions for Harman

- Step 2, Experiment, has no case among the examples. Shall we look for one, checked at its source like the others?
- A second try at a check asks the same five questions. Would you like a harder second set for each step, from the 101 or your own material?
- A thought from the side: the course overview already says a leader further along may be asked to help at their table. Shall we plan it, with one keen leader named for each table before Day 1? That changes how the room runs, so it is your call.
- The questions from audits 98 to 118 still stand.

## What to stop

- Stop writing a reader of our own for content lines. `md.js` has one, and it knows the rename.
- Stop taking an empty state as proof that a screen works. "We have no examples for this step yet" passed every check for 54 versions.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.123.
- By hand: this audit keeps to one idea a sentence, and its suggested lines for Today and the decks are marked as Claude's until Harman approves them.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.124 | The examples back on their steps, with one reader for every content file (F110, F114), with this audit | A keen leader looking for more |
| v0.125 | Today, for a leader with every step done, offers a toy problem to pass on and a case to read (F111) | A leader ahead of the group |
| v0.126 | Each deck points early finishers to that step's Go further (F113) | The facilitator, with a fast table |
| v0.127 | The suite back under 300 seconds, with each area timed | Whoever keeps the app |
| v0.128 | Kept for Harman's answers, or what v0.124 to v0.127 find | Harman |

Then audit 128, led by the facilitator running the room, a month before Chat 1.
