/* Makes the made up bookings in data/sample: Term 1, placed by the same rules the app uses. Run by sample.py --exam. */
import fs from 'node:fs';
import { open, table } from '../engine.js';
import { load, rowsOf, leads } from '../exam/kb.js';
import { draft, LEVELS } from '../exam/rules.js';
import { apply } from '../load.js';

const dir = new URL('../data/sample/', import.meta.url), S = JSON.parse(fs.readFileSync(new URL('../data/structure.json', import.meta.url), 'utf8')).tables, mine = ['assessments', 'assessment_sittings', 'assessment_papers', 'settings'];
const T = Object.fromEntries(Object.keys(S).filter(t => !mine.includes(t) && fs.existsSync(new URL(t + '.csv', dir))).map(t => [t, table(fs.readFileSync(new URL(t + '.csv', dir), 'utf8'))])), db = open(T), x = load(db, '2027-01-12'), all = [...x.all], made = [];
const lead = leads(db);
for (const c of [1, 2, 3, 4, 5]) { const r = draft(x.W, x.sets, all, c, 1); for (const b of r.made) { b.id = `WA1-${c}-${b.s}`; b.state = c === 5 ? 'draft' : 'booked'; b.by = lead.get(b.s) ?? ''; b.at = '2027-01-08T10:00'; b.det = c === 5 ? {} : Object.fromEntries(LEVELS.map(l => [l, { dur: '50', marks: '30', topics: '' }])); made.push(b); all.push(b); } if (r.missed.length) console.log(`Sec ${c}: no slot for ${r.missed.join(', ')}`); }
// Two are left out, so that there is something to book, and one waits for a decision
const left = new Set(['WA1-3-MA', 'WA1-2-EL']), keep = made.filter(b => !left.has(b.id)), out = apply(Object.fromEntries(mine.map(t => [t, []])), keep.flatMap(b => rowsOf(b, x.W.tt.times)), S);
const cell = v => /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
for (const t of mine) { const cols = S[t].columns.map(c => c.name); fs.writeFileSync(new URL(t + '.csv', dir), [cols.join(','), ...out[t].map(r => cols.map(c => cell(String(r[c] ?? ''))).join(','))].join('\n') + '\n'); console.log(t.padEnd(20), out[t].length); }
