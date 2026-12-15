// The course at a glance (v0.66): the whole course on one page, drawn from the files the rest of the app reads, so it
// changes when they do. Screen: #/map. content/map.md holds the title, the opening, and one "## " section a drawing,
// named by its Id line, with its caption under it:
//   days   the ninety days: each group down its own side, the moves in the middle, level with their sessions
//   hours  the shape of a day: each format on the run sheet drawn to the length of its blocks, on one clock
//   moves  what each move holds: its slides, pictures, toy problems, practice tasks and check questions, counted
//   minds  the course as a mind map, from minds.js, each move opening its own (v0.67)
//   trace  how a try is traced to a certificate: the picture of that name in diagrams.md, drawn whole
// Every part links to the screen it stands for, and each drawing has its parts in words below it.

import { esc, inline, render as renderMd, sections, table } from './md.js';
import { loadSchedule, formatDate, moveLabel, showcaseStage, text } from './schedule.js';
import { loadDecks, loadDeck } from './slides.js';
import { loadToys } from './toys.js';
import { loadDiagrams, pictureFigure } from './diagrams.js';
import { loadChecks } from './checks.js';
import { loadPractice } from './practice.js';
import { formatKey } from './runsheet.js';

const W = 340;   // every drawing is 340 wide, about one to one on a phone, and grows on a wider screen

// Words on lines of at most max letters, broken between words.
export function wrap(s, max) {
  const out = [];
  for (const w of String(s).split(/\s+/).filter(Boolean)) {
    const last = out[out.length - 1];
    if (last && `${last} ${w}`.length <= max) out[out.length - 1] = `${last} ${w}`;
    else out.push(w);
  }
  return out;
}
// Lines of one label end in a space, so the words read as one sentence to a screen reader, as they look.
export const lines = (list, x, dy) => list.map((l, i) => `<tspan x="${x}"${i ? ` dy="${dy}"` : ''}>${esc(l)}${i < list.length - 1 ? ' ' : ''}</tspan>`).join('');
const shortDate = (iso) => (iso ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`)) : 'To be set');
const andList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] || '');
const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// ---------- the ninety days ----------

// The rows down the middle: the opening, each move, then each showcase in the schedule, by its day.
function dayRows(data) {
  const all = data.order.flatMap((c) => data.groups[c].sessions);
  const stages = [...new Set(all.map(showcaseStage).filter(Boolean))].sort((a, b) => a - b);
  return [
    { key: 'opening' },
    ...Object.values(data.moves).sort((a, b) => a.n - b.n).map((m) => ({ key: `m${m.n}`, move: m })),
    ...stages.map((d) => ({ key: `s${d}`, stage: d })),
  ];
}

// The rows a session sits beside: its moves, its showcase, or the opening. A group with no opening session opens at
// its first session, as the three day group does with the opening slides at the start of Day 1.
function sessionRows(group) {
  const of = (s) => {
    if (s.moves.length) return s.moves.map((m) => `m${m.n}`);
    const st = showcaseStage(s);
    if (st) return [`s${st}`];
    return /opening/i.test(s.name) ? ['opening'] : [];
  };
  const placed = group.sessions.map((s) => ({ s, keys: of(s) }));
  const first = placed.find((p) => p.keys.length);
  if (first && !placed.some((p) => p.keys.includes('opening')) && first.keys.some((k) => k.startsWith('m'))) first.keys.unshift('opening');
  return placed;
}

function daysDrawing({ data, decks }) {
  const rows = dayRows(data);
  const groups = data.order.map((c) => data.groups[c]);
  const laneW = 78;
  const gap = 8;
  const left = Math.ceil(groups.length / 2);
  const centreX = 2 + left * (laneW + gap);
  const centreW = W - 4 - groups.length * (laneW + gap);
  const max = Math.max(12, Math.floor((centreW - 16) / 7));
  const laneX = (i) => (i < left ? 2 + i * (laneW + gap) : centreX + centreW + gap + (i - left) * (laneW + gap));
  const deck = (code) => decks.find((d) => d.code === code);

  // What sits in the middle of each row, and where it opens.
  const centre = rows.map((r) => {
    if (r.move) return { label: moveLabel(r.move), title: r.move.question, href: deck(`move${r.move.n}`) ? `#/slides/move${r.move.n}` : '#/moves' };
    if (r.stage) return { label: `Showcase, day ${r.stage}`, title: deck('showcase')?.title || 'What did we build?', href: deck('showcase') ? '#/slides/showcase' : '#/showcase' };
    return { label: 'Opening', title: deck('opening')?.title || 'Where do we start?', href: deck('opening') ? '#/slides/opening' : '#/course' };
  }).map((c) => ({ ...c, wrapped: wrap(c.title, max) }));

  const top = 42;
  const ys = [];
  const hs = [];
  let y = top;
  for (const c of centre) {
    ys.push(y);
    hs.push(52 + (c.wrapped.length - 1) * 16);
    y += hs[hs.length - 1];
  }
  const height = y + 2;
  const at = (key) => rows.findIndex((r) => r.key === key);

  const middle = centre.map((c, i) => `
      <a class="cm-row${rows[i].move ? ' is-move' : ''}" href="${c.href}">
        <rect x="${centreX}" y="${ys[i]}" width="${centreW}" height="${hs[i] - 6}" rx="10"></rect>
        <text class="cm-soft" x="${centreX + 8}" y="${ys[i] + 17}">${esc(c.label)}: </text>
        <text class="cm-bold" x="${centreX + 8}" y="${ys[i] + 35}">${lines(c.wrapped, centreX + 8, 16)}</text>
      </a>`).join('');

  const lanes = groups.map((g, gi) => {
    const x = laneX(gi);
    const placed = sessionRows(g).filter((p) => p.keys.length).map((p) => {
      const idx = p.keys.map(at).filter((k) => k >= 0);
      const a = Math.min(...idx);
      const b = Math.max(...idx);
      return { ...p, y: ys[a] + 2, h: ys[b] + hs[b] - 6 - ys[a] - 4 };
    }).filter((p) => Number.isFinite(p.y));
    const spine = placed.length > 1 ? `<path class="cm-spine" d="M${x + laneW / 2} ${placed[0].y}V${placed[placed.length - 1].y + placed[placed.length - 1].h}"></path>` : '';
    const head = wrap(g.name, 11);
    return `
      <g class="cm-lane-head"><text class="cm-soft cm-bold" x="${x + laneW / 2}" y="${head.length > 1 ? 15 : 27}" text-anchor="middle">${lines(head.slice(0, 2), x + laneW / 2, 14)}</text></g>
      ${spine}
      ${placed.map((p) => `
      <a class="cm-lane" href="#/schedule" aria-label="${esc(`${p.s.name.split(/[:,]/)[0].trim()} ${shortDate(p.s.date)}, ${g.name}. ${p.s.name}, ${formatDate(p.s.date)}`)}">
        <rect x="${x}" y="${p.y}" width="${laneW}" height="${p.h}" rx="10"></rect>
        <text x="${x + laneW / 2}" y="${p.y + 19}" text-anchor="middle"><tspan class="cm-bold">${esc(p.s.name.split(/[:,]/)[0].trim())} </tspan><tspan class="cm-soft" x="${x + laneW / 2}" dy="17">${esc(shortDate(p.s.date))}</tspan></text>
      </a>`).join('')}`;
  }).join('');

  const words = groups.map((g) => `
      <li><strong>${esc(g.name)}.</strong> ${g.sessions.map((s) => {
        const what = s.moves.length ? andList(s.moves.map(moveLabel)) : showcaseStage(s) ? `the showcase at day ${showcaseStage(s)}` : /opening/i.test(s.name) ? 'the opening' : '';
        return `${esc(s.name)}, ${esc(formatDate(s.date))}${what ? `: ${esc(what)}` : ''}.`;
      }).join(' ')}</li>`).join('');

  return {
    svg: `
    <svg class="cm-svg" viewBox="0 0 ${W} ${height}" role="group" aria-labelledby="cm-t-days" focusable="false">
      <title id="cm-t-days">The sessions of each group, beside the steps they work on</title>
      ${lanes}
      ${middle}
    </svg>`,
    words: `<ul class="cm-words">${words}</ul>`,
  };
}

// ---------- the shape of a day ----------

// "8.30am" as minutes after midnight, or null.
export function minutes(t) {
  const m = String(t || '').trim().match(/^(\d{1,2})(?:[.:](\d{2}))?\s*(am|pm)$/i);
  if (!m || Number(m[1]) > 12) return null;
  return (Number(m[1]) % 12 + (/pm/i.test(m[3]) ? 12 : 0)) * 60 + Number(m[2] || 0);
}
const kindOf = (what) => (/^(break|lunch)\b/i.test(what) ? 'rest' : /build time/i.test(what) ? 'build' : 'room');

// A word or two for a block, short enough for its column; the full words are in its label.
function blockLabel(what) {
  const k = kindOf(what);
  if (k === 'build') return 'Build';
  if (k === 'rest') return what.split(/[\s,]/)[0];
  const move = what.match(/^(?:Step|Move) (\d+)/i);
  if (move) return `Step ${move[1]}`;
  if (/^the opening/i.test(what)) return 'Opening';
  if (/\bplans?\b/i.test(what)) return 'Plans';
  if (/showcase/i.test(what)) return 'Showcase';
  if (/learning log|walking out/i.test(what)) return 'Log';
  if (/\b(?:step|move)\b/i.test(what)) return 'The step';
  const first = what.split(/[,:;]/)[0].trim();
  return first.length <= 9 ? first : first.split(/\s+/)[0];
}

// Each format on the run sheet with a table: its blocks, each from its time to the next. The last block ends at the
// latest end time any session of that format has in the schedule.
function dayParts(src, data) {
  const ends = {};
  for (const c of data.order) {
    for (const s of data.groups[c].sessions) {
      const e = minutes((String(s.time).match(/\bto\s+(\S+)\s*$/i) || [])[1]);
      const k = formatKey(s.name);
      if (e != null) ends[k] = Math.max(ends[k] || 0, e);
    }
  }
  return sections(src).list.map((sec) => {
    const rows = table(sec.body).map((r) => ({ at: minutes(r.time), what: r.what || '' })).filter((r) => r.at != null);
    if (rows.length < 2) return null;
    const key = formatKey(sec.title);
    const blocks = rows.map((r, i) => {
      const next = rows[i + 1];
      const end = next ? next.at : Math.max(r.at, ends[key] || r.at);
      return { ...r, end, kind: kindOf(r.what) };
    }).filter((b) => b.end > b.at);
    return blocks.length ? { key, title: sec.title, blocks } : null;
  }).filter(Boolean);
}

const clock = (m) => `${(Math.floor(m / 60) + 11) % 12 + 1}${m % 60 ? `.${String(m % 60).padStart(2, '0')}` : ''}${m >= 720 ? 'pm' : 'am'}`;

function hoursDrawing({ sheet, data }) {
  const parts = dayParts(sheet, data);
  if (!parts.length) return null;
  const axis = 40;
  const gap = 6;
  const colW = (W - axis - 2 - (parts.length - 1) * gap) / parts.length;
  const t0 = Math.min(...parts.flatMap((p) => p.blocks.map((b) => b.at)));
  const t1 = Math.max(...parts.flatMap((p) => p.blocks.map((b) => b.end)));
  const scale = 420 / Math.max(60, t1 - t0);
  const top = 56;   // under the day headings, each 52 tall to tap (v0.76, audit 73, F70)
  const yOf = (m) => top + (m - t0) * scale;
  const hours = [];
  for (let h = Math.ceil(t0 / 60) * 60; h <= t1; h += 60) hours.push(h);
  const ticks = hours.map((h) => `<path class="cm-hour" d="M${axis - 4} ${yOf(h)}H${W - 2}"></path><text class="cm-soft cm-clock" x="${axis - 6}" y="${yOf(h) + 4}" text-anchor="end">${clock(h)}</text>`).join('');
  const cols = parts.map((p, i) => {
    const x = axis + i * (colW + gap);
    const head = wrap(p.title.split(':')[0].replace(/^A\s+(.)/, (m, c) => c.toUpperCase()), 9);   // five columns since v0.97, so A coffee chat heads as Coffee chat
    const blocks = p.blocks.map((b) => {
      const y = yOf(b.at);
      const h = (b.end - b.at) * scale;
      const label = h >= 18 ? `<text class="cm-b-t${b.kind === 'build' ? ' on-build' : ''}" x="${x + colW / 2}" y="${y + Math.min(h / 2 + 4, 18)}" text-anchor="middle">${esc(blockLabel(b.what))}</text>` : '';
      return `<rect class="cm-b cm-${b.kind}" x="${x}" y="${y}" width="${colW}" height="${Math.max(2, h - 1.5)}" rx="4"><title>${esc(`${clock(b.at)}, ${b.what}`)}</title></rect>${label}`;
    }).join('');
    return `
      <g class="cm-day" data-title="${esc(p.title)}">
        <a class="cm-day-head" href="#/read/runsheet/${esc(p.key)}"><rect class="cm-hit" x="${x}" y="0" width="${colW}" height="52" rx="6"></rect><text class="cm-bold" x="${x + colW / 2}" y="${head.length > 1 ? 21 : 31}" text-anchor="middle">${lines(head.slice(0, 2), x + colW / 2, 15)}</text></a>
        ${blocks}
      </g>`;
  }).join('');
  return {
    svg: `
    <svg class="cm-svg" viewBox="0 0 ${W} ${Math.ceil(yOf(t1)) + 4}" role="group" aria-labelledby="cm-t-hours" focusable="false">
      <title id="cm-t-hours">Each format on one clock, from ${clock(t0)} to ${clock(t1)}</title>
      ${ticks}
      ${cols}
    </svg>`,
    key: `
    <ul class="cm-key">
      <li><span class="cm-swatch cm-room"></span>Slides and talk in the room</li>
      <li><span class="cm-swatch cm-build"></span>Build time</li>
      <li><span class="cm-swatch cm-rest"></span>A break, or lunch</li>
    </ul>`,
    words: `<p>Every block, with its time and its slides, is on <a href="#/read/runsheet">the run sheet</a>. ${parts.map((p) => `${esc(p.title.split(':')[0])} runs from ${clock(p.blocks[0].at)} to ${clock(p.blocks[p.blocks.length - 1].end)}, with ${count(p.blocks.filter((b) => b.kind === 'build').reduce((a, b) => a + b.end - b.at, 0), 'minute', 'minutes')} of build time.`).join(' ')}</p>`,
  };
}

// ---------- what each move holds ----------

function moveCounts({ data, slides, toys, pics, checks, practice }) {
  return Object.values(data.moves).sort((a, b) => a.n - b.n).map((m) => {
    const t = toys.filter((x) => x.move === m.n);
    const d = pics.filter((x) => x.move === m.n);
    const c = checks.find((x) => x.move === m.n);
    const p = practice.filter((x) => x.move === m.n);
    return {
      move: m,
      cells: [
        { n: slides[m.n] || 0, one: 'slide', many: 'slides', href: `#/slides/move${m.n}` },
        { n: d.length, one: 'picture', many: 'pictures', href: d.length ? `#/diagrams/${d[0].id}` : '#/diagrams' },
        { n: t.length, one: 'toy problem', many: 'toy problems', href: t.length ? `#/toys/${t[0].id}` : '#/toys' },
        { n: p.length, one: 'practice task', many: 'practice tasks', href: `#/practice/move${m.n}` },
        { n: c ? c.questions.length : 0, one: 'check question', many: 'check questions', href: `#/checks/move${m.n}` },
      ],
    };
  });
}

const HEADS = [['Slides'], ['Pictures'], ['Toy', 'problems'], ['Practice', 'tasks'], ['Check', 'questions']];

function movesDrawing(all) {
  const rows = moveCounts(all);
  const labelW = 60;
  const colW = (W - labelW - 2) / HEADS.length;
  const top = 40;
  const rowH = 50;
  const cx = (i) => labelW + i * colW + colW / 2;
  const head = HEADS.map((h, i) => `<text class="cm-soft cm-bold" x="${cx(i)}" y="${h.length > 1 ? 15 : 27}" text-anchor="middle">${lines(h, cx(i), 14)}</text>`).join('');
  const cell = (c, i, y, m) => {
    const inner = `<rect class="cm-hit" x="${labelW + i * colW + 2}" y="${y + 1}" width="${colW - 4}" height="${rowH - 2}" rx="8"></rect><circle cx="${cx(i)}" cy="${y + rowH / 2}" r="17"></circle><text class="cm-bold" x="${cx(i)}" y="${y + rowH / 2 + 5}" text-anchor="middle">${c.n}</text>`;
    return c.n
      ? `<a class="cm-cell" href="${c.href}" aria-label="${esc(`${moveLabel(m)}: ${count(c.n, c.one, c.many)}`)}">${inner}</a>`
      : `<g class="cm-cell cm-zero">${inner}</g>`;
  };
  const body = rows.map((r, k) => {
    const y = top + k * rowH;
    return `
      <path class="cm-hour" d="M2 ${y}H${W - 2}"></path>
      <text class="cm-bold" x="4" y="${y + 22}">${esc(`Step ${r.move.n}`)}</text>
      ${r.move.byDay ? `<text class="cm-soft" x="4" y="${y + 39}">${esc(`by day ${r.move.byDay}`)}</text>` : ''}
      ${r.cells.map((c, i) => cell(c, i, y, r.move)).join('')}`;
  }).join('');
  const yT = top + rows.length * rowH;
  const totals = HEADS.map((h, i) => `<text class="cm-bold" x="${cx(i)}" y="${yT + 26}" text-anchor="middle">${rows.reduce((a, r) => a + r.cells[i].n, 0)}</text>`).join('');
  return {
    svg: `
    <svg class="cm-svg" viewBox="0 0 ${W} ${yT + 40}" role="group" aria-labelledby="cm-t-moves" focusable="false">
      <title id="cm-t-moves">What each step holds, counted</title>
      ${head}
      ${body}
      <path class="cm-hour" d="M2 ${yT}H${W - 2}"></path>
      <text class="cm-bold" x="4" y="${yT + 26}">In all</text>
      ${totals}
    </svg>`,
    words: `<ul class="cm-words">${rows.map((r) => `
      <li><strong>${esc(moveLabel(r.move))}, ${esc(r.move.question)}</strong> ${esc(andList(r.cells.map((c) => count(c.n, c.one, c.many))))}.</li>`).join('')}
    </ul>`,
  };
}

// ---------- the screen ----------

const draftTag = (f) => (/provisional/i.test(f.status || '') ? '<p class="tag">Draft</p>' : '');
const none = (v) => () => v;

export async function map() {
  // Everything at once (v0.75, F72): each step's deck as soon as the list of decks arrives, and the course's mind map
  // beside the rest, rather than one wave after another.
  const mind = import('./minds.js').then(async (m) => ({ m, all: await m.loadAll() })).catch(() => null);
  const withDecks = (r) => Promise.all(r.decks.filter((d) => /^move\d+$/.test(d.code)).map((d) => loadDeck(d.code).catch(() => null))).then((loaded) => ({ ...r, loaded }));
  const [src, data, sheet, { decks, loaded }, toys, pics, checks, practice] = await Promise.all([
    text('content/map.md'), loadSchedule(), text('content/runsheet.md').catch(none('')),
    loadDecks().then(withDecks).catch(none({ decks: [], loaded: [] })), loadToys().catch(none({ toys: [] })), loadDiagrams().catch(none({ list: [] })),
    loadChecks().catch(none({ checks: [] })), loadPractice().catch(none({ tasks: [] })),
  ]);
  const slides = Object.fromEntries(loaded.filter(Boolean).map((d) => [Number(d.code.slice(4)), d.slides.length]));
  const all = { data, decks, sheet, slides, toys: toys.toys, pics: pics.list, checks: checks.checks, practice: practice.tasks };

  const doc = sections(src);
  const intro = renderMd(doc.intro, '');
  const DRAW = {
    days: () => daysDrawing(all),
    hours: () => hoursDrawing(all),
    moves: () => movesDrawing(all),
    minds: async () => {
      const got = await mind;
      if (!got) return null;
      const { svg } = got.m.courseMind(got.all);
      return { svg, after: '<p><a class="button quiet" href="#/minds">Every step as a mind map</a></p>' };
    },
    trace: () => {
      const d = all.pics.find((x) => x.id === 'trace');
      return d ? { figure: pictureFigure(d) } : null;
    },
  };
  const parts = (await Promise.all(doc.list.map(async (sec) => {
    const id = (sec.body.match(/^Id:\s*([a-z]+)\s*$/m) || [])[1] || '';
    const drawn = DRAW[id] ? await DRAW[id]() : null;
    if (!drawn) return '';
    return `
    <section class="cm-part" data-map="${id}">
      <h2>${inline(sec.title)}</h2>
      <div class="prose">${renderMd(sec.body.replace(/^Id:.*$/m, ''), '').html}</div>
      ${drawn.figure || `<figure class="cm-fig">${drawn.svg}</figure>`}
      ${drawn.key || ''}
      ${drawn.after || ''}
      ${drawn.words ? `<details class="how"><summary>In words</summary>${drawn.words}</details>` : ''}
    </section>`;
  }))).join('');
  return `
    ${draftTag(intro.fields)}
    <h1>${inline(intro.title || 'What will the course be like?')}</h1>
    <div class="prose">${intro.html}</div>
    ${parts}`;
}
