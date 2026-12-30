/* The two addresses that CoCher may read. A teacher's own browser asks, with the sign in that teacher already has here.
   So nobody gets more than they would see in this app, and the two apps share no password and no database.

     GET /api/classes                   the class lists of this teacher
     GET /api/cocher?what=mine          their day, their timetable, and what matters today (feed.js says what is in it)
     GET /api/cocher?what=students      the subjects of the students they teach
     GET /api/cocher?what=staff         when colleagues teach, without email addresses

     const { status, headers, body } = await classesFor({ origin, allowed, email, desk });
     const { status, headers, body } = await cocherFor({ origin, allowed, email, desk, what });

   origin   the Origin header of the request
   allowed  CoCher's address, such as https://name.example.gov.sg, from a setting of the server. While it is empty, these addresses do not exist
   email    who is signed in, from the session, exactly as for the desk. Empty when nobody is
   what     the word after what= in the address
   desk     the same desk as for the app itself. It decides what this person may have */
async function answer({ origin, allowed, email, desk }, ask, pick) {
  const base = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' }, say = (status, why, more) => ({ status, headers: { ...base, ...more }, body: JSON.stringify({ why }) });
  if (!allowed) return say(404, 'Not switched on.'); if (!/^https:\/\/[a-z0-9.-]+$|^http:\/\/localhost:\d+$/.test(allowed)) return say(500, 'The address of CoCher is not written correctly.'); if (origin !== allowed) return say(403, 'This request came from another website.');
  const open = { 'access-control-allow-origin': allowed, 'access-control-allow-credentials': 'true' }; if (!email) return say(401, 'Please sign in.', open);
  const r = await desk(email, ask); return r.status === 200 ? { status: 200, headers: { ...base, ...open }, body: JSON.stringify(pick(r.body)) } : say(r.status, r.body.why, open);
}
export const classesFor = q => answer(q, { do: 'classes' }, b => b.classes);
export const cocherFor = q => answer(q, { do: 'teacher', what: String(q.what ?? '') }, b => b.answer);
