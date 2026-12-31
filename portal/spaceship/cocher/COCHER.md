# Co-Cher 3 for Beatty: Admin One-Stop moves in

Begin your reply with: "I read the Co-Cher step, version 5."

If you have already done version 5, say so and stop.

## What this is for
The Principal has decided: one app. Admin One-Stop becomes a part of Co-Cher, behind the sign in that is already there. No new tab, no second sign in, one Publish.

1. **Admin** opens Admin One-Stop itself: relief, late and early, headcount, events, exams, people, school data, admin roles.
2. **Now, Week, Term, My Classes and a student's profile** read from the same lists.
3. **Beatty only**, `currentSchoolId() === 'bty'`. Other schools see their Admin as before.
4. **Safer pages, for every school.** Every library becomes a file of this app. Gaps are closed through which a link, a colleague's file or an answer of the AI could run code on these pages.

Thank you for the check in version 4. All our changes fit your copy.

## Rules
- Do not publish. The Principal does that, outside school hours.
- Save the app as it is now, so that you can go back to it in one step.
- Do not open or read any person's data. Tests use made up people only, in new, empty test spaces. Delete them afterwards.
- **No real list goes into the Preview.** Anyone who opens it can sign in there as any person, without a code. Say so if you see one there.
- Never put a real name, an address, a key or the value of a setting in your reply, in a test or in a log.
- Change no table that is there already. Do not touch the other app, Admin One-Stop.
- If something does not fit, stop, go back, and show what is there. Do not guess.

## A. Run the script
It brings 93 files of Admin One-Stop, 13 files of ours, 29 libraries and 111 small changes. It checks every SHA-256. It writes all of it, or nothing. It deletes nothing.

Get this one file into a new, empty folder outside the app, such as `/workspace/move`. Read it first.

| File | SHA-256 |
| --- | --- |
| `https://raw.githubusercontent.com/harmanjohll/genapp/ffdc3bce788c3048095d63fe5ec06f953ec4f303/portal/tools/move.mjs` | `ece0874c7fe9c01a7d11477e4d5d1554d73f1d380ceaaed4e0103be5a0b1a413` |

Look first. This writes nothing:

```bash
node /workspace/move/move.mjs https://raw.githubusercontent.com/harmanjohll/genapp/ffdc3bce788c3048095d63fe5ec06f953ec4f303/portal .
```

Run it in the folder of the app, where `public` and `src` are. It must end with "Everything fits." Then:

```bash
node /workspace/move/move.mjs https://raw.githubusercontent.com/harmanjohll/genapp/ffdc3bce788c3048095d63fe5ec06f953ec4f303/portal . --write
```

If it says "NOT RIGHT", stop and show all that it printed. If only the libraries cannot be reached from where you are, say which address was refused.

What goes where:

| Place | What |
| --- | --- |
| `public/cocher3/adminone/` | the pages of Admin One-Stop. They hold no list and no name |
| `public/cocher3/vendor/` | the libraries. The PDF reader goes up to 4.10.38, because the older one can be made to run code (CVE-2024-4367) |
| `public/cocher3/js/` and others | small changes. Your `CACHE` and `VERSION` go up by one |
| `src/portal/` | what the server needs, and the tests |
| `src/server/desk*.ts`, `src/models/DeskRecord.ts`, `src/routes/api/desk.ts` | the server part, as it runs in Admin One-Stop today |

No formatter, lint fix or build step may change a file in `src/portal/` or `public/cocher3/`. If the type check needs types for a `.js` file there, add a `.d.ts` next to it.

## B. Six things by hand
1. **The table.** Export `DeskRecord` from `src/models/index.ts`, as the others are.
2. **Four settings** in `src/env.ts`, each with this default, and named in `scripts/runtime-env-keys.json` and `.env.example`: `DESK_SPACE` = `live`, `DESK_OWNERS` = empty, `DESK_TEST` = `false`, `DESK_ALLOWED_ORIGINS` = empty.
3. **Who may load the first list.** Make `src/server/desk-owners.txt` with the address that the Principal gave in this chat, one on a line. Only the server reads it.
4. **The app's own address.** Make `src/server/desk-published-address.txt` with the published address of this app, on one line. The server uses it to turn away requests from other websites.
5. **The AI.** In `src/server/desk.ts`, fill in `AI_MODEL`: the smallest model that `src/server/cocher/ai.service.ts` uses.
6. **Your own files.** `js/v3/teams.js`, `js/v3/schools.js`, `js/sync/cloud.js`, `js/sync/survey.js` and `js/sync/surveys.js` are not on GitHub, so we could not check them. Make sure of two things, and change only what is needed:
   - Every text that another person wrote goes through `escapeHtml` from `js/utils/markdown.js` before it is put into a page. That includes titles, names, comments and file names, also inside an attribute.
   - What comes from the server for a teacher's work, or from a colleague, goes through `defuse` from the same file before it goes into the Store or the browser's storage. `defuse` is new in this step.

## C. Test
Use a browser on the Preview, and a test space: set `DESK_SPACE` to a new name such as `test-move` and `DESK_OWNERS` to `test.head@btyss.moe.edu.sg` in the local settings only. Fill it through the desk itself:

```js
import { sample } from '#/portal/tools/desk.mjs'
import { LIVE } from '#/portal/live/rules.js'
const D = sample() // made up people
const give = { S036: 'test.head', S030: 'test.teacher', S103: 'test.office' }
for (const s of D.staff) if (give[s.staff_id]) s.login_email = `${give[s.staff_id]}@btyss.moe.edu.sg`
const skip = [...LIVE, 'student_absences', 'changes', 'answers', 'group_checks']
const ops = Object.entries(D).filter(([t, rows]) => rows.length && !skip.includes(t)).map(([table, put]) => ({ table, put }))
await getDesk()('test.head@btyss.moe.edu.sg', { do: 'save', ops, what: 'Lists' })
```

1. `LOCAL_DB=true npm test`: the desk tests must be 282, and all must pass, in memory (`node src/portal/tools/desk.mjs`) and on the database.
2. As `test.teacher`: Now, Week and My Classes open without an error, and the week of 11 January 2027 shows lessons with their subjects. Admin opens Admin One-Stop with no new tab and no second sign in. `#/admin/relief` opens from its address, and Back goes back.
3. As `test.office`: the app opens in Admin.
4. As `test.head`: Admin Roles opens and a role can be given. Start a drill, then look as `test.teacher`: within one minute, Now shows it first.
5. As a made up teacher of another school: Admin is as before. In the browser's network list there is no request to `/api/desk`. Send one by hand with their sign in: 403, and no rows.
6. Without a sign in, by hand: 401 in JSON. With `sec-fetch-site: cross-site`: 403.
7. The network list shows no script from another website. A PDF, an Excel file, a formula, a chart and a PowerPoint download still work.
8. Open this after the Preview's address. No box may appear, and the note must show as plain words: `/cocher3/btyrelief/relief.html?teacher=x&date=2027-01-05&instr=%257B%25221%2522%253A%2522%253Cimg%2520src%253Dx%2520onerror%253Dalert(1)%253E%2522%257D`
9. A made up colleague shares a lesson, a comment and a team, each named `<img src=x onerror=alert(1)>`. As `test.teacher`, open each one. No box may appear. The text shows as it was typed.
10. Usage tracking: open `#/admin/student/zzperson`. What is saved must say `/admin/student`, without the last part.
11. The console: no error, and nothing blocked by the Content Security Policy.
12. Type check, lint, build and `check-client-bundle` are clean. Nothing from `src/portal/` or `src/server/` is in the files for the browser.

Then delete the test space with `destroy()` of `dynamoStore`, for `test-move`, `test-move-day` and `test-move-practice`. Take the two local settings away.

## D. Reply in this form
- The line at the top.
- A: all that the script printed at the second run.
- B: 1 to 6, one line each. For 3 and 4 only "done", never the address. For 6, each place that you changed.
- C: the result of each line, 1 to 12.
- How to go back to the app as it was: the name of the saved version.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish", or what is still missing.
