/* A store in memory. It shows what a real one must do, and the tests run on it. On Spaceship the same three calls use the app's database.

     version()                a whole number: 0 before anything is saved, one more after every save
     load({ piece })          { version, tables: { people: [rows], ... } }, read together, so that no save falls in between.
                              The table pieces holds the files that people share. Its rows come without their data, apart from the one row
                              whose id is asked for. Otherwise every request would carry every file
     save({ version, ops })   in one transaction: if the version is no longer this one, change nothing and answer false.
                              Otherwise make the changes, in order, add one to the version, and answer true.
                              Each change is { table, put: row } or { table, drop: id } */
export const light = (tables, piece = '') => ({ ...tables, pieces: (tables.pieces ?? []).map(({ data, ...row }) => (row.id === piece ? { ...row, data } : row)) });
export function change(tables, ops) {
  const t = { ...tables };
  for (const { table, put, drop } of ops) { const rows = [...(t[table] ?? [])], i = rows.findIndex(r => r.id === (put?.id ?? drop)); if (!put) { if (i >= 0) rows.splice(i, 1); } else if (i < 0) rows.push(put); else rows[i] = put; t[table] = rows; }
  return t;
}
export function memory(tables = {}) {
  let at = { version: 0, tables: structuredClone(tables) };
  return {
    version: async () => at.version,
    load: async ({ piece } = {}) => structuredClone({ version: at.version, tables: light(at.tables, piece) }),
    save: async ({ version, ops }) => { if (version !== at.version) return false; at = { version: version + 1, tables: change(at.tables, structuredClone(ops)) }; return true; },
  };
}
