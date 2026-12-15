# Audit 103: after v0.99 to v0.103

Date: 15 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the teacher on the receiving end. Their question: will what the leader hands over help me, or add to my load?

Harman's lens stays on: ease of use and a clear flow (decision 69).

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 98, and every place in the course where a leader hands something to a teacher:

- a stranger in the room, named on the console (v0.99);
- go straight to any slide (v0.100);
- answer the questions where they are asked (v0.101);
- the timer runs for the run sheet's minutes (v0.102);
- the slide says what the timer says (v0.103);
- the handovers: step 4's lead teachers, the day 60 sketch and card, step 5's test with one colleague, its help for a colleague, the day 90 card, and a task passed on by its link.

Evidence:

- The check suite: All 2760 PASS on v0.103, in 296 seconds.
- A passed on link, opened on a fresh phone with no group: the task says where it comes from, that anyone may try it, and which data is safe, before anything else.
- Where the course asks about a teacher's load: step 4's talk on lead teachers ("What would it add to their load, and what could we take off it?"), the day 60 sketch ("one teacher or admin task that gets lighter"), the day 60 card ("What I will take off their plate in return"), and the day 90 card ("Did it save them time, or add to their load?").
- Where it does not: the plans page's day 60 prompt asks which routine we will change, and nothing about what gets lighter.
- What the first colleague gets in step 5: a link, and a request to use it without us beside them for a few days. The help for a colleague comes on the next slide, after the test, and names no data line.
- What a guide is worth. In a trial funded by the Education Endowment Foundation and evaluated by NFER, 259 science teachers in 68 English secondary schools who used ChatGPT with a short guide spent about 31 per cent less time planning, about 56 minutes a week against 81, and the independent evaluation found no loss of quality ([EEF](https://educationendowmentfoundation.org.uk/news/teachers-using-chatgpt-alongside-a-guide-to-support-them-to-use-it-effectively-can-cut-lesson-planning-time-by-over-30-per-cent), [NFER's evaluation](https://www.nfer.ac.uk/publications/chatgpt-in-lesson-preparation-a-teacher-choices-trial/); read through search summaries on 15 Dec 2026).
- How full a Singapore teacher's week is. In TALIS 2024, our lower secondary teachers reported about 47 hours a week, against an OECD average of 41, and 27 per cent felt a lot of stress, against 19 ([MOE](https://www.moe.gov.sg/news/press-releases/20251007-singapore-teachers-embrace-digital-technologies-and-benefit-from-strong-professional-development-oecd-talis-2024-study), [Mothership](https://mothership.sg/2025/10/talis-2024-survey-teachers-work-hours-ai/); read through search summaries on 15 Dec 2026). On 4 Nov 2025 the Minister told Parliament that schools may pace new system wide initiatives, and defer them if needed ([MOE](https://www.moe.gov.sg/news/parliamentary-replies/20251104-improving-work-life-balance-and-mental-well-being-of-educators-in-view-of-oecd-teaching-and-learning-international-survey-2024-findings), [Mothership](https://mothership.sg/2025/11/schools-flexibility-teachers-workload-desmond-lee/); search summaries, 15 Dec 2026).
- Why we add. Across eight experiments, people missed changes that take something away unless the task prompted them to look for one ([Adams and others, Nature, 2021](https://www.nature.com/articles/s41586-021-03380-y); search summary, 15 Dec 2026). A new tool is an addition by default.
- When technology adds work. A researcher at UTS calls more technology a double edged sword for teachers' load, and a teacher in the same piece found that extra channels to parents added pressure ([EducationHQ](https://educationhq.com/news/double-edged-sword-more-technology-not-the-solution-to-teacher-workload-crisis-181987/); search summary, 15 Dec 2026).
- Slow wifi on the live site, a cold start at 400 kilobits a second, against audit 98. Today and the slide moved by a tenth or two of a second, which is within the noise.

| Screen | Audit 98 | Now |
|---|---|---|
| Today | 3.7 s | 3.9 s |
| A toy problem | 4.1 s | 4.2 s |
| A slide | 4.1 s | 4.2 s |
| A mind map | 7.0 s | 7.0 s |
| The course at a glance | 7.0 s | 7.0 s |

- The decisions log: 95 decisions on v0.103. What holds now names 76 that hold; 2 were replaced, and 17 were plans for their round.
- Harman's review: 29 pages and the screen reader guide, none approved yet. 48 questions wait, twelve of them for Chat 1, and each can now be answered where it is asked.

## Audit 98, followed up

| Audit 98 asked | Where it stands |
|---|---|
| 1. What to do if a stranger joins a room (F92) | Done in v0.99, held by a check that sends 60 answers from outside and waits for the console's line. |
| 2. The relay check from a phone (F94) | Done in v0.99: the card asks for a run from a phone on the leaders' wifi. |
| 3. Harman's ten questions for Chat 1 first | Done in v0.98; twelve now, after v0.99. Since v0.101 each can be answered in place, and copied in one message. None answered yet. |
| 4. Venues on a public page (F93) | A question for Harman, since v0.99. |
| 5. Someone to listen (F12) | Not started. |
| Stop treating one network as the room's | Held. |
| Stop counting on a room code to keep a room private | Held: the console warns, and How live rooms work says so. |

The round also walked Chat 1 on the console, as audit 98 planned. That walk found two things the plan had not: the console moved one slide at a time (v0.100), and the timer could only run for the slide's 45 minutes, against the run sheet's 30 (v0.102, then v0.103).

## What works

- The course asks the load question at four points, and asks what comes off a teacher's plate as well as what goes on. That second half is the one people skip (Adams and others).
- A tester can say no. Their test stays out of any appraisal, and their words go further only with their OK, by role.
- The help for a colleague is short enough to read on a phone. The EEF trial suggests the guide is part of what saves the time.
- A task passed on by its link tells a teacher where it comes from, and lets them try it without a group.

## Findings by archetype

Findings are numbered on from audit 98, which ended at F94.

### 1. The teacher on the receiving end (lead)

- F95. A tool reaches a teacher with no data line.
  - The leader learnt the line in step 1. The colleague who tests the tool never sat through it, and step 5 sends them only a link.
  - Two of step 5's three example jobs, a CCA points tally and a duty roster gap checker, help only with real names. A colleague asked to use one for a few days will reach for the real class list.
  - If the file keeps to its rules, with no internet once open, what they type stays in their browser. Nobody checks that the AI's file keeps to them, though, and our own line says a tool that needs real names does not go on a public page.
  - A link can also be passed on again, to someone the leader never met.
  - Fix: the data line goes where the tool goes. The build prompt asks for a first line on the tool's own screen, saying it takes made up data only. The message with the link says so too, and the help gains a fourth line, what never goes in. A check holds all of it.
  - For Harman: shall step 5 lead with a job that needs no names, such as the budget splitter?
- F96. The plans page asks only what we add.
  - Its day 60 prompt asks which routine we will change. The deck's sketch and card ask what gets lighter, and what we take off a teacher's plate in return.
  - Between sessions, a leader meets the plans page, not the card, so the half people skip is the half that goes missing.
  - Fix: the day 60 prompt asks what will get lighter for our teachers.
- F97. The help for a colleague has no reason given.
  - The slide says a tool spreads when the next person can start on their own. That is true, and the EEF trial gives it weight: the time teachers saved came with a guide.
  - Fix: step 5's slide on help cites the trial, PROVISIONAL, with a note to open the report once.
- F98. Step 4's notes say a new role lands on teachers whose weeks are already full, with no source.
  - TALIS 2024 gives the figure for our own teachers, and MOE's reply says schools may pace new initiatives.
  - Fix: the notes cite both, with the date checked.

### 2. The data and security officer

Works: answers to the review list stay on the phone they are typed on, listed in what this app keeps, and leave only when copied.

- F95 is theirs too: a public page that a teacher may fill with real names.

### 3. The facilitator running the room

Works: the console goes straight to any slide, and its timer runs for the run sheet's minutes, with the slide saying the same.

- Nothing new.

### 4. The accessibility user

Works: the Minutes box has its own label, and the button says the minutes it will run.

- Nobody has listened yet (F12).

### 5. The time poor sceptic

Works: Harman can answer a question in the place it is asked, and send every answer in one message.

- Nothing new.

### 6. The keen early adopter

Works: the EEF trial, once on the slide, gives them a study to argue with.

- Nothing new.

### 7. The future maintainer

Works: two new checks hold the run sheet's timers to their slide, and a handover to its data line. Each failed on the old text before it passed on the new.

- The suite took 296 seconds, against 282 at audit 98.

## Top five fixes, ranked

1. The data line goes where the tool goes (F95).
2. The plans page asks what will get lighter (F96).
3. Evidence for the help and for full weeks, from the EEF trial and TALIS 2024 (F97, F98).
4. Harman's twelve questions for Chat 1, now answered in place.
5. Someone to listen with a screen reader (F12).

## Questions for Harman

- Two of step 5's example jobs help only with real names. Shall we lead with one that needs none, such as the budget splitter?
- The questions from audit 98 still stand: the relay for Chat 1, venues on the public page, and whether v1.0 marks the version you approve for Chat 1.

## What to stop

- Stop writing a handover as if the person who gets it took the course.
- Stop asking what we add without asking, in the same place, what we take away.

## Writing rules check

- The checks scan every Markdown file and every screen for hyphens, dashes, banned words and long sentences, and the content and screens for step used for anything but the five. Two long sentences in v0.104's first draft were caught and split.
- By hand: this audit keeps to one idea a sentence.

## The next five versions

| Version | What | The moment it serves |
|---|---|---|
| v0.104 | The data line goes where the tool goes (F95), with this audit | A teacher who gets a link from a leader |
| v0.105 | The plans page asks what will get lighter (F96), and step 5's help cites the EEF trial (F97) | A leader planning day 60, between sessions |
| v0.106 | Step 4's notes cite TALIS 2024 and MOE's reply on pacing (F98) | The facilitator, on a teacher's full week |
| v0.107 | Kept for Harman's answers, or what the round finds | Harman |
| v0.108 | Kept for what v0.104 to v0.107 find | Whoever it finds |

Then audit 108, led by the accessibility user.
