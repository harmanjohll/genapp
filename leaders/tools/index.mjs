/* Writes content/index.json, the list of ideas, cases, and the parts, slides and plans of courses, that the app opens with. Run it after changing the header, the length or the recall question of an idea, or after adding one:
     node leaders/tools/index.mjs
   The checks fail if it is out of date. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { entry } from '../md.js';
const at = p => new URL(`../content/${p}`, import.meta.url), json = p => JSON.parse(readFileSync(at(p), 'utf8'));
export function build() {
  const order = ['change', 'spaces', 'partnerships', 'technology', 'people', 'self'], by = (a, b) => order.indexOf(a.strand) - order.indexOf(b.strand) || a.id.localeCompare(b.id);
  const ideas = readdirSync(at('ideas')).filter(f => f.endsWith('.md')).map(f => entry(f.slice(0, -3), readFileSync(at(`ideas/${f}`), 'utf8'))).sort(by);
  const cases = readdirSync(at('cases')).filter(f => f.endsWith('.json')).map(f => json(`cases/${f}`)).map(({ id, title, line, strand, plates, mins, kind, ideas, status }) => ({ id, title, line, strand, plates, mins, kind, ideas, status })).sort(by);
  /* A course says which parts it has, and in what order. The list keeps one line for each */
  const courses = readdirSync(at('courses')).map(id => { const k = json(`courses/${id}/course.json`); return { id, strand: k.strand, plates: k.plates, parts: k.steps.flatMap((s, i) => ['short', 'more'].flatMap(w => s[w].map(p => { const x = json(`courses/${id}/${p}.json`); return { id: p, title: k.titles[p] ?? x.title, line: k.parts[p], kind: x.kind, mins: k.mins[x.kind], step: i + 1, ...(w === 'short' ? { core: 1 } : {}) }; }))), decks: (k.decks ?? []).map(d => { const x = json(`courses/${id}/deck-${d}.json`); return { id: d, title: x.title, ...(x.step ? { step: x.step } : {}), mins: x.mins, n: x.slides.length }; }), plans: k.decks ? json(`courses/${id}/plans.json`).map(({ id, title }) => ({ id, title })) : [] }; });
  const lines = a => `[\n${a.map(p => `   ${JSON.stringify(p)}`).join(',\n')}\n  ]`, list = courses.map(({ parts, decks, plans, ...k }) => `  ${JSON.stringify(k).slice(0, -1)},"parts":${lines(parts)},"decks":${lines(decks)},"plans":${lines(plans)}}`).join(',\n');
  return `${JSON.stringify({ ideas, cases }, null, 1).slice(0, -2)},\n "courses": [\n${list}\n ]\n}\n`;
}
if (process.argv[1]?.endsWith('index.mjs')) { writeFileSync(at('index.json'), build()); console.log('content/index.json written'); }
