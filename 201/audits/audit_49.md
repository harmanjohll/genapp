# Audit 49: after v0.43 to v0.49

Date: 14 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the future maintainer, Harman alone or a team moving the app to Spaceship, since this round refactored as much as it built, and the course is a month from its first session. Audit 07 led with the facilitator, audit 14 with the data officer, audit 21 with the teacher on the receiving end, audit 28 with the accessibility user, audit 35 with the time poor sceptic and audit 42 with the keen early adopter; the facilitator leads audit 56.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 42:

- Today stepping each move on, from the practice task to the check and then a toy problem (v0.43);
- a Picture line for slides, with the loop and the layers on move 3 (v0.44);
- four toy problems that ask a leader to use the course on something new (v0.45);
- a Go further part on every practice task (v0.46);
- two more pictures, for moves 4 and 5 (v0.47);
- a lighter start, with six screens loading when first opened (v0.48);
- one module for the scored screens (v0.49).

We also checked what became of audit 42's fixes.

Evidence:

- The check suite: All 2433 PASS on v0.49, in 457 seconds.
- The code: 26 modules and 6095 lines of JavaScript, 809 lines of CSS, and a suite of 2700 lines in one file.
- What Today loads before a tap, file by file, on an ordinary day and on a session day.
- The review list as Harman meets it, and the Status line of every content file.
- How each content format fails when a line is wrong, read in the parsers for the checks, the toy problems, the pictures and the practice tasks.
- The two times this round that a check failed for a reason other than the app (v0.43 and v0.47).
- Harman's own words on 14 Dec: "Keep building. I'll test later."

## Audit 42, followed up

| Audit 42 asked | Where it stands |
|---|---|
| 1. Harman's review, starting with the 14 pages needed by 14 Jan 2027 (F20) | Not started. The review list shows 27 pages to review and none approved; the 14 needed by 14 Jan take about 29 minutes to read. That date is now 31 days away. |
| 2. Today offers each move's check once its practice task is tried (F47) | Done in v0.43, in place of the line, so Today does not grow. |
| 3. One harder toy problem for each move (F46) | Done for the toy problems in v0.45: four new ones, for moves 2 to 5, each on material the slides do not hold. The 25 knowledge check questions still test recall. |
| 4. A Picture line for slides (F49) | Done in v0.44, and two more pictures joined it in v0.47. Four slides now carry a picture on the big screen. |
| 5. Harman's three calls on scores (F48) | Not yet. The questions are ready for him, with the breach read for move 1 and a certificate. |
| Stop adding new kinds of screen | Held. Go further is a folded part of an existing screen, and the new pictures join an existing list. |
| Stop restating a slide line in a question | Held. No question was added. |
| No new decks; nothing more on Today | Held. Today replaced a line in v0.43, and loads less than it did. |

F27, open since audit 14, closed in v0.46: each practice task now ends with a Go further part, from the parts of the 101's pack the course had not used.

## What works

- The app got lighter as it grew. Today loaded 248 KB before a tap on a session day, two short of our line; it now loads 206 KB, and about 30 KB less on other days, because the journal, the slides, the review list, the run sheet, the record and Start afresh load when first opened. A check now fails if any of them loads early.
- The scored screens share one module. A third kind of scored work would bring only its own questions and marking; the list, every try, the result, the look back and the save come with it. The toy problems no longer load the knowledge checks to draw their result.
- Every format is written down in `content/README.md`, including the two added this round, the Picture line and Go further, and each has a check.
- The pictures stay true to the code and the slides. Their words come from the slides they link back to; the step counts are checked; a slide's picture carries its link into the PowerPoint copy and none of its drawing as stray words.
- A leader can now use the course on new material: a plainer version of a rule that drifts from its source, an agent's summary held against the planted counts, a colleague's skill read as the Governor, and a showcase turn that claims too much.

## Findings by archetype

Findings are numbered on from audit 42, which ended at F50.

### 1. The future maintainer (lead)

Works: the app is still plain files with no build step, every key it saves is named in one list that the checks hold to the code, and `PORTABILITY.md` says what moves and how. Storage still sits behind one module and live sync behind another.

- F51. A wrong line in a content file makes things vanish without a word.
  - Our brief promises that Harman can edit the course on GitHub from his phone and see it live. That edit goes straight to `main`, and since GitHub Actions is off for his account (decision 50), no check runs on it.
  - The parsers drop what they cannot read. A toy problem item whose Goes line names a bin that is not there, a picture with one step too many, or a question with no Answer line simply disappears from the screen, and nothing says so until Claude's next full run.
  - Fix: the review list, which already reads every page, runs the same parsers and names anything that did not read, in plain words beside the page (for example, "Item 4 under Where does it go? did not read: its Goes line names no bin"). It then catches a phone edit within a minute of saving.
- F52. How a change goes live is written nowhere in the repo.
  - `201/CLAUDE.md` says one pull request per iteration and that Claude merges once the checks pass. The steps themselves (push the branch, open the pull request, wait until it can merge, merge, reset the branch, wait for the live footer to show the new version) live in a script in Claude's own working folder, which goes when the session ends.
  - Harman's own path, an edit on GitHub that goes live in a minute or two with no check, is not written down either.
  - Fix: a short `201/MAINTAIN.md` with both paths, the time each takes and what each skips, and the release script in `201/tools/`, so whoever picks the course up next can ship it the same way.
- F53. Two checks failed this round because of the suite, not the app.
  - In v0.43 the record flow, and in v0.47 the pictures flow, moved to a new screen by changing only the hash. The page did not reload, so each check read the old screen before the new one drew.
  - Each was fixed in place with its own wait. The suite has about 40 such moves between screens, and each is a chance for the same false alarm.
  - Fix: one helper in the suite that moves to a screen and waits until it has drawn afresh, for example by a count the app raises on `main` each time it draws, and every flow uses it.
- F54. Some facts live in two places.
  - The number of steps each picture has sits in `assets/diagrams.js` and again in the suite; the names of the pictures a slide may use sit in the content guide as well.
  - The app loads a screen when first opened in three ways: the live room's (which forgets a failed load), the toy problems' and the pictures' (which do not), and the new `lazy()` helper.
  - Fix: the suite reads the step counts from `diagrams.js`, and the toy problems, the pictures and the live room load through `lazy()`.
- The suite is now 2700 lines in one file and takes 457 seconds, from 422. It is still fine for one run per pull request. Splitting it into a file for each kind of check would help the next maintainer find their way, and can wait until it passes 3000 lines.

### 2. The keen early adopter

Works: a keen VP now has seven toy problems (65 items), four of them asking for transfer, and a Go further part on every practice task, each with a prompt to copy and its data line.

- F46 stays open for the knowledge checks. 21 of the 25 questions still restate a slide line.
  - Fix: once Harman has seen the checks, swap one question in each move for a short case, in the style of the new toy problems.

### 3. The data and security officer

Works: nothing new is stored, and nothing new leaves a phone. The new toy problems teach the data line by asking where it was crossed: names in a skill, a health need in a letter, a duty roster on a public page, class lists in a general AI tool. Every Go further part names its safe data and sends the real version to Pair or AIBots, and a check holds that.

- F48 is unchanged, and still blocks any server work on scores.
- F19 is unchanged. The relay is still the public test broker.

### 4. The facilitator running the room

Works: four slides now carry a picture on the big screen (move 3's loop and layers, move 4's needs and move 5's five steps), drawn whole, with a link to step through it on a phone.

- F3 (a rehearsal on the venue's wifi) is still Harman's, and now urgent, with the first session 31 days away.

### 5. The accessibility user

Works: the two new pictures have words for a screen reader, a caption that speaks each step, and every step in words; the ship picture numbers its steps, so its order does not rest on position alone. Go further is a native disclosure, so it opens with a keyboard and says so to a screen reader.

- F12 (VoiceOver and TalkBack) is still open, and still Harman's.

### 6. The teacher on the receiving end

Works: two of the new toy problems guard a teacher's time. The showcase turn asks a leader not to stretch one tester's ten minutes into an hour for every teacher, and the skill problem asks the Governor to stop a skill that would put a child's health need into a letter.

- Nothing new against this archetype.

## Top five fixes, ranked

1. Harman's review, starting with the 14 pages needed by 14 Jan 2027, about 29 minutes of reading, 31 days from now (F20).
2. Content that does not read says so, on the review list, since a phone edit runs no check (F51).
3. How a change goes live, written in the repo, with the release script beside the checks (F52).
4. One helper in the suite for moving between screens, so a false alarm cannot recur (F53).
5. Harman's three calls on scores, with the breach read for move 1 and a certificate (F48).

## What to stop

- Stop adding drafts faster than they can be read. Each new page adds to the 27 awaiting Harman, so until his review starts, the next iterations make the course easier to keep and to check, and add no new page.
- Stop fixing the same kind of false alarm one flow at a time (F53).
- Keep to no new kinds of screen, no new decks, and nothing more on Today.

## Writing rules check

- The checks scan every Markdown file and every rendered screen, the new pictures, Go further parts and toy problems included, for hyphens, dashes and banned words. They found nothing on v0.49.
- Read by hand: the new toy problems keep to questions as titles and we and let's in their openings, and their reasons read as full sentences. The pictures use only the 101's hawker images, the recipe card, the line to the suppliers and the auntie.
- The scan cannot judge voice, and 27 pages have still not met Harman's ear. That is F20 again.

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.50 | Content that does not read says so, on the review list (F51) | Harman fixing a line from his phone the night before a session |
| v0.51 | How a change goes live, in `201/MAINTAIN.md`, with the release script in `201/tools/` (F52) | Whoever picks the course up next |
| v0.52 | One helper in the suite for moving between screens, and one way to load a screen when first opened (F53, F54) | Every check that follows |
| v0.53 | Kept free for what Harman's review asks for | The course in his voice |
| v0.54 | A short case in each move's knowledge check, once Harman has seen the checks (F46); if not, kept free | A keen VP on the checks |
| v0.55 | The Cloudflare move, if Harman can set it up; if not, kept free | A cohort board, and the relay off the test broker (F19) |
| v0.56 | Kept free for his review | The course in his voice |

Then audit 56, led by the facilitator running the room.
