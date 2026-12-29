/* Keeps loaded lists on this device, in the browser's own storage. Nothing is sent anywhere.
   A source answers read(table). One that can also be written to answers save, undo, clear and state.
   Spaceship's source will answer the same calls with its shared tables, and get the single changes (ops) rather than whole tables. */
const inStore = (mode, f) => new Promise((yes, no) => {
  const o = indexedDB.open('aos', 1); o.onupgradeneeded = () => o.result.createObjectStore('tables'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const d = o.result, x = d.transaction('tables', mode); let out; const end = (f, v) => () => { d.close(); f(v?.() ?? out); }; x.oncomplete = end(yes); x.onerror = x.onabort = end(no, () => x.error); f(x.objectStore('tables'), v => { out = v; }); };
});
/** base: the source underneath. keep: the tables that are the same for everyone, such as subjects and school weeks. They stay when a person starts with their own lists. */
export function onDevice(base, { keep = [], real = () => true } = {}) {
  let own; // what this device holds: '#fresh' when the made up people are gone, '#undo' for one step back
  const held = async () => own ??= await inStore('readonly', (s, out) => { const m = new Map(), c = s.openCursor(); c.onsuccess = () => { const k = c.result; if (k) { m.set(k.key, k.value); k.continue(); } else out(m); }; }).catch(() => new Map());
  const write = async m => { await inStore('readwrite', s => { s.clear(); for (const [k, v] of m) s.put(v, k); }); own = m; };
  return {
    async read(t) { const m = await held(); if (m.has(t)) return m.get(t); if (!m.has('#fresh')) return base.read(t); return keep.includes(t) ? (await base.read(t)).filter(real) : []; },
    state: async () => { const m = await held(); return { own: m.has('#fresh'), changed: [...m.keys()].some(k => k[0] !== '#'), undo: m.get('#undo')?.what ?? '' }; },
    /** What a person starts with when the made up people are left behind. */
    start: async () => Object.fromEntries(await Promise.all(keep.map(async t => [t, (await base.read(t)).filter(real)]))),
    /** tables: the tables as they are now. ops: what changed. fresh: start without the made up people. what: a few words for the undo button. */
    async save({ tables, ops, fresh, what }) {
      const m = await held(), next = new Map([...m].filter(([k]) => k !== '#undo')), before = new Map(next); if (fresh) next.set('#fresh', true);
      for (const t of new Set(ops.map(o => o.table))) next.set(t, tables[t]); next.set('#undo', { what, before }); await write(next);
    },
    async undo() { const u = (await held()).get('#undo'); if (u) await write(u.before); },
    clear: () => write(new Map()),
  };
}
