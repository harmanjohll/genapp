# Next step for Admin One-Stop on Spaceship

**Step 7, 30 December 2026.** Begin your reply with: "I read step 7."

Step 6 is done and published, and the lists stayed. Thank you. If you have already done step 7, say so and stop.

## What this step is for
1. **Urgent: 995 and 999 must be words, never links.** One wrong tap must not call them.
2. **Undo**: a person can take back their own last change, within 10 minutes.
3. **Practice**: the school can try Daily Ops before the term starts, without touching a real record.

If something stops you, still do number 1: copy `live/emergency.js` and `app.css`, do C2, and tell me what is left.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Add this new file in `src/portal/`

| File | Link | SHA-256 |
| --- | --- | --- |
| `live/practice.js` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/practice.js | `1de276f2cf085f6c0e492a80f60f1f8b3a07a8e53fc1ecce5d808cd92b4c937a` |

## B. Replace these 11 files in `src/portal/`
Before you replace a file, check that your copy begins with the "before" value. If one does not, do not replace it. Stop, and show me the difference.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `01eaf6587f1f8989` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/app.css | `d2fe8c9c68d7104048f20431640a2f8ff9b1e9927e0ebdcaab222fc5fe9b0f85` |
| `app.js` | `b8339feb58565eb1` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/app.js | `60c11c842fb927330d658400bba8c1c77f81f6deb04fecae13a1e6d85e71a311` |
| `live/emergency.js` | `f7ef8a1e0ace9a91` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/emergency.js | `d62aac4a5f6bd65816b59e625c04194257c0af69a56209c301f8783431b8c98d` |
| `live/live.js` | `ab7bc286352e50fa` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/live.js | `84e955589b327952cc1acc6826eff81550e494b18c04f08f08f35eaf1e7384aa` |
| `live/movement.js` | `5452496596b66bb1` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/movement.js | `8beb339ac32744f384a7d15f463744cd611138c19277897b2e7596c350504579` |
| `live/relief.js` | `72781a353eb1d6b8` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/relief.js | `776c73066ef167567c99099e67d27fc5bd0ab0f0efaf9475836b29e2e635c1a5` |
| `live/rules.js` | `8a0187a1186f57ab` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/rules.js | `6675ea88e217de2879b7a9049dc4521b0d5a6e1a0e5d9503b6ef171b0a4aca33` |
| `live/words.js` | `210dbd041547dd7d` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/live/words.js | `0fa9982a17667deff29ef538c239a7d17bd67d6135c9a232b6a02c09feb45e2a` |
| `server/desk.js` | `fd93207280ee0462` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/server/desk.js | `b3610be09a38d5e49dc837fbe01c1496dd6600761c9d5e6adc775f458236b145` |
| `shared.js` | `c90ff28933198ec3` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/shared.js | `04c78fdfca86d6813ee446fb6e3f8da8d4e4f34aee4ffb0d2b6e2b8100d3b901` |
| `tools/desk.mjs` | `d85c4b114e23c1de` | https://raw.githubusercontent.com/harmanjohll/genapp/9f42d6cde6cf2202cd7db16e45fc127a00616bce/portal/tools/desk.mjs | `cde580d706992e64045137ffaa184f989b8237ccaa9c3c218f15a3193680b4ea` |

## C. Two additions in your own code
**C1.** In `src/server/desk.ts`, in the `makeDesk` call, add a third store beside `day`. It starts empty. Do not copy anything into it. Add `practice` to your types too.

```ts
practice: dynamoStore(`${env.DESK_SPACE}-practice`),
```

**C2.** In the head of your own `index.html`, add this line. It stops a phone from turning numbers into links by itself.

```html
<meta name="format-detection" content="telephone=no">
```

## D. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs` in memory: all 180 must pass.
2. `tools/desk.mjs` on the database, with a new, empty space each time it asks for a store: all 180 must pass.
3. Search the pages of the built app for `tel:`. There must be none.
4. With a made up Principal in a test space, open `#/emergency`. 995 and 999 are there as words, and tapping them does nothing.
5. In the same place, open `#/practice`, open a practice, record a student as late, tap Undo, then end the practice. The versions of the list space and the day space must be the same as before.
6. Open the Preview without signing in: it must show the sign in page.

## E. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- C: what you added, and in which files.
- D: the result of each line, 1 to 6.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
