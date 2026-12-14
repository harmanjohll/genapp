// Scored tries, kept on this phone only: the knowledge checks under 201:checks (v0.39) and the toy problems under
// 201:toys (v0.41). Each holds { <key>: [{ at, score, of, picks, v }] }, oldest first, at most 50 for each key, where
// v marks the version of the questions, so a try on questions since edited still counts, though it is no longer marked.

import { store } from './store.js';
import { formatDate } from './schedule.js';

const MOST_TRIES = 50;   // kept for each key; the oldest go first
const MOST_KEYS = 20;

export function makeTries(name, keyOk) {
  const all = () => {
    const t = store.get(name, {});
    return t && typeof t === 'object' && !Array.isArray(t) ? t : {};
  };
  const of = (k) => (Array.isArray(all()[k]) ? all()[k].filter((x) => x && Number.isFinite(x.score) && x.of > 0) : []);

  // Tries as saved, checked field by field, for a restore from a backup file.
  const clean = (raw) => {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const k of Object.keys(raw).filter(keyOk).slice(0, MOST_KEYS)) {
      const list = Array.isArray(raw[k]) ? raw[k] : [];
      const ok = list.filter((t) => t && typeof t === 'object' && !Number.isNaN(Date.parse(t.at)) && String(t.at).length <= 40
        && Number.isInteger(t.of) && t.of >= 1 && t.of <= 20 && Number.isInteger(t.score) && t.score >= 0 && t.score <= t.of)
        .map((t) => ({ at: String(t.at), score: t.score, of: t.of, picks: (Array.isArray(t.picks) ? t.picks : []).slice(0, 20).map((x) => (Number.isInteger(x) && x >= -1 && x < 6 ? x : -1)), v: String(t.v || '').slice(0, 20) }));
      if (ok.length) out[k] = ok.slice(-MOST_TRIES);
    }
    return out;
  };

  // Adds the tries in another set that this phone lacks, by when they were taken. Returns how many it added.
  const merge = (theirs) => {
    const mine = all();
    let added = 0;
    for (const [k, list] of Object.entries(clean(theirs))) {
      const have = Array.isArray(mine[k]) ? mine[k] : [];
      const at = new Set(have.map((t) => t && t.at));
      const fresh = list.filter((t) => !at.has(t.at));
      added += fresh.length;
      if (fresh.length) mine[k] = have.concat(fresh).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-MOST_TRIES);
    }
    if (added) store.set(name, mine);
    return added;
  };

  const save = (k, entry) => store.set(name, { ...all(), [k]: of(k).concat(entry).slice(-MOST_TRIES) });

  return { all, of, clean, merge, save };
}

// The toy problems' tries, here rather than in toys.js, so the backup and the record can read them without loading
// the toy screens on every start (v0.41).
export const toyKept = makeTries('toys', (k) => /^[a-z][a-z0-9]{0,19}$/.test(k));

// The best try: the highest score, and of equal scores the earliest, since that is when it was first reached.
export function best(list) {
  return list.reduce((b, t) => (!b || t.score / t.of > b.score / b.of ? t : b), null);
}

export const passMark = (share, of) => Math.ceil(share * of - 1e-9);

// Dates and times as the phone's own clock shows them, so a try at 7am in Singapore is not filed under yesterday.
const pad = (x) => String(x).padStart(2, '0');
export const day = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : formatDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
};
export const time = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getHours() % 12 || 12}.${pad(d.getMinutes())}${d.getHours() < 12 ? 'am' : 'pm'}`;
};
export const scoreText = (t, share) => `${t.score} of ${t.of}, ${t.score >= passMark(share, t.of) ? 'passed' : 'not yet a pass'}`;
