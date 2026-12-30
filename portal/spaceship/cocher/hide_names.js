/*
 * Full names of students never go to the AI
 * =========================================
 * Every question to the AI leaves through sendChat() in api.js. This file takes
 * the full name of every student in My Classes out of the question, puts a code
 * such as Pupil-N12 in its place, and puts the names back in the answer. The
 * teacher sees names; the AI sees codes.
 *
 * It knows full names only. A first name typed alone, a photo or a recording
 * goes out as the teacher made it.
 */
import { Store } from '../state.js';

const tidy = s => String(s ?? '').replace(/\s+/g, ' ').trim();
const loose = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');

/** hide(x) works on text, and on messages with text inside. show(text) puts the names back. */
export function hideNames(classes = Store.getClasses() || []) {
  const names = [...new Set(classes.flatMap(c => (c.students || []).map(s => tidy(s.name))))].filter(n => n.length > 3 && n.includes(' '));
  if (!names.length) return { hide: x => x, show: x => x };
  const code = new Map(names.map((n, i) => [n.toLowerCase(), `Pupil-N${i + 1}`]));
  // the longest first, so that a short name inside a longer one does not break it
  const any = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...names].sort((a, b) => b.length - a.length).map(loose).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  const hide = x => typeof x === 'string' ? x.replace(any, m => code.get(tidy(m).toLowerCase()) ?? m)
    : Array.isArray(x) ? x.map(hide)
    : x && typeof x === 'object' && !x.inlineData && x.type !== 'image'
      ? { ...x, ...('text' in x && { text: hide(x.text) }), ...('content' in x && { content: hide(x.content) }) } : x;
  const show = t => typeof t === 'string' ? t.replace(/Pupil-N(\d+)(?!\d)/gi, (m, n) => (names[n - 1] ?? m).replace(/"/g, '\u2019')) : t;
  return { hide, show };
}
