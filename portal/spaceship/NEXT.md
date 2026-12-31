# Next step for Admin One-Stop on Spaceship

**Step 13, 31 December 2026.** Begin your reply with: "I read step 13."

**Change nothing.** Do not write, move or delete a file. Do not publish. Only look and show.

## What this step is for
Step 12 is right, thank you. The store you showed imports a few small files that we have not seen. We want to use them again exactly as they work here.

## Rules
- Do not open or read the lists in the database.
- Take out any key, password, address or name of a person first. Write `<removed>` there. Write the names of settings, never their values.
- If a file does not exist under that name, show the one that does its work.

## Show these in full, each in a code block of its own
1. `src/server/desk-holds.ts`
2. `src/server/desk-request.ts`
3. `src/server/desk-owners.ts`. Only this file, **not** `desk-owners.txt`.
4. The test that runs `deskTests` against the database, and any helper file it imports. If it is long, show the part that makes and deletes the test space.

## Then answer in one to three lines each
1. Where are the settings that begin with `DESK_` named: which files, and which lines? Which of them have a default in the code, and which are set in Spaceship? Names only.
2. How are the files that the browser loads from `src/portal/` sent: from `public/`, or by a route? Which file does it?
3. Is there anything else in this app that the desk needs and that we did not name?

Last line: "I changed nothing."
