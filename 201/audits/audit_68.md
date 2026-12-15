# Audit 68: after v0.64 to v0.68

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the teacher on the receiving end, whose question is whether what a leader brings back helps a teacher or adds to their load. Harman added two questions of his own, and this audit answers them first:

1. Language. Is every line plain, action first, and easy for a teenager to follow, with fancy words kept for when they count, and analogies and metaphors that help an idea land?
2. Naming. Can the moves take another name, using REACH with new words? And can the toy problems be indexed and named?

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 63:

- names out of published writing, and a Pages site open to anyone (v0.64);
- facts to check again before their session (v0.65);
- the course at a glance, a full schematic of the ninety days (v0.66);
- mind maps, one for the course and one for each move (v0.67);
- the 101's breach read as a slide in move 1, at Harman's word (v0.68).

Evidence:

- The check suite: All 2707 PASS on v0.67, up from 2521 at audit 63, and v0.68 run before it ships.
- The code: 29 modules and 7028 lines of JavaScript, 942 lines of CSS, and a suite of 3217 lines in one file.
- What Today loads: 201 to 202 KB, under the 230 KB line.
- Every content page a leader reads, measured by script: 1620 sentences, 12 words long on average. 50 run past 28 words, and the longest runs to 74. A rough reading grade (Flesch Kincaid, with syllables guessed from vowels) puts the course at about grade 4 on average, so the trouble is the long sentences and the special words, not the average.
- Words that need a meaning, counted where a leader reads them: skill 65 times, agent 63, prompt 27, Project 20, Pages 18, connector 17, model 17, GitHub 12, repository 9.
- Analogies: the 101's hawker set appears about 36 times (a stall, its recipe card, its line to suppliers, the auntie who knows your usual). All of them sit in Words we use, move 4's slides and one toy problem.
- "Move" is read 86 times in the content and in about 97 places on the app's own screens.
- Text in the drawings, measured on a 390 pixel phone: the smallest is 9.8 pixels in the pictures, 11 on the map and 11.5 on the mind maps, against 18 for body text.
- Harman's four answers of 15 Dec 2026: the words Root, Experiment, Assign, Connect and Help; Steps in place of Moves; REACH as the backbone only, with the course keeping its name; and his move 1 deck left as he approved it, with plainer lines suggested on the review list.

## Audit 63, followed up

| Audit 63 asked | Where it stands |
|---|---|
| 1. Harman's review, starting with the pages needed first (F20) | Not started. 29 pages to review, none approved. Two are new: the course at a glance and the mind maps. |
| 2. Names out of published writing (F58) | Done in v0.64, in the voice task, its picture, its toy problem and its check. |
| 3. A Pages site is open to anyone, whatever the repository (F59) | Done in v0.64, in the toy problem and the five steps' picture. |
| 4. Dated facts named before their session (F60) | Done in v0.65. The review list names every fact that will be more than 60 days old on the day its session runs. |
| 5. The venue rehearsal (F3), and Harman's calls on the breach read, cohort scores and the certificate (F48, F56) | Harman decided all three calls (decision 61). The breach slide shipped in v0.68. Cohort totals wait for a server. The rehearsal is still his. |
| Stop treating "already published" as safe to paste | Held. |
| Stop dating a fact check with no date to check it again | Held. |
| Keep holding Today's weight | Held. The map and the mind maps load with the pictures' sheet, and Today stayed near 201 KB. |

Audit 63's plan kept v0.66 and v0.67 free for Harman. He asked for a schematic and mind maps, so they went there. The Cloudflare move (F19) and the suite split wait.

## What works

- A leader can now see the whole course before it starts. The map draws the ninety days, a day's hours and every step's parts, all from the content files, so it changes when they change.
- The mind maps show each move's ideas in the order we meet them, and where to practise each one.
- The breach read now sits where the room meets it, on move 1's slide 6, in the 101's words. The toy problem, the picture and the check all point back to it.
- Nothing new is stored. The app still saves the same 17 keys.

## Harman's question 1: language

Works: sentences average 12 words. Headings ask questions. No banned word or dash got through. Words we use explains agent, skill, connector, memory, Project and hosting, most with a hawker picture.

- F61. Some sentences carry three ideas at once.
  - 50 sentences run past 28 words. The longest are on pages a leader opens early: the pictures' opening (74 words), the toy problems' opening (48), and the practice task on AIBots (44).
  - Past about 25 words, a reader between meetings (or a teenager) loses the thread, and has to read it again.
  - Fix: split every sentence over 28 words, one idea to a sentence. Then the checks fail any sentence over 30 words in text a leader reads, so it stays that way.
- F62. Special words are explained on a page of their own, a tap away.
  - Words we use has no entry for prompt, model, repository or the data line.
  - Where these words appear, most have no plain meaning beside them, though our own rules ask for one.
  - A few phrases are fancier than they need to be: "take the opposite stance", "the gap this course tends to", "awareness, policy and productivity", "in concept".
  - Fix: add the four missing words. Give each special word a plain meaning the first time a page uses it. Swap the fancy phrases for plain ones. Keep a hard word only where nothing plainer says it; "breach" stays, since it is the 101's word and the legal one.
- F63. The hardest ideas have no picture in words.
  - Our own rule allows only the 101's hawker set, so the agent's loop, the data line, the check and a public page are explained in the abstract.
  - Harman now asks for analogies and metaphors that help an idea land. That changes the voice rule (decision 63).
  - Fix: one analogy for each hard idea, from a school week or the hawker centre, each marked PROVISIONAL for Harman. For example:
    - handing work to an agent is like briefing a relief teacher: the goal, the plan, and what we will check when we are back;
    - agreeing what counts before we check is the marking scheme we settle before we mark;
    - the data line is the bus stop test: if we would not hand the sheet to a stranger at a bus stop, it does not go into a free public chatbot, which may keep what we give it, much as the stranger may keep the sheet;
    - a Pages site is a notice pinned on the school gate, which anyone walking past can read.
  - One analogy to an idea, never two stacked.
- Harman's own move 1 deck stays as he approved it. Plainer lines for his slides go on the review list for him to take or leave.

## Harman's question 2: naming

- F64. "Move" is read about 180 times, and it echoes the old four moves.
  - The brief says not to carry the four moves over. Our five moves keep the word.
  - Harman chose Steps, with REACH as the backbone: Root, Experiment, Assign, Connect, Help.
  - Only Connect is shared with his school's 2027 REACH, and the course keeps its own name, so it does not read as school branding.
  - Fix: every line a leader reads says step, with its word (Step 3: Assign). The ids, addresses and saved keys keep "move", so nothing a leader has saved is lost. The checks then fail any "move" a leader would read.
- F65. The toy problems have no index and no labels.
  - Eleven toy problems are listed by their question only. A leader cannot say "I did R2", and the record cannot point to one by a short name.
  - Fix: label each by its step's letter and its order in the step, by slide (R1, R2, R3, E1 and on), with a short name. The labels show on the list, on each toy problem, in the record, on the map and on the mind maps.

## Findings by archetype

Findings are numbered on from audit 63, which ended at F60. F61 to F65 are above.

### 1. The teacher on the receiving end (lead)

Works: move 5 asks whether a build saved the tester time or added to their load. The showcase asks for the tester by role, with no names. Move 4's Notes say a new role lands on teachers whose weeks are already full.

- F66. The colleague who tests a build is asked by their principal, and that is hard to refuse.
  - Move 5's slide 10 asks us to test with one colleague, without us beside them, for a few days, and to bring their words to the showcase.
  - Nothing says they can say no, that the test stays out of any appraisal, or that their words are shared only with their OK. In a small school, a teacher quoted by role can still be known.
  - Fix: one line on the slide and on the day 90 card. Ask, and make no a fine answer. Keep it out of any appraisal. Quote them only with their OK, by role.
- F67. The day 60 card names the teachers we bring, but not what we take off their plate.
  - Move 4's card asks for "the teachers I will bring with me, by role". The load question sits in the Talk and the Notes, not on the card a leader keeps.
  - Fix: add a line to the card: what I will take off their plate in return.

### 2. The time poor sceptic

Works: the map shows the whole course on one screen, and each step's mind map fits on a phone.

- F61 and F62 are theirs most. A long sentence or an unexplained word costs this leader the ten minutes they had.

### 3. The data and security officer

Works: the breach slide uses the 101's case with no names, and the map and mind maps draw only from content files. Nothing new is saved or sent.

- The bus stop test in F63 is stricter than our data line. A list with names fails it, so it cannot lead a leader to paste anything the line keeps out.

### 4. The accessibility user

Works: the map and the mind maps passed axe on every screen. Each link's name starts with the words it shows, and every drawing has its words in a list below it.

- F68. Text in the drawings is small on a phone.
  - On a 390 pixel phone, the pictures' smallest text is 9.8 pixels, the map's 11 and the mind maps' 11.5. Body text is 18.
  - Older eyes will pinch to zoom, which a drawing allows, but they should not have to.
  - Fix: no drawn text under 12 pixels on a 390 pixel phone, and a check that holds it. Audit 73, led by this archetype, follows it up.

### 5. The future maintainer

Works: the map and the mind maps are drawn from the content, and the suite counts their parts on its own.

- F69. After the rename, the code says move and the reader sees step.
  - That is safe for saved work, but the next maintainer will wonder why.
  - Fix: one line in `MAINTAIN.md` that says ids keep "move", and every word a leader reads says step.
- The suite is now 3217 lines, past the 3000 that audit 56 set for splitting it. Harman's asks came first, so the split waits again.

## Top five fixes, ranked

1. Steps named REACH, everywhere a leader reads (F64).
2. The toy problems indexed, labelled and named (F65).
3. The teacher who tests can say no, stays out of appraisal and is quoted only with their OK; and the day 60 card says what we take off their plate (F66, F67).
4. Plain language: short sentences held by a check, plain meanings where words are used, and one analogy for each hard idea (F61 to F63).
5. Harman's review, 29 pages, none approved yet (F20).

## What to stop

- Stop putting three ideas in one sentence; give each its own.
- Stop leaving a word's meaning on another page.
- Stop holding back the analogy that would make an idea land.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes and banned words. They found nothing on v0.67.
- By hand: this audit tried to follow its own advice. Its sentences are short, and its one analogy per idea is marked as a proposal.
- The scan cannot judge voice. The same 29 pages wait for Harman's ear (F20).

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.69 | Moves become steps, named REACH: Root, Experiment, Assign, Connect, Help (F64), with the ids kept and a line in `MAINTAIN.md` (F69) | A leader who meets the backbone and remembers it |
| v0.70 | The toy problems indexed, labelled and named (F65) | A leader who says "I did R2" at their table |
| v0.71 | The tester can say no, and the day 60 card's load line (F66, F67); then plain language on the pages a leader opens first, with the voice rule changed and the missing plain meanings (F62) | A teacher asked to test, and a leader on day one |
| v0.72 | Plain language on the toy problems, the checks, the practice tasks and the pictures, with an analogy for each hard idea, and a check that fails any sentence over 30 words (F61, F63) | A leader practising between sessions |
| v0.73 | Plain language on steps 2 to 5, the opening and the showcases; plainer lines for Harman's step 1 deck on the review list; and drawn text no smaller than 12 pixels (F68) | The room, and older eyes |

Then audit 73, led by the accessibility user.
