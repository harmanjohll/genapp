/* Small helpers that every screen uses. Text always goes in as text, never as markup, so nothing that a person writes can run. */
export function h(tag, props, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name || 'div'); if (cls.length) e.className = cls.join(' ');
  if (props != null && (typeof props !== 'object' || props instanceof Node || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props ?? {})) { if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className += ` ${v}`; else if (k === 'value' || k === 'checked' || k === 'selected' || k === 'disabled' || k === 'open') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  add(e, kids); return e;
}
const add = (e, kids) => { for (const k of kids.flat(9)) if (k != null && k !== false && k !== '') e.append(k instanceof Node ? k : String(k)); };
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, props, ...kids) { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(props ?? {})) if (v != null) e.setAttribute(k, v); for (const k of kids.flat(9)) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k)); return e; }

const ICONS = {
  today: 'M4 11 12 4l8 7M6 10v9h12v-9M10 19v-5h4v5', learn: 'M4 5.5C7 4.5 10 5 12 6.5 14 5 17 4.5 20 5.5V19c-3-1-6-.5-8 1-2-1.500-5-2-8-1zM12 6.500V20', sessions: 'M4 6h16v14H4zM4 10h16M8 3.500V8M16 3.500V8', together: 'M8.500 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2.500 19c.5-3.500 3-5 6-5s5.500 1.500 6 5M16 11.500a2.500 2.500 0 1 0-1-4.800M17 14.200c2.500.3 4 1.800 4.500 4.800', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c.8-4 3.800-6 7.500-6s6.700 2 7.500 6',
  read: 'M4 5.500C7 4.500 10 5 12 6.500 14 5 17 4.500 20 5.500V19c-3-1-6-.5-8 1-2-1.500-5-2-8-1zM12 6.500V20', listen: 'M5 14v-2a7 7 0 0 1 14 0v2M5 13h3v6H6.500A1.500 1.500 0 0 1 5 17.500zM19 13h-3v6h1.500a1.500 1.500 0 0 0 1.500-1.500z', decide: 'M12 20v-7M12 13 6 7M12 13l6-6M6 11V7h4M18 11V7h-4', make: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', talk: 'M4 5h12v8H9l-4 3v-3H4zM18 9h2v8h-1v3l-4-3h-4v-2', walk: 'M7.500 3.500c2 0 2.700 2 2.700 4.200S9.300 12 7.800 12 5 10.300 5 8s.7-4.500 2.500-4.500zM6 14.300h3.700V16a1.850 1.850 0 0 1-3.700 0zM16.500 7.500c1.800 0 2.500 2.200 2.500 4.500s-1.300 4-2.800 4-2.400-2-2.400-4.300.700-4.200 2.700-4.200zM14.300 18.300H18V20a1.850 1.850 0 0 1-3.700 0z', book: 'M6 4h12v16H6.500A1.500 1.500 0 0 1 5 18.500V5.500M5 18.500A1.500 1.500 0 0 1 6.500 17H18M9 8h5', stack: 'M12 4l8 4-8 4-8-4zM4 12l8 4 8-4M4 16l8 4 8-4',
  note: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', close: 'M6 6l12 12M18 6L6 18', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4 4', lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3', file: 'M7 3h7l4 4v14H7zM14 3v4h4', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', hand: 'M7 12V6.500a1.500 1.500 0 0 1 3 0V11M10 10V5a1.500 1.500 0 0 1 3 0v6M13 11V6.500a1.500 1.500 0 0 1 3 0V13M16 11a1.500 1.500 0 0 1 3 0v3c0 4-2.500 6.500-6.500 6.500C8 20.500 7 18 5 14.500c-.8-1.500 1-2.500 2-1.500l2 2', tick: 'M5 13l5 5L19 7', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2', send: 'M4 12l16-7-6 15-3-6zM11 14l9-9', plus: 'M12 5v14M5 12h14', admin: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};
export const icon = n => s('svg', { viewBox: '0 0 24 24', class: 'icon', 'aria-hidden': 'true', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, s('path', { d: ICONS[n] ?? '' }));
/** The mark of a strand: three bracts, in its colour. */
export const mark = strand => s('svg', { viewBox: '0 0 24 24', class: `mark ${strand}`, 'aria-hidden': 'true' }, [0, 120, 240].map(a => s('path', { transform: `rotate(${a} 12 13)`, d: 'M12 13C7 10 8 4 12 1.500 16 4 17 10 12 13z' })));

export const button = (text, on, cls = '', props = {}) => h('button', { type: 'button', class: cls, onclick: on, ...props }, text);
export const link = (to, text, cls = '', props = {}) => h('a', { href: to, class: cls, ...props }, text);
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** True when the app sits inside another page that will not let it save a file or print. */
export const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();

/* What is typed is kept until it is saved, even if the screen is drawn again or the phone locks */
const KEY = 'sldev.drafts', drafts = (() => { try { return new Map(JSON.parse(sessionStorage.getItem(KEY) ?? '[]')); } catch { return new Map(); } })(); let wait;
const keep = () => { clearTimeout(wait); wait = setTimeout(() => { try { sessionStorage.setItem(KEY, JSON.stringify([...drafts])); } catch { /* a private window */ } }, 250); };
export const draft = { get: k => drafts.get(k), set: (k, v) => { drafts.set(k, v); keep(); }, clear: (...ks) => { for (const k of ks) for (const x of [...drafts.keys()]) if (x === k || x.startsWith(`${k}/`)) drafts.delete(x); keep(); }, wipe: () => { drafts.clear(); keep(); } };
export function field({ id, label, hint, value = '', rows = 0, type = 'text', max, placeholder, oninput, list, hide, ...more }) {
  const was = draft.get(id), props = { id, name: id, maxlength: max, placeholder, 'aria-describedby': hint ? `${id}-hint` : null, oninput: e => { draft.set(id, e.target.value); oninput?.(e.target.value, e); if (rows) fit(e.target); }, value: was ?? value, list, ...more };
  const e = rows ? h('textarea', { rows, ...props }) : h('input', { type, ...props }); if (rows) requestAnimationFrame(() => fit(e));
  return h('div.field', h('label', { for: id, class: hide ? 'sr' : '' }, label), hint && h('p.hint', { id: `${id}-hint` }, hint), e);
}
const fit = e => { if (!e.isConnected) return; e.style.height = 'auto'; e.style.height = `${Math.min(e.scrollHeight + 2, 420)}px`; };
export const read = (id, other = '') => (document.getElementById(id)?.value ?? draft.get(id) ?? other).trim();
export const choose = ({ id, label, options, value, onchange, hide }) => h('div.field', h('label', { for: id, class: hide ? 'sr' : '' }, label), h('select', { id, onchange: e => { draft.set(id, e.target.value); onchange?.(e.target.value); } }, options.map(([v, t]) => h('option', { value: v, selected: v === (draft.get(id) ?? value) }, t))));
/** Buttons that act as one choice, or as several. */
export function chips({ label, options, value, many, onpick, cls = '' }) {
  const on = v => (many ? value.includes(v) : value === v);
  return h('div.chips', { role: many ? 'group' : 'radiogroup', 'aria-label': label, class: cls }, options.map(([v, t, i]) => h('button.chip', { type: 'button', id: `chip-${label.replace(/\W+/g, '').slice(0, 24)}-${v || 'all'}`, role: many ? null : 'radio', [many ? 'aria-pressed' : 'aria-checked']: String(on(v)), onclick: () => onpick(many ? (on(v) ? value.filter(x => x !== v) : [...value, v]) : v) }, i, t)));
}

let live; export function say(text, kind = '') { live ??= document.body.appendChild(h('div.toast', { role: 'status', 'aria-live': 'polite' })); live.className = `toast show ${kind}`; live.textContent = text; clearTimeout(say.t); say.t = setTimeout(() => { live.className = 'toast'; }, kind === 'bad' ? 7000 : 3500); }
/** A panel over the page. The page beneath waits; Escape and Close both leave it. */
export function panel(title, build, { wide } = {}) {
  const d = h('dialog', { class: wide ? 'wide' : '', 'aria-label': title }), close = () => { d.close(); d.remove(); }, body = h('div.inside');
  const draw = () => body.replaceChildren(...[build({ close, draw })].flat(9).filter(Boolean)); d.append(h('header', h('h2', title), h('button.plain.round', { type: 'button', 'aria-label': 'Close', onclick: close }, icon('close'))), body);
  d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.addEventListener('click', e => { if (e.target === d) close(); }); document.body.append(d); draw(); d.showModal(); d.querySelector('textarea, input, .first')?.focus(); return { close, draw };
}
export const sure = (title, text, yes, act) => panel(title, ({ close }) => [h('p', text), h('div.row', button(yes, async () => { close(); await act(); }, 'main'), button('Keep it', close, 'quiet'))]);
export async function copy(text, done = 'Copied.') { try { await navigator.clipboard.writeText(text); say(done); return true; } catch { const t = h('textarea', { class: 'sr' }); t.value = text; (document.querySelector('dialog[open]') ?? document.body).append(t); t.select(); const ok = document.execCommand?.('copy'); t.remove(); say(ok ? done : 'This browser would not copy it. Please select the text yourself.', ok ? '' : 'bad'); return ok; } }
export function save(name, text, type) { const u = URL.createObjectURL(text instanceof Blob ? text : new Blob([text], { type })), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
/** A person's own words: line breaks are kept, and web addresses can be opened. */
export const prose = text => String(text ?? '').split(/\n{2,}/).map(p => h('p', p.split('\n').flatMap((l, i) => [i ? h('br') : null, ...l.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)])/).map((x, j) => (j % 2 ? h('a', { href: x, target: '_blank', rel: 'noopener noreferrer' }, x) : x))])));
