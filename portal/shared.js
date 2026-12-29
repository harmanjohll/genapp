/* The source for a place with a sign in, such as Spaceship: the shared tables, behind the server's desk (server/desk.js).
   It holds nothing and decides nothing. The server knows who is asking from the sign in, and sends only what that person may read. */
export function shared(address) {
  let last = {}, wait, at = () => undefined; const as = { get: () => { try { return sessionStorage.getItem('aos.as') ?? undefined; } catch { return undefined; } }, set: v => { try { sessionStorage.setItem('aos.as', v); } catch { /* private window */ } } };
  const ask = async (what, more) => {
    const r = await fetch(address ?? '', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ do: what, as: as.get(), at: at(), ...more }) }), body = await r.json().catch(() => ({})), desk = r.ok && body?.state;
    // detail: for whoever looks after the app. It holds no data, only where the page asked and what came back
    if (!desk) throw Object.assign(new Error(body?.why ?? `The server said ${r.status}`), { status: r.status, say: body?.why ?? 'The app could not reach its data. Please try again.', detail: `Answer ${r.status}${r.redirected ? ', sent on to another page' : ''}${r.ok ? ', but not from the desk' : ''}. Asked ${new URL(address, location.href).pathname}` }); last = body.state; return body;
  };
  return {
    shared: true,
    /** Tables asked for together travel together. */
    read(t) { if (!wait) { const names = new Set(); wait = { names, got: Promise.resolve().then(() => { wait = undefined; return ask('read', { tables: [...names] }); }) }; } wait.names.add(t); return wait.got.then(b => b.tables[t] ?? []); },
    state: async () => last, start: async () => ({}),
    write: ({ ops }) => ask('write', { ops }), save: ({ ops, what }) => ask('save', { ops, what }), undo: () => ask('undo'), clear: () => ask('clear'),
    /** Only for trying the app on made up people. The server ignores both for anyone else. */
    as: v => as.set(v), clock: f => { at = f; },
  };
}
