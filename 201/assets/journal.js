// The journal and learning log. Private by default: entries live on this phone only (store.js).
// Sharing has no server yet, so a leader shares by copying an entry, or exports the lot.
// Screens: #/journal (list), #/journal/log and #/journal/note (new), #/journal/edit/<id>.

import { store } from './store.js';
import { esc, inline, render as renderMd, sections } from './md.js';
import { loadSchedule, todayISO, formatDate, text } from './schedule.js';
import { savedPlans, cleanPlans } from './plans.js';
import { savedShowcase, cleanShowcase } from './showcase.js';

const KEY = 'journal';
const entries = () => store.get(KEY, []);
const save = (list) => store.set(KEY, list);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// content/journal.md: one "## " section per kind of entry; its bullets are the prompts.
async function loadKinds() {
  const doc = sections(await text('content/journal.md'));
  const intro = renderMd(doc.intro, '');
  const kinds = doc.list.map((sec) => {
    const lines = sec.body.split('\n');
    const prompts = lines.filter((l) => /^\s*[-*]\s+/.test(l)).map((l) => l.replace(/^\s*[-*]\s+/, '').trim());
    const about = lines.filter((l) => l.trim() && !/^\s*[-*]\s+/.test(l)).join(' ').trim();
    const code = /log/i.test(sec.title) ? 'log' : 'note';
    return { code, title: sec.title, about, prompts };
  });
  return { intro, kinds };
}

const kindTitle = (kinds, code) => (code === 'card' ? 'Take home card' : (kinds.find((k) => k.code === code) || { title: 'Entry' }).title);

// The kind of an entry: from content/journal.md, or a take home card that carries its own prompts.
function kindFor(kinds, code, entry) {
  if (code === 'card' && entry) return { code: 'card', title: entry.title || 'Take home card', about: '', prompts: entry.answers.map((a) => a.prompt) };
  return kinds.find((k) => k.code === code) || kinds[0];
}

function asText(e, kinds) {
  const head = `${e.kind === 'card' && e.title ? `Take home card: ${e.title}` : kindTitle(kinds, e.kind)}, ${formatDate(e.date)}${e.session ? `, ${e.session}` : ''}`;
  const body = e.answers.map((a) => (a.prompt && a.prompt !== 'Note' ? `${a.prompt}\n${a.text}` : a.text)).join('\n\n');
  return `${head}\n\n${body}`;
}

// ---------- screens ----------

export async function journal(rest, ctx) {
  const parts = (rest || '').split('/');
  if (parts[0] === 'log' || parts[0] === 'note') return form(parts[0], null, ctx);
  if (parts[0] === 'edit' && parts[1]) {
    const e = entries().find((x) => x.id === parts[1]);
    return e ? form(e.kind, e, ctx) : listView(ctx, 'That entry is not on this phone.');
  }
  return listView(ctx);
}

async function listView(ctx, notice = '') {
  const { intro, kinds } = await loadKinds();
  const list = entries().slice().sort((a, b) => (a.created < b.created ? 1 : -1));
  const cards = list.map((e) => {
    const first = (e.answers.find((a) => a.text.trim()) || { text: '' }).text.trim();
    return `
      <li class="entry">
        <p class="entry-meta">${esc(e.kind === 'card' && e.title ? `Take home card: ${e.title}` : kindTitle(kinds, e.kind))}, ${esc(formatDate(e.date))}${e.session ? `, ${esc(e.session)}` : ''}</p>
        <p class="entry-text">${esc(first.length > 160 ? first.slice(0, 157) + '...' : first)}</p>
        <p class="actions">
          <a class="button quiet" href="#/journal/edit/${esc(e.id)}">Open</a>
          <button class="button quiet" type="button" data-copy="${esc(e.id)}">Copy to share</button>
        </p>
      </li>`;
  }).join('');

  return `
    ${/provisional/i.test(intro.fields.status || '') ? '<p class="tag">Draft</p>' : ''}
    <h1>${inline(intro.title || 'Your journal')}</h1>
    <div class="prose">${intro.html}</div>
    <p class="private">Private, and saved on this phone only. Nothing leaves it unless you copy or download it.</p>
    <p class="actions">${kinds.map((k) => `<a class="button${k.code === 'log' ? '' : ' quiet'}" href="#/journal/${k.code}">New ${esc(k.title.toLowerCase())}</a>`).join(' ')}</p>
    <p id="journal-status" class="status" role="status">${esc(notice)}</p>
    ${list.length
      ? `<h2>${list.length} ${list.length === 1 ? 'entry' : 'entries'}</h2><ol class="entries">${cards}</ol>`
      : '<p>No entries yet. After your next session, try a learning log; it is three short questions, and takes about two minutes.</p>'}
    <details class="how">
      <summary>Keep or move your journal</summary>
      <p>Download a copy to read or print, or make a backup to move your journal, your plans and your showcase cards to a new phone.</p>
      <p class="actions">
        <button class="button quiet" type="button" data-export="text"${list.length ? '' : ' disabled'}>Download as text</button>
        <button class="button quiet" type="button" data-export="backup"${list.length || Object.keys(savedPlans()).length || Object.keys(savedShowcase()).length ? '' : ' disabled'}>Make a backup</button>
        <label class="button quiet file-button">Restore a backup<input class="visually-hidden" type="file" accept=".json,application/json" data-restore></label>
      </p>
    </details>
    <details class="how">
      <summary>How this screen works</summary>
      <p>Your entries are saved in this browser, which is saved state again, and no server sees them. If you clear the browser or lose the phone, they are gone, so do make a backup now and then.</p>
      <p>Sharing with your cohort or your facilitator will come once the course has a server. For now, Copy to share puts an entry on your clipboard, and you decide where to paste it.</p>
    </details>`;
}

async function form(kindCode, entry, ctx) {
  const { kinds } = await loadKinds();
  const kind = kindFor(kinds, kindCode, entry);
  const data = await loadSchedule().catch(() => null);
  const g = data && data.groups[store.get('group')];
  const day = todayISO(ctx.previewDate);
  const sessions = g ? g.sessions.filter((s) => s.date && s.date <= day) : [];
  const chosen = entry ? entry.session : (sessions[sessions.length - 1] || {}).name || '';

  const sessionField = sessions.length ? `
      <label class="field-label" for="j-session">Which session is this about?</label>
      <select id="j-session" name="session">
        <option value="">Not about a session</option>
        ${sessions.map((s) => `<option${s.name === chosen ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}
      </select>` : '';

  const fieldsHtml = kind.prompts.map((p, i) => {
    const answer = entry ? (entry.answers[i] || {}).text || '' : '';
    return `
      <label class="field-label" for="j-${i}">${esc(p)}</label>
      <textarea id="j-${i}" name="a${i}" rows="${kind.prompts.length > 1 ? 3 : 6}">${esc(answer)}</textarea>`;
  }).join('');

  return `
    <h1>${entry ? esc(kind.title) : `New ${esc(kind.title.toLowerCase())}`}</h1>
    ${kind.about ? `<p>${inline(kind.about)}</p>` : ''}
    <p class="private">Keep it about your own work. No student or staff names.</p>
    <form id="journal-form" data-kind="${esc(kind.code)}" data-id="${entry ? esc(entry.id) : ''}" novalidate>
      ${sessionField}
      ${fieldsHtml}
      <p id="journal-error" class="error" role="alert"></p>
      <p class="actions">
        <button class="button" type="submit">Save</button>
        <a class="button quiet" href="#/journal">Cancel</a>
      </p>
    </form>
    ${entry ? `<p class="actions"><button class="button quiet danger" type="button" data-delete="${esc(entry.id)}">Delete this entry</button></p>` : ''}`;
}

// ---------- behaviour ----------

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function wireJournal(main, ctx) {
  const status = (msg) => { const el = main.querySelector('#journal-status'); if (el) el.textContent = msg; };

  const formEl = main.querySelector('#journal-form');
  if (formEl) {
    const { kinds } = await loadKinds();
    const editing = entries().find((x) => x.id === formEl.dataset.id);
    const kind = kindFor(kinds, formEl.dataset.kind, editing);
    formEl.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const answers = kind.prompts.map((p, i) => ({ prompt: p, text: formEl.elements[`a${i}`].value.trim() }));
      if (!answers.some((a) => a.text)) {
        main.querySelector('#journal-error').textContent = 'Write something first; even one line will do.';
        formEl.querySelector('textarea')?.focus();
        return;
      }
      const list = entries();
      const id = formEl.dataset.id;
      const session = formEl.elements.session ? formEl.elements.session.value : '';
      const now = new Date().toISOString();
      if (id) {
        const e = list.find((x) => x.id === id);
        if (e) Object.assign(e, { answers, session, updated: now });
      } else {
        list.push({ id: newId(), kind: kind.code, date: todayISO(ctx.previewDate), session, answers, created: now, updated: now });
      }
      save(list);
      location.hash = '#/journal';
    });
  }

  main.querySelector('[data-delete]')?.addEventListener('click', (ev) => {
    if (!window.confirm('Delete this entry from this phone? This cannot be undone.')) return;
    save(entries().filter((x) => x.id !== ev.currentTarget.dataset.delete));
    location.hash = '#/journal';
  });

  for (const btn of main.querySelectorAll('[data-copy]')) {
    btn.addEventListener('click', async () => {
      const { kinds } = await loadKinds();
      const e = entries().find((x) => x.id === btn.dataset.copy);
      if (!e) return;
      try {
        await navigator.clipboard.writeText(asText(e, kinds));
        status('Copied. Paste it wherever you would like to share it, but do check first that it holds no names.');
      } catch {
        status('This browser would not copy it. Open the entry and copy the text by hand instead.');
      }
    });
  }

  for (const btn of main.querySelectorAll('[data-export]')) {
    btn.addEventListener('click', async () => {
      const { kinds } = await loadKinds();
      const list = entries().slice().sort((a, b) => (a.created < b.created ? -1 : 1));
      if (btn.dataset.export === 'text') {
        download('201 journal.txt', list.map((e) => asText(e, kinds)).join('\n\n\n'), 'text/plain;charset=utf-8');
        status('Downloaded your journal as a text file.');
      } else {
        download('201 journal backup.json', JSON.stringify({ app: '201', kind: 'journal', saved: new Date().toISOString(), entries: list, plans: savedPlans(), showcase: savedShowcase() }, null, 2), 'application/json');
        status('Backup downloaded. Keep the file somewhere safe; it holds everything you wrote.');
      }
    });
  }

  main.querySelector('[data-restore]')?.addEventListener('change', async (ev) => {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.kind !== 'journal' || !Array.isArray(data.entries)) throw new Error('not a journal backup');
      const list = entries();
      const have = new Set(list.map((x) => x.id));
      const valid = data.entries
        .filter((e) => e && typeof e.id === 'string' && /^[a-z0-9]{1,40}$/.test(e.id) && Array.isArray(e.answers)
          && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '') && !have.has(e.id))
        .map((e) => ({
          id: e.id,
          kind: ['note', 'card'].includes(e.kind) ? e.kind : 'log',
          title: String(e.title || '').slice(0, 200),
          date: e.date,
          session: String(e.session || '').slice(0, 120),
          answers: e.answers.map((a) => ({ prompt: String((a && a.prompt) || '').slice(0, 300), text: String((a && a.text) || '').slice(0, 20000) })),
          created: String(e.created || ''),
          updated: String(e.updated || ''),
        }));
      save(list.concat(valid));
      // Plans come back for any stage this phone has not planned yet.
      const mine = savedPlans();
      const theirs = cleanPlans(data.plans);
      const added = Object.keys(theirs).filter((d) => !mine[d]);
      for (const d of added) mine[d] = theirs[d];
      if (added.length) store.set('plans', mine);
      // Showcase cards come back the same way: only for a showcase this phone has no card for.
      const cards = savedShowcase();
      const theirCards = cleanShowcase(data.showcase);
      const addedCards = Object.keys(theirCards).filter((d) => !cards[d]);
      for (const d of addedCards) cards[d] = theirCards[d];
      if (addedCards.length) store.set('showcase', cards);
      const parts = [
        `${valid.length} ${valid.length === 1 ? 'entry' : 'entries'}`,
        added.length ? `${added.length} ${added.length === 1 ? 'plan' : 'plans'}` : '',
        addedCards.length ? `${addedCards.length} showcase ${addedCards.length === 1 ? 'card' : 'cards'}` : '',
      ].filter(Boolean);
      const said = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
      ctx.rerender(`Restored ${said}. Anything already on this phone was kept as it was.`);
    } catch {
      status('That file is not a journal backup from this app.');
    }
  });
}
