# School Leadership Development: handoff to Spaceship

Everything here is made up data or rules. It holds no real person. Nothing has been built on Spaceship yet.

## What it is

One app for the development of school leaders, in the South Zone: Principals, Vice Principals, and VPAs. They learn in the time they have, get ready for sessions, share with their own group or with everyone, and answer surveys that only the admin team for that survey reads. `README.md`, one folder up, says more.

## The one rule about structure

One app, one set of tables. Another group of leaders is another module in the same app, and never a second app. So is a course. Spaceship seals apps off from one another, so two apps could not share people or sessions.

## What to copy

Copy the whole `leaders/` folder, byte for byte. Do not publish `start.js`, `sample.js`, `sw.js` or `tools/`: they are for the trial and for the tests. In `index.html`, change `start.js` to `start.shared.js`. That is the only change a page needs.

The course on AI is in `content/courses/ai/`. One of its files, `survey.csv`, holds made up answers that people download in a task, so the server should send files of that kind as plain text or as `text/csv`.

Do not rewrite the pages in another framework. They have been tested as they are, and the tests come with them.

## What to build there

**1. One route.** `POST api/desk`, relative to the page.

```
import { makeDesk } from './server/desk.js';
const desk = makeDesk({ store, clusters, modules, owners: ['the first admin'] });
// email comes from the sign in, and never from the request
const { status, body } = await desk(email, requestBody);
```

`clusters` is the object of the same name in `content/schools.json`, and `modules` is the list in `content/modules.json`. `owners` is a setting of the app and never a line in the code.

**2. One store,** with three calls, as `server/memory.js` shows:

- `version()` gives a whole number.
- `load({ piece, only })` gives the version and the tables, read together. With `only`, a list of names, read those tables and no others: a room asks often, and it needs four. The table `pieces` holds shared files. Load its rows without the field `data`, except for the one row whose id is asked for. Otherwise every request would carry every file.
- `save({ version, ops, apart })` keeps the change in one transaction, and only if the version has not moved. If it has, it changes nothing and gives `false`. With `apart`, keep it even if the version has moved, and still move the version on by one: each of these is one person's own row, so 80 people can answer at the same moment without waiting for one another. The desk then tries again by itself. Each change in `ops` is one row: `{ table, put: row }` or `{ table, drop: id }`.

Pairs need no timer. The desk makes them with the first request after the day has come, in the same transaction.

**3. A room, which asks often.** Phones ask every two to three seconds where the room is, with the version they last saw. If nothing has changed, the desk calls `version()` alone and answers in about 30 characters. For 80 phones that is about 30 small requests a second while a session runs, and none on other days. Find out early whether Spaceship is content with that. If it is not, the number to change is in `views/room.js`, in `turn`: at five seconds a room still works. No open connection is needed.

**4. Nothing else.** No other route, no outside service, no AI. The page asks only its own server.

## Limits it already respects

- A request is under 100 KB. Files go in pieces of about 60 KB, up to 3 MB a file.
- A row is under 400 KB.
- The app's log must never hold an email, a request or an answer. Log only that something failed, and why.

## To find out first

1. What does the sign in give the app? It needs an email. If it gives something else, link that to a person once, through an invitation.
2. Does every school leader have an address that Spaceship accepts?
3. Who can open the database in Preview? Survey answers sit there with the person beside them, and so do choices in a room until it closes. The desk never gives them out, and a person with the database could still read them. Real people go in only after this has an answer that Harman is content with.

## The first day

1. The owner opens the app and signs up. They come straight in, as admin of the whole app.
2. Admin, People, Invite: say which leaders they are, and paste the addresses. Anyone invited in that role comes straight in. Then choose who runs each module, under Change beside their name. Anyone else waits for a yes.
3. Admin, Modules: open a module when its people are ready. The others say that they are being prepared.
4. Admin, Sessions: plan the first one. Admin, Surveys: What people need.
5. Admin, Pairs: open a round for a group when there are enough people, ten or more from several clusters.
6. Share the address. The app sends no messages of its own.
7. Before the first room with people in it, open a practice on the wifi of that place, and join it from a phone. Once rooms work there, `201/` in the repository genapp can become a page that forwards here.

## Tests

`node leaders/tools/check.mjs` needs nothing but Node. `node leaders/tools/shared.cjs` plays the first day, with an empty store and several people, and it is the one to compare with. On Spaceship, run the same story with made up people in an empty test space. Check above all that one person's notes never reach another, that what one group shares never reaches another group, that results never show before a survey has closed, and that nothing about a room goes out before it is shown.
