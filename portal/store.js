/* Keeps loaded lists on this device, in the browser's own storage. Nothing is sent anywhere.
   A source answers read(table). One that can also be written to answers save (a load), write (a change made in a module), undo, clear and state.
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
    state: async () => { const m = await held(); const mod = m.get('#made') ?? []; return { own: m.has('#fresh'), changed: [...m.keys()].some(k => k[0] !== '#' && !mod.includes(k)), kept: m.size > 0, undo: m.get('#undo')?.what ?? '' }; },
    /** What a person starts with when the made up people are left behind. */
    start: async () => Object.fromEntries(await Promise.all(keep.map(async t => [t, (await base.read(t)).filter(real)]))),
    /** tables: the tables as they are now. ops: what changed. fresh: start without the made up people. what: a few words for the undo button. */
    async save({ tables, ops, fresh, what }) {
      const m = await held(), next = new Map([...m].filter(([k]) => k !== '#undo')), before = new Map(next); if (fresh) { next.set('#fresh', true); for (const t of m.get('#made') ?? []) next.delete(t); next.delete('#made'); }
      for (const t of new Set(ops.map(o => o.table))) next.set(t, tables[t]); next.set('#undo', { what, before }); await write(next);
    },
    /** A change a module makes, such as a booking. It is not a load, so undoing the last load leaves it in place. */
    async write({ tables, ops }) {
      const m = await held(), next = new Map(m), u = m.get('#undo'), names = new Set(ops.map(o => o.table)); for (const t of names) next.set(t, tables[t]); next.set('#made', [...new Set([...(m.get('#made') ?? []), ...names])]);
      if (u) { const before = new Map(u.before); if (before.has('#fresh') === m.has('#fresh')) for (const t of names) before.set(t, tables[t]); next.set('#undo', { ...u, before }); } await write(next);
    },
    /** One person added, changed or marked as left. The last load can no longer be undone, because this came after it. */
    async person({ tables, ops }) { const m = await held(), next = new Map([...m].filter(([k]) => k !== '#undo')), names = new Set(ops.map(o => o.table)); for (const t of names) next.set(t, tables[t]); next.set('#made', [...new Set([...(m.get('#made') ?? []), ...names])]); await write(next); },
    async undo() { const u = (await held()).get('#undo'); if (u) await write(u.before); },
    clear: () => write(new Map()),
  };
}
