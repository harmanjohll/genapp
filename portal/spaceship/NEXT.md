# Next step for Admin One-Stop on Spaceship

**Step 5, 30 December 2026.** Begin your reply with: "I read step 5 of 30 December 2026."

Steps 1 to 4 are done. The app is published, sign in works and the page opens. If you have already done step 5, say so and stop.

## What this step is for
Two things may come later: a Teams message to a teacher when a student comes late or leaves early, and an AI that reads a typed question. Both depend on what a published app is allowed to reach. This step only finds that out. It builds neither.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Answer these from Spaceship's own documents and from the code
"I do not know" is a good answer. For each one, say where you read it.
1. May the server of a **published** app send a request to an address outside Spaceship? Is there a list of allowed addresses, and who changes it?
2. Can the app keep one secret on the server, such as the address of a Power Automate flow, without writing it in the code? The guide says that the settings of a published app cannot be reached directly. What is the proper way?
3. Does Spaceship give an app an AI model to call, in the same way as it gives the email service? If so: which model, where does it run, and what class of data may go in?
4. Can the email service that sends the sign in code also send a short message to an address ending `@btyss.moe.edu.sg`? What are its limits?

## B. Add one small check, for the Master Admin only
In Settings, add a section named **Connection Check** with one button, **Check Connections**. Only a Master Admin sees it, and the server checks that again.

When it is pressed, the server sends one GET request to each of these two fixed addresses, and to nothing else:
- `https://api.powerplatform.com/`
- `https://graph.microsoft.com/v1.0/`

The addresses are written in the server's code. The page cannot send or change an address. The request carries no data, no cookie, no name, no key and no parameter. It does not follow a redirect, and it stops after 5 seconds.

For each address the page shows one line: "Reached, answer 401", with whatever number came back, or "Not reached", with the short reason. **Any answer at all counts as reached**, even 401, 403 or 404 from Microsoft. If a server of Spaceship's own refused the request, say so where you can tell the difference. Nothing is stored.

The same button must go through the `requireOwnPage` check of step 4.

## C. Test
- On a new, empty test space with a made up owner: the button shows two lines. A made up teacher does not see the section, and is refused when asking the server directly.
- With both addresses blocked in the test: two lines say "Not reached", and the page still works.
- `tools/desk.mjs` in memory and on a new, empty test space: all 114 must pass.
- Open the Preview without signing in: it must show the sign in page. Delete the test spaces afterwards.

## D. Reply in this form
- The step you read.
- A1 to A4, one short answer each, and where you read it.
- B: the files you changed.
- C: the result of each line.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
