# Audit 98: after v0.94 to v0.98

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the data and security officer, a month before Chat 1 on 14 Jan 2027. Their question: what leaves a leader's phone, who could see it, and what could a stranger do with it?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 93:

- check the relay from the console, with one random word (v0.94);
- after a drop, the phones come back spread out (v0.95);
- a task's name, heard on arrival at Go further (v0.96);
- a plan for Chat 1's two hours (v0.97);
- the questions needed soonest come first on the review list (v0.98).

Evidence:

- The check suite: All 2757 PASS on v0.98, in 282 seconds.
- What talks to the network: the app fetches its own files, and only the live room opens a socket, to the relay. The page's policy allows no other connection, and a test relay address works only when the app runs on the same computer.
- What travels on the relay: a phone sends hello with a random id, and its answer to a poll as a number. The console sends the deck, the slide number, the totals, the timer and the table map. No names, no text, nothing a leader writes.
- Who can see it: HiveMQ's broker is public and shared. Any client may subscribe to any topic, and a wildcard under our name would show every room at once ([HiveMQ](https://www.hivemq.com/public-mqtt-broker/), [HiveMQ community, securing](https://community.hivemq.com/t/securing-with-the-public-broker/2787), [HiveMQ community, wildcards](https://community.hivemq.com/t/subscription-with-wildcards/313); read through search summaries on 15 Dec 2026). So a room's four letter code hides nothing from anyone watching.
- What a stranger can do: the live check sends forged messages every run. A phone follows only the first console it hears, and only to slides that exist in decks it holds; nothing a stranger sends is drawn as text. The console, though, counts any answer with a well formed id, up to 500 a poll.
- What stays on a phone: 18 saved keys, each listed in What does this app keep on our phone? with when, if ever, it leaves. A check holds the list, and Start afresh clears them after two taps.
- What a passed on link carries: the screen's address only, with no preview date and no group (decision 81).
- The relay check sends one random word to a random topic and keeps nothing (decision 85).
- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 93. The mind map's half second may be noise; no file it loads changed.

| Screen | Audit 93 | Now |
|---|---|---|
| Today | 3.6 s | 3.7 s |
| A toy problem | 4.0 s | 4.1 s |
| A slide | 4.1 s | 4.1 s |
| A mind map | 6.5 s | 7.0 s |
| The course at a glance | 7.0 s | 7.0 s |

- The decisions log: 89 decisions. What holds now names 71 that hold; 2 were replaced, and 16 were plans for their round.
- Harman's review: 29 pages and the screen reader guide, none approved yet. 46 questions wait, and ten of them are on pages needed for Chat 1.

## Audit 93, followed up

| Audit 93 asked | Where it stands |
|---|---|
| 1. A relay check on the console (F90) | Done in v0.94, held by a flow that checks a working relay and a dead one. |
| 2. Spread out the retries after a drop (F89) | Done in v0.95. The live check counts the busiest tenth of a second as 100 phones come back: 11, against 27 before. |
| 3. A plan for Chat 1 (F88) | Drafted in v0.97, PROVISIONAL, with a question for Harman. |
| 4. A task's name at Go further (F91) | Done in v0.96, held by the screen reader guide's check and the leader flow. |
| 5. Someone to listen (F12) | Not started. |
| Stop leaving the crawl to find an address | Held late: v0.97's address for Chat 1's run sheet joins the visits in v0.99. |
| Stop adding a rule to Today without a case | Held: no Today rule changed this round. |

## What works

- Nothing a leader writes ever reaches the relay. The live room carries numbers and slide positions only.
- A phone cannot be made to show a stranger's words, and the live check proves it with forged messages every run.
- The data line comes first in Chat 1: the opening's slide on where the line is comes before the hour each of us brought, and build block one says it again.
- Nothing built this round keeps anything new, on a phone or on the console's laptop.

## Findings by archetype

Findings are numbered on from audit 93, which ended at F91.

### 1. The data and security officer (lead)

- F92. A stranger watching the relay could tilt a poll on the big screen, and the console gives no sign of it, or what to do.
  - Decision 14 accepted that anyone could read a room or send to it, since only anonymous numbers travel. That still holds.
  - The gap is the facilitator's. If a poll shows far more answers than people in the room, nothing on the console says why, or that ending the room and opening another gives a new code.
  - Fix: one line on the console, by the results: if the answers outnumber the room, or the slides move by themselves, end this room and open another. Until Cloudflare, nothing stronger fits on a public relay.
- F93. The schedule is public, and will soon name each venue beside its date and time.
  - A page on GitHub Pages counts as open to anyone (decision 61). A list of where and when school leaders gather is low risk, yet it need not be public.
  - Fix: Harman's call. We can show "In your invitation" in place of the venue.

### 2. The facilitator running the room

Works: Chat 1 has a plan, and the run sheet opens at it on and before its day.

- F94. The relay check tests the laptop's network, and the leaders' phones may be on another one.
  - At many venues the presenter's laptop is on a staff or wired network, and guests use a separate wifi. A pass on the laptop says little about the phones.
  - Fix: one sentence by the button. The console opens on a phone too, so the check can run on the leaders' wifi.
- In Chat 1, the opening's walking out poll comes before the build, since the console runs the opening to its end. We added this to Harman's question on Chat 1, and changed nothing.

### 3. The teacher on the receiving end

Works: a passed on task still names its safe data, and says where it comes from.

- Nothing new.

### 4. The accessibility user

Works: a screen reader arriving at Go further hears the task's name, and the guide says so.

- Nobody has listened yet (F12).

### 5. The time poor sceptic

Works: the review list leads with the ten questions Chat 1 needs, so a sitting of ten minutes does what matters first.

- Nothing new.

### 6. The keen early adopter

Works: nothing changed for them this round, and Today's walk still holds.

- Nothing new.

### 7. The future maintainer

Works: the drawn text check caught the coffee chat's heading overflowing as the day row grew to five columns.

- The day row now holds five columns at 12px on a phone. A sixth format would not fit, and the check would fail first; that is the right order.
- Versions: after v0.99 comes v0.100. We suggest keeping v1.0 for the version Harman approves for Chat 1, and asking him.

## Top five fixes, ranked

1. Tell the facilitator what to do if a stranger joins a room (F92).
2. Run the relay check on the leaders' wifi, from a phone (F94).
3. Harman's ten questions for Chat 1, first on his review list.
4. Venues on a public page, for Harman to decide (F93).
5. Someone to listen with a screen reader (F12).

## Questions for Harman

- Until we move to Cloudflare, anyone watching the public relay can see a room's anonymous answers, and could add fake ones. Is that acceptable for Chat 1, with the live room as an extra we can drop?
- Once each venue is known, shall the public schedule name it, or say "In your invitation"?
- After v0.99, shall we keep v1.0 for the version you approve for Chat 1?
- Chat 1's walking out poll runs before the build. Is that the order you want?

## What to stop

- Stop treating a check of one network as a check of the room's network.
- Stop counting on a room code to keep a room private on a public relay.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences, and the content and screens for step used for anything but the five. They found nothing on v0.98.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.99 | What to do if a stranger joins a room (F92), and the relay check from a phone (F94), with this audit | A facilitator, a month out |
| v0.100 | Kept for Harman's answers, his ten Chat 1 questions first | Harman |
| v0.101 | A walk through Chat 1 on the console, from the opening to build slide 10, held by a check | The facilitator on 14 Jan |
| v0.102 | Kept for what v0.99 to v0.101 find | Whoever it finds |
| v0.103 | Kept for Harman's review | Harman |

Then audit 103, led by the teacher on the receiving end.
