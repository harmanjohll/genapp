# Audit 163: after v0.159 to v0.163

Date: 16 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the facilitator running the room. Their question: when a coffee chat opens at 2.35pm, what do I put in front of the room?

Harman's lens stays on: ease of use and a clear flow (decision 69). He added a second this round, in his own words: "You should go beyond material that I already have. Research, look at updates from the big companies, use them as fodder." So this audit also asks whether the course is current (decision 123).

What we audited: everything live since audit 158, and the first ten minutes of each session as a facilitator meets them:

- what the slides ask of table helpers, on one screen (v0.159);
- the last slide of a deck carrying on to the next, then the step's practice task (v0.160), then its knowledge check (v0.163);
- the optional courses, checked again and offered once everything is done (v0.161);
- toy problem C2, What may the agent reach? (v0.162);
- the run sheet's coffee chat, and the opening slides and notes of each step's deck;
- every outside fact in the course, by the date it describes.

## Evidence

- The check suite: All 2917 PASS on v0.163, in 255 seconds, against an aim of 300. The quick run of the content checks reads 99 checks in about a second.
- The three rehearsals on v0.162: moving every date a week, approving all 29 pages, and answering all 80 questions each kept All 2917 PASS.
- A coffee chat, from the run sheet: at 2.35pm the chat's step opens "with what happened at school". Each step's deck opens on its question slide, then What happened when we tried it at school?, with a poll and ten minutes at tables. The notes on step 2's first slide ask the facilitator to "open with a quick win you used yourself this week, and one that fell flat".
- The newest outside fact in the course, by the date it describes:

| Where | The newest fact | Its date |
|---|---|---|
| Examples, five cases | A coding agent wipes a live database | July 2025 |
| Step 2's slides | RAND's survey of principals | 2023 to 2024 |
| Step 5's slides | The EEF's trial of AI for lesson planning | 2024 |
| Optional courses | Lengths and costs, checked on 16 Dec 2026 | 2026 |

- Step 1's line in `content/moves.md` says it covers "National context: MOE's 4 Learns". No slide, page, toy problem or check mentions the four Learns, and nothing gives a source.
- Examples by step: one on step 1, none on step 2, two on step 3, one on step 4, one on step 5.
- This year's news, researched on 16 Dec 2026 by web search. A school leader who reads the papers will have met these, and the course named none:

| Who | What changed | When |
|---|---|---|
| MOE | The four Learns, at the Committee of Supply | 3 Mar 2026 |
| MOE | What pupils may do with AI, level by level | 6 May 2026 |
| MOE | More evidence needed; a fund for short studies | 2 Jun 2026 |
| GovTech | A register of AI agents for about 150,000 officers | 2 Jun 2026 |
| Anthropic | Claude for Teachers, free in the United States; a task can run at 4pm each school day | 14 Jul 2026 |
| MOE | A roadmap for teachers' AI literacy; module 1 by the end of 2026, by news reports | Aug 2026 |
| Microsoft, then Anthropic | A teachers' union standard on school data | Sep and Nov 2026 |
| Google | Gemini and Search off for students' school accounts until the school turns them on | Nov 2026 |
| OpenAI | ChatGPT for Teachers, free in the United States until June 2028 | Nov 2025, extended |

- How we read them. From this container, Anthropic's page opened and was read. OpenAI's, Google's, Microsoft's, The Star's and Education Week's would not resolve, and MOE's pages returned an empty page. So the rest come through search summaries, and the course says so beside each. We did not widen the network while Harman was away.
- Harman's review list: 29 pages, none approved; 80 questions, three on data and security first, then 22 on pages needed by Chat 1.
- The decisions log: 122 decisions. What holds now names 91 that hold; 2 were replaced, and 29 were plans for their round.

## Audit 158, followed up

- F137, the asks of table helpers hidden in notes: fixed in v0.159. One screen under Session slides gathers them from the decks each time.
- F138, a deck's last slide goes to Today: fixed in v0.160 and v0.163. It carries on to the next deck, then the step's practice task, then its knowledge check.
- F139, the optional courses out of date and not offered: fixed in v0.161.
- v0.162 added toy problem C2 on what an agent may reach. No answers from Harman came in the round, so v0.163 took the next rung on the last slide.

## What works

- The room has a clear opening on every step: a question, a poll, and ten minutes at tables on what happened at school. Nothing here needs fixing.
- A table helper can read what the slides ask of them before the session, on their own phone.
- A leader who missed a session can read its slides alone, and every last slide says what to do next.

## Findings by archetype

Findings are numbered on from audit 158, which ended at F139.

### 1. The facilitator running the room (lead)

- F140 (Medium). Nothing in the course is newer than 2025, apart from the optional courses. A leader who read this year's news on free AI for teachers, or on Google switching AI off for students, finds none of it here. The facilitator has nothing current to open with, and the course looks older than it is.
- F142 (Low). The opening notes ask the facilitator for a quick win from their own week. In a thin week that slot is empty. A dated change on the step, with a question for school, would fill it in a minute.

### 2. The data and security officer

- The news brings free AI for teachers in the United States, with promises on training and deletion. A leader may ask why we cannot use those. The course must say, beside each, that neither is offered to our schools and our data line does not move. v0.164 does; we keep it under watch.

### 3. The teacher on the receiving end

- MOE's rules for pupils, level by level, are what teachers and parents ask about. Step 1 promises MOE's national context and never delivers it (F141, Medium).

### 4. The accessibility user

- No new finding. The new screen reuses the examples' cards, with sources folded under a summary that names what it holds.

### 5. The future maintainer

- News ages fast. Each change needs its date, its step, a source, the date we checked it, and whether we read the page or only summaries of it, or the screen will quietly go stale. v0.164's check holds those.

### 6. The time poor sceptic

- Step 2, Experiment, still has no example case (F143, Low). MOE's own call for more evidence makes a fair test the natural case for it.

### 7. The keen early adopter

- The 4pm routine in Anthropic's example is step 3 made concrete, and the register of agents is step 4's key list. Both give a leader ahead something to try. Considered and left for now: a toy problem built from the news. It waits for Harman's word on which changes to keep.

## Top five fixes, ranked

1. Show what has changed lately, dated and on each step, with a question for school (F140). v0.164.
2. Open each step's slides with its newest change, in the notes and on the run sheet (F142). v0.165.
3. Give step 1 a slide on MOE's four Learns and what pupils may do with AI, sourced (F141). v0.166.
4. Add a step 2 case, checked at its source (F143). v0.167.
5. Keep v0.168 for Harman's answers, or a toy problem built from this year's news.

## Questions for Harman

- Shall we keep all nine changes on What has changed lately, or drop any?
- Shall we check that page again before each chat, or at each audit?
- Most official pages would not open from here. Would you like us to ask for those sites to be allowed, so we can read them whole rather than through search summaries?

## What to stop

- Treating the course's sources as fixed. From now on each audit checks the newest outside fact, and the date we checked it.

## Writing rules check

The new screen and its file pass the writing checks: British spelling, no hyphens or dashes, no banned word, no sentence past 30 words, and step used only for the five. One link label and three uses of step were reworded to pass.

## The next five versions

- v0.164: what has changed lately, with decision 123 and this audit.
- v0.165: each step's slides open with its newest change.
- v0.166: step 1's slide on MOE's four Learns and what pupils may do with AI.
- v0.167: a step 2 case, checked at its source.
- v0.168: kept for Harman's answers, or a toy problem from this year's news.

Then audit 168, led by the data and security officer.
