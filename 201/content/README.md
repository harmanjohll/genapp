# How to edit the course text

Every page of the course is a Markdown file in this folder. Edit one on GitHub, even from your phone: open the file, tap the pencil, change the text, commit. Once the change is on `main`, the app shows it within a few minutes.

## The parts of a page

- The first line, starting `# `, is the page title.
- `Status: PROVISIONAL` under the title shows a Draft tag. Delete the line once you approve the page.
- `## ` starts a section. A line starting `- ` is a bullet. A line starting `> ` is a quote.
- A link to another page: `[words to show](other.md)`. To a screen in the app: `[The five moves](#/moves)`.

## Where things live

- `schedule.md`: dates, times, places, and what to do before each session. The note at its top says how.
- `moves.md`: the five moves. To name one, type the name after `Name:`.
- `course/index.md`: the list of course pages, in order. To add a page, write the file and add a line here. The order sets each page's Next button.
- `course/`: the course pages. `words.md`: plain meanings.
- `sessions/`: slides, one file per move, with the opening, build time and the showcase, listed in `sessions/index.md`. The deck called build in that list is the one the console offers from the last slide of every other deck. A line of `---` starts a new slide; `## ` is its title. `Poll:` then bullets makes a poll. `Card:` then bullets makes the take home card. A line starting `Talk:` or `Task:` becomes a prompt. `Ask first:` then bullets asks a question before the content: the title is the question, lines above it show with it, and lines below it wait until the answer is shown. Add `Answer: 2` under the bullets to name the right one, counting from 1. A line like `Time: 5 minutes` lets the facilitator start a timer of that length from the console; it does not show on the slide. Everything after `Notes:` is for the facilitator and never shows to participants, but anyone can read it on GitHub.
- Live sessions use the same slides. A facilitator opens a room at `#/host` in the app, picks a deck, and puts the room code on the screen; leaders join from Today or the menu. Poll answers travel anonymously through a public relay, so a poll never asks for anything personal (decision 14).
- `runsheet.md`: how each format runs, hour by hour, and which slides go when. It shows at `#/read/runsheet`, linked from the console and the session slides, and opens at the next session in the schedule; the other formats fold below. Each `## ` section is one format, and a session finds its section by name: a session called Day 2 opens the section whose title starts Day 2, any chat opens the section with chat in its title, and any showcase the one with showcase in it. The checks make sure every session in the schedule finds one. To send a colleague straight to one format, add its short name: `#/read/runsheet/day2`, `#/read/runsheet/chat` or `#/read/runsheet/showcase`.
- `checks.md`: the knowledge checks, one per move, shown at `#/checks`. Pass mark sits under the title, like `Pass mark: 4 of 5`. Each move is a `## Move 1` heading, and each question a `### ` heading. Then its options as bullets; under each wrong option, an indented `Why not:` line says why it misses. Then Answer (counted from 1), Why, Taught in (the screen where we learn it, such as `#/slides/move1/5`) and From (optional). A leader's tries stay on their phone; editing a check's questions keeps their scores, though their last try can no longer be marked again.
- `toys.md`: the toy problems, shown at `#/toys`. Pass mark sits under the title, as in `checks.md`. Each problem is a `## ` heading, then its lines: Id (a short name in lower case, used in its address), Move, Kind (`sort` or `flag`), Bins for a sort (its places, split by `|`), Taught in (a slide) and Time, then a few sentences that name the made up or public material it uses. A sort's items are `### ` headings, each with Goes (its bin, counted from 1) and Why. A flag's items are the lines of a draft, each a `### ` heading with `Fine:` or `Change:` and the reason. Tries stay on the leader's phone, as the checks' do.
- `practice.md`: the practice tasks, one per move. Each is a `## ` heading, then these lines: Move, Time, From, File (optional, a made up file in `practice/`), Safe data, Real work (where the real version goes: Pair or AIBots), Pairs with and Checked (optional), Done when, Answer (optional, shown folded). Then the steps; a line starting `> ` is text to paste, and gets a Copy button.
- `showcase.md`: the showcase cards. Each showcase is a `## ` heading with these lines: Stage (30, 60 or 90), Bring (the line from the schedule), Link (the question for a link to the build). Each bullet is a question on the card; a sentence after the question mark shows as a hint. A `## ` heading with no Stage line is a checklist for the day. A showcase in `schedule.md` whose name says day 30, day 60 or day 90 gives that card its date.
- `examples.md`: real cases. Each is a `## ` heading, then these lines: Kind, Sector, Organisation, Move (a number), Agent does, Human checks, Went wrong, Like school work, Pairs with (optional), Sources, Checked. Never add a case you have not checked at its source.
- `review.md`: the review list. Every page in this folder has a `## ` heading there, with Shows at (where leaders meet it in the app), Needed (the first session, move 1 to move 5, or the day 30 or day 90 showcase) and a bullet for each thing to check. The app shows the drafts in the order leaders first need them, at `#/review`, linked from the live room console. When you add a page, please add it there too; the checks will remind us.

## The writing rules

Write as Harman speaks: warm, full sentences, we and let's. No hyphens or dashes, British spelling, none of the banned words. Claude runs the checks on every change it makes, and will catch anything in yours on the next pass.
