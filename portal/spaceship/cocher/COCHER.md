# Co-Cher 3 for Beatty: a link to Admin One-Stop, and class lists that fill themselves

Begin your reply with: "I read the Co-Cher step, version 2."

If you have already done version 1 of this step: copy the files in A again, check that B and C are in place, and run the tests in E.

## What this is for
Beatty has another app, Admin One-Stop. It holds the school's lists.
1. **The Admin page** becomes one card that opens Admin One-Stop. Beatty's old admin tools here are hidden.
2. **My Classes** shows a teacher the classes they teach, read from Admin One-Stop. The school's office loads the lists there. The teacher looks through the names here and taps one button.
3. **Full names of students are taken out before anything goes to the AI**, and put back in the answer. Real names will now arrive by themselves, so this must be in place first.

All three are for Beatty only: `currentSchoolId() === 'bty'`. Other schools must see no change.

## Rules
- Do not publish. The Principal does that.
- First tell me the version in `js/v3/version.js`. I expect 3.13.0. If yours is older, or a "find" text below is not there exactly once, stop and show me what is there. Do not guess.
- Paths below start from the folder of Co-Cher 3. If your folders have other names, use yours, and say so.
- Copy files exactly, byte for byte. Check each one against its SHA-256.
- Do not show the other app inside Co-Cher (no iframe). Do not copy its pages, its lists or its data. Do not connect to its database. Add nothing to its address.
- Hide only. Do not delete code or saved data. Other schools use them.
- Never put a real name of a student in your reply, in a test or in a file.

## A. Add these 3 files
| Put it at | Link | SHA-256 |
| --- | --- | --- |
| `js/utils/hide_names.js` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/spaceship/cocher/hide_names.js | `dd8939ef8d6db32c8569c9c599f432d31129c9a6213e509255d4bc3ce569cb38` |
| `js/utils/admin_one_stop.js` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/spaceship/cocher/admin_one_stop.js | `85010c33c0f183c5cff271d3317bce901d6bda07f72329367a958f68b68538f0` |
| `assets/admin_one_stop.svg` | https://raw.githubusercontent.com/harmanjohll/genapp/e7d55e8fc889b21fb8ff381002baef98c11ff04c/portal/spaceship/cocher_card.svg | `6d4463a7b043880dcbd5e1dceff5c68110ae0682ad8912a9e21a307b49bfe963` |

## B. Add one more file, with the address
`js/utils/admin_one_stop_address.js`, with this one line. The Principal gave you the address in the chat. It has no `/` at the end.

```text
export const ADMIN_ONE_STOP = 'THE ADDRESS FROM THE CHAT';
```

## C. Make these small changes
In each one, find the first text and put the second in its place. Numbers 8 to 10 have two of these each.

**1. `js/views/admin.js`: load the card**

```find
import { renderStudentFinder } from './student-finder.js';
```
```put
import { renderStudentFinder } from './student-finder.js';
import { beattyAdmin } from '../utils/admin_one_stop.js';
import { ADMIN_ONE_STOP } from '../utils/admin_one_stop_address.js';
```

**2. `js/views/admin.js`: show it at Beatty**

```find
export function render(container) {
  const events = Store.get('adminEvents') || [];
```
```put
export function render(container) {
  const events = Store.get('adminEvents') || [];
  if (currentSchoolId() === 'bty') return beattyAdmin(container, { url: ADMIN_ONE_STOP, picture: 'assets/admin_one_stop.svg', events: events.filter(e => !e.isSample), list: renderEventsList });
```

**3. `js/views/classes.js`: load the class lists**

```find
import { openStudentProfile } from '../components/student-profile.js';
```
```put
import { openStudentProfile } from '../components/student-profile.js';
import { currentSchoolId } from '../components/login.js';
import { classLists } from '../utils/admin_one_stop.js';
import { ADMIN_ONE_STOP } from '../utils/admin_one_stop_address.js';
```

**4. `js/views/classes.js`: a place for them**

```find
            Add Class
          </button>
        </div>

        ${classes.length === 0 ? `
```
```put
            Add Class
          </button>
        </div>

        <div id="aos-lists"></div>
        ${classes.length === 0 ? `
```

**5. `js/views/classes.js`: fill it at Beatty**

```find
  if (addBtn) addBtn.addEventListener('click', () => showAddClassModal());
```
```put
  if (addBtn) addBtn.addEventListener('click', () => showAddClassModal());
  if (currentSchoolId() === 'bty') classLists(container.querySelector('#aos-lists'), { url: ADMIN_ONE_STOP, done: () => renderList(container) });
```

**6. `js/api.js`: load the file that hides names**

```find
import { Store } from './state.js';
```
```put
import { Store, currentSchoolId } from './state.js';
import { hideNames } from './utils/hide_names.js';
```

**7. `js/api.js`: hide the names on the way out, and put them back on the way in**

```find
export async function sendChat(messages, options = {}) {
```
```put
export async function sendChat(messages, options = {}) {
  if (currentSchoolId() !== 'bty') return sendChatAsIs(messages, options);
  const names = hideNames();
  return names.show(await sendChatAsIs(names.hide(messages), { ...options, ...(options.systemPrompt && { systemPrompt: names.hide(options.systemPrompt) }) }));
}

async function sendChatAsIs(messages, options = {}) {
```

**8. `js/v3/start.js`: the words of the second step**

```find
s: 'From the school timetable in Student Finder, or add one by hand.'
```
```put
s: currentSchoolId() === 'bty' ? 'Your class lists come from Admin One-Stop. Check them, then add them.' : 'From the school timetable in Student Finder, or add one by hand.'
```

```find
import { Store } from '../state.js';
```
```put
import { Store, currentSchoolId } from '../state.js';
```

**9. `js/v3/places.js`: the words under Admin**

```find
desc: 'Find a teacher, Student Finder, forms and events', demo: 'admin'
```
```put
desc: currentSchoolId() === 'bty' ? 'Opens Admin One-Stop' : 'Find a teacher, Student Finder, forms and events', demo: 'admin'
```

```find
import { learningLogOpen } from '../views/learning-log.js';
```
```put
import { learningLogOpen } from '../views/learning-log.js';
import { currentSchoolId } from '../state.js';
```

**10. `js/components/student-profile.js`: who teaches a student**

```find
'<div class="sp-empty">Load the school timetable in Admin, Student Finder, to see who teaches them each subject.</div>'
```
```put
(currentSchoolId() === 'bty' ? '<div class="sp-empty">Look this student up in Admin One-Stop to see who teaches them each subject.</div>' : '<div class="sp-empty">Load the school timetable in Admin, Student Finder, to see who teaches them each subject.</div>')
```

```find
import { Store } from '../state.js';
```
```put
import { Store, currentSchoolId } from '../state.js';
```

## D. Your own set up
1. If Co-Cher has a Content Security Policy, add the address of Admin One-Stop to `connect-src`. Nothing else.
2. Raise `VERSION` in `js/v3/version.js`, add a note for teachers at the top of `NOTES`, and raise `CACHE` in `sw.js`, so that nobody sees an old copy.
3. Tell me the exact address of Co-Cher 3 once it is published, such as `https://name.on.spaceship.gov.sg`. Admin One-Stop must know it, or it will not answer.

## E. Test, with made up students only
1. Beatty, Admin page: only the card shows. It opens the address in a new tab. Student Finder, Quick Tools, Find a Teacher and New Event are not there.
2. Beatty, with an event planned before: it shows under "Your Earlier Events", opens, and can be finished. With none, that part is not there.
3. Beatty, My Classes, when Admin One-Stop does not answer: it asks the teacher to sign in there. Everything else on the page works.
4. Beatty, My Classes, with a made up answer in place of `/api/classes` (the form is in F): the classes are listed with their names. Untick one, then tap "These Are Right". The others are in My Classes, and doing it again adds nobody twice. A list whose `checked` is empty starts without a tick and with its names open; tick it, and it is added in the same way.
5. Beatty: put a made up class in My Classes, then use Suggest Grouping. In the browser's network panel, the question to the AI must have `Pupil-N1` and no names. The groups on the page must have the names.
6. Another school, such as OEPS: Admin, My Classes and Start Here are exactly as before.
7. A phone width of 390: nothing is cut off.
8. The browser's console: no errors.

## F. What Admin One-Stop answers
`GET /api/classes`, asked by the teacher's browser with their own sign in there. It holds only the classes that this teacher teaches.

```json
{
  "teacher": "Mdm Example",
  "waiting": 1,
  "lists": [
    { "id": "MA-3B1", "kind": "teaching", "name": "3B1 Mathematics G3", "subject": "Mathematics", "level": "Sec 3", "g": "G3", "checked": "2027-01-12T10:05",
      "students": [{ "id": "B0001", "name": "Made Up Student", "class": "3B1", "no": "1" }] }
  ]
}
```

`checked` is when the teacher said, in Admin One-Stop, that the list is right. It is empty when the list came from the school's file and the teacher has not looked at it yet. `waiting` is how many of the teacher's groups have no list at all.

## G. Reply in this form
- The version you found, and the new one.
- A: files copied, and whether every SHA-256 matched.
- C: changes 1 to 10, each done or not.
- D: what you did, and the address of Co-Cher 3.
- E: the result of each line, 1 to 8.
- Anything else you changed, or "nothing else".
- Last line: "Ready to publish", or what is still missing.
