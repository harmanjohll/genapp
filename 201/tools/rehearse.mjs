// Rehearses the edits a maintainer is likeliest to make, on a copy, and runs every check on it (v0.151, audit 148, F133).
// Each audit led by the future maintainer runs both, so the next one can repeat them.
//
//   node 201/tools/rehearse.mjs dates      every session one week later in content/schedule.md
//   node 201/tools/rehearse.mjs approve    every page on the review list approved: its Status line deleted
//   node 201/tools/rehearse.mjs answer     every question waiting answered: its line taken off the review list (v0.158)
//   node 201/tools/rehearse.mjs dates approve answer     all three, one after the other
//
// The course itself is never touched: each edit goes into a fresh copy in the system's temporary folder, which is
// removed afterwards (add --keep to look inside it). The app should read each edit as Harman means it, so every check
// should still pass. A check that fails here, on an edit the app handles, borrows the course's own pages as its test
// case (decision 118): make it build its own.
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { APP } from './check/lib.mjs';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Each edit changes the copy's content folder and says what it did.
const EDITS = {
  dates(content) {
    const file = join(content, 'schedule.md');
    let moved = 0;
    const src = readFileSync(file, 'utf8').split('\n').map((line) => (!line.startsWith('|') ? line
      : line.replace(/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (20\d\d)\b/g, (all, d, m, y) => {
        const t = new Date(Date.UTC(Number(y), MONTHS.indexOf(m), Number(d) + 7));
        moved++;
        return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]} ${t.getUTCFullYear()}`;
      })));
    writeFileSync(file, src.join('\n'));
    return `moved ${moved} session dates one week later`;
  },
  approve(content) {
    const pages = readFileSync(join(content, 'review.md'), 'utf8').split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
    let approved = 0;
    for (const page of pages) {
      const file = join(content, page);
      if (!existsSync(file)) continue;
      const src = readFileSync(file, 'utf8');
      const at = src.search(/^## /m);
      const [head, body] = at < 0 ? [src, ''] : [src.slice(0, at), src.slice(at)];
      if (!/^Status:/m.test(head)) continue;
      writeFileSync(file, head.replace(/^Status:.*\n?/m, '') + body);
      approved++;
    }
    return `approved ${approved} of the ${pages.length} pages on the review list`;
  },
  // Once Harman answers a question, its line leaves content/review.md. Here every one has been answered.
  answer(content) {
    const file = join(content, 'review.md');
    const lines = readFileSync(file, 'utf8').split('\n');
    const kept = lines.filter((l) => !/^- New in v\d+\.\d+\.\s+.*\?/.test(l));
    writeFileSync(file, kept.join('\n'));
    return `answered ${lines.length - kept.length} questions waiting on the review list`;
  },
};

const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const keep = process.argv.includes('--keep');
if (!asked.length || asked.some((a) => !EDITS[a])) {
  console.log(`Say which edit to rehearse: ${Object.keys(EDITS).join(', ')}, or both.`);
  process.exit(2);
}

let failed = 0;
for (const name of asked) {
  const root = mkdtempSync(join(tmpdir(), `201-${name}-`));
  const copy = join(root, '201');
  // The checks' installed packages come too, since the checks serve some of them, such as axe, from inside the copy.
  cpSync(APP, copy, { recursive: true });
  console.log(`\n${name}: ${EDITS[name](join(copy, 'content'))}, in ${copy}. Running every check on the copy.`);
  const run = spawnSync(process.execPath, [join(copy, 'tools', 'check.mjs')], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const out = `${run.stdout || ''}${run.stderr || ''}`.split('\n');
  const fails = [];
  out.forEach((line, i) => {
    if (!line.startsWith('FAIL')) return;
    fails.push(line);
    for (let j = i + 1; j < out.length && /^\s/.test(out[j]); j++) fails.push(out[j]);
  });
  const last = out.filter(Boolean).pop() || 'no result';
  console.log(`${name}: ${last}`);
  if (fails.length) console.log(fails.join('\n'));
  if (run.status !== 0 || fails.length) failed++;
  if (keep) console.log(`${name}: the copy stays in ${copy}`);
  else rmSync(root, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
