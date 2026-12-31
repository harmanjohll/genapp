# Co-Cher 3 for Beatty: one check, and four pieces of code

Begin your reply with: "I read the Co-Cher step, version 4."

**Change nothing in the app.** Do not write, move or delete a file of the app. Do not publish. Only look, run one check that reads, and answer.

## What this is for
Thank you for the answers to version 3. The next step brings Admin One-Stop into this app. It makes about 100 small changes in `cocher3/`. They were written on the copy on GitHub, and your copy is newer in places. We want to know what fits before anything is changed.

## Rules
- Do not open or read any person's data.
- Take out any key, password, address or name of a person before you show code. Write `<removed>` there.
- If you do not know, write "I do not know". Do not guess.

## A. The check
Get these three files into a new, empty folder **outside the app**, such as `/tmp/fit`. Check each SHA-256.

| File | SHA-256 |
| --- | --- |
| `https://raw.githubusercontent.com/harmanjohll/genapp/fd4454f0c23d43f93dd83d014efacac03c7f4d1b/portal/tools/fit.mjs` | `1a3dd7080a0dfdf4c7d3fc4b25c8605532af6c94f7239d25704757574ffda0aa` |
| `https://raw.githubusercontent.com/harmanjohll/genapp/fd4454f0c23d43f93dd83d014efacac03c7f4d1b/portal/spaceship/cocher/changes.json` | `6550d9cde5a38313894ac3d1dc315fe0a11e6e704137f5076bc3b6c9c3b15971` |
| `https://raw.githubusercontent.com/harmanjohll/genapp/fd4454f0c23d43f93dd83d014efacac03c7f4d1b/portal/spaceship/cocher/github.json` | `aefc2b0b9d5b6467388dc6d147cf6a8c0914e33ba18586a7485fe9c7bebbd30d` |

Run this from the folder of the app. The second folder is where your files behind the sign in are:

```bash
node /tmp/fit/fit.mjs /tmp/fit/changes.json /tmp/fit/github.json public/cocher3 src/data/cocher3
```

It only reads. Show all that it prints, without shortening it. Then delete `/tmp/fit`.

For each file that it calls "Only here", say in a few words what it is for.

## B. Show us four pieces of your own code
Each one in full, in a code block of its own, with its file name.
1. One small route in `src/routes/api/cocher/` that needs a sign in, with how it calls `getSession()` and how it answers 401. If there is a check that a request comes from this app's own page, show that too.
2. One table in `src/models/`, such as `SyncItems`, and the code that makes a table when it is missing.
3. The part of `src/server/cocher/schools.service.ts` that says which school a signed in person belongs to.
4. The route in `src/routes/cocher3/` that sends the files behind the sign in.

## C. Four short questions
1. `cocher3/js/views/live.js` loads `../live/mqtt.min.js` and `../live/qrcode.min.js`. Do these two open in this app? If they were moved, where are they?
2. How does a made up person sign in to the Preview, in the testing mode? Is that way closed in the published app?
3. Has `cocher3/` been changed here in any way that did not come from our two steps? If so, what for?
4. Is version 2 of this step published by now?

## Reply in this form
- The line at the top.
- A: whether the three SHA-256 matched, all that the check printed, and the files that are only here.
- B: the four pieces of code.
- C: answers 1 to 4.
- Last line: "I changed nothing."
