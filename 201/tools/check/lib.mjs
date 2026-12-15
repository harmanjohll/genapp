// What every file of the suite shares: where things are, pass and fail, the writing rules, and walk.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

export const require = createRequire(import.meta.url);
export const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '..');   // tools/
export const APP = resolve(HERE, '..');          // 201/
export const REPO = resolve(APP, '..');          // genapp/
export const SKIP_DIRS = new Set(['node_modules', 'out', '.git']);
export const EXEMPT_MD = new Set(['HANDOFF.md']);
// The record counts five practice tasks, five checks, every toy problem, three plans and two showcase cards (v0.40).
// How many screens the crawl, and the follow flow's dates, open at once (v0.80 and v0.116). More than four gained little here.
export const AT_ONCE = 4;
export const RECORD_OF = 5 + 5 + (readFileSync(join(APP, 'content/toys.md'), 'utf8').match(/^Kind: /gm) || []).length + 3 + 2;


// ---------- the session dates (v0.115, audit 113, F102) ----------
// Every date a flow opens the app on, or saves as work done, comes from content/schedule.md, read by the app's own
// parser. So when Harman sets the real dates, the checks move with them. DATES.days[0] is Day 1 and DATES.chats[0] is
// Chat 1, as ISO dates. dayAfter counts on from a date, or back with a negative number. shown writes a date as the app
// does (Tue 23 Feb 2027), and cell as the schedule's table does (23 Feb 2027).
const { parseSchedule, formatDate } = await import(pathToFileURL(join(APP, 'assets/schedule.js')).href);
export const SCHEDULE = parseSchedule(readFileSync(join(APP, 'content/schedule.md'), 'utf8'), readFileSync(join(APP, 'content/moves.md'), 'utf8'));
export const DATES = Object.fromEntries(Object.entries(SCHEDULE.groups).map(([code, g]) => [code, g.sessions.filter((s) => s.date).map((s) => s.date)]));
export const dayAfter = (iso, n = 1) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
export const shown = (iso) => formatDate(iso);
export const cell = (iso) => formatDate(iso).replace(/^\w+ /, '');
// The date of a group's session found by its name, such as dateOf('chats', /day 30/); a quiet day before any session,
// for work saved as done earlier; and a day well after the last, when the course is over.
export const dateOf = (code, re) => (SCHEDULE.groups[code].sessions.find((s) => s.date && re.test(s.name)) || {}).date;
export const EARLIER = dayAfter([...Object.values(DATES).flat()].sort()[0], -20);
export const LATER = dayAfter([...Object.values(DATES).flat()].sort().pop(), 60);

export const results = [];
export const pass = (name) => results.push({ ok: true, name });
export const fail = (name, detail) => results.push({ ok: false, name, detail });

// ---------- writing rules ----------

export const DASHES = /[-‐‑‒–—―−]/;
export const BANNED = [
  /\bdelv(e|es|ed|ing)\b/i, /\btapestr(y|ies)\b/i, /\bjourney(s|ed|ing)?\b/i, /\bunlock(s|ed|ing)?\b/i,
  /\bembark(s|ed|ing)?\b/i, /\bfork(s|ed|ing)?\b/i, /\bflap(s|ped|ping)?\b/i, /\bhonestly\b/i,
  /\bactually\b/i, /\bdiv(e|es|ed|ing)\b/i, /\bdove\b/i, /\blaunch(es|ed|ing)?\b/i, /\bgenuinely\b/i,
  /\bI hope this helps\b/i,
];
// A Markdown line that quotes the rules themselves ends with this marker.
export const QUOTED = '<!-- rules: quoted -->';

export function writingProblems(text) {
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
export const clip = (s) => (s.trim().length > 90 ? s.trim().slice(0, 87) + '...' : s.trim());

// The five steps were called moves until v0.69. Ids, addresses and file names keep move; words a leader reads never do.
export const MOVE_WORD = /\b[Mm]oves? \d|\b[Mm]ove's\b|\bmove by move\b|\b(?:[Ff]ive|[Tt]he|[Tt]oday's|[Oo]ther|[Ee]ach|[Tt]his|[Ee]very|[Ii]ts|[Ww]hich|[Oo]ur|[Ff]irst|[Tt]hat|[Ww]hole|[Aa]) moves?\b(?! (?:on|in|into|to|from|along|over|up|out)\b)/;
export function moveWords(text) {
  return text.split('\n').filter((line) => MOVE_WORD.test(line.replace(/#\/\S*|\bmoves\.md\b|\bmove\d\b|\bId: moves?\b/g, ''))).map((line) => `a step called a move: "${clip(line)}"`);
}

// Step means one of the five, and nothing else (decision 65): the 101's five actions put a tool live, a picture
// builds part by part, a plan has actions. We list the uses we allow, never the wrong ones (v0.79, audit 78, F77):
// any other step fails until someone reads it, then rewords it or adds its use here, with a reason.
export const STEP_OK = [
  /\b[Ss]teps? \d/, /\b\d of 5 steps\b/,                                   // Step 3, steps 1 and 2, 2 of 5 steps
  /\bStep(?=[:,]| \(a number\)| and Taught in\b)/, /\b[Ss]teps (?:file|are numbers)\b/, /(?:^|\t|\| )Steps(?=\t| \||$)/,   // the files' own keys, a table's heading
  /(?<!101's |slide \d's )\b(?:[Tt]he )?(?:[Ff]ive|[Aa]ll five|REACH|five REACH) steps\b(?! (?:that put|to (?:a live|put|ship))\b)/,
  /\b(?:[Ee]ach|[Ee]very|[Tt]his|[Aa]nother|[Tt]he chat's|[Tt]he last) step(?:'s)?\b/, /\b(?:[Aa]|[Tt]he|[Ii]ts) step's\b/, /\bper step\b/, /\bpart of the step\b/,
  /\bthe steps (?:they|it|we) works? on\b/, /\bthe steps (?:sit )?in the middle\b/, /\b(?:its|five) steps around it\b/,
  /\b[Tt]oday's steps\b/, /\bwhich steps we covered\b/, /(?<!step )\bby step\b(?! by)/, /\bday and step\b/,
  /\b(?:[Tt]ap|rename|open or close) a step\b/, /\ba whole step in one look\b/, /\ba step \(Step\b/, /\ba step is one of the five\b/, /\bthe word step\b/,
  /^The step$/,                                                             // the map's label for a chat's own step
];
const stepAllowed = (line, i) => STEP_OK.some((re) => [...line.matchAll(new RegExp(re.source, 'gm'))].some((m) => m.index <= i && i < m.index + m[0].length));
export function otherSteps(text) {
  const out = [];
  for (const line of text.split('\n')) {
    const l = line.replace(/#\/\S*/g, '');
    for (const m of l.matchAll(/\b[Ss]teps?\b/g)) {
      if (!stepAllowed(l, m.index)) out.push(`a step that is not one of the five, or a use of step not yet allowed in STEP_OK: "${clip(l.slice(Math.max(0, m.index - 60)))}"`);
    }
  }
  return out;
}

// One idea to a sentence (decision 63, audit 68, F61): no sentence a leader reads runs past 30 words.
// A table cell is its own sentence, and a field's name ("Why:") is not counted.
export const SENTENCE_MAX = 30;
export function longSentences(text, max = SENTENCE_MAX) {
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
export function markdownText(src) {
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

export function walk(dir, ext, list = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, ext, list);
    else if (extname(name) === ext) list.push(p);
  }
  return list;
}
