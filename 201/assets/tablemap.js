// The table map (v0.17): which tables each helper looks after, for the big screen in a live room.
// The facilitator types the number of tables and the helpers' first names on the console. The names are
// staff names, so they stay on the facilitator's laptop (saved state, "tablemap") and never cross the relay:
// the relay carries only the number of tables and which helper (by number) has each one. The screen view,
// opened from the console on the same laptop, finds the names there; anywhere else it shows Helper 1, 2, 3.
// Tables are shared out in order, as evenly as they go, after the pods layout in Harman's CoCher.

import { store } from './store.js';
import { esc } from './md.js';

export const MOST_TABLES = 16;
export const MOST_HELPERS = 8;
const NAME_MOST = 24;

export function savedMap() {
  const raw = store.get('tablemap') || {};
  const tables = Number.isInteger(raw.tables) && raw.tables >= 1 && raw.tables <= MOST_TABLES ? raw.tables : 8;
  const helpers = (Array.isArray(raw.helpers) ? raw.helpers : [])
    .map((x) => String(x || '').replace(/\s+/g, ' ').trim().slice(0, NAME_MOST))
    .filter(Boolean)
    .slice(0, MOST_HELPERS);
  return { tables, helpers };
}

export function saveMap(map) {
  store.set('tablemap', map);
  return savedMap();
}

// Which helper has each table: helper i takes the i-th run of tables. -1 when there are no helpers.
export function shareOut(tables, helpers) {
  return Array.from({ length: tables }, (_, t) => (helpers ? Math.min(helpers - 1, Math.floor((t * helpers) / tables)) : -1));
}

// What may travel over the relay, checked again when it arrives: numbers only.
export function relayMap(map) {
  return { tables: map.tables, of: shareOut(map.tables, map.helpers.length) };
}

export function validMap(m) {
  if (!m || !Number.isInteger(m.tables) || m.tables < 1 || m.tables > MOST_TABLES) return null;
  if (!Array.isArray(m.of) || m.of.length !== m.tables) return null;
  if (!m.of.every((x) => Number.isInteger(x) && x >= -1 && x < MOST_HELPERS)) return null;
  return { tables: m.tables, of: m.of.slice() };
}

// The names this device knows for a map, if they match it; otherwise numbered helpers.
export function namesFor(map) {
  const local = savedMap();
  const same = local.tables === map.tables && shareOut(local.tables, local.helpers.length).join() === map.of.join();
  return (i) => (same && local.helpers[i] ? local.helpers[i] : `Helper ${i + 1}`);
}

const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : String(xs[0]));

export function mapHtml(map, name) {
  const helpers = [...new Set(map.of.filter((x) => x >= 0))];
  const pods = map.of.map((who, t) => `
      <li class="pod${who >= 0 ? ` h${who}` : ''}"><span class="pod-n">Table ${t + 1}</span>${who >= 0 ? `<span class="pod-who">${esc(name(who))}</span>` : ''}</li>`).join('');
  const legend = helpers.map((i) => {
    const mine = map.of.map((w, t) => (w === i ? t + 1 : 0)).filter(Boolean);
    return `<li><span class="swatch h${i}" aria-hidden="true"></span>${esc(name(i))}: ${mine.length === 1 ? 'table' : 'tables'} ${list(mine)}</li>`;
  }).join('');
  return `
    <ol class="table-map" aria-label="Tables">${pods}
    </ol>
    ${legend ? `<ul class="map-legend" aria-label="Helpers">${legend}</ul>` : ''}`;
}
