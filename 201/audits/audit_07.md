# Audit 07: after v0.1 to v0.7

Date: 12 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the facilitator running the room, since v0.7 put live sessions in.

What we audited: everything live at `harmanjohll.github.io/genapp/201/`. Today, groups and the schedule, the course in Markdown, five verified examples, the journal, the move 1 slides, and live sessions.

Evidence: the check suite (All 682 PASS on v0.7), screenshots at 390 and 1280 pixels wide, a live room test with 101 phones on a local relay, and a read of the code and content.

## What works

- Today does its job. On a session day, a phone shows the session, the one thing to do, and Join the live session, all above the fold (390 by 844 screenshot).
- The live room holds at 101 phones on a local relay. Results reach every phone at p95 0.11 seconds; a slide change at p95 0.04 seconds. When the relay dropped every connection, all reconnected by themselves and the next slide reached every phone at p95 0.34 seconds.
- Privacy is built in. The journal never leaves the phone. Relay messages carry no names and no typed text. Phones show only our own slides and numbers, whatever arrives.
- The app is light: about 99 KB of HTML, CSS and JavaScript before content, with no images, web fonts or third party scripts.
- One command checks everything, including the writing rules on the words people read.

## Findings by archetype

### 1. The facilitator running the room (lead)

Works: Back and Next by button or arrow key, the phone count, results shown only when you choose, and reconnecting by itself.

- F1. A first timer needs five steps to join: open the app, pick a group, tap Join the live session, type the code, tap Join. With 80 people that costs two or three minutes of the session. Fix: put a QR code and a direct link on the console. The link opens the room and skips the group step.
- F2. There is no projector view. The console shows your notes, so it cannot go on the screen. A second screen joined as a phone shows a narrow phone column on a big screen. Fix: a screen view with big type, the code and QR, and the results when you show them.
- F3. The public relay has not been tried on a venue network, and the console has no fallback. Phones point to their own pace after three failed tries; the console only says Reconnecting. Evidence: this build container could not reach the relay, so the load test ran on a local one. Fix: a rehearsal step the day before on the venue wifi, and a console message that names the fallback: present from the slides, and leaders follow at their own pace.
- F4. Results go when the room closes, and walking in cannot sit beside walking out. The move 1 notes ask you to "show this against the walking in result". Fix: show the two polls side by side on the console, and add Copy results before closing.

### 2. The time poor sceptic

Works: Today, plain words, and How this screen works on every screen.

- F5. Most of the course is draft: every course page, the five moves (still unnamed), and one deck of five. A sceptic sees Draft tags everywhere and may wonder whether the course is ready. Fix: Harman's review, not a build.
- F6. On Today, the learning log link sits tight under Open the slides (390 pixel screenshot). Fix: space it.

### 3. The data and security officer

Works: storage sits behind one module. What a phone keeps: the group, the journal, take home cards, poll answers, the live room code with a random id, and for a facilitator, the room and its answers. Nothing personal is sent. The journal backup already warns that the file holds everything written.

- F7. The relay is a third party service, which the 101's own notes call a public test broker. Only slide numbers, poll choices under random ids, and counts travel, so the risk is low, and decision 14 records the limits. Fix: replace it at the Cloudflare move with a private room that only the facilitator can drive.
- F8. There is no Content Security Policy. If a rendering bug ever let a script through, nothing would stop it running. Fix: a policy in the page that allows scripts from this site only, and connections to this site and the relay only.

### 4. The teacher on the receiving end

- F9. Nothing yet speaks to the teacher. Moves 4 and 5 (the teacher demonstration and the hand over) have no slides, and no example comes from a teacher's own workflow. Fix: when those decks are written, each build carries a teacher check: one teacher tries it and says whether it saved time. This needs Harman's material.

### 5. The keen early adopter

- F10. There is little to do beyond reading: no practice tasks, no plans, nothing to build. A keen VP finishes the app in 15 minutes. Fix: practice tasks for each move, using open data, and the 30, 60 and 90 day plans.

### 6. The accessibility user

Works: axe finds nothing on any screen at either size; every tap target is at least 48 pixels; nothing scrolls sideways at 320 pixels; body type is 18 pixels.

- F11. When the facilitator moves on, a screen reader user loses their place. The element they were on is replaced, so focus drops to the top of the page. The status line says the slide number but not its title. Fix: if focus was in the slide, move it to the new title, and say the title in the status line.
- F12. axe cannot judge meaning or order. No one has used the app with VoiceOver or TalkBack. Fix: a ten minute pass with each before the first run.

### 7. The future maintainer

Works: no build step; course text is Markdown that Harman can edit on GitHub from a phone; storage and sync each sit behind one module; PORTABILITY.md lists what moves.

- F13. An edit made on GitHub goes live with no checks. The checks run only when Claude runs them, so a hyphen or a broken link can reach leaders. Evidence: the E21CC Log has a GitHub workflow that runs its tests; this app has none. Fix: a workflow that runs the checks on every change to `201/`.
- F14. `tools/visits.json` repeats the same saved journal five times, 468 lines in all. Fix: name each saved state once and refer to it.
- F15. A full check takes about four minutes and needs three packages. Acceptable today; watch it as screens grow.

## Top five fixes, ranked

1. Run the checks on GitHub for every change to `201/` (F13). Harman edits from a phone, and today nothing guards those edits.
2. Join by QR code or link, skipping the group step, and a projector view (F1, F2).
3. Keep a screen reader user's place when a live slide changes (F11).
4. A Content Security Policy, and Copy results before a room closes (F8, F4).
5. Harman reviews deck 1 and names the moves before any more decks are written (F5, F9). This is his call; content waits on it.

## What to stop

- Stop writing new course content ahead of Harman's review. One draft deck is enough to react to. Five would set a direction he has not chosen.
- Stop counting checks as progress. 682 PASS says the app is sound, not that a leader learns anything. Each next iteration names the leader moment it serves.
- Stop trusting the local relay alone. Before any real session, rehearse on the venue network.

## Writing rules check

- The checks scan every Markdown file and every rendered screen for hyphens, dashes and banned words: nothing found on v0.7.
- Code comments, read by hand: no banned words.
- The scan cannot see forced doublets or heavy emphasis. Read by hand on the screens in this audit's screenshots: none found. A full read belongs with Harman's content review.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.8 | 30, 60 and 90 day plans, kept on the phone; the checks on GitHub for every change | A leader sets the goals the course is judged by; fix 1 |
| v0.9 | Room fixes: QR and link join, projector view, focus on slide change, Copy results, the policy | The first two minutes of a live session; fixes 2 to 4 |
| v0.10 | Practice tasks: one small, safe task for each move, open data only, each naming its safe data and platform | The keen VP between sessions |
| v0.11 | Calendar: add any session to your calendar, with a reminder the day before | The sceptic who forgets the date |
| v0.12 | Showcase kit: one thing built, one check on it, one thing that broke, kept on the phone and ready to show | The day 90 showcase |
| v0.13 | The move 2 deck, written from Harman's review of deck 1 | Day 1, second half |
| v0.14 | The Cloudflare move: cohort code login, sharing with the cohort and with Harman, the exchange | Leaders learning from each other |

v0.14 moves earlier as soon as Harman is at a computer to set up Cloudflare. Then audit 14.
