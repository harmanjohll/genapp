// Saved state for this app: one module, so a move to a server changes this file only.
// Today everything lives in this browser's localStorage under the "201:" prefix.
// If the browser blocks storage (some private modes), values live in memory until the tab closes.

const NS = '201:';
const memory = new Map();

let persistent = true;
try {
  localStorage.setItem(NS + 'probe', '1');
  localStorage.removeItem(NS + 'probe');
} catch {
  persistent = false;
}

// The first time a leader saves their own writing, ask the browser to keep this site's data rather than
// clear it when space runs low or the site goes unvisited (audit 14, F16). Safari and Chrome decide
// without asking anyone; Firefox may ask the leader once. Asked once per browser, whatever the answer.
const WRITTEN = new Set(['journal', 'plans', 'showcase', 'checks', 'toys', 'practice']);
function keepOnce() {
  try {
    const s = navigator.storage;
    if (!s || typeof s.persist !== 'function' || localStorage.getItem(NS + 'kept')) return;
    localStorage.setItem(NS + 'kept', JSON.stringify(new Date().toISOString()));
    s.persisted().then((yes) => (yes ? true : s.persist())).catch(() => {});
  } catch { /* storage blocked: nothing to keep */ }
}

export const store = {
  persistent,

  // Whether the browser has agreed to keep this site's data.
  async kept() {
    try { return !!(navigator.storage && navigator.storage.persisted && await navigator.storage.persisted()); } catch { return false; }
  },

  get(key, fallback = null) {
    try {
      const raw = persistent ? localStorage.getItem(NS + key) : memory.get(key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    const raw = JSON.stringify(value);
    if (persistent) {
      try {
        localStorage.setItem(NS + key, raw);
        if (WRITTEN.has(key)) keepOnce();
        return;
      } catch { /* full or blocked: fall through */ }
    }
    memory.set(key, raw);
  },

  remove(key) {
    if (persistent) { try { localStorage.removeItem(NS + key); } catch { /* ignore */ } }
    memory.delete(key);
  },

  // Every key this app keeps in this browser, without the prefix.
  keys() {
    const out = new Set(memory.keys());
    if (persistent) {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(NS)) out.add(k.slice(NS.length));
        }
      } catch { /* blocked: memory only */ }
    }
    return [...out];
  },

  // Start afresh (v0.28): remove every key of this app's, and nothing else. The same address serves
  // the other apps in genapp, so their keys, which carry other prefixes, are left as they are.
  clearAll() {
    for (const k of this.keys()) this.remove(k);
    memory.clear();
  },
};
