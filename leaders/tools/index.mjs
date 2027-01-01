/* Writes content/index.json, the list of ideas and cases that the app opens with. Run it after changing the header, the length or the recall question of an idea, or after adding one:
     node leaders/tools/index.mjs
   The checks fail if it is out of date. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { entry } from '../md.js';
const at = p => new URL(`../content/${p}`, import.meta.url), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
export function build() {
  const order = ['change', 'spaces', 'partnerships', 'technology', 'people', 'self'], by = (a, b) => order.indexOf(a.strand) - order.indexOf(b.strand) || a.id.localeCompare(b.id);
  const ideas = readdirSync(at('ideas')).filter(f => f.endsWith('.md')).map(f => entry(f.slice(0, -3), readFileSync(at(`ideas/${f}`), 'utf8'))).sort(by);
  const cases = readdirSync(at('cases')).filter(f => f.endsWith('.json')).map(f => json(`cases/${f}`)).map(({ id, title, line, strand, plates, mins, kind, ideas, status }) => ({ id, title, line, strand, plates, mins, kind, ideas, status })).sort(by);
  return JSON.stringify({ ideas, cases }, null, 1) + '\n';
}
if (process.argv[1]?.endsWith('index.mjs')) { writeFileSync(at('index.json'), build()); console.log('content/index.json written'); }
