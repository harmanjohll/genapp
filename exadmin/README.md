# Exam Admin

Plan, deconflict and share Beatty's assessments: weighted assessments, orals and performance tasks. For the exam admin staff first, then the IP Heads. The brief, the reasoning and the open questions are in [`HANDOFF.md`](HANDOFF.md).

Address: `https://harmanjohll.github.io/genapp/exadmin/`

## What it does

| Page | For |
| --- | --- |
| My subjects | For an IP Head, the first page: their subjects across Sec 1 to 5 and all terms, the plan file to add or send back, and the answer to any exception they asked for |
| Plan | Every cohort by week, the heaviest load any one student carries, what is not booked yet, and a first draft of a whole cohort in one tap |
| Book | What, how long, which week, which lesson, in that order. Only the subject's real lessons, each already checked against every booking. A lesson chosen by hand is never swapped for another. One booking for each paper. A slot is open, open with a few students to engage, over the limit (with the reason and what would work), or closed |
| Students | Reads the candidature list (.xlsx or .csv, X under a subject), and lists the students to engage by class and index |
| Share | Cards by group or student, print or PDF, mail merge file, calendar file, a message for parents |
| Settings | Caps, limits, windows, holiday rule, timetable swaps, the effect of each school date, the plan file, the change log |

## Where data sits

- Nothing leaves the device. The page may load only its own files, and there is no server.
- The candidature list is never stored. The plan keeps only how many students read each combination of subjects; class, index and any names stay in memory until the window closes. Names are not needed. Class and index still identify a student to anyone with a class list, so treat them as student data.
- Never commit a candidature list, a mail merge file or a staff list. This repo is public.
- There is no sign in and no live shared plan yet. The plan travels as a file: when one is added, the newest copy of each booking wins and cancelled bookings stay cancelled. "I am" switches what the page offers; it is not security. An IP Head is warned before changing another subject's booking, and any booking change can be undone for 12 seconds, but nothing is locked.

## Files

- `engine.js`: every rule, with no page in it. `app.js`: the pages. `sheet.js`: reads .xlsx and .csv. No libraries, no build step.
- `data/timetable-2027-s1.json`: when each subject is taught to each class group. No staff names. Made by `python3 exadmin/tools/timetable.py "<timetable pdf>" 2027-s1` (needs pdfplumber). Keep the PDF out of the repo: it names staff.
- `data/calendar-2027.json`: made from `parents/content/2027.json` by `node exadmin/tools/calendar.mjs`. Run it again when the school dates change.
- `reference/`: the 2026 timetable, for reference only. The app does not read it.

## Checks

`node exadmin/tools/check.mjs`. These are the rules, the data and the list reader.

`node exadmin/tools/walk.cjs`. The pages in a browser, as the exam admin and an IP Head on two devices and a phone. Needs Playwright.

Every line of both must say PASS before a push that touches this folder.
