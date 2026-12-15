// A PowerPoint copy of a deck, made on this device with no outside script (decision 35).
// The fixed parts (theme, slide master, two layouts, notes master) live in assets/pptx/,
// from the default template of the Python library for PowerPoint files (see assets/pptx/LICENSE), trimmed and widened to 16:9. Each slide and its
// notes are written here, and the parts are packed into a zip with nothing compressed.

import { loadDeck, answerLine } from './slides.js';

const TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const CT = 'application/vnd.openxmlformats-officedocument.presentationml.';

// Template file in assets/pptx/, and where it sits in the package.
const FIXED = [
  ['theme1.xml', 'ppt/theme/theme1.xml'],
  ['theme2.xml', 'ppt/theme/theme2.xml'],
  ['slideMaster1.xml', 'ppt/slideMasters/slideMaster1.xml'],
  ['slideMaster1.xml.rels', 'ppt/slideMasters/_rels/slideMaster1.xml.rels'],
  ['slideLayout1.xml', 'ppt/slideLayouts/slideLayout1.xml'],
  ['slideLayout2.xml', 'ppt/slideLayouts/slideLayout2.xml'],
  ['slideLayout.xml.rels', 'ppt/slideLayouts/_rels/slideLayout1.xml.rels'],
  ['slideLayout.xml.rels', 'ppt/slideLayouts/_rels/slideLayout2.xml.rels'],
  ['notesMaster1.xml', 'ppt/notesMasters/notesMaster1.xml'],
  ['notesMaster1.xml.rels', 'ppt/notesMasters/_rels/notesMaster1.xml.rels'],
  ['presProps.xml', 'ppt/presProps.xml'],
  ['viewProps.xml', 'ppt/viewProps.xml'],
  ['tableStyles.xml', 'ppt/tableStyles.xml'],
];

// Characters XML cannot carry are dropped; the rest are escaped.
const x = (s) => String(s).replace(/[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- the slide's text, as paragraphs of runs ----------

// A paragraph: { runs: [{ t, b, i, href }], list: '' | 'bullet' | 'number', head: bool }.
function inlineRuns(node, fmt, runs, base) {
  for (const n of node.childNodes) {
    if (n.nodeType === 3) {
      const t = n.textContent.replace(/\s+/g, ' ');
      if (t) runs.push({ ...fmt, t });
    } else if (n.nodeType === 1) {
      const tag = n.tagName;
      if (tag === 'BR') { runs.push({ br: true }); continue; }
      const next = { ...fmt };
      if (tag === 'STRONG' || tag === 'B') next.b = true;
      if (tag === 'EM' || tag === 'I') next.i = true;
      if (tag === 'A' && n.getAttribute('href')) {
        try { next.href = new URL(n.getAttribute('href'), base).href; } catch { /* leave it as text */ }
      }
      if (n.classList?.contains('prompt-kind')) { runs.push({ ...fmt, b: true, t: `${n.textContent.trim()} ` }); continue; }
      inlineRuns(n, next, runs, base);
    }
  }
  return runs;
}

function tidy(runs) {
  const out = runs.filter((r) => r.br || r.t);
  if (out.length && out[0].t) out[0] = { ...out[0], t: out[0].t.replace(/^\s+/, '') };
  const last = out[out.length - 1];
  if (last && last.t) out[out.length - 1] = { ...last, t: last.t.replace(/\s+$/, '') };
  return out.filter((r) => r.br || r.t);
}

function paragraphs(slide, base) {
  const doc = new DOMParser().parseFromString(`<body>${slide.html}</body>`, 'text/html');
  const paras = [];
  const add = (runs, list = '', head = false) => { const r = tidy(runs); if (r.length) paras.push({ runs: r, list, head }); };
  const walk = (el) => {
    const tag = el.tagName;
    if (tag.toLowerCase() === 'svg') return;   // a picture's drawing: its caption carries the link (v0.44)
    if (tag === 'FIGURE' || (['DIV', 'SECTION', 'BLOCKQUOTE'].includes(tag) && el.querySelector('p, ul, ol, table, div'))) {
      for (const child of el.children) walk(child);
    } else if (tag === 'UL' || tag === 'OL') {
      for (const li of el.querySelectorAll(':scope > li')) add(inlineRuns(li, {}, [], base), tag === 'OL' ? 'number' : 'bullet');
    } else if (tag === 'TABLE') {
      for (const row of el.querySelectorAll('tr')) {
        const cells = [...row.children].map((c) => c.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (!cells.length) continue;
        const [first, ...rest] = cells;
        const t = rest.length ? `${first}${/[?:]$/.test(first) ? ' ' : ': '}${rest.join('; ')}` : first;
        const head = row.parentElement.tagName === 'THEAD';
        add([{ t, b: head }], head ? '' : 'bullet');
      }
    } else {
      add(inlineRuns(el, /^H\d$/.test(tag) ? { b: true } : {}, [], base));
    }
  };
  for (const el of doc.body.children) walk(el);
  if (slide.poll.length) {
    add([{ t: slide.ask ? 'Ask first, answered in the app' : 'Poll, answered in the app', b: true }], '', true);
    for (const o of slide.poll) add([{ t: o }], 'bullet');
  }
  if (slide.card.length) {
    add([{ t: 'Take home card, kept in the app', b: true }], '', true);
    for (const o of slide.card) add([{ t: o }], 'bullet');
  }
  return paras;
}

// An Ask first slide's answer, for the slide after the question: the answer, then what the app held back.
// The held back part's own title, if it opens with one, is the slide's title instead.
function answerParagraphs(slide, base) {
  const html = slide.afterTitle ? slide.after.replace(/^\s*<h2[^>]*>[\s\S]*?<\/h2>/, '') : slide.after;
  return [{ runs: [{ t: answerLine(slide), b: true }], list: '', head: true }, ...paragraphs({ html, poll: [], card: [] }, base)];
}

// Notes are Markdown: links become their words, then the address in brackets.
function noteLines(slide, base) {
  const lines = [];
  if (slide.time) lines.push(`Timer on the console: ${slide.time} ${slide.time === 1 ? 'minute' : 'minutes'}.`);
  // What to open or set up ahead comes last, under its own words (v0.131).
  const raws = [...slide.notes.split(/\n+/), ...(slide.before ? [`Before you present: ${slide.before}`] : [])];
  for (const raw of raws) {
    const t = raw.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, words, href) => {
      try { return `${words} (${new URL(href, base).href})`; } catch { return words; }
    }).replace(/\*\*|__/g, '').trim();
    if (t) lines.push(t);
  }
  return lines;
}

// ---------- the parts we write ----------

// A rough fit: shorter slides get larger type. PowerPoint's own autofit takes over once the text is edited.
const size = (n) => (n <= 450 ? 2800 : n <= 700 ? 2400 : n <= 1000 ? 2000 : 1800);

function runXml(r, sz, links) {
  if (r.br) return '<a:br><a:rPr lang="en-GB"/></a:br>';
  let link = '';
  if (r.href) {
    links.push(r.href);
    link = `<a:hlinkClick r:id="rId${links.length + 2}"/>`;
  }
  return `<a:r><a:rPr lang="en-GB" sz="${sz}"${r.b ? ' b="1"' : ''}${r.i ? ' i="1"' : ''} dirty="0">${link}</a:rPr><a:t>${x(r.t)}</a:t></a:r>`;
}

function paraXml(p, sz, links) {
  const space = '<a:spcBef><a:spcPts val="900"/></a:spcBef>';
  const ppr = p.list === 'bullet' ? `<a:pPr marL="342900" indent="-342900">${space}<a:buFont typeface="Arial"/><a:buChar char="•"/></a:pPr>`
    : p.list === 'number' ? `<a:pPr marL="457200" indent="-457200">${space}<a:buFont typeface="+mj-lt"/><a:buAutoNum type="arabicPeriod"/></a:pPr>`
      : `<a:pPr marL="0" indent="0">${space}<a:buNone/></a:pPr>`;
  return `<a:p>${ppr}${p.runs.map((r) => runXml(r, sz, links)).join('')}</a:p>`;
}

const group = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

// Text keeps the size we chose; only the longest slides let the app shrink it (some apps shrink more than they need to).
function shape(id, name, ph, [ox, oy, cx, cy], body, fit = false) {
  return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr>${ph}</p:nvPr></p:nvSpPr><p:spPr><a:xfrm><a:off x="${ox}" y="${oy}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm></p:spPr><p:txBody><a:bodyPr>${fit ? '<a:normAutofit/>' : '<a:noAutofit/>'}</a:bodyPr><a:lstStyle/>${body}</p:txBody></p:sp>`;
}

function slideXml(title, paras, links) {
  const chars = paras.reduce((n, p) => n + p.runs.reduce((m, r) => m + (r.t || '').length, 0) + 40, 0);
  const sz = size(chars);
  const titleXml = `<a:p><a:pPr algn="l"/><a:r><a:rPr lang="en-GB" sz="3600" dirty="0"><a:solidFill><a:srgbClr val="24665D"/></a:solidFill></a:rPr><a:t>${x(title)}</a:t></a:r></a:p>`;
  const bodyXml = paras.length ? paras.map((p) => paraXml(p, sz, links)).join('') : '<a:p><a:endParaRPr lang="en-GB"/></a:p>';
  return `${HEAD}<p:sld ${NS}><p:cSld><p:spTree>${group}`
    + shape(2, 'Title 1', '<p:ph type="title"/>', [609600, 274638, 10972800, 1143000], titleXml)
    + shape(3, 'Content Placeholder 2', '<p:ph idx="1"/>', [609600, 1600200, 10972800, 4525963], bodyXml, chars > 1000)
    + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}

function titleSlideXml(title, lines) {
  const sub = lines.map((l) => `<a:p><a:pPr algn="l"/><a:r><a:rPr lang="en-GB" sz="2000" dirty="0"/><a:t>${x(l)}</a:t></a:r></a:p>`).join('');
  return `${HEAD}<p:sld ${NS}><p:cSld><p:spTree>${group}`
    + shape(2, 'Title 1', '<p:ph type="ctrTitle"/>', [914400, 2130425, 10363200, 1470025], `<a:p><a:pPr algn="l"/><a:r><a:rPr lang="en-GB" sz="4000" dirty="0"><a:solidFill><a:srgbClr val="24665D"/></a:solidFill></a:rPr><a:t>${x(title)}</a:t></a:r></a:p>`)
    + shape(3, 'Subtitle 2', '<p:ph type="subTitle" idx="1"/>', [914400, 3886200, 10363200, 1752600], sub)
    + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}

function notesXml(lines) {
  const body = (lines.length ? lines : ['']).map((l) => (l ? `<a:p><a:r><a:rPr lang="en-GB" dirty="0"/><a:t>${x(l)}</a:t></a:r></a:p>` : '<a:p><a:endParaRPr lang="en-GB"/></a:p>')).join('');
  return `${HEAD}<p:notes ${NS}><p:cSld><p:spTree>${group}`
    + '<p:sp><p:nvSpPr><p:cNvPr id="2" name="Slide Image Placeholder 1"/><p:cNvSpPr><a:spLocks noGrp="1" noRot="1" noChangeAspect="1"/></p:cNvSpPr><p:nvPr><p:ph type="sldImg" idx="2"/></p:nvPr></p:nvSpPr><p:spPr/></p:sp>'
    + `<p:sp><p:nvSpPr><p:cNvPr id="3" name="Notes Placeholder 2"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph type="body" sz="quarter" idx="3"/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/>${body}</p:txBody></p:sp>`
    + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:notes>';
}

const rels = (list) => `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target, external]) => `<Relationship Id="${id}" Type="${type.startsWith('http') ? type : REL + type}" Target="${x(target)}"${external ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>`;

// "move 3", or a deck's Part line ("the opening"), for the title slide and the file's name.
const deckLabel = (deck) => ((deck.fields.move || '').trim() ? `step ${deck.fields.move.trim()}` : (deck.fields.part || deck.code).trim());

// Every part of the package, as text, in the order it is zipped.
function pptxParts(deck, { base, now = new Date(), fixed }) {
  const draft = /provisional/i.test(deck.fields.status || '');
  const label = deckLabel(deck);
  const made = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const slides = [{
    xml: titleSlideXml(deck.title, [
      `AI and Leadership 201, ${label}`,
      `${draft ? 'A draft, for review. ' : ''}Copied from the course app on ${made}.`,
    ]),
    links: [],
    notes: ['Polls and take home cards are answered in the app, at the same time as these slides. Edits made here stay in this file; the app keeps reading the course text.'],
    layout: 1,
  }];
  for (const s of deck.slides) {
    const links = [];
    const xml = slideXml(s.title, paragraphs(s, base), links);
    slides.push({ xml, links, notes: noteLines(s, base), layout: 2 });
    if (s.ask) {
      const answerLinks = [];
      const answerXml = slideXml(s.afterTitle || s.title, answerParagraphs(s, base), answerLinks);
      slides.push({ xml: answerXml, links: answerLinks, notes: [`${answerLine(s)} Show this once the room has answered the question on the slide before.`], layout: 2 });
    }
  }

  const parts = [];
  const put = (name, text) => parts.push({ name, text });
  const over = slides.map((s, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="${CT}slide+xml"/><Override PartName="/ppt/notesSlides/notesSlide${i + 1}.xml" ContentType="${CT}notesSlide+xml"/>`).join('');
  put('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>`
    + `<Override PartName="/ppt/presentation.xml" ContentType="${CT}presentation.main+xml"/>`
    + `<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="${CT}slideMaster+xml"/>`
    + `<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="${CT}slideLayout+xml"/><Override PartName="/ppt/slideLayouts/slideLayout2.xml" ContentType="${CT}slideLayout+xml"/>`
    + `<Override PartName="/ppt/notesMasters/notesMaster1.xml" ContentType="${CT}notesMaster+xml"/>`
    + `<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/ppt/theme/theme2.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>`
    + `<Override PartName="/ppt/presProps.xml" ContentType="${CT}presProps+xml"/><Override PartName="/ppt/viewProps.xml" ContentType="${CT}viewProps+xml"/><Override PartName="/ppt/tableStyles.xml" ContentType="${CT}tableStyles+xml"/>`
    + over
    + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>');
  put('_rels/.rels', rels([
    ['rId1', 'officeDocument', 'ppt/presentation.xml'],
    ['rId2', 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'],
    ['rId3', 'extended-properties', 'docProps/app.xml'],
  ]));
  const stamp = now.toISOString().replace(/\.\d+Z$/, 'Z');
  put('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(deck.title)}</dc:title><dc:creator>AI and Leadership 201</dc:creator><cp:revision>1</cp:revision><dcterms:created xsi:type="dcterms:W3CDTF">${stamp}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${stamp}</dcterms:modified></cp:coreProperties>`);
  put('docProps/app.xml', `${HEAD}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>AI and Leadership 201</Application><PresentationFormat>Widescreen</PresentationFormat><Slides>${slides.length}</Slides><Notes>${slides.length}</Notes></Properties>`);

  // presentation.xml: rId1 master, rId2 notes master, rId3 to rId6 properties and theme, then the slides.
  const first = 7;
  put('ppt/presentation.xml', `${HEAD}<p:presentation ${NS} saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:notesMasterIdLst><p:notesMasterId r:id="rId2"/></p:notesMasterIdLst><p:sldIdLst>${slides.map((s, i) => `<p:sldId id="${256 + i}" r:id="rId${first + i}"/>`).join('')}</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/><p:defaultTextStyle><a:defPPr><a:defRPr lang="en-GB"/></a:defPPr></p:defaultTextStyle></p:presentation>`);
  put('ppt/_rels/presentation.xml.rels', rels([
    ['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml'],
    ['rId2', 'notesMaster', 'notesMasters/notesMaster1.xml'],
    ['rId3', 'presProps', 'presProps.xml'],
    ['rId4', 'viewProps', 'viewProps.xml'],
    ['rId5', 'theme', 'theme/theme1.xml'],
    ['rId6', 'tableStyles', 'tableStyles.xml'],
    ...slides.map((s, i) => [`rId${first + i}`, 'slide', `slides/slide${i + 1}.xml`]),
  ]));
  slides.forEach((s, i) => {
    const n = i + 1;
    put(`ppt/slides/slide${n}.xml`, s.xml);
    put(`ppt/slides/_rels/slide${n}.xml.rels`, rels([
      ['rId1', 'slideLayout', `../slideLayouts/slideLayout${s.layout}.xml`],
      ['rId2', 'notesSlide', `../notesSlides/notesSlide${n}.xml`],
      ...s.links.map((href, k) => [`rId${k + 3}`, 'hyperlink', href, true]),
    ]));
    put(`ppt/notesSlides/notesSlide${n}.xml`, notesXml(s.notes));
    put(`ppt/notesSlides/_rels/notesSlide${n}.xml.rels`, rels([
      ['rId1', 'notesMaster', '../notesMasters/notesMaster1.xml'],
      ['rId2', 'slide', `../slides/slide${n}.xml`],
    ]));
  });
  for (const [file, name] of FIXED) put(name, fixed[file]);
  return parts;
}

// ---------- the zip ----------

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(b) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// Stored, not compressed: a deck is small, and a stored zip needs no library.
export function zip(parts, now = new Date()) {
  const enc = new TextEncoder();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const part of parts) {
    const name = enc.encode(part.name);
    const data = enc.encode(part.text);
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const v = new DataView(local.buffer);
    v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
    v.setUint16(10, time, true); v.setUint16(12, date, true); v.setUint32(14, crc, true);
    v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, name.length, true); v.setUint16(28, 0, true);
    local.set(name, 30);
    const cen = new Uint8Array(46 + name.length);
    const w = new DataView(cen.buffer);
    w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(10, 0, true);
    w.setUint16(12, time, true); w.setUint16(14, date, true); w.setUint32(16, crc, true);
    w.setUint32(20, data.length, true); w.setUint32(24, data.length, true); w.setUint16(28, name.length, true);
    w.setUint32(42, offset, true);
    cen.set(name, 46);
    chunks.push(local, data);
    central.push(cen);
    offset += local.length + data.length;
  }
  const size = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, parts.length, true); e.setUint16(10, parts.length, true);
  e.setUint32(12, size, true); e.setUint32(16, offset, true);
  return new Blob([...chunks, ...central, end], { type: TYPE });
}

// ---------- on the page ----------

let fixedCache = null;
async function fixedParts() {
  if (fixedCache) return fixedCache;
  const out = {};
  await Promise.all([...new Set(FIXED.map(([f]) => f))].map(async (f) => {
    const res = await fetch(new URL(`pptx/${f}`, import.meta.url));
    if (!res.ok) throw new Error(`missing ${f}`);
    out[f] = await res.text();
  }));
  fixedCache = out;
  return out;
}

export async function downloadPptx(code) {
  const deck = await loadDeck(code);
  const base = location.href.split('#')[0];
  const now = new Date();
  const blob = zip(pptxParts(deck, { base, now, fixed: await fixedParts() }), now);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `AI and Leadership 201, ${deckLabel(deck)}.pptx`;
  a.hidden = true;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return { deck, slides: deck.slides.length + deck.slides.filter((s) => s.ask).length + 1 };
}
