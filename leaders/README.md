# School Leadership Development

A working title. One app for the development of school leaders, starting with Vice Principals (Administration) in the South Zone. In the app it is called SL Development.

It lives at https://harmanjohll.github.io/genapp/leaders/ and runs there as a trial: the people are made up, and what anyone types stays on their own device. The real one will run on Spaceship. Versions are in `VERSIONS.md`. What comes next, and what we still need, is in `BACKLOG.md`.

## What a VPA can do

- **Today.** One sentence to complete: I have 10 minutes, I am on the move, and I have a hard conversation coming. The app finds something that fits. It says why, and has something else ready. Below it: one thing to recall, a small trial to look back on, the next session, and what others have shared.
- **Learn.** 27 ideas, each in five forms: in short, in full, to listen to, with my team, and one question to ask. 7 cases in which they decide what to say. 7 tools that leave them with something to use. 6 walks around their own school, each with five stops and one small thing to put right. 31 books with a shelf. 7 paths.
- **Sessions.** The agenda, what to do before, a question for the speaker with or without a name, who is coming, and what to carry back.
- **Together.** Reflections, asks, offers, problems and resources, shared with the cluster or the zone. Files up to 3 MB. People can be found by what they can help with.
- **Pairs,** under Together. Once a term, half an hour with a VPA from another cluster. Three questions to join, one person, a time that suits both, and a guide in which each is listened to before anyone gives advice.
- **Me.** Private notes, small trials, work from the tools and the walks, a book shelf, and settings that say in plain words who sees what.
- **Admin.** Let people in, invite, plan sessions, make surveys, read results, open a round of pairs, put up notices, and save lists as files.

## Rules that do not bend

1. **Private means private.** Notes, trials, work, progress and the shelf go to their writer and to no one else. Admin does not get them either.
2. **Survey answers go to admin alone.** Without names, results wait until the survey has closed and at least five people have answered. A cluster is shown apart only with eight answers or more, and only if nobody can work out a smaller group by taking away.
3. **What someone brings to a pair goes to the other person, and to nobody else.** Admin sees how many have joined and how many have talked.
4. **A question asked without a name stays that way,** for admin as well.
5. **Who may read or change what is decided only in `server/desk.js`.** A page never decides it.
6. **This repository is public.** No names, emails, feedback, session details or materials from closed papers. Schools and clusters come from the MOE website, and so does the date in `content/schools.json`.
7. **Content is a draft until it is approved.** Each idea and case carries `status: draft`, and the app says so at the foot of the page.
8. **No points, no streaks, no reminders that scold.** People here are short of time, not of will.
9. **Writing:** no hyphens or dashes, plain words, short sentences, examples from a school here. `tools/check.mjs` holds us to it.

## How it is made

Plain HTML, CSS and JavaScript. No build step, no framework, nothing from outside.

| Part | What it does |
| --- | --- |
| `content/` | Everything there is to read, as text files. Change an idea or a case, then run `node leaders/tools/index.mjs` |
| `recommend.js` | Chooses what to offer. It uses rules that can be read, and no AI |
| `server/desk.js` | Every request, and every rule on who may do it |
| `server/pair.js` | Who talks with whom: rules that can be read, and no AI |
| `server/memory.js` | A store in memory, which shows what a real one must do |
| `source.js` | Where requests go: this device for the trial, or a server |
| `views/` | The screens |
| `data/structure.json` | Every table and field, and who may read it |
| `spaceship/HANDOFF.md` | How to move it to Spaceship |

To add an idea, copy a file in `content/ideas/` and keep its headings. Its picture must be one of those in `pictures.js`.

To add another group of leaders, add a programme to `content/programme.json`. Each person already carries a programme, so the people, the sessions and the store stay as one.

## Checks, before every push

```
node leaders/tools/check.mjs     content, rules of the desk, the chooser, the tools
node leaders/tools/walk.cjs      every screen, as people would use it, on a phone and a laptop
node leaders/tools/shared.cjs    one server, an empty store, several people
```

The last two need Playwright. Add `AXE=/path/to/axe.min.js` before the second to check accessibility too.
