# Beatty Parents' Space

The year in one place for Beatty parents, beside Parents Gateway. Parents Gateway sends; this space holds: the term's guide, every date, the HEART arc, quick answers, and the voices of our community.

Open: [`index.html`](index.html) (parents), [`studio.html`](studio.html) (school leaders).

## How it is put together
| File | What it does |
| --- | --- |
| `content/2026.json` | Everything a parent reads: terms, messages, notices, dates, quick answers, topics, voices. The only file that changes during the year |
| `index.html`, `app.css`, `app.js` | The page. No build step, no sign in, no tracking. A parent's level and ticks stay on their own device |
| `studio.html` | A form for school leaders: edit, preview on a phone frame, download the content file |
| `tools/check.mjs` | Checks the content file: dates, kinds, levels, and the house style (no hyphens or dashes in parent facing text) |
| `assets/footer-band.jpg` | The school's watercolour footer band, resized, otherwise untouched |

## Working on it
- Run `node parents/tools/check.mjs` before every push. It must say PASS.
- To see the page as if it were another day, add `?on=2026-07-30` to the address.
- Content comes from the school's own letters and term guides. Do not invent a date, a name or a link; leave it out and ask.
- HEART colours and the stave come from the school's 2026 deck. Navy, yellow and red stay the base.

## Log
| Build | Date | What changed |
| --- | --- | --- |
| 0.1 | 17 December 2026 | First build, from the Term 1 and Term 2 letters and the Term 2, 3 and 4 guides for 2026. Term guides, year view, HEART, Find, Voices, Studio |
