# Audit 83: after v0.79 to v0.83

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the time poor sceptic, a Principal with low fluency and ten minutes between meetings, on a phone. Their question: can I get value without help, in the time I have?

Harman added a lens this round (decision 69): ease of use and a clear flow. So every finding asks two things. Does the screen show where we are, and what to do next? And does it fit the time we have?

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 78:

- the check on the word step lists what it allows (v0.79);
- the checks in about half the time, and a quick run for a draft (v0.80);
- the training switch where every practice task starts (v0.81);
- what holds now in the decisions log, and no code left unused (v0.82);
- a plain meaning beside each special word, on a tap (v0.83).

Evidence:

- The check suite: All 2731 PASS on v0.83, in 250 seconds, down from about 530 at audit 78. The content checks alone run in under a second.
- A walk through 21 screens on a 390 pixel phone, measuring words, scroll, things to tap, and where the first action sits. Today is 130 words and under two screens. The practice list fell from 451 words to 328, and its first action is now the training switch, where it was a link to another site.
- What Today offers a leader with ten minutes, by group and date:

| Group and date | Next session | What Today offers to try |
|---|---|---|
| Coffee chats, 15 Dec 2026 | Chat 1, in 30 days | Nothing to try: the calendar and the plans |
| Three days, 15 Dec 2026 | Day 1, in 10 weeks | The practice tasks for steps 1 and 2 |
| Coffee chats, 15 Jan 2027, the day after Chat 1 | Chat 2 | The practice task for step 1 |
| Coffee chats, 29 Jan 2027, the day after Chat 2 (step 1) | Chat 3 | The practice task for step 2 only |
| Three days, 24 Feb 2027, the day after Day 1 (steps 1 and 2) | Day 2 | The practice tasks for steps 3 and 4 only |
| Three days, 10 Mar 2027, the day after Day 3 | Showcase, day 30 | The showcase card |

- None of Today's practice links says how long a task takes. Each takes about 15 minutes, and needs an AI account. A toy problem line says about five minutes.
- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 78:

| Screen | Audit 78 | Now |
|---|---|---|
| Today | 4.0 s | 3.7 s |
| A toy problem | 4.1 s | 4.1 s |
| A slide | 4.1 s | 4.0 s |
| A step's mind map | 6.4 s | 6.4 s |
| The course at a glance | 6.9 s | 6.9 s |

- The decisions log: 71 decisions. What holds now names the 56 that hold; 2 were replaced, and 13 were plans for their round.
- Plain meanings: the first use of each of the 13 words in Words we use is marked on every screen of course content. A check taps one by finger and by keyboard.
- Harman's review: 29 pages and the screen reader guide, none approved yet.

## Audit 78, followed up

| Audit 78 asked | Where it stands |
|---|---|
| 1. The check on the word step turned round (F77) | Done in v0.79. It found eleven lines at once. |
| 2. The checks in half the time, and a quick run for a draft (F75) | Done in v0.80: 244 seconds, the same lines in the same order. A first draft stopped following links and still passed, so a new check fails if any slide goes unopened. |
| 3. What holds now, at the top of the decisions log (F76) | Done in v0.82, held by a check. |
| 4. Dead code out, held by a check (F78) | Done in v0.82. Audit 78 was wrong about two style classes: they colour the table map's seventh and eighth helpers. |
| 5. Harman's review, and someone to listen (F20, F12) | Not started. Both wait on him. |
| Stop growing lists of wrong words | Held. |
| Stop leaving a replaced decision unmarked | Held, by a check. |
| Stop running every check for a one word draft | Held: `--content` runs in a second. |

## What works

- A leader who goes from Today to a task now meets the training switch where the task starts, inside Which data is safe here.
- A special word explains itself on a tap, in the words of Words we use, and never on a leader's own writing.
- Every screen opens in under 7 seconds on slow wifi, and Today in under 4.
- The decisions log says what is true today in 29 lines, and a check keeps it honest.

## Findings by archetype

Findings are numbered on from audit 78, which ended at F78.

### 1. The time poor sceptic (lead)

Works: Today is short, and the practice task page reads in order: what is safe, what we do, when it is done.

- F79. The day after a session, Today moves on and drops what we just learned.
  - Today offers the next thing only for the coming session's steps. After Chat 2, which teaches step 1, Today offers step 2's practice task; step 1's check has gone.
  - After Day 1 (steps 1 and 2), Today offers the practice tasks for steps 3 and 4, which we have not met yet.
  - The decks close by pointing to the checks (v0.57). Today, where a leader lands between meetings, does not.
  - Fix: Today's What comes next leads with the steps the last session taught. Each shows its next thing: the practice task, then the check, then a toy problem. Once those are done, the coming session's steps follow. A check walks Today through every date of both groups.
- F80. A leader with ten minutes is offered a fifteen minute task, with no time on it.
  - Today's practice links name no time. The task takes about 15 minutes, and an AI account.
  - Fix: every offer on Today says how long it takes, from the content files: the practice task, the check's five questions, the toy problem's five minutes, the learning log's two.
- F81. Before the first chat, Today has nothing to try.
  - A coffee chat leader who opens the app today sees the calendar and the plans. This is the first look most leaders will get, a month before we meet.
  - Fix: when no step is due, Today offers one short thing: the first toy problem, about five minutes, on made up material, with no account needed.

### 2. The accessibility user

Works: the marked words are real buttons, with a state a screen reader names, and axe finds nothing with a meaning open.

- F82. Nobody has heard a marked word on a screen reader. Mid sentence, VoiceOver may say "agent, button, collapsed", which could break the flow of a line.
  - Fix: add the step 3 practice task to the screen reader guide, with what we should hear when we tap agent. It joins F12.

### 3. The facilitator running the room

- Slides are not marked with plain meanings yet. Marking them on phones only, never on the big screen, would not change a word of Harman's decks. It is his call (see Questions).

### 4. The keen early adopter

Works: a marked word is quiet, so a fluent leader can read past it.

- Nothing new.

### 5. The data and security officer

Works: the marking never touches the journal, plans or showcase cards, and stores nothing (decision 71). The training switch now sits where every task starts.

- Nothing new.

### 6. The teacher on the receiving end

- Nothing new.

### 7. The future maintainer

Works: What holds now, every export used, and a content run in a second.

- Nothing new.

## Top five fixes, ranked

1. Today follows through on what the last session taught (F79).
2. Every offer on Today says how long it takes (F80).
3. Before the first session, one five minute thing to try (F81).
4. A marked word in the screen reader guide (F82).
5. Harman's review, 29 pages and the screen reader guide, and someone to listen (F20, F12).

## Questions for Harman

- Start afresh shows twice on Today, as he asked in v0.34 for testing. Once leaders use the app, shall it live in the footer and the menu only?
- Shall slides on a phone mark special words too? Never on the big screen, and his words stay as they are.

## What to stop

- Stop offering the next session's steps before the last session's are done.
- Stop offering a task without its time.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words, long sentences, step used for anything but the five, and now exports nothing uses. They found nothing on v0.83.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.84 | Today follows through: the last session's steps first, each with its next thing, held by a check across every date (F79) | The morning after a session |
| v0.85 | Every offer on Today names its time; before the first session, one five minute toy problem (F80, F81) | Ten minutes between meetings |
| v0.86 | A practice task opens our AI tool in one tap, beside the training switch | A leader with low fluency |
| v0.87 | A marked word in the screen reader guide (F82), and Harman's answers on Start afresh and the slides | A tester with a screen reader |
| v0.88 | Kept for Harman's review | Harman |

Then audit 88, led by the keen early adopter, as the rotation runs.
