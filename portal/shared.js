/* The source for a place with a sign in, such as Spaceship: the shared tables, behind the server's desk (server/desk.js).
   It holds nothing and decides nothing. The server knows who is asking from the sign in, and sends only what that person may read. */
export function shared(address) {
  let last = {}, wait, at = () => undefined; const as = { get: () => { try { return sessionStorage.getItem('aos.as') ?? undefined; } catch { return undefined; } }, set: v => { try { sessionStorage.setItem('aos.as', v); } catch { /* private window */ } } };
  /* A load can be large, and what stands between the page and the server may refuse a large request. So it travels zipped, about a twentieth of the size, and in pieces.
     Spaceship's Preview refuses a request of about 100 KB. Another place may allow less, so a piece that is refused for its size is cut smaller and sent again */
  const zip = async x => { const b = new Uint8Array(await new Response(new Blob([JSON.stringify(x)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
  // the practice is joined in one tab at a time, and a new tab always starts on the real records
  const inside = { get: () => { try { return sessionStorage.getItem('aos.practice') === 'yes' || undefined; } catch { return undefined; } }, set: on => { try { if (on) sessionStorage.setItem('aos.practice', 'yes'); else sessionStorage.removeItem('aos.practice'); } catch { /* private window */ } } };
  // the owner may see the app as another member of staff. In this tab only, and CoCher’s pages in the same tab follow it
  const see = { get: () => { try { return sessionStorage.getItem('aos.see') || undefined; } catch { return undefined; } }, set: v => { try { if (v) sessionStorage.setItem('aos.see', v); else sessionStorage.removeItem('aos.see'); } catch { /* private window */ } } };
  const ask = async (what, more) => {
    const text = JSON.stringify({ do: what, as: as.get(), at: at(), practice: inside.get(), see: see.get(), ...more }), where = `Asked ${new URL(address ?? '', location.href).pathname}. Sent ${Math.ceil(text.length / 1000)} KB`;
    // detail: for whoever looks after the app. It holds no data, only where the page asked and what came back
    const fail = (say, detail, status, big) => Object.assign(new Error(say), { say, status, big, detail: `${detail}. ${where}` });
    const r = await fetch(address ?? '', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: text }).catch(() => { throw fail('The app could not reach its server. Check the connection, then try again.', 'No answer'); }), body = await r.json().catch(() => ({}));
    if (r.status === 410 && see.get()) { see.set(); if (what !== 'look') return ask(what, more); } // the person left, or somebody else signed in here
    if (!r.ok || !body?.state) throw fail(body?.why ?? 'The app could not reach its data. Please try again.', `Answer ${r.status}${r.redirected ? ', sent on to another page' : ''}${r.ok ? ', but not from the desk' : ''}`, r.status, !body?.why && (r.status === 413 || r.status === 403)); last = body.state; if (inside.get() && last.practice && !last.practice.in && what !== 'practice') inside.set(false); return body;
  };
  const load = async (ops, what) => {
    if (typeof CompressionStream !== 'function') return ask('save', { ops, what }); const z = await zip(ops);
    for (let size = 60000; ; size = Math.floor(size / 2)) try {
      if (z.length <= size) return await ask('save', { what, z }); const id = crypto.randomUUID(), of = Math.ceil(z.length / size);
      for (let n = 0; n < of; n++) await ask('part', { parts: { id, n, text: z.slice(n * size, (n + 1) * size) } }); return await ask('save', { what, parts: { id, of } });
    } catch (e) { if (!e.big || size < 5000) throw e; }
  };
  return {
    shared: true,
    /** Tables asked for together travel together. */
    read(t) { if (!wait) { const names = new Set(); wait = { names, got: Promise.resolve().then(() => { wait = undefined; return ask('read', { tables: [...names] }); }) }; } wait.names.add(t); return wait.got.then(b => b.tables[t] ?? []); },
    state: async () => last,
    /** The dates parents see, as this version of the app holds them, for whoever loads the school calendar. */
    start: async () => { try { return (await ask('start')).tables ?? {}; } catch { return {}; } },
    write: ({ ops }) => ask('write', { ops }), person: ({ ops, was }) => ask('person', { ops, was }), roster: q => ask('roster', q), live: ({ act, q }) => ask('live', { act, with: q }), check: () => ask('state'), seen: () => see.get() ?? '', look: async v => { see.set(v); if (v) await ask('look').catch(e => { see.set(); throw e; }); }, join: on => { inside.set(on); return ask('state'); }, rehearse: (what, date) => ask('practice', { what, date }), reach: async () => (await ask('reach')).reached, ai: () => last.ai ?? '', think: async (text, [date, time] = []) => (await ask('ask', { text, date, time })).reply, save: ({ ops, what }) => load(ops, what), undo: () => ask('undo'), clear: () => ask('clear'),
    /** Only for trying the app on made up people. The server ignores both for anyone else. */
    as: v => as.set(v), clock: f => { at = f; },
  };
}
