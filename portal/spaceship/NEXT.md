# Next step for Admin One-Stop on Spaceship

**Step 3, 30 December 2026.** Begin your reply with: "I read step 3 of 30 December 2026."

Steps 1 and 2 are done. Thank you: both replies were complete. If you have already done step 3, say so and stop.

This step makes the app ready for a first test publish. There are no files to copy.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real, and hold students' names from now on. Tests run only in memory or in a new, empty test space.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. The app must work when it is published with no settings of ours
Spaceship's guide says that a published prototype has no direct access to its environment variables: https://spaceship.guides.gov.sg/frequently-asked-questions/faqs. So the published app must not depend on us to set any.

1. **Owner.** When `DESK_OWNERS` is empty, use the owner's address from a file that only the server reads. Take the address that `DESK_OWNERS` holds now. The file must not be sent to the browser, and the address must not reach a log.
2. **Test mode.** When `DESK_TEST` is empty, test mode is off. Keep it so.
3. **Address check.** When `DESK_ALLOWED_ORIGINS` is empty, accept requests only from the app's own address. The published app has another address than the Preview, so do not write the Preview's address in the code as the only one allowed.
4. **Everything else.** List every other setting that the published app needs, such as the secret that signs the sign in cookie, the key of the email service and the names of the database tables. For each, say whether Spaceship gives it by itself, or what happens without it. If a secret is missing, the app must refuse to sign anyone in. It must never use a default secret from the code.

## B. The published app must start empty
Check what the build sends when Publish is pressed. It must hold no copy of the Preview's database, and no staff list, student list, timetable or calendar from it. Search the build for the files of the test database and say what you found. If something is there, take it out of the build. Do not delete it from the Preview.

## C. Test
1. Run `tools/desk.mjs` in memory, and on a new, empty test space of the database. Expected: all 114 pass in both. Delete the test space afterwards.
2. Build the app as it would be published. Start it with `DESK_OWNERS`, `DESK_TEST` and `DESK_ALLOWED_ORIGINS` empty, on a new, empty test space. Use a made up owner's address in the server's file for this test, and put the right one back afterwards. Check each of these:
   - the made up owner may load the first list;
   - any other signed in address may not, and is sent no rows;
   - test mode is off, so nobody can act as another person.
3. Open the Preview without signing in. It must show the sign in page, not an error.

## D. Answer these. "I do not know" is a good answer
1. After the first publish, does a change made here reach the published app by itself, or only when Publish is pressed again?
2. When it is published again, does the published database keep its rows?
3. Can a published app be taken down again? How?

## E. Reply in this form
- The step you read.
- A1 to A4: what you changed, and the list of settings, by name.
- B: what the build holds.
- C: how many tests passed in memory and on the test space, and what the three checks gave.
- D1 to D3.
- Anything else you changed, or "nothing else".
- Last line: "Ready for a test publish", or what is still missing.
