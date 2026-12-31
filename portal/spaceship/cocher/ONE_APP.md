# Co-Cher 3 for Beatty: Admin One-Stop moves in

> **Not a step yet.** This is prepared, and waits for the answers to version 4 of `COCHER.md` and for the code of Admin One-Stop's store. Words in capitals between `<` and `>` are filled in then.

Begin your reply with: "I read the Co-Cher step, version 5."

## What this is for
The Principal has decided: one app. Admin One-Stop becomes a page of Co-Cher, behind the sign in that is already there. No new tab, no second sign in, one Publish.

1. **Admin** opens Admin One-Stop itself: relief, late and early, headcount, events, exams, people, school data, admin roles.
2. **Now, Week, Term, My Classes and a student's profile** read from the same lists.
3. **Beatty only**, `currentSchoolId() === 'bty'`. Other schools must see no change, and the server must send them nothing.
4. **No code from another website.** The school's records will be on the same pages, so every library becomes a file of this app.

## Rules
- Do not publish. The Principal does that, outside school hours.
- Copy files exactly, byte for byte. Check each one against its SHA-256.
- Tests use made up people only, in memory or in new, empty test spaces. Delete them afterwards.
- Never put a real name, address, key or value of a setting in your reply, in a test or in a file.
- If a "find" text is not there exactly once, stop and show what is there. Do not guess.
- Do not touch the other app, Admin One-Stop. It stays as it is until the Principal has checked this one.

## A. The files of Admin One-Stop
The list: `<BASE>/spaceship/cocher/adminone.json`. Each line has `file`, `sha256`, and who needs it. Get each file from `<BASE>/` and its name.

| Mark | Goes to | Sent to the browser? |
| --- | --- | --- |
| `page` | `cocher3/adminone/`, with the same folders | Yes, to signed in people |
| `server` | `src/portal/`, with the same folders | Only those that are also marked `page` |
| `test` | The same place as `server` | Never |

A file with two marks goes to both places. `cocher3/` is `public/cocher3/` here. No build step may change what is sent.

## B. Four files for Co-Cher
| From, after `<BASE>/spaceship/cocher/` | To, in `cocher3/` |
| --- | --- |
| `admin_one_stop.js` | `js/utils/admin_one_stop.js` (replace) |
| `admin_one_stop_day.js` | `js/utils/admin_one_stop_day.js` |
| `hide_names.js` | `js/utils/hide_names.js` (already there, unchanged) |
| `admin_day.js` | `js/v3/admin_day.js` |

`js/utils/admin_one_stop_address.js` becomes this one line. The empty address means "inside this app":

```text
export const ADMIN_ONE_STOP = '';
```

## C. The small changes
The list: `<BASE>/spaceship/cocher/changes.json`. Do every entry with `"step": 3`, in the order they come. In each one, find the text `find` in the file and put `put` in its place. Those with `"step": 2` are done already. Put the text in **exactly as it is written**: many hold `$$`, `$1` or `\`, which some replace functions change.

Those that begin with "safety:" close gaps through which a link, a live quiz, a colleague's file or an answer of the AI could run code on these pages. They matter for every school, and they must be in before any list is loaded.

**Two entries are different in your copy:** the number of `CACHE` in `sw.js`, and `VERSION` in `js/v3/version.js`. Do not look for the text there. Raise your own `CACHE` by one, and your own `VERSION` by one release (3.14.0 becomes 3.15.0).

Some files stand in `src/data/cocher3/`, behind the sign in, such as `btyrelief/relief.html`. Change them there, and leave them there.

**Send nothing else.** From the folder `live/`, only `mqtt.min.js` and `qrcode.min.js`. Older versions and other folders of the same repository, such as `cocher2/`, `app/`, `archive/` and `live/acids-live.html`, must not be sent by this app. List what you took away. Do not delete the files.

## D. The libraries
The list: `<BASE>/spaceship/cocher/vendor.json`. Get each file once from `link`, check its SHA-256, and keep it in `cocher3/` at `put`. The line without a SHA-256 is new to us too: write in your reply what you got.

The PDF reader goes up from 4.0.379 to 4.10.38, because the older one has a known fault (CVE-2024-4367) that lets a made up PDF run code.

## E. The server: one route
**`POST /api/desk`.** It takes JSON and answers in JSON. Admin One-Stop runs on the same starter as this app, and its code works there. Take it as it is.

| From, after `<BASE>/spaceship/cocher/server/` | To |
| --- | --- |
| `desk-store.ts` | `src/server/desk-store.ts`: keeps the lists in the database |
| `desk-db.ts` | `src/server/desk-db.ts`: reads and deletes records |
| `desk.ts` | `src/server/desk.ts`: makes the one desk |
| `api-desk.ts` | `src/routes/api/desk.ts`: the route |
| `DeskRecord.ts` | `src/models/DeskRecord.ts`: one new table. Add it to `src/models/index.ts` as the others are |
| <`desk-holds.ts`, `desk-request.ts`, `desk-owners.ts`, the test on the database, and the DESK_ settings> | |

- `ensureDatabase` comes from `src/server/db.ts`. If yours has another name or place, change that one import and say so.
- Three spaces that never mix: `live`, `live-day`, `live-practice`. The Preview uses other names, such as `preview`.
- Do not touch the other tables. The desk only writes to `DeskRecord`.
- `email`: from `getSession()` on the server. **Never** from the page, the body or a header that the page can set.
- `owners`: who may load the first list. Ask the Principal in this chat for the address they sign in with. Keep it in a file that only the server reads, never in a log.
- `ai`: only a client that needs no key from us. Without one, leave it out.
- **Not signed in:** 401 in JSON, never a sign in page. **Not from this app's own page:** 403, with the same check as in Admin One-Stop.
- Every answer: `cache-control: no-store`. Never write a request or an answer to a log.

## F. Test
1. `tools/desk.mjs`: all <N> must pass, in memory and on the database.
2. As a made up teacher at Beatty: Now shows the lessons of the day. Admin opens with no new tab and no second sign in. A page inside it, such as `#/admin/relief`, opens from its address, and Back goes back.
3. As the made up General Office: the app opens in Admin.
4. As a made up teacher of another school: Co-Cher is as before. In the browser's network list there is no request to `/api/desk`. Send one by hand with their sign in: 403, and no rows.
5. Without a sign in, by hand: 401 in JSON.
6. Start a drill as the made up Principal. Within one minute Now of a form teacher shows it first.
7. The browser's network list shows no script from another website. A PDF, an Excel file, a formula, a chart and a PowerPoint download still work.
8. The console: no error, and nothing blocked by the Content Security Policy that Spaceship adds.
9. Open this in Preview, signed in as a made up teacher, after your app's address. No box may appear, and the note must show as plain words: `/cocher3/btyrelief/relief.html?teacher=x&date=2027-01-05&instr=%257B%25221%2522%253A%2522%253Cimg%2520src%253Dx%2520onerror%253Dalert(1)%253E%2522%257D`
10. The published database starts empty. Nothing from the Preview is in the build.

## G. Reply in this form
- The line at the top.
- A to D: how many files and changes, whether every SHA-256 matched, and the SHA-256 of the file that had none.
- E: what you built, and where the owner's address is kept (the place, not the address).
- F: the result of each line, 1 to 10.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish", or what is still missing.
