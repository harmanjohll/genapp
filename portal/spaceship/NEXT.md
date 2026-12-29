# Next step for Admin One-Stop on Spaceship

**Step 2, 30 December 2026.** Begin your reply with: "I read step 2 of 30 December 2026."

Step 1 is done. Thank you: the reply was complete. If you have already done step 2, say so and stop.

## Rules for every step
- Do not publish.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Replace these files in `src/portal/`

| File | Link | SHA-256 |
| --- | --- | --- |
| `app.css` | https://raw.githubusercontent.com/harmanjohll/genapp/f4dbb7d2288d3ba6db40b8abeb8d98a4ad23f754/portal/app.css | `65d12a37ff1bc418874d636eea1059ffc8afbbfcb71fab243f9b3b27a26c2b96` |
| `calendar.js` | https://raw.githubusercontent.com/harmanjohll/genapp/f4dbb7d2288d3ba6db40b8abeb8d98a4ad23f754/portal/calendar.js | `944c3beb59a37427e980e4de60ab7f5dfd5d67ec4bafa36ae5a132e3350d262a` |
| `data/sample/events.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/f4dbb7d2288d3ba6db40b8abeb8d98a4ad23f754/portal/data/sample/events.csv | `9fc497a985a40b031748fedc7b9ac9603a74d9867cd47da442fb2d00bb8577c3` |
| `upload.js` | https://raw.githubusercontent.com/harmanjohll/genapp/f4dbb7d2288d3ba6db40b8abeb8d98a4ad23f754/portal/upload.js | `69273eed2af9a4ddfbdb29e7f6ac98c01adc336e7fe6ac1ca3aca767ccb064c1` |

Keep your own `index.html`, as you did in step 1.

What they change: Unity Camp is on 2 and 3 April; staff see the time of a date when parents are not told it; and in School Data, under Loaded Now, long words no longer run over one another.

`data/sample/events.csv` is what the server gives as the dates parents see, through the `start` request. After you copy it, check that `start` gives "Unity Camp and Parade" with the start date 2027-04-02. Do this in a test space, not on the real lists.

## B. Check one thing in your own code
Since step 1 the sign in code is no longer written to the log. If an email cannot be sent, the sign in page must say so in plain words, such as "We could not send the code. Please try again later." It must not say that a code was sent. If it already does this, change nothing.

## C. Test
1. Run `tools/desk.mjs` in memory, and on a new, empty test space of the database. Expected: all 114 pass in both. Delete the test space afterwards.
2. Open the Preview without signing in. It must show the sign in page, not an error.

## D. Reply in this form
- The step you read.
- Files copied, and whether every SHA-256 matched.
- The start date that `start` gives for Unity Camp and Parade.
- Tests: how many passed in memory, and how many on the test space.
- B: what the page says when an email cannot be sent, and whether you changed it.
- Anything else you changed, or "nothing else".
