# Audit 158: after v0.154 to v0.158

Date: 16 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the keen early adopter, a Vice Principal fluent with AI who is ahead of the group. Their question: what can I do with being ahead, for myself and for the leaders at my table?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 153, and the moments a leader ahead meets:

- Today's line for a task offers the tick (v0.154);
- a leader who missed a session meets its slides on Today (v0.155);
- toy problem A3, Did the handover save time, once the check is counted? (v0.156);
- Today, the mind maps and the course at a glance on slow wifi (v0.157);
- answering every question on the review list keeps every check true (v0.158);
- Today, the record, the certificate and the toy problems for a leader who has done everything a week before Chat 1; the last slide of every deck; and every line in the decks that asks something of a table helper, on a phone 390 pixels wide and 844 tall.

Evidence:

- The check suite: All 2893 PASS on v0.158, in 256 seconds, against an aim of 300. The quick run of the content checks reads 97 checks in about a second.
- The edit test from v0.158: answering all 77 questions on the review list, All 2893 PASS. On v0.157 the same edit failed the review flow four ways.
- Today for a leader ahead, in the coffee chat group:

| On this phone | Date | What comes next offers |
|---|---|---|
| Nothing tried yet | A week before Chat 1 | Toy problem R1, as a warm up |
| Every step done, no toy problems | A week before Chat 1 | The certificate, then toy problems R1 and E1 |
| Everything done | A week before Chat 1 | The certificate, then two ways to keep going: pass a toy problem on, or read a case |
| Everything done | The day after Chat 2 | Chat 2's slides, about three minutes; then the certificate and the same two ways |

- The record for a leader who has done everything they can before Chat 1: 25 of 30 done, with each toy problem's best score and date. The five left are the plans and showcase cards, which wait for later sessions. The certificate names the five steps, each with its practice task and knowledge check.
- Every deck read on a phone outside a session ends with Back and Done, and Done goes to Today. Reading on to the next deck takes four taps: Done, Menu, Session slides, then the deck. No last slide names the step's practice task or the next deck. In a live room, the console already offers the next deck and build time.
- The decks give table helpers jobs. Thirteen sentences across six decks speak of helpers, and nine of them sit only in the facilitator's notes, which no phone shows. Nine sentences ask a helper for something, and six of those are in the notes alone:

| Deck | Slide | What it asks of a table helper | Shown on a phone |
|---|---|---|---|
| Opening | 10 | Help anyone on an iPhone add the app to the Home Screen first | No |
| Step 2 | 5 | Look out for the leader who has not typed yet | No |
| Step 2 | 9 | Gather the shortfalls | Yes |
| Build time | 3 | Go round the table once in the first ten minutes | Yes |
| Build time | 5 | Pick the one block you can clear fastest | Yes |
| Step 3 | 7 | Watch for the photocopier theme and the car park | No |
| Step 4 | 7 | Make sure each Maker hands over the skill without explaining it | No |
| Step 5 | 6 | Help with GitHub accounts first | No |
| Step 5 | 7 | Pair anyone still building with someone whose tool is live | No |

- The console's table map takes up to eight helpers' first names, and the big screen shows which tables each looks after. The course overview asks a leader further along to help at their table. Nothing on a phone says what helping involves.
- The optional courses page is linked only from About the course, four taps from Today. It says AI Fluency has fourteen short lessons, about four hours, and that we have not confirmed either course is free. Anthropic's page now lists 12 lessons, 3 to 4 hours, with a final assessment and a certificate. Listings by Stanford and others call both courses free, with sign up by email. We read these through search summaries on 16 Dec 2026, since this environment cannot open the course pages. The page's link for AI Fluency is where `anthropic.com/ai-fluency` now sends a browser.
- Slow wifi, live, from `node 201/tools/slow.mjs` with its fixed settings: 400 kilobits a second, 400 milliseconds of delay, the median of three cold starts.

| Screen | v0.153, live | v0.158, live |
|---|---|---|
| Today before Day 1 | 4.0 s | 4.2 s |
| Today between sessions | 4.9 s | 3.9 s |
| A mind map | 5.6 s | 5.3 s |
| The course at a glance | 6.1 s | 5.9 s |

- On the wire, a mind map takes 167 KB and the course at a glance 179 KB, or about 3.3 and 3.6 seconds at that speed before any delay. The app's own first wave, 14 files and about 68 KB, takes about two seconds before any content file is asked for. Today uses nearly all of it.
- Today's weight: 189 KB on a Day 1 visit, from 208 before v0.157.
- Harman's review list: 29 pages, none approved yet. Of its 77 questions, three need his word on data or security and come first; then 20 are on pages needed by Chat 1.
- The decisions log: 120 decisions. What holds now names 90 that hold; 2 were replaced, and 28 were plans for their round.

## Audit 153, followed up

- F134, the tick: fixed in v0.154. Today's line for a task adds Done it already? Tick it off. The address opens the task at its last card, with the focus on the tick, and the tick names its task.
- F135, a missed session: fixed in v0.155. Between sessions, Today offers the slides of the session just held, with their reading time, worked out from the decks.
- F136, the evidence of time saved: asked of Harman, on the review list.
- What the round found: v0.156 adds toy problem A3, on a claim of time saved that leaves out the check. v0.157 asks for the files of three slow screens together rather than one after another. v0.158 gives the review flow questions of its own, so answering Harman's questions keeps every check true.
- Stop assuming a leader is in the room: Today now serves a leader who missed a session.

## What works

- Nothing is locked. A leader ahead can do every task, check and toy problem before Chat 1, and the record keeps each one with its date.
- With everything done, Today thanks them and offers two ways to keep going, the first of which is step 5 at work.
- The record lists every toy problem passed, with its best score and date.
- A leader called away meets the session's slides on Today, with their reading time.

## Findings by archetype

Findings are numbered on from audit 153, which ended at F136.

Severity: High means someone is likely to stumble in front of the room, or lose work, or that data could reach the wrong hands. Medium means time lost, or a risk a leader should know of and does not. Low means tidy when passing.

### 1. The keen early adopter (lead)

Works: no step is locked, and a leader ahead is offered something to do for others.

- F137 (Medium). A leader ahead is the one we ask to help at a table, yet a helper's jobs sit where they cannot see them. Six of the nine asks to helpers are only in the facilitator's notes. A helper hears them only if Harman reads each aloud, in a room of eighty, on the slide it belongs to. Fix: one screen, from Session slides, gathers every sentence in the decks addressed to helpers, deck by deck, each linked to its slide. It copies nothing, so a change to a deck changes the screen. The course overview's ask, and the console's table map, both point to it.
- F138 (Low). A leader reading ahead, or catching up, reaches the end of a deck and is sent to Today. The next deck is four taps away, and the step's practice task is not named. Fix: outside a live room, the last slide of a deck offers the next deck by name, and for a step, its practice task with its time.
- F139 (Low). The optional courses are the deepest material we point to, yet Today never names them, and their page is out of date on length and cost. Fix: correct the page from the search, saying the facts came through search summaries, and let Today's offer for a leader with everything done name it with its time.

Considered and left: the certificate names the five steps and nothing more, though a keen leader may have passed fifteen toy problems as well. Putting extras on it would make them a second bar, and a time poor leader would read a shorter certificate as falling short. The record already lists each one.

### 2. The facilitator running the room

Works: Today now serves a leader who missed a session, so fewer of the room arrive at the next one unsure what they missed.

- F137 is the facilitator's too. With the asks gathered, Harman can brief helpers by sending one address before the session, rather than reading notes aloud during it.

### 3. The data and security officer

Works: the screen for helpers shows only what the decks already hold, and saves nothing. Helpers' names, typed on the console, still never leave the laptop.

- Nothing new. F119 and the question on tools for students wait for Harman, at the top of his list.

### 4. The teacher on the receiving end

Works: toy problem A3 counts the teacher's time to check what an agent made, so a claim of time saved includes our colleague's part.

- Nothing new.

### 5. The accessibility user

Works: Today between sessions opens a second sooner on slow wifi.

- Nothing new. The two slowest screens now wait mostly on bytes they draw. Considered and left: loading the app's first wave of files later, when Today uses nearly all of it.

### 6. The future maintainer

Works: the answer test from v0.158 means Harman can answer every question on the review list, and the checks still pass.

- Nothing new. F137's fix must read the decks as they are, so that no list of helpers' jobs needs keeping in step by hand.

### 7. The time poor sceptic

Works: Done it already? Tick it off saves a scroll of three to four screens.

- Nothing new. F136 waits for Harman.

## Top five fixes, ranked

1. One screen for table helpers, gathered from the decks (F137).
2. Each deck's last slide offers the next deck, and the step's practice task (F138).
3. The optional courses page corrected, and offered to a leader with everything done (F139).
4. Harman's call on the relay before Chat 1 (F119).
5. Harman's call on helpers reading their asks on a phone, since one of them says where a task's answer lies.

## Questions for Harman

- The relay: shall we move the live room to Cloudflare before Chat 1? It stays first on your review list.
- Table helpers: shall they read on their phones what the slides ask of them, before the session? One ask says the photocopier theme has exactly three replies, which is the point of step 3's task. Would you rather brief helpers yourself?
- Could one colleague who uses a screen reader, or larger text, try Today and one slide for ten minutes (F12)? We have tested with tools only.

## What to stop

- Stop writing asks for helpers into the facilitator's notes and nowhere else. A line meant for a helper belongs where a helper looks.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences. They found nothing on v0.158.
- By hand: this audit keeps to one idea a sentence, and gives every count from a run.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.159 | One screen gathers what the decks ask of table helpers (F137), with this audit | A leader asked to help at a table |
| v0.160 | The last slide of a deck offers the next deck, and the step's practice task (F138) | Reading ahead, or catching up |
| v0.161 | The optional courses page corrected, and offered on Today once everything is done (F139) | A leader with everything done |
| v0.162 | What the round finds | To be seen |
| v0.163 | Kept for Harman's answers | Harman |

Then audit 163, led by the facilitator running the room.
