# Audit 14: after v0.8 to v0.14

Date: 12 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the data and security officer. Since audit 07 the phone has gained four new kinds of saved work (plans, practice ticks, the calendar record, showcase cards), two files leave it (the calendar file, and a backup that now carries plans and cards), and a deck now sends leaders to outside AI tools.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 07. That covers the voice pass (v0.8), plans (v0.9), the room fixes (v0.10), practice tasks (v0.11), the calendar (v0.12), the showcase kit (v0.13) and the move 2 slides (v0.14). We also checked what became of audit 07's fixes.

Evidence:
- The check suite: All 1238 PASS on v0.14, in 212 seconds.
- Screenshots at 390 pixels wide of Today on four dates, and of the menu.
- A count of every key the app saves.
- GitHub's record of checks on the last merge to `main` (a980a58).
- Web searches on how Safari keeps a site's data, checked 12 Dec 2026.
- A read of the code and the content.

## Audit 07, followed up

| Audit 07 asked | Where it stands |
|---|---|
| 1. Run the checks on GitHub (F13) | Built in v0.9, but not running. The last merge to `main` shows no check runs and no statuses. See F30. |
| 2. QR join and a projector view (F1, F2) | Done in v0.10 |
| 3. Keep a screen reader's place (F11) | Done in v0.10 |
| 4. A security policy, and Copy results (F8, F4) | Done in v0.10 |
| 5. Harman reviews deck 1 and names the moves (F5, F9) | Deck 1 approved in v0.9. Names wait until the content settles (decision 17). |
| Venue wifi rehearsal (F3) | The console asks about it (v0.10). No rehearsal yet. |
| Space the learning log link (F6) | Still tight under Open the slides (Day 1 screenshot) |
| VoiceOver and TalkBack (F12) | Not yet |
| `tools/visits.json` repeats states (F14) | Still open. The file has grown from 468 to 932 lines. |
| Check time (F15) | 212 seconds, against about four minutes at audit 07, on a larger app |

## What works

- Nothing personal leaves the phone, still. Plans, practice ticks, the calendar record and showcase cards all stay in this browser. The relay still carries only slide numbers, choices under random ids, and counts.
- Every file that leaves the phone is one the leader makes and keeps.
  - The calendar file holds course details only: dates, times, places, the Before task and the app's link.
  - The backup says it holds everything written, and asks the leader to keep it somewhere safe.
- Untrusted input is handled with care, and the checks try each case:
  - A showcase link must start with http or https, and it is checked again when shown.
  - Card text always shows as text.
  - A tampered backup cannot run a script.
  - The security policy from v0.10 would stop any script that slipped through.
- Every practice task and every task on a slide names its safe data and where the real work goes. The checks fail any that does not.
- The calendar suits a busy leader well: one tap, a reminder they choose, and Today names any date that moves.
- The live room still holds at 101 phones on a local relay:
  - results at p95 0.04 seconds;
  - a slide change at p95 0.02 seconds;
  - after a dropped relay, the next slide reached every phone at p95 0.35 seconds.
- Today on Day 1 keeps Join the live session above the fold on a 390 by 844 screen (its top sits at 583 pixels).

## Findings by archetype

Findings are numbered on from audit 07, which ended at F15.

### 1. The data and security officer (lead)

Works: everything a phone keeps sits behind `assets/store.js`, under eleven keys:
- the group, the journal, take home cards and poll answers;
- the live room (code and a random id);
- plans, practice ticks, the calendar record (course dates only) and showcase cards;
- for a facilitator, the room and its answers.

- F16. Safari on an iPhone may clear all of it.
  - The risk: WebKit's tracking prevention deletes a site's script written storage, which includes the browser storage we use, after seven days of Safari use with no interaction on that site ([WebKit, March 2020](https://webkit.org/?p=10218)). A web app added to the Home Screen keeps its own count, and WebKit says its removal skips that app's own site ([WebKit, November 2020](https://webkit.org/blog/11338/cname-cloaking-and-web-privacy/)).
  - Why it matters here: leaders go a fortnight between coffee chats and two months between the day 30 and day 90 showcases. A leader on Safari could open the app to find the journal, the plans and the showcase card gone.
  - Where we stand: the app does not ask the browser to keep its data, and it has no web app manifest, so a Home Screen icon may open as a plain Safari tab. Today even tells leaders, after the last session, "Whatever you keep in this app stays on this phone, for as long as you need it."
  - Source: checked 12 Dec 2026, by web search only, since webkit.org does not open from where we build. Harman, please open both posts once.
  - Fix, in four parts:
    - correct that line, and the journal's own note;
    - ask the browser to keep our data;
    - add a manifest and help for putting the app on the Home Screen;
    - a gentle nudge on Today to make a backup, when there is written work and no backup for two weeks.
  - One catch: a Home Screen app keeps its data apart from Safari's. So the help must say that moving to it takes a backup and a restore.
- F17. The showcase QR code shares whatever sits behind the link with the whole room.
  - The day 30 checklist asks leaders to "Open your link on a phone that is not yours, so you know it works for others too", which nudges them to open sharing wide.
  - If the build is a sheet or a form holding student or staff data, the show screen hands it to 80 phones.
  - The card's own check covers names on the card, not what the link opens.
  - Fix: a line beside the link field and in the checklist, so that whatever opens from the link holds no student or staff data, since everyone in the room can open it. Plus a short reminder on the show screen before the code appears. This changes PROVISIONAL content, so it goes to Harman.
- F18. The move 2 deck and the practice tasks send leaders to free AI accounts, and nothing says what happens to what we type there.
  - The slide "Every task here works on a free account" names what a free account can do. It is silent on whether the provider keeps our text, or uses it to improve its models.
  - That is the very reason we use public and made up material, and a data officer will ask for it to be said.
  - Fix: one verified line for each common tool, with a source and the date checked, on that slide and in the practice tasks' introduction. Where there is a setting to turn training off, it should name that setting.
- F19. The relay is still the public test broker (F7). This is unchanged and low risk, and decision 14 records its limits. Fix: the Cloudflare move, which has not started. It has waited on Harman at a computer for two audits now.

### 2. The time poor sceptic

Works: the calendar, plain words, and How this screen works on every screen. A leader the week before Day 1 sees the Before task first ("Pick one task from your week… Bring it.").

- F20. Most of the course is still draft.
  - 16 of the 17 content files carry Status: PROVISIONAL; only the move 1 slides are approved.
  - Audit 07 planned plans, practice tasks, the showcase kit and deck 2, so writing them was no lapse. Still, drafts are piling up faster than one reviewer can clear them.
  - A sceptic meets a Draft or To be confirmed tag on nearly every screen.
  - Fix: Harman's review, in the order a leader meets things: the schedule (dates and places), the course overview, the practice tasks, the showcase questions, then the move 2 deck. A review list on the facilitator's screen, linking to each file's edit page on GitHub, would make that a phone task.
- F21. Today keeps growing.
  - On Day 1 it holds 11 things to tap and 155 words, and runs to about two screens. Four of those links sit under What comes next: two practice tasks, the calendar and the plans. None of them helps during the session.
  - The week before, the calendar link sits under What comes next, although that week is when it helps most.
  - Fix:
    - on a session day, What comes next keeps the Before line and the practice tasks;
    - the calendar moves up to What to do now in the week before a session;
    - space the learning log link (F6).
- F22. The menu has eleven items, plus four coming, and runs past two screens (1808 pixels). Three of them hold private writing (Journal, Your plans, Your showcase), and to a newcomer they look alike. Fix: group the menu under three headings: our sessions, what is yours on this phone, and about the course.

### 3. The facilitator running the room

Works: since v0.10, the QR join, the screen view, walking in beside walking out, Copy results, and the named fallback. The live room's code is unchanged since then, and the load figures hold.

- F23. Day 1 of the three day group runs two decks (moves 1 and 2), and a room holds one deck.
  - To move on, we close the room, open another with a new code, and 80 people join again.
  - Phones already follow a change of deck: they check it against our own list (`assets/live.js`).
  - Fix: a Next deck button on the console that keeps the room and its code. It is a small change.
- F24. The move 2 deck gives each quick win five minutes, with no timer on the console or the screen. Fix: the task timer Harman chose, after CoCher's countdown.
- F25. The deck's notes name table helpers, but nothing shows which tables each helper looks after. Fix: the table map with helpers Harman chose, after CoCher's pods layout.
- F3 is still open: no rehearsal on a venue's wifi yet. This one is Harman's to do.

### 4. The teacher on the receiving end

- F26. This is partly answered now.
  - The day 90 card asks who tested the build and what changed for them, and move 5's practice task tests with one person.
  - Still, nothing asks whether a build added to a teacher's load, and moves 3 to 5 have no slides.
  - Fix:
    - one more question on the day 90 card ("Did it save them time, or add to their load?"), for Harman to approve;
    - a teacher check in each later deck (F9).

### 5. The keen early adopter

Works: five practice tasks, a plan for each stage, and a showcase card with a QR code.

- F27. A keen VP can finish every practice task in about 75 minutes, and nothing comes after. Fix: a Go further line on each task, drawn from the 101's pack, once Harman has reviewed the tasks. Not a build for now.

### 6. The accessibility user

Works:
- axe finds nothing on any screen the checks open, at either size.
- Every tap target is at least 48 pixels. The checks caught a 21 pixel link field in v0.13, before it merged.
- The QR code on the show screen has a text label.
- Nothing scrolls sideways at 320 pixels.

- F12 is still open, and it matters more now. Three things are new since audit 07 and have never met a screen reader: the calendar's reminder choices, the showcase form and the show screen. Fix: a ten minute pass with VoiceOver and with TalkBack before the first run.
- F28. The app's own files have grown from about 99 KB to about 170 KB (HTML, CSS and JavaScript, before content), and every screen loads all of them at the start. That is still light, with no images or web fonts, and GitHub serves it compressed. Watch it. Fix, when it passes 250 KB: load the live room, the calendar and the showcase only when they are opened.

### 7. The future maintainer

Works:
- No build step. Content is still Markdown that Harman can edit from a phone.
- Storage and sync each still sit behind one module.
- Decisions 16 to 25 record every call since audit 07.
- The schedule file explains its own rules for times and names.

- F29. The schedule now has rules that are easy to break from a phone:
  - times must be written one way for the calendar;
  - a session's name must not change, because the app knows each session by it.
  Both rules are written in the file, but with F30 open, a slip reaches leaders unchecked. Fix: F30 first. Then the checks warn about any time the calendar cannot read.
- F30. The checks on GitHub do not run.
  - The workflow arrived in v0.9, yet the last merge to `main` shows no check runs, and its commit status is empty.
  - Harman's edits from his phone still reach leaders with nothing guarding them. That was audit 07's top fix.
  - Fix: Harman switches on Actions in the repository's settings (Settings, then Actions, then General, and allow actions), then makes one small edit to watch a run.
- F14 is still open. Fix: name each saved state in `tools/visits.json` once, and refer to it.

## Top five fixes, ranked

1. Keep leaders' work from being cleared (F16). It is the only finding where a leader loses work, and the first date in the schedule, a placeholder, is 14 Jan 2027.
2. Switch on the checks on GitHub (F30). This is Harman's, in Settings, and takes about two minutes.
3. Say what is safe behind a showcase link and on a free account (F17, F18): one line each, verified.
4. The room: Next deck in the same room, the task timer and the table map (F23, F24, F25).
5. Thin Today on a session day, group the menu, and give Harman a review list for his drafts (F20, F21, F22).

## What to stop

- Stop adding a link to Today with every build. A new screen gets a place in the menu. It gets a place on Today only when it is the leader's next step.
- Stop telling leaders their work stays on the phone for as long as they need it. That holds on most phones, but not on Safari after a quiet week.
- Stop listing the Cloudflare move as a numbered iteration until Harman has a date for it. Two audits in a row have planned it, and it waits on him, so we build what we can without it and keep it ready.

## Writing rules check

- The checks scan every Markdown file and every rendered screen for hyphens, dashes and banned words: nothing found on v0.14. They caught three slips before merge: "CoCher" written with a hyphen in two files in v0.14, and a hyphen in a test link in v0.13.
- Read by hand on the screens in this audit: no forced doublets and no heavy emphasis. One phrase reads oddly: the journal's "which is saved state again". We fix it with F16, since that note changes anyway.
- The scan cannot judge voice. The move 2 deck, the practice tasks and the showcase questions were written after the voice pass and follow `CLAUDE.md`'s rules, but they have not met Harman's ear. That is part of F20.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.15 | Keep your work safe: ask the browser to keep our data, a manifest and help for the Home Screen, a backup nudge on Today, the corrected lines; the showcase link line and the free account line, verified (F16 to F18) | A leader who comes back after a quiet month and finds the journal still there |
| v0.16 | The task timer on the console and the screen view, after CoCher's countdown (F24) | Five minutes on a quick win, with 80 people in the room |
| v0.17 | The table map with helpers, after CoCher's pods layout, and Next deck in the same room (F25, F23) | Day 1, from move 1 to move 2 without losing the room |
| v0.18 | A PowerPoint copy of any deck, made in the browser with no outside script | A facilitator whose venue wifi fails, or who would rather present from PowerPoint |
| v0.19 | Today and the menu, thinned for a phone between meetings, and a review list of drafts for Harman (F20 to F22) | A Principal with ten minutes |
| v0.20 | The move 3 deck, once Harman has reviewed move 2 | Day 2 |
| v0.21 | Kept free for what Harman's review of the drafts asks for | The course in his voice |

The Cloudflare move takes the next free slot as soon as Harman can set it up. It brings cohort code login, sharing with the cohort and with Harman, the gallery, a private relay, a calendar that updates itself, and a copy of each leader's work kept on the server. Then audit 21.
