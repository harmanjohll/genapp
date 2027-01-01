# Notes for Claude: 201

The course for school leaders on leading with AI, and the app that hosts it. `HANDOFF.md` is the brief. This file keeps the working rules. `docs/decisions.md` records every decision since the brief, and wins where the two differ.

## Where the course lives now

Harman decided on 1 January 2027 that the course has one home, School Leadership Development, in `leaders/`, and that any work it needs is done there. This folder stays live and unchanged until that app runs on a server, because voting across phones works only here until then. Add nothing new here. If a room must use this page before that, make the correction it needs in both.

## Scope

- Work only in `201/`. This app never touches the other apps in genapp or needs their checks.
- Shared files (the root `README.md` and `CLAUDE.md`) name this app, never its version.
- Versions live in `VERSIONS.md` and in the page footer. Number every iteration (v0.1, v0.2 and on) and lead every progress update to Harman with the number.

## Stack, for now

- Hosted on GitHub Pages with the rest of genapp, at `https://harmanjohll.github.io/genapp/201/`. Nothing reaches the live site until a pull request merges to `main`.
- No build step. Plain HTML, CSS and JavaScript modules. Course text lives in Markdown under `content/` and is turned into pages in the browser, so Harman can edit text on GitHub from his phone and see it live.
- No server yet. Saved state lives in the browser. Anything that needs a server (the cohort board, sharing with Harman, login) waits for the move to Cloudflare. `PORTABILITY.md` lists what moves and how.
- Keep storage behind one module and live sync behind one module, so the move swaps a file, not the app.
- The page carries a security policy (decision 20): no inline scripts, no inline styles, no outside scripts or fonts, and no connection beyond this site and the relay. Draw shapes such as result bars in SVG.

## Content

- Do not create content from thin air. Use Harman's material, and go beyond it to research on what MOE, GovTech and the big AI companies ship (decision 123). Anything Claude writes is marked PROVISIONAL until he approves it.
- Every external example is verified by web search, with a source link and the date checked. Where a page will not open from here, say it was read through search summaries; where sources differ, say so.
- Lead with leader jobs, never with tool lists. Every example must be recognisable from a Singapore school leader's week.
- One backbone of five steps, REACH: Root, Experiment, Assign, Connect, Help (decision 63). The words live in `content/moves.md` only. REACH is the backbone, never the course's name. Ids, addresses and saved keys keep move; every word a leader reads says step. A step is one of the five and nothing else (decision 65): the 101's five actions put a tool live, a picture builds part by part, a plan has actions.
- Do not carry over earlier frameworks (PILOT, VOICE through HEART, the four moves, FAR) unless Harman asks. Never brand anything with his school, and never mix in his school's own REACH words.

## Safety (fixed)

- No student data, no staff personal data, nothing on appraisal. Ever.
- Journals private by default. Sharing is opt in, per entry.
- Store the minimum. No secrets in the repo.
- Every activity names which data is safe to use, and that sensitive work goes to Pair or AIBots.
- Log every decision with security impact in `docs/decisions.md`.

## Writing (hard rules, for every page and every file here)

- British spelling.
- No hyphens, no en dashes, no em dashes in any text a person reads. Rephrase, or use commas, colons, semicolons.
- Banned words: delve, tapestry, journey, unlock, embark, fork, flap, honestly, actually, dive, launch (say ship, or put it live), genuinely. <!-- rules: quoted -->
- No forced doublets. No "I hope this helps". No heavy bold or italics. <!-- rules: quoted -->
- Verb forward, concrete, short. Belief before rule. We and our.
- Action titles on slides and sections. Neutral MOE register.

## Voice (Harman's, not Claude's)

Every word a leader reads is in Harman's voice. His guides are `knowledge/style.md` and `knowledge/teaching_style.md` in his private Tuesday repo; read them before writing. Take his voice, never his content: no school frameworks, motto or signature motifs here.

- Warm authority: a principal speaking as a fellow learner. We, us, our, and let's.
- Full sentences. A longer, layered sentence, then a short one to land the point. Not a string of clipped fragments.
- Questions as pivots, in headings and on slides. Acknowledge the difficulty, then reframe it.
- A light aside in brackets, now and then. Courtesy where it is due: please, thank you.
- His words where they fit: tend to, spar, try, fall back, try again.
- Claude tells to avoid: colon reveals ("that is saved state", "a learning log: two minutes"); reflex contrasts ("not X, but Y"); aphorisms to close a point ("An instruction is not a lock"); "real" as filler; "the one thing"; stock labels such as "Do this now".

## Experience

- Phone first. WCAG 2.1 AA. Base type 18px; tap targets at least 48px.
- Plain language a teenager could follow (decision 63). Action first, one idea to a sentence, and no sentence past 30 words. Any special word gets a plain meaning beside it the first time a page uses it. For a word in `content/words.md`, the app does this on a tap (v0.83), from the first sentence under it; a new special word goes there. Keep a fancy word only where nothing plainer says it.
- Analogies and metaphors are welcome where they help an idea land: from a school week or the hawker centre, one to an idea, never stacked, and marked PROVISIONAL until Harman approves them.
- Show more only when needed. Never end a screen on a blank state; always show the next step.

## Loop

- One iteration, one pull request: plan, build, check, open the PR, merge, then the next. Claude merges once every check passes (decision 6).
- `MAINTAIN.md` says how a change goes live, by either path. Ship with `201/tools/ship.sh`.
- Before every push: `node 201/tools/check.mjs` (first time: the steps in `MAINTAIN.md`). Every line must say PASS. GitHub Actions is off for Harman's account, so these runs are the only ones; `.github/workflows/201.yml` would run the same checks if it came back (decision 50).
- After every fifth iteration, stop and audit, written to `audits/audit_NN.md` (decision 62; every seventh up to audit 63, then 68, 73 and on). The archetypes are in `HANDOFF.md`, section 13.
- Stop and ask Harman when a choice cannot be undone, touches data or security, or changes what the course means.
