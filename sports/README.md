# Sports Desk

One console for a multi school sports programme: who is in it, when they train, what they compete in, how they attend, what they achieve, who to call, what is due, and what it costs. A working prototype for UX and function; security, sign in and real storage come with the port to Spaceship.

Address once merged: `https://harmanjohll.github.io/genapp/sports/`

## Try it
- **How to use** (sidebar): eight short clips, one task each, with the steps written out under each. Start here.
- **Viewing as** (top bar): switch between the programme lead (admin) and any coach. A coach sees only their teams, can mark attendance, enter results and pick squads, and does not see the budget.
- **Two people at once:** open the app in a second tab and set Viewing as to a coach there. A change in one tab appears in the other within a second, with a note of who made it.
- **Today** (top bar, set in Settings): the demo runs on 22 Mar 2027, the week Water Polo B Div starts NSG at Our Tampines Hub. Presets jump to the February intake and the April NSG season.
- **Flow, Calendar, List**: Competitions, Key dates and Procurement each switch between a board by stage, a month calendar and a list. Each person's choice is remembered.
- **Settings, Theme**: Olive Grove (cream and olive, the default), Clay Court (sand and terracotta), Pool Deck (white and deep teal) or Night Track (charcoal and lime). Each person's choice is their own.
- **Settings, Reset demo data** puts everything back. In this prototype the shared data lives in this browser.

## What it does
| Page | What it covers |
| --- | --- |
| Dashboard | Headcount by sport, school and level; this week's training; upcoming competitions; a "Needs attention" list (unmarked sessions, students under the attendance threshold, deadlines, squads not picked, probation) |
| Roster | Every student with school, level, sport and division, status (active, probation, withdrawn) and attendance. Filters, sort, bulk status change, CSV export. **February intake** pastes in a list from try outs; **New year** moves everyone up a level and graduates Sec 4 and 5 |
| Training calendar | One calendar per team (Water Polo B and C are separate). Week view by the hour (the default; click an empty time to add a session), month view and a list. Public holidays, school holidays and exam weeks, cancellations with a reason, special days (leadership, bonding, camps, briefings). Weekly runs of sessions. A calendar file students can add to their phones |
| Attendance | Coaches mark P, L, E or A per session. Summary by term, year or last four weeks; anyone under the threshold (75% by default) is flagged; the lead can move a flagged student to probation in one click |
| Competitions | Three views: **Flow** (a board by stage: planning, paperwork, squad and letters, ready, competing, results; drag cards or tick a checklist), **Calendar** and **List**. NSG and other events with dates, venue, division, squad, fixtures and scores (team sports) or events and marks (individual sports). An excusal list by school for match days that fall on school days, and a letter to each principal to copy |
| Results and achievements | Placings flow in from competition results; awards, colours and national selections are added by hand. A one page management summary to print |
| Contacts | Coaches, school mentors, principals, SportSG and NSA contacts. Type a student's name to get their coach, mentor and principal |
| Key dates | PES, try outs, applications, ballots, excusal letters, clearances. **Flow** (to do, in progress, done), **Calendar**, or a **List** grouped as overdue, next two weeks, then by month. Procurement steps appear in the calendar and list too |
| Budget and vendors | Allocation, spent, committed and available by sport; ITQ and SVP milestones from AOR to payment as a **Flow** board, a **Calendar** of due dates or a **Table**, with late steps flagged; spending lines |
| How to use | Eight clips with captions, and the same steps in writing |
| Settings | Theme, programme name and year, threshold, add a sport, team or school, recent changes by everyone, export and import all data |

## Files
| File | What it is |
| --- | --- |
| `index.html` | The page shell |
| `app.css` | All styles, light and dark |
| `app.js` | Views, routes and actions |
| `seed.js` | Date helpers and the made up 2027 dataset |
| `fonts/` | The seven typefaces the themes use, self hosted (open licence) |
| `guide/` | The clips (`.mp4`, with `.jpg` posters), their steps (`clips.js`) and the script that records them (`record.js`) |
| `BACKEND.md` | The brief for whoever builds the shared, secure server |

No build step and no libraries. Open `index.html` from disk or any web server.

## Sharing, now and later
Everyone works on one shared copy of the data, and every save writes a line to a change log (who, what, when) shown on the dashboard and in Settings. Each person's own choices (who they are, their theme) are kept apart from the shared data.

In this prototype the shared copy is in the browser, so sharing works between tabs on one device. The real version needs a central server: sign in, permissions checked on every request, live updates, no silent overwrites, and an audit trail. **`BACKEND.md` is the brief to hand over**: roles and permissions, the data, the operations, privacy, calendar feeds, moving in, acceptance tests, and the decisions to make first.

## Recording the clips again
After changing a screen, re-record the clips so they match. From the repository root, with Node, Playwright and ffmpeg installed:

```
node sports/guide/record.js            # all eight
node sports/guide/record.js calendar   # one, by id
```

Captions come from `guide/clips.js`, which also fills the How to use page; actions are in `guide/record.js`.

## The data, for the Spaceship port
Settings, Export all data gives one JSON file with these tables. Each maps to a list or table in Spaceship.

| Table | Key fields |
| --- | --- |
| `schools` | id, name, short, mentor (person id), principal (person id) |
| `sports` | id, name, format (`team` or `individual`) |
| `teams` | id, sport, div (A, B, C), gender, days, start, end, venue, coach (person id). One team is one calendar |
| `students` | id, name, gender, school, level, team, status, statusNote, role, joined, withdrawnOn |
| `people` | id, role (coach, mentor, principal, sportsg, nsa, staff), name, title, org, email, phone, sport, school |
| `sessions` | id, type (training, special), kind, title, teams, date, start, end, venue, status (scheduled, cancelled), note, noAttendance, roleOnly |
| `att` | session id to { student id: P, L, E or A } |
| `comps` | id, name, series, team, teams, start, end, venue, placing, squad, fixtures (date, stage, opponent, us, them), entries (student, event, mark, placing) |
| `awards` | id, student, type, title, event, date, level |
| `deadlines` | id, date, type, title, sport, done, note |
| `budget`, `procurements`, `spend` | allocation by sport; procurement steps with due dates; payments, optionally against a procurement |
| `holidays`, `periods`, `terms` | the school year |

Rules worth keeping in the port: attendance rate is (present + late) over (present + late + absent), so excused does not count against; a student is expected at a session only between `joined` and `withdrawnOn`; team placings become an achievement for every squad member.

## What is made up
Every person, phone number and email (all `@example.org`), every school (all six are made up), every opponent, every result, every amount. Public holidays and term dates for 2027 are placeholders: replace them with MOE's calendar. Venue and association names are real, used only as labels.
