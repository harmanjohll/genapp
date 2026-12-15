// What every file of the suite shares: where things are, pass and fail, the writing rules, and walk.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

export const require = createRequire(import.meta.url);
export const HERE = resolve(dirname(fileURLToPath(import.meta.url)), '..');   // tools/
export const APP = resolve(HERE, '..');          // 201/
export const REPO = resolve(APP, '..');          // genapp/
export const SKIP_DIRS = new Set(['node_modules', 'out', '.git']);
export const EXEMPT_MD = new Set(['HANDOFF.md']);
// The record counts five practice tasks, five checks, every toy problem, three plans and two showcase cards (v0.40).
export const RECORD_OF = 5 + 5 + (readFileSync(join(APP, 'content/toys.md'), 'utf8').match(/^Kind: /gm) || []).length + 3 + 2;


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

// Step means one of the five, and nothing else (v0.72): the 101's five actions put a tool live, a picture builds
// part by part, a plan has actions, and Today shows what to do next.
export const OTHER_STEP = /\bstep by step\b|\ba step at a time\b|\bnext steps?\b|\bone step further\b|\bsteps (?:to ship|to get there|from the 101|from one file|from a live link|from step|under)\b|\b(?:[Ff]irst|[Ss]econd|[Tt]hird) step\b|\bstep through\b|\b[Ss]mall steps\b|\bYour steps\b|\b(?:[Ff]ive|[Ff]our|[Ss]ix) steps and\b|\bplans (?:the|its) steps\b|\bthe goal, the steps\b|\bthe steps and the finish line\b|\bfour steps you\b/;
export function otherSteps(text) {
  return text.split('\n').filter((line) => OTHER_STEP.test(line.replace(/#\/\S*/g, ''))).map((line) => `a step that is not one of the five: "${clip(line)}"`);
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
