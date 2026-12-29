/* What each kind of value in data/structure.json looks like. The checker and the upload page use the same rules. */
export const date = v => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
export const kinds = {
  id: v => /^[A-Z]\d{3,}$/.test(v), text: () => true, codes: () => true, list: () => true, date, number: v => /^\d+$/.test(v),
  time: v => /^([01]\d|2[0-3]):[0-5]\d$/.test(v), email: v => /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(v), emails: v => v.split(';').every(x => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(x)), class: v => /^[1-5][AB]\d$/.test(v),
  cohorts: v => v.split(';').every(x => /^[1-5][AB]$/.test(x)), 'date and time': v => /^.{10}T\d\d:\d\d$/.test(v) && date(v.slice(0, 10)),
};
export const fits = (type, v) => type.startsWith('one of ') ? type.slice(7).split(', ').includes(v) : kinds[type](v);
