# Audit 78: after v0.74 to v0.78

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the future maintainer, Harman alone or the team that takes the app to Cloudflare. Their question: can I find it, change it, and know I have not broken it, without Claude in the room?

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 73:

- a screen that is slow to open says so, and the picture pages' heading levels (v0.74);
- the map and the mind maps on slow wifi (v0.75);
- every tap target at 48 pixels (v0.76);
- the checks in files by area (v0.77);
- a guide for a tester with a screen reader (v0.78).

Evidence:

- The check suite: All 2726 PASS on v0.78. It is 3563 lines in 14 files, the largest 581 lines. A guard makes sure every flow in `tools/check/flows/` runs once.
- The code: 29 modules and 7116 lines of JavaScript, 956 lines of CSS.
- Time for one full run of the checks, part by part, on this machine:

| Part | Time | Lines of result |
|---|---|---|
| Content files, read before any browser opens | 1.1 s | 65 |
| Every screen, at phone and desktop sizes | 390 s | 2630 |
| The 23 flows, together | 138 s | 31 |
| All | 529 s | 2726 |

- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 73:

| Screen | Audit 73 | Now |
|---|---|---|
| Today | 3.7 s | 4.0 s |
| A toy problem | 3.8 s | 4.1 s |
| A slide | 4.1 s | 4.1 s |
| A step's mind map | 10.4 s | 6.4 s |
| The course at a glance | 11.3 s | 6.9 s |

- From Today, as a leader usually arrives, the map takes 5.3 seconds, and a check holds it under 8. From a cold start it is 6.9, so audit 73's aim of 6 is met from Today only.
- Tap targets: a crawl of 129 screens at both sizes finds none under 48 pixels, and the suite's tap check now measures every link that stands alone.
- The decisions log: 67 entries, 365 lines, newest last. Decision 19 says the checks run on GitHub; decision 50 replaced it, and nothing on 19 says so.
- The step check: v0.78 found four lines it missed. This audit found five more, by reading every use of step in the content:
  - the plain meaning of agent, in Words we use and in the outcomes, says "works through a task in steps";
  - three answers on the Pages toy problem say "the 101's steps", which v0.72 renamed the 101's five actions.
- Dead code: three exports nothing imports (`cleanTries` in `checks.js`, `toyTries` and `mergeToyTries` in `toys.js`) and two style classes nothing uses (`.h6` and `.h7` in `app.css`).
- Setup: `MAINTAIN.md` pins Playwright 1.63.0, the version these runs use, and Node 22.
- Harman's review: 29 pages, none approved yet. The screen reader guide waits on him too, outside the review list.

## Audit 73, followed up

| Audit 73 asked | Where it stands |
|---|---|
| 1. A sign the tap was heard, read out (F71), and the heading levels (F73) | Done in v0.74, held by a check. |
| 2. The map and the mind maps on slow wifi (F72) | Done in v0.75. From Today, 5.3 seconds, held under 8 by a check. From a cold start, 6.9. |
| 3. Every tap target at 48 pixels (F70) | Done in v0.76, held by a check. |
| 4. The suite split (F74) | Done in v0.77: the same 2723 checks, by name, plus a guard. |
| 5. Harman's review, and a screen reader on a real phone (F20, F12) | The review is not started. F12 now has a guide, with a check that keeps it true; it still needs someone to listen. |
| Stop building screens that wait on many files without saying so | Held. A slow screen says so after half a second. |
| Stop drawing tap targets smaller than our own rule | Held, by a check. |
| Stop putting off the suite split | Done. |

## What works

- A change has a home. A new flow goes in the file for its area, and the suite fails if it never runs.
- MAINTAIN.md says how a change goes live from a phone or by pull request, and where each part lives, in 41 lines.
- The guards fail with a fix in their words. A small tap target names the holder it needs; a long sentence says split it in two.
- Each guard we added this round was broken on purpose once, to see it fail.

## Findings by archetype

Findings are numbered on from audit 73, which ended at F74.

### 1. The future maintainer (lead)

Works: the suite reads like a table of contents now, and `check.mjs` says what each file holds.

- F75. A full run takes nine minutes, and three quarters of it is the crawl.
  - The crawl opens 263 screens, one at a time, at two sizes. Each screen waits for the one before.
  - A one word fix to a content file waits nine minutes for checks that took one second to read it.
  - Fix: open four screens at a time, and keep the results in the same order. Add a quick run of the content checks alone, for a draft; the full run still goes before every push.
- F76. The decisions log tells history, and leaves us to work out what holds now.
  - 67 decisions sit newest last. Some replace earlier ones, and only one of them says so on the old entry.
  - Decision 19 still reads as if GitHub runs the checks. A maintainer would wait for a run that never comes.
  - Fix: a short list at the top, What holds now, each line pointing to its decision. Mark each replaced decision with the one that replaced it. A check that every decision is on the list, marked replaced, or marked as a plan for its round.
- F77. The step check only knows the phrases we have already caught.
  - It is a list of wrong uses. A new wrong use passes until someone reads it by hand, as five did this round.
  - Fix: turn it round. Every step a leader reads must match a use we allow, such as Step 3, the five steps or each step. Anything else fails until someone looks.
- F78. Code that nothing uses.
  - Three exports and two style classes are left from earlier versions. Each one makes a reader ask what calls it.
  - Fix: take them out, and add a check that every export in `assets/` is imported somewhere.

### 2. The accessibility user

Works: links are 48 pixels, a slow screen says so, and the map arrives in five seconds from Today.

- F12 still stands until someone listens. The guide asks for 30 minutes on a real phone.

### 3. The time poor sceptic

Works: the map opens in about half the time it did.

- Nothing new.

### 4. The data and security officer

Works: the screen reader guide asks for made up words only, and for the tester by role (decision 67). Nothing new leaves the phone.

- Nothing new.

### 5. The teacher on the receiving end

- Nothing new. The plain meaning of agent is the first line a teacher may meet in a leader's slides, so F77's fix matters here too.

### 6. The facilitator running the room

- Nothing new. The decks still wait for Harman's ear (F20).

## Top five fixes, ranked

1. The step check turned round, and the five lines it finds (F77).
2. The checks in half the time, and a quick run for a content draft (F75).
3. What holds now, at the top of the decisions log (F76).
4. Dead code out, held by a check (F78).
5. Harman's review, 29 pages and the screen reader guide, and someone to listen (F20, F12).

## What to stop

- Stop growing lists of wrong words. Write down what is allowed, and let the rest fail.
- Stop leaving a replaced decision unmarked.
- Stop running every check for a one word draft.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words, long sentences, and step used for anything but the five. They found nothing on v0.78, and missed five uses of step (F77).
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.79 | The step check turned round into a list of allowed uses, and the five lines it finds fixed (F77) | A teacher meeting the word agent for the first time |
| v0.80 | The crawl four screens at a time, with the same results in the same order, and a quick run of the content checks (F75) | A maintainer fixing one word |
| v0.81 | What holds now, at the top of the decisions log, with each replaced decision marked, held by a check (F76) | A maintainer new to the course |
| v0.82 | Dead code out, and a check that every export is used (F78) | A maintainer reading the code |
| v0.83 | A plain meaning beside every special word on first use, held by a check (audit 68's open stop rule) | A leader who meets a word for the first time |

Then audit 83, led by the time poor sceptic, as the rotation runs.
