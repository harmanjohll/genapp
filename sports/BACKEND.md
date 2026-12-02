# Sports Desk: brief for the central server

Hand this to whoever builds the secure, shared version (the Spaceship team, a vendor, or an internal developer). It says what to build and why; it does not prescribe a platform. The prototype in this folder is the reference for every screen and rule: where this brief and the prototype disagree, ask.

## 1. What the server is for
Today each browser keeps its own copy of the data. The server replaces that with **one shared copy** that many people read and change at once, with sign in, permissions and a full record of who changed what.

Three outcomes:
1. A coach marks attendance on the pool deck and the programme lead sees it at once.
2. Each person sees and changes only what their role allows.
3. Every change can be traced: who, what, when, and the value before.

## 2. People and permissions
Sign in with the school's existing accounts (single sign on); no separate passwords. Each person has one role, and coaches and mentors are limited to their teams or school.

| Can they... | Programme lead | Programme executive | Coach | School mentor | Management |
| --- | --- | --- | --- | --- | --- |
| See the dashboard | All teams | All teams | Own teams | Own school's students | All, read only |
| See and edit the roster | Edit | Edit | See own teams | See own school | See |
| Change a student's status | Yes | Yes | No (suggest only) | No | No |
| Add or cancel sessions | Yes | Yes | Own teams | No | No |
| Mark attendance | Yes | Yes | Own teams | No | No |
| See attendance | All | All | Own teams | Own school | Summaries |
| Pick squads, enter results | Yes | Yes | Own teams | No | No |
| Add awards and colours | Yes | Yes | Own teams | No | No |
| Key dates | Edit | Edit | See own sports | See | See |
| Budget and procurement | Edit | Edit | No | No | See |
| Contacts | Edit | Edit | See | See | See |
| Settings, teams, schools | Yes | Yes | No | No | No |
| See the change log | All | All | Own changes | No | No |

The prototype has the lead and coach views only. School mentor and management views are recommended additions; confirm before building.

**Enforce permissions on the server for every request.** Hiding a button in the app is not security.

## 3. The data
The tables are listed in `README.md` under "The data, for the Spaceship port", and Settings, Export all data in the prototype produces a complete example file. Build to that shape, with these additions on every record:

| Field | Purpose |
| --- | --- |
| `createdAt`, `createdBy` | When and by whom the record was made |
| `updatedAt`, `updatedBy` | Last change |
| `version` | A number that goes up with each change, used to stop two people overwriting each other (section 5) |

Store attendance as one row per student per session (session, student, mark, markedBy, markedAt) rather than the prototype's nested map; it is easier to query and audit.

Keep these rules from the prototype:
- Attendance rate is (present + late) divided by (present + late + absent). Excused does not count against.
- A student is expected at a session only between their `joined` date and `withdrawnOn` date.
- A team placing becomes an achievement for every student in that competition's squad; individual placings in the top three do too.
- Procurement "committed" is the awarded value minus payments made against it, until it is marked paid.

## 4. What the app needs from the server
A plain set of operations is enough. Names are suggestions.

| Area | Operations |
| --- | --- |
| Session | Sign in, sign out, "who am I" (name, role, teams, school) |
| Reference | List schools, sports, teams, people, holidays, terms |
| Roster | List students (with filters), get one, add, update, bulk status change, February intake (many at once), new year rollover |
| Calendar | List sessions for a date range and teams; add one or a weekly run; update; cancel with reason; restore; delete a special day |
| Attendance | Get marks for a session; save marks for a session; summary for a period and team |
| Competitions | List, get, add, update, delete; set squad; add, update, remove fixtures and individual results; set placing |
| Achievements | List (placings worked out by the server, plus awards); add and remove awards |
| Contacts, key dates | List, add, update, delete; tick a key date done |
| Budget | Allocation by sport; list, add, update procurements and their milestones; list, add, remove spending |
| Change log | List recent changes (filtered by what the person may see) |
| Live updates | A way to be told when something changes (section 5) |
| Calendar feed | A private link per team that phones can subscribe to (section 7) |
| Export | The whole dataset in the prototype's export format, for admins |

## 5. Sharing safely
- **Live updates.** When anyone saves, others looking at the same thing should see it within a few seconds, with a short note of who changed it (the prototype does this between browser tabs). Push updates (for example WebSockets or server sent events) or poll every 15 to 30 seconds; either is fine.
- **No silent overwrites.** Every update sends the `version` it started from. If the record has changed since, refuse the save and return the current record; the app then shows "Changed by someone else; here is the latest" and lets the person reapply their change.
- **Attendance is per student**, so two coaches marking the same shared session (for example a leadership day) do not clash.
- **Works on a poor connection.** Marking attendance should survive a weak signal at a pool or field: keep unsent marks on the device and send them when the connection returns. This is the one place offline support is worth the effort.

## 6. Privacy and security
This holds students' personal data: names, schools, levels, attendance, conduct notes. Treat it under the school's data protection rules and PDPA.
- Collect only what the app uses. **No NRIC, home addresses, medical details or parent contacts** in this version; the status note says "Medical" at most.
- Encrypt in transit and at rest. Host where the school's data policy allows.
- The change log is written by the server, kept apart from the data, and cannot be edited or deleted from the app.
- Log every sign in and every export.
- Decide a retention period: for example, remove students' records a set number of years after they leave, and keep only anonymous totals for reports.
- Status notes about probation or conduct are visible only to the lead, executive and the student's own coach and mentor.

## 7. Calendar feeds
Each team gets a private subscription link (an ICS feed with a long random token) that students and parents add to their phone calendars. Cancellations and changes then reach phones without anyone resending anything. Admins can reset a team's link if it leaks.

## 8. Moving in
1. Load reference data: schools, sports, teams, people, the year's holidays and terms (from MOE's calendar).
2. Load students from the current roster spreadsheet, or from a prototype export if one has been kept up to date.
3. Generate each team's weekly sessions for the year from its training days, skipping public holidays and school holidays (the prototype's Settings, Add sport or team shows the rule).
4. Check with one coach and one school before opening to everyone.

## 9. How to know it works
The server is ready when all of these pass:
1. A coach signs in and sees only their own teams, on every page and in every export.
2. A coach cannot open the budget or change a student's status, even by calling the server directly.
3. Two people edit the same student at once: the second save is refused with the latest version shown.
4. A coach marks attendance on a phone with the connection off, turns it back on, and the marks arrive.
5. The lead cancels a session; a second signed in person sees the cancellation within 30 seconds, and a subscribed phone calendar shows it after its next refresh.
6. Every change in tests 1 to 5 appears in the change log with name, time and old and new values.
7. A student under the attendance threshold is flagged the same way as in the prototype.
8. The export from the server loads into the prototype unchanged.

## 10. Decisions to make first
- Which sign in the server uses, and whether coaches (often vendors, not school staff) can get school accounts. If not, they need another secure way in.
- Whether school mentors and management get their own views (section 2).
- Who may put a student on probation: the lead only, or the coach with the lead's approval.
- How long records are kept after a student leaves.
- Whether students or parents ever sign in. This brief assumes not; the calendar feed covers what they need.
