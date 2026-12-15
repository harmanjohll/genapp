// Diagrams (v0.42): pictures that build a part at a time (a step until v0.72), with their words in content/diagrams.md.
// Screens: #/diagrams (every picture, drawn whole), #/diagrams/<id> (one, opened at its first step).
//
// Nine are drawn here in SVG: the agent loop (six steps), the five layers of an agent, the data line (four steps),
// the first moves once the line is crossed (four, v0.56), teaching the AI our voice (five, v0.58), what the AI needs
// from us (four, v0.47), the five steps from one file to a live link (v0.47), the five after it (v0.63), and how a
// try is traced to a certificate (five, v0.66). Each "### " heading in the content file is a step: its heading is the label in the picture, an optional
// "Tag:" line the small words under it, and the rest the caption. Every shape carries data-step, so a step lights
// its own shapes, keeps earlier ones drawn, and holds later ones faint.
//
// The fourth, what this app keeps, is the app's own schema: one "### " heading for each key it saves, with Holds and
// Leaves lines, and a count read from this phone as the page opens. The checks hold the list to the keys the code
// uses, so a new key cannot go unnamed (decision 54).

import { store } from './store.js';
import { esc, inline, render as renderMd, sections, key } from './md.js';
import { loadSchedule, moveLabel, text } from './schedule.js';

const HEAD = /^(Id|Step|Move|Taught in):\s*(.+)$/;
export const SHAPES = { loop: 6, layers: 5, data: 4, breach: 4, voice: 5, needs: 4, relay: 4, ship: 5, spread: 5, trace: 5 };   // how many steps each drawing has room for

function parseDiagram(sec) {
  const [head, ...blocks] = sec.body.split(/^###\s+/m);
  const f = {};
  const lede = [];
  for (const line of head.replace(/\r/g, '').split('\n')) {
    const m = line.match(HEAD);
    if (m) f[key(m[1])] = m[2].trim();
    else lede.push(line);
  }
  const id = /^[a-z]+$/.test(f.id || '') ? f.id : '';
  const steps = [];
  const keys = [];
  for (const b of blocks) {
    const lines = b.replace(/\r/g, '').split('\n');
    const label = lines[0].trim();
    const g = {};
    const body = [];
    for (const l of lines.slice(1)) {
      const m = l.match(/^(Tag|Holds|Leaves):\s*(.+)$/);
      if (m) g[m[1].toLowerCase()] = m[2].trim();
      else if (l.trim()) body.push(l.trim());
    }
    if (id === 'keeps') { if (/^[a-z]+$/.test(label) && g.holds) keys.push({ key: label, holds: g.holds, leaves: g.leaves || '' }); }
    else if (label) steps.push({ label, tag: g.tag || '', body: body.join(' ') });
  }
  const taught = /^#\/[\w/]*$/.test(f['taught in'] || '') ? f['taught in'] : '';
  if (!id || (id === 'keeps' ? !keys.length : steps.length !== SHAPES[id])) return null;
  return { id, title: sec.title, move: Number(f.move) || 0, taught, lede: renderMd(lede.join('\n')).html, steps, keys };
}

// In the order of the steps, as the toy problems and checks are, so a leader meets step 1's pictures first; the two
// with no step, the trace and what the app keeps, come last (v0.113). Within a step, the file's order holds.
export function parseDiagrams(src) {
  const { intro, list } = sections(src);
  return { page: renderMd(intro), list: list.map(parseDiagram).filter(Boolean).sort((a, b) => (a.move || 9) - (b.move || 9)) };
}

export const loadDiagrams = async () => parseDiagrams(await text('content/diagrams.md'));

// ---------- the drawings ----------

const state = (k, at) => (k < at ? 'dg-done' : k === at ? 'dg-on' : 'dg-later');

// A short label on two lines, for the narrow space beside the ring.
function twoLines(label, x) {
  const w = String(label).split(/\s+/);
  const cut = Math.ceil(w.length / 2);
  return `<tspan x="${x}">${esc(w.slice(0, cut).join(' '))}</tspan>${w.length > 1 ? `<tspan x="${x}" dy="1.2em">${esc(w.slice(cut).join(' '))}</tspan>` : ''}`;
}

// The loop: plan, act and check on a circle, the goal feeding in, and the finish line leading out.
function loopSvg(steps, at) {
  const node = (k, cx, cy, w) => `
    <g class="dg-node ${state(k, at)}" data-step="${k}"><rect x="${cx - w / 2}" y="${cy - 19}" width="${w}" height="38" rx="19"></rect><text x="${cx}" y="${cy + 6}" text-anchor="middle">${esc(steps[k - 1].label)}</text></g>`;
  const arrow = (k, d) => `<path class="dg-arrow ${state(k, at)}" data-step="${k}" d="${d}" pathLength="100" marker-end="url(#dg-head)"></path>`;
  return `
    <svg class="dg-svg" viewBox="0 0 340 340" role="img" aria-labelledby="dg-t-loop" focusable="false">
      <title id="dg-t-loop">An agent's loop: ${esc(steps.map((s) => s.label).join(', '))}.</title>
      <defs><marker id="dg-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0L10 5L0 10z"></path></marker></defs>
      <circle class="dg-ring" cx="170" cy="185" r="95"></circle>
      ${arrow(1, 'M100 50C112 70 116 86 124 88')}
      ${arrow(2, 'M217.5 102.7A95 95 0 0 1 263.6 201.5')}
      ${arrow(3, 'M224.5 262.8A95 95 0 0 1 115.5 262.8')}
      ${arrow(5, 'M76.4 201.5A95 95 0 0 1 122.5 102.7')}
      <text class="dg-note ${state(5, at)}" data-step="5" x="8" y="140">${twoLines(steps[4].label, 8)}</text>
      ${arrow(6, 'M88 252C96 292 150 305 198 305')}
      ${node(1, 60, 34, 104)}
      ${node(2, 170, 90, 84)}
      ${node(3, 252, 232, 84)}
      ${node(4, 88, 232, 84)}
      ${node(6, 266, 305, 128)}
    </svg>`;
}

// The layers and the data line: slabs stacked down the page, each with its label and tag.
function slab(k, at, y, s) {
  return `
    <g class="dg-node dg-slab ${state(k, at)}" data-step="${k}"><rect x="6" y="${y}" width="328" height="54" rx="10"></rect><text x="24" y="${y + 24}">${esc(s.label)}</text>${s.tag ? `<text class="dg-tag" x="24" y="${y + 44}">${esc(s.tag)}</text>` : ''}</g>`;
}

function layersSvg(steps, at) {
  return `
    <svg class="dg-svg" viewBox="0 0 340 312" role="img" aria-labelledby="dg-t-layers" focusable="false">
      <title id="dg-t-layers">The layers of an agent, from the top: ${esc(steps.map((s) => s.label).join(', '))}.</title>
      ${steps.map((s, i) => slab(i + 1, at, 6 + i * 61, s)).join('')}
    </svg>`;
}

function dataSvg(steps, at) {
  const [line, ...lanes] = steps;
  return `
    <svg class="dg-svg" viewBox="0 0 340 268" role="img" aria-labelledby="dg-t-data" focusable="false">
      <title id="dg-t-data">Where our data goes: ${esc(lanes.map((s) => s.label).join(', '))}, with the line between open work and the rest.</title>
      ${slab(2, at, 6, lanes[0])}
      <g class="dg-line ${state(1, at)}" data-step="1"><path d="M6 90H334"></path><text x="334" y="83" text-anchor="end">${esc(line.label)}${line.tag ? `, ${esc(line.tag)}` : ''}</text></g>
      ${slab(3, at, 106, lanes[1])}
      ${slab(4, at, 194, lanes[2])}
    </svg>`;
}

// What the AI needs from us (v0.47): a skill, a connector and memory each feed the AI, and a Project frames the skill
// and the AI together. The AI itself has no step, so it stays drawn throughout.
function needsSvg(steps, at) {
  const [skill, conn, mem, proj] = steps;
  const pill = (k, cx, cy, w, s) => `
    <g class="dg-node ${state(k, at)}" data-step="${k}"><rect x="${cx - w / 2}" y="${cy - 26}" width="${w}" height="52" rx="16"></rect><text x="${cx}" y="${cy - 3}" text-anchor="middle">${esc(s.label)}</text>${s.tag ? `<text class="dg-tag" x="${cx}" y="${cy + 17}" text-anchor="middle">${esc(s.tag)}</text>` : ''}</g>`;
  const arrow = (k, d) => `<path class="dg-arrow ${state(k, at)}" data-step="${k}" d="${d}" pathLength="100" marker-end="url(#dg-head)"></path>`;
  return `
    <svg class="dg-svg" viewBox="0 0 340 296" role="img" aria-labelledby="dg-t-needs" focusable="false">
      <title id="dg-t-needs">What the AI needs from us: ${esc(skill.label)}, ${esc(conn.label)} and ${esc(mem.label)}, each feeding the AI, and ${esc(proj.label)} around the skill and the AI.</title>
      <defs><marker id="dg-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0L10 5L0 10z"></path></marker></defs>
      <g class="dg-frame ${state(4, at)}" data-step="4"><rect x="12" y="8" width="172" height="188" rx="16"></rect><text x="198" y="40">${esc(proj.label)}</text>${proj.tag ? `<text class="dg-tag" x="198" y="60">${esc(proj.tag)}</text>` : ''}</g>
      <g class="dg-node dg-hub"><rect x="43" y="140" width="110" height="40" rx="20"></rect><text x="98" y="166" text-anchor="middle">The AI</text></g>
      ${arrow(1, 'M98 76V134')}
      ${arrow(2, 'M194 160H159')}
      ${arrow(3, 'M98 236V186')}
      ${pill(1, 98, 50, 130, skill)}
      ${pill(2, 262, 160, 136, conn)}
      ${pill(3, 98, 262, 136, mem)}
    </svg>`;
}

// From one file to a live link (v0.47): five numbered steps down the page, each joined to the last.
// Numbered steps down the page, joined by plain lines: the five steps that put a tool live (v0.47), the first moves
// once the data line is crossed (v0.56), and the five from a live link to the showcase (v0.63). One drawing for all
// three, sized to its steps.
const stepsSvg = (id, says) => (steps, at) => {
  const row = (s, i) => {
    const k = i + 1;
    const y = 8 + i * 58;
    return `${i ? `<path class="dg-arrow ${state(k, at)}" data-step="${k}" d="M28 ${y - 20}V${y + 2}" pathLength="100"></path>` : ''}
      <g class="dg-node dg-dot ${state(k, at)}" data-step="${k}"><circle cx="28" cy="${y + 20}" r="18"></circle><text x="28" y="${y + 26}" text-anchor="middle">${k}</text></g>
      <g class="dg-label ${state(k, at)}" data-step="${k}"><text x="60" y="${y + 17}">${esc(s.label)}</text>${s.tag ? `<text class="dg-tag" x="60" y="${y + 37}">${esc(s.tag)}</text>` : ''}</g>`;
  };
  return `
    <svg class="dg-svg" viewBox="0 0 340 ${steps.length * 58}" role="img" aria-labelledby="dg-t-${id}" focusable="false">
      <title id="dg-t-${id}">${says}: ${esc(steps.map((s) => s.label).join(', '))}.</title>
      ${steps.map(row).join('')}
    </svg>`;
};
const shipSvg = stepsSvg('ship', 'Five actions from one file to a live link');
const breachSvg = stepsSvg('breach', 'Four things to do first once the data line is crossed');
const spreadSvg = stepsSvg('spread', 'Five stages from a live link to the showcase');

// How a try is traced (v0.66): what we try, in up to three small pills from the first step's tag, gathers into one
// place on the phone, then Your record, which offers a certificate on one side and a backup file on the other.
function traceSvg(steps, at) {
  const [tried, kept, record, cert, backup] = steps;
  const pill = (k, x, cy, w, s) => `
    <g class="dg-node ${state(k, at)}" data-step="${k}"><rect x="${x}" y="${cy - 26}" width="${w}" height="52" rx="16"></rect><text x="${x + w / 2}" y="${cy - 3}" text-anchor="middle">${esc(s.label)}</text>${s.tag ? `<text class="dg-tag" x="${x + w / 2}" y="${cy + 17}" text-anchor="middle">${esc(s.tag)}</text>` : ''}</g>`;
  const arrow = (k, d) => `<path class="dg-arrow ${state(k, at)}" data-step="${k}" d="${d}" pathLength="100" marker-end="url(#dg-head)"></path>`;
  const parts = tried.tag.split(/,\s*/).map((p) => p.trim()).filter(Boolean).slice(0, 3);
  const names = (parts.length ? parts : [tried.label]).map((p) => p[0].toUpperCase() + p.slice(1));
  const w = (328 - (names.length - 1) * 8) / names.length;
  const xs = names.map((p, i) => 6 + i * (w + 8));
  return `
    <svg class="dg-svg" viewBox="0 0 340 344" role="img" aria-labelledby="dg-t-trace" focusable="false">
      <title id="dg-t-trace">How a try is traced: ${esc(steps.map((s) => s.label).join(', '))}.</title>
      <defs><marker id="dg-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0L10 5L0 10z"></path></marker></defs>
      <g class="dg-label ${state(1, at)}" data-step="1"><text x="170" y="18" text-anchor="middle">${esc(tried.label)}</text></g>
      <g class="dg-node ${state(1, at)}" data-step="1">${names.map((p, i) => `<rect x="${xs[i]}" y="30" width="${w}" height="36" rx="18"></rect><text class="dg-small" x="${xs[i] + w / 2}" y="53" text-anchor="middle">${esc(p)}</text>`).join('')}</g>
      ${xs.map((x) => arrow(2, `M${x + w / 2} 68L${170 + (x + w / 2 - 170) * 0.35} 96`)).join('')}
      ${pill(2, 60, 126, 220, kept)}
      ${arrow(3, 'M170 154V182')}
      ${pill(3, 60, 212, 220, record)}
      ${arrow(4, 'M140 240L96 280')}
      ${arrow(5, 'M200 240L244 280')}
      ${pill(4, 6, 310, 160, cert)}
      ${pill(5, 174, 310, 160, backup)}
    </svg>`;
}

// Teaching the AI our voice (v0.58): three published pieces, the rules the AI draws from them, a new draft, and the
// question of whether it holds. Not yet loops back to the rules; once it holds, the rules are kept as a skill.
function voiceSvg(steps, at) {
  const [pieces, rules, draft, holds, skill] = steps;
  const x = 22;
  const w = 216;
  const pill = (k, cy, s, behind = '') => `
    <g class="dg-node ${state(k, at)}" data-step="${k}">${behind}<rect x="${x}" y="${cy - 26}" width="${w}" height="52" rx="16"></rect><text x="${x + w / 2}" y="${cy - 3}" text-anchor="middle">${esc(s.label)}</text>${s.tag ? `<text class="dg-tag" x="${x + w / 2}" y="${cy + 17}" text-anchor="middle">${esc(s.tag)}</text>` : ''}</g>`;
  const pile = [12, 6].map((d) => `<rect x="${x + d}" y="${18 - d}" width="${w}" height="52" rx="16"></rect>`).join('');
  const arrow = (k, d) => `<path class="dg-arrow ${state(k, at)}" data-step="${k}" d="${d}" pathLength="100" marker-end="url(#dg-head)"></path>`;
  return `
    <svg class="dg-svg" viewBox="0 0 340 422" role="img" aria-labelledby="dg-t-voice" focusable="false">
      <title id="dg-t-voice">Teaching the AI our voice: ${esc(steps.map((s) => s.label).join(', '))}, and back to the rules until it holds.</title>
      <defs><marker id="dg-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0L10 5L0 10z"></path></marker></defs>
      ${arrow(2, 'M130 70V98')}
      ${arrow(3, 'M130 156V184')}
      ${arrow(4, 'M130 242V270')}
      ${arrow(4, 'M238 302H292V130H244')}
      <text class="dg-note ${state(4, at)}" data-step="4" x="312" y="216" text-anchor="middle" transform="rotate(-90 312 216)">not yet, so fix a rule</text>
      ${arrow(5, 'M130 328V356')}
      <text class="dg-note ${state(5, at)}" data-step="5" x="148" y="347">it holds</text>
      ${pill(1, 44, pieces, pile)}
      ${pill(2, 130, rules)}
      ${pill(3, 216, draft)}
      ${pill(4, 302, holds)}
      ${pill(5, 388, skill)}
    </svg>`;
}

// A skill passed round three of us (v0.112): the Maker, the User and the Governor on a ring, each handing it on, and
// what they found going back to the Maker for the next draft, named in the middle of the ring.
function relaySvg(steps, at) {
  const [maker, user, governor, next] = steps;
  const pill = (k, cx, cy, w, s) => `
    <g class="dg-node ${state(k, at)}" data-step="${k}"><rect x="${cx - w / 2}" y="${cy - 26}" width="${w}" height="52" rx="16"></rect><text x="${cx}" y="${cy - 3}" text-anchor="middle">${esc(s.label)}</text>${s.tag ? `<text class="dg-tag" x="${cx}" y="${cy + 17}" text-anchor="middle">${esc(s.tag)}</text>` : ''}</g>`;
  const arrow = (k, d) => `<path class="dg-arrow ${state(k, at)}" data-step="${k}" d="${d}" pathLength="100" marker-end="url(#dg-head)"></path>`;
  return `
    <svg class="dg-svg" viewBox="0 30 340 262" role="img" aria-labelledby="dg-t-relay" focusable="false">
      <title id="dg-t-relay">A skill passed round three of us: ${esc([maker, user, governor].map((s) => s.label).join(', '))}, then ${esc(next.label.toLowerCase())}, ${esc(next.tag || '')}.</title>
      <defs><marker id="dg-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="dg-head" d="M0 0L10 5L0 10z"></path></marker></defs>
      <circle class="dg-ring" cx="170" cy="175" r="110"></circle>
      ${arrow(2, 'M254.3 104.3A110 110 0 0 1 278.3 194.1')}
      ${arrow(3, 'M225 270.3A110 110 0 0 1 115 270.3')}
      ${arrow(4, 'M61.7 194.1A110 110 0 0 1 85.7 104.3')}
      <g class="dg-label ${state(4, at)}" data-step="4"><text x="170" y="160" text-anchor="middle">${esc(next.label)}</text>${next.tag ? `<text class="dg-tag" x="170" y="180" text-anchor="middle">${esc(next.tag)}</text>` : ''}</g>
      ${pill(1, 170, 65, 190, maker)}
      ${pill(2, 262, 230, 148, user)}
      ${pill(3, 78, 230, 148, governor)}
    </svg>`;
}

const DRAW = { loop: loopSvg, layers: layersSvg, data: dataSvg, breach: breachSvg, voice: voiceSvg, needs: needsSvg, relay: relaySvg, ship: shipSvg, spread: spreadSvg, trace: traceSvg };

// A picture drawn whole, for a slide (v0.44): the drawing with words for a screen reader, and a link to step
// through it. The ids inside carry the slide's own prefix, so the picture can sit on a page beside another.
export function pictureFigure(d) {
  if (!d || !DRAW[d.id]) return '';
  const svg = DRAW[d.id](d.steps, d.steps.length + 1)
    .replace(/id="dg-head"/, `id="sp-head-${d.id}"`).replace(/url\(#dg-head\)/g, `url(#sp-head-${d.id})`)
    .replace(/dg-t-/g, 'sp-t-');
  return `<figure class="slide-picture" data-picture="${d.id}">${svg}<figcaption><a href="#/diagrams/${d.id}">${esc(d.title)} A picture we can tap through.</a></figcaption></figure>`;
}

// ---------- what this app keeps ----------

function countOf(key) {
  const v = store.get(key);
  if (v == null) return { n: 0, words: 'Nothing here yet' };
  if (Array.isArray(v)) return { n: v.length, words: `${v.length} ${v.length === 1 ? 'item' : 'items'}` };
  if (typeof v === 'object') {
    const n = Object.values(v).reduce((a, x) => a + (Array.isArray(x) ? x.length : 1), 0);
    return { n, words: n ? `${n} ${n === 1 ? 'item' : 'items'}` : 'Nothing here yet' };
  }
  return { n: 1, words: 'Set' };
}

function keepsBody(d) {
  const held = store.keys();
  const named = new Set(d.keys.map((k) => k.key));
  const unnamed = held.filter((k) => !named.has(k));
  const bytes = held.reduce((a, k) => a + JSON.stringify(store.get(k)).length + k.length, 0);
  const now = d.keys.filter((k) => held.includes(k.key)).length;
  return `
    <p class="dg-total">This phone holds ${now} of these ${d.keys.length}, about ${bytes < 1024 ? `${bytes} bytes` : `${Math.round(bytes / 1024)} KB`} in all.${store.persistent ? '' : ' This browser is not keeping anything beyond this visit, so all of it goes when the tab closes.'}</p>
    <ul class="keeps-list">${d.keys.map((k) => {
      const c = countOf(k.key);
      return `
      <li class="keeps-item${c.n ? ' is-held' : ''}" data-key="${esc(k.key)}">
        <p class="keeps-name"><code>201:${esc(k.key)}</code> <span class="pill${c.n ? ' now' : ''}">${esc(c.words)}</span></p>
        <p>${inline(k.holds)}</p>
        <p><span class="field">Does it leave?</span> ${inline(k.leaves)}</p>
      </li>`;
    }).join('')}
    </ul>
    ${unnamed.length ? `<p class="dg-unnamed">Also on this phone, and not yet described here: ${unnamed.map((k) => `<code>201:${esc(k)}</code>`).join(', ')}.</p>` : ''}
    <p><a href="#/keep">Keep your work safe, with a backup</a></p>`;
}

// ---------- screens ----------

const draftTag = (fields) => (/provisional/i.test(fields.status || '') ? '<p class="tag">Draft</p>' : '');
const tags = (d, data) => {
  const mv = data && d.move && data.moves[d.move];
  return `<p class="example-tags">${d.move ? `<span class="move">${esc(mv ? moveLabel(mv) : `Step ${d.move}`)}</span> ` : ''}${d.steps.length ? `${d.steps.length} parts` : `${d.keys.length} kinds of saved work`}</p>`;
};

function stepCaption(d, at) {
  const s = d.steps[at - 1];
  return `
        <p class="dg-count">Part ${at} of ${d.steps.length}</p>
        <h2 class="dg-step-h">${esc(s.label)}</h2>
        <p class="dg-step-body">${inline(s.body)}</p>`;
}

export async function diagrams(rest) {
  const [{ page, list }, data] = await Promise.all([loadDiagrams(), loadSchedule().catch(() => null)]);
  const d = list.find((x) => x.id === rest);
  if (rest && !d) {
    return `
      <h1>That picture is not here</h1>
      <p>It may not be drawn yet. Every picture we have is on the list.</p>
      <p><a class="button" href="#/diagrams">All the pictures</a></p>`;
  }
  if (!d) {
    return `
      ${draftTag(page.fields)}
      <h1>${inline(page.title || 'How does it all fit together?')}</h1>
      <div class="prose">${page.html}</div>
      <ol class="examples dg-list">${list.map((x) => `
        <li class="example dg-item" data-dg="${x.id}">
          ${tags(x, data)}
          <h2><a href="#/diagrams/${x.id}">${esc(x.title)}</a></h2>
          ${DRAW[x.id] ? `<div class="dg-thumb" aria-hidden="true">${DRAW[x.id](x.steps, x.steps.length + 1).replace(/ role="img" aria-labelledby="[^"]*"/, '').replace(/<title[^>]*>.*?<\/title>/, '').replace(/id="dg-head"/, `id="dg-head-${x.id}"`).replace(/url\(#dg-head\)/g, `url(#dg-head-${x.id})`)}</div>` : ''}
        </li>`).join('')}
      </ol>`;
  }
  const i = list.indexOf(d);
  const next = list[i + 1];
  return `
    ${draftTag(page.fields)}
    <p class="eyebrow">A picture, part by part</p>
    <h1>${esc(d.title)}</h1>
    ${tags(d, data)}
    <div class="prose">${d.lede}</div>
    ${d.id === 'keeps' ? keepsBody(d) : `
    <figure class="dg" id="dg" data-dg="${d.id}" data-at="1" data-steps="${d.steps.length}">
      ${DRAW[d.id](d.steps, 1)}
      <figcaption class="dg-caption" aria-live="polite">${stepCaption(d, 1)}
      </figcaption>
    </figure>
    <p class="actions dg-nav"><button class="button quiet" type="button" data-dg-back disabled>Back</button> <button class="button" type="button" data-dg-next>Next part</button></p>
    <details class="how">
      <summary>Every part in words</summary>
      <ol class="dg-words">${d.steps.map((s) => `<li><strong>${esc(s.label)}.</strong> ${inline(s.body)}</li>`).join('')}</ol>
    </details>
    ${d.taught ? `<p><a href="${d.taught}">Where we learn this</a></p>` : ''}`}
    <p class="actions">${next ? `<a class="button quiet" href="#/diagrams/${next.id}">Next picture: ${esc(next.title)}</a> ` : ''}<a class="button quiet" href="#/diagrams">All the pictures</a></p>`;
}

export async function wireDiagrams(main) {
  const fig = main.querySelector('#dg');
  if (!fig) return;
  const { list } = await loadDiagrams();
  const d = list.find((x) => x.id === fig.dataset.dg);
  if (!d) return;
  const back = main.querySelector('[data-dg-back]');
  const next = main.querySelector('[data-dg-next]');
  const go = (at) => {
    fig.dataset.at = String(at);
    for (const el of fig.querySelectorAll('[data-step]')) {
      el.classList.remove('dg-done', 'dg-on', 'dg-later');
      el.classList.add(state(Number(el.dataset.step), at));
    }
    fig.querySelector('.dg-caption').innerHTML = stepCaption(d, at);
    if (at <= 1 && document.activeElement === back) next.focus();
    back.disabled = at <= 1;
    next.textContent = at >= d.steps.length ? 'Start again' : 'Next part';
  };
  back.addEventListener('click', () => go(Math.max(1, Number(fig.dataset.at) - 1)));
  next.addEventListener('click', () => {
    const at = Number(fig.dataset.at);
    go(at >= d.steps.length ? 1 : at + 1);
  });
}
