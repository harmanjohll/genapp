// Checks for the 201 course app. Run before every push:
//   node 201/tools/check.mjs        (first time: npm install in 201/tools)
// Every line must say PASS. Exits 1 on any FAIL.
//
// 1. Writing rules in every Markdown file (HANDOFF.md excepted: it is Harman's brief, kept as written).
// 2. Every page, opened in a real browser at phone and desktop sizes:
//    writing rules on the text a person sees, structure, local links, the version in the footer,
//    tap target size, reflow at 320px, console errors, and an axe scan for WCAG 2.1 A and AA.
// 3. Flows, end to end: the journal, the slides, plans, practice, the calendar, the showcase, and a live room with 100 simulated phones on a local relay.
//    What Today loads before a tap stays under 250 KB, with the live room left until a live screen opens.
// 4. The QR codes scan, the calendar files read back with a separate reader, and the page's security policy blocks what it should.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { join, relative, extname, dirname, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const APP = resolve(HERE, '..');          // 201/
const REPO = resolve(APP, '..');          // genapp/
const SKIP_DIRS = new Set(['node_modules', 'out', '.git']);
const EXEMPT_MD = new Set(['HANDOFF.md']);
// The record counts five practice tasks, five checks, every toy problem, three plans and two showcase cards (v0.40).
const RECORD_OF = 5 + 5 + (readFileSync(join(APP, 'content/toys.md'), 'utf8').match(/^Kind: /gm) || []).length + 3 + 2;


const results = [];
const pass = (name) => results.push({ ok: true, name });
const fail = (name, detail) => results.push({ ok: false, name, detail });

// ---------- writing rules ----------

const DASHES = /[-‐‑‒–—―−]/;
const BANNED = [
  /\bdelv(e|es|ed|ing)\b/i, /\btapestr(y|ies)\b/i, /\bjourney(s|ed|ing)?\b/i, /\bunlock(s|ed|ing)?\b/i,
  /\bembark(s|ed|ing)?\b/i, /\bfork(s|ed|ing)?\b/i, /\bflap(s|ped|ping)?\b/i, /\bhonestly\b/i,
  /\bactually\b/i, /\bdiv(e|es|ed|ing)\b/i, /\bdove\b/i, /\blaunch(es|ed|ing)?\b/i, /\bgenuinely\b/i,
  /\bI hope this helps\b/i,
];
// A Markdown line that quotes the rules themselves ends with this marker.
const QUOTED = '<!-- rules: quoted -->';

function writingProblems(text) {
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    if (DASHES.test(line)) out.push(`dash or hyphen: "${clip(line)}"`);
    for (const re of BANNED) {
      const m = line.match(re);
      if (m) out.push(`banned word "${m[0]}": "${clip(line)}"`);
    }
  }
  return out;
}
const clip = (s) => (s.trim().length > 90 ? s.trim().slice(0, 87) + '...' : s.trim());

// The five steps were called moves until v0.69. Ids, addresses and file names keep move; words a leader reads never do.
const MOVE_WORD = /\b[Mm]oves? \d|\b[Mm]ove's\b|\bmove by move\b|\b(?:[Ff]ive|[Tt]he|[Tt]oday's|[Oo]ther|[Ee]ach|[Tt]his|[Ee]very|[Ii]ts|[Ww]hich|[Oo]ur|[Ff]irst|[Tt]hat|[Ww]hole|[Aa]) moves?\b(?! (?:on|in|into|to|from|along|over|up|out)\b)/;
function moveWords(text) {
  return text.split('\n').filter((line) => MOVE_WORD.test(line.replace(/#\/\S*|\bmoves\.md\b|\bmove\d\b|\bId: moves?\b/g, ''))).map((line) => `a step called a move: "${clip(line)}"`);
}

// Step means one of the five, and nothing else (v0.72): the 101's five actions put a tool live, a picture builds
// part by part, a plan has actions, and Today shows what to do next.
const OTHER_STEP = /\bstep by step\b|\ba step at a time\b|\bnext steps?\b|\bone step further\b|\bsteps (?:to ship|to get there|from the 101|from one file|from a live link|from step|under)\b|\b(?:[Ff]irst|[Ss]econd|[Tt]hird) step\b|\bstep through\b|\b[Ss]mall steps\b|\bYour steps\b|\b(?:[Ff]ive|[Ff]our|[Ss]ix) steps and\b/;
function otherSteps(text) {
  return text.split('\n').filter((line) => OTHER_STEP.test(line.replace(/#\/\S*/g, ''))).map((line) => `a step that is not one of the five: "${clip(line)}"`);
}

// One idea to a sentence (decision 63, audit 68, F61): no sentence a leader reads runs past 30 words.
// A table cell is its own sentence, and a field's name ("Why:") is not counted.
const SENTENCE_MAX = 30;
function longSentences(text, max = SENTENCE_MAX) {
  const out = [];
  for (const line of text.split('\n')) {
    for (const cell of line.split('|')) {
      for (const s of cell.replace(/^\s*[A-Z][\w ]{0,20}:\s+(?=\S)/, '').split(/(?<=[.?!]["”)]?)\s+(?=["“(]?[A-Z0-9])/)) {
        const n = (s.match(/\S+/g) || []).filter((w) => /[A-Za-z0-9]/.test(w)).length;
        if (n > max) out.push(`a sentence of ${n} words, past ${max}: "${clip(s)}"`);
      }
    }
  }
  return out;
}
// Every deck came under it in v0.73, the facilitator's notes included.

// Markdown to the words a reader sees: drop code, link targets, syntax.
function markdownText(src) {
  const lines = src.replace(/\r/g, '').split('\n');
  const out = [];
  let fence = false;
  let front = lines[0] === '---';
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    if (front) { if (i > 0 && line === '---') front = false; else if (i > 0) out.push(line.replace(/^[\w ]+:\s*/, '')); continue; }
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    if (fence) continue;
    if (line.includes(QUOTED)) continue;
    if (/^\s*([-*_]\s*){3,}$/.test(line)) continue;            // rule or slide break
    if (/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line)) continue; // table rule
    line = line
      .replace(/<!--.*?-->/g, '')
      .replace(/`[^`]*`/g, '')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/<https?:[^>]+>/g, '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/^\s*#{1,6}\s+/, '')
      .replace(/^\s*>\s?/, '')
      .replace(/^\s*([-*+]|\d+\.)\s+/, '');
    out.push(line);
  }
  return out.join('\n');
}

function walk(dir, ext, list = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, ext, list);
    else if (extname(name) === ext) list.push(p);
  }
  return list;
}

for (const file of [...walk(APP, '.md'), ...walk(join(APP, 'content'), '.csv')]) {
  const rel = relative(APP, file);
  if (EXEMPT_MD.has(rel)) continue;
  const raw = readFileSync(file, 'utf8');
  const problems = writingProblems(file.endsWith('.csv') ? raw : markdownText(raw));
  if (rel.startsWith('content/') && rel.endsWith('.md')) problems.push(...moveWords(markdownText(raw)), ...otherSteps(markdownText(raw)));
  if (rel.startsWith('content/') && rel.endsWith('.md') && !['content/README.md', 'content/review.md'].includes(rel)) problems.push(...longSentences(markdownText(raw)));
  if (problems.length) fail(`writing  ${rel}`, problems);
  else pass(`writing  ${rel}`);
}

// ---------- practice tasks: every one names its safe data, and sends the real work to Pair or AIBots ----------

{
  const bad = [];
  const src = readFileSync(join(APP, 'content/practice.md'), 'utf8');
  const tasks = src.split(/^## /m).slice(1);
  if (tasks.length < 5) bad.push(`${tasks.length} tasks, want one for each of the five steps`);
  for (const t of tasks) {
    const title = t.split('\n')[0].trim();
    const field = (k) => (t.match(new RegExp(`^${k}:\\s+(.+)$`, 'm')) || [])[1] || '';
    if (!/^[1-5]$/.test(field('Step'))) bad.push(`"${title}" has no step from 1 to 5`);
    if (!field('Safe data')) bad.push(`"${title}" does not name its safe data`);
    if (!/Pair or AIBots|AIBots/.test(field('Real work'))) bad.push(`"${title}" does not say the real work goes to Pair or AIBots`);
    if (/https?:/.test(field('Pairs with')) && !field('Checked')) bad.push(`"${title}" cites an outside source with no Checked date`);
    const file = field('File');
    if (file && !existsSync(join(APP, 'content', file))) bad.push(`"${title}" names a file that is not there: ${file}`);
    const further = t.split(/^###\s+Go further\s*$/m)[1];
    if (!further) bad.push(`"${title}" has no Go further part for a leader who finishes early (F27)`);
    else {
      if (!/^> \S/m.test(further)) bad.push(`"${title}": its Go further part has no prompt to copy`);
      if (!/made up|public/.test(further) || !/Pair or AIBots|AIBots/.test(further)) bad.push(`"${title}": its Go further part does not name its safe data (made up or public) and where the real version goes (Pair or AIBots)`);
    }
  }
  const moves = new Set(tasks.map((t) => (t.match(/^Step:\s+(\d)/m) || [])[1]));
  if (moves.size !== tasks.length) bad.push('two tasks share a move');
  if (bad.length) fail('practice every task names its data, and where the real work goes, and so does its Go further part', bad);
  else pass('practice every task names its data, and where the real work goes, and so does its Go further part');
}

// ---------- session slides: every task names its safe data, and where sensitive work goes ----------

{
  const bad = [];
  const { slideMinutes, inSentence } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  for (const [text, want] of [['Nearly six in ten', 'nearly six in ten'], ['A build that runs on made up data', 'a build that runs on made up data'], ['AI at work', 'AI at work'], ['I think so', 'I think so']]) {
    if (inSentence(text) !== want) bad.push(`"${text}" inside a sentence reads "${inSentence(text)}", want "${want}"`);
  }
  for (const [text, want] of [['5 minutes', 5], ['1 minute', 1], ['15 minutes.', 15], ['Five minutes', 0], ['90 minutes', 0], ['0 minutes', 0]]) {
    if (slideMinutes(text) !== want) bad.push(`"Time: ${text}" gives ${slideMinutes(text)}, want ${want}`);
  }
  // Every deck, the opening and the showcase as well as the moves (audit 28, F42).
  const deckFiles = readdirSync(join(APP, 'content/sessions')).filter((f) => /\.md$/.test(f) && f !== 'index.md');
  if (deckFiles.length < 8) bad.push(`only ${deckFiles.length} decks found`);
  let asks = 0;
  const asksIn = {};
  for (const file of deckFiles) {
    asksIn[file] = 0;
    const slides = readFileSync(join(APP, 'content/sessions', file), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1);
    slides.forEach((sl, i) => {
      const shown = sl.split(/^Notes:/m)[0];
      // Ask first (v0.29): two to six options, an Answer that names one of them, and something held back to show.
      const ask = shown.match(/^Ask first:[ \t]*\n((?:[ \t]*[-*][ \t]+.+\n?)+)/m);
      const answer = shown.match(/^Answer:\s*(.*)$/m);
      if (/^Ask first:/m.test(shown)) {
        asks++;
        asksIn[file]++;
        const options = ask ? ask[1].split('\n').filter((l) => l.trim()).length : 0;
        if (options < 2 || options > 6) bad.push(`${file}, slide ${i + 1}: Ask first has ${options} options; give two to six`);
        if (/^Poll:/m.test(shown)) bad.push(`${file}, slide ${i + 1}: a slide with Ask first cannot also have a Poll`);
        if (answer && !(/^\d+$/.test(answer[1].trim()) && Number(answer[1]) >= 1 && Number(answer[1]) <= options)) bad.push(`${file}, slide ${i + 1}: "Answer: ${answer[1]}" does not name one of the ${options} options`);
        const held = shown.slice(shown.search(/^Ask first:/m)).replace(/^Ask first:[ \t]*\n(?:[ \t]*[-*][ \t]+.+\n?)+/m, '').replace(/^Answer:.*$/m, '');
        if (!held.trim()) bad.push(`${file}, slide ${i + 1}: Ask first holds nothing back to show once the room has answered`);
      } else if (answer) bad.push(`${file}, slide ${i + 1}: an Answer line with no Ask first above it`);
      for (const [, t] of shown.matchAll(/^Time:\s*(.*)$/gm)) {
        if (!slideMinutes(t)) bad.push(`${file}, slide ${i + 1}: "Time: ${t}" is not a length the timer can use; write it like "Time: 5 minutes"`);
      }
      if (!/^Task:/m.test(shown)) return;
      if (!/\bpublic\b|made up/i.test(shown)) bad.push(`${file}, slide ${i + 1}: a task that does not say which data is safe`);
      if (!/Pair|AIBots/.test(shown)) bad.push(`${file}, slide ${i + 1}: a task that does not say sensitive work goes to Pair or AIBots`);
    });
  }
  if (asks < 8) bad.push(`${asks} Ask first slides, want at least 8`);
  // Every deck asks first at least once (v0.36, audit 35, F43), so a leader meets one in the first hour.
  for (const [file, k] of Object.entries(asksIn)) if (!k) bad.push(`${file} has no Ask first slide; every deck asks first at least once`);
  // From the last slide of a deck the console offers the next deck, and build time (v0.31); build time offers neither.
  const { carryOn, BUILD } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  const order = [...readFileSync(join(APP, 'content/sessions/index.md'), 'utf8').matchAll(/^- \[[^\]]+\]\(([a-z0-9]+)\.md\)/gm)].map((m) => ({ code: m[1] }));
  if (!order.some((d) => d.code === BUILD)) bad.push('the session index does not list the build time slides');
  for (const [i, d] of order.entries()) {
    const { next, build } = carryOn(order, d.code);
    const want = d.code === BUILD ? [null, null] : [order[i + 1]?.code || null, order[i + 1]?.code === BUILD ? null : BUILD];
    if ((next?.code || null) !== want[0] || (build?.code || null) !== want[1]) bad.push(`${d.code}: the last slide offers ${next?.code || 'no next deck'} and ${build?.code || 'no build time'}, want ${want[0] || 'no next deck'} and ${want[1] || 'no build time'}`);
  }
  if (bad.length) fail('slides   every task names its data, and where sensitive work goes; every Time line reads; every Ask first holds', bad);
  else pass('slides   every task names its data, and where sensitive work goes; every Time line reads; every Ask first holds');
}

// ---------- the review list: every page in content/ is on it once, with where it shows and when it is needed ----------

const REVIEW = (() => {
  const src = readFileSync(join(APP, 'content/review.md'), 'utf8').replace(/\r/g, '');
  const editAt = (src.match(/^Edit at:\s+(https:\/\/\S+\/)$/m) || [])[1] || '';
  const entries = src.split(/^## /m).slice(1).map((e) => {
    const path = e.split('\n')[0].trim();
    const field = (k) => (e.match(new RegExp(`^${k}:\\s+(.+)$`, 'm')) || [])[1] || '';
    const file = join(APP, 'content', path);
    const page = existsSync(file) ? readFileSync(file, 'utf8').replace(/\r/g, '') : '';
    return { path, needed: field('Needed'), shows: field('Shows at'), exists: !!page, draft: /^Status:.*provisional/im.test(page.split(/^## /m)[0]) };
  });
  return { editAt, entries };
})();

{
  const bad = [];
  if (!REVIEW.editAt) bad.push('content/review.md has no Edit at line, an https address ending in /');
  const listed = new Set();
  for (const e of REVIEW.entries) {
    if (listed.has(e.path)) bad.push(`${e.path} is listed twice`);
    listed.add(e.path);
    if (!e.exists) bad.push(`${e.path} is listed, but there is no such page`);
    if (!/^(first session|step [1-5]|day (30|60|90) showcase)$/i.test(e.needed)) bad.push(`${e.path}: Needed should be first session, step 1 to step 5, or day 30, 60 or 90 showcase`);
    if (!/^#\/[a-z0-9/]*$/.test(e.shows)) bad.push(`${e.path}: Shows at should be a screen in the app, like #/schedule`);
  }
  for (const file of walk(join(APP, 'content'), '.md')) {
    const rel = relative(join(APP, 'content'), file).split(sep).join('/');
    if (rel === 'README.md' || rel === 'review.md') continue;
    if (!listed.has(rel)) bad.push(`${rel} is not on the review list; please add it to content/review.md`);
  }
  if (bad.length) fail('review   every page is on the review list, with where it shows and when it is needed', bad);
  else pass('review   every page is on the review list, with where it shows and when it is needed');
}

// ---------- the run sheet: every session in the schedule finds its format there (v0.38, audit 35, F45) ----------

{
  const bad = [];
  const { formatKey } = await import(pathToFileURL(join(APP, 'assets/runsheet.js')).href);
  const cases = [['Day 1: steps 1 and 2', 'day1'], ['Day 1', 'day1'], ['Day 3: step 5', 'day3'], ['A coffee chat', 'chat'], ['Chat 2', 'chat'], ['Chat 1: opening', 'chat'], ['Chat 7: showcase, day 30', 'showcase'], ['Showcase, day 90', 'showcase'], ['A showcase', 'showcase']];
  for (const [name, want] of cases) if (formatKey(name) !== want) bad.push(`"${name}" reads as ${formatKey(name)}, want ${want}`);
  const keys = [...readFileSync(join(APP, 'content/runsheet.md'), 'utf8').replace(/\r/g, '').matchAll(/^## (.+)$/gm)].map((m) => formatKey(m[1]));
  if (new Set(keys).size !== keys.length) bad.push(`two run sheet sections read as the same format: ${keys.join(', ')}`);
  const sessions = [...readFileSync(join(APP, 'content/schedule.md'), 'utf8').replace(/\r/g, '').matchAll(/^\|([^|]+)\|/gm)].map((m) => m[1].trim()).filter((x) => x && x !== 'Session' && !/^-+$/.test(x));
  if (sessions.length < 10) bad.push(`read ${sessions.length} sessions from the schedule, want them all`);
  for (const x of sessions) if (!keys.includes(formatKey(x))) bad.push(`${x} has no section on the run sheet to open at (it reads as ${formatKey(x)})`);
  if (bad.length) fail('runsheet every session in the schedule opens at its own part of the run sheet', bad);
  else pass('runsheet every session in the schedule opens at its own part of the run sheet');
}

// ---------- knowledge checks: every question reads, with its answer, why, why not, and where we learn it (v0.39) ----------

{
  const bad = [];
  const { parseChecks, passMark, scoreOf, best } = await import(pathToFileURL(join(APP, 'assets/checks.js')).href);
  const src = readFileSync(join(APP, 'content/checks.md'), 'utf8').replace(/\r/g, '');
  const { checks } = parseChecks(src);
  if (!/^Pass mark:\s*\d+\s+of\s+\d+\s*$/m.test(src.split(/^## /m)[0])) bad.push('content/checks.md has no Pass mark line under its title, like "Pass mark: 4 of 5"');
  for (const n of [1, 2, 3, 4, 5]) if (!checks.some((c) => c.move === n)) bad.push(`there is no check for step ${n}`);
  const slidesIn = (deck) => (existsSync(join(APP, 'content/sessions', `${deck}.md`)) ? readFileSync(join(APP, 'content/sessions', `${deck}.md`), 'utf8').split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).length : 0);
  for (const sec of src.split(/^## /m).slice(1)) {
    const title = sec.split('\n')[0].trim();
    const raw = (sec.match(/^### /gm) || []).length;
    const c = checks.find((x) => `Step ${x.move}` === title);
    if (!c) { bad.push(`"## ${title}" is not a step's check; name it like "## Step 1", with its questions under ### headings`); continue; }
    if (c.questions.length !== raw) bad.push(`${title}: ${raw - c.questions.length} of ${raw} questions do not read; each needs two to six options as bullets, and an Answer line naming one of them`);
    if (raw < 4) bad.push(`${title}: ${raw} questions; give at least four`);
    c.questions.forEach((q, i) => {
      const at = `${title}, question ${i + 1}`;
      if (q.options.length > 6) bad.push(`${at}: ${q.options.length} options; give two to six`);
      if (!q.why) bad.push(`${at}: no Why line, to say why the answer is right`);
      q.options.forEach((o, k) => {
        if (k !== q.answer && !o.whyNot) bad.push(`${at}: option ${k + 1} has no Why not line under it`);
        if (k === q.answer && o.whyNot) bad.push(`${at}: the answer, option ${k + 1}, has a Why not line`);
      });
      if (new Set(q.options.map((o) => o.text.toLowerCase())).size !== q.options.length) bad.push(`${at}: two options read the same`);
      const slide = q.taught.match(/^#\/slides\/([a-z0-9]+)\/(\d+)$/);
      const page = q.taught.match(/^#\/read\/([a-z0-9_/]+)$/);
      if (!q.taught) bad.push(`${at}: no Taught in line naming where we learn it, like #/slides/move1/5`);
      else if (slide && !(Number(slide[2]) >= 1 && Number(slide[2]) <= slidesIn(slide[1]))) bad.push(`${at}: Taught in ${q.taught}, a slide that is not there`);
      else if (page && !existsSync(join(APP, 'content', `${page[1]}.md`))) bad.push(`${at}: Taught in ${q.taught}, a page that is not there`);
      else if (!slide && !page && !/^#\/(examples|practice)\/move[1-5]$/.test(q.taught)) bad.push(`${at}: Taught in ${q.taught}; name a slide, a page, or a step's examples or practice`);
    });
    if (c.questions.length) {
      const right = c.questions.map((q) => q.answer);
      if (scoreOf(c, right) !== c.questions.length) bad.push(`${title}: every right answer scores ${scoreOf(c, right)}, want ${c.questions.length}`);
      if (scoreOf(c, right.map((a, i) => (i ? a : (a + 1) % c.questions[0].options.length))) !== c.questions.length - 1) bad.push(`${title}: one wrong answer does not cost one mark`);
    }
  }
  // Four fifths of five is four; of four, rounded up, it is four; three fifths of five is three.
  if (passMark(0.8, 5) !== 4 || passMark(0.8, 4) !== 4 || passMark(0.6, 5) !== 3 || passMark(1, 5) !== 5) bad.push('the pass mark does not round up to a whole question');
  const b = best([{ at: '1', score: 3, of: 5 }, { at: '2', score: 4, of: 5 }, { at: '3', score: 4, of: 5 }, { at: '4', score: 2, of: 5 }]);
  if (!b || b.at !== '2') bad.push(`the best try is ${JSON.stringify(b)}, want the first 4 of 5`);
  if (bad.length) fail('checks   every question reads, with its answer, why, a why not for each wrong option, and where we learn it', bad);
  else pass('checks   every question reads, with its answer, why, a why not for each wrong option, and where we learn it');
}

// ---------- toy problems: every item reads, with its answer and why, and every toy says where we learn it (v0.41) ----------

{
  const bad = [];
  const { parseToys, toyScore } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
  const src = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '');
  const { toys } = parseToys(src);
  if (!/^Pass mark:\s*\d+\s+of\s+\d+\s*$/m.test(src.split(/^## /m)[0])) bad.push('content/toys.md has no Pass mark line under its title, like "Pass mark: 4 of 5"');
  const slidesIn = (deck) => (existsSync(join(APP, 'content/sessions', `${deck}.md`)) ? readFileSync(join(APP, 'content/sessions', `${deck}.md`), 'utf8').split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).length : 0);
  const ids = new Set();
  for (const sec of src.split(/^## /m).slice(1)) {
    const title = sec.split('\n')[0].trim();
    const raw = (sec.match(/^### /gm) || []).length;
    const t = toys.find((x) => x.title === title);
    if (!t) { bad.push(`"## ${title}" does not read as a toy problem; it needs an Id line, Kind: sort or Kind: flag, Bins for a sort, and its items under ### headings`); continue; }
    if (ids.has(t.id)) bad.push(`${title}: the Id ${t.id} is used twice`);
    ids.add(t.id);
    if (t.items.length !== raw) bad.push(`${title}: ${raw - t.items.length} of ${raw} items do not read; each sort item needs a Goes line naming a bin, counted from 1`);
    if (raw < 5 || raw > 20) bad.push(`${title}: ${raw} items; give five to twenty`);
    if (!(t.move >= 1 && t.move <= 5)) bad.push(`${title}: no Move line naming its move, 1 to 5`);
    if (!/made up|public|Pair or AIBots/.test(t.lede)) bad.push(`${title}: its opening does not name the data it uses (made up or public) or where sensitive work goes (Pair or AIBots)`);
    const slide = t.taught.match(/^#\/slides\/([a-z0-9]+)\/(\d+)$/);
    if (!slide) bad.push(`${title}: no Taught in line naming the slide where we learn it, like #/slides/move1/5`);
    else if (!(Number(slide[2]) >= 1 && Number(slide[2]) <= slidesIn(slide[1]))) bad.push(`${title}: Taught in ${t.taught}, a slide that is not there`);
    t.items.forEach((it, i) => { if (!it.why) bad.push(`${title}, item ${i + 1}: no ${t.kind === 'flag' ? 'reason after Fine: or Change:' : 'Why line'}`); });
    if (t.kind === 'sort') t.bins.forEach((b, j) => { if (!t.items.some((it) => it.answer === j)) bad.push(`${title}: nothing goes under ${b}`); });
    if (t.kind === 'flag') {
      const lines = sec.split(/^### /m).slice(1);
      lines.forEach((l, i) => { if (!/^(Fine|Change):\s*\S/m.test(l)) bad.push(`${title}, line ${i + 1}: say Fine: or Change:, with why`); });
      if (!t.items.some((it) => it.answer === 1) || !t.items.some((it) => it.answer === 0)) bad.push(`${title}: a flag needs some lines to change and some that are fine`);
      if (!/^Lines:\s*\S/m.test(sec.split(/^### /m)[0])) bad.push(`${title}: no Lines line naming what we read, such as Lines: The letter`);
    }
    const right = t.items.map((it) => it.answer);
    if (toyScore(t, right) !== t.items.length) bad.push(`${title}: every right answer scores ${toyScore(t, right)}, want ${t.items.length}`);
    if (toyScore(t, right.map((a, i) => (i ? a : (a + 1) % t.bins.length))) !== t.items.length - 1) bad.push(`${title}: one wrong answer does not cost one mark`);
  }
  if (!toys.length) bad.push('content/toys.md holds no toy problem');
  {
    const { parseMoves } = await import(pathToFileURL(join(APP, 'assets/schedule.js')).href);
    const moves = parseMoves(readFileSync(join(APP, 'content/moves.md'), 'utf8'));
    const labelled = (await import(pathToFileURL(join(APP, 'assets/toys.js')).href)).parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8'), moves).toys;
    const seen = new Set();
    for (const t of labelled) {
      if (!t.name) bad.push(`${t.id} has no Name line, the short name in the index`);
      else if (t.name.length > 28) bad.push(`${t.id}: its name, "${t.name}", runs past 28 characters`);
      if (!/^[A-Z][1-9]$|^[1-5]\.[1-9]$/.test(t.label || '')) bad.push(`${t.id} is labelled "${t.label}", want a letter and a number, such as R1`);
      if (seen.has(t.label)) bad.push(`two toy problems are labelled ${t.label}`);
      seen.add(t.label);
      const word = moves[t.move] && moves[t.move].name;
      if (word && (t.label || '')[0] !== word[0].toUpperCase()) bad.push(`${t.id} is labelled ${t.label}, but its step is ${word}`);
    }
    for (const n of Object.keys(moves)) {
      const mine = labelled.filter((t) => t.move === Number(n));
      const at = mine.map((t) => Number((t.taught.match(/\/(\d+)$/) || [])[1]) || 99);
      if (mine.some((t, k) => !t.label.endsWith(String(k + 1))) || at.some((x, i) => i && x < at[i - 1])) bad.push(`step ${n}'s toy problems run ${mine.map((x) => x.label).join(', ')}, not in the order of its slides`);
    }
  }
  if (bad.length) fail('toys     every toy problem reads, with its answers, why, its data, and where we learn it', bad);
  else pass(`toys     every toy problem reads, with its answers, why, its data, where we learn it, a label and a name: ${toys.length} problems`);
}

// ---------- the room points to the checks (v0.57, audit 56, F55) ----------

{
  const bad = [];
  const build = readFileSync(join(APP, 'content/sessions/build.md'), 'utf8').split(/^---[ \t]*$/m).filter((x) => x.trim());
  const last = build[build.length - 1] || '';
  const shown = last.split(/^Notes:/m)[0];
  if (!/knowledge check/.test(shown) || !/\bToday\b/.test(shown)) bad.push("build time's last slide does not point the room to Today's next steps and the knowledge checks");
  if (!/^Notes:.*\baloud\b/m.test(last)) bad.push("build time's last slide has no note asking the facilitator to say it aloud");
  for (const part of readFileSync(join(APP, 'content/runsheet.md'), 'utf8').split(/^## /m).slice(1)) {
    const head = part.split('\n')[0].trim();
    if (!/^(Day \d|A coffee chat)/.test(head)) continue;
    const rows = part.split('\n').filter((l) => l.startsWith('|') && /Build time slides? (9 and )?10/.test(l));
    if (!rows.length || !rows.every((l) => /knowledge check/.test(l))) bad.push(`the run sheet's ${head} does not close with the knowledge checks`);
  }
  if (bad.length) fail('room     every session closes by pointing to the checks', bad);
  else pass('room     every session closes by pointing to the checks');
}

// ---------- published writing has its names taken out, and a Pages site is open whatever the repository (v0.64, audit 63, F58, F59) ----------

{
  const bad = [];
  const read = (f) => readFileSync(join(APP, 'content', f), 'utf8').replace(/\r/g, '');
  const part = (src, cut, title) => src.split(cut).find((s) => s.startsWith(title)) || '';
  const NAMES = /names? (of [^.]*?)?taken out|take (the )?names out|names out/i;
  const places = [
    ['move 2, slide 8', read('sessions/move2.md').split(/^---[ \t]*$/m).find((s) => /^## Let's teach it our own voice$/m.test(s)) || ''],
    ['the voice picture', part(read('diagrams.md'), /^## /m, 'How do we teach it our own voice?')],
    ['the voice toy problem', part(read('toys.md'), /^## /m, 'Did the draft keep our voice?')],
    ["move 2's voice question", part(read('checks.md'), /^### /m, 'We want a general AI tool to learn our own voice')],
  ];
  for (const [where, text] of places) {
    if (!text) bad.push(`${where} is not there; if it moved, point this check at it`);
    else if (!NAMES.test(text)) bad.push(`${where} asks for published writing without taking the names out first (audit 63, F58)`);
  }
  const priv = part(part(read('toys.md'), /^## /m, 'What would we fix before we share the link?'), /^### /m, 'The repository was set to Private');
  if (!/open to anyone/.test(priv)) bad.push('the broken tool problem no longer says a Pages site is open to anyone whatever the repository (audit 63, F59)');
  if (!/private repository/.test(part(read('diagrams.md'), /^## /m, 'How do we put a tool live?'))) bad.push('the five steps to a live link no longer say a private repository leaves the page open to anyone (audit 63, F59)');
  if (bad.length) fail('data     published writing loses its names first, and a Pages site is open whatever the repository', bad);
  else pass('data     published writing loses its names first, and a Pages site is open whatever the repository');
}

// ---------- the review list names what did not read: nothing now, and a line broken on purpose in each format (v0.50) ----------

{
  const bad = [];
  const { problemsIn } = await import(pathToFileURL(join(APP, 'assets/lint.js')).href);
  const read = (p) => readFileSync(join(APP, 'content', `${p}.md`), 'utf8');
  const paths = ['checks', 'toys', 'diagrams', 'practice', ...readdirSync(join(APP, 'content/sessions')).filter((f) => f.endsWith('.md')).map((f) => `sessions/${f.replace(/\.md$/, '')}`)];
  for (const p of paths) for (const x of problemsIn(p, read(p))) bad.push(`content/${p}.md: ${x}`);
  const broken = [
    ['toys', read('toys').replace(/^Goes: 2$/m, 'Goes: 9'), /^Item \d+ under "Where does it go\?" did not read/],
    ['toys', read('toys').replace(/^Id: draft$/m, 'Id: Draft'), /^"What would we change before it goes out\?" did not read/],
    ['checks', read('checks').replace(/^Answer: \d$/m, 'Answer: 9'), /^Question 1 on step 1 did not read: its Answer line/],
    ['diagrams', read('diagrams').replace(/^### Plan\n[^\n]*\n/m, ''), /takes 6 parts under ### headings, and this has 5/],
    ['practice', read('practice').replace(/^Step: 1$/m, 'Stpe: 1'), /^"Spar with a draft before it goes out" did not read/],
    ['sessions/move3', read('sessions/move3').replace('Picture: loop', 'Picture: Loop'), /^The line "Picture: Loop" names no picture/],
  ];
  for (const [p, src, want] of broken) {
    const got = problemsIn(p, src);
    if (got.length !== 1 || !want.test(got[0])) bad.push(`a line broken on purpose in content/${p}.md reads as ${JSON.stringify(got)}`);
  }
  if (bad.length) fail('reads    every page reads, and a line that does not is named in plain words', bad);
  else pass(`reads    every page reads, and a line that does not is named in plain words: ${paths.length} pages, ${broken.length} breaks found`);
}

// ---------- how a change goes live: MAINTAIN.md names every part of the app, and the release script reads (v0.51, audit 49, F52) ----------

{
  const bad = [];
  const maintain = readFileSync(join(APP, 'MAINTAIN.md'), 'utf8');
  for (const n of readdirSync(APP).filter((x) => !x.startsWith('.') && x !== 'MAINTAIN.md' && !SKIP_DIRS.has(x))) {
    if (!maintain.includes('`' + n)) bad.push(`MAINTAIN.md does not say what ${n} holds`);
  }
  const shipPath = join(APP, 'tools/ship.sh');
  const ship = existsSync(shipPath) ? readFileSync(shipPath, 'utf8') : '';
  if (!ship) bad.push('tools/ship.sh is missing');
  else {
    if (!(statSync(shipPath).mode & 0o111)) bad.push('tools/ship.sh cannot be run: it is not marked executable');
    const { spawnSync } = await import('node:child_process');
    const syntax = spawnSync('bash', ['-n', shipPath], { encoding: 'utf8' });
    if (syntax.status !== 0) bad.push(`tools/ship.sh does not parse: ${syntax.stderr.trim()}`);
    const guard = (args, want) => {
      const r = spawnSync('bash', [shipPath, ...args], { encoding: 'utf8', cwd: APP });
      if (r.status === 0 || !want.test(r.stdout + r.stderr)) bad.push(`tools/ship.sh ${JSON.stringify(args)} should stop with ${want}, and said "${(r.stdout + r.stderr).trim()}"`);
    };
    guard([], /Please give a title for the pull request/);
    guard(['A title'], /Please give a file that holds the pull request description/);
    guard(['A title', join(APP, 'no such notes.md')], /There is no file at /);
    // The script reads the footer and the last line of this suite; both must keep the shape it looks for.
    const footer = readFileSync(join(APP, 'index.html'), 'utf8');
    if (!/<span data-version>\d+\.\d+<\/span>/.test(footer)) bad.push('the footer in index.html no longer has the <span data-version> the release script looks for');
    if (!ship.includes('<span data-version>$VER</span>') || !ship.includes('data-version>$VER<')) bad.push('tools/ship.sh no longer looks for the footer version');
    if (!ship.includes('node 201/tools/check.mjs') || !ship.includes('"All "*" PASS"')) bad.push('tools/ship.sh no longer runs these checks, or reads their last line');
    for (const w of ['CHECKED=1', 'RESET=1', '201/tools/ship.sh']) if (!maintain.includes(w)) bad.push(`MAINTAIN.md does not name ${w}`);
    for (const w of ['CHECKED', 'RESET']) if (!ship.includes(`"\${${w}:-}"`)) bad.push(`tools/ship.sh does not read ${w}`);
    // What the script says to a person follows the writing rules too.
    const said = [...ship.matchAll(/(?:echo "|:\?)([^"}]*)/g)].map((m) => m[1].replace(/\$\{[^}]*\}|\$\w+/g, ''));
    for (const x of writingProblems(said.join('\n'))) bad.push(`tools/ship.sh: ${x}`);
  }
  if (bad.length) fail('maintain how a change goes live is written down, and the release script reads', bad);
  else pass('maintain how a change goes live is written down, and the release script reads');
}

// ---------- pictures: each drawing has its steps, and the schema names every key the code saves (v0.42) ----------

{
  const bad = [];
  const { parseDiagrams, SHAPES } = await import(pathToFileURL(join(APP, 'assets/diagrams.js')).href);
  const src = readFileSync(join(APP, 'content/diagrams.md'), 'utf8').replace(/\r/g, '');
  const { list } = parseDiagrams(src);
  const want = SHAPES;
  for (const [id, n] of Object.entries(want)) {
    const d = list.find((x) => x.id === id);
    if (!d) { bad.push(`content/diagrams.md has no picture with Id: ${id}, and ${n} steps under ### headings`); continue; }
    d.steps.forEach((st, i) => { if (!st.body) bad.push(`${d.title}, step ${i + 1}: no words under ${st.label}`); if (st.label.length > 22) bad.push(`${d.title}, step ${i + 1}: the label "${st.label}" is too long for the picture; keep it to 22 letters`); });
    const slide = d.taught.match(/^#\/slides\/([a-z0-9]+)\/(\d+)$/);
    const count = slide && existsSync(join(APP, 'content/sessions', `${slide[1]}.md`)) ? readFileSync(join(APP, 'content/sessions', `${slide[1]}.md`), 'utf8').split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).length : 0;
    if (!slide || !(Number(slide[2]) >= 1 && Number(slide[2]) <= count)) bad.push(`${d.title}: Taught in ${d.taught || 'nothing'}; name a slide that is there`);
  }
  for (const sec of src.split(/^## /m).slice(1)) if (!list.some((x) => x.title === sec.split('\n')[0].trim())) bad.push(`"## ${sec.split('\n')[0].trim()}" does not read as a picture; a drawing needs its Id and the right number of steps`);
  // The schema: every key the code saves is named, and every key named is one the code saves.
  const keeps = list.find((x) => x.id === 'keeps');
  const code = new Set();
  for (const f of readdirSync(join(APP, 'assets')).filter((x) => x.endsWith('.js'))) {
    const js = readFileSync(join(APP, 'assets', f), 'utf8');
    for (const m of js.matchAll(/store\.(?:get|set|remove)\('([a-z]+)'/g)) code.add(m[1]);
    for (const m of js.matchAll(/makeTries\('([a-z]+)'/g)) code.add(m[1]);
    for (const m of js.matchAll(/NS \+ '([a-z]+)'/g)) if (m[1] !== 'probe') code.add(m[1]);
  }
  if (!keeps) bad.push('content/diagrams.md has no list of what the app keeps, under Id: keeps');
  else {
    const named = new Set(keeps.keys.map((k) => k.key));
    for (const k of code) if (!named.has(k)) bad.push(`the app saves 201:${k}, and What does this app keep? does not name it`);
    for (const k of named) if (!code.has(k)) bad.push(`What does this app keep? names 201:${k}, which the app no longer saves`);
    for (const k of keeps.keys) if (!k.leaves) bad.push(`201:${k.key}: no Leaves line, to say whether any of it leaves the phone`);
  }
  // A Picture line on a slide names a picture that has a drawing (v0.44).
  for (const f of readdirSync(join(APP, 'content/sessions')).filter((x) => x.endsWith('.md'))) {
    for (const m of readFileSync(join(APP, 'content/sessions', f), 'utf8').matchAll(/^Picture:\s*(.*)$/gm)) {
      if (!want[m[1].trim()]) bad.push(`${f}: Picture: ${m[1].trim()} names no drawing; use ${Object.keys(want).join(', ')}`);
    }
  }
  // The content guide names every picture a slide may use, read from the drawings themselves (v0.52, audit 49, F54).
  const guide = readFileSync(join(APP, 'content/README.md'), 'utf8');
  for (const id of Object.keys(want)) if (!guide.includes('`' + id + '`')) bad.push(`content/README.md does not name the picture ${id} among those a slide may use`);
  if (bad.length) fail('pictures every drawing has its steps and words, and the schema names every key the app saves', bad);
  else pass(`pictures every drawing has its steps and words, and the schema names every key the app saves: ${code.size} keys`);
}

// ---------- the suite moves between screens one way, and waits for each to draw (v0.52, audit 49, F53) ----------

{
  const own = readFileSync(join(HERE, 'check.mjs'), 'utf8').split('\n');
  const strays = own.map((l, i) => [i + 1, l.trim()]).filter(([, l]) => /\.goto\(/.test(l) && !/\.goto\(url, \{ waitUntil: 'networkidle' \}\);$/.test(l) && !/waitUntil: 'domcontentloaded'/.test(l));
  const moves = own.filter((l) => /\bopenScreen\(\w+, /.test(l) && !/function openScreen/.test(l)).length;
  if (strays.length) fail('suite    every move between screens waits for the new screen to draw', strays.map(([n, l]) => `line ${n} moves with goto; use openScreen, which waits for the app to draw: ${l.slice(0, 80)}`));
  else pass(`suite    every move between screens waits for the new screen to draw: ${moves} moves`);
}

// ---------- QR codes: every length the console could need decodes with a separate reader ----------

const jsQR = require('jsqr');
const { qrSvg } = await import(pathToFileURL(join(APP, 'assets/qr.js')).href);
// Draw the SVG's squares into pixels, as a camera would see them, and read them back.
function decodeQr(svg) {
  const n = Number((svg.match(/viewBox="0 0 (\d+) /) || [])[1]);
  if (!n) return null;
  const scale = 6;
  const w = n * scale;
  const px = new Uint8ClampedArray(w * w * 4).fill(255);
  for (const [, xs, ys] of svg.matchAll(/M(\d+) (\d+)h1v1h-1z/g)) {
    for (let dy = 0; dy < scale; dy++) {
      for (let dx = 0; dx < scale; dx++) {
        const i = ((Number(ys) * scale + dy) * w + Number(xs) * scale + dx) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  }
  const got = jsQR(px, w, w);
  return got ? got.data : null;
}
{
  const bad = [];
  for (let len = 1; len <= 106; len++) {
    const text = Array.from({ length: len }, (_, i) => String.fromCharCode(33 + ((i * 7 + len) % 90))).join('');
    if (decodeQr(qrSvg(text, 'x')) !== text) bad.push(`${len} characters did not decode`);
  }
  const link = 'https://harmanjohll.github.io/genapp/201/#/live/K7Q2';
  if (decodeQr(qrSvg(link, 'x')) !== link) bad.push('the live site join link did not decode');
  let threw = false;
  try { qrSvg('q'.repeat(107), 'x'); } catch { threw = true; }
  if (!threw) bad.push('107 characters should be refused, not drawn wrongly');
  if (bad.length) fail('qr       1 to 106 characters decode', bad); else pass('qr       1 to 106 characters decode');
}

// ---------- calendar files: a separate reader gets back every session, time and reminder ----------

const ICAL = (await import('ical.js')).default;
const { buildIcs, parseTimes, REMINDERS } = await import(pathToFileURL(join(APP, 'assets/ics.js')).href);
// Every event in a calendar file, as a calendar app would read it.
function readIcs(body) {
  const comp = new ICAL.Component(ICAL.parse(body));
  return comp.getAllSubcomponents('vevent').map((v) => {
    const e = new ICAL.Event(v);
    const alarm = v.getFirstSubcomponent('valarm');
    return {
      uid: e.uid, summary: e.summary, description: e.description || '', location: e.location || '',
      start: e.startDate.toString(), end: e.endDate.toString(), allDay: e.startDate.isDate,
      trigger: alarm ? alarm.getFirstPropertyValue('trigger').toString() : '',
    };
  });
}
// Lines of 75 octets at most, each ending in CRLF, as the standard asks.
function icsLineProblems(body) {
  const out = [];
  if (!body.endsWith('\r\n')) out.push('the file does not end with CRLF');
  for (const line of body.split('\r\n')) {
    if (line.includes('\n') || line.includes('\r')) out.push(`a bare line break in: ${clip(line)}`);
    if (Buffer.byteLength(line) > 75) out.push(`${Buffer.byteLength(line)} octets: ${clip(line)}`);
  }
  return out;
}
{
  const bad = [];
  const times = { '8.30am to 4.30pm': [510, 990], '2:30 pm to 4:30 pm': [870, 990], '12pm to 1pm': [720, 780], '9am to 12.15pm': [540, 735] };
  for (const [t, [a, b]] of Object.entries(times)) {
    const got = parseTimes(t);
    if (!got || got.start !== a || got.end !== b) bad.push(`"${t}" read as ${JSON.stringify(got)}`);
  }
  for (const t of ['all afternoon', '4pm to 2pm', '13pm to 2pm', '', '9.75am to 10am']) if (parseTimes(t)) bad.push(`"${t}" should not read as a time`);

  const long = 'Pick one task, from your week; it takes an hour or more. Bring it, caf\u00e9 \u201cquotes\u201d and all, with a backslash \\ and a line long enough to fold several times across the octet limit.';
  const g = { code: 'days', sessions: [
    { name: 'Day 1', date: '2027-02-23', time: '8.30am to 4.30pm', place: 'To be confirmed', moves: [{ n: 1, name: '' }, { n: 2, name: '' }], before: long },
    { name: 'Showcase, day 90', date: '2027-07-06', time: 'all afternoon', place: 'Hall; level 2, block B', moves: [], before: '' },
    { name: 'Late', date: '2027-03-01', time: '7am to 9am', place: '', moves: [], before: '' },
    { name: 'No date yet', date: null, time: '', place: '', moves: [], before: '' },
  ] };
  const opts = { code: 'days', provisional: true, appUrl: 'https://example.test/201/?group=days#/today', host: 'example.test' };
  for (const reminder of Object.keys(REMINDERS)) {
    const body = buildIcs(g, { ...opts, reminder });
    bad.push(...icsLineProblems(body).map((x) => `${reminder}: ${x}`));
    let ev = [];
    try { ev = readIcs(body); } catch (e) { bad.push(`${reminder}: the reader refused the file: ${e.message}`); continue; }
    if (ev.length !== 3) { bad.push(`${reminder}: ${ev.length} events, want 3 (a session with no date is left out)`); continue; }
    const [d1, show, late] = ev;
    if (d1.start !== '2027-02-23T00:30:00Z' || d1.end !== '2027-02-23T08:30:00Z') bad.push(`Day 1 runs ${d1.start} to ${d1.end}, want 8.30am to 4.30pm Singapore time`);
    if (late.start !== '2027-02-28T23:00:00Z') bad.push(`a 7am start reads as ${late.start}, want the evening before in UTC`);
    if (!show.allDay || show.start !== '2027-07-06' || show.end !== '2027-07-07') bad.push('a session with no readable time is not an all day event on its date');
    if (!d1.description.includes(`Before it: ${long}`)) bad.push('the Before task does not read back whole');
    if (!/Works on steps 1 and 2(, Root and Experiment)?\./.test(d1.description)) bad.push(`the steps are not in the description: ${d1.description}`);
    if (!d1.description.includes('still to be confirmed')) bad.push('a provisional date does not say so');
    if (d1.location) bad.push('a place to be confirmed is written as a place');
    if (show.location !== 'Hall; level 2, block B') bad.push(`the place reads back as "${show.location}"`);
    if (show.summary !== 'AI and Leadership 201: Showcase, day 90') bad.push(`the title reads back as "${show.summary}"`);
    if (ev.some((e) => e.trigger !== REMINDERS[reminder].trigger)) bad.push(`${reminder}: the reminder reads back as ${ev.map((e) => e.trigger || 'none').join(', ')}`);
    if (new Set(ev.map((e) => e.uid)).size !== 3) bad.push('two events share an id');
  }
  const a = readIcs(buildIcs(g, { ...opts, now: new Date('2026-12-01T00:00:00Z') }));
  const b = readIcs(buildIcs(g, { ...opts, now: new Date('2027-01-05T09:00:00Z') }));
  if (a.map((e) => e.uid).join() !== b.map((e) => e.uid).join()) bad.push('an event id changes from one file to the next');
  const only = readIcs(buildIcs(g, { ...opts, only: new Set(['late']) }));
  if (only.length !== 1 || only[0].summary !== 'AI and Leadership 201: Late') bad.push('a file of changed sessions holds more than the changed ones');
  if (bad.length) fail('calendar files read back whole', bad); else pass('calendar files read back whole');
}

// ---------- the Home Screen app ----------

{
  const bad = [];
  let m = null;
  try { m = JSON.parse(readFileSync(join(APP, 'manifest.webmanifest'), 'utf8')); } catch (e) { bad.push(`manifest.webmanifest does not parse: ${e.message}`); }
  if (m) {
    if (m.display !== 'standalone') bad.push('the manifest does not open the app on its own');
    if (m.start_url !== './#/today' || m.scope !== './') bad.push('start_url and scope must stay relative to the folder');
    if (!m.name || !m.short_name || m.short_name.length > 12) bad.push('a name, and a short name of 12 characters or fewer, are needed');
    const pngSize = (f) => { const b = readFileSync(f); return b.toString('ascii', 1, 4) === 'PNG' ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)}` : 'not a PNG'; };
    for (const icon of m.icons || []) {
      const f = join(APP, icon.src);
      if (!existsSync(f)) { bad.push(`${icon.src} is missing`); continue; }
      if (pngSize(f) !== icon.sizes) bad.push(`${icon.src} is ${pngSize(f)}, the manifest says ${icon.sizes}`);
    }
    for (const want of ['192x192', '512x512']) if (!(m.icons || []).some((i) => i.sizes === want)) bad.push(`no ${want} icon`);
    if (!(m.icons || []).some((i) => i.purpose === 'maskable')) bad.push('no maskable icon for Android');
  }
  const head = readFileSync(join(APP, 'index.html'), 'utf8');
  if (!/<link rel="manifest" href="manifest\.webmanifest">/.test(head)) bad.push('index.html does not link the manifest');
  const touch = head.match(/<link rel="apple-touch-icon" href="([^"]+)">/);
  if (!touch || !existsSync(join(APP, touch[1]))) bad.push('index.html has no iPhone icon, or it is missing');
  else if (readFileSync(join(APP, touch[1])).readUInt32BE(16) !== 180) bad.push('the iPhone icon should be 180 pixels');
  if (bad.length) fail('home screen manifest and icons', bad); else pass('home screen manifest and icons');
}

// ---------- version ----------

const versionsMd = readFileSync(join(APP, 'VERSIONS.md'), 'utf8');
const topVersion = (versionsMd.match(/^##\s+v(\d+\.\d+(?:\.\d+)?)/m) || [])[1];
if (!topVersion) fail('version  VERSIONS.md', ['no "## vN.N" heading found']);

// ---------- pages in a browser ----------

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.md': 'text/markdown; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// Serve the repo root, as GitHub Pages does, so /201/ behaves like /genapp/201/.
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = resolve(REPO, '.' + path);
  if (!file.startsWith(REPO)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

// A local relay, so live screens connect here and never to the public one.
// The app reads the relay from saved state only on localhost; every context below sets it.
const { Aedes } = await import('aedes');
const { WebSocketServer, createWebSocketStream } = require('ws');
const broker = await Aedes.createBroker();
const wss = new WebSocketServer({ host: '127.0.0.1', port: 0 });
wss.on('connection', (ws) => broker.handle(createWebSocketStream(ws)));
await new Promise((r) => wss.on('listening', r));
const relay = `ws://127.0.0.1:${wss.address().port}/mqtt`;
async function newContext(opts) {
  const c = await browser.newContext(opts);
  await c.addInitScript((url) => localStorage.setItem('201:relay', JSON.stringify(url)), relay);
  return c;
}

// Every HTML file, plus the screens and states listed in tools/visits.json,
// plus every #/ route linked from a visited screen.
const VISITS = JSON.parse(readFileSync(join(HERE, 'visits.json'), 'utf8'));
// A visit names its saved state once, under "states" (audit 14, F14).
const visits = VISITS.visit.map((v) => {
  if (typeof v === 'string' || !v.state) return v;
  if (!VISITS.states || !VISITS.states[v.state]) { fail('visits   states', [`${v.url} names a state that is not under states: "${v.state}"`]); return v.url; }
  return { url: v.url, store: VISITS.states[v.state] };
});
const queue = [...walk(APP, '.html').map((f) => relative(REPO, f).split(sep).join('/')), ...visits];
const seen = new Set();
// A guard against a crawl that never ends. It grows with the app (every slide, every visit, every page,
// and room to spare), so a new deck or screen never needs it raised by hand (audit 21, F37).
const SLIDES = readdirSync(join(APP, 'content/sessions')).filter((f) => /\.md$/.test(f) && f !== 'index.md')
  .reduce((n, f) => n + readFileSync(join(APP, 'content/sessions', f), 'utf8').split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim()).length, 0);
const MOST_VISITS = 100 + SLIDES + visits.length + walk(join(APP, 'content'), '.md').length + walk(APP, '.html').length;
const { chromium } = require('playwright');
// axe loads from this site, as any script must under the page's security policy.
const axeUrl = '/' + relative(REPO, require.resolve('axe-core/axe.min.js')).split(sep).join('/');
const browser = await chromium.launch();

// axe on a page as it stands, for screens that show only part way through a flow (audit 21, F38).
async function axeScan(p) {
  // Let any motion settle first: contrast is judged on what stays on the screen, not on a fade half way through.
  await p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running'), null, { timeout: 5000 }).catch(() => {});
  if (!(await p.evaluate(() => !!window.axe))) await p.addScriptTag({ url: base + axeUrl });
  return p.evaluate(async () => {
    const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join('; ')})`);
  });
}

const SIZES = [
  { label: 'phone', width: 390, height: 844 },
  { label: 'desktop', width: 1280, height: 800 },
];

try {
  while (queue.length) {
    const item = queue.shift();
    // A visit is a path, or { "url": path, "store": { key: value } } to start with saved state.
    const page = typeof item === 'string' ? item : item.url;
    const seed = typeof item === 'string' ? null : item.store;
    const key = page + (seed ? ' ' + JSON.stringify(seed) : '');
    if (seen.has(key)) continue;
    if (seen.size >= MOST_VISITS) { fail('visits   cap', [`stopped at ${MOST_VISITS} visits; ${queue.length + 1} left unchecked. Something may link to a new address on every visit; look for a link that keeps changing`]); break; }
    seen.add(key);
    const url = `${base}/${page}`;
    const name = (page.replace(/^201\//, '') || 'index') + (seed ? ' (saved state)' : '');

    for (const size of SIZES) {
      const ctx = await newContext({ viewport: { width: size.width, height: size.height } });
      if (seed) {
        await ctx.addInitScript((pairs) => {
          if (sessionStorage.getItem('seeded')) return;
          sessionStorage.setItem('seeded', '1');
          for (const [k, v] of Object.entries(pairs)) localStorage.setItem('201:' + k, JSON.stringify(v));
        }, seed);
      }
      const p = await ctx.newPage();
      const errors = [];
      p.on('pageerror', (e) => errors.push(`page error: ${e.message}`));
      p.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
      p.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));
      p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()}: ${r.url()}`); });
      await p.goto(url, { waitUntil: 'networkidle' });
      await p.waitForFunction(() => !document.querySelector('main[aria-busy]'), null, { timeout: 5000 }).catch(() => {});

      const tag = `${size.label.padEnd(7)} ${name}`;

      if (errors.length) fail(`errors   ${tag}`, errors); else pass(`errors   ${tag}`);

      await p.addScriptTag({ url: base + axeUrl });
      const axe = await p.evaluate(async () => {
        // Open every disclosure so the scan sees what a reader can open.
        document.querySelectorAll('details').forEach((d) => { d.open = true; });
        const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
        return r.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join('; ')})`);
      });
      if (axe.length) fail(`axe      ${tag}`, axe); else pass(`axe      ${tag}`);

      const taps = await p.evaluate(() => {
        const small = [];
        const els = new Set(document.querySelectorAll('button, .button, input:not([type=hidden]), select, textarea, [role=button], nav a, summary, .tap, .bar a, .choice, .flag-line'));
        // Every link that stands alone too, drawn ones included (v0.76, audit 73, F70). A link inside a sentence is
        // exempt, as WCAG exempts it: its holder has words of its own. app.js marks the rest .solo for app.css.
        for (const a of document.querySelectorAll('main a[href]')) {
          const h = a.closest('p, li, td, th, dd, dt, figcaption, h1, h2, h3, h4, label, blockquote');
          if (a instanceof SVGElement || !h || h.textContent.trim() === a.textContent.trim()) els.add(a);
        }
        for (const el of els) {
          if (el.classList.contains('skip') || el.classList.contains('visually-hidden')) continue;
          if (el.matches('.choice input, .flag-line input')) continue;  // the whole card, or the whole line, is the target
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (r.height < 48 || r.width < 48) small.push(`${el.tagName.toLowerCase()} "${(el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30)}" is ${Math.round(r.width)}x${Math.round(r.height)}${el.tagName === 'A' && !(el instanceof SVGElement) ? '; a link alone on its line belongs in a p, li, h2, h3, th or figcaption of its own, which app.js marks .solo' : ''}`);
        }
        return small;
      });
      if (taps.length) fail(`taps     ${tag}`, taps); else pass(`taps     ${tag}`);

      if (size.label === 'phone') {
        // Everything a person reads: rendered text plus the labels screen readers speak.
        const text = await p.evaluate(() => {
          const bits = [document.title, document.body.innerText];
          for (const el of document.querySelectorAll('svg title, svg desc')) bits.push(el.textContent);
          for (const el of document.querySelectorAll('[alt], [aria-label], [title], [placeholder], meta[name=description]')) {
            for (const a of ['alt', 'aria-label', 'title', 'placeholder', 'content']) if (el.getAttribute(a)) bits.push(el.getAttribute(a));
          }
          return bits.join('\n');
        });
        const words = [...writingProblems(text), ...moveWords(text), ...otherSteps(text)];
        if (words.length) fail(`writing  ${name}`, words); else pass(`writing  ${name}`);

        const structure = await p.evaluate(() => {
          const out = [];
          if (!document.documentElement.lang) out.push('no lang on <html>');
          if (!document.querySelector('meta[name=viewport]')) out.push('no viewport meta');
          if (!document.title.trim()) out.push('no <title>');
          const h1 = document.querySelectorAll('h1').length;
          if (h1 !== 1) out.push(`${h1} h1 elements, want 1`);
          if (!document.querySelector('main')) out.push('no <main>');
          if (/^Loading/.test(document.querySelector('h1')?.textContent || '')) out.push('still loading after 5 seconds');
          return out;
        });
        const v = await p.evaluate(() => document.querySelector('[data-version]')?.textContent.trim() || '');
        if (v !== topVersion) structure.push(`footer says version "${v}", VERSIONS.md says "${topVersion}"`);
        if (structure.length) fail(`structure ${name}`, structure); else pass(`structure ${name}`);

        const links = await p.evaluate(() =>
          [...document.querySelectorAll('a[href], link[href], script[src], img[src], source[src]')]
            // A link in a drawing holds its address as an SVG value, so it is read from the attribute (v0.66).
            .map((el) => { const u = el.href || el.src; return typeof u === 'string' ? u : new URL(el.getAttribute('href'), location.href).href; })
            .filter((u) => u.startsWith(location.origin)));
        const broken = [];
        for (const link of new Set(links)) {
          const u = new URL(link);
          let file = resolve(REPO, '.' + decodeURIComponent(u.pathname));
          if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
          if (!existsSync(file)) broken.push(u.pathname);
          if (u.hash.startsWith('#/')) {
            // Follow the screen, not the date preview: visits.json covers the dated states.
            const keep = new URLSearchParams(u.search); keep.delete('on');
            const q = keep.toString();
            const next = u.pathname.slice(1).replace(/index\.html$/, '') + (q ? `?${q}` : '') + u.hash;
            // Saved state matters on the screens visits.json names; links from them are followed fresh.
            queue.push(next);
          }
        }
        if (broken.length) fail(`links    ${name}`, broken); else pass(`links    ${name}`);

        await p.setViewportSize({ width: 320, height: 640 });
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) fail(`reflow   ${name}`, [`${overflow}px sideways scroll at 320px wide`]); else pass(`reflow   ${name}`);
      }
      await ctx.close();
    }
  }
  await flows();
  await pptxFlow();
  await reviewFlow();
  await runsheetFlow();
  await checksFlow();
  await toysFlow();
  await ladderFlow();
  await diagramsFlow();
  await mapFlow();
  await mindsFlow();
  await drawnTextFlow();
  await openingFlow();
  await slowLineFlow();
  await recordFlow();
  await certificateFlow();
  await todayMenuFlow();
  await resetFlow();
  await weightFlow();
  await askFlow();
  await liveFlow();
  await fallbackFlow();
  await policyCheck();
} finally {
  await browser.close();
  server.close();
  for (const c of wss.clients) c.terminate();
  wss.close();
  broker.close();
}

// ---------- moving between screens ----------

// Opens a screen of the app and waits until the app has drawn and wired it (v0.52, audit 49, F53). An address that
// differs only in its hash does not reload the page, so waiting for the network proves nothing: the old screen may
// still be showing. The app marks main with the hash it last drew, so we clear the mark, move, and wait for it.
// The same address twice would not redraw at all, so that reloads instead.
async function openScreen(pg, path) {
  const url = `${base}/201/${path}`;
  await pg.evaluate(() => document.querySelector('main')?.removeAttribute('data-drawn')).catch(() => {});
  if (pg.url() === url) await pg.reload({ waitUntil: 'networkidle' });
  else await pg.goto(url, { waitUntil: 'networkidle' });
  const ok = await pg.waitForFunction(() => {
    const m = document.querySelector('main');
    return m && m.hasAttribute('data-drawn') && m.dataset.drawn === location.hash;
  }, null, { timeout: 10000 }).catch(() => null);
  if (!ok) throw new Error(`${path || 'the start page'} did not finish drawing within 10 seconds`);
}

// ---------- flows: what a leader does, end to end ----------

async function flows() {
  // Journal: write, read back, edit, back up, delete, restore, survive a reload.
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const go = async (hash) => { await openScreen(p, `?on=2027-02-23${hash}`); };
  const count = () => p.locator('.entry').count();
  try {
    await openScreen(p, `?group=days&on=2027-02-23#/journal/log`);
    await p.click('button[type=submit]');
    if (!(await p.textContent('#journal-error')).trim()) problems.push('an empty entry saved without a message');
    const boxes = p.locator('textarea');
    await boxes.nth(0).fill('Built a parent reply skill.');
    await boxes.nth(1).fill('It drafted well; it missed one urgent request.');
    await boxes.nth(2).fill('Add an urgency check. Try it with my VP.');
    const session = await p.locator('#j-session').inputValue();
    if (session !== 'Day 1') problems.push(`session picker chose "${session}", want "Day 1"`);
    await p.click('button[type=submit]');
    await p.waitForSelector('.entry');
    if ((await count()) !== 1) problems.push('the new entry is not in the list');

    await p.click('.entry a');
    await p.waitForSelector('#journal-form');
    await p.locator('textarea').nth(0).fill('Built a parent reply skill, version 2.');
    await p.click('button[type=submit]');
    await p.waitForSelector('.entry');
    if (!(await p.textContent('.entry-text')).includes('version 2')) problems.push('an edit did not save');

    await go('#/journal');
    if ((await count()) !== 1) problems.push('the entry did not survive a reload');

    await p.click('summary:has-text("Keep or move")');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=backup]')]);
    const backupPath = await dl.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    if (backup.entries?.length !== 1) problems.push('the backup does not hold the entry');
    const [dlText] = await Promise.all([p.waitForEvent('download'), p.click('[data-export=text]')]);
    if (!readFileSync(await dlText.path(), 'utf8').includes('urgency check')) problems.push('the text download is missing the entry');

    await p.click('.entry a');
    await p.waitForSelector('[data-delete]');
    p.once('dialog', (d) => d.accept());
    await p.click('[data-delete]');
    await p.waitForSelector('h1:has-text("Your journal")');
    if ((await count()) !== 0) problems.push('delete did not remove the entry');

    await p.click('summary:has-text("Keep or move")');
    await p.setInputFiles('[data-restore]', backupPath);
    await p.waitForSelector('.entry');
    if ((await count()) !== 1) problems.push('restore did not bring the entry back');
    if (!/Restored 1 entry/.test(await p.textContent('main [role=status]'))) problems.push('restore gave no message');

    await p.setInputFiles('[data-restore]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') });
    await p.waitForFunction(() => /not a journal backup/.test(document.querySelector('main [role=status]').textContent));
    if ((await count()) !== 1) problems.push('a bad file changed the journal');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  await ctx.close();
  if (problems.length) fail('flow     journal', problems); else pass('flow     journal');

  // Slides: open from Today on a session day, answer a poll, move with the keyboard, keep the card.
  const sp = [];
  const c2 = await newContext({ viewport: { width: 390, height: 844 } });
  const q = await c2.newPage();
  const qerr = [];
  q.on('pageerror', (e) => qerr.push(e.message));
  try {
    await openScreen(q, `?group=days&on=2027-02-23`);
    await q.click('a:has-text("Open the slides")');
    await q.waitForSelector('.slide-count');
    if ((await q.textContent('.slide-count')).trim() !== '1 of 12') sp.push(`first slide count reads "${await q.textContent('.slide-count')}"`);
    await q.keyboard.press('ArrowRight');
    await q.waitForSelector('[data-poll]');
    await q.click('.poll .choice >> nth=1');
    await q.reload({ waitUntil: 'networkidle' });
    if (!(await q.isChecked('.poll input >> nth=1'))) sp.push('a poll answer did not survive a reload');
    await openScreen(q, `?on=2027-02-23#/slides/move1/12`);
    await q.click('#card-form button[type=submit]');
    if (!/at least one line/.test(await q.textContent('#card-form [role=status]'))) sp.push('an empty card saved without a message');
    await q.fill('#c-0', 'Drafting a newsletter from public dates');
    await q.fill('#c-2', 'Telling a parent about a sanction');
    await q.click('#card-form button[type=submit]');
    await q.waitForSelector('#card-form [role=status] a');
    await q.click('#card-form [role=status] a');
    await q.waitForSelector('.entry');
    if (!/Take home card/.test(await q.textContent('.entry-meta'))) sp.push('the card is not in the journal');
    await q.click('.entry a');
    await q.waitForSelector('#journal-form');
    if ((await q.inputValue('textarea >> nth=2')) !== 'Telling a parent about a sanction') sp.push('the card opens in the journal without its answers');
    await openScreen(q, `#/slides/nothere/1`);
    if (!/not here/.test(await q.textContent('h1'))) sp.push('a missing deck does not say so');
  } catch (e) {
    sp.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (qerr.length) sp.push(...qerr.map((e) => `page error: ${e}`));
  await c2.close();
  if (sp.length) fail('flow     slides', sp); else pass('flow     slides');

  // Plans: set a goal and steps, tick a step, survive a reload, travel in a backup, clear a plan.
  const pl = [];
  const c3 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const r = await c3.newPage();
  const rerr = [];
  r.on('pageerror', (e) => rerr.push(e.message));
  try {
    await openScreen(r, `?group=days#/plans`);
    if ((await r.locator('.plan').count()) !== 3) pl.push('the plans screen does not show three stages');
    await r.click('a[href="#/plans/30"]');
    await r.waitForSelector('#plan-form');
    await r.click('#plan-form button[type=submit]');
    if (!(await r.textContent('#plan-error')).trim()) pl.push('an empty plan saved without a message');
    await r.fill('#p-goal', 'An agent that drafts my weekly staff update');
    await r.fill('#p-s0', 'Pick the task');
    await r.fill('#p-s1', 'Write the skill');
    await r.click('#plan-form .choice:has-text("Under way")');
    await r.click('#plan-form button[type=submit]');
    await r.waitForSelector('[data-step]');
    if (!/Under way/.test(await r.textContent('.plan >> nth=0'))) pl.push('the plan does not show it is under way');
    await r.click('.steps .choice >> nth=0');
    if (!/1 of 2 done/.test(await r.textContent('[data-count="30"]'))) pl.push('ticking a step did not update the count');
    if (!/Saved/.test(await r.textContent('#plans-status'))) pl.push('ticking a step gave no message');
    await r.reload({ waitUntil: 'networkidle' });
    if (!(await r.isChecked('[data-step="30/0"]'))) pl.push('a ticked step did not survive a reload');

    await openScreen(r, `#/journal`);
    await r.click('summary:has-text("Keep or move")');
    const [dl] = await Promise.all([r.waitForEvent('download'), r.click('[data-export=backup]')]);
    const backupPath = await dl.path();
    const backup = JSON.parse(readFileSync(backupPath, 'utf8'));
    if (backup.plans?.['30']?.steps?.[0]?.done !== true) pl.push('the backup does not hold the plan');
    await r.evaluate(() => localStorage.removeItem('201:plans'));
    await r.reload({ waitUntil: 'networkidle' });
    await r.click('summary:has-text("Keep or move")');
    await r.setInputFiles('[data-restore]', backupPath);
    await r.waitForFunction(() => /and 1 plan/.test(document.querySelector('main [role=status]').textContent));
    await openScreen(r, `#/plans/30`);
    if ((await r.inputValue('#p-s1')) !== 'Write the skill') pl.push('the restored plan lost its steps');

    for (const id of ['#p-goal', '#p-s0', '#p-s1']) await r.fill(id, '');
    await r.click('#plan-form button[type=submit]');
    await r.waitForSelector('.plan');
    if (await r.locator('[data-step]').count()) pl.push('clearing a plan left its steps');
  } catch (e) {
    pl.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (rerr.length) pl.push(...rerr.map((e) => `page error: ${e}`));
  await c3.close();
  if (pl.length) fail('flow     plans', pl); else pass('flow     plans');

  // Practice: open a task from the list, copy a prompt and the made up file, download it, tick the task, keep the tick.
  const pr = [];
  const c4 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const s4 = await c4.newPage();
  const serr = [];
  s4.on('pageerror', (e) => serr.push(e.message));
  try {
    await openScreen(s4, `?group=days&on=2027-02-23#/today`);
    if (!(await s4.locator('a[href="#/practice/move1"]').count())) pr.push('Today on a move 1 day does not point to its practice task');
    await openScreen(s4, `#/practice`);
    if ((await s4.locator('.task').count()) !== 5) pr.push('the list does not show five tasks');
    await s4.click('a[href="#/practice/move3"]');
    await s4.waitForSelector('.task-steps blockquote');
    await s4.click('.copy-row button');
    await s4.waitForFunction(() => /Copied/.test(document.querySelector('#copy-note').textContent));
    if (!/three or more replies/.test(await s4.evaluate(() => navigator.clipboard.readText()))) pr.push('the prompt did not copy');
    await s4.click('[data-copy-file]');
    await s4.waitForFunction(() => /whole file/.test(document.querySelector('#copy-note').textContent));
    const lines = (await s4.evaluate(() => navigator.clipboard.readText())).trim().split('\n').length;
    if (lines !== 101) pr.push(`the copied survey has ${lines} lines, want 101`);
    const [dl] = await Promise.all([s4.waitForEvent('download'), s4.click('a[download]')]);
    if (readFileSync(await dl.path(), 'utf8').trim().split('\n').length !== 101) pr.push('the downloaded survey is not whole');
    // Go further (v0.46): folded after the finish line, and its prompt copies like the task's.
    if (await s4.locator('details.further').evaluate((d) => d.open)) pr.push('Go further is open before anyone asks for it');
    if (!(await s4.locator('.next ~ details.further').count())) pr.push('Go further does not come after When is it done?');
    await s4.click('details.further summary');
    await s4.click('details.further .copy-row button');
    await s4.waitForFunction(() => /Copied/.test(document.querySelector('#copy-note').textContent));
    if (!/does not fit a theme/.test(await s4.evaluate(() => navigator.clipboard.readText()))) pr.push('the Go further prompt did not copy');
    await s4.click('.next .choice');
    if (!/Saved/.test(await s4.textContent('#practice-status'))) pr.push('ticking a task gave no message');
    await openScreen(s4, `#/practice`);
    if (!/Tried/.test(await s4.textContent('.task >> nth=2'))) pr.push('the tick does not show on the list');
    if (/Tried/.test(await s4.textContent('.task >> nth=0'))) pr.push('an untried task shows as tried');
  } catch (e) {
    pr.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (serr.length) pr.push(...serr.map((e) => `page error: ${e}`));
  await c4.close();
  if (pr.length) fail('flow     practice', pr); else pass('flow     practice');

  // Calendar: make the file, read it back, then move a date, add a session and drop two, and follow the app's lead.
  const ca = [];
  const c5 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  const realSchedule = readFileSync(join(APP, 'content/schedule.md'), 'utf8');
  let variant = 0;   // 0 as written; 1 Day 2 moves, a Day 4 joins, the day 90 showcase goes; 2 as 1, and Day 3 goes too
  await c5.route('**/content/schedule.md', (route) => {
    let body = realSchedule;
    if (variant >= 1) {
      body = body.replace('| Day 2 | 2 Mar 2027 |', '| Day 2 | 3 Mar 2027 |')
        .replace(/^(\| Day 3 \|.*)$/m, '$1\n| Day 4 | 16 Mar 2027 | 8.30am to 4.30pm | To be confirmed | 5 | Bring your build. |')
        .replace(/^\| Showcase, day 90 \| 6 Jul 2027 \|.*\n/m, '');
    }
    if (variant >= 2) body = body.replace(/^\| Day 3 \|.*\n/m, '');
    route.fulfill({ status: 200, contentType: 'text/markdown; charset=utf-8', body });
  });
  const s5 = await c5.newPage();
  const cerr = [];
  s5.on('pageerror', (e) => cerr.push(e.message));
  const open = async (hash) => {
    await openScreen(s5, `?group=days&on=2026-12-12${hash}`);
    await s5.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  };
  const take = async (selector) => {
    const [dl] = await Promise.all([s5.waitForEvent('download'), s5.click(selector)]);
    const body = readFileSync(await dl.path(), 'utf8');
    return { name: dl.suggestedFilename(), body, events: readIcs(body) };
  };
  try {
    await open('#/today');
    if (!(await s5.locator('a[href="#/calendar"]', { hasText: 'Put every session in your calendar' }).count())) ca.push('Today does not offer the calendar before it is made');
    await open('#/schedule');
    if (!(await s5.locator('a[href="#/calendar"]', { hasText: 'Add every session' }).count())) ca.push('Every session does not offer the calendar');
    await open('#/calendar');
    await s5.click('.choice:has-text("Two days before")');
    const first = await take('#cal-form button[type=submit]');
    if (first.name !== 'ai_leadership_201_days.ics') ca.push(`the file is named ${first.name}`);
    ca.push(...icsLineProblems(first.body));
    const ev = first.events;
    if (ev.length !== 5) ca.push(`${ev.length} sessions in the file, want 5`);
    const d1 = ev.find((e) => e.summary === 'AI and Leadership 201: Day 1');
    if (!d1 || d1.start !== '2027-02-23T00:30:00Z' || d1.end !== '2027-02-23T08:30:00Z') ca.push(`Day 1 runs ${d1 && d1.start} to ${d1 && d1.end}, want 8.30am to 4.30pm Singapore time`);
    if (ev.some((e) => e.trigger !== '-P2D')) ca.push('the reminder chosen is not the one in the file');
    if (!d1 || !d1.description.includes('Before it: Pick one task from your week')) ca.push('the Before task is not in the file');
    if (!d1 || !d1.description.includes('?group=days#/today')) ca.push('the file does not link back to the app with the group');
    const words = writingProblems(ev.map((e) => [e.summary, e.description, e.location].join('\n')).join('\n'));
    if (words.length) ca.push(...words.map((w) => `in the file: ${w}`));
    if (!/ready/.test(await s5.textContent('#cal-status'))) ca.push('making the file gave no message');
    if (!/Is every session in your calendar/.test(await s5.textContent('h1'))) ca.push('after the file, the screen does not show it as made');
    await open('#/today');
    if (await s5.locator('a[href="#/calendar"]').count()) ca.push('Today still points to the calendar after the file is made, with nothing changed');

    variant = 1;
    await open('#/today');
    const now = await s5.textContent('.card.next');
    if (!/Day 2, Day 4 and Showcase, day 90 have changed since you added our sessions/.test(now)) ca.push(`Today does not name the changes: ${clip(now)}`);
    if (!(await s5.locator('.card.next a[href="#/calendar"]', { hasText: 'Update your calendar' }).count())) ca.push('Today does not link to the update');
    await open('#/schedule');
    if (!/have changed since/.test(await s5.textContent('main'))) ca.push('Every session does not name the changes');
    await open('#/calendar');
    const items = await s5.locator('.changes li').allTextContents();
    if (items.length !== 3) ca.push(`${items.length} changes listed, want 3`);
    if (!items.some((t) => /Day 2 was Tue 2 Mar 2027.*now Wed 3 Mar 2027/.test(t))) ca.push('the moved date does not say what it was and what it is now');
    if (!items.some((t) => /Showcase, day 90.*no longer/.test(t))) ca.push('the dropped session is not named');
    if (!(await s5.locator('input[name=reminder][value=two]:checked').count())) ca.push('the reminder chosen before is not kept');
    const second = await take('#cal-form button[type=submit]');
    if (second.name !== 'ai_leadership_201_days_changes.ics') ca.push(`the changes file is named ${second.name}`);
    const got = second.events.map((e) => e.summary.replace('AI and Leadership 201: ', '')).sort().join(', ');
    if (got !== 'Day 2, Day 4') ca.push(`the changes file holds ${got}, want Day 2, Day 4`);
    const d2a = ev.find((e) => /Day 2$/.test(e.summary));
    const d2b = second.events.find((e) => /Day 2$/.test(e.summary));
    if (!d2a || !d2b || d2a.uid !== d2b.uid) ca.push('Day 2 has a new id, so a calendar cannot tell it is the same session');
    if (!d2b || d2b.start !== '2027-03-03T00:30:00Z') ca.push('Day 2 is not on its new date in the file');
    if (!/Is every session in your calendar/.test(await s5.textContent('h1'))) ca.push('after the changes file, the screen still shows changes');

    variant = 2;
    await open('#/calendar');
    if ((await s5.locator('.changes li').count()) !== 1) ca.push('a dropped session alone is not listed as one change');
    if (await s5.locator('#cal-form button[type=submit]').count()) ca.push('with nothing to add, the screen still offers a file');
    await s5.click('[data-cal-done]');
    if (!/Thank you/.test(await s5.textContent('#cal-status'))) ca.push('marking the calendar up to date gave no message');
    await open('#/today');
    if (await s5.locator('a[href="#/calendar"]').count()) ca.push('Today still shows a change after the calendar is marked up to date');
  } catch (e) {
    ca.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (cerr.length) ca.push(...cerr.map((e) => `page error: ${e}`));
  await c5.close();
  if (ca.length) fail('flow     calendar', ca); else pass('flow     calendar');

  // Showcase: get ready from Today, fill in the card, show it with a QR code that scans, copy and download it,
  // carry it in a journal backup to a new phone, and refuse a link or text that could run as script.
  const sc = [];
  const c6 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const s6 = await c6.newPage();
  const sce = [];
  s6.on('pageerror', (e) => sce.push(e.message));
  const at = async (q, hash) => {
    await openScreen(s6, `${q}${hash}`);
    await s6.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  };
  const link = 'https://example.github.io/ccatally/';
  let backup = '';
  try {
    await at('?group=days&on=2027-04-07', '#/today');
    if (!(await s6.locator('a[href="#/showcase/30"]', { hasText: 'Get your showcase card ready' }).count())) sc.push('Today before the day 30 showcase does not point to the card');
    await at('', '#/showcase/30');
    await s6.click('#showcase-form button[type=submit]');
    if (!(await s6.textContent('#showcase-error')).trim()) sc.push('an empty card saved without a message');
    await s6.fill('#sc-0', 'A CCA points tally that adds up house points from the forms teachers send. It runs every Friday.');
    await s6.fill('#sc-1', 'The CCA teacher in charge checks the totals before they go out.');
    await s6.fill('#sc-2', 'It counted a late form twice; now it flags forms after Thursday.');
    for (const bad of ['not a link', 'javascript:alert(1)']) {
      await s6.fill('#sc-link', bad);
      await s6.click('#showcase-form button[type=submit]');
      if (!/whole link/.test(await s6.textContent('#showcase-error'))) sc.push(`the link "${bad}" was not refused`);
    }
    await s6.fill('#sc-link', link);
    await s6.click('#showcase-form button[type=submit]');
    await s6.waitForFunction(() => location.hash === '#/showcase' && !document.querySelector('main[aria-busy]'));
    if (!/Ready to show/.test(await s6.textContent('.plan >> nth=0'))) sc.push('a full card is not shown as ready');
    await s6.click('a[href="#/show/30"]');
    await s6.waitForSelector('.show h1');
    if ((await s6.textContent('.show h1')).trim() !== 'A CCA points tally that adds up house points from the forms teachers send.') sc.push(`the title is "${(await s6.textContent('.show h1')).trim()}"`);
    if (!/It runs every Friday/.test(await s6.textContent('.show'))) sc.push('the rest of the first answer is missing');
    if ((await s6.locator('.show-q').count()) !== 2) sc.push('the other two answers are not shown');
    if (!/student or staff data/.test(await s6.textContent('[data-show-gate]'))) sc.push('the show screen gives no reminder before the link');
    if (await s6.isVisible('.show-link')) sc.push('the link and QR code show before the reminder');
    await s6.click('[data-show-link]');
    if (!(await s6.isVisible('.show-link svg'))) sc.push('the QR code does not show after the reminder');
    if (await s6.locator('[data-show-gate]').count()) sc.push('the reminder stays on screen once the link shows');
    if ((await s6.evaluate(() => document.activeElement?.getAttribute('href'))) !== link) sc.push('focus does not move to the link');
    const svg = await s6.evaluate(() => document.querySelector('.show-link svg')?.outerHTML || '');
    if (decodeQr(svg) !== link) sc.push('the QR code does not scan to the link');
    if ((await s6.getAttribute('.show-link a', 'href')) !== link) sc.push('the link is not shown');
    await s6.click('[data-show-copy]');
    await s6.waitForFunction(() => /Copied/.test(document.querySelector('#show-status').textContent));
    const copied = await s6.evaluate(() => navigator.clipboard.readText());
    if (!copied.includes('It counted a late form twice') || !copied.includes(`Link: ${link}`)) sc.push('the copied card is not whole');
    const [dl] = await Promise.all([s6.waitForEvent('download'), s6.click('[data-show-download]')]);
    if (dl.suggestedFilename() !== '201 showcase day 30.txt' || readFileSync(await dl.path(), 'utf8') !== copied) sc.push('the downloaded card is not the same as the copy');
    await at('?group=days&on=2027-04-08', '#/today');
    if (!(await s6.locator('a[href="#/show/30"]').count())) sc.push('Today on the showcase does not point to the show screen');
    await at('', '#/plans');
    if (!(await s6.locator('a[href="#/showcase/30"]').count())) sc.push('the day 30 plan does not point to the card');
    await at('', '#/journal');
    await s6.click('summary:has-text("Keep or move")');
    const [bk] = await Promise.all([s6.waitForEvent('download'), s6.click('[data-export=backup]')]);
    backup = readFileSync(await bk.path(), 'utf8');
    const saved = JSON.parse(backup).showcase || {};
    if (!saved['30'] || saved['30'].link !== link) sc.push('the journal backup does not carry the showcase card');
  } catch (e) {
    sc.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await c6.close();

  // A new phone: the backup brings the card back.
  const c7 = await newContext({ viewport: { width: 390, height: 844 } });
  const s7 = await c7.newPage();
  s7.on('pageerror', (e) => sce.push(e.message));
  try {
    if (backup) {
      await openScreen(s7, `#/journal`);
      await s7.setInputFiles('[data-restore]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
      await s7.waitForFunction(() => /Restored/.test(document.querySelector('main [role=status]')?.textContent || ''));   // main's own; the opening line is a status too (v0.74)
      if (!/1 showcase card/.test(await s7.textContent('main [role=status]'))) sc.push('the restore does not mention the showcase card');
      await openScreen(s7, `#/showcase`);
      if (!/Ready to show/.test(await s7.textContent('.plan >> nth=0'))) sc.push('the restored card is not on the new phone');
    }
  } catch (e) {
    sc.push(`stopped on the new phone: ${e.message.split('\n')[0]}`);
  }
  await c7.close();

  // Saved state someone tampered with: no script runs, no unsafe link shows.
  const c8 = await newContext({ viewport: { width: 390, height: 844 } });
  await c8.addInitScript(() => {
    localStorage.setItem('201:showcase', JSON.stringify({ 30: { answers: [{ prompt: '<b>q</b>', text: '<img src=x onerror="window.hit=1">Tally' }], link: 'javascript:window.hit=1' } }));
  });
  const s8 = await c8.newPage();
  try {
    await openScreen(s8, `#/show/30`);
    const bad = await s8.evaluate(() => ({ img: document.querySelectorAll('main img, main b').length, js: [...document.querySelectorAll('a')].some((a) => /^javascript:/i.test(a.getAttribute('href') || '')), hit: !!window.hit }));
    if (bad.img || bad.js || bad.hit) sc.push(`a tampered card got through: ${JSON.stringify(bad)}`);
  } catch (e) {
    sc.push(`stopped on a tampered card: ${e.message.split('\n')[0]}`);
  }
  await c8.close();
  if (sce.length) sc.push(...sce.map((e) => `page error: ${e}`));
  if (sc.length) fail('flow     showcase', sc); else pass('flow     showcase');

  // Keep your work safe: the browser is asked once to keep our data, Today nudges until there is a backup,
  // the keep screen makes one and restores it on a new phone, and changed writing with an old backup brings the nudge back.
  const kp = [];
  const kerr = [];
  const asked = async (pg) => Number(await pg.evaluate(() => localStorage.getItem('201:test-persist') || 0));
  const c9 = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await c9.addInitScript(() => {
    if (!navigator.storage) return;
    navigator.storage.persisted = async () => false;
    navigator.storage.persist = async () => {
      localStorage.setItem('201:test-persist', String(Number(localStorage.getItem('201:test-persist') || 0) + 1));
      return true;
    };
  });
  const k = await c9.newPage();
  k.on('pageerror', (e) => kerr.push(e.message));
  const kat = async (q, hash) => {
    await openScreen(k, `${q}${hash}`);
  };
  const nudge = () => k.locator('main a[href="#/keep"]', { hasText: /backup/ }).count();
  const note = async (words) => {
    await kat('', '#/journal/note');
    await k.locator('textarea').first().fill(words);
    await k.click('button[type=submit]');
    await k.waitForSelector('.entry');
  };
  let keepBackup = '';
  try {
    await kat('?group=days&on=2027-02-16', '#/today');
    if (await nudge()) kp.push('Today asks for a backup before anything is written');
    await note('Tried the quick wins on the school website.');
    if ((await asked(k)) !== 1) kp.push(`the browser was asked ${await asked(k)} times to keep our data after the first save, want once`);
    await note('The summary missed the dates; check them next time.');
    if ((await asked(k)) !== 1) kp.push('the browser was asked again on a later save');
    await kat('', '#/today');
    if (!(await nudge())) kp.push('Today does not ask for a first backup once there is writing');
    await k.click('main a[href="#/keep"]');
    await k.waitForSelector('h1:has-text("Shall we keep your work safe?")');
    const before = await k.textContent('main');
    if (!/2 journal entries/.test(before)) kp.push('the keep screen does not say what the phone holds');
    if (!/not made a backup/.test(before)) kp.push('the keep screen does not say there is no backup yet');
    const [dl] = await Promise.all([k.waitForEvent('download'), k.click('[data-keep-backup]')]);
    keepBackup = readFileSync(await dl.path(), 'utf8');
    if (dl.suggestedFilename() !== '201 journal backup.json' || JSON.parse(keepBackup).entries?.length !== 2) kp.push('the backup file is not whole');
    await k.waitForFunction(() => /Backup downloaded/.test(document.querySelector('#keep-status')?.textContent || ''));
    if (!/Your last backup was on/.test(await k.textContent('main'))) kp.push('the keep screen does not show the new backup');
    await kat('', '#/today');
    if (await nudge()) kp.push('Today still asks for a backup straight after one');
    // A week on, with nothing changed: no nudge. Then new writing: a nudge naming the last backup.
    await k.evaluate(() => {
      const b = JSON.parse(localStorage.getItem('201:backup'));
      b.at = new Date(Date.now() - 8 * 86400000).toISOString();
      localStorage.setItem('201:backup', JSON.stringify(b));
    });
    await kat('', '#/today');
    if (await nudge()) kp.push('Today asks for a backup when nothing has changed');
    await note('A third note, after the backup.');
    await kat('', '#/today');
    if (!(await nudge()) || !/changed since your last backup, on/.test(await k.textContent('main'))) kp.push('Today does not ask for a fresh backup when the writing changed and the backup is a week old');
    await k.evaluate(() => {
      const b = JSON.parse(localStorage.getItem('201:backup'));
      b.at = new Date().toISOString();
      localStorage.setItem('201:backup', JSON.stringify(b));
    });
    await kat('', '#/today');
    if (await nudge()) kp.push('Today asks again within a week of the last backup');
    await kat('?group=days&on=2027-07-20', '#/today');
    const after = await k.textContent('main');
    if (/for as long as you need it/.test(after)) kp.push('Today still says the work stays for as long as you need it');
    if (!(await k.locator('main a[href="#/keep"]').count())) kp.push('Today after the course does not point to keeping your work safe');
    await kat('', '#/journal');
    if (/saved state again/.test(await k.textContent('main'))) kp.push('the journal still says "saved state again"');
    if (!(await k.locator('main a[href="#/keep"]').count())) kp.push('the journal does not point to keeping your work safe');
    await kat('', '#/showcase/90');
    if (!/add to their load/.test(await k.textContent('#showcase-form'))) kp.push('the day 90 card does not ask about the tester\'s load');
    if (!/student or staff data/.test(await k.textContent('#showcase-form'))) kp.push('the day 90 card does not warn about what the link opens');
  } catch (e) {
    kp.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await c9.close();

  // A new phone: nothing written, so no backup to make; the restore brings everything back.
  const c10 = await newContext({ viewport: { width: 390, height: 844 } });
  const k2 = await c10.newPage();
  k2.on('pageerror', (e) => kerr.push(e.message));
  try {
    await openScreen(k2, `?group=days#/keep`);
    if (!/Nothing written yet/.test(await k2.textContent('main'))) kp.push('a new phone does not say it holds nothing yet');
    if (!(await k2.isDisabled('[data-keep-backup]'))) kp.push('a backup can be made with nothing to back up');
    if (keepBackup) {
      await k2.setInputFiles('[data-keep-restore]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(keepBackup) });
      await k2.waitForFunction(() => /Restored/.test(document.querySelector('#keep-status')?.textContent || ''));
      if (!/Restored 2 entries/.test(await k2.textContent('#keep-status'))) kp.push(`the restore says "${await k2.textContent('#keep-status')}"`);
      if (!/2 journal entries/.test(await k2.textContent('main'))) kp.push('the restored entries are not counted');
    }
    await k2.setInputFiles('[data-keep-restore]', { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"kind":"journal"}') });
    await k2.waitForFunction(() => /not a journal backup/.test(document.querySelector('#keep-status')?.textContent || ''));
  } catch (e) {
    kp.push(`stopped on the new phone: ${e.message.split('\n')[0]}`);
  }
  await c10.close();
  if (kerr.length) kp.push(...kerr.map((e) => `page error: ${e}`));
  if (kp.length) fail('flow     keep your work safe', kp); else pass('flow     keep your work safe');
}

// ---------- the PowerPoint copy: each deck downloaded, and opened part by part ----------

// The app stores every part uncompressed, so reading the zip needs no library.
function unzipStored(buf) {
  const parts = new Map();
  let at = 0;
  while (at + 30 <= buf.length && buf.readUInt32LE(at) === 0x04034b50) {
    const size = buf.readUInt32LE(at + 18);
    const nameLen = buf.readUInt16LE(at + 26);
    const extra = buf.readUInt16LE(at + 28);
    const name = buf.toString('utf8', at + 30, at + 30 + nameLen);
    const start = at + 30 + nameLen + extra;
    parts.set(name, { method: buf.readUInt16LE(at + 8), crc: buf.readUInt32LE(at + 14), data: buf.subarray(start, start + size) });
    at = start + size;
  }
  const end = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  return { parts, listed: end >= 0 ? buf.readUInt16LE(end + 10) : -1, first: parts.keys().next().value };
}

// ---------- Today and the menu: thinner on a session day, the calendar up in the week before, the menu in three groups ----------

async function todayMenuFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const at = async (q, hash) => {
    await openScreen(p, `?group=days${q}${hash}`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  };
  const has = (sel, text) => p.locator(sel, { hasText: text }).count();
  try {
    await at('&on=2027-02-23', '#/today');
    if (await has('main a[href="#/calendar"]', 'Put every session')) problems.push('on a session day, Today still offers the calendar');
    if (await has('main a[href="#/plans"]', 'plans')) problems.push('on a session day, Today still offers the plans');
    if (!(await has('.card.next a[href="#/journal/log"]', 'learning log'))) problems.push('on a session day, Today does not offer the learning log');
    if (!(await has('main a[href="#/practice/move1"]', 'practice task'))) problems.push('on a session day, Today does not offer the practice task');
    const gap = await p.evaluate(() => {
      const a = document.querySelector('.card.next .actions'); const log = document.querySelector('.card.next .after-actions');
      return a && log ? log.getBoundingClientRect().top - a.getBoundingClientRect().bottom : -1;
    });
    if (gap < 20) problems.push(`the learning log link sits ${gap}px under the buttons, want at least 20`);

    await at('&on=2027-02-16', '#/today');
    if (!(await has('.card.next a[href="#/calendar"]', 'Put every session'))) problems.push('in the week before a session, the calendar is not under What to do now');
    if (!(await has('main a[href="#/plans"]', 'plans'))) problems.push('before a session, Today does not offer the plans');
    await at('&on=2027-02-09', '#/today');
    if (await has('.card.next a[href="#/calendar"]', 'Put every session')) problems.push('two weeks before a session, the calendar is under What to do now');
    if (!(await has('.card:not(.next) a[href="#/calendar"]', 'Put every session'))) problems.push('two weeks before a session, the calendar is not under What comes next');

    // The opening chat has its own slides (v0.26).
    await openScreen(p, `?group=chats&on=2027-01-14#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!(await p.locator('.card.next a[href="#/slides/opening/1"]').count())) problems.push('Today on the opening chat does not open its slides');
    await openScreen(p, `?group=chats&on=2027-01-28#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (await p.locator('a[href="#/slides/opening/1"]').count()) problems.push('Today on Chat 2 offers the opening slides');
    await openScreen(p, `?group=chats&on=2027-04-08#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    if (!(await p.locator('.card.next a[href="#/slides/showcase/1"]').count())) problems.push('Today on the day 30 showcase does not open its slides');
    if (await p.locator('a[href="#/slides/build/1"]').count()) problems.push('Today on the day 30 showcase offers the build time slides');
    await openScreen(p, `?group=days&on=2027-02-23#/today`);
    await p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
    const day1 = await p.$$eval('.card.next a[href^="#/slides/"]', (as) => as.map((a) => a.textContent.trim()));
    if (day1.join(' | ') !== 'Open the slides: Step 1, Root | Open the slides: Step 2, Experiment | Open the slides: Build time') problems.push(`Today on Day 1 offers ${day1.join(' | ')}`);

    await at('', '#/menu');
    const groups = await p.$$eval('nav .menu-group', (hs) => hs.map((h) => h.textContent.trim()));
    if (groups.join('|') !== 'Our sessions|Yours, on this phone|About the course') problems.push(`the menu groups are ${groups.join(', ')}`);
    const yours = await p.evaluate(() => {
      const h = [...document.querySelectorAll('nav .menu-group')].find((x) => /Yours/.test(x.textContent));
      let el = h && h.nextElementSibling; while (el && !el.matches('ul')) el = el.nextElementSibling;
      return el ? [...el.querySelectorAll('a')].map((a) => a.getAttribute('href')) : [];
    });
    if (yours.join(' ') !== '#/journal #/plans #/showcase #/record #/keep #/reset') problems.push(`Yours, on this phone holds ${yours.join(' ')}`);
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     Today and the menu', problems); else pass('flow     Today and the menu');
}

// ---------- the review list on screen: drafts in date order, each with its edit link ----------

// ---------- the certificate: completion only, the name never kept, and only the certificate prints (v0.54) ----------

async function certificateFlow() {
  const problems = [];
  const errs = [];
  const seeded = async (state) => {
    const c = await newContext({ viewport: { width: 390, height: 844 } });
    await c.addInitScript((st) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(st)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
    }, state);
    const pg = await c.newPage();
    pg.on('pageerror', (e) => errs.push(e.message));
    return [c, pg];
  };
  const kept = (pg) => pg.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const tri = (at, score) => ({ at, score, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' });
  let ctx = null;
  try {
    // Part way: move 1 done, and move 3's practice task tried.
    let p;
    [ctx, p] = await seeded({ practice: { 1: '2027-02-23', 3: '2027-03-02' }, checks: { move1: [tri('2027-02-24T01:30:00.000Z', 5)] } });
    await openScreen(p, '#/record');
    if (!(await p.$('.record-sum a[href="#/record/certificate"]'))) problems.push('the record does not link to the certificate');
    await openScreen(p, '#/record/certificate');
    const h1 = (await p.textContent('main h1')).trim();
    if (h1 !== 'Your certificate, once the five steps are done') problems.push(`part way, the certificate screen is headed "${h1}"`);
    if (await p.$('.certificate')) problems.push('part way, a certificate shows');
    if ((await p.$$('.cert-dot.is-done')).length !== 1 || (await p.getAttribute('.cert-dots', 'aria-label')) !== '1 of 5 steps done' || !/One of the five is done so far\./.test(await p.textContent('main'))) problems.push('part way, the dots or the words do not show one move done');
    const left = await p.$$eval('.cert-left li', (ls) => ls.map((l) => [l.textContent.replace(/\s+/g, ' ').trim(), [...l.querySelectorAll('a')].map((a) => a.getAttribute('href'))]));
    const l2 = left.find(([t]) => /^Step 2, Experiment\./.test(t));
    const l3 = left.find(([t]) => /^Step 3, Assign\./.test(t));
    if (left.length !== 4 || !l2 || JSON.stringify(l2[1]) !== '["#/practice/move2","#/checks/move2"]' || !/To finish it, try the practice task, then pass the knowledge check\.$/.test(l2[0]) || !l3 || JSON.stringify(l3[1]) !== '["#/checks/move3"]') problems.push(`what is left reads ${JSON.stringify(left)}`);
    if ((await p.title()) !== 'Your certificate: AI and Leadership 201') problems.push(`the tab reads "${await p.title()}"`);
    const v0 = await axeScan(p);
    if (v0.length) problems.push(...v0.map((x) => `axe on the certificate part way: ${x}`));
    await ctx.close();

    // All five done. Each check fails once, passes the next day at the pass mark, and scores higher a month on:
    // the certificate dates the first pass.
    const practice = {};
    const checks = {};
    for (let n = 1; n <= 5; n++) {
      practice[n] = `2027-03-0${n}`;
      checks[`move${n}`] = [tri(`2027-03-0${n}T02:00:00.000Z`, 2), tri(`2027-03-0${n + 1}T02:00:00.000Z`, 4), tri(`2027-04-0${n}T02:00:00.000Z`, 5)];
    }
    [ctx, p] = await seeded({ practice, checks });
    await openScreen(p, '#/record');
    if (!(await p.$('.record-sum a[href="#/record/certificate"]')) || !/Your certificate is ready to print/.test(await p.textContent('.record-sum'))) problems.push('the record does not say the certificate is ready');
    await openScreen(p, '#/record/certificate');
    await p.waitForSelector('.certificate');
    if ((await p.$$('.cert-dot.is-done')).length !== 5) problems.push('all five done, the dots do not all fill');
    const rows = await p.$$eval('.cert-moves tr', (rs) => rs.map((r) => [...r.querySelectorAll('th, .cert-q, .cert-when')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).join(' | ')));
    if (rows.length !== 5 || !/^Step 1, Root \| .+ \| Practice task tried on Mon 1 Mar 2027; knowledge check passed on Tue 2 Mar 2027$/.test(rows[0]) || !/knowledge check passed on Sat 6 Mar 2027$/.test(rows[4])) problems.push(`the certificate's moves read ${JSON.stringify(rows)}`);
    const cert = (await p.textContent('.certificate')).replace(/\s+/g, ' ');
    if (!cert.includes('Completed on Sat 6 Mar 2027')) problems.push(`the certificate does not date the last move: "${cert.slice(0, 160)}"`);
    if (/\b\d+ of \d+\b/.test(cert) || /\bbest\b/i.test(cert)) problems.push('the certificate shows a score');
    const wp = writingProblems(cert);
    if (wp.length) problems.push(...wp.map((w) => `the certificate: ${w}`));

    // The name: asked for before printing, shown as typed, and never kept.
    const before = await kept(p);
    await p.evaluate(() => { window.printed = 0; window.print = () => { window.printed += 1; }; });
    await p.click('[data-cert-print]');
    if (!/Please type your name first/.test(await p.textContent('#cert-status')) || (await p.evaluate(() => document.activeElement && document.activeElement.id)) !== 'cert-name' || (await p.evaluate(() => window.printed))) problems.push('printing with no name does not ask for it first');
    await p.fill('#cert-name', 'A. Leader');
    if ((await p.textContent('[data-cert-name]')).trim() !== 'A. Leader') problems.push('the name typed does not show on the certificate');
    await p.click('[data-cert-print]');
    if ((await p.evaluate(() => window.printed)) !== 1) problems.push('the print button does not print');
    if ((await kept(p)) !== before) problems.push('typing a name or printing saved something on the phone');
    const v1 = await axeScan(p);
    if (v1.length) problems.push(...v1.map((x) => `axe on the certificate: ${x}`));

    // Printed, the certificate stands alone on the page.
    await p.emulateMedia({ media: 'print' });
    const shown = await p.evaluate(() => ['.certificate', 'header.bar', 'footer', '#cert-name', 'main > h1', 'main > details.how'].map((sel) => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; }));
    if (JSON.stringify(shown) !== '[true,false,false,false,false,false]') problems.push(`printed, the page shows ${JSON.stringify(shown)} for the certificate, the bar, the footer, the name box, the heading and the how it works; want the certificate alone`);
    await p.emulateMedia({ media: 'screen' });

    // Opened afresh, the name has gone.
    await openScreen(p, '#/record/certificate');
    if ((await p.textContent('[data-cert-name]')).trim() !== 'Your name' || (await p.inputValue('#cert-name'))) problems.push('the name came back when the screen opened afresh');
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (ctx) await ctx.close().catch(() => {});
  if (problems.length) fail('flow     the certificate: completion only, dated, the name never kept, and printed alone', problems);
  else pass('flow     the certificate: completion only, dated, the name never kept, and printed alone');
}

// ---------- Start afresh: shows what goes, offers a backup, clears only this app's keys, and only after two taps (v0.28) ----------
async function resetFlow() {
  const problems = [];
  // No relay key from newContext here: the flow counts every key, and the reset screen needs no relay.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const ours = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('201:')).sort());
  const ready = () => p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  const text = async () => (await p.textContent('main')).replace(/\s+/g, ' ');
  try {
    await openScreen(p, `?on=2027-02-24#/reset`);
    await ready();
    if (!/holds nothing from this app yet/.test(await text())) problems.push('an empty phone is not told it holds nothing');
    if (await p.locator('[data-reset-ask]').count()) problems.push('an empty phone is offered the clear button');

    await p.evaluate(() => {
      const put = (k, v) => localStorage.setItem(`201:${k}`, JSON.stringify(v));
      put('group', 'days');
      put('journal', [{ id: 'r1', kind: 'note', date: '2027-02-24', session: '', answers: [{ prompt: 'Note', text: 'Ask for sources.' }], created: '2027-02-24T10:00:00.000Z', updated: '2027-02-24T10:00:00.000Z' }]);
      put('polls', { 'move1/2': 1 });
      put('live', { code: 'K7Q2', voter: 'aaaaaaa9' });
      put('calendar', { group: 'days', on: '2027-02-20', reminder: 'none', sessions: [] });
      localStorage.setItem('other:keep', 'x');   // another app at this address
    });
    await p.reload({ waitUntil: 'networkidle' });
    await ready();
    const items = await p.$$eval('#reset-holds ~ ul li', (lis) => lis.map((l) => l.textContent.trim()));
    const want = ['Your group (the three day group)', '1 journal entry', 'Your answers in the session slides', 'Your place in live room K7Q2'];
    for (const w of want) if (!items.includes(w)) problems.push(`the list of what goes lacks "${w}": ${items.join(' | ')}`);
    if (!items.some((i) => /small settings/.test(i))) problems.push('the list does not mention the small settings');
    if (!(await p.locator('#reset-keep ~ p a[href="#/keep"]').count())) problems.push('there is writing, and no offer of a backup first');
    if (!(await p.isVisible('[data-reset-ask]')) || await p.isVisible('[data-reset-go]')) problems.push('the first tap is not the only button showing');
    if ((await ours()).length !== 5) problems.push(`opening the screen changed what is kept: ${(await ours()).join(', ')}`);

    await p.click('[data-reset-ask]');
    if (!(await p.isVisible('[data-reset-go]'))) problems.push('the first tap does not ask to confirm');
    if (await p.evaluate(() => document.activeElement && document.activeElement.id) !== 'reset-q') problems.push('the question does not take focus after the first tap');
    problems.push(...(await axeScan(p)).map((x) => `axe while asking to confirm: ${x}`));
    await p.click('[data-reset-keep]');
    if (await p.isVisible('[data-reset-go]') || !(await p.isVisible('[data-reset-ask]'))) problems.push('Keep it all does not step back');
    if ((await ours()).length !== 5) problems.push('Keep it all cleared something');

    await p.click('[data-reset-ask]');
    await p.waitForTimeout(500);
    await Promise.all([p.waitForEvent('load'), p.click('[data-reset-go]')]);
    await ready();
    if (!p.url().endsWith('?on=2027-02-24#/reset/done')) problems.push(`after clearing, the address is ${p.url()}`);
    if ((await ours()).length) problems.push(`keys left after clearing: ${(await ours()).join(', ')}`);
    if (await p.evaluate(() => localStorage.getItem('other:keep')) !== 'x') problems.push('clearing touched another app\'s key');
    if (!/This phone is clear/.test(await text())) problems.push('the screen after clearing does not say the phone is clear');
    await p.click('main a[href="#/today"]');
    await p.waitForSelector('#group-form');
    if ((await p.textContent('h1')).trim() !== 'Which group are you in?') problems.push('after clearing, Today does not ask for the group');

    // A facilitator running a room is asked to close it first, and is offered no clear button.
    await p.evaluate(() => localStorage.setItem('201:host', JSON.stringify({ code: 'K7Q2', id: 'hostcheck1', deck: 'move1', n: 2, show: false, votes: {} })));
    await openScreen(p, `#/reset`);
    await ready();
    if (!(await p.locator('#reset-room').count()) || await p.locator('[data-reset-ask]').count()) problems.push('a running room does not ask to be closed first');
    // The address #/reset/done clears nothing on its own.
    await openScreen(p, `#/reset/done`);
    await ready();
    if (!(await ours()).includes('201:host') || /This phone is clear/.test(await text())) problems.push('#/reset/done with something kept says the phone is clear, or cleared it');
    if (await p.isVisible('footer a[href="#/reset"]')) problems.push('the footer offers Start afresh on its own screen');

    // Start afresh is a tap away on Today, on a session day and after the last one, and in the footer of every other screen (v0.34).
    for (const [on, what] of [['2027-02-23', 'a session day'], ['2027-12-31', 'after the last session']]) {
      await openScreen(p, `?group=days&on=${on}#/today`);
      await ready();
      if (!(await p.locator('main .afresh a[href="#/reset"]').count())) problems.push(`Today on ${what} has no Start afresh link`);
      if (!(await p.isVisible('footer a[href="#/reset"]'))) problems.push(`the footer on Today, ${what}, has no Start afresh link`);
    }
    await openScreen(p, `#/schedule`);
    await ready();
    await p.click('footer a[href="#/reset"]');
    if (!(await p.waitForFunction(() => location.hash === '#/reset' && /^Start afresh/.test(document.title), null, { timeout: 5000 }).catch(() => null))) problems.push('the footer link does not open Start afresh');
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     start afresh', problems); else pass('flow     start afresh');
}

// What a leader loads before tapping anything (audit 28, F28): under 250 KB, with the live room and the
// PowerPoint copy left until their screens open (v0.32). Then the live room loads, and leaving it is clean.
async function weightFlow() {
  const problems = [];
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const got = [];
  p.on('response', async (r) => {
    try { got.push([new URL(r.url()).pathname.replace(/^\/201\//, ''), (await r.body()).length]); } catch { /* a response with no body */ }
  });
  const ready = () => p.waitForFunction(() => !document.querySelector('main[aria-busy]'));
  let kb = 0;
  try {
    await openScreen(p, `?group=days&on=2027-02-23`);
    await ready();
    await p.waitForTimeout(300);
    kb = got.reduce((a, [, n]) => a + n, 0) / 1024;
    if (!got.length) problems.push('no files were counted');
    // The line came down from 250 KB to 230 KB once the screens opened now and then took their styles with them
    // (v0.60, audit 56, F57), so the next creep shows sooner.
    if (kb > 230) problems.push(`Today loads ${kb.toFixed(0)} KB before a tap, over the 230 KB line`);
    const early = got.map(([u]) => u).filter((u) => /^assets\/((live|sync|tablemap|pptx|journal|review|runsheet|record|reset|toys|diagrams)\.js|(scored|record|pictures|review)\.css)$/.test(u));
    if (early.length) problems.push(`Today loads ${early.join(', ')}, which only their own screens use`);
    got.length = 0;
    await p.click('.card.next a[href="#/live"]');
    await p.waitForSelector('h1:has-text("Join the live session")');
    await ready();
    if (!got.some(([u]) => u === 'assets/live.js')) problems.push('the live room did not load when its screen opened');
    await p.click('#menu-link');
    await p.waitForSelector('#menu-link:has-text("Close")');
    await openScreen(p, `?on=2027-02-23#/host`);
    await p.waitForSelector('#host-form');
    await p.click('#menu-link');
    await p.waitForSelector('#menu-link:has-text("Close")');
    // When the live room cannot load, the screen says so, and Try again loads it once the connection is back.
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errs.push(e.message));
    await q.route('**/assets/live.js', (r) => r.abort());
    await openScreen(q, `?on=2027-02-23#/live`);
    await q.waitForSelector('h1:has-text("We could not load the course")');
    await q.unroute('**/assets/live.js');
    await q.click('[data-retry]');
    await q.waitForSelector('h1:has-text("Join the live session")', { timeout: 5000 }).catch(() => problems.push('Try again did not load the live room once the connection was back'));
    // Each screen opened now and then loads its own styles, and draws only once they have loaded (v0.60, audit 56, F57).
    const SHEETS = [['#/checks/move1', 'scored'], ['#/toys/data', 'scored'], ['#/record', 'record'], ['#/record/certificate', 'record'], ['#/diagrams/voice', 'pictures'], ['#/slides/move3/4', 'pictures'], ['#/live', 'pictures'], ['#/review', 'review']];
    for (const [route, name] of SHEETS) {
      const s = await ctx.newPage();
      const asked = [];
      s.on('request', (r) => asked.push(new URL(r.url()).pathname.replace(/^\/201\//, '')));
      s.on('pageerror', (e) => errs.push(e.message));
      await openScreen(s, `?on=2027-02-23${route}`);
      if (!asked.includes(`assets/${name}.css`)) problems.push(`${route} did not load assets/${name}.css`);
      const styled = await s.evaluate((n) => [...document.styleSheets].some((x) => (x.href || '').endsWith(`assets/${n}.css`) && x.cssRules.length > 0), name);
      if (!styled) problems.push(`${route} drew before assets/${name}.css had loaded`);
      await s.close();
    }
    // A sheet that fails to load says so, and Try again loads it once the connection is back.
    const t = await ctx.newPage();
    t.on('pageerror', (e) => errs.push(e.message));
    await t.route('**/assets/record.css', (r) => r.abort());
    await openScreen(t, `?on=2027-02-23#/record`);
    await t.waitForSelector('h1:has-text("We could not load the course")');
    await t.unroute('**/assets/record.css');
    await t.click('[data-retry]');
    await t.waitForSelector('h1:has-text("What have we done so far?")', { timeout: 5000 }).catch(() => problems.push('Try again did not load the record once its styles could load'));
    await t.close();
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  await ctx.close();
  if (problems.length) fail('flow     the start stays light', problems); else pass(`flow     the start stays light: Today loads ${kb.toFixed(0)} KB before a tap`);
}

// ---------- Ask first: the question before the content, on a phone alone and in a live room (v0.29) ----------
async function askFlow() {
  const problems = [];
  const errs = [];
  const watch = (page, who) => page.on('pageerror', (e) => errs.push(`${who}: ${e.message}`));
  // The first Ask first slide in move 2, read from the deck itself.
  const src = readFileSync(join(APP, 'content/sessions/move2.md'), 'utf8').replace(/\r/g, '');
  const chunks = src.split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
  const n = chunks.findIndex((c) => /^Ask first:/m.test(c)) + 1;
  const c = chunks[n - 1];
  const question = c.match(/^##\s+(.+)$/m)[1].trim();
  const held = c.split(/^Ask first:/m)[1];
  const options = held.split('\n').filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, '').trim());
  const answer = Number(c.match(/^Answer:\s*(\d+)/m)[1]) - 1;
  const heldTitle = held.match(/^##\s+(.+)$/m)[1].trim();
  const wrong = answer === 0 ? 1 : 0;
  const { inSentence } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  const said = inSentence(options[answer]);
  const anim = (p, sel) => p.$eval(sel, (el) => getComputedStyle(el).animationName);
  const animB = (p, sel) => p.$eval(sel, (el) => getComputedStyle(el, '::before').animationName);
  // Every property any animation on the page changes, apart from opacity: a phone that asks for less motion should have none.
  const moving = (p) => p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))]
    .filter((k) => !['offset', 'computedOffset', 'easing', 'composite', 'opacity'].includes(k)));
  const ctxs = [];
  const open = async (opts, who) => { const x = await newContext(opts); ctxs.push(x); const pg = await x.newPage(); watch(pg, who); return pg; };
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await test().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 50)); }
    problems.push(`timed out: ${what}`);
    return false;
  };
  try {
    // On a phone alone: guess, then show the answer; it stays shown.
    const q = await open({ viewport: { width: 390, height: 844 } }, 'phone alone');
    await openScreen(q, `#/slides/move2/${n}`);
    await q.waitForSelector('[data-reveal]');
    if ((await q.textContent('h1')).trim() !== question) problems.push(`slide ${n} is titled "${await q.textContent('h1')}", want the question`);
    if (await q.isVisible('#ask-answer') || await q.isVisible(`h2:has-text("${heldTitle}")`)) problems.push('the answer shows before the leader has guessed');
    if (!/have a guess first/.test(await q.textContent('main'))) problems.push('no line asks for a guess first');
    await q.click(`.poll .choice >> nth=${wrong}`);
    if (!(await q.locator('.choice.chose').count())) problems.push('a choice made gets no motion');
    if (await animB(q, '.choice.chose') !== 'sweep') problems.push('a choice made does not fill with colour');
    if (await animB(q, '.poll .status.said') !== 'tick') problems.push('the saved line gets no tick');
    await q.click('[data-reveal]');
    if (!(await q.isVisible('#ask-answer')) || !(await q.isVisible(`h2:has-text("${heldTitle}")`))) problems.push('Show the answer does not show what was held back');
    const line = (await q.textContent('.ask-right')).trim();
    if (line !== `The answer is ${said}.`) problems.push(`after a wrong guess the answer reads "${line}"`);
    if (await q.evaluate(() => document.activeElement && document.activeElement.className) !== 'ask-right') problems.push('the answer does not take focus');
    const marked = await q.$$eval('.poll .choice', (cs) => cs.map((x, i) => [i, x.classList.contains('is-answer'), x.textContent.includes('The answer')]).filter(([, a, b]) => a || b));
    if (JSON.stringify(marked) !== JSON.stringify([[answer, true, true]])) problems.push(`the marked options are ${JSON.stringify(marked)}, want only ${answer} marked in words`);
    if (!/Yours/.test(await q.textContent(`.poll .choice >> nth=${wrong}`))) problems.push('a wrong guess is not marked as the leader\'s own once the answer shows');
    if (!(await q.$eval('fieldset.ask-poll', (f) => f.disabled))) problems.push('the guess can still change once the answer shows');
    if (await anim(q, '#ask-answer') !== 'arrive') problems.push('the answer arrives without its motion');
    if (await animB(q, '.choice.is-answer') !== 'sweep') problems.push('the answer\'s option does not fill with colour');
    if (await anim(q, '.pill.answer-pill') !== 'pop') problems.push('the answer\'s pill does not pop in');
    problems.push(...(await axeScan(q)).map((x) => `axe with the answer shown: ${x}`));
    await q.reload({ waitUntil: 'networkidle' });
    await q.waitForSelector('#ask-answer');
    if (!(await q.isVisible('#ask-answer')) || await q.isVisible('[data-reveal]')) problems.push('the answer is hidden again after a reload');
    if (await anim(q, '#ask-answer') !== 'none') problems.push('the answer moves again on a later visit');

    // A phone that asks for less motion sees a gentle version (v0.35): fades and colour, and nothing that moves.
    const still = await open({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }, 'phone, less motion');
    await openScreen(still, `#/slides/move2/${n}`);
    await still.click(`.poll .choice >> nth=${answer}`);
    if (await animB(still, '.choice.chose') !== 'glow') problems.push('on a phone that asks for less motion, a choice made does not fade in its colour');
    await still.click('[data-reveal]');
    if ((await still.textContent('.ask-right')).trim() !== `The answer is ${said}, as you said.`) problems.push('a right guess is not acknowledged');
    if (await anim(still, '#ask-answer') !== 'fade') problems.push('on a phone that asks for less motion, the answer does not fade in');
    const moved = await moving(still);
    if (moved.length) problems.push(`on a phone that asks for less motion, something still moves: ${moved.join(', ')}`);

    // In a live room: the console holds the answer back, then shows it to every phone and the screen.
    const hp = await open({ viewport: { width: 1280, height: 800 } }, 'console');
    await openScreen(hp, `#/host`);
    await hp.evaluate(({ n }) => localStorage.setItem('201:host', JSON.stringify({ code: 'A5K9', id: 'askcheck01', deck: 'move2', n, show: false, votes: {} })), { n });
    await openScreen(hp, `#/host/A5K9`);
    await hp.waitForSelector('[data-reveal]');
    if ((await hp.textContent('#ask-h')).trim() !== 'The answer, for your eyes only') problems.push('the console does not hold the answer for the facilitator alone');
    const pp = await open({ viewport: { width: 390, height: 844 } }, 'phone in the room');
    await openScreen(pp, `#/live/A5K9`);
    const sp = await open({ viewport: { width: 1920, height: 1080 } }, 'screen');
    await openScreen(sp, `#/screen/A5K9`);
    await until(async () => (await pp.textContent('h1')).trim() === question, 8000, 'the phone shows the question');
    await until(async () => (await sp.textContent('h1')).trim() === question, 8000, 'the screen shows the question');
    if (await pp.isVisible('#ask-answer') || !(await pp.isVisible('.ask-wait'))) problems.push('the phone shows the answer before the facilitator does, or does not say who will');
    if (await pp.locator('[data-reveal]').count()) problems.push('a phone in a room can show the answer itself');
    if (await sp.isVisible('#ask-answer') || (await sp.locator('.poll-list li').count()) !== options.length) problems.push('the screen shows the answer early, or not every option');
    await pp.click(`.poll .choice >> nth=${answer}`);
    await until(async () => /1 answer\b/.test(await hp.textContent('#host-results')), 8000, 'the console counts the vote');
    if (!(await hp.locator('#host-results .is-answer').count())) problems.push('the console does not mark the answer for the facilitator');
    await hp.click('[data-show]');
    await until(async () => (await pp.locator('#room-results .results.grow').count()) > 0, 8000, 'the phone shows the results, growing');
    await until(async () => /showing how the room answered/.test(await pp.textContent('#live-said')), 3000, 'the phone says the results are showing');
    if (await pp.locator('#room-results .is-answer').count()) problems.push('the phone\'s results mark the answer before it is shown');
    if (await anim(pp, '#room-results .result-bar rect') !== 'bar-grow') problems.push('the bars do not grow as they first show');
    await hp.click('[data-reveal]');
    await until(async () => pp.isVisible('#ask-answer'), 8000, 'the phone shows the answer');
    await until(async () => sp.isVisible('#ask-answer'), 8000, 'the screen shows the answer');
    if ((await pp.textContent('.ask-right')).trim() !== `The answer is ${said}, as you said.`) problems.push(`the phone's answer reads "${await pp.textContent('.ask-right')}"`);
    await until(async () => (await pp.textContent('#live-said')).trim() === `The answer is ${said}, as you said.`, 3000, 'the phone says the answer');
    if (!(await pp.$eval('fieldset.ask-poll', (f) => f.disabled))) problems.push('a phone can change its guess once the answer shows');
    if (!/The answer/.test(await pp.textContent('#room-results .is-answer'))) problems.push('the phone\'s results do not mark the answer in words');
    if (!(await sp.locator('#room-results .is-answer.arrive').count())) problems.push('the screen does not mark the answer as it arrives');
    if ((await hp.textContent('#ask-h')).trim() !== 'The answer, showing to the room') problems.push('the console does not say the answer is showing');
    if (await pp.isVisible('.ask-wait')) problems.push('the phone still says the facilitator will show the answer');
    problems.push(...(await axeScan(pp)).map((x) => `axe on the phone with the answer shown: ${x}`));
    problems.push(...(await axeScan(sp)).map((x) => `axe on the screen with the answer shown: ${x}`));
    // On to the next slide and back: the answer is held back again, and the phone's guess stays.
    await hp.click('[data-go="1"]');
    await until(async () => (await pp.textContent('h1')).trim() !== question, 8000, 'the phone moves on');
    await hp.click('[data-go="-1"]');
    await until(async () => (await pp.textContent('h1')).trim() === question, 8000, 'the phone comes back');
    if (await pp.isVisible('#ask-answer')) problems.push('coming back to the slide shows the answer before the facilitator does');
    if (!(await pp.isChecked(`.poll input >> nth=${answer}`))) problems.push('the phone forgot its guess');
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  for (const x of ctxs) await x.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     ask first', problems); else pass('flow     ask first');
}

async function reviewFlow() {
  const { readingMinutes, newest } = await import(pathToFileURL(join(APP, 'assets/review.js')).href);
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await openScreen(p, `#/host`);
    if (!(await p.$('main a[href="#/review"]'))) problems.push('the console does not link to the review list');
    if (!/PowerPoint copy of the day's slides/.test(await p.textContent('main'))) problems.push('the rehearsal card does not mention the PowerPoint copy');

    await openScreen(p, `?on=2026-12-13#/review`);
    await p.waitForSelector('.review-count');
    const items = await p.$$eval('.review-item', (els) => els.map((e) => ({
      path: e.dataset.path,
      date: e.dataset.date,
      edit: [...e.querySelectorAll('a')].find((a) => /GitHub/.test(a.textContent))?.getAttribute('href') || '',
      read: [...e.querySelectorAll('a')].find((a) => /^Read it/.test(a.textContent))?.getAttribute('href') || '',
    })));
    const want = REVIEW.entries.filter((e) => e.draft).map((e) => e.path.replace(/\.md$/, ''));
    const got = items.map((i) => i.path);
    if (got.length !== want.length || want.some((w) => !got.includes(w))) problems.push(`the list shows ${got.length} drafts (${got.join(', ')}), want ${want.length} (${want.join(', ')})`);
    for (let i = 1; i < items.length; i++) {
      if (items[i].date < items[i - 1].date) problems.push(`${items[i].path} (${items[i].date}) comes after ${items[i - 1].path} (${items[i - 1].date})`);
    }
    // When each is first needed, by the schedule's placeholder dates, across both groups.
    const dates = { schedule: '2027-01-14', practice: '2027-01-28', 'sessions/move2': '2027-02-11', 'sessions/move3': '2027-02-25', 'sessions/move4': '2027-03-02', 'sessions/move5': '2027-03-09', showcase: '2027-04-08', 'sessions/build': '2027-01-28', runsheet: '2027-01-14' };
    for (const [path, date] of Object.entries(dates)) {
      const it = items.find((i) => i.path === path);
      if (it && it.date !== date) problems.push(`${path} is first needed on ${it.date}, want ${date}`);
    }
    for (const it of items) {
      if (it.edit !== `${REVIEW.editAt}${it.path}.md`) problems.push(`${it.path}: edit link is "${it.edit}"`);
      const entry = REVIEW.entries.find((e) => e.path === `${it.path}.md`);
      if (entry && it.read !== entry.shows) problems.push(`${it.path}: read link is "${it.read}", want "${entry.shows}"`);
    }
    const heads = await p.$$eval('.review-when h2', (hs) => hs.map((h) => h.textContent.trim()));
    if (heads[0] !== 'Needed by Thu 14 Jan 2027, in 32 days') problems.push(`the first heading is "${heads[0]}"`);
    const subs = await p.$$eval('.review-when .example-tags', (ps) => ps.map((x) => x.textContent.trim()));
    if (!subs.includes('For Showcase, day 30, in both groups.')) problems.push(`no heading says the day 30 showcase is in both groups: ${subs.join(' | ')}`);
    const approved = REVIEW.entries.filter((e) => e.exists && !e.draft).length;
    const count = (await p.textContent('.review-count')).trim();
    if (count !== `${want.length} pages to review, and ${approved} approved.`) problems.push(`the count says "${count}"`);
    const done = await p.$$eval('.review-done a', (as) => as.map((a) => [a.textContent.trim(), a.getAttribute('href')]));
    if (done.length !== approved) problems.push(`the approved list holds ${done.length} pages, want ${approved}: ${JSON.stringify(done)}`);
    const m1 = items.find((i) => i.path === 'sessions/move1');
    if (!m1 || m1.read !== '#/slides/move1/2' || m1.date !== '2027-01-28') problems.push(`move 1's new slide is not on the list, read at slide 2 and needed by Chat 2: ${JSON.stringify(m1)}`);

    // The pages needed next show in full, and later dates fold to one line each (v0.33, audit 28, F41).
    const folds = () => p.$$eval('.review-when', (ss) => ss.map((x) => ({
      open: x.classList.contains('review-now'),
      folded: !!x.querySelector('details.review-later:not([open])'),
      says: x.querySelector('.review-later > summary')?.textContent.trim() || '',
      n: x.querySelectorAll('.review-item').length,
      mins: [...x.querySelectorAll('.review-mins')].reduce((a, e) => a + Number((e.textContent.match(/\d+/) || [0])[0]), 0),
      seen: [...x.querySelectorAll('.review-item')].filter((i) => i.checkVisibility()).length,   // a closed fold keeps its boxes, unseen
    })));
    const f1 = await folds();
    if (!f1[0]?.open || f1[0].seen !== f1[0].n) problems.push('the pages needed next are not all shown');
    f1.slice(1).forEach((g, i) => {
      if (g.open || !g.folded || g.seen) problems.push(`the date after next, number ${i + 2}, is not folded`);
      const mins = (m) => `about ${m} minute${m === 1 ? '' : 's'}`;
      if (g.says !== `${g.n === 1 ? 'Show the one page' : `Show these ${g.n} pages`}, ${mins(g.mins)}`) problems.push(`a fold says "${g.says}" for ${g.n} pages, ${g.mins} minutes`);
    });
    // Each page says about how long it takes to read, and each open date adds them up (v0.37, audit 35, F44).
    const timed = await p.$$eval('.review-item', (els) => els.map((e) => [e.dataset.path, e.querySelector('.review-mins')?.textContent.trim() || '']));
    for (const [path, says] of timed) {
      const m = readingMinutes(readFileSync(join(APP, 'content', `${path}.md`), 'utf8'));
      const want = `About ${m} minute${m === 1 ? '' : 's'} to read`;
      if (says !== want) problems.push(`${path} says "${says}", want "${want}"`);
    }
    const first = f1[0];
    const firstSays = (await p.textContent('.review-now .review-total'))?.trim();
    const firstWant = `${first.n === 1 ? 'One page' : `${first.n} pages`}, about ${first.mins} minute${first.mins === 1 ? '' : 's'} to read${first.n === 1 ? '' : ' in all'}.`;
    if (firstSays !== firstWant) problems.push(`the first date says "${firstSays}", want "${firstWant}"`);
    // What is new: the three newest versions, each with a Try it link that opens a screen (v0.37, F43).
    const wantNew = newest(readFileSync(join(APP, 'VERSIONS.md'), 'utf8'));
    const gotNew = await p.$$eval('.review-new li', (ls) => ls.map((l) => ({ v: l.querySelector('.pill')?.textContent.trim(), href: l.querySelector('a')?.getAttribute('href') || '' })));
    if (wantNew.length !== 3 || gotNew.length !== 3) problems.push(`what is new shows ${gotNew.length} versions, want the 3 newest`);
    wantNew.forEach((w, i) => {
      if (gotNew[i]?.v !== `v${w.version}`) problems.push(`what is new, line ${i + 1}, shows ${gotNew[i]?.v}, want v${w.version}`);
      if (!w.tryAt || gotNew[i]?.href !== w.tryAt) problems.push(`v${w.version}: Try it is "${gotNew[i]?.href}", want the Try it line in VERSIONS.md ("${w.tryAt}")`);
    });
    for (const w of wantNew.filter((x) => x.tryAt)) {
      const q = await ctx.newPage();
      await openScreen(q, `${w.tryAt}`);
      const h1 = (await q.waitForSelector('main h1', { timeout: 5000 }).then((h) => h.textContent(), () => '')) || '';
      if (!h1.trim() || /not here|could not load/i.test(h1)) problems.push(`v${w.version}: Try it (${w.tryAt}) opens "${h1.trim()}"`);
      await q.close();
    }
    // Facts to check again (v0.65, audit 63, F60): every page names the facts that will be more than 60 days old by the
    // session that next needs it, worked out here from the content and the dates the list shows, and nothing else.
    const { factChecks, FRESH_DAYS, counted } = await import(pathToFileURL(join(APP, 'assets/review.js')).href);
    const sample = factChecks('Notes: Checked by web search on 12 Dec 2026, and again on 3 Jan 2027. A figure from 2026.\n- The switches were [checked](https://x.test/) on 9 Feb 2027.');
    if (JSON.stringify(sample.map((f) => f.date)) !== '["2027-01-03","2027-02-09"]' || !/^Checked by web search/.test(sample[0]?.said || '')) problems.push(`the list reads checked dates as ${JSON.stringify(sample)}`);
    const ageAt = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
    const shown = await p.$$eval('.review-item', (els) => els.map((e) => [e.dataset.path, e.dataset.date, e.querySelectorAll('.review-due li').length, e.querySelector('.review-due p')?.textContent.trim() || '']));
    let flagged = 0;
    for (const [path, date, n, says] of shown) {
      const due = factChecks(readFileSync(join(APP, 'content', `${path}.md`), 'utf8')).filter((f) => ageAt(f.date, date) > FRESH_DAYS);
      flagged += due.length;
      if (n !== due.length) problems.push(`${path} names ${n} facts to check again, want ${due.length} (${due.map((f) => f.date).join(', ')})`);
      if (due.length === 1 && !says.includes(`will be ${ageAt(due[0].date, date)} days old`)) problems.push(`${path} says "${says}"`);
    }
    if (!flagged) problems.push('no fact is named to check again; on 13 Dec 2026, the move 2 slides checked on 12 Dec 2026 are 61 days old by Thu 11 Feb 2027');
    const dueTop = (await p.textContent('.review-due-all').catch(() => '')) || '';
    if (flagged && !dueTop.includes(`${counted(flagged, 'fact', 'facts')} on`)) problems.push(`the top of the list says "${dueTop.trim().slice(0, 160)}", want ${flagged} facts`);
    await p.click('.review-later >> nth=0 >> summary');
    if (!(await p.locator('.review-later >> nth=0 >> .review-item >> nth=0').isVisible())) problems.push('opening a fold does not show its pages');
    if (await p.$('.review-fix, .review-problems')) problems.push('the review list says something did not read, on content that reads');
    await openScreen(p, `?on=2027-02-01#/review`);
    await p.waitForSelector('.review-count');
    const f2 = await folds();
    const opened = f2.map((g) => g.open);
    if (opened.slice(0, 3).join() !== 'true,true,true' || opened.slice(3).some(Boolean)) problems.push(`on 1 Feb 2027 the open dates are ${opened.join(', ')}, want the two already needed and the next one`);

    // A line that does not read is named beside its page, even on a folded date, and at the top (v0.50, F51).
    const b = await ctx.newPage();
    b.on('pageerror', (e) => errs.push(e.message));
    const deck = readFileSync(join(APP, 'content/sessions/move5.md'), 'utf8').replace('Picture: ship', 'Picture: Ship');
    await b.route('**/content/sessions/move5.md', (r) => r.fulfill({ status: 200, contentType: 'text/markdown', body: deck }));
    await openScreen(b, `#/review`);
    await b.waitForSelector('.review-count');
    const top = (await b.textContent('.review-fix').catch(() => '')) || '';
    if (!/One page has a line the app could not read/.test(top) || !/Step 5 slides/.test(top)) problems.push(`with a broken Picture line, the top of the list says "${top.trim().slice(0, 160)}"`);
    const box = b.locator('.review-item[data-path="sessions/move5"] .review-problems');
    if (!(await box.count()) || !(await box.isVisible())) problems.push('the broken page does not show what did not read, or its date stays folded');
    else if (!/names no picture/.test(await box.textContent())) problems.push(`the broken page says "${(await box.textContent()).trim().slice(0, 160)}"`);
    if ((await b.$$('.review-problems')).length !== 1) problems.push('a page that reads is marked as not reading');
    const vb = await axeScan(b);
    if (vb.length) problems.push(...vb.map((x) => `axe on a review list with a line that did not read: ${x}`));
    await b.close();
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     review list', problems); else pass('flow     review list');
}

// The run sheet opens at the session in hand, and folds the other formats (v0.38, audit 35, F45).
async function runsheetFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  const look = async (url) => {
    await openScreen(p, `${url}`);
    await p.waitForSelector('main h1');
    return p.evaluate(() => ({
      open: [...document.querySelectorAll('.runsheet-now')].map((x) => ({ part: x.dataset.part, h: x.querySelector('h2')?.textContent.trim(), says: x.querySelector('.example-tags')?.textContent.trim() || '', top: x.querySelector('h2')?.getBoundingClientRect().top, rows: x.querySelectorAll('tbody tr').length })),
      folded: [...document.querySelectorAll('details.runsheet-later')].map((d) => ({ part: d.dataset.part, open: d.open, seen: [...d.querySelectorAll('tr, p')].filter((e) => e.checkVisibility()).length })),
      others: !!document.querySelector('.runsheet-rest h2'),
      height: document.documentElement.scrollHeight,
    }));
  };
  try {
    await openScreen(p, `#/host`);
    if (!(await p.$('main a[href="#/read/runsheet"]'))) problems.push('the console does not link to the run sheet');

    // 8.30am on Day 2: the day's table is on the first screen, and the rest fold.
    const day2 = await look('?on=2027-03-02#/read/runsheet');
    const d2 = day2.open[0];
    if (day2.open.length !== 1 || d2.part !== 'day2' || d2.h !== 'Day 2: steps 3 and 4') problems.push(`on Day 2 the run sheet opens at ${JSON.stringify(day2.open.map((o) => o.h))}, want Day 2 alone`);
    if (d2 && d2.says !== 'For Day 2, today.') problems.push(`Day 2 says "${d2?.says}", want "For Day 2, today."`);
    if (d2 && !(d2.top < 844)) problems.push(`Day 2's heading starts ${Math.round(d2.top)}px down, below the first screen`);
    if (d2 && d2.rows < 10) problems.push(`Day 2's table shows ${d2.rows} rows`);
    if (day2.folded.length !== 4 || day2.folded.some((f) => f.open || f.seen)) problems.push(`on Day 2 the other formats are not all folded: ${JSON.stringify(day2.folded)}`);
    if (!day2.others) problems.push('the folds have no heading to say what they are');
    await p.$$eval('details.runsheet-later', (ds) => ds.forEach((d) => { d.open = true; }));
    const whole = await p.evaluate(() => document.documentElement.scrollHeight);
    if (day2.height > whole * 0.6) problems.push(`the run sheet on Day 2 is ${day2.height}px, ${Math.round((100 * day2.height) / whole)}% of the whole (${whole}px); want well under`);
    await p.$$eval('details.runsheet-later', (ds) => ds.forEach((d) => { d.open = false; }));   // the same address with a hash would not reload
    await p.click('details.runsheet-later[data-part="day1"] > summary');
    if (!(await p.locator('details.runsheet-later[data-part="day1"] tbody tr >> nth=0').isVisible())) problems.push('opening Day 1 does not show its table');

    // The day before a coffee chat, a week before the showcase, and after the last session.
    const cases = [
      ['?on=2027-02-24#/read/runsheet', 'chat', 'For Chat 4, on Thu 25 Feb 2027, tomorrow.'],
      ['?on=2027-04-01#/read/runsheet', 'showcase', 'For Showcase, day 30, in both groups, on Thu 8 Apr 2027, in 7 days.'],
      ['?on=2026-12-13#/read/runsheet/day3', 'day3', 'For Day 3, on Tue 9 Mar 2027, in about 12 weeks.'],
      ['?on=2026-12-13#/read/runsheet/nope', 'chat', 'For Chat 1: opening, on Thu 14 Jan 2027, in 32 days.'],
    ];
    for (const [url, part, says] of cases) {
      const r = await look(url);
      if (r.open.length !== 1 || r.open[0].part !== part || r.open[0].says !== says) problems.push(`${url} opens ${JSON.stringify(r.open.map((o) => [o.part, o.says]))}, want ${part}, "${says}"`);
      if (r.folded.length !== 4) problems.push(`${url} folds ${r.folded.length} formats, want 4`);
    }
    const after = await look('?on=2027-08-01#/read/runsheet');
    if (after.open.length || after.folded.length !== 5 || after.others) problems.push(`after the last session the run sheet opens ${after.open.length} and folds ${after.folded.length}, want every format folded and no heading over them`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     the run sheet opens at the session in hand', problems); else pass('flow     the run sheet opens at the session in hand');
}

// Knowledge checks: take one, see why, try again, and find every try on the list (v0.39).
async function checksFlow() {
  const { parseChecks } = await import(pathToFileURL(join(APP, 'assets/checks.js')).href);
  const { checks } = parseChecks(readFileSync(join(APP, 'content/checks.md'), 'utf8'));
  const c1 = checks.find((c) => c.move === 1);
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('201:checks') || '{}'));
  const take = async (picks) => {
    await p.waitForSelector('#check-form button[type=submit]');
    for (const [k, v] of picks.entries()) await p.check(`input[name="q${k}"][value="${v}"]`);
    await p.click('#check-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
  };
  try {
    await openScreen(p, `?group=days#/checks`);
    await p.waitForSelector('.checks-list');
    const items = await p.$$eval('.check-item', (ls) => ls.map((l) => l.querySelector('.check-best').textContent.trim()));
    if (items.length !== checks.length) problems.push(`the list shows ${items.length} checks, want ${checks.length}`);
    if (items[0] !== 'Not tried yet. Best taken after Day 1, Tue 23 Feb 2027.') problems.push(`move 1 says "${items[0]}"`);
    if ((await p.textContent('.checks-count')).trim() !== `0 of ${checks.length} checks passed. The pass mark is 4 of 5.`) problems.push(`the count says "${(await p.textContent('.checks-count')).trim()}"`);
    if (await p.$('table.tries')) problems.push('a list with no tries shows a table of tries');

    // Checking with gaps saves nothing, and says which question to answer.
    await openScreen(p, `#/checks/move1`);
    await p.waitForSelector('#check-form');
    await p.check('input[name="q0"][value="0"]');
    await p.click('#check-form button[type=submit]');
    const gap = (await p.textContent('#check-error')).trim();
    if (gap !== `Please answer question 2 before we check, and ${c1.questions.length - 2} more after it.`) problems.push(`with gaps, it says "${gap}"`);
    if (!(await p.evaluate(() => document.activeElement?.name === 'q1'))) problems.push('with gaps, the first unanswered question does not take the focus');
    if (Object.keys(await saved()).length) problems.push('checking with gaps saved a try');

    // One wrong answer: four of five, a pass, and the why not for the option picked.
    const right = c1.questions.map((q) => q.answer);
    const wrong1 = (right[1] + 1) % c1.questions[1].options.length;
    await openScreen(p, `#/checks`);
    await openScreen(p, `#/checks/move1`);
    await take(right.map((a, i) => (i === 1 ? wrong1 : a)));
    const h = (await p.textContent('#result-h')).trim();
    if (h !== `${c1.questions.length - 1} of ${c1.questions.length}`) problems.push(`the score says "${h}"`);
    if (!/Passed/.test(await p.textContent('#check-result'))) problems.push('four of five does not say Passed');
    if (!(await p.evaluate(() => document.activeElement?.id === 'result-h'))) problems.push('the score does not take the focus');
    const fb = await p.$$eval('.check-q', (fs) => fs.map((f) => ({ off: f.disabled, wrong: f.classList.contains('is-wrong'), text: f.querySelector('.check-feedback').textContent.replace(/\s+/g, ' ').trim(), href: f.querySelector('.check-feedback a')?.getAttribute('href') || '' })));
    if (fb.some((f) => !f.off)) problems.push('a marked question can still be changed');
    if (fb.filter((f) => f.wrong).length !== 1 || !fb[1].wrong) problems.push(`the wrong answers marked are ${fb.map((f, i) => (f.wrong ? i + 1 : '')).filter(Boolean).join(', ')}, want question 2`);
    const missed = c1.questions[1].options[wrong1].whyNot;
    if (!fb[1].text.includes(missed.replace(/\*\*/g, ''))) problems.push(`question 2 does not say why the option picked misses: "${fb[1].text}"`);
    if (!fb[1].text.startsWith(`Not quite. The answer is ${String.fromCharCode(65 + right[1])}.`)) problems.push(`question 2 starts "${fb[1].text.slice(0, 40)}"`);
    fb.forEach((f, i) => { if (f.href !== c1.questions[i].taught) problems.push(`question ${i + 1} links to "${f.href}", want ${c1.questions[i].taught}`); });
    if (fb[0].text.indexOf('Right.') !== 0) problems.push('a right answer does not say Right');
    const one = (await saved()).move1 || [];
    if (one.length !== 1 || one[0].score !== c1.questions.length - 1 || one[0].picks.join() !== right.map((a, i) => (i === 1 ? wrong1 : a)).join()) problems.push(`the try saved is ${JSON.stringify(one)}`);
    const v1 = await axeScan(p);
    if (v1.length) problems.push(...v1.map((v) => `axe on a marked check: ${v}`));

    // Try again, all wrong: the best stays, and the list shows both tries, newest first.
    await p.click('[data-again]');
    await p.waitForSelector('#check-form button[type=submit]');
    if (!/^Your best so far is 4 of 5, passed, on /.test((await p.textContent('.check-best')).trim())) problems.push(`trying again says "${(await p.textContent('.check-best')).trim()}"`);
    if (await p.$('.check-q[disabled]')) problems.push('trying again starts with questions already marked');
    await take(right.map((a, i) => (a + 1) % c1.questions[i].options.length));
    if (!/Not yet a pass/.test(await p.textContent('#check-result'))) problems.push('none right does not say Not yet a pass');
    await openScreen(p, `#/checks`);
    await p.waitForSelector('.checks-list');
    const m1 = (await p.textContent('.check-item[data-move="1"]')).replace(/\s+/g, ' ');
    if (!/Passed/.test(m1) || !/Best 4 of 5, passed, on \w{3} \d{1,2} \w{3} \d{4}\. 2 tries in all\./.test(m1)) problems.push(`move 1 on the list says "${m1.trim()}"`);
    const rows = await p.$$eval('table.tries tbody tr', (rs) => rs.map((r) => [...r.cells].map((c) => c.textContent.trim())));
    if (rows.length !== 2 || rows[0][2] !== '0 of 5, not yet a pass' || rows[1][2] !== '4 of 5, passed') problems.push(`the tries read ${JSON.stringify(rows)}`);
    if (rows[0] && !/^\w{3} \d{1,2} \w{3} \d{4}, \d{1,2}\.\d{2}(am|pm)$/.test(rows[0][0])) problems.push(`a try's time reads "${rows[0][0]}"`);
    if ((await p.textContent('.checks-count')).trim() !== `1 of ${checks.length} checks passed. The pass mark is 4 of 5.`) problems.push(`after a pass the count says "${(await p.textContent('.checks-count')).trim()}"`);

    // Looking back at the last try marks it as it was, and saves nothing.
    await p.click('.check-item[data-move="1"] a[href="#/checks/move1/review"]');
    await p.waitForSelector('.check-q.is-wrong');
    if ((await p.$$('.check-q.is-wrong')).length !== c1.questions.length) problems.push('looking back does not mark every answer of the last try');
    if (!/scored 0 of 5, not yet a pass/.test(await p.textContent('.lede'))) problems.push(`looking back says "${(await p.textContent('.lede')).trim()}"`);
    if (((await saved()).move1 || []).length !== 2) problems.push('looking back saved a try');
    const v2 = await axeScan(p);
    if (v2.length) problems.push(...v2.map((v) => `axe on looking back: ${v}`));

    // A try on questions since edited still counts, though it cannot be marked again.
    await p.evaluate(() => localStorage.setItem('201:checks', JSON.stringify({ move2: [{ at: '2027-02-23T02:00:00.000Z', score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'old' }] })));
    await openScreen(p, `#/checks`);
    await p.waitForSelector('.checks-list');
    const m2 = (await p.textContent('.check-item[data-move="2"]')).replace(/\s+/g, ' ');
    if (!/Best 5 of 5, passed/.test(m2) || /Look back/.test(m2)) problems.push(`a try on edited questions shows as "${m2.trim()}"`);
    const heading = (want) => p.waitForFunction((w) => document.querySelector('main h1')?.textContent.trim() === w, want, { timeout: 5000 }).then(() => true, () => false);
    await openScreen(p, `#/checks/move2/review`);
    if (!(await heading('Nothing to look back on yet'))) problems.push('looking back at a try on edited questions does not say there is nothing to look back on');
    await openScreen(p, `#/checks/move9`);
    if (!(await heading('That check is not here'))) problems.push('a check that is not there does not say so');

    // On a phone that asks for less motion, only fades.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await openScreen(p, `#/checks/move3`);
    await take(checks.find((c) => c.move === 3).questions.map((q) => q.answer));
    const moving = await p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    if (moving.some((k) => k !== 'opacity')) problems.push(`with less motion asked for, a check animates ${moving.join(', ')}`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     knowledge checks: take one, see why, try again, and every try is kept', problems); else pass('flow     knowledge checks: take one, see why, try again, and every try is kept');
}

// Toy problems: sort where each task goes, flag what a draft got wrong, see why, and every try is kept (v0.41).
async function toysFlow() {
  const { parseToys } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
  const { toys } = parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8'));
  const data = toys.find((t) => t.id === 'data');
  const draft = toys.find((t) => t.id === 'draft');
  const loop = toys.find((t) => t.id === 'loop');
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('201:toys') || '{}'));
  const heading = (want) => p.waitForFunction((w) => document.querySelector('main h1')?.textContent.trim() === w, want, { timeout: 5000 }).then(() => true, () => false);
  const sort = async (picks) => {
    await p.waitForSelector('#toy-form button[type=submit]');
    for (const [k, j] of picks.entries()) if (j >= 0) await p.check(`input[name="q${k}"][value="${j}"]`);
    await p.click('#toy-form button[type=submit]');
  };
  try {
    if (!data || !draft || !loop) throw new Error('content/toys.md lacks the data, draft or loop problem');
    await openScreen(p, `#/toys`);
    await p.waitForSelector('.toy-item');
    if (!new RegExp(`0 of ${toys.length} toy problems passed`).test(await p.textContent('.checks-count'))) problems.push(`a fresh list says "${(await p.textContent('.checks-count')).trim()}"`);
    if ((await p.$$('.toy-item')).length !== toys.length) problems.push('the list does not show every toy problem');
    {
      const { parseMoves } = await import(pathToFileURL(join(APP, 'assets/schedule.js')).href);
      const labelled = parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8'), parseMoves(readFileSync(join(APP, 'content/moves.md'), 'utf8'))).toys;
      const index = await p.$$eval('.toy-index-list a', (as) => as.map((a) => [a.getAttribute('href'), a.textContent.replace(/\s+/g, ' ').trim()]));
      const want = labelled.map((t) => [`#/toys/${t.id}`, `${t.label} ${t.name}`]);
      if (JSON.stringify(index) !== JSON.stringify(want)) problems.push(`the index reads ${JSON.stringify(index)}, want ${JSON.stringify(want)}`);
      const cards = await p.$$eval('.toy-item .toy-label', (ls) => ls.map((l) => l.textContent.trim()));
      if (cards.join() !== labelled.map((t) => t.label).join()) problems.push(`the cards are labelled ${cards.join(', ')}, want ${labelled.map((t) => t.label).join(', ')}`);
    }
    const v0 = await axeScan(p);
    if (v0.length) problems.push(...v0.map((v) => `axe on the toy problems: ${v}`));

    // A sort with gaps asks for the first gap; then one wrong answer of ten is still a pass, and the board shows it.
    await openScreen(p, `#/toys/data`);
    await sort(data.items.map((it, k) => (k < 2 ? it.answer : -1)));
    const err = (await p.textContent('#check-error')).trim();
    if (err !== `Please place number 3 before we check, and ${data.items.length - 3} more after it.`) problems.push(`a sort with gaps says "${err}"`);
    if (Object.keys(await saved()).length) problems.push('a sort with gaps was saved');
    const right = data.items.map((it) => it.answer);
    const oneOff = right.map((a, k) => (k === right.length - 1 ? (a + 1) % data.bins.length : a));
    for (const [k, j] of oneOff.entries()) await p.check(`input[name="q${k}"][value="${j}"]`);
    await p.click('#toy-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    const res = (await p.textContent('#check-result')).replace(/\s+/g, ' ');
    if ((await p.textContent('#result-h')).trim() !== `${data.items.length - 1} of ${data.items.length}` || !/Passed/.test(res)) problems.push(`one wrong of ten reads "${res.slice(0, 120)}"`);
    if ((await p.$$('.toy-bin')).length !== data.bins.length || (await p.$$('.toy-bin li')).length !== data.items.length || (await p.$$('.toy-bin li.is-wrong')).length !== 1) problems.push('the board does not place every item under its bin, with the one misplaced marked');
    if (!/You put it under/.test(res)) problems.push('the board does not say where the misplaced item was put');
    if ((await p.$$('.toy-q .check-feedback:not([hidden])')).length !== data.items.length) problems.push('not every item says why');
    if (!(await p.$(`#check-result a[href="${data.taught}"]`))) problems.push('the result does not link back to where we learn it');
    const s1 = await saved();
    if (s1.data?.length !== 1 || s1.data[0].score !== data.items.length - 1 || JSON.stringify(s1.data[0].picks) !== JSON.stringify(oneOff)) problems.push(`the sort saved ${JSON.stringify(s1)}`);
    const v1 = await axeScan(p);
    if (v1.length) problems.push(...v1.map((v) => `axe on a marked sort: ${v}`));

    // A flag: three of four found, and one fine line marked, is 7 of 9 and not yet a pass.
    await openScreen(p, `#/toys/draft`);
    await p.waitForSelector('#toy-form [data-letter]');
    const change = draft.items.map((it, k) => (it.answer === 1 ? k : -1)).filter((k) => k >= 0);
    const fine = draft.items.map((it, k) => (it.answer === 0 ? k : -1)).filter((k) => k >= 0);
    const marked = [...change.slice(0, -1), fine[fine.length - 1]];
    for (const k of marked) await p.check(`input[name="q${k}"]`);
    if ((await p.$$('.flag-row.flagged')).length !== marked.length) problems.push('a marked line does not show as marked before the check');
    await p.click('#toy-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    const want = draft.items.length - 2;
    const fr = (await p.textContent('#check-result')).replace(/\s+/g, ' ');
    if ((await p.textContent('#result-h')).trim() !== `${want} of ${draft.items.length}` || !/Not yet a pass/.test(fr)) problems.push(`the flag reads "${fr.slice(0, 120)}"`);
    if (!fr.includes(`You found ${change.length - 1} of the ${change.length} lines to change, and marked 1 line that was fine.`)) problems.push(`the flag does not say what was found: "${fr.slice(0, 200)}"`);
    if ((await p.$$('.flag-row .check-feedback:not([hidden])')).length !== change.length + 1) problems.push('the flag does not say why for each line to change and the fine line marked, and only those');
    if (!(await p.$('[data-letter]:disabled'))) problems.push('the letter can still be changed after the check');
    const v2 = await axeScan(p);
    if (v2.length) problems.push(...v2.map((v) => `axe on a marked flag: ${v}`));

    // Looking back marks the last try as it was, and saves nothing.
    await p.click('#check-result a[href="#/toys/draft/review"]');
    await p.waitForFunction(() => /You tried this/.test(document.querySelector('.lede')?.textContent || ''), null, { timeout: 5000 });
    await p.waitForSelector('.flag-row.is-right, .flag-row.is-wrong');
    if (!/scored 7 of 9, not yet a pass/.test(await p.textContent('.lede'))) problems.push(`looking back at the flag says "${(await p.textContent('.lede')).trim()}"`);
    if ((await p.$$('.flag-row.flagged')).length !== marked.length || await p.$('#toy-form button[type=submit]')) problems.push('looking back does not show the lines as they were marked, or offers a check');
    if ((await saved()).draft?.length !== 1) problems.push('looking back saved a try');

    // A problem that asks us to use the course on something new (v0.45): the flag names what we read, and every
    // line right is a pass.
    const survey = toys.find((t) => t.id === 'survey');
    if (!survey) throw new Error('content/toys.md lacks the survey problem');
    await openScreen(p, `#/toys/survey`);
    await p.waitForSelector('#toy-form [data-letter]');
    if ((await p.textContent('#toy-form legend')).trim() !== "The agent's summary: tap each line you would change") problems.push(`the survey problem's lines are headed "${(await p.textContent('#toy-form legend')).trim()}"`);
    for (const [k, it] of survey.items.entries()) if (it.answer === 1) await p.check(`input[name="q${k}"]`);
    await p.click('#toy-form button[type=submit]');
    await p.waitForSelector('#check-result:not([hidden])');
    const sv = (await p.textContent('#check-result')).replace(/\s+/g, ' ');
    const sc = survey.items.filter((it) => it.answer === 1).length;
    if ((await p.textContent('#result-h')).trim() !== `${survey.items.length} of ${survey.items.length}` || !/Passed/.test(sv) || !sv.includes(`You found ${sc} of the ${sc} lines to change, and left every fine line alone.`)) problems.push(`a perfect try at the survey problem reads "${sv.slice(0, 200)}"`);
    if (!(await p.$('#check-result a[href="#/slides/move3/8"]'))) problems.push('the survey problem does not link back to where we learn it');

    // The list counts the passes, and every try has a line.
    await openScreen(p, `#/toys`);
    await p.waitForSelector('.toy-item');
    if (!new RegExp(`2 of ${toys.length} toy problems passed`).test(await p.textContent('.checks-count'))) problems.push(`after a pass the list says "${(await p.textContent('.checks-count')).trim()}"`);
    if ((await p.$$('table.tries tbody tr')).length !== 3) problems.push('the list does not show a line for each try');
    if (!/Best 9 of 10, passed/.test(await p.textContent('.toy-item[data-toy="data"]'))) problems.push('the list does not show the best try');
    await openScreen(p, `#/toys/loop/review`);
    if (!(await heading('Nothing to look back on yet'))) problems.push('looking back with no try does not say so');
    await openScreen(p, `#/toys/nope`);
    if (!(await heading('That toy problem is not here'))) problems.push('a toy problem that is not there does not say so');

    // Each move with a toy problem links to it.
    await openScreen(p, `#/moves`);
    await p.waitForSelector('.move-card');
    for (const t of toys) if (!(await p.$(`.move-card:nth-child(${t.move}) a[href="#/toys/${t.id}"]`))) problems.push(`move ${t.move} does not link to ${t.title}`);

    // On a phone that asks for less motion, only fades.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await openScreen(p, `#/toys/loop`);
    await sort(loop.items.map((it) => it.answer));
    await p.waitForSelector('#check-result:not([hidden])');
    const moving = await p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    if (moving.some((k) => k !== 'opacity')) problems.push(`with less motion asked for, a toy problem animates ${moving.join(', ')}`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     toy problems: sort, flag, see why, look back, and every try is kept', problems); else pass('flow     toy problems: sort, flag, see why, look back, and every try is kept');
}

// Today's line for each move steps on: the practice task, then the check, then a toy problem, then nothing, in the
// same place, so Today never grows; and the checks load only once a leader has got that far (v0.43, audit 42, F47).
async function ladderFlow() {
  const problems = [];
  const at = (iso) => `2027-01-15T0${iso}:00:00.000Z`;
  // Every toy problem on move 1, passed, read from the content so a new one joins the test (v0.53).
  const { parseToys } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
  const move1 = parseToys(readFileSync(join(APP, 'content/toys.md'), 'utf8')).toys.filter((t) => Number(t.move) === 1);
  const allPassed = Object.fromEntries(move1.map((t, i) => [t.id, [{ at: at(2 + i), score: t.items.length, of: t.items.length, picks: [], v: 'x' }]]));
  const steps = [
    ['nothing tried', {}, /^Try the practice task for step 1$/, false],
    ['the practice task tried', { practice: { 1: '2027-01-14' } }, /^Check yourself on step 1, in five questions$/, true],
    ['a check not yet passed', { practice: { 1: '2027-01-14' }, checks: { move1: [{ at: at(1), score: 2, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] } }, /^Try the knowledge check on step 1 again, in five questions$/, true],
    ['the check passed', { practice: { 1: '2027-01-14' }, checks: { move1: [{ at: at(1), score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] } }, /^R1 Where does it go\? A toy problem on step 1, about five minutes\.$/, true],
    ['every toy on the move passed', { practice: { 1: '2027-01-14' }, checks: { move1: [{ at: at(1), score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] }, toys: allPassed }, null, true],
  ];
  const errs = [];
  for (const [name, state, want, loadsChecks] of steps) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript((s) => {
      if (sessionStorage.getItem('seeded')) return;
      sessionStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(s)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
    }, { group: 'chats', ...state });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    const fetched = [];
    p.on('request', (r) => fetched.push(r.url()));
    try {
      await openScreen(p, `?on=2027-01-15#/today`);
      await p.waitForSelector('main h1');
      const lines = await p.$$eval('main p', (l) => l.map((x) => x.textContent.trim()).filter((t) => /practice task|knowledge check|Check yourself|toy problem/.test(t)));
      if (want ? lines.length !== 1 || !want.test(lines[0]) : lines.length) problems.push(`with ${name}, Today offers ${JSON.stringify(lines)}`);
      if (fetched.some((u) => /content\/checks\.md/.test(u)) !== loadsChecks) problems.push(`with ${name}, Today ${loadsChecks ? 'does not load' : 'loads'} the checks`);
    } catch (e) {
      problems.push(`with ${name}, stopped: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     Today steps each move on: practice, then the check, then a toy problem, in one line', problems);
  else pass('flow     Today steps each move on: practice, then the check, then a toy problem, in one line');
}

// Pictures: each builds a step at a time, back and forward, and the schema counts what this phone holds (v0.42).
async function diagramsFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const heading = (want) => p.waitForFunction((w) => document.querySelector('main h1')?.textContent.trim() === w, want, { timeout: 5000 }).then(() => true, () => false);
  const at = () => p.evaluate(() => ({ count: document.querySelector('.dg-count')?.textContent.trim(), on: document.querySelectorAll('#dg .dg-on').length, later: document.querySelectorAll('#dg .dg-later').length, back: document.querySelector('[data-dg-back]')?.disabled, next: document.querySelector('[data-dg-next]')?.textContent.trim() }));
  try {
    // Every drawing in diagrams.js, and the schema, read from the code and the content (v0.56).
    const { SHAPES, parseDiagrams } = await import(pathToFileURL(join(APP, 'assets/diagrams.js')).href);
    const pictures = parseDiagrams(readFileSync(join(APP, 'content/diagrams.md'), 'utf8').replace(/\r/g, '')).list;
    const drawn = Object.keys(SHAPES).length;
    await openScreen(p, `#/diagrams`);
    await p.waitForSelector('.dg-item');
    if ((await p.$$('.dg-item')).length !== drawn + 1 || (await p.$$('.dg-thumb svg')).length !== drawn) problems.push(`the list does not show ${drawn + 1} pictures, ${drawn} of them drawn small`);
    if ((await p.$$('.dg-thumb .dg-later')).length) problems.push('a small drawing on the list is not drawn whole');
    const v0 = await axeScan(p);
    if (v0.length) problems.push(...v0.map((v) => `axe on the pictures: ${v}`));
    for (const [id, n] of Object.entries(SHAPES)) {
      await openScreen(p, `#/diagrams/${id}`);
      await p.waitForSelector('#dg');
      let a = await at();
      if (a.count !== `Part 1 of ${n}` || !a.back || a.on < 1 || a.later < 1) problems.push(`${id} does not open at step 1 with the rest faint: ${JSON.stringify(a)}`);
      await p.click('[data-dg-next]');
      a = await at();
      if (a.count !== `Part 2 of ${n}` || a.back) problems.push(`${id}: Next part does not move to part 2: ${JSON.stringify(a)}`);
      await p.click('[data-dg-back]');
      if ((await at()).count !== `Part 1 of ${n}`) problems.push(`${id}: Back does not return to part 1`);
      for (let k = 1; k < n; k++) await p.click('[data-dg-next]');
      a = await at();
      if (a.count !== `Part ${n} of ${n}` || a.later !== 0 || a.next !== 'Start again') problems.push(`${id}: the last step does not show the whole picture with Start again: ${JSON.stringify(a)}`);
      await p.click('[data-dg-next]');
      if ((await at()).count !== `Part 1 of ${n}`) problems.push(`${id}: Start again does not go back to part 1`);
      if ((await p.$$('.dg-words li')).length !== n) problems.push(`${id}: Every part in words does not list each part`);
      if (!(await p.$('svg.dg-svg[role=img] title'))) problems.push(`${id}: the drawing has no words for a screen reader`);
      const v = await axeScan(p);
      if (v.length) problems.push(...v.map((x) => `axe on ${id}: ${x}`));
    }

    // The schema reads this phone: a count for each key held, and a word for any key it does not describe.
    await p.evaluate(() => {
      localStorage.setItem('201:group', JSON.stringify('days'));
      localStorage.setItem('201:checks', JSON.stringify({ move1: [{ at: '2027-01-01T00:00:00.000Z', score: 4, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }, { at: '2027-01-02T00:00:00.000Z', score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] }));
      localStorage.setItem('201:mystery', '1');
    });
    await openScreen(p, `#/diagrams/keeps`);
    await heading('What does this app keep on our phone?');
    await p.waitForSelector('.keeps-list');
    const held = await p.evaluate(() => document.querySelectorAll('.keeps-item.is-held').length);
    if (held < 2 || !new RegExp(`This phone holds ${held} of these ${await p.evaluate(() => document.querySelectorAll('.keeps-item').length)},`).test(await p.textContent('.dg-total'))) problems.push(`the schema says "${(await p.textContent('.dg-total')).trim()}", with ${held} keys marked as held`);
    if ((await p.textContent('.keeps-item[data-key="checks"] .pill')).trim() !== '2 items' || (await p.textContent('.keeps-item[data-key="journal"] .pill')).trim() !== 'Nothing here yet') problems.push('the schema does not count what each key holds');
    if (!/201:mystery/.test((await p.textContent('.dg-unnamed').catch(() => '')) || '')) problems.push('the schema does not name a key it does not describe');
    const vk = await axeScan(p);
    if (vk.length) problems.push(...vk.map((x) => `axe on the schema: ${x}`));
    await openScreen(p, `#/diagrams/nope`);
    if (!(await heading('That picture is not here'))) problems.push('a picture that is not there does not say so');

    // A Picture line draws the picture on its slide; below an Ask first question, it waits for the answer (v0.44).
    await openScreen(p, `#/slides/move3/5`);
    await p.waitForSelector('.slide');
    if (!(await p.$('.slide-picture[data-picture="layers"] svg[role=img] title')) || !(await p.$('.slide-picture a[href="#/diagrams/layers"]'))) problems.push('move 3, slide 5 does not draw the layers, with a link to step through them');
    if (await p.$('.slide-picture .dg-later')) problems.push('a picture on a slide is not drawn whole');
    for (const [deck, n, id] of [['move4', 4, 'needs'], ['move5', 4, 'ship']]) {
      await openScreen(p, `#/slides/${deck}/${n}`);
      await p.waitForSelector(`.slide-picture[data-picture="${id}"]`, { timeout: 5000 }).catch(() => {});
      if (!(await p.$(`.slide-picture[data-picture="${id}"] svg[role=img] title`)) || !(await p.$(`.slide-picture a[href="#/diagrams/${id}"]`))) problems.push(`${deck}, slide ${n} does not draw the ${id} picture, with a link to step through it`);
    }
    await openScreen(p, `#/slides/move3/5`);
    await p.waitForSelector('.slide-picture[data-picture="layers"]', { timeout: 5000 }).catch(() => {});
    const vs = await axeScan(p);
    if (vs.length) problems.push(...vs.map((x) => `axe on a slide with a picture: ${x}`));
    await openScreen(p, `#/slides/move3/4`);
    await p.waitForSelector('.slide-picture[data-picture="loop"]', { state: 'attached', timeout: 5000 }).catch(() => {});
    if (!(await p.$('#ask-answer[hidden] .slide-picture[data-picture="loop"]'))) problems.push('move 3, slide 4 shows the loop before the answer, or not at all');
    await p.check('input[name=poll][value="2"]');
    await p.click('[data-reveal]');
    await p.waitForSelector('#ask-answer:not([hidden]) .slide-picture[data-picture="loop"]', { timeout: 5000 }).catch(() => problems.push('the loop does not show with the answer'));

    // Each move links to its pictures, and the keep screen to the schema. A picture for no move, such as how a try is
    // traced, is linked from the course at a glance instead (v0.66).
    await openScreen(p, `#/moves`);
    await p.waitForSelector('.move-card');
    for (const [n, id] of pictures.filter((d) => SHAPES[d.id] && d.move).map((d) => [Number(d.move), d.id])) if (!(await p.$(`.move-card:nth-child(${n}) a[href="#/diagrams/${id}"]`))) problems.push(`move ${n} does not link to the ${id} picture`);
    await openScreen(p, `#/keep`);
    await p.waitForSelector('[data-keep-backup]');
    if (!(await p.$('main a[href="#/diagrams/keeps"]'))) problems.push('the keep screen does not link to what the app keeps');
    if (await p.$('[data-keep-backup]:disabled')) problems.push('with only check tries on the phone, the backup cannot be made');

    // On a phone that asks for less motion, only fades.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await openScreen(p, `#/diagrams/loop`);
    await p.waitForSelector('#dg');
    await p.click('[data-dg-next]');
    const moving = await p.evaluate(() => [...new Set(document.getAnimations().flatMap((a) => (a.effect?.getKeyframes() || []).flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'easing', 'composite', 'computedOffset'].includes(k)));
    if (moving.some((k) => k !== 'opacity')) problems.push(`with less motion asked for, a picture animates ${moving.join(', ')}`);
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     pictures: each builds a step at a time, and the schema counts what this phone holds', problems); else pass('flow     pictures: each builds a step at a time, and the schema counts what this phone holds');
}

// The course at a glance (v0.66): every drawing is held to the files it is drawn from, counted here on their own, so a
// drawing cannot drift from the course. Nothing spills out of its box, every part opens a screen, and each drawing has
// its parts in words.
async function mapFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const read = (f) => readFileSync(join(APP, 'content', f), 'utf8').replace(/\r/g, '');
  const rowsOf = (sec) => sec.split('\n').filter((l) => /^\|/.test(l)).slice(2).map((l) => l.split('|').map((c) => c.trim()));
  try {
    const ids = [...read('map.md').matchAll(/^Id:\s*([a-z]+)\s*$/gm)].map((m) => m[1]);
    await openScreen(p, '#/map');
    await p.waitForSelector('.cm-part');
    const parts = await p.$$eval('.cm-part', (els) => els.map((e) => e.dataset.map));
    if (JSON.stringify(parts) !== JSON.stringify(ids)) problems.push(`the drawings are ${parts.join(', ')}, where map.md names ${ids.join(', ')}`);

    // The ninety days: one box for each session that has moves, an opening or a showcase, and its name in the box.
    const sessions = read('schedule.md').split(/^## /m).slice(1).flatMap((sec) => rowsOf(sec).map((c) => ({ name: c[1], moves: c[5] })));
    const drawn = sessions.filter((x) => x.moves || /opening|showcase/i.test(x.name));
    const lanes = await p.$$eval('a.cm-lane', (els) => els.map((e) => e.getAttribute('aria-label')));
    if (lanes.length !== drawn.length) problems.push(`the ninety days draw ${lanes.length} sessions, where the schedule has ${drawn.length} with a move, an opening or a showcase`);
    for (const x of drawn) if (!lanes.some((l) => l.includes(`. ${x.name}, `))) problems.push(`${x.name} is not drawn in the ninety days`);
    const stages = new Set(sessions.map((x) => (x.name.match(/showcase.*\bday (30|60|90)\b/i) || [])[1]).filter(Boolean));
    const rows = await p.$$eval('a.cm-row', (els) => els.map((e) => e.getAttribute('href')));
    if (rows.length !== 1 + 5 + stages.size) problems.push(`the middle of the ninety days has ${rows.length} rows, where it needs the opening, five moves and ${stages.size} showcases`);
    for (let n = 1; n <= 5; n++) if (!rows.includes(`#/slides/move${n}`)) problems.push(`move ${n} in the ninety days does not open its slides`);
    const overlap = await p.evaluate(() => {
      const out = [];
      const boxes = [...document.querySelectorAll('a.cm-lane rect')].map((r) => ({ b: r.getBBox(), n: r.parentNode.getAttribute('aria-label') }));
      for (const a of boxes) for (const b of boxes) if (a !== b && a.b.x === b.b.x && a.b.y < b.b.y + b.b.height && b.b.y < a.b.y + a.b.height) out.push(`${a.n} overlaps ${b.n}`);
      return out;
    });
    problems.push(...overlap);

    // A day: one column for each format on the run sheet with a table, one block for each of its rows that takes time.
    const sheet = read('runsheet.md').split(/^## /m).slice(1).map((sec) => {
      const r = rowsOf(sec);
      return { title: sec.split('\n')[0].trim(), n: r.length, blocks: r.length - (r.length && /^close$/i.test(r[r.length - 1][2]) ? 1 : 0) };
    }).filter((x) => x.n >= 2);
    const days = await p.$$eval('g.cm-day', (els) => els.map((e) => ({ label: e.dataset.title, blocks: e.querySelectorAll('rect.cm-b').length, head: e.querySelector('a.cm-day-head')?.getAttribute('href') || '' })));
    if (days.length !== sheet.length) problems.push(`a day draws ${days.length} formats, where the run sheet has ${sheet.length} with a table`);
    for (const [i, x] of sheet.entries()) {
      const d = days[i];
      if (!d || d.label !== x.title) problems.push(`${x.title} is not drawn in a day`);
      else if (!/^#\/read\/runsheet\/[a-z0-9]+$/.test(d.head)) problems.push(`${x.title}'s heading in a day does not open its run sheet`);
      else if (d.blocks !== x.blocks) problems.push(`${x.title} draws ${d.blocks} blocks, where the run sheet has ${x.blocks}`);
    }
    if ((await p.$$('.cm-key li')).length !== 3) problems.push('a day has no key to its three kinds of block');

    // Each move: its slides, pictures, toy problems, practice tasks and check questions, counted from the content.
    const { parseToys } = await import(pathToFileURL(join(APP, 'assets/toys.js')).href);
    const { parseDiagrams } = await import(pathToFileURL(join(APP, 'assets/diagrams.js')).href);
    const { parseChecks } = await import(pathToFileURL(join(APP, 'assets/checks.js')).href);
    const toyList = parseToys(read('toys.md')).toys;
    const picList = parseDiagrams(read('diagrams.md')).list;
    const checkList = parseChecks(read('checks.md')).checks;
    const tasks = read('practice.md').split(/^## /m).slice(1).map((t) => Number((t.match(/^Step:\s*(\d)/m) || [])[1]));
    const cells = await p.$$eval('.cm-cell', (els) => els.map((e) => ({ n: Number(e.querySelector('text').textContent), href: e.getAttribute('href') || '' })));
    const names = ['slides', 'pictures', 'toy problems', 'practice tasks', 'check questions'];
    for (let n = 1; n <= 5; n++) {
      const want = [
        read(`sessions/move${n}.md`).split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).length,
        picList.filter((d) => d.move === n).length,
        toyList.filter((t) => t.move === n).length,
        tasks.filter((m) => m === n).length,
        (checkList.find((c) => c.move === n) || { questions: [] }).questions.length,
      ];
      const got = cells.slice((n - 1) * 5, n * 5);
      want.forEach((w, i) => {
        if (!got[i] || got[i].n !== w) problems.push(`move ${n} counts ${got[i] ? got[i].n : 'no'} ${names[i]}, where the content has ${w}`);
        else if (w && !/^#\/[a-z]+\/[a-z0-9]+$/.test(got[i].href)) problems.push(`move ${n}'s ${names[i]} do not open a screen`);
      });
    }

    // How a try is traced: the picture, drawn whole, with a link to step through it.
    if (!(await p.$('.cm-part[data-map=trace] .slide-picture[data-picture=trace] svg[role=img] title')) || !(await p.$('.cm-part[data-map=trace] a[href="#/diagrams/trace"]'))) problems.push('how a try is traced is not drawn whole, with a link to step through it');

    // Nothing spills: every word sits inside its drawing, and inside the box it labels.
    const spill = await p.evaluate(() => {
      const out = [];
      for (const svg of document.querySelectorAll('.cm-svg, .cm-part .slide-picture svg')) {
        const vb = svg.viewBox.baseVal;
        for (const t of svg.querySelectorAll('text')) {
          const bb = t.getBBox();
          if (bb.x < vb.x - 0.5 || bb.y < vb.y - 0.5 || bb.x + bb.width > vb.x + vb.width + 0.5 || bb.y + bb.height > vb.y + vb.height + 0.5) out.push(`"${t.textContent}" spills out of its drawing`);
          let box = t.previousElementSibling;
          while (box && box.tagName.toLowerCase() !== 'rect') box = box.previousElementSibling;
          if (box && !box.classList.contains('cm-b')) {
            const r = box.getBBox();
            if (bb.x < r.x - 0.5 || bb.x + bb.width > r.x + r.width + 0.5) out.push(`"${t.textContent}" is wider than its box`);
          }
        }
      }
      return out;
    });
    problems.push(...spill);

    // In words, and the screen sits among the course pages.
    if ((await p.$$('.cm-part[data-map=moves] .cm-words li')).length !== 5) problems.push('what each move holds does not say each move in words');
    const hub = [...read('course/index.md').matchAll(/^\s*[-*]\s+\[[^\]]+\]\(([^)\s]+)\)/gm)].map((m) => m[1]);
    const after = hub[hub.indexOf('#/map') + 1];
    if (!hub.includes('#/map') || !after || !(await p.$(`main a.button[href="${after}"]`))) problems.push(`the course at a glance is not on the course pages, or does not lead on to ${after}`);
    await openScreen(p, '#/menu');
    if (!(await p.$('nav a[href="#/map"]'))) problems.push('the menu does not link to the course at a glance');
    await openScreen(p, '#/map');
    await p.waitForSelector('.cm-part');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on the course at a glance: ${x}`));
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     the course at a glance: every drawing held to the files it comes from', problems); else pass('flow     the course at a glance: every drawing held to the files it comes from');
}

// Mind maps (v0.67): each move's map holds every idea slide of its deck, in order, and every toy problem, picture and
// check question that points to one of them, counted here from the content on their own. Nothing points to a slide
// the map leaves out, nothing spills, and no two branches on a side overlap.
async function mindsFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const read = (f) => readFileSync(join(APP, 'content', f), 'utf8').replace(/\r/g, '');
  const taughtIn = (file) => [...read(file).matchAll(/^Taught in:\s*#\/slides\/(move\d)\/(\d+)\s*$/gm)].map((m) => `${m[1]}/${m[2]}`);
  const pointers = { toys: taughtIn('toys.md'), pictures: taughtIn('diagrams.md'), questions: taughtIn('checks.md') };
  try {
    await openScreen(p, '#/minds');
    await p.waitForSelector('.mm-fig');
    const centre = (read('minds.md').match(/^Centre:\s*(.+)$/m) || [])[1] || '';
    const hub = await p.$eval('.mm-hub', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => '');
    if (!centre || hub !== centre) problems.push(`the course's map has "${hub}" in the middle, where minds.md says "${centre}"`);
    const movesOn = await p.$$eval('a.mm-move', (els) => els.map((e) => e.getAttribute('href')));
    if (JSON.stringify(movesOn) !== JSON.stringify([1, 2, 3, 4, 5].map((n) => `#/minds/move${n}`))) problems.push(`the course's map opens ${movesOn.join(', ')}, where it needs the five moves in turn`);

    for (let n = 1; n <= 5; n++) {
      // The deck's slides, read here on their own: a frame opens or closes every session, and slide 1 is the centre.
      const slides = read(`sessions/move${n}.md`).split(/^---[ \t]*$/m).slice(1).filter((x) => x.trim()).map((x, i) => ({
        k: i + 1,
        title: ((x.split(/^Notes:/m)[0].match(/^##\s+(.+)$/m) || [])[1] || '').trim(),
        frame: /^Card:\s*$/m.test(x.split(/^Notes:/m)[0]),
      })).map((s) => ({ ...s, frame: s.frame || /^walking (in|out)\b/i.test(s.title) || /tried it at school/i.test(s.title) }));
      const ideas = slides.filter((s) => s.k > 1 && s.title && !s.frame);
      const shown = new Set(ideas.map((s) => `move${n}/${s.k}`));
      for (const [kind, list] of Object.entries(pointers)) {
        for (const at of list.filter((x) => x.startsWith(`move${n}/`))) if (!shown.has(at)) problems.push(`a ${kind.replace(/s$/, '')} points to slide ${at}, which move ${n}'s map leaves out`);
      }
      await openScreen(p, `#/minds/move${n}`);
      await p.waitForSelector('.mm-fig');
      const got = await p.$$eval('g.mm-branch', (els) => els.map((g) => ({ idea: g.querySelector('a.mm-idea')?.getAttribute('aria-label') || '', twigs: g.querySelectorAll('a.mm-twig').length })));
      if (got.length !== ideas.length) problems.push(`move ${n}'s map has ${got.length} ideas, where its slides have ${ideas.length}`);
      ideas.forEach((s, i) => {
        const at = `move${n}/${s.k}`;
        const want = pointers.toys.filter((x) => x === at).length + pointers.pictures.filter((x) => x === at).length + (pointers.questions.includes(at) ? 1 : 0);
        if (!got[i] || got[i].idea !== `Slide ${s.k}: ${s.title}`) problems.push(`move ${n}'s idea ${i + 1} should be slide ${s.k}, ${s.title}`);
        else if (got[i].twigs !== want) problems.push(`move ${n}, slide ${s.k} has ${got[i].twigs} tags to practise it, where the content points ${want} its way`);
      });
      if ((await p.$$('.mm-fig + details li')).length !== ideas.length) problems.push(`move ${n}'s map does not say each idea in words`);
      const drawn = await p.evaluate(() => {
        const out = [];
        const svg = document.querySelector('.mm-svg');
        const vb = svg.viewBox.baseVal;
        for (const t of svg.querySelectorAll('text')) {
          const bb = t.getBBox();
          if (bb.x < vb.x - 0.5 || bb.y < vb.y - 0.5 || bb.x + bb.width > vb.x + vb.width + 0.5 || bb.y + bb.height > vb.y + vb.height + 0.5) out.push(`"${t.textContent}" spills out of the map`);
          let box = t.previousElementSibling;
          while (box && box.tagName.toLowerCase() !== 'rect') box = box.previousElementSibling;
          if (box) {
            const r = box.getBBox();
            if (bb.x < r.x - 0.5 || bb.x + bb.width > r.x + r.width + 0.5) out.push(`"${t.textContent}" is wider than its box`);
          }
        }
        // Each branch's words and tags, without its link to the trunk, must not meet another branch's.
        const blocks = [...svg.querySelectorAll('g.mm-branch')].map((g) => {
          const rs = [...g.querySelectorAll('rect')].map((r) => r.getBBox());
          const x = Math.min(...rs.map((r) => r.x));
          const y = Math.min(...rs.map((r) => r.y));
          return { x, y, r: Math.max(...rs.map((r) => r.x + r.width)), b: Math.max(...rs.map((r) => r.y + r.height)), n: g.dataset.branch };
        });
        for (const a of blocks) for (const c of blocks) if (a.n < c.n && a.x < c.r && c.x < a.r && a.y < c.b && c.y < a.b) out.push(`branches ${a.n} and ${c.n} overlap`);
        return out;
      });
      problems.push(...drawn.map((x) => `move ${n}: ${x}`));
    }

    // The course's map draws whole as well, and the moves, the menu and the course at a glance lead to the maps.
    await openScreen(p, '#/minds');
    await p.waitForSelector('.mm-fig');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on the mind maps: ${x}`));
    await openScreen(p, '#/minds/move3');
    await p.waitForSelector('.mm-fig');
    const v3 = await axeScan(p);
    if (v3.length) problems.push(...v3.map((x) => `axe on move 3's mind map: ${x}`));
    await openScreen(p, '#/moves');
    await p.waitForSelector('.move-card');
    for (let n = 1; n <= 5; n++) if (!(await p.$(`.move-card a[href="#/minds/move${n}"]`))) problems.push(`move ${n}'s card does not open its mind map`);
    await openScreen(p, '#/menu');
    if (!(await p.$('nav a[href="#/minds"]'))) problems.push('the menu does not link to the mind maps');
    await openScreen(p, '#/map');
    await p.waitForSelector('.cm-part');
    if (!(await p.$('.cm-part[data-map=minds] a.mm-move[href="#/minds/move1"]'))) problems.push('the course at a glance does not draw the course as a mind map');
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     mind maps: every idea slide and everything that points to it, on its move\'s map', problems); else pass('flow     mind maps: every idea slide and everything that points to it, on its move\'s map');
}

// Your record: what was done and when, from what the phone keeps, in a file with none of what was written;
// and the backup carries the check tries to a new phone (v0.40).
// Drawn words no smaller than 12 pixels on a 390 pixel phone (audit 68, F68): every picture, its thumbnail on the
// list, a picture on a slide, the course at a glance and the mind maps, measured as the phone draws them.
async function drawnTextFlow() {
  const problems = [];
  const ids = [...readFileSync(join(APP, 'content/diagrams.md'), 'utf8').matchAll(/^Id: (\w+)$/gm)].map((m) => m[1]);
  const screens = ['#/diagrams', ...ids.map((id) => `#/diagrams/${id}`), '#/slides/move3/5', '#/map', '#/minds', ...[1, 2, 3, 4, 5].map((n) => `#/minds/move${n}`)];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  let measured = 0;
  for (const at of screens) {
    try {
      await openScreen(p, at);
      await p.waitForSelector('main h1');   // openScreen waits for the drawing; what this phone holds is a list, with none
      const r = await p.evaluate(() => {
        const small = [];
        let n = 0;
        for (const svg of document.querySelectorAll('main svg')) {
          const vb = svg.viewBox.baseVal;
          const box = svg.getBoundingClientRect();
          if (!vb || !vb.width || !box.width) continue;
          const k = Math.min(box.width / vb.width, box.height / vb.height);
          for (const t of svg.querySelectorAll('text')) {
            if (!t.textContent.trim() || !t.getClientRects().length) continue;
            n++;
            const px = parseFloat(getComputedStyle(t).fontSize) * k;
            if (px < 11.95) small.push(`"${t.textContent.trim().slice(0, 24)}" at ${px.toFixed(1)}px`);
          }
        }
        return { n, small: [...new Set(small)] };
      });
      measured += r.n;
      if (r.small.length) problems.push(`${at} draws words under 12px: ${r.small.slice(0, 3).join(', ')}${r.small.length > 3 ? `, and ${r.small.length - 3} more` : ''}`);
    } catch (e) {
      problems.push(`${at}: ${e.message.split('\n')[0]}`);
    }
  }
  if (measured < 200) problems.push(`only ${measured} drawn words were measured; the screens may not have drawn`);
  await ctx.close();
  if (problems.length) fail('flow     drawn words: 12px at the least on a phone, in every picture, map and mind map', problems);
  else pass(`flow     drawn words: 12px at the least on a phone, in every picture, map and mind map (${measured} measured)`);
}

// A slow screen says it is opening, in a line a screen reader reads out, and a quick one says nothing (audit 73, F71).
async function openingFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  try {
    await openScreen(p, '#/menu');
    const line = () => p.evaluate(() => { const o = document.getElementById('opening'); return { text: o.textContent, shown: !!o.getClientRects().length, role: o.getAttribute('role'), outside: !o.closest('main') }; });
    let o = await line();
    if (o.role !== 'status' || !o.outside) problems.push(`the opening line is not a status outside the screen: ${JSON.stringify(o)}`);
    if (o.text || o.shown) problems.push(`a quick screen shows the opening line: ${JSON.stringify(o)}`);
    const cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 200 * 1024, uploadThroughput: 200 * 1024 });
    await p.evaluate(() => { location.hash = '#/map'; });
    await p.waitForTimeout(1200);
    o = await line();
    if (!/^Opening the course at a glance\. On slow wifi, this can take a few seconds\.$/.test(o.text) || !o.shown) problems.push(`a slow screen does not say it is opening: ${JSON.stringify(o)}`);
    await p.waitForSelector('main[data-drawn="#/map"]', { timeout: 60000 });
    o = await line();
    if (o.text || o.shown) problems.push(`the opening line stays once the screen is drawn: ${JSON.stringify(o)}`);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await openScreen(p, '#/diagrams/voice');
    const hs = await p.$$eval('main h1, main h2, main h3', (l) => l.map((h) => h.tagName));
    if (hs[0] !== 'H1' || hs.includes('H3') && !hs.includes('H2')) problems.push(`a picture's headings skip a level: ${hs.join(' ')}`);
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     a slow screen says it is opening, read out; a quick one says nothing', problems);
  else pass('flow     a slow screen says it is opening, read out; a quick one says nothing');
}

// The map and the mind maps on slow wifi (audit 73, F72): from Today, on a line of 400 kilobits a second with a
// 0.3 second round trip and nothing cached, each draws within 8 seconds and asks for no file twice. It took 9.8 before v0.75.
async function slowLineFlow() {
  const problems = [];
  for (const at of ['#/map', '#/minds/move3']) {
    const ctx = await newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('201:group', JSON.stringify('chats')); } });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => problems.push(`${at}, page error: ${e.message}`));
    try {
      await openScreen(p, '#/today');
      const cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable');
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 300, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8 });
      const asked = [];
      cdp.on('Network.requestWillBeSent', (e) => asked.push(new URL(e.request.url).pathname));
      const t0 = Date.now();
      await p.evaluate((h) => { location.hash = h; }, at);
      await p.waitForSelector(`main[data-drawn="${at}"] svg`, { timeout: 30000 });
      const took = Date.now() - t0;
      const twice = [...new Set(asked.filter((u, i) => asked.indexOf(u) !== i))];
      if (twice.length) problems.push(`${at} asks for ${twice.map((u) => u.split('/').pop()).join(', ')} more than once`);
      if (took > 8000) problems.push(`${at} took ${(took / 1000).toFixed(1)} s on a slow line, want 8 at most`);
      if (!problems.length) pass(`flow     ${at} on slow wifi: ${(took / 1000).toFixed(1)} s, ${asked.length} files, none twice`);
    } catch (e) {
      problems.push(`${at}: ${e.message.split('\n')[0]}`);
    }
    await ctx.close();
  }
  if (problems.length) fail('flow     the map and the mind maps on slow wifi', problems);
}

async function recordFlow() {
  const problems = [];
  const seed = {
    group: 'days',
    practice: { 1: '2027-02-23', 3: '2027-03-02' },
    checks: { move1: [{ at: '2027-02-23T09:00:00.000Z', score: 3, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }, { at: '2027-02-24T01:30:00.000Z', score: 5, of: 5, picks: [0, 0, 0, 0, 0], v: 'x' }] },
    toys: { data: [{ at: '2027-02-25T02:00:00.000Z', score: 9, of: 10, picks: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], v: 'x' }] },
    plans: { 30: { goal: 'SECRET GOAL', steps: [{ text: 'SECRET STEP', done: true }, { text: 'b', done: false }], status: 'going', updated: '2027-02-25T03:00:00.000Z' } },
    journal: [{ id: 't1', kind: 'log', date: '2027-02-23', session: 'Day 1', answers: [{ prompt: 'What did I try?', text: 'SECRET LOG' }], created: '2027-02-23T10:00:00.000Z', updated: '2027-02-23T10:00:00.000Z' }],
  };
  const ctx = await newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await ctx.addInitScript((s) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    for (const [k, v] of Object.entries(s)) localStorage.setItem(`201:${k}`, JSON.stringify(v));
  }, seed);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  try {
    await openScreen(p, `#/record`);
    await p.waitForSelector('.record-sum');
    const sum = (await p.textContent('#sum-h')).trim();
    if (sum !== `4 of ${RECORD_OF} done`) problems.push(`the record says "${sum}", want 4 of ${RECORD_OF} done (two practice tasks, one check and one toy problem passed)`);
    const rows = await p.$$eval('.record-move', (ss) => ss.map((x) => [...x.querySelectorAll('tr')].map((r) => [...r.cells].map((c) => c.textContent.trim()).join(' ').replace(/\s+/g, ' '))));
    const want1 = ['Practice task Done Tried on Tue 23 Feb 2027', 'Knowledge check Done Passed, best 5 of 5 on Wed 24 Feb 2027, 2 tries'];
    if (JSON.stringify(rows[0]) !== JSON.stringify(want1)) problems.push(`move 1 reads ${JSON.stringify(rows[0])}`);
    if (!rows[5] || rows[5][0] !== 'R1 Where does it go? Done Passed, best 9 of 10 on Thu 25 Feb 2027, 1 try') problems.push(`the toy problems read ${JSON.stringify(rows[5])}`);
    if (!rows[6] || rows[6][0] !== 'Day 30 plan Under way, 1 of 2 actions done') problems.push(`the plans read ${JSON.stringify(rows[6])}`);
    const events = await p.$$eval('.record-events li', (ls) => ls.map((l) => l.textContent.replace(/\s+/g, ' ').trim()));
    if (events.length !== 7 || !events.includes('Thu 25 Feb 2027 Tried the toy problem ‘R1 Where does it go?’: 9 of 10, passed') || !/^Tue 2 Mar 2027 Tried the practice task for step 3$/.test(events[0]) || !/Tried the practice task for step 1$/.test(events[6])) problems.push(`everything by date reads ${JSON.stringify(events)}`);
    if (/SECRET/.test(await p.textContent('main'))) problems.push('the record shows something the leader wrote');
    const v = await axeScan(p);
    if (v.length) problems.push(...v.map((x) => `axe on the record: ${x}`));

    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-record-download]')]);
    const file = readFileSync(await dl.path(), 'utf8');
    if (dl.suggestedFilename() !== '201 my record.txt') problems.push(`the record file is named "${dl.suggestedFilename()}"`);
    if (!file.includes(`Done so far: 4 of ${RECORD_OF}.`) || !file.includes('  R1 Where does it go? Passed, best 9 of 10 on Thu 25 Feb 2027, 1 try') || !file.includes('  Knowledge check: passed, best 5 of 5 on Wed 24 Feb 2027, 2 tries') || !file.includes('  Tue 23 Feb 2027: Took the knowledge check on step 1: 3 of 5, not yet a pass')) problems.push(`the record file does not say what the screen says:\n${file.slice(0, 400)}`);
    if (/SECRET/.test(file)) problems.push('the record file holds something the leader wrote');
    const wp = writingProblems(file);
    if (wp.length) problems.push(...wp.map((w) => `the record file: ${w}`));

    // The backup carries the tries and the practice tasks, and a restore adds each once.
    await openScreen(p, `#/keep`);
    await p.waitForSelector('[data-keep-backup]');
    const [bk] = await Promise.all([p.waitForEvent('download'), p.click('[data-keep-backup]')]);
    const backup = readFileSync(await bk.path(), 'utf8');
    const data = JSON.parse(backup);
    if (data.checks?.move1?.length !== 2 || data.practice?.['3'] !== '2027-03-02' || data.toys?.data?.length !== 1) problems.push(`the backup holds checks ${JSON.stringify(data.checks)}, practice ${JSON.stringify(data.practice)} and toys ${JSON.stringify(data.toys)}`);
    const c2 = await newContext({ viewport: { width: 390, height: 844 } });
    const q = await c2.newPage();
    q.on('pageerror', (e) => errs.push(e.message));
    await openScreen(q, `#/record`);
    await q.waitForSelector('.record-sum');
    if ((await q.textContent('#sum-h')).trim() !== `0 of ${RECORD_OF} done` || !(await q.$('.record-sum ~ section a[href="#/practice/move1"]'))) problems.push('an empty phone does not say nothing yet, with a first step');
    await openScreen(q, `#/keep`);
    const restore = async () => {
      await q.waitForSelector('#keep-status');
      await q.$eval('#keep-status', (el) => { el.textContent = ''; });
      await q.setInputFiles('[data-keep-restore]', { name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) });
      await q.waitForFunction(() => /Restored/.test(document.querySelector('#keep-status')?.textContent || ''), null, { timeout: 5000 });
      return (await q.textContent('#keep-status')).trim();
    };
    const said = await restore();
    if (!/2 tries at the knowledge checks/.test(said) || !/1 try at the toy problems/.test(said) || !/2 practice tasks tried/.test(said)) problems.push(`the restore says "${said}"`);
    await restore();
    const after = await q.evaluate(() => JSON.parse(localStorage.getItem('201:checks') || '{}'));
    if (after.move1?.length !== 2) problems.push(`restoring twice leaves ${after.move1?.length} tries, want 2`);
    await openScreen(q, `#/record`);
    await q.waitForSelector('.record-sum');
    if ((await q.textContent('#sum-h')).trim() !== `4 of ${RECORD_OF} done`) problems.push(`after a restore the record says "${(await q.textContent('#sum-h')).trim()}"`);
    await c2.close();
    if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('flow     your record: what was done and when, a file with none of what was written, and a backup that carries it', problems);
  else pass('flow     your record: what was done and when, a file with none of what was written, and a backup that carries it');
}

async function pptxFlow() {
  const { inSentence } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  const problems = [];
  const { crc32 } = await import('node:zlib');
  const ctx = await newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const unescape = (t) => t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const texts = (xml) => [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => unescape(m[1]));
  try {
    await openScreen(p, `#/slides`);
    await p.waitForSelector('#pptx-form');
    const codes = await p.$$eval('#pptx-deck option', (os) => os.map((o) => o.value));
    if (codes.length < 8) problems.push(`the PowerPoint list offers ${codes.length} decks, want all 8`);
    if (/still writing the slides/.test(await p.textContent('main'))) problems.push('the slides list still says the other decks are being written');
    for (const code of codes) {
      const src = readFileSync(join(APP, 'content/sessions', `${code}.md`), 'utf8').replace(/\r/g, '');
      const chunks = src.split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
      const titles = chunks.map((c) => (c.match(/^##\s+(.+)$/m) || [])[1]?.trim() || '');
      const asks = chunks.map((c) => /^Ask first:/m.test(c.split(/^Notes:/m)[0]));
      const want = chunks.length + asks.filter(Boolean).length + 1;   // a title slide, the deck, and an answer after each Ask first
      const say = (what) => problems.push(`${code}: ${what}`);
      await p.selectOption('#pptx-deck', code);
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#pptx-form button[type=submit]')]);
      if (!/^AI and Leadership 201, (step \d|the opening|the showcase|build time)\.pptx$/.test(dl.suggestedFilename())) say(`the file is named "${dl.suggestedFilename()}"`);
      const { parts, listed, first } = unzipStored(readFileSync(await dl.path()));
      await p.waitForFunction(() => /in your downloads/.test(document.querySelector('#pptx-status')?.textContent || ''), null, { timeout: 5000 });
      if (!new RegExp(`Your copy of ${want} slides`).test(await p.textContent('#pptx-status'))) say('the message does not count the slides');
      if (first !== '[Content_Types].xml') say('the content types are not the first part');
      if (listed !== parts.size) say(`the zip lists ${listed} parts but holds ${parts.size}`);
      for (const [name, part] of parts) {
        if (part.method !== 0) say(`${name} is compressed`);
        if (crc32(part.data) !== part.crc) say(`${name} fails its checksum`);
      }
      const text = new Map([...parts].map(([n, v]) => [n, v.data.toString('utf8')]));
      const broken = await p.evaluate((list) => list.filter(([, t]) => new DOMParser().parseFromString(t, 'application/xml').querySelector('parsererror')).map(([n]) => n), [...text]);
      if (broken.length) say(`not well formed: ${broken.join(', ')}`);
      const types = text.get('[Content_Types].xml') || '';
      for (const name of text.keys()) {
        if (name.endsWith('.rels') || name === '[Content_Types].xml') continue;
        if (!types.includes(`PartName="/${name}"`)) say(`${name} has no content type`);
      }
      for (const [name, xml] of text) {
        if (!name.endsWith('.rels')) continue;
        const from = dirname(dirname(name));
        for (const m of xml.matchAll(/<Relationship [^>]*Target="([^"]+)"([^>]*)\/>/g)) {
          const target = unescape(m[1]);
          if (/TargetMode="External"/.test(m[2])) {
            if (!target.startsWith(`${base}/201/#/`) && !/^https:\/\//.test(target)) say(`${name} links to ${target}`);
            continue;
          }
          const want = join(from === '.' ? '' : from, target).split(sep).join('/');
          if (!parts.has(want)) say(`${name} points to ${want}, which is not in the file`);
        }
      }
      const slideCount = [...text.keys()].filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length;
      if (slideCount !== want) say(`${slideCount} slides, want ${want} (a title slide, the deck, and an answer after each Ask first)`);
      const opening = texts(text.get('ppt/slides/slide1.xml') || '').join(' ');
      if (/Status:\s*PROVISIONAL/i.test(src) && !/A draft, for review/.test(opening)) say('the title slide does not say it is a draft');
      chunks.forEach((c, i) => {
        const at = i + 2 + asks.slice(0, i).filter(Boolean).length;
        const xml = text.get(`ppt/slides/slide${at}.xml`) || '';
        const words = texts(xml);
        if (words[0] !== titles[i]) say(`slide ${i + 1} is titled "${words[0]}", want "${titles[i]}"`);
        if (words.some((w) => /\]\(|\*\*|^Notes:|^Time:|^Poll:|^Card:|^Ask first:|^Answer:|^Picture:/.test(w))) say(`slide ${i + 1} shows Markdown or a field line`);
        const pic = (c.split(/^Notes:/m)[0].match(/^Picture:\s*([a-z]+)/m) || [])[1];
        if (pic) {
          const all = [...words, ...(asks[i] ? texts(text.get(`ppt/slides/slide${at + 1}.xml`) || '') : [])].join(' ');
          if (!/A picture we can tap through/.test(all)) say(`slide ${i + 1}'s picture has no link in the PowerPoint copy`);
          if (/sit here|goal and judgement|Round again|AI needs from us:|one file to a live link:|by that name|line to suppliers/.test(all)) say(`slide ${i + 1}'s picture spills the words of its drawing into the PowerPoint copy`);
        }
        if (asks[i]) {
          if (!words.includes('Ask first, answered in the app')) say(`slide ${i + 1}'s question is missing`);
          const next = texts(text.get(`ppt/slides/slide${at + 1}.xml`) || '');
          const held = c.split(/^Notes:/m)[0].split(/^Ask first:/m)[1] || '';
          const heldTitle = (held.match(/^##\s+(.+)$/m) || [])[1]?.trim() || titles[i];
          if (next[0] !== heldTitle) say(`slide ${i + 1}'s answer slide is titled "${next[0]}", want "${heldTitle}"`);
          const n = Number((c.match(/^Answer:\s*(\d+)/m) || [])[1] || 0);
          const option = n ? held.split('\n').filter((l) => /^\s*[-*]\s+/.test(l))[n - 1].replace(/^\s*[-*]\s+/, '').trim() : '';
          const said = inSentence(option);
          if (n && !next.includes(`The answer is ${said}.`)) say(`slide ${i + 1}'s answer slide does not give the answer "${said}"`);
          if (heldTitle !== titles[i] && words.includes(heldTitle)) say(`slide ${i + 1}'s question slide gives away the answer's title`);
        }
        const notes = texts(text.get(`ppt/notesSlides/notesSlide${at}.xml`) || '').join(' ');
        const firstNote = (c.match(/^Notes:\s*(.{1,40})/m) || [])[1];
        if (firstNote && !notes.includes(firstNote.replace(/\[([^\]]+)\].*/, '$1').trim())) say(`slide ${i + 1}'s notes are missing`);
        if (/^Time:\s*\d+/m.test(c) && !/Timer on the console/.test(notes)) say(`slide ${i + 1}'s notes do not give its timer`);
        if (/^Poll:/m.test(c) && !words.includes('Poll, answered in the app')) say(`slide ${i + 1}'s poll is missing`);
        for (const row of c.split('\n').filter((l) => /^\|.*\|\s*$/.test(l) && !/^\|[\s:|-]+\|\s*$/.test(l))) {
          const cell = row.split('|')[1].trim();
          if (!words.some((w) => w.startsWith(`${cell} `) || w.startsWith(`${cell}: `))) say(`slide ${i + 1}'s table row "${cell}" does not stand on its own line`);
        }
      });
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (errs.length) problems.push(...errs.map((e) => `page error: ${e}`));
  if (problems.length) fail('flow     PowerPoint copy of every deck', problems); else pass('flow     PowerPoint copy of every deck');
}

// ---------- live: a facilitator, one real phone, and 100 simulated phones ----------

async function liveFlow() {
  const problems = [];
  const errs = [];
  const watch = (page, who) => {
    page.on('pageerror', (e) => errs.push(`${who} page error: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(`${who} console: ${m.text()}`); });
  };
  const hostCtx = await newContext({ viewport: { width: 1280, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const hp = await hostCtx.newPage();
  watch(hp, 'console');
  const screenCtx = await newContext({ viewport: { width: 1920, height: 1080 } });
  const sp = await screenCtx.newPage();
  watch(sp, 'screen');
  const phoneCtx = await newContext({ viewport: { width: 390, height: 844 } });
  const pp = await phoneCtx.newPage();
  watch(pp, 'phone');
  const { joinRoom, newId } = await import(pathToFileURL(join(APP, 'assets/sync.js')).href);
  const sims = [];
  const SIMS = 100;
  const until = async (test, ms, what) => {
    const end = Date.now() + ms;
    while (Date.now() < end) { if (await test()) return true; await new Promise((r) => setTimeout(r, 50)); }
    problems.push(`timed out: ${what}`);
    return false;
  };
  const pct = (list, p) => { const a = [...list].sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.ceil((p / 100) * a.length) - 1)] : NaN; };
  const hostStatus = () => hp.textContent('#host-status');
  const phoneStatus = () => pp.textContent('#live-status');
  const screenStatus = () => sp.textContent('#live-status');
  let load = null;

  try {
    // The facilitator opens a room.
    await openScreen(hp, `#/host`);
    await hp.check('#host-form input[name=deck][value=move1]');
    await hp.click('#host-form button[type=submit]');
    await hp.waitForSelector('[data-go]');
    const code = (await hp.textContent('.room-code')).trim();
    await until(async () => /Connected/.test(await hostStatus()), 5000, 'the console never connected');

    // The console's QR code opens the room, and its join link copies.
    const link = `${base}/201/#/live/${code}`;
    const qrText = decodeQr(await hp.$eval('.join-box svg.qr', (el) => el.outerHTML));
    if (qrText !== link) problems.push(`the console's QR code reads "${qrText}", want "${link}"`);
    await hp.click('[data-copy-link]');
    await until(async () => /Copied/.test(await hp.textContent('#link-status')), 3000, 'copying the join link gave no message');
    if ((await hp.evaluate(() => navigator.clipboard.readText())) !== link) problems.push('the join link did not copy');

    // A leader types the code, in lower case, and follows.
    await openScreen(pp, `#/live`);
    await pp.click('#join-form button[type=submit]');
    if (!/four letters/.test(await pp.textContent('#join-error'))) problems.push('an empty code gave no message');
    await pp.fill('#room-code', code.toLowerCase());
    await pp.click('#join-form button[type=submit]');
    await until(async () => /Slide 1 of/.test(await phoneStatus()), 5000, 'the phone did not reach slide 1');
    await until(async () => /1 phone in the room/.test(await hostStatus()), 5000, 'the console did not count the phone');

    // The big screen opens from the console, shows the join code, follows, and is not counted as a phone.
    await openScreen(sp, `${await hp.getAttribute('a[href^="#/screen/"]', 'href')}`);
    if (decodeQr(await sp.$eval('svg.qr', (el) => el.outerHTML)) !== link) problems.push('the screen\'s QR code does not open the room');
    await until(async () => /Showing room \w+\. Slide 1 of 12: We draw the line/.test(await screenStatus()), 5000, 'the screen did not reach slide 1');
    await new Promise((r) => setTimeout(r, 600));
    if (!/1 phone in the room/.test(await hostStatus())) problems.push('the console counted the screen as a phone');

    // Slide 2 hears back from school (v0.30); the room moves on from it to the walking in poll.
    await hp.click('[data-go="1"]');
    await until(async () => /Slide 2 of 12: What happened when we tried it at school/.test(await phoneStatus()), 5000, 'the phone did not reach slide 2');

    // Next on the console: the phone follows to the poll, and answers it.
    // A screen reader user reading the slide is taken to the new title, and the status line says it.
    await pp.focus('#live-slide h1');
    await hp.click('[data-go="1"]');
    await pp.waitForSelector('[data-poll]', { timeout: 5000 });
    const focused = await pp.evaluate(() => (document.activeElement?.matches('#live-slide h1') ? document.activeElement.textContent : ''));
    if (!/^Walking in/.test(focused)) problems.push('a slide change lost the place of a reader who was on the slide');
    await until(async () => /Slide 3 of 12: Walking in/.test(await phoneStatus()), 3000, 'the status line does not say the new slide\'s title');
    await until(async () => /Slide 3 of 12/.test(await screenStatus()), 5000, 'the screen did not reach slide 3');
    if (await sp.locator('#live-slide input').count()) problems.push('the screen shows answer buttons');
    if (!/Please answer on your phone/.test(await sp.textContent('#live-slide'))) problems.push('the screen does not ask the room to answer on their phones');
    await pp.click('.poll .choice >> nth=1');
    if (!/Your answer is in/.test(await pp.textContent('.poll [role=status]'))) problems.push('a live answer gave no message');

    // 100 more phones join and answer.
    const expected = [0, 1, 0];
    for (let i = 0; i < SIMS; i++) {
      const v = newId();
      const sim = { v, states: [] };
      sim.conn = joinRoom({
        code, role: 'phone', url: relay,
        onStatus(st) { if (st === 'open') sim.conn.send({ t: 'hi', v }); },
        onMessage(m) { sim.states.push({ at: Date.now(), m }); if (m.roll) sim.conn.send({ t: 'hi', v }); },
      });
      sims.push(sim);
    }
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 3)), 10000, 'not every simulated phone reached slide 3');
    for (const [i, sim] of sims.entries()) {
      const c = i % 3;
      expected[c]++;
      sim.conn.send({ t: 'vote', v: sim.v, deck: 'move1', n: 3, c });
    }
    const total = SIMS + 1;
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, `the console did not count ${total} phones`);
    await until(async () => new RegExp(`^${total} answers`).test((await hp.textContent('.result-total')).trim()), 10000, `the console did not count ${total} answers`);
    const counts = await hp.$$eval('.result-count', (els) => els.map((e) => Number(e.textContent.split(',')[0])));
    if (counts.join() !== expected.join()) problems.push(`the console counts ${counts.join()}, want ${expected.join()}`);

    // Show results: every phone sees the room.
    let t0 = Date.now();
    await hp.click('[data-show]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.show && s.m.tally?.join() === expected.join())), 10000, 'not every phone got the results');
    const showLag = sims.map((x) => (x.states.find((s) => s.m.show && s.m.tally?.join() === expected.join())?.at || Infinity) - t0);
    await pp.waitForSelector('.results', { timeout: 5000 });
    if (!new RegExp(`${total} answers`).test(await pp.textContent('.results'))) problems.push('the phone shows the wrong total');
    if (!/Yours/.test(await pp.textContent('.results'))) problems.push('the phone does not mark its own answer');
    await sp.waitForSelector('.results', { timeout: 5000 });
    if (!new RegExp(`${total} answers`).test(await sp.textContent('.results'))) problems.push('the screen shows the wrong total');

    // Next: everyone moves.
    t0 = Date.now();
    await hp.click('[data-go="1"]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 4 && s.at >= t0)), 10000, 'not every phone reached slide 4');
    const moveLag = sims.map((x) => (x.states.find((s) => s.m.n === 4 && s.at >= t0)?.at || Infinity) - t0);
    await until(async () => /Slide 4 of/.test(await phoneStatus()), 5000, 'the phone did not reach slide 4');
    if (!/#\/slides\/move1\/4$/.test(await pp.getAttribute('#own-pace', 'href'))) problems.push('"Go at my own pace" does not keep the slide');

    // A stray sender with its own id is ignored. One that copies the console's id gets only checked slides.
    const hostId = await hp.evaluate(() => JSON.parse(localStorage.getItem('201:host')).id);
    const stray = joinRoom({ code, role: 'host', url: relay });
    await until(() => stray.ready, 5000, 'the stray sender never connected');
    stray.send({ t: 'state', h: 'strangerid1', deck: 'move1', n: 5, show: false, tally: null });
    stray.send({ t: 'state', h: hostId, deck: '../../secret', n: 1 });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 999 });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: true, tally: ['<b>x</b>', 1, 2] });
    stray.send({ text: '<img src=x onerror=alert(1)>' });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, timer: { left: 99999999 } });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, timer: { left: '<b>5</b>' } });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, map: { tables: 99, of: [0] } });
    stray.send({ t: 'state', h: hostId, deck: 'move1', n: 4, show: false, tally: null, map: { tables: 2, of: [0, '<b>1</b>'] } });
    await new Promise((r) => setTimeout(r, 800));
    if (await sp.isVisible('#screen-timer')) problems.push('a timer that is too long, or not a number, showed on the screen');
    if (await sp.isVisible('#screen-map')) problems.push('a table map with too many tables, or a helper that is not a number, showed on the screen');
    if (!/Slide 4 of/.test(await phoneStatus())) problems.push('a stray message moved the phone');
    if (await pp.locator('.results').count()) problems.push('a stray message showed results');
    stray.close();

    // The relay drops everyone: all reconnect, and the room carries on.
    for (const c of wss.clients) c.terminate();
    await until(async () => /Connected/.test(await hostStatus()), 10000, 'the console did not reconnect');
    await until(async () => /Following room/.test(await phoneStatus()), 10000, 'the phone did not reconnect');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'the count did not recover after the drop');
    t0 = Date.now();
    await hp.click('[data-go="1"]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 5 && s.at >= t0)), 10000, 'after the drop, not every phone reached slide 5');
    const dropLag = sims.map((x) => (x.states.find((s) => s.m.n === 5 && s.at >= t0)?.at || Infinity) - t0);

    // The facilitator reloads: same room, same slide, answers kept, phones counted again.
    await hp.reload({ waitUntil: 'networkidle' });
    await hp.waitForSelector('[data-go]');
    if ((await hp.textContent('.slide-count')).trim() !== '5 of 12') problems.push('a reload lost the console\'s place');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'after a reload, the console did not count the phones again');
    const kept = await hp.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('201:host')).votes['move1/3'] || {}).length);
    if (kept !== total) problems.push(`after a reload the console holds ${kept} answers, want ${total}`);

    // Walking out: the same question as walking in, so the console, the phones and the screen show both side by side.
    const next = async (n) => {
      await hp.click('[data-go="1"]');
      await hp.waitForFunction((want) => document.querySelector('.slide-count')?.textContent.trim() === want, `${n} of 12`);
    };
    const face = async (pg, sel) => ((await pg.textContent(sel).catch(() => '')) || '').trim();
    const secs = (t) => { const m = t.match(/(\d+):(\d\d)/); return m ? Number(m[1]) * 60 + Number(m[2]) : -1; };
    for (let n = 6; n <= 8; n++) await next(n);

    // The task timer (slide 8 has "Time: 2 minutes"): started from the console, shown on the screen, never on a phone.
    if ((await hp.locator('[data-timer-start]').count()) !== 1 || !/Start the 2 minute timer/.test(await hp.textContent('.timer-box'))) problems.push('the console does not offer the slide\'s 2 minute timer');
    if (!/say the time aloud/.test(await hp.textContent('.timer-box'))) problems.push('the console does not ask us to say the time aloud');
    await hp.click('[data-timer-start]');
    await until(async () => { const v = secs(await face(hp, '[data-timer-face]')); return v >= 115 && v <= 120; }, 3000, 'the console timer did not start at 2 minutes');
    await until(async () => /left for this task/.test(await face(sp, '#screen-timer')), 5000, 'the screen did not show the timer');
    { const v = secs(await face(sp, '#screen-timer')); if (v < 110 || v > 120) problems.push(`the screen's timer reads ${v} seconds, want about 120`); }
    for (const [pg, who] of [[sp, 'the screen'], [hp, 'the console']]) problems.push(...(await axeScan(pg)).map((x) => `axe on ${who} with the timer running: ${x}`));
    await until(async () => /Slide 8 of 12/.test(await phoneStatus()), 5000, 'the phone did not reach slide 8');
    if (await pp.locator('.timer-left, .timer-up, .timer-box, #screen-timer').count()) problems.push('a phone shows the timer');
    if (/Time: 2 minutes/.test(await pp.textContent('main'))) problems.push('the Time line shows on the phone\'s slide');
    await hp.click('[data-timer-add]');
    await until(async () => { const v = secs(await face(hp, '[data-timer-face]')); return v >= 170 && v <= 180; }, 3000, 'Add a minute did not add one on the console');
    await until(async () => { const v = secs(await face(sp, '#screen-timer')); return v >= 165 && v <= 180; }, 5000, 'the screen did not get the extra minute');
    // A running timer carries on to the next slide.
    await next(9);
    if (!(await hp.locator('[data-timer-face]').count())) problems.push('a running timer stopped when the slide changed');
    // Time is up: the console and the screen say so, and count the time over.
    await hp.evaluate(() => { const h = JSON.parse(localStorage.getItem('201:host')); h.timer = { end: Date.now() - 65000 }; localStorage.setItem('201:host', JSON.stringify(h)); });
    await hp.reload({ waitUntil: 'networkidle' });
    await hp.waitForSelector('[data-go]');
    if (!/Time is up/.test(await face(hp, '.timer-box'))) problems.push('the console does not say time is up');
    await until(async () => /Time is up/.test(await face(sp, '#screen-timer')), 8000, 'the screen does not say time is up');
    if (!/1:0\d over/.test(await face(sp, '#screen-timer'))) problems.push(`the screen does not count the time over: "${await face(sp, '#screen-timer')}"`);
    // Stop: the timer goes from both, and the console offers this slide's own timer.
    await hp.click('[data-timer-stop]');
    await until(async () => /Start the 15 minute timer/.test(await face(hp, '.timer-box')), 3000, 'after a stop, the console does not offer this slide\'s 15 minute timer');
    await until(async () => !(await sp.isVisible('#screen-timer')), 5000, 'the screen still shows a stopped timer');
    // A finished timer goes by itself when the facilitator moves on.
    await hp.click('[data-timer-start]');
    await hp.evaluate(() => { const h = JSON.parse(localStorage.getItem('201:host')); h.timer = { end: Date.now() - 1000 }; localStorage.setItem('201:host', JSON.stringify(h)); });
    await hp.reload({ waitUntil: 'networkidle' });
    await hp.waitForSelector('[data-go]');
    await next(10);
    if (await hp.locator('.timer-box').count()) problems.push('a finished timer stayed after moving on');
    await until(async () => !(await sp.isVisible('#screen-timer')), 5000, 'the screen kept a finished timer after the facilitator moved on');
    await until(async () => new RegExp(`${total} phones in the room`).test(await hostStatus()), 10000, 'after the timer reloads, the console did not count the phones again');
    await next(11);
    await until(async () => /Slide 11 of 12/.test(await phoneStatus()), 5000, 'the phone did not reach slide 11');
    await pp.click('.poll .choice >> nth=2');
    const expected9 = [0, 0, 1];
    for (const [i, sim] of sims.entries()) {
      const c = i < 60 ? 2 : 1;
      expected9[c]++;
      sim.conn.send({ t: 'vote', v: sim.v, deck: 'move1', n: 11, c });
    }
    await until(async () => (await hp.textContent('.compare tfoot td:last-child').catch(() => '')).trim() === String(total), 10000, 'the console did not count the walking out answers');
    const cols = await hp.$$eval('.compare tbody tr', (rows) => rows.map((r) => [...r.querySelectorAll('.result-count')].map((e) => Number(e.textContent.split(',')[0]))));
    if (cols.map((c) => c[0]).join() !== expected.join()) problems.push(`the console's walking in column reads ${cols.map((c) => c[0]).join()}, want ${expected.join()}`);
    if (cols.map((c) => c[1]).join() !== expected9.join()) problems.push(`the console's walking out column reads ${cols.map((c) => c[1]).join()}, want ${expected9.join()}`);
    await hp.click('[data-show]');
    await until(() => sims.every((x) => x.states.some((s) => s.m.n === 11 && s.m.before?.n === 3 && s.m.before.tally.join() === expected.join())), 10000, 'not every phone got both sets of results');
    await pp.waitForSelector('.compare', { timeout: 5000 });
    if (!/You answered Fairly sure on slide 3, and Sure now/.test(await pp.textContent('.results'))) problems.push('the phone does not show its own two answers');
    await sp.waitForSelector('.compare', { timeout: 5000 });

    // The table map: the names stay on the facilitator's laptop; the relay, the phones and any other screen see numbers only.
    const sp2 = await hostCtx.newPage();   // a screen view opened on the facilitator's own laptop
    watch(sp2, 'screen on the laptop');
    await openScreen(sp2, `#/screen/${code}`);
    await hp.click('summary:has-text("Table map and helpers")');
    await hp.fill('#map-tables', '0');
    await hp.click('#map-form button[type=submit]');
    if (!/from 1 to 16/.test(await hp.textContent('#map-error'))) problems.push('a table count of 0 was not refused');
    await hp.fill('#map-tables', '6');
    await hp.fill('#map-helpers', 'Aisha\nBen\n<b>Cy</b>');
    await hp.click('#map-form button[type=submit]');
    await until(async () => /Table map saved/.test(await hp.textContent('#map-status')), 3000, 'saving the table map gave no message');
    if ((await hp.locator('.map-preview .pod').count()) !== 6) problems.push('the console\'s preview does not show 6 tables');
    if (!/Aisha: tables 1 and 2/.test(await hp.textContent('.map-preview'))) problems.push('the console\'s preview does not share the tables out in order');
    if (await sp.isVisible('#screen-map')) problems.push('the map shows on the screen before the facilitator shows it');
    const mark = Date.now();
    await hp.click('[data-map-show]');
    await until(async () => (await sp2.locator('#screen-map .pod').count()) === 6, 5000, 'the laptop\'s screen view did not show the table map');
    const near = await sp2.textContent('#screen-map');
    if (!/Aisha: tables 1 and 2/.test(near) || !/<b>Cy<\/b>: tables 5 and 6/.test(near)) problems.push(`the laptop's screen view does not name the helpers: ${clip(near)}`);
    if (await sp2.locator('#screen-map b').count()) problems.push('a helper\'s name ran as markup');
    await until(async () => (await sp.locator('#screen-map .pod').count()) === 6, 5000, 'the screen on another device did not show the table map');
    const far = await sp.textContent('#screen-map');
    if (/Aisha|Ben|Cy/.test(far) || !/Helper 1: tables 1 and 2/.test(far)) problems.push(`a screen on another device shows ${clip(far)}`);
    if (await pp.locator('.table-map').count()) problems.push('a phone shows the table map');
    if (await sp.isVisible('#live-slide')) problems.push('the slide still shows behind the table map');
    for (const [pg, who] of [[sp2, 'the laptop\'s screen view'], [sp, 'the screen'], [hp, 'the console']]) problems.push(...(await axeScan(pg)).map((x) => `axe on ${who} with the table map showing: ${x}`));
    await until(() => sims.every((x) => x.states.some((s) => s.at >= mark && s.m.map?.tables === 6)), 10000, 'the map did not reach every phone\'s messages');
    if (sims.some((x) => x.states.some((s) => s.at >= mark && /Aisha|Ben|Cy/.test(JSON.stringify(s.m))))) problems.push('a helper\'s name crossed the relay');
    await hp.click('[data-map-show]');
    await until(async () => !(await sp.isVisible('#screen-map')), 5000, 'hiding the table map left it on the screen');
    if (!(await sp.isVisible('#live-slide'))) problems.push('hiding the table map did not bring the slide back');
    await hp.click('[data-map-clear]');
    await until(async () => /Names cleared/.test(await hp.textContent('#map-status')), 3000, 'clearing the names gave no message');
    if (await hp.evaluate(() => (JSON.parse(localStorage.getItem('201:tablemap')) || {}).helpers?.length)) problems.push('the names were not cleared from the laptop');
    await sp2.close();

    // Copy the results before closing, and copy by hand where the browser will not.
    await hp.click('[data-copy-results]');
    await until(async () => /Copied/.test(await hp.textContent('#copy-status')), 3000, 'copying the results gave no message');
    const copied = await hp.evaluate(() => navigator.clipboard.readText());
    const line = (opt, c) => `${opt}: ${c} (${Math.round((c / total) * 100)}%)`;
    for (const want of [`Room ${code}`, 'Slide 3. Walking in', line('Fairly sure', expected[1]), 'Slide 11. Walking out', line('Sure', expected9[2]), `${total} answers`]) {
      if (!copied.includes(want)) problems.push(`the copied results lack "${want}"`);
    }
    await hp.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('not allowed')); });
    await hp.click('[data-copy-results]');
    await hp.waitForSelector('#copy-fallback textarea', { timeout: 3000 });
    if ((await hp.inputValue('#copy-fallback textarea')) !== copied) problems.push('the results to copy by hand differ from the copied ones');
    if (!/select the text/.test(await hp.textContent('#copy-status'))) problems.push('a refused copy gave no message');

    // The last slide offers the next slides; carrying on keeps the room and its code, and everyone follows.
    if (await hp.locator('[data-next-deck]').count()) problems.push('the next slides are offered before the last slide');
    await next(12);
    if (!/Carry on with the next slides: What could this do for me\?/.test(await hp.textContent('[data-next-deck="move2"]'))) problems.push('the last slide does not offer the next slides');
    if ((await hp.textContent('[data-next-deck="build"]').catch(() => '')).trim() !== 'Or go to the build time slides') problems.push('the last slide does not offer the build time slides');
    const t1 = Date.now();
    await hp.click('[data-next-deck="move2"]');
    await hp.waitForFunction(() => document.querySelector('.slide-count')?.textContent.trim() === '1 of 12');
    if ((await hp.textContent('.room-code')).trim() !== code) problems.push('carrying on changed the room code');
    await until(async () => /Slide 1 of 12/.test(await phoneStatus()), 5000, 'the phone did not follow to the next slides');
    await until(async () => /Slide 1 of 12/.test(await screenStatus()), 5000, 'the screen did not follow to the next slides');
    await until(() => sims.every((x) => x.states.some((s) => s.at >= t1 && s.m.deck === 'move2' && s.m.n === 1)), 10000, 'not every phone followed to the next slides');
    await hp.click('[data-copy-results]');
    await until(async () => { const t = await hp.inputValue('#copy-fallback textarea').catch(() => ''); return t.includes('What could this do for me?'); }, 3000, 'the results do not include the next slides');
    if (!(await hp.inputValue('#copy-fallback textarea')).includes('Slide 11. Walking out')) problems.push('after carrying on, the results lost the first slides');

    // Close the room: phones and the screen say so.
    let asked = '';
    hp.once('dialog', (d) => { asked = d.message(); d.accept(); });
    await hp.click('[data-close]');
    await hp.waitForSelector('h1:has-text("Open a live room")');
    if (!/copy them first/.test(asked)) problems.push('closing does not remind the facilitator to copy the results');
    await until(async () => /has ended/.test(await pp.textContent('h1')), 5000, 'the phone did not hear the room close');
    await until(async () => /has ended/.test(await sp.textContent('h1')), 5000, 'the screen did not hear the room close');
    if (await sp.locator('svg.qr').count()) problems.push('the screen still invites people to join a closed room');
    await until(() => sims.every((x) => x.states.some((s) => s.m.end === true)), 5000, 'not every simulated phone heard the room close');

    load = { showLag, moveLag, dropLag };
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  for (const x of sims) x.conn.close();
  await hostCtx.close();
  await phoneCtx.close();
  await screenCtx.close();
  if (errs.length) problems.push(...errs);
  if (problems.length) fail('flow     live room', problems); else pass('flow     live room');

  if (load) {
    const line = (label, lag) => `${label} p95 ${pct(lag, 95)}ms, slowest ${Math.max(...lag)}ms`;
    const name = `load     ${SIMS + 1} phones: ${line('results', load.showLag)}; ${line('next slide', load.moveLag)}; ${line('after a drop', load.dropLag)}`;
    const slow = [load.showLag, load.moveLag, load.dropLag].some((lag) => pct(lag, 95) > 2000 || !Number.isFinite(Math.max(...lag)));
    if (slow) fail(name, ['want every phone within 2 seconds at p95']); else pass(name);
  } else fail('load     live room', ['the live flow stopped before the load test']);
}

// ---------- no relay: the console and a phone name the fallback ----------

async function fallbackFlow() {
  const problems = [];
  const ctx = await newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('201:relay', JSON.stringify('ws://127.0.0.1:9/mqtt'));   // nothing listens here
    localStorage.setItem('201:host', JSON.stringify({ code: 'K7Q2', id: 'hostcheck1', deck: 'move1', n: 1, show: false, votes: {} }));
  });
  const errs = [];
  const wait = async (page, sel, re) => {
    const end = Date.now() + 15000;
    let text = '';
    while (Date.now() < end) { text = (await page.textContent(sel).catch(() => '')) || ''; if (re.test(text)) return text; await new Promise((r) => setTimeout(r, 100)); }
    return text;
  };
  try {
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(`console page error: ${e.message}`));
    await p.goto(`${base}/201/#/host/K7Q2`, { waitUntil: 'domcontentloaded' });
    const said = await wait(p, '#host-status', /cannot reach/);
    if (!/Go at my own pace/.test(said)) problems.push(`the console says "${said}", want it to name the fallback`);
    const q = await ctx.newPage();
    q.on('pageerror', (e) => errs.push(`phone page error: ${e.message}`));
    await q.goto(`${base}/201/#/live/K7Q2`, { waitUntil: 'domcontentloaded' });
    const told = await wait(q, '#live-status', /cannot reach/);
    if (!/Go at your own pace/.test(told)) problems.push(`the phone says "${told}", want it to name the fallback`);
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  problems.push(...errs);
  if (problems.length) fail('flow     no relay: the fallback is named', problems); else pass('flow     no relay: the fallback is named');
}

// ---------- the security policy ----------

async function policyCheck() {
  const problems = [];
  const html = readFileSync(join(APP, 'index.html'), 'utf8');
  const policy = (html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  const { RELAY } = await import(pathToFileURL(join(APP, 'assets/sync.js')).href);
  const want = ["script-src 'self'", "style-src 'self'", "object-src 'none'", new URL(RELAY).origin];
  for (const w of want) if (!policy.includes(w)) problems.push(`the policy lacks ${w}`);
  if (/unsafe/.test(policy)) problems.push('the policy allows something unsafe');

  const ctx = await newContext({ viewport: { width: 390, height: 844 } });
  try {
    const p = await ctx.newPage();
    await openScreen(p, `#/today`);
    const got = await p.evaluate(async () => {
      const seen = [];
      window.addEventListener('securitypolicyviolation', (e) => seen.push(e.effectiveDirective || e.violatedDirective), true);
      const s = document.createElement('script');
      s.textContent = 'window.__ran = 1';
      document.body.append(s);
      const d = document.createElement('div');
      d.setAttribute('style', 'color: red');
      document.body.append(d);
      try { new WebSocket('wss://example.com/'); } catch { seen.push('connect-src'); }
      await new Promise((r) => setTimeout(r, 400));
      return { ran: Boolean(window.__ran), seen };
    });
    if (got.ran) problems.push('an inline script ran');
    for (const d of ['script-src', 'style-src', 'connect-src']) {
      if (!got.seen.some((x) => x.startsWith(d))) problems.push(`nothing was blocked under ${d}; saw ${got.seen.join(', ') || 'nothing'}`);
    }
  } catch (e) {
    problems.push(`stopped: ${e.message.split('\n')[0]}`);
  }
  await ctx.close();
  if (problems.length) fail('policy   inline scripts, inline styles and unknown hosts are blocked', problems);
  else pass('policy   inline scripts, inline styles and unknown hosts are blocked');
}

// ---------- report ----------

let failed = 0;
for (const r of results) {
  if (r.ok) console.log(`PASS  ${r.name}`);
  else {
    failed++;
    console.log(`FAIL  ${r.name}`);
    for (const d of r.detail) console.log(`        ${d}`);
  }
}
console.log(failed ? `\n${failed} FAIL of ${results.length}` : `\nAll ${results.length} PASS`);
process.exit(failed ? 1 : 0);
