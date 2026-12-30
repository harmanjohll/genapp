# Next step for Admin One-Stop on Spaceship

**Step 10, 30 December 2026.** Begin your reply with: "I read step 10."

Step 9 is done. Thank you. If you have already done step 10, say so and stop.

## What this step is for
A small step, for the brief only. The server and the lists do not change.
1. **The brief plays as a film.** One card flows into the next, by itself. It can be paused, and it waits at a question.
2. **No tap moves the screen.** Before, every tap drew the whole page again.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Replace these 3 files in `src/portal/`
Before you replace a file, check that your copy begins with the "before" value. If one does not, do not replace it. Stop, and show me the difference.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `0449cd94fc57385f` | https://raw.githubusercontent.com/harmanjohll/genapp/ef0d8af1c299c8690ff900d1a7e85f9fbf229a96/portal/app.css | `8e87e72ec9a25e79b4c3ef09438168e814a08697d14f260b76e01b361d182fb5` |
| `app.js` | `8445e06621cfa17d` | https://raw.githubusercontent.com/harmanjohll/genapp/ef0d8af1c299c8690ff900d1a7e85f9fbf229a96/portal/app.js | `14386ca14a0f78bb948a1dbe8fdc0fef6e5e87a9ec4c24cc945db8e7c551d90c` |
| `play.js` | `8d8618e908f4c983` | https://raw.githubusercontent.com/harmanjohll/genapp/ef0d8af1c299c8690ff900d1a7e85f9fbf229a96/portal/play.js | `95c5a0bd741e849f8d3d3fcfcc68b9f52427f6444edb02bb435eb38b4e593281` |

## B. Your own code
There is nothing to do.

## C. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs` in memory: all 254 must still pass.
2. As a made up teacher, with made up lists: open `#/ahead`, choose a week, and touch nothing. Use a browser that does not ask for reduced motion, because the film then waits for taps. The first card must give way to the week by itself within 10 seconds, and the days must then change by themselves.
3. Tap Pause and wait 15 seconds: nothing must change. Tap Play: it must go on.
4. Tap Pause, then go through every card with Next, and Done on one of them. At a phone width of 390, `window.scrollY` and the place of the first button at the bottom of the card must be the same on every card but the last.
5. On Home, tap This Week and then Today in Your Brief. The tiles below must not move.
6. Look at the browser's console while the film plays: no error, and nothing blocked by the Content Security Policy.
7. Open the Preview without signing in: it must show the sign in page.

## D. Reply in this form
- The step you read.
- A: files copied, and whether every SHA-256 matched.
- C: the result of each line, 1 to 7.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
