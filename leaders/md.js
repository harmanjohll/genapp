/* Reads the Markdown that the ideas are written in. Only what they use: a header, sections, paragraphs, and lists. */
export function parse(text) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.replace(/\r/g, '')), head = {}, parts = {};
  for (const l of (m?.[1] ?? '').split('\n')) { const i = l.indexOf(':'); if (i > 0) head[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  for (const s of (m?.[2] ?? text).split(/^## /m).slice(1)) { const i = s.indexOf('\n'); parts[s.slice(0, i).trim().toLowerCase()] = s.slice(i + 1).trim(); }
  return { head, parts };
}
export const paras = t => (t ?? '').split(/\n\s*\n/).map(p => p.replace(/\n/g, ' ').trim()).filter(Boolean);
export const words = t => (t ?? '').split(/\s+/).filter(Boolean).length;
/** An honest number of minutes: read at about 200 words a minute, with a little room to think. */
export const minutes = t => Math.max(1, Math.round(words(t) / 200 + 0.4));
/** "4 | Do this" on each line, for the guide to a talk with a team. */
export const steps = t => (t ?? '').split('\n').map(l => /^- (\d+) \| (.+)$/.exec(l)).filter(Boolean).map(m => ({ mins: +m[1], text: m[2] }));
export const items = t => (t ?? '').split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).trim());
export const recall = t => ({ q: /^Q: (.+)$/m.exec(t ?? '')?.[1] ?? '', a: /^A: (.+)$/m.exec(t ?? '')?.[1] ?? '' });
/** What the lists need to know about an idea, without opening it. */
export function entry(id, text) {
  const { head, parts } = parse(text), team = steps(parts.together);
  return { id, title: head.title, line: head.line, strand: head.strand, plates: (head.plates ?? '').split(',').map(s => s.trim()).filter(Boolean), picture: head.picture ?? '', case: head.case ?? '', tool: head.tool ?? '', walk: head.walk ?? '', book: head.book ?? '', status: head.status ?? '',
    short: minutes(parts.nugget), long: minutes(`${parts.nugget} ${parts.read}`), team: team.reduce((n, s) => n + s.mins, 0), try: parts.try ?? '', recall: recall(parts.recall) };
}
