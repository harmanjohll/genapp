/* A store in memory, for tests, and to show what a real one must do. On Spaceship the same five calls use the app's database.

     version()   a whole number: 0 before anything is saved, one more after every save
     load()      { version, tables: { staff: [rows], ... }, undo }     read together, so that no save falls in between
     save({ version, tables, ops, undo })
                 In one transaction: if the version is no longer this one, change nothing and answer false.
                 Otherwise keep the new rows, keep undo, add one to the version, and answer true.
                 tables holds every row of each table that changed. ops holds the same change as single rows; use whichever suits the database

   A large load arrives in pieces, because what stands in front of the server may refuse a large request. Two calls look after them. They are kept apart from the tables, and never change the version:
     hold(id, n, text)   keep piece n (0, 1, 2 ...) of the load called id. The next piece may reach another copy of the server, so keep it in the database, not in memory
     held(id)            the pieces of that load as a list, in order of n, and forget them. An empty list if there are none
   Pieces that nobody asked for hold names, so they must be deleted: after an hour at the latest */
export function memory() {
  let at = { version: 0, tables: {}, undo: null }; const pieces = new Map();
  return {
    version: async () => at.version, load: async () => structuredClone(at),
    save: async ({ version, tables, undo }) => { if (version !== at.version) return false; at = structuredClone({ version: version + 1, tables: { ...at.tables, ...tables }, undo }); return true; },
    hold: async (id, n, text) => { pieces.set(id, [...(pieces.get(id) ?? []).filter(x => x.n !== n), { n, text }]); },
    held: async id => { const all = (pieces.get(id) ?? []).sort((a, b) => a.n - b.n).map(x => x.text); pieces.delete(id); return all; },
  };
}
