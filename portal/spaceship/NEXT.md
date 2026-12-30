# Next step for Admin One-Stop on Spaceship

**Step 9, 30 December 2026.** Begin your reply with: "I read step 9."

Step 8 is done. Thank you. If you have already done step 9, say so and stop.

## What this step is for
1. **Events**: a teacher plans a learning journey, competition or camp. The reporting officer checks it, and a school leader approves it. This was only shown before, and could not be changed.
2. **The fault you found in step 8**: Count Again on a headcount that was started before an update. Thank you for finding it. It is mended in `server/desk.js`.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add these 3 new files in `src/portal/`

| File | Link | SHA-256 |
| --- | --- | --- |
| `live/events.js` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/live/events.js | `19ae72845b738cb027f6c7ab902080dbd01e0d11599e8da5fa714c4cb3c52420` |
| `live/hazards.js` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/live/hazards.js | `31d7d70788da2e1c71e13ee125c5eb5dcf146c56e9f0602bee819e02349cc6ec` |
| `live/plan.js` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/live/plan.js | `0ec4ba7a5bd5521e35387db6e848fa2782b9b41fff75d794fef355fc372eef3a` |

## B. Replace these 15 files in `src/portal/`
Before you replace a file, check that your copy begins with the "before" value. If one does not, do not replace it. Stop, and show me the difference. The files in `data/sample/` are for the tests only. They must not be served, as before.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `c45f43348360e9f1` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/app.css | `0449cd94fc57385f36393d683b03c6c917247766ae2b1716189efc23f1e9277e` |
| `app.js` | `3f2810d23875c3cd` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/app.js | `8445e06621cfa17d9c0b450510b503f33939b9e4d0b719113a7fbfd38931419e` |
| `brief.js` | `ece2fcde02e8ac73` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/brief.js | `3b0b0655c141175c4abfb46941839698f5f911d594cd8a1461071bc180dcc6a0` |
| `data/sample/activities.csv` | `720e5ab4ce0470eb` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/data/sample/activities.csv | `8ebe5e951db765e6f62a67babe5cf04b82dbf7e98d28efeca3b364838c3b236b` |
| `data/sample/activity_risks.csv` | `8db9c24a7508c5d0` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/data/sample/activity_risks.csv | `ae8a83f87e35781834f6177dfbe6ae0cecb3a02dae9512a704a0c286d99ad102` |
| `data/sample/activity_staff.csv` | `4999d28f825757e2` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/data/sample/activity_staff.csv | `fc0e561e870cd3f02ecfd1e5715af2b2460fe340aa9bf2b367accbfff950ff36` |
| `data/sample/activity_students.csv` | `040bcf9356377714` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/data/sample/activity_students.csv | `39a223da27a11a74f39fc0dabd9205dffcc7978e371b70d237f7aad9c335d073` |
| `data/sample/activity_tasks.csv` | `047858dea76ee23d` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/data/sample/activity_tasks.csv | `d86e9cf30f9f3fe1e4c70f632ceb61e0f7534bd8e9943ca1e654b54ce70902a2` |
| `data/structure.json` | `c2fcba83d5e91e13` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/data/structure.json | `b7aed62068c015cc077fa3c7106a7cae155d0a0238677415b1e8848a7d3fa2b7` |
| `engine.js` | `634d9fe87214e14a` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/engine.js | `58b03a05d12535fd3c8449efbb2b4c8d30fada97c21a15bbbca4074e6812b70e` |
| `live/live.js` | `c8eae793bbfa96a3` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/live/live.js | `773d4661f8096d4c47803d8861abef50810d3689499e9fe61214f9fa4fcbab2b` |
| `live/practice.js` | `1de276f2cf085f6c` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/live/practice.js | `ee5e41755ebb94bee0287f99d38e8358d9b747cf0c22bf15b966a21022a933a9` |
| `live/rules.js` | `b4a1810ced6b4c35` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/live/rules.js | `1ddd11e4adbaa84708201ed1bd5910aed089bc82cad1a0b56a028627b86397db` |
| `server/desk.js` | `31332ec957eb40ee` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/server/desk.js | `3d69148d45bc26a7fa4e49e561bade72768b29299e6bb414711829d4510b34c9` |
| `tools/desk.mjs` | `06ef8357dc707304` | https://raw.githubusercontent.com/harmanjohll/genapp/642419770332e708bc26e0026472eacd371ea5ad/portal/tools/desk.mjs | `d29023698460dabb93eec6b34375be3fd77b738dcb4c8c42dbdfdab4098a72e5` |

## C. Your own code
There is nothing new to write. Two things to know:
- The six tables whose names start with `activit` are now written to the day space, like the headcounts. If your store has a list of table names for each space, add them to the day space. If it takes any name, there is nothing to do. Nothing needs to be moved or filled.
- `activities` has eight new columns. They are in `data/structure.json`. Old rows do not have them, and that is fine.

If your own files list the files that may be served, add the three new ones.

## D. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs` in memory: all 254 must pass. If your own test expects 219, change that number to 254.
2. `tools/desk.mjs` on the database, with a new, empty space each time it asks for a store: all 254 must pass.
3. In a test space, load made up lists with the step 8 version and start a drill. Then use the new version on the same space. The lists and the drill must still be there, and Count Again must work.
4. In the same space, as a made up teacher: open `#/events`, tap Plan an Event, fill it in, and make it. Then tap Undo. The page must say that the event is not found, and it must be gone from the list.
5. Plan it again. Add one class in Student List. Add the usual hazards in Risk Assessment, judge each one, and tap Send for Approval.
6. As the made up Principal: the event must be on Home, in Your Brief, and in Events under Waiting for You. Open it and approve it. The page must say Approved.
7. As another made up teacher: open the same event. There must be no button to change or approve it.
8. Open the Preview without signing in: it must show the sign in page.

## E. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- C: what you changed, or "nothing to do".
- D: the result of each line, 1 to 8.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
