// Does each page read? (v0.50, audit 49, F51). An edit on GitHub goes live with no check run, and the screens leave
// out what they cannot read without a word. This names it, in plain words, with the same parsers the screens use:
// the knowledge checks, the toy problems, the pictures, the practice tasks, a Picture line on a slide, the schedule
// (v0.118) and the examples (v0.124). The review
// list shows it beside the page. The checks prove it finds nothing on the content as it stands, and finds a line
// broken on purpose in each format.

import { sections, fields, table } from './md.js';
import { parseDate, formatDate } from './schedule.js';
import { parseTimes } from './ics.js';
import { parseChecks } from './checks.js';
import { parseToys } from './toys.js';
import { parseDiagrams, SHAPES } from './diagrams.js';
import { parsePractice } from './practice.js';
import { parseExamples } from './examples.js';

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
        ? `"${sec.title}" did not read, so leaders do not see it: the ${id} drawing takes ${SHAPES[id]} parts under ### headings, and this has ${n}.`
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

// The schedule (v0.118): the page Harman is most likely to edit on his phone, once the dates are set. A date that does
// not read shows as Date to be set; a slip of the month moves a session ahead of the one above it; a step past 5 is
// dropped; and a time a calendar cannot read makes the session all day. Each is named here. A blank date, or a time
// with no number in it (such as all afternoon), is taken as meant.
function scheduleProblems(src) {
  const out = [];
  for (const sec of sections(src).list) {
    const rows = table(sec.body);
    if (!rows.length) continue;
    const where = `under "${sec.title}"`;
    if (!(fields(sec.body).code || '').replace(/[^A-Za-z0-9]/g, '')) out.push(`"${sec.title}" has no Code line, so leaders cannot choose this group. Please add one, such as Code: days.`);
    let latest = null;
    const names = new Set();
    for (const r of rows) {
      const name = r.session || 'A session';
      if (names.has(name)) out.push(`Two sessions ${where} are called ${name}. Calendars know each session by its name, so please name them apart.`);
      names.add(name);
      const raw = String(r.date || '').trim();
      const iso = parseDate(raw);
      if (raw && !iso) out.push(`${name}, ${where}, has the date "${raw}", which did not read, so leaders see Date to be set. Please write it like 9 Mar 2027.`);
      if (iso && latest && iso < latest.iso) out.push(`${name}, ${where}, falls on ${formatDate(iso)}, before ${latest.name} above it. Leaders see sessions by date, so please check the month.`);
      if (iso && (!latest || iso > latest.iso)) latest = { iso, name };
      const late = String(r.moves || '').split(/[,\s]+/).filter(Boolean).filter((n) => !/^[1-5]$/.test(n));
      if (late.length) out.push(`${name}, ${where}, names step ${late.join(' and ')} in its Steps column, so leaders do not see it there. Please use 1 to 5.`);
      const time = String(r.time || '').trim();
      if (/\d/.test(time) && !parseTimes(time)) out.push(`${name}, ${where}, has the time "${time}", which a calendar cannot read, so it shows the session as all day. Please write it like 8.30am to 4.30pm.`);
    }
  }
  return out;
}

// On a slide, a Picture line that names no drawing would show as plain words.
function deckProblems(src) {
  const pictures = [...String(src).matchAll(/^Picture:(.*)$/gm)]
    .filter((m) => !SHAPES[m[1].trim()])
    .map((m) => `The line "Picture:${m[1]}" names no picture, so it shows as words on the slide. Please use one of ${Object.keys(SHAPES).join(', ')}, in lower case.`);
  // A Before line belongs below its slide's Notes line (v0.131); above it, leaders would read it on the slide.
  const before = String(src).replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1)
    .filter((sl) => /^Before:/m.test(sl) && !/^Notes:[\s\S]*^Before:/m.test(sl))
    .map((sl) => `The slide "${((sl.match(/^##\s+(.+)$/m) || [])[1] || 'with no title').trim()}" has a Before line above its Notes line, so leaders see it on the slide. Please move it below Notes.`);
  return [...pictures, ...before];
}

// The examples (v0.124, audit 123, F110): each case on a step, with its sources linked and the date we checked them,
// since we never state an example we have not checked.
function examplesProblems(src) {
  const out = [];
  for (const x of parseExamples(src).list) {
    if (!(x.move >= 1 && x.move <= 5)) out.push(`"${x.title}" shows under no step: its Step line needs a number from 1 to 5.`);
    if (!/\]\(https:\/\//.test(x.sources || '')) out.push(`"${x.title}" does not link its sources, in its Sources line.`);
    if (!x.checked) out.push(`"${x.title}" does not say when we checked it, in its Checked line.`);
  }
  return out;
}

const BY = { checks: checksProblems, toys: toysProblems, diagrams: diagramsProblems, practice: practiceProblems, schedule: scheduleProblems, examples: examplesProblems };

// What in this page did not read, in plain words; an empty list when it all reads. The path is as the review list
// names it, such as toys or sessions/move3.
export function problemsIn(path, src) {
  if (src == null) return [];
  if (BY[path]) return BY[path](String(src).replace(/\r/g, ''));
  if (/^sessions\//.test(path)) return deckProblems(src);
  return [];
}
