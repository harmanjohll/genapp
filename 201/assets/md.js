// Small, safe helpers for the course's Markdown files.
// Everything is escaped: no raw HTML from a content file reaches the page.

export function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Split a file into the text before the first "## " heading, and one section per heading.
export function sections(src) {
  const out = { intro: '', list: [] };
  let cur = null;
  for (const line of String(src).replace(/\r/g, '').split('\n')) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) { cur = { title: m[1], body: '' }; out.list.push(cur); continue; }
    if (cur) cur.body += line + '\n';
    else out.intro += line + '\n';
  }
  return out;
}

// A key, lowercased. The five steps were once called moves, and the code still says move,
// so a Step line in a content file is read as move (v0.69).
export const key = (k) => { const x = k.trim().toLowerCase(); return x === 'step' ? 'move' : x === 'steps' ? 'moves' : x; };

// "Key: value" lines that come before any table. Keys are lowercased.
export function fields(body) {
  const f = {};
  for (const line of String(body).split('\n')) {
    if (line.trim().startsWith('|')) break;
    const m = line.match(/^([A-Z][A-Za-z ]{0,30}):\s+(.+)$/);
    if (m) f[key(m[1])] = m[2].trim();
  }
  return f;
}

// The first table in a block of text, as rows keyed by lowercased header.
export function table(body) {
  const lines = String(body).split('\n').filter((l) => l.trim().startsWith('|'));
  if (lines.length < 2) return [];
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const head = cells(lines[0]).map(key);
  return lines.slice(2).map((l) => {
    const c = cells(l);
    const row = {};
    head.forEach((h, i) => { row[h] = c[i] || ''; });
    return row;
  });
}

// ---------- pages ----------

// Join a link found in content/<dir>/file.md to a path under content/. Null if it leaves content/.
export function joinPath(dir, rel) {
  const parts = dir ? dir.split('/') : [];
  for (const seg of rel.split('/')) {
    if (seg === '' || seg === '.') continue;
    if (seg === '..') { if (!parts.length) return null; parts.pop(); } else parts.push(seg);
  }
  return parts.join('/');
}

// Routes are #/read/<path under content, no .md>. Only letters, digits, _ and / are allowed.
export const safePath = (p) => (/^[a-z0-9_]+(\/[a-z0-9_]+)*$/.test(p) ? p : null);

function linkFor(url, dir) {
  if (/^https?:\/\//i.test(url) || /^mailto:/i.test(url)) return { href: url, external: true };
  if (url.startsWith('#/')) return /^#\/[\w/]*$/.test(url) ? { href: url } : null;
  if (/^[a-z][a-z0-9+.\-]*:/i.test(url) || !/^[\w./\-]+$/.test(url)) return null;  // other schemes, odd characters: text only
  const m = url.match(/^([^#?]+)\.md$/);
  if (m) {
    const p = safePath(joinPath(dir, m[1]) || '');
    return p ? { href: `#/read/${p}` } : null;
  }
  const p = joinPath(dir, url);
  return p ? { href: `content/${p}` } : null;
}

export function inline(text, dir = '') {
  const codes = [];
  let s = esc(text).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, rawUrl) => {
    const url = rawUrl.replace(/&amp;/g, '&');
    const l = linkFor(url, dir);
    if (!l) return label;
    const href = esc(l.href);
    return l.external
      ? `<a href="${href}" rel="noopener" target="_blank">${label}<span class="visually-hidden"> (opens a new tab)</span></a>`
      : `<a href="${href}">${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
       .replace(/(^|[^\w*])\*([^*\s][^*]*)\*(?!\w)/g, '$1<em>$2</em>')
       .replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[Number(i)]}</code>`);
  return s;
}

// Only these keys are read as fields at the top of a page; any other "Word: text" line is text.
const FIELD_KEYS = new Set(['status', 'move', 'moves', 'step', 'steps', 'part', 'job', 'jobs', 'sector', 'organisation', 'source', 'sources',
  'checked', 'confidence', 'name', 'question', 'covers', 'by day', 'code', 'format', 'time', 'place']);

const LINK_ITEM = /^\[([^\]]+)\]\(([^)\s]+)\)(?:\s*[:,]\s*(.*))?$/;

// A whole Markdown page: { title, fields, html }.
// The title is the first "# " line. Key: value lines straight after it are fields, not text.
export function render(src, dir = '') {
  const lines = String(src).replace(/\r/g, '').split('\n');
  let i = 0;
  let title = '';
  const fieldsOut = {};
  while (i < lines.length && !lines[i].trim()) i++;
  const t = (lines[i] || '').match(/^#\s+(.+)$/);
  if (t) { title = t[1].trim(); i++; }
  while (i < lines.length) {
    if (!lines[i].trim()) { i++; continue; }
    const f = lines[i].match(/^([A-Z][A-Za-z ]{0,30}):\s*(.*)$/);
    if (!f || !FIELD_KEYS.has(f[1].trim().toLowerCase())) break;
    fieldsOut[key(f[1])] = f[2].trim();
    i++;
  }

  const out = [];
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }

    let m;
    if ((m = line.match(/^(#{2,4})\s+(.+)$/))) {
      const level = m[1].length;
      out.push(`<h${level}>${inline(m[2], dir)}</h${level}>`);
      i++; continue;
    }
    if (/^\s*([-*_]\s*){3,}$/.test(line)) { out.push('<hr>'); i++; continue; }

    if (line.trim().startsWith('|')) {
      const block = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) block.push(lines[i++]);
      const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const head = cells(block[0]);
      const rows = block.slice(2).map(cells);
      out.push(`<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table><thead><tr>${head.map((h) => `<th scope="col">${inline(h, dir)}</th>`).join('')}</tr></thead><tbody>${
        rows.map((r) => `<tr>${head.map((_, k) => `<td>${inline(r[k] || '', dir)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }

    if (/^\s*>/.test(line)) {
      const block = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) block.push(lines[i++].replace(/^\s*>\s?/, ''));
      out.push(`<blockquote><p>${inline(block.join(' '), dir)}</p></blockquote>`);
      continue;
    }

    const bullet = /^\s*[-*+]\s+/;
    const number = /^\s*\d+[.)]\s+/;
    if (bullet.test(line) || number.test(line)) {
      const ordered = number.test(line);
      const marker = ordered ? number : bullet;
      const items = [];
      while (i < lines.length && (marker.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        if (marker.test(lines[i])) items.push(lines[i].replace(marker, ''));
        else items[items.length - 1] += ' ' + lines[i].trim();
        i++;
      }
      const asLinks = !ordered && items.every((it) => LINK_ITEM.test(it.trim()));
      if (asLinks) {
        out.push(`<ul class="menu">${items.map((it) => {
          const [, label, url, meta] = it.trim().match(LINK_ITEM);
          const l = linkFor(url.replace(/&amp;/g, '&'), dir);
          const href = l ? esc(l.href) : '#/today';
          return `<li><a href="${href}"><span class="menu-name">${inline(label, dir)}</span>${meta ? `<span class="menu-meta">${inline(meta, dir)}</span>` : ''}</a></li>`;
        }).join('')}</ul>`);
      } else {
        const tag = ordered ? 'ol' : 'ul';
        out.push(`<${tag}>${items.map((it) => `<li>${inline(it, dir)}</li>`).join('')}</${tag}>`);
      }
      continue;
    }

    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|\s*[-*+]\s|\s*\d+[.)]\s|\s*>|\s*\|)/.test(lines[i]) && !/^\s*([-*_]\s*){3,}$/.test(lines[i])) {
      para.push(lines[i++].trim());
    }
    if (para.length) out.push(`<p>${inline(para.join(' '), dir)}</p>`);
    else i++;
  }

  return { title, fields: fieldsOut, html: out.join('\n') };
}
