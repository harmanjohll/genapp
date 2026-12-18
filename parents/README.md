# Beatty Parents' Space

The year in one place for Beatty parents, beside Parents Gateway. Parents Gateway sends; this space holds: the term's guide, every date, the HEART arc, quick answers, and the voices of our community.

Open: [`index.html`](index.html) (parents), [`studio.html`](studio.html) (school leaders).

## How it is put together
| File | What it does |
| --- | --- |
| `content/<year>.json` | Everything a parent reads for one school year: theme and its letters, terms, messages, notices, dates, quick answers, topics, voices, library. `content/years.json` lists the years |
| `index.html`, `app.css`, `app.js` | The page. No build step, no sign in, no tracking. A parent's level and ticks stay on their own device |
| `studio.html`, `studio.js` | The Studio. With the server: sign in, roles, updates with approval, publishing with history, people, insights. Without it: edit, preview, download the content file |
| `api/singpass.php`, `api/callback.php`, `api/jwks.php` | Sign in with Singpass, written without libraries, and the two addresses Singpass needs |
| `api/index.php` | The server: plain PHP, data kept as files in `api/data/` (never committed). See [`SERVER.md`](SERVER.md) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Lets parents add the space to their home screen and read the last guide with no signal |
| `tools/check.mjs` | Checks the content file: dates, kinds, levels, and the house style (no hyphens or dashes in parent facing text) |
| `assets/footer-band.jpg` | The school's watercolour footer band, resized, otherwise untouched |

## Working on it
- Run `node parents/tools/check.mjs` before every push. It must say PASS. If the server changed, also run `bash parents/tools/api-test.sh`.
- The page must keep working with no server (GitHub Pages serves it that way): every server feature hides itself when `api/` does not answer.
- The server stores nothing that identifies a parent: no NRIC, no name, no contact. A Singpass login is kept only as a keyed hash. Keep it so.
- If sign in changed, also run the Singpass journey (`tools/singpass-test.mjs`, steps in `SERVER.md`).
- To see the page as if it were another day, add `?on=2026-07-30` to the address.
- Content comes from the school's own letters and term guides. Do not invent a date, a name or a link; leave it out and ask.
- HEART colours and the stave come from the school's 2026 deck. Navy, yellow and red stay the base.

## Still to come from the school, for 2027

- REACH (Root, Explore, Aspire, Connect, Hope), the theme line, the HEART to REACH bridge and the symbolism are final, from the school's theme handoff. The five guiding questions, the Know, Grow, Sow lines and the Root cards are the school's drafts: sign off before the year opens.
- Which term carries two letters is undecided (Term 3 or Term 4). The file has Aspire and Connect in Term 3.
- The principal's four messages for 2027 are drafts in his voice. Review before the year opens.
- Term dates are from the MOE school calendar as reported by third party sites. Confirm against moe.gov.sg, then add school dates.
- Subject criteria and the pathway table in `sets` are those shared with the 2026 Secondary 2 cohort; the exercise's steps carry no dates. Confirm both for 2027. Exchange and attachment numbers are the figures from the 2026 Open House.
- `sets` is edited in the content file for now; the Studio keeps it but does not yet offer a form for it.
- The world outline (`media/maps/land.json`) is Natural Earth, public domain, simplified.
- Guides drawn from the school website carry its facts as read on 18 December 2026: device prices, drop in hours, NX301 and NX302 partners, the CCA list. Update the guide when the website changes. Not used, because the website looks out of date there: the values listed on its Character and Citizenship Education page (the guides use DREAM) and its Full SBB page, which still describes the 2022 pilot. Documents linked from the website (handbooks, LEAPS 2.0) are linked, not read.
- Guides: the subject options exercise (dates, combinations, how places are decided) and this year's NX301 and NX302 offerings are marked as to come. The Full SBB guide states MOE's public position; the Secondary 1 walk is drawn from the school's own letters. Review all four.
- The subject rows in the guides are a copy of Beatty's subject offering; see the root `CLAUDE.md` for the other copies.
- Paths opens inside the space only where it is served from the same site (`../pathways/`). On another host, give its full https address and it opens in a new tab.
- Quick answers and Good to know were carried from 2026 with the dated lines removed. Review each for 2027.

## Log
| Build | Date | What changed |
| --- | --- | --- |
| 0.8 | 18 December 2026 | Guides that can be played with (`widgets.js`). A guide line such as `{options}` or `{pick:routes}` places a moving part drawn from `sets` in the year's file. Subject baskets: one choice from each basket, with what each choice brings with it or closes, and what each subject asks for. If and then pickers: PSLE result to starting level, seven subjects or eight, a mix of levels to the routes it opens. A class sorting animation for Full SBB. A globe for the NX301 exchanges and a Singapore map for the NX302 attachments, each place tappable. Content drawn from the school's Subject Options briefing and FAQ and from The Beatty Experience (facts and two map outlines only). Nothing a parent taps is kept. |
| 0.9 | 18 December 2026 | Motion in the guides. Each section now appears when a parent reaches it and plays again on return (before, every section had already played at page load). Each guide opens with a moving scene (`art` on the guide). A heading may carry an icon that draws itself (`# Heading | icon`). A line such as `= 124 | label | 48` shows a number that counts up, with an optional ring. Flows pass a light along; steps carry a travelling marker. All of it stands still for a parent who has asked their phone for less motion. The `art` key and the icon names have no Studio form yet. |
| 0.7 | 18 December 2026 | Guides filled from the school website. Five new: Four years at Beatty at a glance (level themes, Values in Action, career guidance and NEXUS by level), Co Curricular Activities, The learning device (bundle and prices, after school options, repairs, loss), Care, support and partnership (discipline approach, after school engagement, Family Matters, the Parent Support Group), How a Beattyian learns. NEXUS@BTY rewritten from the current page: the four year journey, NX301 destinations, NX302 partners, the conference, recognition, with a link to the modules handbook. The Secondary 1 walk gains a step and the school's own Parents Gateway set up. |
| 0.6 | 18 December 2026 | Guides: evergreen pages written as plain lines in the year's file (`guides`) and drawn for a phone, with simple moving diagrams (steps that draw themselves, flows, subject rows with G1, G2, G3 and a level filter). A guide can be a step by step walk, one heading on the screen at a time. First four: Starting Secondary 1 at Beatty, Full Subject Based Banding made plain, Choosing subjects for upper secondary, NEXUS@BTY. Guides sit at the top of the Library, on their term's page and in Find; the Studio edits them. A new Library format, App, opens another app of ours inside the space: Paths is the first. No individual student information anywhere. |
| 0.5 | 18 December 2026 | Built around the parent's visit. One content file per school year, with the year's five letter frame read from the file: HEART is 2026, REACH is 2027 (placeholders until the school supplies the words). The space moves to the new year by itself once the last term closes, and the year before stays to look back on. A Library for every format: video, infographic, interactive page, document, link, sorted by what a parent wants to do. Notifications a parent turns on for a device, and a calendar feed a phone can subscribe to. Studio gains years, the theme, the Library with uploads, term dates, and a notify option. Each year also chooses its own header: 2026 keeps the stave; 2027 plays the school's own theme animation, with the still beneath it while it loads, and the letters of REACH in the term buttons below (`meta.hero`) |
| 0.4 | 17 December 2026 | An independent audit and its fifteen fixes: ticks now persist for signed in parents, nobody is locked out when Singpass is switched on, a full disk cannot damage a data file, sessions end on a changed role or link, shared addresses are not throttled together, the content file is moved out of reach in members mode. Singpass is offered on the open page |
| 0.3 | 17 December 2026 | Access via Singpass, for parents and staff, with only a keyed hash kept. Staff join by a one time invitation link. School leaders choose who may read: anyone, or Beatty parents only (Singpass plus a parents' code). An audit pass: refused changes no longer write, safer cookies and links, a content security policy |
| 0.2 | 17 December 2026 | The server and what it allows: staff sign in with roles, updates and an urgent banner, approval for PSG and alumni pieces, publishing with history, anonymous insights. For parents: My space, saved dates, a code to carry choices between devices, a usefulness pulse, home screen install and offline reading |
| 0.1 | 17 December 2026 | First build, from the Term 1 and Term 2 letters and the Term 2, 3 and 4 guides for 2026. Term guides, year view, HEART, Find, Voices, Studio |
