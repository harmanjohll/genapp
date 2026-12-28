# Exam Admin

Plan, deconflict and share Beatty's assessments: weighted assessments, orals and performance tasks. For the exam admin staff first, then the IP Heads. The brief, the reasoning and the open questions are in [`HANDOFF.md`](HANDOFF.md).

Address: `https://harmanjohll.github.io/genapp/exadmin/`

## What it does

| Page | For |
| --- | --- |
| Plan | Every cohort by week, the heaviest load any one student carries, what is not booked yet, and a first draft of a whole cohort in one tap |
| Book | Only the subject's real lessons, each already checked against every booking. A slot is open, open with a few students to engage, over the limit (with the reason and what would work), or closed |
| Students | Reads the candidature list (.xlsx or .csv, X under a subject), and lists the students to engage |
| Share | Cards by group or student, print or PDF, mail merge file, calendar file, a message for parents |
| Settings | Caps, limits, windows, holiday rule, timetable swaps, the effect of each school date, the plan file, the change log |

## Where data sits

- Nothing leaves the device. The page may load only its own files, and there is no server.
- The candidature list is never stored. The plan keeps only how many students read each combination of subjects; names stay in memory until the window closes.
- Never commit a candidature list, a mail merge file or a staff list. This repo is public.
- There is no sign in and no live shared plan yet. The plan travels as a file: when one is added, the newest copy of each booking wins and cancelled bookings stay cancelled. "I am" switches what the page offers; it is not security.

## Files

- `engine.js`: every rule, with no page in it. `app.js`: the pages. `sheet.js`: reads .xlsx and .csv. No libraries, no build step.
- `data/timetable-2027-s1.json`: when each subject is taught to each class group. No staff names. Made by `python3 exadmin/tools/timetable.py "<timetable pdf>" 2027-s1` (needs pdfplumber). Keep the PDF out of the repo: it names staff.
- `data/calendar-2027.json`: made from `parents/content/2027.json` by `node exadmin/tools/calendar.mjs`. Run it again when the school dates change.
- `reference/`: the 2026 timetable, for reference only. The app does not read it.

## Checks

`node exadmin/tools/check.mjs`. Every line must say PASS before a push that touches this folder.
