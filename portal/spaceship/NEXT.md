# Next step for Admin One-Stop on Spaceship

**Step 10, 30 December 2026.** Begin your reply with: "I read step 10."

Step 9 is done. Thank you. If you have already done step 10, say so and stop.

## What this step is for
1. **The brief plays as a film.** One card flows into the next, by itself. It can be paused, and it waits at a question. No tap moves the screen any more.
2. **My Class Lists.** The timetable says who teaches a group, but not which students sit in it. Now the teacher checks each list once, and every page uses it.
3. **One address for Co-Cher**, our school's other app on Spaceship: `GET /api/classes`. It gives a teacher their own class lists, and nothing else. It stays off until its setting is filled in.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add these 4 files to `src/portal/`
| File | Link | SHA-256 |
| --- | --- | --- |
| `data/sample/group_checks.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/data/sample/group_checks.csv | `f42914f54e19dbadc286cca1be33e7d2d35ff2528746844a98240ec108daebba` |
| `mylists.js` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/mylists.js | `b8816e63322a0ad899f0608ee8d4acc4240e144b5ca31b1951ac5f6ff7033f45` |
| `roster.js` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/roster.js | `ae7cbdabe10b01907e47f32d170c6c41fcdac392f226d2af410829875ed456c3` |
| `server/cocher.js` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/server/cocher.js | `7aef1f4dd08cbaeb06d3ffe4a5804ad5a33b7329ee25a4e698ac898187d2c7db` |

## B. Replace these 10 files in `src/portal/`
Before you replace a file, check that your copy begins with the "before" value. If one does not, do not replace it. Stop, and show me the difference.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `0449cd94fc57385f` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/app.css | `0094495bf7b44b39c5d7f853107336107267a0421a8fee04ea330061f0578682` |
| `app.js` | `8445e06621cfa17d` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/app.js | `46ade628eb13c5b70f19e7e9e208ff0ab4f2c0509017d00941c071054a6265ca` |
| `config.js` | `6d5268e0fde6cf19` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/config.js | `6df40e03f6c1bff0c076b174be0a7d3a161ee3458f86ab8a8bb5c5789d31ab11` |
| `data/structure.json` | `b7aed62068c015cc` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/data/structure.json | `2f430bdce7c641f74603cc28dea1cf81e5f07dd679bb0b46598823c7c443f31b` |
| `engine.js` | `58b03a05d12535fd` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/engine.js | `e573679f21a2794867615651f8dfef759ba678e4cd1b41f5536d38034c97b91a` |
| `live/live.js` | `773d4661f8096d4c` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/live/live.js | `35e07ca56bcee6e8013f1736840fd5bc5837ff92e9605f54a7a18430486bb966` |
| `play.js` | `8d8618e908f4c983` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/play.js | `95c5a0bd741e849f8d3d3fcfcc68b9f52427f6444edb02bb435eb38b4e593281` |
| `server/desk.js` | `3d69148d45bc26a7` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/server/desk.js | `4ede07c4b23936171bc43227e696f4848274b5c0a8658b9900f50f1819237a9e` |
| `shared.js` | `17bb7e0225b72209` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/shared.js | `5b3d93b28246b814b44048fd790d7c6b1a02befb0ce763ac04ce5e7a68579f94` |
| `tools/desk.mjs` | `d29023698460dabb` | https://raw.githubusercontent.com/harmanjohll/genapp/7e0a4e4e9f298fddb086ee89155f5550df49b447/portal/tools/desk.mjs | `38917a9582261ccb703f76013fd1f49a40678bb2d504d21da2a0024ed23d2969` |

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
5. If a test of yours expects 254 desk tests, it is now 264.

## D. Two questions about the sign in
Look at your code and answer. Change nothing.
1. How is the sign in kept in the browser: a cookie? If so, what are its `SameSite` and `Domain`? `Lax` or `Strict` with no `Domain` is right, because both apps are under `spaceship.gov.sg`.
2. Does anything in front of the app change or remove the header `Access-Control-Allow-Origin`?

## E. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs`: all 264 must pass, in memory and on the database.
2. The upgrade: load made up lists with the step 9 version, then use the new version on the same space. Everything must still be there.
3. The film: as a made up teacher, open `#/ahead`, choose a week, open `#/play/week` and touch nothing. Use a browser that does not ask for reduced motion. The first card must give way by itself within 10 seconds. Tap Pause and wait 15 seconds: nothing must change.
4. No bounce: at a phone width of 390, tap Pause, then Next through every card. `window.scrollY` must stay the same. On Home, tap This Week and then Today: the tiles below must not move.
5. My Class Lists: as a made up teacher with lessons, open `#/lists`, open a group, tick some students and tap the button. The group must say Checked. Tap Undo: it must go back.
6. As another made up teacher, open the address of that same group. There must be no button to save it.
7. `/api/classes` with `COCHER_ORIGIN` empty: 404. With a made up address in a test only: 401 without a sign in, 403 from any other website, and 200 for a made up teacher, with only the classes of that teacher.
8. The browser's console: no error, and nothing blocked by the Content Security Policy.
9. Open the Preview without signing in: it must show the sign in page.

## F. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- C: what you did, 1 to 5. Say if `COCHER_ORIGIN` is filled in or empty.
- D: the two answers.
- E: the result of each line, 1 to 9.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
