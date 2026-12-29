# Notes for Claude

- The E21CC Log (`e21cclog/`) and Paths (`pathways/`) are separate apps: work on one never touches the other or needs its checks. The one shared fact is Beatty's subject offering, copied in `e21cclog/school/beatty.json` and `pathways/data/offer.json`, and written out for parents in the guides of `parents/content/2027.json`; change all three together.
- Name apps, never version numbers, in shared files (this one and the root `README.md`). Each app keeps its versions in its own log; a reader of one app should never meet another app's numbers.
- Paths lives in `pathways/`, opened by `pathways.html`. Read `pathways/README.md` and `PATHWAYS_VERSIONS.md` first, and build there.
  - Earlier builds are frozen in `legacy/`. `pathways2/` to `pathways5/` only forward.
- Leave `legacy/` untouched apart from keeping links working.
- Before every push that touches Paths, run `node pathways/tools/verify.mjs`. Every sweep must say PASS.
- The E21CC Log is in `e21cclog/`; read `e21cclog/README.md` and `e21cclog/BACKLOG.md` first. `e21cclog/next/` only forwards, and older versions are read only in `e21cclog/legacy/`. Its tests: `e21cclog/tests/run.sh`.
- `README.md` at the root lists every app and its address. Folders are live addresses: do not move or rename one without leaving a page that forwards.
- The leaders' course on AI (working title AI and Leadership 201) lives in `201/`. Read `201/CLAUDE.md` and `201/HANDOFF.md` first. It is separate from every other app. Its checks: `node 201/tools/check.mjs`.
- Beatty for Parents (first called the Parents' Space) lives in `parents/`. Read `parents/README.md` first. It is separate from every other app. Its checks: `node parents/tools/check.mjs`.
- Exam Admin lives in `exadmin/`. Read `exadmin/README.md` and `exadmin/HANDOFF.md` first. Its school dates are made from `parents/content/2027.json`: when that file changes, run `node exadmin/tools/calendar.mjs`. Never commit student data. Its checks: `node exadmin/tools/check.mjs` and `node exadmin/tools/walk.cjs`.
- Admin One-Stop lives in `portal/` (first called the Admin Portal), on made up data. Once Harman clears it, it goes into CoCher 3 in the pedagogies repository, for GitHub and Spaceship; do not change that repository before then. Paths and Beatty for Parents stay public on GitHub: it only links to them and sends nothing with the link. Read `portal/README.md` first. Never commit real staff or student data. Modules there share one set of tables; never give one its own lists or its own folder outside `portal/`. Its handoff to Spaceship is `portal/spaceship/`. Exam Admin's rules are in both `exadmin/engine.js` and `portal/exam/rules.js`: change both together. Its checks: `node portal/tools/check.mjs` and `node portal/tools/walk.cjs`.
