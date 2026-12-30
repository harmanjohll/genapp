# Next step for Admin One-Stop on Spaceship

**Step 11, 30 December 2026.** Begin your reply with: "I read step 11."

This step holds all of step 10, and a little more. So it does not matter how far you are with step 10: start here, copy every file below, and in part C do only what is not there yet. If you have already done step 11, say so and stop.

## What this step is for
1. **The brief plays as a film.** One card flows into the next, by itself. It can be paused, and it waits at a question. No tap moves the screen any more.
2. **My Class Lists.** The timetable says who teaches a group, but not which students sit in it. Now the General Office loads one file that does, in School Data. Then each teacher looks through their lists once and says that they are right. Every page uses them.
3. **One address for Co-Cher**, our school's other app on Spaceship: `GET /api/classes`. It gives a teacher their own class lists, and nothing else. It stays off until its setting is filled in.
4. **New in step 11: test lists in Practice.** Until the real file of who sits in which group is loaded, a practice fills the groups at random, so that every page can be tried. Test lists are never saved, and a real list takes their place by itself.
5. **New in step 11:** the subject combination file may hold a group code, such as 3MA3A2, in place of an X. The practice line at the top of the page is whole again.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add these 6 files to `src/portal/`
| File | Link | SHA-256 |
| --- | --- | --- |
| `data/sample/group_checks.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/data/sample/group_checks.csv | `f42914f54e19dbadc286cca1be33e7d2d35ff2528746844a98240ec108daebba` |
| `grouplists.js` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/grouplists.js | `5f690f8e33c3e23d45c6daa6e2873266e8a3a505cf45a3942c0e23416a7bd40f` |
| `mylists.js` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/mylists.js | `ac493f25a9193ad776b351f4e763ff42e473a2705249fb38914ca419f0b8747b` |
| `roster.js` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/roster.js | `1dd5789ede73dbee1f09ea3f208cef6c816ed4787b9d2f33caae0942ea1ea6e4` |
| `server/cocher.js` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/server/cocher.js | `7aef1f4dd08cbaeb06d3ffe4a5804ad5a33b7329ee25a4e698ac898187d2c7db` |
| `testlists.js` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/testlists.js | `51062830e91cd67d50a58dfc7d6ab30925ce30959ad7469f111c5fc7de577b6a` |

If one of these is already there from step 10, replace it.

## B. Replace these 14 files in `src/portal/`
Before you replace a file, check that the SHA-256 of your copy begins with a "before" value. Where there are several, they are from step 9 and from the versions of step 10. If a file fits none of them, and does not already have the "after" value, do not replace it. Stop, and show me the difference.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `0449cd94fc57385f` or `0094495bf7b44b39` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/app.css | `e398d3f2efd8503eb22365e343db9e8d37fd39726c79e7949c392cbbfc980b38` |
| `app.js` | `8445e06621cfa17d` or `46ade628eb13c5b7` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/app.js | `929b048dd9f42a2f1d674b0d3bafb2775cc748da5ddeb7a71b90bbb62be69be9` |
| `combi.js` | `115e562bdd5f7ebb` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/combi.js | `b141b0ac5b8e9181c4f14b700cf42c31e5bfd538777d33a6a69f45da8526d991` |
| `config.js` | `6d5268e0fde6cf19` or `6df40e03f6c1bff0` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/config.js | `6df40e03f6c1bff0c076b174be0a7d3a161ee3458f86ab8a8bb5c5789d31ab11` |
| `data/structure.json` | `b7aed62068c015cc` or `2f430bdce7c641f7` or `f9588978af13430d` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/data/structure.json | `f9588978af13430d4906a9d2a09374ce622da938af2070df9f052d0a90962ff9` |
| `engine.js` | `58b03a05d12535fd` or `e573679f21a27948` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/engine.js | `bd74c443addf098d386b4747c7bb4149d3df1846c7124eefd9293548ae5843f1` |
| `live/live.js` | `773d4661f8096d4c` or `35e07ca56bcee6e8` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/live/live.js | `35e07ca56bcee6e8013f1736840fd5bc5837ff92e9605f54a7a18430486bb966` |
| `live/practice.js` | `ee5e41755ebb94be` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/live/practice.js | `5f888f85768928e313755d8f0ee95dca7845a375391ab09e2bd851aa1e6ea66c` |
| `load.js` | `9b9a8d8598c87c20` or `54b13d7b5b474f4c` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/load.js | `e90d3bed187acbd890ee567227030c1621e05ab38ccee65e00a4ce02df20da87` |
| `play.js` | `8d8618e908f4c983` or `95c5a0bd741e849f` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/play.js | `95c5a0bd741e849f8d3d3fcfcc68b9f52427f6444edb02bb435eb38b4e593281` |
| `server/desk.js` | `3d69148d45bc26a7` or `4ede07c4b2393617` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/server/desk.js | `cc536b9df28096130ee7658a55458be4d626cdc0050674a59663a5d98cc84af7` |
| `shared.js` | `17bb7e0225b72209` or `5b3d93b28246b814` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/shared.js | `5b3d93b28246b814b44048fd790d7c6b1a02befb0ce763ac04ce5e7a68579f94` |
| `tools/desk.mjs` | `d29023698460dabb` or `38917a9582261ccb` or `b60034b6478b018e` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/tools/desk.mjs | `f64ac7ae980e3219d62e4e7f4391d04c9cca25ce61c8af1be4b1e306aedb3669` |
| `upload.js` | `69273eed2af9a4dd` or `408fbb85a2f4bde8` | https://raw.githubusercontent.com/harmanjohll/genapp/36329b83a41803c5226b62f0ad865c042448e918/portal/upload.js | `12ac4fb5a9d094563e2c58b044694b3c38e849f5e5f7e3c44bb1097b400796ab` |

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
5. If a test of yours expects 254, 264 or 265 desk tests, it is now 271.

## D. Two questions about the sign in
Look at your code and answer. Change nothing.
1. How is the sign in kept in the browser: a cookie? If so, what are its `SameSite` and `Domain`? `Lax` or `Strict` with no `Domain` is right, because both apps are under `spaceship.gov.sg`.
2. Does anything in front of the app change or remove the header `Access-Control-Allow-Origin`?

## E. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs`: all 271 must pass, in memory and on the database.
2. The upgrade: load made up lists with the step 9 version, then use the new version on the same space. Everything must still be there.
3. The film: as a made up teacher, open `#/ahead`, choose a week, open `#/play/week` and touch nothing. Use a browser that does not ask for reduced motion. The first card must give way by itself within 10 seconds. Tap Pause and wait 15 seconds: nothing must change.
4. No bounce: at a phone width of 390, tap Pause, then Next through every card. `window.scrollY` must stay the same. On Home, tap This Week and then Today: the tiles below must not move.
5. My Class Lists: as a made up teacher with lessons, open `#/lists`, open a group, tick some students and tap the button. The group must say Checked. Tap Undo: it must go back.
6. As another made up teacher, open the address of that same group. There must be no button to save it.
7. School Data, as the made up General Office: load a small made up `.csv` with the headings `Name, Class, Teaching Group, Subject, Teacher` and a few students of one made up teacher's group. It must be recognised as "Teaching groups". Save it. As that teacher, `#/lists` must say "in the school's list", and still To check.
8. Practice: as the made up Principal, with a group that has no list, open a practice from `#/practice` on a school day. The line at the top must say "Teaching groups are filled at random". `#/lists` of a made up teacher in the practice must say "picked at random". Leave the practice: the test lists must be gone, and the table `group_members` must have no new row.
9. `/api/classes` with `COCHER_ORIGIN` empty: 404. With a made up address in a test only: 401 without a sign in, 403 from any other website, and 200 for a made up teacher, with only the classes of that teacher.
10. The browser's console: no error, and nothing blocked by the Content Security Policy.
11. Open the Preview without signing in: it must show the sign in page.

## F. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- C: what you did, 1 to 5. Say if `COCHER_ORIGIN` is filled in or empty. If the Principal gave you Co-Cher's address in this chat, now or before, it must be filled in.
- D: the two answers.
- E: the result of each line, 1 to 11.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
