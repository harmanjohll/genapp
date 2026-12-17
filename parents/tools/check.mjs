// Checks for the Parents' Space content file. Run: node parents/tools/check.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const C = JSON.parse(readFileSync(fileURLToPath(new URL('../content/2026.json', import.meta.url)), 'utf8'));
const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
const isDate = s => /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(new Date(s));
const cats = ['exam', 'hbl', 'parents', 'learning', 'event', 'holiday', 'admin'];
C.events.forEach((e, i) => {
  ok(isDate(e.d), `event ${i}: bad date ${e.d}`); ok(!e.e || (isDate(e.e) && e.e >= e.d), `event ${i}: bad end ${e.e}`);
  ok(e.d.startsWith(String(C.meta.year)), `event ${i}: outside ${C.meta.year}`); ok(cats.includes(e.c), `event ${i}: kind ${e.c}`); ok(e.t, `event ${i}: no title`);
  ok(!e.lv || e.lv.every(n => n >= 1 && n <= 5), `event ${i}: levels`);
});
C.terms.forEach(t => { ok(isDate(t.start) && isDate(t.end) && t.start < t.end, `term ${t.id}: dates`); ok(t.message.length, `term ${t.id}: no message`); ok(t.focus.every(k => C.heart.some(h => h.k === k)), `term ${t.id}: focus`); });
const ids = [...C.terms.flatMap(t => t.actions.map(a => a.id)), ...C.tasks.map(t => t.id)];
ok(new Set(ids).size === ids.length, 'duplicate ids');
// House style: no hyphens or dashes in anything a parent reads.
const walk = (v, path) => {
  if (typeof v === 'string') { if (/[\u2013\u2014]/.test(v) || (/[A-Za-z]-[A-Za-z]/.test(v) && !/^https?:/.test(v))) bad.push(`house style, ${path}: "${v.slice(0, 70)}"`); }
  else if (v && typeof v === 'object') for (const [k, w] of Object.entries(v)) if (!['id', 'd', 'e', 'start', 'end', 'week1', 'updated', 'url'].includes(k)) walk(w, `${path}/${k}`);
};
walk(C, '');
if (bad.length) { console.log('FAIL\n' + bad.join('\n')); process.exit(1); }
console.log(`PASS: ${C.events.length} dates, ${C.terms.length} terms, ${C.tasks.length} quick answers, ${C.topics.length} topics, ${C.voices.length} voices`);
