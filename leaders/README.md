# School Leadership Development

A working title. One app for the development of all school leaders in the South Zone: Principals, Vice Principals, and Vice Principals (Administration). In the app it is called SL Development.

It lives at https://harmanjohll.github.io/genapp/leaders/ and runs there as a trial: the people are made up, and what anyone types stays on their own device. The real one will run on Spaceship. Versions are in `VERSIONS.md`. What comes next, and what we still need, is in `BACKLOG.md`.

## One app, and its modules

Most of the app is for all of us: Today, Learn, Sessions, Together and Me. A module is the part that belongs to one group of leaders, or to one course. A group has a page of its own, with its arcs, its sessions, its learning communities, a good place to begin, and what its people share with one another. A course is open to every school leader, and has its steps, a plan for three months, and a place to show what we have built.

- **Vice Principals (Administration)** is open.
- **Principals** and **Vice Principals** are there, and say that they are being prepared. Everything for all of us is open to them already.
- **AI and Leadership** is a course, and it is open. Its text came from AI and Leadership 201, in `201/`, on 1 January 2027. The two are separate copies, so a change to one does not change the other.

Every session, survey, notice and post belongs to one module, or to all school leaders. Nobody is sent what belongs to another group.

Two kinds of people run things. An admin runs the whole app. Someone who runs one module sees that module's people, sessions and survey results, and nothing of the others.

**To open a module,** go to Admin, then Modules. Write one line on whom it is for, name its arcs and communities, choose where people should begin, and open it. No code is needed. **To add another group,** add it to `content/modules.json`. **To add a course,** add it there too, with a folder of its own in `content/courses/`.

## What a leader can do

- **Today.** One sentence to complete: I have 10 minutes, I am on the move, and I have a hard conversation coming. The app finds something that fits. It says why, and has something else ready. Below it: one thing to recall, a small trial to look back on, the next session, and what others have shared.
- **Learn.** 27 ideas, each in five forms: in short, in full, to listen to, with my team, and one question to ask. 7 cases in which they decide what to say. 7 tools that leave them with something to use. 6 walks around their own school, each with five stops and one small thing to put right. 31 books with a shelf. 7 paths.
- **AI and Leadership,** in Learn. Five steps in 47 parts: lessons, pictures, quick tries, tasks with a prompt to copy, stories with their sources, and five questions to end each step. The short way through is 20 parts, and a little over two hours in all. Today offers the next one when there is time for it. What may go on which AI tool stands at the top of the course and on every task.
- **Sessions.** The agenda, what to do before, a question for the speaker with or without a name, who is coming, and what to carry back.
- **Together.** Reflections, asks, offers, problems and resources, shared with one’s own group or with all school leaders, in the cluster or the whole zone. Files up to 3 MB. People can be found by what they can help with.
- **Pairs,** under Together. Once a term, half an hour with someone in the same role from another cluster. Each group has rounds of its own. Three questions to join, one person, a time that suits both, and a guide in which each is listened to before anyone gives advice.
- **Me.** Private notes, small trials, work from the tools and the walks, a book shelf, and settings that say in plain words who sees what.
- **Admin.** Let people in, invite, set up modules, plan sessions, make surveys, read results, open a round of pairs, put up notices, and save lists as files.

## Rules that do not bend

1. **Private means private.** Notes, trials, work, progress and the shelf go to their writer and to no one else. Admin does not get them either.
2. **Survey answers go to the admin team for that survey alone.** Without names, results wait until the survey has closed and at least five people have answered. A cluster is shown apart only with eight answers or more, and only if nobody can work out a smaller group by taking away.
3. **What someone brings to a pair goes to the other person, and to nobody else.** Admin sees how many have joined and how many have talked.
4. **A question asked without a name stays that way,** for admin as well.
5. **Who may read or change what is decided only in `server/desk.js`.** A page never decides it.
6. **This repository is public.** No names, emails, feedback, session details or materials from closed papers. Schools and clusters come from the MOE website, and so does the date in `content/schools.json`.
7. **Content is a draft until it is approved.** Each idea and case carries `status: draft`, and the app says so at the foot of the page.
8. **In the course on AI:** no student data, no staff data, and nothing on appraisal. Every task says what is safe to use, and that the work itself goes to Pair or AIBots. Every story has its source and the date it was checked. The answers to quick tries and questions stay on the person’s own device, and nobody else sees them.
9. **No points, no streaks, no reminders that scold.** People here are short of time, not of will.
10. **Writing:** no hyphens or dashes, plain words, short sentences, examples from a school here. `tools/check.mjs` holds us to it.

## How it is made

Plain HTML, CSS and JavaScript. No build step, no framework, nothing from outside.

| Part | What it does |
| --- | --- |
| `content/` | Everything there is to read, as text files. Change an idea or a case, then run `node leaders/tools/index.mjs` |
| `content/modules.json` | The modules, as they come with the app. What their teams write since is kept with everything else |
| `content/courses/` | A folder for each course: `course.json` has its steps and its plan, and every part is a file |
| `recommend.js` | Chooses what to offer. It uses rules that can be read, and no AI |
| `server/desk.js` | Every request, and every rule on who may do it |
| `server/pair.js` | Who talks with whom: rules that can be read, and no AI |
| `server/memory.js` | A store in memory, which shows what a real one must do |
| `source.js` | Where requests go: this device for the trial, or a server |
| `views/` | The screens |
| `data/structure.json` | Every table and field, and who may read it |
| `spaceship/HANDOFF.md` | How to move it to Spaceship |

To add an idea, copy a file in `content/ideas/` and keep its headings. Its picture must be one of those in `pictures.js`.

## Checks, before every push

```
node leaders/tools/check.mjs     content, rules of the desk, the chooser, the tools
node leaders/tools/walk.cjs      every screen, as people would use it, on two phones and a laptop, and every part of every course.
                                 About a minute and a half. PART=app and PART=course run the two halves side by side
node leaders/tools/shared.cjs    one server, an empty store, several people
```

The last two need Playwright. Add `AXE=/path/to/axe.min.js` before the second to check accessibility too.
