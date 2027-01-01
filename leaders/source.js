/* Where the app's requests go. The pages never change with the place; only this does.
     onDevice   the trial: the desk runs in this page, over made up people kept on this device
     shared     a place with a sign in, such as Spaceship: the desk runs on the server, which knows who is asking */
import { makeDesk } from './server/desk.js';
import { light, change } from './server/memory.js';

const box = (mode, f) => new Promise((yes, no) => {
  const o = indexedDB.open('sldev', 1); o.onupgradeneeded = () => o.result.createObjectStore('kept'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const d = o.result, x = d.transaction('kept', mode), r = f(x.objectStore('kept')); x.oncomplete = () => { d.close(); yes(r?.result); }; x.onerror = x.onabort = () => { d.close(); no(x.error); }; };
});
const small = { get: k => { try { return localStorage.getItem(`sldev.${k}`) ?? ''; } catch { return ''; } }, set: (k, v) => { try { if (v) localStorage.setItem(`sldev.${k}`, v); else localStorage.removeItem(`sldev.${k}`); } catch { /* a private window */ } } };

/** A trial that began with an earlier version: nothing that was written is lost, and it gains whatever has been built since. */
export function grow(had, fresh) {
  const t = { ...fresh, ...had }, was = rows => rows.map(r => ('module' in r ? r : { module: 'vpa', ...r })); if (had?.sessions && !had.rooms) t.sessions = [...had.sessions, ...fresh.sessions.filter(s => s.decks && !had.sessions.some(r => r.id === s.id))]; if (!had?.people || had.people.every(p => 'role' in p)) return t; // before modules, everyone here was a VPA
  for (const k of ['sessions', 'surveys', 'posts', 'notices', 'rounds']) t[k] = was(t[k] ?? []); t.invites = (t.invites ?? []).map(i => ({ role: 'vpa', ...i })); for (const k of ['people', 'sessions', 'surveys', 'posts']) { const ids = new Set(had[k]?.map(r => r.id)); t[k] = [...t[k], ...fresh[k].filter(r => !ids.has(r.id))]; }
  t.people = t.people.map(({ programme, ...p }) => { const now = fresh.people.find(x => x.id === p.id); return { role: 'vpa', runs: now?.runs ?? [], ...p, ...(now ? { admin: now.admin } : {}) }; }); return t;
}
export function onDevice({ sample, clusters, modules }) {
  let at, as = small.get('as'); // if this browser keeps nothing, the trial still works until the page is closed
  const load = async () => { if (!at) { const had = await box('readonly', s => s.get('all')).catch(() => null); at ??= { version: had?.version ?? 0, tables: grow(had?.tables, sample(Date.now())) }; } return at; };
  const others = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('sldev') : null; // the same trial in another window of this browser, such as the big screen of a room
  if (others) others.onmessage = async () => { const now = await box('readonly', s => s.get('all')).catch(() => null); if (now) at = now; };
  const store = { version: async () => (await load()).version, load: async ({ piece, only } = {}) => { const { version, tables } = await load(); return structuredClone({ version, tables: light(tables, piece, only) }); }, save: async ({ version, ops, apart }) => { const was = await load(); if (version !== was.version && !apart) return false; at = { version: was.version + 1, tables: change(was.tables, structuredClone(ops)) }; await box('readwrite', s => s.put(at, 'all')).then(() => others?.postMessage('saved')).catch(() => {}); return true; } };
  const desk = makeDesk({ store, clusters, modules, trial: true });
  return {
    trial: true, as: () => as, be: v => { as = v; small.set('as', v); },
    async ask(req) { if (!as) return null; const { status, body } = await desk(as, req); if (status !== 200) throw Object.assign(new Error(body.why), { status }); return body; },
    async reset() { at = { version: 0, tables: sample(Date.now()) }; as = ''; small.set('as', ''); await box('readwrite', s => s.clear()).catch(() => {}); },
  };
}

export function shared(address) {
  return {
    async ask(req, turn = 0) {
      const r = await fetch(address, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(req), signal: AbortSignal.timeout(/^room\./.test(req.do) ? 8000 : 90000) }).catch(() => { throw new Error('The app could not reach its server. Check your connection, then try again.'); });
      const body = await r.json().catch(() => ({})); if (r.status === 409 && turn < 4) { await new Promise(y => setTimeout(y, 150 + Math.random() * 500 * (turn + 1))); return this.ask(req, turn + 1); } // many people at the same moment: wait a little, and ask again
      if (!r.ok || !('me' in body || 'room' in body || body.same)) throw Object.assign(new Error(body.why ?? 'The app could not reach its data. Please try again.'), { status: r.status }); return body;
    },
  };
}
