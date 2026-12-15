// Does each page read? (v0.50, audit 49, F51). An edit on GitHub goes live with no check run, and the screens leave
// out what they cannot read without a word. This names it, in plain words, with the same parsers the screens use:
// the knowledge checks, the toy problems, the pictures, the practice tasks, and a Picture line on a slide. The review
// list shows it beside the page. The checks prove it finds nothing on the content as it stands, and finds a line
// broken on purpose in each format.

import { sections } from './md.js';
import { parseChecks } from './checks.js';
import { parseToys } from './toys.js';
import { parseDiagrams, SHAPES } from './diagrams.js';
import { parsePractice } from './practice.js';

const steps = (body) => body.split(/^###\s+/m).slice(1);
const first = (block) => block.split('\n')[0].trim();

function checksProblems(src) {
  const out = [];
  const { checks } = parseChecks(src);
  for (const sec of sections(src).list) {
    const move = Number((sec.title.match(/^(?:Step|Move)\s+(\d)\s*$/) || [])[1]) || 0;
    if (!move) { out.push(`"${sec.title}" did not read, so leaders do not see it. A check's heading is Step and its number, such as Step 2.`); continue; }
    const c = checks.find((x) => x.move === move);
    steps(sec.body).forEach((b, i) => {
      const options = b.split('\n').filter((l) => /^[-*]\s+\S/.test(l)).length;
      const answer = Number((b.match(/^Answer:\s*(.+)$/m) || [])[1]);
      if (options < 2) out.push(`Question ${i + 1} on step ${move} did not read: it needs at least two options, each a line starting with a dash.`);
      else if (!(answer >= 1 && answer <= options)) out.push(`Question ${i + 1} on step ${move} did not read: its Answer line needs a number from 1 to ${options}.`);
    });
    if (!c && !out.length) out.push(`The check on step ${move} did not read: it needs its questions under ### headings.`);
  }
  return out;
}

function toysProblems(src) {
  const out = [];
  const { toys } = parseToys(src);
  for (const sec of sections(src).list) {
    const t = toys.find((x) => x.title === sec.title);
    if (!t) { out.push(`"${sec.title}" did not read, so leaders do not see it. A toy problem needs an Id line in lower case, Kind: sort or Kind: flag, Bins for a sort, and at least two items under ### headings.`); continue; }
    steps(sec.body).forEach((b, i) => {
      if (t.kind === 'sort') {
        const g = Number((b.match(/^Goes:\s*(.+)$/m) || [])[1]);
        if (!(g >= 1 && g <= t.bins.length)) out.push(`Item ${i + 1} under "${sec.title}" did not read, so leaders do not see it: its Goes line needs a number from 1 to ${t.bins.length}.`);
      } else if (!/^(Fine|Change):\s*\S/m.test(b)) {
        out.push(`Line ${i + 1} under "${sec.title}" has no Fine: or Change: line, so it counts as fine, with no reason given.`);
      }
    });
  }
  return out;
}

function diagramsProblems(src) {
  const out = [];
  const { list } = parseDiagrams(src);
  for (const sec of sections(src).list) {
    const id = (sec.body.match(/^Id:\s*(.+)$/m) || [])[1]?.trim() || '';
    const n = steps(sec.body).length;
    if (!list.find((x) => x.title === sec.title)) {
      out.push(SHAPES[id]
        ? `"${sec.title}" did not read, so leaders do not see it: the ${id} drawing takes ${SHAPES[id]} steps under ### headings, and this has ${n}.`
        : `"${sec.title}" did not read, so leaders do not see it: its Id line needs one of ${Object.keys(SHAPES).join(', ')} or keeps.`);
      continue;
    }
    steps(sec.body).forEach((b, i) => { if (id !== 'keeps' && first(b).length > 22) out.push(`Step ${i + 1} of "${sec.title}" has a label of ${first(b).length} letters, too long for the picture; please keep it to 22.`); });
  }
  return out;
}

function practiceProblems(src) {
  const out = [];
  const { tasks } = parsePractice(src);
  for (const sec of sections(src).list) {
    const t = tasks.find((x) => x.title === sec.title);
    if (!t) { out.push(`"${sec.title}" did not read, so leaders do not see it: its first lines need Step and a number from 1 to 5.`); continue; }
    if (!t['safe data'] || !t['real work']) out.push(`"${sec.title}" does not name its safe data and where the real work goes, in its Safe data and Real work lines.`);
  }
  return out;
}

// On a slide, a Picture line that names no drawing would show as plain words.
function deckProblems(src) {
  return [...String(src).matchAll(/^Picture:(.*)$/gm)]
    .filter((m) => !SHAPES[m[1].trim()])
    .map((m) => `The line "Picture:${m[1]}" names no picture, so it shows as words on the slide. Please use one of ${Object.keys(SHAPES).join(', ')}, in lower case.`);
}

const BY = { checks: checksProblems, toys: toysProblems, diagrams: diagramsProblems, practice: practiceProblems };

// What in this page did not read, in plain words; an empty list when it all reads. The path is as the review list
// names it, such as toys or sessions/move3.
export function problemsIn(path, src) {
  if (src == null) return [];
  if (BY[path]) return BY[path](String(src).replace(/\r/g, ''));
  if (/^sessions\//.test(path)) return deckProblems(src);
  return [];
}
