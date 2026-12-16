# Audit 148: after v0.144 to v0.148

Date: 16 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the future maintainer, whoever looks after the course once these sessions end, perhaps a colleague with a little code, editing on GitHub. Their question: can I change it safely, and will the checks tell me the truth when I do?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 143, and the three edits a maintainer is likeliest to make:

- larger text keeps Menu on the screen (v0.144);
- the review list says how many questions wait (v0.145);
- a toy problem or a slide opens sooner on slow wifi (v0.146);
- toy problem H2, Can everyone use it? (v0.147);
- larger text keeps the header to one row (v0.148);
- moving the dates, approving pages, and a slip in a format line typed on a phone.

Evidence:

- The check suite: All 2818 PASS on v0.148, in 223 seconds, against an aim of 300. At audit 113 it took 307 seconds for 2777 checks. The slowest area is the crawl of every screen, at 58 seconds.
- The quick run of the content checks reads 92 checks in about a second.
- Moving the dates. As at audit 113, we moved every session one week later in `content/schedule.md`, in a copy, and ran every check. All 2818 PASS, in 226 seconds. Audit 113 saw eleven flows fail on the same edit, so F102's fix still holds.
- A slip on a phone. We typed `Kind: flg` for `Kind: flag` on one toy problem. The review list opened with "One page has a line the app could not read", named the toy, and said what a toy problem needs. The other twelve showed as before.
- Approving pages. In a copy, we deleted the Status line from 27 of the 29 pages on Harman's review list, as the list asks him to, and ran every check. The schedule and the steps write a note after their Status line, so that copy kept them as drafts. Two flows failed, though the app was right each time.
  - The review flow failed six ways. It looks for step 1's deck on the list, a heading for the day 30 showcase, two questions on data or security, and more than five questions on Chat 1's pages. Each approval took one of those away.
  - The same flow wanted the heading "7 questions waiting for you", where the app writes "Seven", as it does for any number up to ten.
  - The slide bar flow found a text box on step 4's slide 13 with 7 of its 80 pixels under the bar. With the draft label gone from the top of the slide, the box sat mostly in view, so the browser did not scroll it clear.
- What a maintainer reads. The app is 33 modules and 7,967 lines of JavaScript, with 1,053 lines of styles. The checks are 14 files and 5,293 lines. The largest module is the live room's, at 1,062 lines. MAINTAIN.md's times match the suite.
- Slow wifi, live, from `node 201/tools/slow.mjs` with its fixed settings: 400 kilobits a second, 400 milliseconds of delay, the median of three cold starts.

| Screen | Audit 143, live | v0.148, live |
|---|---|---|
| Today | 3.9 s | 3.9 s |
| A toy problem | 5.0 s | 3.8 s |
| A slide | 5.4 s | 4.4 s |
| A mind map | 5.6 s | 5.6 s |
| The course at a glance | 6.0 s | 6.1 s |

- Today's weight: 205 KB on v0.148, under its line of 210 KB. It was 202.3 KB at audit 143.
- Harman's review list: 29 pages, none approved yet. Of its 74 questions, three need his word on data or security and come first; then 19 are on pages needed by Chat 1.
- The decisions log: 116 decisions. What holds now names 88 that hold; 2 were replaced, and 26 were plans for their round.

## Audit 143, followed up

- F126, larger text: fixed in v0.144, so Menu stays on the screen. Then v0.148 kept the header to one row: 78 pixels tall at one and a half times the text, from 140, and 103 at twice, from 224.
- F127, the review list's total and labels: fixed in v0.145. Its heading check has a slip of its own, F131 below.
- F128, slow toy problems and slides: fixed in v0.146. Live, a toy problem opens in 3.8 seconds, from 5.0, and a slide in 4.4, from 5.4.
- F129, the slow wifi script: fixed in v0.146. This audit's table came from it.
- What the round found: nothing let us practise spotting a screen that is hard to read, so v0.147 adds toy problem H2. Then the header's second row at large text, so v0.148.
- Stop counting the 320 pixel check as enough for older eyes: held. The suite opens nineteen screens at 200% two ways, and since v0.148 it also fails a header that drops Menu to a row of its own.

## What works

- Moving the dates needs no change to the checks, 35 versions after F102.
- A slip typed on a phone is named on the review list within a minute, with what to fix.
- The suite runs 84 seconds faster than at audit 113, with 41 more checks.
- A new toy problem needs one block in `content/toys.md`. The index, its step's mind map and the course at a glance pick it up (v0.147).

## Findings by archetype

Findings are numbered on from audit 143, which ended at F129.

Severity: High means someone is likely to stumble in front of the room, or lose work, or that data could reach the wrong hands. Medium means time lost, or a risk a leader should know of and does not. Low means tidy when passing.

### 1. The future maintainer (lead)

Works: MAINTAIN.md says what each file holds, and its times match the suite.

- F130 (Medium). Approving a page, the edit we most want from Harman, fails the review flow while the app is right. The flow tests the list's rules on whichever pages happen to be drafts, so each approval takes a test case away. After a few approvals every run fails. A maintainer would then chase a fault that is not there, or loosen the check until it tests nothing. Fix: while it tests the rules, the flow serves every page as a draft, and it checks the count of approved pages apart. The test: approve all 29 pages in a copy, and every check passes.
- F131 (Low). The heading check from v0.145 wants a number in digits, but the app writes any number up to ten in words. It passes at 74 questions and will fail once ten or fewer wait, again with the app right. Fix: the check follows the app's rule, and tries a short list too.
- F133 (Low). The two edit tests in this audit, moving the dates and approving pages, ran from scripts kept outside the repo, as the slow wifi script once did (F129). The next maintainer cannot repeat them. Fix: a script in `tools/` makes a copy with the edit, runs every check on it, and says what failed. MAINTAIN.md says when to run it.

### 2. The accessibility user

Works: the header keeps one row at large text (v0.148).

- F132 (Low). The slide bar can hide the last few pixels of a text box that sits mostly in view, since the browser scrolls a focused box only when much of it is hidden. Seen on step 4's slide 13 once its draft label went: 7 of 80 pixels under the bar. Fix: when a control takes focus under the bar, the page scrolls it clear. The slide bar flow tries each deck as written and as approved.

### 3. The time poor sceptic

Works: a toy problem and a slide each open about a second sooner on slow wifi (v0.146).

- Nothing new.

### 4. The facilitator running the room

- Nothing new.

### 5. The data and security officer

- Nothing new. F119 and the question on tools for students wait for Harman, at the top of his list.

### 6. The teacher on the receiving end

- Nothing new.

### 7. The keen early adopter

Works: toy problem H2 gives them a reason to try their own build with the text set larger.

- Nothing new. F112 waits for Harman.

## Top five fixes, ranked

1. The review flow tests its rules on every page as a draft, so approving pages passes (F130).
2. A focused box never sits under the slide bar (F132).
3. The heading check follows the app's words for small numbers (F131).
4. The edit tests live in the repo, so the next maintainer can repeat them (F133).
5. Harman's call on the relay before Chat 1 (F119).

## Questions for Harman

- The relay: shall we move the live room to Cloudflare before Chat 1? It stays first on your review list.
- Could one colleague who uses a screen reader, or larger text, try Today and one slide for ten minutes (F12)? We have tested with tools only.

## What to stop

- Stop letting a check borrow the course's own pages as its test cases. When a rule needs a draft or a date to test, the check should make its own, as the date checks have since v0.115. The questions waiting are next: as Harman's answers leave `content/review.md`, the review flow will say it has too few to test, and should then make its own.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.148.
- By hand: this audit keeps to one idea a sentence, and gives every count from a run.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.149 | The review flow tests its rules on every page as a draft, and follows the app's words for its heading (F130, F131), with this audit | Harman, approving pages |
| v0.150 | A focused box never sits under the slide bar, checked on each deck as written and as approved (F132) | A leader typing on a slide |
| v0.151 | The edit tests move into `tools/`, with MAINTAIN.md saying when to run them (F133) | The next maintainer |
| v0.152 | What the round finds | To be seen |
| v0.153 | Kept for Harman's answers | Harman |

Then audit 153, led by the time poor sceptic.
