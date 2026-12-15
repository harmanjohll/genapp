# Audit 108: after v0.104 to v0.108

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the accessibility user, with older eyes, a screen reader, or slow wifi. Their question: can I use every screen as well as anyone else, with my own settings on?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 103, and three things a reader with low vision does that no check had tried:

- the data line goes where the tool goes (v0.104);
- ask what gets lighter, and why a guide matters (v0.105);
- the evidence of a full week (v0.106);
- every question reaches the list (v0.107);
- answer yes in one tap (v0.108);
- moving through slides with a keyboard, on a phone sized screen;
- reading with wider text spacing, as WCAG 1.4.12 allows;
- what the course asks leaders to build for colleagues who may not see well.

Evidence:

- The check suite: All 2763 PASS on v0.108, in 300 seconds.
- Reflow: every page is already opened at 320 pixels wide, and fails on any sideways scroll.
- Text spacing: on sixteen screens at phone size, we set line height to 1.5, paragraphs to twice the text size apart, letters 0.12 and words 0.16 of it, as WCAG 1.4.12 asks ([W3C, Understanding 1.4.12](https://www.w3.org/WAI/WCAG21/Understanding/text-spacing); search summary, 15 Dec 2026). No text was cut off, and nothing scrolled sideways. The page's own policy blocked the test's style until we let it through, as it should.
- Drawn words under the same spacing: on the course at a glance, ten labels run one to six pixels past their drawing's edge. The mind maps and pictures stay inside. Each drawing has its parts in words below it, so nothing is lost.
- Focus and the slide bar: we pressed Tab 650 times through the 25 slides of steps 4 and 5 at 390 pixels wide, each many times over. The bar of Back and Next never hid a focused control entirely, which WCAG 2.2 asks at AA ([W3C, Understanding 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html); search summary, 15 Dec 2026). It did cover much of some, such as three quarters of a button, and over half of an answer box. With room kept below the content for the bar, as W3C's technique C43 does ([W3C](https://www.w3.org/WAI/WCAG22/Techniques/css/C43)), none was covered at all.
- The standard we hold to: GovTech's Digital Service Standards ask government services for WCAG 2.1 at AA ([GovTech](https://www.developer.tech.gov.sg/guidelines/standards-and-best-practices/wcag-2-1), [MDDI](https://www.mddi.gov.sg/newsroom/pq-on-ensuring-high-traffic-government-websites-conform-to-wcag/); search summaries, 15 Dec 2026). Our app is held to 2.1 AA; 2.4.11 comes from 2.2, so it is above our bar, and cheap to meet.
- What leaders build: step 5's prompt asks for one screen, help before any answer, a helpful message on a wrong entry, and a clear end. It asks nothing about text size, labels or contrast. Go further's page for students asks the same.
- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 103. Nothing changed by more than the noise.

| Screen | Audit 103 | Now |
|---|---|---|
| Today | 3.9 s | 3.7 s |
| A toy problem | 4.2 s | 4.1 s |
| A slide | 4.2 s | 4.1 s |
| A mind map | 7.0 s | 6.9 s |
| The course at a glance | 7.0 s | 7.2 s |

- The decisions log: 101 decisions on v0.108. What holds now names 81 that hold; 2 were replaced, and 18 were plans for their round.
- Harman's review: 29 pages and the screen reader guide, none approved yet. 53 questions wait, 13 of them for Chat 1, and 49 can be answered with one tap.

## Audit 103, followed up

| Audit 103 asked | Where it stands |
|---|---|
| 1. The data line goes where the tool goes (F95) | Done in v0.104, held by a check on five places. Harman's call on step 5's examples waits. |
| 2. The plans page asks what gets lighter (F96) | Done in v0.105. |
| 3. Evidence for the help and for full weeks (F97, F98) | Done in v0.105 and v0.106, each with a question asking Harman to open the source once. |
| 4. Harman's questions for Chat 1 | Thirteen now. Each can be answered in place, and a yes takes one tap since v0.108. None answered yet. |
| 5. Someone to listen (F12) | Not started. |
| Stop writing a handover as if the person who gets it took the course | Held. |
| Stop asking what we add without asking what we take away | Held. |

The round also found a slip of our own. Writing Harman's report, we counted 48 questions on the live list where we had written 52. Five lines, four of them from this round, were worded so the list skipped them. v0.107 fixed them, and a check now fails any question the list would miss.

## What works

- Wider text spacing cuts nothing off, on any screen we tried.
- A focused control is never hidden entirely behind the slide bar.
- Answer yes names its page and version to a screen reader, out of sight, and says when the yes is saved. The focus stays on the button, so a phone's keyboard stays down.
- The timer's Minutes box has its own label, and the button says how long the timer will run.
- Every drawing has its parts in words below it.

## Findings by archetype

Findings are numbered on from audit 103, which ended at F98.

### 1. The accessibility user (lead)

- F99. On a slide, the bar of Back and Next can cover most of a focused control.
  - Pressing Tab down a slide, a reader with older eyes may see a sliver of the focus ring, or none of the box they are in.
  - Fix: keep room below the content for the bar, on every screen that has it. A check presses Tab through slides at phone size, and fails if the bar covers any of a focused control.
- F100. Under wider text spacing, ten drawn labels on the course at a glance run past the drawing's edge, by six pixels at most.
  - Nothing is lost, since each drawing has its parts in words below it. Still, a cut word on a map we show the room looks careless.
  - Fix: the drawn text check also measures with wider spacing, and the drawings make room.
- F101. The course asks leaders to build tools for colleagues, and pages for students, without asking that they be easy to read.
  - A colleague with older eyes, or a student who uses a screen reader, may be the one who gets the link. Government services are held to WCAG 2.1 AA; a leader's tool on a public page is not, unless we ask.
  - Fix: the prompt asks for large text, a label on every box, strong colour contrast, and nothing that needs a mouse. The task asks us to try the tool again with the phone's text set larger.

### 2. The teacher on the receiving end

Works: the data line now reaches them, on the tool's own screen and in the message with its link.

- F101 is theirs too.

### 3. The data and security officer

Works: answers stay on the phone they are typed on, Answer yes included, until copied.

- Nothing new.

### 4. The facilitator running the room

Works: the timer and the slide agree on a coffee chat's minutes.

- Nothing new. F99 touches the console too, which has its own Back and Next.

### 5. The time poor sceptic

Works: 49 of Harman's 53 questions now take one tap to answer.

- Nothing new.

### 6. The keen early adopter

Works: the EEF trial on step 5's slide gives them a study to test against their own week.

- Nothing new.

### 7. The future maintainer

Works: the review list and its checks now share one pattern for a question, so a slip in wording fails a check before Harman misses it.

- The suite takes 300 seconds, up from 282 at audit 98. Each new check is small; together they creep. Worth watching at audit 113, which is theirs.

## Top five fixes, ranked

1. Keep focus clear of the slide bar (F99).
2. Ask leaders' tools and student pages to be easy to read (F101).
3. Room for drawn labels under wider spacing (F100).
4. Harman's thirteen questions for Chat 1, now mostly one tap each.
5. Someone to listen with a screen reader (F12).

## Questions for Harman

- Step 5's prompt would ask each tool for large text, labels, strong contrast, and no need for a mouse. Is that a fair ask of a 20 minute build?
- The questions from audits 98 and 103 still stand.

## What to stop

- Stop checking a screen only at rest. A reader moves through it, with their own settings on.
- Stop asking leaders to build for others without asking who might not see it well.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences, and the content and screens for step used for anything but the five. They found nothing on v0.108.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.109 | Focus clear of the slide bar, held by a check (F99), with this audit | A reader with older eyes, moving by keyboard |
| v0.110 | Leaders' tools and student pages asked to be easy to read (F101) | A colleague or student who gets the link |
| v0.111 | Drawn labels make room under wider spacing, held by the drawn text check (F100) | A reader who widens their text |
| v0.112 | Kept for Harman's answers, or what the round finds | Harman |
| v0.113 | Kept for what v0.109 to v0.112 find | Whoever it finds |

Then audit 113, led by the future maintainer.
