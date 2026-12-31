# Co-Cher 3 for Beatty: the last small step before Publish

Begin your reply with: "I read the Co-Cher step, version 7."

It builds on version 6, which you have done. Thank you for the honest results, and for the fault that you found in `js/sync/track.js`. These are the decisions that you asked for.

## The decisions
1. **The two old Beatty pages are retired:** `btyrelief/relief.html` and `btyrelief/orgstruc.html`. The first works on a timetable of 2026, and Admin One-Stop does the work of both. Their addresses lead to Admin from now on. This takes away the scripts from `cdn.tailwindcss.com` and `unpkg.com`, and the owner's address in the first one.
2. **`js/views/dashboard.js` stays as it is.** That list only keeps two people out of the relief pool. It gives no rights, and nobody can sign in with an address alone.
3. **The real Content Security Policy** is checked by the Principal after Publish.

## Rules
- Do not publish. The Principal does that.
- Change only what is named here. Delete no other file and no data. What a person drew in the old org chart stays in their browser.
- Never put a real name, an address, a key or the value of a setting in your reply or in a log.

## A. One file, in two places
Get `https://raw.githubusercontent.com/harmanjohll/genapp/5d33c886400297726193b206c4b56deec70d0edb/portal/spaceship/cocher/moved.html`, SHA-256 `164c7e9c3ac3cb04e84a948eb93a687c2b6199e5db87dc52c49597cf5c6cde59`. Put it, byte for byte, in place of both:
- `public/cocher3/btyrelief/relief.html`
- `public/cocher3/btyrelief/orgstruc.html`

Leave `framework.html` and the files behind the sign in as they are.

## B. Test
1. `/cocher3/btyrelief/relief.html?teacher=x&date=2027-01-05` and `/cocher3/btyrelief/orgstruc.html` both lead to Admin.
2. Search every `.html` and `.js` file in `public/cocher3/` for a script from another website, such as `<script src="https://`, `cdn.` or `unpkg`. List what you find. Links that a person clicks, and Google Fonts, are fine.
3. Search the files for the browser for the whole owner's address: not there.
4. The desk tests are still 282, all pass. Type check, lint, build and the bundle check are clean.
5. `DESK_SPACE`, `DESK_OWNERS` and `DESK_TEST` have only their defaults for the published app. The real space is empty.
6. If you can reach the published app from where you are, ask for the headers of `/cocher3/index.html` and show its Content Security Policy in full. Say whether it would stop anything in this version. If you cannot reach it, say so.

## C. Save
When all of this is right, save everything since `before-admin-one-stop-move` as one version, and send it to the main copy, as you do before the Principal publishes. Keep the tag, so that we can go back.

## D. Reply in this form
- The line at the top.
- A: done, and whether the SHA-256 matched.
- B: the result of each line, 1 to 6.
- C: the name of the saved version.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish", or what is still missing.
