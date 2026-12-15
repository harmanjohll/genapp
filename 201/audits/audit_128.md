# Audit 128: after v0.124 to v0.128

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the facilitator running the room, Harman with 80 leaders live, thirty days before Chat 1 on 14 Jan 2027. Their question: in the middle of a session, can I see what to say and do next, at a glance?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 123, and the console slide by slide:

- each step's examples are back (v0.124);
- two ways to keep going, once everything is done (v0.125);
- a next thing for a table that finishes early (v0.126);
- the checks take three and a half minutes, and say where the time goes (v0.127);
- the day's table first, and a next thing in build time (v0.128);
- the facilitator's console on a phone, an iPad and a laptop, on every slide of every deck.

Evidence:

- The check suite: All 2789 PASS on v0.128, in 217 seconds, from 312 at audit 123. It now lists the time each area takes; the page sweep is 78 seconds of it.
- The console, measured on the suite's own relay, on every slide that has notes. A screen is the height of the device's window: 844 pixels on a phone, 800 on a laptop.

| Device | Slides with notes | Notes start below the first screen | Screens down, on average | At worst |
|---|---|---|---|---|
| Phone | 94 | 94 | 1.73 | 3.34 |
| iPad, upright, two decks | 23 | 8 | 1.02 | 1.90 |
| Laptop | 94 | 86 | 1.49 | 2.80 |

- Above every slide, the console shows how to join, with its QR code. It is 486 pixels tall on a phone, more than half the screen, and 326 on a laptop. The screen view on the projector already shows the join code beside every slide.
- After Next, focus stays on Next, which suits a run of taps, and the page keeps its place. We read six slides of step 3 as a facilitator would, notes first, then tapped Next. Three times out of six, the new slide's title and its notes were both above the view.
- The notes: 94 slides carry them, 40 words on average. Twenty run past 60 words, and the longest is 122. Thirteen hold sources and the dates we checked them, with "open the source once before presenting". That is preparation for the night before, read in the middle of a session.
- Two outside views, read through search summaries on 15 Dec 2026. PowerPoint's Presenter View puts the current slide, the next slide and the notes on one screen ([Microsoft](https://support.microsoft.com/en-gb/office/what-is-presenter-view-98f31265-9630-41a7-a3f1-9b4736928ee3)). Toastmasters advises notes as a short cue sheet of points, not a script ([Toastmasters](https://www.toastmasters.org/magazine/Magazine%20Issues/2018/Mar2018/Good%20Notes)).
- The run sheet on Day 2, after v0.128: the day's first row is 342 pixels down, from 1057.
- Harman's review list today: 29 pages, none approved yet. Of the questions waiting, 16 are on pages needed by Chat 1, so they come first.
- The decisions log: 111 decisions. What holds now names 87 that hold; 2 were replaced, and 22 were plans for their round.

## Audit 123, followed up

- F110 and F114, the examples: fixed in v0.124. Each step shows its cases again, one reader serves every content file, and a flow counts the cases on each step.
- F111, finishing early ends the trail: fixed in v0.125. Today offers two ways to keep going.
- F112, a second try asks the same questions: waits for Harman.
- F113, early finishers in the room: fixed in v0.126 for each step's slides, and in v0.128 for build time and the run sheet.
- The suite: 217 seconds, from 312, with each area timed (v0.127).

## What works

- The console keeps the room through a drop and a reload, with 100 simulated phones, on every run of the checks.
- The run sheet opens on the day's table.
- Back and Next stay at the foot of the screen on every slide, so the next tap is always in reach.
- Nothing the facilitator reads on the console reaches a phone or the projector.

## Findings by archetype

Severity: High means a leader, or here the facilitator, is likely to stumble in front of the room, or lose work. Medium means time lost. Low means tidy when passing.

### 1. The facilitator running the room (lead)

Works: v0.126 and v0.128 put a next thing for early finishers in the notes.

- F115 (High). On a phone, the notes sit below the first screen on every slide, and on a laptop on 86 of 94. Above each slide sits the join box, half a phone screen tall, long after the room has joined. After Next the view stays where it was, so the new slide's title and notes are often out of sight. In front of 80 people, the facilitator scrolls to find what to say. Fix: on the console, the notes come straight under the slide's title, with the timer below them. After each deck's first slide, the join box folds to one line, since the projector shows the code anyway. Next brings the new slide's title to the top, and focus stays on Next. A flow holds all of it, on every slide, on a phone and a laptop.
- F116 (Medium). The notes mix preparation with cues. Thirteen hold sources and the dates we checked them, which belong to the night before, and they are among the longest. Fix: a Before line on a slide, for what to read or open ahead. The console folds it under the notes, and the run sheet gathers each session's Before lines into one list. The PowerPoint copy keeps all of it. The words move; none change.
- F117 (Low). The console does not say what comes next. Presenter View shows the next slide, so a speaker can lead into it. Fix: one line under the notes, naming the next slide.

### 2. The data and security officer

Works: the notes stay on the console, and a phone draws only our own slides, picked by deck and number.

- Nothing new. F116's Before lines stay on the console and in the run sheet, which send nothing anywhere.

### 3. The accessibility user

Works: focus stays on Next after a tap, so a keyboard or switch user can keep going.

- With F115's fix, the notes come before the slide's body in reading order, under their own heading, so they are easy to skip. Nobody has listened yet (F12).

### 4. The future maintainer

Works: the checks print where their time goes, and a check holds every area to a timer.

- Nothing new.

### 5. The keen early adopter

Works: Today offers two ways to keep going once everything is done.

- Nothing new. F112 waits for Harman.

### 6. The time poor sceptic

- Nothing new.

### 7. The teacher on the receiving end

- Nothing new.

## Top five fixes, ranked

1. The console puts the notes first, folds the join box after each deck's first slide, and brings each new slide to the top (F115).
2. Preparation moves out of the cues, into Before lines the run sheet gathers (F116).
3. The console names the next slide (F117).
4. Harman's sixteen questions for Chat 1.
5. Harman's call on a harder second set of questions (F112).

## Questions for Harman

- In the room, will you run the console from your phone, an iPad or a laptop? We now check a phone and a laptop on every slide; your answer tells us which to favour.
- Shall the sources and check dates leave the notes for a Before list, gathered on the run sheet (F116)? The words stay the same; only where they show changes.
- Step 2 still has no example, and the questions from audits 98 to 123 still stand.

## What to stop

- Stop adding to the notes without reading them where they show. v0.126 and v0.128 added a line to six notes, and nobody looked at them on the console.
- Stop checking the console at laptop size alone. The live check opened it at 1280 by 800, where the notes were already a screen and a half down.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.128.
- By hand: this audit keeps to one idea a sentence. Its Before lines move Harman's words and change none.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.129 | The console puts the notes first, folds the join box after each deck's first slide, and brings each new slide to the top (F115), with this audit | The facilitator, mid session |
| v0.130 | The console names the next slide (F117) | The facilitator, leading into the next slide |
| v0.131 | Before lines: preparation moves out of the notes, and the run sheet gathers it (F116), unless Harman says otherwise | The facilitator, the night before |
| v0.132 | What v0.129 to v0.131 find, such as where Show results lands once the notes move up | The facilitator, on a poll |
| v0.133 | Kept for Harman's answers, or what the round finds | Harman |

Then audit 133, led by the data and security officer.
