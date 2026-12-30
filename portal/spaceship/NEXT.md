# Next step for Admin One-Stop on Spaceship

**Step 6, version 2, 30 December 2026.** Begin your reply with: "I read step 6, version 2."

Thank you for stopping and asking. Your answers to the four questions are enough. **They are not asked again.**

**`config.js`: you were right to take the `ai:` line out.** That line is now gone from our file too, so the new `config.js` is safe to copy exactly. Your present copy is the right "before".

**What changed since version 1:** only `config.js` and `live/movement.js`. The links are new; the other SHA-256 values are the same as those you checked.

Steps 1 to 4 are done, and the published app works. If you have already done step 6, version 2, say so and stop.

## What this step is for
It adds three pages to the app that already works, under **Daily Ops**:
- **Relief**: who is away, and who takes each lesson.
- **Late and Early**: students who come late or leave early.
- **Emergency**: a headcount by class.

It adds files, replaces some, and gives the desk a second store. Sign in, your routes, your database code and the loaded lists stay as they are.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add these 13 new files in `src/portal/`

| File | Link | SHA-256 |
| --- | --- | --- |
| `data/sample/headcount_classes.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/headcount_classes.csv | `54a765d07e5082e71044a35fd4715c734f3a041c785bf3494dbf51d5b043cc14` |
| `data/sample/headcount_people.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/headcount_people.csv | `354cda130813ed2426818f8308d08dea862c038822e31c909dba96bed4f8a715` |
| `data/sample/headcounts.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/headcounts.csv | `248a8c57e2253caaa78715b07b790d397312be60b66a73fd155a89874719a3b7` |
| `data/sample/relief.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/relief.csv | `a4d13793f732021ef9c5c1575849d24f3939364b8a385c9c4fae294ff5fc2164` |
| `data/sample/staff_absences.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/staff_absences.csv | `74e6f11eeb9eb2bd4f012010165665dccdb4ad9e3add1d5bf8eea162052ef585` |
| `data/sample/student_absences.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/student_absences.csv | `1447b91df272e4405e10e8317b5e0b7e625446d89ae9cb1832bfd5bdac74b4a8` |
| `live/emergency.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/live/emergency.js | `f7ef8a1e0ace9a916239db3c3ef30ff77272801a7caff8c52875a7a1ce441f8d` |
| `live/live.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/live/live.js | `ab7bc286352e50fac0f639663b79c31ccb9ccb24eef92bd41c714f398c4dcaf3` |
| `live/movement.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/live/movement.js | `5452496596b66bb10b8f3100abeb1579edf3b70cc5174c592dd610ce92582ff9` |
| `live/relief.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/live/relief.js | `72781a353eb1d6b84646952cdddba377bac1536dc5199024c65da2e00bffead2` |
| `live/rules.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/live/rules.js | `8a0187a1186f57ab4113ee0483a5a505ba15f483b20c9df2921d044bc612ffc1` |
| `live/words.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/live/words.js | `210dbd041547dd7dd39b2101d33e59e9712db3583f17a148a13480f71e830b1b` |
| `server/reach.js` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/server/reach.js | `40f30e3c4f87a7037fa500706fa951fbb61ffa5e9fc3711c114824bf57c1da2a` |

`live/` is a new folder. The pages load it, so `/portal/live/live.js` must be served like the other pages' files. `server/reach.js` and `data/sample/` must not be served.

## B. Replace these 12 files in `src/portal/`
Before you replace a file, check that your copy begins with the "before" value. If one does not, you or an earlier step changed it: **do not replace it. Stop, and show me the difference.**

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `65d12a37ff1bc418` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/app.css | `01eaf6587f1f8989654378d74aad225a85a663aeb5e61268013519e969e21a93` |
| `app.js` | `cb855836be053563` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/app.js | `b8339feb58565eb1a3ae4909c08152aeb31fccf1ae8c778406548583b008085a` |
| `config.js` | `271f81ad65be95f5` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/config.js | `001a5bca04fde69324a74f1a7f8481c43c73c449e36518b6d8d94b0be98e936f` |
| `data/sample/movements.csv` | `145959cd9c744a69` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/sample/movements.csv | `79f071353c47d26ebc57f54151df92ddd320c30d39d8c351c2791385e867d10f` |
| `data/structure.json` | `935e0029b3e6fa80` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/data/structure.json | `d4ed4c30d09d96f000d9f984490d3aa55991e5d58b15032a621a35a04f6959af` |
| `edit.js` | `15840942903e52fc` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/edit.js | `a1cc1693bd5991bc9dcccd94875fc006070068435f17f846f0706c8c1d2e18dc` |
| `engine.js` | `bdbb175c6f972bb9` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/engine.js | `a7492943b4a38870fc4b23b2afd7b10e4115e393d72a5c779efcdaa1b797ff34` |
| `load.js` | `1097d39bd11097ca` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/load.js | `45ca469266bf84d214eb2a51e7c038a82124494de169cca9265d298120b48535` |
| `people.js` | `5295cfb8b60663dc` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/people.js | `f4d05cd013d9694cad92e71cec3f59315327ebd5dd232b587e0c75e0b5039590` |
| `server/desk.js` | `91645e35dad5a503` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/server/desk.js | `fd93207280ee046288f7bf6615a1a387649a358d942415a475184ab630d81ae6` |
| `shared.js` | `dceb99b29add4a4f` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/shared.js | `c90ff28933198ec315e8e589a7a68a92466a46dd1b7f96e7bfd559ef3946da92` |
| `tools/desk.mjs` | `0befc004a4574516` | https://raw.githubusercontent.com/harmanjohll/genapp/175f653de79c32e11f943e95b3085e18bc9b6fce/portal/tools/desk.mjs | `d85c4b114e23c1de8a96ca006c1bda32da535a66727c631fcb70572b85ceca3b` |

Keep your own `index.html`.

## C. Two additions in your own code
Where your code calls `makeDesk` (I believe `src/server/desk.ts`), add two things. Everything else in that call stays.

1. `day`: a second store of the same kind, in its own space. For example, if people use `dynamoStore('live')`, add `day: dynamoStore('live-day')`. It keeps what happens during the day apart from the loaded lists, so a busy morning never rewrites them. It starts empty. Do not move or copy anything into it.
2. `reach`: from `src/portal/server/reach.js`. This switches on **Connection Check** in Settings, for a Master Admin only. It sends one empty GET request to each of two fixed Microsoft addresses, and shows if an answer came.

If you keep your own type file for `makeDesk`, add `day` and `reach` there. `reach` is a function without arguments that returns a promise.

The page now asks the desk for its `state` once a minute, and every 15 seconds while a headcount is on. If a limit on requests stands in the way, say so.

## D. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs` in memory: all 159 must pass.
2. `tools/desk.mjs` on the database: give it your store, with a new, empty space each time it asks for one. All 159 must pass.
3. **The loaded lists are not touched.** In a test space, save a few made up lists and note the version. With `day` in another test space, mark a made up teacher as away and start a drill. The version of the first space must be the same as before.
4. With a made up owner in a test space, open `#/relief`, `#/movement` and `#/emergency`. Each must open, with no error in the browser's console.
5. In the same place, Settings shows Connection Check to the Principal, and not to a teacher. Press it once and note the two lines.
6. Open the Preview without signing in: it must show the sign in page.

## E. Not yet
Do not build anything with `LLMClient`, and do not send a test email. An AI for search and a Teams message that sends itself are later steps.

## F. Reply in this form
- The step you read.
- A: files added, and whether every SHA-256 matched.
- B: files replaced, whether every "before" and "after" matched, and any you did not replace.
- C: the two lines you added, and in which file.
- D: the result of each line, 1 to 6.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
