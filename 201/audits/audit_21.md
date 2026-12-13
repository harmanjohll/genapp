# Audit 21: after v0.15 to v0.21

Date: 13 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the teacher on the receiving end. All five moves now have slides, so for the first time we can follow a leader's build from the room into a school and back again. Audit 07 led with the facilitator and audit 14 with the data officer.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 14:

- keeping work safe (v0.15);
- the task timer (v0.16);
- the table map, and the next deck in the same room (v0.17);
- the move 3, 4 and 5 slides (v0.18 to v0.20);
- the PowerPoint copy (v0.21).

We also checked what became of audit 14's fixes.

Evidence:

- The check suite: All 1635 PASS on v0.21, run for this audit, in 288 seconds.
- Screenshots at 390 pixels wide of Today on four dates, and of the menu.
- A count of slides, timed minutes and take home cards in each deck, set against the schedule.
- The size of every file the app loads.
- GitHub's record of checks on the last merge to `main` (fe9cd0c).
- A read of the code and the content.

## Audit 14, followed up

| Audit 14 asked | Where it stands |
|---|---|
| 1. Keep leaders' work from being cleared (F16) | Done in v0.15. The app asks the browser to keep its data, can sit on the Home Screen, and nudges a backup from Today. |
| 2. Switch on the checks on GitHub (F30) | Still open. The merge of v0.21 shows no check runs, and its status is empty. See below. |
| 3. Say what is safe behind a showcase link and on a free account (F17, F18) | Done in v0.15, verified 12 Dec 2026 |
| 4. Next deck, the task timer and the table map (F23 to F25) | Done in v0.16 and v0.17 |
| 5. Thin Today, group the menu, a review list (F20 to F22) | Moved after this audit by decision 32, so the decks could come first. Nothing has changed on these screens. |
| Ask about teacher load on the day 90 card (F26) | Done in v0.15. Move 5 now asks the room the same question, and move 4's day 60 sketch names a teacher task that gets lighter. |
| The PowerPoint copy (planned as v0.18) | Done in v0.21 |
| The move 3 deck, once Harman has reviewed move 2 | Moves 3, 4 and 5 are drafted (v0.18 to v0.20). Move 2 has not been reviewed yet. |
| Venue wifi rehearsal (F3); VoiceOver and TalkBack (F12) | Not yet. Both are Harman's. |
| `tools/visits.json` repeats states (F14) | Still open. 981 lines, from 932. |
| The size of the app (F28) | 203 KB at the start, from about 170 KB. The PowerPoint code (19 KB) loads only when someone asks for a copy. |

## What works

- The arc holds from move 1 to move 5. Each take home card says which plan it feeds:
  - the handover plan (move 3) feeds day 30;
  - the plan for teachers (move 4) feeds day 60;
  - the shipping plan (move 5) feeds day 90.
  The day 90 showcase card asks the questions move 5 rehearses.
- The teacher is in the room in moves 4 and 5:
  - move 4 asks what stays with the student when the tool is gone, and its day 60 sketch names one teacher task that gets lighter;
  - move 5 asks whether a build saved its tester time or added to their load, with a study of award winning principals behind it, and three lines of help so a colleague can start without us.
- Roles, never names (decision 33). Every deck, the showcase card and the plans ask for a Head of Department or a teacher, never a person.
- Every task on every slide names its safe data and where the real work goes. The checks fail any that does not, and caught one in move 3 before it merged.
- The room has what audit 14 asked for. The timer, the map and the next deck all held in the live room checks, and 101 phones still see results at p95 43 milliseconds.
- Helpers' names never leave the facilitator's laptop. The checks look for them in every relay message.
- The PowerPoint copy is made on the device, with no outside script. Its template is MIT licensed, with the licence kept beside it.

## Findings by archetype

Findings are numbered on from audit 14, which ended at F30.

### 1. The teacher on the receiving end (lead)

- F31. What happens at school never comes back into the room.
  - Every deck sends leaders away to try something and bring it back. The card notes ask for:
    - "a first run of it … along with what broke" (move 3);
    - "the skill's second draft … with what the User and the Governor found" (move 4);
    - "what their tester said, in the tester's own words" (move 5).
    The Before line for each session in the schedule asks the same.
  - No deck has a place to hear it. Decks 2 to 5 each open with their own belief and a walking in poll, and go straight on.
  - The brief puts the sharing at the centre of the design: "Gaps between chats are part of the design: try at school, come back, share."
  - It matters for the teacher most of all. The return is where a leader says what the teacher on the other end did with the build. It is also where the room hears that something added to a teacher's load, before day 90.
  - Fix: one opening slide in decks 2 to 5. Give it about ten minutes of talk at tables: what happened when you tried it, and what did the person on the other end say? Add a short poll (It worked, It half worked, It broke) so the facilitator knows which stories to ask for. Roles only, no names. PROVISIONAL, for Harman.

### 2. The time poor sceptic

Works: the calendar, the backup nudge and the plain words on every screen. A leader after the course meets five links, and the first is their plans.

- F20 has grown.
  - 19 of the 20 content files are still drafts; only the move 1 slides are approved. At audit 14 it was 16 of 17.
  - That was by design (decision 32 put the decks first), but no reviewer can clear 19 files in one sitting from a phone.
  - By the placeholder dates, the schedule and the course overview are first needed on 14 Jan 2027, a month from now. The move 2 slides are needed on 11 Feb, move 3 on 25 Feb, move 4 on 2 Mar and move 5 on 9 Mar.
  - Fix: a review list Harman can work through between meetings. List every draft in the order leaders meet it, with the date it is first needed, two or three things to check, and a link to edit it on GitHub.
- F21 and F22 are unchanged.
  - Today on Day 1 still holds 11 things to tap and 155 words over about two screens.
  - The menu still runs to 1808 pixels.
  - The fixes from audit 14 stand.
- F33. Keep your work safe is not in the menu. A leader can reach it from Today, the journal or the backup nudge. A leader who goes looking for it, say after changing phones, will not find it. Fix: place it with Journal, Your plans and Your showcase when the menu is grouped (F22).

### 3. The facilitator running the room

Works: the timer, the map and Carry on with the next slides, so Day 1 and Day 2 each keep one room and one code all day.

- F34. An 8 hour day has no run sheet.
  - Each deck's timed tasks and talks add up to between 15 and 35 minutes. Add two polls, a card and four to six slides to talk through, and each deck runs about an hour. That is our estimate, since no deck has met a room yet.

    | Deck | Slides | Timed minutes |
    |---|---|---|
    | Move 1 | 10 | 17 |
    | Move 2 | 11 | 15 |
    | Move 3 | 12 | 25 |
    | Move 4 | 12 | 25 |
    | Move 5 | 11 | 35 |

  - A coffee chat of two hours fits one deck, with time to share back (F31).
  - The three day group runs 8.30am to 4.30pm. Day 1 holds two decks, about two hours. Day 3 holds one, about an hour, and the brief adds "plus build time". Nothing says where that time goes, how long the build blocks run, or what leaders build in them.
  - Fix:
    - a run sheet for each format, PROVISIONAL, for Harman to shape;
    - build blocks written as slides with a Time line, so the timer serves them as well.
  - How an 8 hour day runs changes what the course means, so the shape is Harman's call.
- F35. The rehearsal card on the console asks us to try the venue's wifi, but does not mention the PowerPoint copy. If the relay is blocked on the day, the screen still needs its slides. Fix: one line on that card, to keep a PowerPoint copy of the day's decks on the laptop.
- F3 is still open: no rehearsal on a venue's wifi yet.

### 4. The data and security officer

Works:

- Nothing new leaves the phone. Since audit 14 the relay also carries:
  - the seconds left on a timer;
  - the table map, as numbers only.
  Each is checked on arrival, and the checks send bad ones and see them refused.
- The PowerPoint copy holds course text only, and is made in the browser.
- The move 4 demonstration uses a made up account, and the move 5 build keeps public pages to made up data. Both slides name Pair and AIBots for the real work.

- F19 is unchanged. The relay is still the public test broker, and waits on the Cloudflare move.

### 5. The accessibility user

Works:

- axe finds nothing on any screen the checks open (159 of them, each at two sizes), the PowerPoint section included.
- Every tap target is at least 48 pixels.
- Every slide title becomes the slide's title in the PowerPoint copy, so a screen reader there can move slide by slide.

- F36. The timer shows only on the big screen, and phones never show it (Harman's choice, decision 30). A leader at the back with older eyes, or using a screen reader, has no way to know the time left. Fix: a line beside the timer on the console, asking us to say the time aloud when we start it and again with a minute to go.
- F38. axe has never scanned the table map or a running timer. Both show only in the middle of a live room, and the crawl opens the console and the screen view before a room starts. The live room checks test what the map and the timer say, but not how a screen reader meets them. Fix: run axe inside the live room checks while each one is showing.
- F12 is still open. The calendar's reminders, the showcase form, the show screen and Keep your work safe have never met VoiceOver or TalkBack.
- F28. The app loads 203 KB at the start, against the 250 KB we set as the line. At this pace we pass it in about ten iterations. Fix, then: load the live room only when it is opened, as the PowerPoint code already is.

### 6. The keen early adopter

Works: moves 3 to 5 give a keen VP more depth, with agents, the five layers, skills, connectors, memory and shipping.

- F27 is still open. A Go further line on each practice task waits on Harman's review of the tasks.

### 7. The future maintainer

Works:

- Decisions 26 to 35 record every call since audit 14.
- The PowerPoint template's source and licence sit beside it.
- The checks open every deck's PowerPoint file part by part, so a change to a deck that breaks the copy fails before merge.

- F30, for the third audit running. GitHub runs no checks on `main`. Every edit Harman makes from his phone still reaches leaders unchecked, and there are now five decks and nineteen drafts he will be editing. Fix: Settings, then Actions, then General, then allow actions. It takes about two minutes, and Claude cannot do it from here.
- F37. We raised the cap on the check suite's visits by hand, from 150 to 220, when the fifth deck went in, and the next new screen will hit it again. The checks took 212 seconds at audit 14 and take 288 now. Fix: let the cap follow the number of routes the app has, so it never needs raising by hand.
- F14 is still open.

## Top five fixes, ranked

1. Harman's review of the drafts, with a review list that puts each file in date order with what to check (F20). The first placeholder date is a month away.
2. Switch on the checks on GitHub (F30). Harman's, about two minutes.
3. Hear back from school at the start of decks 2 to 5 (F31).
4. A run sheet for each format, with build blocks the timer can serve (F34). Harman shapes the day.
5. Thin Today on a session day, and group the menu with Keep your work safe in it (F21, F22, F33).

## What to stop

- Stop adding new kinds of content before Harman's review catches up. All five decks exist. The content work after this audit fills gaps inside them (F31, F34) and makes the review quick (F20). It adds no new deck, practice task or screen for leaders.
- Stop adding to the facilitator's console until a room has used it. What the room needs next should come from a rehearsal (F3), not from us.
- Stop raising the visit cap by hand (F37).

## Writing rules check

- The checks scan every Markdown file and every rendered screen for hyphens, dashes and banned words. They found nothing on v0.21, and caught one task without its safe data line in move 3 before it merged.
- Read by hand: no forced doublets and no heavy emphasis.
- Two files Harman edits use "the one thing", a phrase our own rules list as a tell: the note at the top of `content/schedule.md` and `content/README.md`. We fix both in v0.22.
- The scan cannot judge voice. Moves 3 to 5 follow `CLAUDE.md`'s rules, with questions as pivots in most titles, but they have not met Harman's ear. That is F20 again.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.22 | A review list for Harman: every draft in date order, what to check, and a link to edit it (F20); "the one thing" rephrased | Harman with ten minutes on his phone, approving one file |
| v0.23 | What happened at school? An opening slide and poll for decks 2 to 5 (F31) | A leader back at the second chat with a story about a teacher |
| v0.24 | A run sheet for each format, with build blocks as timed slides (F34), drafted for Harman to shape | Day 3, 8.30am to 4.30pm, with one deck and a lot of building |
| v0.25 | Today thinned on a session day; the menu grouped, with Keep your work safe in it (F21, F22, F33) | A Principal with ten minutes between meetings |
| v0.26 | The room's small fixes: the PowerPoint copy on the rehearsal card, the time said aloud, axe on the map and the timer, a visit cap that sizes itself, and each state named once in `visits.json` (F35, F36, F38, F37, F14) | The facilitator the day before, and a leader at the back of the room |
| v0.27 | Kept free for what Harman's review asks for | The course in his voice |
| v0.28 | Kept free for his review; or Go further lines on the practice tasks once he has approved them (F27) | A keen VP who finished every task |

The Cloudflare move still takes the next free slot as soon as Harman can set it up. Then audit 28.
