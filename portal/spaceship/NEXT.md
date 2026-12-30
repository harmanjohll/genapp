# Next step for Admin One-Stop on Spaceship

**Step 8, 30 December 2026.** Begin your reply with: "I read step 8."

Step 7 is done. Thank you. If you have already done step 8, say so and stop.

## What this step is for
1. **Emergency**: a new admin role, four kinds of headcount, a lockdown counted by room, and students who may have left early.
2. **Table top exercise (TTX)**: the emergency teams talk through a case, one step at a time.
3. **Fast Forward**: the Weekly Brief of any week can be played now, with questions and the comic.
4. **AI for questions**: the app's own AI model may read a question that the app cannot read by itself. It gets the question only, with names taken out. It never gets any data.

If number 4 does not work, still do 1 to 3, leave C1 out, and say so. The app works fully without it.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Copy files exactly, byte for byte. Check each one against its SHA-256 below.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.
- Do not ask for the school's own emergency steps, and do not write any. The school types them into the app.

## A. Add these 11 new files in `src/portal/`
The files in `data/sample/` are for the tests only. They must not be served, as before.

| File | Link | SHA-256 |
| --- | --- | --- |
| `ahead.js` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/ahead.js | `79cf36dc14ad41859b3f8747b2dfa05e0ea180b40dd4e59fa40e16d80dc082b0` |
| `live/exercise.js` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/exercise.js | `d689a8144101195125d84fd72d61649187db0ca48e2ff6487c7e1637613b9101` |
| `live/scenarios.js` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/scenarios.js | `b41fd8aac1a9b8a3d034e19b6f1708f484d626a73580876dfb31b895bf21c4cd` |
| `live/ttx.js` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/ttx.js | `5e016cf6e92673d407972316396b5293be628f8e41481ad63a929b1917c9c3b4` |
| `data/sample/exercise_answers.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/exercise_answers.csv | `3599f1f341b8840f8a1a2a3b3c1aa0db4c6335ba058f892c9db26f557fd8d988` |
| `data/sample/exercise_fixes.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/exercise_fixes.csv | `7679067afd86ace4b91ee56d8e0aacca2c2b2e168d9cbbef987c6f5d81cb1fd2` |
| `data/sample/exercise_steps.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/exercise_steps.csv | `9aacd34c9b977815318f20566704c6daaf95f3953ad0199b9290a2cadcd9b27e` |
| `data/sample/exercises.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/exercises.csv | `c9bc819e3779040c4bde1eb674af6078d22b1725b14e935bef74d2c1bbacd1b8` |
| `data/sample/headcount_rooms.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/headcount_rooms.csv | `2033e699c3e4fe45e5d496ea6aff8dbc605e683aaa8f6709aff1c94070e92648` |
| `data/sample/scenario_steps.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/scenario_steps.csv | `b7be465f9e02b9337c9bbf562473c037b8a85774118e488547acc420107a4b39` |
| `data/sample/scenarios.csv` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/scenarios.csv | `6f40951a2e8c13b6c24518933fb6f3325029fe669ced24d404366677f665f69b` |

## B. Replace these 19 files in `src/portal/`
Before you replace a file, check that your copy begins with the "before" value. If one does not, do not replace it. Stop, and show me the difference.

| File | SHA-256 before, first 16 | Link | SHA-256 after |
| --- | --- | --- | --- |
| `app.css` | `d2fe8c9c68d71040` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/app.css | `c45f43348360e9f11ca1c39cc9bd908aeb47ce0f86d48901a7eab84b7c35813c` |
| `app.js` | `60c11c842fb92733` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/app.js | `3f2810d23875c3cd4da625d9ac4a462442bfd13974ac7e42c8469aaa54b4e0b5` |
| `config.js` | `001a5bca04fde693` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/config.js | `6d5268e0fde6cf19376c5df9860a68f37f41b33d184ca883dbdfa7b2e4749c53` |
| `data/sample/headcount_people.csv` | `354cda130813ed24` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/headcount_people.csv | `e3509e6e1747f64287beb793c13a6113c5f735d230a370b23a14b9978990ca96` |
| `data/sample/headcounts.csv` | `248a8c57e2253caa` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/sample/headcounts.csv | `7c2d155e1c02c3d3f37ea95293f699ff1cf78a1a4bbff15feee40fa17ca9e0c5` |
| `data/structure.json` | `d4ed4c30d09d96f0` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/data/structure.json | `c2fcba83d5e91e1355faaf99b1cc22b104def851a48124c041f83036faf19724` |
| `edit.js` | `a1cc1693bd5991bc` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/edit.js | `91641fc29f972f35840ea65a49569ba51eaf26ae2f9a6a4ec2d9c1c07414941d` |
| `engine.js` | `a7492943b4a38870` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/engine.js | `634d9fe87214e14a14459ca6b89114de17f897083f81c1278d18cca78f90bf4a` |
| `live/emergency.js` | `d62aac4a5f6bd658` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/emergency.js | `23ab898b8c64d2f5a89a122bee60d59cad76a729a7656d68f26d600a775c2f41` |
| `live/live.js` | `84e955589b327952` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/live.js | `c8eae793bbfa96a37af7da87fb87a0c2751fb7a7276619a6dee969df7dcd25da` |
| `live/movement.js` | `8beb339ac32744f3` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/movement.js | `73a1234d1fba660cd92279a4c26beaa419b59477cc608a336d346701a3be8d1d` |
| `live/rules.js` | `6675ea88e217de28` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/live/rules.js | `b4a1810ced6b4c356c901db1fe6d564634a4514f0ba051c98f60ddf31b7e1dce` |
| `load.js` | `45ca469266bf84d2` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/load.js | `9b9a8d8598c87c2005ff5297ca475f214af5b68bc985300e151e9284959a5510` |
| `people.js` | `f4d05cd013d9694c` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/people.js | `0648787679202d2065ca531065cad85e47e69879ecc509e439150343a2e46d24` |
| `play.js` | `b423b263470c773d` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/play.js | `8d8618e908f4c983e6e557c334d281e62c7fc58983b6c04c85be17a12c9a62c7` |
| `server/desk.js` | `b3610be09a38d5e4` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/server/desk.js | `31332ec957eb40ee4ec02611cefb036a0c14d82326f13d20fe0530edfaa65035` |
| `shared.js` | `04c78fdfca86d681` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/shared.js | `17bb7e0225b722096fbd432cfa1f6626254bddbea3dd2229e5d02af2a49fa85f` |
| `start.shared.js` | `23c9146f47a9109e` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/start.shared.js | `ded2a1637fea95e829fe665111608612ee7452227f126a3386d3394996c1e5ef` |
| `tools/desk.mjs` | `cde580d706992e64` | https://raw.githubusercontent.com/harmanjohll/genapp/3365b333077d0aac63b4f45e0bb482a35bb0d121/portal/tools/desk.mjs | `06ef8357dc7073046b272f067d29f319f75498fd32e05eaed4e35fd020965ed6` |

## C. Two changes in your own code
**C1. The AI.** In `src/server/desk.ts`, in the `makeDesk` call, add `ai`. Use your own client in `src/lib/llm/`. Add `ai` to your types too, as optional.

```ts
ai: {
  name: 'AI',
  ask: async (system: string, text: string): Promise<string> => {
    // One call to your LLM client: `system` as the system message, `text` as the user message.
    // Return the text of the reply, and nothing else.
  },
},
```

- Use the lightest model you have, such as Claude Haiku. At most 400 tokens in the reply. Stop after 15 seconds, and throw an error then.
- Do not write the question or the reply to a log or to the database.
- Use only a client that needs no key from us. If it needs one, leave `ai` out and say so.
- `system` and the rules come from `server/desk.js`. Do not change them.

**C2. New tables.** `data/structure.json` has seven new tables, and new columns in two. They are kept in the day space, like the headcounts. If your store has a list of table names anywhere, add them. If it takes any name, there is nothing to do. Nothing needs to be moved or filled.

## D. Test
Only in memory, or in new, empty test spaces. Delete them afterwards.
1. `tools/desk.mjs` in memory: all 219 must pass. If your own test expects 180, change that number to 219.
2. `tools/desk.mjs` on the database, with a new, empty space each time it asks for a store: all 219 must pass.
3. In a test space, load made up lists with the step 7 version and start a drill. Then use the new version on the same space. The lists and the drill must still be there, and Count Again must work.
4. With a made up Principal in a test space: open `#/ttx`, start "Smoke in a Science Laboratory", write an answer, show the answers, and end it.
5. In the same place: open `#/ahead`, choose a week, and play the brief to the comic.
6. If C1 is in: in that brief, on the card Ask a Question, type `Do I need to dress up for the camera?` and press Ask, then Ask AI. An answer from the app must come, or a line that says nothing was found. No error.
7. Search the pages of the built app for `tel:`. There must be none.
8. Open the Preview without signing in: it must show the sign in page.

## E. Reply in this form
- The step you read.
- A and B: files copied, and whether every SHA-256 matched.
- C1: which model, and what your documentation says about where it runs, whether questions are kept, and which class of data it may be used for. If you do not know, say "not known".
- C2: what you changed, or "nothing to do".
- D: the result of each line, 1 to 8.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
