// The run sheet, opened at the session in hand (v0.38, audit 35, F45).
// content/runsheet.md holds one "## " section a format: each day, a coffee chat, a showcase. The section for the
// next session in the schedule opens at the top; the others fold below, one line each. #/read/runsheet/day2 opens a
// given format instead, so a facilitator can send a colleague straight to it.
import { esc, inline, render as renderMd, sections } from './md.js';
import { loadSchedule, text, todayISO, formatDate, daysBetween, inDays, decksFor } from './schedule.js';

// One key for a format, from a run sheet heading or a session's name: Day 1: moves 1 and 2 and Day 1 are day1,
// A coffee chat and Chat 3 are chat, any showcase is showcase, and Chat 1, the opening, is opening (v0.97).
export function formatKey(name) {
  const s = String(name || '');
  if (/showcase/i.test(s)) return 'showcase';
  if (/opening/i.test(s)) return 'opening';
  if (/\bchat\b/i.test(s)) return 'chat';
  return s.split(/[:,]/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
}

const dated = (data, today) => (data ? data.order.flatMap((code) => data.groups[code].sessions.map((s) => ({ ...s, group: code }))) : [])
  .filter((s) => s.date && s.date >= today);

// The keys of the sessions on the next date with any session, today included.
function inHand(data, today) {
  const ahead = dated(data, today);
  const date = ahead.map((s) => s.date).sort()[0];
  return date ? [...new Set(ahead.filter((s) => s.date === date).map((s) => formatKey(s.name)))] : [];
}

// When a format next runs, for which session, and in how many groups.
export function nextFor(data, today, key) {
  const ahead = dated(data, today).filter((s) => formatKey(s.name) === key);
  const date = ahead.map((s) => s.date).sort()[0];
  if (!date) return null;
  const on = ahead.filter((s) => s.date === date);
  return { date, name: on[0].name, groups: new Set(on.map((s) => s.group)).size };
}

// The session in hand comes first, then what applies to every session, then the rest folded (v0.128). On the day,
// a facilitator opens the sheet for its table; the guidance above it had grown to most of a phone screen.
// What to open or set up ahead, from the Before lines of the decks a session uses (v0.131, audit 128, F116). The notes
// keep the cues for the room; this list is for the night before. Folded, since on the day the table comes first.
// A deck by the name the table above uses: Step 3, Build time, Opening.
const deckName = (d) => { const m = d.code.match(/^move(\d+)$/); return m ? `Step ${m[1]}` : d.code === 'build' ? 'Build time' : d.code[0].toUpperCase() + d.code.slice(1); };
// The run sheet's own Before lines, such as trying the venue's wifi, come first: they hold for every session (v0.136).
async function beforeList(data, today, key, general) {
  const session = dated(data, today).filter((x) => formatKey(x.name) === key).sort((a, b) => a.date.localeCompare(b.date))[0];
  if (!session) return '';
  const { loadDeck } = await import('./slides.js');
  const items = general.map((t) => `<li>${inline(t)}</li>`);
  const decks = await decksFor(session).catch(() => []);
  const loaded = await Promise.all(decks.map((d) => loadDeck(d.code).catch(() => null)));   // together, so a slow line waits once
  decks.forEach((d, at) => {
    (loaded[at] ? loaded[at].slides : []).forEach((sl, i) => {
      if (sl.before) items.push(`<li><a href="#/slides/${d.code}/${i + 1}">${esc(deckName(d))}, slide ${i + 1}</a>. ${inline(sl.before)}</li>`);
    });
  });
  if (!items.length) return '';
  return `
      <details class="runsheet-before">
        <summary>Before ${esc(session.name)}: ${items.length === 1 ? 'one thing' : `${items.length} things`} to open or set up</summary>
        <ul>${items.join('')}</ul>
      </details>`;
}

function runsheetParts(list, data, today, part, intro) {
  const parts = list.map((sec) => ({ key: formatKey(sec.title), title: sec.title, html: renderMd(sec.body, '').html }));
  const asked = part && parts.some((p) => p.key === part) ? [part] : null;
  const keys = asked || inHand(data, today);
  const open = parts.filter((p) => keys.includes(p.key));
  const rest = parts.filter((p) => !keys.includes(p.key));
  const when = (key) => {
    const n = nextFor(data, today, key);
    if (!n) return '';
    const d = daysBetween(today, n.date);
    const groups = n.groups > 1 ? `, in ${n.groups === 2 ? 'both' : n.groups} groups` : '';
    return `<p class="example-tags">For ${esc(n.name)}${groups}, ${d === 0 ? 'today' : `on ${formatDate(n.date)}, ${inDays(d)}`}.</p>`;
  };
  return `
    ${open.map((p) => `
    <section class="runsheet-now" data-part="${p.key}">
      <h2>${inline(p.title)}</h2>
      ${when(p.key)}
      ${p.html}
      <div class="runsheet-before-slot" data-before-for="${p.key}"></div>
    </section>`).join('')}
    ${open.length ? `
    <section class="runsheet-all">
      <h2>What applies to every session?</h2>
      <div class="prose">${intro}</div>
    </section>` : `<div class="prose">${intro}</div>`}
    ${rest.length ? `
    <section class="runsheet-rest">
      ${open.length ? '<h2>The other days and formats</h2>' : ''}
      ${rest.map((p) => `
      <details class="runsheet-later" data-part="${p.key}">
        <summary>${inline(p.title)}</summary>
        ${p.html}
      </details>`).join('')}
    </section>` : ''}`;
}

const draftTag = (f) => (/provisional/i.test(f.status || '') ? '<p class="tag">Draft</p>' : '');

export async function runsheet(part, ctx) {
  const [src, data] = await Promise.all([text('content/runsheet.md'), loadSchedule().catch(() => null)]);
  const doc = sections(src);
  const general = [...doc.intro.matchAll(/^Before:\s*(.+)$/gm)].map((m) => m[1].trim());
  const page = renderMd(doc.intro.replace(/^Before:.*$/gm, ''), '');
  const today = todayISO(ctx && ctx.previewDate);
  const keys = part && doc.list.some((sec) => formatKey(sec.title) === part) ? [part] : inHand(data, today);
  // The lists start loading now, and the sheet draws without them (v0.134, audit 133, F122): waiting on three decks
  // took the sheet from 7.4 to 11.8 seconds on slow 3G, and on a venue's wifi it is the first screen of the day.
  pending = Object.fromEntries(keys.map((k) => [k, beforeList(data, today, k, general).catch(() => '')]));
  return `
    ${draftTag(page.fields)}
    <p class="eyebrow">For facilitators</p>
    <h1>${inline(page.title || 'How does each session run?')}</h1>
    ${runsheetParts(doc.list, data, today, part, page.html)}`;
}

let pending = {};   // the lists before each session in hand, on their way, for the sheet just drawn

// Each list takes its place under its session's table once its decks arrive. A slot says when it is done.
export async function wireRunsheet(main) {
  const mine = pending;
  await Promise.all([...main.querySelectorAll('[data-before-for]')].map(async (slot) => {
    const html = await (mine[slot.dataset.beforeFor] || '');
    if (!slot.isConnected) return;
    slot.innerHTML = html;
    slot.dataset.ready = 'true';
  }));
}
