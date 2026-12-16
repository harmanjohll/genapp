// The checks that read files, before any browser opens: the writing rules in every Markdown file, what each
// content format must hold, the release script, QR codes, calendar files, the Home Screen app and the version.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { require, HERE, APP, SKIP_DIRS, EXEMPT_MD, pass, fail, writingProblems, clip, moveWords, otherSteps, longSentences, markdownText, walk, DATES, SCHEDULE, dayAfter, cell } from './lib.mjs';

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
    // One tap to the safe route (v0.89, audit 88, F86): each name in the line links to its own address, on a
    // government device, as GovTech's pages give them.
    const HOME = { Pair: 'https://pair.gov.sg/', AIBots: 'https://aibots.gov.sg/' };
    const real = field('Real work');
    const wrong = [...real.matchAll(/\[(Pair|AIBots)\]\(([^)]*)\)/g)].filter((m) => m[2] !== HOME[m[1]]).map((m) => `${m[1]} at ${m[2]}`);
    const bare = real.replace(/\[(Pair|AIBots)\]\([^)]*\)/g, '').match(/\b(?:Pair|AIBots)\b/g) || [];
    if (wrong.length || bare.length || !/government (?:device|network)/.test(real)) bad.push(`"${title}": its real version line should link Pair and AIBots to ${Object.values(HOME).join(' and ')}, and say they open on a government device${wrong.length ? `; it links ${wrong.join(', ')}` : ''}${bare.length ? `; ${bare.join(', ')} with no link` : ''}`);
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
  if (bad.length) fail('practice every task names its data, and where the real work goes, one tap away, and so does its Go further part', bad);
  else pass('practice every task names its data, and where the real work goes, one tap away, and so does its Go further part');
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
  const { carryOn } = await import(pathToFileURL(join(APP, 'assets/slides.js')).href);
  const { BUILD } = await import(pathToFileURL(join(APP, 'assets/schedule.js')).href);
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

export const REVIEW = (() => {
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
  const cases = [['Day 1: steps 1 and 2', 'day1'], ['Day 1', 'day1'], ['Day 3: step 5', 'day3'], ['A coffee chat', 'chat'], ['Chat 2', 'chat'], ['Chat 1: opening', 'opening'], ['Chat 1: the opening', 'opening'], ['Chat 7: showcase, day 30', 'showcase'], ['Showcase, day 90', 'showcase'], ['A showcase', 'showcase']];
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
    if (!/^(Day \d|A coffee chat|Chat 1)/.test(head)) continue;
    const rows = part.split('\n').filter((l) => l.startsWith('|') && /Build time slides? (9 and )?10/.test(l));
    if (!rows.length || !rows.every((l) => /knowledge check/.test(l))) bad.push(`the run sheet's ${head} does not close with the knowledge checks`);
  }
  if (bad.length) fail('room     every session closes by pointing to the checks', bad);
  else pass('room     every session closes by pointing to the checks');
}

// ---------- every step's deck, and build time, says what to give a table that finishes early (v0.126, audit 123, F113) ----------
// In a facilitator's note on one of its tasks. A note that names Go further names its own step's, whose practice task
// has one, with the time that part gives.

{
  const bad = [];
  const prac = readFileSync(join(APP, 'content/practice.md'), 'utf8').split(/^## /m).slice(1);
  const further = (n) => {
    const t = prac.find((x) => new RegExp(`^Step:\\s*${n}\\s*$`, 'm').test(x)) || '';
    const part = t.split(/^###\s+Go further\s*$/m)[1];
    return part ? ((part.match(/^\s*Time:\s+About (\w+) minutes/) || [])[1] || '?') : '';
  };
  const WORD = { 5: 'five', 10: 'ten', 15: 'fifteen', 20: 'twenty' };
  for (const n of [1, 2, 3, 4, 5]) {
    const slides = readFileSync(join(APP, `content/sessions/move${n}.md`), 'utf8').split(/^---[ \t]*$/m);
    const notes = slides.filter((x) => /^Task:/m.test(x)).map((x) => (x.match(/^Notes: .*$/m) || [''])[0]).filter((l) => /\bfinish early\b/.test(l));
    if (!notes.length) { bad.push(`the step ${n} slides say nowhere, in a task's notes, what to give leaders who finish early`); continue; }
    for (const l of notes.filter((x) => /Go further/.test(x))) {
      const m = l.match(/Go further on the step (\d) practice task/);
      if (!m || Number(m[1]) !== n) bad.push(`the step ${n} slides point early finishers to Go further, but not on the step ${n} practice task`);
      else if (!further(n)) bad.push(`the step ${n} slides point to Go further, and the step ${n} practice task has none`);
      else if (!l.includes(`about ${WORD[further(n)] || further(n)} minutes`)) bad.push(`the step ${n} note on Go further does not give its time, about ${WORD[further(n)] || further(n)} minutes, as practice.md does`);
    }
  }
  // Build time too (v0.128): each build block's notes say what a table that finishes early does, and the run sheet
  // tells the facilitator, before the day, where these notes are.
  const blocks = readFileSync(join(APP, 'content/sessions/build.md'), 'utf8').split(/^---[ \t]*$/m).filter((x) => /^## Build block /m.test(x));
  if (blocks.length !== 2) bad.push(`build time has ${blocks.length} build blocks, and this check looks for two; if that changed on purpose, change it`);
  for (const b of blocks) if (!/^Notes: .*\bfinish early\b/m.test(b)) bad.push(`build time's "${(b.match(/^## (Build block .+)$/m) || [])[1]}" says nowhere in its notes what a table that finishes early does`);
  if (!/finishes a task early, the slide's notes say what comes next/.test(readFileSync(join(APP, 'content/runsheet.md'), 'utf8'))) bad.push("the run sheet no longer tells the facilitator that the slide's notes say what comes next for a table that finishes early");
  if (bad.length) fail('room     every step and build block gives a table that finishes early its next thing', bad);
  else pass(`room     every step and build block gives a table that finishes early its next thing: 5 steps, ${blocks.length} blocks`);
}

// ---------- the notes keep the cues, and preparation sits in Before lines (v0.131, audit 128, F116; v0.133, F118) ----------
// A note read in front of the room holds what to say and do. Sources, the dates we checked them, and what to open
// the night before go in a Before line below it, which the console folds and the run sheet gathers.

{
  const bad = [];
  const PREP = /before presenting|please open (it|them) once|checked (by web search|on \d)/i;
  const HISTORY = /\bv0\.\d+|\bdecision \d+|at Harman's (call|word)|for his review|as he approved/i;
  let befores = 0;
  for (const f of readdirSync(join(APP, 'content/sessions')).filter((x) => x.endsWith('.md') && x !== 'index.md')) {
    const src = readFileSync(join(APP, 'content/sessions', f), 'utf8');
    for (const l of src.split('\n')) {
      if (/^Before: /.test(l)) befores++;
      if (/^Notes: /.test(l) && PREP.test(l)) bad.push(`${f}: a note holds preparation, "${(l.match(PREP) || [''])[0]}"; put it in a Before line below the note: ${l.slice(7, 80)}`);
      // Who added a slide and when is for the review list, which holds it already (v0.133, F118).
      if (/^(Notes|Before): /.test(l) && HISTORY.test(l)) bad.push(`${f}: a ${l.startsWith('Notes') ? 'note' : 'Before line'} holds how the slide was built, "${(l.match(HISTORY) || [''])[0]}"; the review list keeps that: ${l.slice(0, 80)}`);
    }
  }
  if (befores < 12) bad.push(`the decks hold ${befores} Before lines; v0.131 moved twelve notes' preparation into them`);
  if (bad.length) fail('room     the notes keep the cues, and preparation sits in Before lines', bad);
  else pass(`room     the notes keep the cues, and preparation sits in Before lines: ${befores} slides`);
}

// ---------- a timer the run sheet sets is the time the slide's task names (v0.103) ----------

{
  const bad = [];
  const build = readFileSync(join(APP, 'content/sessions/build.md'), 'utf8').replace(/\r/g, '').split(/^---[ \t]*$/m).filter((x) => x.trim()).slice(1);
  const sets = [...new Set([...readFileSync(join(APP, 'content/runsheet.md'), 'utf8').matchAll(/Build time slide (\d+), with its timer set to (\d+) minutes/g)].map((m) => `${m[1]} ${m[2]}`))].map((x) => [x, ...x.split(' ')]);
  if (!sets.length) bad.push('the run sheet sets no timer for build time; if that changed on purpose, change this check');
  for (const [, n, mins] of sets) {
    const slide = build[Number(n) - 1] || '';
    const task = (slide.match(/^Task: (.+)$/m) || [])[1] || '';
    if (!task) bad.push(`build time slide ${n} has no Task line, but the run sheet sets its timer`);
    else if (!new RegExp(`\\b${mins}\\b[^.]*\\bcoffee chat`).test(task)) bad.push(`build time slide ${n}'s task does not say it runs ${mins} minutes in a coffee chat, as the run sheet sets: "${task.slice(0, 60)}"`);
    if (!new RegExp(`^Notes:.*\\b${mins} minutes`, 'm').test(slide)) bad.push(`build time slide ${n}'s notes do not tell the facilitator to set ${mins} minutes`);
  }
  if (bad.length) fail('room     a timer the run sheet sets is the time its slide names', bad);
  else pass('room     a timer the run sheet sets is the time its slide names');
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

// ---------- a tool we pass on carries our data line to whoever gets it (v0.104, audit 103, F95) ----------

{
  const bad = [];
  const read = (f) => readFileSync(join(APP, 'content', f), 'utf8').replace(/\r/g, '');
  const ONLY = /made up data only/;
  const task = (read('practice.md').split(/^## /m).find((s) => /^Step: 5$/m.test(s)) || '').split(/^### /m)[0];
  if (!task) bad.push("step 5's practice task is not there; if it moved, point this check at it");
  else {
    const prompt = task.split('\n').filter((l) => l.startsWith('>')).join(' ');
    if (!ONLY.test(prompt)) bad.push("step 5's build prompt no longer asks for a first line saying the tool takes made up data only");
    const test = task.split('\n').find((l) => /^Then comes the test/.test(l)) || '';
    if (!/same message/.test(test) || !ONLY.test(test)) bad.push("step 5's test no longer tells the colleague, in the message with the link, that it takes made up data only");
  }
  const slide = read('sessions/move5.md').split(/^---[ \t]*$/m).find((s) => /^## Can a colleague start without us\?$/m.test(s)) || '';
  if (!slide) bad.push("step 5's slide on help for a colleague is not there; if it moved, point this check at it");
  else if (!/^Task:.*what never goes in/m.test(slide)) bad.push("step 5's help for a colleague no longer says what never goes in");
  const spread = read('diagrams.md').split(/^## /m).find((s) => /^Id: spread$/m.test(s)) || '';
  const part = (title) => (spread.split(/^### /m).find((s) => s.startsWith(title)) || '');
  if (!ONLY.test(part('One colleague tries it'))) bad.push('the picture of what happens once it is live no longer says the first colleague is told it takes made up data only');
  if (!/what never goes in/.test(part('Four lines of help'))) bad.push('the picture of what happens once it is live no longer has the help say what never goes in');
  // v0.140 (audit 138, F124): the message we send says what the test asks of our colleague, and that a no is welcome.
  const message = (task.split('\n').find((l) => /^> To our colleague: /.test(l)) || '');
  const wants = [[ONLY, 'that it takes made up data only'], [/about \[[^\]]+\]|\bminutes\b/, 'about how long it takes'], [/\bOn \[day\]/, 'when we will ask'],
    [/saved you time or added to your load/, 'what we will ask'], [/A no helps me as much as a yes/, 'that a no is welcome'], [/appraisal/, 'that it stays out of any appraisal']];
  if (!message) bad.push("step 5's task has no message for our colleague, a line that opens > To our colleague:");
  else for (const [re, what] of wants) if (!re.test(message)) bad.push(`step 5's message to our colleague no longer says ${what}`);
  if (bad.length) fail('data     a tool we pass on carries our data line to whoever gets it', bad);
  else pass('data     a tool we pass on carries our data line to whoever gets it');
}

// ---------- what we build for others is asked to be easy to read (v0.110, audit 108, F101) ----------

{
  const bad = [];
  const task = readFileSync(join(APP, 'content/practice.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((s) => /^Step: 5$/m.test(s)) || '';
  const [main, further = ''] = task.split(/^### Go further$/m);
  for (const [where, part] of [["step 5's tool", main], ["step 5's page for students", further]]) {
    const prompt = part.split('\n').filter((l) => l.startsWith('>')).join(' ');
    if (!prompt) { bad.push(`${where} has no prompt; if it moved, point this check at it`); continue; }
    for (const ask of ['large text', 'a label on every box', 'strong colour contrast', 'nothing that needs a mouse']) if (!prompt.includes(ask)) bad.push(`${where}: the prompt no longer asks for ${ask}`);
    if (!/text set larger/.test(part.split('\n').filter((l) => !l.startsWith('>')).join(' '))) bad.push(`${where}: the task no longer asks us to try it with the phone's text set larger`);
  }
  // v0.147 (audit 143): a toy problem lets us practise it. Its screen holds at least four lines to change, among them
  // pale words and red with no words, and keeps the data line and the larger text test as fine.
  const read = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((s) => /^Id: read$/m.test(s)) || '';
  const rows = read.split(/^### /m).slice(1).map((l) => ({ text: l.split('\n')[0], change: /^Change: /m.test(l) }));
  if (!/^Step: 5$/m.test(read) || !/^Kind: flag$/m.test(read) || !/^Taught in: #\/slides\/move5\/6$/m.test(read)) bad.push('the toy problem on reading (Id: read) is gone, or no longer a flag on step 5, taught on its slide 6');
  else {
    if (rows.filter((l) => l.change).length < 4) bad.push('the toy problem on reading has fewer than four lines to change');
    if (!rows.some((l) => l.change && /pale grey/.test(l.text))) bad.push('the toy problem on reading no longer asks us to change pale words');
    if (!rows.some((l) => l.change && /red, with no words/.test(l.text))) bad.push('the toy problem on reading no longer asks us to change red with no words');
    if (!rows.some((l) => !l.change && /made up names and numbers only/.test(l.text))) bad.push('the toy problem on reading no longer keeps the data line as fine');
    if (!rows.some((l) => !l.change && /text set larger/.test(l.text))) bad.push('the toy problem on reading no longer keeps the larger text test as fine');
  }
  if (bad.length) fail('access   what we build for others is asked to be easy to read', bad);
  else pass('access   what we build for others is asked to be easy to read');
}

// ---------- a colleague can start a tool without us (v0.152, audit 148's round) ----------
// Step 5's slide 9 asks for four lines of help: what the tool is for, the first thing to tap, what to do when it goes
// wrong, and what never goes in. A toy problem practises them. It holds at least four lines to change, among them a
// class list pasted in and settings only we can explain, and keeps the fall back with no tool and the data line as fine.

{
  const bad = [];
  const deck = readFileSync(join(APP, 'content/sessions/move5.md'), 'utf8').replace(/\r/g, '');
  const slide = deck.split(/^## /m).find((s) => s.startsWith('Can a colleague start without us?')) || '';
  if (!/^Task: .*four lines/m.test(slide)) bad.push("step 5's slide, Can a colleague start without us?, no longer asks for four lines of help; if it moved, point this check at it");
  const guide = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((s) => /^Id: guide$/m.test(s)) || '';
  const rows = guide.split(/^### /m).slice(1).map((l) => ({ text: l.split('\n')[0], change: /^Change: /m.test(l), why: l }));
  if (!/^Step: 5$/m.test(guide) || !/^Kind: flag$/m.test(guide) || !/^Taught in: #\/slides\/move5\/9$/m.test(guide)) bad.push('the toy problem on help for a colleague (Id: guide) is gone, or no longer a flag on step 5, taught on its slide 9');
  else {
    if (rows.filter((l) => l.change).length < 4) bad.push('the toy problem on help for a colleague has fewer than four lines to change');
    if (!rows.some((l) => l.change && /class list/.test(l.text) && /Pair or AIBots/.test(l.why))) bad.push('the toy problem on help for a colleague no longer changes the class list pasted in, with Pair or AIBots as the place for names');
    if (!rows.some((l) => l.change && /ask me/.test(l.text))) bad.push('the toy problem on help for a colleague no longer changes settings only we can explain');
    if (!rows.some((l) => !l.change && /write that week's reminder ourselves/.test(l.text))) bad.push('the toy problem on help for a colleague no longer keeps the fall back with no tool as fine');
    if (!rows.some((l) => !l.change && /Never put in/.test(l.text) && /Pair or AIBots/.test(l.text))) bad.push('the toy problem on help for a colleague no longer keeps the data line, with Pair or AIBots, as fine');
  }
  if (bad.length) fail('handover a colleague can start a tool without us', bad);
  else pass('handover a colleague can start a tool without us');
}

// ---------- time saved counts the checking (v0.156, audit 153) ----------
// The time poor sceptic asks whether AI saves any time at all. Step 3 hands work to an agent and keeps the check, so a
// toy problem has us judge a note on time saved: the agent's minutes are not ours, one quiet week proves little, and
// set up counts. It keeps the check and its fixes counted, the load moved onto colleagues counted, and the data line as fine.

{
  const bad = [];
  const deck = readFileSync(join(APP, 'content/sessions/move3.md'), 'utf8').replace(/\r/g, '');
  const slide = deck.split(/^## /m).find((s) => s.startsWith('What will you hand over, and what will you check?')) || '';
  if (!/Discernment: the check that comes back to us/.test(slide)) bad.push("step 3's slide, What will you hand over, and what will you check?, no longer names the check that comes back to us; if it moved, point this check at it");
  const hours = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((s) => /^Id: hours$/m.test(s)) || '';
  const rows = hours.split(/^### /m).slice(1).map((l) => ({ text: l.split('\n')[0], change: /^Change: /m.test(l), why: l }));
  if (!/^Step: 3$/m.test(hours) || !/^Kind: flag$/m.test(hours) || !/^Taught in: #\/slides\/move3\/10$/m.test(hours)) bad.push('the toy problem on time saved (Id: hours) is gone, or no longer a flag on step 3, taught on its slide 10');
  else {
    if (rows.filter((l) => l.change).length < 4) bad.push('the toy problem on time saved has fewer than four lines to change');
    if (!rows.some((l) => l.change && /four minutes/.test(l.text))) bad.push("the toy problem on time saved no longer changes a claim that counts the agent's minutes as ours");
    if (!rows.some((l) => l.change && /quiet week/.test(l.text))) bad.push('the toy problem on time saved no longer changes a claim made on one quiet week');
    if (!rows.some((l) => l.change && /drop the check/.test(l.text))) bad.push('the toy problem on time saved no longer changes a plan to drop the check');
    if (!rows.some((l) => !l.change && /25 minutes/.test(l.text))) bad.push('the toy problem on time saved no longer keeps the counted check as fine');
    if (!rows.some((l) => !l.change && /heads of department/i.test(l.text) && /more/.test(l.text))) bad.push('the toy problem on time saved no longer keeps the load moved onto colleagues as fine');
    if (!rows.some((l) => !l.change && /Pair/.test(l.text))) bad.push('the toy problem on time saved no longer keeps the data line, with Pair, as fine');
  }
  if (bad.length) fail('time     a claim of time saved counts the checking', bad);
  else pass('time     a claim of time saved counts the checking');
}

// ---------- what an agent may reach (v0.162, audit 158's round) ----------
// Step 4 is the most technical step, and had two toy problems. A keen leader wiring connectors needs practice in the
// call its slides make: a connector reaches whatever we point it at, so a general tool reaches only public or made up
// material; and before an agent may change something, it works on a copy, with a backup kept. This holds the toy to
// that slide, and to the lines it must keep.

{
  const bad = [];
  const deck = readFileSync(join(APP, 'content/sessions/move4.md'), 'utf8').replace(/\r/g, '');
  const slides = deck.split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim());
  const at = slides.findIndex((c) => /^## We let it work on a copy first\s*$/m.test(c)) + 1;
  if (!at) bad.push("step 4's slide, We let it work on a copy first, is gone; if it moved or was renamed, point this check at it");
  else if (!/a copy to work on/.test(slides[at - 1]) || !/keep a backup/.test(slides[at - 1])) bad.push("step 4's slide, We let it work on a copy first, no longer gives the agent a copy to work on and keeps a backup");
  const reach = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((x) => /^Id: reach$/m.test(x)) || '';
  const items = reach.split(/^### /m).slice(1).map((x) => ({ text: x.split('\n')[0], goes: Number((x.match(/^Goes:\s*(\d)/m) || [])[1]), why: x }));
  if (!/^Step: 4$/m.test(reach) || !/^Kind: sort$/m.test(reach) || !/^Bins: Let it reach \| Only a copy \| Keep it out$/m.test(reach)) bad.push('the toy problem on reach (Id: reach) is gone, or no longer sorts step 4 into Let it reach, Only a copy and Keep it out');
  else {
    if (at && !new RegExp(`^Taught in: #/slides/move4/${at}$`, 'm').test(reach)) bad.push(`the toy problem on reach is not taught on step 4's slide ${at}, We let it work on a copy first`);
    for (const n of [1, 2, 3]) if (items.filter((i) => i.goes === n).length < 2) bad.push(`the toy problem on reach has fewer than two things in bin ${n}`);
    if (!items.some((i) => i.goes === 1 && /made up/.test(i.text))) bad.push('the toy problem on reach no longer lets an agent reach made up material');
    if (!items.some((i) => i.goes === 1 && /public/.test(i.text))) bad.push('the toy problem on reach no longer lets an agent reach public material');
    if (!items.some((i) => i.goes === 2 && /backup|original/.test(i.why))) bad.push('the toy problem on reach no longer keeps a backup when an agent edits');
    if (!items.some((i) => i.goes === 3 && /appraisal/i.test(i.text) && /ever/.test(i.why))) bad.push('the toy problem on reach no longer keeps appraisal out, ever');
    if (!items.some((i) => i.goes === 3 && /Pair or AIBots/.test(i.why))) bad.push('the toy problem on reach no longer sends official work to Pair or AIBots');
  }
  if (bad.length) fail('reach    an agent reaches public or made up material, and edits a copy', bad);
  else pass('reach    an agent reaches public or made up material, and edits a copy');
}

// ---------- what has changed lately (v0.164, audit 163, F140) ----------
// Harman asked us to go beyond his material, to what MOE, GovTech and the big AI companies ship (decision 123). Such
// news ages fast, so every change carries its date, its step, what it means for us, a question for school, a linked
// source, and the date we checked it, saying whether we read the page or only search summaries of it. Every step keeps
// at least one, so each session can open with something current.

{
  const bad = [];
  const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  const day = (s) => { const m = String(s || '').match(/^(?:(\d{1,2}) )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})\b/); return m ? Date.UTC(+m[3], MON[m[2]], +(m[1] || 1)) : NaN; };
  const src = existsSync(join(APP, 'content/updates.md')) ? readFileSync(join(APP, 'content/updates.md'), 'utf8').replace(/\r/g, '') : '';
  if (!src) bad.push('content/updates.md is missing: the dated changes from MOE, GovTech and the AI companies');
  if (src && !/^Status: PROVISIONAL$/m.test(src.split(/^## /m)[0])) bad.push('content/updates.md is no longer marked PROVISIONAL, and Harman has not approved it on the review list');
  const list = src.split(/^## /m).slice(1).map((s) => ({ title: s.split('\n')[0].trim(), f: Object.fromEntries([...s.matchAll(/^([A-Z][A-Za-z ]{0,30}):\s+(.+)$/gm)].map(([, k, v]) => [k, v.trim()])) }));
  for (const { title, f } of list) {
    const miss = ['Who', 'When', 'Step', 'Changed', 'For us', 'Ask', 'Sources', 'Checked'].filter((k) => !f[k]);
    if (miss.length) { bad.push(`"${title}" has no ${miss.join(', ')}`); continue; }
    if (!/^[1-5]$/.test(f.Step)) bad.push(`"${title}" sits on step ${f.Step}, want one of the five`);
    if (Number.isNaN(day(f.When))) bad.push(`"${title}" is dated "${f.When}", want a day, month and year such as 6 May 2026, or a month and year`);   // not a session date
    if (Number.isNaN(day(f.Checked))) bad.push(`"${title}" says it was checked "${f.Checked.slice(0, 30)}", want the date first`);
    else if (day(f.When) > day(f.Checked)) bad.push(`"${title}" happened after the date we checked it`);
    if (!/\]\(https:\/\/[^)\s]+\)/.test(f.Sources)) bad.push(`"${title}" links no source`);
    if (!/opened and read|through search summaries/.test(f.Checked)) bad.push(`"${title}" does not say whether we read its page or only search summaries of it`);
    if (!/\?$/.test(f.Ask)) bad.push(`"${title}" asks no question to take back to school`);
  }
  for (const n of [1, 2, 3, 4, 5]) if (src && !list.some((x) => x.f.Step === String(n))) bad.push(`no change sits on step ${n}, so its session has nothing current to open with`);
  // v0.165 (audit 163, F142): each step's first slide gives the facilitator its changes to open with, if their own week
  // gave them no story, and its Before line puts them on the run sheet's list for the night before.
  for (const n of [1, 2, 3, 4, 5]) {
    const deck = readFileSync(join(APP, `content/sessions/move${n}.md`), 'utf8').replace(/\r/g, '');
    const first = deck.split(/^---[ \t]*$/m).slice(1).find((c) => c.trim()) || '';
    if (!new RegExp(`^Notes: .*\\]\\(#/updates/move${n}\\)`, 'm').test(first)) bad.push(`step ${n}'s first slide does not offer its newest change, from #/updates/move${n}, in its notes`);
    if (!new RegExp(`^Before: .*\\]\\(#/updates/move${n}\\)`, 'm').test(first)) bad.push(`step ${n}'s first slide has no Before line to look at its changes, so the run sheet's list for the night before misses it`);
  }
  if (bad.length) fail('updates  each change is dated, on its step, sourced, and says how we checked it', bad);
  else pass('updates  each change is dated, on its step, sourced, and says how we checked it');
}

// ---------- step 1 teaches the national context it promises (v0.166, audit 163, F141) ----------
// Step 1's line on the steps page promised MOE's four Learns, and no slide, page or check taught them. Now a slide
// does, with MOE's rules for pupils level by level, linked to MOE's own pages, so the promise and the slide agree.

{
  const bad = [];
  const covers = (readFileSync(join(APP, 'content/moves.md'), 'utf8').match(/## Step 1[\s\S]*?^Covers:\s*(.+)$/m) || [])[1] || '';
  const deck = readFileSync(join(APP, 'content/sessions/move1.md'), 'utf8').replace(/\r/g, '');
  const slide = deck.split(/^---[ \t]*$/m).slice(1).find((c) => /four Learns/.test(c)) || '';
  if (!/four Learns/.test(covers)) bad.push(`step 1's line on the steps page no longer names MOE's four Learns: "${covers.slice(0, 80)}"`);
  if (!slide) bad.push("no slide in step 1's deck teaches MOE's four Learns, which step 1 promises");
  else {
    for (const want of ['learn about AI', 'learn to use AI', 'learn with AI', 'learn beyond AI']) if (!slide.includes(want)) bad.push(`step 1's slide on the four Learns leaves out "${want}"`);
    for (const want of ['Primary 1 to 3', 'Primary 4 to 6', 'secondary']) if (!slide.includes(want)) bad.push(`step 1's slide no longer gives MOE's rule for ${want}`);
    if (!/\]\(https:\/\/www\.moe\.gov\.sg\/[^)]+\)/.test(slide)) bad.push("step 1's slide on the four Learns links no MOE page");
    if (!/^Before: .*(?:checked|search)/m.test(slide)) bad.push("step 1's slide on the four Learns does not say, before we present it, how its facts were checked");
  }
  if (bad.length) fail('national step 1 teaches MOE\'s four Learns and its rules for pupils, linked to MOE', bad);
  else pass('national step 1 teaches MOE\'s four Learns and its rules for pupils, linked to MOE');
}

// ---------- every step has a case (v0.167, audit 163, F143) ----------
// Step 2's filter on the examples page said 0 from the start, and its page said it had none. Each step now keeps at
// least one case, every case keeps the fields its card shows, and its sources and the date we checked them.

{
  const bad = [];
  const cases = readFileSync(join(APP, 'content/examples.md'), 'utf8').replace(/\r/g, '').split(/^## /m).slice(1)
    .map((s) => ({ title: s.split('\n')[0].trim(), f: Object.fromEntries([...s.matchAll(/^([A-Z][A-Za-z ]{0,30}):\s+(.+)$/gm)].map(([, k, v]) => [k, v.trim()])) }));
  for (const n of [1, 2, 3, 4, 5]) if (!cases.some((c) => c.f.Step === String(n))) bad.push(`no example sits on step ${n}, so its filter says 0`);
  for (const { title, f } of cases) {
    const miss = ['Kind', 'Step', 'Agent does', 'Human checks', 'Went wrong', 'Like school work', 'Sources', 'Checked'].filter((k) => !f[k]);
    if (miss.length) bad.push(`"${title}" has no ${miss.join(', ')}`);
    else if (!/\]\(https:\/\/[^)\s]+\)/.test(f.Sources)) bad.push(`"${title}" links no source`);
  }
  if (bad.length) fail('examples every step has a case, with its sources and the date we checked it', bad);
  else pass('examples every step has a case, with its sources and the date we checked it');
}

// ---------- whose promise covers our school (v0.168, audit 163's round) ----------
// This year's news is full of promises on data and on who may use what. Each holds only for the people it names. The
// toy holds to step 1's slide on MOE's rules, keeps MOE's promises as ours, keeps the American offers as not for our
// schools, and keeps a default as a choice someone here must own. Our data line holds whatever a promise says.

{
  const bad = [];
  const deck = readFileSync(join(APP, 'content/sessions/move1.md'), 'utf8').replace(/\r/g, '');
  const at = deck.split(/^---[ \t]*$/m).slice(1).filter((c) => c.trim()).findIndex((c) => /^## Which pupils may use only AI tools built for education\?\s*$/m.test(c)) + 1;
  if (!at) bad.push("step 1's slide, Which pupils may use only AI tools built for education?, is gone; if it moved or was renamed, point this check at it");
  const toy = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((x) => /^Id: promise$/m.test(x)) || '';
  const items = toy.split(/^### /m).slice(1).map((x) => ({ text: x.split('\n')[0], goes: Number((x.match(/^Goes:\s*(\d)/m) || [])[1]), why: x }));
  if (!/^Step: 1$/m.test(toy) || !/^Kind: sort$/m.test(toy) || !/^Bins: Covers our school \| Not for our schools \| Ask who decides$/m.test(toy)) bad.push('the toy problem on promises (Id: promise) is gone, or no longer sorts step 1 into Covers our school, Not for our schools and Ask who decides');
  else {
    if (at && !new RegExp(`^Taught in: #/slides/move1/${at}$`, 'm').test(toy)) bad.push(`the toy problem on promises is not taught on step 1's slide ${at}, Which pupils may use only AI tools built for education?`);
    for (const n of [1, 2, 3]) if (items.filter((i) => i.goes === n).length < 2) bad.push(`the toy problem on promises has fewer than two things in bin ${n}`);
    if (!items.filter((i) => i.goes === 1).every((i) => /MOE/.test(i.why))) bad.push('a promise the toy says covers our school is not MOE\'s own');
    if (!items.some((i) => i.goes === 2 && /United States/.test(i.why))) bad.push('the toy problem on promises no longer names an offer made only for the United States');
    if (!items.some((i) => i.goes === 2 && /Pair or AIBots/.test(i.why))) bad.push('the toy problem on promises no longer sends student data to Pair or AIBots, whatever a promise says');
    if (!items.some((i) => i.goes === 3 && /default|administrator/i.test(i.text))) bad.push('the toy problem on promises no longer asks who in our school holds a default');
  }
  if (bad.length) fail('promise  whose promise covers our school: MOE\'s do, offers elsewhere do not, and a default needs an owner', bad);
  else pass('promise  whose promise covers our school: MOE\'s do, offers elsewhere do not, and a default needs an owner');
}

// ---------- every question for Harman reaches the questions waiting (v0.107) ----------
// v0.104 to v0.106 wrote "New in v0.104 (audit 103, F95)." and the review list, which reads "New in v0.104." only,
// never showed those four questions; nothing failed, since the review check read them the same way.

{
  const bad = [];
  const { ASKED, SAFETY } = await import(pathToFileURL(join(APP, 'assets/review.js')).href);
  const lines = readFileSync(join(APP, 'content/review.md'), 'utf8').replace(/\r/g, '').split('\n');
  lines.forEach((l, i) => {
    const said = l.replace(/^- /, '');
    if (/^New in v?\d/i.test(said) && said.includes('?') && !ASKED.test(said)) bad.push(`review.md line ${i + 1} asks a question the review list will not show; open it with "New in vX.Y. ": "${said.slice(0, 50)}"`);
    // v0.137 (audit 133): a question that needs his word on data or security says so in one set form, so it comes
    // first; a mark spelt any other way would leave it in date order, unmarked. A move to Cloudflare touches data.
    const m = said.match(ASKED);
    if (!m) return;
    if (/^[^.?:]{0,30}\b(data|security|privacy)\b[^.?:]{0,30}:/i.test(m[3]) && !SAFETY.test(m[3])) bad.push(`review.md line ${i + 1} marks a question for data or security in a way the list will not read; write "Data and security: " straight after the version: "${said.slice(0, 60)}"`);
    if (/Cloudflare/.test(m[3]) && !SAFETY.test(m[3])) bad.push(`review.md line ${i + 1} asks about Cloudflare, which touches data, without the mark that puts it first; write "Data and security: " straight after the version`);
    if (SAFETY.test(m[3]) && !/^[A-Z]/.test(m[3].replace(SAFETY, ''))) bad.push(`review.md line ${i + 1}: the words after "Data and security: " start a sentence on the list, so they want a capital`);
  });
  if (bad.length) fail('review   every question for Harman reaches the questions waiting', bad);
  else pass('review   every question for Harman reaches the questions waiting');
}

// ---------- the ask to a colleague makes no a fine answer (v0.139, audit 138, F123) ----------
// Step 5's slide asks whether a build saved its tester time or added to their load, since a request from us is hard to
// turn down. Day 3 and Chat 6's Before line asked "did it help you?", a yes in waiting, and it shows in five places.

{
  const bad = [];
  const YES_IN_WAITING = /\bdid it help you\?|\bwhether it helped\b|\band ask: did it\b/i;
  for (const [code, g] of Object.entries(SCHEDULE.groups)) {
    for (const x of g.sessions) {
      if (YES_IN_WAITING.test(x.before || '')) bad.push(`${x.name} (${code}): the Before line asks a colleague a question that invites a polite yes: "${x.before}"`);
      if ((x.moves || []).some((m) => m.n === 5) && !/saved them time or added to their load/.test(x.before || '')) bad.push(`${x.name} (${code}) works on step 5, and its Before line does not ask whether the build saved them time or added to their load`);
    }
  }
  const practice = readFileSync(join(APP, 'content/practice.md'), 'utf8');
  practice.split('\n').forEach((l, i) => { if (YES_IN_WAITING.test(l)) bad.push(`practice.md line ${i + 1} asks a colleague a question that invites a polite yes`); });
  if (!/a no helps as much as a yes/.test(practice)) bad.push('step 5\'s practice task no longer tells us to say that a no helps as much as a yes');
  // v0.141: a toy problem practises the ask. Its draft holds lines that make a no hard to say, and the ask both ways.
  const ask = readFileSync(join(APP, 'content/toys.md'), 'utf8').replace(/\r/g, '').split(/^## /m).find((s) => /^Id: ask$/m.test(s)) || '';
  const lines = ask.split(/^### /m).slice(1).map((l) => ({ text: l.split('\n')[0], change: /^Change: /m.test(l) }));
  if (!/^Step: 5$/m.test(ask) || !/^Kind: flag$/m.test(ask)) bad.push('the toy problem on the ask to a tester (Id: ask) is gone, or no longer a flag on step 5');
  else {
    if (lines.filter((l) => l.change).length < 4) bad.push('the toy problem on the ask has fewer than four lines to change');
    if (!lines.some((l) => !l.change && /saved you time or added to your load/.test(l.text))) bad.push('the toy problem on the ask no longer keeps the ask both ways as a fine line');
    if (!lines.some((l) => l.change && /appraisal/.test(l.text))) bad.push('the toy problem on the ask no longer asks us to take appraisal out');
  }
  if (bad.length) fail('content  the ask to a colleague makes no a fine answer', bad);
  else pass('content  the ask to a colleague makes no a fine answer');
}

// ---------- the review list names what did not read: nothing now, and a line broken on purpose in each format (v0.50) ----------

{
  const bad = [];
  const { problemsIn } = await import(pathToFileURL(join(APP, 'assets/lint.js')).href);
  const read = (p) => readFileSync(join(APP, 'content', `${p}.md`), 'utf8');
  const paths = ['checks', 'toys', 'diagrams', 'practice', 'schedule', 'examples', ...readdirSync(join(APP, 'content/sessions')).filter((f) => f.endsWith('.md')).map((f) => `sessions/${f.replace(/\.md$/, '')}`)];
  for (const p of paths) for (const x of problemsIn(p, read(p))) bad.push(`content/${p}.md: ${x}`);
  const broken = [
    ['toys', read('toys').replace(/^Goes: 2$/m, 'Goes: 9'), /^Item \d+ under "Where does it go\?" did not read/],
    ['toys', read('toys').replace(/^Id: draft$/m, 'Id: Draft'), /^"What would we change before it goes out\?" did not read/],
    ['checks', read('checks').replace(/^Answer: \d$/m, 'Answer: 9'), /^Question 1 on step 1 did not read: its Answer line/],
    ['diagrams', read('diagrams').replace(/^### Plan\n[^\n]*\n/m, ''), /takes 6 parts under ### headings, and this has 5/],
    ['practice', read('practice').replace(/^Step: 1$/m, 'Stpe: 1'), /^"Spar with a draft before it goes out" did not read/],
    ['sessions/move3', read('sessions/move3').replace('Picture: loop', 'Picture: Loop'), /^The line "Picture: Loop" names no picture/],
    // A Before line above its Notes line would show on the slide (v0.131).
    ['sessions/move3', read('sessions/move3').replace(/^(Notes: Pairs with the survey task\..*)\n(Before: .*)$/m, '$2\n$1'), /^The slide "[^"]+" has a Before line above its Notes line, so leaders see it on the slide/],
    // The examples (v0.124): a step that does not read, as every case's did from v0.69 to v0.123, and a missing date.
    ['examples', read('examples').replace(/^Step: \d$/m, 'Step: 9'), /^"[^"]+" shows under no step: its Step line needs a number from 1 to 5\.$/],
    ['examples', read('examples').replace(/^Checked: .*\n/m, ''), /^"[^"]+" does not say when we checked it, in its Checked line\.$/],
    // The schedule, as Harman might slip on a phone once the dates are set (v0.118). Each break sets one cell of a row,
    // so it holds whatever the schedule says now: cells are 1 Session, 2 Date, 3 Time, 4 Place, 5 Steps.
    ...(() => {
      const s = read('schedule');
      const set = (name, i, v) => s.replace(new RegExp(`^\\| ${name} \\|.*$`, 'm'), (l) => l.split('|').map((c, j) => (j === i ? ` ${v} ` : c)).join('|'));
      const d2 = cell(DATES.days[1]);
      return [
        ['schedule', set('Day 2', 2, d2.replace(/ 20(\d\d)$/, ' $1')), /^Day 2, under "Three day group", has the date "[^"]+", which did not read/],
        ['schedule', set('Day 2', 2, `31 Feb ${d2.slice(-4)}`), /^Day 2, under "Three day group", has the date "31 Feb \d{4}", which did not read/],
        ['schedule', set('Day 2', 2, cell(dayAfter(DATES.days[0], -1))), /^Day 2, under "Three day group", falls on .*, before Day 1 above it/],
        ['schedule', set('Day 1', 5, '1, 6'), /^Day 1, under "Three day group", names step 6/],
        ['schedule', set('Day 1', 3, '8.30 to 4.30'), /^Day 1, under "Three day group", has the time "8\.30 to 4\.30", which a calendar cannot read/],
        ['schedule', s.replace(/^Code: days\n/m, ''), /^"Three day group" has no Code line/],
        ['schedule', set('Day 3', 1, 'Day 2'), /^Two sessions under "Three day group" are called Day 2/],
      ];
    })(),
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
  // In the order of the steps, the ones with no step last (v0.113).
  const steps = list.map((x) => x.move || 9);
  if (steps.some((s, i) => i && s < steps[i - 1])) bad.push(`the pictures show out of step order: ${list.map((x) => `${x.id} (${x.move || 'no step'})`).join(', ')}`);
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
    // Beyond the phone: the host and the relay see a phone's internet address, and the page says so, with its source
    // (v0.135, audit 133, F120). The relay is the public one, never ours (F121).
    const lede = src.split(/^## What does this app keep on our phone\?/m)[1]?.split(/^### /m)[0] || '';
    if (!/internet address/.test(lede) || !/GitHub/.test(lede) || !/relay/.test(lede) || !/\(https:\/\/docs\.github\.com\/[^)]+\), checked by web search on \d/.test(lede)) bad.push('What does this app keep? does not say, with its source and date, that GitHub and the relay see a phone\'s internet address');
    for (const k of keeps.keys) if (/its own relay|our relay/i.test(k.leaves)) bad.push(`201:${k.key}: says "${k.leaves}"; the relay is a public one, not ours`);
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
  // The suite is in files (v0.77, audit 73, F74): this file, and those in tools/check/.
  const files = [join(HERE, 'check.mjs'), ...walk(join(HERE, 'check'), '.mjs')];
  const own = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').map((l, i) => [`${relative(HERE, f)}:${i + 1}`, l.trim()]));
  // A page loads one way, in arrive() in env.mjs, which waits a short quiet; no line waits Playwright's 500 ms one (v0.127).
  const ARRIVE = ['else await pg', "goto(url, { waitUntil: 'load' });"].join('.');
  const strays = own.filter(([n, l]) => !l.startsWith('//') && ((/\.goto\(/.test(l) && !(n.startsWith('check/env.mjs:') && l === ARRIVE) && !/waitUntil: 'domcontentloaded'/.test(l)) || /waitUntil: 'n[e]tworkidle'/.test(l)));
  const moves = own.filter(([, l]) => /\bopenScreen\(\w+, /.test(l) && !/function openScreen/.test(l)).length;
  if (strays.length) fail('suite    every move between screens waits for the new screen to draw', strays.map(([n, l]) => `${n} moves with goto, or waits for network idle; use openScreen, which waits for the app to draw, or arrive() for a reload: ${l.slice(0, 80)}`));
  else pass(`suite    every move between screens waits for the new screen to draw: ${moves} moves`);
  // Every flow in tools/check/flows/ is run, once, by check.mjs, so a flow written is never a flow skipped.
  const entry = readFileSync(join(HERE, 'check.mjs'), 'utf8');
  const runs = [...entry.matchAll(/^  await (\w+)\(\);$/gm)].map((m) => m[1]);
  const gaps = [];
  let flows = 0;
  for (const f of walk(join(HERE, 'check/flows'), '.mjs')) {
    for (const m of readFileSync(f, 'utf8').matchAll(/^export async function (\w+)\(/gm)) {
      flows++;
      const n = runs.filter((r) => r === m[1]).length;
      if (n !== 1) gaps.push(`${relative(HERE, f)}: ${m[1]} runs ${n} times in check.mjs; it should run once`);
    }
  }
  if (gaps.length) fail('suite    every flow in tools/check/flows runs once', gaps);
  else pass(`suite    every flow in tools/check/flows runs once: ${flows} flows`);
  // Each area is timed, so the time table above the last line misses none (v0.127, audit 123).
  const loads = [...entry.matchAll(/^const \{[^}]*\} = (.*)\.\/check\/(pages|flows\/\w+)\.mjs'\)+;$/gm)];
  const untimed = loads.filter((m) => !m[1].startsWith('timed(await import(')).map((m) => `check.mjs loads ${m[2]}.mjs without timed(...), so its flows are missing from the time table`);
  const areas = walk(join(HERE, 'check/flows'), '.mjs').length + 1;
  if (loads.length !== areas) untimed.push(`check.mjs loads ${loads.length} areas; tools/check holds ${areas} (pages.mjs and each file in flows/)`);
  if (untimed.length) fail('suite    every area is timed', untimed);
  else pass(`suite    every area is timed, and the times print slowest first: ${loads.length} areas`);
  // The suite reads session dates from content/schedule.md, so Harman can move a session and every check still runs
  // (v0.115, audit 113, F102). A date written into the suite is test data only, and says so at the end of its line.
  const DATE = /\b20\d\d-\d\d-\d\d\b|\b\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) 20\d\d\b/;
  const fixed = own.filter(([, l]) => DATE.test(l) && !l.startsWith('//') && !l.endsWith('// not a session date'));
  if (fixed.length) fail('suite    session dates come from the schedule', fixed.map(([n, l]) => `${n} writes a date by hand; take it from DATES in lib.mjs, or end the line with "// not a session date": ${l.slice(0, 80)}`));
  else pass('suite    session dates come from the schedule, so a moved session moves every check with it');
}

// ---------- the decisions log says what holds now (v0.82, audit 78, F76) ----------

{
  // Each decision has a Now line: it holds, it was replaced by a later decision, or it was a plan for its round.
  // What holds now, at the top, names every decision that holds, and only those, so the list cannot drift from the log.
  const log = readFileSync(join(APP, 'docs/decisions.md'), 'utf8');
  const bad = [];
  const top = log.split(/^## 1\. /m)[0].split(/^## What holds now$/m)[1] || '';
  if (!top.trim()) bad.push('no What holds now section before decision 1');
  const cited = new Set([...top.matchAll(/\((\d+(?:, \d+)*)\)/g)].flatMap((m) => m[1].split(', ').map(Number)));
  const heads = [...log.matchAll(/^## (\d+)\. .*\n\n(.*)$/gm)];
  heads.forEach((m, i) => {
    const n = Number(m[1]);
    if (n !== i + 1) bad.push(`decision ${n} comes where ${i + 1} should`);
    const line = m[2];
    const holds = /^Now: Holds\b/.test(line);
    if (!holds && !/^Now: (Replaced by decision \d+\.|A plan for its round\b)/.test(line)) bad.push(`decision ${n} has no Now line that says it holds, was replaced, or was a plan: "${line.slice(0, 60)}"`);
    for (const r of line.matchAll(/replaced by decision (\d+)/gi)) if (Number(r[1]) <= n || Number(r[1]) > heads.length) bad.push(`decision ${n} says it was replaced by decision ${r[1]}, which is not a later decision`);
    if (holds && !cited.has(n)) bad.push(`decision ${n} holds, and What holds now does not name it`);
    if (!holds && cited.has(n)) bad.push(`What holds now names decision ${n}, whose Now line says it does not hold`);
  });
  for (const c of cited) if (!heads.some((m) => Number(m[1]) === c)) bad.push(`What holds now names decision ${c}, which is not in the log`);
  if (bad.length) fail('decisions every decision holds, was replaced, or was a plan, and What holds now agrees', bad);
  else pass(`decisions every decision holds, was replaced, or was a plan, and What holds now agrees: ${heads.length} decisions, ${heads.filter((m) => /^Now: Holds\b/.test(m[2])).length} hold`);
}

// ---------- a page that says how many there are says the right number (v0.153, audit 148's round) ----------
// The toy problems and the pictures open with a count in words, kept by hand. Adding the fourteenth toy problem in
// v0.152 meant changing Thirteen to Fourteen, and nothing would have caught a miss.

{
  const bad = [];
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
    'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  for (const [file, what] of [['toys.md', 'small problems'], ['diagrams.md', 'pictures']]) {
    const src = readFileSync(join(APP, 'content', file), 'utf8').replace(/\r/g, '');
    const [intro, ...parts] = src.split(/^## /m);
    const has = parts.filter((p) => /^Id: /m.test(p)).length;
    const said = intro.match(new RegExp(`^(\\w+) ${what}\\b`, 'm'))?.[1];
    if (!said) bad.push(`${file} no longer opens with how many ${what} it holds; if it moved, point this check at it`);
    else if (WORDS.indexOf(said.toLowerCase()) !== has) bad.push(`${file} says "${said} ${what}", but holds ${has}; please change the word to ${WORDS[has] || has}`);
  }
  if (bad.length) fail('counts   a page that says how many there are says the right number', bad);
  else pass('counts   a page that says how many there are says the right number');
}

// ---------- every export in assets/ is used by another file (v0.82, audit 78, F78) ----------

{
  // An export says other code relies on it. One that nothing else names makes a reader hunt for a caller that is not
  // there: drop the export, or the code too if its own file does not use it. Uses count from assets/ and tools/,
  // since the checks test some parts on their own, and by name, since some modules load only when first opened.
  const files = [...walk(join(APP, 'assets'), '.js'), ...walk(HERE, '.mjs').filter((f) => !f.includes(`${sep}node_modules${sep}`))];
  const src = new Map(files.map((f) => [f, readFileSync(f, 'utf8')]));
  const lone = [];
  for (const f of files.filter((x) => x.startsWith(join(APP, 'assets')))) {
    const names = [...src.get(f).matchAll(/^export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+(\w+)/gm)].map((m) => m[1]);
    for (const m of src.get(f).matchAll(/^export\s*\{([^}]+)\}/gm)) names.push(...m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()));
    for (const n of names) {
      const word = new RegExp(`\\b${n}\\b`);
      if (!files.some((g) => g !== f && word.test(src.get(g)))) lone.push(`${relative(APP, f)} exports ${n}, and no other file uses it`);
    }
  }
  if (lone.length) fail('code     every export is used by another file', lone);
  else pass('code     every export is used by another file');
}

// ---------- QR codes: every length the console could need decodes with a separate reader ----------

export const jsQR = require('jsqr');
export const { qrSvg } = await import(pathToFileURL(join(APP, 'assets/qr.js')).href);
// Draw the SVG's squares into pixels, as a camera would see them, and read them back.
export function decodeQr(svg) {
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

export const ICAL = (await import('ical.js')).default;
export const { buildIcs, parseTimes, REMINDERS } = await import(pathToFileURL(join(APP, 'assets/ics.js')).href);
// Every event in a calendar file, as a calendar app would read it.
export function readIcs(body) {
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
export function icsLineProblems(body) {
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
    { name: 'Day 1', date: '2027-02-23', time: '8.30am to 4.30pm', place: 'To be confirmed', moves: [{ n: 1, name: '' }, { n: 2, name: '' }], before: long },   // not a session date
    { name: 'Showcase, day 90', date: '2027-07-06', time: 'all afternoon', place: 'Hall; level 2, block B', moves: [], before: '' },   // not a session date
    { name: 'Late', date: '2027-03-01', time: '7am to 9am', place: '', moves: [], before: '' },   // not a session date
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
    if (d1.start !== '2027-02-23T00:30:00Z' || d1.end !== '2027-02-23T08:30:00Z') bad.push(`Day 1 runs ${d1.start} to ${d1.end}, want 8.30am to 4.30pm Singapore time`);   // not a session date
    if (late.start !== '2027-02-28T23:00:00Z') bad.push(`a 7am start reads as ${late.start}, want the evening before in UTC`);   // not a session date
    if (!show.allDay || show.start !== '2027-07-06' || show.end !== '2027-07-07') bad.push('a session with no readable time is not an all day event on its date');   // not a session date
    if (!d1.description.includes(`Before it: ${long}`)) bad.push('the Before task does not read back whole');
    if (!/Works on steps 1 and 2(, Root and Experiment)?\./.test(d1.description)) bad.push(`the steps are not in the description: ${d1.description}`);
    if (!d1.description.includes('still to be confirmed')) bad.push('a provisional date does not say so');
    if (d1.location) bad.push('a place to be confirmed is written as a place');
    if (show.location !== 'Hall; level 2, block B') bad.push(`the place reads back as "${show.location}"`);
    if (show.summary !== 'AI and Leadership 201: Showcase, day 90') bad.push(`the title reads back as "${show.summary}"`);
    if (ev.some((e) => e.trigger !== REMINDERS[reminder].trigger)) bad.push(`${reminder}: the reminder reads back as ${ev.map((e) => e.trigger || 'none').join(', ')}`);
    if (new Set(ev.map((e) => e.uid)).size !== 3) bad.push('two events share an id');
  }
  const a = readIcs(buildIcs(g, { ...opts, now: new Date('2026-12-01T00:00:00Z') }));   // not a session date
  const b = readIcs(buildIcs(g, { ...opts, now: new Date('2027-01-05T09:00:00Z') }));   // not a session date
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

// Every reader of Key: value lines in assets/ passes the key through key() in md.js, so Step reads as the step
// (v0.124, audit 123, F110). The examples had a reader of their own, which missed the rename in v0.69: every case
// lost its step for 54 versions, and no check saw it.
{
  const bad = [];
  for (const f of readdirSync(join(APP, 'assets')).filter((x) => x.endsWith('.js'))) {
    const src = readFileSync(join(APP, 'assets', f), 'utf8');
    if (src.includes('[A-Z][A-Za-z ]{0,30}):') && !/\bkey\(/.test(src)) bad.push(`assets/${f} reads Key: value lines without key() from md.js, so a Step line would not read as the step; use fields() or key()`);
  }
  if (bad.length) fail('content  every reader of Key: value lines reads Step as the step', bad); else pass('content  every reader of Key: value lines reads Step as the step');
}

// Every module app.js imports, and every one they import, is named in index.html, so a slow connection asks for
// them together (v0.122, audit 118, F109). A screen's own module, loaded with import(), is left out on purpose.
{
  const bad = [];
  const needs = new Set();
  const walk = (f) => {
    for (const m of readFileSync(join(APP, 'assets', f), 'utf8').matchAll(/^\s*import\s+(?:[^'"]*?\s+from\s+)?['"]\.\/([^'"]+)['"]/gm)) {
      if (!needs.has(m[1])) { needs.add(m[1]); walk(m[1]); }
    }
  };
  walk('app.js');
  const page = readFileSync(join(APP, 'index.html'), 'utf8');
  const named = [...page.matchAll(/<link rel="modulepreload" href="assets\/([^"]+)">/g)].map((m) => m[1]);
  for (const f of needs) if (!named.includes(f)) bad.push(`app.js needs ${f}, and index.html does not ask for it with <link rel="modulepreload" href="assets/${f}">`);
  for (const f of named) if (!needs.has(f)) bad.push(`index.html asks early for assets/${f}, which app.js does not import${existsSync(join(APP, 'assets', f)) ? '' : ', and it is missing'}`);
  if (new Set(named).size !== named.length) bad.push('index.html names a module twice');
  if (needs.size < 10) bad.push(`only ${needs.size} modules found under app.js; the reading of import lines has broken`);
  if (bad.length) fail('index.html asks for every module Today needs, at once', bad); else pass('index.html asks for every module Today needs, at once');
}

// ---------- version ----------

export const versionsMd = readFileSync(join(APP, 'VERSIONS.md'), 'utf8');
export const topVersion = (versionsMd.match(/^##\s+v(\d+\.\d+(?:\.\d+)?)/m) || [])[1];
if (!topVersion) fail('version  VERSIONS.md', ['no "## vN.N" heading found']);
