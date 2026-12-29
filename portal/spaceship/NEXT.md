# Next step for Admin One-Stop on Spaceship

**Step 1, 29 December 2026.** Begin your reply with: "I read step 1 of 29 December 2026."

If you have already done step 1, say so and stop.

## Rules for every step
- Do not publish.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Copy these files into `src/portal/`

New:

| File | Link | SHA-256 |
| --- | --- | --- |
| `people.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/people.js | `5295cfb8b60663dc9dd519b4106eddbd9fbaa0e4c84ada8b7f845ed6517b10b7` |
| `edit.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/edit.js | `42beb428c86fb4bd727e2e98791646a840510457c292e6b15349adc1143577e1` |

Replace:

| File | Link | SHA-256 |
| --- | --- | --- |
| `app.css` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/app.css | `ab2d519f4b2e54413d7d2952b071d5c848636cdfe6a89fb7de262b4dc446dc63` |
| `app.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/app.js | `6e675ddf4257386270ea81803d5c0b523ba33570f2dc62dd79056eefcab02d9f` |
| `combi.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/combi.js | `115e562bdd5f7ebb18458b6e8819e25ec5e9d0aa41a0f6f4bb43a2d4f2d4fc5c` |
| `data/structure.json` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/data/structure.json | `0531c19c404d0d168e4ae3226b52c2d24724cc900e271f71df2ac39aae0603b2` |
| `engine.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/engine.js | `e982d0d3315f9bd9800fa11714dc54d454d5140533664156aa1a7a9dde0f3981` |
| `load.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/load.js | `684de23e6dc434862a5017e10302ce54cea42962983c1a35221e093e074130d7` |
| `server/desk.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/server/desk.js | `97a93cd134dc2c51c6b017d70fe77ab3fbd964d03e302e6daeae64290dc0b1c0` |
| `shared.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/shared.js | `7f0e9c17b80c5fef71caad6be495fdbbce793db8ae4aa43b4c75dd7e0788605e` |
| `store.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/store.js | `b9546a6f9ec51fa35b45ccffde3f8c441fbff05175145a89a167d61c0483e5b1` |
| `tools/desk.mjs` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/tools/desk.mjs | `2ef152a80db95c7720003dc584e2b07164d1cfb9b2bcee0a6983d08d1a01a1f6` |
| `upload.js` | https://raw.githubusercontent.com/harmanjohll/genapp/2d936f12eae904a0d2dfa89ffa669b83ac433ade/portal/upload.js | `04e929d76b9f176d8cec824bcddd047ac640dfb437cb24cd5fdd8929065f2904` |

Before you replace a file, look whether your copy holds changes of your own. If it does, list them in your reply.

`server/desk.js` now answers one more kind of request, `person`. The route `/api/desk` passes it on as it is, so the route needs no change. If you keep types for the desk, add it there.

What they add: pages to add, change or remove one person; a page for admin roles; and the server's rules for both.

## B. Change these two things in your own code
1. **Sign in log.** It must never hold the email address, the message or the code, also when a send fails or the email service has no key. Log only that a code was sent, or why it failed.
2. **Outside services.** The page must not be able to reach Google. If the page's content security policy or any setting names `generativelanguage.googleapis.com`, take it out. `start.shared.js` gives the app no AI, so Ask Gemini must not show in Settings.

## C. Test
1. Run `tools/desk.mjs` in memory, and on a new, empty test space of the database. Expected: all 105 pass in both. Delete the test space afterwards.
2. Open the Preview without signing in. It must show the sign in page, not an error.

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
