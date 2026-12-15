# Audit 113: after v0.109 to v0.113

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the future maintainer, Harman alone or the team that takes the app to Cloudflare or Spaceship. Their question: can I find it, change it, and know I have not broken it, without Claude in the room?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 108, and three things a maintainer will do that no check had tried:

- focus clear of the slide bar (v0.109);
- what we build for others is easy to read (v0.110);
- wider spacing cuts no drawn word (v0.111);
- the relay in threes, drawn (v0.112);
- pictures from step 1 to step 5 (v0.113);
- confirming the real session dates, which the schedule still marks as placeholders;
- adding a new picture, as v0.112 did;
- running the checks, and waiting for them.

Evidence:

- The check suite: All 2777 PASS on v0.113, in 307 seconds. It took 282 at audit 98 and 300 at audit 108.
- Where the time goes, timed part by part on v0.113:

| Part | Seconds | Checks |
|---|---|---|
| Every screen opened, four at a time | 117 | 2661 |
| Today followed across 28 dates and 10 saved states | 25 | 1 |
| A leader's flows (journal, slides, calendar and more) | 23 | 7 |
| A live room with a hundred phones | 20 | 2 |
| The live room's fallback | 15 | 1 |
| The pictures, part by part | 10 | 1 |
| The other 25 flows | 100 in all, none over 10 | 26 |
| The content checks, before any browser opens | about 1 | 78 |

- The quick run of the content checks reads 78 checks in 1.1 seconds.
- Confirming the dates: we moved every session one week later in `content/schedule.md`, as Harman will once dates are set, and ran the checks. Eleven flows failed, and the run took 416 seconds. The app itself was fine. The checks hold about 90 dates by hand, many of them chosen to fall on a session day or the day before.
- What a maintainer then reads: three of the eleven say a click or a read timed out after 30 seconds. The rest blame the app, such as "on a session day, Today still offers the calendar". Nothing says the dates moved.
- Adding a picture: v0.112 changed six places in four files. The content and its slide, the drawing, its part count, the table of drawings, and two lists in `content/README.md`. The checks named every gap. Two of the three messages said what was missing, but not which file holds it.
- `MAINTAIN.md` says the checks take about four minutes; they take five. It also says a change takes fifteen minutes, eight of them the checks, which disagrees with itself. It says nothing about adding a picture.
- The drawing code: `assets/diagrams.js` keeps four copies of the rounded box, five of the arrow, and five of the arrowhead. Each new drawing has added another.
- The tools: the checks run on Playwright 1.63.0, as `MAINTAIN.md` pins. The newest is 1.66.0 (npm, 15 Dec 2026). The pin is fine; moving it is a choice for a calm week.
- Portability: no new dependency since audit 108. `PORTABILITY.md` stands as written.
- The decisions log: 105 decisions on v0.113. What holds now names 84 that hold; 2 were replaced, and 19 were plans for their round.
- Harman's review: 29 pages and the screen reader guide wait for approval. 55 questions wait, 13 of them for Chat 1.

## Audit 108, followed up

| Audit 108 asked | Where it stands |
|---|---|
| 1. Focus clear of the slide bar (F99) | Done in v0.109, held by a check that presses Tab down 25 slides. |
| 2. Leaders' tools and student pages easy to read (F101) | Done in v0.110, held by a check on ten places. Harman's call on whether it is fair for a 20 minute build waits. |
| 3. Room for drawn labels under wider spacing (F100) | Done in v0.111, and the check found more than the audit had: sixteen labels, on the pictures and the course mind map too. Some drawn words still run into each other; decision 105 records it. |
| 4. Harman's thirteen questions for Chat 1 | None answered yet. |
| 5. Someone to listen with a screen reader (F12) | Not started. |
| Stop checking a screen only at rest | Held: the spacing and focus checks move through screens with a reader's settings on. |
| Stop asking leaders to build for others without asking who might not see it well | Held. |

## What works

- Every word a leader reads lives in Markdown, and the dates live in one file. Harman can change a date or a sentence from his phone.
- The quick run reads every content file in about a second, and says what is wrong in plain words.
- When a picture is added wrongly, the checks name the gap before anything goes live.
- What holds now, at the top of the decisions log, says what is true today in 38 lines.
- A version log, a footer and a release script that waits until the live site shows the new number.

## Findings by archetype

Severity: High means a maintainer is likely to be misled or blocked. Medium means work takes longer than it should. Low means tidy when passing.

### 1. The future maintainer (lead)

Works: they can find any sentence, and the checks tell them in plain words when a content file does not read.

- F102 (High). The checks hold the session dates by hand. Confirming the real dates, the most likely edit before Chat 1, fails eleven flows that have nothing to do with the edit. Three say only that something timed out, and the rest blame the app. A maintainer would think the app broke, and might undo a correct change. Fix: the checks read the dates from `content/schedule.md`, as the app does, and pick their preview days from it. A check fails any session date written into the checks by hand. The test: move every date a week, and all checks still pass.
- F103 (Medium). `MAINTAIN.md` has drifted. Its times are wrong and disagree with each other, and it says nothing about adding a picture. Fix: the times as they are, and a short paragraph on a new drawing: which file, which table, and that the checks will name the rest.
- F104 (Low). The drawing code repeats itself. Four rounded boxes, five arrows and five arrowheads are written out in full. Fix: one of each, shared by every drawing. Every picture should look the same to the pixel before and after.
- F105 (Medium). The suite creeps: 282 seconds, then 300, then 307. Following Today across dates visits each date one after another, 25 seconds for one check. Fix: four dates at a time, as the screen crawl does. Then decide at audit 118 whether the crawl itself needs a diet.

### 2. The accessibility user

Works: drawn words are never cut, at any spacing.

- Under wide spacing, the relay picture's tag "runs it, adds a fact" brushes the edge of its box. It is still whole and readable. Nothing to fix now.

### 3. The teacher on the receiving end

Works: the relay picture keeps the slide's data line, so a colleague handed the skill hears what never goes in.

- Nothing new.

### 4. The data and security officer

Works: no change to what is stored, sent or shown. The relay picture repeats that official documents belong in an AIBot.

- Nothing new.

### 5. The facilitator running the room

Works: on step 4's slide 7, the room sees three roles drawn before they split into threes.

- On a phone the picture sits below the task and the link, so a leader scrolls to see it. On the big screen it fits. Worth asking Harman whether it helps more above the task.

### 6. The time poor sceptic

Works: the pictures now open on step 1, in the order the course teaches.

- Nothing new.

### 7. The keen early adopter

Works: eleven pictures, each a part at a time.

- Nothing new.

## Top five fixes, ranked

1. The checks read the dates from the schedule (F102).
2. `MAINTAIN.md` as it is, with a word on adding a picture (F103).
3. Today followed across dates four at a time (F105).
4. One rounded box, arrow and arrowhead for every drawing (F104).
5. Harman's thirteen questions for Chat 1, most of them one tap each.

## Questions for Harman

- When the session dates are set, would you like to change them yourself on GitHub, or send them to us? After v0.115, either way leaves the checks green.
- The questions from audits 98, 103 and 108 still stand.

## What to stop

- Stop writing dates into the checks by hand. The schedule is the one place they live.
- Stop letting a guide's numbers drift. When a check changes the time it takes, the guide changes with it.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.113, once a version title using step for an order was reworded.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.114 | `MAINTAIN.md` as it is, with a paragraph on adding a picture (F103), with this audit | A maintainer starting a change |
| v0.115 | The checks read the session dates from the schedule, and fail on any written by hand (F102) | Harman, the day he confirms the dates |
| v0.116 | Today followed across dates four at a time (F105) | A maintainer waiting on the checks |
| v0.117 | One rounded box, arrow and arrowhead, shared by every drawing (F104) | A maintainer drawing the next picture |
| v0.118 | Kept for Harman's answers, or what v0.114 to v0.117 find | Harman |

Then audit 118, led by the time poor sceptic.
