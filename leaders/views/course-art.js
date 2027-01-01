/* The pictures of the course on AI, drawn a part at a time. at is the part that is lit, counted from 1; the parts after it wait, in a lighter line.
   The words come from content/courses, so a picture never says something that its text does not. */
import { s } from '../ui.js';
const state = (k, at) => (k < at ? 'was' : k === at ? 'on' : 'wait');
const HEAD = () => s('defs', null, s('marker', { id: 'dg-head', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 11, markerHeight: 11, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, s('path', { class: 'tip', d: 'M0 0L10 5L0 10z' })));
const words = (x, y, name, tag, mid) => [s('text', { x, y, 'text-anchor': mid ? 'middle' : null }, name), tag && s('text', { class: 'tag2', x, y: y + 20, 'text-anchor': mid ? 'middle' : null }, tag)];
const pen = at => ({
  arrow: (k, d, head = true) => s('path', { class: `arrow ${state(k, at)}`, d, 'marker-end': head ? 'url(#dg-head)' : null }),
  pill: (k, x, cy, w, p, behind) => s('g', { class: `node ${state(k, at)}` }, behind, s('rect', { x, y: cy - 26, width: w, height: 52, rx: 16 }), words(x + w / 2, p.tag ? cy - 3 : cy + 5, p.name, p.tag, true)),
  slab: (k, y, p) => s('g', { class: `node ${state(k, at)}` }, s('rect', { x: 6, y, width: 328, height: 54, rx: 10 }), words(24, y + 24, p.name, p.tag)),
  say: (k, props, ...t) => s('text', { class: `say ${state(k, at)}`, ...props }, t),
});
/** Numbered actions down the page, each joined to the last. */
const ladder = (ps, at) => [ps.length * 58, ps.map((p, i) => { const k = i + 1, y = 8 + i * 58, { arrow } = pen(at); return [i > 0 && arrow(k, `M28 ${y - 20}V${y + 2}`, false), s('g', { class: `node ${state(k, at)}` }, s('circle', { cx: 28, cy: y + 20, r: 18 }), s('text', { x: 28, y: y + 25.5, 'text-anchor': 'middle' }, k)), s('g', { class: `label ${state(k, at)}` }, words(60, y + 17, p.name, p.tag))]; })];
const DRAW = {
  breach: ladder, ship: ladder, spread: ladder,
  layers: (ps, at) => [312, ps.map((p, i) => pen(at).slab(i + 1, 6 + i * 61, p))],
  data: ([line, ...lanes], at) => { const { slab } = pen(at); return [256, slab(2, 6, lanes[0]), s('g', { class: `gate ${state(1, at)}` }, s('path', { d: 'M6 94H334' }), s('text', { x: 334, y: 84, 'text-anchor': 'end' }, line.name)), slab(3, 110, lanes[1]), slab(4, 194, lanes[2])]; },
  loop: (ps, at) => {
    const { arrow, say } = pen(at), node = (k, cx, cy, w) => s('g', { class: `node ${state(k, at)}` }, s('rect', { x: cx - w / 2, y: cy - 19, width: w, height: 38, rx: 19 }), s('text', { x: cx, y: cy + 5, 'text-anchor': 'middle' }, ps[k - 1].name)), [a, ...b] = ps[4].name.split(' ');
    return [340, HEAD(), s('circle', { class: 'ring', cx: 170, cy: 185, r: 95 }), arrow(1, 'M100 50C112 70 116 86 124 88'), arrow(2, 'M217.5 102.7A95 95 0 0 1 263.6 201.5'), arrow(3, 'M224.5 262.8A95 95 0 0 1 115.5 262.8'), arrow(5, 'M76.4 201.5A95 95 0 0 1 122.5 102.7'), say(5, { x: 8, y: 140 }, s('tspan', { x: 8 }, a), s('tspan', { x: 8, dy: '1.2em' }, b.join(' '))), arrow(6, 'M88 252C96 292 150 305 198 305'), node(1, 60, 34, 104), node(2, 170, 90, 84), node(3, 252, 232, 84), node(4, 88, 232, 84), node(6, 266, 305, 128)];
  },
  needs: ([skill, line, memory, all], at) => { const { arrow, pill } = pen(at); return [296, HEAD(), s('g', { class: `frame ${state(4, at)}` }, s('rect', { x: 12, y: 8, width: 172, height: 188, rx: 16 }), words(198, 40, all.name, all.tag)), s('g', { class: 'node hub' }, s('rect', { x: 43, y: 140, width: 110, height: 40, rx: 20 }), s('text', { x: 98, y: 165, 'text-anchor': 'middle' }, 'The AI')), arrow(1, 'M98 76V134'), arrow(2, 'M194 160H159'), arrow(3, 'M98 236V186'), pill(1, 33, 50, 130, skill), pill(2, 194, 160, 136, line), pill(3, 30, 262, 136, memory)]; },
  voice: (ps, at) => { const { arrow, pill, say } = pen(at), x = 22, w = 216; return [422, HEAD(), arrow(2, 'M130 70V98'), arrow(3, 'M130 156V184'), arrow(4, 'M130 242V270'), arrow(4, 'M238 302H292V130H244'), say(4, { x: 312, y: 216, 'text-anchor': 'middle', transform: 'rotate(-90 312 216)' }, 'not yet, so fix a rule'), arrow(5, 'M130 328V356'), say(5, { x: 148, y: 347 }, 'it holds'), ps.map((p, i) => pill(i + 1, x, 44 + i * 86, w, p, i === 0 && [12, 6].map(d => s('rect', { x: x + d, y: 18 - d, width: w, height: 52, rx: 16 }))))]; },
  relay: ([maker, user, governor, next], at) => { const { arrow, pill } = pen(at); return [262, HEAD(), s('g', { transform: 'translate(0 -30)' }, s('circle', { class: 'ring', cx: 170, cy: 175, r: 110 }), arrow(2, 'M254.3 104.3A110 110 0 0 1 278.3 194.1'), arrow(3, 'M225 270.3A110 110 0 0 1 115 270.3'), arrow(4, 'M61.7 194.1A110 110 0 0 1 85.7 104.3'), s('g', { class: `label ${state(4, at)}` }, words(170, 160, next.name, next.tag, true)), pill(1, 75, 65, 190, maker), pill(2, 188, 230, 148, user), pill(3, 4, 230, 148, governor))]; },
};
export const ART = Object.fromEntries(Object.entries(DRAW).map(([k]) => [k, { breach: 4, ship: 5, spread: 5, layers: 5, data: 4, loop: 6, needs: 4, voice: 5, relay: 4 }[k]])); // how many parts each has
export const art = (id, parts, at, title) => { const [tall, ...kids] = DRAW[id](parts, at); return s('svg', { class: 'dg', viewBox: `0 0 340 ${tall}`, role: 'img', 'aria-label': `${title}: ${parts.map(p => p.name).join(', ')}.` }, kids); };
