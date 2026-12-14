# Audit 63: after v0.57 to v0.63

Date: 14 Dec 2026. Auditor: Claude, as a critical friend. Lead archetype this round: the data and security officer, whose question is what each new page asks a leader to paste, publish or keep, and whether the course says plainly where that work belongs. This round added two toy problems and two pictures that ask leaders to paste their own writing into a general tool and to put a page on the public web, so this is the round to read with that eye. Audit 56 led with the facilitator; the teacher on the receiving end leads audit 70.

What we audited: everything live at `harmanjohll.github.io/genapp/201/` built since audit 56:

- every session closes by pointing to the checks, on build time's last slide and in the run sheet's closing rows (v0.57);
- a picture for teaching the AI our voice, on move 2's slide 8 (v0.58);
- a toy problem on whether the draft kept our voice (v0.59);
- styles that load with their screens, and Today's line at 230 KB (v0.60);
- a toy problem on what the AI needs from us: a skill, a connector, memory or a Project (v0.61);
- a toy problem on what we fix before we share a tool's link (v0.62);
- a picture for what happens once a tool is live (v0.63).

We also checked what became of audit 56's fixes.

Evidence:

- The check suite: All 2521 PASS on v0.63, in about eight minutes, up from 2470 at audit 56.
- The code: 27 modules and 6378 lines of JavaScript, 863 lines of CSS across five sheets, and a suite of 2956 lines in one file.
- What Today loads before a tap on a session day: 212 KB at v0.59, and 200 KB from v0.60, against a line now at 230 KB.
- The live room with 101 simulated phones on a local relay, in seven runs this round: results reach every phone with a p95 of 33 to 45 ms, and the next slide 44 to 67 ms. A phone that drops and rejoins catches up in 27 to 44 ms in four runs, and about 340 to 356 ms in the other three.
- Every content file read for what it asks a leader to paste, publish or keep, and every dated fact check in the content listed with its date.
- GitHub's own guides, read on 14 Dec 2026, on who can open a Pages site.
- The review list as Harman meets it: 27 pages to review and 0 approved; the 14 needed by Thu 14 Jan 2027 take about 29 minutes to read, 31 days from now.
- Harman's own words, sent again on 14 Dec: "Keep building. I'll test later. Load more content, exercises, toy problems, ideas, schematics, schema, visuals, animations, assessment. Ensure assessment can be traced (like Coursera)."

## Audit 56, followed up

| Audit 56 asked | Where it stands |
|---|---|
| 1. Harman's review, starting with the 14 pages needed by 14 Jan 2027 (F20) | Not started. 27 pages to review, none approved; the 14 needed first still take about 29 minutes. |
| 2. The room points to the checks (F55) | Done in v0.57. Build time's last slide closes each day and each move's coffee chat with the checks on Today, its Notes ask the facilitator to say so aloud, and every closing row of the run sheet names them. A check fails if either stops. The opening chat and the showcases close on their own slides, which the review list asks Harman about. |
| 3. A rehearsal on the venue's wifi, with phones loading less at the start (F3, F57) | Half done. F57 closed in v0.60: Today went from 212 KB to 200 KB, four sheets load with their own screens, and the suite now holds Today to 230 KB and fails if Today loads any of them. The rehearsal (F3) is still Harman's. |
| 4. Harman's call on the breach read for move 1's slides (F56) | Still his. His latest message asked us to keep building, so we did, and left move 1's deck as he approved it. |
| 5. Harman's calls on cohort scores and the certificate (F48, decision 57) | Still his. Nothing changed on either. |
| Stop letting every screen's weight land on Today | Held. Four new parts this round, and Today stayed at 200 KB through all of them. |
| Stop building assessment the room never mentions | Held. The three new toy problems sit under moves whose closing rows now point the room to Today, where each move's toy problems follow its check. |
| Keep to new parts inside existing pages | Held. No new page joined the review list; toys.md and diagrams.md grew, each with its own question. |

## What works

- Every move now has at least two toy problems (eleven, with 100 items in all) and at least one picture (nine), and each is scored or stepped the same way, kept with its date, and linked to the slide where we learn it. The record, Today's steps and the move cards found every new one from the content, with no edit to the code beyond the new drawings.
- Nothing new is stored. The app still saves the same 17 keys, and the schema picture still names each one. The four new style sheets come from this site alone, under the same security policy, so no request leaves for anywhere new.
- The new toy problems teach the data line by doing. The one on fixing a tool puts a class list and a duty roster on a public page, and both answers send us to take it down and follow move 1's breach read. The one on what the AI needs keeps connectors to public material, and says memory is worth asking about.
- A screen whose styles fail to load says so, and Try again fetches them afresh; a check proves it.

## Findings by archetype

Findings are numbered on from audit 56, which ended at F57.

### 1. The data and security officer (lead)

Works: every new part names its data in its opening, and the checks fail a toy problem that does not. The breach read now appears in four places, all in the 101's words: a toy problem of its own, the case in move 1's check, its picture, and the two public page cases in the toy problem on fixing a tool.

- F58. Published writing can still carry names.
  - Move 2's voice task, its picture (v0.58) and its toy problem (v0.59) all say to paste only writing we have already published, and nothing from a staff or student file. A newsletter piece or a prize day speech is published, and often names students and staff: the winners, the teacher who led the trip.
  - Pasted into a general tool with training on, those names leave the school's hands, even though they were public once. The course's own rule is open work on general tools, and named people are not what we mean by open work.
  - Fix: one clause in all three places, asking us to take names out before we paste, or to pick pieces that have none.
- F59. A private repository does not make a Pages site private.
  - The toy problem on fixing a tool (v0.62) says that on a free account Pages publishes from public repositories only, "which is why the 101's steps set it to Public, and why it holds made up data". A leader could read that the other way round: that a paid account with a private repository would make the page safe for records from school.
  - GitHub's own guide says a Pages site is publicly available on the internet even when its repository is private, where the plan allows it, and only Enterprise Cloud can publish a site privately ([GitHub Docs](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site), read 14 Dec 2026).
  - Fix: the answer says that the page is open to anyone with the link, whatever the repository, which is why it holds made up data; and the five steps' picture says the same at its last step.
- F60. Dated facts go stale with nothing to say so.
  - Ten facts in the decks carry the date they were checked, on 12 or 13 Dec 2026, and the toy problem on fixing a tool carries 14 Dec 2026. The sessions they serve run to July 2027. The most fragile is move 2's slide on where to switch off training in four tools, which already notes that one provider is splitting its switch in two.
  - Nothing reminds anyone to look again before the session that uses them. A slide that sends 80 leaders to a setting that has moved is a data problem as much as a teaching one.
  - Fix: the review list reads every date a fact was checked in the content, however the line words it ("checked on", "checked by web search on"), and names each one that will be more than 60 days old on the day its session runs, with the page and the session, so it is rechecked in time.
- F48 and F19 are unchanged: no server work on scores until Harman's call, and the relay is still the public test broker.

### 2. The facilitator running the room

Works: the room now closes on the checks in every day and every move's coffee chat, and the facilitator's Notes say to say it aloud once.

- The new toy problems are for leaders on their own, between sessions, so the room has nothing new to run. Nothing against this archetype.

### 3. The keen early adopter

Works: a keen leader now has 100 items across eleven toy problems, and two of the new ones (the voice draft, the broken tool) ask for transfer to something the slides do not show.

- The certificate still counts the practice tasks and the checks alone, as decision 57 set out. With eleven toy problems built, the question audit 56 raised for Harman is sharper.

### 4. The accessibility user

Works: both new pictures carry a title that speaks every step, and the voice picture's loop reads as "and back to the rules until it holds". Every step is also in words, under Every step in words.

- The two new sorts give each item four or five choices, so the toy problem on what the AI needs runs to about 4800 pixels on a phone, the longest scored screen in the course. Each choice is a full width tap target, and nothing is lost, but it is a long scroll for older eyes. We note it, and would split a sort only if a leader says so.
- F12 (VoiceOver and TalkBack on a real phone) is still open, and still Harman's.

### 5. The future maintainer

Works: `MAINTAIN.md` now says where a style goes, and the checks fail if Today loads a screen's sheet or a screen draws without its own.

- Every screen opened now and then has to be wrapped in `styled()` in `app.js` to get its sheet. A new screen that skips it will draw unstyled, and the checks would catch it only if the screen is in their list of eight. Worth a line in `MAINTAIN.md` when the next such screen is built.
- The suite is 2956 lines, still under the 3000 that audit 56 set for splitting it, so v0.62 went to content instead.

### 6. The teacher on the receiving end

Works: the voice toy problem thanks "our English teachers" by role, and the broken tool's answer treats a duty roster with staff names on a public page as a breach. Teachers' names and duties are protected in the course's own examples.

- F58 is theirs too: a newsletter piece that thanks a named teacher is a teacher's name in a general tool.

## Top five fixes, ranked

1. Harman's review, starting with the 14 pages needed by 14 Jan 2027, about 29 minutes of reading, 31 days from now (F20).
2. Names out of published writing before it is pasted, in the voice task, its picture and its toy problem (F58).
3. A Pages site is open to anyone whatever the repository, said where we teach putting a tool live (F59).
4. Dated facts named on the review list before their session runs (F60).
5. A rehearsal on the venue's wifi (F3), and Harman's calls on the breach read for move 1's slides (F56), cohort scores and the certificate (F48, decision 57).

## What to stop

- Stop treating "already published" as the same as "safe to paste". A page we wrote can still name the people in it (F58).
- Stop dating a fact check without a date to check it again (F60).
- Keep holding Today's weight: every new screen gets its own sheet, not a place in `app.css`.

## Writing rules check

- The checks scan every Markdown file and every rendered screen, the four new parts included, for hyphens, dashes and banned words. They found nothing on v0.63.
- Read by hand: the new toy problems' answers open with the rule they test and give the reason in a full sentence. One early draft of an answer claimed what general tools tend to write; we took it out before it shipped, since we had nothing to cite for it. One slide line read as a colon reveal ("next step: its practice task"), and now reads as a plain sentence.
- The scan cannot judge voice, and the same 27 pages wait for Harman's ear (F20).

## The next seven iterations

| Version | What | The leader moment it serves |
|---|---|---|
| v0.64 | Names out of published writing in the voice task, picture and toy problem (F58), and a Pages site open to anyone whatever the repository, in the broken tool toy problem and the five steps' picture (F59) | A leader about to paste last year's prize day speech; a leader on a paid account who thinks private means safe |
| v0.65 | Dated facts that come due: the review list names every fact check that will be more than 60 days old when its session runs (F60) | The training switches slide, three months on |
| v0.66 | Kept free for Harman's review, or for content if he asks us to keep adding | The course in his voice |
| v0.67 | The breach read on move 1's slides, once Harman says so (F56); if not, kept free | The case and its slide saying the same thing |
| v0.68 | The Cloudflare move, if Harman can set it up (F19); if not, kept free | A cohort board, and the relay off the test broker |
| v0.69 | The suite split by kind of check, once it passes 3000 lines; if not, kept free | Whoever picks the course up next |
| v0.70 | Kept free for his review | The course in his voice |

Then audit 70, led by the teacher on the receiving end.
