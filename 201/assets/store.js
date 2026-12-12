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

export const store = {
  persistent,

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
      try { localStorage.setItem(NS + key, raw); return; } catch { /* full or blocked: fall through */ }
    }
    memory.set(key, raw);
  },

  remove(key) {
    if (persistent) { try { localStorage.removeItem(NS + key); } catch { /* ignore */ } }
    memory.delete(key);
  },
};
