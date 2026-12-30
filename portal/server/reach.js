/* Which outside addresses can this server reach? For Master Admins, from Settings, Connection Check. A Teams message that sends itself needs one of these.
   The addresses are fixed here: the page cannot send one or change one. Each request carries nothing: no name, no cookie, no key, no parameter. Any answer counts as reached, even 401 or 404. */
export const PLACES = ['https://api.powerplatform.com/', 'https://graph.microsoft.com/v1.0/'];
export const reach = (ask = fetch) => Promise.all(PLACES.map(async place => {
  try { const r = await ask(place, { method: 'GET', redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(5000) }); r.body?.cancel?.().catch(() => {}); return { place, answer: r.status }; }
  catch (e) { return { place, why: String(e?.cause?.code ?? e?.name ?? 'No answer').slice(0, 60) }; }
}));
