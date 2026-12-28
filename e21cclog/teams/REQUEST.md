# A request to school ICT: the E21CC Log in Teams

To copy into an email. The full steps are in `MICROSOFT.md`.

---

**Subject:** E21CC Log: two app registrations and two Teams apps

Dear colleagues,

We would like Beattyians to open their E21CC Log inside Teams, with their school account. Each student's log stays in that student's own OneDrive. There is no database, no server and no new password.

May I ask for your help with three things?

1. **Register two apps in Microsoft Entra**, one for students and one for teachers, both for our tenant only. The students' app asks for `User.Read` and `Files.ReadWrite`. The teachers' app asks for `User.Read` and `Files.ReadWrite.All`, so that a teacher can open what a student has shared with them. Both are delegated permissions: neither app can open anything that the person signed in cannot already open. Both need admin consent.
2. **Send me three IDs**: the tenant ID and the two application IDs. They are not secret, and there is no client secret to make.
3. **Upload two app packages in the Teams admin centre**, for one pilot class and its teacher only. The student package goes to the class and the teacher; the teacher package goes to the teacher alone.

The registrations take about 20 minutes and the upload about 15. We would then test together for about an hour, with one teacher account and one test student account, before any student uses it.

The steps, press by press: https://github.com/harmanjohll/genapp/blob/main/e21cclog/MICROSOFT.md
What the Log keeps and who can read it: https://harmanjohll.github.io/genapp/e21cclog/privacy.html

Two things I would like your advice on:
* Whether the wider permission for the teachers' app is acceptable, and whether the school or MOE needs to approve it first.
* Whether our tenant lets a student share a OneDrive file with a named teacher.

Thank you.

Regards,
Harman
