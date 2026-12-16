// Reads content/schedule.md and content/moves.md, and works out what a leader sees today.
// Dates are compared as Singapore calendar days.

import { sections, fields, table, render as renderMd } from './md.js';

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// "9 Mar 2027" or "9 March 2027" to "2027-03-09". Anything else gives null, and so does a day the month does not
// have, such as 31 Feb, which showed as 3 Mar until v0.118. The review list names a date that gives null (lint.js).
export function parseDate(text) {
  const m = String(text).trim().match(/^(\d{1,2})\s+([A-Za-z]{3})[A-Za-z]*\s+(\d{4})$/);
  if (!m) return null;
  const month = MONTHS[m[2].toLowerCase()];
  const day = Number(m[1]);
  if (!month || day < 1 || day > 31) return null;
  const iso = `${m[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null;
}

// Today in Singapore, or a preview date from ?on=2027-03-09.
export function todayISO(override) {
  if (override && /^\d{4}-\d{2}-\d{2}$/.test(override)) return override;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Singapore', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };

export function formatDate(iso) {
  if (!iso) return 'Date to be set';
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(utc(iso))).replace(',', '');
}

export function daysBetween(fromISO, toISO) {
  return Math.round((utc(toISO) - utc(fromISO)) / 86400000);
}

export function inDays(n) {
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n > 1 && n < 60) return `in ${n} days`;
  if (n >= 60) return `in about ${Math.round(n / 7)} weeks`;
  return '';
}

// One fetch for each file, shared for half a minute, so a screen that needs a file five times asks for it once
// (v0.75, audit 73, F72). A file that fails is asked for afresh next time, and an edit on GitHub still shows within the minute.
const FRESH_MS = 30000;
const recent = new Map();
export function text(path) {
  const hit = recent.get(path);
  if (hit && Date.now() - hit.at < FRESH_MS) return hit.got;
  const got = fetch(path, { cache: 'no-cache' }).then((res) => {
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.text();
  });
  recent.set(path, { at: Date.now(), got });
  got.catch(() => { if (recent.get(path)?.got === got) recent.delete(path); });
  return got;
}

let cached = null;

export async function loadSchedule() {
  if (cached) return cached;
  const [schedSrc, movesSrc] = await Promise.all([text('content/schedule.md'), text('content/moves.md')]);
  cached = parseSchedule(schedSrc, movesSrc);
  return cached;
}

// The schedule from its file, with no fetch, so the checks read the dates exactly as the app does (v0.115, audit 113, F102).
export function parseSchedule(schedSrc, movesSrc) {
  const moves = parseMoves(movesSrc);

  const doc = sections(schedSrc);
  const provisional = /provisional/i.test(fields(doc.intro).status || '');
  const groups = {};
  const order = [];
  for (const sec of doc.list) {
    const f = fields(sec.body);
    const code = (f.code || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!code) continue;
    const sessions = table(sec.body).map((r) => ({
      name: r.session || 'Session',
      date: parseDate(r.date),
      time: r.time || '',
      place: r.place || '',
      moves: String(r.moves || '').split(/[,\s]+/).map(Number).filter((n) => moves[n]).map((n) => moves[n]),
      before: r.before || '',
    }));
    sessions.sort((a, b) => (a.date || '9999') < (b.date || '9999') ? -1 : 1);
    groups[code] = { code, name: sec.title, format: f.format || '', sessions };
    order.push(code);
  }
  return { provisional, moves, groups, order };
}

// Where a leader stands on a given day:
//   today:  a session is on that day
//   before: the next session is still to come
//   after:  every dated session is past
export function standing(sessions, todayIso) {
  const dated = sessions.filter((s) => s.date);
  const i = dated.findIndex((s) => s.date >= todayIso);
  if (i === -1) return { state: 'after', current: null, next: null, last: dated[dated.length - 1] || null };
  const current = dated[i];
  return { state: current.date === todayIso ? 'today' : 'before', current, next: dated[i + 1] || null };
}

// content/moves.md: one "## Move N" section each, with Name, Question, Covers and By day lines.
export function parseMoves(src) {
  const moves = {};
  for (const sec of sections(src).list) {
    const n = Number((sec.title.match(/\d+/) || [])[0]);
    if (!n) continue;
    const f = {};
    for (const line of sec.body.split('\n')) {
      const m = line.match(/^(Name|Question|Covers|By day):[ \t]*(.*)$/i);
      if (m) f[m[1].toLowerCase()] = m[2].trim();
    }
    moves[n] = { n, name: f.name || '', question: f.question || '', covers: f.covers || '', byDay: f['by day'] || '' };
  }
  return moves;
}

// The five steps of REACH: a step's number and its word, such as Step 1, Root (v0.69).
export const moveLabel = (m) => (m.name ? `Step ${m.n}, ${m.name}` : `Step ${m.n}`);

// A showcase session named "day 30", "day 60" or "day 90" gives that stage a date: { '30': '2027-04-08', ... }.
export function showcaseDates(sessions) {
  const out = {};
  for (const s of sessions || []) {
    const day = (s.name.match(/\bday (30|60|90)\b/i) || [])[1];
    if (day && s.date && !out[day]) out[day] = s.date;
  }
  return out;
}

// The showcase stage a session is for: "30", "60" or "90", or '' when it is not a showcase.
export function showcaseStage(session) {
  if (!session || !/showcase/i.test(session.name)) return '';
  return (session.name.match(/\bday (30|60|90)\b/i) || [])[1] || '';
}

// ---------- decks ----------
// The list of decks, which decks a session runs, and how much a leader reads on one. They live here, beside the
// sessions, so Today can name a session's slides without the slides module (v0.157, audit 153's round): on slow
// wifi, Today between sessions waited on that module, then the list, then the decks.

export async function loadDecks() {
  const src = await text('content/sessions/index.md');
  const page = renderMd(src, 'sessions');
  const decks = [...src.matchAll(/^\s*[-*]\s+\[([^\]]+)\]\(([a-z0-9_]+)\.md\)(?:\s*[:,]\s*(.*))?$/gm)]
    .map(([, title, code, meta]) => ({ title, code, meta: meta || '' }));
  return { page, decks };
}

// The decks for a session: one per move it works on, if that deck is written, after any deck that is not
// a move's and whose label is a word in the session's name (the opening deck, for "Chat 1: opening").
// A session that works on a move ends with build time (v0.31): a full day's afternoon, or a coffee chat's last half hour.
const escRe = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const BUILD = 'build';
export async function decksFor(session) {
  if (!session) return [];
  const { decks } = await loadDecks().catch(() => ({ decks: [] }));
  const named = decks.filter((d) => !/^move\d+$/.test(d.code) && d.code !== BUILD && d.meta && new RegExp(`\\b${escRe(d.meta.trim())}\\b`, 'i').test(session.name));
  const byMove = session.moves.map((m) => decks.find((d) => d.code === `move${m.n}`));
  const build = byMove.some(Boolean) ? decks.filter((d) => d.code === BUILD) : [];
  return [...named, ...byMove, ...build].filter(Boolean);
}

// What a leader reads on a deck's slides, in words: everything above each slide's Notes, less the lines that set a
// timer, draw a picture or name an answer. Today gives a session just held a reading time from it (v0.155).
export function slideWords(src) {
  return String(src || '').replace(/\r/g, '').split(/^---[ \t]*$/m).slice(1)
    .map((c) => c.split(/^Notes:/m)[0].split('\n').filter((l) => !/^(Time|Picture|Answer):/.test(l)).join(' '))
    .join(' ').replace(/\]\([^)]*\)/g, ']').split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w)).length;
}
