# Audit 153: after v0.149 to v0.153

Date: 16 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the time poor sceptic, a leader who has not yet seen AI save them an hour. Their question: is this worth my ten minutes between meetings, and what do I lose if I am called away?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 148, and the moments a time poor leader meets:

- approving pages keeps every check true (v0.149);
- a box we type in never hides under the slide bar (v0.150);
- the edit tests live in the repo (v0.151);
- toy problem H4, Could a colleague start on their own? (v0.152);
- a count in words is held to what the page holds (v0.153);
- Today on seven dates, every practice task, and the weeks between sessions, on a phone 390 pixels wide and 844 tall.

Evidence:

- The check suite: All 2831 PASS on v0.153, in 232 seconds, against an aim of 300. The quick run of the content checks reads 95 checks in about a second.
- The edit tests from v0.151, on v0.150: moving the dates a week, All 2819 PASS; approving all 29 pages on the review list, All 2819 PASS.
- Today's first thing to tap sits on the first screen on every date we tried. It sits between 415 and 610 pixels down, after 39 to 66 words.

| Date | First thing to tap | How far down |
|---|---|---|
| No group yet | The first group to pick | 464 px |
| Chats, a week before Chat 1 | Put every session in your calendar | 415 px |
| Chat 1 | Join the live session | 476 px |
| The day after Chat 1 | The learning log | 517 px |
| Day 1 | Join the live session | 610 px |
| The day after Day 1 | The learning log | 580 px |
| After Day 3 | The showcase card | 443 px |

- The weeks ahead, as the screen where we pick a group says them: the five practice tasks and five knowledge checks take about 100 minutes in all, and earn the certificate. The toy problems and Go further add about 125 more, if we want them. The app works both out from the content files.
- Each deck reads in five to eight minutes, at 200 words a minute: the opening 6, the build 5, step 1 6, step 2 7, step 3 8, step 4 8, step 5 7, the showcase 5.
- The practice tasks, each on its own screen:

| Step | Page height | Words | First Copy button | The tick, I have tried this |
|---|---|---|---|---|
| 1 | 3855 px | 490 | 1860 px | 2804 px |
| 2 | 3675 px | 471 | 1552 px | 2561 px |
| 3 | 3969 px | 535 | 1450 px | 2890 px |
| 4 | 3873 px | 537 | 1696 px | 2671 px |
| 5 | 4958 px | 837 | 2115 px | 3712 px |

- Each task opens the same way: which data is safe, about 400 pixels; then the switch for training, about 390 pixels, with each tool's steps folded; then What we do, from about 1,220 pixels down.
- Steps 4 and 5 are done over days. Step 4 needs a colleague's ten minutes; step 5 is done when a colleague has used our tool without us beside them.
- Called away halfway through a knowledge check or a toy problem, we keep our picks, and the screen offers them back (since v0.120).
- Today between sessions, the day after Chat 1, Chat 2's eve, and the days after Day 1 and Day 2: no link to the slides of a session just held. Every session lists them, two taps away.
- The evidence that AI saves time, the EEF's trial of a guide for teachers, sits on one slide in step 5's deck. The course's first pages do not mention it.
- Slow wifi, live, from `node 201/tools/slow.mjs` with its fixed settings: 400 kilobits a second, 400 milliseconds of delay, the median of three cold starts.

| Screen | v0.148, live | v0.153, live |
|---|---|---|
| Today | 3.9 s | 4.0 s |
| A toy problem | 3.8 s | 3.9 s |
| A slide | 4.4 s | 4.4 s |
| A mind map | 5.6 s | 5.6 s |
| The course at a glance | 6.1 s | 6.1 s |

- Today's weight: 206 KB on v0.153, under its line of 210 KB.
- Harman's review list: 29 pages, none approved yet. Of its 75 questions, three need his word on data or security and come first; then 19 are on pages needed by Chat 1.
- The decisions log: 118 decisions. What holds now names 89 that hold; 2 were replaced, and 27 were plans for their round.

## Audit 148, followed up

- F130, approving pages: fixed in v0.149. The review flow serves its own drafts, and tries three states: as written, all but one page approved, and every page approved.
- F131, the heading check: fixed in v0.149, with the app's words for numbers up to ten.
- F132, the slide bar: fixed in v0.150. A focused box scrolls clear of the bar, and the check tries every deck as written and as approved.
- F133, the edit tests: fixed in v0.151. `node 201/tools/rehearse.mjs dates` or `approve` makes a copy, runs every check on it, and says what failed. MAINTAIN.md says when.
- What the round found: nothing let us practise a handover a colleague can follow alone, so v0.152 adds toy problem H4. Then v0.153 holds a count in words, such as Fourteen small problems, to what its page holds.
- Stop letting a check borrow the course's own pages as its test cases: done for draft pages (decision 118). The questions waiting are still borrowed from `content/review.md`, and stay next.

## What works

- The first thing to tap is on the first screen of Today, on every date we tried.
- Every offer on Today names its time, so ten minutes can be spent well.
- A knowledge check or a toy problem left halfway waits for us.
- The weeks ahead are given in minutes before we pick a group, and the app counts them from the content.

## Findings by archetype

Findings are numbered on from audit 148, which ended at F133.

Severity: High means someone is likely to stumble in front of the room, or lose work, or that data could reach the wrong hands. Medium means time lost, or a risk a leader should know of and does not. Low means tidy when passing.

### 1. The time poor sceptic (lead)

Works: Today puts the next thing first, with its time beside it.

- F134 (Medium). The tick that earns a step on the certificate sits three to four and a half screens down its task. A leader who did the task elsewhere comes back through Today, lands at the top, and scrolls past the safe data card, the training switch and every step. Steps 4 and 5 make that return trip certain, since a colleague's test takes days. A leader who misses the tick loses the step on the certificate, though the work is done. Fix: Today's line for a task adds "Done it already? Tick it off". It opens the task at its last card, with the bar for done in sight and the focus on the tick.
- F135 (Medium). Called away from a session, a leader finds no word of it on Today afterwards. Today moves straight to the next session, and offers the practice task for a step we never heard taught. The slides are two taps away, on Every session, and nothing says so. Fix: between sessions, Today offers the slides of the session just held, with their reading time, for anyone who missed it or wants another look.
- F136 (Low). The course's first pages say why we build, but not what the evidence says about time saved. A sceptic meets the EEF's trial only in step 5's deck, on the last of five steps. Changing the case the course makes is Harman's call, so we ask rather than build.

Considered and left: the first Copy button sits under its prompt, up to 580 pixels below where the prompt starts. A button above would let us paste without reading. The course asks us to stay in command, so reading first is the point.

### 2. The keen early adopter

Works: toy problem H4 asks the question that comes before sharing a tool.

- Nothing new. F112 waits for Harman.

### 3. The facilitator running the room

- Nothing new.

### 4. The data and security officer

Works: the tick on Today opens the task with its safe data card above, as every task opens.

- Nothing new. F119 and the question on tools for students wait for Harman, at the top of his list.

### 5. The teacher on the receiving end

Works: toy problem H4 practises a handover the teacher can follow without us.

- Nothing new.

### 6. The accessibility user

- Nothing new. F134's fix moves the focus to the tick, so it must name the task, as Go further does on arrival (v0.96, F91).

### 7. The future maintainer

Works: the edit tests are one command each, and both passed.

- Nothing new.

## Top five fixes, ranked

1. Today offers a way to tick off a task done elsewhere, straight to the tick (F134).
2. Today offers the slides of the session just held, with their reading time (F135).
3. A toy problem for the sceptic's question: did it save time, once the checking is counted?
4. Harman's call on the relay before Chat 1 (F119).
5. Harman's call on the evidence of time saved, on the course's first pages (F136).

## Questions for Harman

- The relay: shall we move the live room to Cloudflare before Chat 1? It stays first on your review list.
- Shall the course's first page say what the EEF's trial found, so a sceptic meets the evidence before step 5 (F136)?
- Could one colleague who uses a screen reader, or larger text, try Today and one slide for ten minutes (F12)? We have tested with tools only.

## What to stop

- Stop assuming a leader is in the room. Each screen after a session should work for someone who was called away, since a time poor leader may well miss one of seven chats.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.153.
- By hand: this audit keeps to one idea a sentence, and gives every count from a run.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.154 | Today's line for a task offers the tick, and the tick names its task on arrival (F134), with this audit | Coming back after a colleague's test |
| v0.155 | Between sessions, Today offers the slides of the session just held (F135) | Called away from a session |
| v0.156 | A toy problem: did it save time, once the checking is counted? | The sceptic, weighing a claim |
| v0.157 | What the round finds | To be seen |
| v0.158 | Kept for Harman's answers | Harman |

Then audit 158, led by the keen early adopter.
