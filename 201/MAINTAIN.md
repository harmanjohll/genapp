# How a change goes live

The course is a set of plain files on GitHub, and GitHub Pages serves whatever is on `main` at `https://harmanjohll.github.io/genapp/201/`. There is no build step and no server, so a change is live once it reaches `main`. There are two ways to get it there, and each suits a different kind of change.

## A small edit, from a phone

This is for words: a typo, a sentence in our voice, or approving a page by deleting its `Status: PROVISIONAL` line.

1. Open the file on GitHub. The course text lives in `201/content/`, and `content/README.md` says which file holds what.
2. Tap the pencil, change the text, and tap Commit changes, straight to `main`.
3. Wait a minute or two, then open the app. The page shows the new text.

What it skips: the checks. GitHub Actions is off for this account (decision 50), so nothing reads the edit before it is live. Two things cover the gap. The review list at `#/review` reads every page the way its screen does and names any line it could not read, beside the page, within a minute of the edit. And the next pull request starts from what is live, so its checks read our edit too.

## A change to the app, by pull request

This is for anything beyond a few words: a new page, a new format, a change to how a screen works, or several files at once. It takes about fifteen minutes, five of them the checks.

1. Start a branch from the newest `main`.
2. The first time only, in `201/tools`, run `npm ci`, then `npm install --no-save playwright@1.63.0` and `npx playwright install chromium`. The checks run on Node 22. `.github/workflows/201.yml` holds the same steps, should GitHub Actions ever come back.
3. Make the change, then run `node 201/tools/check.mjs`. It takes about five minutes, and every line must say PASS. While drafting a content file, `node 201/tools/check.mjs --content` reads the files alone in a second; its last line says to run the full checks, and `tools/ship.sh` will not take it. It reads every Markdown file for our writing rules, opens every screen in a browser at phone and desktop sizes, walks each flow through end to end, and runs a live room with a hundred phones.
4. Add the change to the top of `VERSIONS.md` with the next number, and put the same number in the footer of `index.html` (the checks hold the two together).
5. Commit, then run `201/tools/ship.sh "201 v0.NN: what changed" notes.md 0.NN`, where `notes.md` holds a short description for the pull request. The script runs the checks again, opens the pull request, merges it once GitHub says it can, and waits until the live footer shows the new number. Set `CHECKED=1` in front of it when the checks have just passed on that very commit, and `RESET=1` to move the branch on to the new `main` once merged. It needs the GitHub command line tool (`gh`) signed in with write access.

What it skips: nothing in the app. It cannot judge whether the words say what Harman means; that is what the review list and the Draft tags are for.

## Where things live

- `content/`: every word a leader reads, in Markdown, with its formats in `content/README.md`.
- A new picture: write it in `content/diagrams.md`, with its Id, Step and Taught in, and one `### ` part for each piece of the drawing. If one of the drawings already there fits, use its Id, and that is all. A new drawing also needs code in `assets/diagrams.js`: a function that draws it, its name in `DRAW`, and its number of parts in `SHAPES`. Then add its name to both lists in `content/README.md`, and a `Picture:` line on its slide if the room should see it. The relay picture from v0.112 is a short one to copy. The checks name anything missed, and measure its words at phone size and with wider spacing.
- Steps and moves: the five steps were called moves until v0.69 (decision 63). Ids, addresses, file names and saved keys still say move, such as `#/slides/move3` and `content/moves.md`, so saved work carries over. Every word a leader reads says step, and the content files say Step, which the app reads as move. The checks fail any line a leader reads that calls a step a move, or that uses step for anything but the five (decision 65): the 101's five actions put a tool live, a picture builds part by part, and a plan has actions, though a plan still saves them as steps. The step check lists the uses it allows, in `STEP_OK` in `tools/check/lib.mjs`, so a new use fails until someone reads it; reword it, or add the use there if it means one of the five.
- `assets/`: the app itself, in plain JavaScript modules and style sheets. A module exports only what another file uses, and a check fails any other export. `terms.js` puts a plain meaning beside the first use of each word from Words we use, on a tap, on the screens of course content; the first sentence under each word in `content/words.md` is what shows. `app.js` routes each address to its screen. `app.css` holds the styles every screen shares; the screens opened now and then keep theirs in sheets of their own (`scored.css`, `record.css`, `pictures.css` and `review.css`), which load with their screens, so a style for one of them goes in its sheet. A link alone on its line is 48px tall to tap, like a button: put it in a `p`, `li`, `h2`, `h3`, `th` or `figcaption` of its own, and `app.js` marks that holder `.solo` for `app.css`. A drawn link needs a tap area 52 units tall, as the map and the mind maps have.
- `tools/check.mjs`: the checks, which it runs in order and reports. They live in `tools/check/`, a file to an area: `content.mjs` reads the files before any browser opens, `pages.mjs` opens every screen, four at a time, and adds each screen's results in the order it was found, and `flows/` walks what a leader, a facilitator and Harman do, one file to an area, such as `flows/pictures.mjs`. `lib.mjs` holds what they share, and `env.mjs` serves the site and opens screens. A new flow goes in the file for its area, as an exported function, with one line in `check.mjs` to run it; a check fails any flow that does not run once. Two of the checks hold the plain language: no sentence a leader or facilitator reads runs past 30 words (split it in two), and no drawn word is smaller than 12px on a 390px phone. Another measures every button, field and link that stands alone, drawn ones too, and fails any under 48px. A flow moves between screens with its `openScreen` helper, which waits until the app has drawn the new screen. Session dates come from `content/schedule.md`, through `DATES` in `lib.mjs`, so moving a session needs no change to the checks. A check fails any date written in by hand, unless its line ends `// not a session date`. `tools/ship.sh`: the release script above.
- `docs/screen_reader.md`: a guide for a tester who listens with VoiceOver or TalkBack, screen by screen. A check opens each screen it names and fails if the app no longer says what the guide says we hear. `docs/decisions.md`: every decision since the brief, and why. It wins where the brief differs. Please add one for any change that touches data or security. What holds now, at its top, says what is true today. Each decision has a Now line under its heading: it holds, was replaced by a later decision, or was a plan for its round. A new decision gets its Now line, and a line in What holds now if it holds; if it replaces one, change that one's Now line too. A check fails the log if the two disagree.
- `audits/`: an audit after every fifth version (every seventh up to audit 63), each led by a different reader of the course.
- `VERSIONS.md`: what each version changed, newest first. `PORTABILITY.md`: what moves, and how, when the course leaves GitHub Pages for Cloudflare.
- `index.html`: the one page every screen draws in, with the version in its footer. `manifest.webmanifest`: what a phone needs to keep the app on its Home Screen.
- `HANDOFF.md`: the brief, kept as Harman wrote it. `CLAUDE.md`: the working rules.

## If something goes wrong

A change that breaks the site can be undone the same two ways. For a pull request, open it on GitHub and tap Revert, which opens a pull request that puts everything back. For a small edit, open the file and put the old text back; its History shows what it said before. Every version is in the history, so nothing we commit is lost. If the live footer does not move after ten minutes, the repository's Pages settings on GitHub show whether a publish failed.
