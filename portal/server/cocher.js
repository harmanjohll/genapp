/* The one address that CoCher may read: GET /api/classes. A teacher's own browser asks, with the sign in that teacher already has here.
   So nobody gets more than they would see in this app, and the two apps share no password and no database.

     const { status, headers, body } = await classesFor({ origin, allowed, email, desk });

   origin   the Origin header of the request
   allowed  CoCher's address, such as https://name.example.gov.sg, from a setting of the server. While it is empty, this address does not exist
   email    who is signed in, from the session, exactly as for the desk. Empty when nobody is
   desk     the same desk as for the app itself. It decides what this person may have */
export async function classesFor({ origin, allowed, email, desk }) {
  const base = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin' }, say = (status, why, more) => ({ status, headers: { ...base, ...more }, body: JSON.stringify({ why }) });
  if (!allowed) return say(404, 'Not switched on.'); if (!/^https:\/\/[a-z0-9.-]+$|^http:\/\/localhost:\d+$/.test(allowed)) return say(500, 'The address of CoCher is not written correctly.'); if (origin !== allowed) return say(403, 'This request came from another website.');
  const open = { 'access-control-allow-origin': allowed, 'access-control-allow-credentials': 'true' }; if (!email) return say(401, 'Please sign in.', open);
  const r = await desk(email, { do: 'classes' }); return r.status === 200 ? { status: 200, headers: { ...base, ...open }, body: JSON.stringify(r.body.classes) } : say(r.status, r.body.why, open);
}
