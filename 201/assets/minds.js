// Mind maps (v0.67): the course, and each move, drawn as a mind map around its question.
// Screens: #/minds (the course: the five moves around it, each opening its own map), #/minds/move<n> (one move).
//
// A move's map puts its question in the middle, with its first slide's title, the belief it starts from, beneath.
// Each branch is one of its slides, by its title, word for word, in the order we meet them; the slides that frame
// every session (what happened at school, the walking in and walking out polls, and the card to keep) are left out.
// Under each branch, its twigs are where we practise that idea: the toy problems, pictures and check questions whose
// Taught in line points to that slide. Nothing here is written for the map, so it changes when the decks do.
// content/minds.md holds the title, the opening, the course map's centre, and the captions.

import { esc, inline, render as renderMd, sections } from './md.js';
import { loadSchedule, moveLabel, text } from './schedule.js';
import { loadDeck } from './slides.js';
import { loadToys } from './toys.js';
import { loadDiagrams } from './diagrams.js';
import { loadChecks } from './checks.js';
import { wrap, lines } from './map.js';

const W = 340;
// A tap area 52 units tall is 48 pixels at the least on a phone 360 pixels wide (v0.76, audit 73, F70).
const TAP = 52;
const HUES = 6;   // branch colours, in turn: cm-h0 to cm-h5 in pictures.css
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// The slides that frame every session, and so are not ideas of their own.
export const isFrame = (s) => !!s.card.length || /^walking (in|out)\b/i.test(s.title) || /tried it at school/i.test(s.title);

// A move's branches: each slide that is not a frame, after the first, with the practice that points to it.
export function branches(deck, n, { toys, pics, checks }) {
  const qs = (checks.find((c) => c.move === n) || { questions: [] }).questions;
  return deck.slides.map((s, i) => ({ s, k: i + 1 })).filter(({ s, k }) => k > 1 && s.title && !isFrame(s)).map(({ s, k }) => {
    const at = `#/slides/move${n}/${k}`;
    const q = qs.filter((x) => x.taught === at).length;
    return {
      k,
      title: s.title,
      href: at,
      twigs: [
        ...toys.filter((t) => t.taught === at).map((t) => ({ label: t.label ? `Toy ${t.label}` : 'Toy problem', full: t.label ? `Toy ${t.label}, ${t.title}` : `Toy problem: ${t.title}`, href: `#/toys/${t.id}` })),
        ...pics.filter((d) => d.taught === at).map((d) => ({ label: 'Picture', full: `Picture: ${d.title}`, href: `#/diagrams/${d.id}` })),
        ...(q ? [{ label: count(q, 'question', 'questions'), full: `${count(q, 'question', 'questions')} in the knowledge check`, href: `#/checks/move${n}` }] : []),
      ],
    };
  });
}

// ---------- one move ----------

function moveSvg(move, belief, list) {
  const centreLines = wrap(move.question, 30);
  const beliefLines = belief ? wrap(belief, 38) : [];
  const ch = 30 + centreLines.length * 18 + beliefLines.length * 16 + 10;
  const centre = `
      <a class="mm-centre" href="#/slides/move${move.n}">
        <rect x="30" y="4" width="280" height="${ch}" rx="18"></rect>
        <text class="cm-soft" x="170" y="24" text-anchor="middle">${esc(moveLabel(move))}: </text>
        <text class="mm-q" x="170" y="44" text-anchor="middle">${lines(centreLines, 170, 18)} </text>
        ${beliefLines.length ? `<text class="cm-soft" x="170" y="${44 + centreLines.length * 18}" text-anchor="middle">${lines(beliefLines, 170, 16)}</text>` : ''}
      </a>`;
  const bw = 144;
  const side = [ch + 22, ch + 22];
  let prev = ch + 4;
  const drawn = list.map((b, i) => {
    const left = i % 2 === 0;
    const x = left ? 4 : W - 4 - bw;
    const inner = left ? x + bw : x;
    const y = Math.max(side[i % 2], prev + 30);
    const tl = wrap(b.title, 18);
    // The idea's tap area runs from y to just under its line, its words sitting on the line.
    const ideaH = Math.max(TAP, tl.length * 16 + 12);
    const lineY = y + ideaH - 4;
    const textY = lineY - 8 - (tl.length - 1) * 16;
    // Twigs in rows that fit the branch's width, lined up with its words: from the left on the left, and from the
    // right on the right.
    const rows = [];
    for (const t of b.twigs) {
      const w = Math.round(t.label.length * 6.9 + 16);   // 12px words, the least a phone draws (v0.73, F68)
      const row = rows[rows.length - 1];
      if (row && row.width + 6 + w <= bw) { row.items.push({ t, w }); row.width += 6 + w; } else rows.push({ items: [{ t, w }], width: w });
    }
    // Each row of twigs is a band TAP tall, with the chip drawn 30 tall in its middle.
    const rowY = (r) => lineY + 4 + r * TAP;
    const chips = rows.map((row, r) => {
      let cx = left ? x : x + bw - row.width;
      return row.items.map(({ t, w }) => {
        const chip = `<a class="mm-twig" href="${t.href}" aria-label="${esc(t.full)}"><rect class="cm-hit" x="${cx}" y="${rowY(r)}" width="${w}" height="${TAP}"></rect><rect class="mm-chip" x="${cx}" y="${rowY(r) + 11}" width="${w}" height="30" rx="15"></rect><text x="${cx + w / 2}" y="${rowY(r) + 30.5}" text-anchor="middle">${esc(t.label)}</text></a>`;
        cx += w + 6;
        return chip;
      }).join('');
    }).join('');
    const h = (rows.length ? rowY(rows.length) : lineY + 4) - y;
    side[i % 2] = y + h + 12;
    prev = y;
    const joinY = Math.max(ch + 10, lineY - 18);
    const hue = `cm-h${i % HUES}`;
    return `
      <g class="mm-branch ${hue}" data-branch="${i + 1}">
        <path class="mm-link" pathLength="100" d="M170 ${joinY}C${left ? 160 : 180} ${joinY} ${left ? inner + 12 : inner - 12} ${lineY} ${inner} ${lineY}"></path>
        <a class="mm-idea" href="${b.href}" aria-label="${esc(`Slide ${b.k}: ${b.title}`)}">
          <rect class="cm-hit" x="${x}" y="${y}" width="${bw}" height="${ideaH}" rx="6"></rect>
          <text x="${left ? x + 2 : x + bw - 2}" y="${textY}" text-anchor="${left ? 'start' : 'end'}">${lines(tl, left ? x + 2 : x + bw - 2, 16)}</text>
        </a>
        <path class="mm-line" d="M${x} ${lineY}H${x + bw}"></path>
        ${chips}
      </g>`;
  });
  const height = Math.max(...side, ch + 30);
  const trunk = list.length ? `<path class="mm-trunk" d="M170 ${ch + 4}V${prev + 30}"></path>` : '';
  return `
    <svg class="cm-svg mm-svg" viewBox="0 0 ${W} ${Math.ceil(height)}" role="group" aria-labelledby="mm-t" focusable="false">
      <title id="mm-t">${esc(`${moveLabel(move)}, as a mind map. ${move.question}`)}</title>
      ${trunk}
      ${drawn.join('')}
      ${centre}
    </svg>`;
}

// ---------- the course ----------

// Five boxes around the centre, clockwise from the top; a sixth move or more would not fit, so the list carries them.
const SPOTS = [[98, 4], [190, 118], [176, 304], [20, 304], [6, 118]];

export function courseSvg(centre, moves, beliefs) {
  const shown = moves.slice(0, SPOTS.length);
  const cx = 170;
  const cy = 260;
  const boxes = shown.map((m, i) => {
    const [x, y] = SPOTS[i];
    const q = wrap(m.question, 19).slice(0, 3);
    const hue = `cm-h${i % HUES}`;
    const bx = x + 72;
    const by = y + 50;
    return `
      <g class="mm-branch ${hue}" data-branch="${i + 1}">
        <path class="mm-link mm-thick" pathLength="100" d="M${cx} ${cy}Q${(cx + bx) / 2 + (by - cy) * 0.15} ${(cy + by) / 2 - (bx - cx) * 0.15} ${bx} ${by}"></path>
        <a class="mm-move" href="#/minds/move${m.n}">
          <rect x="${x}" y="${y}" width="144" height="100" rx="14"></rect>
          <text class="cm-soft" x="${x + 72}" y="${y + 18}" text-anchor="middle">${esc(moveLabel(m))}. </text>
          <text class="cm-bold" x="${x + 72}" y="${y + 37}" text-anchor="middle">${lines(q, x + 72, 16)} </text>
          ${m.byDay ? `<text class="cm-soft" x="${x + 72}" y="${y + 41 + q.length * 16}" text-anchor="middle">${esc(`by day ${m.byDay}`)}</text>` : ''}
        </a>
      </g>`;
  }).join('');
  const c = wrap(centre, 14).slice(0, 3);
  return `
    <svg class="cm-svg mm-svg" viewBox="0 0 ${W} 410" role="group" aria-labelledby="mm-t-course" focusable="false">
      <title id="mm-t-course">${esc(`${centre} as a mind map, with its steps around it`)}</title>
      ${boxes}
      <g class="mm-hub"><ellipse cx="${cx}" cy="${cy}" rx="66" ry="40"></ellipse><text class="cm-bold mm-q" x="${cx}" y="${cy + 6 - (c.length - 1) * 9}" text-anchor="middle">${lines(c, cx, 18)}</text></g>
    </svg>`;
}

// ---------- the screens ----------

const draftTag = (f) => (/provisional/i.test(f.status || '') ? '<p class="tag">Draft</p>' : '');
const none = (v) => () => v;

export async function loadAll() {
  // The decks as soon as the steps are known, beside the rest (v0.75, F72).
  const steps = loadSchedule().then((data) => Object.values(data.moves).sort((a, b) => a.n - b.n));
  const [src, moves, decks, toys, pics, checks] = await Promise.all([
    text('content/minds.md'), steps, steps.then((ms) => Promise.all(ms.map((m) => loadDeck(`move${m.n}`).catch(() => null)))),
    loadToys().catch(none({ toys: [] })), loadDiagrams().catch(none({ list: [] })), loadChecks().catch(none({ checks: [] })),
  ]);
  return { doc: sections(src), moves, decks, practise: { toys: toys.toys, pics: pics.list, checks: checks.checks } };
}

// The course's map, for this screen and for the course at a glance.
export function courseMind({ doc, moves, decks }) {
  const sec = doc.list.find((s) => /^Id:\s*course\s*$/m.test(s.body));
  const centre = ((sec && sec.body.match(/^Centre:\s*(.+)$/m)) || [])[1] || 'The course';
  const beliefs = Object.fromEntries(moves.map((m, i) => [m.n, decks[i]?.slides[0]?.title || '']));
  return { centre, svg: courseSvg(centre, moves, beliefs), moves, beliefs, sec };
}

export async function minds(rest) {
  const all = await loadAll();
  const { doc, moves, decks, practise } = all;
  const intro = renderMd(doc.intro, '');
  const caption = (id) => {
    const sec = doc.list.find((s) => new RegExp(`^Id:\\s*${id}\\s*$`, 'm').test(s.body));
    return sec ? { title: sec.title, html: renderMd(sec.body.replace(/^(Id|Centre):.*$/gm, ''), '').html } : { title: '', html: '' };
  };
  const n = Number((String(rest || '').match(/^move(\d+)$/) || [])[1]) || 0;
  if (rest && !moves.some((m) => m.n === n)) {
    return `
      <h1>That mind map is not here</h1>
      <p>Each step has one, and the course has one for all five.</p>
      <p><a class="button" href="#/minds">All the mind maps</a></p>`;
  }
  if (n) {
    const i = moves.findIndex((m) => m.n === n);
    const m = moves[i];
    const deck = decks[i];
    if (!deck) throw new Error(`the slides for step ${n} did not load`);
    const list = branches(deck, n, practise);
    const each = caption('move');
    const next = moves[i + 1];
    return `
      ${draftTag(intro.fields)}
      <p class="eyebrow">A mind map</p>
      <h1>${esc(m.question)}</h1>
      <p class="example-tags"><span class="move">${esc(moveLabel(m))}</span> ${esc(count(list.length, 'idea', 'ideas'))}, from its slides</p>
      <div class="prose">${each.html}</div>
      <figure class="cm-fig mm-fig" data-mind="move${n}">${moveSvg(m, deck.slides[0]?.title || '', list)}</figure>
      <details class="how">
        <summary>In words</summary>
        <ol class="cm-words">${list.map((b) => `
          <li><a href="${b.href}">${esc(b.title)}</a>${b.twigs.length ? `. Practise it: ${b.twigs.map((t) => `<a href="${t.href}">${esc(t.full)}</a>`).join('; ')}.` : ''}</li>`).join('')}
        </ol>
      </details>
      <p class="actions">${next ? `<a class="button" href="#/minds/move${next.n}">Next: ${esc(moveLabel(next))}</a> ` : ''}<a class="button${next ? ' quiet' : ''}" href="#/minds">The course as a mind map</a></p>`;
  }
  const { centre, svg, beliefs } = courseMind(all);
  const c = caption('course');
  return `
    ${draftTag(intro.fields)}
    <h1>${inline(intro.title || 'How do the ideas of each step connect?')}</h1>
    <div class="prose">${intro.html}</div>
    <h2>${inline(c.title || centre)}</h2>
    <div class="prose">${c.html}</div>
    <figure class="cm-fig mm-fig" data-mind="course">${svg}</figure>
    <ul class="mm-list">${moves.map((m) => `
      <li><a class="button quiet" href="#/minds/move${m.n}">${esc(moveLabel(m))}. ${esc(m.question)}</a>${beliefs[m.n] ? `<span class="mm-belief">${esc(beliefs[m.n])}</span>` : ''}</li>`).join('')}
    </ul>`;
}
