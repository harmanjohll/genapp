# Decisions

Newest last. Each entry: the date, the decision, why, and who made it. Entries marked security touch data or safety.

## 1. Host on GitHub Pages first (12 Dec 2026, Harman)

The app starts on GitHub Pages with the rest of genapp, at `harmanjohll.github.io/genapp/201/`, instead of Cloudflare Pages.

Why: Harman is away from a computer, and setting up Cloudflare needs its dashboard. GitHub Pages needs no setup and is already live. It is also the hosting the 101 taught leaders to ship on, so the course runs on the same ground leaders will build on.

Cost: GitHub Pages serves files only. There is no server, so nothing can pass from one leader's device to another's, or to Harman, except through a relay (decision 5). The cohort board, sharing with Harman, and login wait for the move to Cloudflare. `PORTABILITY.md` tracks what moves.

## 2. No build step (12 Dec 2026, Claude, for Harman to confirm)

Plain HTML, CSS and JavaScript modules. Course text in Markdown under `content/`, turned into pages in the browser.

Why: on GitHub Pages a build step means either changing how the whole genapp site is published, or committing built files that stop matching the text when Harman edits a Markdown file from his phone. With no build, an edit on GitHub is live once it reaches `main`. The same files run unchanged on Cloudflare or Spaceship.

This replaces the brief's Vite or Astro suggestion.

## 3. REACH under review (12 Dec 2026, Harman)

REACH is also Beatty's 2027 theme, with other letters. Eighty Principals meeting a course called REACH from Beatty's Principal would read it as school branding. Harman is open to another name. Until he chooses, the app uses no backbone name, and the name and its words will live in one file so a change is one edit.

## 4. One app for both formats (12 Dec 2026, Claude, for Harman to confirm)

The three day format and the coffee chats may run at the same time. One app serves both. Each leader picks their group once; the Today screen follows that group's schedule. Content is written once and tagged by move, so a day session and a coffee chat draw on the same notes.

Why: two apps would mean two copies of the same knowledge drifting apart, the problem genapp already lives with in the subject offering copied into two apps.

## 5. Security: no personal data leaves the device while there is no server (12 Dec 2026, Claude)

Until the move to Cloudflare, everything a leader writes stays in their browser. Live polls and slide following, when they come, will use the public relay the 101 already runs on; anything sent through it is anonymous and holds no journal text, names or school details, because anyone who knows the room name can read it.
