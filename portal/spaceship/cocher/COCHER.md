# The Co-Cher step, version 9
For the chat that builds Co-Cher on Spaceship. Written on 31 December 2026.

Begin your reply with: "I read the Co-Cher step, version 9."

Version 8 is live. Thank you. This is a small update to how Admin looks. Nothing on the server changes.
1. **Colours.** Admin was still in navy and bright yellow. It now takes Co-Cher's own colours, lines and letters, in every look, day and night.
2. **A name.** The first page of Admin was called Home, which could mean Co-Cher's own first page. It is now called Overview.
3. **A small fault of ours.** After "See the App as" ended by itself, Now was sometimes not drawn again. It is now.

## Rules
- Do not publish, and do not send this version to the main copy. The Principal says when.
- Change only what is named here. Delete no file and no data. Load no list.
- Never put a real name, an address, a key or the value of a setting in your reply or in a log.

## A. Update the files
One script does it all, or writes nothing. Get `https://raw.githubusercontent.com/harmanjohll/genapp/0adcc29ebf591a2ba2c10b1365997f409dbca4b3/portal/tools/update.mjs`, SHA-256 `79e21d227bcf59f3ec4464b23b71cadfd2c8707b10fa0839258aa61d83ca91f9`. Keep it outside the app. Run it from the folder of the app:

```
node update.mjs https://raw.githubusercontent.com/harmanjohll/genapp/0adcc29ebf591a2ba2c10b1365997f409dbca4b3/portal https://raw.githubusercontent.com/harmanjohll/genapp/1fd46629ae7ae06bb901c56f7401b9fcbbae8392/portal .
```

It only looks. It should say: 6 files to write, no new changes in Co-Cher's own files, CACHE and VERSION each go up by one, and "Everything fits". It may add a note that `desk-store.test.ts` is your own test: that is right. Then run the same line with `--write` at the end, and once more after that. The last run should say "Everything is there already".

If it says NOT RIGHT, stop. Change nothing by hand. Send the lines that it shows.

## B. Test
Use the made up lists in the local space only, as before. Leave the real space empty.
1. The desk tests: 294, all pass. Type check, lint, build and the bundle check are clean.
2. Admin, on a laptop: no navy and no bright yellow on Overview, Daily, People, Calendar, Exams, Forms and Settings. The first page is called Overview. Nothing in its bar says Home.
3. The same pages with Night on (in Look and Feel): every word can be read.
4. Admin on a phone screen: tap Forms. Its name stays in sight in the bar.
5. Now, Week and My Classes look and work as before.
6. Put the local lists back as they were.

## C. Save
Save it as one version. Stop there. Do not send it to the main copy.

## D. Reply in this form
- The line at the top.
- A: what the three runs said.
- B: the result of each line, 1 to 6.
- C: the name of the saved version.
- Anything else you changed, or "nothing else".
- Last line: "Saved, not sent", or what is still missing.
