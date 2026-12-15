// A plain meaning beside each special word, the first time a screen uses it (v0.83, decision 63's rule, audit 68).
// The words and their meanings come from content/words.md, Words we use: the first sentence under each heading.
// On a screen of course content, the first use of each word becomes a quiet button. A tap shows its meaning in
// brackets right after it, and another tap hides it, so the meaning sits beside the word without lengthening the page.
// This follows WCAG's Unusual Words (3.1.3): a definition at the first use on a page, inline.

import { text } from './schedule.js';
import { sections } from './md.js';

// Text a leader acts on or copies is left as it is: headings, links and buttons, answer options, quoted prompts to
// copy, code, drawings, and labels such as Step 1 or Safe data. So is text folded or hidden, where a word could be
// marked out of sight; its first use in view is marked instead. A word an author has already explained in brackets
// right after it counts as explained.
const SKIP = 'details, [hidden], a, button, h1, h2, h3, h4, h5, h6, summary, label, legend, blockquote, code, pre, svg, figcaption, nav, th, textarea, select, .tag, .move, .field, .eyebrow, .example-tags, .pill, .choice, .copy-row, .visually-hidden, [aria-hidden="true"], .term-meaning';

let loaded = null;
const load = () => (loaded ||= text('content/words.md').then((src) => sections(src).list.map(({ title, body }) => {
  const word = title.replace(/^The\s+/, '').trim();
  const first = (body.trim().match(/^[\s\S]*?\.(?=\s|$)/) || [''])[0].replace(/\s+/g, ' ').replace(/\.$/, '');
  const meaning = /^[A-Z](?![A-Z])/.test(first) ? first[0].toLowerCase() + first.slice(1) : first;
  // A Project is the tools' own feature, so only the capital matches; a school project is not one. A word that owns
  // something (an agent's loop) is passed over, since a meaning in brackets would split it from what it owns.
  return { word, meaning, re: new RegExp(`\\b${word.replace(/\s+/g, '\\s+')}s?\\b(?!['’]s\\b)`, word === 'Project' ? '' : 'i') };
}).filter((t) => t.word && t.meaning)).catch((e) => { loaded = null; throw e; }));

let n = 0;
export async function markTerms(root) {
  const terms = await load();
  const left = new Set(terms);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (node.parentElement && !node.parentElement.closest(SKIP) && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
  });
  const nodes = [];
  for (let t = walker.nextNode(); t; t = walker.nextNode()) nodes.push(t);
  for (const node of nodes) {
    // Every word still to mark that this line holds, in the order it reads; then split from the right, so the
    // places found earlier in the line stay true.
    const found = [...left].map((term) => ({ term, m: node.nodeValue.match(term.re) })).filter((f) => f.m).sort((a, b) => a.m.index - b.m.index);
    const take = [];
    let end = -1;
    for (const { term, m } of found) {
      if (m.index < end) continue;   // inside a word already taken; look for it further on
      left.delete(term);
      end = m.index + m[0].length;
      if (!/^\s*\(/.test(node.nodeValue.slice(end))) take.push({ m, term });   // a word explained in brackets already is left as it is
    }
    for (const { m, term } of take.reverse()) {
      const word = node.splitText(m.index);
      word.splitText(m[0].length);
      const id = `term-${++n}`;
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'term', textContent: m[0] });
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', id);
      const meaning = Object.assign(document.createElement('span'), { id, className: 'term-meaning', hidden: true, textContent: ` (${term.meaning})` });
      word.replaceWith(button, meaning);
    }
    if (!left.size) break;
  }
  // One quiet line that says a meaning aloud when it opens (v0.87, audit 83, F82). VoiceOver on recent iPhones has
  // been reported to stay silent when a button opens, so a tap could otherwise bring no word at all.
  if (root.querySelector('button.term') && !root.querySelector('.term-say')) {
    root.append(Object.assign(document.createElement('p'), { className: 'visually-hidden term-say' }));
    root.lastChild.setAttribute('role', 'status');
  }
}

// One listener for every screen: a tap shows the meaning, another hides it.
export function wireTerms(main) {
  if (main.dataset.terms) return;
  main.dataset.terms = '1';
  main.addEventListener('click', (e) => {
    const b = e.target.closest('button.term');
    if (!b) return;
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    const m = document.getElementById(b.getAttribute('aria-controls'));
    if (m) m.hidden = !open;
    const say = main.querySelector('.term-say');
    if (say) say.textContent = open && m ? `${b.textContent}: ${m.textContent.trim().replace(/^\(|\)$/g, '')}` : '';
  });
}
