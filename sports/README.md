# Sports Desk

One console for a multi school sports programme: who is in it, when they train, what they compete in, how they attend, what they achieve, who to call, what is due, and what it costs. A working prototype for UX and function; security, sign in and real storage come with the port to Spaceship.

Address once merged: `https://harmanjohll.github.io/genapp/sports/`

## Try it
- **Viewing as** (top bar): switch between the programme lead (admin) and any coach. A coach sees only their teams, can mark attendance, enter results and pick squads, and does not see the budget.
- **Today** (top bar, set in Settings): the demo runs on 22 Mar 2027, the week Water Polo B Div starts NSG at Our Tampines Hub. Presets jump to the February intake and the April NSG season.
- **Settings, Reset demo data** puts everything back. Data lives in this browser only.

## What it does
| Page | What it covers |
| --- | --- |
| Dashboard | Headcount by sport, school and level; this week's training; upcoming competitions; a "Needs attention" list (unmarked sessions, students under the attendance threshold, deadlines, squads not picked, probation) |
| Roster | Every student with school, level, sport and division, status (active, probation, withdrawn) and attendance. Filters, sort, bulk status change, CSV export. **February intake** pastes in a list from try outs; **New year** moves everyone up a level and graduates Sec 4 and 5 |
| Training calendar | One calendar per team (Water Polo B and C are separate), month or list view. Public holidays, school holidays and exam weeks, cancellations with a reason, special days (leadership, bonding, camps, briefings). Weekly runs of sessions. A calendar file students can add to their phones |
| Attendance | Coaches mark P, L, E or A per session. Summary by term, year or last four weeks; anyone under the threshold (75% by default) is flagged; the lead can move a flagged student to probation in one click |
| Competitions | NSG and other events with dates, venue, division, squad, fixtures and scores (team sports) or events and marks (individual sports). An excusal list by school for match days that fall on school days, and a letter to each principal to copy |
| Results and achievements | Placings flow in from competition results; awards, colours and national selections are added by hand. EPMS export (CSV) and a one page management summary to print |
| Contacts | Coaches, school mentors, principals, SportSG and NSA contacts. Type a student's name to get their coach, mentor and principal |
| Key dates | PES, try outs, applications, ballots, excusal letters, clearances, grouped as overdue, next two weeks, then by month. Procurement steps appear here too |
| Budget and vendors | Allocation, spent, committed and available by sport; ITQ and SVP milestones from AOR to payment, with late steps flagged; spending lines |
| Settings | Programme name and year, threshold, add a sport, team or school, export and import all data |

## Files
| File | What it is |
| --- | --- |
| `index.html` | The page shell |
| `app.css` | All styles, light and dark |
| `app.js` | Views, routes and actions |
| `seed.js` | Date helpers and the made up 2027 dataset |

No build step and no libraries. Open `index.html` from disk or any web server.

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
Every person, phone number and email (all `@example.org`), every school except Beatty, every opponent, every result, every amount. Public holidays and term dates for 2027 are placeholders: replace them with MOE's calendar. Venue and association names are real, used only as labels.
