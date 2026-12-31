# The Co-Cher step, version 8
For the chat that builds Co-Cher on Spaceship. Written on 31 December 2026.

Begin your reply with: "I read the Co-Cher step, version 8."

Version 7 is published. Thank you. This is a small update, for two reasons:
1. **A fault of ours.** In a week without a staff brief, Co-Cher left out relief and the changes of the day. `src/portal/feed.js` puts that right.
2. **For testing.** The Principal does not teach, so has no classes. The Principal can now see the app as another member of staff finds it. Only an address in `desk-owners.txt` may do this, and `src/portal/server/desk.js` decides. Nothing can be saved that way, except in a practice, and each start is written in the record.

## Rules
- Do not publish. The Principal does that.
- Change only what is named here. Delete no file and no data. Load no list.
- Never put a real name, an address, a key or the value of a setting in your reply or in a log.

## A. Update the files
One script does it all, or writes nothing. Get `https://raw.githubusercontent.com/harmanjohll/genapp/1fd46629ae7ae06bb901c56f7401b9fcbbae8392/portal/tools/update.mjs`, SHA-256 `b02bc3d10a2bcc03e15bb5919484fd16812ed2b7b0649348fc068931b63ac725`. Keep it outside the app. Run it from the folder of the app:

```
node update.mjs https://raw.githubusercontent.com/harmanjohll/genapp/1fd46629ae7ae06bb901c56f7401b9fcbbae8392/portal https://raw.githubusercontent.com/harmanjohll/genapp/c373389b9624ee56dd76f0d0e79564a880decd34/portal .
```

It only looks. It should say: 12 files to write, 2 new changes in Co-Cher's own files, CACHE and VERSION each go up by one, and "Everything fits". Then run the same line with `--write` at the end, and once more after that. The last run should say "Everything is there already".

If it says NOT RIGHT, stop. Change nothing by hand. Send the lines that it shows.

## B. Test
Use the made up lists in the local space only, as in version 6. Leave the real space empty.
1. The desk tests: 294, all pass. Type check, lint, build and the bundle check are clean.
2. Signed in as the owner: Admin, open a teacher's page, tap "See the App as". A yellow line says so on every page of Admin and on Now. Now shows that teacher's lessons. My Classes offers that teacher's classes, each named TEST.
3. While you see the app as that teacher, try to record a late student. It is refused, and the message says why.
4. "Be Yourself Again" on Now brings the owner's own page back. Admin follows without a reload.
5. Signed in as a teacher: that button is not there. A request to `/api/desk` with `{"do":"read","tables":["staff"],"see":"<the code of any other person>"}` gives 410 and no rows.
6. Take the staff brief out of the made up lists, or choose a week without one. A teacher with relief that day still sees it on Now.
7. A teacher of another school sees no difference.
8. Put the local lists back as they were. `DESK_SPACE`, `DESK_OWNERS` and `DESK_TEST` have only their defaults for the published app.

## C. Save
When all of this is right, save it as one version and send it to the main copy, as you do before the Principal publishes.

## D. Reply in this form
- The line at the top.
- A: what the three runs said.
- B: the result of each line, 1 to 8.
- C: the name of the saved version.
- One answer: does Publish start only when the Principal presses it, or also when you send a version to the main copy?
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish", or what is still missing.
