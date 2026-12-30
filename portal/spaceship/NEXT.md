# Next step for Admin One-Stop on Spaceship

**Step 4, 30 December 2026.** Begin your reply with: "I read step 4 of 30 December 2026."

Steps 1 to 3 are done, and the app is published. If you have already done step 4, say so and stop.

## What happened
On the published app the sign in works: the code arrives and the page opens. Then the page asks `/api/desk` for the lists and is refused: "This request did not come from the app. Answer 403."

So the person was signed in, and `requireOwnPage` refused the app's own page. The likely cause is the one you found in the Preview on 29 December: the server in front of the app takes out `Sec-Fetch-Site` and changes `Host`. `DESK_ALLOWED_ORIGINS` is empty there, so nothing else could let the page in. Step 3 asked for this check to be tight, and did not allow for that server. The mistake was in step 3, not in your work.

## Rules for every step
- Do not publish. The Principal does that.
- Do not open, read, change or delete the lists in the app's database, and do not sign in as the owner on them. They are real. Tests run only in memory or in a new, empty test space.
- Write setting names in your reply, never their values. Do not write any person's address.
- Change nothing that is not named here. If something does not fit, stop and say what.

## A. Change the check in `requireOwnPage`
The person must be signed in, as now. The request must be a POST with the content type `application/json`. Then:

**Refuse** when any of these is true:
- `Sec-Fetch-Site` is there and is not `same-origin`;
- `Origin` is there and is not one of the app's own addresses, listed below;
- the content type is not `application/json`.

**Accept** everything else. The app's own addresses are:
- the host in `Host`;
- the host in `X-Forwarded-Host`, if it is there;
- the app's published address, the one shown beside the Publish button. Write it in a file that only the server reads, next to `desk-owners.txt`;
- what `DESK_ALLOWED_ORIGINS` holds, when it is set.

When `Sec-Fetch-Site` is `same-origin`, accept the request even if `Origin` has another host. The Preview needs this.

When neither `Sec-Fetch-Site` nor `Origin` arrives, accept the request. This is safe for one reason: a browser does not send `application/json` to another website unless that website first agrees with CORS headers. So check that no route of this app sends `Access-Control-Allow-Origin`. If one does, stop and say which.

## B. Make a refusal explain itself
When this check refuses a signed in person, add to `why` which headers arrived, in one short line: `Sec-Fetch-Site`, the host in `Origin`, `Host` and `X-Forwarded-Host`, each with its value or "missing". No email, no cookie, nothing else. The page already shows `why`. If the published app still refuses, one picture will then be enough to see the reason.

## C. Look for the same check elsewhere
Does any other route compare the address of the page with the address of the server, such as sign in, sign out or `signin-guard.js`? List them, and say what each does when `Host` is an inside name and `Sec-Fetch-Site` is missing. Fix only those that would refuse the app's own page.

## D. Test it behind a server like the real one
Build the app as it is published, on a new, empty test space, with `DESK_ALLOWED_ORIGINS` empty and a made up owner. Put a small server in front of it that changes `Host` to an inside name, and send signed in requests through it. Use a made up published address for the test.

| What the server in front does | Origin | Expected |
| --- | --- | --- |
| Takes out `Sec-Fetch-Site`, sends `X-Forwarded-Host` | the app | 200 |
| Takes out `Sec-Fetch-Site`, no `X-Forwarded-Host` | the app | 200 |
| Takes out `Sec-Fetch-Site` and `Origin` | none | 200 |
| Takes out nothing | the app | 200 |
| Takes out `Sec-Fetch-Site` | another website | 403 |
| Takes out `Sec-Fetch-Site` | another prototype on Spaceship | 403 |
| Takes out nothing, `Sec-Fetch-Site` is `same-site` or `cross-site` | another website | 403 |
| Content type `text/plain` | the app | refused |
| Not signed in | the app | 401 |

Then open the page itself in a browser through that server, signed in as the made up owner. It must show "Start Here. The app is empty."

Also run `tools/desk.mjs` in memory and on a new, empty test space: all 114 must pass. Open the Preview without signing in: it must show the sign in page. Delete the test spaces afterwards and put the right files back.

## E. Answer these. "I do not know" is a good answer
1. The first publish failed, and you fixed the install. What was wrong, and which files did you change?
2. The first sign in on the published app was slow. What does the app do on its first use, and what does it do each time the server starts again? Change nothing yet.

## F. Reply in this form
- The step you read.
- A and B: what you changed.
- C: the other routes, and what you did.
- D: the table with the result of each line, what the page showed, and how many desk tests passed.
- E1 and E2.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish again", or what is still missing.
