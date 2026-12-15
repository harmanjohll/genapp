# Audit 93: after v0.89 to v0.93

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the facilitator running the room, Harman with 80 leaders live, a month before Chat 1 on 14 Jan 2027. Their question: what could go wrong in that room, and can we find out before the day?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 88:

- Pair and AIBots, one tap from every task, on a government device (v0.89);
- Today, for a leader who is ahead, with Go further as the last thing on a step (v0.90);
- pass a task on to a colleague, by the phone's share sheet or a copied link (v0.91);
- a welcome for the colleague we pass it to (v0.92);
- Today picks up what a leader started on their own (v0.93).

Evidence:

- The check suite: All 2745 PASS on v0.93, in 283 seconds. The live check runs a facilitator, one phone and 100 simulated phones on a local relay, and a drop and a reload in between.
- The live room's relay is HiveMQ's public broker, over a secure WebSocket on port 8884. HiveMQ says it is shared and public, and not meant for production use. Its community forum says it limits how fast connections may arrive ([HiveMQ](https://hivemq.com/public-mqtt-broker), [HiveMQ community](https://community.hivemq.com/t/can-not-connect-to-broker-hivemq-com-rate-exceeded/3353); read through search summaries on 15 Dec 2026).
- In a venue, 80 phones on one wifi reach the relay from one public address. When the wifi drops for a moment, every phone loses its socket at once.
- Our phones try again after one second, give or take a quarter. In a simulation of 80 phones, about 23 reconnect in the busiest tenth of a second. Spread over two seconds, as AWS advises with full jitter, that falls to about 10 ([AWS Architecture Blog](https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/), read through a search summary on 15 Dec 2026).
- To test the relay, the console asks the facilitator to open a room on the venue's wifi, join from a phone, and answer a poll. There is no quicker test, so the console cannot simply say whether this network reaches the relay.
- Chat 1 runs the opening slides from start to finish, in two hours. On Day 1 the same slides fill 75 minutes, from 8.45am to 10am. The run sheet gives Chat 1 no times.
- Arriving at a task's Go further part by its address, the focus lands on Want to go further? About 10 minutes. A screen reader hears that, and no word of which task it is.
- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 88. The first run timed out on the course at a glance once, at 60 seconds; a rerun drew it in 7.0 seconds, as before, and an unthrottled load took 2.3.

| Screen | Audit 88 | Now |
|---|---|---|
| Today | 3.5 s | 3.6 s |
| A toy problem | 4.0 s | 4.0 s |
| A slide | 4.0 s | 4.1 s |
| A mind map | 6.4 s | 6.5 s |
| The course at a glance | 7.0 s | 7.0 s |

- The decisions log: 83 decisions. What holds now names 66 that hold; 2 were replaced, and 15 were plans for their round.
- Harman's review: 29 pages and the screen reader guide, none approved yet; 44 questions now wait at the top of the review list.

## Audit 88, followed up

| Audit 88 asked | Where it stands |
|---|---|
| 1. Pair and AIBots one tap from every task (F86) | Done in v0.89, held by a content check on every task. |
| 2. Today for a leader who is ahead (F83, F84, F85) | Done in v0.90, held by five new Today cases. v0.93 added a step a leader started on their own. |
| 3. Pass a task on (F87) | Done in v0.91, with the phone's share sheet where there is one. v0.92 added the other end: a welcome for someone with no group. |
| 4. Harman's answers | Waiting. No answers came this round, so v0.92 and v0.93 took what the round found. |
| 5. Someone to listen (F12) | Not started. |
| Stop making the open tools easier to reach than the safe ones | Held. |
| Stop treating a leader who is ahead like one who has not started | Held, by the Today walk. |

## What works

- The live room has a plan for a bad network: present from the console, and phones follow at their own pace.
- The live check proves 100 phones, a drop and a reload on a local relay, every time the suite runs.
- A leader can pass a task on in one tap, and the colleague is told where it comes from.
- Today keeps to two offers, each with its time, for a leader at any pace.

## Findings by archetype

Findings are numbered on from audit 88, which ended at F87.

### 1. The facilitator running the room (lead)

Works: the console counts the phones, keeps the room through a reload, and says what to do if the relay fails.

- F88. Chat 1 has no plan for its two hours.
  - The run sheet says the opening chat runs the opening slides from start to finish. On Day 1 those slides take 75 minutes, so about 45 minutes of Chat 1 are unplanned.
  - Fix: Harman's call. We can draft a Chat 1 table from the slides we have, marked PROVISIONAL, such as the opening, then a short build on the hour each leader brought.
- F89. After a drop, every phone tries again at the same moment.
  - A public broker that limits how fast connections arrive, one public address for the whole room, and retries bunched into half a second: together they could turn a blip into refusals.
  - Fix: spread each wait evenly from nothing up to its limit, starting at two seconds, as AWS advises. The live check's drop must still recover within ten seconds.
- F90. There is no quick way to test the relay from a network.
  - A facilitator a month out could test the venue, or the school's own network, in a minute. Today it means opening a room and joining it from a phone.
  - Fix: a Check the relay from here button on the console. It connects, sends one message to itself, and says how long the answer took, or that nothing came back.

### 2. The data and security officer

Works: a passed on link carries the screen's address only, and a check holds that (decision 81).

- The relay check in F90 must send nothing but a random number, on a topic of its own, and keep nothing. Audit 98 leads with this reader.

### 3. The teacher on the receiving end

Works: a teacher handed a task is told where it comes from, and every task names its safe data.

- Nothing new.

### 4. The accessibility user

Works: a marked word is said aloud as it opens; the pass on button says what it did, in a status line.

- F91. Arriving at Go further by its address, a screen reader hears no task name.
  - The focus moves to the fold's summary, past the heading, so a listener hears Want to go further? and the time, and nothing more.
  - Fix: the summary names the task for a screen reader, through the heading it belongs to.
- Nobody has listened yet (F12).

### 5. The time poor sceptic

Works: What comes next stays at two lines, whatever a leader has done.

- Nothing new.

### 6. The keen early adopter

Works: Go further is now offered, and a step started early comes first.

- Nothing new.

### 7. The future maintainer

Works: the crawl now names the Go further address, after a Today change quietly dropped ten of its page checks.

- Today's offers now follow rules from four decisions (73, 74, 80, 83). What holds now lists them in one line, and the Today walk holds each. A further rule should come with a case in that walk, or not at all.

## Top five fixes, ranked

1. A relay check on the console, so a facilitator can test any network in a minute (F90).
2. Spread out the phones' retries after a drop (F89).
3. A plan for Chat 1's two hours, for Harman to decide (F88).
4. A task's name, heard on arrival at Go further (F91).
5. Someone to listen with a screen reader (F12).

## Questions for Harman

- Chat 1 runs the opening slides in about 75 minutes. What shall fill the rest of its two hours? We can draft a table for him to change.
- Start afresh shows twice on Today. Once leaders use the app, shall it live in the footer and the menu only?
- Shall slides on a phone mark special words too? Never on the big screen, and his words stay as they are.
- Are pair.gov.sg and aibots.gov.sg the addresses our leaders use?
- Which venue is Chat 1 in, and can someone try its wifi with the relay check once it ships?

## What to stop

- Stop leaving the crawl to find an address through what Today happens to offer; name it in the visits.
- Stop adding a rule to Today without a case in the Today walk.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences, and the content and screens for step used for anything but the five. They found nothing on v0.93.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.94 | A relay check on the console (F90), with this audit | A facilitator, a month out |
| v0.95 | The phones' retries spread out after a drop (F89) | The room, when the wifi blinks |
| v0.96 | A task's name heard on arrival at Go further (F91) | A screen reader user |
| v0.97 | Kept for Harman's answers, Chat 1's plan first (F88) | Harman |
| v0.98 | Kept for what v0.94 to v0.97 find | Whoever it finds |

Then audit 98, led by the data and security officer, three weeks before Chat 1.
