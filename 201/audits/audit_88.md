# Audit 88: after v0.84 to v0.88

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the keen early adopter, a Vice Principal fluent with AI, who races ahead and wants depth. Their question: does the app keep up with me, or hold me back?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 83:

- Today follows through on the steps we have met, two offers at most (v0.84);
- every offer names its time, and a toy problem to warm up before we meet (v0.85);
- our AI tool, one tap from a practice task, with nothing in the link (v0.86);
- a marked word said aloud as it opens (v0.87);
- the questions waiting for Harman, at the top of the review list (v0.88).

Evidence:

- The check suite: All 2733 PASS on v0.88, in 267 seconds. A new walk takes Today through 28 dates across both groups.
- Today, for a leader who has done all five steps before the first chat, thanks them and offers the certificate. Then it says "Before we meet, let's warm up with a toy problem."
- Go further, on each practice task: folded, 2,661 pixels down a task page 3,306 pixels long on a phone. Today never offers it.
- After Day 1, with steps 1 and 2 done, Today offers steps 3 and 4. With all five done, it offers toy problems on steps 3 and 4 before those on steps 1 and 2.
- Our four AI tools are one tap from every task (v0.86). Pair and AIBots, where the real work goes, are named on every task with no link. GovTech's pages give pair.gov.sg for Pair, and aibots.gov.sg for AIBots, which opens only on the government network ([Pair](https://pair.gov.sg/), [GovTech, AIBots](https://www.tech.gov.sg/products-and-services/for-government-agencies/productivity-and-marketing/aibots/); read through search summaries on 15 Dec 2026).
- On a laptop, lines run 49 to 66 characters on Today, a course page, a task, a toy problem and the review list: inside the comfortable range.
- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 83:

| Screen | Audit 83 | Now |
|---|---|---|
| Today | 3.7 s | 3.5 s |
| A toy problem | 4.1 s | 4.0 s |
| A slide | 4.0 s | 4.0 s |
| A mind map | 6.4 s | 6.4 s |
| The course at a glance | 6.9 s | 7.0 s |

- The decisions log: 77 decisions. What holds now names 61 that hold; 2 were replaced, and 14 were plans for their round.
- Harman's review: 29 pages and the screen reader guide, none approved yet; 39 questions now wait at the top of the review list.

## Audit 83, followed up

| Audit 83 asked | Where it stands |
|---|---|
| 1. Today follows through (F79) | Done in v0.84, held by a walk across 28 dates. The certificate still said five moves; fixed in the same version, and its check now reads the step rule. |
| 2. Every offer names its time (F80) | Done in v0.85, from the content files. |
| 3. Something to try before the first session (F81) | Done in v0.85. It reads oddly to a leader already ahead (F83). |
| 4. A marked word in the screen reader guide (F82) | Done in v0.87. WebKit reports that VoiceOver on recent iPhones may not say a button opened, so the meaning is now said aloud as it opens. |
| 5. Harman's review, and someone to listen (F20, F12) | Not started. v0.88 gathered his questions in one place. |
| Stop offering the next session's steps before the last session's are done | Held, by a check. |
| Stop offering a task without its time | Held, by a check. |

## What works

- A fluent leader can reach any step, task, check or toy problem in three taps from Today; nothing is locked behind a session.
- Today never offers more than two things, and says how long each takes.
- Copy a prompt, and our tool is one tap away, with nothing of ours in the link.
- The review list starts with what only Harman can answer.

## Findings by archetype

Findings are numbered on from audit 83, which ended at F82.

### 1. The keen early adopter (lead)

Works: no step is locked, and the harder toy problems ask us to carry an idea to a new case.

- F83. A leader already ahead is told to warm up.
  - With all five steps done before the first chat, Today thanks them and offers the certificate, then says "Before we meet, let's warm up with a toy problem."
  - Fix: the warm up line only for a phone with nothing tried yet. A leader ahead sees the toy problem as an offer, without the warm up.
- F84. Go further is out of sight.
  - Each practice task has a Go further part from the 101, folded at the foot of a long page. Today's line for a step ends once its toy problems are passed, so a leader who wants more is never told it exists.
  - Fix: Go further becomes the last thing Today offers on a step, and opens the task at that part, unfolded.
- F85. For a leader ahead, Today's toy problems jump about.
  - With all five done after Day 1, Today offers toy problems on steps 3 and 4 before steps 1 and 2.
  - Fix: once nothing is open, offer toy problems in the order of the steps.

### 2. The data and security officer

Works: the AI tool links carry nothing, and a check holds that (decision 75).

- F86. The open route is now easier than the safe one.
  - Every task names Pair or AIBots for the real work, with no link, while ChatGPT and the rest are one tap away. A nudge should make the safe path the easy path.
  - Fix: link Pair and AIBots wherever a task names them, and say they open on a government device, since AIBots opens only on the government network.

### 3. The teacher on the receiving end

- F87. A keen leader cannot pass a task on.
  - Step 5 asks us to help a colleague. A fluent leader who wants to hand a toy problem or a task to a colleague has to copy the address by hand.
  - Fix: a Copy a link to this button on each practice task and toy problem. The link carries the screen's address only, never anything we wrote.

### 4. The facilitator running the room

- Chat 1 is on 14 Jan 2027, a month away. Nothing new this round; audit 93 leads with the facilitator, ahead of that day.

### 5. The accessibility user

Works: a marked word is said aloud as it opens.

- Nobody has listened yet (F12).

### 6. The time poor sceptic

Works: two offers at most, each with its time.

- Nothing new.

### 7. The future maintainer

Works: the walk across 28 dates reads the schedule, so new dates join the check without an edit.

- Nothing new.

## Top five fixes, ranked

1. Pair and AIBots one tap from every task, on a government device (F86).
2. Today for a leader who is ahead: no warm up once work is done, and Go further as the last thing on a step (F83, F84, F85).
3. Pass a task on to a colleague, by its address only (F87).
4. Harman's answers: Start afresh on Today, marking slides on phones, and the 39 questions waiting.
5. Someone to listen with a screen reader (F12).

## Questions for Harman

- Start afresh shows twice on Today, as he asked in v0.34 for testing. Once leaders use the app, shall it live in the footer and the menu only?
- Shall slides on a phone mark special words too? Never on the big screen, and his words stay as they are.
- Pair and AIBots links: is pair.gov.sg the address our leaders use, and is AIBots the right second name?

## What to stop

- Stop making the open tools easier to reach than the safe ones.
- Stop treating a leader who is ahead like one who has not started.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences, and the content and screens for step used for anything but the five. They found nothing on v0.88.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.89 | Pair and AIBots one tap from every task, on a government device (F86) | Doing the real version of a task |
| v0.90 | Today for a leader who is ahead: no warm up once work is done, and Go further last on a step. Toy problems go in step order (F83, F84, F85) | A fluent leader between sessions |
| v0.91 | Copy a link to a task or a toy problem, for a colleague (F87) | Helping someone else, step 5 |
| v0.92 | Kept for Harman's answers | Harman |
| v0.93 | Kept for what v0.89 to v0.92 find | Whoever it finds |

Then audit 93, led by the facilitator running the room, a month before Chat 1.
