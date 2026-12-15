# Audit 133: after v0.129 to v0.133

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the data and security officer, thirty days before Chat 1 on 14 Jan 2027. Their question: what leaves a leader's phone, who could see it, and what could a stranger do with it?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 128, and what the app tells leaders about where their data goes:

- the console shows your notes at a glance (v0.129);
- the console names the next slide (v0.130);
- preparation moves out of the notes (v0.131);
- Show results stays in reach (v0.132);
- the notes keep to the room (v0.133);
- What does this app keep on our phone?, and the hosts that every visit touches.

Evidence:

- The check suite: All 2792 PASS on v0.133, in 219 seconds.
- What talks to the network: the page's policy still allows this site, the relay and a test relay on the same computer, and nothing else. No version this round added a host.
- What travels on the relay: the same as at audit 98. A phone sends hello with a random id, and its answer as a number. The console sends the deck, the slide, the totals, the timer, the answer once shown, and the table map as numbers.
- v0.132's count beside Show results comes from answers the console already held. The table helpers' names stay on the facilitator's laptop.
- What stays on a phone: 20 saved keys, from 18 at audit 98. The new ones are halfway (v0.120) and answers, which holds Harman's typed replies on the review list. Each is listed on What does this app keep on our phone?, with when it leaves, and a check holds the list.
- No secrets: a scan of the 135 files in `201/` for keys, tokens and passwords found none.
- The relay, read through search summaries on 15 Dec 2026. HiveMQ says its public broker is shared, needs no account, and is not meant for private or production data ([HiveMQ](https://www.hivemq.com/mqtt/free-mqtt-broker/)). The MQTT community's list of public brokers gives it no service guarantee ([mqtt.org wiki](https://www.github.com/mqtt/mqtt.org/wiki/public_brokers)).
- The host, read through a search summary on 15 Dec 2026. GitHub logs and stores the internet address of every visitor to a GitHub Pages site, for security, signed in or not ([GitHub Docs](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)). A relay, too, sees the address of each phone connected to it. Neither is said anywhere a leader reads.
- The app teaches that a page on GitHub Pages is public, in step 5's practice task and a knowledge check. It does not say that the host logs each visitor, which matters once a leader's tool reaches students.
- The run sheet on a slow connection. v0.131's Before list loads the slide reader, the deck list and three decks before the run sheet draws a word. Day 2, from a cold start, on this computer's server:

| Connection | v0.130 | v0.133 |
|---|---|---|
| Fast 3G | 2.3 s, 24 files | 3.8 s, 31 files |
| Slow 3G | 7.4 s | 11.8 s |

- On the live site, v0.133's run sheet draws in 4.0 seconds on fast 3G and 9.8 on slow 3G. Today draws in 2.3 and 4.4.
- Harman's review list: 29 pages, none approved yet. Of the questions waiting, 16 are on pages needed by Chat 1.
- The decisions log: 112 decisions. What holds now names 87 that hold; 2 were replaced, and 23 were plans for their round.

## Audit 128, followed up

- F115, notes below the first screen: fixed in v0.129. A flow holds the notes on the first screen on all 188 slides, on a phone and a laptop.
- F116, preparation among the cues: fixed in v0.131, as planned, since Harman had not said otherwise. Twelve slides have a Before line, and the notes now average 36 words, from 40.
- F117, the next slide: fixed in v0.130.
- Where Show results lands: found and fixed in v0.132. After Next it was in view on 14 of 36 polls on a phone, and 3 of 36 on a laptop. Now it is in view on all of them.
- F118, build history in two notes: found and fixed in v0.133.
- Stop adding to the notes without reading them where they show: held. Each Before line was read on the console, the run sheet and the PowerPoint copy.
- Stop checking the console at laptop size alone: held. The console flow walks a phone and a laptop.

## What works

- Nothing a leader writes reaches the relay. The live room carries numbers and slide positions only, and the live check sends forged messages on every run.
- The relay sees which table helper has a table by number, never by name.
- What does this app keep? lists every key, and Start afresh clears them.
- The page loads no outside script, font or image, so no third party sees what a leader reads.

## Findings by archetype

Findings are numbered on from audit 128, which ended at F117; v0.133 added F118.

Severity: High means someone is likely to stumble in front of the room, or lose work, or that data could reach the wrong hands. Medium means time lost, or a risk a leader should know of and does not. Low means tidy when passing.

### 1. The data and security officer (lead)

Works: the live room sends nothing a leader writes, and a phone draws no stranger's words.

- F119 (Medium). The live room rides a public test relay, which its owner says is not for production. What travels is anonymous, so the risk is to the room's running and to its counts, not to anyone's words. The console already warns of forged answers (v0.99), and the room carries on without the relay. Fix: Harman's call between Cloudflare before Chat 1, and the public relay with its fallback. Meanwhile, the list before each session can name the relay check on the venue's wifi.
- F120 (Low). Leaders are not told that GitHub keeps each visitor's internet address, or that the relay sees a phone's address while it is in a room. Fix: a short part, Beyond this phone, on What does this app keep on our phone?, with its source.
- F121 (Low). That page says the live site "always uses its own relay", which reads as if we run one. Fix: say it uses the public relay that How live rooms work names.
- For Harman: step 5's practice task ships a tool on GitHub Pages. If students open it, GitHub logs their internet addresses. Should the data line say so, and send tools for students to AIBots? That changes what the course teaches, so we ask first.

### 2. The facilitator running the room

Works: the notes, the next slide and Show results are all in view after every Next.

- F122 (Medium). The run sheet waits for three decks before it draws, to build v0.131's Before list. On slow 3G it takes 11.8 seconds, from 7.4, and on a venue's wifi that is the facilitator's first screen of the day. Fix: draw the run sheet at once, and add the list when its decks arrive.

### 3. The accessibility user

Works: on a phone, Tab through an Ask first slide, and nothing it reaches hides under v0.132's taller bar. A check holds it.

- Nothing new. Nobody has listened yet (F12).

### 4. The future maintainer

Works: content checks keep preparation and build history out of the notes.

- Nothing new.

### 5. The keen early adopter

- Nothing new. F112 waits for Harman.

### 6. The time poor sceptic

- Nothing new.

### 7. The teacher on the receiving end

- The question for Harman under the data and security officer: a tool a leader ships may log a student's internet address.

## Top five fixes, ranked

1. The run sheet draws at once, and its Before list follows (F122).
2. Harman's call on the relay before Chat 1 (F119).
3. Beyond this phone: what the host and the relay see (F120), with F121.
4. The relay check joins the list before each session (F119, meanwhile).
5. Harman's sixteen questions for Chat 1.

## Questions for Harman

- The relay: shall we move the live room to Cloudflare before Chat 1, or run Chat 1 on the public relay with the fallback ready? HiveMQ says its public broker is not for production. Cloudflare needs your word, since it touches data.
- A tool a leader ships on GitHub Pages logs each visitor's internet address. Shall step 5's data line say so, and send tools for students to AIBots?
- Audit 128's question still stands: which device will you run the console from?

## What to stop

- Stop adding a file to a screen's first draw without timing it on a slow connection. v0.131's list put seven files ahead of the run sheet's first word.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.133.
- By hand: this audit keeps to one idea a sentence, and quotes its sources by name.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.134 | The run sheet draws at once, and its Before list follows (F122), with this audit | The facilitator, on a venue's wifi |
| v0.135 | Beyond this phone: what the host and the relay see (F120), and the relay named plainly (F121) | A leader who asks where their data goes |
| v0.136 | The relay check joins the list before each session (F119, meanwhile) | The facilitator, the day before |
| v0.137 | What the round finds | To be seen |
| v0.138 | Kept for Harman's answers on the relay and on tools for students | Harman |

Then audit 138, led by the teacher on the receiving end.
