# Co-Cher 3 for Beatty: questions only

Begin your reply with: "I read the Co-Cher step, version 3."

**Change nothing in this step.** Do not write, move or delete a file. Do not publish. Only look, and answer.

## What this is for
Versions 1 and 2 are done: Co-Cher has a card that opens Admin One-Stop, and My Classes reads a teacher's class lists from it.

Next, the pages Now, Week and Term should show the teacher's real day: timetable, relief, events and what matters. The Principal has decided that all of Admin One-Stop moves inside Co-Cher, with the one sign in that is already there. Both are built and tested on a copy. We need to know how your app is made before we write the step.

## Rules
- Look at the code only. Do not open or read any person's data.
- Write the names of settings, tables and files. Never write a value, a key, an email address or a person's name.
- If you do not know, write "I do not know". Do not guess.

## Questions
**The app**
1. Which framework and language is the server written in? Show the top two levels of the project's folders, names only.
2. In which folder are the files of `/cocher3/`? Are they sent as they are, or does a build step change them? Does this app also send other folders, such as `live/`, `cocher2/` or `app/`? Names only.
3. May we add a folder `cocher3/adminone/` with about 60 `.js`, `.css` and `.json` files, sent exactly as they are?

**The sign in**

4. Which file finds out who is signed in, and what does it give: an email address?
5. Can a page or a file of `/cocher3/` be opened without a sign in?
6. Whose addresses may sign in: only `@schools.gov.sg`, or others too?
7. How long does a sign in last? What does a request get when it has ended: a 401, or a sign in page?

**The database**

8. Does this app have a database on the server? If so, which kind, and which tables? Names only.
9. If it has none, can you add one, as in the starter?
10. Does Publish ever change or empty the published database?
11. Can you, the builder, read the published database? And the one in the Preview?

**Requests**

12. Can you add one route, `POST /api/desk`, that answers in JSON and gives a 401 in JSON to a person who is not signed in?
13. What is the largest request that the published app takes, and how long may one take?
14. How does the AI work here: which file calls it, and who holds the key?

**Outside addresses**

15. What is the Content Security Policy? Write it in full.
16. Which files does Co-Cher load from other websites, such as jsdelivr, sheetjs or Google Fonts? Can they be kept as copies in this app?

**People**

17. Is there anything in the code that says which schools use this app? Beatty is `bty`.
18. Does this app have a test space that is separate from the published app?

## Reply in this form
- The line at the top.
- The version in `js/v3/version.js`, and whether version 2 of this step is published.
- Answers 1 to 18, each in one to three lines.
- Last line: "I changed nothing."
