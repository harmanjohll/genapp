// The showcase kit: a card for each showcase (day 30, day 90), private and kept on this phone,
// and a show screen to present it from a phone held up or a projector.
// The questions come from content/showcase.md. Screens: #/showcase (both cards and the checklist),
// #/showcase/<30|60|90> (fill in a card), #/show/<30|60|90> (show it).
// A card holds the questions as they were asked, the answers, a link to the build, and when it was saved.

import { store } from './store.js';
import { esc, inline, render as renderMd, sections, fields } from './md.js';
import { loadSchedule, formatDate, text, showcaseDates } from './schedule.js';
import { qrSvg } from './qr.js';

const KEY = 'showcase';
const DAYS = ['30', '60', '90'];
const MAX_TEXT = 4000;
const STATUS = { going: 'Under way', ready: 'Ready to show' };

// "What changed for them? Their own words are best." to a label and a hint.
function splitPrompt(full) {
  const at = full.indexOf('?');
  if (at === -1 || at === full.length - 1) return { full, label: full, hint: '' };
  return { full, label: full.slice(0, at + 1).trim(), hint: full.slice(at + 1).trim() };
}

export async function loadShowcase() {
  const doc = sections(await text('content/showcase.md'));
  const intro = renderMd(doc.intro, '');
  const stages = [];
  const lists = [];
  for (const sec of doc.list) {
    const f = fields(sec.body);
    const bullets = sec.body.split('\n').filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, '').trim());
    const day = (String(f.stage || '').match(/^(30|60|90)$/) || [])[1];
    if (day) stages.push({ day, title: sec.title, bring: f.bring || '', link: splitPrompt(f.link || 'Where can we see it? Paste a link, if it has one.'), prompts: bullets.map(splitPrompt) });
    else if (bullets.length) lists.push({ title: sec.title, items: bullets });
  }
  return { intro, stages, lists };
}

// A link we will show and put in a QR code: http or https only, nothing that could run as script.
export function goodLink(u) {
  const s = String(u || '').trim();
  if (!s || s.length > 500 || !/^https?:\/\/[^\s<>"'`]+$/i.test(s)) return false;
  try {
    const x = new URL(s);
    return x.protocol === 'https:' || x.protocol === 'http:';
  } catch {
    return false;
  }
}

// Cards as saved, checked field by field. The journal's backup and restore use this too.
export function cleanShowcase(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const day of DAYS) {
    const c = raw[day];
    if (!c || typeof c !== 'object' || Array.isArray(c)) continue;
    const answers = (Array.isArray(c.answers) ? c.answers : []).slice(0, 12)
      .map((a) => ({ prompt: String((a && a.prompt) || '').trim().slice(0, 400), text: String((a && a.text) || '').trim().slice(0, MAX_TEXT) }));
    const link = goodLink(c.link) ? String(c.link).trim() : '';
    if (!answers.some((a) => a.text) && !link) continue;
    out[day] = { answers, link, updated: String(c.updated || '').slice(0, 40) };
  }
  return out;
}

export const savedShowcase = () => cleanShowcase(store.get(KEY, {}));
const saveShowcase = (all) => store.set(KEY, cleanShowcase(all));

// A card's answers for the questions as they stand now: the same question first, then the same place.
function answersFor(stage, card) {
  const answers = card ? card.answers : [];
  const used = new Set();
  const values = stage.prompts.map((p, i) => {
    let k = answers.findIndex((a, j) => !used.has(j) && a.prompt === p.full);
    if (k === -1 && answers[i] && !used.has(i) && !stage.prompts.some((q) => q.full === answers[i].prompt)) k = i;
    if (k === -1) return '';
    used.add(k);
    return answers[k].text;
  });
  return { values, left: answers.filter((a, j) => !used.has(j) && a.text) };
}

function statusOf(stage, card) {
  if (!card) return '';
  const { values } = answersFor(stage, card);
  return values.every((v) => v) ? 'ready' : 'going';
}

const draftTag = (f) => (/provisional/i.test(f.status || '') ? '<p class="tag">Draft</p>' : '');
const notHere = `
  <h1>That showcase card is not here</h1>
  <p>We have a card for each showcase. Let's go back to them.</p>
  <p><a class="button" href="#/showcase">Your showcase</a></p>`;

async function groupDates() {
  const data = await loadSchedule().catch(() => null);
  const g = data && data.groups[store.get('group')];
  return showcaseDates(g ? g.sessions : []);
}

export async function showcase(rest) {
  const kit = await loadShowcase();
  if (rest) {
    const stage = kit.stages.find((s) => s.day === rest);
    return stage ? editView(stage, savedShowcase()[stage.day]) : notHere;
  }
  const mine = savedShowcase();
  const dates = await groupDates();
  const cards = kit.stages.map((s) => {
    const c = mine[s.day];
    const st = statusOf(s, c);
    return `
      <li class="card plan">
        <h2>${esc(s.title)}${st ? ` <span class="pill${st === 'ready' ? ' now' : ''}">${STATUS[st]}</span>` : ''}</h2>
        ${dates[s.day] ? `<p class="plan-date">Showcase on ${esc(formatDate(dates[s.day]))}</p>` : ''}
        ${s.bring ? `<p><span class="field">Bring:</span> ${inline(s.bring)}</p>` : ''}
        ${c ? '' : '<p>You have not started this card yet.</p>'}
        <p class="actions">
          <a class="button quiet" href="#/showcase/${s.day}">${c ? 'Edit your card' : 'Fill in your card'}<span class="visually-hidden">, ${esc(s.title.toLowerCase())}</span></a>
          ${c ? `<a class="button" href="#/show/${s.day}">Show it<span class="visually-hidden">, ${esc(s.title.toLowerCase())}</span></a>` : ''}
        </p>
      </li>`;
  }).join('');
  const lists = kit.lists.map((l, i) => `
    <section aria-labelledby="sc-list-${i}">
      <h2 id="sc-list-${i}">${inline(l.title)}</h2>
      <ul>${l.items.map((it) => `<li>${inline(it)}</li>`).join('')}</ul>
    </section>`).join('');

  return `
    ${draftTag(kit.intro.fields)}
    <h1>${inline(kit.intro.title || 'Your showcase')}</h1>
    <div class="prose">${kit.intro.html}</div>
    <p class="private">Private, and saved on this phone only. A backup of your journal keeps your showcase cards too.</p>
    <ol class="plans">${cards}</ol>
    ${lists}
    <p class="actions"><a class="button" href="#/today">Back to today</a> <a class="button quiet" href="#/plans">Your plans</a></p>`;
}

function editView(stage, card) {
  const { values, left } = answersFor(stage, card);
  const qs = stage.prompts.map((p, i) => `
    <label class="field-label" for="sc-${i}">${esc(p.label)}</label>
    ${p.hint ? `<p class="hint" id="sc-${i}-hint">${esc(p.hint)}</p>` : ''}
    <textarea id="sc-${i}" name="a${i}" rows="3" maxlength="${MAX_TEXT}"${p.hint ? ` aria-describedby="sc-${i}-hint"` : ''}>${esc(values[i])}</textarea>`).join('');
  const earlier = left.length ? `
    <details class="how">
      <summary>Answers to questions we have since changed</summary>
      <p>We changed some questions after you wrote these. Please copy anything you need into the card above; saving the card lets these go.</p>
      ${left.map((a) => `<p><span class="field">${esc(a.prompt)}</span><br>${esc(a.text)}</p>`).join('')}
    </details>` : '';
  return `
    <p class="eyebrow">Your showcase card</p>
    <h1>What will you bring on day ${esc(stage.day)}?</h1>
    ${stage.bring ? `<p><span class="field">Bring:</span> ${inline(stage.bring)}</p>` : ''}
    <form id="showcase-form" data-day="${esc(stage.day)}" novalidate>
      ${qs}
      <label class="field-label" for="sc-link">${esc(stage.link.label)}</label>
      ${stage.link.hint ? `<p class="hint" id="sc-link-hint">${esc(stage.link.hint)}</p>` : ''}
      <input type="url" id="sc-link" name="link" inputmode="url" autocomplete="off" spellcheck="false" value="${esc(card ? card.link : '')}"${stage.link.hint ? ' aria-describedby="sc-link-hint"' : ''}>
      <p class="private">Keep it about your own work. No student or staff names; a role is enough.</p>
      <p id="showcase-error" class="error" role="alert"></p>
      <p class="actions"><button class="button" type="submit">Save your card</button> <a class="button quiet" href="#/showcase">Back to your showcase</a></p>
    </form>
    ${earlier}`;
}

// ---------- the show screen ----------

// The first sentence of the first answer, as the title; cut at 120 letters.
function headline(t) {
  const line = String(t).split('\n')[0].trim();
  const m = line.match(/^(.+?[.!?])(?:\s|$)/);
  const first = m ? m[1] : line;
  return first.length > 120 ? { title: `${first.slice(0, 117).trim()}...`, cut: true } : { title: first, cut: false };
}

export function cardText(stage, card) {
  const parts = [`Showcase, ${stage.title.toLowerCase()}`];
  for (const a of card.answers) if (a.text) parts.push(`${a.prompt}\n${a.text}`);
  if (card.link) parts.push(`Link: ${card.link}`);
  return parts.join('\n\n') + '\n';
}

export async function show(rest) {
  const kit = await loadShowcase();
  const stage = kit.stages.find((s) => s.day === rest);
  if (!stage) return notHere;
  const card = savedShowcase()[stage.day];
  if (!card || !card.answers.some((a) => a.text)) {
    return `
      <p class="eyebrow">Showcase, ${esc(stage.title.toLowerCase())}</p>
      <h1>There is nothing on this card yet</h1>
      <p>Let's fill it in first; a line for each question will do, and you can come back to it as the build takes shape.</p>
      <p class="actions"><a class="button" href="#/showcase/${esc(stage.day)}">Fill in your card</a> <a class="button quiet" href="#/showcase">Your showcase</a></p>`;
  }
  const filled = card.answers.filter((a) => a.text);
  const [lead, ...others] = filled;
  const { title, cut } = headline(lead.text);
  const more = cut ? lead.text : lead.text.slice(title.length).trim();
  let qr = '';
  if (card.link) {
    try { qr = qrSvg(card.link, 'A QR code for the link to this build'); } catch { qr = ''; }
  }
  return `
    <div class="show">
      <p class="eyebrow">Showcase, ${esc(stage.title.toLowerCase())}</p>
      <h1>${esc(title)}</h1>
      ${more ? `<p class="show-a">${esc(more)}</p>` : ''}
      ${card.link ? `
        <div class="show-gate" data-show-gate>
          <p>Everyone in the room can open your link. Please check that it opens nothing with student or staff data in it.</p>
          <p><button class="button quiet" type="button" data-show-link>Show the link${qr ? ' and QR code' : ''}</button></p>
        </div>
        <div class="show-link" id="show-link" hidden>
          ${qr}
          <div>
            <p class="field">${qr ? 'Scan to open it on your phone, or go to' : 'Open it at'}</p>
            <p><a href="${esc(card.link)}" rel="noopener noreferrer" target="_blank">${esc(card.link)}</a></p>
          </div>
        </div>` : ''}
      ${others.map((a) => `
        <section class="show-part">
          <h2 class="show-q">${esc(a.prompt)}</h2>
          <p class="show-a">${esc(a.text)}</p>
        </section>`).join('')}
    </div>
    <p id="show-status" class="status" role="status"></p>
    <div id="show-fallback"></div>
    <p class="actions">
      <button class="button quiet" type="button" data-show-copy="${esc(stage.day)}">Copy the card as text</button>
      <button class="button quiet" type="button" data-show-download="${esc(stage.day)}">Download it</button>
      <a class="button quiet" href="#/showcase/${esc(stage.day)}">Edit your card</a>
      <a class="button" href="#/showcase">Your showcase</a>
    </p>`;
}

// ---------- behaviour ----------

function download(name, content) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export async function wireShowcase(main) {
  const form = main.querySelector('#showcase-form');
  const kit = form || main.querySelector('[data-show-copy]') ? await loadShowcase() : null;
  const stage = form && kit && kit.stages.find((s) => s.day === form.dataset.day);
  if (stage) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const err = main.querySelector('#showcase-error');
      const link = form.elements.link.value.trim();
      if (link && !goodLink(link)) {
        err.textContent = 'Please paste a whole link, starting with https://';
        form.elements.link.focus();
        return;
      }
      const answers = stage.prompts.map((p, i) => ({ prompt: p.full, text: form.elements[`a${i}`].value.trim().slice(0, MAX_TEXT) }));
      const all = savedShowcase();
      if (!answers.some((a) => a.text) && !link) {
        if (all[stage.day]) {
          delete all[stage.day];
          saveShowcase(all);
          location.hash = '#/showcase';
          return;
        }
        err.textContent = 'Write a line for any question first; you can come back to the rest.';
        form.elements.a0?.focus();
        return;
      }
      all[stage.day] = { answers, link, updated: new Date().toISOString() };
      saveShowcase(all);
      location.hash = '#/showcase';
    });
  }

  const say = (msg) => { const el = main.querySelector('#show-status'); if (el) el.textContent = msg; };
  const cardFor = (day) => {
    const stage = kit && kit.stages.find((s) => s.day === day);
    const card = savedShowcase()[day];
    return stage && card ? { stage, card } : null;
  };

  // The link and its QR code show only once the leader has read the reminder, and focus moves to the link.
  main.querySelector('[data-show-link]')?.addEventListener('click', () => {
    const box = main.querySelector('#show-link');
    if (!box) return;
    box.hidden = false;
    main.querySelector('[data-show-gate]')?.remove();
    box.querySelector('a')?.focus();
  });

  main.querySelector('[data-show-copy]')?.addEventListener('click', async (e) => {
    const got = cardFor(e.currentTarget.dataset.showCopy);
    if (!got) return;
    const body = cardText(got.stage, got.card);
    const fallback = main.querySelector('#show-fallback');
    try {
      await navigator.clipboard.writeText(body);
      fallback.innerHTML = '';
      say('Copied. Paste it wherever you would like to share it.');
    } catch {
      say('This browser would not let us copy. Please select the text below, and copy it.');
      fallback.innerHTML = `
        <label class="field-label" for="show-fallback-text">The text to copy</label>
        <textarea id="show-fallback-text" rows="${Math.min(12, body.split('\n').length + 1)}" readonly>${esc(body)}</textarea>`;
      const box = fallback.querySelector('textarea');
      box.focus();
      box.select();
    }
  });

  main.querySelector('[data-show-download]')?.addEventListener('click', (e) => {
    const got = cardFor(e.currentTarget.dataset.showDownload);
    if (!got) return;
    download(`201 showcase day ${got.stage.day}.txt`, cardText(got.stage, got.card));
    say('Downloaded your card as a text file.');
  });
}
