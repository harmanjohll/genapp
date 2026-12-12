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

// "Key: value" lines that come before any table. Keys are lowercased.
export function fields(body) {
  const f = {};
  for (const line of String(body).split('\n')) {
    if (line.trim().startsWith('|')) break;
    const m = line.match(/^([A-Z][A-Za-z ]{0,30}):\s+(.+)$/);
    if (m) f[m[1].trim().toLowerCase()] = m[2].trim();
  }
  return f;
}

// The first table in a block of text, as rows keyed by lowercased header.
export function table(body) {
  const lines = String(body).split('\n').filter((l) => l.trim().startsWith('|'));
  if (lines.length < 2) return [];
  const cells = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  const head = cells(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(2).map((l) => {
    const c = cells(l);
    const row = {};
    head.forEach((h, i) => { row[h] = c[i] || ''; });
    return row;
  });
}
