# Next step for Admin One-Stop on Spaceship

**Step 12, 30 December 2026.** Begin your reply with: "I read step 12."

It builds on step 11. If step 11 is not done, stop and say so. If you have already done step 12, say so and stop.

## What this step is for
1. **The brief shows, it does not tell.** Three things to remember for today, up to five for the week. Each has a moving picture. The film runs by itself. At the end the pictures come back without their words, so that a person says them from memory.
2. **A tap only where it does something:** Done on a thing to do, and a question at the end.
3. **You show us your own code for the database,** so that we can use it again.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add these 3 files to `src/portal/`
| File | Link | SHA-256 |
| --- | --- | --- |
| `feed.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/feed.js | `0e97306a15b01ad521cc3aa44e5e06d2dce1119f734cf71439d46cdb7079629a` |
| `matters.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/matters.js | `7bb772ddb49e2ff10cb68e284ac220e0f98f073e67d83a5ea60bbe6d502dba7d` |
| `scenes.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/scenes.js | `5bd377547aee609cda8b71a5233abc66935468ca19e54eaf14210ad617e06764` |

## B. Replace these 9 files in `src/portal/`
Before you replace a file, check that the SHA-256 of your copy begins with the "before" value. If it does not, and it does not already have the "after" value, do not replace it: tell us which file.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `ahead.js` | `79cf36dc14ad4185` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/ahead.js | `38ae8ed0fdcbc0efd300f16c7fbb42d47d9abbb54dde599e13b897c3d736db0b` |
| `app.css` | `e398d3f2efd8503e` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/app.css | `3ede74e1a3a080f8ed109c1ed2789739e0b54ccd16a3d6b50026ce1fea6c9b61` |
| `app.js` | `929b048dd9f42a2f` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/app.js | `9f8f92f61f4494551ef227b9bfebb63d6231f11b692afcb30d5664f3c1605069` |
| `brief.js` | `3b0b0655c141175c` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/brief.js | `345bcf0e6e756eadd3b5116139972ab2db28b9fc9eaff1963d634fcdeb080247` |
| `play.js` | `95c5a0bd741e849f` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/play.js | `e9596acac0f5e3ce49d2c200eee7d8b0d46d0cddad20d7f72b4497010eb85a5e` |
| `roster.js` | `1dd5789ede73dbee` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/roster.js | `ef449b4bc926242aa8cfa2759472a60f1d795cde8875f43e4600d58ce4c8c360` |
| `server/cocher.js` | `7aef1f4dd08cbaeb` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/server/cocher.js | `0e04788c004dd4abe34354eae1ce7484eda8fbb1e67698877fd5541d43eb5096` |
| `server/desk.js` | `cc536b9df2809613` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/server/desk.js | `82d110344f7c639b07bd601a2563ecb6eda21ed85a44102e146bb4a498015b80` |
| `tools/desk.mjs` | `f64ac7ae980e3219` | https://raw.githubusercontent.com/harmanjohll/genapp/2d96c391d6ad195be4ae946ac219375d06e7b09b/portal/tools/desk.mjs | `4e31ced8ad6b286238b62bd7388a2e6c613085370ce0e542d40cc68f2e17afbc` |

## C. Your own code
Change nothing. If a test of yours expects 271 desk tests, it is now 282. The browser must be able to load the three new files, in the same way as `play.js`.

## D. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs`: all 282 must pass, in memory and on the database.
2. The upgrade: load made up lists with the step 11 version, then use the new version on the same space. Everything must still be there. No table changes in this step.
3. As a made up teacher, open `#/play/today` and touch nothing. Use a browser that does not ask for reduced motion. The film must run to its last card by itself.
4. The same page in a browser that asks for reduced motion: the pictures stand still, and there is a button Turn On Animation. Tap it: the film must run.
5. At a phone width of 390, tap Pause, then Next through every card. `window.scrollY` must stay the same.
6. The browser's console: no error, and nothing blocked by the Content Security Policy.
7. Open the Preview without signing in: it must show the sign in page.

## E. Show us three pieces of your own code
Show each one in full, in a code block of its own. Take out any key, password, address or name of a person first. Do not show any data.
1. The file that stores and reads the lists for the desk (the `store`: `version`, `load`, `save`, `hold`, `held`).
2. The file that makes the tables.
3. The route `/api/desk`, with how it finds the signed in email, and how it makes `desk`.

Then answer in one line each: What kind of database is it? Does Publish ever change or empty the published database? What is the largest request that the published app takes?

## F. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- D: the result of each line, 1 to 7.
- Anything else you changed, or "nothing else".
- "Ready to publish again", or what is still missing.
- E: the three pieces of code, and the three answers.
