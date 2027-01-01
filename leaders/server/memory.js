/* A store in memory. It shows what a real one must do, and the tests run on it. On Spaceship the same three calls use the app's database.

     version()                       a whole number: 0 before anything is saved, one more after every save
     load()                          { version, tables: { people: [rows], ... } }, read together, so that no save falls in between
     save({ version, tables, ops })  in one transaction: if the version is no longer this one, change nothing and answer false.
                                     Otherwise keep the new rows, add one to the version, and answer true.
                                     tables holds every row of each table that changed. ops holds the same change as single rows: use whichever suits the database */
export function memory(tables = {}) {
  let at = { version: 0, tables: structuredClone(tables) };
  return {
    version: async () => at.version,
    load: async () => structuredClone(at),
    save: async ({ version, tables }) => { if (version !== at.version) return false; at = structuredClone({ version: version + 1, tables: { ...at.tables, ...tables } }); return true; },
  };
}
