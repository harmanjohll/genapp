# Audit 143: after v0.139 to v0.143

Date: 16 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the accessibility user, a leader with older eyes, a screen reader, or slow wifi. Their question: can I read it, hear it and open it as easily as anyone else?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 138, and every screen a leader opens most, with larger text:

- a no is a fine answer (v0.139);
- a message for the colleague who tests our tool (v0.140);
- the toy problem H2, Could they say no? (v0.141);
- a place for what happened at school (v0.142);
- Today travels lighter (v0.143);
- the header, the slide bar, polls and the skip link, on fourteen screens, with text and page zoom at 150% and 200%.

Evidence:

- The check suite: All 2805 PASS on v0.143, in 222 seconds.
- What WCAG asks. Text must grow to 200% with no loss of content or function. Zooming the whole page to 200% meets it as well as larger text does ([W3C, Understanding 1.4.4](https://www.w3.org/WAI/WCAG21/Understanding/resize-text); search summary, 16 Dec 2026). A control cut off or hidden at 200% fails it ([W3C, Understanding 1.4.4 in WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), failure F69; search summary, 16 Dec 2026). Our suite opened every screen at 320 pixels wide, which tests reflow, but never at larger text.
- Larger text on a phone, tried two ways on fourteen screens. With the text itself at 150%, the Menu button ran 8 pixels past the right edge on every screen, and at 200% it ran 141. With the browser's page zoom at 150%, it ran 6 pixels past, and at 200% it ran 71. Each time the whole page scrolled sideways.
- More at 200%. On a slide, the bar of Back and Next ran 112 pixels past the edge. A poll's box would not shrink below its longest word, such as Personalising, so it ran 56 pixels past. The skip link, hidden 100 pixels above the page, showed its lower edge once its two lines grew taller than that.
- What a screen reader is given, read from the page's accessibility tree. Nobody has listened with a screen reader yet (F12).
  - Toy problem H2 is a group named "The message: tap each line you would change", with nine checkboxes, each named by its line. The result comes in an alert.
  - Step 5's message has "To our colleague" above the quote, and a button, "Copy the message". Once it copies, a status says "Copied. Paste it into your message to your colleague, and fill in the brackets."
  - On Harman's review list, a question reads "v0.134 Data and security HiveMQ, which runs the public relay…", with no pause between the labels and the question.
- Slow wifi, from a cold start at 400 kilobits a second and 400 milliseconds of delay, the median of three. We could not match audit 108's settings, so we served v0.108 and v0.143 side by side here, under the same settings. Here files go uncompressed, so both run slower than the live site.

| Screen | v0.108, here | v0.143, here | v0.143, live |
|---|---|---|---|
| Today | 6.0 s | 6.6 s | 3.9 s |
| A toy problem | 8.3 s | 7.3 s | 5.0 s |
| A slide | 8.8 s | 7.8 s | 5.4 s |
| A mind map | 10.7 s | 9.7 s | 5.6 s |
| The course at a glance | 11.2 s | 10.2 s | 6.0 s |

- Why a toy or a slide takes longer than Today. Live, the app's own files arrive by 2.8 seconds. The toy then waits for four rounds of files, one after another: its module, its pages, the module for Words we use, then the words. A slide waits on five: its module, the list of decks, its deck, its picture's module, then the picture's file. Each round costs about 0.6 seconds at this speed.
- Today's weight: 202.3 KB in 20 files on v0.143, under its line of 210 KB.
- Harman's review list: 29 pages, none approved yet. Of its 78 questions, three need his word on data or security and come first; then 19 are on pages needed by Chat 1. The list never gives that total: under its heading, the first line opens "Of these".
- The decisions log: 114 decisions. What holds now names 87 that hold; 2 were replaced, and 25 were plans for their round.

## Audit 138, followed up

- F123, the ask to a colleague: fixed in v0.139. Day 3 and Chat 6's Before line and step 5's Done when now ask whether it saved them time or added to their load, and say a no helps as much as a yes. A check holds both.
- F124, words for the colleague: fixed in v0.140, with a message to copy. Harman's call on its ten minutes waits.
- F125, the review file's How to use: fixed in v0.139.
- What the round found: nothing let us practise the ask, so v0.141 adds toy problem H2. Between two chats, Today pointed nowhere to note what happened at school, so v0.142 links the learning log. Today had grown to 229.7 KB, so v0.143 took it to 202.3.
- Stop writing a session's Before line as a question for someone else, without reading it against the slide: held. The only Before line changed since is v0.139's, and it now matches the slide.

## What works

- Toy problem H2 works by keyboard and screen reader like every toy problem: a named group, a named box for each line, and an alert for the result.
- Step 5's message is labelled, and its copy button says where the words go next.
- v0.137's Data and security mark is white on the focus colour, at 5.0 to 1.
- Today opens on slow wifi in 3.9 seconds live, and loads 24 KB less than at audit 138.

## Findings by archetype

Findings are numbered on from audit 138, which ended at F125.

Severity: High means someone is likely to stumble in front of the room, or lose work, or that data could reach the wrong hands. Medium means time lost, or a risk a leader should know of and does not. Low means tidy when passing.

### 1. The accessibility user (lead)

Works: no text is cut off under wider spacing (v0.111), and the bar of Back and Next never hides a focused control (v0.109).

- F126 (High). With text or page zoom at 150% or more, the Menu button slides past the right edge of every screen, and every page scrolls sideways. At 200%, a slide's bar and a poll's choices run past too, and the skip link shows its edge. A leader with older eyes meets this on the first screen, in the room. Fix: the name in the header wraps first, and Menu moves to a row of its own when it still has no room. Poll boxes shrink, and long words wrap. A slide bar that wraps onto more rows sits under the slide, instead of covering half the screen. The skip link hides above the page whatever its height. A new check opens nineteen screens at 200% both ways.
- F127 (Low). On Harman's review list, a screen reader runs the version and the Data and security labels straight into the question. The list also never says how many questions wait, though its first line opens "Of these". Fix: a pause after each label, heard but not seen, and the total before "Of these", with a check.

### 2. The time poor sceptic

Works: Today opens first and fastest.

- F128 (Medium). A toy problem or a slide opened from a link takes 1.1 to 1.5 seconds longer than Today on slow wifi, since its files arrive in four or five rounds, one after another. Most of that wait is files the app could ask for together. Fix: when a toy problem or a slide opens, ask at once for what it will need next, with a check on the rounds.

### 3. The future maintainer

Works: v0.143 split the stored work into its own module, and the weight check names what Today may load.

- F129 (Low). Each audit's slow wifi table came from a script kept outside the repo. This round could not repeat audit 108's settings, so its numbers do not compare line by line. Fix: the script goes into `tools/`, with fixed settings and three runs each, and MAINTAIN.md says when to run it.

### 4. The facilitator running the room

Works: the run sheet draws at once (v0.134).

- Nothing new. F126's fix reaches the room's phones too.

### 5. The data and security officer

- Nothing new. F119 and the question on tools for students wait for Harman, at the top of his list.

### 6. The teacher on the receiving end

Works: the message they receive says how long, when, and that a no is welcome (v0.140).

- Nothing new.

### 7. The keen early adopter

- Nothing new. F112 waits for Harman.

## Top five fixes, ranked

1. Larger text keeps Menu on the screen, and the slide bar off the slide (F126).
2. A toy problem or a slide opened from a link asks for its files together (F128).
3. The slow wifi script lives in the repo, with fixed settings (F129).
4. Harman's review list gives its total, and pauses after its labels (F127).
5. Harman's call on the relay before Chat 1 (F119).

## Questions for Harman

- The relay: shall we move the live room to Cloudflare before Chat 1? It stays first on your review list.
- Could one colleague who uses a screen reader, or larger text, try Today and one slide for ten minutes (F12)? We have tested with tools only.

## What to stop

- Stop counting the 320 pixel check as enough for older eyes. A phone enlarges text in two ways, and from v0.144 the suite tries both.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.143.
- By hand: this audit keeps to one idea a sentence, and quotes its sources by name.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.144 | Larger text keeps Menu on the screen and the slide bar off the slide (F126), with this audit | A leader with older eyes, on the first screen |
| v0.145 | Harman's review list gives its total, and pauses after its labels (F127) | Harman, on his phone |
| v0.146 | A toy problem or a slide asks for its files together (F128), timed with the slow wifi script, now in the repo (F129) | A leader on slow wifi, opening a link |
| v0.147 | What the round finds | To be seen |
| v0.148 | Kept for Harman's answers | Harman |

Then audit 148, led by the future maintainer.
