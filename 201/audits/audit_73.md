# Audit 73: after v0.69 to v0.73

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the accessibility user, with older eyes, a screen reader or slow wifi, held to WCAG 2.1 AA. Their question is simple. Can I read it, reach it and use it, on my own phone, at the venue?

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 68:

- moves become steps, named REACH: Root, Experiment, Assign, Connect, Help (v0.69);
- the toy problems indexed and named, R1 to H2 (v0.70);
- a tester can say no, and plainer first pages (v0.71);
- plain words on the toy problems, checks, practice tasks and pictures, and step kept for the five (v0.72);
- plain words on every deck, and drawn words a phone can read (v0.73).

Evidence:

- The check suite: All 2718 PASS on v0.72. v0.73 adds a check of drawn words, and is run in full before it ships.
- The code: 29 modules and 7077 lines of JavaScript, 949 lines of CSS, and a suite of 3324 lines in one file.
- Sentences: none over 30 words in any content file, decks and facilitator's notes included. Two run to 29 or 30 words, both inside prompts a leader pastes.
- Drawn words on a 390 pixel phone: the smallest is now 12 pixels, up from 9.8. The smallest words on a page are 15.2 pixels (the Draft tag and the pills); body text is 18.
- Reflow: 23 screens at 320 pixels wide, with no sideways scrolling. The same 23 with WCAG's text spacing applied (taller lines, wider letters and words): none scrolls sideways either.
- Headings: every screen opens with one h1. The picture pages then jump from h1 to h3.
- axe, run by the suite on every screen at phone and desktop size: no violations.
- Tap targets, measured on a 390 pixel phone, against our own rule of 48 pixels. Links on their own (not inside a sentence) fall short on five screens:
  - the five steps, 10 links 21 pixels tall;
  - a picture's "Where we learn this", 21 pixels;
  - the map's day headings, 36 pixels;
  - the mind maps' small tags, 26 pixels;
  - Your record's links in its table, 20 pixels.
- Slow wifi, measured on the live site at 400 kilobits a second with a 0.4 second round trip:

| Screen | Shown after | On the wire | Files |
|---|---|---|---|
| Today | 3.7 s | 73 KB | 18 |
| A toy problem | 3.8 s | 93 KB | 24 |
| A slide | 4.1 s | 99 KB | 22 |
| A step's mind map | 10.4 s | 159 KB | 40 |
| The course at a glance | 11.3 s | 173 KB | 49 |

- While a slow screen loads, the screen we tapped from stays up, unchanged. Nothing on the page, and nothing a screen reader says, tells us the tap worked.
- Other basics hold: the page is marked as British English, zoom is never blocked, every focus shows a 3 pixel ring, and every animation stops for a phone set to reduce motion.
- Harman's review: 29 pages, none approved yet. New on the list: five plainer lines for his step 1 deck, and the everyday pictures marked PROVISIONAL.

## Audit 68, followed up

| Audit 68 asked | Where it stands |
|---|---|
| 1. Steps named REACH, everywhere a leader reads (F64) | Done in v0.69. Ids and saved keys keep move, so saved work carries over. A check fails any line that calls a step a move. |
| 2. The toy problems indexed, labelled and named (F65) | Done in v0.70. Each has a label from its step's letter and its slide, and a short name. |
| 3. The tester can say no, and the day 60 card's load line (F66, F67) | Done in v0.71. |
| 4. Plain language held by a check, plain meanings, one analogy for each hard idea (F61 to F63) | Done in v0.71 to v0.73. Two checks hold it: no sentence over 30 words, and step means one of the five (decision 65). Four everyday pictures are placed, each marked PROVISIONAL. |
| 5. Harman's review (F20) | Not started. |
| Stop putting three ideas in one sentence | Held, by a check. |
| Stop leaving a word's meaning on another page | Mostly held. Words we use gained four words, and the new uses carry a plain meaning beside them. No check holds it yet. |
| Stop holding back the analogy that would land | Held. A relief teacher, the answer key, the bus stop test and a notice on the school gate. |
| Drawn text under 12 pixels (F68) | Done in v0.73, held by a check. |

## What works

- A leader can now name what they did. "I did R2" and "step 3, Assign" mean one thing each.
- The language is plain. A sentence holds one idea, and the checks keep it that way.
- The pages bend well. At 320 pixels, or with the text spaced out, nothing runs off the side.
- The drawings are readable on a phone, and every drawing also has its words in a list below it.

## Findings by archetype

Findings are numbered on from audit 68, which ended at F69.

### 1. The accessibility user (lead)

Works: axe finds nothing, the pages reflow, and the words are big enough. A picture's faded parts sit at 18 percent on purpose, as the picture builds, and every part is also in words below it.

- F70. Some links are too small to tap.
  - Five screens have links on their own line that are 20 to 36 pixels tall. Our rule is 48.
  - For shaky hands or older eyes, a small target means a missed tap, or the wrong one.
  - Fix: give every link that stands alone a 48 pixel height. Make the mind maps' tags taller, with a 48 pixel area to tap. Then a check that measures every screen.
- F71. A slow screen gives no sign it heard the tap.
  - On slow wifi, the map takes 11 seconds. For all that time the old screen stays up, so we tap again, or think it broke.
  - A screen reader says nothing at all. The page marks itself busy, but most screen readers do not read that out.
  - Fix: after half a second, show a short line, such as "Opening the course at a glance", that a screen reader reads out. Remove it when the screen arrives.
- F72. The map and the mind maps need 40 to 49 files.
  - It is the number of trips, more than the size, that costs the time. Each file waits for the one before it.
  - Fix: fetch the content files side by side, and tell the browser early which modules are coming. Aim for the map in under 6 seconds on slow wifi, with a check.
- F73. The picture pages skip a heading level.
  - After the h1, the part's caption is an h3, so a screen reader's list of headings has a gap.
  - Fix: make it an h2.
- F12, from audit 07, still stands. No script can tell us how VoiceOver or TalkBack reads a screen. Someone needs to listen on a real phone.

### 2. The time poor sceptic

Works: a sentence carries one idea, so a page reads faster. The toy index shows eleven problems on one card.

- Nothing new. The slow map (F72) costs this leader the most, since they open it once, between meetings.

### 3. The data and security officer

Works: the bus stop test is stricter than the data line, so it cannot send anyone the wrong way. The notice on the school gate reads stricter too, since anyone walking past can read it, while a Pages site needs its link. A tester's words are shared only with their OK.

- Nothing new.

### 4. The teacher on the receiving end

Works: the request now makes no a fine answer, keeps the test out of appraisal, and the day 60 card asks what we take off their plate.

- Nothing new.

### 5. The facilitator running the room

Works: the notes now run one idea to a sentence, so they can be read at a glance mid session.

- The decks are plainer, but they are still Claude's, and still PROVISIONAL. Harman's ear on them is what the room needs most (F20).

### 6. The future maintainer

Works: decision 65 and `MAINTAIN.md` say what step means, and two checks hold it.

- F74. The suite is 3324 lines in one file, past the 3000 that audit 56 set for splitting it. This is the third audit to put it off.
  - Fix: split it into files by area, with the same checks and the same count.

## Top five fixes, ranked

1. A sign that the tap was heard, read out to a screen reader (F71), and the picture pages' heading level (F73).
2. The map and the mind maps on slow wifi (F72).
3. Every tap target at 48 pixels, held by a check (F70).
4. The suite split (F74).
5. Harman's review, 29 pages, and a screen reader on a real phone (F20, F12).

## What to stop

- Stop building screens that wait on many files without saying so.
- Stop drawing tap targets in a picture smaller than our own rule.
- Stop putting off the suite split.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes and banned words. They found nothing on v0.72.
- Two new checks hold the plain language: no sentence over 30 words, and step for the five alone.
- By hand: this audit keeps to one idea a sentence. The scan cannot judge voice, so the same 29 pages wait for Harman's ear (F20).

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.74 | A short line that says a screen is opening, read out to a screen reader, after half a second; and the picture pages' heading levels (F71, F73) | A leader on slow venue wifi, or with a screen reader |
| v0.75 | The map and the mind maps on slow wifi: content fetched side by side, modules named early, under 6 seconds, with a check (F72) | A leader who opens the map between meetings |
| v0.76 | Every tap target at 48 pixels: links that stand alone, the map's day headings, the mind maps' tags and Your record's links, with a check (F70) | Shaky hands and older eyes |
| v0.77 | The suite split into files by area, the same checks and the same count (F74) | The next maintainer |
| v0.78 | A short guide for a tester with VoiceOver or TalkBack: what to open, and what they should hear (F12) | The person who listens on a real phone |

Then audit 78, led by the future maintainer.
