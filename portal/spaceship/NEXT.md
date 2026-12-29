# Next step for Admin One-Stop on Spaceship

**Step 1, 29 December 2026.** Begin your reply with: "I read step 1 of 29 December 2026."

If you have already done step 1, check the SHA-256 of each file in part A against your copy. Copy again only those that differ, run the tests in part C, reply in the form of part E, and stop. If none differ, say so and stop.

## Rules for every step
- Do not publish.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Copy these files into `src/portal/`

New:

| File | Link | SHA-256 |
| --- | --- | --- |
| `calendar.js` | https://raw.githubusercontent.com/harmanjohll/genapp/16fe9dacfe9a1afa8555ad7b5232ad38f00889f0/portal/calendar.js | `944c3beb59a37427e980e4de60ab7f5dfd5d67ec4bafa36ae5a132e3350d262a` |
| `edit.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/edit.js | `15840942903e52fcea2c54ef7b54f8c38b4f56d772b3653bafdad185cd2af57c` |
| `people.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/people.js | `5295cfb8b60663dc9dd519b4106eddbd9fbaa0e4c84ada8b7f845ed6517b10b7` |
| `play.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/play.js | `b423b263470c773d62e31a63d9375487dd9da99a5cd0485bb0d6c7d41f9b7192` |

Replace:

| File | Link | SHA-256 |
| --- | --- | --- |
| `app.css` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/app.css | `de71fb2f4f25e1ea5691da8746b5486316d14cf36bd24948bd61f268b17cddf5` |
| `app.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/app.js | `cb855836be0535631608702420c3b845386a11db7d190a5ce44395f8fe7df5c9` |
| `ask.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/ask.js | `9611413c01b1a0f4aacfb02d6dd0e9b48b09f02a7f8842a44a27d104290572b2` |
| `brief.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/brief.js | `ece2fcde02e8ac73200f55988c2121a2a8604dc1daf369ef479e64f834dd4a97` |
| `combi.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/combi.js | `115e562bdd5f7ebb18458b6e8819e25ec5e9d0aa41a0f6f4bb43a2d4f2d4fc5c` |
| `data/sample/brief_items.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/data/sample/brief_items.csv | `ec333b7431724aca1738b4cefd3b4cab8ad3034bb7ddf27c04fa885742f7cc77` |
| `data/sample/events.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/16fe9dacfe9a1afa8555ad7b5232ad38f00889f0/portal/data/sample/events.csv | `9fc497a985a40b031748fedc7b9ac9603a74d9867cd47da442fb2d00bb8577c3` |
| `data/structure.json` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/data/structure.json | `935e0029b3e6fa809a2e44482e55876dfdda2a44fe928c8b93243e12ad2cbffb` |
| `engine.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/engine.js | `bdbb175c6f972bb912d58c0d2db95bef79a50d4e61f197d02a2e80f78b4cc984` |
| `exam/exam.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/exam/exam.js | `67f3032f0e3abe7c3f54241a540bb5d01368b9e5ccf1d8aaccf3f8b3b86f813a` |
| `exam/kb.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/exam/kb.js | `ff5c4a324ba824f3cdfd7d39c86f0f5e12d3b01996a78e3d792ef12f9d5f9096` |
| `load.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/load.js | `1097d39bd11097ca991eb315f370768f2d8043f9194721396b4c1bf8b450dc03` |
| `server/desk.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/server/desk.js | `91645e35dad5a5033b7a708f1583b3fe63918b7ea46d858b27efe0b9b9795a7d` |
| `shared.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/shared.js | `dceb99b29add4a4f9c045f04be8911da7791dd002d2f945384f15889c3178448` |
| `sheet.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/sheet.js | `d9bcf188a3cd6c91a35dd53f6b43aa07521d0e504479870052ff7373d39c8bcd` |
| `store.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/store.js | `b9546a6f9ec51fa35b45ccffde3f8c441fbff05175145a89a167d61c0483e5b1` |
| `tools/desk.mjs` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/tools/desk.mjs | `0befc004a4574516217e75073c9fa786dc9ec48890cd61c91214e5c71f2e231a` |
| `upload.js` | https://raw.githubusercontent.com/harmanjohll/genapp/ace699aa1c9326e15dbc10eb4c9e4f99412a8d7c/portal/upload.js | `63d2e85d8dc826aa0a1c24d24c1aafbc3de67beb7bc4f15b9fa64a10ce306d5d` |

Before you replace a file, look whether your copy holds changes of your own. If it does, list them in your reply.

`server/desk.js` now answers two more kinds of request, `person` and `start`. The route `/api/desk` passes them on as they are, so the route needs no change. If you keep types for the desk, add them there.

Two tables have new columns: `events` (`note`, `staff_note`, `follows`, `source`) and `brief_items` (`of_day`, `pose`). If your database keeps each row as JSON, there is nothing to do. If it has a column for each, add them as empty text. Do not touch the rows that are there.

`data/sample/events.csv` gives a new app its school dates. As before, the server leaves out every row whose title has "(made up)" in it, the way `seedOf` in `tools/desk.mjs` does. Check that yours does.

What they add: pages to add, change or remove one person or one date; a page for admin roles; the full school calendar for staff; a staff brief that can be played card by card; and the server's rules for all of these. Dates for staff never go to parents: the server refuses to mark a date as seen by parents unless it came with the app.

## B. Change these two things in your own code
1. **Sign in log.** It must never hold the email address, the message or the code, also when a send fails or the email service has no key. Log only that a code was sent, or why it failed.
2. **Outside services.** The page must not be able to reach Google. If the page's content security policy or any setting names `generativelanguage.googleapis.com`, take it out. `start.shared.js` gives the app no AI, so Ask Gemini must not show in Settings.

## C. Test
1. Run `tools/desk.mjs` in memory, and on a new, empty test space of the database. Expected: all 114 pass in both. Delete the test space afterwards.
2. Open the Preview without signing in. It must show the sign in page, not an error.
3. `play.js` and `calendar.js` must open at the same place as `app.js`, because the page loads them.

## D. Answer these. "I do not know" is a good answer
1. The two server settings `DESK_OWNERS` and `DESK_TEST`: how do they reach the published app? There, `DESK_TEST` must be off and the owner must be the same person as now. Do not write the address in your reply.
2. When the app is first published, does its database start empty? How do you know?

## E. Reply in this form
- The step you read.
- Files copied, and whether every SHA-256 matched.
- Tests: how many passed in memory, and how many on the test space.
- B1 and B2: what you changed.
- D1 and D2.
- Anything else you changed, or "nothing else".
