# Audit 138: after v0.134 to v0.138

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the teacher on the receiving end, the colleague who gets a leader's tool in step 5. Their question: will what my leader hands me help, or add to my load, and can I say so?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 133, and every place where step 5's test reaches a colleague:

- the run sheet draws at once (v0.134);
- what is seen beyond the phone (v0.135);
- try the venue's wifi, on the list before each session (v0.136);
- questions on data and security come first (v0.137);
- what to bring, on the day itself (v0.138);
- step 5's test: the Before line for Day 3 and Chat 6, the slide on testing, the practice task, and what the colleague receives.

Evidence:

- The check suite: All 2793 PASS on v0.138, in 212 seconds.
- Where the ask reaches a colleague. Day 3 and Chat 6 share one Before line: "Show your build to one colleague and ask: did it help you?" A leader meets it on the schedule, on Today from the session before, on Today the day before and on the day itself (v0.138), and in the calendar file.
- What step 5's slide asks. "Did it save them time, or add to their load?" It goes on: "A request from us is hard to turn down, so let's ask in a way that makes no a fine answer." The day 90 card asks the same both ways.
- What the practice task asks. Its Done when reads "told you whether it helped".
- What the colleague receives. A link, the four lines of help (what it is for, the first tap, what to do when it goes wrong, what never goes in), and the line that it takes made up data only (decision 97). Nothing tells them how long the test takes, when we will ask, what we will ask, or that a no helps us as much as a yes.
- Why a yes comes cheap. In interviews with 40 employees, 34 said they had at least once felt unable to raise an issue they thought important with those above them. Their reasons included fear of how it would land, and a sense that it would change nothing ([Milliken, Morrison and Hewlin, Journal of Management Studies, 2003](https://doi.org/10.1111/1467-6486.00387); search summary, 15 Dec 2026). The sample is small, and the authors say so.
- What a tester's answer is worth. In a 2025 survey of 2,232 public school teachers in the United States, those who used AI each week estimated it saved them 5.9 hours a week. These are their own estimates, not measured time ([Gallup and the Walton Family Foundation](https://news.gallup.com/poll/691967/three-teachers-weekly-saving-time.aspx); search summary, 15 Dec 2026). A tester's yes is an estimate too, so we ask for something specific: what it took off their week, and what it added.
- Slow wifi on the live site, from a cold start on a phone:

| Screen | Audit 133 | Now |
|---|---|---|
| Today, fast 3G | 2.3 s | 2.1 s |
| Today, slow 3G | 4.4 s | 4.4 s |
| Run sheet on Day 2, fast 3G | 4.0 s | 2.8 s |
| Run sheet on Day 2, slow 3G | 9.8 s | 5.8 s |

- Harman's review list: 29 pages, none approved yet. Of its 69 questions, three need his word on data or security and come first; then 17 are on pages needed by Chat 1.
- The decisions log: 113 decisions. What holds now names 87 that hold; 2 were replaced, and 24 were plans for their round.

## Audit 133, followed up

- F119, the public relay: waits for Harman. Meanwhile v0.136 put the relay check on the list before each session, and v0.137 put his question first on his list.
- F120 and F121, what is seen beyond the phone: fixed in v0.135.
- F122, the run sheet waiting for decks: fixed in v0.134. Live, it now draws in 5.8 seconds on slow 3G, from 9.8.
- What the round found: Harman's questions on data and security sat second and 20th on his list (v0.137). On a session's own day, Today dropped what the session asked us to bring (v0.138).
- Stop adding a file to a screen's first draw without timing it: held. v0.137 and v0.138 add no file, and Today still loads 226 KB.

## What works

- Everything a colleague receives carries the data line: the tool's own screen, the message with the link, and its help (decision 97).
- Step 5's slide asks the right question both ways, keeps the test out of any appraisal, and shares a tester's words only with their OK, by role.
- The plans page and the day 60 card ask what gets lighter, and not only what we add (v0.105, F96).
- The step 4 notes on lead teachers now cite their source (v0.106, F98).

## Findings by archetype

Findings are numbered on from audit 133, which ended at F122.

Severity: High means someone is likely to stumble in front of the room, or lose work, or that data could reach the wrong hands. Medium means time lost, or a risk a leader should know of and does not. Low means tidy when passing.

### 1. The teacher on the receiving end (lead)

Works: the tool tells them, on its own screen, what never goes in.

- F123 (Medium). The ask that reaches a colleague invites a polite yes. Day 3 and Chat 6's Before line says to ask "did it help you?", and the practice task is done once they have "told you whether it helped". A teacher asked by their leader will tend to say yes, which is the very thing step 5's slide warns of. Since v0.138, that line shows in five places. Fix: ask what the slide asks, whether it saved them time or added to their load, in the Before line and in Done when, with a check that holds them to it.
- F124 (Medium). The colleague gets a link with no words on what the test asks of them. They cannot tell how long it takes, when we will come back, what we will ask, or that a no is welcome. Fix: a short message on step 5's practice task, ready to copy, that says all four and keeps the data line. Its copy button says to paste it into our message, not into the AI tool. It is marked PROVISIONAL, with a question for Harman.

### 2. The future maintainer

Works: v0.137's mark is one fixed form, and a content check holds any question on Cloudflare to it.

- F125 (Low). The review file's How to use line explains pages, Shows at and Needed, but not the New in line that asks Harman a question, or v0.137's mark. Someone editing on a phone would not know either form. Fix: one more line in How to use.

### 3. The facilitator running the room

Works: the run sheet draws at once on a venue's wifi, and its list starts with the relay check.

- Nothing new.

### 4. The data and security officer

- Nothing new. F119 and the question on tools for students wait for Harman, at the top of his list.

### 5. The accessibility user

Works: v0.137's mark is white on the focus colour, at 5.0 to 1, and reads as words to a screen reader.

- Nothing new. Nobody has listened yet (F12).

### 6. The time poor sceptic

Works: v0.138 keeps what to bring on Today, under the buttons, on the session's own day.

- Nothing new.

### 7. The keen early adopter

- Nothing new. F112 waits for Harman.

## Top five fixes, ranked

1. The ask to a colleague makes no a fine answer (F123).
2. A message to copy for the colleague who tests our tool (F124).
3. Harman's call on the relay before Chat 1 (F119).
4. The review file explains its questions and the mark (F125).
5. Harman's seventeen questions for Chat 1.

## Questions for Harman

- The relay: shall we move the live room to Cloudflare before Chat 1? It stays first on your review list.
- Step 5's message to a colleague will be in my words, marked PROVISIONAL. Shall it name a time the test takes, such as ten minutes over a week?

## What to stop

- Stop writing a session's Before line as a question for someone else to answer, without reading it against the slide that teaches how to ask.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.138.
- By hand: this audit keeps to one idea a sentence, and quotes its sources by name.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.139 | The ask to a colleague makes no a fine answer (F123), and the review file explains its questions (F125), with this audit | A teacher asked by their leader |
| v0.140 | A message to copy for the colleague who tests our tool (F124) | A teacher who gets a link |
| v0.141 | What the round finds | To be seen |
| v0.142 | A walk through the two weeks between chats, on a phone with ten minutes | The time poor sceptic |
| v0.143 | Kept for Harman's answers | Harman |

Then audit 143, led by the accessibility user.
