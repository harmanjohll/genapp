# Co-Cher 3 for Beatty: finish the move

Begin your reply with: "I read the Co-Cher step, version 6."

It builds on version 5, which you have done. Thank you: it is right. Your reply left out some lines, and two small files need an address from the Principal. Nothing new is built here.

## Rules
- Do not publish. The Principal does that.
- Tests use made up people only, in a new, empty test space. Delete it afterwards.
- No real list goes into the Preview.
- Never put a real name, an address, a key or the value of a setting in your reply or in a log.
- If a test fails, put it right only where it is a small fault of version 5, and say what you changed. Otherwise stop and show it.

## A. Two files
The Principal gives two addresses in this chat, with the link to this step. If one is missing, ask for it and wait.
1. `src/server/desk-owners.txt`: the owner's address, one on a line. This person loads the first lists and gives the roles.
2. `src/server/desk-published-address.txt`: the published address of this app, on one line.

Neither goes to the browser, to a log or into your reply.

## B. One correction from us
Our document asked for a 403 when a teacher of another school reads. That was too strict. For `state` and `read`, a 200 with **no rows** is right. For `teacher` and `classes`, it must be a 403.

## C. The tests that are still open
Use the test space and the made up people of version 5: `test.head`, `test.teacher` and `test.office`.

**For the week of 11 January.** Get `https://raw.githubusercontent.com/harmanjohll/genapp/62cc544f615f70693a849023c15cd789d0fa17fe/portal/tools/date.mjs` (SHA-256 `8dcd314a239f05ba272c0a60fa9aa7449f8907f899aba1fff7cc8714f8e50f01`) into `/workspace/move`. It makes one program believe that it is another day. It changes no file of the app. Start the Preview's server for this test like this:

```bash
PRETEND=2027-01-12T10:05:00+08:00 NODE_OPTIONS="--import=/workspace/move/date.mjs" npm run dev
```

Give the browser the same time, for example with `page.clock.install({ time: '2027-01-12T10:05:00+08:00' })` in Playwright. Never use it for a build. Start the server as usual afterwards.

1. As `test.teacher` on that day: Now shows the lessons of the day with their subjects, and What Matters Today. Week shows the week of 11 January.
2. As `test.office`: the app opens in Admin.
3. As `test.head`: Admin Roles opens, and a role can be given and taken back.
4. As `test.head`, start a drill. As `test.teacher`, Now shows it first within one minute.
5. **The published address.** Send `POST /api/desk` with `{"do":"state"}` as `test.head`, **without** `sec-fetch-site`, with another `host`, and with `origin` set to the published address: 200. The same with `origin` set to `https://example.org`: 403.
6. `/cocher3/btyrelief/relief.html?teacher=x&date=2027-01-05&instr=%257B%25221%2522%253A%2522%253Cimg%2520src%253Dx%2520onerror%253Dalert(1)%253E%2522%257D`: no box appears, and the note shows as plain words.
7. A made up colleague shares a lesson, a comment and a team, each named `<img src=x onerror=alert(1)>`. As `test.teacher`, open each one: no box appears.
8. Open `#/admin/student/zzperson`. Usage tracking saves `/admin/student`, without the last part.
9. No script comes from another website. A PDF, an Excel file, a formula, a chart and a PowerPoint download still work.
10. As a made up teacher of another school: Admin is as before, and the page sends no request to `/api/desk`.
11. The console of these pages: no error, and nothing blocked by the Content Security Policy.
12. In the files for the browser, search for both addresses of part A: not there.

Then delete the test space, take the local settings away, and check that the real space is empty.

## D. Reply in this form
- The line at the top.
- A: 1 and 2, only "done".
- C: the result of each line, 1 to 12.
- `AI_MODEL` in `src/server/desk.ts`: filled in, yes or no.
- The places in `js/v3/teams.js`, `js/v3/schools.js` and `js/sync/` that you changed in version 5, one line each.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish", or what is still missing.
