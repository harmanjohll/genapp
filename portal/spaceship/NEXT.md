# Next step for Admin One-Stop on Spaceship

**Step 10, 30 December 2026.** Begin your reply with: "I read step 10, version 2."

Step 9 is done. Thank you. If you have already done version 1 of step 10, which had no file `grouplists.js`, do this one as well: copy every file again, and in part C change only what is not there yet. If you have already done version 2, say so and stop.

## What this step is for
1. **The brief plays as a film.** One card flows into the next, by itself. It can be paused, and it waits at a question. No tap moves the screen any more.
2. **My Class Lists.** The timetable says who teaches a group, but not which students sit in it. Now the General Office loads one file that does, in School Data. Then each teacher looks through their lists once and says that they are right. Every page uses them.
3. **One address for Co-Cher**, our school's other app on Spaceship: `GET /api/classes`. It gives a teacher their own class lists, and nothing else. It stays off until its setting is filled in.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add these 5 files to `src/portal/`
| File | Link | SHA-256 |
| --- | --- | --- |
| `data/sample/group_checks.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/data/sample/group_checks.csv | `f42914f54e19dbadc286cca1be33e7d2d35ff2528746844a98240ec108daebba` |
| `grouplists.js` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/grouplists.js | `4438fb007a98f619a8a45e423d232c1de4ba7469cf2f982a9744d6b714119cf5` |
| `mylists.js` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/mylists.js | `361e479f97933040336a573104eac013f71d5d150d26a0906ed6cc16595f8615` |
| `roster.js` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/roster.js | `6ca1438b107c21e2b4e888d5886777d3c7ccf8d8b4f86d3e8f7108940707af51` |
| `server/cocher.js` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/server/cocher.js | `7aef1f4dd08cbaeb06d3ffe4a5804ad5a33b7329ee25a4e698ac898187d2c7db` |

If one of these is already there from version 1, replace it.

## B. Replace these 12 files in `src/portal/`
Before you replace a file, check that the SHA-256 of your copy begins with a "before" value. Where there are two, the second is from version 1 of this step. If a file fits neither, do not replace it. Stop, and show me the difference.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `0449cd94fc57385f` or `0094495bf7b44b39` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/app.css | `0094495bf7b44b39c5d7f853107336107267a0421a8fee04ea330061f0578682` |
| `app.js` | `8445e06621cfa17d` or `46ade628eb13c5b7` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/app.js | `46ade628eb13c5b70f19e7e9e208ff0ab4f2c0509017d00941c071054a6265ca` |
| `config.js` | `6d5268e0fde6cf19` or `6df40e03f6c1bff0` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/config.js | `6df40e03f6c1bff0c076b174be0a7d3a161ee3458f86ab8a8bb5c5789d31ab11` |
| `data/structure.json` | `b7aed62068c015cc` or `2f430bdce7c641f7` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/data/structure.json | `f9588978af13430d4906a9d2a09374ce622da938af2070df9f052d0a90962ff9` |
| `engine.js` | `58b03a05d12535fd` or `e573679f21a27948` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/engine.js | `e573679f21a2794867615651f8dfef759ba678e4cd1b41f5536d38034c97b91a` |
| `live/live.js` | `773d4661f8096d4c` or `35e07ca56bcee6e8` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/live/live.js | `35e07ca56bcee6e8013f1736840fd5bc5837ff92e9605f54a7a18430486bb966` |
| `load.js` | `9b9a8d8598c87c20` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/load.js | `54b13d7b5b474f4c4817537aaf6fba246d3009774880ffb10f2904cbfb2fed93` |
| `play.js` | `8d8618e908f4c983` or `95c5a0bd741e849f` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/play.js | `95c5a0bd741e849f8d3d3fcfcc68b9f52427f6444edb02bb435eb38b4e593281` |
| `server/desk.js` | `3d69148d45bc26a7` or `4ede07c4b2393617` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/server/desk.js | `4ede07c4b23936171bc43227e696f4848274b5c0a8658b9900f50f1819237a9e` |
| `shared.js` | `17bb7e0225b72209` or `5b3d93b28246b814` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/shared.js | `5b3d93b28246b814b44048fd790d7c6b1a02befb0ce763ac04ce5e7a68579f94` |
| `tools/desk.mjs` | `d29023698460dabb` or `38917a9582261ccb` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/tools/desk.mjs | `b60034b6478b018e5d3bf17a01155d8ca3539d3660f2146c4f4b42c7cc096dfb` |
| `upload.js` | `69273eed2af9a4dd` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/upload.js | `408fbb85a2f4bde89a27ada9a6d3c2d0eb16843a62700f2ca205c5d98e6ee63b` |

`data/sample/` is made up data for tests. As before, do not serve it.

## C. Your own code
1. **Add one route: `GET /api/classes`.** It does only this, with the same `desk` and the same signed in email as `/api/desk`:

```js
import { classesFor } from './portal/server/cocher.js'; // use your own path
const { status, headers, body } = await classesFor({ origin: request.headers.get('origin'), allowed: process.env.COCHER_ORIGIN ?? '', email, desk });
return new Response(body, { status, headers });
```

2. Without a sign in, this route must still call `classesFor` with an empty `email`, so that it answers 401 in JSON. It must not send the browser on to a sign in page.
3. If you refuse requests that come from another website, let this one route through. `classesFor` checks the website itself. Change nothing for `/api/desk`.
4. **Add an empty setting named `COCHER_ORIGIN`.** If the Principal gave you Co-Cher's address in the chat, put it there: `https://`, then the name, with no `/` at the end. If not, leave it empty.
5. If a test of yours expects 254 or 264 desk tests, it is now 265.

## D. Two questions about the sign in
Look at your code and answer. Change nothing.
1. How is the sign in kept in the browser: a cookie? If so, what are its `SameSite` and `Domain`? `Lax` or `Strict` with no `Domain` is right, because both apps are under `spaceship.gov.sg`.
2. Does anything in front of the app change or remove the header `Access-Control-Allow-Origin`?

## E. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs`: all 265 must pass, in memory and on the database.
2. The upgrade: load made up lists with the step 9 version, then use the new version on the same space. Everything must still be there.
3. The film: as a made up teacher, open `#/ahead`, choose a week, open `#/play/week` and touch nothing. Use a browser that does not ask for reduced motion. The first card must give way by itself within 10 seconds. Tap Pause and wait 15 seconds: nothing must change.
4. No bounce: at a phone width of 390, tap Pause, then Next through every card. `window.scrollY` must stay the same. On Home, tap This Week and then Today: the tiles below must not move.
5. My Class Lists: as a made up teacher with lessons, open `#/lists`, open a group, tick some students and tap the button. The group must say Checked. Tap Undo: it must go back.
6. As another made up teacher, open the address of that same group. There must be no button to save it.
7. School Data, as the made up General Office: load a small made up `.csv` with the headings `Name, Class, Teaching Group, Subject, Teacher` and a few students of one made up teacher's group. It must be recognised as "Teaching groups". Save it. As that teacher, `#/lists` must say "in the school's list", and still To check.
8. `/api/classes` with `COCHER_ORIGIN` empty: 404. With a made up address in a test only: 401 without a sign in, 403 from any other website, and 200 for a made up teacher, with only the classes of that teacher.
9. The browser's console: no error, and nothing blocked by the Content Security Policy.
10. Open the Preview without signing in: it must show the sign in page.

## F. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- C: what you did, 1 to 5. Say if `COCHER_ORIGIN` is filled in or empty.
- D: the two answers.
- E: the result of each line, 1 to 10.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
