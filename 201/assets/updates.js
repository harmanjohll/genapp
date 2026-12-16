// What has changed lately (v0.164, decision 123): dated changes from MOE, GovTech and the big AI companies, each on a
// step, with what it means for us and a question to take back to school. Read from content/updates.md, newest first,
// with each change's sources and the date we checked them a tap away, since news ages faster than the course.

import { esc, inline, render as renderMd, sections, fields } from './md.js';
import { text, loadSchedule, moveLabel } from './schedule.js';

const MON = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const day = (s) => { const m = String(s || '').match(/^(?:(\d{1,2}) )?([A-Z][a-z]{2}) (\d{4})/); return m && m[2] in MON ? Date.UTC(+m[3], MON[m[2]], +(m[1] || 1)) : 0; };

function parseUpdates(src) {
  const doc = sections(src);
  const list = doc.list
    .map((sec, i) => { const f = fields(sec.body); return { title: sec.title, ...f, move: Number(f.move) || 0, at: day(f.when), i }; })
    .sort((a, b) => b.at - a.at || a.i - b.i);
  return { intro: renderMd(doc.intro, ''), list };
}

export const loadUpdates = async () => parseUpdates(await text('content/updates.md'));

const draftTag = (f) => (/provisional/i.test(f.status || '') ? '<p class="tag">Draft</p>' : '');

export async function updates(rest) {
  const [{ intro, list }, data] = await Promise.all([loadUpdates(), loadSchedule()]);
  const only = Number((rest || '').match(/^move(\d)$/)?.[1]) || 0;
  const shown = list.filter((x) => !only || x.move === only);
  const m = only && data.moves[only];

  const filters = [0, ...Object.keys(data.moves).map(Number)].map((n) => {
    const label = n ? moveLabel(data.moves[n]) : 'All';
    const count = n ? list.filter((x) => x.move === n).length : list.length;
    const href = n ? `#/updates/move${n}` : '#/updates';
    return `<li><a class="chip" href="${href}"${n === only ? ' aria-current="page"' : ''}>${esc(label)} <span class="count">${count}</span></a></li>`;
  }).join('');

  const line = (label, value) => (value ? `<p><span class="field">${label}</span> ${inline(value)}</p>` : '');
  const cards = shown.map((x) => {
    const mv = data.moves[x.move];
    return `
      <li class="example update">
        <p class="example-tags">${mv ? `<span class="move">${esc(moveLabel(mv))}</span>` : ''} ${esc(x.when || '')}</p>
        <h2>${inline(x.title)}</h2>
        ${x.who ? `<p class="example-org">${inline(x.who)}</p>` : ''}
        ${line('What changed:', x.changed)}
        ${line('What it means for us:', x['for us'])}
        ${line('A question for school:', x.ask)}
        <details>
          <summary>Sources, and when we checked</summary>
          ${line('Sources:', x.sources)}
          ${x.checked ? `<p class="checked">Checked ${esc(x.checked)}</p>` : ''}
        </details>
      </li>`;
  }).join('');

  return `
    ${draftTag(intro.fields)}
    <h1>${only && m ? `What has changed for ${esc(moveLabel(m))}?` : inline(intro.title || 'What has changed lately?')}</h1>
    ${only && m ? `<p class="lede">${esc(m.question)}</p>` : `<div class="prose">${intro.html}</div>`}
    <nav aria-label="Filter by step"><ul class="chips">${filters}</ul></nav>
    ${shown.length ? `<ol class="examples updates">${cards}</ol>` : '<p>We have checked no change for this step lately. Try another step, or see them all.</p>'}
    <p class="actions"><a class="button quiet" href="#/updates">All changes</a> <a class="button quiet" href="#/examples">Examples</a> <a class="button" href="#/today">Back to today</a></p>`;
}
